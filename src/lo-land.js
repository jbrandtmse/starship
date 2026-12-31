// Ashore in Low Harbour: who is there, and what they are like. One of the parts of the way to Low Harbour (lo-parts.js; what a part is: ev-parts.js). Every word of it is in low-words.js (LAND).
// A whole quay of people, all standing, and nobody says anything, because it has not been settled who is to say it first. Then somebody does. One is shown to a rail; one hears what is going to happen this evening; and then one can go wherever one likes.
// The people are asked for by last name (lo-folk.js). Whoever is not there is left out, and nothing waits for them. The many who have no name (lo-crowd.js) are told where to stand by CROWD.
import { LAND, FINDS_ } from './low-words.js';
import { PLACES } from './low-plan.js';
import { PLANK } from './lo-place.js';
import { front } from './work-script.js';
import { many } from './lo-many.js';
const WHO = { A: 'Holme', I: 'Brandt', T: 'Oyelowo', C: 'Achebe', D: 'Lunt', F: 'Fenwick-Osei', N: 'Okoro', L: 'Vaughn' }, one = l => l[Math.floor(Math.random() * l.length)], at = (id, o) => ({ room: 'low', ...PLACES[id], ...o });
/* where the many stand, for each part of the evening: names in PLACES. The front of the quay is kept free: that is where one walks */
export const CROWD = { land: Object.keys(PLACES).filter(i => /^(quay|q1|q2|t1|t2)\./.test(i)), chain: Object.keys(PLACES).filter(i => /^stair\./.test(i)), up: Object.keys(PLACES).filter(i => /^(square|s1|s2)\./.test(i)) };
/* who stands where, to begin with, and who has the place beside which one is put */
const START = { A: at('hello'), I: at('hello2'), D: at('meet.8'), C: at('hello3'), T: at('meet.3'), N: at('meet.6', {}), F: at('meet.10'), L: at('meet.1') }, RAIL = { A: at('ansgar'), I: at('ifeoma'), F: { room: 'low', at: [-2.3, -14.9], up: 0, face: Math.PI / 2, pose: 'stand' }, C: { room: 'low', at: [-2.1, -16.6], up: 0, face: 1.2, pose: 'stand' }, T: { room: 'low', at: [-2.2, -13.1], up: 0, face: 1.9, pose: 'stand' }, N: { room: 'low', at: [-3.3, -13.6], up: 0, face: 1.7, pose: 'stand' }, L: { room: 'low', at: [-3.2, -16.0], up: 0, face: 1.4, pose: 'stand' }, D: { room: 'low', at: [-3.5, -12.0], up: 0, face: 1.9, pose: 'stand' } };
export default {
  install: many, id: 'lo-land', rooms: ['low', 'evhome'], goal: LAND.goals.ashore, listed: 'Ashore', when: E => E.did('lo-wheel') && !E.did('lo-land'),
  *run(X, E) {
    const W = X.W, R = W.rooms.low, st = X.st, ashore = () => W.room === R, ready = n => { const q = X.q(WHO[n]); return !!q && q.roomId === 'low' && !q.hidden; }, until = X.until, eye = () => W.cam.position, V = W.THREE.Vector3, ship = () => W.toW(R, 2, 2.2, PLANK.z), show = (n, p, s) => { if (ready(n)) X.look(WHO[n], p, s); };
    /* one line after another. Nobody goes on talking to somebody who has walked away: they wait a little, and then they say it to one another */
    const near = () => ashore() && (st.at !== 'rail' || Math.hypot(W.p.x - R.frame.x + 1.5, W.p.z - R.frame.z + 15) < 13), all = function* (l, gap = .2) { let gone = false; /* whoever would have said it is not there: then nothing is made of it either */ for (const [n, t, s] of l) { if (!near()) yield* until(near, 14); if (n === '-') { if (gone) continue; if (ashore()) yield X.say(null, t, s); } else { gone = !ready(n); if (gone) continue; yield X.say(WHO[n], t, s); } yield gap; } };
    if (R.stub) yield* until(() => !W.rooms.low.stub, 60);
    const place = S => { for (const n in S) if (X.q(WHO[n])) X.place(WHO[n], S[n]); };
    X.undo(() => { R.hush = 0; R.quietly = 0; }); R.quietly = 1;
    if (!st.met) {
      R.hush = 1; place(START); X.goal(...LAND.goals.ashore); yield* until(ashore, 1e9); X.goal(null);
      /* they look: at the ship, at whoever has come out of her, at each other */
      for (const n in WHO) show(n, eye, 30); yield 2.2; if (ashore()) W.lookAt?.(() => W.toW(R, -2.6, 1.6, PLANK.z), 2.2); yield 1.4; X.sfx('locough', .22, { at: W.toW(R, -7, 1.5, -10) }); yield 1.6;
      yield* all(LAND.quiet, .5); show('A', () => X.q(WHO.I)?.headPos(new V()) || eye(), 3); show('I', () => X.q(WHO.A)?.headPos(new V()) || eye(), 3); yield* all([['-', LAND.breath, 5.2]]); yield 1.1; X.sfx('locough', .16, { at: W.toW(R, -5, 1.5, 6), p: 1.3 }); yield 1.5;
      yield* all(LAND.first); R.hush = 0; X.sfx('lohm', .5); yield .9; yield* all(LAND.then); yield .5; st.met = 1; yield* all(LAND.who, .35); yield .4;
    } else { place(RAIL); R.hush = 0; X.goal(...LAND.goals.ashore); yield* until(ashore, 1e9); X.goal(null); yield 1.2; yield* all([['A', one(LAND.back)]]); }
    /* ---- a rail ---- */
    /* the free rail wins over whoever stands near it, for as long as it is what one has been asked to; and one press takes one there */ { const P = PLACES.free, far = () => Math.hypot(W.p.x - R.frame.x - P.at[0], W.p.z - R.frame.z - P.at[1]), wanted = () => st.at === 'rail' && !st.railed && ashore() && !W.sit; X.use(R, { pos: front(W, 1.4), r: 2.4, hi: 4, pri: 2.2, touch: 0, label: LAND.go.lean, verb: LAND.go.verb, when: () => wanted() && far() < 1.7, act: () => R.lean('free') }); X.use(R, { pos: front(W, 1.4), r: 2.4, hi: 4, pri: 1.1, touch: 0, label: LAND.go.there, verb: LAND.go.walk, when: () => wanted() && far() >= 1.7 && !W.fading?.(), act: () => W.fade(() => { W.go('low', P.at[0] - .05, P.at[1], -Math.PI / 2); W.p.y = R.frame.y; R.lean('free'); }, .4) }); }
    if (!st.railed) {
      yield* all(LAND.rail, .25); st.at = 'rail'; for (const n in RAIL) if (ready(n)) X.send(WHO[n], RAIL[n]); X.goal(...LAND.goals.rail); const free = () => W.toW(R, PLACES.free.at[0] + .4, 1.17, PLACES.free.at[1]); if (ashore()) W.lookAt?.(free, 2.4);
      const leant = () => W.lean?.on?.id === 'free'; if (!(yield* until(leant, 26))) { yield* all([['A', LAND.wait[0]]]); if (!(yield* until(leant, 26))) yield* all([['F', LAND.wait[1]]]); yield* until(leant, 20); } X.goal(null); st.railed = 1;
      if (leant()) { X.sfx('lorail', .2); yield 2.6; yield* all(LAND.lean, .4); } else yield* all(LAND.alone); yield 1.6; }
    /* ---- and this evening ---- */
    if (!st.told) { for (const n of ['A', 'I', 'C', 'T']) show(n, ship, 9); yield* all(LAND.tonight, .55); st.told = 1; yield 1.2; }
    /* and now everybody goes to wherever they usually are at this hour, and leans there in their own way */ for (const n in WHO) if (X.q(WHO[n])) X.home(WHO[n]);
    yield* all(LAND.free); R.quietly = 0; X.goal(...LAND.goals.free); yield 5; X.goal(null);
  },
  /* whoever comes back after it finds them where they lean: that is their own affair (lo-folk.js) */
  now() { },
};
export const FINDS = FINDS_;
