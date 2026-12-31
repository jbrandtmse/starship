// What Low Harbour is made of, and the light on it. There is a limit to how many lamps the ship's own materials can ask about at once (core.js: eight, or four), and this town has two hundred. So all lamplight that stands still is gathered once
// into a small block of air (low-light.js) and looked up by place: how bright, from where, how much sky there is, and when in the evening that lamp is lit.
//   LU               what all of these share. LU.uTi: from the world to the town's own frame (it is moved about as a whole while a ship comes in); LU.uEve: how far the evening has gone, 0 to 1
//   stuff(k, o, fn, key)   a lit material that belongs here: planet, sky, lamps, haze, and what is left of it under water. Attribute aK (4 numbers a corner, all may be missing): roughness, metal, how much it lies on top of something, moves in the wind
//   TOWNGL           the same light for other people's shaders (the ship at the quay): lowLamp(p, n), lowSky(p)
//   surfaces()       the pictures: worn stone, plaster, boards, slate
import * as THREE from 'three';
import { U, NOISE } from './core.js';
import { std, bakeSurface } from './holo-lib.js';
import { LITE, TINY, NODE } from './device.js';
import { WATER, WORLD } from './low-plan.js';
const V = (...a) => new THREE.Vector3(...a);
export const LU = { uTi: { value: new THREE.Matrix4() }, uEve: { value: .3 }, tLv: { value: null }, tL2: { value: null }, uOn1: { value: new THREE.Vector4() }, uOn2: { value: new THREE.Vector4() } /* which of the eight rounds of the evening have been made */, tLd: { value: null }, uLo: { value: V() }, uLs: { value: V(1, 1, 1) }, uEyeT: { value: V() }, uGlow: { value: new THREE.Color(.5, .3, .2) }, uPd: { value: V(...WORLD.d) }, uDeep: { value: new THREE.Color(.012, .030, .034) }, uLmK: { value: 1 }, uDuskK: { value: 0 }, uFlat: { value: 0 } /* 1 while the picture is taken from under the water */ };
export const RANGE = 6; // the brightest that can be written down
export const TOWNGL = /* glsl */`
uniform highp sampler3D tLv, tL2, tLd; uniform vec3 uLo, uLs, uPd, uGlow, uEyeT, uDeep; uniform vec4 uOn1, uOn2; uniform float uEve, uLmK;
float lowV = 0.; vec4 lowD = vec4(.5, .5, .5, 1.);
void lowAir(vec3 p){ vec3 q = (p - uLo) * uLs, e = abs(q - .5); float in_ = smoothstep(.5, .47, max(e.x, max(e.y * step(q.y, .5) + max(q.y - .5, 0.), e.z))); vec4 a = texture(tLv, q), b = texture(tL2, q); lowD = texture(tLd, q); lowV = (dot(a * a, uOn1) + dot(b * b, uOn2)) * ${RANGE.toFixed(1)} * in_; lowD.a = mix(1., .10 + .90 * lowD.a, in_); }
/* lamps: from the side most of it comes from, the rest wraps round */
vec3 lowLamp(vec3 n){ vec3 d = lowD.xyz * 2. - 1.; float l = min(length(d), 1.), c = dot(n, d) / max(l, 1e-3); return vec3(1., .585, .265) * lowV * uLmK * mix(.42, max(c * .82 + .18, 0.) * 1.45, l); }
/* the great world is a very large lamp; and the far side of the crater, which it shines on all evening, gives some of it back */ vec3 lowGlow(vec3 n, float sky){ float a = dot(n, uPd) * .5 + .5, b = n.x * .5 + .5; return (uGlow * a * a + uGlow * vec3(.62, .60, .78) * b * b) * (.10 + .90 * sky); }
vec3 lowUnder(vec3 c, vec3 p){ float d = ${WATER.toFixed(2)} - p.y; if (d <= 0.) return c; vec3 v = normalize(p - uEyeT); float t = d / max(-v.y, .16) + d * .4; return mix(uDeep, c * .75, exp(-t * vec3(.62, .26, .30))); }
`;
const C = THREE.ShaderChunk, must = (s, a, b) => { if (!s.includes(a)) throw new Error('low-mats: the ship\'s light is not what it was: ' + a.slice(0, 60)); return s.replace(a, b); };
export const stuff = (k, o = {}, fn, key = '') => { const { uniforms, sky = 1, ...q } = o; return std(k, { ...q, uniforms: { ...LU, ...uniforms } }, s => {
  s.vertexShader = must(must(s.vertexShader, '#include <common>', '#include <common>\nuniform mat4 uTi; attribute vec4 aK; varying vec3 vT; varying vec4 vK;'), '#include <project_vertex>', `{ vec4 q = vec4(transformed, 1.);
#ifdef USE_INSTANCING
q = instanceMatrix * q;
#endif
vT = (uTi * modelMatrix * q).xyz; vK = aK; }
#include <project_vertex>
gl_Position.z -= aK.z * 5e-7 * gl_Position.w;`);
  /* the lamps that follow the visitor about (low-live.js) are for people: what stands still has all of them already, and only takes the bright spot under the nearest ones. They are told by their reach, which ends in exactly a half */
  const lf = must(must(C.lights_fragment_begin, 'if (i >= uLN) break; vec3 gL = uLP[i].xyz - scW;', 'if (i >= uLN) break; float gk = fract(uLP[i].w) == .5 ? .55 * smoothstep(16., 8., distance(uLP[i].xyz, cameraPosition)) : 1.; if (gk <= 0.) continue; vec3 gL = uLP[i].xyz - scW;'), 'directLight.color = uLC[i].rgb * (gw * gw', 'directLight.color = uLC[i].rgb * gk * (gw * gw');
  s.fragmentShader = must(s.fragmentShader, '#include <common>', `#include <common>\nuniform mat4 uTi; varying vec3 vT; varying vec4 vK; ${NOISE}\n${TOWNGL}`);
  s.fragmentShader = must(s.fragmentShader, '#include <map_fragment>', `vec3 gT = normalize(mat3(uTi) * inverseTransformDirection(normalize(vNormal), viewMatrix));${q.side === THREE.DoubleSide ? ' if (!gl_FrontFacing) gT = -gT;' : ''} lowAir(vT + gT * .55); occ = lowD.a;\n#include <map_fragment>\nfloat kRough = vK.x > 0. ? vK.x : -1., kMetal = vK.y;`);
  s.fragmentShader = must(s.fragmentShader, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (kRough > 0.) roughnessFactor = kRough;');
  s.fragmentShader = must(s.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, kMetal);');
  s.fragmentShader = must(s.fragmentShader, '#include <lights_fragment_begin>', lf);
  s.fragmentShader = must(s.fragmentShader, '#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n{ vec3 nT = mat3(uTi) * scN; irradiance += lowLamp(nT) + lowGlow(nT, occ); }');
  s.fragmentShader = must(s.fragmentShader, '#include <opaque_fragment>', 'outgoingLight = lowUnder(outgoingLight, vT);\n#include <opaque_fragment>'); fn?.(s); }, 'low-' + key + (q.side ?? '')); };

/* ---- surfaces: each is one tile, so many metres wide ---- */
export const TILES = { stone: 2.8, plaster: 3.2, wood: 1.2, slate: 1.76 };
export const surfaces = () => { if (NODE) return {}; const n = TINY ? 256 : LITE ? 512 : 1024; return {
  /* worn pale stone in courses, no two blocks of a length; feet, salt and a few hundred years */
  stone: () => bakeSurface(n, 1.5, `float rows = 7., y = p.y * rows, q = floor(y), fy = y - q, off = h1(vec2(q, 3.)), k = 3. + floor(h1(vec2(q, 9.)) * 2.99), x = fract(p.x + off) * k, c0 = floor(x), fx = x - c0;
    /* where this block ends on either side: not at the whole number, but a little before it or behind it */ float w0 = (h1(vec2(c0, q + 20.)) - .5) * .42 * step(.5, c0), w1 = (h1(vec2(mod(c0 + 1., k), q + 20.)) - .5) * .42 * step(.5, mod(c0 + 1., k)); if (fx < w0) { c0 = mod(c0 - 1. + k, k); fx += 1.; w1 = w0; w0 = 0.; } else if (fx > 1. + w1) { c0 = mod(c0 + 1., k); fx -= 1.; w0 = w1; w1 = 0.; }
    float id = h1(vec2(c0, q)), id2 = h1(vec2(c0 + 7., q + 5.)), dx = min(fx - w0, 1. + w1 - fx) / k * 2.8, dy = min(fy, 1. - fy) / rows * 2.8, a = fbm(p + id * .37, 14.), b = fbm(p, 60.), e = min(dx, dy) + (a - .5) * .030, jt = smoothstep(.004, .022, e), rd = smoothstep(.0, .075, e);
    c = mix(vec3(.50, .455, .385), vec3(.64, .60, .525), id) * mix(vec3(1.), vec3(.93, .97, 1.03), id2) * (.80 + .22 * a + .20 * b); c = mix(c, c * vec3(1.06, .96, .82), smoothstep(.55, .75, fbm(p + .3, 5.)) * .6); vec3 pit = wor(p * 60., 60.); c *= 1. - .16 * smoothstep(.20, .05, pit.x) * step(.78, pit.z); c = mix(vec3(.20, .185, .15) * (.7 + .6 * b), c, jt); r = mix(.95, .80 - .12 * id2 + .12 * b, jt); h = rd * .75 + a * .22 + b * .12 - .10 * smoothstep(.20, .05, pit.x) * step(.78, pit.z) + id * .10;`),
  /* plaster that has been painted every spring, and shows it */
  plaster: () => bakeSurface(n, .9, `float a = fbm(p, 6.), b = fbm(p + .4, 26.), g = fbm(p, 90.); c = vec3(.86) * (.86 + .16 * a + .10 * b) ; float br = smoothstep(.64, .70, fbm(p + .17, 9.) * .72 + b * .30); vec3 w = wor(p * vec2(1.) * 7. + (b - .5) * .7, 7.); float cr = smoothstep(.030, .006, w.y - w.x) * smoothstep(.45, .65, a); c = mix(c, vec3(.70, .63, .54) * (.8 + .4 * g), br * .70); c *= 1. - .45 * cr; r = .88; h = .5 + a * .3 + g * .14 - br * .30 - cr * .4;`),
  /* boards: six to the tile, grain along v */
  wood: () => bakeSurface(n, 1.1, `float i = floor(p.x * 6.), f = fract(p.x * 6.), id = h1(vec2(i, 4.)); float w = vn(vec2(p.x * 6. + id * 6., p.y * 4.), vec2(6., 4.)), a = vn(vec2(p.x * 96. + w * 8., p.y * 4.), vec2(96., 4.)), b = vn(vec2(p.x * 260. + w * 8., p.y * 12.), vec2(260., 12.)), k = fbm(p, 5.); float g = a * .6 + b * .4; c = mix(vec3(.50, .47, .43), vec3(.84, .80, .75), g) * (.80 + .34 * id) * (.86 + .24 * k); float gap = smoothstep(.0, .035, min(f, 1. - f)); vec2 q = vec2((f - .5) / 6., fract(p.y * 2. + id) - .5) ; float nail = smoothstep(.0052, .0030, length(vec2(abs(q.x) - .055, q.y * .5))); c *= mix(.30, 1., gap); c = mix(c, vec3(.16, .12, .10), nail * .8); r = .80 + .10 * b; h = gap * .8 + g * .22 - nail * .2;`),
  /* slate in rows, each hanging over the one below */
  slate: () => bakeSurface(n, 1.8, `float R = 8., y = (1. - p.y) * R, rw = floor(y), f = fract(y), x = p.x * 8. + .5 * mod(rw, 2.), i = mod(floor(x), 8.), fx = fract(x), id = h1(vec2(i, rw)), id2 = h1(vec2(i + 3., rw + 11.)); float a = fbm(p, 12.), b = fbm(p + .3, 48.); float low = 1. - f, ed = .10 * (id - .5) + .05 * (a - .5) * 2., gap = smoothstep(.015, .05, min(fx, 1. - fx)) , lip = smoothstep(.02 + max(ed, 0.), .07 + max(ed, 0.), low); c = mix(vec3(.62, .62, .66), vec3(.92, .88, .86), id) * (.72 + .30 * a + .22 * b); c = mix(c, c * vec3(.80, .92, .74), smoothstep(.55, .72, fbm(p + .6, 7.)) * .5); c *= mix(.34, 1., gap * lip) * (.74 + .26 * smoothstep(.0, .5, f)); r = .62 + .20 * b + .10 * id2; h = gap * lip * (.25 + .75 * f) + b * .10 + id * .16;`),
}; };
export { U };
