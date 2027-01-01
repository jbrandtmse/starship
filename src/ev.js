// The slow freighter comes by. The small ship that blinked back on the night watch lies alongside for a day: seven people, one kitchen, nine thousand chairs and nobody to sit on them. She is called the Eventually, and she has a delivery.
//   W.ev.on             between the first light and the last wave: nothing goes wrong by itself, nobody has a birthday, and the gravity stays on
//   W.ev.phase          null | 'hail' she has been seen and is on her way over, slowly | 'here' she is alongside | 'going' she has left, and for hours one can still see her
//   W.ev.away           null, or she is on her way to Low Harbour, or there, and the visitor with her (lo.js): then the parts of that are what goes on, and nothing of ours is outside her windows
//   W.ev.apart          our own ship has been moved and she has not: she is on her way after us (still 'here'). Nobody can beam across meanwhile
//   W.ev.gang           the way over on foot (gang.js)
//   W.ev.start({ now }) begin, whatever the hour. now: 'here' she is alongside already
//   W.ev.stop()         all of it away at once, and everybody where they would be
//   W.ev.kept           what is remembered between visits (W.store, 'visit'): { n: how many there have been, next: not before, in ship's hours, st: the one that is on, chair: 1 it stands in the Core }
//   W.ev.offer()        a line for 'Give an order' on ordinary days (rooms/bridge.js)
// ?freighter in the address: she is seen half a minute in. ?freighter=here: she is alongside. ?gangway: that, and one stands at the side door.
//
// The day is a handful of parts, one file each (PARTS): what each has to say about itself, and what it gets, is in the head of ev-parts.js. The day itself is one script (work-script.js), and every part runs in it for as long as it lasts.
// Never compulsory: whoever says no, stays at home, walks out in the middle, takes the map or closes the page has done no harm. They are in no hurry. It is painted on the side.
import { QS, LITE } from './device.js';
import { script, front } from './work-script.js';
import { DOORS, ROOMS } from './ev-place.js';
import { NAMES, folk } from './ev-folk.js';
import { outside } from './ev-out.js';
import { gangway } from './gang.js';
import { OUT } from './gang-words.js';
import { HAIL, GOAL, HOME, BEAM, FOLD, BYE, NOTES, ASKED, MAP } from './ev-words.js';
import { PARTS } from './ev-parts.js';
import { TRIP } from './lo-parts.js';
import { ABROAD } from './lo-place.js';
import { lowharbour } from './lo.js';
import { FETCH, HOMECOMING, MAP as FAR, GOAL as LOGOAL } from './lo-words.js';
const BUNKGOAL = LOGOAL.stay;
import { V } from './kit.js';
const DBG = QS.has('debug'), PI = Math.PI, SLOW = 16 /* ship's hours after which they go by themselves */, one = l => l[Math.floor(Math.random() * l.length)];

export function visit(W) {
  const L = W.life, C = W.clock, E = W.ev = { on: false, phase: null, apart: false, away: null, n: 0, limp: 1, start: () => false, stop() { }, wanted: () => null, lines: () => null, offer: () => null, fit() { }, did: () => false, says: () => null, block: () => null, busy: () => false };
  const home = W.rooms.evhome; if (!home || !L || !W.diary) return E;
  const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, num = (v, d = 0) => Number.isFinite(v) && v >= 0 && v < 1e7 ? v : d;
  const read = E.read = v => { const o = obj(v), s = o.st && obj(o.st); return { n: Math.floor(num(o.n)), next: num(o.next), chair: o.chair ? 1 : 0, foot: o.foot ? 1 : 0 /* somebody has walked across, and knocked */, patch: Math.min(4, Math.floor(num(o.patch))) /* and which bit of the gangway is theirs (gang-mend.js) */, low: Math.floor(num(o.low)) /* how often the visitor has been along to Low Harbour, to the end of it */, core: { said: Array.isArray(obj(o.core).said) ? o.core.said.filter(i => Number.isInteger(i) && i >= 0 && i < 40).slice(0, 40) : [] }, st: s && Number.isFinite(s.until) ? { until: s.until, more: Math.min(num(s.more), 200) /* and so many hours longer, because somebody has been busy with them */, been: s.been ? 1 : 0, away: ['sea', 'port'].includes(s.away) ? s.away : null, day: Math.min(3, Math.floor(num(s.day))), did: Object.fromEntries([...PARTS, ...TRIP].filter(p => obj(s.did)[p.id]).map(p => [p.id, 1])), d: JSON.stringify(obj(s.d)).length < 9000 ? obj(s.d) : {} } : null }; }, kept = E.kept = read(W.store.get('visit')), save = E.save = () => W.store.set('visit', kept);
  const crew = E.crew = ROOMS.flatMap(id => W.rooms[id]?.people || []), by = E.by = {}; for (const k in NAMES) by[k] = crew.find(q => q.nick === NAMES[k]); for (const q of crew) q.hidden = true;
  let gang = E.gang = { tick() { }, run() { }, take() { }, here() { }, gone() { } } /* the way over on foot */; const out = E.out = outside(W, E), them = E.folk = folk(W, E), aside = () => !!(W.room?.aside || W.room?.abroad), list = () => E.away ? TRIP : PARTS, aboard = () => !!W.room && !W.room.world && !W.room.outdoors && W.room.id !== 'eva' && !W.flight?.on && !W.dive?.on;
  E.did = id => !!kept.st?.did[id]; E.done = id => { if (!kept.st || kept.st.did[id]) return; kept.st.did[id] = 1; kept.st.more = Math.max(kept.st.more || 0, C.at + 12 - kept.st.until); delete goals[id]; delete lists[id]; save(); };
  Object.defineProperties(E, { n: { get: () => kept.n }, st: { get: () => kept.st?.d || {} }, at: { get: () => W.room?.aside ? W.room.id.slice(2) : W.room?.abroad ? W.room.id : null }, x: { get: () => X }, goals: { get: () => goals }, parts: { value: PARTS } });

  /* ---- what the visitor could do next: each part says it for itself, and whoever's room one is in comes first ---- */
  let goals = {}, lists = {}, X = null, own = null; const live = new Set();
  const reach = p => !p.rooms || p.rooms.includes(W.room?.id), first = () => list().find(p => live.has(p.id) && goals[p.id] && reach(p)) || list().find(p => live.has(p.id) && goals[p.id]) || null;
  E.wanted = () => { if (!E.on || E.phase === 'going') return null; if (E.away && !E.trip.there()) return E.trip.goal(); const p = first(); if (p) return goals[p.id]; if (own) return own; if (E.phase !== 'here' || E.apart || list().some(p => live.has(p.id) && reach(p)) /* it is being seen to, and there is nothing to say about it */) return null; const n = list().find(p => p.goal && !E.did(p.id) && p.when(E)); return !kept.st?.been ? { go: GOAL.over[0], at: gang.open ? GOAL.foot : GOAL.over[1] } : n ? { go: n.goal[0], at: n.goal[1] } : aside() ? E.leave && E.trip.can() ? { go: BUNKGOAL[0], at: BUNKGOAL[1] } : null : { go: GOAL.back[0], at: gang.open ? GOAL.backfoot : GOAL.back[1] }; };
  E.busy = () => E.on && (gang.state === 'running' || gang.state === 'taking') || E.on && list().some(p => live.has(p.id) && reach(p)); /* something is going on where the visitor is: the story keeps its reminder to itself */
  E.idle = () => !live.size; E.lines = () => { if (!E.on || E.phase !== 'here' || E.apart || !kept.st?.been) return null; const p = first(); if (p) return lists[p.id] || null; if (E.away && !E.trip.there()) return null; const l = list().filter(p => p.goal && p.listed && p.when(E) || p.listed && E.did(p.id) && innerWidth > 760 /* a small screen has better things to show than what has been done */); return l.length > 1 ? l.map(p => [p.listed, E.did(p.id)]) : null; };

  /* ---- her rooms: made when somebody is about to go there, the next one while one looks about in the first ---- */
  const making = {}; E.make = id => { const R = W.rooms[id]; if (!R) return Promise.reject(new Error('no ' + id)); if (!R.stub) return Promise.resolve(R); return making[id] ??= W.unfold(id).finally(() => { delete making[id]; }); };
  let ahead = 0; const next = dt => { if (E.phase !== 'here' || E.apart || E.away === 'port') return; const r = W.room?.id, foot = gang.open && (r === 'side' || r === 'evgang' || r === 'cor1' && Math.hypot(W.p.x - W.rooms.side.frame.x, W.p.z - W.rooms.side.frame.z) < 9), G_ = W.rooms.evgang; if (foot && (G_.stub || home.stub)) { if ((ahead += dt) > .2 && !Object.keys(making).length) { ahead = 0; E.make(G_.stub ? 'evgang' : 'evhome').catch(e => console.warn('ev', e)); } } else if (r === 'transporter' && home.stub || aside() && r !== 'evgang') { if ((ahead += dt) < (aside() ? 4 : .4) || Object.keys(making).length) return; const id = !aside() ? 'evhome' : r === 'evengine' ? null : ROOMS.find(i => W.rooms[i]?.stub) || (r === 'evhome' && gang.open && G_?.stub ? 'evgang' : null); if (id) { ahead = 0; E.make(id).catch(e => console.warn('ev', e)); } } else ahead = 0; };
  /* which neighbour can be seen: only from close to the way through, where the curtain or the hatch is */
  for (const id of ROOMS) if (W.rooms[id]) W.rooms[id].joins = []; const joins = () => { const R = W.room; if (!R?.aside) return; R.joins.length = 0; for (const [a, b, x] of DOORS) { const fore = a === R.id, Z = W.rooms[fore ? b : fore || b === R.id ? a : '']; if (!Z || Z.stub) continue; const f = R.frame, z = fore ? f.z : Z.frame.z; if (Math.hypot(W.p.x - f.x - x, W.p.z - z) < (R.ajar ?? 3.4)) R.joins.push(Z.id); } };

  /* ---- there and back ---- */
  E.can = () => E.phase === 'here' && !E.apart; E.over = () => { if (!E.can() || W.beaming?.()) return false; if (E.away) return E.trip.back(); const go = () => W.beam('evhome', ...(home.arrive || [0, -1.3, 0])); if (home.stub) { E.make('evhome').then(go); return true; } return go(); };
  E.home = () => { if (!aside() || W.beaming?.()) return false; if (E.away) return E.trip.fetch(); if (!W.rooms.transporter || !W.beam) { W.fade(() => W.go(W.rooms.transporter ? 'transporter' : Object.keys(W.rooms).find(i => !W.rooms[i].world), 0, -4.5, PI)); return true; } return W.beam('transporter', 0, -4.5, PI); };
  E.fit = R => { E.trip?.fit(R); if (R.id !== 'evhome') return; const [x, z] = R.arrive || [0, -1.3]; W.use(R, { at: [x, 1.0, z], pos: () => W.toW(R, x, 1.0, z), r: 1.3, pri: .3, touch: 0, label: HOME.label, verb: 'Beam', when: () => !E.away && !W.sit && W.t - came > 6, act: E.home }); };
  let came = -99; { const k = W.onKey; W.onKey = c => { if (c === 'KeyB' && aside() && !W.modal && !W.ride) { E.home(); return; } k?.(c); }; const b = W.beamed; W.beamed = id => { b?.(id); if (id === 'evhome') { came = W.t; if (kept.st && !kept.st.been) { kept.st.been = 1; save(); } } }; }
  E.block = () => E.phase === 'here' && E.apart ? one(BEAM.apart) : E.phase === 'hail' ? one(BEAM.soon) : null; /* why not, if somebody asks at the transporter desk */
  E.line = () => E.away ? one(FETCH.back) : kept.st?.been ? one(BEAM.again) : BEAM.first;

  /* a line of its own on the ship's map, for as long as she is there: whoever has been across once knows the way */
  E.onMap = p => { if (E.phase !== 'here' || E.apart) return; const ids = E.away ? E.away === 'port' ? ['evhome', 'low', ...(E.did('lo-chain') ? ['lowhall'] : [])] : ['evhome'] : ROOMS, names = E.away ? FAR : MAP; const e = document.createElement('div'), l = document.createElement('span'), q = document.createElement('div'); e.className = 'deck'; q.className = 'rooms'; l.textContent = names.row; const add = (t, id, act) => { const b = document.createElement('button'); b.textContent = t; if (W.room?.id === id) b.classList.add('here'); if (id === 'evhome' && !aside() && !W.work?.on && E.wanted()) { const g = first(); if (!g || g.rooms?.some(r => ROOMS.includes(r))) b.classList.add('next'); } b.onclick = () => { W.closePanel(); act(); }; q.append(b); }; if (kept.st?.been) for (const id of ids) add(names[id], id, () => E.make(id).then(R => W.fade(() => W.go(id, ...(R.arrive || [0, -1.3, 0]))))); else { if (gang.open) add(MAP.foot, 'side', () => W.fade(() => W.go('side', ...(W.rooms.side.arrive || [0, -1.3, 0])))); add(MAP.first, 'evhome', () => W.fade(() => W.go('transporter', ...(W.rooms.transporter?.arrive || [0, -1.3, 0])))); } e.append(l, q); p.querySelector('.deck')?.before(e); };

  /* ---- if our own ship is moved, she stays where she was, and comes after us ---- */
  { const f = W.folded; W.folded = () => { f?.(); if (!E.phase || E.away) return; if (E.phase === 'going') { out.gone(); return finish(); } out.gone(); gang.gone(); E.apart = true; follow = 0; }; } let follow = 0;
  const after = dt => { if (!E.apart || E.phase === null) return; const f0 = follow; follow += dt; if (f0 < 20 && follow >= 20) call(one(FOLD.left)); if (f0 < 75 && follow >= 75) { out.come(120); } if (follow > 80 && out.there) { E.apart = false; if (E.phase === 'here') { gang.run(26); call(one(FOLD.moved)); W.sfx('hail', .13, { p: 1.2 }); } } };
  E.warn = () => E.phase === 'here' && !E.apart && !E.away ? FOLD.warn : null; /* what the captain says before she has it done */

  const call = (t, who = by.dot) => { if (!aboard() || !t) return 0; W.sfx('hail', .13, { p: 1.2 }); W.say({ name: who?.name || 'The Eventually', job: 'By radio', dept: 'crew' }, t); return t.length * .055 + 2.6; }; E.call = call;

  /* ---- the day ---- */
  const phase = p => { E.phase = p; E.on = p === 'hail' || p === 'here'; W.diary.set('visit', E.on); for (const q of crew) if (!E.on) q.hidden = true; if (!p) C.rate = 1; };
  const facade = p => { const x = Object.create(X); x.goal = (go, at) => { if (go) goals[p.id] = { go, at: at || '' }; else delete goals[p.id]; if (!go) delete lists[p.id]; }; x.list = l => { if (l) lists[p.id] = l; else delete lists[p.id]; }; x.st = kept.st.d[p.id] = obj(kept.st.d[p.id]); return x; };
  const begin = p => { live.add(p.id); const g = p.run(facade(p), E); X.also((function* () { let v; try { v = yield* g; } finally { live.delete(p.id); delete goals[p.id]; delete lists[p.id]; } if (v !== 'left') E.done(p.id); })()); };
  function* day() {
    if (E.phase === 'hail') {
      out.come(QS.has('soon') ? 20 : 150); seen_ = W.t; yield 5; yield X.call('Silva', one(HAIL.seen)); yield 1.2; yield X.call('Varga', kept.n ? HAIL.again : W.nightwatch?.kept?.n ? HAIL.known : HAIL.first); own = { go: GOAL.look[0], at: GOAL.look[1] };
      yield* X.until(() => out.there, 260); own = null; phase('here'); came_ = W.t; for (const q of crew) q.hidden = false; them.settle(); yield 2; for (const t of kept.n ? HAIL.dot2 : HAIL.dot) { yield* X.until(() => aboard() && !W.modal, 60); yield call(t); } kept.st.until = C.at + SLOW; save(); yield .6; if (gang.folk) { own = { go: GOAL.out[0], at: GOAL.out[1] }; for (const t of kept.n ? HAIL.gang2 : HAIL.gang) { yield* X.until(() => aboard() && !W.modal, 60); yield call(t) - 3; } gang.run(26); yield* X.until(() => gang.k > .80, 40); yield call(OUT.caught); yield* X.until(() => gang.state === 'out', 30); yield .5; yield call(OUT.lamps); own = null; }
      yield 1; yield X.call('Varga', one(HAIL.go));
    }
    for (const q of crew) q.hidden = false; them.settle();
    for (const p of PARTS) if (E.did(p.id)) p.now?.(E); if (kept.st.away) { E.trip.resume(); for (const p of TRIP) if (E.did(p.id)) p.now?.(E); }
    while (true) {
      for (const p of list()) if (!live.has(p.id) && !E.did(p.id) && reach(p) && p.when(E) && !W.beaming?.() && !W.fading?.()) begin(p); if (E.away && E.trip.over && !aside() && !W.beaming?.()) break;
      if (E.leave && !aside() && !W.beaming?.()) break; /* it is over when one is home; until then there is a bunk that is free (lo.js) */ if (C.at > kept.st.until + (kept.st.more || 0) && (E.away || !live.size) /* a long way off nobody waits with a chair in their arms for somebody who has gone home */ && !aside()) break; yield .25;
    }
    if (E.away) yield* homecoming(); else yield* bye();
  }
  /* from a long way off. She stays there for a while, and nobody has to wave */
  function* homecoming() {
    const all = E.did('lo-hall'), over = E.trip.over; if (all) kept.low++; for (const q of crew) q.hidden = true; out.gone(); E.trip.home(); save(); yield 2.2; if (over || all) { yield X.call('Varga', one(HOMECOMING.done)); } else for (const t of HOMECOMING.without.dot) { yield* X.until(() => aboard() && !W.modal, 90); yield call(t); }
    if (all) { W.found?.note?.('lowharbour'); W.words?.note?.('lowharbour'); }
  }
  function* bye() {
    yield* X.until(() => !aside() && !W.beaming?.(), 600); if (aside()) return; leaving = 1; own = { go: GOAL.wave[0], at: GOAL.wave[1] }; yield 3; for (const t of kept.st.been ? BYE.dot : BYE.never) { yield call(t); } if (gang.k) { yield call(OUT.in); gang.take(17); yield* X.until(() => gang.state !== 'taking', 30); } yield 1.2; out.go(6); yield 14; yield call(BYE.watch[E.did('lamp') ? 0 : 1], by.emrys); own = null; W.found?.note?.('freighter'); W.words?.note?.('freighter');
  }
  const finish = () => { leaving = 0; gang.gone(); const st = kept.st; kept.n++; kept.next = C.at + 24 * (9 + Math.random() * 5); kept.st = null; if (st?.did.core) kept.chair = 1; save(); X?.end(); X = null; goals = {}; lists = {}; live.clear(); own = null; E.leave = false; E.apart = false; phase(null); C.rate = 1; };
  E.start = (o = {}) => { if (E.phase) return false; if (!W.diary.set('visit', true)) return false; const here = o.now === 'here'; kept.st = o.st || { until: C.at + SLOW, been: 0, did: {}, d: {} }; E.leave = false; phase(here ? 'here' : 'hail'); if (here) { out.here(); gang.here(); } X = script(W, JOB, { n: kept.n }); X.start(day(), () => { if (!X) return; X.end(); X = null; goals = {}; lists = {}; live.clear(); phase('going'); gone = W.t; }); save(); return true; };
  E.stop = () => { leaving = 0; if (!E.phase) return; if (aside()) E.home(); if (E.away) { for (const p of TRIP) p.stop?.(E); E.trip.home(); } X?.end(); X = null; for (const p of PARTS) p.stop?.(E); goals = {}; lists = {}; live.clear(); own = null; out.gone(); gang.gone(); kept.st = null; E.apart = E.leave = false; save(); phase(null); };
  const JOB = { id: 'visit', room: 'evhome', rooms: Object.keys(W.rooms) /* a question may be asked anywhere */, far: [...ROOMS, 'evgang', ...ABROAD] }; let gone = 0, auto = -1, came_ = -99;
  W.use(undefined, { pos: front(W, 1.5), r: 2.4, hi: 4, sit: 1, pri: 1.6, touch: 0, verb: 'Answer', label: () => X?.asking?.label || 'Answer', when: () => !!X?.asking && !W.modal && !W.ride && !W.float, act: () => X?.open() });
  /* ---- from where she can be seen best: one press, and one stands there; and the head goes with her until one moves ---- */
  const VIEW = { observation: [[2, -8], [2, -6], [-1, -7]], bridge: [[5, -14.6], [4, -15], [3, -14.8]] } /* looked at one by one, on a narrow screen too: nothing in front of her name */, sight = V(), busy_ = () => gang.state === 'running' || gang.state === 'taking' || W.t - ran < 7, ran_ = V(), see_ = id => { const s = out.sight(id, sight); if (!busy_() || !gang.view?.tip) return s; gang.view.tip(ran_); const k = W.cam.aspect < 1 ? id === 'observation' ? .84 : .74 : .58; return s.set(87 * (1 - k) + ran_.x * k, 8.5 * (1 - k) + ran_.y * k, -39.2 * (1 - k) + ran_.z * k); } /* somewhere between her door and the end of it, for as long as it is on its way */; let ran = -99, near_ = 0; { const z = W.zoomed; W.zoomed = f => { const g = z ? z(f) : f, k = near_ * near_ * (3 - 2 * near_); return g + (f * (W.room?.id === 'observation' /* it goes by right in front of it */ ? W.cam.aspect < 1 ? .98 : .68 : W.cam.aspect < 1 ? .62 : .46) - g) * k; }; } let watching = null, seen_ = -99, leaving = 0;
  const watch = () => { const id = W.room.id, R = W.rooms[id], f = R.frame, from_ = busy_() && id === 'observation' ? [[1, -8.4], [3, -7], [2, -8]] : VIEW[id], spot = from_.find(([x, z]) => { const p = W.toW(R, x, 0, z); return !W.people.some(q => q.shown && !q.hidden && Math.hypot(q.x - p.x, q.z - p.z) < .65); }) || from_[0]; W.fade(() => { if (W.room?.id !== id || !out.seen) return; const p = W.toW(R, spot[0], 0, spot[1]), s = see_(id); W.go(id, spot[0], spot[1], Math.atan2(p.x - s.x, p.z - s.z) - f.ry); watching = { id, t: 0, n: 0 }; if (off_()) setTimeout(() => out.wave?.(), 2600); }, .35); }, off_ = () => leaving || E.phase === 'going' && W.t - gone < 200;
  const follow_ = dt => { if (gang.state === 'running' || gang.state === 'taking') ran = W.t; near_ = Math.max(0, Math.min(1, near_ + (watching && busy_() && !W.modal && out.seen ? dt : -dt) / 1.6)); /* like somebody who leans forward */ look_.pri = E.phase === 'hail' || off_() || busy_() ? .55 : -.5; /* before a chair one happens to stand beside, for as long as there is something to be missed */ const w = watching; if (!w) return; w.t += dt; const s = see_(w.id), d = Math.atan2(W.p.x - s.x, W.p.z - s.z) - W.p.yaw, e = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (W.room?.id !== w.id || !out.seen || W.modal || W.sit || w.t > .6 && (W.speed > .25 || e > .5)) { watching = null; return; } if ((w.n -= dt) < 0) { w.n = .8; W.lookAt?.(() => see_(w.id), 2); } };
  const look_ = W.use(undefined, { pos: front(W, 1.5), r: 2.4, hi: 4, pri: -.5, touch: 0, verb: 'Watch', label: () => busy_() && !off_() ? GOAL.out[0] : off_() ? GOAL.wave[0] : E.phase === 'hail' ? GOAL.watch : GOAL.see, when: () => !watching && !!VIEW[W.room?.id] && out.seen && (E.phase === 'hail' && W.t - seen_ > 12 || off_() || E.phase === 'here' && !E.apart && (busy_() || !kept.st?.been)) && !W.sit && !W.modal && !W.ride && !W.float && !W.shot && !W.fading?.(), act: watch });
  E.offer = () => E.phase || !W.diary.free('visit') ? null : [{ t: ASKED.t, s: ASKED.s, act: () => { W.say(L.find('Varga'), ASKED.yes); E.start(); } }];
  E.says = q => { { const l = gang.folk?.says?.(q); if (l) return l; } if (!E.phase && !kept.n) return null; if (E.away) { const l = E.trip.says(q); if (l) return l; } if (E.on) for (const p of E.away ? [...TRIP, ...PARTS] : PARTS) { const l = (live.has(p.id) || E.did(p.id)) && p.says?.(q, E); if (l) return l; } return them.says(q) || null; };
  { const s = L.says; L.says = q => { const l = E.says(q); return l || s?.call(L, q) || null; }; }
  { const off = W.gravity?.off; if (off) W.gravity.off = () => { if (E.on) { W.sfx('deny', .5); W.say({ name: 'Claude', job: 'Ship', dept: 'command' }, NOTES.grav); return false; } return off(); }; }
  lowharbour(W, E, { save, kept }); gang = E.gang = gangway(W, E); for (const p of [...PARTS, ...TRIP]) try { p.install?.(W, E); } catch (e) { console.warn('ev', p.id, e); } for (const id of ROOMS) if (W.rooms[id] && !W.rooms[id].stub) E.fit(W.rooms[id]);

  { const m = W.mind; if (m) W.mind = (...a) => aside() ? undefined : m(...a); } /* what the cat had begun to say on our own ship she keeps for later */

  /* ---- all the time ---- */
  W.updates.push((t, dt) => {
    out.tick(t, dt); follow_(dt); joins(); if (E.away && gang.k) gang.gone(); gang.tick(t, dt); if (W.cat && (aside() /* it is a long way to think, from one ship to another */ || (E.phase === 'hail' || t - came_ < 25 || off_()) && out.from?.(W.room?.id) /* and while somebody is coming alongside she looks out of the window as well, and shows nobody any tricks */)) W.cat.hush = .4; if (E.phase) { next(dt); after(dt); them.tick(dt, t); E.trip.tick(dt, t); } X?.tick(dt);
    if (E.phase === 'going') { if (W.diary.on === 'watch') out.gone(); /* tonight there is another light out there, and she is it */ if (!out.seen || t - gone > 3600) finish(); return; }
    /* a page that was closed in the middle of a visit: she is still there, and so is the tea */
    if (E.phase || !W.started && !DBG) return; if (auto < 0) { auto = QS.has('harbour') || QS.has('gangway') ? 3 : QS.has('freighter') ? QS.get('freighter') === 'here' ? 2 : 30 : kept.st ? 6 : DBG ? 1e9 : 420; return; } if ((auto -= dt) > 0) return;
    if (QS.has('harbour')) { auto = W.diary.free('visit') ? 1e9 : 2; if (auto > 5) { if (QS.get('harbour') === 'port') E.trip.go('lo-land'); else { E.start({ now: 'here', st: { until: C.at + 60, been: 1, did: Object.fromEntries(PARTS.map(p => [p.id, 1])), d: {} } }); E.make('evhome').then(() => E.trip.embark()); } } return; }
    if (QS.has('gangway')) { auto = W.diary.free('visit') ? 1e9 : 3; if (auto > 5 && E.start({ now: 'here' }) && W.rooms.side) W.fade(() => W.go('side', ...(W.rooms.side.arrive || [0, -1.3, 0]))); return; }
    if (QS.has('freighter')) { auto = W.diary.free('visit') ? 1e9 : 5; if (auto > 5) E.start({ now: QS.get('freighter') === 'here' ? 'here' : undefined }); return; }
    if (kept.st) { auto = 1e9; const st = kept.st; if (C.at > st.until + (st.more || 0) + 6) { kept.st = null; save(); } else E.start({ now: 'here', st }); return; }
    auto = 20; const h = C.at % 24; if (C.at > kept.next && h > 8 && h < 15 && (W.nightwatch?.kept?.n || W.seen.size > 9) && W.diary.due('visit')) E.start();
  });
  if (LITE) { const f = W.beamed; W.beamed = id => { f?.(id); if ((id === 'transporter' || id === 'side') && !E.on) for (const r of [...ROOMS, 'evgang']) W.fold(r); }; }
  return E;
}
