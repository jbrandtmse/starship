// What is outside while the Eventually is under way, and how she comes to lie at the quay of Low Harbour.
//   const S = sea(W, E)
//   S.sail()         she has cast off: from now on there is nothing of our own ship outside her windows but what one can still see of it
//   S.day(n)         1: our own ship falls behind, all day. 2: nothing. 3: the banded world, and the moon (lo-sea-sky.js, lo-sea-world.js)
//   S.port()         she lies at the quay, at once: her three rooms are carried to where she lies (BERTH in lo-place.js), and one can step ashore by the side door
//   S.home()         everything as it was, at once: her rooms where they are built, the sky of the Claude
//   S.at             null | 'sea' | 'port'         S.tick(t, dt)
// for whoever plays in it:
//   S.sky            what is out there (lo-sea-sky.js): S.sky.to(u, sec), S.sky.home ...
//   S.town(o)        o: { x, z, yaw, alt, roll, pitch }: this is where she is over the lake of Low Harbour, in the frame of LOW. She does not move: the town does, with everything and everybody in it. S.town(null): the open sky again
//   S.film(k)        what the lid of air leaves on her windows as she goes through it (0..1).   S.wet(k)  and what runs down them afterwards
//   S.dusk(k, sec)   evening aboard.   S.sunK, S.low   how much sun there is; the light of Low Harbour, if it can be seen from in here (main.js and evhome.js ask)
//   S.shift(R)       how far her rooms have been carried, for tests: [x, y, z]
// Whoever has gone home for a while (Chief Bram, and back again) has the sky of the Claude for as long as they are away, and finds the other one where they left it.
//
// In port both places are in the picture at once, whenever the one can be seen from the other: her windows and her open door are real ones. There is one sun, one sky and one fog then: those of Low Harbour.
import * as THREE from 'three';
import { SHIFT, LOW } from './lo-place.js';
import { ROOMS } from './ev-place.js';
import { U, SQUEEZE, NOISE } from './core.js';
import { LITE, NODE } from './device.js';
import { KWIN, PORT } from './ev-home-kitchen.js';
import { WIN, FORE } from './ev-wheel.js';
import { EYE } from './ev-hold-corner.js';
import { SIDE } from './lo-sea-door.js';
import { WIPE } from './lo-wheel-words.js';
import { seaSky } from './lo-sea-sky.js';
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* a room, with its lamps, its people and everything in it that can be used, is put down somewhere else, and turned. Whoever is in it notices nothing. (As carry() in eva.js, for any room) */
export function haul(W, R, x, y, z, ry = 0) { const F = R.frame, X0 = F.x, Y0 = F.y, Z0 = F.z, a = ry - F.ry; if (X0 === x && Y0 === y && Z0 === z && !a) return; const c = Math.cos(a), s = Math.sin(a), T = p => { const u = p.x - X0, w = p.z - Z0; p.x = x + u * c + w * s; p.y += y - Y0; p.z = z - u * s + w * c; }, once = new Set(), T1 = p => { if (p?.isVector3 && !once.has(p)) { once.add(p); T(p); } };
  F.x = x; F.y = y; F.z = z; F.ry = ry; R.group.position.set(x, y, z); R.group.rotation.set(0, ry, 0); R.group.updateMatrixWorld(true); const u = R.u; u.uRt.value.set(Math.cos(ry), Math.sin(ry), x, z); u.uRy.value = y;
  for (const p of W.people) if (p.roomId === R.id) { T(p); p.yaw += a; if (p.home !== undefined) p.home += a; p.lt = 0; p.lx = undefined; T1(p.gazeAt); T1(p.spot?.gazeAt); } for (const l of W.lights) if (l.R === R) T(l.p); for (const i of W.inter) if (i.R === R && i.p) T1(i.p);
  if (W.sit?.R === R) { T1(W.sit.p); if (W.sit.off) T(W.sit.off); W.sit.yaw += a; } if (W.room === R) { T(W.p); W.p.yaw += a; const q = W.p.pitch; T(W.cam.position); W.feet?.(); W.p.pitch = q; } if (!a) for (const f of R.carried || []) f(x - X0, y - Y0, z - Z0); }

export function sea(W, E) {
  const S = { at: null, n: 0, low: null, sunK: 1, sky: null, now: null }, light = [V(), new THREE.Color()], v = V(), f = V(), q = new THREE.Quaternion(), e3 = new THREE.Euler(); const BUILT = Object.fromEntries(ROOMS.filter(id => W.rooms[id]).map(id => [id, { ...W.rooms[id].frame }])), QUAY = { ...(W.rooms.low?.frame || LOW) }; /* a room's frame is the very place in ev-place.js: when she is carried, that changes as well */ let there = 0, pose = null, hung = false, sunAt = 0, filmK = 0, wetK = 0, box = null, seenLow = 0;
  const L = () => W.rooms.low, sky = () => S.sky ??= seaSky(W, S), her = id => W.rooms[id];
  /* ---- her three rooms, here or there ---- */
  const carry = on => { if (on === there) return; there = on; const k = on ? 1 : -1; for (const id of ROOMS) { const R = her(id); if (R) { const F = R.frame; haul(W, R, F.x + SHIFT.x * k, F.y + SHIFT.y * k, F.z + SHIFT.z * k); } } for (const id of ROOMS) { const R = her(id); if (R && !on) { const w = BUILT[id]; haul(W, R, w.x, w.y, w.z); /* to the last digit */ } } E.out.off = on ? [SHIFT.x, SHIFT.y, SHIFT.z] : null; W.shadows.dirty = true; };
  S.shift = (id = 'evhome') => { const F = her(id).frame, w = BUILT[id]; return [F.x - w.x, F.y - w.y, F.z - w.z]; };

  /* ---- the town, as it lies from where she is ---- */
  const settleLow = () => { const R = L(); if (!R) return; const F = R.frame, Q = QUAY; if (F.x !== Q.x || F.y !== Q.y || F.z !== Q.z || F.ry !== (Q.ry || 0)) { haul(W, R, Q.x, Q.y, Q.z, Q.ry || 0); R.group.quaternion.setFromAxisAngle(v.set(0, 1, 0), Q.ry || 0); R.group.updateMatrixWorld(true); W.shadows.dirty = true; } };
  const rock = () => { const R = L(), o = pose; if (!R || !o || R.stub) return; const a = -(o.yaw || 0), c = Math.cos(a), s = Math.sin(a), bx = o.x, bz = o.z, H = her('evhome').frame; haul(W, R, H.x - bx * c - bz * s, H.y - (o.alt || 0), H.z + bx * s - bz * c, a);
    /* and what the water does to her is done to everything else: from in here it comes to the same */ if (o.roll || o.pitch) { q.setFromEuler(e3.set(-(o.pitch || 0), 0, -(o.roll || 0))); v.set(R.frame.x - H.x, R.frame.y - H.y - 3, R.frame.z - H.z).applyQuaternion(q); R.group.position.set(H.x + v.x, H.y + v.y + 3, H.z + v.z); R.group.quaternion.setFromAxisAngle(f.set(0, 1, 0), a).premultiply(q); R.group.updateMatrixWorld(true); } };
  S.town = o => { pose = o ? { roll: 0, pitch: 0, alt: 0, yaw: 0, ...o } : null; S.now = pose; if (!pose) settleLow(); else rock(); };

  /* ---- what the lid leaves on the glass. A box just outside her walls: what is painted on it can only be seen through the windows ---- */
  const wet = { uFilm: { value: 0 }, uWet: { value: 0 }, uT0: { value: 0 } }, glassy = () => { if (box || NODE) return box; const R = her('evhome'); box = new THREE.Mesh(new THREE.BoxGeometry(8.02, 6.2, 11.0).translate(0, 2.7, -5.42), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, ...wet }, vertexShader: 'varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; uniform float uTime, uHdr, uFilm, uWet; varying vec3 vP, vN; ${NOISE} vec3 film(float th){ return .5 + .5 * cos(6.2832 * (th * vec3(1., 1.23, 1.52) + vec3(.02, .36, .60))); }
      void main(){ vec2 q = abs(vN.x) > .5 ? vP.zy : vP.xy; vec3 c = vec3(0.); float a = 0.;
        if (uFilm > .002) { float t = uTime * .5, n = gF2(q * .9 + vec2(t * .3, -t)), m = gF2(q * 2.3 + n * 2.6 + vec2(-t * .4, -t * 1.7)); vec3 o = film(m * 2.6 + n + uTime * .22 + q.y * .25) * vec3(1.05, .88, .72); a = uFilm * (.55 + .45 * smoothstep(.2, .8, m)); c = o * (.24 + .62 * m) * a + vec3(.5, .42, .34) * pow(uFilm, 3.) * .35; }
        if (uWet > .002) { /* drops that sit, and drops that have made up their mind */ for (int i = 0; i < 3; i++) { float s = i == 0 ? 11. : i == 1 ? 23. : 41.; vec2 g = q * s; float col = floor(g.x), sp = i == 0 ? uTime * (.25 + .9 * gH1(vec2(col, 3.))) * step(.45, gH1(vec2(col, 9.))) : 0.; g.y += sp; vec2 id = floor(g), e = fract(g) - .5; float h = gH1(id + float(i) * 17.); if (h < (i == 0 ? .16 : i == 1 ? .20 : .34) * (.3 + .7 * uWet)) { vec2 o_ = (vec2(gH1(id + 5.), gH1(id + 11.)) - .5) * .5; float R = .13 + .20 * gH1(id + 2.), d = length((e - o_) * vec2(1., .82)) / R; if (d < 1.) { vec2 n2 = (e - o_) / R; float li = smoothstep(.2, 1., d) * smoothstep(-.2, .9, -n2.y) , hi = exp(-dot(n2 - vec2(-.35, .45), n2 - vec2(-.35, .45)) * 26.); float k = uWet * smoothstep(1., .82, d) * (i == 2 ? .7 : 1.); c = c * (1. - k * .5) + (vec3(.95, .60, .34) * li * .16 + vec3(1., .85, .66) * hi * .32) * k; a = max(a, k * .30); } } } }
        gl_FragColor = vec4(c, 1.); ${SQUEEZE} gl_FragColor.a = clamp(a, 0., .98); }` })); box.renderOrder = 905; box.frustumCulled = false; box.visible = false; R.group.add(box); return box; };
  S.glass = () => glassy() /* to be got ready before it is wanted (lo-prime.js) */; S.film = k => { filmK = k; }; S.wet = k => { wetK = k; }; S.dusk = (k, sec = 0) => { E.dusk = k; her('evhome')?.K?.night?.(k, sec); };

  /* ---- there, and gone ---- */
  const calm = () => { S.film(0); wet.uFilm.value = 0; }; S.sail = () => { calmly(1); carry(0); S.at = 'sea'; E.out.there = false; S.town(null); calm(); S.wet(0); S.day(S.n || 1); };
  S.day = n => { S.n = n; if (S.at === 'port') return; sky().day(n); if (n === 1) S.dusk(0); };
  /* all seven are at home on the way, and at the quay two places are drawn at once. A phone has enough to do: forty cups and spoons do not throw a shadow of their own then */ let still = null; const calmly = v => { if (!v) { for (const o of still || []) o.castShadow = true; still = null; return; } if (!LITE || still) return; const h = her('evhome'); if (!h?.group || h.stub) return; still = []; h.group.traverse(o => { if (o.isMesh && o.castShadow && !Object.hasOwn(o, 'onBeforeShadow') /* walls that keep the sun out (ev-wheel-sun.js) */) { o.castShadow = false; still.push(o); } }); };
  S.port = () => { calmly(1); const R = L(); S.sky?.on(false); hung = false; S.sky?.day(0); S.town(null); carry(1); S.at = 'port'; E.out.there = false; S.n = 3; calm(); void R; S.dusk(0); };
  let trod = 0, mats = 0; S.home = () => { calmly(0); trod = mats = 0; const R = L(); S.town(null); carry(0); S.at = null; S.n = 0; S.low = null; S.sunK = 1; S.sky?.off(); hung = false; calm(); S.wet(0); wet.uWet.value = 0; E.out.off = E.out.day = null; E.out.shut = true; if (R?.joins) R.joins = null; const h = her('evhome'); if (h?.sun) { h.sun.base = null; if (h.sun.on) h.sun.off(); /* it gives back the light that it found, and that may have been the town's: so before ours is put back, below */ } const D = h?.K?.side; if (D) { D.walk = 0; D.air(0); D.set(0); D.clear(); } if (h?.K) { h.K.swell = 0; h.K.slate8?.(null); h.K.bed?.(false); } for (const o of [box, h?.h?.loRing]) if (o) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } box = null; if (h?.h) h.h.loRing = null; W.setSun(W.room?.outdoors, 1); };

  /* ---- which of her windows is in the picture: only then is there a town behind it ---- */
  const OPEN = [[-3.9, (KWIN.y0 + KWIN.y1) / 2, KWIN.z, .8, -1, 0, 0], [3.9, PORT.y, PORT.z, .3, 1, 0, 0], [-3.9, 2.85 + (WIN.y0 + WIN.y1) / 2, (WIN.z0 + WIN.z1) / 2, 2.2, -1, 0, 1], ...FORE.x.map(x => [x, 2.85 + (FORE.y0 + FORE.y1) / 2, -10.6, .75, 0, -1, 1])], DOORW = [-3.9, 1.0, SIDE.zc, 1.15, -1, 0, 0];
  const looks = () => { const R = W.room; if (!R?.aside) return false; const c = W.cam.position, F = R.frame, x = c.x - F.x, y = c.y - F.y, z = c.z - F.z; if (R.id === 'evhold') return Math.abs(z - EYE.z) < 5.5; if (R.id !== 'evhome') return false; if (x < SIDE.x + .1) return true; /* in the doorway, or on the mat */ W.cam.getWorldDirection(f); const lim = Math.atan(Math.tan(W.cam.fov * PI / 360) * Math.hypot(1, W.cam.aspect)) + .06, up = y > 3.2, stair = y > 2.0 && y < 3.6; for (const o of (R.K?.side?.k > .01 || R.K?.side?.h2 > .01) ? [...OPEN, DOORW] : OPEN) { if (!!o[6] !== up && !stair && !W.shot) continue; v.set(o[0] - x, o[1] - y, o[2] - z); const d = v.length(), inn = -(v.x * o[4] + v.z * o[5]); if (inn > .25) continue; if (d < o[3] || v.dot(f) / d > Math.cos(Math.min(PI, lim + Math.asin(Math.min(1, o[3] / d))))) return true; } return false; };

  S.tick = (t, dt) => {
    const R = W.room, aboard = !!R?.aside, ashore = !!R?.abroad, H = her('evhome'), low = L(); if (!S.at) return; if (LITE && !still) calmly(1); /* she may have been made after she got there */
    /* ---- under way ---- */ const open = S.at === 'sea' && !pose && aboard && !W.intro?.active; if (open !== hung) { hung = open; sky().on(open); } if (S.at === 'sea' && S.sky) S.sky.tick(t, dt);
    /* ---- the town: behind her windows, or all round ---- */ const real = !!low && !low.stub, near = S.at === 'port' || pose; if (pose) rock(); const see = !!near && real && aboard && looks(); seenLow = see ? .3 : Math.max(0, seenLow - dt); const show = !!near && real && aboard && seenLow > 0; if (show && R.joins && !R.joins.includes('low')) R.joins.push('low');
    S.low = near && real && aboard ? low.outdoors : null; if (S.at === 'port' && ashore && R === low) { const p = W.p, F = H.frame, d = Math.hypot(p.x - F.x - SIDE.x, p.z - F.z - SIDE.zc); (low.joins ??= []).length = 0; if (H && !H.stub && (d < (LITE ? 9 : 16) || H.K?.side?.k > .02 && d < 30)) low.joins.push('evhome'); } else if (low?.joins?.length) low.joins.length = 0;
    /* ---- one light for both ---- */ const O = E.out; if (near && real) { const o = low.outdoors; light[0].set(...o.sun).normalize().applyAxisAngle(f.set(0, 1, 0), low.frame.ry); light[1].setRGB(...o.sunCol); O.day = [light[0], O.dayC ??= new THREE.Color()]; O.dayC.copy(light[1]).multiplyScalar(1.05); if (aboard) { if (H.sun) H.sun.base = light; U.uSunDir.value.copy(light[0]); U.uSunCol.value.copy(light[1]); if (o.fog) U.uFog.value.set(o.fog[0] * (pose ? Math.exp((H.frame.y - (pose.alt || 0)) * o.fog[1]) : 1), o.fog[1], 0, 0); /* her own floor stands eight metres up while she is under way, and the mist does not know that */ if (show && t > sunAt) { sunAt = t + (pose ? LITE ? 1.2 : .35 : 2.5); const c = W.cam.position; W.shadows.place(1, c.x, c.y, c.z); } } S.sunK = 1; }
    else { O.day = null; if (S.at === 'sea' && S.n === 3 && S.sky) { const l = S.sky.world.light; if (H.sun) H.sun.base = aboard ? l : null; O.day = l; S.sunK = 1; } else { if (H.sun) H.sun.base = null; S.sunK = S.at === 'sea' && S.n === 2 ? 0 : 1; if (S.n === 2) O.day = O.night_ ??= [V(0, 1, 0), new THREE.Color(.012, .014, .018)]; } }
    O.shut = !(H && !H.stub && W.show.has('evhome'));
    /* ---- on the glass ---- */ const fk = wet.uFilm.value, wk = wet.uWet.value; wet.uFilm.value = fk + (filmK - fk) * Math.min(1, dt * 5); wet.uWet.value = wk + (wetK - wk) * Math.min(1, dt * (wetK > wk ? 2 : .4)); if (fk > .003 || wk > .003 || box) { const b = glassy(); if (b) b.visible = (fk > .003 || wk > .003) && aboard; }
    /* ---- her side door, once there is something on the other side of it ---- */ const D = H?.K?.side; if (D) { const go = S.at === 'port' && real; D.walk = go ? 1 : 0; if (go) { const p = W.p, F = H.frame, d = Math.hypot(p.x - F.x - SIDE.x, p.z - F.z - SIDE.zc), on = Math.abs(p.y - F.y) < 1.5; if (on && d < 2.3 && (aboard || ashore)) D.to(1, .9); else if (d > 4.2) D.to(0, 1.2); } }
    /* ---- nobody goes ashore in their socks, and whoever comes back in is told about the mat ---- */ if (S.at === 'port' && H?.K) { const K = H.K; if (ashore && !trod) { trod = 1; if (!K.shoes) { K.boots(true); W.sfx('thud', .14, { p: 1.5 }); } } else if (aboard && trod) { trod = 0; if (!K.part && mats < WIPE.length) K.chat([['Amankwah', WIPE[mats++]]], .7); } } };
  return S;
}
