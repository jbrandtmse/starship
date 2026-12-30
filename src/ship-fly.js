// Three pieces of camera work outside the ship: the slow orbit behind the title, the unbroken move from there onto the
// bridge, and the tour by shuttle. All of them are splines with continuous acceleration, so nothing ever jerks.
import * as THREE from 'three';
import { cl, mix, sm, PI, TAU } from './ship-form.js';
import { U, SQUEEZE } from './core.js';
import { QS } from './device.js';
const RATE = 1.38; /* how much slower the opening flies than its plan is written */
const EYE = 1.66, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), WARM_X = 1.28;

/* natural cubic through values at given times; v0 and v1 clamp the speed at the ends */
function spline(T, Y, v0, v1) {
  const n = T.length, h = [], a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), r = new Float64Array(n); for (let i = 0; i < n - 1; i++) h.push(T[i + 1] - T[i]);
  for (let i = 1; i < n - 1; i++) { a[i] = h[i - 1]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i]; r[i] = 6 * ((Y[i + 1] - Y[i]) / h[i] - (Y[i] - Y[i - 1]) / h[i - 1]); }
  if (v0 === undefined) { b[0] = 1; } else { b[0] = 2 * h[0]; c[0] = h[0]; r[0] = 6 * ((Y[1] - Y[0]) / h[0] - v0); } if (v1 === undefined) { b[n - 1] = 1; } else { a[n - 1] = h[n - 2]; b[n - 1] = 2 * h[n - 2]; r[n - 1] = 6 * (v1 - (Y[n - 1] - Y[n - 2]) / h[n - 2]); }
  for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; r[i] -= w * r[i - 1]; } const m = new Float64Array(n); m[n - 1] = r[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) m[i] = (r[i] - c[i] * m[i + 1]) / b[i];
  return t => { t = cl(t, T[0], T[n - 1]); let i = 0; while (i < n - 2 && t > T[i + 1]) i++; const H = h[i], A = (T[i + 1] - t) / H, B = 1 - A; return A * Y[i] + B * Y[i + 1] + ((A * A * A - A) * m[i] + (B * B * B - B) * m[i + 1]) * H * H / 6; }; }
const track = (T, P, v0, v1) => { const s = [0, 1, 2].map(k => spline(T, P.map(p => p[k]), v0?.[k], v1?.[k])); return (t, o = V3()) => o.set(s[0](t), s[1](t), s[2](t)); };
const near_ = (a, ref) => a + Math.round((ref - a) / TAU) * TAU; // the turn nearest to another angle
const aim = (p, t) => { const x = t[0] - p[0], y = t[1] - p[1], z = t[2] - p[2]; return [Math.atan2(-x, -z), Math.atan2(y, Math.hypot(x, z))]; };

/* the orbit: a closed loop of framings. Eye, what it looks at, lens. The title sits lower left, so the ship is kept to the right and above */
const LOOP = [
  [-128, 74, 414, -14, 2, 120, 40], [-176, 70, 292, -34, 0, 70, 40], [-138, 42, 150, -34, -10, -26, 44], [-134, 14, 22, -10, -14, -56, 44], [-122, 8, -112, -8, -14, -20, 42],
  [-78, -8, -206, 4, -8, -8, 41], [10, -36, -232, 10, 0, -14, 41], [98, -26, -178, 12, -6, 10, 42], [128, -34, -58, 30, -10, 84, 44], [140, -62, 74, 6, -2, 116, 44],
  [172, -22, 222, 20, 0, 132, 42], [140, 44, 366, 14, 2, 146, 42], [26, 104, 440, -2, 6, 124, 40] ];
function orbit() { const n = LOOP.length, T = [], K = []; let s = 0; for (let i = -3; i <= n + 3; i++) { const a = LOOP[(i + n * 2) % n]; if (K.length) { const b = K.at(-1); s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); } T.push(s); K.push(a); } const s0 = T[3], L = T[n + 3] - s0, f = [0, 1, 2, 3, 4, 5, 6].map(k => spline(T, K.map(a => a[k]))); return { L, at(d) { d = s0 + ((d % L) + L) % L; return f.map(q => q(d)); } }; }

export function flights(W, dist) {
  const cam = W.cam, orb = orbit(), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wide = f => { const k = cam.aspect < 1.5 ? 1.5 / cam.aspect : 1; return cl(2 * Math.atan(Math.tan(f * PI / 360) * k) * 180 / PI, 20, 84); }, fov0 = () => cam.aspect < 1 ? 80 : 62, B = () => W.rooms.bridge;
  const setCam = (p, yaw, pitch, roll, fov) => { cam.position.copy(p); cam.rotation.set(pitch, yaw, roll, 'YXZ'); cam.fov = fov; };
  const eye = V3(), SPEED = 9.5; let od = 0, shake = 0;
  const pose = d => { const q = orb.at(d); return { p: q, a: aim(q, q.slice(3)), f: wide(q[6]) }; };

  /* ---------------------------------------------------------------- the opening */
  const I = W.intro = { active: !QS.has('debug') || QS.has('intro'), flying: false, t: 0, T: 0,
    seek(d) { od = d * orb.L; }, // for looking at one framing: 0..1 round the loop
    go() { if (I.flying || !I.active) return; if (calm()) { W.fade(() => finish(), .5); return; } I.flying = true; I.t = 0; plan(); W.sfx?.('whoosh', .5); },
    skip() { if (!I.active || I.ending) return; I.ending = 1; W.fade(() => finish()); },
    update(dt) {
      if (I.flying) return fly(dt); od += dt * SPEED * (calm() ? .35 : 1); const q = pose(od); W.room = null; W.noMirror = true; W.exp = WARM_X; setCam(eye.set(q.p[0], q.p[1], q.p[2]), q.a[0], q.a[1], 0, q.f); },
  };
  const finish = () => { I.active = false; I.flying = false; I.ending = 0; W.noMirror = false; W.exp = undefined; cam.near = .05; cam.rotation.set(0, 0, 0, 'YXZ'); const R = B(); if (R) W.go('bridge', ...(R.arrive || [0, -1.25, 0])); W.landed?.(); };
  let P, Yaw, Pit, Fov; // where the camera is going
  function plan() {
    const R = B(), ar = R?.arrive || [0, -1.25, 0], f = R?.frame || { x: 0, y: 0, z: -1.78 }, a = pose(od), b = pose(od + SPEED * .05), v = a.p.map((x, i) => (b.p[i] - x) / .05 * RATE).slice(0, 3), end = [f.x + ar[0], f.y + EYE, f.z + ar[1]];
    // out here distances are long: go round the bow on the side we are on, never through the hull
    const c = [0, 30], th0 = Math.atan2(a.p[0], -(a.p[2] - c[1])), r0 = Math.hypot(a.p[0], a.p[2] - c[1]), far = Math.abs(th0) / PI, gate = [4 * Math.sign(th0 || 1), -9.5, -172], T1 = 1.45 + .95 * far, T = [0], K = [a.p.slice(0, 3)], n = far > .62 ? 3 : far > .3 ? 2 : 1, r1 = Math.hypot(gate[0], gate[2] - c[1]);
    for (let i = 1; i <= n; i++) { const u = i / (n + 1), e = u * u * (3 - 2 * u) * .55 + u * .45, th = th0 * (1 - e), r = mix(r0, r1 + 26, e) + 24 * Math.sin(PI * u); T.push(T1 * (.12 + .88 * u)); K.push([Math.sin(th) * r, mix(a.p[1], gate[1], e) + 16 * Math.sin(PI * u), c[1] - Math.cos(th) * r]); }
    const add = (dt, p) => { T.push(T.at(-1) + dt); K.push(p); }; T.push(T1); K.push(gate); add(.52, [1.5, -11.2, -114]); add(.52, [.6, -8.8, -73]); add(.50, [.2, -1.6, -47]); add(.48, [0, 3.0, -32.5]); add(.52, [0, 2.55, -20.6]); add(.50, [0, 2.2, -13.2]); add(.58, [0, 2.08, -7.9]); add(.60, [0, 1.80, -4.3]); add(.68, end);
    P = track(T, K, v, [0, 0, 0]); const g = T.length - 9, tG = T[g], tL = T[g + 5];
    // where to look: the heart of the ship on the way round, the lit fork, then the bridge; and once inside, turn to face the way we came
    const Y = [a.a[0]], X = [a.a[1]], TA = [0]; const see = (t, tg) => { const p = P(t), q = aim([p.x, p.y, p.z], tg); TA.push(t); Y.push(near_(q[0], Y.at(-1))); X.push(q[1]); }; for (let i = 1; i <= n; i++) see(T[i], [0, -8, mix(50, 0, i / n)]); see(tG, [0, -10, -20]); see(T[g + 2], [0, -8, -22]); see(T[g + 3], [0, -1.5, -14]); see(T[g + 4], [0, 1.7, -8]); { const back = Y.at(-1), dir = Math.sign(back - Y[0]) || 1, turn = near_(0, back + dir * PI * .98), t5 = tL - .06; TA.push(t5); Y.push(back + (turn - back) * .035); X.push(-.05); TA.push(T[g + 6] + .16); Y.push(mix(back, turn, .30)); X.push(-.10); TA.push(T[g + 7] + .16); Y.push(mix(back, turn, .76)); X.push(-.07); TA.push(T[g + 8] - .02); Y.push(mix(back, turn, .985)); X.push(-.015); TA.push(T[g + 8] + .70); Y.push(turn); X.push(0); }
    const vy = (b.a[0] - a.a[0]) / .05 * RATE, vp = (b.a[1] - a.a[1]) / .05 * RATE; Yaw = spline(TA, Y, vy, 0); Pit = spline(TA, X, vp, 0); I.T = Math.max(T.at(-1), TA.at(-1)); Fov = t => mix(mix(a.f, 54, sm(0, tG, t)), fov0(), sm(tG, tL, t)); I.tL = tL; I.tG = tG; }
  function fly(dt) { const t = I.t = Math.min(I.T, I.t + dt / RATE); P(t, eye); const e = .04, y = Yaw(t), yr = (Yaw(Math.min(I.T, t + e)) - Yaw(Math.max(0, t - e))) / (2 * e), out = 1 - sm(I.tG, I.tL - .4, t); setCam(eye, y, Pit(t), cl(-yr * .16, -.24, .24) * out, Fov(t)); const by = eye.z > -52 && t > I.tG; W.noMirror = !by; W.room = by ? B() || null : null; W.exp = mix(WARM_X, 1.2, sm(I.tL - .8, I.tL + .5, t)); if (t >= I.T - 1e-4 && !I.ending) finish(); }
  I.probe = u => { plan(); return { T: I.T, tL: I.tL, tG: I.tG, P, Yaw, Pit }; };

  /* ---------------------------------------------------------------- the tour by shuttle: out of the bay, along the dark side, under the fork into the sun, home over the spine and round the Corona */
  const TOUR = [ // seconds, eye, looking at
    [0, [55, -19, 94], [120, -20, 74]], [3.4, [74, -17.5, 88], [110, -16, 10]], [7.5, [87, -13, 66], [52, -10, 24]], [12.5, [80, -9, 28], [48, -12, -22]], [18, [62, -15, -22], [28, -13, -74]], [22.5, [40, -27, -66], [16, -8, -116]], [26.5, [13, -35, -104], [-4, -6, -88]], [30, [-22, -24, -136], [-10, -8, -70]], [34, [-52, -3, -122], [-8, -9, -40]], [38, [-44, 13, -76], [-2, -2, -14]], [42, [-21, 13.5, -40], [0, 2, -6]], [46, [-15, 13, -8], [-12, 5, 60]], [51, [-13.5, 15.5, 46], [-16, 4, 92]], [56, [-8, 18, 104], [-2, 4, 190]], [60.5, [-15, 27, 170], [-2, 0, 262]], [64.5, [-50, 36, 250], [-4, -10, 268]], [69, [-48, 14, 344], [0, -13, 236]], [74, [8, -10, 392], [0, -13, 228]], [80, [66, -10, 352], [10, -12, 200]] ];
  /* and when there is somebody alongside (ev-out.js): between the two of them, looking at her first */ const BOTH = { 1: [[76, -17.5, 91], [98, -8, 40]], 2: [[82, -12.5, 66], [93, 1, 4]], 3: [[73, -7, 27], [91, 4, -24]], 4: [[61, -13, -20], [58, -9, -78]] };
  let cockpit = null; W.flypast = () => { if (W.ride || I.active) return; const by = W.ev?.out?.seen && W.ev.out.way.s < 30, KEYS = TOUR.map((k, i) => by && BOTH[i] ? [k[0], ...BOTH[i]] : k), T = KEYS.map(k => k[0] * .82), end = T.at(-1), Pt = track(T, KEYS.map(k => k[1]), [4, .2, -1]), Lt = track(T, KEYS.map(k => k[2])); let t = 0, y0 = null, p0 = 0, done = 0, roll = 0; const a = V3(), l = V3(), b = V3(), c = V3();
    const home = () => { if (done) return; done = 1; W.fade(() => { W.ride = null; W.extView = false; W.noMirror = false; W.exp = undefined; cam.near = .05; cam.rotation.set(0, 0, 0, 'YXZ'); cockpit.visible = false; const R = W.rooms.shuttlebay || W.room; if (R) W.go(R.id, ...(R.arrive || [0, -1.6, 0])); W.onFlypast?.(); }, .7); };
    W.fade(() => { W.sfx?.('engage', .4); cockpit ??= buildCockpit(W); cockpit.visible = true; W.extView = true; W.noMirror = true; W.ride = { label: 'Head for home', t: 0, len: end, seek: s => { t = s; }, press: home, update(dt, ly, lp) { if (y0 === null) { y0 = ly; p0 = lp; } t = Math.min(end, t + dt); this.t = t; W.exp = WARM_X; Pt(t, a); Lt(t, l); Pt(Math.min(end, t + .6), b); Pt(Math.max(0, t - .6), c); const ax = (b.x - 2 * a.x + c.x) / .36, az = (b.z - 2 * a.z + c.z) / .36, [yw, pt] = aim(a.toArray(), l.toArray()), side = ax * Math.cos(yw) - az * Math.sin(yw); roll += (cl(-side * .035, -.32, .32) - roll) * Math.min(1, dt * 2.2); const dy = cl(ly - y0, -1.5, 1.5), dp = cl(lp - p0, -.9, .9); setCam(a, yw + dy, pt + dp + Math.sin(t * .7) * .004, roll * (1 - Math.abs(dy) * .5) + Math.sin(t * .53) * .006, wide(56)); cockpit.rotation.set(-dp, -dy, 0, 'YXZ'); if (t >= end - .75) home(); } }; }, .7); };
}

/* what a passenger sees of the shuttle: two window posts, a sill of dark instruments, a brass handrail */
function buildCockpit(W) {
  const G = new THREE.Group(), mat = (c, o = {}) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { uHdr: U.uHdr, uTime: U.uTime, uC: { value: new THREE.Color(c) }, uK: { value: o.k ?? 0 }, uS: { value: V3(-.62, .34, -.36).normalize() } }, vertexShader: 'varying vec3 vN, vW; varying vec2 vU; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `uniform float uHdr, uTime, uK; uniform vec3 uC, uS; varying vec3 vN, vW; varying vec2 vU; void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.) n = -n; float l = max(dot(n, uS), 0.); vec3 c = uC * (.05 + l * .55) + vec3(.02, .035, .06) * pow(1. - max(dot(n, v), 0.), 3.); ${o.fs || ''} c += uC * uK; gl_FragColor = vec4(c, 1.); ${SQUEEZE} }` });
  const shell = mat(0x3a332c), brass = mat(0xb98a4c), glow = mat(0xffb066, { k: 1.1 }), panel = mat(0x15130f, { fs: 'vec2 q = vU * vec2(46., 7.); vec2 i = floor(q), f = fract(q); float h = fract(sin(dot(i, vec2(12.9, 78.2))) * 43758.5); float on = step(.55, h) * step(.18, f.x) * step(f.x, .82) * step(.3, f.y) * step(f.y, .7); c += mix(vec3(1., .5, .2), vec3(.2, .85, .75), step(.8, h)) * on * (.25 + .25 * step(.5, fract(h * 7. + uTime * .3 * h)));' });
  const strip = (pts, w, d, m) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), s = new THREE.Shape(); s.moveTo(-w, -d); s.lineTo(w, -d); s.lineTo(w * .6, d); s.lineTo(-w * .6, d); s.closePath(); const g = new THREE.TubeGeometry(c, 40, w, 6); const me = new THREE.Mesh(g, m); me.frustumCulled = false; G.add(me); return me; };
  const zs = -.95; for (const s of [-1, 1]) { strip([[s * 1.02, -.80, zs], [s * .96, -.35, zs - .06], [s * .80, .22, zs - .10], [s * .50, .74, zs - .02], [s * .30, 1.0, zs + .1]], .045, .05, shell); strip([[s * .975, -.62, zs + .02], [s * .925, -.32, zs - .03], [s * .772, .22, zs - .07], [s * .49, .70, zs]], .006, .006, brass); }
  const sill = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.18, .34, 60, 1, true, PI * .72, PI * .56), shell); sill.position.set(0, -.80, .28); const top = new THREE.Mesh(new THREE.RingGeometry(.86, 1.33, 60, 1, PI * .22, PI * .56), panel); { const p = top.geometry.attributes.position, u = top.geometry.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); u.setXY(i, 1 - (Math.atan2(y, x) - PI * .22) / (PI * .56), (Math.hypot(x, y) - .86) / .47); } } top.rotation.x = -PI / 2 + .10; top.position.set(0, -.665, .28); const rail = new THREE.Mesh(new THREE.TorusGeometry(1.335, .011, 8, 80, PI * .56), brass); rail.rotation.set(-PI / 2 + .10, 0, PI * .22, 'XYZ'); rail.position.set(0, -.645, .28); const line = new THREE.Mesh(new THREE.TorusGeometry(.985, .0035, 6, 80, PI * .56), glow); line.rotation.copy(rail.rotation); line.position.set(0, -.655, .28); for (const m of [sill, top, rail, line]) { m.frustumCulled = false; G.add(m); } G.traverse(o => { if (o.isMesh) o.renderOrder = -5; }); W.cam.add(G); G.visible = false; return G; }
