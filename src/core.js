// Rendering core. Rooms are lit by path-traced light maps and probe volumes made offline (tools/bake), reflect through
// a box-projected probe of their own, and mirror in polished floors. The planet and the holodeck use a real sun.
import * as THREE from 'three';
import { CFG, LITE } from './device.js';
const v4s = n => Array.from({ length: n }, () => new THREE.Vector4());
export const LN = LITE ? 4 : 8, TORN = LITE ? 2 : 4, RANGE = 8;
export const U = {
  uTime: { value: 0 }, uHdr: { value: 1 }, uAlert: { value: 0 }, uRun: { value: new THREE.Vector4() } /* the red strips run towards a place: x and z of it, and how much (red-bridge-call.js) */, uAlertC: { value: new THREE.Color(1, .12, .05) }, uPower: { value: 1 },
  uLP: { value: v4s(LN) }, uLC: { value: v4s(LN) }, uLN: { value: 0 },
  /* torches: where and how far; which way and how wide (cosine of the edge); colour */ uTorN: { value: 0 }, uTorP: { value: v4s(TORN) }, uTorD: { value: v4s(TORN) }, uTorC: { value: v4s(TORN) },
  /* what hangs in the air (ship-light.js): how thick, from what height, over how many metres it thins out (below 0: it lies on the floor instead), how much of it moves; and its colour */ uAirK: { value: new THREE.Vector4(0, 2, .5, 0) }, uAirC: { value: new THREE.Color(.2, .19, .18) },
  uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflP: { value: new THREE.Vector4() },
  uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uFog: { value: new THREE.Vector4(0, 0, 0, 0) }, uFogC: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uWind: { value: new THREE.Vector2(1, .3) },
};
/* what one room's materials know about that room */
export const roomUniforms = () => Object.defineProperty({ uLM: { value: null }, uLA: { value: null }, uV0: { value: null }, uV1: { value: null }, uVa: { value: new THREE.Vector3() }, uVb: { value: new THREE.Vector3(1, 1, 1) }, uBa: { value: new THREE.Vector3(-1e3, -1e3, -1e3) }, uBb: { value: new THREE.Vector3(1e3, 1e3, 1e3) }, uBp: { value: new THREE.Vector3() }, uRk: { value: new THREE.Color(1, 1, 1) }, uRt: { value: new THREE.Vector4(1, 0, 0, 0) }, uRv: { value: new THREE.Vector2(1, 0) } /* how far it has been turned since its reflections were taken (ways.js) */, uRy: { value: 0 }, uRm: { value: 0 }, uRo: { value: 0 }, uAvg: { value: 1 }, uPwr: { value: new THREE.Vector2(1, 0) } /* power: how brightly its lamps and screens burn (ship-light.js) */, uDw: { value: 0 } /* 1: the sun itself comes in at its windows (night-light.js) */ }, 'toJSON', { value: () => undefined }); // three copies a material's notes by way of JSON, light maps and all, unless told not to
export const VOID = roomUniforms();
THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, U, this.userData.room || VOID); };
let pid = 0;
export const patch = (m, fn, key) => {
  const prev = m.userData.patched; m.userData.patched = prev ? s => { prev(s); fn(s); } : fn; const id = m.userData.key = (m.userData.key || '') + (key || 'p' + pid++);
  const mine = m.userData.patched; m.onBeforeCompile = function (s) { Object.assign(s.uniforms, U, this.userData.room || VOID); (typeof this.userData.patched === 'function' ? this.userData.patched : mine)(s); /* three copies a material's notes by way of JSON, and a function does not survive that. One such copy would stop everything after it from being made ready while the ship loads */ }; m.customProgramCacheKey = () => id; return m;
};
// the same look, belonging to a room
export const roomMat = (m, room) => { const c = m.clone(); c.userData = { ...m.userData, room }; c.name = m.name; if (m.userData.patched) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; } return c; };

export const NOISE = /* glsl */`
float gH1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gV2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gH1(i), gH1(i + vec2(1., 0.)), f.x), mix(gH1(i + vec2(0., 1.)), gH1(i + 1.), f.x), f.y); }
float gF2(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * gV2(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float gH3(vec3 p){ p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float gV3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gH3(i), gH3(i + vec3(1,0,0)), f.x), mix(gH3(i + vec3(0,1,0)), gH3(i + vec3(1,1,0)), f.x), f.y), mix(mix(gH3(i + vec3(0,0,1)), gH3(i + vec3(1,0,1)), f.x), mix(gH3(i + vec3(0,1,1)), gH3(i + vec3(1)), f.x), f.y), f.z); }
`;
// bright things are squeezed below 1 before the multisample resolve and let out again in post, so lamp edges stay smooth
export const SQUEEZE = `gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.)); if (uHdr > .5) { gl_FragColor.rgb /= 1. + max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); }`;
const C = THREE.ShaderChunk;
C.tonemapping_pars_fragment = '';
C.tonemapping_fragment = SQUEEZE;
C.common = C.common + `\n#ifndef SC_U\n#define SC_U\nuniform float uHdr, uTime;\n#endif\n`;
C.fog_fragment = /* glsl */`
#ifdef SC_FOG
{ float fd = length(vFogP - cameraPosition); vec3 fr = (vFogP - cameraPosition) / max(fd, 1e-3); float fh = max(.02, (exp(-max(cameraPosition.y, 0.) * uFog.y) + exp(-max(vFogP.y, 0.) * uFog.y)) * .5); float fa = 1. - exp(-pow(fd * uFog.x * fh, 1.2)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uFogC, uFogS, pow(max(dot(fr, uSunDir), 0.), 6.) * .8) , fa * gl_FragColor.a); }
#endif`;
C.fog_pars_fragment = `#ifdef SC_FOG\nuniform vec4 uFog; uniform vec3 uFogC, uFogS; varying vec3 vFogP;\n#ifndef SC_SUND\n#define SC_SUND\nuniform vec3 uSunDir;\n#endif\n#endif`;
C.fog_pars_vertex = `#ifdef SC_FOG\nvarying vec3 vFogP;\n#endif`;
C.fog_vertex = /* glsl */`#ifdef SC_FOG
{ vec4 fp = vec4(transformed, 1.);
#ifdef USE_INSTANCING
fp = instanceMatrix * fp;
#endif
vFogP = (modelMatrix * fp).xyz; }
#endif`;
C.uv_pars_vertex += `\nattribute vec2 lmuv; varying vec2 vLm;\n`;
C.uv_vertex += `\nvLm = lmuv;\n`;
C.uv_pars_fragment += `\nvarying vec2 vLm;\n`;

C.lights_pars_begin = /* glsl */`
#define LN ${LN}
#define TORN ${TORN}
uniform vec4 uLP[LN]; uniform vec4 uLC[LN]; uniform int uLN, uTorN; uniform vec4 uTorP[TORN], uTorD[TORN], uTorC[TORN]; uniform vec3 uSky, uGnd, uAlertC, uSunCol; uniform float uAlert, uPower;
#ifndef SC_SUND
#define SC_SUND
uniform vec3 uSunDir;
#endif
vec3 scN, scFN; float scSh = 1., scOcc = 1.; vec3 scE;
#ifdef SC_MIRROR
uniform sampler2D uRefl; uniform mat4 uReflM; uniform vec4 uReflP;
#endif
#ifdef SC_HAIR
vec3 scFlow; float scGl = 1.;
float scKK(vec3 l, vec3 v, vec3 n){ vec3 h = normalize(l + v); float a = dot(normalize(scFlow + n * .10), h), b = dot(normalize(scFlow - n * .18), h); return (pow(max(0., 1. - a * a), 60.) * .55 + pow(max(0., 1. - b * b), 14.) * .30) * smoothstep(-.1, .5, dot(n, l)) * scGl; }
#endif
// light in the air at a point, from the probe volume: colour, direction and how much of the alarm strips it sees
void scProbe(vec3 p, out vec3 e0, out vec3 dir, out float al){ vec3 q = clamp((scL(p) - uVa) * uVb, 0., 1.); vec4 a = texture(uV0, q), b = texture(uV1, q); e0 = a.rgb * a.rgb * ${RANGE}.; al = a.a * a.a * 4.; dir = scWd(b.xyz * 2. - 1.); }
float scLobe(vec3 dir, vec3 n){ float r = min(length(dir), .97), q = .5 + .5 * dot(dir, n) / max(r, 1e-3), p = 1. + 2. * r, a = (1. - r) / (1. + r); return a + (1. - a) * (p + 1.) * pow(max(q, 1e-4), p); }
` + C.lights_pars_begin;

/* direct light: three directional lights always exist, so nothing recompiles. 0 and 1 are the sun's near and far
   shadows (outdoors only); 2 looks straight down and holds only the shadows of people and things that move */
let lf = C.lights_fragment_begin; const a0 = lf.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), a1 = lf.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
const KEYSH = /* glsl */`
float scKey(vec3 fn){
  vec3 c = vDirectionalShadowCoord[2].xyz; vec2 e = abs(c.xy * 2. - 1.); float k = smoothstep(1., .8, max(e.x, e.y)) * step(c.z, 1.) * step(0., c.z); if (k <= 0.) return 1.;
  float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0., w = 0.; float D = directionalLights[2].color.r; // depth range in metres
  for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.), t = a + float(i) * 2.39996; float d = unpackRGBAToDepth(texture2D(directionalShadowMap[2], c.xy + vec2(cos(t), sin(t)) * r * directionalLights[2].color.g)); float dh = (c.z - d) * D; s += dh > .025 ? exp(-dh * SC_KEYF) : 0.; w += 1.; }
  return 1. - k * SC_KEYK * s / w;
}
`;
C.shadowmap_pars_fragment = `#ifndef SC_KEYF\n#define SC_KEYF 1.1\n#endif\n#ifndef SC_KEYK\n#define SC_KEYK .85\n#endif\n` + C.shadowmap_pars_fragment.replace(/#endif\s*$/, `#if NUM_DIR_LIGHT_SHADOWS > 2\n${KEYSH}\n#endif\n#endif`);
const EXTRA = `
  #ifdef SC_HAIR
  scHr += directLight.color * scKK(directLight.direction, geometryViewDir, geometryNormal);
  #endif
  #ifdef SC_SKIN
  { float nl = dot(geometryNormal, directLight.direction); vec3 wr = pow(clamp((nl + vec3(.42, .20, .14)) / vec3(1.42, 1.20, 1.14), 0., 1.), vec3(1.5)); scSk += directLight.color * max(wr - max(nl, 0.), vec3(0.)) * vec3(1., .55, .42); }
  #endif
  #ifdef SC_THRU
  scTh += directLight.color * saturate(-dot(scVN, directLight.direction)) * (.55 + .9 * pow(saturate(dot(-geometryViewDir, directLight.direction)), 3.));
  #endif`;
C.lights_fragment_begin = (lf.slice(0, a0) + /* glsl */`
#if NUM_DIR_LIGHTS > 0 && defined( RE_Direct )
if (uRo > .5) { directLight.direction = normalize((viewMatrix * vec4(uSunDir, 0.)).xyz); directLight.color = uSunCol; directLight.visible = true; float gsh = 1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  if (receiveShadow) {
    vec3 c0 = abs(vDirectionalShadowCoord[0].xyz * 2. - 1.); float k = smoothstep(.82, .97, max(c0.x, max(c0.y, c0.z)));
    float s0 = k < 1. ? getShadow( directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, 1., directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0] ) : 1.;
    vec3 c1 = abs(vDirectionalShadowCoord[1].xyz * 2. - 1.);
    float s1 = k > 0. && max(c1.x, max(c1.y, c1.z)) < 1. ? getShadow( directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, 1., directionalLightShadows[1].shadowBias, directionalLightShadows[1].shadowRadius, vDirectionalShadowCoord[1] ) : 1.;
    gsh = mix(s0, s1, k);
  }
  #endif
  scSh = gsh; directLight.color *= gsh; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );${EXTRA}
}
#endif
` + lf.slice(a1)).replace('IncidentLight directLight;', /* glsl */`
IncidentLight directLight;
scW = cameraPosition + (vec4(geometryPosition, 0.) * viewMatrix).xyz; scN = inverseTransformDirection(geometryNormal, viewMatrix); scFN = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
#ifdef SC_HAIR
vec3 scHr = vec3(0.);
#endif
#ifdef SC_SKIN
vec3 scSk = vec3(0.);
#endif
#ifdef SC_THRU
vec3 scTh = vec3(0.), scVN = geometryNormal;
#endif
vec3 scAlb = diffuseColor.rgb * (1. - metalnessFactor);
if (uRo > .5) { scE = mix(uGnd, uSky, scN.y * .5 + .5) * PI; }
else {
  vec3 e0, dr; float al; scProbe(scW + scFN * .12, e0, dr, al);
  #ifdef SC_DYN
    #if defined( RE_Direct )
    { // people: half the light comes from where most of it comes from, so faces have a lit side; the rest wraps around
      float ln = length(dr); vec3 dd = normalize(dr + vec3(0., .06, 0.)); float ks = 1.;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
      ks = scKey(scFN);
      #endif
      directLight.direction = normalize((viewMatrix * vec4(dd, 0.)).xyz); directLight.visible = true; directLight.color = (e0 * uRk * uPower + uAlertC * al * uAlert * 2.4) * (.45 + 1.1 * ln) * mix(1., ks, .8) * PI * .318;
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );${EXTRA}
      e0 *= mix(1., ks, .35);
      scE = e0 * (scLobe(dr * .5, scN) * .74 + .10); al *= .8;
    }
    #else
    scE = e0 * scLobe(dr, scN);
    #endif
  #else
    float up = smoothstep(.2, .7, scFN.y);
    if (vLm.x >= 0. && uRm > .5) { vec3 t = texture2D(uLM, vLm).rgb; scE = t * t * ${RANGE}.; al = texture2D(uLA, vLm).r; al = al * al * 4.; scE *= clamp((scLobe(dr, scN) + .12) / (scLobe(dr, scFN) + .12), .45, 1.7); }
    else scE = e0 * scLobe(dr, scN);
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 2
    if (up > 0. && receiveShadow) scE *= mix(1., scKey(scFN), up);
    #endif
  #endif
  scE = scE * uRk * uPower + uAlertC * al * uAlert * 2.4;
}
#ifndef DOUBLE_SIDED
if (!gl_FrontFacing) scE *= .07; /* the inside of a thing, or the underside nobody has built: only ever seen by somebody very small (paws.js) */
#endif
#ifdef RE_Direct
for (int i = 0; i < LN; i++) { if (i >= uLN) break; vec3 gL = uLP[i].xyz - scW; float gd2 = dot(gL, gL), gr = uLP[i].w; if (gd2 > gr * gr) continue; float gw = 1. - gd2 * gd2 / (gr * gr * gr * gr);
  directLight.direction = normalize((viewMatrix * vec4(gL, 0.)).xyz); directLight.color = uLC[i].rgb * (gw * gw / (gd2 + .15)); directLight.visible = true;
  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);${EXTRA}
}
for (int i = 0; i < TORN; i++) { if (i >= uTorN) break; vec3 gL = uTorP[i].xyz - scW; float gd = length(gL), gr = uTorP[i].w, ca = -dot(gL, uTorD[i].xyz) / max(gd, 1e-3), ce = uTorD[i].w; if (gd > gr || ca < ce) continue; float cu = (ca - ce) / (1. - ce), gw = 1. - gd * gd * gd * gd / (gr * gr * gr * gr); /* a bright middle, a paler ring round it, and an edge */
  directLight.direction = normalize((viewMatrix * vec4(gL, 0.)).xyz); directLight.color = uTorC[i].rgb * (gw * gw / (gd * gd + 4.2)) /* gentler close by than a lamp would be: eyes adjust */ * (smoothstep(0., .12, cu) * .22 + smoothstep(.30, .62, cu) * .38 + pow(cu, 5.) * .75); directLight.visible = true;
  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);${EXTRA}
}
#endif
`);
C.lights_fragment_maps = /* glsl */`
#if defined( RE_IndirectDiffuse )
  irradiance += scE;
  #ifdef SC_SKIN
    totalEmissiveRadiance += diffuseColor.rgb * (scSk + scE * vec3(.05, .012, .006)) * RECIPROCAL_PI * SC_SKIN;
  #endif
  #ifdef SC_THRU
    totalEmissiveRadiance += scThC * (scTh + scE * .22) * RECIPROCAL_PI * SC_THRU;
  #endif
  #ifdef SC_HAIR
    totalEmissiveRadiance += (scHr * .5 + scE * .035 * scGl) * (diffuseColor.rgb * 1.6 + .012) * SC_HAIR;
  #endif
  #ifdef SC_FUZZ
    totalEmissiveRadiance += diffuseColor.rgb * scE * RECIPROCAL_PI * SC_FUZZ * pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 3.);
  #endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  // a dark corner should not shine as if it stood in the middle of the room
  scOcc = uRo > .5 ? 1. : mix(clamp(dot(scE, vec3(.33)) / max(uAvg, .02) * 1.15 + .10, 0., 1.25), 1., .25 * (1. - material.roughness));
  vec3 scIr = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * scOcc * (uRo > .5 ? 1. : uPower * uPwr.x);
  #ifdef SC_MIRROR
  if (uReflP.y > .5 && abs(scW.y - uReflP.x) < .03 && scFN.y > .9) { vec4 rc = uReflM * vec4(scW.x, uReflP.x, scW.z, 1.); vec2 ruv = rc.xy / rc.w + (scN.xz - scFN.xz) * .06; vec3 rf = textureLod(uRefl, ruv, clamp(material.roughness * 8. - .4, 0., 5.)).rgb; rf /= max(1. - max(rf.r, max(rf.g, rf.b)), .02); vec2 re = abs(ruv * 2. - 1.); scIr = mix(scIr, rf, smoothstep(1., .94, max(re.x, re.y)) * (1. - smoothstep(.42, .7, material.roughness))); }
  #endif
  radiance += scIr;
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ) * scOcc;
  #endif
#endif
`;
// reflections bend to the walls of the room they were taken in
C.envmap_physical_pars_fragment = `
uniform sampler2D uLM, uLA; uniform highp sampler3D uV0, uV1; uniform vec3 uVa, uVb, uBa, uBb, uBp, uRk; uniform vec4 uRt; uniform vec2 uPwr, uRv; uniform float uRm, uRo, uAvg, uRy, uDw;
vec3 scW;
vec3 scL(vec3 p){ p -= vec3(uRt.z, uRy, uRt.w); return vec3(p.x * uRt.x - p.z * uRt.y, p.y, p.x * uRt.y + p.z * uRt.x); } // into the room's own frame
vec3 scLd(vec3 d){ return vec3(d.x * uRt.x - d.z * uRt.y, d.y, d.x * uRt.y + d.z * uRt.x); }
vec3 scWd(vec3 d){ return vec3(d.x * uRt.x + d.z * uRt.y, d.y, -d.x * uRt.y + d.z * uRt.x); }
` + C.envmap_physical_pars_fragment.replace(/vec4 envMapColor = textureCubeUV\( envMap, envMapRotation \* reflectVec, roughness \);/, `
  if (uRo < .5) { vec3 lp = clamp(scL(scW), uBa + .01, uBb - .01), lr = scLd(reflectVec), bi = 1. / (lr + vec3(1e-5)), b1 = (uBb - lp) * bi, b2 = (uBa - lp) * bi, bm = max(b1, b2); float bd = max(min(bm.x, min(bm.y, bm.z)), 0.); reflectVec = scWd(lp + lr * bd - uBp); reflectVec = vec3(reflectVec.x * uRv.x - reflectVec.z * uRv.y, reflectVec.y, reflectVec.x * uRv.y + reflectVec.z * uRv.x); }
  vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );`);
// a craft that has left the bay it was lit in: her cabin keeps the light of her own lamps, looked up where she stood (uCar takes a point of the world back there),
// and the sun comes in through the glass (uCs). Only her materials are made with SC_CARRY
C.lights_fragment_begin = [['vec3 scAlb = diffuseColor', `#ifdef SC_CARRY
vec3 scW0 = scW, scN0 = scN, scF0 = scFN; if (uRo < .5) { scW = (uCar * vec4(scW, 1.)).xyz; scN = mat3(uCar) * scN; scFN = mat3(uCar) * scFN; }
#else
const float uCs = 0.;
#endif
vec3 scAlb = diffuseColor`], ['float up = smoothstep(.2, .7, scFN.y);', 'float up = smoothstep(.2, .7, scFN.y) * (1. - uCs);'], ['if (uRo > .5) { directLight.direction', 'if (uRo > .5 || uCs > .5 || uDw > .5) { directLight.direction'], ['#ifdef RE_Direct\nfor (int i', `#ifdef SC_CARRY
scW = scW0; scN = scN0; scFN = scF0; if (uRo < .5 && uCs > .5) scE += (mix(uGnd, uSky, scN.y * .5 + .5) * uCe) * PI;
#endif
#ifdef RE_Direct
for (int i`]].reduce((t, [q, r]) => { if (!t.includes(q)) throw new Error('light shader: ' + q); return t.replace(q, r); }, C.lights_fragment_begin);
C.envmap_physical_pars_fragment = '#ifdef SC_CARRY\nuniform mat4 uCar; uniform float uCs, uCe;\n#endif\n' + C.envmap_physical_pars_fragment.replace('if (uRo < .5) { vec3 lp', `
#ifdef SC_CARRY
  if (uRo < .5) { reflectVec = mat3(uCar) * reflectVec; scW = (uCar * vec4(scW, 1.)).xyz; }
#endif
  if (uRo < .5) { vec3 lp`);
// albedo textures carry roughness in alpha
C.roughnessmap_fragment = C.roughnessmap_fragment.replace('texelRoughness.g', 'texelRoughness.a');
C.map_fragment = C.map_fragment.replace('diffuseColor *= sampledDiffuseColor;', '#ifdef SC_ALPHA\n diffuseColor *= sampledDiffuseColor;\n#else\n diffuseColor.rgb *= sampledDiffuseColor.rgb;\n#endif');

/* ---------------------------------------------------------------- shadows */
export class Shadows {
  constructor(scene) {
    this.sunH = [LITE ? 16 : 22, 110]; this.fr = 0; this.dirty = true; this.last = new THREE.Vector3(1e9, 0, 0); this.l = [CFG.sun, CFG.sun, CFG.key].map((n, i) => { const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(n, n); l.shadow.autoUpdate = false; l.shadow.radius = [1.6, 1.2, 1][i]; l.shadow.bias = [-.0004, -.0012, 0][i]; l.shadow.normalBias = [.035, .22, 0][i]; scene.add(l, l.target); return l; });
    this.sunH.forEach((h, i) => { const c = this.l[i].shadow.camera; c.left = c.bottom = -h; c.right = c.top = h; c.near = 1; c.far = i ? 500 : 160; });
    this.kh = LITE ? 6 : 8; this.kd = 5; const c = this.l[2].shadow.camera; c.left = c.bottom = -this.kh; c.right = c.top = this.kh; c.near = .01; c.far = this.kd; this.l[2].color.setRGB(this.kd, .07 / (2 * this.kh), 0); this.l[2].shadow.needsUpdate = true;
  }
  place(i, x, y, z) { const l = this.l[i], h = this.sunH[i], tx = 2 * h / l.shadow.mapSize.x, d = U.uSunDir.value, r = new THREE.Vector3(d.z, 0, -d.x).normalize(), u = new THREE.Vector3().crossVectors(d, r), p = new THREE.Vector3(x, y, z), o = i ? null : this.anchor, a = p.dot(r) - (o ? o.dot(r) : 0), b = p.dot(u) - (o ? o.dot(u) : 0); /* the grid of the shadow picture stays put in the world, or travels with whoever is flying, so that no edge crawls */ p.addScaledVector(r, Math.round(a / tx) * tx - a).addScaledVector(u, Math.round(b / tx) * tx - b); l.target.position.copy(p); l.position.copy(p).addScaledVector(d, i ? 260 : 80); l.target.updateMatrixWorld(); l.updateMatrixWorld(); l.shadow.needsUpdate = true; }
  update(P, yaw, floor, outdoors) {
    this.fr++; if (outdoors) { if (this.dirty || this.last.distanceTo(P) > 24) { this.place(1, P.x, P.y, P.z); this.last.copy(P); this.dirty = false; } if (this.fr % (LITE ? 3 : 1) === 0) { const h = this.sunH[0] * .55; this.place(0, P.x - Math.sin(yaw) * h, P.y, P.z - Math.cos(yaw) * h); } return; }
    this.dirty = true; const l = this.l[2], h = this.kh, tx = 2 * h / l.shadow.mapSize.x, sn = v => Math.round(v / tx) * tx, x = sn(P.x - Math.sin(yaw) * h * .6), z = sn(P.z - Math.cos(yaw) * h * .6), top = floor + this.kd - .35; l.position.set(x + .7, top, z - .5); l.target.position.set(x, top - this.kd, z); l.updateMatrixWorld(); l.target.updateMatrixWorld(); if (this.fr % (LITE ? 2 : 1) === 0) l.shadow.needsUpdate = true;
  }
}

/* ---------------------------------------------------------------- the floor as a mirror */
export class Mirror {
  constructor(renderer, k) { this.r = renderer; this.k = k; this.cam = new THREE.PerspectiveCamera(); this.hide = []; this.on = k > 0; }
  size(w, h) { if (!this.on) return; this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(Math.max(64, w * this.k | 0), Math.max(64, h * this.k | 0), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: CFG.msaa }); U.uRefl.value = this.rt.texture; }
  render(scene, cam, y) {
    const P = U.uReflP.value; P.y = 0; if (!this.on || y === null || cam.position.y < y + .02) return; const c = this.cam, p = cam.position, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    c.position.set(p.x, 2 * y - p.y, p.z); c.up.set(u.x, -u.y, u.z); c.lookAt(p.x + d.x, 2 * y - p.y - d.y, p.z + d.z); c.near = cam.near; c.far = cam.far; c.fov = cam.fov; c.aspect = cam.aspect; c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrix.elements[8] *= -1; /* the very part of the view the eye has; left is right down there */ c.updateMatrixWorld(true); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y + .004)).applyMatrix4(c.matrixWorldInverse), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v.multiplyScalar(2 / v.dot(q)); e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis = this.hide.map(o => o.visible); this.hide.forEach(o => { o.visible = false; }); const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); this.hide.forEach((o, i) => { o.visible = vis[i]; }); P.x = y; P.y = 1;
  }
}

/* ---------------------------------------------------------------- post */
// the picture the ship is drawn into. Reflection probes, mirrors and water are drawn with the same format and sample count, or the driver would have to finish every shader again for each of them, just as someone walks in
/* a world that can be put away again (worlds.js) has to hand back every frame it had drawn: whatever is made while its own code runs is written down here as its own */
export const OWN = { r: null, wrap: null /* worlds.js puts itself between here while a world is being made */ }, mine = t => { OWN.r?.frames.add(t); return t; }, asOwn = (R, f) => { const was = OWN.r; OWN.r = R.later ? R : null; if (R.later) R.frames ??= new Set(); try { return OWN.wrap && R.jobs ? OWN.wrap(R, f) : f(); } finally { OWN.r = was; } };
export const sceneTarget = (w, h) => { const t = mine(new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: CFG.msaa })); t.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); return t; };
const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`, OUTC = `vec3 un(vec3 c){ return c / max(1. - max(c.r, max(c.g, c.b)), .012); }`;
/* smoke, steam and dust: walked through from the eye to whatever is there, a few steps, and lit by whatever torches are about. Only used while there is something in the air, or somebody is looking through the cat (paws.js) */
const AIR = `uniform sampler2D tD; uniform mat4 uInv; uniform vec3 uEye, uAirC; uniform vec4 uAirK, uCat; uniform int uTorN; uniform vec4 uTorP[${TORN}], uTorD[${TORN}], uTorC[${TORN}]; ${NOISE}
  float thick(vec3 p){ float s = max(abs(uAirK.z), .02), k = uAirK.z > 0. ? smoothstep(uAirK.y - s, uAirK.y + s, p.y) : smoothstep(uAirK.y + s, uAirK.y - s, p.y); if (k <= 0.) return 0.; vec3 q = p * 1.35 + vec3(uTime * .11, -uTime * .16, uTime * .07) * uAirK.w; return k * (.35 + 1.3 * smoothstep(.25, .8, gV3(q) * .65 + gV3(q * 2.7 + 5.) * .35)); }
  vec3 air(vec3 c, vec2 u){ if (uAirK.x <= 0. && uTorN == 0) return c; vec4 q = uInv * vec4(u * 2. - 1., texture2D(tD, u).r * 2. - 1., 1.); vec3 d = q.xyz / q.w - uEye; float L = min(length(d), 16.), T = 1., n = float(${LITE ? 7 : 14}), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); d = normalize(d); vec3 s = vec3(0.);
    for (float i = 0.; i < n; i++) { float a = (i + j) / n, t = L * a * a, dt = L * (2. * a) / n; vec3 p = uEye + d * t; float r = uAirK.x > 0. ? uAirK.x * thick(p) : 0.; vec3 li = uAirC * r;
      for (int k = 0; k < ${TORN}; k++) { if (k >= uTorN) break; vec3 g = p - uTorP[k].xyz; float gd = length(g), ca = dot(g, uTorD[k].xyz) / max(gd, 1e-3), cu = (ca - uTorD[k].w) / (1. - uTorD[k].w); if (cu > 0. && gd < uTorP[k].w) li += uTorC[k].rgb * (r * .075 + .0009) * (.3 + cu * cu) * cu / (gd * gd + .5); }
      s += T * li * dt; T *= exp(-r * dt); }
    return c * T + s; }
  /* ---- through the cat (paws.js). uCat: how much of it, how far one's own lids are shut, how far her pupil is open (1: all the way), how hard she stares. uCatL: how far the picture bends, how soft it is at its edges, how much warm things glow, height by width.
     uCatW, uCatV: whoever is warm: feet and height; how wide, how warm, how much they move */
  uniform vec4 uCatL, uCatW[${LITE ? 5 : 8}], uCatV[${LITE ? 5 : 8}]; uniform int uCatN; float catBlur, catWarm;
  vec2 lens(vec2 v){ if (uCat.x <= 0.) return v; vec2 q = v - .5; q.x *= uCatL.w; return .5 + (v - .5) * (1. + uCatL.x * dot(q, q)) / (1. + uCatL.x * (1. + uCatL.w * uCatL.w) * .25); }
  /* wide, and soft towards the edges and close by, but sharp where something is moving */
  vec3 soft(vec3 s, vec2 u, vec2 v){ catBlur = catWarm = 0.; if (uCat.x <= 0.) return s; vec4 q = uInv * vec4(u * 2. - 1., texture2D(tD, u).r * 2. - 1., 1.); vec3 w = q.xyz / q.w; float d = length(w - uEye), mv = 0.; vec2 e = v - .5; e.x *= min(uCatL.w, 1.5);
    for (int i = 0; i < ${LITE ? 5 : 8}; i++) { if (i >= uCatN) break; vec3 b = w - uCatW[i].xyz; b.y -= clamp(b.y, .1, uCatW[i].w); float g = exp(-dot(b, b) / (uCatV[i].x * uCatV[i].x)); catWarm += g * uCatV[i].y; mv += g * uCatV[i].z; }
    float r = dot(e, e); catBlur = uCatL.y * (smoothstep(.10, .62, r) * (1. - .85 * min(mv, 1.)) + smoothstep(.17, .045, d) * .9) + uCat.w * smoothstep(.012, .20, r) * .9; if (catBlur < .02) return s; float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 t = s; const int n = ${LITE ? 5 : 9}; for (int i = 0; i < n; i++) { float f = sqrt((float(i) + .7) / float(n)), g = a + float(i) * 2.39996; t += min(texture2D(tC, u + vec2(cos(g) / uCatL.w, sin(g) * 1.35) * f * catBlur * .0125).rgb, vec3(.985)); } return t / float(n + 1); }
  /* blue and yellow are what she has; red is a dark sort of straw. What is left of colour is quiet, shadows go to slate and lights to old ivory */
  vec3 cat(vec3 c, vec2 v){ if (uCat.x <= 0.) return c; float y = c.r * .34 + c.g * .66, b = c.b * .90 + c.g * .10, l = y * .76 + b * .24; float rg = clamp((c.r - c.g) / (max(c.r, c.b) + .04), 0., 1.) * smoothstep(.04, .16, c.r - c.b); /* what is red to us is brown to her */ vec3 k = vec3(y * (1.06 + .06 * rg), mix(y, b, .10) * (1. - .17 * rg), b * 1.04); k = max(mix(vec3(l), k, 1.22), vec3(0.)); k *= mix(vec3(.88, .96, 1.17), vec3(1.02, 1., .955), smoothstep(.03, .5, l)); { float g = catWarm * uCatL.z; k = mix(k, vec3(1., .82, .40) * (.10 + .95 * sqrt(l)), clamp(g * .60, 0., .72)); }
    vec2 q = v - .5; k *= 1. - dot(q, q) * (.55 + 1.3 * uCat.w); c = mix(c, k, clamp(uCat.x, 0., 1.));
    if (uCat.z < .999) { vec2 p = vec2(q.x * uCatL.w, q.y) * 2.; float o = uCat.z * uCat.z, hw = .012 * step(.001, o) + o * (uCatL.w + .9), hh = .25 + 2.2 * smoothstep(0., .35, uCat.z), ed = abs(p.x) - hw * sqrt(max(1. - p.y * p.y / (hh * hh), 0.)), in_ = smoothstep(.02 + .10 * o, -.02 - .10 * o, ed); float th = atan(p.y, p.x), rr = length(p), fb = gV2(vec2(th * 14. + 60., rr * 3.)) * .6 + gV2(vec2(th * 43. + 9., rr * 6.)) * .4; vec3 ir = mix(vec3(.50, .22, .03), vec3(.62, .40, .07), smoothstep(.0, .5, ed)) * (.35 + .9 * fb) * smoothstep(1.5, .2, rr) * smoothstep(0., .12, ed) * smoothstep(0., .10, uCat.z) * smoothstep(1., .55, uCat.z); c = mix(ir * .55, c, in_ * step(.001, o)); }
    if (uCat.y > .001) { float x = q.x * 2., s = 1. - uCat.y, up = .06 + s * 1.05 - x * x * .20 * s - .10 * uCat.y, lo = -.02 - s * .95 + x * x * .24 * s - .10 * uCat.y, m = smoothstep(up + .05 + .07 * s, up - .02, q.y * 2.) * smoothstep(lo - .05 - .07 * s, lo + .02, q.y * 2.); c = mix(vec3(.030, .012, .007) * (1. - uCat.y), c * (1. - .35 * uCat.y), m * (1. - smoothstep(.94, 1., uCat.y))); }
    return c; }
`;
/* light to picture: the same curve on the screen and in a photograph. CUT is where photo mode takes the light out, before the curve (photo-lens.js) */
export const TONE = `vec3 aces(vec3 c){ const mat3 a = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777), b = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); c = a * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(b * c, 0., 1.); }
      vec3 neutral(vec3 c){ float s = .74, d = .15; float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float e = 1. - s; float np = 1. - e * e / (p + e - s); c *= np / p; float g = 1. - 1. / (d * (p - np) + 1.); return mix(c, vec3(np), g); }
      vec3 tone(vec3 c){ c = mix(neutral(c * 1.02), aces(c * 1.08), .55); c = pow(max(c, vec3(0.)), vec3(1. / 2.2)); return mix(c, c * c * (3. - 2. * c), .14); }`, CUT = '/*cut*/', UNSQUEEZE = OUTC;
export class Post {
  constructor(renderer) {
    this.r = renderer; this.q = CFG; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.mesh = new THREE.Mesh(g); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh);
    const M = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false }), T = () => ({ value: null });
    this.pr = { value: new THREE.Vector4() }; this.nf = { value: new THREE.Vector2() };
    this.mAO = M({ tD: T(), px: { value: new THREE.Vector2() }, pr: this.pr, nf: this.nf, R: { value: .55 }, /* for photo mode (photo-lens.js): the whole view, if this is only a tile of it, and which part of it; how much larger the whole is; another throw of the dice each time */ tF: T(), mp: { value: new THREE.Vector4(1, 1, 0, 0) }, big: { value: 0 }, seed: { value: 0 } }, `
      varying vec2 v; uniform sampler2D tD, tF; uniform vec2 px; uniform vec4 pr, mp; uniform vec2 nf; uniform float R, big, seed;
      float lz(vec2 u){ float d = texture2D(tD, u).r; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
      vec3 at(vec2 u, float z){ return vec3(((u * 2. - 1.) * pr.xy + pr.zw) * z, -z); } vec3 P(vec2 u){ return at(u, lz(u)); } vec3 F(vec2 u){ return big > 0. ? at(u, texture2D(tF, u * mp.xy + mp.zw).r) : P(u); }
      void main(){ vec3 p = P(v); if (-p.z > 60.) { gl_FragColor = vec4(1., -p.z / 100., 0., 1.); return; }
        float a0 = fract(seed + 52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        vec3 r = P(v + vec2(px.x, 0.)), l = P(v - vec2(px.x, 0.)), t = P(v + vec2(0., px.y)), b = P(v - vec2(0., px.y));
        vec3 dx = abs(r.z - p.z) < abs(l.z - p.z) ? r - p : p - l, dy = abs(t.z - p.z) < abs(b.z - p.z) ? t - p : p - b, n = normalize(cross(dx, dy));
        float s = 0., rad = min(R / (-p.z * pr.y) * .5, .20 * max(big, 1.));
        for (int i = 0; i < 18; i++) { float f = (float(i) + .5) / 18.; float a = (a0 + f * 7.) * 6.2831; vec2 o = vec2(cos(a) * pr.y / pr.x, sin(a)) * rad * f * f; vec3 d = F(v + o) - p; float dd = dot(d, d), dn = dot(d, n) - .008 - .003 * -p.z; s += max(0., 1. - dd / (R * R)) * max(0., dn) / (sqrt(dd) + .015); }
        gl_FragColor = vec4(pow(clamp(1. - s / 18. * 2.3, 0., 1.), 1.25), -p.z / 100., 0., 1.); }`);
    this.mBlur = M({ t: T(), d: { value: new THREE.Vector2() } }, `varying vec2 v; uniform sampler2D t; uniform vec2 d;
      void main(){ vec3 c = texture2D(t, v).rgb; float s = c.r, w = 1.; for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec3 q = texture2D(t, v + d * float(i)).rgb; float k = exp(-float(i * i) * .09) * max(0., 1. - abs(q.g - c.g) * 100. / (.04 + c.g * 4.)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`);
    this.mDown = M({ t: T(), px: { value: new THREE.Vector2() }, first: { value: 0 }, th: { value: 1.1 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first, th; ${OUTC}
      vec3 S(vec2 o){ vec3 c = texture2D(t, v + o * px).rgb; if (first > .5) { c = min(un(c), vec3(30.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(th * .5, th * 3., l); c /= 1. + l * .05; } return c; }
      void main(){ vec3 c = S(vec2(0.)) * .125 + (S(vec2(-1., -1.)) + S(vec2(1., -1.)) + S(vec2(-1., 1.)) + S(vec2(1., 1.))) * .125 + (S(vec2(-2., 0.)) + S(vec2(2., 0.)) + S(vec2(0., 2.)) + S(vec2(0., -2.))) * .0625 + (S(vec2(-2.)) + S(vec2(2.)) + S(vec2(2., -2.)) + S(vec2(-2., 2.))) * .03125; gl_FragColor = vec4(c, 1.); }`);
    this.mUp = M({ t: T(), b: T(), px: { value: new THREE.Vector2() }, k: { value: .9 } }, `varying vec2 v; uniform sampler2D t, b; uniform vec2 px; uniform float k;
      void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float w = (2. - abs(float(x))) * (2. - abs(float(y))) / 16.; c += texture2D(t, v + vec2(x, y) * px).rgb * w; } gl_FragColor = vec4(texture2D(b, v).rgb + c * k, 1.); }`);
    const last = far => M({ tC: T(), tA: T(), tB: T(), px: { value: new THREE.Vector2() }, expo: { value: 1 }, fade: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, bloom: { value: .05 }, beam: { value: 0 }, sharp: { value: .22 }, uTime: U.uTime, ...(far ? { tD: T(), uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uCat: { value: new THREE.Vector4(0, 0, 1, 0) }, uCatL: { value: new THREE.Vector4(.22, 1, 1, 1.6) }, uCatN: { value: 0 }, uCatW: { value: v4s(8) }, uCatV: { value: v4s(8) }, uAirK: U.uAirK, uAirC: U.uAirC, uTorN: U.uTorN, uTorP: U.uTorP, uTorD: U.uTorD, uTorC: U.uTorC } : {}) }, `
      varying vec2 v; uniform sampler2D tC, tA, tB; uniform vec2 px; uniform float expo, uTime, fade, bloom, beam, sharp; uniform vec3 tint; ${OUTC} ${far ? AIR : ''}
      ${TONE}
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
      void main(){ vec2 u = ${far ? 'lens(v)' : 'v'}; if (beam > .001) u.x += sin(v.y * 90. + uTime * 30.) * .004 * beam;
        vec3 s = texture2D(tC, u).rgb; vec3 bl = (texture2D(tC, u + vec2(px.x, 0.)).rgb + texture2D(tC, u - vec2(px.x, 0.)).rgb + texture2D(tC, u + vec2(0., px.y)).rgb + texture2D(tC, u - vec2(0., px.y)).rgb) * .25; s = clamp(s + (s - bl) * sharp, min(s, bl) * .9, vec3(.988)); ${far ? 's = soft(s, u, v);' : ''}
        vec3 c = un(s); float l = dot(c, vec3(.25, .6, .15)), ao = texture2D(tA, u).r; c *= mix(mix(vec3(ao), vec3(1.), (1. - ao) * .25 * clamp(c / max(l, 1e-3), 0., 1.6)), vec3(1.), smoothstep(1., 3., l));
        c += texture2D(tB, u).rgb * bloom; ${far ? 'c = air(c, u);' : ''} ${CUT} c *= expo * tint; c = tone(c);
        vec2 q = v - .5; c *= 1. - dot(q, q) * .36; c += (h(v) - .5) / 150.; ${far ? 'c = cat(c, v);' : ''} gl_FragColor = vec4(c * fade, 1.); }`); this.mOut = last(0); this.mAir = last(1); for (const k in this.mOut.uniforms) this.mAir.uniforms[k] = this.mOut.uniforms[k]; /* one set of numbers for both */
  }
  size(w, h) {
    for (const k of ['rt', 'ao', 'ao2']) this[k]?.dispose(); this.mips?.forEach(m => m.forEach(t => t.dispose())); this.w = w; this.h = h;
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = sceneTarget(w, h);
    const aw = Math.ceil(w * this.q.ao), ah = Math.ceil(h * this.q.ao); this.ao = new THREE.WebGLRenderTarget(aw, ah, o); this.ao2 = new THREE.WebGLRenderTarget(aw, ah, o);
    this.mips = []; let mw = w >> 1, mh = h >> 1; for (let i = 0; i < 6 && mh > 6; i++) { this.mips.push([new THREE.WebGLRenderTarget(mw, mh, o), new THREE.WebGLRenderTarget(mw, mh, o)]); mw >>= 1; mh >>= 1; }
  }
  pass(m, rt) { this.mesh.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  /* o, for photo mode: { last: the pass to end with, whole: { z, map, big }: the picture this is a tile of, bloom: the light that spills over in the whole of it, seed } */
  render(scene, cam, out = null, o = null) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); const w = o?.whole;
    const au = this.mAO.uniforms, e = cam.projectionMatrix.elements; au.tD.value = this.rt.depthTexture; au.seed.value = o?.seed || 0; au.big.value = w ? w.big : 0; au.tF.value = w ? w.z : null; if (w) au.mp.value.copy(w.map); au.px.value.set(1 / this.w, 1 / this.h).multiplyScalar(1 / this.q.ao); this.pr.value.set(1 / e[0], 1 / e[5], e[8] / e[0], e[9] / e[5]); this.nf.value.set(cam.near, cam.far);
    this.pass(this.mAO, this.ao); const bu = this.mBlur.uniforms; bu.t.value = this.ao.texture; bu.d.value.set(1.3 / this.ao.width, 0); this.pass(this.mBlur, this.ao2); bu.t.value = this.ao2.texture; bu.d.value.set(0, 1.3 / this.ao.height); this.pass(this.mBlur, this.ao);
    let up = o?.bloom; if (!up) { let src = this.rt.texture, sw = this.w, sh = this.h; const du = this.mDown.uniforms;
    this.mips.forEach((m, i) => { du.t.value = src; du.px.value.set(1 / sw, 1 / sh); du.first.value = i ? 0 : 1; this.pass(this.mDown, m[0]); src = m[0].texture; sw = m[0].width; sh = m[0].height; });
    up = this.mips.at(-1)[0]; const uu = this.mUp.uniforms; for (let i = this.mips.length - 2; i >= 0; i--) { uu.t.value = up.texture; uu.b.value = this.mips[i][0].texture; uu.px.value.set(1 / up.width, 1 / up.height); this.pass(this.mUp, this.mips[i][1]); up = this.mips[i][1]; } } this.glow = up;
    const m = this.mOut.uniforms; m.tC.value = this.rt.texture; m.tA.value = this.ao.texture; m.tB.value = up.texture; m.px.value.set(1 / this.w, 1 / this.h); const far = U.uAirK.value.x > 0 || U.uTorN.value > 0 || this.mAir.uniforms.uCat.value.x > 0; if (far) { const f = this.mAir.uniforms; f.tD.value = this.rt.depthTexture; f.uEye.value.setFromMatrixPosition(cam.matrixWorld); f.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); } this.pass(o?.last ? o.last(far) : far || this.warm ? this.mAir : this.mOut, out);
  }
}
