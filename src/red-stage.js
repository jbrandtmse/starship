// The stage of the red alert. The USS Claude cannot move: one can walk about in her. So when she moves, everything else does: the world below, its ring, the sun, the stars, and whoever is out there. All of it is put back to the last number afterwards.
//   const S = stage(W)
//   S.begin(), S.end()     takes the sky over, and gives it back exactly as it was
//   Two sets of axes. FIELD: metres, the origin is where the ship lies on an ordinary day, axes as in the ship on an ordinary day (-z ahead, +y up). The middle of the world is at S.PC, its ring lies about S.N. OWN: the ship's own, in which everything is drawn: her bow is -z whatever she does.
//   S.ship, S.hawk         { p, q, v }: where they are in the field, which way they are turned (-z ahead), how fast. Written by the film (red-film.js); read by everybody
//   S.world                a group in FIELD axes: whatever is put into it with a place in the field is drawn in the right place.   S.bird   the same for the enemy: a group in HER axes (-z her beak)
//   S.own(v), S.field(v)   a place of the field in the ship's own axes, and back (new vector, or into the second).   S.ownDir(v)   a direction.   S.hawkAt(x, y, z)   a place on the enemy, in OWN axes
//   S.apply()              after the film has moved them: everything follows
//   S.ring(p)              where a place of the field is in the ring: { r: radii from the middle, h: metres above its plane }.   S.along(r, h, a)  the other way round: a, metres along it from abreast of where the ship lies
import * as THREE from 'three';
import { SPACE } from './sky.js';
import { LITE } from './device.js';
import { PORTS } from './ship-hull.js';
export const K = 12000 /* metres to one radius of the world, as in fly.js */, BOW = { tips: [[-23.3, -5.3, -150.2], [23.3, -5.3, -150.2]], tubes: PORTS.map(([x, y, z]) => [x, y, z - 1.1]), mid: [0, -8, 80] } /* on our own ship: the tips of the fork, the mouths of the four tubes at the root of it (1 and 2 below, 3 and 4 above, odd ones to port), the middle of her */;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KEYS = ['uPc', 'uSunD', 'uRingN', 'uPax', 'uStM', 'uStV', 'uFwd'];
export function stage(W) {
  const day = { pc: SPACE.uPc.value.clone().multiplyScalar(K), sun: SPACE.uSunD.value.clone(), n: SPACE.uRingN.value.clone(), pax: SPACE.uPax.value.clone(), stm: SPACE.uStM.value.clone() }, unit = () => ({ p: V(), q: new THREE.Quaternion(), v: V() }), S = { on: false, ship: unit(), hawk: unit(), world: new THREE.Group(), bird: new THREE.Group(), PC: day.pc.clone(), N: day.n.clone(), SUN: day.sun.clone(), n: 0 };
  S.world.name = 'the field'; S.bird.name = 'the enemy'; S.world.matrixAutoUpdate = S.bird.matrixAutoUpdate = false; S.world.visible = S.bird.visible = false; S.O = V().copy(S.PC).negate(); S.O.addScaledVector(S.N, -S.O.dot(S.N)).normalize(); S.T = V().crossVectors(S.N, S.O);
  const iq = new THREE.Quaternion(), m3 = new THREE.Matrix3(), m4 = new THREE.Matrix4(), one = V(1, 1, 1), a = V(); let was = null, shaded = null, moved = false; const litAt = new THREE.Quaternion();
  S.own = (v, o = V()) => o.copy(v).sub(S.ship.p).applyQuaternion(iq); S.ownDir = (v, o = V()) => o.copy(v).applyQuaternion(iq); S.field = (v, o = V()) => o.copy(v).applyQuaternion(S.ship.q).add(S.ship.p);
  S.hawkAt = (x, y, z, o = V()) => S.own(o.set(x, y, z).applyQuaternion(S.hawk.q).add(S.hawk.p), o);
  S.ring = p => { a.copy(p).sub(S.PC); const h = a.dot(S.N); a.addScaledVector(S.N, -h); return { r: a.length() / K, h }; }; S.along = (r, h, m = 0, o = V()) => { const g = m / (r * K); return o.copy(S.PC).addScaledVector(S.O, Math.cos(g) * r * K).addScaledVector(S.T, Math.sin(g) * r * K).addScaledVector(S.N, h); };
  S.apply = () => {
    if (!S.on) return; const { p, q } = S.ship; iq.copy(q).invert(); SPACE.uPc.value.copy(S.PC).sub(p).applyQuaternion(iq).divideScalar(K); SPACE.uSunD.value.copy(S.SUN).applyQuaternion(iq); SPACE.uRingN.value.copy(S.N).applyQuaternion(iq); SPACE.uPax.value.copy(day.pax).applyQuaternion(iq); m3.setFromMatrix4(m4.makeRotationFromQuaternion(q)); SPACE.uStM.value.copy(day.stm).multiply(m3);
    S.world.matrix.compose(a.copy(p).negate().applyQuaternion(iq), iq, one); S.world.matrixWorldNeedsUpdate = true; S.bird.matrix.compose(S.hawk.p, S.hawk.q, one).premultiply(S.world.matrix); S.bird.matrixWorldNeedsUpdate = true;
    /* her own shadows on her own hull follow the sun, a few times a second */ if (S.n++ % (LITE ? 9 : 4) === 0 && W.ship?.visible && (!shaded || shaded.distanceTo(SPACE.uSunD.value) > .02)) { (shaded ??= V()).copy(SPACE.uSunD.value); W.shipShade?.(1); }
  };
  /* the light that our own ship gathers from the sky (ship-look.js, Gather: a hundred times all of her) is not taken again in every frame in which she moves, only where the picture is cut and she has turned. true: it is time (red.js) */ S.turned = () => S.on && litAt.angleTo(S.ship.q) > .3 && !!litAt.copy(S.ship.q);
  S.begin = () => { if (S.on) return; was = KEYS.map(k => [k, SPACE[k].value.clone()]); for (const u of [S.ship, S.hawk]) { u.p.set(0, 0, 0); u.q.identity(); u.v.set(0, 0, 0); } S.on = true; S.n = 0; shaded = null; moved = W.skyMoves; W.skyMoves = true; litAt.identity(); W.scene.add(S.world, S.bird); S.world.visible = S.bird.visible = true; S.apply(); };
  S.end = () => { if (!S.on) return; S.on = false; W.skyMoves = moved; for (const [k, v] of was) SPACE[k].value.copy(v); was = null; S.world.visible = S.bird.visible = false; W.scene.remove(S.world, S.bird); if (shaded) W.shipShade?.(1); shaded = null; };
  return S;
}

/* ---- ways through the field ---- */
const cub = (T, Y, v0, v1) => { // natural cubic through values at given times
  const n = T.length, h = [], a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), r = new Float64Array(n); for (let i = 0; i < n - 1; i++) h.push(T[i + 1] - T[i]); for (let i = 1; i < n - 1; i++) { a[i] = h[i - 1]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i]; r[i] = 6 * ((Y[i + 1] - Y[i]) / h[i] - (Y[i] - Y[i - 1]) / h[i - 1]); }
  b[0] = v0 === undefined ? 1 : 2 * h[0]; if (v0 !== undefined) { c[0] = h[0]; r[0] = 6 * ((Y[1] - Y[0]) / h[0] - v0); } b[n - 1] = v1 === undefined ? 1 : 2 * h[n - 2]; if (v1 !== undefined) { a[n - 1] = h[n - 2]; r[n - 1] = 6 * (v1 - (Y[n - 1] - Y[n - 2]) / h[n - 2]); } for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; r[i] -= w * r[i - 1]; } const m = new Float64Array(n); m[n - 1] = r[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) m[i] = (r[i] - c[i] * m[i + 1]) / b[i];
  return t => { if (t <= T[0]) { const s = (Y[1] - Y[0]) / h[0] - h[0] * (2 * m[0] + m[1]) / 6; return Y[0] + s * (t - T[0]); } if (t >= T[n - 1]) { const k = n - 2, s = (Y[n - 1] - Y[k]) / h[k] + h[k] * (m[k] + 2 * m[n - 1]) / 6; return Y[n - 1] + s * (t - T[n - 1]); } let i = 0; while (t > T[i + 1]) i++; const H = h[i], A = (T[i + 1] - t) / H, B = 1 - A; return A * Y[i] + B * Y[i + 1] + ((A * A * A - A) * m[i] + (B * B * B - B) * m[i + 1]) * H * H / 6; }; };
/* way([[t, x, y, z], ...], { v0, v1, bank, up, face })   through these places at these times, and on in the same direction after them. put(t, unit) writes place, turn and speed: the nose where it is going (or at face(t)), leaning into the turn by 'bank' */
export function way(L, o = {}) {
  const T = L.map(l => l[0]), f = [1, 2, 3].map(k => cub(T, L.map(l => l[k]), o.v0?.[k - 1], o.v1?.[k - 1])), at = (t, v = V()) => v.set(f[0](t), f[1](t), f[2](t)), up0 = V(...(o.up || [0, 1, 0])), a = V(), b = V(), c = V(), d = V(), u = V(), m = new THREE.Matrix4(), O = V();
  return { at, sec: T.at(-1), put(t, U) { at(t, U.p); at(t - .05, a); at(t + .05, b); U.v.subVectors(b, a).multiplyScalar(10); c.addVectors(a, b).addScaledVector(U.p, -2).multiplyScalar(400); /* how it is being pulled */ d.copy(o.face?.(t, U) || U.v); if (d.lengthSq() < 1e-6) d.set(0, 0, -1); d.normalize(); u.copy(o.upAt ? o.upAt(t) : up0).addScaledVector(c, (o.bank ?? 1) * .02); if (Math.abs(u.dot(d)) > .999 * u.length()) u.add(V(.1, .1, .1)); m.lookAt(O, d, u); U.q.setFromRotationMatrix(m); if (o.roll) U.q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), o.roll(t))); } };
}
export const rest = (p, dir, up = [0, 1, 0]) => ({ put(t, U) { U.p.set(...p); U.v.set(0, 0, 0); U.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(V(), V(...dir), V(...up))); } });
