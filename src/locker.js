// The damage locker: a red cabinet with a glass front, by the lift on every deck, there every day. What is in it can be taken in the hand and carried about.
//   W.gear.has            what the visitor is carrying from it: null, 'patches' (two), 'patch' (one), 'extinguisher'
//   W.gear.take(n, from)  put it in their hand (from: a point it comes from)
//   W.gear.used()         one patch fewer
//   W.gear.drop()         nothing in the hand, and back on its peg
//   W.gear.draught        what pulls at the paper strip on a patch: null, or { p: Vector3 (where the air goes), k: how hard, 0 to 1 }
//   W.gear.lockers        { 1: { at: Vector3, open(), ... }, ... } by deck
// A carried thing is put down for whatever needs a hand and picked up again, as the stone is in story.js; if both want the hand, this one is first, because somebody has just asked for it.
import * as THREE from 'three';
import { Kit, G, V, PI, TAU, grid } from './kit.js';
import { roomMat } from './core.js';
import { ITEMS } from './hands.js';
import { sign, INK } from './screens.js';
import { L } from './fittings.js';
import { R as RAD, HW } from './deck.js';
import { LITE } from './device.js';
import { warm } from './warm.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const RED = 0xa02814, BRASS_R = .085;

/* a patch: a brass lid with a rubber lip, a ring that turns to seat it, and a folding handle. Built round its own middle; +z is the side with the handle, away from the wall */
export const patchBody = (k, ring = true) => {
  k.add(G.lathe([[.0001, -.004], [BRASS_R - .004, -.004], [BRASS_R + .003, -.001], [BRASS_R + .003, .004]], 48), 'rubber', { rx: PI / 2, c: 0x1c1a19 });
  k.add(G.lathe([[BRASS_R, .003], [BRASS_R, .008], [BRASS_R - .004, .011], [BRASS_R - .013, .012], [BRASS_R - .015, .010], [.0001, .0104]], 56), 'brass', { rx: PI / 2 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .26; k.add(G.cyl(.0042, .0046, .004, 14), 'brass', { x: Math.sin(a) * .0775, y: Math.cos(a) * .0775, z: .0135, rx: PI / 2 }); }
  if (ring) patchRing(k);
};
export const patchRing = k => { k.add(G.tor(.036, .0046, 40, 10), 'steel', { z: .0145 }); for (const a of [0, PI]) k.box(.011, .022, .010, 'steel', Math.sin(a) * .036, Math.cos(a) * .036, .0165, { r: .002 }); k.tube([[-.030, 0, .015], [-.030, 0, .033], [-.022, 0, .040], [.022, 0, .040], [.030, 0, .033], [.030, 0, .015]], .0042, 'steel', { rad: 10, seg: 26, tension: .3 }); };
const HOLD = { body: 1, at: [.150, -.215, -.43], tip: [-.35, .30, .05], bk: .06, w: [.034, -.058, .110], f: [-.42, .62, -.66], p: [-.20, -.62, -.76], g: .92 };
const streamer = k => { const g = k.part(() => k.add(G.plane(.018, .30, 1, 12), 'matte', { c: 0xf4ead2 })); g.name = 'streamer'; };
ITEMS.patch = { ...HOLD, make: k => { patchBody(k); streamer(k); } };
ITEMS.patches = { ...HOLD, make: k => { patchBody(k); k.at(.022, -.020, -.021, 0, () => patchBody(k, false)); streamer(k); } };

ITEMS.extinguisher = { body: 1, at: [.175, -.565, -.45], tip: [-.10, .42, 0], bk: .08, w: [.030, .385, .105], f: [-.12, .10, -1], p: [-.10, -.98, -.10], g: .95, make: k => k.at(0, -(Y0 + .022), -.085, 0, () => bottle(k)) };

const twoSided = m => { const q = roomMat(m, m.userData.room); /* a plain clone would forget whose light it is in */ q.side = THREE.DoubleSide; q.envMap = m.envMap; return q; };
const LINES = {
  biscuit: ['One biscuit. The tally on the lid says somebody will notice.', 'Ginger. Slightly soft. Exactly what one wants in an emergency.', 'You take one, and move the others along a little so that it does not show. It shows.', 'There is a note in the tin: “For emergencies. This is not one. B. T.”'] };

export function lockers(W) {
  const S = W.gear = { has: null, lockers: {}, draught: null }, deckOf = () => S.lockers[W.deck];
  for (const cr of Object.values(W.rooms)) if (cr.corridor) S.lockers[cr.deck] = cabinet(W, S, cr);

  { const R = Object.values(W.rooms).find(R => R.refl); if (R) { const k = new Kit({ u: R.u }), g = k.part(() => k.add(G.plane(.018, .30, 1, 12), 'matte', { c: 0xf4ead2 })); g.traverse(q => { if (q.isMesh) { q.material.envMap = R.refl.texture; q.material = twoSided(q.material); } }); warm(W, k.group); } }
  /* ---- in the hand ---- */
  let idle = 0; S.take = (n, from) => { S.has = n; idle = 0; W.take(n, { from, sec: 1e9 }); };
  S.used = () => { S.has = S.has === 'patches' ? 'patch' : null; W.letGo(1); idle = 0; };
  S.drop = () => { if (!S.has) return; S.has = null; W.letGo(); for (const q of Object.values(S.lockers)) q.stock(); };
  const free = () => S.has && W.room && !W.room.world && W.room.id !== 'eva' && !W.ride && !W.sit && !W.suited && !W.float && !W.modal && !W.shot && !W.peering?.() && !W.beaming?.() && !W.paws?.on && W.handsFree?.();
  /* the strip of paper: a chain that hangs, and leans where the air is going. Where it is tied moves with the hand, so it swings a little too */
  const N = 12, pts = Array.from({ length: N + 1 }, () => V()), a = V(), b = V(), side = V(), nor = V(), root = V(), was = V(), swing = V(); let ribbon = null, first = 1;
  const strip = (it, dt, t) => {
    const g = it.g.getObjectByName('streamer'); if (!g) return; const me = g.children[0]; if (!me.userData.mine) { me.userData.mine = 1; const q = new THREE.BufferGeometry(), n = (N + 1) * 2, I = []; for (let i = 0; i < N; i++) { const j = i * 2; I.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(.82), 3)); q.setAttribute('lmuv', new THREE.BufferAttribute(new Int16Array(n * 2).fill(-32767), 2, true)); q.setIndex(I); me.geometry = q; me.material = twoSided(me.material); me.frustumCulled = false; me.castShadow = false; }
    it.g.updateWorldMatrix(true, false); root.set(0, BRASS_R - .004, .016).applyMatrix4(it.g.matrixWorld); if (first || root.distanceTo(was) > .5) { was.copy(root); swing.set(0, 0, 0); first = 0; } a.copy(root).sub(was).divideScalar(Math.max(dt, .004)); was.copy(root); swing.lerp(a.multiplyScalar(-.35), Math.min(1, dt * 6));
    const D = S.draught, k = D ? cl(D.k) : 0; if (D) a.copy(D.p).sub(root).normalize(); else a.set(0, 0, 0); b.set(-a.z, 0, a.x);
    side.set(1, 0, 0).applyQuaternion(W.cam.quaternion); pts[0].copy(root); const l = .34 / N; for (let i = 1; i <= N; i++) { const u = i / N, flap = (.10 + .34 * k) * u * Math.sin(t * (5 + 12 * k) - u * 6.5) * (k > .02 ? 1 : .25); nor.set(0, -1, 0).multiplyScalar(1.02 - k).addScaledVector(a, k * (1.15 + u * .4)).addScaledVector(swing, .25 * u).addScaledVector(b, flap * .45); nor.y += flap * k * .7; nor.normalize(); pts[i].copy(pts[i - 1]).addScaledVector(nor, l); }
    ribbon ??= new THREE.Matrix4(); ribbon.copy(me.matrixWorld.copy(it.g.matrixWorld)).invert(); const P = me.geometry.attributes.position, Q = me.geometry.attributes.normal; for (let i = 0; i <= N; i++) { a.copy(pts[Math.min(N, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); nor.crossVectors(side, a).normalize(); b.crossVectors(a, nor).normalize().multiplyScalar(.0115); nor.transformDirection(ribbon); for (let s = 0; s < 2; s++) { root.copy(pts[i]).addScaledVector(b, s ? 1 : -1).applyMatrix4(ribbon); if (root.x * root.x + root.y * root.y < .0085) root.z = Math.max(root.z, .046 - .028 * Math.max(0, root.y / BRASS_R)); /* it lies on the brass, over the handle, and not in it */ P.setXYZ(i * 2 + s, root.x, root.y, root.z); Q.setXYZ(i * 2 + s, nor.x, nor.y, nor.z); } } P.needsUpdate = Q.needsUpdate = true; };

  W.updates.push((t, dt) => {
    for (const d in S.lockers) S.lockers[d].step(dt); if (!S.has) return; if (W.room?.world || W.room?.id === 'eva') { S.drop(); return; } // nobody takes the ship's patches to the seaside
    idle = free() ? idle + dt : 0; if (idle > .3) W.take(S.has, { sec: 1e9 }); const h = W.held?.(); if (h && h.name === S.has && h.it.g.visible) strip(h.it, dt, t); else first = 1;
  });
  return S;
}

/* where it hangs: the bare piece of wall between the lift and the first rib */
const WX = .33, Y0 = .60, HH = 1.06, D = .17;
function cabinet(W, S, cr) {
  const k = new Kit({ u: cr.u }), a = 1.66 / (RAD - HW), r = RAD - (HW - .01), h = {}, box = k.part(() => {
    const P = (w, hh, d, x, y, z, o = {}) => k.box(w, hh, d, 'paint', x, y, z, { c: RED, r: .006, ...o }), yc = Y0 + HH / 2;
    for (const s of [-1, 1]) P(.018, HH, D + .05, s * (WX - .009), yc, D / 2 - .025); P(WX * 2, .020, D + .05, 0, Y0 + .010, D / 2 - .025); P(WX * 2, .020, D + .05, 0, Y0 + HH - .010, D / 2 - .025); k.box(WX * 2 - .03, HH - .03, .008, 'paint', 0, yc, -.004, { c: 0xe9dfca, r: 0 });
    k.bx(WX * 2 + .03, .055, D + .02, 'paint', 0, Y0 + HH, D / 2 - .008, { c: RED, r: .012, sg: 2 }); k.at(0, Y0 + HH + .0275, D + .0035, 0, () => sign(k, 'DAMAGE LOCKER', .036, { asp: 13, c: INK.ivory, ls: .2, size: .84 }));
    for (const y of [.46, .75]) { k.box(WX * 2 - .04, .010, D - .035, 'paint', 0, Y0 + y, D / 2 - .012, { c: 0xe9dfca, r: .002 }); k.box(WX * 2 - .04, .022, .004, 'brass', 0, Y0 + y + .008, D - .030, { r: .001 }); }
    k.glow(WX * 2 - .10, .008, .018, 0, Y0 + HH - .026, D - .040, L.warm, 3.4);
    k.at(.10, 0, 0, 0, () => bottle(k)); /* the one that stays */
    k.at(-.205, Y0 + .90, .030, 0, () => { k.cyl(.006, .006, .06, 'brass', 0, -.03 + .030, .03, { rx: PI / 2 }); k.at(0, 0, .012, 0, () => patchBody(k)); });
    /* a roll of paper strips on a spindle, with the end hanging down */ k.at(.235, Y0 + .915, .075, 0, () => { k.add(G.cyl(.043, .043, .024, 36), 'matte', { rz: PI / 2, c: 0xf0e6cc }); k.add(G.cyl(.012, .012, .050, 18), 'brass', { rz: PI / 2 }); k.box(.020, .085, .0012, 'matte', 0, -.055, .0425, { c: 0xf4ead2, r: 0 }); });
    /* the tin: somebody keeps a tally on it */ k.at(.215, Y0 + .465, .075, -.12, () => { k.bx(.150, .085, .100, 'paint', 0, 0, 0, { c: 0x23584f, r: .012, sg: 2 }); k.bx(.156, .018, .106, 'paint', 0, .078, 0, { c: 0x2d6a5f, r: .007 }); k.at(0, .043, .0508, 0, () => { sign(k, 'NOT BISCUITS', .022, { asp: 7, c: INK.ivory, size: .84 }); }); for (let i = 0; i < 9; i++) k.box(.0016, .013, .0008, 'matte', -.052 + i * .0062 + (i > 4 ? .006 : 0), .020, .0508, { c: 0xf0e6cc, r: 0, rz: i === 4 ? .9 : .05 }); });
  });
  h.pair = k.part(() => { for (const [x, z] of [[-.005, 0], [.012, .024]]) k.at(x, Y0 + .90 - (z ? .012 : 0), .042 + z, 0, () => patchBody(k, !!z)); k.cyl(.006, .006, .09, 'brass', 0, Y0 + .90, .045, { rx: PI / 2 }); });
  h.ext = k.part(() => k.at(-.10, 0, 0, 0, () => bottle(k))); h.blanket = k.part(() => k.at(-.12, Y0 + .465, .070, .04, () => { for (let i = 0; i < 4; i++) k.bx(.30 - i * .006, .042, .115, 'wool', (i % 2) * .004, i * .040, 0, { c: i % 2 ? 0xc9b48c : 0x8d3c22, r: .018, sg: 2 }); k.bx(.030, .166, .119, 'leather', .06, 0, .001, { c: 0x4a2a18, r: .003 }); }));
  h.door = k.part(() => { const w = WX * 2 - .008, hh = HH - .006, x = w / 2; for (const s of [0, 1]) k.box(.034, hh, .016, 'paint', .017 + s * (w - .034), hh / 2, .008, { c: RED, r: .005 }); for (const s of [0, 1]) k.box(w, .034, .016, 'paint', x, .017 + s * (hh - .034), .008, { c: RED, r: .005 }); k.box(w - .05, hh - .05, .004, 'glass', x, hh / 2, .008, { r: 0 }); k.tube([[w - .017, hh * .40, .014], [w - .017, hh * .40, .040], [w - .017, hh * .60, .040], [w - .017, hh * .60, .014]], .006, 'brass', { rad: 10, seg: 22, tension: .2 }); for (const y of [.12, hh - .12]) k.cyl(.007, .007, .06, 'brass', 0, y - .03, .010); });
  const g = k.group; h.door.position.set(-WX + .004, Y0 + .003, D + .001); for (const q of [box, ...Object.values(h)]) q.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material.envMap = cr.refl?.texture || null; } });
  g.position.set(Math.sin(a) * r, 0, RAD - Math.cos(a) * r); g.rotation.y = PI - a; cr.group.add(g); g.updateMatrixWorld(true);
  const at = (x, y, z) => V(x, y, z).applyMatrix4(g.matrixWorld), Q = { at: at(0, Y0 + .7, D), g, h, open: 0, want: 0, t: 0 };
  Q.stock = () => { h.pair.visible = !/^patch/.test(S.has || ''); h.ext.visible = S.has !== 'extinguisher'; h.blanket.visible = S.has !== 'blanket'; };
  Q.step = dt => { if (!W.show.has(cr.id)) { if (Q.open) { Q.open = Q.want = 0; h.door.rotation.y = 0; } return; } if (Q.want && !W.modal && (Q.t += dt) > 1.1 && Q.at.distanceTo(W.cam.position) > 1.0) { Q.want = 0; W.sfx('doorshut', .16, { at: Q.at, p: 1.7 }); } if (Q.open === Q.want) return; Q.open = cl(Q.open + (Q.want ? dt : -dt) / .55); h.door.rotation.y = -1.9 * sm(Q.open); };
  const pick = (n, x, y, o) => () => { S.take(n, at(x, y, .09)); Q.stock(); o?.(); };
  const list = () => { const T = W.trouble?.now, H = S.has, out = []; if (H) out.push({ t: 'Put it back', s: H === 'patches' ? 'Two patches, on their peg' : H === 'patch' ? 'One patch. The other one is in use' : 'Where it came from', act: () => { S.drop(); Q.stock(); W.sfx('clink', .3, { at: Q.at }); } });
    if (!/^patch/.test(H || '')) out.push({ t: 'Two patches', s: 'Brass, with a rubber lip. A strip of paper is tied to the handle: it leans the way the air is going', act: pick('patches', 0, Y0 + .9) });
    if (H !== 'extinguisher') out.push({ t: 'An extinguisher', s: 'A brass bottle with a horn. White powder, and a great deal of it', act: pick('extinguisher', -.10, Y0 + .38) });
    out.push({ t: 'Something from the tin marked “Not biscuits”', s: 'It is biscuits', act: () => { Q.n = (Q.n ?? -1) + 1; W.sfx('clink', .2, { at: Q.at }); if (!S.has) W.take('biscuit', { from: at(.215, Y0 + .55, .09), sec: 6.4 }); W.say(null, LINES.biscuit[Q.n % LINES.biscuit.length]); } }); if (T?.kind === 'smoke') out.sort((a, b) => /^An ext/.test(b.t) - /^An ext/.test(a.t)); return out; };
  W.use(cr, { pos: () => Q.at, r: 1.5, pri: .8 /* somebody walking past does not get in between */, label: () => S.has ? 'Damage locker: put it back, or change it' : 'Open the damage locker', verb: 'Open', touch: 'pull', act: () => { Q.want = 1; Q.t = 0; W.sfx('switch', .3, { at: Q.at }); W.sfx('door', .14, { at: Q.at, p: 1.6 }); W.later(cr, .62, () => W.menu('Damage locker', `Deck ${cr.deck}. Take what you need. Nobody minds, as long as it comes back.`, list())); } });
  return Q;
}
/* a brass bottle with a horn, that blows white powder */
export const bottle = k => { const z = .085; k.lathe([[.0001, Y0 + .022], [.050, Y0 + .022], [.054, Y0 + .028], [.054, Y0 + .300], [.050, Y0 + .325], [.034, Y0 + .350], [.018, Y0 + .360], [.018, Y0 + .378], [.0001, Y0 + .378]], 'paint', 0, 0, z, { c: 0xe6dcc4, seg: 40 }); k.lathe([[.0546, Y0 + .10], [.0546, Y0 + .19]], 'paint', 0, 0, z, { c: RED, seg: 40 }); k.cyl(.024, .024, .020, 'brass', 0, Y0 + .376, z, { seg: 28 }); k.box(.016, .012, .095, 'steel', 0, Y0 + .410, z + .012, { r: .003, rx: -.12 }); k.tube([[.018, Y0 + .388, z], [.045, Y0 + .392, z], [.068, Y0 + .350, z], [.066, Y0 + .250, z]], .0075, 'rubber', { c: 0x1c1a19, rad: 10, seg: 20 }); k.lathe([[.009, 0], [.011, -.05], [.024, -.12], [.021, -.12], [.008, -.05]], 'dark', .066, Y0 + .255, z, { seg: 24 }); };
