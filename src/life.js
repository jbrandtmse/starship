// The crew's day: who is where, and how they get there.
//   W.life.send(q, { room, at: [x, z], up, face, pose, seat, hands, run, lines, why })   go there and stay until released, whatever the time is
//   W.life.release(q, why)     back to their own day, wherever that is by now
//   W.life.where(q)            { room, place, doing, until, next } in plain words
//   W.life.doing(q)            one of: post walk meal rest sleep gym read play off relief trouble story
//   W.life.busy(q)             on an errand of somebody else's (an emergency, the story)
//   W.life.needs()             the last names of those the story needs in this step
//   W.life.find(name)          the person, by their whole name or the last word of it
//   W.life.says(q)             what they say when spoken to (life-memory.js sets it), or null for their usual lines
//   W.life.table(q)            everybody sitting at the same table
//   W.life.settle()            everybody at once where they would be by now: after a jump in time, when nobody is looking
//   W.life.bend                (q, entry) => another entry, or null: somebody's plan put differently for as long as this is set (party.js)
//   W.life.still(v)            for tests of the building: everybody to their posts, and there they stay
//   W.life.faults              what has gone wrong, for the tests
// What everybody does all day is life-plan.js, where they sit and stand meanwhile life-places.js, how they find their way life-nav.js, how they move life-move.js.
import { nav } from './life-nav.js';
import { mover, FIELDS } from './life-move.js';
import { plan, nick, PLACE, WORDS } from './life-plan.js';
import { places, LEFT } from './life-places.js';
import { talk } from './life-talk.js';
import { meals } from './life-meal.js';
import { boards } from './life-board.js';
import { LITE } from './device.js';
const PI = Math.PI, ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, H = Math.hypot;
/* whom the story needs at their posts. It only takes them when you are nearly there (call, below): until then they have their dinner like anybody else */
const NEEDS = { listen: ['Silva', 'Varga'], probe: ['Danladi'], crate: ['Quill'], lab: ['Oyelaran', 'Ashdown'], captain: ['Varga', 'Silva'], down: ['Bram'], answer: ['Bram'], home: ['Bram'], back: ['Silva', 'Varga', 'Bram'] };
const LATELY = 40, GRACE = 25; // seconds: how long you remember where you saw somebody, and how long they wait for you to come back
const GOING = { meal: ['Leave the plate. I am coming back for it.', 'You want me up there. One moment. Nobody touch the pudding.'], else: ['Ah. You want me where I ought to be. After you. No, before you.', 'I was just going the other way. Never mind. So are you.'] };
const CAME = { Varga: ['I was at dinner. Now I am here. Do not ask the ladder what I said to it.', 'You walk quickly. I had to leave a potato.'], Silva: ['Sorry. Dinner. I ran. I am all ears, as soon as I can hear anything over my own heart.', 'I saw you go, and I thought: the lake. So I took the ladder.'], Bram: ['I am here, I am here. I have still got the fork.'], else: ['I saw you go past, and thought I had better be here. So I ran.', 'There. As if I had never been away. Give me a moment to breathe.'] };
const MUGS = new Set(['Berg', 'Ito']); // Juno pours, they carry
const MOVES = new Set(['Marsh', 'Hara']); // their own rooms move these two about while they are at it (gym.js)

export function life(W) {
  const N = nav(W), M = mover(W, N), L = W.life = { nav: N, move: M, sent: new Map(), faults: M.faults, says: () => null }, posts = new Map(), by = new Map(), crew = [];
  /* what everybody is built with is their post: where they stood, how they sat, what they had in their hands */
  for (const q of W.people) { const R = W.rooms[q.roomId]; if (!R || !q.name) continue; const n = nick(q), [x, z] = M.local(R, q.x, q.z), s = { room: R.id, at: [x, z], up: q.y - R.frame.y, face: q.yaw - R.frame.ry, post: 1, pid: n, sid: 'p' + n }; for (const k of FIELDS) s[k] = q[k]; s.roams = !!q.think || MOVES.has(n); if (R.corridor) { s.think = undefined; s.roams = false; } posts.set(n, s); by.set(n, q); q.nick = n; q.spot = s; q.off_ = 0; if (!R.aside && !R.abroad) crew.push(q); /* guests have a day of their own (ev-folk.js) */ }
  const P = L.plan = plan({ home: n => posts.get(n)?.room, lite: LITE ? 1 : 0 }), S = L.places = places(W, N, posts), F = L.meals = meals(W, N, M); M.home = q => posts.get(q.nick); M.back = F.back; M.off = F.leave; M.sat = F.sat; M.gate = F.gate;
  L.post = q => posts.get(q.nick ?? nick(q)); L.find = n => W.people.find(q => q.name === n) || by.get(n);
  const now = () => W.clock?.at ?? 413 * 24 + 9.17, asks = () => { const l = NEEDS[W.story?.step]; return l && W.nightwatch?.dark ? l.filter(n => posts.get(n)?.room !== 'bridge') /* tonight somebody else has the bridge, and the lake can wait until the morning */ : l; }, needed = q => !!q && !!asks()?.includes(q.nick) /* some time in this step */, held = q => needed(q) && !!q.held /* now */, camp = q => W.rooms[posts.get(q.nick)?.room]?.aside || W.rooms[posts.get(q.nick)?.room]?.abroad /* guests, with a ship of their own (ev-folk.js) */ || (posts.get(q.nick)?.room === 'planet');
  /* they said in writing that they would be somewhere (life-memory.js): then they are */
  const date = q => { const D = W.words?.dates?.(); if (!D?.length) return null; const t = now(); for (const d of D) if (t >= d.from - .3 && t < d.to && d.who.some(w => nick(w) === q.nick)) return { k: 'walk', arg: 0, room: d.room, doing: 'off', id: 'date' + d.from, word: 'visit', from: d.from, to: d.to, day: 0 }; return null; };
  const HERE = q => { const e = P.at(q.nick, now()); return { ...e, k: 'here', room: posts.get(q.nick).room, doing: 'story', id: 'story', word: 'here', to: Infinity }; };
  const entry = q => { if (held(q)) return HERE(q); let e = date(q) || P.at(q.nick, now()); if (L.bend) e = L.bend(q, e) || e; /* the lounge is shut for an hour, and nobody is told why (party.js) */ return e.k === 'for' && held(by.get(e.arg)) ? { ...e, id: e.id + '+' } /* whoever they stand in for has come back: they step aside and wait */ : e; };
  /* where that is, exactly. Somebody's post is taken over as it stands: the same chair, the same keys under the hands */
  const HOME = { room: 'quarters' }, asIf = n => { const p = posts.get(n), s = { ...p, post: 0, pid: n }; for (const k of ['look', 'think', 'gazeAt', 'clip', 'asleep', 'keep', 'holds', 'anchor', 'rate', 'grip', 'palms', 'fingers', 'point']) delete s[k]; s.gazeAt = p.gazeAt; if (p.holds || p.keep) delete s.hands; if (s.pose === 'talk') s.pose = 'stand'; return s; };
  const holder = (n, q) => { for (const p of crew) if (p !== q && p.spot?.pid === n && !p.spot.by) return p; return null; };
  const spot = (q, e, still) => { const n = q.nick; if (e.k === 'here' || e.k === 'for') { const w = e.k === 'here' ? n : e.arg, p = posts.get(w), o = e.k === 'for' && held(by.get(w)); if (!p || !W.rooms[p.room]) return HOME; if (p.shy && !still) return null; if (o) return { ...(S.beside(w, q) || S.pick(q, 'lounge', 0, e.day) || HOME), waits: w }; const h = holder(w, q); if (h) return { ...(S.beside(w, q) || HOME), waits: w }; return w === n ? p : asIf(w); }
    if (e.k === 'sleep' || e.k === 'rest' || e.room === 'quarters') return HOME; if (e.k === 'walk' && MUGS.has(q.nick) && e.room !== 'lounge' && q.roomId === 'lounge' && !still) { const s = S.browse(q, e.room, e.arg + e.day * 7); if (s) return F.mugs(s); } if (e.k === 'walk') return S.browse(q, e.room, e.arg + e.day * 7) || S.browse(q, 'cor' + (W.rooms[e.room]?.deck || 4), e.arg) || HOME; if (e.k === 'visit') return e.arg === 'Achterberg' ? F.want(q, S.pick(q, 'bar', 0, e.day) || HOME, { ...e, k: 'bar' }) /* one sits down in front of a bar */ : S.beside(e.arg, q) || S.browse(q, e.room, e.day) || HOME; const s = S.pick(q, e.k, e.arg, e.day); return s ? F.want(q, s, e) : S.browse(q, 'lounge', e.day) || HOME; };

  /* ---- everybody at once where they would be by now ---- */
  L.settle = () => { for (const n of NEEDS[W.story?.step] || []) { const q = by.get(n); if (q) { q.held = false; q.near_ = q.saw = -99; q.quick = 0; } } /* hours have gone by: nobody has just been anywhere */ hold(); const T = []; for (const q of crew) { if (L.sent.has(q) || camp(q) || q.nick === 'Vane') continue; const e = entry(q); T.push([q, e]); q.spot = null; if (q.tread) { q.tread = null; q.duck = 0; } } T.sort((a, b) => rank(a[1]) - rank(b[1])); for (const [q, e] of T) { q.eid = e.id; q.e = e; try { F.clear(q); const s = spot(q, e, 1) || posts.get(q.nick); M.put(q, s); F.put(q, s); } catch (x) { M.fault(q, x); } } for (const f of LEFT) f.k = undefined; };
  const rank = e => e.k === 'here' ? 0 : e.k === 'for' ? 1 : 2;

  let stay = false; L.still = (v = true) => { stay = v; if (!v) return L.settle(); for (const q of crew) { F.clear(q); M.put(q, posts.get(q.nick)); } };

  /* ---- one after another they look at the clock: a few people each frame ---- */
  const go = (q, s, o = {}) => { if (s === q.spot && !q.tr) return; if (!q.off_ && posts.get(q.nick)?.roams) keep(q); M.go(q, s, o); }, keep = q => { const s = posts.get(q.nick), R = W.rooms[s.room], [x, z] = M.local(R, q.x, q.z); s.at = [x, z]; s.up = q.y - R.frame.y; s.face = q.yaw - R.frame.ry; };
  /* somebody is still getting out of that chair */ const inIt = (n, q) => { const p = posts.get(n), R = W.rooms[p.room], w = W.toW(R, p.at[0], 0, p.at[1]); for (const o of crew) if (o !== q && o.roomId === p.room && H(o.x - w.x, o.z - w.z) < .72 && Math.abs(o.y - R.frame.y - (p.up || 0)) < 1) return true; return false; };
  const near = (a, b, d) => a.roomId === b.roomId && H(a.x - b.x, a.z - b.z) < d;
  const lap = () => W.paws?.on && W.paws.feet?.state === 'walk' && W.paws.feet.under?.lap?.q || null; // whose lap she is on
  const mind = q => { if (L.sent.has(q) || camp(q) || q.nick === 'Vane' || q === lap()) return; /* nobody gets up while there is a cat on their lap */ const e = entry(q); if (q.eid === e.id) { q.e = e; /* waiting beside somebody whose place they are to take */
      if (q.spot?.waits && !q.tr) { const n = q.spot.waits; if (!holder(n, q) && !inIt(n, q)) go(q, n === q.nick ? posts.get(n) : asIf(n), {}); } return; }
    if (q.nick === 'Hara' && (!q.off_ || e.k === 'here')) { if (W.show.has('gym')) return; if (e.k === 'here') { q.eid = e.id; q.e = e; M.put(q, posts.get('Hara')); return; } } /* nobody has ever seen anybody come down from there */ if (/^holo/.test(q.roomId) && W.show.has(q.roomId)) return; // Elsewhere does not let go of people while one is looking
    /* nobody leaves their post before whoever comes after them is there, or very late */
    const was = q.spot?.pid; if (was && !q.spot.by && !q.tr && (P.people[was]?.w === 'w' || q.e?.k === 'for')) { q.due ??= now(); if (now() - q.due < .42) { const h = heir(was, q); if (h && !(h.spot?.waits === was && !h.tr && near(h, q, 2.2))) return; if (h && !h.told) { h.told = 1; const n = K.handover(q, h); if (W.show.has(q.roomId)) { q.due2 = W.t + Math.max(2.4, n); return; } } if (h && q.due2 > W.t) return; } }
    q.due = undefined; q.told = 0; const s = spot(q, e); if (!s) return; q.eid = e.id; q.e = e; go(q, s, {}); };
  const heir = (n, q) => { for (const p of crew) { if (p === q || L.sent.has(p)) continue; if (p.spot?.waits === n) return p; const e = P.at(p.nick, now()); if ((e.k === 'for' && e.arg === n || e.k === 'here' && p.nick === n && P.people[n].w === 'w') && p.spot?.pid !== n && !held(by.get(n))) return p; } return null; };

  /* ---- the story: whoever it needs is at their post when you get there, and lives their day while you are anywhere else ---- */
  const doorOf = new Map(), door = id => { if (!doorOf.has(id)) doorOf.set(id, W.doors.find(d => (d.a === id || d.b === id) && W.rooms[d.a === id ? d.b : d.a]?.corridor) || null); return doorOf.get(id); };
  /* 2: you are there, or at the door. 1: on the way there or only just gone, so nobody leaves */
  const close = id => { const R = W.rooms[id], r = W.room; if (!R || W.paws?.on) return 0; if (!r || W.intro?.active) return id === 'bridge' ? 2 : 0; if (r === R) return 2; const d = r.corridor && r.deck === R.deck && door(id); if (d && H(W.p.x - d.x, W.p.z - d.z) < 8) return 2; return (r.corridor || r.lift || r === W.rooms.shaft) && (r.corridor ? r.deck : W.deck) === R.deck ? 1 : 0; };
  const hold = move => { const l = asks(); if (W.nightwatch?.dark) for (const n of NEEDS[W.story?.step] || []) if (!l.includes(n) && by.get(n)) by.get(n).held = false; if (!l) return; for (const n of l) { const q = by.get(n), p = posts.get(n); if (!q || !p) continue; const c = close(p.room), was = q.held; if (c) q.near_ = W.t; q.held = c === 2 || (c === 1 || W.t - (q.near_ ?? -99) < GRACE) && (was || !q.off_ && !q.tr); if (move && c === 2 && (!was || q.calls !== W.story.step) && (q.off_ || q.tr)) come(q, p); q.calls = W.story.step; if (W.show.has(q.roomId) && !q.hidden && H(q.x - W.cam.position.x, q.z - W.cam.position.z) < 14) q.saw = W.t; if (q.quick) came(q, p); } };
  /* a place in the corridor a few steps from the door, where nobody is looking */
  const outside = id => { const d = door(id), R = d && W.rooms[d.a === id ? d.b : d.a]; if (!R || W.show.has(R.id) || H(W.p.x - d.x, W.p.z - d.z) < 1.1 /* you are standing in the way */) return null; const [x, z] = M.local(R, d.x, d.z); for (const r of [5, 4, 6, 3]) for (let a = 0; a < 16; a++) { const g = N.near(R, x + Math.sin(a * PI / 8) * r, z + Math.cos(a * PI / 8) * r, .1, .3); if (g && H(g[0] - x, g[1] - z) > r - .6) return { room: R.id, at: [g[0], g[1]], up: g[2], face: Math.atan2(x - g[0], z - g[1]), pose: 'stand' }; } return null; };
  const pickOne = (l, q) => l[(q.said_ = (q.said_ ?? -1) + 1) % l.length];
  const come = (q, p) => { if (L.sent.has(q) || q === lap()) return; const e = HERE(q), sees = W.show.has(q.roomId) && !q.hidden, lately = sees || W.t - (q.saw ?? -99) < LATELY, meal = !!q.spot?.tb && !q.tr; q.eid = e.id; q.e = e; q.due = undefined; q.told = 0;
    if (sees) { if (W.t > (L.quiet || 0)) W.say(q, pickOne(meal ? GOING.meal : GOING.else, q), 3.2); go(q, spot(q, e), { run: true }); return; }
    const o = lately && W.show.has(p.room) && outside(p.room); F.clear(q); if (o) { M.put(q, o); go(q, spot(q, e), { run: true }); q.quick = 1; return; }
    const h = holder(q.nick, q); M.put(q, p); q.quick = lately ? 1 : 0; if (h && !L.sent.has(h)) { h.e = entry(h); h.eid = h.e.id; F.clear(h); M.put(h, spot(h, h.e, 1)); } };
  /* seen at table a moment ago, and here already: that wants a word */
  const came = (q, p) => { if (!q.held || W.t - (q.near_ ?? -99) > 4) { q.quick = 0; return; } if (q.tr || q.roomId !== p.room || W.room?.id !== p.room || W.modal || W.t < (L.quiet || 0) + .4) return; q.quick = 0; for (const n of NEEDS[W.story.step] || []) by.get(n).quick = 0; /* one of them says it */ q.smile = .4; q.smileT = W.t + 3; W.say(q, pickOne(CAME[q.nick] || CAME.else, q), 4); };
  { const g = W.go; W.go = (...a) => { const r = g(...a); if (!W.warming && !stay) hold(1); return r; }; } // by the map or by transporter: before the first picture of the place

  /* ---- sent for ---- */
  const later = new Set(), own = q => { const e = entry(q); q.eid = e.id; q.e = e; return spot(q, e) || posts.get(q.nick) || HOME; }, home = q => { if (q.nick === 'Vane' || camp(q)) { later.delete(q); return go(q, posts.get(q.nick)); } const s = own(q); if (M.can(q, s.room)) { later.delete(q); go(q, s); } else later.add(q); }; // on the wrong deck with no lift and no ladder: they stay where they are, and go when there is a way
  L.send = (q, o) => { if (!q || !o || !W.rooms[o.room]) return false; if (o.why === 'trouble' && needed(q)) return false; /* the story comes first */ const s = { ...o, pose: o.pose || (o.seat ? 'sit' : 'stand') }; delete s.run; delete s.why; later.delete(q); L.sent.set(q, { o, lines: L.sent.has(q) ? L.sent.get(q).lines : q.lines }); if (o.lines) q.lines = o.lines; go(q, s, { run: o.run, why: o.why }); return true; };
  L.release = q => { const k = L.sent.get(q); if (!k) return; L.sent.delete(q); q.lines = k.lines; home(q); };
  L.busy = q => L.sent.has(q) || held(q); L.needs = () => asks() || []; /* whom the story needs, some time in this step */ L.at = q => q.spot?.room || q.roomId;

  /* ---- what can be asked ---- */
  L.doing = q => { if (L.sent.has(q)) return ['words', 'party'].includes(L.sent.get(q).o.why) ? 'off' : 'trouble'; if (camp(q)) return (W.night ?? 0) > .55 && /^sit/.test(q.pose) ? 'rest' : 'post'; if (!q.nick) return 'post'; if (q.nick === 'Vane') return 'post'; if (q.asleep) return 'sleep'; const e = q.e || entry(q); if (e.doing === 'story' && !q.tr) return 'story'; if (q.spot?.waits) return 'relief'; if (q.tr && e.doing !== 'relief') return 'walk'; return e.doing === 'story' ? 'post' : e.doing; };
  const say = e => { const w = WORDS[e.word]; return typeof w === 'string' ? w : w?.[e.w || 'w'] || 'about'; }, words = (q, e) => { const p = P.people[q.nick], r = e.room; if (e.word === 'here') return /^holo/.test(r) ? 'off duty' : WORDS.here[p?.w || 'w']; return e.k === 'rest' && e.word !== 'rest' ? 'having something to eat at home' : say(e); };
  L.where = q => { if (!q) return null; const c = W.clock, at = h => c ? c.text(((h % 24) + 24) % 24) : ''; if (L.sent.has(q)) { const r = L.sent.get(q).o.room; return { room: r, place: PLACE[r] || '', doing: L.sent.get(q).o.why === 'words' ? 'keeping an appointment' : L.sent.get(q).o.why === 'party' ? 'nowhere in particular' : 'where they are needed', until: null, next: null }; } if (camp(q)) return { room: 'planet', place: PLACE.planet, doing: (W.night ?? 0) > .55 ? 'by the stove, or listening to the lake' : 'at work', until: null, next: null }; if (q.nick === 'Vane') return { room: 'transporter', place: 'somewhere between here and the camp', doing: 'carrying rocks', until: null, next: null };
    const e = entry(q), n = e.to === Infinity ? null : P.next(q.nick, now()); return { room: e.room, place: PLACE[e.room] || '', doing: words(q, e), until: n ? at(n.from) : null, next: n ? { room: n.room, place: PLACE[n.room] || '', doing: words(q, n), at: at(n.from) } : null, walking: !!q.tr }; };
  L.table = q => q.spot?.tb && /^sit/.test(q.pose) ? crew.filter(p => p.spot?.tb === q.spot.tb && p.roomId === q.roomId && !p.tr && /^sit/.test(p.pose)) : [];
  L.keeps = (R, at) => { for (const q of crew) if (q.spot?.room === R.id && /^sit/.test(q.spot.pose || '') && H(q.spot.at[0] - at[0], q.spot.at[1] - at[1]) < .4) return true; return false; }; // a seat somebody is on their way to is not offered

  L.crew = crew; const K = L.talk = talk(W, L, M), B = L.boards = boards(W, L, M); M.board = B.pass; M.doorway = () => W.say({ name: 'Claude', job: 'Ship', dept: 'command' }, 'Would you take a step back? There is somebody in the lift, and they would like it to be here.', 4.5); M.lift = (q, n, held) => { if (W.t > (L.quiet || 0) + .5) W.say(q, held ? `I saw you coming. Deck ${n} for me.` : `Deck ${n}, if you happen to be going that way. If not, I like a ride.`, 3.4); };

  /* ---- a room knows its people only at their posts. While its own code runs they are put back there, on paper, and whatever it does to them it does to their place: so the oars go on being where they will be needed ---- */
  const HOLD = [...FIELDS, 'x', 'y', 'z', 'yaw', 'so', 'tw', 'say', 'smile', 'v', 'hidden'], shelf = new Map();
  L.as = (R, on) => { for (const q of R.people || []) { if (on ? !q.off_ || !q.nick : !shelf.get(q)?.on) continue; const s = posts.get(q.nick); let k = shelf.get(q); if (!k) shelf.set(q, k = { on: 0 }); if (on) { k.on = 1; for (const f of HOLD) k[f] = q[f]; for (const f of FIELDS) q[f] = s[f]; const w = W.toW(R, s.at[0], s.up, s.at[1]); q.x = w.x; q.y = w.y; q.z = w.z; q.yaw = R.frame.ry + s.face; q.so = q.tw = 0; q.say = q.smile = q.v = 0; } else { k.on = 0; for (const f of FIELDS) s[f] = q[f]; if (s.roams && MOVES.has(q.nick)) keep(q); for (const f of HOLD) q[f] = k[f]; } } };
  /* and nobody speaks from a place they are not in: whoever has taken over says it, or nobody does */
  { const old = W.say; W.say = (who, text, sec) => { if (who?.update && who.off_ && who.nick && !L.sent.has(who) && W.room && posts.get(who.nick)?.room === W.room.id && !W.show.has(who.roomId)) { const h = holder(who.nick, who); if (!h || h.tr || !W.show.has(h.roomId)) return; who = h; } K.said(); L.quiet = W.t + (sec ?? 2.6 + String(text).length * .055); return old(who, text, sec); }; }

  /* ---- what they had in their hands ---- */
  /* 'at' is where the middle of the thing lies, wherever its own origin may be: some were built an arm's length from it */
  const rests = (g, f, i) => { const T = W.THREE, b = new T.Box3(), c = new T.Vector3(), inv = new T.Matrix4(), m = new T.Matrix4(); g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert(); g.traverse(o => { if (!o.isMesh) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); }); b.getCenter(c).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...f.turn[i], 'YXZ'))); return new T.Vector3(...f.at[i]).sub(c); };
  const left = dt => { for (const f of LEFT) { const R = W.rooms[f.room], q = by.get(f.who); if (!R || !q || !W.show.has(f.room)) { f.k = undefined; continue; } const out = q.off_ && !(q.tr?.ph === 'let'), to = out || q.tr?.ph === 'let' && q.tr.t > .12 && q.spot !== posts.get(f.who) ? 1 : 0, was = f.k ?? to; f.k = was + Math.max(-dt * 1.8, Math.min(dt * 2.2, to - was)); const e = ss(f.k), L = f.of(R.h); L.forEach((g, i) => { if (!g) return; const m = (f.m ??= [])[i] ??= { p: g.position.clone(), q: g.quaternion.clone(), b: g.quaternion.clone().setFromEuler(new W.THREE.Euler(...f.turn[i], 'YXZ')), a: rests(g, f, i), w: g.position.clone().setScalar(NaN), v: g.quaternion.clone() }; if (!g.position.equals(m.w)) m.p.copy(g.position); if (!g.quaternion.equals(m.v) || m.w.x !== m.w.x) m.q.copy(g.quaternion); if (!e) { if (m.on) { g.position.copy(m.p); g.quaternion.copy(m.q); m.on = 0; } m.w.copy(g.position); m.v.copy(g.quaternion); return; } m.on = 1; g.position.lerpVectors(m.p, m.a, e); g.position.y += Math.sin(e * PI) * .05; g.quaternion.slerpQuaternions(m.q, m.b, e); m.w.copy(g.position); m.v.copy(g.quaternion); }); } };

  /* ---- every frame ---- */
  let i = 0, last = now(); L.settle();
  W.updates.push((t, dt) => { if (W.warming) return; const c = now(); if (Math.abs(c - last) > .12 && !stay) { last = c; L.settle(); } last = c; const wait = W.gravity && W.gravity.state !== 'on'; // with the gravity off plans wait
    if (!stay) hold(1); if (!wait && !stay && !W.intro?.active) { for (let k = 0; k < 3; k++) { const q = crew[i = (i + 1) % crew.length]; if (!q) break; /* a page with nobody of ours */ try { mind(q); } catch (e) { M.fault(q, e); } } if (later.size) for (const q of [...later]) home(q); }
    M.tick(dt, t); const on = lap(); for (const q of crew) if (q.spot?.act && !q.tr && W.show.has(q.roomId) && q.heed !== 1 && q !== on) q.spot.act(q, t); F.tick(dt, t); B.tick(dt); left(dt); K.tick(dt, t); if (!W.intro?.active) N.idle(.6); });
}
