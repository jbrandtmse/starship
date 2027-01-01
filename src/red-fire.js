// Arms, and what they do: ours, the Qwen's, and what is left of either. The parts: red-fire-sparks.js (everything small), -beams.js (light in lines, the struck fork), -pods.js (the black torpedoes), -shield.js (the bud), -wreck.js (plates that come off), -marks.js (what stays on our hull), -burst.js (the end), -light.js (what all of it lights up, and that it never flashes more than anybody can bear).
//   const A = fire(W, S, F)      places are in OWN axes, or a function that gives one, unless it says FIELD
//   A.charge(k, sec)             the fork is struck: strings of light between the tines.   A.beam(to, sec, { miss })
//   A.torpedo(i, to, { sec, on })   out of mouth i (0..3); gives T = { p, to, ... }.   A.cam(T)  a camera that goes with it
//   A.bolt(from, to, { sec, on, own })   theirs. own: at us, so that it ends on the shield; on(p) is told where
//   A.shields(v), A.shieldHit(p)   ours. It tires; what comes through leaves a mark.   A.hold  what the shield still has, 0 to 1
//   A.hit(local, k, p)           something of ours strikes the Qwen: at a place on it, or at p
//   A.explode(p)                 (FIELD) the end. A.FUSE seconds later it bursts: that is the moment for H.burst, D.wave, M.hit('end')
//   A.step(dt)                   before the camera looks: whatever it may be following is moved.   A.after(how)  the film is over: what stays, stays
//   A.spent()                    for some days there is not one of the black ones left in the bay
//   A.L                          the light: L.u and GLARE for whoever wants to be lit by all this (red-fire-light.js)
import * as THREE from 'three';
import { LITE } from './device.js';
import { light } from './red-fire-light.js';
import { sparks, GLOW, SPARK, DROP, RING, RAYS, BOLT, VOID, SMOKE } from './red-fire-sparks.js';
import { beams } from './red-fire-beams.js';
import { pods } from './red-fire-pods.js';
import { shield } from './red-fire-shield.js';
import { wreck } from './red-fire-wreck.js';
import { marks } from './red-fire-marks.js';
import { burst } from './red-fire-burst.js';
import { sceneTarget } from './core.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, rnd = () => Math.random() - .5, R = Math.random, TAU = Math.PI * 2, at = (v, o) => o.copy(typeof v === 'function' ? v() : v);
export function fire(W, S, F) {
  const L = light(W, S, F), P = sparks(W, S), B = beams(W, S, F, L, P), Q = pods(W, S, F, L, P), K = shield(W, S, F, L, P), X = wreck(W, S, L, P), M = marks(W), E = burst(W, S, F, L, P, X, K), A = { ready: false, L, FUSE: E.FUSE, parts: { L, P, B, Q, K, X, M, E }, get hold() { return K.is ? K.k : 0; } };
  const G = new THREE.Group(), a = V3(), b = V3(), c = V3(), d = V3(), e = V3(), n = V3(), hv = V3(), dir = V3(), shots = Array.from({ length: 16 }, () => ({ on: false, t: 0, sec: 1, a: V3(), b: V3(), f: V3(), to: null, done: null, own: false, was: 0, s: 0 })); let blows = 0, live = false; G.name = 'arms'; G.matrixAutoUpdate = false;
  A.make = function* () { L.make(); yield* P.make(); yield 0; for (const p of [B, Q, K, X, E]) { yield* p.make(); yield 0; } G.add(P.group, B.me, Q.me, K.me, X.me, ...E.meshes); yield* first(); A.ready = true; };
  /* as in lo-prime.js, but in a room of their own: the whole ship need not be looked through for each of them. (As many lights as there, though none of these shaders asks for them: three.js makes another program for another number of lights.) Shaders first, without waiting for them; then each piece once, into a picture of sixteen dots */ const first = function* () { const r = W.renderer, s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 900), all = []; if (!r.compile || !r.setRenderTarget) return; s.matrixWorldAutoUpdate = false; s.add(G); for (const l of W.shadows.l) { const q = new THREE.DirectionalLight(0xffffff, 0); q.castShadow = l.castShadow; q.shadow.autoUpdate = q.shadow.needsUpdate = false; s.add(q); } G.traverse(o => { if (o.isMesh) all.push([o, o.visible]); }); const t = sceneTarget(16, 16), under = f => { const old = r.getRenderTarget(); r.setRenderTarget(t); try { f(); } finally { r.setRenderTarget(old); } }; try { for (const [o] of all) { under(() => r.compile(o, cam, s)); yield 0; } const t0 = performance.now(), late = () => all.some(([o]) => { const p = r.properties.get(o.material).currentProgram; return p?.isReady && !p.isReady(); }); while (performance.now() - t0 < 9000 && late()) yield 0; for (const [o] of all) o.visible = false; for (const [o] of all) { o.visible = true; under(() => r.render(s, cam)); o.visible = false; yield 0; } } catch (e) { console.warn('red-fire', e); } finally { for (const [o, v] of all) o.visible = v; s.remove(G); t.dispose(); } };

  /* ---- theirs ---- */
  A.bolt = (from, to, o = {}) => { const s = shots.find(q => !q.on) || shots[0]; s.on = true; s.t = 0; s.sec = o.sec || 1; at(from, a); S.field(a, s.f); s.to = to; s.done = o.on; s.own = !!o.own; s.was = 0; s.s = R(); at(to, s.b); if (s.own && K.is) K.on(s.b, s.b);
    /* it leaves: a violet flower at the muzzle, and the first ring */ S.field(s.b, n).sub(s.f).normalize(); P.at(s.f).with(S.hawk.v).as(GLOW, .26, 9).hue(.62, .30, 1, 4.5).hot(2).out(); P.at(s.f).with(S.hawk.v).as(GLOW, .12, 3.4).hue(.95, .84, 1, 9).hot(1).out(); P.at(s.f).with(S.hawk.v).as(RING, .5, 1.5, 11).along(n.x, n.y, n.z).pow(1.5).odd(1).out(); for (let i = 0; i < (LITE ? 5 : 12); i++) { const v = 30 + 70 * R(); P.at(s.f).go(n.x * v + rnd() * 34, n.y * v + rnd() * 34, n.z * v + rnd() * 34).with(S.hawk.v).as(SPARK, .2 + .3 * R(), .12, .05).hue(.6, .5, 5, .8).hot(.8).out(); } };
  const bolts = dt => { for (const s of shots) { if (!s.on) continue; s.t += dt; const k = Math.min(1, s.t / s.sec); at(s.to, s.b); if (s.own && K.is) K.on(s.b, s.b); S.field(s.b, b); dir.subVectors(b, s.f); const len = dir.length(); dir.divideScalar(len || 1); const v = len / s.sec, half = Math.min(len * .5, cl(v * .017, 8, 30)), w = s.own ? 1.9 : 2.6, y = len * k; hv.copy(s.f).addScaledVector(dir, y);
      if (y > half) { a.copy(hv).addScaledVector(dir, -half); P.at(a).as(VOID, 1, w).along(dir.x * half, dir.y * half, dir.z * half).pow(1).seed(s.s).show(); P.at(a).as(BOLT, 1, w * 1.5).along(dir.x * half, dir.y * half, dir.z * half).pow(1.15).seed(s.s).show(); } P.at(hv).as(GLOW, 1, w * 4.6).hue(.50, .20, 1, .85).show();
      /* what it does to nothing at all as it goes through it: rings, like a sound one can see */ const gap = Math.max(LITE ? 34 : 19, v * .024); while (s.was + gap < y) { s.was += gap; a.copy(s.f).addScaledVector(dir, s.was); P.at(a).as(RING, .62, .8, 7.5 + 3 * R()).along(dir.x, dir.y, dir.z).pow(.70).odd(1).out(); }
      S.own(hv, e); if (s.own && k > .5) { L.add(e, 9, 4, 24, 90, .010); L.glow(e, 1.1, .5, 2.8); } if (k >= 1) { s.on = false; const f = s.done; s.done = null; f?.(s.b.clone()); } } };

  /* ---- ours, and what comes through ---- */
  A.shields = v => K.up(v); A.shieldHit = (p, k = 1) => { blows++; const up = K.is && K.hit(p, k); /* the fifth comes through, and after that one in three */ if (up && (K.k > .62 || blows % 3 !== 2)) return true;
    dir.set(cl(p.x * .6, -30, 30), -8, cl(p.z, -100, 240)).sub(p).normalize(); const h = M.hit(p, dir, 6 + 3.5 * R()); if (!h) return true; e.copy(h); n.copy(dir).multiplyScalar(-1); burstAt(e, n, S.ship.v, .8, 1); F.jolt(.5); return false; };
  /* something breaks open: q in OWN axes, m the way out of it, v how fast it is going itself (FIELD) */
  const burstAt = (q, m, v, k, ours) => { S.field(q, hv); d.copy(m).applyQuaternion(S.ship.q); const fl = L.flash(q, 26 * k, 1), g = Math.sqrt(fl); P.at(hv).with(v).as(GLOW, .42, 15 * k * g, 26 * k * g).hue(1, .74, .44, 6 * fl).hot(2.2).out(); P.at(hv).with(v).as(GLOW, 1.5, 8 * k, 13 * k).hue(1, .42, .14, 1.4).hot(1.7).out(); if (!ours) { P.at(hv).with(v).as(RAYS, .62, 20 * k * g, 46 * k * g).hue(1, .84, .60, 3.4 * fl).hot(1.8).seed(R()).out(); P.at(hv).with(v).as(RING, .85, 4, 46 * k).along(d.x, d.y, d.z).pow(1.5).odd(0).out(); }
    for (let i = 0, N_ = Math.round((LITE ? 34 : 110) * k); i < N_; i++) { const s = 16 + 150 * R() ** 2.3; a.set(rnd(), rnd(), rnd()).normalize().addScaledVector(d, .62).normalize().multiplyScalar(s); P.at(hv).go(a.x, a.y, a.z).with(v).as(SPARK, .4 + 1.5 * R(), .19, .09).hue(1, 1, 1, 1.15).hot(1.04, .12).out(); }
    for (let i = 0, N_ = Math.round((LITE ? 8 : 26) * k); i < N_; i++) { const s = 5 + 26 * R(); a.set(rnd(), rnd(), rnd()).normalize().addScaledVector(d, .8).multiplyScalar(s); P.at(hv).go(a.x, a.y, a.z).with(v).as(DROP, 1.8 + 3.2 * R(), .24 + .62 * R() ** 2, .2).hot(.98).out(); }
    for (let i = 0, N_ = Math.round((LITE ? 5 : 13) * k); i < N_; i++) { const s = 4 + 15 * R(); a.set(rnd(), rnd(), rnd()).normalize().addScaledVector(d, .7).multiplyScalar(s); P.at(hv).go(a.x, a.y, a.z).with(v).as(SMOKE, 4 + 4 * R(), 2.5 * k, (11 + 13 * R()) * k).hue(.10, .09, .095, .75).hot(.92, .5).out(); }
    for (let i = 0, N_ = Math.round((LITE ? 4 : 10) * k); i < N_; i++) { const s = 7 + 34 * R(); a.set(rnd(), rnd(), rnd()).normalize().addScaledVector(d, .8).multiplyScalar(s); X.throw(hv, a, v, (.7 + 2.4 * R() ** 2) * (ours ? .7 : 1.25), 9 + 9 * R(), .7 + .5 * R()); } glare.push(q, k * (ours ? .22 : 1)); };
  /* the light of it on both ships, for as long as it takes to go */ const glare = { list: Array.from({ length: 6 }, () => ({ t: 9, k: 0, p: V3() })), i: 0, push(p, k) { const g = this.list[this.i = (this.i + 1) % 6]; S.field(p, g.p); g.t = 0; g.k = k; }, tick(dt) { for (const g of this.list) { if (g.t > 1.6) continue; g.t += dt; const f = g.k * (Math.exp(-g.t * 5) + .25 * Math.exp(-g.t * 1.6)); S.own(g.p, a); L.add(a, 170 * f, 108 * f, 52 * f, 480, .0045); L.glow(a, 26 * f, 15 * f, 7 * f); } } };
  A.hit = (local, k = 1, p = null) => { if (p) e.copy(p); else S.hawkAt(local[0], local[1], local[2], e); c.copy(e); n.set(0, -8, -60).sub(c).normalize(); n.y += .35; n.normalize(); burstAt(c, n, S.hawk.v, .55 + .55 * k, 0); };
  A.charge = (k, sec) => B.charge(k, sec); A.beam = (to, sec, o) => B.fire(to, sec, o); A.torpedo = (i, to, o) => Q.fire(i, to, o); A.cam = T => Q.cam(T); A.explode = p => E.go(p); A.step = dt => Q.step(dt);

  A.tick = (t, dt) => { if (!A.ready) return; if (!live) { live = true; W.scene.add(G); } L.begin(); P.begin(dt); Q.tick(dt); bolts(dt); B.tick(dt); K.tick(dt); glare.tick(dt); E.tick(dt); M.tick(dt); X.tick(dt); P.tick(dt); L.end(); };
  A.off = () => { live = false; W.scene.remove(G); for (const s of shots) { s.on = false; s.done = null; } for (const g of glare.list) g.t = 9; blows = 0; for (const p of [B, Q, K, X, E, P, L, M]) p.off(); };
  /* it has happened, whether they saw all of it or were told: she has the marks to show for it */ A.after = how => { if (how !== 'end' && how !== 'told') return; const k = W.red?.kept; if (k) k.spent = Math.round(W.clock.at); M.redo(); M.keep(); M.off(); };
  /* the cage in the bay is empty for four days: then somebody has brought up others from deck six (rooms/torpedo.js) */ A.spent = () => { const v = W.red?.kept?.spent, h = W.clock.at - v; return Number.isFinite(v) && h > -2 && h < 96; };
  return A;
}
