// The bridge and everybody aboard during the red alert (red.js, red-film.js; ROOMS.md, "The red alert"). This file only holds it together:
//   red-bridge-act.js     how the seven at their stations move        red-bridge-score.js   what each of them does, scene by scene, and the cameras that stand close to them
//   red-bridge-room.js    lamps, sparks, the cable, the pots, the coffee        red-bridge-glass.js   what is written on the glass        red-bridge-bay.js   three looks into the torpedo bay
//   red-bridge-call.js    the whole ship between the alarm and the chair        red-bridge-after.js   the captain in the doorway, and the days after        red-folk.js   what everybody says about it
// What red.js asks for:
//   yield* B.before(X), B.call(X)    the captain goes down to the camp; and what happens everywhere until the visitor is on the bridge
//   B.take(X)                        everybody at their places, and the film has them. Safe to call twice
//   B.line(who, text, cue)           a line begins (red-film.js, say): who does what with it (CUES), and the camera it is seen from, or null
//   B.ask(label, sec), B.told(by)    the visitor is waited for; they have said it, or Okafor has
//   B.jolt(k), B.spark(i)            the ship is hit
//   B.after(how, gave, words)        it is over: 'end', or broken off; gave: how many words were the visitor's (words: the same, or -1 if it has only been told again). Everybody goes back to their own day, now or after the end in the chair (B.scene is true meanwhile)
import * as THREE from 'three';
import { SHAPE } from './rooms/bridge.js';
import { troupe } from './red-bridge-act.js';
import { room } from './red-bridge-room.js';
import { glass } from './red-bridge-glass.js';
import { bay } from './red-bridge-bay.js';
import { calling } from './red-bridge-call.js';
import { after } from './red-bridge-after.js';
import { LITE } from './device.js';
import { FLOOR } from './red-words.js';
import { SCENES, CUES, CAMS, STAND, ASK, TOLD, HUSH, ON, LEVEL } from './red-bridge-score.js';
export const SEVEN = ['Okafor', 'Tanaka', 'Petrova', 'Silva', 'Nakamura', 'Aln', 'Ruun'];
const { CZ } = SHAPE, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
export function bridge(W, S, F) {
  const B = { ready: false, on: false, lite: LITE, faults: null }, R = W.rooms.bridge, L = W.life; if (!R || !L) return { ready: true };
  const okafor = p => p ? { ...p, ...STAND.back, pose: 'stand', hands: undefined, clip: undefined } : p, find = n => L.find(n), post = n => { const q = find(n), p = q && L.post(q); return n === 'Okafor' ? okafor(p) : p; };
  const T = B.T = troupe(W, F), G = B.G = room(W, F, T), N = B.N = glass(W, F), Y = B.Y = bay(W, F, T), K = B.K = calling(W, F, B, SEVEN, okafor), Z = B.Z = after(W, F, B, K), C = { T, get a() { return T.a; }, G, N, F };
  let id = null, t0 = 0, i = 0, line = [], hush = null, heard = null, asking = null, there = 0; Object.defineProperty(B, 'scene', { get: () => Z.on });
  const fault = (n, e) => { B.faults ??= []; if (B.faults.length < 20) { B.faults.push(n + ': ' + String(e.stack || e).slice(0, 300)); console.warn('red bridge', n, e); } }, run = (f, ...x) => { try { f(C, ...x); } catch (e) { fault('score', e); } };
  G.bay = Y.act; G.calm = () => { G.level(1, 2.5); G.hush(0); };
  /* what cannot be made is not there: nobody waits for it */ B.make = function* () { for (const [n, q] of [['room', G], ['glass', N], ['bay', Y]]) try { yield* q.make(); } catch (e) { fault('make ' + n, e); } B.ready = true; if (B.on) { N.on(); Y.dress(); } };
  B.before = X => { Z.stop(); return K.before(X); }; B.call = X => K.call(X); B.aside = () => K.aside();

  B.take = () => { if (T.on) return; Z.stop(); B.on = true; const v = find('Varga'); K.cave(); if (v) K.away(v, 'cave'); K.arrived(); K.seven(1); T.take(SEVEN, post, find); const o = T.a.Okafor; if (o) { o.stands = STAND; o.at_ = 'back'; } Y.on(); G.on(); N.on(); if (!K.cat()) K.under(); id = null; asking = null; hush = null; there = 0; };
  B.line = (n, text, c) => { const q = c && CUES[c]; if (!q) { G.face(null); return null; } run(q.do); const k = q.cut && cam(q.cut); if (!k) G.face(null); return k || null; };
  B.from = n => n === '~Danladi' ? 'Torpedo bay' : null; B.ask = (label, sec) => { run(ASK, label); asking = label; N.ask(label, sec); }; B.told = by => { if (by && asking === 'There') there = 1; N.told(asking); run(TOLD, by, asking); asking = null; hush = null; };

  /* cameras that stand close to somebody. Those of the torpedo bay stand in the torpedo bay */
  const BAY = ['torpedo', 'bridge'] /* or what has been taken hold of up there would be let go of */, CUP = { p: [[.60, .50, CZ - .98], [.58, .50, CZ - .90]], t: [[.50, .41, CZ + .20], [.50, .395, CZ + .10]], f: 22, sec: 2.6, light: [[1.0, 1.05, CZ - .95], [1, .52, .36], .75] };
  const cam = B.cam = name => { const y = Y.cams[name] || (name === 'cup' ? CUP : null); if (y) { G.face(null); if (y.light) G.near(...y.light); const O = W.rooms[y.room || 'bridge']; if (!O) return null; const f = (P, k) => W.toW(O, ...P[0].map((v, i) => mix(v, P[1][i], k))); return t => { const k = ss(0, y.sec, t); return { in: 1, p: f(y.p, k), t: f(y.t, k), f: y.f, shake: 0, sees: y.room ? BAY : null }; }; }
    const c = CAMS[name], A = c && T.a[c.who]; if (!A) return null; G.face(A); const h = A.q.headPos(V()), u = V(), s = Math.sin(A.yaw0), o = Math.cos(A.yaw0), g = (P, k) => { u.set(mix(P[0][0], P[1][0], k), mix(P[0][1], P[1][1], k), mix(P[0][2], P[1][2], k)); return V(h.x + u.x * o + u.z * s, h.y - .02 + u.y, h.z - u.x * s + u.z * o); }; if (!Number.isFinite(h.x + h.y + h.z)) return null; return t => { const k = ss(0, c.sec, t); return { in: 1, p: g(c.at, k), t: g(c.to, k), f: c.f, shake: 0 }; }; };

  B.jolt = k => { const d = S.on ? S.hawkAt(0, 0, 0).setY(0).normalize().negate() : null; T.throw(k, d); G.shake(k); if (k > .3) { G.dip(k * .7); G.dust(k); } };
  B.spark = i => { if (i < 3) G.burst(i, 1); N.hit(i * 5 + 2); };

  /* nobody takes the floor away meanwhile */ { const off = W.gravity?.off; if (off) W.gravity.off = () => { if (W.red?.on || Z.on) { W.sfx('deny', .5); W.say({ name: 'Claude', job: 'Ship', dept: 'command' }, FLOOR); return false; } return off(); }; }

  /* everybody back, and nothing of this is left on anybody */
  B.off = keep => { if (B.on) { B.on = false; const o = T.a.Okafor; T.gone_ = o && W.show.has('bridge') ? { Okafor: { at: [o.q.x - R.frame.x, o.q.z - R.frame.z], up: o.q.y - R.frame.y, face: o.yaw - R.frame.ry } } : null; Y.off(); T.off(); G.off(keep); N.off(); for (const n of SEVEN) { const q = find(n); if (!q || !L.sent.has(q)) continue; q.hands = q.palms = q.fingers = undefined; if (T.gone_?.[n]) L.move.put(q, { room: 'bridge', at: T.gone_[n].at, up: T.gone_[n].up, face: T.gone_[n].face, pose: 'stand' }); /* he has a few steps to go, and somebody may be looking */ else L.move.put(q, L.post(q)); K.out.delete(q); L.release(q); } } K.off(); id = asking = hush = null; };
  let retold = false; B.done = () => { if (!B.on) return; B.off(!retold); G.mess(Z.age()); };
  B.after = (how, gave = 0, words = 0) => { if (how === 'end' && T.on && W.room === R) { retold = words < 0; if (!retold) Z.left('end', words, there); N.off(); Y.off(); id = 'over'; asking = null; T.clear(); Z.play(gave, words, words < 0); return; } if (how === 'told' && words >= 0) Z.left('told', 0, there); B.off(how === 'told' && words >= 0); G.mess(Z.age()); };

  const ticks = [['act', (t, dt) => T.tick(dt)], ['room', G.tick], ['bay', Y.tick], ['glass', N.tick]];
  B.tick = (t, dt) => {
    try { K.tick(t, dt); Z.tick(t, dt); } catch (e) { fault('call', e); } if (!B.on) { try { G.tick(t, dt); } catch (e) { fault('room', e); } return; }
    if (F.M?.hit && F.M.hit !== heard) { const h = F.M.hit; F.M.hit = heard = n => { const f = ON[n]; if (f && B.on) run(f, F); return h(n); }; } /* what is heard outside is felt in here */
    if (id !== 'over' && F.id !== id) { id = F.id; t0 = F.t; i = 0; line = SCENES[id] || []; T.clear(); if (LEVEL[id]) G.level(...LEVEL[id]); } while (i < line.length && F.t - t0 >= line[i][0]) run(line[i++][1]);
    if (asking === 'There') { hush ??= { t: 0, i: 0 }; hush.t += dt; while (hush.i < HUSH.length && hush.t >= HUSH[hush.i][0]) run(HUSH[hush.i++][1]); }
    for (const [n, f] of ticks) try { f(t, dt); } catch (e) { fault(n, e); } };
  return B;
}
