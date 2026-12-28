// Space, drawn by view direction alone: every window on the ship agrees about where the planet is.
// The world below (Marrow's Rest) is baked once into a cube: land, sea and a weather layer in alpha.
import * as THREE from 'three';
import { U, SQUEEZE, NOISE } from './core.js';
import { CFG, LITE } from './device.js';

export const SPACE = { // planet radius = 1; the ship hangs this far from its centre
  uPc: { value: new THREE.Vector3(.30, -.86, -.86).normalize().multiplyScalar(1.36) }, uPax: { value: new THREE.Vector3(.35, .9, .22).normalize() }, uSunD: { value: new THREE.Vector3(-.62, .34, -.36).normalize() },
  uSpin: { value: 4.85 }, uPl: { value: null }, uNeb: { value: null }, uRingN: { value: new THREE.Vector3(.42, .86, -.30).normalize() }, uJump: { value: 0 }, uFwd: { value: new THREE.Vector3(0, 0, -1) }, uPk: { value: 1 }, uGas: { value: 0 }, uPx: { value: .001 }, uStarK: { value: 1 }, uSunK: { value: 1 },
  uRgN: { value: 0 }, uRgP: { value: null }, uRgH: { value: .009 }, uRgF: { value: .16 }, // for whoever flies into the ring: how near, how thick it lies at every radius, how deep it is, and how far off its stones are drawn one by one
};
const FB = /* glsl */`
float f3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * gV3(p); p = p * 2.03 + vec3(3.1, 7.7, 1.3); a *= .5; } return s; }
float f8(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 9; i++) { s += a * gV3(p); p = p * 2.03 + vec3(3.1, 7.7, 1.3); a *= .53; } return s; }
float rdg(vec3 p){ float a = .5, s = 0., w = 1.; for (int i = 0; i < 6; i++) { float n = 1. - abs(gV3(p) * 2. - 1.); n *= n * w; w = clamp(n * 1.8, 0., 1.); s += a * n; p = p * 2.07 + vec3(1.7, 9.2, 4.1); a *= .5; } return s; }
float bil(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * abs(gV3(p) * 2. - 1.); p = p * 2.11 + vec3(5.1, 2.2, 7.3); a *= .55; } return s; } // heaped, like cumulus
vec3 v3n(vec3 p){ return vec3(gV3(p), gV3(p + 19.1), gV3(p + 47.7)) - .5; }
float cell(vec3 p){ vec3 i = floor(p), f = fract(p); float d = 9.; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(x, y, z), h = vec3(gH3(i + o), gH3(i + o + 31.7), gH3(i + o + 77.3)); vec3 r = o + h - f; d = min(d, dot(r, r)); } return sqrt(d); }
`;
/* the ring from within: walked through in twelve strides, each longer than the last, because from here it is a cloud and not a disc */
const NEAR = /* glsl */`
uniform sampler2D uRgP; uniform float uRgN, uRgH, uRgF;
vec4 ringIn(vec3 ro, vec3 rd, float tmax, float jit){ float dn = dot(rd, uRingN), h0 = dot(ro, uRingN), mu = dot(rd, uSunD), T = 1.; vec3 C = vec3(0.); float t = .02 * (1. + jit * .25);
  for (int i = 0; i < ${LITE ? 16 : 26}; i++) { float t2 = t * ${LITE ? 1.36 : 1.21}, tm = sqrt(t * t2); if (tm > tmax) break; vec3 p = ro + rd * tm; float H = uRgH * .5, h = (h0 * .8 + dn * tm) / H, r = length(p), hw = abs(dn) * (t2 - t) / H, sg = sqrt(1. + hw * hw * .16); /* a stride that crosses it at a slant takes its share */ float d = exp(-h * h / (2. * sg * sg)) / sg;
    if (d > .002 && r > 1.6 && r < 2.77) { float a = texture2D(uRgP, vec2((r - 1.62) / 1.13, .5)).r, tau = -log(1. - min(a, .90) * .97) / (H * 2.5) * d ${LITE ? '' : '* (.35 + 1.3 * gV3(p * 34.))'} * (t2 - t) * smoothstep(uRgF * .25, uRgF * 1.1, tm); float k = exp(-tau), s = dot(p, uSunD), dd = length(p - uSunD * s); vec3 sh = s < 0. ? smoothstep(vec3(.90, .91, .92), vec3(1.12, 1.115, 1.11), vec3(dd)) : vec3(1.);
      vec3 c = mix(vec3(.58, .50, .42), vec3(.80, .79, .77), smoothstep(.1, .6, a)); C += T * (1. - k) * (c * SE * .155 * sh * (.42 + .26 * mu * mu + 1.05 * pow(max(mu, 0.), 7.)) + vec3(.0016, .0022, .003)); T *= k; }
    t = t2; } return vec4(C / max(1. - T, 1e-4), 1. - T); }
`;
/* bake: one full-screen pass per cube face */
export function bakeSpace(renderer) {
  const mk = (n, fs, o = {}) => { const rt = new THREE.WebGLCubeRenderTarget(n, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: LITE ? 2 : 8, ...o }); const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; varying vec3 d; ${NOISE} ${FB}\nvoid main(){ vec3 p = normalize(d); ${fs} }` }), s = new THREE.Scene(), b = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2, 1, 1, 1), m); s.add(b); const c = new THREE.CubeCamera(.1, 10, rt); c.update(renderer, s); m.dispose(); b.geometry.dispose(); return rt.texture; };
  SPACE.uPl.value = mk(CFG.planet, /* glsl */`
    // ground: continents with broken coasts, dry belts either side of the equator, forest where it rains, ice at the ends
    vec3 w = vec3(f3(p * 1.7 + 3.), f3(p * 1.7 + 11.), f3(p * 1.7 + 23.)) - .5; float cont = f8(p * 1.25 + w * .9 + 5.3), det = f3(p * 7. + w * 2.), fin = f3(p * 46. + w * 5.), r = rdg(p * 5. + w * 1.6);
    float isl = smoothstep(.62, .78, rdg(p * 3.1 + w * 1.2 + 40.)) * .13; float h = cont + (det - .5) * .17 + (fin - .5) * .035 + isl - .600; float lat = abs(p.y + (det - .5) * .16), land = smoothstep(-.0015, .0025, h);
    vec3 sea = mix(vec3(.0030, .0125, .0330), vec3(.0050, .0270, .0510), smoothstep(-.10, -.012, h)); sea = mix(sea, vec3(.022, .105, .118), smoothstep(-.014, -.001, h) * smoothstep(.35, .65, det) * .8); sea *= .86 + .3 * det;
    float wet = f3(p * 2.6 + 31.) + .30 * (smoothstep(.16, .0, lat) - smoothstep(.16, .30, lat) * smoothstep(.62, .42, lat)) - (h - .05) * .5, dry = smoothstep(.48, .32, wet), hi = smoothstep(.03, .17, h) * (.35 + 1. * r); vec3 g = mix(vec3(.026, .056, .016), vec3(.078, .100, .030), det) * (.6 + .9 * fin), d_ = mix(vec3(.225, .205, .095), vec3(.360, .335, .185), det) * (.60 + .75 * fin); d_ = mix(d_, vec3(.220, .160, .080), smoothstep(.5, .7, f3(p * 4.1 + 80.)) * .5); vec3 c = mix(g, d_, dry); c = mix(c, mix(vec3(.085, .070, .055), vec3(.17, .14, .11), fin) * (.55 + .9 * r), clamp(hi, 0., 1.) * .8);
    float riv = smoothstep(.93, .99, 1. - abs(gV3(p * 16. + w * 9.) * 2. - 1.)) * smoothstep(.0, .02, h) * (1. - dry); c = mix(c, vec3(.020, .036, .030), riv * .6); float snow = max(smoothstep(.76, .86, lat + hi * .16), smoothstep(.62, 1.0, hi) * smoothstep(.40, .70, lat)); c = mix(c, vec3(.70, .75, .80), snow); sea = mix(sea, vec3(.50, .60, .68), smoothstep(.86, .93, lat + (det - .5) * .2) * smoothstep(.35, .5, fin)); c = mix(sea, c, land);
    // weather: everything is carried round by large slow swirls and a few storms, then drawn out along the wind
    vec3 q = p; for (int i = 0; i < 6; i++) { vec3 cy = i == 0 ? normalize(vec3(.2, .62, .76)) : i == 1 ? normalize(vec3(-.8, -.42, .43)) : i == 2 ? normalize(vec3(.62, .52, -.58)) : i == 3 ? normalize(vec3(-.55, .60, -.58)) : i == 4 ? normalize(vec3(.75, -.56, .35)) : normalize(vec3(-.28, .26, .92)); float rr = i == 5 ? 260. : i == 2 ? 26. : 40., dc = acos(clamp(dot(p, cy), -1., 1.)), a = (i == 5 ? 5.2 : 3.9) * exp(-dc * dc * rr) * (cy.y < 0. ? -1. : 1.); q = q * cos(a) + cross(cy, q) * sin(a) + cy * dot(cy, q) * (1. - cos(a)); }
    vec3 w1 = v3n(q * 1.9 + 60.) + .5 * v3n(q * 3.9 + 71.), w2 = v3n(q * 9. + 5.) + .5 * v3n(q * 19. + 9.); q += w1 * .20 + w2 * .030; float la = q.y, al_ = abs(la);
    float syn = f3(q * vec3(2.9, 5.0, 2.9) + 90.), big = f3(q * vec3(6., 11., 6.) + w1 * 1.5 + 17.), fib = f8(q * vec3(9., 34., 9.) + w2 * 3. + 33.), hp = 1. - bil(q * 22. + w2 * 2.), hp2 = 1. - bil(q * 64. + 7.);
    float cov = .075 * smoothstep(.13, .02, al_) - .09 * smoothstep(.10, .24, al_) * smoothstep(.50, .34, al_) + .055 * smoothstep(.40, .60, al_); float m = syn + cov - .030 + (big - .5) * .66 + (f3(q * vec3(15., 24., 15.) + w2 * 2. + 8.) - .5) * .34;
    float lump = smoothstep(.30, .78, hp * .62 + hp2 * .38), deck = smoothstep(.535, .80, m + (hp - .55) * .34 + (hp2 - .55) * .22) * (.45 + .55 * lump); // fronts and heaped masses
    float cir = smoothstep(.47, .78, fib + (m - .50) * .9) * .42 * smoothstep(.40, .56, m); // ice cloud, thin and streaked
    float ce = 1. - cell(q * 74.), sc = smoothstep(.24, .62, ce + (hp2 - .5) * .5) * smoothstep(.52, .62, f3(q * 2.9 + 140.)) * smoothstep(.58, .46, m) * .50 * (1. - land * .8); // cellular cloud over cool sea
    float pop = smoothstep(.64, .82, hp2 + (f3(q * 9. + 12.) - .5) * .8) * smoothstep(.40, .52, m) * .50; float k = 1. - (1. - deck) * (1. - cir) * (1. - sc) * (1. - pop); gl_FragColor = vec4(sqrt(clamp(c, 0., 1.)), clamp(k, 0., 1.));`);
  SPACE.uNeb.value = mk(LITE ? 256 : 1024 /* soft clouds only: the stars are drawn sharp on top */, /* glsl */`
    vec3 n = normalize(vec3(.30, .52, .80)); float b = dot(p, n); vec3 w = vec3(f3(p * 2.2 + 4.), f3(p * 2.2 + 14.), f3(p * 2.2 + 24.)) - .5; b += w.x * .22; vec3 cc = normalize(cross(n, vec3(0., 1., .2))); float core = pow(max(0., dot(p, cc) * .5 + .5), 3.);
    float band = exp(-b * b * 22.) * (.35 + 1.1 * core), hal = exp(-b * b * 4.5) * (.2 + .5 * core); float dust = smoothstep(.40, .66, f3(p * 5. + w * 2.4 + 2.)) * exp(-b * b * 70.), gr = f3(p * 9. + w); vec3 c = vec3(.86, .74, .62) * band * (.5 + gr) + vec3(.40, .46, .62) * hal * .35; c *= 1. - dust * .86;
    float e = smoothstep(.55, .85, f3(p * 3. + w * 3. + 50.)) * hal; c += vec3(.62, .16, .13) * e * .5 + vec3(.05, .20, .24) * smoothstep(.5, .8, f3(p * 2.4 + w * 2. + 77.)) * .12; c = mix(vec3(dot(c, vec3(.33))), c, .55); gl_FragColor = vec4(c * .034, 1.);`, { type: THREE.HalfFloatType });
}
export const SKY = /* glsl */`
uniform vec3 uPc, uPax, uSunD, uRingN, uFwd; uniform float uSpin, uJump, uPk, uGas, uPx, uStarK, uSunK; uniform samplerCube uPl, uNeb;
vec3 rotA(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
vec2 sph(vec3 ro, vec3 rd, float r){ float b = dot(ro, rd), c = dot(ro, ro) - r * r, h = b * b - c; if (h < 0.) return vec2(1e5, -1e5); h = sqrt(h); return vec2(-b - h, -b + h); }
// one star per cell of a cube-mapped grid, never smaller than a pixel, dimmer instead
vec3 starL(vec3 d, float n, float dens, float mag){
  vec3 a = abs(d); vec2 uv; float f; if (a.x >= a.y && a.x >= a.z) { uv = d.yz / a.x; f = d.x > 0. ? 1. : 2.; } else if (a.y >= a.z) { uv = d.xz / a.y; f = d.y > 0. ? 3. : 4.; } else { uv = d.xy / a.z; f = d.z > 0. ? 5. : 6.; }
  float sc = 1. / inversesqrt(1. + dot(uv, uv)); uv = (uv * .5 + .5) * n; vec2 i = floor(uv), q = fract(uv) - .5; vec2 k = i + f * 131.; float h = xh(k); if (h > dens) return vec3(0.);
  vec2 o = (vec2(xh(k + 7.1), xh(k + 13.7)) - .5) * .7; float px = uPx * n * .5 * sc; float r = length(q - o) / max(px, .012); float m = pow(xh(k + 3.3), 14.) * 5. + .05 + .30 * pow(xh(k + 5.9), 4.); float t = xh(k + 21.3);
  vec3 c = t < .16 ? vec3(1., .66, .42) : t < .4 ? vec3(1., .86, .70) : t < .78 ? vec3(.95, .97, 1.) : vec3(.70, .82, 1.); return c * m * mag * exp(-r * r * 1.1);
}
// Air. One scattering, thickness measured from Earth and pressed into a shell a little deeper than it should be, so that it shows as a thin bright line.
const float AH = .0033, MH = .0013, AT = 1.030; const vec3 bR = vec3(14.2, 33.0, 80.0), bO = vec3(3.6, 8.6, .5), bM = vec3(5.0), SE = vec3(3.35, 3.30, 3.22);
vec2 chap(float r, float c, vec2 H){ vec2 X = r / H, c0 = sqrt(1.5708 * X); return c0 / ((c0 - 1.) * abs(c) + 1.); }
vec3 sunTr(vec3 p){ float r = length(p), c = dot(p / r, uSunD), h = max(r - 1., 0.); vec2 H = vec2(AH, MH), ch = chap(r, c, H), od = H * exp(-h / H) * ch; if (c < 0.) { float s = r * sqrt(max(1. - c * c, 0.)); od = 2. * H * exp(-clamp((s - 1.) / H, -7., 60.)) * sqrt(1.5708 / H) - od; } return exp(-min((bR + bO) * od.x + bM * od.y, vec3(60.))); }
vec3 atmo(vec3 ro, vec3 rd, float t0, float t1, vec3 col, bool gr){
  const int NA = ${LITE ? 8 : 14}; float mu = dot(rd, uSunD), pR = .0597 * (1. + mu * mu), pM = .1194 * .42 / pow(max(1.5776 - 1.52 * mu, .02), 1.5); vec3 L = vec3(0.), A = vec3(0.); vec2 od = vec2(0.); float tm = .5 * (t0 + t1), hl = .5 * (t1 - t0), pt = t0;
  for (int i = 0; i < NA; i++) { float u = float(i + 1) / float(NA), tn; if (gr) tn = mix(t0, t1, 1. - (1. - u) * (1. - u)); else { float x = u * 2. - 1.; tn = tm + hl * sign(x) * pow(abs(x), 1.8); } float ds = tn - pt; vec3 p = ro + rd * (.5 * (tn + pt)); pt = tn; float h = max(length(p) - 1., 0.); vec2 dn = exp(-h / vec2(AH, MH)) * ds; vec3 tr = exp(-(bR + bO) * (od.x + dn.x * .5) - bM * (od.y + dn.y * .5)) * sunTr(p); L += (dn.x * bR * pR + dn.y * bM * pM) * tr; A += dn.x * bR * exp(-(bR + bO) * od.x) * smoothstep(-.22, .25, dot(normalize(p), uSunD)); od += dn; }
  return col * exp(-(bR + bO) * od.x - bM * od.y) + SE * (L * 1.55 + A * vec3(.0042, .0062, .0090)); }
float ringD(float r, float w){ float x = (r - 1.62) / 1.13; if (x < 0. || x > 1.) return 0.; float a = 0., am = 1., f = 7.; for (int i = 0; i < 8; i++) { a += (xh2(vec2(x * f, float(i) * 7. + 1.5)) - .5) * am * smoothstep(.9, .2, w * f); am *= .80; f *= 2.3; } a = .46 + a * .70; a += .16 * exp(-pow((x - .36) / .09, 2.)) - .20 * smoothstep(.62, .95, x); a = clamp(a, .015, 1.); a *= smoothstep(0., .09, x) * smoothstep(1., .82, x); a *= 1. - .90 * smoothstep(.022, .010, abs(x - .56)); a *= 1. - .6 * smoothstep(.007, .002, abs(x - .81)); a *= 1. - .5 * smoothstep(.005, .001, abs(x - .27)); return pow(a, 1.55) * .78; }
vec4 ringAt(vec3 ro, vec3 rd, float tmax){ float dn = dot(rd, uRingN); if (abs(dn) < 1e-4) return vec4(0.); float t = dot(-ro, uRingN) / dn; if (t < 0. || t > tmax) return vec4(0.); vec3 p = ro + rd * t; float r = length(p); if (r < 1.62 || r > 2.75) return vec4(0.);
  float w = min(length(vec2(dFdx(r), dFdy(r))) / 1.13, .5), a = ringD(r, w), sd = dot(uSunD, uRingN), s = dot(p, uSunD), dd = length(p - uSunD * s); vec3 sh = s < 0. ? smoothstep(vec3(.90, .91, .92), vec3(1.12, 1.115, 1.11), vec3(dd)) : vec3(1.); float mu = dot(rd, uSunD), same = step(0., sd * -dn); // the lit face, or light leaking through
  float ph = mix(.30 + .9 * a * (1. - a) + 1.5 * pow(max(mu, 0.), 5.), .62 + .25 * mu * mu + .8 * pow(max(mu, 0.), 9.), same); vec3 c = mix(vec3(.58, .50, .42), vec3(.80, .79, .77), smoothstep(.1, .6, a)); return vec4(c * SE * .155 * ph * sh + vec3(.0016, .0022, .003), clamp(a * (.95 + .22 / (abs(dn) + .25)), 0., .95) * smoothstep(0., .03, abs(dn) + .02)); }
${NEAR}
vec3 space(vec3 d){
  vec3 c = vec3(0.), sd = d; float jf = 0.;
  if (uJump > .001) { float a = acos(clamp(dot(d, uFwd), -1., 1.)); }
  vec3 bg = textureCube(uNeb, d).rgb * 1.4, st = (starL(d, 46., .15, .62) + starL(d.yzx, 120., .09, .13) + starL(d.zxy, 300., .16, .050)) * uStarK;
  float sm_ = dot(d, uSunD); vec3 sun = vec3(0.); if (sm_ > .2) { vec3 sd_ = d - uSunD * sm_; float th = length(sd_) * 57.3, an = atan(dot(sd_, normalize(cross(uSunD, vec3(0., 1., 0.)))), dot(sd_, normalize(cross(uSunD, cross(uSunD, vec3(0., 1., 0.)))))); // disc, glare, and twelve faint rays from the blades of the iris
    float ry = pow(abs(cos(an * 6. + .4)), 90.) * (.7 + .3 * sin(an * 3. + 1.)); sun = uSunK * (vec3(1., .96, .90) * smoothstep(.36, .27, th) * 130. + vec3(1., .90, .76) * (1.5 * exp(-th * 2.4) + .16 / (1. + th * th * .9) + .014 / (1. + th * .22)) + vec3(1., .93, .84) * ry * (.55 * exp(-th * .75) + .04 * exp(-th * .16))) * smoothstep(.2, .7, sm_); }
  vec3 ro = -uPc; vec2 a = sph(ro, d, AT), g = sph(ro, d, 1.); bool hit = g.x > 0. && g.x < 1e4;
  // stars are lost beside a bright limb
  float tc = max(-dot(ro, d), 0.); vec3 lp = ro + d * tc; float lh = length(lp) - 1., veil = tc > 0. ? smoothstep(-.10, .35, dot(lp / (lh + 1.), uSunD)) * exp(-max(lh, 0.) * 5.5) * uPk : 0.; st *= 1. - .93 * veil; bg *= 1. - .9 * veil; c = (hit ? vec3(0.) : bg + st) * (1. - uJump) + sun;
  if (uJump > .001) { // folding: stars run out into long lines from the point ahead
    vec3 f = uFwd, r = normalize(cross(f, vec3(0., 1., 0.))), u2 = cross(r, f); float an = atan(dot(d, u2), dot(d, r)), ca = acos(clamp(dot(d, f), -1., 1.)); vec3 s2 = vec3(0.); for (int i = 0; i < 3; i++) { float n = 90. + 70. * float(i), k = floor(an / 6.2832 * n), q = fract(an / 6.2832 * n) - .5; float h = xh(vec2(k, float(i) * 9.)); float ph = fract(h * 17. + uTime * (.7 + h) * .9), z = tan(min(ca, 1.45)) ; float l = exp(-pow((log(z + .02) - (ph * 5. - 3.4)) * 1.5, 2.)); s2 += mix(vec3(1., .62, .40), vec3(.55, .85, .95), xh(vec2(k, 4.))) * l * exp(-q * q * 60.) * step(.45, h) * smoothstep(.02, .3, ca); } c = mix(c, s2 * 1.6 + vec3(1., .72, .52) * exp(-ca * 9.) * 1.4 + vec3(.05, .03, .04), uJump); }
  if (uPk > .001) { vec4 rg = ringAt(ro, d, hit ? g.x : 1e4); if (uRgN > .001) rg = mix(rg, ringIn(ro, d, hit ? g.x : 1e4, xh(gl_FragCoord.xy)), uRgN); vec3 pc = c;
    if (hit) { vec3 p = ro + d * g.x, n = p, q = rotA(p, uPax, -uSpin); float w = length(vec3(length(vec2(dFdx(p.x), dFdy(p.x))), length(vec2(dFdx(p.y), dFdy(p.y))), length(vec2(dFdx(p.z), dFdy(p.z))))) * .7, nl = dot(n, uSunD), nv = max(dot(n, -d), .02); vec3 T = sunTr(p * 1.0001), Tc = sunTr(p * 1.0028);
      vec3 cq = rotA(q, uPax, -uTime * .0006), sp = rotA(uSunD, uPax, -uSpin), so = normalize(sp - q * nl) ; // grain finer than the baked picture, each octave let go before it is smaller than a pixel
      vec4 oc = smoothstep(vec4(.55), vec4(.12), w * vec4(90., 210., 480., 1050.)) * vec4(.42, .28, .19, .13); float d1 = 0., d2 = 0.; vec3 qo = q + so * .0016; if (oc.x > 0.) { d1 += (xh3(q * 90.) - .5) * oc.x; d2 += (xh3(qo * 90.) - .5) * oc.x; } if (oc.y > 0.) { d1 += (xh3(q * 210.) - .5) * oc.y; d2 += (xh3(qo * 210.) - .5) * oc.y; } if (oc.z > 0.) { d1 += (xh3(q * 480.) - .5) * oc.z; d2 += (xh3(qo * 480.) - .5) * oc.z; } if (oc.w > 0.) d1 += (xh3(q * 1050.) - .5) * oc.w;
      vec4 s = textureCube(uPl, q); vec3 al = s.rgb * s.rgb; float sea = smoothstep(1.15, 1.8, al.b / max(al.r, .0006)) * step(al.r, .10); al *= 1. + d1 * 1.1 * (1. - sea);
      float c0 = textureCube(uPl, cq).a, cs = textureCube(uPl, cq + so * .010).a, ct = textureCube(uPl, cq + so * .0035).a, ed = smoothstep(.02, .35, c0); float cl = clamp(c0 + d1 * 1.15 * ed * (1.25 - c0), 0., 1.), cn = clamp(ct + d2 * 1.15 * ed * (1.25 - ct), 0., 1.);
      // the ring lays a thin shadow across the world
      float rs = 1.; { float dn = dot(uSunD, uRingN), t = -dot(p, uRingN) / dn; if (t > 0.) rs = 1. - .8 * ringD(length(p + uSunD * t), .02); }
      vec3 E = SE * T * rs, sky = vec3(.10, .19, .36) * .22 * smoothstep(-.12, .35, nl), nt = vec3(.0011, .0014, .0021); float day = max(nl, 0.);
      vec3 gnd = al * (E * day * (1. - .72 * smoothstep(.1, .7, cs)) * .318 + sky * .5 + nt); { vec3 hv = normalize(uSunD - d); float wv = xh3(q * 16.) * .6 + xh3(q * 41.) * .4, nh = max(dot(n, hv), .05), s2 = .020 + .030 * wv, tn = (1. / (nh * nh) - 1.) / s2, vh = max(dot(-d, hv), 0.), F = .02 + .98 * pow(1. - vh, 5.); float gl = F * exp(-tn) / (12.566 * s2 * nv * nh * nh * nh * nh); gnd += sea * E * min(gl, 9.) * step(0., nl) * smoothstep(0., .08, nl) * (1. - .85 * smoothstep(.05, .6, cs)); gnd += sea * sky * (.02 + .5 * pow(1. - nv, 5.)); }
      float low = smoothstep(.75, .05, nl), rel = clamp((cl - cn) * mix(.9, 2.6, low), -1., 1.), th = 1. - exp(-cl * cl * 2.2 - cl * 1.5), wrap = clamp(nl * 1.05 + .06, 0., 1.); vec3 cc = vec3(.88, .89, .90) * (SE * vec3(.94, 1., 1.10) * Tc * rs * wrap * (1.06 + .66 * rel + .30 * cl) * .318 + sky * (.75 + .3 * rel) + nt * 1.6); float op = th * (1. + .25 * (1. - nv) * th);
      if (nl < -.05) { vec3 lc = floor(cq * 26.); float lh_ = xh(lc.xy + lc.z * 17.), fl = step(.965, lh_) * smoothstep(.45, .9, c0) * pow(max(0., xh(vec2(floor(uTime * 9. + lh_ * 70.), lh_ * 31.)) - .86) * 7., 2.); vec3 lf = fract(cq * 26.) - .5; cc += vec3(.55, .62, 1.) * fl * exp(-dot(lf, lf) * 26.) * .5; }
      pc = atmo(ro, d, max(a.x, 0.), g.x, mix(gnd, cc, clamp(op, 0., .985)), true); }
    else if (a.y > 0. && a.x < 1e4) { pc = atmo(ro, d, max(a.x, 0.), a.y, c, false); pc += vec3(.004, .009, .006) * exp(-pow((lh - .0145) / .0016, 2.)) * smoothstep(.05, -.25, dot(normalize(lp), uSunD)); }
    pc = mix(pc, rg.rgb, rg.a); c = mix(c, pc, uPk); }
  return c;
}
`;
const HASH = `float xh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n#define xh2 gV2\n#define xh3 gV3\n`;
export function buildSky(W) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { ...U, ...SPACE }, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `precision highp float; uniform float uTime, uHdr; varying vec3 vD; ${NOISE}\n${HASH}\n${SKY}\nvoid main(){ gl_FragColor = vec4(space(normalize(vD)), 1.); ${SQUEEZE} }` });
  const me = W.sky = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), m); me.frustumCulled = false; me.renderOrder = 900; me.name = 'space'; W.scene.add(me);
  { // how thick the ring lies at every radius, noted once
    const rt = new THREE.WebGLRenderTarget(1024, 1, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), b = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: SPACE, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; varying vec2 v; uniform float uTime; ${NOISE}\n${HASH}\n${SKY.slice(SKY.indexOf('float ringD('), SKY.indexOf('vec4 ringAt('))}\nvoid main(){ gl_FragColor = vec4(ringD(1.62 + 1.13 * v.x, .0008)); }` })), sc = new THREE.Scene(), old = W.renderer.getRenderTarget(); b.frustumCulled = false; sc.add(b); W.renderer.setRenderTarget(rt); W.renderer.render(sc, new THREE.Camera()); W.renderer.setRenderTarget(old); b.material.dispose(); b.geometry.dispose(); SPACE.uRgP.value = rt.texture; }
  W.updates.push((t, dt) => { SPACE.uSpin.value += dt * .0022; }); return me;
}
