// The plating at arm's length. The hull was made to be seen from fifteen metres and more; the part of it that can be walked on is drawn by a richer version of the same
// shader: joints with an edge to them, screws, pits left by dust, the scuffs of boots, and light from whatever stands on it. The rest of the ship stays as it was.
//
//   split(W)         takes the near plates out of the hull and draws them apart. on(v) says which of the two is shown
//   suited(mat)      gives a room material the same sky: the ship's own shadow, the lamps on the helmet, and the light of the shawl
import * as THREE from 'three';
import { U, patch } from './core.js';
import { LK } from './ship-look.js';
import { LITE } from './device.js';
import { rim, LOCK, STILE } from './eva-ground.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* shared by everything out there */
export const EV = {
  uHead: { value: V() }, uBeam: { value: V(0, 0, -1) }, uLampK: { value: 0 }, // the two lamps on the helmet: where, which way, how strong
  uC0: { value: new THREE.Matrix4() }, tC0: { value: null }, uC0k: { value: 0 }, // shadows of things that are not the ship: rails, the drone, whoever is walking
  uShawl: { value: new THREE.Vector4(0, 0, 0, 0) }, uEdge: { value: new THREE.Vector4() }, // light from the edge when it is awake: colour and strength; and where the edge runs hereabouts (x at z = 0, slope, y, slope)
  uHole: { value: 0 }, // the two bays that are built for real are left out of the hull while they stand there
  uAway: { value: V() }, // the lock is built somewhere inside the ship and only moved to its place in the hull when it opens: how far it still has to go
};
{ const a = rim(-6), b = rim(12), k = (b.x - a.x) / 18, m = (b.y - a.y) / 18; EV.uEdge.value.set(a.x + 6 * k, k, a.y + 6 * m, m); } // truest at the two bays
const LAMP = /* glsl */`
uniform vec3 uHead, uBeam; uniform float uLampK; uniform vec4 uShawl;
// two lamps side by side, each with a hot middle and a wide soft skirt. Nothing out here scatters light, so there is no beam to see, only what it falls on
vec3 evHelm(vec3 p, vec3 n){ vec3 l = uHead - p; float d2 = dot(l, l), d = sqrt(d2); l /= d; float c = dot(-l, uBeam), k = smoothstep(.80, .985, c); k = k * k * .8 + .22 * smoothstep(.45, .95, c); return vec3(1., .955, .88) * uLampK * k * max(dot(n, l), 0.) / (1. + d2 * .055); }
// the shawl hangs along the whole edge of the ship, so its light falls off like that of a long lamp
vec3 evGlow(vec3 p, vec3 n){ if (uShawl.w < .001) return vec3(0.); vec2 e = vec2(uEdge.x + uEdge.y * p.z - 1.5, uEdge.z + uEdge.w * p.z + 1.5) - p.xy; float d = length(e); return uShawl.rgb * uShawl.w * (.35 + .65 * max(dot(n.xy, e / d), 0.)) / (1. + d * .30 + d * d * .018); }
`;
const PCF = /* glsl */`
uniform sampler2D tC0; uniform mat4 uC0; uniform float uC0k;
float evObj(vec3 p, vec3 n){ if (uC0k < .5) return 1.; vec3 c = (uC0 * vec4(p + n * .015, 1.)).xyz; vec2 e = abs(c.xy - .5) * 2.; float edge = smoothstep(.98, .86, max(e.x, e.y)); if (edge <= 0. || c.z > 1.) return 1.;
  vec2 sz = vec2(textureSize(tC0, 0)), t = c.xy * sz - .5, f = fract(t), b = (floor(t) + .5) / sz, px = 1. / sz; float z = c.z - .00016, s = 0.; float r[16];
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) r[j * 4 + i] = step(z, unpackRGBAToDepth(texture2D(tC0, b + (vec2(i, j) - 1.) * px)));
  for (int j = 0; j < 4; j++) { float wy = j == 0 ? 1. - f.y : j == 3 ? f.y : 1.; s += wy * (r[j * 4] * (1. - f.x) + r[j * 4 + 1] + r[j * 4 + 2] + r[j * 4 + 3] * f.x); } return mix(1., s / 9., edge); }
`;

const bay = (z, r = 3.735) => `(abs(${z} - (${LOCK.toFixed(1)})) < ${r.toFixed(2)} || abs(${z} - ${STILE.toFixed(1)}) < ${r.toFixed(2)})`; // z here is measured square to the edge
/* two bays of the promenade are built for real, the lock and the window by the stile: what the hull has in them (its glass, and the skirts of plates that hang through the ceiling) is left out */
const hole = `if (uHole > .5 && vP.x < -20.) { float d = vP.x - uEdge.x - uEdge.y * vP.z, y = vP.y - uEdge.z - uEdge.w * vP.z, w = vP.z + uEdge.y * d; if (d > -.02 && d < 2.75 && abs(y) < 1.12 && ${bay('w')}) discard; }`;
/* and light in there: the sun comes in under the brow, with a clean edge to it. 0 to 1 in one of the bays, 2 anywhere else */
const BAY = /* glsl */`
float evBay(vec3 p, vec3 s){ if (p.x > -20.) return 2.; float d = p.x - uEdge.x - uEdge.y * p.z, y = p.y - uEdge.z - uEdge.w * p.z; if (!${bay('p.z + uEdge.y * d', 3.8)} || d < -.02 || d > 6.5 || abs(y) > 1.35) return 2.; float go = uEdge.y * s.z - s.x; if (go < .05) return 0.; float t = (d + .14) / go, ye = y + s.y * t, we = p.z + s.z * t; return (${bay('we')} ? 1. : 0.) * smoothstep(1.54 + .006 + .010 * t, 1.54 - .006 - .010 * t, ye) * step(-1.55, ye); }
`

const swap = (src, list) => { for (const [a, b] of list) { if (!src.includes(a)) throw new Error('hull shader: ' + a.slice(0, 60)); src = src.replace(a, () => b); } return src; };

/* what replaces a flat tile from close to. fm: metres from the middle of the tile, q: tiles, s: size of a tile, px: size of a pixel here */
const CLOSE = /* glsl */`
    { float cl0 = smoothstep(.022, .006, px), cl1 = smoothstep(.007, .0018, px); if (cl0 > 0.) {
      vec2 q4 = q * 4., f4 = fract(q4) - .5, s4 = s * .25, e4 = (.5 - abs(f4)) * s4, id4 = floor(q4), sg = sign(f4); float ed4 = min(e4.x, e4.y), hh = hs(id4 * 1.13 + seed + 3.7), hk = hs(id4.yx * 1.71 + seed + 8.1); vec2 bN = vec2(0.);
      // every half-metre tile has a rounded edge and a dark gasket round it
      if (m != 2) { float w4 = m == 1 ? .0030 : .0042, gk = smoothstep(w4 + ap, w4 * .55, ed4); alb *= mix(1., .20, gk * cl0); ro = mix(ro, .86, gk * cl0); occ *= 1. - .45 * gk * cl0; vec2 rn = smoothstep(vec2(w4 * 4.2), vec2(w4), e4) * (1. - gk) * sg; bN += rn * .42 * cl0; bN += (vec2(hh, hk) - .5) * .022 * cl0; alb *= 1. + (hh - .5) * .085 * cl0; ro += (hk - .5) * .10 * cl0; }
      // screws: four to a tile on the grey decking, and here and there one of the white tiles is held down by a pair
      { float pick_ = min(s4.x, s4.y) < .19 ? 0. : m == 1 ? 1. : step(.86, hk), rr = m == 1 ? .0125 : .016, in4 = m == 1 ? .050 : .085; vec2 c4 = abs(f4) * s4 - (s4 * .5 - in4); if (m == 0) c4 = vec2(abs(f4.x) * s4.x - (s4.x * .5 - in4), f4.y * s4.y); float r4 = length(c4); if (pick_ > .5 && r4 < rr * 1.7) { float a0 = hs(id4 + sg * 3.1 + seed) * 6.2832; vec2 c5 = c4 * sg; float sl = abs(c5.x * cos(a0) + c5.y * sin(a0)), hd = smoothstep(rr + ap * .7, rr - ap * .7, r4), slot_ = smoothstep(.0022 + ap * .6, .0012, sl) * step(r4, rr * .72); alb = mix(alb, m == 1 ? vec3(.30, .275, .24) : vec3(.55, .51, .45), hd * cl0); alb *= 1. - .8 * slot_ * cl1; alb *= 1. - .55 * smoothstep(rr * 1.6, rr, r4) * (1. - hd) * cl0; ro = mix(ro, .42, hd * cl0); bN += (c4 / max(r4, 1e-4)) * sg * smoothstep(rr * .55, rr, r4) * hd * .55 * cl1; } }
      // pits: eleven years of dust at ten kilometres a second
      if (m != 2) { vec2 mp = q * s, ci = floor(mp / .19), cf = mp - (ci + .5) * .19; float hp = hs(ci + seed * 2.3); if (hp > .74) { vec2 o = (vec2(hs(ci + 5.1), hs(ci + 9.7)) - .5) * .13; float R = .0018 + .0052 * pow(hs(ci + 2.9), 3.), r = length(cf - o), k = smoothstep(R + ap * .5, R * .7, r); alb = mix(alb, vec3(.10, .085, .07), k * .85 * cl0); float ring = smoothstep(R * 2.6, R * 1.1, r) * (1. - k); alb = mix(alb, vec3(.93, .90, .84), ring * .35 * cl1); bN += (cf - o) / max(r, 1e-4) * ring * .30 * cl1; ro = mix(ro, .8, k); } }
      // the glaze is not flat: it carries the ripple of the kiln, and very fine dust lies in it
      { float g1 = gV3(vP * 19.), g2 = gV3(vP * 57. + 3.); bN += (vec2(g1, gV3(vP * 19. + 31.)) - .5) * .030 * cl0; alb *= 1. + ((g2 - .5) * .09 + (g1 - .5) * .05) * cl1; ro += (g2 - .5) * .12 * cl1; }
      // boots: where people walk the glaze has gone dull, in short curved marks
      { float d = evPath(vP); if (d > .01) { vec2 mp = q * s * 3.1; vec2 ci = floor(mp), cf = fract(mp) - .5; float h7 = hs(ci + 17.); if (h7 < d * .75) { float a0 = h7 * 40., c = cos(a0), z = sin(a0); vec2 r = vec2(cf.x * c - cf.y * z, cf.x * z + cf.y * c) + vec2(0., (hs(ci + 4.) - .5) * .3); r.y += r.x * r.x * .9; float sc = smoothstep(.030, .008, abs(r.y)) * smoothstep(.40, .18, abs(r.x)) * (.35 + .65 * gV3(vP * 60.)); alb *= 1. - .30 * sc * cl0; ro = mix(ro, .85, sc * .6 * cl0); } alb *= 1. - .10 * d * smoothstep(.35, .7, n2); ro += .07 * d; } }
      bev = bN; } }
`;
const HEAD = /* glsl */`
#include <packing>
#define LNN ${LITE ? 4 : 8}
uniform vec4 uLP[LNN]; uniform vec4 uLC[LNN]; uniform int uLN; ${LAMP} ${PCF} ${BAY}
// how much people have walked here: from the sill along the rail, over the stile and on to the coupling
float evPath(vec3 p){ float ex = uEdge.x + uEdge.y * p.z, d = p.x - ex; bool low = p.y < uEdge.z + uEdge.w * p.z; float along = low ? smoothstep(-8., -5., p.z) * smoothstep(20., 15., p.z) : smoothstep(6., 9.5, p.z) * smoothstep(27., 23., p.z); return along * smoothstep(5.2, 2.6, d) * smoothstep(.6, 1.5, d); }
void main(){
#ifndef MOVE`;

export function split(W) {
  const ship = W.ship, hull = ship?.getObjectByName('hull'); if (!hull) return null; const m0 = hull.material; m0.fragmentShader = swap(m0.fragmentShader, [['uniform vec4 uDo[ND];', 'uniform float uHole; uniform vec4 uEdge; uniform vec4 uDo[ND];'], ['vec3 v = normalize(CAM - vP), gn', hole + '\n  vec3 v = normalize(CAM - vP), gn']]); m0.uniforms.uHole = EV.uHole; m0.uniforms.uEdge = EV.uEdge; m0.needsUpdate = true;
  // the rooms behind the small windows are painted on: from right above, the flat figures in them give it away, so they fade out before one gets there
  { const w = ship.children.find(o => o.geometry?.isInstancedBufferGeometry && o.renderOrder === 6)?.material; if (w) { w.fragmentShader = swap(w.fragmentShader, [['{ c = mix(vec3(.06, .048, .040), vec3(.20, .11, .07), step(.7, fract(r * 13.))) * (.35 + .5 * o.y / max(ht, .1)); break; }', '{ c = mix(c, mix(vec3(.06, .048, .040), vec3(.20, .11, .07), step(.7, fract(r * 13.))) * (.35 + .5 * o.y / max(ht, .1)), smoothstep(7., 16., distance(CAM, vP))); break; }']]); w.needsUpdate = true; } }
  let near = null, far = null, shown = false; const S = { mat: null, hull,
    /* which plates are near is found out once, a little at a time */
    * make(lo, hi) { const g = hull.geometry, I = g.index.array, P = g.attributes.position.array, n = new Uint8Array(g.attributes.position.count), out = [new Uint32Array(I.length), new Uint32Array(I.length)], k = [0, 0]; for (let v = 0; v < n.length; v++) { const x = P[v * 3], z = P[v * 3 + 2]; n[v] = x < hi[0] && z > lo[2] && z < hi[2] ? 1 : 0; } yield; for (let i = 0; i < I.length; i += 3) { const q = n[I[i]] || n[I[i + 1]] || n[I[i + 2]] ? 0 : 1, o = out[q]; o[k[q]++] = I[i]; o[k[q]++] = I[i + 1]; o[k[q]++] = I[i + 2]; if (i % 240000 === 0) yield; }
      const mk = (i, m, name) => { const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(new THREE.BufferAttribute(out[i].slice(0, k[i]), 1)); q.boundingSphere = g.boundingSphere; const me = new THREE.Mesh(q, m); me.name = name; me.frustumCulled = false; me.matrixAutoUpdate = false; me.visible = false; ship.add(me); return me; }; S.mat = close(m0); near = mk(0, S.mat, 'near plates'); far = mk(1, m0, 'far plates'); S.near = near; S.tris = k.map(v => v / 3); },
    on(v) { shown = v && !!near; if (near) { near.visible = far.visible = shown; } if (shown) hull.visible = false; }, // called after the ship has decided what of herself to show
    free() { for (const o of [near, far]) if (o) { ship.remove(o); o.geometry.index = null; o.geometry.dispose(); } near = far = null; } };
  return S;
}
const close = m0 => { const m = new THREE.ShaderMaterial({ defines: { ...m0.defines }, uniforms: { ...m0.uniforms, ...EV, uLP: U.uLP, uLC: U.uLC, uLN: U.uLN }, vertexShader: m0.vertexShader, toneMapped: false }); m.fragmentShader = swap(m0.fragmentShader, [
  ['void main(){\n#ifndef MOVE', HEAD],
  ['vec3 alb = vec3(.5), emi = vec3(0.);', 'vec2 bev = vec2(0.); vec3 alb = vec3(.5), emi = vec3(0.);'],
  ['    alb *= 1. - .55 * g; alb *= mix(.66', CLOSE + '    alb *= 1. - .55 * g; alb *= mix(.66'],
  ['if (jn > .5) b.x = 0.; n = normalize(n + (tU * b.x + tV * b.y) * .35 * cl_); }', 'if (jn > .5) b.x = 0.; n = normalize(n + (tU * b.x + tV * b.y) * .35 * cl_); } n = normalize(n + tU * bev.x + tV * bev.y);'],
  ['? sunAt(vP, gn) : 0.; vec4 sky', '? sunAt(vP, gn) : 0.; if (tN > 0.) { float by = evBay(vP, uSunD); if (by < 1.5) sh = by; } if (sh > 0.) sh *= evObj(vP, gn); vec4 sky'],
  ['  gl_FragColor = vec4(c, 1.);', `  { vec3 df = alb * (1. - me) + alb * me * .25, ll = evHelm(vP, n) + evGlow(vP, n); for (int i = 0; i < LNN; i++) { if (i >= uLN) break; vec3 l = uLP[i].xyz - vP; float d2 = dot(l, l), r = uLP[i].w; if (d2 > r * r) continue; float w = 1. - d2 * d2 / (r * r * r * r); ll += uLC[i].rgb * w * w * max(dot(n, l) / sqrt(d2), 0.) / (d2 + .15); } c += df * ll * occ * .3183; }
  gl_FragColor = vec4(c, 1.);`] ]); return m; };

/* a kit material that stands on the hull */
export const suited = m => { if (!m.isMeshStandardMaterial || m.userData.eva) return m; patch(m, s => { Object.assign(s.uniforms, EV, { tSh: LK.tSh, uShM: LK.uShM, uShT: LK.uShT }); s.fragmentShader = swap(s.fragmentShader, [['#include <common>', `#include <common>\n#define EVA 1\n#ifndef SC_SUND\n#define SC_SUND\nuniform vec3 uSunDir;\n#endif\nuniform highp sampler2DShadow tSh; uniform mat4 uShM; uniform vec2 uShT; uniform vec3 uAway; uniform vec4 uEdge; ${LAMP} ${BAY}
float evSun(vec3 p, vec3 n){ float by = evBay(p + uAway, uSunDir); if (by < 1.5) return by; vec3 q = (uShM * vec4(p + uAway + n * .06, 1.)).xyz; if (any(greaterThan(abs(q - .5), vec3(.5)))) return 1.; float s = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += (2. - abs(float(x))) * (2. - abs(float(y))) * texture(tSh, vec3(q.xy + vec2(x, y) * uShT, q.z - .00022)); return s / 16.; }`], ['#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('scSh = gsh;', 'gsh *= evSun(scW, scFN); scSh = gsh;').replace('scE = mix(uGnd, uSky, scN.y * .5 + .5) * PI;', 'scE = mix(uGnd, uSky, scN.y * .5 + .5) * PI + evHelm(scW, scN) + evGlow(scW + uAway, scN);')]]); }, 'eva'); m.userData.eva = 1; return m; };
/* the picture that holds the shadows of things: made by the renderer the first time it is wanted */
export const shadowsOf = W => { const l = W.shadows?.l[0], t = l?.shadow.map?.texture; EV.tC0.value = t || null; EV.uC0k.value = t ? 1 : 0; if (t) EV.uC0.value.copy(l.shadow.matrix); };
