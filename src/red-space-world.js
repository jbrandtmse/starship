// What happens to the world below while it is being shot at. From up here the camp cannot be seen, but the lake can, if one knows where: a dark spot in the green, near the edge of the world, nine kilometres ahead and a little to starboard.
//   const E = below(W, S, Q)
//   E.camp(i)     a function: where shot i goes (OWN axes), into the water and round it, never the shore where the tents are.   E.at()   the middle of the lake, OWN axes; E.up()   which way is up from it
//   E.strike(i)   one arrives: light under the cloud, then a ring that runs outwards through the cloud and rolls it up, then steam, for some minutes
//   E.tick(t, dt)   E.off()
// The lake, the cloud over it and what the ring does to the cloud are drawn with the world itself (sky.js: uLk, uHt, uHk); the steam that stands up over it is clouds of its own (red-space-ring.js, Q.puff). The place turns with the world, a quarter of a degree in two seconds.
import * as THREE from 'three';
import { SPACE } from './sky.js';
import { LITE } from './device.js';
import { K } from './red-stage.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, D = Math.PI / 180;
export const SEEN = [16.5, 2.2]; // where in the glass it is, from the chair, when the first shot falls: degrees to starboard, degrees up
export function below(W, S, Q, calmly) {
  const E = { on: false }, hits = [], pole = SPACE.uPax.value.clone(), o = V(), a = V(), b = V(); let q0 = null, spin0 = 0, seen = 0;
  /* the place, as a direction from the middle of the world, FIELD axes */ const find = () => { const [az, el] = SEEN, d = V(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D)), B = -S.PC.dot(d), C = S.PC.lengthSq() - K * K, h = B * B - C; q0 = d.multiplyScalar(-B - Math.sqrt(Math.max(h, 0))).sub(S.PC).normalize(); spin0 = SPACE.uSpin.value; };
  const dir = (v = V()) => { if (!q0) find(); return v.copy(q0).applyAxisAngle(pole, SPACE.uSpin.value - spin0); }, spot = (i, v) => { dir(v); a.crossVectors(v, pole).normalize(); b.crossVectors(v, a); const w = i * 2.4 + .6, r = .0055 + .0135 * ((i * .618) % 1); return v.addScaledVector(a, Math.cos(w) * r).addScaledVector(b, Math.sin(w) * r * .6).normalize(); };
  E.up = () => S.ownDir(dir()); E.at = () => S.own(dir(o).multiplyScalar(K).add(S.PC)); E.camp = i => { E.on = true; const v = V(); return () => S.own(spot(i, v).multiplyScalar(K).add(S.PC), v); };
  E.strike = i => { E.on = true; const u = spot(i, V()), p = u.clone().multiplyScalar(K + 30).add(S.PC); Q.glow(p, 1500, [.95, .80, 1.35].map(v => v * (calmly ? .3 : 1)), calmly ? 1.8 : .9); hits.push({ i, t: 0, p, u }); while (hits.length > 8) hits.shift(); /* and what stands up over it */ const n = LITE ? 3 : 7; for (let k = 0; k < n; k++) { const s = V(Math.random() - .5, Math.random() - .5, Math.random() - .5), e = Math.random(), v = u.clone().multiplyScalar(34 + 105 * e).addScaledVector(s, 40 + 60 * e); Q.puff(p.clone().addScaledVector(s, 70), { n: 1, r: [50, 190 + 210 * e], v: 0, dv: v, sec: 16 + 14 * e, a: .85, c: [1.5, 1.1, 2.0], white: 1, slow: .17 }); } };
  E.off = () => { E.on = false; hits.length = 0; seen = 0; q0 = null; SPACE.uHtN.value = 0; SPACE.uLk.value.set(0, 0, 0, 0); for (const k of ['uHt', 'uHk']) for (const v of SPACE[k].value) v.set(0, 0, 0, 0); };
  E.tick = (t, dt) => { if (!E.on || !S.on) return; seen = Math.min(1, seen + dt * 4); const L = SPACE.uLk.value; S.ownDir(dir(o), o); L.set(o.x, o.y, o.z, seen); SPACE.uHtN.value = hits.length ? 1 : 0;
    for (let j = 0; j < 8; j++) { const h = hits[j], A = SPACE.uHt.value[j], k = SPACE.uHk.value[j]; if (!h) { A.set(0, 0, 0, 0); k.set(0, 0, 0, 0); continue; } h.t += dt; const g = h.t; S.ownDir(spot(h.i, o), o); A.set(o.x, o.y, o.z, .004 + .19 * (1 - Math.exp(-g / 8))); k.set(Math.exp(-g * 3.4) * 1.0 + .10 * Math.exp(-g * .5), ss(0, .25, g) * Math.exp(-g / 6.5), ss(.05, .9, g) * Math.exp(-g / 34), ss(.7, 4, g) * Math.exp(-g / 75)); } };
  return E;
}
