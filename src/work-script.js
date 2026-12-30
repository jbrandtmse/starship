// What a day's work is told in: a shift is one generator, and this is what it may use. src/work.js makes one of these (X) for every shift and takes everything back when it is over, however it ends.
//   function* shift(X) { yield X.say('Berg', 'Is that ... no. That is you.'); X.goal('Stir the soup', 'The big one is Margaret'); yield* X.until(() => stirred, 60); }
// A step says how many seconds to wait (yield 2), or hands over a question that is asked every frame (yield () => ready). X.say and X.call give back how long the words take, so 'yield X.say(...)' waits for them.
//
// saying      X.say(who, text, sec)  who: a last name, a person, or null for no speaker. Nothing is said by somebody who cannot be seen.   X.all([[who, text], ...])   X.call(who, text, job)  by intercom
//             X.ask({ label, title, sub, items: [[id, text, small], ...], sec, or })  a question that hangs in the air until the visitor cares to answer it; after sec it answers itself with 'or'. yield* gives the id
//             X.pick(who, sub, [text, ...])  the same as a menu at once; gives the number. Whoever is not there is not asked: then it is 'or'
// wanted      X.goal(what, where)  the reminder at the top left; X.goal(null).   X.list([[text, done], ...])  a short list under it (six lines at most); X.list(null)
// waiting     X.until(fn, sec)  true if it came true in time.   X.also(function* () {})  something at the same time.   X.soon(sec, fn)
// people      X.q(name)   X.place(name, spot)  there at once (only while nobody looks: at the beginning, in the dark)   X.send(name, spot)  on foot   X.walk(name, spot, sec)  yield*: until they are there   X.home(name)  back to their own day
//             X.near(name, m, sec)   X.look(name, point, sec)  (or a function that says where it is by now)   X.turn(name)  they face the visitor   X.seen(name)   X.dist(name)      spot: { room, at: [x, z], up, face, pose, seat, hands } as everywhere (ROOMS.md)
// things      X.use(R, o)  as W.use, for as long as the shift lasts; with o.once it is offered once and x.done says so.   X.lamp(R, o)   X.add(object, R)  put into a room and taken out again
//             X.carry(name, { from, c, text, show })  a thing from ITEMS (hands.js; with body: 1) that stays in the hand until X.lay(): it is put down for whatever needs a hand and picked up again.   X.has  what that is, or null
//             X.undo(fn)  whatever else has to be put back
// remembering X.n  how often this has been done before   X.rec  this job's own small record, kept between visits (plain JSON; check what comes back)   X.fact(id, value)  what happened tonight: for the card, and for what people say afterwards
//             X.here()  in one of the job's rooms   X.at(id)   X.t   X.sfx(name, volume, options)   X.room(id)
import * as THREE from 'three';
import { ITEMS } from './hands.js';
const H = Math.hypot, PI = Math.PI, len = t => 1.7 + String(t).length * .052;
export const front = (W, d, v = new THREE.Vector3()) => () => v.set(W.p.x - Math.sin(W.p.yaw) * d, W.p.y + 1.5, W.p.z - Math.cos(W.p.yaw) * d);

export function script(W, job, o = {}) {
  const L = W.life, M = L.move, C = W.clock, undo = [], away = new Set(), gaze = {}; let jobs = [], due = [], Q = null, goal = null, list = null, over = false;
  const X = { W, C, job, n: o.n || 0, rec: o.rec || {}, facts: {}, get t() { return W.t; }, get has() { return hand?.name || null; }, get asking() { return Q; }, get over() { return over; } };
  const bad = e => { console.warn('work', job.id + ':', e); (X.faults ??= []).push(String(e?.stack || e).slice(0, 400)); };

  /* ---- what is going on: any number of these at once ---- */
  const spawn = (g, then) => { const j = { g, w: 0, then }; jobs.push(j); return j; };
  const run = dt => { if (W.modal || W.warming) return; for (const j of jobs.slice()) { if (j.dead) continue; if (typeof j.w === 'function') { let ok = 0; try { ok = j.w(); } catch (e) { bad(e); ok = 1; } if (!ok) continue; } else if ((j.w -= dt) > 0) continue; let r; try { r = j.g.next(dt); } catch (e) { bad(e); r = { done: true }; } if (r.done) { j.dead = 1; j.then?.(r.value); } else j.w = r.value ?? 0; } jobs = jobs.filter(j => !j.dead); };
  X.also = g => spawn(typeof g === 'function' ? g() : g); X.soon = (s, f) => { due.push([W.t + s, f]); }; X.undo = f => { undo.push(f); return f; };
  X.until = function* (f, sec = 1e9) { let t = 0; while (!f()) { if (t >= sec || over) return false; t += yield 0; } return true; };

  /* ---- where ---- */
  X.room = id => W.rooms[id]; X.at = id => W.room?.id === id; X.here = () => !!W.room && (job.rooms || [job.room]).includes(W.room.id);
  const far = () => !!job.far?.includes(W.room?.id), aboard = () => far() || !!W.room && !W.room.world && !W.room.outdoors && !['eva', 'airlock'].includes(W.room.id) && !W.flight?.on && !W.dive?.on;
  X.q = n => typeof n === 'string' ? L.find(n) : n; X.seen = n => { const q = X.q(n); return !!q && q.shown && !q.hidden && W.show.has(q.roomId); }; X.dist = n => { const q = X.q(n); return q ? H(q.x - W.p.x, q.z - W.p.z) : 1e9; };

  /* ---- saying ---- */
  /* on an upright screen two people at one table do not fit into the picture: whoever sits turns their head to the one who speaks */ const hv = new THREE.Vector3(), hd = new THREE.Vector3(), turnTo = q => { if (!q?.headPos || !W.sit || W.cam.aspect > 1.05 || W.ride || W.peering?.()) return; q.headPos(hd).sub(W.cam.position); W.cam.getWorldDirection(hv); const a = Math.atan2(hd.x * hv.z - hd.z * hv.x, hd.x * hv.x + hd.z * hv.z); if (Math.abs(a) > .24) W.lookAt?.(() => q.headPos(hd), 1.6); };
  const speak = (who, t, sec) => { turnTo(who); W.say(who, t, sec + .5); return sec + .25; };
  X.say = (n, t, sec) => { if (!t) return .1; if (n === null) return aboard() ? speak(null, t, sec ?? len(t) + .6) : .2; const q = X.q(n); return q && X.seen(q) && X.dist(q) < 18 ? speak(q, t, sec ?? len(t)) : .2; };
  X.all = function* (l) { for (const [n, t, s] of l) yield X.say(n, t, s); };
  X.call = (n, t, where) => { if (!aboard()) return .3; const q = typeof n === 'string' ? X.q(n) : null; W.sfx('hail', .13, { p: 1.2 }); return speak(q ? { name: q.name, job: where || 'By intercom', dept: q.dept } : n, t, len(t) + .3); };
  X.sfx = (n, v = 1, p) => { if (aboard()) W.sfx(n, v, p); };
  X.ask = function* (a) { while (Q) yield .2; const me = Q = { ...a, a: undefined, t: 0 }; while (me.a === undefined && !over) { me.t += yield 0; if (me.t > (a.sec || 60) || !aboard()) me.a = null; } if (Q === me) Q = null; return me.a ?? a.or ?? null; };
  const open = q => W.menu(q.title, q.sub || '', q.items.map(([id, t, s]) => ({ t, s, act: () => { q.a = id; } }))); X.open = () => { if (Q) open(Q); };
  X.pick = function* (who, sub, items, or = 0) { while (Q) yield .2; const q = X.q(who), me = Q = { title: q?.name || who, sub, items: items.map((t, i) => Array.isArray(t) ? [i, ...t] : [i, t]), a: undefined, t: 0, label: 'Choose what to say' }; if (!X.here()) me.a = null; else if (!W.modal && !W.ride) open(me); while (me.a === undefined && !over) { me.t += yield 0; if (me.t > 40 || !X.here()) me.a = null; } if (Q === me) Q = null; return me.a ?? or; };

  /* ---- people ---- */
  const spot = s => ({ why: 'words', ...s });
  X.send = (n, s) => { const q = X.q(n); if (!q) return; away.add(q); L.send(q, spot(s)); };
  X.place = (n, s) => { const q = X.q(n); if (!q) return; const p = spot(s); away.add(q); if (!L.sent.has(q)) L.sent.set(q, { o: p, lines: q.lines }); else L.sent.get(q).o = p; L.meals.clear?.(q); const r = { ...p, pose: p.pose || (p.seat ? 'sit' : 'stand') }; delete r.why; M.put(q, r); };
  X.walk = function* (n, s, sec = 25) { const q = X.q(n); if (!q) return false; X.send(q, s); let t = 0; yield 0; while (q.tr && t < sec && !over) t += yield 0; return !q.tr; };
  X.home = n => { const q = X.q(n); if (!q) return; away.delete(q); delete gaze[q.nick]; q.gazeAt = q.spot?.gazeAt; if (L.sent.has(q)) L.release(q); };
  X.near = function* (n, d, sec = 30) { return yield* X.until(() => X.seen(n) && X.dist(n) < d, sec); }; X.turn = n => { const q = X.q(n); if (q && X.seen(q)) W.heed(q, 1); };
  X.look = (n, at, sec = 4) => { const q = X.q(n); if (q) gaze[q.nick] = { q, p: at, t: W.t + sec }; };

  /* ---- things ---- */
  const drop = i => { const k = W.inter.indexOf(i); if (k >= 0) W.inter.splice(k, 1); };
  X.use = (R, u) => { const w = u.when, act = u.act, i = W.use(typeof R === 'string' ? W.rooms[R] : R, { ...u, when: () => !over && !W.modal && !W.ride && !(u.once && i.done) && (!w || !!w()), act: x => { i.done = 1; return act?.(x); } }); undo.push(() => drop(i)); i.stop = () => drop(i); return i; };
  X.lamp = (R, l) => { const i = W.lamp(typeof R === 'string' ? W.rooms[R] : R, l); undo.push(() => { const k = W.lights.indexOf(i); if (k >= 0) W.lights.splice(k, 1); }); return i; };
  X.add = (g, R) => { const r = typeof R === 'string' ? W.rooms[R] : R; r.group.add(g); g.updateMatrixWorld(true); undo.push(() => g.removeFromParent()); return g; };

  /* ---- in the hand, for longer than a look ---- */
  let hand = null, idle = 0; const free = () => hand && W.room && (!W.room.world || far()) && !W.ride && !W.suited && !W.float && !W.modal && !W.shot && !W.peering?.() && !W.beaming?.() && !W.paws?.on && (!W.sit || hand.o.sit) && W.handsFree?.();
  X.carry = (name, c = {}) => { if (!ITEMS[name]) return bad('nothing called ' + name); hand = { name, o: c }; idle = 0; const it = W.take(name, { ...c, sec: 1e9 }); if (it) c.show?.(it.g, it); return it; };
  X.lay = now => { if (!hand) return; const h = hand; hand = null; if (W.held?.()?.name === h.name) W.letGo(now); }; X.item = () => { const h = W.held?.(); return hand && h?.name === hand.name ? h.it : null; };

  /* ---- what is remembered ---- */
  X.fact = (id, v = true) => { X.facts[id] = v; };
  X.goal = (what, where) => { goal = what ? { go: what, at: where || '' } : null; if (!what) list = null; }; X.list = l => { list = l; }; X.wanted = () => goal; X.lines = () => list;

  X.tick = dt => { if (over) return; for (let i = due.length; i--;) if (W.t >= due[i][0]) { const f = due.splice(i, 1)[0][1]; try { f(); } catch (e) { bad(e); } } run(dt); if (over) return; for (const n in gaze) { const g = gaze[n]; if (W.t > g.t) { if (g.q.gazeAt === g.at) g.q.gazeAt = g.q.spot?.gazeAt; delete gaze[n]; } else g.q.gazeAt = g.at = typeof g.p === 'function' ? g.p() : g.p; } idle = free() ? idle + dt : 0; if (idle > .3) { const { name, o: c } = hand, it = W.take(name, { ...c, from: undefined, sec: 1e9 }); if (it) c.show?.(it.g, it); } };
  /* everything away, in the opposite order in which it came */
  X.end = () => { if (over) return; over = true; for (const j of jobs) { j.dead = 1; try { j.g.return?.(); } catch { } } jobs = []; due = []; if (Q) { Q.a = null; Q = null; } X.lay(1); for (const f of undo.splice(0).reverse()) try { f(); } catch (e) { bad(e); } for (const q of [...away]) try { X.home(q); } catch (e) { bad(e); } goal = list = null; };
  X.start = (g, then) => spawn(g, then); X.PI = PI; return X;
}
