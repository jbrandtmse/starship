// The light of the battle, and how much of it anybody has to bear.
//   const L = light(W, S, F)
//   L.begin()                        once a frame, before anything shines.   L.end()  afterwards: whatever has not been asked for again goes out
//   L.add(p, r, g, b, reach, a)      something bright at p (OWN axes) that lights what stands near it: our own hull (the last lamps in the list of ship-hull.js), and whoever else has GLARE in their shader. a: how soon it falls off (.05 at arm's length of a wall, .0005 for something as large as the sky)
//   L.glow(p, r, g, b)               the same light, as it comes in at the glass of the bridge. The brightest of it at any time is a lamp in front of the window
//   L.flash(p, R, k, all)            may this be a flash? R: how large it is, metres. Gives back how much of it may be shown, 0 to 1. Never more than three large ones in a second, and never over all of it, unless it is the end (all); none at all for those who cannot bear it (F.calmly)
//   L.off()                          dark
// For the Qwen, the stones, whoever wants to be lit by all this: put GLARE into the shader and L.u into its uniforms, and add   albedo * glare(place in OWN axes, normal in OWN axes)
import * as THREE from 'three';
import { SPARE } from './ship-hull.js';
const V4 = () => new THREE.Vector4(0, -9e3, 0, .001);
export const GLARE = /* glsl */`uniform vec4 uGl[${SPARE}], uGc[${SPARE}]; vec3 glare(vec3 p, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < ${SPARE}; i++) { vec3 l = uGl[i].xyz - p; float d2 = dot(l, l), r = uGl[i].w; if (d2 > r * r) continue; float w = (1. - d2 / (r * r)) * smoothstep(1., 22., d2) /* nobody is lit by what they carry themselves */; c += uGc[i].rgb * max(dot(n, l) / sqrt(d2 + .01), 0.) * w * w / (1. + d2 * uGc[i].w); } return c; }`;
export function light(W, S, F) {
  const P = Array.from({ length: SPARE }, V4), C = Array.from({ length: SPARE }, V4), L = { u: { uGl: { value: P }, uGc: { value: C } }, big: [] /* when there was a large one */ }, pw = new Float32Array(SPARE), eye = new THREE.Vector3(0, 2, -14), v = new THREE.Vector3(), q = new THREE.Vector3(), last = [-9, -9, -9]; let hull = null, lamp = null, best = 0;
  L.make = () => { hull = W.ship?.getObjectByName('hull')?.material.uniforms; if (!hull) return; const n = hull.uFl.value.length - SPARE; for (let i = 0; i < SPARE; i++) { hull.uFl.value[n + i] = P[i]; hull.uFc.value[n + i] = C[i]; } };
  L.begin = () => { pw.fill(0); best = 0; if (lamp) lamp.k *= .72; };
  L.add = (p, r, g, b, reach, a = .01) => { let i = 0; for (let j = 1; j < SPARE; j++) if (pw[j] < pw[i]) i = j; const k = Math.max(r, g, b); if (k <= pw[i]) return; pw[i] = k; P[i].set(p.x, p.y, p.z, reach); C[i].set(r, g, b, a); };
  L.glow = (p, r, g, b) => { if (W.extView) return; q.copy(p).sub(eye); const d2 = q.lengthSq(), k = Math.max(r, g, b) / (1 + d2 * .0009); if (k <= best || k < .02) return; best = k; if (!lamp) lamp = W.lamp(W.rooms.bridge, { at: [0, 3, -9], c: [1, 1, 1], k: 0, r: 26 }); q.normalize(); if (q.z > -.35) { q.z = -.35; q.normalize(); } if (q.y < .06) { q.y = .06; q.normalize(); } lamp.p.copy(eye).addScaledVector(q, 9); const m = Math.max(r, g, b); lamp.c.setRGB(r / m, g / m, b / m); lamp.k = Math.min(F.calmly ? 60 : 260, k * 400); };
  L.end = () => { for (let i = 0; i < SPARE; i++) if (!pw[i]) { P[i].set(0, -9e3, 0, .001); C[i].set(0, 0, 0, 1); } };
  /* how much of the picture it covers: the third large one within a second is made small */
  L.flash = (p, R, k = 1, all = false) => { const c = W.cam; v.copy(p).applyMatrix4(c.matrixWorldInverse); const z = -v.z; if (z < R * .2 && v.length() > R) return 1; const h = Math.tan(c.fov * Math.PI / 360), y = R / Math.max(z, R * .5) / h, A = Math.min(1, .785 * y * y / c.aspect), out = Math.abs(v.x) > (h * c.aspect + R / Math.max(z, 1)) * z || Math.abs(v.y) > (h + R / Math.max(z, 1)) * z; if (out) return 1; const much = A * k; if (F.calmly) return much > .035 ? .035 / much : 1; if (much < .16) return 1; const t = F.t; if (t - last[0] < 1.02) return .15 / much; last[0] = last[1]; last[1] = last[2]; last[2] = t; L.big.push(t); if (L.big.length > 60) L.big.shift(); return all || much < .42 ? 1 : .42 / much; };
  L.off = () => { L.begin(); L.end(); last.fill(-9); if (lamp) { const i = W.lights.indexOf(lamp); if (i >= 0) W.lights.splice(i, 1); lamp = null; } }; return L;
}
