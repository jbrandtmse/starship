// What comes after the red alert (red-bridge.js): the end of it in the chair, with the captain in the doorway; and what is left of it on the bridge for some days.
//   const Z = after(W, F, B, K)
//   Z.play(gave, words)   the end in the chair: gave, how many of the five words the visitor found. True for as long as it lasts: Z.on
//   Z.stop()              at once
//   Z.left(how, gave, there)   written down: how it ended, when; how many words were theirs, and whether they found it in the ice. Kept with W.store as 'redleft': { at: ship's hours, how, gave, there }
//   Z.tick(t, dt)
// What is left: two pots on the floor for some hours, and one of them mended with gold for good; the cable for some days, first as it fell, then tied up with a ribbon.
import { script } from './work-script.js';
import { SHAPE } from './rooms/bridge.js';
import { AFTER as T, LOOK } from './red-words.js';
import { SHIP } from './red-folk.js';
/* yields for so long, and gives back how long it really was: what a script gets from 'yield .5' itself is only the length of the last picture */ const lapse = function* (W, sec) { const a = W.t; yield sec; return W.t - a; };
const { CZ, Wd } = SHAPE, PI = Math.PI, num = v => Number.isFinite(v) && v >= 0 && v < 1e7;
export function after(W, F, B, K) {
  const L = W.life, C = W.clock, R = W.rooms.bridge, Z = { on: false, kept: null }, had = W.store.get('redleft'); let Y = null, cold = 9; Z.kept = had && typeof had === 'object' && num(had.at) ? { at: had.at, how: had.how === 'end' ? 'end' : 'told', gave: num(had.gave) ? Math.min(9, Math.floor(had.gave)) : 0, there: had.there ? 1 : 0 } : null;
  const age = () => Z.kept && C.at >= Z.kept.at ? C.at - Z.kept.at : null;
  Z.left = (how, gave, there) => { Z.kept = { at: +C.at.toFixed(2), how, gave: Math.max(0, gave), there: there || Z.kept?.there ? 1 : 0 }; W.store.set('redleft', Z.kept); if (gave >= 0 && W.words) { if (how !== 'end') W.words.note('redalert'); if (how === 'end' && gave >= 4) W.words.note('redgave'); if (how !== 'end' || !gave) W.words.note('redleft'); } };
  /* people speak of it for some weeks */ let flagged = 0; const flag = () => { const f = W.words?.flags; if (!f) return; flagged = 1; f.redlong = () => { const e = W.words.mem?.ev?.redalert; return !!e && C.at - e[0] < 24 * 24; }; }; flag();
  /* and the ship is asked about it, in the core */ let said = -1; if (W.red) W.red.asks = ask => !Z.kept || Z.on || B.on ? [] : [{ ...ask(SHIP.t, SHIP.a[(said + 1) % SHIP.a.length]), s: SHIP.s }].map(q => { const act = q.act; return { ...q, act: () => { said++; act(); } }; });
  const BY = { room: 'bridge', at: [-1.28, CZ - 1.12], up: -Wd, face: PI - .30, pose: 'stand', clip: 'idleA' };
  function* scene(X, gave, words, again) {
    const a = B.T.a, G = B.G, ok = a.Okafor, v = L.find('Varga'), head = n => () => X.q(n).headPos(); yield 1.6;
    if (ok && G.cup === 'hand') { ok.do({ at: 'cup', L: 'hang' }); yield .8; ok.glide('back', 2.6); yield 2.7; ok.do({ L: 'back', at: () => W.toW(R, .44, .40, CZ + .3), lean: .20, turn: .25 }); yield .5; G.serve(1.0); yield 1.15; ok.do({ R: 'hang', lean: 0, turn: 0, at: 'you', smile: .4 }); yield X.say(...T.cup); ok.do({ at: 'glass', R: 'behind' }); yield .8; }
    /* two minutes, since the ship was launched */ X.sfx('redlunch', .5); yield .5; for (const n in a) if (n !== 'Okafor') a[n].do({ at: 'roof', brow: .6, busy: 0 }); if (v) { if (!X.seen('Varga')) X.place('Varga', { room: 'cor1', at: [2.6, .55], up: 0, face: PI, pose: 'stand' }); v.away = 1; yield .1; X.send('Varga', BY); } yield 1.6; a.Petrova?.do({ at: 'Tanaka', smile: .5 }); yield X.say(...T.high[0]); a.Tanaka?.do({ at: 'Petrova', smile: .8 }); yield X.say(...T.high[1]); for (const n in a) if (n !== 'Okafor') a[n].do({ at: 'glass', brow: .1, smile: .3, breath: .7 }); yield .2;
    if (!v) { yield* tail(X, [], a); return; }
    /* up by transporter. One hears the door, and boots, and does not have to turn round: she comes and stands where one can see her */
    let t = 0; while (t < 60 && !(v.roomId === 'bridge' && v.z - R.frame.z < -1.0)) t += yield* lapse(W, .1); for (const n of ['Okafor', 'Silva', 'Ruun', 'Nakamura', 'Aln']) a[n]?.do({ at: 'Varga', smile: .5, brow: .4 }); ok?.do({ R: 'hang', L: 'hang' }); if (!again) yield say(X, T.back[0]); t = 0; while (v.tr && t < 40) t += yield* lapse(W, .1); X.look('Varga', W.toW(R, 5, 1, -60), 60); for (const n in a) a[n].do({ at: 'glass' }); yield 1.5; W.lookAt(head('Varga'), 1.0); if (again) { /* it has only been told: she has been standing at the back, and has heard all of it */ v.away = 0; X.turn('Varga'); yield* tail(X, T.again, a); yield 4; return; } yield say(X, T.back[1]); yield 1.0;
    v.away = 0; const you = function* (l) { X.turn('Varga'); yield say(X, l); yield .55; }; X.turn('Varga'); X.look('Varga', () => W.cam.position, 60); W.lookAt(head('Varga'), 1.2); yield .7; yield* you(words >= 4 ? T.gave : words === 0 ? T.let : T.some); if (W.keep?.all?.some(k => k.id === 'redstar' && !k.has)) /* as long as there is a place waiting for it (red-keep.js) */ for (const l of T.star) yield* you(l); W.keep?.give?.('redstar', { after: 1 }); yield .6; X.turn('Varga'); yield* tail(X, T.end, a); X.look('Varga', W.toW(R, 5, 1, -60), 12); yield 6; void gave;
  }
  const say = (X, [n, t]) => X.say(n, t);
  function* tail(X, l, a) { for (const [n, t] of l) yield X.say(n, t); for (const n in a) a[n].do({ at: 'glass', also: 'work', ...(n === 'Okafor' ? {} : { h: 'keys', busy: .4, lean: 0, swivel: 0, turn: 0 }) }); yield 1.4; }
  Z.play = (gave, words, again) => { Z.stop(); Z.on = true; Y = script(W, { id: 'redafter', room: 'bridge', rooms: ['bridge'] }, {}); Y.start(scene(Y, gave, words, again), () => { Z.stop(); }); Y.also(function* () { while (Y.at('bridge')) yield .3; Z.stop(); }); };
  Z.stop = () => { if (!Z.on) return; Z.on = false; const y = Y; Y = null; const v = L.find('Varga'); if (v) v.away = 0; y?.end(); B.done(); };
  /* looked at, for as long as it is there */ const cable = () => age() !== null && age() < 60, pots = () => age() !== null && age() < 7, gold = () => age() !== null && age() >= 7;
  W.use(R, { pos: () => W.toW(R, B.G.hook[0], 1.6, B.G.hook[2]), r: 2.3, hi: 3.4, label: 'Look at the cable', verb: 'Look', when: () => !B.on && cable(), act: () => { W.peer(R, [B.G.hook[0], B.G.hook[1] - 1.3, B.G.hook[2]], { n: [0, -.1, 1], d: 1.5, f: 50 }); W.say(null, LOOK.cable[age() > 20 ? 1 : 0]); } });
  for (const [w, t] of [[pots, LOOK.pots], [gold, LOOK.mended]]) W.use(R, { pos: () => W.toW(R, ...(B.G.potAt() || [0, -90, 0])), r: 1.7, label: 'Look at the pot', verb: 'Look', when: () => !B.on && w(), act: () => { const p = B.G.potAt(); if (p) W.peer(R, p, { n: [.35, .45, .85], d: .85, f: 44 }); W.say(null, t); } });
  let job = null; Z.tick = (t, dt) => { if (!flagged) flag(); Y?.tick(dt); if (job) { try { if (job.next().done) job = null; } catch (e) { console.warn('red bridge', e); job = null; } } if (B.on || (cold += dt) < 1.5) return; cold = 0; if (age() === null) return; if (!B.G.can) { if (W.started) job ??= B.G.parts(); return; } if (W.show.has('bridge') || !Z.shown_) { Z.shown_ = 1; B.G.mess(age()); } };
  Z.age = age; void K; return Z;
}
