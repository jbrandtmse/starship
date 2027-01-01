// What is round them during the red alert: the ring with its stones, what happens to the world below, the wave through the ice, the stars that fall afterwards. This file holds it together; the work is done in
//   red-space-ring.js   every stone, all the dust, the shield that leads them aside, the wave, light and clouds      red-space-wake.js    what both ships leave behind them
//   red-space-way.js    the way both of them take through it (jump), and where the large ones lie                    red-space-world.js   the lake by the camp, and what falls on it
//   red-space-rain.js   the shooting stars, for three minutes after it, and that evening at the camp                 sky.js               the ring from further off, the wave in it, and the cloud over the lake (uRg..., uHt, uHk, uLk)
// For the film (red-film.js). p is a place of the field unless it says OWN:
//   D.camp(i), D.strike(i)       where shot i goes; it arrives.   D.lake()   { c, u }: the middle of the lake and what is up there, OWN
//   D.ring(v)                    1: we are in it, or close.   D.jump(sec)   both ships are that far along the way, and have been flying there all the time (their wakes say so)
//   D.shotAt(), D.split()        the piece of ice in our way (OWN); it goes to pieces
//   D.flash(p, c, k, sec), D.lamp(fn, c, k, sec)      light on the stones: of something that bursts, of something that flies (OWN)
//   D.rest()                     it hides, and we come to lie still.   D.settle()   the same, long ago.   D.stir(v)   the ice where it is does not come to rest
//   D.wave(p, { t })             the wave runs out from there; t: it began so many seconds ago.   D.rain(v)   its pieces fall.   D.after(how)   from red.js, when all is over: they go on falling
// Whatever of the sky is touched is noted before and put back by off(); nothing of it depends on how far the film has come.
import * as THREE from 'three';
import { K } from './red-stage.js';
import { SPACE } from './sky.js';
import { LK } from './ship-look.js';
import { prime } from './lo-prime.js';
import { ringStones } from './red-space-ring.js';
import { wakes } from './red-space-wake.js';
import { ringWays } from './red-space-way.js';
import { below } from './red-space-world.js';
import { starRain } from './red-space-rain.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const MINE = { uRgN: 0, uRgL: 1, uRgV: 0, uRgG: 0, uHtN: 0 }; // what is ours alone in the sky, and what it is on every other day
export function space(W, S, F) {
  const D = { ready: false }, Q = D.Q = ringStones(W, S), T = D.wk = wakes(W, S, Q), R = D.R = ringWays(S), E = D.E = below(W, S, Q, F.calmly), N = D.N = starRain(W), eye = V(); let fell = -1; Q.thick = thickness(W);
  D.make = function* () { yield* Q.make(); yield* T.make(); yield* N.make(); Q.thick(2); yield 0; /* and every one of them is drawn once where nobody sees it, or the first picture in the ring would take half a second */ yield* prime(W, () => [...Q.all, ...T.all, N.me], 2); /* all of them in one list: what stands beside a thing in the same group is drawn with it otherwise */ Q.bergs([]); D.ready = true; };

  const bare = () => { LK.uVeil.value.set(0, 0, 0, 0); LK.uVeilK.value = 0; LK.uVeilQ.value.identity(); };
  D.camp = E.camp; D.strike = E.strike; D.lake = () => ({ c: E.at(), u: E.up() });
  D.ring = v => { Q.set(v); T.on = v; if (!v) { T.clear(); SPACE.uRgN.value = SPACE.uRgG.value = SPACE.uRgV.value = 0; SPACE.uRgL.value = 1; bare(); } };
  D.jump = at => { const l = R.lead(at), o = R.follow(at); F.go({ hawk: l, ship: o }); Q.bergs(R.bergs); T.fill((i, sec, U) => (i ? l : o).put(-sec, U)); };
  D.shotAt = () => S.own(R.shot.p); D.split = () => { const s = R.shot; if (!Q.bergList()[s.i]?.R) return; Q.split(s.i, { c: [1.6, .7, .25] }); if (!F.calmly) Q.glow(s.p, 520, [1.5, .85, .42], .5); Q.flash(s.p, [1, .62, .30], F.calmly ? 20000 : 90000, 1.1); };
  D.flash = (p, c, k, sec) => Q.flash(p, c, F.calmly ? k * .2 : k, sec); D.lamp = (f, c, k, sec) => Q.flash(f, c, k, sec, 1);
  D.rest = () => { const o = R.rest(); F.go({ ship: o }); F.go({ hawk: R.hide() }); }; D.settle = () => { D.ring(1); D.jump(R.END); const o = R.rest(), h = R.hide(); F.go({ ship: { put: (t, U) => o.put(t + 20, U) }, hawk: { put: (t, U) => h.put(t + 12, U) } }); T.clear(); };
  D.stir = v => Q.stir(v); D.wave = (p, o) => Q.wave(p, o); D.rain = v => N.go(v);
  /* when the film is over they go on falling; and whoever left it to the others may look out of a window too */ D.after = how => { if (how === 'end' || how === 'told') { N.go(1, how === 'end' ? Math.max(0, fell) : 0); N.keep(); } fell = -1; };

  D.off = () => { fell = N.at; N.off(); Q.off(); T.off(); E.off(); for (const k in MINE) SPACE[k].value = MINE[k]; SPACE.uRgW.value.set(0, 0, 0, 0); SPACE.uRgA.value.set(1, 0, 0); bare(); };
  D.tick = (t, dt) => {
    /* the sky is drawn from our own middle, which is right for whoever sits in the chair; a camera that is a kilometre off has to say so */ if (S.on) { S.own(S.PC, eye).divideScalar(K); SPACE.uPc.value.copy(eye); if (W.extView) SPACE.uPc.value.addScaledVector(W.cam.position, -1 / K); }
    Q.tick(t, dt); T.tick(t, dt); E.tick(t, dt); if (!Q.on || !S.on) return;
    const h = Math.abs(Q.u.uCam.value.y), w = Q.u.uWv.value, k = Q.u.uWk.value.x; /* from inside it is a cloud, from outside a sheet so thin that from its edge it is a line */ SPACE.uRgN.value = (1 - ss(.018, .055, h)) * Q.near * ss(1.56, 1.76, Math.hypot(Q.u.uCam.value.x, Q.u.uCam.value.z)); SPACE.uRgL.value = .55; SPACE.uRgG.value = 1; SPACE.uRgA.value.copy(Q.u.uRa.value); SPACE.uRgV.value = k; if (k > 0) SPACE.uRgW.value.set(w.x / K - eye.x, w.y / K - eye.y, w.z / K - eye.z, w.w / K);
    /* what the ring lets through of the sun, on our own hull: its shadows run along her as fast as she flies */ const g = S.ring(S.ship.p), a = Q.thick(g.r), y = g.h / (K * SPACE.uRgH.value), V_ = LK.uVeil.value, m = S.ship.p; V_.set(m.x, m.y, m.z, cl(.25 + a * 2.4) * (1 - ss(1.3, 2.4, Math.abs(y) * (y > 0 ? 1 : .5))) * (F.calmly ? .4 : 1)); LK.uVeilK.value = cl(-Math.log(1 - Math.min(a, .9) * .96) * (.5 - .5 * Math.tanh(y * 1.05)) * 2.3, 0, 2.6); LK.uVeilQ.value.setFromMatrix4(M4.makeRotationFromQuaternion(S.ship.q)); };
  const M4 = new THREE.Matrix4(); return D;
}
/* how thick the ring lies at a radius, for those who reckon outside the graphics card: the same numbers, read back once */
function thickness(W) {
  let T = null; const read = () => { const n = 1024, r = W.renderer, rt = new THREE.WebGLRenderTarget(n, 1, { depthBuffer: false }), sc = new THREE.Scene(), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: SPACE.uRgP }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(t, v).r); }' }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), old = r.getRenderTarget(), b = new Uint8Array(n * 4); q.frustumCulled = false; sc.add(q); r.setRenderTarget(rt); r.render(sc, new THREE.Camera()); r.readRenderTargetPixels(rt, 0, 0, n, 1, b); r.setRenderTarget(old); T = Float32Array.from({ length: n }, (_, i) => b[i * 4] / 255); rt.dispose(); m.dispose(); q.geometry.dispose(); };
  return r => { if (!T) read(); const x = (r - 1.62) / 1.13; return x < 0 || x >= 1 ? 0 : T[x * 1024 | 0]; };
}
