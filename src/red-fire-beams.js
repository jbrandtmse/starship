// Light in lines: the beams, and the strings between the two tines of the bow from which they are struck.
//   const B = beams(W, S, F, L, P)      L the light (red-fire-light.js), P the sparks (red-fire-sparks.js)
//   B.charge(k, sec)        the fork is struck: twelve strings of light come up between the tines, one after the other from the root to the tips, each a little shorter of breath than the last; towards k = 1 they run forward and wind themselves up at the two tips.   B.charge(0, .4)  they die away
//   B.fire(to, sec, o)      from both tips to a point before the bow, and from there as one to to(): a place, or a function that gives one, OWN axes.   o.miss  past it, by a ship's length, and on into the dark
//   B.tick(dt), B.off()
import * as THREE from 'three';
import { U, SQUEEZE } from './core.js';
import { LITE } from './device.js';
import { cleftX } from './ship-form.js';
import { BOW } from './red-stage.js';
import { GLOW, RAYS, SPARK, DROP, SMOKE } from './red-fire-sparks.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, rnd = () => Math.random() - .5;
const MOST = 20, SEG = LITE ? 26 : 44, STR = 12, ST = 16;
export function beams(W, S, F, L, P) {
  const d = new Float32Array(MOST * ST), u = { uT: { value: 0 }, uPxl: { value: .001 }, tN: { value: null }, uHdr: U.uHdr }, tips = BOW.tips.map(p => V3(...p)), J = V3(), T = V3(), D = V3(), a = V3(), b = V3(), e = V3(), hv = V3(), B = { on: false, hum: 0 }, list = Array.from({ length: 3 }, () => ({ on: false, t: 0, sec: 1, to: null, miss: false, off: V3(), at: V3(), n: 0 }));
  let run = 0, me = null, buf = null, n = 0, t = 0, ck = 0, ca = 0, cb = 0, ct = 0, cs = 1; const r = { start: 0, count: 0 };
  B.make = function* () {
    u.tN.value = P.noise; const g = new THREE.InstancedBufferGeometry(), p = new Float32Array((SEG + 1) * 6), I = []; for (let i = 0; i <= SEG; i++) { p.set([i / SEG, -1, 0, i / SEG, 1, 0], i * 6); if (i < SEG) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(I); buf = new THREE.InstancedInterleavedBuffer(d, ST); buf.setUsage(THREE.StreamDrawUsage); ['iA', 'iB', 'iC', 'iD'].forEach((nm, j) => g.setAttribute(nm, new THREE.InterleavedBufferAttribute(buf, 4, j * 4))); g.instanceCount = 0;
    /* iA: from where, and how wide there. iB: to where, and how wide. iC: kind (0 a beam, 1 a string), strength, a number of its own, how far it swings. iD: colour, length */
    me = B.me = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendEquation: THREE.AddEquation, toneMapped: false, uniforms: u, vertexShader: /* glsl */`
      attribute vec4 iA, iB, iC, iD; uniform float uT, uPxl; varying vec3 q; varying float vF; flat varying vec4 vC, vD;
      vec3 at(float t){ vec3 p = mix(iA.xyz, iB.xyz, t); if (iC.x > .5) { float w = uT * (26. + iC.z * 2.6), h = sin(3.14159 * t), h2 = sin(6.28318 * t), h3 = sin(9.42478 * t); p.y += iC.w * (h * sin(w) + .42 * h2 * sin(w * 2.0 + iC.z) + .22 * h3 * sin(w * 3.01 + 1.)); p.z += iC.w * .55 * (h * cos(w * 1.004 + iC.z) + .4 * h2 * sin(w * 1.996)); } return p; }
      void main(){ float t = position.x; vec3 p = at(t), dr = normalize(at(min(t + .02, 1.)) - at(max(t - .02, 0.))), e = p - cameraPosition; float dd = length(e); vec3 s = cross(dr, e / dd); float l = length(s); s = l > 1e-4 ? s / l : vec3(0., 1., 0.); float w = mix(iA.w, iB.w, t), m = max(w, dd * uPxl * 1.3); vF = w / m; q = vec3(position.y, t * iD.w, t); vC = iC; vD = iD; p += s * position.y * m; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); vC.y *= smoothstep(.02, .5, l + .02); }`, fragmentShader: /* glsl */`
      precision highp float; uniform float uHdr, uT; uniform sampler2D tN; varying vec3 q; varying float vF; flat varying vec4 vC, vD;
      void main(){ float x = q.x, ax = abs(x), z = q.y; vec3 c;
        if (vC.x > .5) { float I = exp(-x * x * 60.) * 2.6 + exp(-x * x * 7.) * .30, k = .55 + .45 * sin(z * .9 - uT * 31. + vC.z * 3.); c = vD.rgb * I * k * smoothstep(0., .05, q.z) * smoothstep(1., .95, q.z) + vec3(1., .92, .80) * exp(-x * x * 210.) * 3.; }
        else { vec2 n = texture2D(tN, vec2(z * .0043 - uT * 2.7 + vC.z, x * .09 + vC.z)).rg, n2 = texture2D(tN, vec2(z * .019 - uT * 6.1, x * .16 + .5)).rg; float fl = .55 + .9 * n.r, core = exp(-pow(ax / (.085 + .05 * n2.r), 2.)), sh = exp(-pow((ax - .34 - .10 * (n.r - .5)) / .13, 2.)), h1 = exp(-pow((x - .40 * sin(z * .085 - uT * 27.)) / .055, 2.)), h2 = exp(-pow((x + .40 * sin(z * .085 - uT * 27. + .5)) / .055, 2.)), wide = max(exp(-x * x * 4.2) - .015, 0.);
          float bead = pow(texture2D(tN, vec2(z * .0011 - uT * 1.9, .3 + vC.z)).g, 2.) * 1.6; c = vec3(1., .93, .80) * core * (6.5 + 7. * bead) + vD.rgb * (sh * fl * 1.5 * (.4 + n2.g) + (h1 + h2) * (.9 + 1.2 * n2.g) + wide * (.42 + .35 * bead)); }
        c *= vC.y * mix(.35, 1., vF) * vF; if (max(c.r, max(c.g, c.b)) < .002) discard; gl_FragColor = vec4(c, 1.); ${SQUEEZE} gl_FragColor.a = 0.; }` })); me.frustumCulled = false; me.matrixAutoUpdate = false; me.visible = false; yield 0;
  };
  const line = (p, w0, q, w1, kind, k, id, amp, cr, cg, cb) => { if (n >= MOST || k < .002) return; const o = n++ * ST; d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = w0; d[o + 4] = q.x; d[o + 5] = q.y; d[o + 6] = q.z; d[o + 7] = w1; d[o + 8] = kind; d[o + 9] = k; d[o + 10] = id; d[o + 11] = amp; d[o + 12] = cr; d[o + 13] = cg; d[o + 14] = cb; d[o + 15] = p.distanceTo(q); };
  const at = (v, o) => { const q = typeof v === 'function' ? v() : v; return o.copy(q); };
  B.charge = (k, sec = 1) => { ca = ck; cb = k; ct = 0; cs = Math.max(.05, sec); };
  B.fire = (to, sec = 1, o = {}) => { const s = list.find(q => !q.on) || list[0]; s.on = true; s.t = 0; s.sec = sec; s.to = to; s.miss = !!o.miss; s.n = 0; s.off.set(rnd(), rnd() * .7, rnd()).normalize(); if (ck > 0) { ca = ck; cb = 0; ct = 0; cs = .28; } };

  /* the strings: struck one after the other, like a comb along a fork */
  const strings = dt => {
    if (cb !== ck) { ct += dt; ck = mix(ca, cb, cl(ct / cs)); if (ct >= cs) ck = cb; } if (ck <= .001) return; const up = cb >= ca, k = ck; if (up) run = ss(.60, 1, k); /* once wound up they stay so, and go out there */ let sum = 0;
    for (let i = 0; i < STR; i++) { const f = i / (STR - 1), on = up ? ss(f * .55, f * .55 + .07, k) : k; if (on <= 0) continue; const age = up ? Math.max(0, k - f * .55) : .4, z = mix(-52 - f * 82, -146 - f * 3.5, run * run), x = cleftX(z) + (z < -140 ? .4 : .1), y = mix(-11.8, -5.3, cl((-z - 50) / 96)) + Math.sin(i * 2.1) * .5, amp = (1.5 - f * .7) * (.35 + .65 * Math.exp(-age * 3.2)) * (1 - run * .8), pw = on * (.35 + .75 * k + 1.3 * Math.exp(-age * 9)) * (1 - .55 * run); a.set(-x, y, z); b.set(x, y, z); line(a, .85, b, .85, 1, pw, i, amp, 1, .50 + .2 * f, .16 + .26 * f); sum += pw;
      if (up && run < .4 && Math.random() < dt * 22 * on) { const s = Math.random() < .5 ? -1 : 1; e.set(s * (x + .2), y + rnd() * 7, z + rnd() * 6); S.field(e, hv); a.set(-s * (6 + Math.random() * 9), -rnd() * 4, -8 - 14 * k); a.applyQuaternion(S.ship.q); P.at(hv).go(a.x, a.y, a.z).with(S.ship.v).as(GLOW, .9 + Math.random() * .6, .16, .05).hue(1, .72, .40, 2.2).hot(.6).out(); } }
    B.hum = sum / STR; const fl = .85 + .15 * Math.sin(t * 57), g = k * fl;
    for (const s of [0, 1]) { const q = tips[s], w = ss(.45, 1, k); if (w > 0) { S.field(q, hv); P.at(hv).as(GLOW, 1, .9 + 2.4 * w).hue(1, .62, .28, w * 2.2 * fl).show(); P.at(hv).as(RAYS, 1, 1.5 + 5.5 * w).hue(1, .80, .52, w * 1.6 * fl).seed(t * (s ? .05 : -.05)).show(); } }
    e.set(0, -8, mix(-78, -128, run)); L.add(e, 20 * g, 11 * g, 4.4 * g, 105, .010); L.glow(e, .9 * g, .5 * g, .2 * g); };

  const shine = (s, dt) => {
    s.t += dt; const age = s.t, left = s.sec - age, k = ss(0, .05, age) * ss(-.16, .02, left); if (left < -.16) { s.on = false; return; }
    at(s.to, T); a.copy(tips[0]).add(tips[1]).multiplyScalar(.5); D.subVectors(T, a); const far = D.length(); D.divideScalar(far); if (s.miss) { /* past it */ e.crossVectors(D, s.off).normalize(); D.copy(T).addScaledVector(e, 66).sub(a).normalize(); }
    J.set(0, .27, -1).lerp(D, D.z < .3 ? .26 : .10).normalize().multiplyScalar(66).add(a); /* a little above the bow: so that one sees it from the chair, over the sill */ if (s.miss) { b.copy(J).addScaledVector(D, 5200); } else b.copy(T); D.subVectors(b, J); const len = D.length(); D.divideScalar(len); const run = Math.min(1, age * 9000 / len); b.copy(J).addScaledVector(D, len * run); if (left < 0) J.lerp(b, ss(0, -.16, left) * .9);
    const fl = .9 + .1 * Math.sin(t * 83) + .08 * Math.sin(t * 131), p = k * fl; for (const q of tips) line(q, .7, J, 1.25, 0, p * .72, q.x > 0 ? .3 : .7, 0, 1, .50, .16); line(J, 2.6, b, 2.2, 0, p, .11, 0, 1, .52, .17);
    S.field(J, hv); P.at(hv).as(GLOW, 1, 11).hue(1, .60, .26, 1.5 * p).show(); P.at(hv).as(RAYS, 1, 15).hue(1, .76, .46, 1.9 * p).seed(t * .11).show(); for (const q of tips) { S.field(q, hv); P.at(hv).as(GLOW, 1, 3.6).hue(1, .66, .34, 2.4 * p).show(); }
    e.copy(J).lerp(a, .45); L.add(e, 90 * p, 53 * p, 23 * p, 190, .006); L.glow(J, 5.2 * p, 3.1 * p, 1.4 * p);
    if (!s.miss && run >= 1 && left > -.02) { /* where it goes in */ s.at.copy(b).addScaledVector(D, -5); /* on it, not in it */ B.touch(s.at, D, p, dt); } };
  /* the wound: sparks thrown back, drops that run off, and light on whatever is there */ let owed = 0;
  B.touch = (q, dir, p, dt) => { S.field(q, hv); const o = S.hawk.v; P.at(hv).as(GLOW, 1, 6.5 + 2 * Math.sin(t * 91)).hue(1, .74, .42, 3.2 * p).show(); P.at(hv).as(GLOW, 1, 22).hue(1, .42, .14, .55 * p).show(); e.copy(q).addScaledVector(dir, -7); L.add(e, 120 * p, 70 * p, 30 * p, 130, .012);
    owed += dt * (LITE ? 90 : 210); while (owed > 1) { owed--; a.copy(dir).multiplyScalar(-1).applyQuaternion(S.ship.q); const v = 26 + 110 * Math.random() ** 2, w = 1.05; a.x += rnd() * 2 * w; a.y += rnd() * 2 * w; a.z += rnd() * 2 * w; a.normalize().multiplyScalar(v); if (Math.random() < .14) P.at(hv).go(a.x * .3, a.y * .3, a.z * .3).with(o).as(DROP, 1.6 + Math.random() * 2, .35 + Math.random() * .5, .3).hot(.95).out(); else P.at(hv).go(a.x, a.y, a.z).with(o).as(SPARK, .35 + Math.random() * .8, .20, .10).hue(1, 1, 1, 1.1).hot(1.0).out(); }
    if (Math.random() < dt * 14) P.at(hv).go(a.x * .12, a.y * .12, a.z * .12).with(o).as(SMOKE, 3.5, 3, 13).hue(.10, .09, .10, .55).hot(.55).out(); };
  B.tick = dt => { t += dt; n = 0; B.hum = 0; if (!me) return; strings(dt); for (const s of list) if (s.on) shine(s, dt); u.uT.value = t % 977; u.uPxl.value = 2 * Math.tan(W.cam.fov * Math.PI / 360) / W.post.h; me.geometry.instanceCount = n; me.visible = n > 0; me.renderOrder = W.extView ? 12 : 5.7; if (n) { r.count = n * ST; buf.updateRanges.length = 0; buf.updateRanges.push(r); buf.needsUpdate = true; } B.on = n > 0; };
  B.off = () => { for (const s of list) s.on = false; ck = ca = cb = run = 0; ct = 0; n = 0; owed = 0; if (me) { me.visible = false; me.geometry.instanceCount = 0; } }; return B;
}
