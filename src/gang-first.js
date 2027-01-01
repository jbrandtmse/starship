// The first time that anybody walks across. Somebody is stuck in the middle of it, and there is a door at the end at which nobody has ever knocked. One of the parts of the freighter's day (ev-parts.js); the words are FIRST in gang-words.js.
// It ends on the mat. After that there is tea (ev-home.js), which waits for it (G.greeting). Whoever turns round in the middle has done no harm: it begins again when they come back.
import { V, PI } from './kit.js';
import { FIRST as T, BELL } from './gang-words.js';
import { LEN, GAP, floorY } from './gang-place.js';
import { SIDE } from './lo-sea-door.js';
import { PLACES } from './rooms/evhome.js';
const len = t => 1.5 + String(t).length * .050;
export default {
  id: 'foot', rooms: ['evgang', 'evhome'], when: E => !!E.gang?.open && E.at === 'gang' && !E.kept.foot && !E.n && !E.kept.st?.been,
  *run(X, E) {
    const W = X.W, G = E.gang, F = G.folk, R = W.rooms.evgang, H = W.rooms.evhome, say = X.say, until = X.until, q = X.q('Quade'), D = () => H.K?.side, there = () => W.room === R || W.room === H, p = V(); if (!q || !F) return 'left';
    G.greeting = G.knocking = true; const stop = { seg: [[SIDE.x - .36, SIDE.z0 - .2], [SIDE.x - .36, SIDE.z1 + .2]], r: .04, y0: 0, y1: 2 }, bar = () => { const i = H.solids?.indexOf(stop); if (i >= 0) H.solids.splice(i, 1); }; try {
    /* ---- somebody in the middle ---- */
    if (!(yield* until(() => q.worn, 30))) return 'left'; X.place('Quade', { room: 'evgang', at: [.3, -GAP[0] - 1.35], up: floorY(GAP[0] + 1.35), face: PI, pose: 'stand' }); F.hang(q, { d: GAP[0] + 1.35, x: .34, y: .30, yaw: -PI / 2 - .5 });
    if (!(yield* until(() => G.d > 9.6 || !there(), 90)) || !there()) return 'left'; yield say('Quade', T.hello); yield .5; yield say('Quade', T.mind);
    if (!(yield* until(() => G.d > GAP[0] - 3.4 || !there(), 120)) || !there()) return 'left'; X.turn('Quade'); let pushed = 0; X.goal(...T.goal);
    const at = () => p.set(q.x, q.y + 1.15, q.z), give = () => { if (pushed) return; pushed = 1; q.heed = 0; W.touch(at, 'press', { sec: .25, soft: 1 }); X.sfx('gangpat', .5); F.push(q, 1.25, () => { }); /* and whoever pushes is pushed */ if (G.adrift) { G.body.v.x -= .55; } };
    const use = X.use(R, { pos: at, r: 2.3, hi: 3.4, pri: 3.5, touch: 0, verb: 'Push', label: T.push, when: () => !pushed && F.on(q) && G.d !== null && (G.adrift || G.d > GAP[0] - 1.1), act: give });
    X.also(function* () { for (const t of T.stuck) { if (pushed || !there()) return; yield say('Quade', t); yield .9; } }); const past = () => G.d !== null && G.d > GAP[1] + .2 && !G.adrift || W.room === H;
    yield* until(() => pushed || past() || !there(), 75); use.stop(); X.goal(null); if (!there()) return 'left';
    if (pushed) yield say('Quade', T.pushed); else { X.also(function* () { yield say('Quade', T.alone); }); F.push(q, 1.05); } yield* until(() => !F.on(q), 9); yield .2; yield say('Quade', T.feet); X.turn('Quade'); yield say('Quade', T.run[0]);
    /* ---- she runs ahead ---- */
    let in_ = 0; q.heed = 0; F.walk(q, { from: Math.max(GAP[1] + .3, F.where.get(q) ?? 0), to: LEN + 1.95, v: 4.0, hurry: 1, then: () => { in_ = 1; } }); yield .5; yield say('Quade', T.run[1]); X.goal(...T.knock);
    yield* until(() => in_ || !there(), 24); if (!in_) F.off(q); if (H.stub) yield* until(() => !H.stub, 20); E.stage?.(); X.place('Quade', PLACES.minnow); if (!there()) return 'left'; X.place('Blount', { room: 'evhome', at: [SIDE.x + .62, SIDE.zc + .02], face: -PI / 2, pose: 'stand' });
    /* ---- and one knocks ---- */
    let how = 0; const near = () => G.d !== null && G.d > LEN - 1.9, door = (o, k) => X.use(R, { at: [0, floorY(LEN) + o.y, -(LEN + .53)], r: 2.1, hi: 2.4, pri: 2, when: () => !how && near() && !D()?.h2, ...o, act: () => { how = k; if (k === 2) { W.take('slip', { text: 'Hello.', sec: 2.2 }); X.sfx('page', .35); W.say(null, T.posted); } else { X.sfx('knock', .7); X.soon(.62, () => X.sfx('knock', .6)); } } });
    const u1 = door({ y: 1.42, verb: 'Knock', label: T.door, touch: 'knock' }, 1), u2 = door({ y: .62, verb: 'Post', label: T.post, touch: 'press' }, 2); G.rung = () => { if (how || !near()) return false; how = 3; return true; }; /* or rings (gang-folk.js) */ const slipped = () => W.room === H /* they have come in on her heels */; yield* until(() => near() || slipped() || !there(), 240); if (!there()) return 'left'; yield* until(() => how || slipped() || !there(), 26); u1.stop(); u2.stop(); X.goal(null); if (!there()) return 'left';
    if (slipped()) { G.knocking = false; X.home('Blount'); yield .6; for (const [n, t] of T.slipped) yield say(n, t); E.kept.foot = 1; E.save(); return; }
    yield how === 2 ? 3.4 : 1.5; if (how === 2) W.found?.note?.('ev-post'); for (const [n, t] of how === 3 ? BELL.behind : how === 2 ? T.behindPost : how ? T.behind : T.slow) { W.say({ name: n, job: T.who, dept: 'crew' }, t); yield len(t); }
    D()?.top(1); yield .9; const b = X.q('Blount'); if (b && X.seen('Blount')) W.lookAt?.(() => b.headPos(p), 2); for (const [n, t] of T.open) { if (X.seen(n)) yield say(n, t); else { W.say({ name: n === 'Blount' ? 'Theo Blount' : 'Dot Amankwah', job: '', dept: 'crew' }, t); yield len(t); } }
    H.solids.push(stop); /* “stop” is meant: until they have wiped their feet they stand where they stand */ G.knocking = false; X.also(function* () { yield .7; yield* X.walk('Blount', PLACES.theo, 14); });
    /* ---- on the mat ---- */
    yield* until(() => W.room === H || W.room !== R && !there(), 90); if (W.room !== H) return 'left'; yield .2; let wiped = 0; const all = function* (l) { for (const [n, t] of l) { if (W.room !== H) return; if (n) X.turn(n); yield say(n, t); } }, mat = X.use(H, { pos: () => p.set(W.p.x - Math.sin(W.p.yaw) * .7, W.p.y + 1.35, W.p.z - Math.cos(W.p.yaw) * .7), r: 1.6, pri: 4, touch: 0, verb: 'Wipe', label: T.wipe, when: () => !wiped && told, act: () => { wiped = 1; for (const s of [0, .34, .9, 1.22]) X.soon(s, () => W.snd?.footstep?.('soft')); } }); let told = 0; yield* all(T.mat); told = 1;
    yield* until(() => wiped || W.room !== H, 15); mat.stop(); bar();  if (wiped) { yield .9; yield* all(T.wiped); W.found?.note?.('ev-mat'); } E.kept.foot = 1; E.save(); } finally { G.rung = null; bar(); G.knocking = G.greeting = false; X.goal(null); F.home(q, () => X.home('Quade')); if (!E.kept.foot) X.home('Blount'); }
  },
  says(q, E) { return q.nick === 'Quade' && E.gang?.folk?.at(q) !== null && !E.kept.foot ? T.stuck[1] : null; } };
