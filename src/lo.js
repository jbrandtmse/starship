// To Low Harbour: going along with the slow freighter when she delivers her chairs. It is a part of her visit (ev.js), with a list of parts of its own (lo-parts.js), and while it goes on E.away says where she is.
//   E.away           null | 'sea' under way | 'port' at the quay of Low Harbour
//   E.trip.can()     whether one could lie down in the eighth bunk now: the day alongside is over, or this is not the first time that she has come by
//   E.trip.embark()  the visitor is asleep, she casts off, and it is morning
//   E.trip.port()    she lies at the quay (lo-wheel.js says so when she does)
//   E.trip.fetch()   home, by a very long beam, from anywhere. Until it is all over one can go back to where one was: Chief Bram does it
//   E.trip.sleep(hour, fn)   a night goes by in the dark, until that hour; fn: whatever has to be put somewhere else meanwhile
//   E.trip.done()    the last part is over: from now on going home is going home for good
//   E.trip.day       1, 2, 3   E.trip.go(id)  for tests: everything before that part is done, and one stands where it begins
// ?harbour in the address: into the bunk, a few seconds in. ?harbour=port: at the quay.
import { sea } from './lo-sea.js';
import { lowfolk } from './lo-folk.js';
import { TRIP } from './lo-parts.js';
import { ABROAD, PLANK } from './lo-place.js';
import { BUNK, FETCH, GOAL } from './lo-words.js';
const one = l => l[Math.floor(Math.random() * l.length)], PI = Math.PI;
export function lowharbour(W, E, { X, save, kept }) {
  const C = W.clock, T = E.trip = { day: 0, over: false, parts: TRIP }, S = E.sea = sea(W, E), F = E.lowfolk = lowfolk(W, E), st = () => kept.st;
  T.there = () => !!W.room && (W.room.aside || W.room.abroad); T.can = () => E.phase === 'here' && !E.apart && !E.away && !!W.rooms.low && !!W.rooms.evhome && (E.did('lamp') || E.n > 0) && E.idle();
  const set = (a, d) => { E.away = a; if (d) T.day = d; if (st()) { st().away = a; st().day = T.day; } save(); };
  T.sail = d => { S.sail(); S.day(d); set('sea', d); };
  T.embark = () => { if (!T.can() && !E.away) return false; T.over = false; E.leave = false; W.fade(() => { E.out.lamp?.(null); T.sail(1); if (st()) st().until = Math.max(st().until, C.at + 40); C.set(7.2); try { W.warmHands?.(); } catch (e) { console.warn('lo', e); } W.life.settle(); E.folk.settle(); if (W.room?.id !== 'evhome') W.go('evhome', ...(W.rooms.evhome.arrive || [0, -1.3, 0])); W.skipped = W.t; }, 1.2); return true; };
  T.port = () => { S.port(); set('port', 3); E.make('low').catch(e => console.warn('lo', e)); F.settle(); };
  T.sleep = (hour, fn, d) => { if (d) T.day = d; W.fade(() => { fn?.(); if (d) { S.day(d); set(E.away, d); } C.set(hour); W.life.settle(); E.folk.settle(); W.skipped = W.t; }, 1.2); };
  T.fetch = () => { if (!E.away || W.beaming?.() || !T.there()) return false; W.say({ name: 'Chief Otis Bram', job: 'By a very long intercom', dept: 'engineering' }, one(FETCH.from)); if (!W.rooms.transporter || !W.beam) { W.fade(() => W.go(Object.keys(W.rooms).find(i => !W.rooms[i].world), 0, -1.3, 0)); return true; } return W.beam('transporter', 0, -4.5, PI); };
  T.back = () => { const id = E.away === 'port' ? 'low' : 'evhome', R = W.rooms[id], go = () => W.beam(id, ...(R.arrive || [0, -1.3, 0])); if (R.stub) { E.make(id).then(go); return true; } return go(); };
  T.done = () => { T.over = true; };
  T.ticket = () => { W.keep?.give?.('standing', { after: 1.5 }); }; /* Tamsin puts it into one's hand (lo-night.js) */
  T.home = () => { S.home(); E.away = null; T.day = 0; T.over = false; };
  /* a page that was closed on the way: she is where she was */
  T.resume = () => { const s = st(); if (!s?.away) return; if (s.away === 'port') T.port(); else T.sail(s.day || 1); T.day = s.day || 1; };
  T.goal = () => T.there() ? null : { go: GOAL.back[0], at: GOAL.back[1] };
  T.tick = (dt, t) => { if (!E.away) return; S.tick(t, dt); F.tick(dt, t); }; T.says = q => F.says(q);
  /* the way home that one can see, for whoever has no key B: on the mat, and where the plank comes ashore */
  const way = (id, at) => W.use(undefined, { pos: () => { const R = W.rooms[id], a = at || R.arrive || [0, -1.3]; return W.toW(R, a[0], 1.0, a[1]); }, r: 1.5, pri: -.35, touch: 0, label: FETCH.ask, verb: 'Go home', when: () => !!E.away && W.room?.id === id && !W.sit && !W.modal && !W.ride && !E.busy(), act: () => W.menu(FETCH.q[0], FETCH.q[1], [{ t: FETCH.q[2], act: T.fetch }, { t: FETCH.q[3], act: () => { } }]) }); way('evhome'); if (W.rooms.low) { way('low', [-1.3, PLANK.z]); way('lowhall'); }
  /* the bunk */
  T.fit = R => { if (R.id !== 'evhome') return; W.use(R, { at: [2.55, .85, -9.5], r: 1.7, pri: .35, touch: 0, label: BUNK.go, verb: 'Sleep', when: () => T.can() && !W.sit && !E.x?.has, act: () => W.menu(BUNK.title, BUNK.sub, [{ t: BUNK.yes[0], s: BUNK.yes[1], act: T.embark }, { t: BUNK.no, act: () => { const q = W.life.find('Amankwah'); if (q?.shown && W.show.has(q.roomId)) W.say(q, one(BUNK.nah)); } }]) }); };
  /* for tests: everything before it is done */
  T.go = id => { const i = TRIP.findIndex(p => p.id === id), a = i < 0 ? -1 : i; if (a < 0) return false; if (!E.phase) E.start({ now: 'here', st: { until: C.at + 60, been: 1, did: Object.fromEntries(E.parts.map(p => [p.id, 1])), d: {} } }); for (const p of TRIP.slice(0, a)) st().did[p.id] = 1; const port = a >= TRIP.findIndex(p => p.id === 'lo-land'); if (port) T.port(); else T.sail(Math.min(3, a + 1)); for (const p of TRIP.slice(0, a)) p.now?.(E); const r = port ? (TRIP[a].rooms.includes('lowhall') && TRIP[a].rooms[0] === 'lowhall' ? 'lowhall' : 'low') : 'evhome'; E.make(r).then(R => W.go(r, ...(R.arrive || [0, -1.3, 0]))); return true; };
  void X; void ABROAD; return T;
}
