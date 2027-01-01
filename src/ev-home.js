// The first time aboard: shoes, tea, and what they have come about. One of the parts of the freighter's day (ev-parts.js says what a part is). Everything it says is in ev-home-words.js (TEA), everything it touches in ev-home-live.js (R.K).
// Whoever does nothing at all gets through it as well: it is said again, and then somebody does it for them. On later visits it is short, and they are friends.
// Also what is so for as long as the slow freighter is about: cups that walk while one looks at them, soft footsteps for whoever has left their boots by the row, and how dark it is in there.
import { V, PI } from './kit.js';
import { ITEMS } from './hands.js';
import { MUGS, MUGH, teaIn } from './ev-home-make.js';
import { TEA as T, SAYS, FINDS, CUPS } from './ev-home-words.js';
import { TABLE, BOOTS, GAP, HOOKS } from './ev-home-kitchen.js';
import { PLACE } from './ev-home-live.js';
import { PLACES } from './rooms/evhome.js';
import { ROOMS } from './ev-place.js';
import { HAND, SERIF } from './rooms/study.js';
/* ---- what goes into a hand ---- */
ITEMS.evmug = { ...ITEMS.coffee, make: k => MUGS[7](k), wet: k => teaIn(k, .033, MUGH[7] * .98), hot: .085 };
ITEMS.evslip = { ...ITEMS.slip, at: [.052, -.090, -.30], make: k => k.box(.108, .150, .0009, 'matte', 0, .075, 0, { c: 0xe4d6b4, r: 0 }), page: { w: .108, h: .150, y: .075, z: .0006, px: [540, 750] } };
/* one chair. It has been in eleven years of pockets, drawers and teapots */
const slip = g => { const w = 540, h = 750, C = '"Courier New",Courier,monospace'; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#e8dab8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${i % 2 ? '255,250,230' : '95,62,28'},${.02 + (i * 7 % 10) * .006})`; g.fillRect(i * 197 % w, i * 331 % h, 2 + i % 9, 1 + i % 2); } const e = g.createRadialGradient(w / 2, h / 2, 200, w / 2, h / 2, 520); e.addColorStop(0, 'rgba(120,80,30,0)'); e.addColorStop(1, 'rgba(120,80,30,.32)'); g.fillStyle = e; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#3a4a5c'; g.textAlign = 'left'; g.font = `700 30px ${SERIF}`; g.fillText('TO BE DELIVERED', 38, 66); g.font = `500 16px ${SERIF}`; g.fillText('one copy goes with it, one copy is lost', 38, 90); g.lineWidth = 2; g.beginPath(); g.moveTo(38, 106); g.lineTo(w - 38, 106); g.stroke();
  const L = [['WHAT', '1 chair.'], ['WHERE', 'USS Claude, EXV-12.'], ['', 'Deck 5, centre.'], ['WHO FOR', 'For whoever comes.'], ['WHEN', 'No hurry.']]; let y = 164; for (const [a, b] of L) { g.fillStyle = '#6a7684'; g.font = `600 15px ${SERIF}`; g.fillText(a, 40, y - 26); g.fillStyle = '#231a14'; g.font = `600 31px ${C}`; g.fillText(b, 40 + (y % 3), y + 6, w - 76); g.strokeStyle = 'rgba(58,74,92,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(38, y + 18); g.lineTo(w - 38, y + 18); g.stroke(); y += a === 'WHERE' ? 58 : 82; } g.fillStyle = '#6a7684'; g.font = `600 15px ${SERIF}`; g.fillText('ORDERED BY', 40, y - 20); g.beginPath(); g.moveTo(38, y + 20); g.lineTo(w - 38, y + 20); g.stroke();
  g.save(); g.translate(376, 636); g.rotate(-.13); g.strokeStyle = g.fillStyle = 'rgba(158,44,28,.72)'; g.lineWidth = 5; g.strokeRect(-122, -34, 244, 62); g.font = '800 37px "Avenir Next","Futura",sans-serif'; g.textAlign = 'center'; g.fillText('NO HURRY', 0, 11, 222); g.restore(); g.strokeStyle = 'rgba(112,64,20,.34)'; g.lineWidth = 9; g.beginPath(); g.arc(150, 640, 74, .4, 5.9); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(152, 642, 67, 0, 6.3); g.stroke(); g.fillStyle = 'rgba(44,58,82,.85)'; g.textAlign = 'left'; g.font = `500 19px ${HAND}`; g.fillText('found in the teapot. put it back. T.B.', 40, h - 22);
  for (const [a, b, c, d] of [[w / 2, 0, w / 2, h], [0, h / 3, w, h / 3 + 4], [0, h * 2 / 3, w, h * 2 / 3 - 3]]) { g.strokeStyle = 'rgba(100,66,30,.34)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.strokeStyle = 'rgba(255,250,232,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a + 2.5, b + 2.5); g.lineTo(c + 2.5, d + 2.5); g.stroke(); } };
export const showSlip = (W, o = {}) => { const it = W.take('evslip', { sec: 11, text: 'No hurry.', ...o }); if (it?.ctx) { slip(it.ctx); it.tex.needsUpdate = true; } return it; };

const WHERE7 = { rafi: [-.30, .74], dot: [-.30, -.80], emrys: [.30, -.72], agathe: [-.30, .16], minnow: [.30, .84], theo: [.30, -.02], halldora: [.02, -1.10] };
/* everybody where they are when one arrives for the first time, before one has quite arrived */
const stage = (E, again) => { const X = E.x; if (!X) return; X.place('Amankwah', PLACES.stove); X.place('Blount', PLACES.theo); X.place('Stein', PLACES.halldora); X.place('Quade', PLACES.minnow); X.place('Roux', PLACES.rocker); X.place('Penhallow', PLACES.asleep); void again; };

export default {
  id: 'tea', rooms: ['evhome'], goal: ['Have a cup of tea', 'The kitchen of the Eventually'], listed: 'A cup of tea', when: E => !E.did('tea'),
  *run(X, E) {
    const W = X.W, R = W.rooms.evhome, K = R.K, here = () => E.at === 'home', say = X.say, all = function* (l, gap = .15) { for (const [n, t] of l) { if (!here()) yield* X.until(here, 240); yield say(n, t); yield gap; } }, until = X.until, again = E.n > 0, me = V(), at = (x, y, z) => () => W.toW(R, x, y, z), looks = (p, s = 1.6) => { if (!W.modal && W.room === R && !W.peering?.()) W.lookAt(p, s); }, sitting = () => W.sit?.R === R && !!K.sat, question = function* (who, sub, items) { /* it opens by itself only for somebody who is sitting down */ if (sitting()) return yield* X.pick(who, sub, items); const i = yield* X.ask({ label: 'Say something', title: X.q(who)?.name || '', sub, items: items.map((t, j) => [j, t]), sec: 24, or: 0 }); return i ?? 0; }, face = (n, p, s) => X.look(n, p, s);
    if (!K) return 'left'; void me; K.part = () => true; const tidy = () => { K.part = K.onSit = K.onCatch = K.onBoots = null; K.free = 0; }; X.undo(tidy);
    try {
      yield* until(() => here() && !W.beaming?.(), 90); yield* until(() => !E.gang?.greeting, 120); /* whoever came on foot is still on the mat (gang-first.js) */ K.lay('tea'); yield .9;
      /* ---- shoes ---- */
      if (K.shoes && W.slippers) { /* somebody has come over in slippers, from the shelf behind our side door */ for (const [n, t] of again ? T.slippers.again : T.slippers.first) yield say(n, t); K.boots(false); R.h.mine.visible = false; yield .6; }
      else if (K.shoes) { let on = 0; K.onBoots = v => { on = !v; }; K.onBoots.told = 1; yield say('Amankwah', again ? X.W && T.again.shoes[0] : T.shoes); X.goal(...T.goal.shoes); looks(at(BOOTS.x, .35, BOOTS.z(GAP)), 1.5); void on;
        if (!(yield* until(() => !K.shoes, 24))) { if (again) yield say('Amankwah', T.again.shoes[1]); else { yield say('Amankwah', T.shoes2[0]); if (!(yield* until(() => !K.shoes, 7))) yield say('Quade', T.shoes2[1]); } if (!(yield* until(() => !K.shoes, 26))) { yield say('Amankwah', T.shoes3); K.boots(false); X.sfx('thud', .14, { p: 1.5 }); } } X.goal(null); yield .8; }
      if (again) { yield* friends(); return; }
      yield* all(T.feet); X.turn('Amankwah');
      /* ---- the eighth mug ---- */
      const hook = [HOOKS.x + .10, 1.62, HOOKS.z(7)]; X.also(function* () { yield* X.walk('Amankwah', PLACES.hooks, 14); }); yield say(...T.mug[0]); looks(at(...hook), 1.3); yield* all(T.mug.slice(1)); X.goal(...T.goal.mug);
      let mug = 0; const take = () => { if (mug) return; mug = 1; K.hang(7, false); K.off(7); K.mug = 'hand'; X.carry('evmug', { from: W.toW(R, hook[0], hook[1], hook[2]), show: (g, it) => { if (it.wet) it.wet.visible = K.full !== 0; } }); X.sfx('clink', .25); }; K.full = 0;
      const use = X.use(R, { at: hook, r: 1.75, pri: 1.4, touch: 0, verb: 'Take', label: 'Take the eighth mug', when: () => !mug, act: take });
      if (!(yield* until(() => mug, 26))) { yield say('Amankwah', T.mug2); if (!(yield* until(() => mug, 22))) { yield say('Amankwah', T.mug3); mug = 1; K.off(7); K.mug = 'table'; } } use.stop(); X.goal(null); yield .5;
      /* tea is something that is done to one */ K.up.pot = 1; X.sfx('pour', .34); face('Amankwah', () => W.cam.position, 6); yield say('Amankwah', T.pour); K.full = 1; { const it = X.item(); if (it?.wet) it.wet.visible = true; } K.up.pot = 0; yield .3;
      /* ---- on whose chair ---- */
      yield say('Amankwah', T.sit); X.goal(...T.goal.sit); X.send('Amankwah', PLACES.end); K.onSit = () => { set7(); }; const set7 = () => { if (!K.sat) return; X.lay(); K.mug = 'table'; K.set(7, ...(WHERE7[K.sat] || PLACE[7])); X.sfx('clink', .22, { p: .8 }); };
      if (K.mug === 'table') K.set(7, ...PLACE[7]); if (!(yield* until(sitting, 30))) { yield say('Amankwah', T.sit2); yield* until(sitting, 26); } X.goal(null); const whose = K.sat; if (sitting() && K.mug !== 'table') set7(); yield .7;
      if (T.chair[whose]) yield* all(T.chair[whose]); else yield .5;
      /* ---- hands ---- */
      K.onCatch = n => n > 1 || cup > 0 ? undefined : false; let cup = 0; K.nudge(2, [.05, -TABLE.l / 2 + .045], 5.5); yield say(...T.cups[0]); yield* until(() => K.reaching('Stein'), 7); yield say(...T.cups[1]); cup = 1; yield say(...T.cups[2]);
      { const a = yield* question('Quade', 'The others have stopped listening, so as to hear better.', T.lift.map(l => l[0])); yield* all(T.lift[a][1]); }
      yield .4; yield* all(T.walk); yield* until(() => !W.modal, 20);
      /* ---- what they have come about ---- */
      X.goal(null); if (X.dist('Amankwah') > .5) yield* X.walk('Amankwah', PLACES.end, 10); yield say(...T.slip[0]); const pl = plate(W, R, X); yield* pl.down(); for (const n of ['Blount', 'Stein', 'Quade', 'Roux']) face(n, pl.at, 7); looks(pl.at, 1.4); yield say(...T.slip[1]); yield say(...T.slip[2]); X.goal(...T.goal.slip);
      let read = 0; const give = () => { if (read) return; read = 1; pl.paper.visible = false; showSlip(W, { from: pl.at() }); X.sfx('page', .4); }; const u2 = X.use(R, { pos: pl.at, r: 3.6, hi: 2.4, sit: 1, pri: 3, touch: 0, verb: 'Take', label: 'Take the piece of paper', when: () => !read, act: give }); if (!(yield* until(() => read, 22))) give(); u2.stop(); X.goal(null); yield 5.2; yield* until(() => !W.held?.() || W.held().name !== 'evslip', 9); yield .3;
      yield* all(T.read); { const a = yield* question('Amankwah', T.q, T.a.map(l => l[0])); yield* all(T.a[a][1]); } yield .5; yield* all(T.count); yield .3; yield* all(T.where); pl.away();
      yield say('Amankwah', T.go); yield* all(T.goMug); K.lent = 1; E.st.tea = { at: whose || '', n: 1 };
    } finally { tidy(); X.goal(null); for (const n of ['Amankwah', 'Blount', 'Stein', 'Quade', 'Roux', 'Penhallow']) X.home(n); }

    /* ---- the second time, and all the others ---- */
    function* friends() {
      const A = T.again; K.socks(1); yield say(...A.socks[0]); looks(at(1.4, 2.0, -8.0), 1.6); yield 1.2; yield say(...A.socks[1]); K.socks(0); K.mem.socks = 1; K.keep(); yield say(...A.socks[2]); K.hang(7, true); let mug = 0; const hook = [HOOKS.x + .10, 1.62, HOOKS.z(7)]; yield say('Amankwah', A.mug); X.goal(...T.goal.mug); K.full = 1; const u = X.use(R, { at: hook, r: 1.75, pri: 1.4, touch: 0, verb: 'Take', label: 'Take your mug', when: () => !mug, act: () => { mug = 1; K.off(7); K.mug = 'hand'; X.carry('evmug', { from: W.toW(R, ...hook) }); X.sfx('pour', .3); } });
      yield* until(() => mug, 30); u.stop(); X.goal(...T.goal.sit); yield say('Amankwah', A.sit); K.onSit = () => { if (K.mug === 'hand') { X.lay(); K.mug = 'table'; } if (K.mug === 'table' || !mug) { K.mug = 'table'; K.set(7, ...(WHERE7[K.sat] || PLACE[7])); } }; yield* until(sitting, 34); X.goal(null); yield .6; yield* all(A.talk[(E.n - 1) % A.talk.length]); yield .4; yield* all(A.here); }
  },
  now(E) { const K = E.x?.W.rooms.evhome?.K; if (K && K.laid !== 'tea') K.lay('tea'); },
  says(q, E) { const K = E.x?.W.rooms.evhome?.K; if (q.asleep && q.nick === 'Penhallow') return K?.sleepSays?.() || null; const l = SAYS[q.nick]; if (!l || E.did('chair')) return null; const s = E.told ??= {}, k = q.nick + (E.did('tea') ? 1 : 0); if (s[k]) return null; s[k] = 1; return l[E.did('tea') ? 1 : 0]; },
  /* what goes on all the time she is there */
  install(W, E) {
    E.dusk = 0; { const n = E.out.night; E.out.night = (k, sec) => { E.dusk = k; W.rooms.evhome?.K?.night(k, sec ?? 0); return n?.call(E.out, k, sec); }; const g = E.out.gone; E.out.gone = (...a) => { if (E.dusk) { E.dusk = 0; W.rooms.evhome?.K?.night(0, 0); } return g.apply(E.out, a); }; }
    const R = W.rooms.evhome, soft = p => R.K && !R.K.shoes ? 'soft' : null; for (const id of ROOMS) { const Q = W.rooms[id]; if (!Q) continue; const own = Q.surface; if (id !== 'evhome') Q.surface = p => own?.(p) || soft(p); }
    /* nobody goes home in their socks, and a mug knows where it lives */ const b = W.beamed; W.beamed = id => { b?.(id); const K = R?.K; if (!K || ROOMS.includes(id)) return; if (!K.shoes) K.boots(true); if (K.mug !== 'hook') { K.mug = 'hook'; K.lent = 0; E.x?.lay?.(1); K.hang(7, true); } };
    let set = 0; E.stage = () => { if (set || !R || R.stub || !E.x) return; set = 1; if (!E.did('tea') && !E.did('supper')) stage(E); } /* somebody is about to open the door to them */; W.updates.push((t, dt) => { if (!R || R.stub || !R.K) { set = 0; return; } if (!E.phase) set = 0; if (W.room === R && !set && E.phase === 'here' && E.x) { set = 1; if (!E.did('tea') && !E.did('supper')) stage(E); } if (W.room !== R && !W.room?.aside) set = 0; if (!W.show.has('evhome') && !E.phase && !R.sun?.on) return; try { R.K.tick(dt, t); if (W.show.has('evhome')) R.K.frame(t, dt); R.sun?.tick(t); } catch (e) { if (!R.K.bad) { R.K.bad = 1; console.warn('ev cups', e); } } });
  },
  stop(E) { E.told = null; },
};
/* the plate that decides, with a piece of paper on it: it is put down where everybody can hear it */
const plate = (W, R, X) => { const h = R.h.plate, K = R.K, p = [TABLE.x + .02, TABLE.h + .001, TABLE.z + TABLE.l / 2 - .26], from = h.position.clone(), q = h.rotation.clone(), paper = K.slipOn(), at = () => W.toW(R, p[0], p[1] + .03, p[2]); let t = 0, on = 0; paper.visible = false; h.parent.add(paper); const put = y => { h.position.set(p[0], p[1] + y, p[2]); paper.position.set(p[0], p[1] + y + .0135, p[2]); }; X.undo(() => { h.position.copy(from); h.rotation.copy(q); paper.visible = false; }); void on; return { paper, at, *down() { paper.visible = true; K.plateBusy = 1; const q0 = X.q('Amankwah'); if (q0) K.reach2(q0, () => [p[0], p[1] + .06 + y0, p[2] + .13], 1.9); let y0 = .34; while (t < .75) { t += yield 0; const s = t < .45 ? 0 : (t - .45) / .3; y0 = .34 * (1 - Math.min(1, s * s)); put(y0); } put(0); X.sfx('thud', .4, { p: 1.9 }); X.sfx('clink', .55, { p: .62 }); K.shake(.25); yield .5; }, away() { h.position.copy(from); K.plateBusy = 0; paper.visible = false; } }; };
void PI; void CUPS;
export { FINDS };
