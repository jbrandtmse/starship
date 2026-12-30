// What one can see of the slow freighter from outside: from our windows, from the shuttle, from a walk outside, and what one sees of us from hers. ev.js decides when.
//   const O = outside(W, E)
//   O.there          she lies alongside, or nearly: one can beam across.   O.seen   there is something of her to be seen at all
//   O.come(sec)      from a point of light to alongside, slowly.   O.here()   she is alongside, at once
//   O.go(hours)      she leaves, and for so many of the ship's hours she gets smaller.   O.gone()   not there any more, at once
//   O.tick(t, dt)    every frame
//   O.field(p, n)    metres from p (world) to the nearest of her, and the direction away from it (n): nobody flies or floats into her. O.dist(p) without the direction. A great many when she is not there
//   O.lamp(on)       the lamp on her roof, which is worked from the top window; O.lamp(null): she sees to it herself again.   O.ours(on)   our own lamp on the bridge, as seen from her window
//   O.night(k, sec)  the sky, and both ships, by night (1) and by day (0), as seen from her windows (ev-out-night.js)
//   O.flags(text)    what the fifteen flags say (FLAGS, below). O.wave()   whoever is in the top window puts up a hand
//   O.inside         which of her rooms the visitor is in: the walls round it are not drawn, everything beyond them is
//   O.make(ms)       work at making her for so many milliseconds; true when she is ready. She is made a little at a time from the moment she is wanted, and thrown away a while after she has gone
// What there is of her: ev-hull.js (the shape), ev-hull-look.js (stuff and light), ev-hull-who.js (who can be seen aboard), ev-out-bits.js (thrusters, lines), ev-out-way.js (where she is, and how far one is from her).
//
// She lies so far forward (HOME.z in ev-place.js) that from her top window one looks in at the glass of our bridge and not at the back of it, and that whoever stands at that glass has all of her before them.
// Our own rooms are not at their true places in our hull (only the bridge is, and what lies beside it), and out of most of them one sees no hull at all. FROM says for every room with a window where in the ship it is meant to be, as a step from where it is built:
// she is drawn shifted by as much, and so she is right from there. A room that is not in it does not see her.
import * as THREE from 'three';
import { HOME, HOLD } from './ev-place.js';
import { LITE, QS } from './device.js';
import { sceneTarget } from './core.js';
import { LK } from './ship-look.js';
import { SPACE } from './sky.js';
import { FX } from './audio-fx.js';
import { edgeX, waterY } from './ship-form.js';
import { buildHer } from './ev-hull.js';
import { K, Shade, hullMat, lampMesh, flagMesh } from './ev-hull-look.js';
import { crewOf } from './ev-hull-who.js';
import { puffs, ropes } from './ev-out-bits.js';
import { coming, going, far, T0, T1 } from './ev-out-way.js';
import { nightFrom } from './ev-out-night.js';
import { beat } from './ev-engine.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, HOUR = 150 /* seconds in one of the ship's (ship-time.js) */;
/* what they say, one flag to a letter, read from forward. On ordinary days it is of no use to anybody. When she leaves they have changed it, which must have taken them half the night */
export const FLAGS = { usual: 'MIND THE PAINT.', going: 'THANKS FOR TEA.' };
export const FROM = {
  bridge: [0, 0, 0], study: [0, 0, 0], observation: [0, 0, 0], captain: [0, 0, 0], cabin: [0, 0, 0], bunks: [0, 0, 0], sickbay: [0, 0, 0], cargo: [0, 0, 0], // everything that looks forward: she is seen while she comes and while she goes, and from the first three also when she lies there
  lounge: [0, 0, 18.6], /* its glass is the root of the fork (ship.js): that lies so much further forward */ own: [-29, -2, 100], galley: [-24.7, -14, 80], gym: [-29, -2, 100], /* these look back along her from well forward on the starboard side */ conservatory: [44.8, -14, -72] /* under its glass on her back, to port */ };

export function outside(W, E) {
  const O = { there: false, seen: false, inside: null, ready: false, lit: 0, night() { }, who: null }, cam = W.cam, S = SPACE, calm = matchMedia('(prefers-reduced-motion: reduce)'), DBG = QS.has('debug');
  let early = 0, rush = false, mode = null, t0 = 0, sec = 1, M = null, work = null, idle = 0, key = '', lampOn = null, slats = 0, awake = 0, nightK = 0, usual = FLAGS.usual, text = usual, bumped = 0, hand = 0 /* how far somebody has come out to see to the line */, thrown = 0, tied = 0, burn = 0, sw = 0, told = 0;
  const P = { x: HOME.x, y: HOME.y, z: HOME.z, yaw: 0, pit: 0, roll: 0, s: 0 }, at = V(HOME.x, HOME.y, HOME.z), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), a = V(), b = V(), c = V(), m3 = new THREE.Matrix3(), inv = new THREE.Matrix4(), ONE = V(1, 1, 1), off = V(), LAMPW = V();
  const aside = () => !!W.room?.aside, abroad = () => !!(W.extView || W.intro?.active);

  /* ---- made ---- */
  function* make() {
    const it = buildHer(); let r; while (!(r = it.next()).done) yield; const H = r.value, g = new THREE.Group(), geo = new THREE.BufferGeometry(), own = []; g.name = 'eventually'; yield;
    geo.setAttribute('position', new THREE.BufferAttribute(H.P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(H.N, 4, true)); geo.setAttribute('aT', new THREE.BufferAttribute(H.T, 4)); geo.setAttribute('aM', new THREE.BufferAttribute(H.K, 4)); geo.setIndex(new THREE.BufferAttribute(H.I, 1)); geo.boundingSphere = new THREE.Sphere(V(0, 1, 18), 42);
    const mat = hullMat(H.glows), hull = new THREE.Mesh(geo, [mat]); hull.name = 'her hull'; yield; const shade = new Shade(W.renderer, geo, H); yield; const lamps = lampMesh(H.lamps), flags = flagMesh(), puff = puffs(H.jets, H.spots.stove), rope = ropes(2); yield; const cr = crewOf(H.glows); while (!(r = cr.next()).done) yield; const who = r.value; g.add(hull, lamps, flags, puff.me, rope.me, who.g); g.matrixAutoUpdate = false; g.visible = false; own.push(geo, mat, lamps.geometry, lamps.material, flags.geometry, flags.material, puff, rope, who, shade);
    W.scene.add(g); W.mirror?.hide.push(g); const N = { g, H, hull, shade, lamps, flags, puff, rope, who, own, parts: H.parts }; flags.userData.say(text); aim(); shade.sun(true); yield;
    /* the driver is handed every shader before anybody has to wait for it */ if (!rush) { let done = 0; g.visible = true; try { W.renderer.compileAsync(g, cam, W.scene).then(() => { done = 1; }, () => { done = 1; }); } catch { done = 1; } g.visible = false; for (let i = 0; i < 400 && !done; i++) yield 'wait'; yield* shade.make(); /* and it finishes each of them, and takes the shapes over, when something is really drawn: one thing at a time, into a picture nobody sees */ const small = sceneTarget(16, 16), L = []; g.traverse(o => { if (o.isMesh) L.push(o); }); const up = new Map(L.map(o => [o, [o.visible, o.frustumCulled]])); for (const o of L) { const kids = W.scene.children, v = kids.map(k => k.visible), sh = W.shadows.l.map(l => l.shadow.needsUpdate); kids.forEach(k => { if (!k.isLight) k.visible = false; }); W.shadows.l.forEach(l => { l.shadow.needsUpdate = false; }); for (const q of L) { q.visible = false; q.frustumCulled = false; } for (let q = o; q; q = q.parent) q.visible = true; const old = W.renderer.getRenderTarget(); W.renderer.setRenderTarget(small); try { W.renderer.render(W.scene, cam); } finally { W.renderer.setRenderTarget(old); } W.shadows.l.forEach((l, i) => { l.shadow.needsUpdate = sh[i]; }); for (const q of L) [q.visible, q.frustumCulled] = up.get(q); who.g.traverse(q => { if (!q.isMesh) q.visible = true; }); kids.forEach((k, i) => { k.visible = v[i]; }); g.visible = false; yield 'wait'; } small.depthTexture?.dispose(); small.dispose(); }
    M = N; ranges(true); if (rush) yield* gather(); key = now(); O.ready = true; O.who = who; }
  function* gather() { if (!M || !LK.tEnv.value) return; key = now(); yield* M.shade.make(); }
  const now = () => [S.uPc.value, S.uSunD.value].map(v => v.toArray().map(x => x.toFixed(3)).join()).join();
  O.make = (ms = 1e9) => { rush = ms >= 1e9; const t = performance.now(); if (O.ready && !work) return true; work ??= make(); let r; do { r = work.next(); } while (!r.done && r.value !== 'wait' && performance.now() - t < ms); if (r.done) work = null; return O.ready && !work; };
  const drop = () => { work = null; O.ready = false; O.who = null; if (!M) return; W.scene.remove(M.g); const i = W.mirror?.hide.indexOf(M.g); if (i >= 0) W.mirror.hide.splice(i, 1); for (const o of M.own) o.dispose(); K.tName.value?.dispose(); K.tName.value = null; M = null; };
  /* the walls round the room one is in are left away. The triangles of each piece lie together, so that is a matter of which stretches of them are drawn */
  let clearK = 0; let was = 'x'; const ranges = force => { const o = O.inside; if (!M || !force && o === was) return; was = o; const g = M.hull.geometry, no = { evhome: 'house', evhold: 'hold', evengine: 'engine' }[o]; g.clearGroups(); let f = null, n = 0; for (const k of ['house', 'hold', 'engine', 'rest']) { const [x, l] = M.parts[k]; if (k === no || !l) { if (n) g.addGroup(f, n, 0); f = null; n = 0; continue; } if (f === null) f = x; n += l; } if (n) g.addGroup(f, n, 0); M.who.g.visible = o !== 'evhome'; };

  /* ---- coming and going ---- */
  const start = (m, s) => { mode = m; t0 = 0; sec = Math.max(.01, s); O.seen = true; idle = 0; if (m === 'come') { coming(0, sec, P); at.set(P.x, P.y, P.z); } };
  O.come = (s = T0) => { start('come', s); O.there = false; bumped = thrown = tied = 0; told = 0; O.flags(usual); };
  O.here = () => { start('here', 1); O.there = true; bumped = 1; thrown = tied = 1; O.flags(usual); Object.assign(P, { x: HOME.x, y: HOME.y, z: HOME.z, yaw: 0, pit: 0, roll: 0, s: 0 }); if (DBG || !W.started) O.make(); };
  O.go = (h = 6) => { if (!O.seen) return; start('go', h * HOUR / Math.max(.2, W.clock?.rate || 1)); O.there = false; told = 0; O.flags(FLAGS.going); FX.letgo && near() && W.sfx('letgo', .4); };
  O.gone = () => { mode = null; if (also && W.also === also) W.also = null; if (blind) W.noHull = false; also = null; blind = false; O.there = O.seen = false; idle = 0; burn = 0; nights.stop(); O.ours(false); if (M) M.g.visible = false; };
  O.flags = t => { text = String(t || usual); M?.flags.userData.say(text); }; Object.defineProperty(O, 'says', { get: () => text });
  O.lamp = on => { lampOn = on === null || on === undefined ? null : !!on; }; O.wave = () => M?.who.wave();
  const near = () => !!W.room && !W.room.world && !W.room.outdoors;

  /* ---- how far from her ---- */
  const loc = (p, o) => o.copy(p).sub(at).applyQuaternion(qi), dist = p => { loc(p, c); return far(c.x, c.y, c.z); };
  O.dist = p => O.seen && P.s < 4000 ? dist(p) : 1e4; O.field = (p, n) => { const d = O.dist(p); if (n) { if (d > 9e3) n.set(0, 1, 0); else { loc(p, c); const { x, y, z } = c, h = .3; n.set(far(x + h, y, z) - far(x - h, y, z), far(x, y + h, z) - far(x, y - h, z), far(x, y, z + h) - far(x, y, z - h)); if (n.lengthSq() < 1e-6) n.set(1, 0, 0); n.normalize().applyQuaternion(q); } } return d; };
  /* our own tenders give her room: their way is bent down under her, a good while before she is there */ O.clear = p => { if (clearK <= 0) return; const z = p.z - HOME.z; if (p.x < 60 || z < -52 || z > 112) return; const k = clearK * ss(-52, -22, z) * (1 - ss(66, 112, z)) * ss(60, 72, p.x); p.y += (-36 - p.y) * k * .92; };
  O.at = at; O.toWorld = (p, o = V()) => o.copy(p).applyQuaternion(q).add(at); O.way = P;

  /* ---- the light on her: the sun as it stands to her, whichever way she lies ---- */
  const aim = () => { K.uSunD.value.copy(S.uSunD.value).applyQuaternion(qi).normalize(); K.uTo.value.setFromMatrix4(inv.makeRotationFromQuaternion(q)); K.uDrv.value.set(0, -13, 238).sub(at).applyQuaternion(qi); };
  const sun = () => { const c_ = W.flight?.planet || S.uPc.value, r = c_.length(), d = (Math.acos(cl(S.uSunD.value.dot(c_) / r, -1, 1)) - Math.asin(Math.min(1, 1 / r))) * 57.3, v = ss(-.4, .7, d), h = ss(-.2, 5, d); K.uSunC.value.setRGB(3.95 * v, 3.66 * v * (.42 + .58 * h), 3.25 * v * (.16 + .84 * h)); };

  /* ---- what she does with her thrusters: [seconds before the end, how long, which of them, how hard]. Four fists (forward to port, to starboard, aft to port, to starboard), five nozzles each: out, up, down, forward, aft ---- */
  const BURST = [[111, 1.6, [0, 15], 1], [108.5, .7, [0, 15], .7], [104, .5, [2, 7], .6], [97, .5, [0, 15], .5], [88, .6, [2, 7, 12, 17], .8], [79, .7, [5, 10], .7], [71, 1.5, [5, 10], 1], [66, .7, [5, 10], .8], [62, .5, [2, 7, 12, 17], .9], [57, .9, [14, 19], .9], [52, .5, [2, 7], .6], [47, .8, [14, 19], .8], [41, .4, [12, 17], .7], [36, .9, [14, 19], .9], [30, .5, [2, 17], .6], [26, .6, [5, 15], .7], [22.5, .8, [14, 19], .8], [16, .4, [5, 15], .6], [13, .6, [14, 19], .7], [9.5, .9, [0, 10], .8], [7.4, .8, [0, 10], 1], [6.1, .5, [0], .7], [4.5, .3, [10], .5]], OFF = [[3, .6, [5, 15], .8], [5.5, .5, [5, 15], .6], [9, .8, [14, 19], .8], [12, .5, [2, 7], .6], [15, .9, [14, 19], 1], [21, .6, [14, 19], .8], [27, .5, [0, 15], .6], [31, .5, [3, 8, 12, 17], .5], [40, .4, [5, 10], .4]];
  const jets = (L, r) => { for (const [t, d, w, k] of L) { const u = L === OFF ? r - t : t - r; if (u >= 0 && u < d) for (const i of w) M.puff.set(i, k); } };

  /* ---- every frame ---- */
  O.tick = (t, dt) => {
    clearK = cl(clearK + (O.seen && P.s < 900 ? dt : -dt) / 14);
    if (!O.seen) { if (M || work) { idle += dt; if (work && !O.ready) O.make(3); if (idle > 20 && !E.apart && !work) drop(); } preview(); return; } if (W.nightOut?.on) { O.gone(); return; } /* there is only one of her */
    if (!O.ready || work) O.make(mode === 'here' && !O.ready ? 12 : LITE ? 5 : 4); else if (key !== now() && !W.skyMoves && !W.flight?.planet && W.ship?.visible && !(S.uJump.value > 0)) work = gather(); /* we have been moved, and the sky is another one */
    { /* somebody is flying about where she means to go: she is in no hurry */ const f = W.flight; let w = 1; if (f?.on && f.realm === 'space' && mode !== 'here' && P.s > 2 && P.s < 3000) w = Math.max(.04 + .96 * ss(14, 46 + Math.min(60, P.s * .2), dist(f.p)), ss(150, 70, P.s) * .4 /* but once she is as slow as that she comes on, and whoever is in the way is leaned on */); t0 += dt * w; } if (early > 0 && !W.intro?.active) { /* ev.js says so itself a few seconds after the title. If it does not, she was not meant */ if (E.phase) early = 0; else if ((early -= dt) <= 0) { O.gone(); return; } } if (mode === 'come') { coming(t0, sec, P); if (t0 >= sec) { mode = 'here'; t0 = 0; O.there = true; P.s = 0; } } else if (mode === 'go') { going(t0, sec, P); if (t0 >= sec) { O.gone(); return; } } else { P.x = HOME.x; P.y = HOME.y; P.z = HOME.z; P.yaw = P.pit = P.roll = 0; P.s = 0; }
    const r = (1 - cl(t0 / sec)) * T0; O.inside = aside() && !abroad() ? W.room.id : null; sw += ((aside() || mode !== 'here' || calm.matches ? 0 : 1) - sw) * (aside() ? 1 : Math.min(1, dt * .5));
    /* she never lies quite still: she breathes a little, on her two lines */ at.set(P.x + sw * .10 * Math.sin(t * .43), P.y + sw * .14 * Math.sin(t * .31 + 1), P.z + sw * .09 * Math.sin(t * .27 + 2)); q.setFromEuler(e.set(P.pit + sw * .0016 * Math.sin(t * .29), P.yaw + sw * .0022 * Math.sin(t * .23 + 1), P.roll + sw * .004 * Math.sin(t * .37))); qi.copy(q).invert();
    if (mode === 'come' && !bumped && r < 6.2) { bumped = 1; if (near()) W.sfx('bump', .8); } nights.tick(dt, t); lights(dt, t); read(); if (!M) return;
    /* who is looking, and from where */ const g = M.g, ext = abroad(), id = ext ? null : aside() ? 'her' : [...W.show].find(i => FROM[i]) || null, v = !!(ext || id) && !(S.uJump.value > .5) && !(W.room?.outdoors && !ext); g.visible = v; across(dt); if (!v) return;
    off.set(...(FROM[id] || [0, 0, 0])); if (id === 'lounge') { /* from down there the fork would hide her as soon as she is worth looking at. So she comes by that much higher, and goes over the edge of it */ const h = ss(10, 90, P.s) * (1 - ss(600, 2500, P.s)); off.x -= 40 * h; off.y += 40 * h; } a.copy(at).add(off); const D = a.distanceTo(cam.position), lim = cam.far > 5000 ? 20000 : cam.near < .1 ? 190 : 900, k = Math.min(1, lim / D); /* so far away the picture could not tell what is in front of what: she is drawn nearer, and smaller by the same measure, and the eye cannot tell */
    g.matrix.compose(b.copy(cam.position).lerp(a, k), q, c.copy(ONE).multiplyScalar(k)); g.matrixWorldNeedsUpdate = true; g.updateMatrixWorld(true); inv.copy(g.matrix).invert(); K.uEye.value.copy(cam.position).applyMatrix4(inv); K.uPxA.value = 2 * Math.tan(cam.fov * Math.PI / 360) / (W.post?.h || 900); sun(); aim(); K.uEye.value.copy(cam.position).applyMatrix4(b_.copy(g.matrix).invert()); if (M.shade.sun()) { } ranges();
    const small = D * k > 3000 * k || D > 3500; M.hull.visible = M.flags.visible = !small; M.who.g.visible = O.inside !== 'evhome'; M.who.him.visible = !small; M.lamps.visible = D < 9000;
    /* the engine, the thrusters, the lines */ { const B = beat(t), n = B.k; K.uBeat.value = Math.max(n[0], n[1], n[2] * (E.limp ? .45 : 1)); const w = mode === 'go' ? ss(17, 26, t0 * T1 / sec) * (1 - .45 * ss(150, 400, t0 * T1 / sec)) : 0; burn += (w - burn) * Math.min(1, dt * 1.5); K.uOurs.value = ss(110, 25, P.s); K.uBurn.value = burn * (.9 + .1 * K.uBeat.value) + (mode === 'here' ? .02 : .05); M.puff.burn(burn * (.85 + .2 * K.uBeat.value)); } if (mode === 'come') jets(BURST, r); else if (mode === 'go') jets(OFF, t0 * T1 / sec); M.puff.tick(dt); M.rope.me.visible = ext || id === 'her' || !!W.rooms[id]?.hull; /* where one does not see what they are made fast to one does not see them */ if (M.rope.me.visible) lines(dt, r);
    b.set(0, 1.6, -14).sub(at).applyQuaternion(qi).sub(a.set(-3.5, 8, -4.75)); M.who.tick(dt, t, { inv: b_, awake, lamp: slats, aim: b, seen: 1, out: hand = cl(hand + (mode === 'come' && r < 40 || mode === 'here' && sec !== 1 && t0 < 19 || mode === 'go' && t0 * T1 / sec < 46 ? dt : -dt) / 1.8), throw: thrown, hail: mode === 'go' ? ss(9, 11, t0 * T1 / sec) * (1 - ss(42, 44, t0 * T1 / sec)) : mode === 'here' ? ss(4, 6, t0) * (1 - ss(14, 16, t0)) : 0, room: 1 });
  };
  /* from her windows one sees us: all of us, and in at the glass of the bridge, where there are people. It costs nothing while one looks the other way */
  const glazed = R => R.id === 'evhome' || (R.outlook ??= (() => { let g = false; R.group.traverse(o => { if (o.isMesh && o.material?.name === 'glass') g = true; }); return g; })()) /* a room with no glass in it has no window */; let also = null, blind = false; const across = () => { const R = W.room, up = R?.aside; if (!up || abroad()) { if (also) { if (W.also === also) W.also = null; also = null; } if (blind) { W.noHull = false; blind = false; } return; } cam.getWorldDirection(a); const wide_ = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect)), an = Math.acos(cl(-a.x, -1, 1)), hide = !glazed(R) || an - wide_ > 1.35 || R.id === 'evhold' && Math.abs(cam.position.z - HOLD.z + 25.72 /* where it is: EYE, ev-hold-corner.js */) > 5.5 /* one round window in twenty-seven metres */; if (hide && R.id !== 'evhome' && M) M.g.visible = false; if (hide !== blind) W.noHull = blind = hide; b.set(0, 2, -12).sub(cam.position).normalize(); const see = !hide && R.id === 'evhome' && Math.acos(cl(a.dot(b), -1, 1)) < wide_ + .15 && (!LITE || cam.fov < 45 || (O.nights?.k || 0) > .4) /* a hundred metres off, by day, a telephone sees the glass and not who is behind it */ && W.rooms.bridge && !W.rooms.bridge.stub; if (see && !W.also) W.also = also = ['bridge']; else if (!see && also) { if (W.also === also) W.also = null; also = null; } };
  const b_ = new THREE.Matrix4(), hullEnd = (z, o) => o.set(edgeX(z) + .1, waterY(z) + 1.35, z).sub(at).applyQuaternion(qi), A = V(), B = V();
  /* the lines: thrown across when there are only a few metres to go, slack at first, then not; and let go */
  const lines = (dt, r) => { if (mode === 'come') { thrown = cl((13.5 - r) / 6.5); tied = 0; } else if (mode === 'here') { thrown = 1; tied = Math.min(1, tied + dt / 7); } else { const u = t0 * T1 / sec; thrown = 1 - ss(1.2, 7, u); tied = 0; } const S_ = M.H.spots; for (const [i, p, z] of [[0, S_.bow, HOME.z - 18.5], [1, S_.stern, HOME.z + 31]]) { const d = i ? cl(thrown * 1.25 - .25) : cl(thrown * 1.12); A.set(...p); A.x -= .45; hullEnd(z, B); const u = d * d * (3 - 2 * d); B.lerpVectors(A, B, u); B.y += Math.sin(Math.PI * u) * 3.2 * (mode === 'go' ? -.4 : 1); M.rope.set(i, A, B, (1.1 + 4.2 * (1 - tied)) * Math.sqrt(u) + (1 - u) * .8, d > .01); } };

  /* ---- her lamp, and ours ---- */
  const lights = (dt, t) => { let on = 0; if (lampOn !== null) on = lampOn ? 1 : 0; else if (mode === 'come' && P.s > 60) { /* politely */ const u = t % 5.2; on = u < .35 || u > .7 && u < 1.05 || u > 1.5 && u < 2.7 ? 1 : 0; } slats += (on - slats) * Math.min(1, dt * 22); O.lit = slats; awake += ((lampOn !== null || mode === 'come' && P.s > 60 || nights.k > .4 ? 1 : 0) - awake) * Math.min(1, dt * .8); };
  O.sight = (id, o) => { o.set(0, 4, 13).applyQuaternion(q).add(at); const f = FROM[id]; return f ? o.sub(a.set(...f)) : o; }; /* the point to look at, from that room */
  O.from = id => !!FROM[id]; /* whether she can be seen out of that room at all */
  const nights = nightFrom(W, E, O); O.night = nights.night; O.ours = nights.ours; O.nights = nights;

  /* what the flags say when she leaves is told by somebody who has looked it up. Only to somebody at a window from which they can be seen */
  const FLAGMAN = ['They have changed their flags. All fifteen. ... I have looked it up. It says “Thanks for tea”. The last one is a full stop.', 'The flags again. The same fifteen. I do not have to look it up any more.']; const read = () => { if (mode !== 'go' || told || t0 * T1 / sec < 31 || P.s > 900 || !near() || W.modal || W.ride || !W.rooms[W.room.id]?.hull) return; told = 1; const q = W.life?.find?.('Silva'), here = q && q.shown && q.roomId === W.room.id; W.say(here ? q : { name: q?.name || 'Ens. Marisol Silva', job: 'By intercom', dept: 'science' }, FLAGMAN[E.n > 1 ? 1 : 0]); };
  /* somebody comes back to the page in the middle of a visit: she is there from the first picture on, behind the title too */
  const preview = () => { if (!W.intro?.active || E.phase || !E.kept?.st || told) return; told = 1; if (W.clock.at < E.kept.st.until + 6) { O.here(); early = 40; } };

  /* a bump that is not quite a bump: something large and padded finds something larger; and somebody's cups */
  FX.bump ??= (x, d, t, p) => { x.tone(d, t, [47 * p, 39 * p, 34 * p], .9, { a: .03, r: .5, g: .5 }); x.noise(d, t, .7, { a: .04, r: .4, g: .22, pink: 1, F: [['lowpass', 190, .6]] }); x.noise(d, t + .25, 1.5, { a: .4, r: .8, g: .035, pink: 1, am: [[7, 4], .7], F: [['bandpass', [260, 190], 3]] }); for (const [k, f] of [[.34, 2350], [.41, 2790], [.47, 2120]]) x.modes(d, t + k, [[f, .22, .018], [f * 2.63, .08, .008]], 1, 1); };
  FX.letgo ??= (x, d, t, p) => { x.noise(d, t, .25, { a: .004, r: .18, g: .16, pink: 1, F: [['lowpass', 420, .7]] }); x.tone(d, t, [96 * p, 70 * p], .22, { g: .16, a: .004 }); };
  return O;
}
