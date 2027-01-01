// Plates and splinters that come off: dark, bent, hot at the edge they were torn along, turning over and over in the sun until they are out of sight. Like the sparks, each is written down once, when it comes off; the graphics card does the rest.
//   const X = wreck(W, S, L, P)
//   X.throw(p, v, w, size, life, hot)    from p, at v of its own on top of w (FIELD axes)
//   X.tick(dt), X.off()
import * as THREE from 'three';
import { U, SQUEEZE, NOISE } from './core.js';
import { LITE } from './device.js';
import { SPACE } from './sky.js';
import { LK } from './ship-look.js';
import { GLARE } from './red-fire-light.js';
import { HOT } from './red-fire-sparks.js';
const N = LITE ? 60 : 190, ST = 16;
export function wreck(W, S, L, P) {
  const d = new Float32Array(N * ST), u = { uT: { value: 0 }, uM: { value: new THREE.Matrix4() }, ...L.u, uSunD: SPACE.uSunD, uSunC: LK.uSunC, uPd: { value: new THREE.Vector3() }, uHdr: U.uHdr }, X = {}; let me = null, buf = null, i = 0, lo = 1e9, hi = -1, until = -1; const r = { start: 0, count: 0 };
  X.make = function* () {
    /* one plate: a long scale, hollowed, with a broken end */ const g = new THREE.InstancedBufferGeometry(), nu = 6, nv = 3, Q = [], I = []; const K = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i / nu, b = j / nv * 2 - 1, w = .42 * Math.pow(Math.sin(Math.PI * Math.pow(a * .86 + .10, .8)), .7), br = i === nu ? .10 * Math.sin(j * 4.1 + 1) : 0; Q.push(b * w, .10 * (1 - b * b) + .16 * a * a, (a - .5) * 1.9 + br); K.push(a, b); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; I.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeVertexNormals(); buf = new THREE.InstancedInterleavedBuffer(d, ST); buf.setUsage(THREE.DynamicDrawUsage); buf.onUpload(() => { lo = 1e9; hi = -1; }); for (let k = 0; k < N; k++) { d[k * ST + 3] = -1e6; d[k * ST + 7] = 1; } ['iP', 'iV', 'iW', 'iA'].forEach((n, j) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, j * 4))); g.instanceCount = N;
    me = X.me = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: u, vertexShader: /* glsl */`
      attribute vec2 aS; attribute vec4 iP, iV, iW, iA; uniform float uT; uniform mat4 uM; varying vec3 vP, vN, vO; varying vec2 vS; flat varying vec4 vK;
      void main(){ float a = uT - iP.w, t = a / iV.w; gl_Position = vec4(2., 2., 2., 1.); if (a < 0. || t >= 1.) return; float f = mix((1. - exp(-.5 * a)) / .5, a, .35); vec3 c = iP.xyz + iW.xyz * a + iV.xyz * f, ax = normalize(vec3(sin(iA.y * 41.), cos(iA.y * 67.), sin(iA.y * 91. + 1.))); float an = iA.y * 40. + a * iA.z, co = cos(an), si = sin(an); vec3 s = vec3(.6 + .9 * fract(iA.y * 7.), 1., .7 + .9 * fract(iA.y * 13.)), p = position * s, n = normalize(normal / s);
        #define TURN(v) (v * co + cross(ax, v) * si + ax * dot(ax, v) * (1. - co))
        p = TURN(p) * iA.x * smoothstep(1., .92, t); n = TURN(n); vP = (uM * vec4(c + p, 1.)).xyz; vN = mat3(uM) * n; vO = position; vS = aS; vK = vec4(iW.w * exp(-a * .55), iA.y, a, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, fragmentShader: /* glsl */`
      precision highp float; uniform float uHdr, uTime; uniform vec3 uSunD, uSunC, uPd; varying vec3 vP, vN, vO; varying vec2 vS; flat varying vec4 vK; ${NOISE} ${GLARE} ${HOT}
      void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); bool in_ = dot(n, v) < 0.; if (in_) n = -n; float g = gV3(vO * 5. + vK.y * 30.); vec3 alb = in_ ? vec3(.10, .085, .075) * (.5 + g) : mix(vec3(.055, .045, .085), vec3(.11, .10, .13), g); vec3 h = normalize(v + uSunD); float nl = max(dot(n, uSunD), 0.); vec3 c = alb * (uSunC * nl * .32 + vec3(.10, .14, .20) * (dot(n, uPd) * .5 + .5)) + uSunC * pow(max(dot(n, h), 0.), 60.) * (in_ ? .10 : .55) * nl + alb * glare(vP, n) * 1.6;
        float e = max(smoothstep(.70, 1., vS.x + (g - .5) * .25), smoothstep(.80, 1., abs(vS.y)) * .6), T = vK.x * (e * 1.05 + .30 * g * float(in_)); c += hot(T); gl_FragColor = vec4(c, 1.); ${SQUEEZE} }` })); me.frustumCulled = false; me.matrixAutoUpdate = false; me.visible = false; yield 0; };
  X.throw = (p, v, w, size, life, hot = 1, wait = 0) => { if (!me) return; const o = i * ST; d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = P.t + wait; d[o + 4] = v.x; d[o + 5] = v.y; d[o + 6] = v.z; d[o + 7] = life; d[o + 8] = w.x; d[o + 9] = w.y; d[o + 10] = w.z; d[o + 11] = hot; d[o + 12] = size; d[o + 13] = Math.random(); d[o + 14] = (Math.random() - .5) * 9 / Math.sqrt(size); until = Math.max(until, P.t + wait + life); if (i < lo) lo = i; if (i > hi) hi = i; i = (i + 1) % N; };
  X.tick = () => { if (!me) return; u.uT.value = P.t; u.uM.value.copy(S.world.matrix); u.uPd.value.copy(SPACE.uPc.value).normalize(); if (hi >= lo) { r.start = lo * ST; r.count = (hi - lo + 1) * ST; buf.updateRanges.length = 0; buf.updateRanges.push(r); buf.needsUpdate = true; } me.visible = P.t < until; };
  X.off = () => { if (!me) return; for (let k = 0; k < N; k++) d[k * ST + 3] = -1e6; buf.updateRanges.length = 0; buf.needsUpdate = true; me.visible = false; until = -1; i = 0; lo = 1e9; hi = -1; }; return X;
}
