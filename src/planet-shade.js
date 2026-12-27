// Marrow's Rest, light and surfaces: the air is worked out once for a low sun, the land knows where the long shadows of
// the cliffs fall, and everything outdoors shares the same haze so far things sink into the same sky.
import * as THREE from 'three';
import { U, NOISE, SQUEEZE, patch } from './core.js';
import { NODE, LITE } from './device.js';
import { N, CELL, X0, Z0, M, SEA, H, MASK, G, ground, macro, pathD, ss, cl, fbm, slope } from './planet-land.js';

const el = 13.5 * Math.PI / 180, az = 77 * Math.PI / 180; export const SUN = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
const T = () => ({ value: null }); export const PU = { uSkyT: T(), uLand: T(), uNz: T(), uAlb: T(), uNrm: T(), uHgt: T(), uNear: T(), uGrd: T(), uOrg: { value: new THREE.Vector3(3000, 0, 0) }, uGust: { value: 1 }, uZoom: { value: 1 }, uMir: { value: 0 }, uSunK: { value: new THREE.Vector3(...SUN) } };
export const LAYER = ['column', 'block', 'basalt', 'scree', 'pebble', 'turf', 'earth', 'lichen', 'bark'], TS = 1024;

/* one picture made on the graphics chip */
let quad = null; const pass = (r, rt, fs, u = {}) => { quad ??= (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.Mesh(g), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); return { m, s, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; })(); const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'out vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; precision highp sampler2D; in vec2 v; layout(location = 0) out vec4 o;\n${fs}` }); quad.m.material = m; const old = r.getRenderTarget(); r.setRenderTarget(rt); r.render(quad.s, quad.c); r.setRenderTarget(old); m.dispose(); return rt.texture; };
const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });

const ATM = /* glsl */`
const float Rg = 6360e3, Rt = 6430e3; const vec3 bR = vec3(5.8e-6, 13.5e-6, 33.1e-6), bO = vec3(.65e-6, 1.88e-6, .085e-6) ; const float bM = 7.5e-6;
vec2 sphI(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; if (h < 0.) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
vec3 dens(float h){ return vec3(exp(-h / 8000.), exp(-h / 1300.), max(0., 1. - abs(h - 25000.) / 15000.)); }
vec3 ext(vec3 q){ return exp(-(bR * q.x + bM * 1.1 * q.y + bO * q.z)); }
vec3 toSun(vec3 p, vec3 s){ float t = sphI(p, s, Rt).y; vec2 g = sphI(p, s, Rg - 2000.); if (g.x > 0. && g.x < 1e8) return vec3(0.); float ds = t / 12.; vec3 od = vec3(0.); for (int i = 0; i < 12; i++) od += dens(length(p + s * (float(i) + .5) * ds) - Rg) * ds; return ext(od); }
vec3 atm(vec3 d, vec3 s){ vec3 p = vec3(0., Rg + 300., 0.); vec2 a = sphI(p, d, Rt), g = sphI(p, d, Rg); float t1 = g.x > 0. && g.x < 1e8 ? g.x : a.y; float mu = dot(d, s), pR = .0597 * (1. + mu * mu), gm = .78, pM = .1194 * (1. - gm * gm) / (2. + gm * gm) * (1. + mu * mu) / pow(1. + gm * gm - 2. * gm * mu, 1.5) * 1.; vec3 L = vec3(0.), od = vec3(0.); float tp = 0.;
  for (int i = 0; i < 40; i++) { float q = (float(i) + 1.) / 40., t = t1 * q * q, ds = t - tp; vec3 x = p + d * (tp + ds * .5); tp = t; vec3 dn = dens(length(x) - Rg) * ds; od += dn; vec3 tr = ext(od - dn * .5), ts = toSun(x, s); L += tr * (dn.x * bR * (pR * ts + .030 * mix(ts, vec3(.62, .74, 1.), .55)) + dn.y * bM * (pM * ts * 2.2 + .032 * ts)); } return L; }
`;
const SKYUV = `const float E0 = -.10; vec2 skyUV(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + .5, sqrt(clamp((asin(clamp(d.y, -1., 1.)) - E0) / (1.5707963 - E0), 0., 1.))); }`;
/* noise that repeats: r soft clouds, g ridged wisps, b cells, a fine grain */
const TILE = /* glsl */`
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } vec2 g2(vec2 p){ float a = h1(p) * 6.2831853; return vec2(cos(a), sin(a)); }
float gn(vec2 p, float per){ vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 a = mod(i, per), b = mod(i + 1., per); return mix(mix(dot(g2(a), f), dot(g2(vec2(b.x, a.y)), f - vec2(1., 0.)), u.x), mix(dot(g2(vec2(a.x, b.y)), f - vec2(0., 1.)), dot(g2(b), f - 1.), u.x), u.y) * 1.42; }
float fb(vec2 p, float per, int n, float o){ float a = .5, s = 0.; for (int i = 0; i < n; i++) { s += a * gn(p * per + o * float(i + 1), per); per *= 2.; a *= .5; } return s; }
float rg(vec2 p, float per, int n){ float a = .5, s = 0., w = 1.; for (int i = 0; i < n; i++) { float q = 1. - abs(gn(p * per + 3.7 * float(i), per)) * 1.6; q *= q * w; w = clamp(q * 1.5, 0., 1.); s += a * q; per *= 2.; a *= .5; } return s; }
float vor(vec2 p, float per){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = mod(i + o, per), r = o + vec2(h1(c), h1(c + 41.3)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
void main(){ o = vec4(fb(v, 4., 7, 0.) * .62 + .5, rg(v + .3, 5., 6), clamp(vor(v * 24., 24.) * 1.2, 0., 1.), fb(v, 64., 3, 1.3) * .7 + .5); }`;
/* the reach of the sun over the whole land, and how much sky each place sees */
const LANDFS = /* glsl */`
uniform sampler2D tH, tM; uniform vec3 sun; const float N = ${N}.; float ht(vec2 p){ p = clamp(p, vec2(1.), vec2(N - 3.)); ivec2 i = ivec2(p); vec2 f = p - vec2(i); return mix(mix(texelFetch(tH, i, 0).r, texelFetch(tH, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(tH, i + ivec2(0, 1), 0).r, texelFetch(tH, i + 1, 0).r, f.x), f.y); }
void main(){ vec2 p = v * N - .5; float h = ht(p) + .5; vec2 s = normalize(sun.xz); float k = sun.y / length(sun.xz), lit = 1., t = 1.2; for (int i = 0; i < 150; i++) { vec2 q = p + s * t; if (q.x < 0. || q.y < 0. || q.x > N || q.y > N) break; float d = h + k * t * ${CELL} - ht(q); lit = min(lit, .5 + d / (t * ${CELL} * .022 + .35)); if (lit < 0.) break; t += .7 + t * .022; } lit = smoothstep(0., 1., lit);
  float ao = 0.; vec2 g = vec2(ht(p + vec2(1.5, 0.)) - ht(p - vec2(1.5, 0.)), ht(p + vec2(0., 1.5)) - ht(p - vec2(0., 1.5))) / (3. * ${CELL}); for (int a = 0; a < 16; a++) { float an = float(a) * .3926991; vec2 e = vec2(cos(an), sin(an)); float hz = dot(g, e), r = 2.; hz = -1.; for (int i = 0; i < 12; i++) { hz = max(hz, (ht(p + e * r) - h) / (r * ${CELL})); r *= 1.42; } float sn = hz / sqrt(1. + hz * hz); ao += 1. - max(sn, 0.); } ao /= 16.;
  vec2 m = texture(tM, v).rg; o = vec4(lit, ao * ao, m); }`;

export const GLSL = /* glsl */`
uniform sampler2D uSkyT, uLand, uNz; uniform vec3 uOrg;
#define uCam (cameraPosition - uOrg)
#ifndef SC_SUND
#define SC_SUND
uniform vec3 uSunDir;
#endif
${SKYUV}
vec3 skyT(vec3 d){ return texture2D(uSkyT, skyUV(d)).rgb; }
vec2 landUV(vec2 p){ return (p - vec2(${X0}., ${Z0}.)) / ${(N * CELL).toFixed(1)} + ${(.5 / N).toFixed(7)}; }
// what the air does to a colour seen from this far away
vec3 airT(vec3 c, vec3 d, float s){ vec3 k = exp(-pow(vec3(s) * vec3(.00025, .00036, .00058), vec3(1.15))); vec3 hz = skyT(normalize(vec3(d.x, max(d.y, 0.) * .5 + .035, d.z))); float mu = dot(d, uSunDir); hz *= mix(.80, .95, smoothstep(-.2, .4, mu)) * mix(1., .70, smoothstep(.3, 1., mu)); return c * k + hz * (1. - k); }
`;
/* turf colour, shared by the ground and every blade that stands on it, so grass melts into distance without a seam */
export const TURF = /* glsl */`
vec3 turfC(vec2 p, float wet){ vec4 a = texture2D(uNz, p / 61.), b = texture2D(uNz, p / 17.3 + .37), c = texture2D(uNz, p / 260. + .71); float g = a.r * .55 + b.r * .25 + c.r * .45 - .12; vec3 gold = vec3(.245, .200, .078), oliv = vec3(.118, .140, .036), rust = vec3(.205, .118, .048), deep = vec3(.060, .098, .026); vec3 k = mix(oliv, gold, smoothstep(.42, .66, g)); k = mix(k, rust, smoothstep(.56, .74, b.g * .6 + a.g * .55) * .55); return mix(k, deep, clamp(wet, 0., 1.) * .8); }
`;

export function bakeLook(r) {
  PU.uSkyT.value = pass(r, target(LITE ? 256 : 512, 256, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping }), `${ATM}${SKYUV} uniform vec3 s; void main(){ float a = (v.x - .5) * 6.2831853, e = v.y * v.y * (1.5707963 - E0) + E0; vec3 d = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); vec3 c = atm(vec3(d.x, max(d.y, .004), d.z), s) * 17.; c = c / (1. + max(0., dot(c, vec3(.33)) - .50) * .95); o = vec4(c, 1.); }`, { s: { value: new THREE.Vector3(...SUN) } });
  const nt = target(1024, 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }); PU.uNz.value = pass(r, nt, TILE);
  const hf = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); hf.needsUpdate = true; PU.uHgt.value = hf; const K = new Uint8Array(M * M * 2); for (let i = 0; i < M * M; i++) { K[i * 2] = MASK[i]; K[i * 2 + 1] = MASK[M * M + i]; } const mt = new THREE.DataTexture(K, M, M, THREE.RGFormat); mt.minFilter = mt.magFilter = THREE.LinearFilter; mt.unpackAlignment = 1; mt.needsUpdate = true;
  PU.uLand.value = pass(r, target(N, N, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), LANDFS, { tH: { value: hf }, tM: { value: mt }, sun: { value: new THREE.Vector3(...SUN) } }); mt.dispose();
}
/* the ground where people walk: paths, how thickly grass grows, damp */
export function bakeNear(o = {}) { const { n, m, s, x0, z0, h } = G, a = new Uint8Array(n * m * 4), g = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = x0 + i * s, z = z0 + j * s, y = h[k], e = Math.min(i, n - 2), f = Math.min(j, m - 2), sl = Math.hypot(h[f * n + e + 1] - h[f * n + e], h[(f + 1) * n + e] - h[f * n + e]) / s; let p = 1 - ss(-.1, .42, pathD(x, z)); if (o.worn) p = Math.max(p, o.worn(x, z)); const dry = ss(.20, .55, y + fbm(x * .3, z * .3, 2) * .35), gr = dry * (1 - ss(.62, .85, sl)) * (1 - p * .97) * (1 - (o.bare ? o.bare(x, z) : 0)); a[k * 4] = p * 255; a[k * 4 + 1] = gr * 255; a[k * 4 + 2] = cl(1 - (y - .3) / 1.3) * 255; a[k * 4 + 3] = 255 * cl(.5 + fbm(x * .10 + 40, z * .10, 3) * 1.5 + fbm(x * .5, z * .5 + 9, 2) * .7); g[k] = y; }
  const t = new THREE.DataTexture(a, n, m); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; PU.uNear.value = t; const u = new THREE.DataTexture(g, n, m, THREE.RedFormat, THREE.FloatType); u.needsUpdate = true; PU.uGrd.value = u; G.a = a; return a; }
/* photographed layers, gathered into two stacks. Filled when the pictures have been unpacked */
export function layers(data) { const L = LAYER.length, S = LITE ? 512 : TS, mk = srgb => { const t = new THREE.DataArrayTexture(new Uint8Array(S * S * 4 * L).fill(srgb ? 137 : 128), S, S, L); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = LITE ? 2 : 8; t.needsUpdate = true; return t; }, A = PU.uAlb.value = mk(true), B = PU.uNrm.value = mk(false);
  const cv = new OffscreenCanvas(S, S * 3), g = cv.getContext('2d', { willReadFrequently: true }), open = async (f, h) => { const s = atob(data[f]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return createImageBitmap(new Blob([a], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: S, resizeHeight: h, resizeQuality: 'medium' }); };
  return Promise.all(LAYER.map(async (n, i) => { const [c, q] = await Promise.all([open(`planet-${n}.c.webp`, S), open(`planet-${n}.n.webp`, S * 3)]); const o = i * S * S * 4; g.drawImage(c, 0, 0); A.image.data.set(g.getImageData(0, 0, S, S).data, o); g.drawImage(q, 0, 0); const d = g.getImageData(0, 0, S, S * 3).data, w = B.image.data, k = S * S * 4; for (let p = 0; p < k; p += 4) { w[o + p] = d[p]; w[o + p + 1] = d[p + k]; w[o + p + 2] = d[p + 2 * k]; w[o + p + 3] = 255; } c.close(); q.close(); })).then(() => { A.needsUpdate = B.needsUpdate = true; }); }

/* sunlight and skylight for anything that stands on this world: `plSun` cuts the sun, `plAO` the sky */
export const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace('scSh = gsh;', 'gsh = mix(gsh * plSun, 1., plUnder); scSh = gsh;').replace('if (uRo > .5) { scE = mix(uGnd, uSky, scN.y * .5 + .5) * PI; }', 'if (uRo > .5) { vec2 sh = normalize(uSunDir.xz); scE = (mix(uGnd, uSky, smoothstep(-1., 1., scN.y)) + vec3(.20, .125, .060) * max(0., dot(scN.xz, sh)) * (.4 + .6 * plSun)) * PI * plAO; }');
export const lit = (m, key, o) => patch(m, s => { Object.assign(s.uniforms, PU, o.uniforms || {});
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vL; ${o.vsPre || ''}`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vsN || ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vs || ''}`).replace('#include <project_vertex>', `{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvL = q.xyz; }\n${o.vsEnd || ''}\n#include <project_vertex>`);
  s.fragmentShader = (o.def || '') + s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; varying vec3 vL; float plSun = 1., plAO = 1., plRough = .9, plFuzz = 0., plUnder = 0., plAir = 1.; vec3 plN;\n${GLSL}\n${o.pre || ''}`).replace('#include <map_fragment>', o.fs || '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = plRough;').replace('#include <normal_fragment_maps>', o.nrm ?? '').replace('#include <lights_fragment_begin>', LIGHTS).replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\nradiance *= plAO;\n#endif\n${o.after || ''}`).replace('#include <tonemapping_fragment>', `{ vec3 q = vL - uCam; float l = length(q); gl_FragColor.rgb = airT(gl_FragColor.rgb, q / max(l, 1e-3), l * plAir${o.far ? ' * ' + o.far : ''}); }\n#include <tonemapping_fragment>`); }, key);

// how much of the sun a stand of thin upright blades sends to the eye: a lit side, and light through them against the sun
export const STAND = /* glsl */`float turfK(vec3 v, vec3 n){ vec3 w = inverseTransformDirection(v, viewMatrix), s = uSunDir; float back = max(dot(w, s), 0.), nl = saturate(dot(inverseTransformDirection(n, viewMatrix), s) * 2.2 + .35); return nl * (.30 + .34 * max(-dot(normalize(w.xz), normalize(s.xz)), 0.) + .95 * pow(back, 3.)); }`;
const LAND = /* glsl */`
uniform sampler2DArray uAlb, uNrm; uniform sampler2D uNear; uniform float uZoom;
${TURF}
${STAND}
struct S { vec3 c; vec3 n; float h; };
S lay(vec2 u, float l, vec2 dx, vec2 dy){ vec3 a = textureGrad(uAlb, vec3(u, l), dx, dy).rgb, b = textureGrad(uNrm, vec3(u, l), dx, dy).rgb; return S(a, vec3(b.xy * 2. - 1., 0.), b.b); }
// the ground seen from above, twice at odd angles so no tile repeats in view
S top(vec2 p, float l, float s, vec2 dx, vec2 dy, float w){ mat2 r = mat2(.8, .6, -.6, .8); S a = lay(p / s, l, dx / s, dy / s), b = lay(r * p / (s * 1.31) + .37, l, r * dx / (s * 1.31), r * dy / (s * 1.31)); b.n.xy = vec2(.8 * b.n.x - .6 * b.n.y, .6 * b.n.x + .8 * b.n.y) * vec2(1., 1.); w = smoothstep(.3, .7, w + (a.h - b.h) * .5); return S(mix(a.c, b.c, w), mix(a.n, b.n, w), mix(a.h, b.h, w)); }
// rock seen from the side it faces
void side(vec3 p, vec3 w, vec3 n0, float l, float s, vec3 dx, vec3 dy, inout vec3 c, inout vec3 nn, inout float h, float k, float nk){ p.y = -p.y; dx.y = -dx.y; dy.y = -dy.y; vec3 C = vec3(0.), Q = vec3(0.); float hh = 0.;
  if (w.x > .02) { S a = lay(p.zy / s + .13, l, dx.zy / s, dy.zy / s); C += a.c * w.x; Q += vec3(0., a.n.y, a.n.x) * w.x; hh += a.h * w.x; }
  if (w.z > .02) { S a = lay(p.xy / s + .61, l, dx.xy / s, dy.xy / s); C += a.c * w.z; Q += vec3(a.n.x, a.n.y, 0.) * w.z; hh += a.h * w.z; }
  if (w.y > .02) { S a = lay(p.xz / s + .37, l, dx.xz / s, dy.xz / s); C += a.c * w.y; Q += vec3(a.n.x, 0., -a.n.y) * w.y; hh += a.h * w.y; }
  c *= mix(vec3(1.), C * 4., k); nn += Q * nk; h += hh * k; }
`;
// seen through water, the bed rises towards the surface the flatter one looks: at a glance along the lake there is no depth at all
export const SHOAL = /* glsl */`float shoal(vec3 p, vec3 c){ if (p.y >= 0. || length(p.xz - vec2(-20., -138.)) > 170. || c.y < .05) return p.y; float x = length(p.xz - c.xz), ti = x / c.y, si = ti / sqrt(1. + ti * ti), st = si / 1.33; return p.y * (st / sqrt(1. - st * st)) / max(ti, 1e-3); }`;
const LANDFRAG = /* glsl */`
if (vL.y < ${SEA}. - .4) discard;
vec3 p = vL, dx = dFdx(vL), dy = dFdy(vL), n0 = normalize(vN0); float camD = length(p - uCam); vec3 vd = (p - uCam) / camD; camD *= uZoom; float inLake = step(length(p.xz - vec2(-20., -138.)), 170.); float under = smoothstep(.02, -.02, p.y) * inLake;
if (under > 0.) { vec2 pw = uCam.xz + vd.xz * (uCam.y / max(-vd.y, .02)); vec2 w1 = texture2D(uNz, pw * .19 + uTime * vec2(.021, .013)).ra - .5, w2 = texture2D(uNz, pw * .31 - uTime * vec2(.017, .024)).ar - .5; p.xz += (w1 + w2) * min(-vDep, 1.6) * .34; }
vec4 land = texture2D(uLand, landUV(p.xz)), nz = texture2D(uNz, p.xz / 37.), nb = texture2D(uNz, p.xz / 211. + .3), nf = texture2D(uNz, p.xz / 6.1 + .7); vec2 nuv = (p.xz - vec2(${G.x0}., ${G.z0}.)) / vec2(${(G.n * G.s).toFixed(1)}, ${(G.m * G.s).toFixed(1)}); vec4 near = texture2D(uNear, nuv + ${(.5 / G.n).toFixed(6)}); float inN = step(0., nuv.x) * step(0., nuv.y) * step(nuv.x, 1.) * step(nuv.y, 1.); near.r *= inN;
float ny = n0.y, wobble = (nz.r - .5) * .34 + (nb.r - .5) * .16 + (nf.r - .5) * .16, flow = land.b, fan = smoothstep(.82, .97, land.a), soil = min(land.a / .78, 1.) - .5;
float rk = smoothstep(.73, .57, ny + wobble * .7 - soil * .22), sc = smoothstep(.90, .78, ny + wobble * .8) * smoothstep(-.10, .22, soil * .8 + (nz.g - .36) * .9 + (nb.r - .5) * .8); rk *= 1. - fan; sc = max(sc, smoothstep(.12, .5, fan - .55 * smoothstep(.52, .72, nb.r * .55 + nz.g * .5) * smoothstep(3., 9., p.y))); float shore = 1. - smoothstep(.12, .62, p.y + (nz.r - .5) * .7 + (nf.r - .5) * .35); shore *= inLake;
vec3 tw = pow(abs(n0), vec3(5.)); tw /= tw.x + tw.y + tw.z; vec3 col = vec3(1.), dn = vec3(0.); float ht = 0., rough = .92; vec3 rc = vec3(1.), rn = vec3(0.); float rh = 0.;
if (rk > .01) { // basalt: columns and joints, bands of older flows, rust between them, lichen where rain sits
  float warp = nb.r * 14. + nz.r * 5. + p.x * .02; float band = texture2D(uNz, vec2(p.y * .0125 + nb.g * .02, warp * .006)).r, thin = texture2D(uNz, vec2(p.y * .047 + .3, warp * .011)).g; float fl = step(.5, fract(sin(floor((p.y + warp) / 23.) * 12.99) * 437.5));
  float nearK = smoothstep(70., 14., camD); float farK = smoothstep(260., 60., camD); float lean = step(.40 + .16 * (nf.r - .5) + .2 * (nz.r - .5), ny); if (lean > .5) fl = 1.; side(p + 3.1, tw, n0, lean, 41., dx, dy, rc, rn, rh, .8 * (1. - farK * .6), .85); side(p, tw, n0, fl, 15.7, dx, dy, rc, rn, rh, .85, .9); if (farK > .01) side(p + 7.3, tw, n0, lean > .5 ? 2. : 1. - fl, 4.9, dx, dy, rc, rn, rh, .62 * farK, .8 * farK); rh *= .75; if (nearK > .01) side(p, tw, n0, 2., 1.9, dx, dy, rc, rn, rh, .7 * nearK, .8 * nearK);
  vec3 b0 = mix(vec3(.078, .074, .074), vec3(.172, .142, .114), smoothstep(.38, .62, band)); b0 = mix(b0, vec3(.215, .112, .068), smoothstep(.50, .66, thin) * .6); b0 = mix(b0, vec3(.060, .060, .066), smoothstep(.30, .12, thin) * .55); b0 *= .72 + .56 * smoothstep(.3, .7, texture2D(uNz, vec2(p.y * .11 + warp * .02, p.x * .004 + p.z * .003)).r);
  float li = smoothstep(.46, .66, nf.r * .5 + nz.g * .6 + ny * .25 - .06); b0 = mix(b0, vec3(.235, .230, .165), li * .55 * smoothstep(.2, .6, ny + .35)); float wet = smoothstep(.45, .85, flow + (nf.r - .5) * .3) ; b0 *= 1. - .5 * wet; rc *= b0; rough = mix(.90, .45, wet); }
vec3 gc = turfC(p.xz, near.b * inN * .8 + smoothstep(.35, .8, flow) * .5); float gfar = smoothstep(9., 60., camD); S tf = top(p.xz, 5., 1.9, dx.xz, dy.xz, nf.r); vec3 g1 = gc * mix(tf.c * 4. * .74, vec3(.90) * (.68 + .62 * texture2D(uNz, p.xz / 3.1).a) * (.72 + .5 * nf.r), gfar); vec3 gn = vec3(tf.n.x, 0., -tf.n.y) * .7 * (1. - gfar) + vec3(nz.a - .5, 0., nf.a - .5) * .55 * gfar; col = g1; dn = gn; ht = tf.h * .5; plFuzz = 1.; float shade = near.g * inN * smoothstep(44., 5., camD) * (.55 + .65 * smoothstep(.35, .7, near.a)); col *= mix(vec3(1.), vec3(.54, .68, .46), shade); plFuzz *= 1. - .2 * shade;
{ float k = max(sc * (1. - rk), 0.); if (k > .01) { S a = top(p.xz, 3., 2.7, dx.xz, dy.xz, nz.r), b = top(p.xz, 3., 9.7, dx.xz, dy.xz, nf.r); vec3 c = mix(a.c, b.c, .5) * 4. * vec3(.165, .150, .134) * (.75 + .5 * nz.r); if (fan > .01) { float ch = texture2D(uNz, p.xz * .021 + vec2(p.y * .012, .4)).g, run = texture2D(uNz, vec2(p.x + p.z, p.x - p.z) * .013 + p.y * .004).r; c *= mix(vec3(1.), mix(vec3(.74, .76, .80), vec3(1.26, 1.04, .86), smoothstep(.36, .64, run)) * mix(.80, 1.12, smoothstep(.2, .5, ch)), fan); c = mix(c, c * vec3(.86, 1.06, .62), smoothstep(.52, .70, nb.r) * fan * .5); } k = smoothstep(.35, .65, k + (a.h - .5) * .5); plFuzz *= 1. - k; col = mix(col, c, k); dn = mix(dn, vec3(a.n.x + b.n.x, 0., -a.n.y - b.n.y) * .9, k); ht = mix(ht, a.h, k); } }
{ float k = near.r; if (k > .01) { S a = top(p.xz, 6., 1.7, dx.xz, dy.xz, nz.r); k = smoothstep(.34, .70, k + (a.h - .5) * .28 + (nf.r - .5) * .42 + (texture2D(uNz, p.xz * .9).a - .5) * .5); plFuzz *= 1. - k; col = mix(col, mix(vec3(1.), a.c * 4., .72) * mix(vec3(.225, .178, .128), vec3(.165, .128, .090), smoothstep(.35, .65, nf.r)), k); dn = mix(dn, vec3(a.n.x, 0., -a.n.y) * .55, k); ht = mix(ht, a.h, k); rough = mix(rough, .88, k); } }
{ float k = shore * (1. - rk * .8); if (k > .01) { S a = top(p.xz, 4., 1.5, dx.xz, dy.xz, nz.r), b = top(p.xz + 31., 4., 4.1, dx.xz, dy.xz, nf.r); plFuzz *= 1. - k; float q = smoothstep(.35, .6, nz.g); vec3 c = mix(a.c, b.c, q) * 4. * vec3(.170, .162, .150); k = smoothstep(.32, .6, k + (a.h - .5) * .35); col = mix(col, c, k); dn = mix(dn, vec3(mix(a.n.x, b.n.x, q), 0., -mix(a.n.y, b.n.y, q)) * 1.1, k); ht = mix(ht, a.h, k); rough = mix(rough, .75, k); } }
{ float k = smoothstep(.35, .65, rk + (rh * .4 - .3) * .5 * step(.01, rk)); col = mix(col, rc, k); dn = mix(dn, rn * vec3(1., .8, 1.), k); ht = mix(ht, rh, k); plFuzz *= 1. - k; }
// wet where the lake has just been
float lap = sin(uTime * .8 + p.x * .35) * .5 + sin(uTime * .53 + p.z * .5 - p.x * .2) * .5; float wetK = (1. - smoothstep(.015, .10 + .05 * nf.r, p.y - .022 - .018 * lap)) * inLake; col *= 1. - .52 * wetK; rough = mix(rough, .36, wetK * .85); dn *= 1. - .45 * wetK;
// a dark band where the lake keeps the foot of the wall wet
{ float bd = inLake * smoothstep(-55., -85., p.z) * smoothstep(1.9, .5, p.y + (nz.r - .5) * 1.6 + (nf.r - .5) * .7); col *= 1. - .62 * bd; rough = mix(rough, .42, bd); }
// what the birds have done to the ledges of the stacks
{ float g = step(150., p.x) * step(p.z, -80.) * rk; if (g > .01) { float up = smoothstep(-52., -18., p.y), st = texture2D(uNz, vec2((p.x - p.z) * .085 + (p.x + p.z) * .06, p.y * .012 + .2)).g * .62 + texture2D(uNz, vec2((p.x + p.z) * .31, p.y * .05)).r * .5; col = mix(col, vec3(.40, .39, .36), smoothstep(.56, .78, st) * up * .55 * g); } }
// spray and weed at the foot of the sea cliffs
float tide = 1. - smoothstep(${SEA}. + 1., ${SEA}. + 7., p.y + nz.r * 4.); col *= 1. - .55 * tide;
plSun = mix(1., land.r, smoothstep(55., 88., camD)); plAO = mix(1., land.g, .85) * mix(.62, 1.08, clamp(ht * 1.6, 0., 1.)); plRough = rough; plN = normalize(n0 + dn);
if (under > 0.) { float dep = max(0., -vDep), up = max(.35, sqrt(1. - (1. - vd.y * vd.y) / 1.77)); vec3 k = exp(-dep * (1. + .9 / up) * vec3(.42, .155, .125)); float c1 = texture2D(uNz, p.xz * .23 + uTime * vec2(.017, .012)).b, c2 = texture2D(uNz, p.xz * .19 - uTime * vec2(.013, .016) + .4).b; float ca = pow(1. - min(c1, c2) * 1.4, 7.) * exp(-dep * .7) * smoothstep(.12, .6, dep) * smoothstep(60., 12., camD); plUnder = smoothstep(.0, .9, dep); col *= k * (1. + .8 * plUnder + 1.1 * ca); plWater = vec3(.0030, .0145, .0165) * (1. - k); plN = normalize(mix(plN, vec3(0., 1., 0.), .4)); plRough = 1.; plAir = uCam.y / max(uCam.y - vL.y, .01); }
diffuseColor.rgb = max(col, vec3(0.));
`;
export function landMaterial() { const m = new THREE.MeshStandardMaterial({ roughness: 1 }); m.name = 'land'; return lit(m, 'plland', { vsPre: 'varying vec3 vN0; varying float vDep; uniform vec3 uOrg; ' + SHOAL, vsN: 'vN0 = objectNormal;', vs: 'vDep = position.y; transformed.y = shoal(position, cameraPosition - uOrg);', pre: LAND + 'varying vec3 vN0; varying float vDep; vec3 plWater = vec3(0.);', fs: LANDFRAG, nrm: 'normal = normalize((viewMatrix * vec4(plN, 0.)).xyz);', after: 'totalEmissiveRadiance += plWater * (scE * .5 + uSunCol * .25) + diffuseColor.rgb * uSunCol * (plFuzz * scSh * turfK(-geometryViewDir, geometryNormal) * RECIPROCAL_PI);' }); }
