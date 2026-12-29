// Procedural surfaces, baked to tiling textures on the graphics chip, and the shared material library.
import * as THREE from 'three';
import { patch, U, SQUEEZE, NOISE } from './core.js';
import { CFG, LITE, NODE } from './device.js';

const LIB = /* glsl */`
precision highp float; varying vec2 v;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p){ float n = h1(p); return vec2(n, h1(p + n * 17.3 + 3.1)); }
#define W(o) h1(floor(mod(i + o + .5, per)) + per * .37) /* the half keeps mod(60., 60.) from landing on 60 */
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(W(vec2(0.)), W(vec2(1., 0.)), f.x), mix(W(vec2(0., 1.)), W(vec2(1.)), f.x), f.y); }
float fbm(vec2 p, float per){ float a = .5, s = 0.; vec2 q = p * per; for (int i = 0; i < 5; i++) { s += a * vn(q, vec2(per)); q *= 2.; per *= 2.; a *= .5; } return s; }
vec3 wor(vec2 p, float per){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = floor(mod(i + o + .5, per)), r = o + h2(c + per) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = h1(c + 7.7); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
float line(float x, float w){ return smoothstep(w, 0., abs(x)); }
float scr(vec2 p, float n, float s){ float r = 0.; for (int i = 0; i < 5; i++) { float fi = float(i); vec2 q = p * n; float a = floor(h1(vec2(fi, s)) * 4.) - 1.5; float d = fract(q.y + q.x * a + h1(vec2(s, fi)) ); float seg = vn(vec2(q.x * 3., floor(q.y + q.x * a) + fi), vec2(n * 3., 64.)); r = max(r, line(d - .5, .006) * smoothstep(.62, .8, seg)); } return r; }
`;
// each surface: colour, roughness and height at a point of the tile (p in 0..1)
const SURF = {
  ceramic: [1.6, .25, `float n = fbm(p, 6.), g = vn(p * 220., vec2(220.)); c = vec3(.735, .705, .640) * (.975 + .05 * n); r = .40 + .10 * n + .05 * g; h = g * .10 + n * .3;`],
  plaster: [1.2, .8, `float n = fbm(p, 10.), g = fbm(p, 60.); c = vec3(.70, .672, .615) * (.96 + .08 * n); r = .78; h = g * .6 + n * .4;`],
  walnut: [.84, .45, `float id = floor(p.x * 6.), w = vn(p * vec2(6., 3.) + id, vec2(6., 3.)); float a = vn(vec2(p.x * 90. + w * 7., p.y * 3.) , vec2(90., 3.)), b = vn(vec2(p.x * 240. + w * 9., p.y * 10.), vec2(240., 10.)), k = fbm(p * vec2(1., .5), 4.); float g = a * .6 + b * .4; c = mix(vec3(.150, .072, .036), vec3(.335, .190, .105), smoothstep(.2, .85, g * .75 + k * .4)); c *= .88 + .22 * h1(vec2(id, 3.)); r = .34 + .16 * b; h = g * .35 - line(fract(p.x * 6.) - .5 + .5 * step(.5, fract(p.x * 6.)) - .5 * step(fract(p.x * 6.), .5), .0) ;`],
  leather: [.5, 1., `vec3 w = wor(p * 46., 46.), w2 = wor(p * 22. + .3, 22.); float e = w.y - w.x, n = fbm(p, 5.); c = vec3(.92) * (.86 + .18 * smoothstep(0., .3, e)) * (.92 + .16 * n); r = .46 + .18 * (1. - smoothstep(0., .25, e)) + .08 * n; h = smoothstep(0., .4, e) * .8 + (w2.y - w2.x) * .3 + n * .3;`],
  wool: [.8, 1.6, `vec2 q = p * vec2(72., 72.); vec2 i = floor(q), f = fract(q) - .5; float t = h1(mod(i, 72.)), n = fbm(p, 24.), m = fbm(p, 5.); f += (h2(mod(i, 72.) + 5.) - .5) * .5; float l = 1. - smoothstep(.1, .62, length(f)); c = vec3(.92) * (.62 + .36 * l) * (.84 + .30 * t) * (.90 + .2 * m); r = .96; h = l * .9 + n * .8;`],
  weave: [.32, 1.1, `vec2 q = p * 56.; float o = mod(floor(q.x) + floor(q.y), 2.); vec2 f = fract(q); float a = sin(f.x * 3.1416), b = sin(f.y * 3.1416); float l = mix(a * (.5 + .5 * b), b * (.5 + .5 * a), o); float t = h1(floor(q)); c = vec3(.9) * (.62 + .42 * l) * (.92 + .16 * t); r = .9; h = l;`],
  terrazzo: [1.1, .10, `vec3 a = wor(p * 44., 44.), b = wor(p * 96. + .4, 96.); float n = fbm(p, 8.); c = vec3(.040, .038, .040) * (.85 + .3 * n); float ea = smoothstep(.04, .12, a.y - a.x) * step(.70, a.z), eb = smoothstep(.06, .14, b.y - b.x) * step(.74, b.z); vec3 ch = a.z > .965 ? vec3(.20, .105, .07) : a.z > .90 ? vec3(.19, .175, .155) : vec3(.072, .068, .070); c = mix(c, ch, ea * .85); c = mix(c, b.z > .95 ? vec3(.24, .19, .12) : vec3(.085, .08, .078), eb * (1. - ea) * .8); r = .11 + .06 * n + .02 * ea; h = n * .3;`],
  stone: [1.2, .10, `vec3 a = wor(p * 38., 38.), b = wor(p * 90. + .4, 90.); float n = fbm(p, 8.); c = vec3(.60, .575, .525) * (.94 + .12 * n); float ea = smoothstep(.04, .10, a.y - a.x) * step(.55, a.z), eb = smoothstep(.05, .12, b.y - b.x) * step(.6, b.z); vec3 ch = a.z > .92 ? vec3(.45, .22, .14) : a.z > .8 ? vec3(.36, .34, .31) : a.z > .68 ? vec3(.73, .71, .66) : vec3(.52, .47, .40); c = mix(c, ch, ea * .85); c = mix(c, b.z > .85 ? vec3(.33, .31, .29) : vec3(.70, .68, .62), eb * .8 * (1. - ea)); r = .20 + .08 * n; h = n * .3;`],
  brushed: [.5, .16, `float a = vn(vec2(p.x * 5., p.y * 520.), vec2(5., 520.)), b = vn(vec2(p.x * 16., p.y * 300.), vec2(16., 300.)), n = fbm(p, 5.), s = scr(p, 5., 3.); c = vec3(.94) * (.965 + .05 * a) * (.97 + .05 * n); r = .27 + .06 * a + .06 * n + s * .06; h = a * .5 + b * .3 - s * .2;`],
  anod: [.8, .3, `float g = vn(p * 260., vec2(260.)), n = fbm(p, 6.), s = scr(p, 4., 9.); c = vec3(.92) * (.93 + .08 * n + .04 * g) + s * .05; r = .46 + .12 * n + .06 * g; h = g * .5;`],
  plate: [1.2, 1.4, `vec2 q = p * 24.; vec2 i = floor(q); float o = mod(i.x + i.y, 2.) * 2. - 1.; vec2 f = fract(q) - .5; vec2 d = vec2(f.x + f.y * o, f.y - f.x * o) * .7071; float b = smoothstep(.10, .05, abs(d.y) + max(0., abs(d.x) - .22)); float n = fbm(p, 5.), g = vn(p * 200., vec2(200.)), s = scr(p, 3., 5.); c = vec3(.30, .30, .31) * (.84 + .28 * n) + b * vec3(.10, .10, .10) * (.5 + n) + s * .10; r = .52 + .20 * n - b * .16; h = b * 1.2 + g * .08;`],
  deck: [2.4, .5, `float n = fbm(p, 7.), g = vn(p * 300., vec2(300.)), s = scr(p, 3., 7.), s2 = scr(p.yx, 4., 2.); float st = smoothstep(.55, .8, fbm(p + .3, 4.)); c = vec3(.86) * (.86 + .20 * n) * (1. - .16 * st) - s * .10 + s2 * .05; r = .44 + .22 * n + .12 * st; h = g * .22 - s * .4;`],
  rubber: [.4, 1.6, `vec2 q = p * 8.; vec2 f = fract(q + vec2(.5 * mod(floor(q.y), 2.), 0.)) - .5; float d = smoothstep(.34, .28, length(f)), n = fbm(p, 20.); c = vec3(.050, .050, .053) * (.8 + .5 * n + .25 * d); r = .72 - .12 * d + .1 * n; h = d;`],
  perf: [.24, 1.6, `vec2 q = p * 16.; vec2 f = fract(q + vec2(.5 * mod(floor(q.y), 2.), 0.)) - .5; float d = smoothstep(.20, .25, length(f)); c = vec3(.90) * mix(.04, 1., d); r = mix(.95, .5, d); h = d;`],
  flute: [.64, 1.9, `float x = fract(p.x * 16.) - .5; float a = sqrt(max(0., .25 - x * x)) * 2.; float n = fbm(p, 8.); c = vec3(.93) * (.42 + .60 * smoothstep(0., .75, a)) * (.95 + .08 * n); r = .52; h = a * 1.15;`],
  moss: [1.2, 2., `float a = fbm(p, 20.), b = fbm(p + .4, 60.), k = fbm(p, 5.); c = mix(vec3(.05, .085, .02), vec3(.16, .24, .06), a) * (.7 + .6 * b); c = mix(c, vec3(.20, .17, .07), smoothstep(.6, .8, k) * .5); r = .95; h = a + b;`],
  soil: [1., 2., `float a = fbm(p, 12.), b = fbm(p + .4, 70.); vec3 w = wor(p * 40., 40.); c = mix(vec3(.05, .034, .022), vec3(.15, .105, .07), a * .7 + .3 * b) * (.7 + .5 * smoothstep(0., .3, w.y - w.x)); r = .95; h = a + smoothstep(0., .3, w.y - w.x) * .6;`],
  bark: [1., 2.4, `float w = vn(p * vec2(5., 3.), vec2(5., 3.)) ; float a = vn(vec2(p.x * 22. + w * 3., p.y * 5.), vec2(22., 5.)), b = vn(vec2(p.x * 60. + w * 4., p.y * 14.), vec2(60., 14.)); float g = abs(a - .5) * 2.; c = mix(vec3(.075, .055, .042), vec3(.25, .205, .165), g * .8 + b * .3); r = .92; h = g + b * .4;`],
  rock: [3., 2.2, `float a = fbm(p, 6.), b = fbm(p + .3, 24.); vec3 w = wor(p * 9. + a, 9.), w2 = wor(p * 26. + b, 26.); float cr = smoothstep(.0, .09, w.y - w.x) * (.6 + .4 * smoothstep(0., .12, w2.y - w2.x)); c = mix(vec3(.16, .145, .13), vec3(.36, .33, .295), a * .8 + b * .3) * (.55 + .5 * cr) * (.85 + .3 * w.z); r = .88; h = cr * .7 + a + b * .5 + w.z * .3;`],
};
export const TEX = {};
let baker = null;
function bakeSurf(renderer, name) {
  const [tile, bump, body] = SURF[name], n = CFG.tex; baker ??= (() => { const g = new THREE.PlaneGeometry(2, 2), m = new THREE.Mesh(g), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); return { m, s, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; })();
  const run = (out, srgb) => { const rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: LITE ? 4 : 12, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
    const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: LIB + `void S(vec2 p, out vec3 c, out float r, out float h){ p = fract(p); ${body} }\nvoid main(){ ${out} }`, toneMapped: false, depthTest: false }); baker.m.material = m; renderer.setRenderTarget(rt); renderer.render(baker.s, baker.c); m.dispose(); return rt.texture; };
  const map = run('vec3 c; float r, h; S(v, c, r, h); gl_FragColor = vec4(max(c, 0.), clamp(r, .04, 1.));', true);
  const nor = run(`vec3 c; float r, a, b, d, e, q = 1. / ${n}.; S(v + vec2(q, 0.), c, r, a); S(v - vec2(q, 0.), c, r, b); S(v + vec2(0., q), c, r, d); S(v - vec2(0., q), c, r, e); vec3 N = normalize(vec3((b - a) * ${bump.toFixed(2)}, (e - d) * ${bump.toFixed(2)}, .30)); gl_FragColor = vec4(N * .5 + .5, 1.);`, false);
  renderer.setRenderTarget(null); return TEX[name] = { map, nor, tile };
}
export const ctex = (w, h, draw, o = {}) => { if (NODE) return null; const c = document.createElement('canvas'), q = o.q || 1, g = c.getContext('2d'); c.width = w * q; c.height = h * q; if (q !== 1) g.scale(q, q); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = LITE ? 2 : 8; if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export const MAT = {};
// alb: average colour the light baker sees (times vertex colour); emi: multiply vertex colour by this and it is a lamp
const def = (name, m, bake = {}) => { m.name = name; m.userData = { ...m.userData, bake }; return MAT[name] = m; };
export function buildMaterials(renderer) {
  const S = (surf, o = {}, n = 1) => { const t = renderer ? TEX[surf] ?? bakeSurf(renderer, surf) : { map: null, nor: null, tile: SURF[surf][0] }; const { cls = THREE.MeshStandardMaterial, ...q } = o; const m = new cls({ map: t.map, roughnessMap: t.map, normalMap: t.nor, vertexColors: true, ...q }); m.normalScale.setScalar(n); m.userData.tile = t.tile; return m; };
  const P = (o = {}) => { const { cls = THREE.MeshStandardMaterial, ...q } = o; return new cls({ vertexColors: true, ...q }); }, PH = THREE.MeshPhysicalMaterial;
  def('ceramic', S('ceramic', {}, .5), { alb: [.735, .705, .64] }); def('plaster', S('plaster', {}, .5), { alb: [.70, .672, .615] });
  def('walnut', S('walnut', { cls: PH, clearcoat: .35, clearcoatRoughness: .28 }, .5), { alb: [.235, .125, .068] });
  def('leather', S('leather', {}, .8), { alb: [.86, .86, .86] }); def('wool', patch(S('wool', {}, 1), s => { s.fragmentShader = '#define SC_FUZZ .7\n' + s.fragmentShader; }, 'fz'), { alb: [.70, .70, .70] }); def('weave', patch(S('weave', {}, .8), s => { s.fragmentShader = '#define SC_FUZZ .5\n' + s.fragmentShader; }, 'fz2'), { alb: [.74, .74, .74] });
  const mir = s => { s.fragmentShader = '#define SC_MIRROR 1\n' + s.fragmentShader; };
  def('terrazzo', patch(S('terrazzo', {}, .25), mir, 'mi'), { alb: [.062, .058, .058] }).userData.mirror = 1; def('stone', patch(S('stone', {}, .25), mir, 'mi'), { alb: [.57, .54, .49] }).userData.mirror = 1;
  def('gloss', patch(P({ roughness: .10, metalness: 0 }), mir, 'mi'), { alb: [1, 1, 1] }).userData.mirror = 1; // plain polished floor inlay
  def('brass', S('brushed', { metalness: 1, color: 0xe3b878 }, .5), { alb: [.62, .45, .22] }); def('steel', S('brushed', { metalness: 1, color: 0xc4c5c8 }, .5), { alb: [.55, .55, .56] }); def('dark', S('anod', { metalness: .85, color: 0x3a3b40 }, .5), { alb: [.05, .05, .055] });
  MAT.brass.userData.grain = MAT.steel.userData.grain = 'u'; MAT.walnut.userData.grain = 'v'; // which way the streaks run on the picture
  def('chrome', P({ metalness: 1, roughness: .08, color: 0xe8e6e2 }), { alb: [.8, .8, .8] });
  def('plate', S('plate', { metalness: .55 }, 1), { alb: [.28, .28, .29] }); def('deck', S('deck', { metalness: .1 }, .32), { alb: [.78, .78, .78] }); def('rubber', S('rubber', {}, 1), { alb: [.055, .055, .058] });
  def('perf', S('perf', { metalness: .4 }, .8), { alb: [.62, .62, .62] }); def('flute', S('flute', {}, 1), { alb: [.76, .76, .76] });
  def('paint', S('anod', { metalness: 0 }, .35), { alb: [.88, .88, .88] }); def('matte', P({ roughness: .82 }), { alb: [1, 1, 1] }); def('satin', P({ roughness: .36 }), { alb: [1, 1, 1] }); def('black', P({ roughness: .16, color: 0x08090b }), { alb: [.012, .012, .013] });
  def('moss', S('moss', {}, 1), { alb: [.11, .16, .045] }); def('soil', S('soil', {}, 1), { alb: [.09, .065, .045] }); def('bark', S('bark', {}, 1.2), { alb: [.17, .14, .11] }); def('rock', S('rock', {}, 1.1), { alb: [.24, .22, .2] });
  def('glass', new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .03, metalness: 0, transparent: true, opacity: .10, depthWrite: false, side: THREE.DoubleSide }), { skip: 1 });
  def('tint', new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .05, transparent: true, opacity: .42, depthWrite: false }), { skip: 1 });
  // a ball of water with the gravity off (loose.js): polished metal, but how dull it is depends on how much of the room one pixel has to hold, and not on how quickly its faces turn, because in the middle of a ball they all do
  def('ball', patch(P({ metalness: 1, roughness: .05 }), s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ vec3 q = reflect(-normalize(vViewPosition), normal); material.roughness = clamp(max(length(dFdx(q)), length(dFdy(q))) * .9, .0525, .7); }'); }, 'ball'), { skip: 1 });
  def('glow', patch(new THREE.MeshBasicMaterial({ vertexColors: true }), s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uPwr;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uPwr.x; /* the power, room by room */'); }, 'gw'), { emi: 1 });          // a lamp: vertex colour is its radiance
  def('alarm', patch(new THREE.MeshBasicMaterial({ vertexColors: true }), s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAlert; uniform vec3 uAlertC;').replace('#include <opaque_fragment>', 'outgoingLight = vec3(.055, .035, .03) + uAlertC * uAlert * 5. * vColor;\n#include <opaque_fragment>'); }, 'al'), { alert: 3 });
  def('leaf', patch(P({ roughness: .5, side: THREE.DoubleSide }), s => { s.fragmentShader = '#define SC_THRU .9\n#define scThC (diffuseColor.rgb * vec3(1.5, 1.35, .5))\n' + s.fragmentShader; }, 'lf'), { alb: [1, 1, 1] });
  return MAT;
}
/* additive, unlit, for holograms and beams */
export const holo = (o = {}) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: o.side ?? THREE.DoubleSide, uniforms: { ...U, uC: { value: new THREE.Color(o.color ?? 0x6fe3d8) }, uK: { value: o.k ?? 1 }, ...(o.uniforms || {}) }, vertexShader: o.vs || `varying vec2 vU; varying vec3 vP, vN; void main(){ vU = uv; vP = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `uniform float uTime, uK, uHdr; uniform vec3 uC; varying vec2 vU; varying vec3 vP, vN; ${NOISE}\n${o.pre || ''}\nvoid main(){ vec3 c = uC; float a = 1.; ${o.fs || ''} gl_FragColor = vec4(c * a * uK, 1.); ${SQUEEZE} }` }); m.toneMapped = false; return m; };
