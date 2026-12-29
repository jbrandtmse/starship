// What the ship's cat looks like: her coat, her eyes, her whiskers. Three things to draw and four small shaders, all of them her own, made once.
//   The coat is her skin drawn a few times over, each time a little further out, with the hairs cut through at that height. Between one layer and the next the eye's own line is followed
//   for a couple of steps, so few layers look like many. Where hairs are finer than a point of the picture their average is used instead, and nothing crawls.
//   Light is worked out at her corners, not at every point: fur is soft enough for that, and it makes eight layers cost about what one would.
import * as THREE from 'three';
import { U, SQUEEZE, LN, RANGE } from './core.js';
import { LITE, TINY } from './device.js';
import { NB, SKULL, HS } from './cat-rig.js';

export const NSH = 7; // how many shapes can be at work at once
/* where a point of her is: her shape in this pose, then her bones. Everything that draws her begins with this, her shadow too */
const FORM = /* glsl */`
attribute vec4 aSi, aSw, aFur, aMisc; uniform vec4 uB[${NB * 3}]; uniform highp sampler2D tSh; uniform vec2 uSh[${NSH}]; uniform vec4 uLid; uniform vec3 uEyeC;
mat3 cR; vec3 cT; float cAo, cHd = 0.; // cHd: how much of this is her head
void cat(out vec3 p, out vec3 n){ p = position; n = normal; cAo = aMisc.z;
  if (aMisc.w > 2.5 && aMisc.w < 3.5) { float l = p.x > 0. ? 1. : 0.; vec2 k = l > .5 ? uLid.xz : uLid.yw; vec3 e = vec3(p.x > 0. ? uEyeC.x : -uEyeC.x, uEyeC.yz), d = p - e; float r = length(d); vec3 a = texelFetch(tSh, ivec2(gl_VertexID, 12), 0).xyz, b = texelFetch(tSh, ivec2(gl_VertexID, 14), 0).xyz; d += a * k.x + b * k.y; r = mix(r, length(p + a - e), k.x); p = e + normalize(d) * r; n = normalize(mix(n, normalize(d), .8)); }
  else for (int i = 0; i < ${NSH}; i++) { if (uSh[i].x < 0.) break; int y = int(uSh[i].x) * 2; vec4 a = texelFetch(tSh, ivec2(gl_VertexID, y), 0), b = texelFetch(tSh, ivec2(gl_VertexID, y + 1), 0); p += a.xyz * uSh[i].y; n += b.xyz * uSh[i].y; cAo += a.w * uSh[i].y; }
  vec4 x = vec4(0.), y = x, z = x; for (int i = 0; i < 4; i++) { int b = int(aSi[i] + .5) * 3; float w = aSw[i]; if (b > 17 && b < 41) cHd += w; x += uB[b] * w; y += uB[b + 1] * w; z += uB[b + 2] * w; } cR = transpose(mat3(x.xyz, y.xyz, z.xyz)); cT = vec3(x.w, y.w, z.w); }
`;
/* the room's light at a point, much as people get it (people.js): a soft key from where most of it comes from, a fill, a rim, and lamps that are near */
const LIGHT = /* glsl */`
#define LN ${LN}
uniform vec4 uLP[LN], uLC[LN]; uniform int uLN; uniform vec3 uSky, uGnd, uAlertC, uSunCol, uSunDir, uVa, uVb, uRk; uniform float uAlert, uPower, uRy, uRo, uLevel, uExpo; uniform vec4 uRt, uKey, uRim, uGain; uniform highp sampler3D uV0, uV1;
vec3 rl(vec3 p){ p -= vec3(uRt.z, uRy, uRt.w); return vec3(p.x * uRt.x - p.z * uRt.y, p.y, p.x * uRt.y + p.z * uRt.x); }
vec3 wd(vec3 d){ return vec3(d.x * uRt.x + d.z * uRt.y, d.y, -d.x * uRt.y + d.z * uRt.x); }
float lobe(vec3 dir, vec3 n){ float r = min(length(dir), .97), q = .5 + .5 * dot(dir, n) / max(r, 1e-3), p = 1. + 2. * r, a = (1. - r) / (1. + r); return a + (1. - a) * (p + 1.) * pow(max(q, 1e-4), p); }
#include <packing>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS]; uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS]; uniform vec2 uKd;
float keySh(vec3 w){ vec3 c = (directionalShadowMatrix[2] * vec4(w, 1.)).xyz; vec2 e = abs(c.xy * 2. - 1.); float k = smoothstep(1., .8, max(e.x, e.y)) * step(c.z, 1.) * step(0., c.z); if (k <= 0.) return 1.; float s = 0.; for (int i = 0; i < 7; i++) { float r = sqrt((float(i) + .5) / 7.), t = float(i) * 2.39996; float dh = (c.z - unpackRGBAToDepth(textureLod(directionalShadowMap[2], c.xy + vec2(cos(t), sin(t)) * r * uKd.y, 0.))) * uKd.x; s += smoothstep(.05, .40, dh) * exp(-dh * 1.1); } return 1. - k * .85 * s / 7.; }
float sunAt(sampler2D m, vec3 c, float b){ float s = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2. - 1.; s += step(c.z - b, unpackRGBAToDepth(textureLod(m, c.xy + o * .0006, 0.))); } return s * .25; }
float sunSh(vec3 w, vec3 n){ vec3 c = (directionalShadowMatrix[0] * vec4(w + n * .03, 1.)).xyz, e = abs(c * 2. - 1.); if (max(e.x, max(e.y, e.z)) < .95) return sunAt(directionalShadowMap[0], c, .0006); c = (directionalShadowMatrix[1] * vec4(w + n * .2, 1.)).xyz; e = abs(c * 2. - 1.); return max(e.x, max(e.y, e.z)) < 1. ? sunAt(directionalShadowMap[1], c, .0012) : 1.; }
#else
float keySh(vec3 w){ return 1.; } float sunSh(vec3 w, vec3 n){ return 1.; }
#endif
void lightAt(vec3 w, vec3 n, float ao, out vec3 key, out vec3 fill, out vec3 rim){
  vec3 lp = vec3(0.); for (int i = 0; i < LN; i++) { if (i >= uLN) break; vec3 g = uLP[i].xyz - w; float d2 = dot(g, g), r = uLP[i].w; if (d2 > r * r) continue; float q = 1. - d2 * d2 / (r * r * r * r); vec3 c = uLC[i].rgb * (q * q / (d2 + .15)); c /= max(1., pow(max(c.r, max(c.g, c.b)) / (1.7 * max(uLevel, .3)), .6)); lp += c * max(.35 + .65 * dot(n, g / sqrt(d2)), 0.) * .8; }
  if (uRo > .5) { vec3 sky = mix(uSky, vec3(dot(uSky, vec3(.3333))), .35) * ${Math.PI.toFixed(5)}; float s = sunSh(w, n); key = uSunCol * s * .66; fill = (mix(uGnd, uSky, n.y * .5 + .5) * ${Math.PI.toFixed(5)} * .85 + sky * (.30 + .9 * max(0., .4 + .6 * dot(n, uKey.xyz)))) * ao; rim = sky * 1.3 + uSunCol * s * .25; }
  else { vec3 q = clamp((rl(w + n * .10) - uVa) * uVb, 0., 1.); vec4 a = textureLod(uV0, q, 0.), b = textureLod(uV1, q, 0.); vec3 e0 = a.rgb * a.rgb * ${RANGE}., dr = wd(b.xyz * 2. - 1.); float al = a.a * a.a * 4.;
    vec3 lv = e0 * uRk * uPower; float av = max(uLevel * dot(uRk, vec3(.3333)) * uPower, .03), x = max(dot(lv, vec3(.3333)), 1e-4) / av; lv *= (x < 1. ? max(sqrt(x), .80) : 1. + .72 * (1. - exp(-(x - 1.) * 1.05))) / x; { float z = dot(lv, vec3(.3333)) * uExpo; if (z > 1.4) lv *= (1.4 + (z - 1.4) * .55) / z; } lv = mix(vec3(dot(lv, vec3(.3333))), lv, .42) + uAlertC * al * uAlert * .8;
    /* less colour than the air has: a grey cat by a green lamp is still seen to be grey */ float ks = keySh(w), wr = .5 + .5 * dot(n, uKey.xyz); key = lv * (.62 + min(length(dr), .9)) * uGain.x * uKey.w * mix(1., ks, .62); fill = lv * uGain.y * mix(1., ks, .3) * ao * (.15 + .22 * lobe(dr * .5, n) + .20 * wr * wr); rim = lv; }
  fill += lp; rim = (rim + lp * .5) * uRim.w * uGain.z; }
`;
const FOG = `uniform vec4 uFog; uniform vec3 uFogC, uFogS;`, FOGV = /* glsl */`vec4 fogAt(vec3 w){ float d = length(w - cameraPosition), h = max(.02, (exp(-max(cameraPosition.y, 0.) * uFog.y) + exp(-max(w.y, 0.) * uFog.y)) * .5); return vec4(mix(uFogC, uFogS, pow(max(dot((w - cameraPosition) / max(d, 1e-3), uSunDir), 0.), 6.) * .8), uRo > .5 ? 1. - exp(-pow(d * uFog.x * h, 1.2)) : 0.); }`;
const END = '\n#define SC_U\nuniform float uHdr, uTime; void done(vec3 c, float a){ gl_FragColor = vec4(mix(c, vFog.rgb, vFog.a), a); ' + SQUEEZE + ' }';

/* a little box of hairs, seen end on, that repeats: red how near a hair's middle (and how tall that hair is), green which hair, blue slow drifts of tone */
export function* hairs() {
  const N = TINY ? 32 : 64, G = TINY ? 11 : 21, A = new Uint8Array(N * N * N * 4), R = (i => () => { i = Math.imul(i, 1103515245) + 12345 >>> 0; return (i >>> 8 & 65535) / 65535; })(77), P = new Float32Array(G * G * G * 5); for (let i = 0; i < P.length; i++) P[i] = R(); const S = 6, sm = Float32Array.from({ length: S * S * S }, R), w = (a, n) => (a % n + n) % n;
  const slow = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, e = t => t * t * (3 - 2 * t), F = e(f), H = e(g), J = e(h), a = (p, q, r) => sm[w(i + p, S) + S * (w(j + q, S) + S * w(k + r, S))], m = (p, q, t) => p + (q - p) * t; return m(m(m(a(0, 0, 0), a(1, 0, 0), F), m(a(0, 1, 0), a(1, 1, 0), F), H), m(m(a(0, 0, 1), a(1, 0, 1), F), m(a(0, 1, 1), a(1, 1, 1), F), H), J); };
  for (let z = 0; z < N; z++) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * G, Y = y / N * G, Z = z / N * G, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z); let b = 9, id = 0, tall = 0; for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) for (let e = -1; e <= 1; e++) { const q = (w(i + e, G) + G * (w(j + d, G) + G * w(k + c, G))) * 5, dx = i + e + P[q] - X, dy = j + d + P[q + 1] - Y, dz = k + c + P[q + 2] - Z, l = (dx * dx + dy * dy + dz * dz) / (.55 + .9 * P[q + 4]); if (l < b) { b = l; id = P[q + 3]; tall = P[q + 4]; } } const o = (x + N * (y + N * z)) * 4; A[o] = 255 * Math.max(0, 1 - Math.sqrt(b) * 1.02) * (.62 + .38 * tall) / .8; A[o + 1] = id * 255; A[o + 2] = slow(x / N * S, y / N * S, z / N * S) * 255; A[o + 3] = 255; } if (z % 4 === 3) yield; }
  const t = new THREE.Data3DTexture(A, N, N, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const base = (u, o) => { const m = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...U, ...u }, lights: true, toneMapped: false, ...o }); m.userData.room = u; return m; };
/* u: her own set of numbers (roomUniforms and what is added in cat.js) */
export const furMat = u => base(u, { transparent: true, defines: { STEPS: TINY ? 2 : LITE ? 2 : 4, TAPS: TINY ? 1 : LITE ? 2 : 4 }, vertexShader: /* glsl */`
${FORM} ${LIGHT} ${FOG} ${FOGV}
uniform float uN, uLong, uFuzz, uFirst; uniform vec4 uHand; varying float vHd; varying vec4 vP, vN, vC, vV, vFog; varying vec3 vNw, vTw, vKey, vFill, vRim, vX; varying vec4 vM;
void main(){ vec3 p, n; cat(p, n); n = normalize(n); float h = float(gl_InstanceID) / max(uN - 1., 1.); if (h > 1.0001) { gl_Position = vec4(2., 2., 2., 1.); return; } /* uN need not be whole: a layer leaves by the top, where it is nothing */ float L = aFur.w * uLong * (1. + uFuzz * 1.5 * smoothstep(-.195, -.25, position.z)); /* a tail that has taken offence */ vec3 nm = normalize(cR * n), cm = cR * aFur.xyz, q = cR * p + cT, w0 = (modelMatrix * vec4(q, 1.)).xyz;
  mat3 mr = mat3(modelMatrix); vec3 nw = normalize(mr * nm); { float d = distance(w0, uHand.xyz); L *= mix(1., smoothstep(.015, .055, d) * .6 + .4, uHand.w); } q += nm * L * h; vec3 w = (modelMatrix * vec4(q, 1.)).xyz, v = normalize(cameraPosition - w); vX = w;
  vP = vec4(p, h); vN = vec4(n, L); vC = vec4(aFur.xyz, distance(cameraPosition, w)); vec3 vm = transpose(mr) * v; vV = vec4(transpose(cR) * vm, aMisc.w); vNw = nw; vTw = mr * cm; vM = vec4(aMisc.xy, clamp(cAo, 0., 1.), 0.);
  lightAt(w0 + nw * .01, nw, vM.z, vKey, vFill, vRim); vFog = fogAt(w); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); vHd = uFirst > .5 ? cHd + smoothstep(.10, .055, distance(cameraPosition, w)) : 0.; /* seen from inside it (paws-body.js) */ }`, fragmentShader: /* glsl */`
precision highp sampler3D; varying float vHd; uniform sampler3D tHair; uniform float uN, uPxl, uLong, uRo; uniform vec3 uSunDir, uHc; uniform vec4 uKey, uRim, uGain; varying vec4 vP, vN, vC, vV, vFog; varying vec3 vNw, vTw, vKey, vFill, vRim, vX; varying vec4 vM; ${END}
const mat3 TW = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6);
#include <catcoat>
void main(){ if (vHd > .22) discard; vec3 N = normalize(vN.xyz), T = normalize(vC.xyz), V = normalize(vV.xyz), Nw = normalize(vNw), Tw = normalize(vTw), Vw = normalize(cameraPosition - vX); float h = vP.w, L = max(vN.w, 1e-5), px = vC.w * uPxl; /* metres to one point of the picture here */ float nv = clamp(dot(Nw, Vw), 0., 1.), kind = vV.w;
  vec3 ton; float bare, gloss; coat(vP.xyz, N, kind, vM, px, ton, bare, gloss); vec3 K = uRo > .5 ? uSunDir : uKey.xyz; float nl = dot(Nw, K);
  if (h < .001 || bare > .5 && h < 1.5 / uN) { // the skin itself, and the deepest fur
    if (h > .001) discard; vec3 c = ton * mix(kind > 1.5 ? .86 : .34, 1., bare); vec3 e = vKey * max(mix(.25 + .75 * nl, nl, bare), 0.) * mix(.55, 1., bare) + vFill; vec3 H = normalize(K + Vw); float s = pow(max(dot(Nw, H), 0.), 26.) * gloss; done(c * e * .3183 + vKey * s * .10 + vFill * pow(1. - nv, 4.) * gloss * (kind > 2.5 ? .02 : .12), 1.); return; }
  if (bare > .5 || L < .0003) discard;
  // follow the line of sight down to the layer below, and see what hairs it meets
  float D = 1. / (uN - 1.), rough = clamp(px / .00085, 0., 1.), st = min(D / max(nv, .22), 2.6 * D) / float(STEPS), dh = D / float(STEPS); vec3 dv = (N * dot(V, N) - V) * L * st; float a = 0.; vec3 col = vec3(0.); float id = .5, hh = h, lit = 0.;
  // locks and streaks: the same hairs seen coarsely, drawn out along the way they lie
  vec3 p0 = vP.xyz; float lk = 0., sk = 0.; for (int i = 0; i < TAPS; i++) { float o = (float(i) - .5 * float(TAPS - 1)) / float(TAPS); lk += texture(tHair, TW * (p0 - T * o * .016) * 15. + .31).b; sk += texture(tHair, TW * (p0 - T * o * .0075) * 41.).r; } lk = (lk / float(TAPS) - .5) * 2.2; sk = (sk / float(TAPS) - .36) * 2.6;
  for (int i = 0; i < STEPS; i++) { float y = h - dh * (float(i) + .5 * float(STEPS > 1)); vec3 q = p0 + dv * float(i) - T * L * (.55 * y + .85 * y * y); vec2 f = texture(tHair, TW * q * 64., -.7).rg; float cut = mix(.14, .74, pow(y, .8)) - lk * .05 - sk * .10, fl = smoothstep(cut - .10, cut + .15, f.r), av = clamp(.97 * pow(1. - y, 1.15) + lk * .05 + sk * mix(.10, .34, y) * (1. - y * y), 0., 1.); float d = mix(fl, av, rough); d = 1. - pow(1. - clamp(d, 0., .995), 1.35 / float(STEPS)); float g = (1. - a) * d; a += g; lit += g * y; id += g * (f.g - .5); }
  if (a < .012) discard; float y = lit / a; id = (id - .5) * (1. - .7 * rough);
  // a hair is dark at the root, grey along its length, and silver at the tip
  vec3 c = ton * (1. + .035 * lk + .17 * sk + .36 * id) * mix(.42, 1.04, smoothstep(.05, .75, y)); c = mix(c, uHc, smoothstep(.55, 1.05, y + id * .6 + sk * .35) * .46);
  float shade = mix(.40, 1., smoothstep(-.1, .85, y + lk * .06 + sk * .20)); vec3 Hd = normalize(Tw * (.80 + .3 * y) + Nw * (.62 - .25 * y) + (Tw.yzx - .5 * Nw.zxy) * (id * .5 + lk * .16)); float tl = dot(Hd, K), tv = dot(Hd, Vw), sl = sqrt(max(0., 1. - tl * tl)), sv = sqrt(max(0., 1. - tv * tv));
  float wrap = max(0., (nl + .32) / 1.32), dif = wrap * (.55 + .45 * sl); float s1 = pow(max(0., sl * sv - tl * tv), 18.), s2 = pow(max(0., sl * sv - (tl + .12) * (tv + .12)), 5.); // the shine along the hair: a small one off its surface and a broad one from inside it
  vec3 e = c * (vKey * dif * shade + vFill * mix(.75, 1., y)) * .3183 + vKey * wrap * shade * (s1 * vec3(.030) + c * s2 * .085) * .9;
  // light from behind gets caught in the ends of the fur
  float fr = pow(1. - nv, 2.6); vec3 rd = uRim.xyz; float rm = .20 + .80 * smoothstep(-.2, .8, dot(Nw, rd)); e += vRim * fr * rm * (kind > 2.5 ? .15 : 1.) * (.35 + .65 * y) * mix(.4, 1., vM.z) * (c * .55 + .045) ; float bk = pow(max(0., dot(-Vw, K)), 3.) * fr; e += vKey * bk * (c + .10) * .55;
  done(e, clamp(a, 0., 1.)); }`.replace('#include <catcoat>', /* glsl */`
float ell(vec2 p, vec2 r){ return length(p / r) - 1.; }
/* her markings and her bare places, from where a point is on her at rest: grey, a darker line down the back, the ghost of rings on tail and legs, dark rims to the eyes, the leather of the nose, the line of the mouth, the pads */
void coat(vec3 p, vec3 n, float kind, vec4 m, float px, out vec3 c, out float bare, out float gloss){ vec3 g = vec3(.126, .136, .157); bare = 0.; gloss = 0.; c = g; float up = smoothstep(.35, .95, n.y), ax = abs(p.x);
  c *= 1. - .30 * up * smoothstep(.030, .004, ax) * smoothstep(.25, .10, p.z); c = mix(c, g * vec3(1.32, 1.30, 1.26), smoothstep(.1, -.9, n.y) * .5); c *= .93 + .14 * smoothstep(.02, .20, p.y);
  float r = sin(p.y * 300. + p.z * 120.) * smoothstep(-.19, -.22, p.z) + sin(p.y * 260. + 1.) * smoothstep(.12, .06, p.y) * step(-.19, p.z) * .8; c *= 1. - .10 * smoothstep(.1, .9, r);
  if (kind < .5) { float sole = smoothstep(.0072, .0050, p.y) * smoothstep(-.55, -.8, n.y); bare = sole; if (sole > .5) { c = vec3(.085, .066, .072); gloss = .5; } return; }
  if (kind > 3.5) { bare = 1.; gloss = 1.; c = vec3(.46, .17, .17); return; }
  if (kind > 2.5) { bare = m.x; gloss = .8 * m.x; c = mix(g * .92, vec3(.022, .019, .021), smoothstep(.15, .7, m.x)); return; }
  if (kind > 1.5) { bare = m.x > .5 ? 1. : 0.; gloss = .15; c = mix(c, vec3(.235, .160, .158), smoothstep(.2, .8, m.x)); return; }
  vec3 q = (p - vec3(0., ${SKULL[1].toFixed(4)}, ${SKULL[2].toFixed(4)})) * ${(100 / HS).toFixed(3)}; float qx = abs(q.x), w = px * 100.; // centimetres from the middle of the skull
  float mz = length(vec3(qx * .8, q.y + 1.9, q.z - 4.7)); c = mix(c, g * 1.35, smoothstep(2.0, .8, mz) * .7);
  { float a = smoothstep(.10, .0, abs(qx - .62 - .16 * (q.y - 1.) ) - .10) * smoothstep(.9, 1.5, q.y) * smoothstep(3.4, 2.4, q.y); c *= 1. - .16 * a; } // the ghost of the letter every cat has on its forehead
  { vec3 e = vec3(qx - 2.12, q.y + .25, q.z - 2.85); float d = length(e) - 1.22; c = mix(vec3(.026, .022, .024), c, smoothstep(.0, .22, d)); c = mix(c, g * 1.6, smoothstep(.55, .3, d) * smoothstep(.16, .3, d) * .35); }
  if (q.z > 4.) { float yy = q.y + 1.02; // the nose: a soft three-cornered leather with two commas in it
    float top = .62 - .30 * smoothstep(.0, -.5, yy) - .55 * smoothstep(-.18, -.62, yy), no = max(qx - top, max(yy - .02 + qx * .10, -.62 - yy)); float nz = smoothstep(.05 + w, -.03 - w, no) * step(5.1, q.z); if (nz > .5) { bare = 1.; gloss = 1.; c = vec3(.095, .072, .078); float ns = min(ell(vec2(qx - .30, yy + .30), vec2(.16, .10)), ell(vec2(qx - .44, yy + .26), vec2(.12, .05))); c *= mix(.12, 1., smoothstep(-.3, .3, ns)); c *= mix(.6, 1., smoothstep(.0, .035 + w, qx) ); return; }
    float ph = smoothstep(.055 + w, .015, qx) * step(q.y, -1.55) * step(-2.22, q.y), mo = -2.20 - .40 * smoothstep(.0, 1.25, qx) + .10 * smoothstep(1.1, 1.9, qx); float ln = max(ph, smoothstep(.065 + w, .01, abs(q.y - mo)) * mix(1., .35, smoothstep(.2, 1.2, qx)) * smoothstep(1.8, 1.1, qx)); c *= 1. - .80 * ln * step(4.2, q.z + qx * .35); }
}`) });

/* her shadow: only her skin */
export const shadeMat = u => { const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `${FORM} varying vec2 vZ; void main(){ vec3 p, n; cat(p, n); p += normalize(n) * aFur.w * .5; vec4 q = projectionMatrix * modelViewMatrix * vec4(cR * p + cT, 1.); vZ = q.zw; gl_Position = q; }`, fragmentShader: '#include <packing>\nvarying vec2 vZ; void main(){ gl_FragColor = packDepthToRGBA(.5 * vZ.x / vZ.y + .5); }' }); m.userData.room = u; return m; };

/* eyes: a clear dome over a flat, deep iris. The pupil is a slit that opens until it is nearly all there is */
export const eyeMat = u => base(u, { vertexShader: /* glsl */`
attribute vec4 aSi; uniform vec4 uB[${NB * 3}]; uniform vec4 uGaze; ${LIGHT} ${FOG} ${FOGV} varying vec3 vL, vVl, vNw, vW, vKey, vFill, vRim, vNl, vKl; varying vec4 vFog; varying float vS;
void main(){ int b = int(aSi.x + .5) * 3; mat3 R = transpose(mat3(uB[b].xyz, uB[b + 1].xyz, uB[b + 2].xyz)); vec3 q = R * position + vec3(uB[b].w, uB[b + 1].w, uB[b + 2].w), w = (modelMatrix * vec4(q, 1.)).xyz; mat3 mr = mat3(modelMatrix); vL = position; vNl = normal; vNw = normalize(mr * (R * normal)); vW = w; vVl = transpose(R) * (transpose(mr) * (cameraPosition - w)); vS = aSi.y; vKl = transpose(R) * (transpose(mr) * (uRo > .5 ? uSunDir : uKey.xyz)); lightAt(w + vNw * .02, vNw, 1., vKey, vFill, vRim); vFog = fogAt(w); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: /* glsl */`
uniform sampler2D envMap; uniform float uPupil, uShine, uRo, uPower, uEr, uAvg; uniform vec3 uSunDir; uniform vec4 uKey, uLid; varying vec3 vL, vVl, vNw, vW, vKey, vFill, vRim, vNl, vKl; varying vec4 vFog; varying float vS; ${END}
#include <common>
#include <cube_uv_reflection_fragment>
float hs(float n){ return fract(sin(n * 12.9898) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = i.x + i.y * 57.; return mix(mix(hs(a), hs(a + 1.), f.x), mix(hs(a + 57.), hs(a + 58.), f.x), f.y); }
void main(){ vec3 V = normalize(vVl), N = normalize(vNl), Nw = normalize(vNw), Vw = normalize(cameraPosition - vW), K = uRo > .5 ? uSunDir : uKey.xyz; vec3 p = vL / uEr; float r0 = length(p.xy);
  // through the clear part to the iris, bent as water bends it
  vec3 d = refract(-V, N, .75); float zi = .74; float t = (p.z - zi) / max(-d.z, .15); vec2 q = p.xy + d.xy * max(t, 0.); float r = length(q), th = atan(q.y, q.x); float IR = .80;
  float o = uPupil, hw = mix(.030, .66, o * o * (3. - 2. * o)), hh = mix(.60, .70, o); float sl = length(vec2(q.x / hw, q.y / hh)), vt = 1. - pow(min(abs(q.y) / hh, 1.), mix(1.7, 2.2, o)); float edge = abs(q.x) - hw * sqrt(max(vt, 0.)); if (abs(q.y) > hh) edge = max(edge, abs(q.y) - hh); float aa = fwidth(edge) + .012; float pu = smoothstep(aa, -aa, edge);
  float fb = vn(vec2(th * 16. + 90., r * 3.)) * .5 + vn(vec2(th * 41. + 30., r * 5.)) * .35 + vn(vec2(th * 90., r * 9.)) * .15; float near = smoothstep(.34, .0, edge);
  vec3 am = mix(vec3(.62, .235, .022), vec3(.80, .43, .055), smoothstep(.25, .75, r)); am = mix(am, vec3(.50, .40, .075), near * .55); am *= .52 + .85 * fb; am *= mix(1., .30, smoothstep(.66, .82, r)); am *= mix(.62, 1., smoothstep(.0, .07, edge)); // copper by the pupil going to amber, and a dark ring round it all
  vec3 c = mix(am, vec3(.0025), pu); float wh = smoothstep(IR, IR + .05, r); c = mix(c, vec3(.040, .031, .028), wh * step(.75, r0));
  // shade of the lids, and light that comes in at one side and gathers at the other
  float lid = mix(.38, 1., smoothstep(.80, .05, q.y + .12)) * mix(.55, 1., smoothstep(-.95, -.45, q.y)); float nl = max(0., dot(Nw, K)); float ca = .75 + .9 * smoothstep(.1, .9, dot(normalize(vec3(-q, .35)), normalize(vec3(vKl.xy, .4)))) * (1. - pu); vec3 e = c * (vKey * (.35 + .65 * nl) + vFill * 1.35) * lid * ca * .3183;
  // what the back of the eye sends straight back to whoever is looking, when it is dark and the pupil is wide
  float back = pu * uShine * pow(max(V.z, 0.), 6.) * smoothstep(1.05, .2, length(q / vec2(hw, hh))); e += mix(vec3(.20, .85, .42), vec3(.75, .72, .20), smoothstep(-.4, .5, q.y)) * back * .55;
  // the wet surface
  vec3 R = reflect(-Vw, Nw); float f = .025 + .975 * pow(1. - max(dot(Nw, Vw), 0.), 5.); float oc = clamp(dot(vFill + vKey * .4, vec3(.33)) / max(uAvg, .05), .15, 1.2); vec3 en = textureCubeUV(envMap, R, .04).rgb * uPower * oc; e += min(en, vec3(6.)) * f * mix(.5, 1., smoothstep(.8, .0, p.y)) * 1.1; vec3 H = normalize(K + Vw); float g = pow(max(dot(Nw, H), 0.), 900.); e += vKey * g * 1.6; e += vKey * pow(max(dot(Nw, normalize(H + vec3(.0, -.12, 0.))), 0.), 260.) * .03; done(e, 1.); }` });

/* whiskers and brows: ribbons that are never thinner than a point of the picture, only fainter */
export const hairMat = u => base(u, { transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: /* glsl */`
attribute vec4 aDir, aSi; uniform vec4 uB[${NB * 3}]; uniform float uPxl; ${LIGHT} ${FOG} ${FOGV} varying vec3 vCol; varying vec4 vFog; varying float vA, vU;
void main(){ int b = int(aSi.x + .5) * 3; mat3 R = transpose(mat3(uB[b].xyz, uB[b + 1].xyz, uB[b + 2].xyz)); mat3 mr = mat3(modelMatrix); vec3 w = (modelMatrix * vec4(R * position + vec3(uB[b].w, uB[b + 1].w, uB[b + 2].w), 1.)).xyz, d = normalize(mr * (R * aDir.xyz)), v = cameraPosition - w; float l = length(v), px = l * uPxl, wd = max(aSi.y, px * .62); v /= l; vec3 s = normalize(cross(d, v)); w += s * wd * aDir.w; vA = min(1., aSi.y / wd) * aSi.z; vU = aDir.w; vec3 k, f, r; lightAt(w, v, 1., k, f, r); vec3 K = uRo > .5 ? uSunDir : uKey.xyz; float tl = dot(d, K), sl = sqrt(max(0., 1. - tl * tl)), sp = pow(max(0., sl * sqrt(max(0., 1. - pow(dot(d, v), 2.))) - tl * dot(d, v)), 14.); vCol = vec3(.80, .79, .77) * (k * (.25 + .55 * sl) + f) * .3183 * 1.2 + k * sp * .25; vFog = fogAt(w); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: `varying vec3 vCol; varying vec4 vFog; varying float vA, vU; ${END} void main(){ done(vCol, vA * smoothstep(1., .35, abs(vU))); }` });

/* the soft shade she puts on whatever she is on: each part of her is taken for a ball, and what a ball hides of the light from above is simple to say. uBl: where the balls are, in her own space, and how large */
export const NBL = 13;
export const poolMat = u => { const m = new THREE.ShaderMaterial({ uniforms: { uBl: u.uBl, uDeep: u.uDeep }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec4 uBl[${NBL}]; uniform float uDeep; varying vec2 vQ; void main(){ float o = 1.; for (int i = 0; i < ${NBL}; i++) { vec3 d = uBl[i].xyz - vec3(vQ.x, 0., vQ.y); float d2 = dot(d, d) + 1e-6, r2 = uBl[i].w * uBl[i].w; o *= 1. - .92 * clamp(max(d.y, 0.) * r2 / (d2 * sqrt(d2)), 0., 1.); } float a = (1. - o) * uDeep; a *= smoothstep(.40, .27, length(vQ)); if (a < .004) discard; gl_FragColor = vec4(0., 0., 0., a); }` }); m.userData.room = u; return m; };
