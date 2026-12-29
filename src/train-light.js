// The light of the slow train's country: one blue hour that never gets any later (unless somebody touches the clock), the last of the day low in the west, and whatever lamps there are.
//   TR       what every shader here knows: where the train is and which way it points, how dark it is, the lamps nearest to it
//   CGL      the sky, the snow light, the haze and the light out of the carriage windows, for anything that stands outside
//   country  a material for things outside. fn(glsl) may change albedo 'al', roughness-free normal 'n', and add light of its own to 'em'
//   inside   gives a material of the room the day that comes in through the windows, and lamps going by
// Everything is worked out in the train's own frame: the visitor's x, y, z less the place the hall has given this world. The train stands still and the country turns round it.
import * as THREE from 'three';
import { U, SQUEEZE, NOISE, patch } from './core.js';
import { LITE } from './device.js';
export const PITCH = 1.8, WIN = { z0: .5, w: 1.16, y0: .84, y1: 1.90, x: 1.45 }; // the windows stand in one long row, a bay apart: number n is at z0 - n * PITCH. Which of them are really there is a bit each, for either side
export const TR = {
  trH: { value: new THREE.Vector4(1, 0, 0, 0) } /* cosine and sine of the way the train points; how far the night has come on; how much of it is in a tunnel */, trG: { value: new THREE.Vector3(0, .12, 1) } /* the west */, trO: { value: new THREE.Vector3() },
  trL: { value: [new THREE.Vector4(0, -99, 0, 0), new THREE.Vector4(0, -99, 0, 0)] }, trK: { value: [new THREE.Vector3(), new THREE.Vector3()] } /* two lamps out there: where, and how far they reach; their colour */,
  trS: { value: new THREE.Vector4() } /* metres come; how fast; how brightly the carriages are lit; how hard it is snowing */, trW: { value: new THREE.Vector4(0, 0, 0, 0) } /* windows there are: port, starboard */, trT: { value: null } /* how much sky there is between the trees, metre by metre, on both sides */, trP: { value: null } /* the mountains all round */, trD: { value: new THREE.Vector4(0, 0, 0, 0) } /* tunnel lamps: phase, strength; the other train: where it is, strength */,
};
/* the sky by direction, in the train's frame. The haze takes its colour from it as well, so nothing out there ever ends in an edge */
export const SKYGL = /* glsl */`
uniform vec4 trH, trS, trD; uniform vec3 trG, trO; uniform vec4 trL[2]; uniform vec3 trK[2];
vec3 skyC(vec3 d){ float w = dot(normalize(d.xz + vec2(1e-5)), normalize(trG.xz)), a = pow(.5 + .5 * w, 3.2), h = max(d.y, 0.);
  vec3 hor = mix(vec3(.096, .135, .270), vec3(.60, .300, .175), a), low = mix(vec3(.122, .130, .275), vec3(.32, .225, .285), a), mid = vec3(.055, .104, .255), zen = vec3(.018, .040, .128);
  vec3 c = mix(hor, low, smoothstep(.0, .13, h)); c = mix(c, mid, smoothstep(.06, .36, h)); c = mix(c, zen, smoothstep(.25, .95, h)); float n = trH.z; return mix(c, c * vec3(.16, .20, .30) + vec3(.002, .004, .012), n); }
`;
export const CGL = /* glsl */`
${SKYGL}
/* light from the open sky and the snow on something that faces n */
vec3 cDay(vec3 n){ float up = n.y * .5 + .5, g = max(0., dot(n, normalize(trG)) * .55 + .45); vec3 c = mix(vec3(.042, .064, .142), vec3(.076, .134, .312), up) + vec3(.30, .145, .085) * g * g * (.35 + .65 * (1. - abs(n.y))); return mix(c, c * vec3(.17, .21, .30), trH.z); }
/* warm light that falls out of the carriages: from lamps under the roof, through the windows, so it lies on the snow in a row of leaning squares, and runs along with the train */
vec3 cWin(vec3 p, vec3 n){ float a = abs(p.x); if (a < 1.62 || trS.z <= 0. || p.z > 5. || p.z < -29.) return vec3(0.); float f = 1.45 / a, yh = 2.35 + (p.y - 2.35) * f, sf = .02 + a * .012; float m = smoothstep(${WIN.y0.toFixed(2)} - sf, ${WIN.y0.toFixed(2)} + sf, yh) * smoothstep(${WIN.y1.toFixed(2)} + sf, ${WIN.y1.toFixed(2)} - sf, yh); if (m <= 0.) return vec3(0.);
  float q = (${WIN.z0.toFixed(2)} - p.z) / ${PITCH.toFixed(2)}, s = 0.; for (int i = -1; i <= 1; i++) { float k = floor(q + .5) + float(i), e = abs(q - k) * f * ${PITCH.toFixed(2)}; s += smoothstep(.58 + sf, .58 - sf, e) * (i == 0 ? .7 : .3); } s = mix(s, .62, smoothstep(3., 12., a)); s *= smoothstep(-29., -26., p.z) * smoothstep(5., 1.5, p.z);
  vec3 l = vec3(-sign(p.x) * a, 2.2 - p.y, 0.); float d2 = dot(l, l); return vec3(1., .58, .26) * m * s * trS.z * 34. / (d2 + 9.) * max(.12, dot(n, normalize(l)) * .8 + .2); }
vec3 cLamp(vec3 p, vec3 n){ vec3 s = vec3(0.); for (int i = 0; i < 2; i++) { vec3 l = trL[i].xyz - p; float d2 = dot(l, l), r = trL[i].w; if (r <= 0. || d2 > r * r) continue; float w = 1. - d2 / (r * r); s += trK[i] * w * w / (d2 + .6) * max(.06, dot(n, l) / sqrt(d2 + 1e-4) * .85 + .15); } return s; }
/* in the tunnel: a lamp every fourteen metres on the inner wall. u: metres along the line */
vec3 cTun(vec3 p, vec3 n, float u){ float k = floor(u / 14. + .5) * 14.; vec3 s = vec3(0.); for (int i = -1; i <= 1; i++) { vec3 l = vec3(2.35 - p.x, 1.9 - p.y, k + float(i) * 14. - u); float d2 = dot(l, l); s += vec3(1., .63, .32) * 3.4 / (d2 + .45) * max(.05, dot(n, l / sqrt(d2 + .01)) * .8 + .2); } return s; }
/* what is left of a thing by the time its light gets here: the air is full of snow */
vec3 cHaze(vec3 c, vec3 p, vec3 e){ vec3 v = p - e; float d = length(v), f = 1. - exp(-pow(d * .00200, 1.35)); v /= max(d, 1e-3); float lo = exp(-max(p.y + 14., 0.) * .035); f = 1. - (1. - f) * exp(-d * .00065 * lo); return mix(c, skyC(vec3(v.x, .012 + max(v.y, 0.) * .5, v.z)) * .90, f); }
`;
const base = o => ({ ...U, ...TR, ...(o.uniforms || {}) });
/* anything outside. attributes: color (albedo, over 1: it glows by itself); o.map etc. by way of uniforms */
export const country = (fs = '', o = {}) => { const m = new THREE.ShaderMaterial({ side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? true, toneMapped: false, vertexColors: o.vc ?? true, defines: { ...(o.defs || {}) }, uniforms: base(o), vertexShader: `
    ${o.va || ''} varying vec3 vP, vN, vO; ${o.vc === false ? '' : 'varying vec3 vC;'} varying vec2 vU; uniform vec3 trO; uniform float uTime; uniform vec4 trS, trH;
    void main(){ vec3 p = position, n = normal; vec4 w; vU = uv; ${o.vc === false ? '' : 'vC = color;'} mat4 mm = mat4(1.); /* in the country's own measure; what is far from the ship's middle would tremble otherwise */
    #ifdef USE_INSTANCING
      mm = instanceMatrix;
      #ifdef USE_INSTANCING_COLOR
        ${o.vc === false ? '' : 'vC *= instanceColor;'}
      #endif
    #endif
    vec3 ce = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix); /* the eye, in that measure */
    vO = p; ${o.vs || ''} w = mm * vec4(p, 1.); ${o.vw || ''} vP = (modelMatrix * w).xyz - trO; vN = mat3(modelMatrix) * (mat3(mm) * n); gl_Position = projectionMatrix * modelViewMatrix * w; ${o.vz || ''} }`, fragmentShader: `
    precision highp float; varying vec3 vP, vN, vO; ${o.vc === false ? '' : 'varying vec3 vC;'} varying vec2 vU; uniform float uTime, uHdr; ${NOISE} ${CGL} ${o.pre || ''}
    void main(){ vec3 e = cameraPosition - trO, n = normalize(vN), al = ${o.vc === false ? 'vec3(.7)' : 'vC'}, em = vec3(0.); float occ = 1., a = 1.; vec3 v = normalize(vP - e); if (!gl_FrontFacing) n = -n; float snk = 1.; ${fs} ${o.snow === 0 ? '' : 'al = mix(al, vec3(.80, .84, .92), smoothstep(.52, .74, n.y + (gV3(vO * 7.) - .5) * .3) * snk);' /* whatever faces up has snow on it */}
    vec3 c = al * (cDay(n) * occ + cWin(vP, n) + cLamp(vP, n)) + em; if (max(vC_(al).r, vC_(al).g) > 1.) c = al * .9; ${o.haze === 0 ? '' : 'c = cHaze(c, vP, e);'} ${o.post || ''} gl_FragColor = vec4(c, a); ${SQUEEZE} }`.replace(/vC_\(al\)/g, 'al') }); m.name = o.name || 'country'; m.forceSinglePass = true; /* or whatever is seen from both sides is drawn twice, by two shaders */ return m; };

/* ---- the day indoors. How much of it reaches each spot is baked, in the channel the ship keeps for its red lamps (there are none on a train); here it gets its colour, and what goes by outside takes its share of it, window by window.
   Then what no baker can know: the low light from the west coming in between the trees, and every lamp that passes, thrown through the windows in squares that walk across the seats */
export const INGL = /* glsl */`
${SKYGL}
uniform sampler2D trT; uniform vec4 trW;
float trSky(float z, float s){ return texture2D(trT, vec2((trS.x + z) / ${'LEN_'}, s)).r; }
/* is there a window where this ray leaves, and how squarely does it pass through? h: height and place on the wall */
float trPane(float y, float z, float sd, float sf){ float n = floor((${WIN.z0.toFixed(2)} - z) / ${PITCH.toFixed(2)} + .5), e = abs(z - (${WIN.z0.toFixed(2)} - n * ${PITCH.toFixed(2)})); if (n < 0. || n > 15.) return 0.; float b = sd > 0. ? trW.y : trW.x; if (mod(floor(b / exp2(n)), 2.) < .5) return 0.;
  return smoothstep(${(WIN.w / 2).toFixed(2)} + sf, ${(WIN.w / 2).toFixed(2)} - sf, e) * smoothstep(${WIN.y0.toFixed(2)} - sf, ${WIN.y0.toFixed(2)} + sf, y) * smoothstep(${WIN.y1.toFixed(2)} + sf, ${WIN.y1.toFixed(2)} - sf, y) * (1. - .7 * smoothstep(sf + .012, .006, e) * step(sf, .2)); }
vec3 trIn(vec3 p, vec3 n, float al){ if (abs(p.x) > 1.5) return vec3(0.); vec3 c = vec3(0.); float r = smoothstep(-1.2, 1.2, p.x + n.x * .9), sk = mix(trSky(p.z, .25), trSky(p.z, .75), r); vec3 day = mix(vec3(.62, .98, 2.05), vec3(.10, .18, .52), trH.z);
  vec3 g = normalize(trG); float side = mix(max(-g.x, 0.), max(g.x, 0.), r); day += vec3(2.3, 1.15, .58) * side * side * (1. - .85 * trH.z); c += day * al * sk * (1. - trH.w) * (p.z < -25.68 ? .20 : 1.); /* out at the back there is nothing to make up for */
  // from the west
  if (abs(g.x) > .15 && dot(n, g) > 0. && trH.w < 1. && trH.z < .9) { float t = (sign(g.x) * ${WIN.x.toFixed(2)} - p.x) / g.x; vec3 h = p + g * t; float k = trPane(h.y, h.z, g.x, .05 + t * .035); if (k > 0.) { float u = trS.x + h.z + g.z / abs(g.x) * 7., y = h.y + 1.; float d = 1. - trSky(h.z + g.z / abs(g.x) * 7., g.x > 0. ? .75 : .25), tr = gV2(vec2(u * .85, y * .35)) * .62 + gV2(vec2(u * 2.3 + 9., y * .8)) * .38; k *= mix(1., smoothstep(.36, .70, tr), clamp(d * 2.2, 0., .95)); c += vec3(2.7, 1.20, .52) * k * dot(n, g) * (1. - trH.z) * (1. - trH.w) * smoothstep(.15, .5, abs(g.x)); } }
  // lamps going by
  for (int i = 0; i < 2; i++) { if (trL[i].w <= 0.) continue; vec3 l = trL[i].xyz - p; if (abs(trL[i].x) < 1.6) continue; float t = (sign(trL[i].x) * ${WIN.x.toFixed(2)} - p.x) / l.x; if (t <= 0. || t >= 1.) continue; vec3 h = p + l * t; float d2 = dot(l, l), k = trPane(h.y, h.z, l.x, .012 + .05 * t) * smoothstep(trL[i].w, trL[i].w * .4, sqrt(d2)); c += trK[i] * k * max(dot(n, l) / sqrt(d2), 0.) / (d2 * .22 + 1.) * 7.0; }
  // the lamps of a tunnel, all along one wall
  if (trD.y > 0.) { float q = (p.z + trD.x) / 14., f = floor(q + .5) * 14. - trD.x; vec3 l = vec3(2.35, 1.9, f) - p; float t = (${WIN.x.toFixed(2)} - p.x) / l.x; if (l.x > 0.) { vec3 h = p + l * t; float d2 = dot(l, l); c += vec3(1., .60, .27) * trD.y * trPane(h.y, h.z, 1., .03) * max(dot(n, l) / sqrt(d2), 0.) * 7.5 / (d2 + 1.) * smoothstep(7., 5.4, abs(l.z)); } }
  // the windows of the other train
  if (trD.w > 0.) { vec3 l = vec3(-4.6, .9, 0.) + vec3(0., 0., 0.); float t = (-${WIN.x.toFixed(2)} - p.x) / (l.x - p.x); vec3 h = vec3(-${WIN.x.toFixed(2)}, p.y + (l.y - p.y) * t, p.z); float pat = smoothstep(.30, .42, abs(fract((p.z - trD.z) / 1.7) - .5)); c += vec3(1., .66, .34) * trD.w * pat * trPane(h.y, h.z, -1., .09) * max(-n.x * .8 + .2, 0.) * .60 / (1. + (p.x + 1.45) * .5); }
  return c; }
`;
const LF = () => THREE.ShaderChunk.lights_fragment_begin.replace('scE = scE * uRk * uPower + uAlertC * al * uAlert * 2.4;', 'scE = scE * uRk * uPower + trIn(scW - trO, scN, al * 2.4);');
/* a material of the room: baked lamplight as everywhere aboard, and the day as above */
export const inside = (m, LEN) => { if (!m.isMeshStandardMaterial || m.userData.trin) return m; if (!LF().includes('trIn(')) throw new Error('train-light.js: core.js has changed where it adds the red lamps'); patch(m, s => { Object.assign(s.uniforms, TR); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${s.fragmentShader.includes('gV2(vec2 p)') ? '' : NOISE}\n${INGL.replace('LEN_', LEN.toFixed(3))}`).replace('#include <lights_fragment_begin>', LF()); }, 'train'); m.userData.trin = 1; return m; };
