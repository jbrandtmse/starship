// Marrow's Rest, everything that has no parallax: air, sun, high thin cloud, the ring, the small moon, and the sea out to the horizon.
import * as THREE from 'three';
import { U, SQUEEZE } from './core.js';
import { PU, GLSL } from './planet-shade.js';
import { SEA, N, CELL } from './planet-land.js';
const RAD = Math.PI / 180, dir = (b, e) => new THREE.Vector3(Math.sin(b * RAD) * Math.cos(e * RAD), Math.sin(e * RAD), -Math.cos(b * RAD) * Math.cos(e * RAD));
const LAT = 41, EQ = 22; // how far from the equator the camp lies, and which way the equator is
const e = dir(EQ, 0), n = new THREE.Vector3(0, Math.sin(LAT * RAD), 0).addScaledVector(e, -Math.cos(LAT * RAD));
const HEAVEN = /* glsl */`
uniform vec3 uRn, uMoon; uniform sampler2D uHgt;
float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// the ring, seen from the ground: where a line of sight crosses its plane
vec2 ring(vec3 d){ float dn = dot(d, uRn), t = -uRn.y / dn; if (t < 0.) return vec2(0.); vec3 p = vec3(0., 1., 0.) + d * t; float r = length(p), x = (r - 1.62) / 1.13, w = fwidth(x); if (x < 0. || x > 1.) return vec2(0.);
  float a = 0., am = 1., f = .11; for (int i = 0; i < 5; i++) { float q = (texture2D(uNz, vec2(x * f + float(i) * .23, .37 + float(i) * .11)).r - .5) * smoothstep(.5, .1, w * f * 90.); a += q * am; am *= .8; f *= 2.3; }
  a = clamp(.56 + a * 1.25, 0., 1.); a *= smoothstep(0., .07, x) * smoothstep(1., .90, x) * (1. - .92 * smoothstep(.024, .012, abs(x - .57))) * (1. - .55 * smoothstep(.012, .004, abs(x - .82))); a *= mix(.55, 1., smoothstep(.10, .45, x));
  float s = dot(p, uSunDir), dd = length(p - uSunDir * s), sh = s < 0. ? smoothstep(.97, 1.02, dd) : 1.; return vec2(a, sh); }
vec3 heaven(vec3 d, float k){
  vec3 sky = skyT(d), c = sky; float up = smoothstep(-.005, .16, d.y), mu = dot(d, uSunDir); vec3 clear = vec3(up * up);
  vec2 rg = ring(d); vec3 rc = mix(vec3(.86, .80, .74), vec3(1., .97, .92), rg.x); c += rc * rg.x * mix(.02, 1., rg.y) * mix(.30, .52, up) * (.35 + .65 * up) * exp(-max(sky.b, 0.) * .25);
  { vec3 m = uMoon; float r = .0105; vec3 q = d - m * dot(d, m); float l = length(q) / r; if (dot(d, m) > 0. && l < 1.2) { vec3 u = normalize(cross(vec3(0., 1., 0.), m)), v = cross(m, u); vec2 s = vec2(dot(q, u), dot(q, v)) / r; float z = sqrt(max(0., 1. - dot(s, s))); vec3 n = normalize(u * s.x + v * s.y - m * z); vec2 t = s / (1. + z * .5); float mr = texture2D(uNz, t * .11 + .2).r, cr = texture2D(uNz, t * .30 + .6).b; float al = mix(.62, 1.05, smoothstep(.36, .62, mr)) * (.82 + .35 * smoothstep(.02, .3, cr)); float li = smoothstep(-.02, .5, dot(n, normalize(uSunDir + vec3(-.15, .30, .75)))); float ed = smoothstep(1., 1. - fwidth(l) * 1.5, l); c += vec3(.88, .85, .80) * al * li * ed * .62 * up * .9; } }
  // islands a long way out, no more than a change in the haze
  { float an = atan(d.x, -d.z); for (int i = 0; i < 2; i++) { float f = float(i), q = an * (1.9 + f * .8) + f * 3.1 + .35; float m = texture2D(uNz, vec2(q * .21, .13 + f * .31)).r, r = texture2D(uNz, vec2(q * .9, .71 + f * .2)).g, h = (smoothstep(.47, .66, m) * (.010 + .010 * f) * (.45 + 1.1 * r)) * smoothstep(.0, .25, an) * smoothstep(1.32, 1.15, an); float w = fwidth(d.y); c = mix(c, mix(skyT(vec3(d.x, .02, d.z)), vec3(.20, .25, .34), .52 - f * .16) * (1. - .16 * r), smoothstep(h + w, h - w * .5, d.y) * smoothstep(.0, .0050, h)); } }
  // cloud: long combed fibres very high up, thicker in patches, brighter towards the sun
  float hz = max(d.y, 0.) + .055; vec2 q = d.xz / hz; float tm = uTime * .00055; float cv = 0.; if (d.y > .0) { vec2 w = vec2(.86, .51), pq = vec2(dot(q, w), dot(q, vec2(-w.y, w.x))); vec4 a = texture2D(uNz, q * .021 + vec2(tm * .8, tm * .3)), b = texture2D(uNz, q * .055 + a.rg * .10 + vec2(tm * 1.1, 0.)); vec2 wp = (vec2(a.r, b.r) - .5) * 1.5; float f1 = texture2D(uNz, pq * vec2(.016, .075) + wp * vec2(.05, .12) + vec2(tm * 1.3, 0.)).g, f2 = texture2D(uNz, pq * vec2(.045, .21) + wp * vec2(.10, .30) + vec2(tm * 1.7, .4)).g, f3 = texture2D(uNz, pq * vec2(.13, .5) + wp * .5 + vec2(tm * 2., .1)).r;
    float cover = smoothstep(.40, .70, a.r * .62 + b.r * .42 - .02); float fb = f1 * .60 + f2 * .34 + (f3 - .5) * .22; cv = smoothstep(.20, .92, fb * (.35 + 1.1 * cover)) * (.25 + .75 * cover); cv *= smoothstep(.012, .11, d.y); cv = 1. - exp(-cv * 1.55); }
  float g = .72, ph = (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .11; vec3 cl = uSunCol * (.17 + min(ph, .9) * .34) * vec3(1., .97, .93) + sky * .50; c = mix(c, cl, cv * .78);
  vec3 sunC = uSunCol * vec3(1.05, 1., .92); c += sunC * (smoothstep(.99990, .99994, mu) * 60. * k + pow(max(mu, 0.), 2600.) * 2.2 + pow(max(mu, 0.), 260.) * .28) * (1. - cv * .7) * smoothstep(-.01, .01, d.y);
  return c; }
// the sea, down past the rim of the lake: swell by slope, not by shape, since it is never seen from close by
vec3 sea(vec3 d, vec3 o){ float t = (o.y - ${SEA}.) / max(-d.y, 1e-4); vec2 p = o.xz + d.xz * t; float fp = t * t / 90000. ; float s1 = smoothstep(2600., 200., t), s2 = smoothstep(700., 60., t); float T = uTime;
  vec2 a = texture2D(uNz, p / 310. + T * vec2(.004, .0022)).ra - .5, b = texture2D(uNz, p / 97. - T * vec2(.0061, .0105)).ra - .5, c = texture2D(uNz, p / 23. + T * vec2(.021, -.017)).ra - .5; vec2 sl = a * .34 * s1 + b * .42 * s1 + c * .40 * s2; float gust = texture2D(uNz, p / 1400. + T * .0011).r; vec3 n = normalize(vec3(sl.x, 1., sl.y)), v = -d; float rough = mix(.30, .16, s1);
  float nv = max(dot(n, v), 0.), nvf = mix(nv, max(nv, .16), 1.), F = .02 + .98 * pow(1. - nvf, 5.); vec3 r = reflect(d, n); r.y = abs(r.y) + .06; vec3 refl = skyT(normalize(r)) * .86; vec3 body = mix(vec3(.007, .028, .046), vec3(.009, .042, .058), gust); vec3 col = mix(body, refl, F);
  vec3 h = normalize(v + uSunDir); float nh = max(dot(n, h), 1e-3), m2 = rough * rough * .50, m3 = m2 * 4.2, n2 = nh * nh, D = exp((n2 - 1.) / (m2 * n2)) / (3.1416 * m2 * n2 * n2) * .55 + exp((n2 - 1.) / (m3 * n2)) / (3.1416 * m3 * n2 * n2) * .75; float gl = D * .016 / max(4. * max(d.y * -1., .05), .05); gl = 1.15 * gl / (1.15 + gl); col += uSunCol * gl * (.6 + .8 * gust);
  vec2 luv = landUV(p); if (luv.x > 0. && luv.y > 0. && luv.x < 1. && luv.y < 1.) { float hgt = texture2D(uHgt, luv).r - ${SEA}.; float dep = -hgt; float sw = sin(dep * .55 - T * .75 + texture2D(uNz, p / 60.).r * 9.) * .5 + .5; float fm = texture2D(uNz, p / 14. + T * vec2(.008, .006)).g * .6 + texture2D(uNz, p / 5.1 - T * .02).r * .5; float edge = smoothstep(9., .5, dep) * smoothstep(.34, .74, fm + sw * .32) + smoothstep(2.4, .3, dep) * .5; col = mix(col, vec3(.012, .115, .120) * 1.6 + col * .3, smoothstep(17., 2., dep) * .6); col = mix(col, vec3(.80, .78, .74) * (uSunCol * .30 + .28), clamp(edge, 0., 1.) * .82); }
  float cap = smoothstep(.74, .86, texture2D(uNz, p / 41. + T * vec2(.013, .009)).r * .55 + texture2D(uNz, p / 9.7 + T * vec2(.03, .02)).a * .5) * s1 * smoothstep(.42, .62, gust); col = mix(col, vec3(.75, .73, .70) * (uSunCol * .28 + .25), cap * .7);
  return airT(col, d, t * .34 + min(t, 1500.) * .3); }
`;
export const HEAVENS = HEAVEN, SU = { uRn: { value: n.normalize() }, uMoon: { value: dir(31, 38) } };
export function buildDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { ...U, ...PU, ...SU }, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }', fragmentShader: `precision highp float; uniform float uTime, uHdr; uniform vec3 uSunCol; varying vec3 vD; ${GLSL}\n${HEAVEN}\nuniform float uMir;
void main(){ vec3 d = normalize(vD), o = uCam; float hz = -sqrt(2. * max(o.y - ${SEA}., 1.) / 5.2e6), w = fwidth(d.y); vec3 a = heaven(vec3(d.x, uMir > .5 ? abs(d.y) : max(d.y, 0.), d.z), 1.), c = a; // in the lake's mirror there is no sea under the horizon: below the wall there is only its own dark foot\nif (uMir > .5) { float az = atan(d.x, -d.z); c = mix(c, vec3(.080, .075, .068), smoothstep(-2.5, -2.2, az) * smoothstep(.40, .10, az) * smoothstep(.002, -.002, d.y)); } else if (d.y < hz + w) c = mix(a, sea(vec3(d.x, min(d.y, hz - 1e-4), d.z), o), smoothstep(hz + w * .7, hz - w * .7, d.y)); gl_FragColor = vec4(c, 1.); ${SQUEEZE} }` });
  const me = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), m); me.frustumCulled = false; me.renderOrder = 900; me.name = 'heaven'; return me;
}
