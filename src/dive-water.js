// Under the lake, the water itself: what it does to light. Every surface down there asks the same few questions of it: how much of the day comes
// down this far, what the ripples draw with it, what the lamps and the stones add, and how much is left of a colour by the time it reaches the eye.
// Red goes first. Nothing fades to black or to grey: it sinks into the blue that is between here and there.
// Places are the lake's own: x and z as in planet-land.js, y = 0 at the surface.
import * as THREE from 'three';
import { U, SQUEEZE, patch } from './core.js';
import { LITE, TINY } from './device.js';
import { PU, SHOAL, GLSL } from './planet-shade.js';
import { HEAVENS, SU } from './planet-sky.js';
import { TONES } from './planet-lamps.js';
import { HEART } from './planet-glow.js';
import { macro } from './planet-land.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);
export const MOUTH = [-37, -18.5, -211], INTO = V(-.46, -.34, -.82).normalize(); // the arch at the foot of the drowned cliff, and which way it leads
export const DU = {
  uLgt: { value: V(0, 1, 0) } /* towards the light, once it is in the water */, uLgE: { value: V() }, uSkE: { value: V() }, uKc: { value: V(.098, .0430, .0345) } /* what is lost in a metre on the way to the eye */, uKd: { value: V(.086, .0510, .0310) } /* and on the way down */, uInS: { value: V(.0010, .0049, .0068) },
  uOwn: { value: V() } /* the water's own light, which is never quite nothing */, uNgt: { value: 0 }, uUnd: { value: 0 }, uSplit: { value: 0 }, uBub: { value: v4(0, 0, 0, 1) }, uSlo: { value: 0 }, uDry: { value: 0 }, uBoat: { value: v4() } /* where she is, and how fast */, uBoV: { value: V() },
  uLmP: { value: [v4(), v4()] }, uLmD: { value: [V(0, 0, -1), V(0, 0, -1)] }, uLmC: { value: V() }, uWk: { value: .2 } /* how awake the stones are */, uWkT: { value: 0 } /* and what they have been told */, uGlo: { value: null }, uHor: { value: new Float32Array(32) }, uFar: { value: 1 }, uGr: { value: 0 } /* the light of the great one, wherever it is */, uGrP: { value: V(0, -150, -400) } };
/* the lake's own uniforms for its notes are shared, so that a note played on the shore is seen down here, and the other way round */
export const NU = { uPu: { value: Array.from({ length: 6 }, () => v4(0, 0, -999, 0)) }, uPk: { value: new Float32Array(6) }, uTone: { value: TONES.map(c => V(...c)) } };
export const share = lake => { NU.uPu.value = lake.u.uPu.value; NU.uPk.value = lake.u.uPk.value; };
export const all = () => ({ ...U, uNz: PU.uNz, uOrg: PU.uOrg, uLand: PU.uLand, uAlb: PU.uAlb, uNrm: PU.uNrm, ...DU, ...NU });

const f = v => v.toFixed(3), N = TINY ? 2 : LITE ? 3 : 6, AT = [[4, 11], [3, 9, 22], [2.2, 5.5, 10.5, 18, 30, 48]][TINY ? 0 : LITE ? 1 : 2];
export const SEA = /* glsl */`
#ifndef DV_SKY
uniform sampler2D uNz; uniform vec3 uOrg;
#endif
uniform sampler2D uGlo; uniform vec3 uLgt, uLgE, uSkE, uKc, uKd, uInS, uOwn, uLmC, uBoV, uGrP; uniform float uNgt, uUnd, uSplit, uWk, uWkT, uSlo, uGr; uniform vec4 uBub, uBoat, uLmP[2], uPu[6]; uniform vec3 uLmD[2], uTone[3]; uniform float uPk[6];
#define dC (cameraPosition - uOrg)
// 1 in the open lake, 0 where there is a mountain overhead
float openT(vec3 p){ float s = dot(p - vec3(${MOUTH.map(f)}), vec3(${INTO.toArray().map(f)})); return 1. - smoothstep(-7., 26., s) * smoothstep(-9., -17., p.y + max(0., s) * .1); }
float swell(vec2 p){ return (sin(p.x * 1.9 + uTime * 1.6) * .5 + sin(p.y * 2.7 - uTime * 1.25 + p.x) * .32 + sin((p.x - p.y) * 5.3 + uTime * 2.9) * .13) * (.020 + uSlo); }
// where the line of sight leaves the glass, is there air or water?
float outAt(vec3 v){ vec3 o = dC - uBub.xyz; float b = dot(o, v); return -b + sqrt(max(b * b - dot(o, o) + uBub.w * uBub.w, 0.)); }
float airAt(vec3 v){ vec3 e = dC + v * outAt(v); return e.y - swell(e.xz); }
vec3 exq(vec3 k, float s){ k = mix(k, vec3(1e-3), vec3(lessThan(abs(k), vec3(1e-3)))); return (1. - exp(-k * s)) / k; }
// light drawn into a net by the ripples
float webT(vec2 p, float s, float t){ float a = texture2D(uNz, p / s + vec2(t, t * .7)).b, b = texture2D(uNz, p / (s * 1.31) - vec2(t * .8, -t) + .4).b; return pow(max(1. - min(a, b) * 1.32, 0.), 5.); }
vec2 upTo(vec3 p){ return p.xz + uLgt.xz * (-p.y / max(uLgt.y, .2)); } // where the light that gets here came in
// the shafts: one picture on the surface, carried down along the light
float shaftT(vec3 p){ vec2 q = upTo(p); float d = -p.y, a = textureLod(uNz, q / 57. + uTime * vec2(.0030, .0019), 0.).r, b = textureLod(uNz, q / 17.3 - uTime * vec2(.0060, -.0044), 3.).g, c = textureLod(uNz, q / 8.3 + uTime * vec2(.0090, .0070), 3.).r; float m = smoothstep(.06, .66, b * .60 + c * .40) * smoothstep(.36, .64, a); return mix(.50 + 1.55 * m, 1., smoothstep(12., 48., d)); }
vec3 dayT(vec3 p){ return exp(-uKd * max(-p.y, 0.)) * openT(p); }
vec3 sunT(vec3 p){ float d = max(-p.y, 0.); vec2 q = upTo(p); float fl = exp(-d * .085), c = webT(q, 3.1 + d * .16, uTime * .021) * 3.4 + webT(q + 31., 1.27 + d * .10, uTime * .034) * 2.0 * smoothstep(9., 1., d); return uLgE * dayT(p) * mix(shaftT(p), 1., .35) * (mix(1., .50 + c, fl * .92)); }
vec3 lampT(vec3 p, vec3 n){ vec3 s = vec3(0.); for (int i = 0; i < 2; i++) { vec3 q = p - uLmP[i].xyz; float l = length(q); q /= max(l, .01); float c = dot(q, uLmD[i]), k = smoothstep(.70, .93, c) * (.42 + .58 * smoothstep(.90, .995, c)) + .012; s += k * uLmP[i].w / (l * l * .32 + 5.) * exp(-uKc * l) * max(dot(n, -q) * .85 + .15, 0.); } return s * uLmC; }
// the slow breath that goes round among the stones, seen from the shore as well (planet-glow.js)
float breathT(vec2 p, float h){ float b = .5 + .5 * sin(uTime * .62 - length(p - vec2(${HEART.map(f)})) * .050 + h * 1.1); return .10 + .90 * b * b; }
// a note runs out as a ring, and what it passes goes on shining for a while
vec3 noteT(vec2 p, float h){ vec3 c = vec3(0.); for (int i = 0; i < 6; i++) { float a = uTime - uPu[i].z; if (a < 0. || a > 16. || uPk[i] <= 0.) continue; float t = uPu[i].w, sp = t < .5 ? 8.5 : t < 1.5 ? 13. : 19., x = a - length(p - uPu[i].xy) / sp - h * .35; if (x < 0.) continue; c += uTone[int(t + .5)] * uPk[i] * smoothstep(0., .22, x) * (exp(-x * .62) + .5 * exp(-pow(x - 3.1, 2.) * 1.6)); } return c; }
// the day in the water, looking in a direction, for s metres
vec3 dayV(vec3 v, float s){ vec3 C = dC, k = uKc - uKd * v.y, top = exp(-uKd * max(-C.y, 0.)); float mu = max(dot(v, uLgt), 0.), ph = .62 + 1.5 * mu * mu * mu * mu; vec3 F = exq(k, s), sum = F;
#ifdef SHAFTS
  float a[${N + 1}]; ${[...AT, 400].map((d, i) => `a[${i}] = ${d.toFixed(1)};`).join(' ')} vec3 was = vec3(0.); sum = vec3(0.); for (int i = 0; i < ${N}; i++) { if (i > 0 && a[i - 1] > s) break; float e = i == ${N - 1} ? s : min(s, (a[i] + a[i + 1]) * .5); vec3 E = exq(k, e), q = C + v * min(a[i], s); q.y = min(q.y, 0.); sum += (E - was) * shaftT(q); was = E; }
#endif
  return uInS * top * (uSkE * F * (.9 + .25 * v.y) + uLgE * sum * ph); }
vec3 ownV(vec3 v, float s){ return uOwn * (1. - exp(-vec3(.030, .024, .021) * s)) * (.78 + .30 * v.y); }
vec3 veilT(vec3 v, float s, float o){ return dayV(v, s) * o + ownV(v, s); }
/* c, seen from here through the water that lies between. dry: how much of the way is through the air of a cabin. Only the part of the way that lies under the open lake has any day in it */
vec3 seaT(vec3 c, vec3 p, float dry){ vec3 C = dC, q = p - C; float l = length(q), s = max(l - dry, 0.); vec3 v = q / max(l, 1e-3); float oc = openT(C), op = openT(p); vec3 day;
  if (abs(oc - op) < .02) day = oc < .01 ? vec3(0.) : dayV(v, s) * oc; else { float a = dot(C - vec3(${MOUTH.map(f)}), vec3(${INTO.toArray().map(f)})), b = dot(p - vec3(${MOUTH.map(f)}), vec3(${INTO.toArray().map(f)})), t = clamp((10. - a) / (abs(b - a) < .1 ? .1 : b - a), 0., 1.); day = oc > op ? dayV(v, mix(s * t, s, op / max(oc, .01))) * oc : dayV(v, s * (1. - t) + .01) * op * exp(-uKc * s * t); }
  return c * exp(-uKc * s) + day + ownV(v, s); }
`;
export const HEAD = `precision highp float; uniform float uTime, uHdr; ${SEA}`;
export const VERT = 'uniform vec3 uOrg; varying vec3 vP, vN; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz - uOrg; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP + uOrg, 1.); }';
export const END = `gl_FragColor = vec4(c, 1.); ${SQUEEZE}`;
export const sea = ({ shafts = 1, uniforms, defines, ...o } = {}) => new THREE.ShaderMaterial({ toneMapped: false, ...o, uniforms: { ...all(), ...uniforms }, defines: { ...(shafts ? { SHAFTS: '' } : {}), ...defines } });

/* how high the land stands round the lake, seen from the middle of it: from below, the sky is a round window with hills along the edge */
export function horizon() { const h = DU.uHor.value; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a); let m = .02; for (let r = 70; r < 620; r += 6) m = Math.max(m, Math.atan2(macro(-22 + s * r, -120 + c * r), r)); h[i] = Math.sin(m); } }

/* the surface from below, and the end of sight. The window overhead is all of the sky; round it the lake sees only itself */
export function lid() {
  const m = sea({ side: THREE.DoubleSide, uniforms: { ...PU, ...SU }, defines: { DV_SKY: '' }, vertexShader: VERT, fragmentShader: `precision highp float; uniform float uTime, uHdr; uniform vec3 uSunCol; uniform float uHor[32]; ${GLSL} ${HEAVENS} ${SEA} varying vec3 vP;
    void main(){ vec3 p = vP, q = p - dC; float l = length(q); vec3 v = q / l; float f1 = smoothstep(70., 10., l), f2 = smoothstep(18., 3., l);
      vec2 s = (texture2D(uNz, p.xz / 13. + uTime * vec2(-.016, .006)).ra - .5) * .20 + (texture2D(uNz, p.xz / 4.3 + uTime * vec2(-.041, .024)).ra - .5) * .22 * f1 + (texture2D(uNz, p.zx / 1.37 + uTime * vec2(-.10, .05)).ra - .5) * .12 * f2; float dB = length(p.xz - uBoat.xz); s += normalize(p.xz - uBoat.xz + 1e-3) * sin(dB * 7. - uTime * 5.) * .22 * exp(-dB * .55) * smoothstep(-2.6, -.6, uBoat.y);
      vec3 n = normalize(vec3(s.x, -1., s.y)); float ci = max(-dot(v, n), 0.), s2 = 1.7689 * (1. - ci * ci); vec3 r = reflect(v, n); r.y = min(r.y, -.02); vec3 below = veilT(normalize(r), 90., openT(p)); { float d = 8. / max(-r.y, .1); vec2 e = p.xz + r.xz * d; below += noteT(e, 0.) * .05; } vec3 c = below;
      if (s2 < 1.) { float ct = sqrt(1. - s2), rs = (1.33 * ci - ct) / (1.33 * ci + ct), rp = (ci - 1.33 * ct) / (ci + 1.33 * ct), F = .5 * (rs * rs + rp * rp); vec3 t = normalize(1.33 * v + (1.33 * ci - ct) * n); t.y = max(t.y, .004); float az = mod((atan(t.x, -t.z) / 6.2831853 + 1.) * 32., 32.); int i = int(az); float h = mix(uHor[i], uHor[(i + 1) % 32], fract(az)); h += (texture2D(uNz, vec2(az * .06, .3)).r - .5) * .10 * smoothstep(.02, .3, h);
        vec3 sky = heaven(t, .12); vec3 land = mix(vec3(.17, .135, .10), vec3(.085, .10, .04), smoothstep(.30, .12, h)) * (uSunCol * .16 + .10 * uDk) + skyT(vec3(t.x, .05, t.z)) * .20; sky = mix(land, sky, smoothstep(h - .02, h + .02, t.y)); c = mix(sky, below, F); }
      c = seaT(c, p, 0.); ${END} }` });
  const g = new THREE.PlaneGeometry(900, 900, 1, 1).rotateX(Math.PI / 2), me = new THREE.Mesh(g, m); me.frustumCulled = false; me.name = 'lid'; me.renderOrder = -19; return me;
}
export function depths() { const m = sea({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `${HEAD} varying vec3 vD; void main(){ vec3 v = normalize(vD); vec3 c = veilT(v, v.y > .02 ? min(170., -dC.y / v.y) : 170., openT(dC + v * 24.)); ${END} }` }), me = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), m); me.frustumCulled = false; me.name = 'depths'; me.renderOrder = -12; return me; }

/* specks. There is always something adrift in a lake: by day it is dust in the light, in front of the lamps it is snow, and after dark it shines where it is stirred */
export function specks() { const n = TINY ? 260 : LITE ? 520 : 1500, A = new Float32Array(n * 4); let s = 19; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n * 4; i++) A[i] = r(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4));
  const m = sea({ shafts: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 900 } }, vertexShader: `attribute vec4 aA; uniform float uTime, uH;\n${SEA} varying vec4 vC; void main(){ const float B = 26.; vec3 C = dC, d = vec3(sin(uTime * .11 + aA.w * 40.), -.25 * uTime * (.2 + aA.w) , cos(uTime * .09 + aA.w * 60.)) * vec3(.7, .12, .7); vec3 p = mod(aA.xyz * B + d - C, B) - B * .5 + C; vec3 e = p - C; float l = length(e); vec3 b = p - uBoat.xyz; float bl = length(b); p += b / max(bl, .1) * max(0., 2.3 - bl) * .8; float inn = step(p.y, -.05) * smoothstep(B * .5, B * .34, max(abs(e.x), max(abs(e.y), abs(e.z)))) * smoothstep(.9, 2.2, length(p - uBub.xyz));
      vec3 c = (uSkE * .5 + uLgE * shaftT(p) * .32) * dayT(p) * .30 + lampT(p, normalize(C - p)) * .16; float st = smoothstep(4.6, 1.6, bl) * min(1., uBoat.w * .28); c += vec3(.05, .55, .75) * st * uNgt * (.25 + aA.w) * 1.4 + vec3(.05, .30, .34) * uNgt * pow(aA.w, 14.) * .5; c += noteT(p.xz, aA.w) * .22 * pow(aA.w, 3.); c += vec3(1., .72, .34) * uGr * exp(-length(p - uGrP) / 46.) * .5 * aA.w; vC = vec4(c * exp(-uKc * l), inn); vec4 w = viewMatrix * vec4(p + uOrg, 1.); gl_Position = projectionMatrix * w; float z = (.011 + .024 * aA.w * aA.w) * uH / max(-w.z, .4), q = clamp(z, 1.6, 9.); vC.a *= min(1., z * z / (q * q) * 1.6); gl_PointSize = q; if (inn < .01) gl_Position = vec4(2., 2., 2., 1.); }`, fragmentShader: `uniform float uHdr; varying vec4 vC; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(vC.rgb * vC.a * (1. - r) * (1. - r) * 1.7, 1.); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; p.name = 'specks'; return p; }

/* bubbles: a pool of them, let go one at a time, wobbling up to the surface or to a roof */
export class Bubbles { constructor() { const n = this.n = LITE ? 90 : 220; this.i = 0; const A = this.A = new THREE.BufferAttribute(new Float32Array(n * 4).fill(-99), 4), B = this.B = new THREE.BufferAttribute(new Float32Array(n * 4), 4), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aA', A); g.setAttribute('aB', B); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage);
    this.m = new THREE.Points(g, sea({ shafts: 0, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uH: { value: 900 } }, vertexShader: `attribute vec4 aA, aB; uniform float uTime, uH;\n${SEA} varying vec4 vC; varying float vR; void main(){ float t = uTime - aA.w; vec3 p = aA.xyz + vec3(aB.x, 0., aB.y) * (1. - exp(-t * 1.6)); float rise = (.9 + 3.2 * sqrt(aB.z)) * max(t - .1, 0.); p.y += rise; p.xz += vec2(sin(t * 7. + aB.w * 40.), cos(t * 6.1 + aB.w * 70.)) * .045 * min(t, 1.) * (1. + aB.z * 6.); float on = step(0., t) * step(t, 26.) * smoothstep(-.02, -.2, p.y) * smoothstep(0., .1, t); float l = length(p - dC); vec3 day = uSkE * dayT(p) * .55 + uLgE * dayT(p) * .20; vC = vec4((day + lampT(p, normalize(dC - p)) * .5 + uOwn * 2. + vec3(.02, .30, .36) * uNgt * .25) * exp(-uKc * l), on * exp(-l * .02)); vR = aB.w; vec4 w = viewMatrix * vec4(p + uOrg, 1.); gl_Position = projectionMatrix * w; float z = aB.z * 2.2 * uH / max(-w.z, .3); gl_PointSize = clamp(z, 1.5, 70.); vC.a *= min(1., z / 1.5) * smoothstep(.35, .9, -w.z); if (on < .01) gl_Position = vec4(2., 2., 2., 1.); }`, fragmentShader: `varying vec4 vC; varying float vR; void main(){ vec2 q = gl_PointCoord * 2. - 1.; q.x *= 1.08; float r = length(q); if (r > 1.) discard; float rim = smoothstep(.55, .95, r) * smoothstep(1., .93, r), sp = smoothstep(.22, .05, length(q - vec2(-.34, -.42))) + .5 * smoothstep(.16, .04, length(q - vec2(.36, .40))); float a = (rim * .75 + .05) * vC.a; gl_FragColor = vec4(vC.rgb * (rim * 1.5 + sp * 2.6 + .10) * vC.a, a * .35); }` })); this.m.frustumCulled = false; this.m.renderOrder = 8; this.m.name = 'bubbles'; }
  let(x, y, z, r = .02, vx = 0, vz = 0) { const i = this.i++ % this.n; this.A.setXYZW(i, x, y, z, U.uTime.value); this.B.setXYZW(i, vx, vz, r, Math.random()); this.A.needsUpdate = this.B.needsUpdate = true; } }

/* the light the lamps leave in the water in front of them. Two cones seen from behind or from the side, brighter where one looks along them */
export function beams() { const G = new THREE.Group(), g = new THREE.CylinderGeometry(.09, 4.6, 15, 40, 12, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2).rotateY(Math.PI); G.name = 'beams'; // from the lamp towards -z
  for (let i = 0; i < 2; i++) { const m = sea({ shafts: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'uniform vec3 uOrg; varying vec3 vP, vN; varying float vZ; void main(){ vZ = -position.z; vP = (modelMatrix * vec4(position, 1.)).xyz - uOrg; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP + uOrg, 1.); }', fragmentShader: `${HEAD} uniform float uK; varying vec3 vP, vN; varying float vZ; void main(){ vec3 q = vP - dC; float l = length(q); vec3 v = q / l; float e = abs(dot(normalize(vN), v)), t = vZ / 15.; float n = textureLod(uNz, vP.xz * .11 + vP.y * .07 + uTime * .006, 1.).r; float a = pow(e, 2.2) * (1. - t) * (1. - t) * smoothstep(0., .03, t) / (1. + vZ * .30) * smoothstep(.6, 3.4, l) * (.45 + 1.1 * n); vec3 c = uLmC * a * uK * exp(-uKc * (vZ + l)) ; ${END} }` }), me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 6; G.add(me); } return G; }

/* the moment of going under. The world above and the world below are both in the picture, one on each side of the line the water draws on the glass.
   What is under water is drawn first, and she herself; then this sheet clears the way for the air above the line, and shuts it below, just outside the glass */
export function divide() { const m = new THREE.ShaderMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth, uniforms: { ...all(), uNF: { value: new THREE.Vector2(.1, 1200) } }, vertexShader: 'varying vec3 vD; void main(){ vec4 a = inverse(projectionMatrix) * vec4(position.xy, 1., 1.); vD = a.xyz / a.w; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `${HEAD} uniform vec2 uNF; varying vec3 vD; void main(){ vec3 e = normalize(vD), v = transpose(mat3(viewMatrix)) * e; gl_FragColor = vec4(0.); float z = -e.z * (outAt(v) + .035); gl_FragDepth = airAt(v) > 0. ? 1. : uNF.y * (z - uNF.x) / (z * (uNF.y - uNF.x)); }` }); const me = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); me.frustumCulled = false; me.renderOrder = -10; me.visible = false; me.name = 'divide'; return me; }

/* there is no lake inside her: where she sits in it, the surface has a hole of her shape. (x, z, and which way she points; how high the water stands on her) */
export const HOLE = { uHole: { value: v4(0, 0, 1, 0) }, uHoleY: { value: -9 } };
export function pierce(lake) { const m = lake.mat, f = m.fragmentShader, a = 'void main(){ vec3 q = vL - uCam;'; Object.assign(m.uniforms, HOLE); m.fragmentShader = f.replace(a, `uniform vec4 uHole; uniform float uHoleY; void main(){ { vec2 e = vL.xz - uHole.xy; e = vec2(e.x * uHole.z - e.y * uHole.w, e.x * uHole.w + e.y * uHole.z); float r2 = 1.19 - (uHoleY - .10) * (uHoleY - .10); if (r2 > 0. && (dot(e + vec2(0., .55), e + vec2(0., .55)) < r2 || abs(e.x) < .86 && e.y > -.3 && e.y < .12 && r2 > .2)) discard; } vec3 q = vL - uCam;`); if (f === m.fragmentShader) console.warn('dive: the lake in planet-water.js has changed'); }

/* anything made of the ship's own materials that goes into the water: herself, her jetty, Philippa. Above, it is seen from the air with its foot in the lake; below, it belongs to the lake */
const L = THREE.ShaderChunk.lights_fragment_begin.replace('directLight.color = uSunCol;', 'directLight.color = dvSun;').replace('if (uRo > .5) { scE = mix(uGnd, uSky, scN.y * .5 + .5) * PI; }', 'if (uRo > .5) { scE = dvAmb(scN) * PI; }');
export const wet = (m, key, o = {}) => { if (!L.includes('dvSun') || !L.includes('dvAmb')) console.warn('dive: the light shader in core.js has changed'); const lit = m.isMeshStandardMaterial; return patch(m, s => { Object.assign(s.uniforms, all(), o.uniforms || {});
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uOrg; uniform float uUnd, uSplit; varying vec3 vWe; ${SHOAL}`).replace('#include <project_vertex>', `vec4 dvW = modelMatrix * vec4(transformed, 1.); vWe = dvW.xyz - uOrg; if (uUnd < .5 && uSplit < .5) dvW.y = uOrg.y + shoal(vWe, cameraPosition - uOrg); vec4 mvPosition = viewMatrix * dvW; gl_Position = projectionMatrix * mvPosition;`);
  let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWe; uniform float uDry;\n${SEA}\nfloat dvU = 0.; ${lit ? 'vec3 dvSun = vec3(0.); vec3 dvAmb(vec3 n);' : ''}`).replace('void main() {', `${lit ? 'vec3 dvAmb(vec3 n){ vec3 a = mix(uGnd, uSky, n.y * .5 + .5); if (vWe.y < 0.) { vec3 d = dayT(vWe); a = mix(a * d, uSkE * d * (.42 + .40 * n.y) + uOwn * 1.3, max(dvU, smoothstep(0., -.6, vWe.y))); } return a; }' : ''}\nvoid main() { dvU = uSplit > .5 ? step(airAt(normalize(vWe - dC)), 0.) : uUnd; ${lit ? 'dvSun = vWe.y < 0. ? sunT(vWe) * .8 : uSunCol;' : ''}`)
    .replace('#include <tonemapping_fragment>', `if (dvU > .5) gl_FragColor.rgb = seaT(gl_FragColor.rgb, vWe, uDry); else if (vWe.y < 0.) { vec3 vd = normalize(vWe - dC); float up = max(.35, sqrt(1. - (1. - vd.y * vd.y) / 1.77)); gl_FragColor.rgb = gl_FragColor.rgb * exp(vWe.y * (.9 / up) * vec3(.42, .155, .125)) + vec3(.0030, .0145, .0165) * (1. - uNgt * .93) * (1. - exp(vWe.y)); }\n#include <tonemapping_fragment>`);
  if (lit) f = f.replace('#include <lights_fragment_begin>', L.replace('directLight.direction = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz);', 'directLight.direction = normalize((viewMatrix * vec4(vWe.y < 0. ? uLgt : uSunDir, 0.)).xyz);'))
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\nif (vWe.y < .1 && dvU > .5) { ${o.nolamp ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * lampT(vWe, inverseTransformDirection(geometryNormal, viewMatrix)) * RECIPROCAL_PI * 2.;'} totalEmissiveRadiance += diffuseColor.rgb * noteT(vWe.xz, 0.) * .10;\n#ifdef USE_ENVMAP\nradiance *= dayT(vWe) * .5 + uOwn * .8;\n#ifdef USE_CLEARCOAT\nclearcoatRadiance *= dayT(vWe) * .5;\n#endif\n#endif\n}`);
  s.fragmentShader = (o.shafts ? '#define SHAFTS\n' : '') + f; }, 'wet' + (key || '')); };
