// Shared by the holodeck and its three programs: pictures drawn on the graphics chip, foliage, instancing,
// a small copy of the solid scene (for water to bend and mist to stop at), sunlight in the air, and the arch.
import * as THREE from 'three';
import { G, V, PI, TAU, rnd, shp, grid } from './kit.js';
import { patch, U, SQUEEZE, NOISE } from './core.js';
import { CFG, LITE, NODE } from './device.js';
import { L } from './fittings.js';

export const W_ = () => window.__sc;
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// value noise for shaping land and wood on the processor
const hs = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const L4 = q => { const p = hs(i, j, q), r = hs(i + 1, j, q), s = hs(i, j + 1, q), t = hs(i + 1, j + 1, q); return (p + (r - p) * a) * (1 - b) + (s + (t - s) * a) * b; }; const p = L4(k); return p + (L4(k + 1) - p) * c; };
export const n2 = (x, y) => n3(x, y, 7);
export const f2 = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n3(x, y, i * 9); x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= .5; } return s; };
export const f3 = (x, y, z, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x = x * 2.03 + 3.1; y = y * 2.03 + 7.7; z = z * 2.03 + 1.3; a *= .5; } return s; };

/* ---------------------------------------------------------------- pictures made on the graphics chip */
export const TILE = /* glsl */`
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 71.7)); }
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define WQ(o) h1(mod(i + o, per) + per * .37)
  return mix(mix(WQ(vec2(0.)), WQ(vec2(1., 0.)), f.x), mix(WQ(vec2(0., 1.)), WQ(vec2(1.)), f.x), f.y); }
float fbm(vec2 p, float per){ float a = .5, s = 0.; vec2 q = p * per; for (int i = 0; i < 6; i++) { s += a * vn(q, vec2(per)); q *= 2.; per *= 2.; a *= .5; } return s; }
float rdg(vec2 p, float per){ float a = .5, s = 0.; vec2 q = p * per; for (int i = 0; i < 5; i++) { float n = 1. - abs(vn(q, vec2(per)) * 2. - 1.); s += a * n * n; q *= 2.; per *= 2.; a *= .5; } return s; }
vec3 wor(vec2 p, float per){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = mod(i + o, per), r = o + h2(c + per) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = h1(c + 7.7); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
`;
let fsq = null;
export const drawTo = (m, rt) => { const r = W_().renderer; if (!fsq) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); const me = new THREE.Mesh(g), s = new THREE.Scene(); me.frustumCulled = false; s.add(me); fsq = { me, s, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; } fsq.me.material = m; const o = r.getRenderTarget(); r.setRenderTarget(rt); r.render(fsq.s, fsq.c); r.setRenderTarget(o); };
export const fsMat = (fs, uniforms = {}, o = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'precision highp float; varying vec2 v;\n' + fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o }); return m; };
export const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: !!o.depth, samples: o.samples || 0, type: o.type ?? THREE.UnsignedByteType, format: o.format ?? THREE.RGBAFormat, generateMipmaps: o.mips !== false, minFilter: o.filter ?? (o.mips !== false ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter), magFilter: o.filter ?? THREE.LinearFilter, wrapS: o.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: o.wrap === 2 ? THREE.ClampToEdgeWrapping : o.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: o.aniso ?? (LITE ? 2 : 8), colorSpace: o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
/* a picture from a shader body that sets vec4 o from vec2 v */
export const bakeTex = (w, h, body, o = {}) => { if (NODE) return null; const rt = target(w, h, o), m = fsMat(`${TILE}\n${NOISE}\n${o.pre || ''}\nvoid main(){ vec4 o = vec4(0., 0., 0., 1.); ${body}\n gl_FragColor = o; }`, o.uniforms || {}); drawTo(m, rt); m.dispose(); return rt.texture; };
/* a tiling surface from one body that sets vec3 c, float r (roughness), float h (height): colour+roughness and normal+height */
export const bakeSurface = (n, bump, body, o = {}) => { if (NODE) return { map: null, nor: null }; const pre = `${o.pre || ''}\nvoid S(vec2 p, out vec3 c, out float r, out float h){ p = fract(p); c = vec3(.5); r = .8; h = 0.; ${body} }`; return { map: bakeTex(n, n, 'vec3 c; float r, h; S(v, c, r, h); o = vec4(max(c, 0.), clamp(r, .03, 1.));', { ...o, srgb: 1, wrap: 1, pre }), nor: bakeTex(n, n, `vec3 c; float r, h, a, b, d, e, q = 1. / ${n}.; S(v, c, r, h); S(v + vec2(q, 0.), c, r, a); S(v - vec2(q, 0.), c, r, b); S(v + vec2(0., q), c, r, d); S(v - vec2(0., q), c, r, e); vec3 N = normalize(vec3((b - a) * ${bump.toFixed(3)}, (e - d) * ${bump.toFixed(3)}, .30)); o = vec4(N * .5 + .5, clamp(h, 0., 1.));`, { ...o, wrap: 1, pre }) }; };

/* a loose bag of triangles: leaves, needles, twigs */
export class Soup {
  constructor() { this.P = []; this.N = []; this.C = []; this.T = []; this.I = []; this.W = []; this.n = 0; }
  v(x, y, z, nx, ny, nz, c, u = 0, w = 0, wd = 0) { this.P.push(x, y, z); this.N.push(nx, ny, nz); this.C.push(c[0], c[1], c[2]); this.T.push(u, w); this.W.push(wd); return this.n++; }
  tri(a, b, c) { this.I.push(a, b, c); }
  // a needle or blade: from a along d (unit), s is its width direction (unit); bends by 'droop' towards -y
  blade(a, d, s, l, w, c0, c1, o = {}) { const n = o.seg || 1, nx = s[1] * d[2] - s[2] * d[1], ny = s[2] * d[0] - s[0] * d[2], nz = s[0] * d[1] - s[1] * d[0], dr = o.droop || 0; let p = -1, q = -1; for (let i = 0; i <= n; i++) { const t = i / n, hw = w * .5 * (o.shape ? o.shape(t) : (1 - t * .85)), x = a[0] + d[0] * l * t, y = a[1] + d[1] * l * t - dr * l * t * t, z = a[2] + d[2] * l * t, c = [mix(c0[0], c1[0], t), mix(c0[1], c1[1], t), mix(c0[2], c1[2], t)], cu = o.cup || 0; const e = this.v(x - s[0] * hw, y - s[1] * hw, z - s[2] * hw, nx + s[0] * cu, ny + s[1] * cu, nz + s[2] * cu, c, 0, t, o.wd || 0), f = this.v(x + s[0] * hw, y + s[1] * hw, z + s[2] * hw, nx - s[0] * cu, ny - s[1] * cu, nz - s[2] * cu, c, 1, t, o.wd || 0); if (p >= 0) { this.tri(p, q, e); this.tri(q, f, e); } p = e; q = f; } }
  geo(o = {}) { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3)); g.setAttribute('color', F(this.C, 3)); g.setAttribute('uv', F(this.T, 2)); if (o.wind !== 0) g.setAttribute('aw', F(this.W, 1)); if (o.lm) g.setAttribute('lmuv', F(new Array(this.n * 2).fill(-1), 2)); g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1)); return g; }
}
/* small models drawn flat into one picture: colour with cut-out, and the way each bit leans.
   cells: [{ geo, at: [x, y, w, h] of the picture (0..1), view: [x0, y0, x1, y1] metres of the model }] */
export const bakeCards = (size, cells, o = {}) => {
  if (NODE) return { map: null, nor: null }; const r = W_().renderer, sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 1, 0, -50, 50), mk = (fs, s) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, vertexColors: true, vertexShader: 'varying vec3 vC, vN; varying vec2 vU; varying vec3 vP; void main(){ vC = color; vN = normal; vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vC, vN; varying vec2 vU; varying vec3 vP; ${NOISE} void main(){ vec3 n = normalize(vN); if (n.z < 0.) n = -n; ${fs} }` }), ms = [mk('gl_FragColor = vec4(vC, 1.);'), mk('gl_FragColor = vec4(n * .5 + .5, 1.);')];
  const me = []; for (const c of cells) for (const [ox, oy] of o.wrap ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] : [[0, 0]]) { const m = new THREE.Mesh(c.geo, ms[0]), [x0, y0, x1, y1] = c.view, [ax, ay, aw, ah] = c.at; m.scale.set(aw / (x1 - x0), ah / (y1 - y0), .02); m.position.set(ax + ox - x0 * m.scale.x, ay + oy - y0 * m.scale.y, 0); m.frustumCulled = false; sc.add(m); me.push(m); }
  const old = r.getRenderTarget(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), out = [], bg = o.bg || [.05, .08, .02]; r.autoClear = true;
  for (const i of [0, 1]) { const rt = target(size, o.h || size, { srgb: !i, samples: 4, depth: 1, wrap: o.wrap ? 1 : 0 }); for (const m of me) m.material = ms[i]; r.setClearColor(i ? new THREE.Color(.5, .5, 1) : new THREE.Color(...bg), o.solid ? 1 : 0); r.setRenderTarget(rt); r.render(sc, cam); out.push(rt.texture); }
  r.setRenderTarget(old); r.autoClear = ac; r.setClearColor(cc, ca); for (const m of ms) m.dispose(); for (const c of cells) c.geo.dispose(); return { map: out[0], nor: out[1], size };
};

/* ---------------------------------------------------------------- materials */
export const WIND = /* glsl */`
uniform vec2 uWind; attribute float aw;
vec3 scWind(vec3 p, float w, vec3 o){ float t = uTime, a = o.x * 1.7 + o.z * 2.3; float g = .45 + .55 * sin(t * .43 + (o.x + p.x) * .13 + (o.z + p.z) * .09) ; vec3 s = vec3(sin(t * .83 + a + p.y * .25), 0., cos(t * .71 + a * 1.3 + p.y * .2)) * .6 + vec3(sin(t * 2.9 + a * 3. + p.x * 2.1 + p.z), .55 * sin(t * 3.7 + a * 5. + p.z * 2.7), cos(t * 3.1 + a * 2. + p.x * 1.7)) * .4; return s * (w * g); }
`;
/* a lit material that belongs to a room. fn(s) edits the shader; it may set 'float occ' (light from the sky that gets here) */
export const std = (k, o = {}, fn, key = '') => { const { defs, cls = THREE.MeshStandardMaterial, uniforms, ...q } = o, m = new cls(q); m.userData = { room: k.u }; m.defines = { ...m.defines, ...(k.u?.uRo.value || o.fogged ? { SC_FOG: '' } : {}), ...defs };
  return patch(m, s => { if (uniforms) Object.assign(s.uniforms, uniforms); s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() {\nfloat occ = 1.;').replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nscE *= occ;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\nradiance *= occ;\n#endif'); fn?.(s); }, 'holo-' + key); };
/* cut-out leaves: lit through, swaying, and holding their mass in the distance */
export const foliage = (k, atlas, o = {}) => {
  const cut = o.cut ?? .42, sz = `${(atlas.size || 1024).toFixed(1)}`, size = o.size || [atlas.size, atlas.size];
  const m = std(k, { map: atlas.map, normalMap: atlas.nor, vertexColors: true, side: THREE.DoubleSide, roughness: o.rough ?? .6, alphaTest: cut, normalScale: new THREE.Vector2(o.bump ?? .8, o.bump ?? .8), defs: { SC_ALPHA: '', SC_THRU: (o.thru ?? .9).toFixed(3), scThC: `(diffuseColor.rgb * vec3(${(o.thruC || [1.7, 1.45, .45]).map(v => v.toFixed(3)).join()}))`, ...(o.fuzz ? { SC_FUZZ: o.fuzz.toFixed(3) } : {}) } }, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND}\nvarying float vOc;\nattribute float ao;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvOc = ao; { vec3 io = vec3(0.);\n#ifdef USE_INSTANCING\nio = instanceMatrix[3].xyz;\n#endif\ntransformed += scWind(position, aw * ${(o.wind ?? 1).toFixed(3)}, io); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOc;').replace('#include <map_fragment>', `#include <map_fragment>\n{ vec2 tx = vMapUv * vec2(${size[0].toFixed(1)}, ${size[1].toFixed(1)}), a = dFdx(tx), b = dFdy(tx); float ld = max(0., .5 * log2(max(dot(a, a), dot(b, b)))); diffuseColor.a = min(1., diffuseColor.a * (1. + ld * ${(o.hold ?? .3).toFixed(2)})); } occ = vOc;`)
      .replace('#include <normal_fragment_begin>', o.flip === 0 ? '#include <normal_fragment_begin>' : `float faceDirection = 1.; vec3 normal = normalize(vNormal); if (!gl_FrontFacing && ${o.bent ? 'false' : 'true'}) normal = -normal;\n#ifdef USE_NORMALMAP_TANGENTSPACE\nmat3 tbn = getTangentFrame(-vViewPosition, normal, vNormalMapUv);\n#endif\nvec3 nonPerturbedNormal = normal;`); o.fn?.(s);
  }, 'fo' + (o.key || '') + [cut, o.wind, o.hold, o.bent, o.flip, size].join());
  if (CFG.msaa) m.alphaToCoverage = true; m.shadowSide = THREE.DoubleSide; return m;
};
/* the same sway for its shadow */
export const leafDepth = (o = {}) => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.defines = { SC_ALPHA: '' }; m.userData = {}; return patch(m, s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 io = vec3(0.);\n#ifdef USE_INSTANCING\nio = instanceMatrix[3].xyz;\n#endif\ntransformed += scWind(position, aw * ${(o.wind ?? 1).toFixed(3)}, io); }`); }, 'ld' + (o.wind ?? 1)); };

/* ---------------------------------------------------------------- many of the same */
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = V(), s4 = V(), c4 = new THREE.Color();
/* list: [{ x, y, z, ry, rx, rz, s, c }]. o: { cell: metres per patch, far: hidden beyond, near: hidden within (for a stand-in), cast, depth } */
export const scatter = (k, geo, mat, list, o = {}) => {
  if (NODE || !list.length) return []; const cells = new Map(), cs = o.cell || 1e9; for (const q of list) { const id = Math.floor(q.x / cs) + ',' + Math.floor(q.z / cs); let a = cells.get(id); if (!a) cells.set(id, a = []); a.push(q); } const out = [];
  for (const a of cells.values()) { const me = new THREE.InstancedMesh(geo, mat, a.length); let x = 0, z = 0; a.forEach((q, i) => { m4.compose(p4.set(q.x, q.y, q.z), q.q || q4.setFromEuler(e4.set(q.rx || 0, q.ry || 0, q.rz || 0, 'YXZ')), Array.isArray(q.s) ? s4.set(...q.s) : s4.setScalar(q.s ?? 1)); me.setMatrixAt(i, m4); if (q.c) me.setColorAt(i, c4.setRGB(...q.c)); else if (o.tint) me.setColorAt(i, c4.setRGB(1, 1, 1)); x += q.x; z += q.z; }); me.castShadow = !!o.cast; me.receiveShadow = o.receive !== false; if (o.depth) me.customDepthMaterial = o.depth; me.matrixAutoUpdate = false; me.computeBoundingSphere(); me.userData.f = { x: x / a.length, z: z / a.length, r: me.boundingSphere.radius, far: o.far ?? 1e9, near: o.near ?? 0 }; (k.fields ??= []).push(me); k.put(me); me.updateMatrix(); if (o.order) me.renderOrder = o.order; out.push(me); }
  return out;
};
/* hide patches that are too far away to matter; call each frame with the viewer's place in the room's frame */
export const cull = (k, x, z) => { for (const m of k.fields || []) { const f = m.userData.f, d = Math.hypot(f.x - x, f.z - z); m.visible = d - f.r < f.far && d >= f.near; } };
export const tris = k => { let n = k.stats?.tris || 0; k.group.traverse(o => { if (o.isInstancedMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * o.count; else if (o.isMesh && !o.matrixAutoUpdate === false) n += (o.geometry.index?.count || 0) / 3; }); return Math.round(n); };
export const mesh = (k, geo, mat, o = {}) => { if (NODE) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = !!o.cast; m.receiveShadow = o.receive !== false; if (o.depth) m.customDepthMaterial = o.depth; if (o.order) m.renderOrder = o.order; if (o.cull === 0) m.frustumCulled = false; if (o.at) m.position.set(...o.at); k.put(m); return m; };

/* ---------------------------------------------------------------- the solid scene once more, smaller */
export const BACK = { uBk: { value: null }, uBd: { value: null }, uBon: { value: 0 }, uBpx: { value: new THREE.Vector2(1, 1) }, uBpr: { value: new THREE.Vector4() }, uBs: { value: new THREE.Vector2(1, 1) } };
export const BACKGL = /* glsl */`
uniform sampler2D uBk; uniform highp sampler2D uBd; uniform float uBon; uniform vec2 uBpx, uBs; uniform vec4 uBpr; // uBpr: tan half x, tan half y, near, far; uBs: canvas size
float bkZ(vec2 u){ float d = texture2D(uBd, u).r; return uBpr.z * uBpr.w / (uBpr.w - d * (uBpr.w - uBpr.z)); } // metres in front of the eye
vec3 bkUn(vec3 c){ return c / max(1. - max(c.r, max(c.g, c.b)), .012); }
`;
export class Behind {
  constructor(W, k) { this.W = W; this.k = k; this.sz = new THREE.Vector2(); this.hide = []; }
  render(W = this.W) { const r = W.renderer, s = r.getDrawingBufferSize(this.sz), w = Math.max(64, s.x * this.k | 0), h = Math.max(64, s.y * this.k | 0), c = W.cam; if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); }
    const vis = this.hide.map(o => o.visible); for (const o of this.hide) o.visible = false; BACK.uBon.value = 0; const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.render(W.scene, c); r.setRenderTarget(old); this.hide.forEach((o, i) => { o.visible = vis[i]; });
    const t = Math.tan(c.fov * PI / 360); BACK.uBk.value = this.rt.texture; BACK.uBd.value = this.rt.depthTexture; BACK.uBpx.value.set(1 / w, 1 / h); BACK.uBs.value.copy(s); BACK.uBpr.value.set(t * c.aspect, t, c.near, c.far); BACK.uBon.value = 1; }
}
/* sunlight caught by the air, marched through the sun's own shadow map; needs Behind first. D: glsl float D(vec3 p) in the room's frame */
export class Shafts {
  constructor(W, k, o = {}) { this.W = W; this.k = o.k ?? .5; this.sz = new THREE.Vector2(); this.o = o; const un = this.un = { ...BACK, uTime: U.uTime, tS: { value: null }, uSM: { value: new THREE.Matrix4() }, tS0: { value: null }, uSM0: { value: new THREE.Matrix4() }, uCi: { value: new THREE.Matrix4() }, uCp: { value: V() }, uO: { value: V(...(o.at || [0, 0, 0])) }, uSunDir: U.uSunDir, uC: { value: V(...(o.c || [1, .7, .4])) }, uA: { value: V(...(o.a || [.1, .12, .1])) }, uM: { value: o.max ?? 60 } };
    this.m = fsMat(`${BACKGL}\n${NOISE}\nuniform sampler2D tS, tS0; uniform mat4 uSM, uSM0, uCi; uniform vec3 uCp, uSunDir, uC, uA, uO; uniform float uTime, uM;
      float upk(vec4 v){ return dot(v, vec4(255. / 256., 1. / 65536. * 255. , 1. / 16777216. * 255., 0.) ); }
      ${o.D || 'float D(vec3 p){ return .02; }'}
      float unp(vec4 v){ const vec4 F = vec4(1., 1. / 256., 1. / 65536., 1. / 16777216.) * (255. / 256.); return dot(v, F); }
      void main(){ float z = min(bkZ(v), uM); vec4 q = uCi * vec4((v * 2. - 1.) * uBpr.xy, -1., 0.); vec3 rd = q.xyz; float len = length(rd); rd /= len; float far = z * len; far = min(far, uM);
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); const int N = ${o.steps ?? 28}; vec3 S = vec3(0.); float T = 1.; float t0 = .4; float g = ${(o.g ?? .72).toFixed(2)}, mu = dot(rd, uSunDir); float ph = mix(.25, (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5), .75); float pt = t0;
        for (int i = 0; i < N; i++) { float f = (float(i) + j) / float(N); float t = t0 + (far - t0) * f * f; float dt = t - pt; pt = t; if (dt <= 0.) continue; vec3 p = uCp + rd * t; float d = D(p - uO) * dt; vec4 s = uSM * vec4(p, 1.); s.xyz /= s.w; vec4 s0 = uSM0 * vec4(p, 1.); s0.xyz /= s0.w; float lit = 1.; vec2 e0 = abs(s0.xy * 2. - 1.); if (max(e0.x, e0.y) < .96) lit = step(s0.z, unp(texture2D(tS0, s0.xy)) + .0008); else if (all(greaterThan(s.xy, vec2(0.))) && all(lessThan(s.xy, vec2(1.)))) lit = step(s.z, unp(texture2D(tS, s.xy)) + .0012); S += T * d * (uC * lit * ph + uA); T *= exp(-d * .8); }
        gl_FragColor = vec4(S, z); }`, un);
    this.b = fsMat(`uniform sampler2D t; uniform vec2 d; void main(){ vec4 c = texture2D(t, v); vec3 s = c.rgb; float w = 1.; for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec4 q = texture2D(t, v + d * float(i)); float k = exp(-float(i * i) * .10) * exp(-abs(q.a - c.a) * 4. / (.3 + c.a * .15)); s += q.rgb * k; w += k; } gl_FragColor = vec4(s / w, c.a); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    const out = this.out = { t: { value: null }, uOn: { value: 0 } }; const me = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...out, ...BACK }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float uOn; void main(){ if (uOn < .002) discard; vec3 c = max(texture2D(t, v).rgb, 0.); c *= min(uOn, 1.); float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c / (1. + m), m / (1. + m)); }`, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true })); me.frustumCulled = false; me.renderOrder = 960; k.put(me); }
  render() { const W = this.W, s = W.renderer.getDrawingBufferSize(this.sz), w = s.x * this.k | 0, h = s.y * this.k | 0, sh = W.shadows.l; if (!sh[1].shadow.map || !sh[0].shadow.map) return; if (!this.a || this.a.width !== w || this.a.height !== h) { this.a?.dispose(); this.c?.dispose(); const o = { type: THREE.HalfFloatType, mips: false }; this.a = target(w, h, o); this.c = target(w, h, o); }
    const u = this.un, c = W.cam; u.tS.value = sh[1].shadow.map.texture; u.uSM.value.copy(sh[1].shadow.matrix); u.tS0.value = sh[0].shadow.map.texture; u.uSM0.value.copy(sh[0].shadow.matrix); u.uCi.value.copy(c.matrixWorld); u.uCp.value.setFromMatrixPosition(c.matrixWorld); drawTo(this.m, this.a); const b = this.b.uniforms; b.t.value = this.a.texture; b.d.value.set(1.4 / w, 0); drawTo(this.b, this.c); b.t.value = this.c.texture; b.d.value.set(0, 1.4 / h); drawTo(this.b, this.a); this.out.t.value = this.a.texture; this.out.uOn.value = this.on ?? 1; }
}

/* ---------------------------------------------------------------- sky */
/* one scattering of sunlight in an Earth-like air, into a small round-the-horizon picture; x: bearing from the sun, y: height above the horizon (square-root) */
export const bakeAir = (sunH, o = {}) => bakeTex(256, 128, /* glsl */`
  float az = (v.x - .5) * 6.28318, e = (v.y * 2. - 1.); e = sign(e) * e * e * 1.5708; vec3 rd = vec3(cos(e) * sin(az), sin(e), -cos(e) * cos(az)), sd = vec3(0., sin(SH), -cos(SH));
  const float R = 6371., A = 6471.; vec3 ro = vec3(0., R + .3, 0.); float b = dot(ro, rd), c = dot(ro, ro) - A * A, t1 = -b + sqrt(b * b - c); float cg = dot(ro, ro) - R * R, hg = b * b - cg; if (hg > 0. && -b - sqrt(hg) > 0.) t1 = -b - sqrt(hg);
  const vec3 bR = vec3(.0058, .0135, .0331), bO = vec3(.00065, .0019, .000085); const float bM = ${(o.mie ?? .006).toFixed(4)}; float ds = t1 / 28.; vec3 L = vec3(0.); vec3 od = vec3(0.); float mu = dot(rd, sd);
  for (int i = 0; i < 28; i++) { vec3 p = ro + rd * ds * (float(i) + .5); float h = length(p) - R; vec3 dn = vec3(exp(-h / 8.), exp(-h / 1.3), max(0., 1. - abs(h - 25.) / 15.)) * ds; od += dn;
    float bb = dot(p, sd), cc = dot(p, p) - A * A, tl = -bb + sqrt(bb * bb - cc), hh = bb * bb - (dot(p, p) - R * R); float sh = 1.; if (hh > 0. && -bb - sqrt(hh) > 0.) { sh = smoothstep(26., 0., R - sqrt(max(0., dot(p, p) - bb * bb))); }
    vec3 ol = vec3(0.); float dl = tl / 10.; for (int j = 0; j < 10; j++) { vec3 q = p + sd * dl * (float(j) + .5); float hq = max(0., length(q) - R); ol += vec3(exp(-hq / 8.), exp(-hq / 1.3), max(0., 1. - abs(hq - 25.) / 15.)) * dl; }
    vec3 tr = exp(-bR * (od.x + ol.x) - bM * 1.1 * (od.y + ol.y) - bO * (od.z + ol.z)); L += sh * tr * (dn.x * bR * .0597 * (1. + mu * mu) + dn.y * bM * .0796 * (1. - .64) / pow(1.64 - 1.6 * mu, 1.5)); L += tr * (dn.x * bR + dn.y * bM) * MS; }
  o = vec4(L * SK, 1.);`, { type: THREE.HalfFloatType, wrap: 2, mips: false, pre: `#define SH ${sunH.toFixed(5)}\n#define SK ${(o.k ?? 16).toFixed(3)}\n#define MS ${(o.ms ?? .004).toFixed(5)}` });
export const AIRGL = /* glsl */`
uniform sampler2D tAir; uniform vec2 uSh; // uSh: the sun's bearing as (sin, -cos)
vec3 air(vec3 d){ float az = atan(d.x * uSh.y - d.z * -uSh.x, d.x * uSh.x + -d.z * uSh.y), e = asin(clamp(d.y, -1., 1.)) / 1.5708; return texture2D(tAir, vec2(az / 6.28318 + .5, .5 + .5 * sign(e) * sqrt(abs(e)))).rgb; }
`;
export const bearing = d => { const l = Math.hypot(d[0], d[2]); return new THREE.Vector2(d[0] / l, -d[2] / l); };
export const dome = (k, fs, uniforms, o = {}) => { if (NODE) return null; const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { ...U, ...uniforms }, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `precision highp float; uniform float uTime, uHdr; uniform vec3 uSunDir; varying vec3 vD; ${NOISE}\n${AIRGL}\n${o.pre || ''}\nvoid main(){ vec3 d = normalize(vD), c = vec3(0.); ${fs} gl_FragColor = vec4(c, 1.); ${SQUEEZE} }` }); const me = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), m); me.frustumCulled = false; me.renderOrder = 900; me.name = 'dome'; k.put(me); return me; };

/* ---------------------------------------------------------------- the arch */
const archPath = (n = 64, a = .93, b = 2.52, e = 2.7) => { const P = []; for (let i = 0; i <= n; i++) { const t = PI * i / n, c = Math.cos(t), s = Math.sin(t); P.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * a, Math.pow(Math.max(0, s), 2 / e) * b]); } const Q = [], L0 = []; let s = 0; for (let i = 0; i < P.length; i++) { if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L0.push(s); } for (let i = 0; i <= n; i++) { const w = s * i / n; let j = 1; while (j < n && L0[j] < w) j++; const f = (w - L0[j - 1]) / (L0[j] - L0[j - 1] || 1); Q.push([mix(P[j - 1][0], P[j][0], f), mix(P[j - 1][1], P[j][1], f)]); } return Q.map((p, i) => { const q = Q[Math.max(0, i - 1)], r = Q[Math.min(n, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy); return [p[0], p[1], dy / l, -dx / l]; }); }; // [x, y, outward x, outward y], from the right foot over the top to the left
const band = (k, path, o0, o1, dz, mat, o = {}) => { const b = o.b ?? .008, pr = [[[o0 + b, dz], [o1 - b, dz]], [[o1 - b, dz], [o1, dz - b]], [[o1, dz - b], [o1, -dz + b]], [[o1, -dz + b], [o1 - b, -dz]], [[o1 - b, -dz], [o0 + b, -dz]], [[o0 + b, -dz], [o0, -dz + b]], [[o0, -dz + b], [o0, dz - b]], [[o0, dz - b], [o0 + b, dz]]]; for (const s of pr) k.add(grid(1, path.length - 1, (u, v, i, j) => { const [x, y, nx, ny] = path[j], q = s[i]; return [x + nx * q[0], y + ny * q[0], q[1]]; }, { flip: 1 }), mat, { lm: false, ...o }); };
export const ARCH_R = 1.5;
/* a free-standing arch of walnut and brass, open along z. Its control is a small desk on the right-hand foot, facing +z. h collects the lights */
export function arch(k, o = {}) {
  const P = archPath(), h = {};
  band(k, P, .000, .034, .085, 'walnut'); band(k, P, .034, .040, .070, 'brass', { b: .002 }); band(k, P, .092, .150, .105, 'walnut'); band(k, P, .086, .092, .090, 'brass', { b: .002 }); band(k, P, .150, .157, .034, 'brass', { b: .002 });
  // between the two: brass ties, and a lens in every other bay
  const n = 32; for (let i = 0; i <= n; i++) { const f = 2 + (P.length - 5) * i / n, j = Math.floor(f), q = P[j], r = P[Math.min(P.length - 1, j + 1)], t = f - j, x = mix(q[0], r[0], t), y = mix(q[1], r[1], t), nx = q[2], ny = q[3], a = Math.atan2(ny, nx); k.at(x + nx * .063, y + ny * .063, 0, 0, () => { if (i % 2) k.box(.052, .010, .11, 'brass', 0, 0, 0, { r: .002 }); else { k.lathe([[.0001, -.05], [.019, -.05], [.021, -.046], [.021, .046], [.019, .05], [.0001, .05]], 'brass', 0, 0, 0, { rx: PI / 2, seg: 18 }); for (const s of [-1, 1]) k.add(G.hemi(.0145, 14, 5), 'glow', { z: s * .049, rx: s * PI / 2, c: L.soft, k: o.glow ?? 2.6 }); } }, 1, 0, a); }
  // the keystone: twelve short rays
  k.at(0, P[32][1] + .062, 0, 0, () => { for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k.at(0, 0, s * .108, 0, () => k.plate(shp([[-.0035, .022], [.0035, .022], [.010, .058], [0, i % 2 ? .062 : .074], [-.010, .058]]), .010, 'brass', 0, 0, 0, { b: .0015, lm: false }), 1, 0, i * TAU / 12); k.lathe([[.0001, -.112], [.017, -.112], [.019, -.108], [.019, .108], [.017, .112], [.0001, .112]], 'brass', 0, 0, 0, { rx: PI / 2, seg: 24 }); });
  // feet
  for (const s of [-1, 1]) k.at(s * .995, 0, 0, 0, () => { k.lathe([[.0001, .0], [.245, 0], [.255, .008], [.255, .030], [.245, .040], [.0001, .040]], 'ceramic', 0, -.012, 0, { seg: 6, ang: .3, c: o.foot ?? 0x9fb0a8 }); k.bx(.250, .10, .260, 'brass', 0, .022, 0, { r: .012, sg: 2 }); k.bx(.222, .06, .232, 'walnut', 0, .110, 0, { r: .012, sg: 2 }); k.bx(.200, .012, .22, 'brass', 0, .168, 0, { r: .003 }); });
  // the desk: a tilted walnut tray on a brass arm, three glass beads and a dial
  k.at(1.02, 1.02, .10, 0, () => { k.tube([[-.01, -.16, -.03], [-.01, -.10, .06], [-.01, -.02, .11]], .016, 'brass', { rad: 10 }); k.at(0, .01, .13, 0, () => { k.box(.30, .022, .20, 'walnut', 0, 0, 0, { r: .009, sg: 2 }); k.box(.276, .004, .176, 'brass', 0, .012, 0, { r: .001 }); k.box(.262, .004, .162, 'black', 0, .014, 0, { r: .001 }); [0, 1, 2].forEach(i => { const x = -.085 + i * .085; k.lathe([[.030, 0], [.031, .004], [.024, .008], [.021, .004]], 'brass', x, .015, -.030, { seg: 28 }); k.add(G.hemi(.021, 20, 7), 'glow', { x, y: .016, z: -.030, c: [[.45, 1, .30], [.30, .75, 1], [1, .38, .22]][i], k: 1.5 }); }); k.lathe([[.0001, 0], [.030, 0], [.031, .003], [.028, .016], [.024, .018], [.0001, .018]], 'brass', 0, .015, .045, { seg: 36 }); k.box(.004, .003, .022, 'dark', 0, .034, .034, { r: 0 }); k.glow(.20, .002, .003, 0, .0165, .010, L.soft, 1.6); }, 1, .55); });
  for (const s of [-1, 1]) k.post(s * .995, 0, .17, 0, 2.3); return h;
}
/* where the viewer stands relative to an arch, and the same place at another one: A = { x, z, ry } in its room's frame */
export const acrossArch = (W, R, A, R2, B) => { const c = Math.cos(R.frame.ry + A.ry), s = Math.sin(R.frame.ry + A.ry), o = W.toW(R, A.x, 0, A.z), dx = W.p.x - o.x, dz = W.p.z - o.z, lx = dx * c - dz * s, lz = dx * s + dz * c, c2 = Math.cos(B.ry), s2 = Math.sin(B.ry); return [B.x + lx * c2 + lz * s2, B.z - lx * s2 + lz * c2, W.p.yaw - R.frame.ry - A.ry + B.ry]; };
/* the way out of every program */
export const exitArch = (W, R, A) => { const end = () => W.holo ? W.holo.end(R, A) : W.fade(() => W.say(null, 'Elsewhere is not here to go back to.')), c = Math.cos(A.ry), s = Math.sin(A.ry); R.arch = A; W.use(R, { at: [A.x + 1.02 * c, 1.05 + (A.y || 0), A.z - 1.02 * s], r: 1.7, label: 'End program', verb: 'End', act: end, pri: .3 }); W.use(R, { at: [A.x, 1.4 + (A.y || 0), A.z], r: 1.35, label: 'End program', verb: 'End', act: end }); };
