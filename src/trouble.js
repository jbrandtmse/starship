// When something goes wrong aboard. This file decides when, tells everybody, keeps the reminder on the screen, sends the crew to their places, and writes down how it went.
// What goes wrong, and how one mends it, is one file for each kind: trouble-dark.js, trouble-leak.js, trouble-smoke.js, trouble-heat.js.
//
//   W.trouble.now              null, or { kind, room, drill, t, run, by }
//   W.trouble.start(id, { room, drill })   begin it now (a drill is the same thing, called a drill)
//   W.trouble.done(by)         a kind says it is over: by 'you' or by 'crew'
//   W.trouble.helped()         a kind says the visitor has just done something useful, so nobody hurries to do it for them
//   W.trouble.tell([[who, text, sec], ...])   said one after another. who: 'ship', somebody's name, or a person
//   W.trouble.talk(q)          what somebody says about it when spoken to (main.js asks)
//   W.trouble.room()           where to go next, for the map
//   W.trouble.mode             'sometimes' (now and then, by itself), 'asked' (only as a drill)
//   W.trouble.log              what has happened aboard so far, kept between visits: [{ kind, room, at (ship's hours), sec, by, drill }]
//   W.trouble.marks            what it has left behind for good, kept too: [{ kind, room, p: [x, y, z], n: [x, y, z], at }] (a patch on a wall)
//   W.trouble.board()          the damage control board: choose a drill, or how often it happens by itself
//
// A kind is { id, name, drill: { t, s }, patience, rooms(W) -> ids it can happen in, begin(W, T, now) -> run }, and a run is
//   update(dt, t)              every frame, wherever the visitor is
//   goal()                     { go, at, room, spot } what the visitor could do next, in the words of the reminder; spot: a point to put the mark on, when they are in that room (or in the one called in: the corridor on the way there)
//   talk(q)                    a line, or a function, or true (it has seen to it itself), or null
//   stage                      a word; whenever it changes, everybody's place is asked for again (or set again = true)
//   posts()                    { 'Full Name': { room, at: [x, z], up, face, pose, run, hands, lines } } where people go because of it (W.life.send)
//   crew()                     the visitor has done nothing for a while (patience, seconds): the crew take the next step themselves. Called again and again until it is over
//   end(how)                   'you', 'crew' or 'stop': put everything back as it was, at once if how is 'stop'
// Nobody is ever hurt, nothing is ever lost, and it can always be left to the crew.
import * as THREE from 'three';
import { QS } from './device.js';
import { dark } from './trouble-dark.js';
import { leak } from './trouble-leak.js';
import { smoke } from './trouble-smoke.js';
import { heat } from './trouble-heat.js';

const SHIP = { name: 'Claude', job: 'Ship', dept: 'command' }, $ = i => document.getElementById(i), DBG = QS.has('debug');
export function trouble(W) {
  const kinds = Object.fromEntries([dark, leak, smoke, heat].filter(k => k.begin).map(k => [k.id, k])), kept = (() => { const o = W.store.get('trouble'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; })(), nums = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
  const T = W.trouble = { now: null, kinds, mode: kept.mode === 'asked' ? 'asked' : 'sometimes', log: Array.isArray(kept.log) ? kept.log.filter(q => q && typeof q.kind === 'string' && Number.isFinite(q.at)).slice(-60) : [], marks: Array.isArray(kept.marks) ? kept.marks.filter(q => q && typeof q.room === 'string' && nums(q.p) && nums(q.n)).slice(-24) : [], calm: 0, next: 0 };
  const save = T.save = () => W.store.set('trouble', { mode: T.mode, log: T.log.slice(-60), marks: T.marks.slice(-24) }), who = n => n === 'ship' ? SHIP : typeof n === 'string' ? W.people.find(q => q.name === n) || { name: n } : n;
  /* ---- the reminder: the story's own, in red, and in its place while this lasts ---- */
  const el = document.createElement('button'); el.id = 'call'; el.style.display = 'none'; el.append(document.createElement('b'), document.createElement('span')); el.setAttribute('aria-label', 'What to do about it'); $('goal')?.before(el); el.onclick = () => { if (!W.modal && !W.ride) W.map(); };
  const mark = document.createElement('div'); mark.id = 'callmark'; $('mark')?.after(mark); const pt = new THREE.Vector3(); let last = '';
  const show = () => { const g = T.now && !T.now.over ? T.now.run.goal?.() : null; if (!g) { if (last) { last = ''; el.style.display = 'none'; document.documentElement.classList.remove('called'); } mark.style.opacity = 0; T.goal = null; return; } T.goal = g; const s = g.go + '|' + g.at; if (s !== last) { last = s; el.firstChild.textContent = g.go; el.lastChild.textContent = g.at || ''; el.style.display = ''; document.documentElement.classList.add('called'); el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
    let k = 0; if (g.spot && (!g.room || W.room?.id === (g.in || g.room)) && !W.ride && !W.modal && !W.shot && !W.peering?.()) { const d = g.spot.distanceTo(W.cam.position); pt.copy(g.spot).project(W.cam); if (pt.z < 1 && Math.abs(pt.x) < .96 && Math.abs(pt.y) < .92) { k = Math.min(1, Math.max(0, (d - 1.1) / 1.3)); mark.style.transform = `translate(${((pt.x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - pt.y * .5) * innerHeight + Math.sin(W.t * 2.2) * 3).toFixed(1)}px) rotate(45deg)`; } } mark.style.opacity = k.toFixed(2); };
  T.room = () => T.goal?.room || null;
  /* ---- what is said, in turn ---- */
  const voice = w => { const q = who(w); return q?.update && !W.show.has(q.roomId) ? { name: q.name, job: (W.rooms[q.roomId]?.name || (q.roomId === 'between' ? 'In the lift' : 'Own cabin')) + ', by intercom', dept: q.dept } : q; }; // somebody who is not in view is heard all the same, and one is told from where
  let queue = [], gap = 0; T.tell = L => { queue.push(...L); }; T.hush = () => { queue = []; gap = 0; };
  const speak = dt => { if ((gap -= dt) > 0 || !queue.length || W.modal) return; const [w, text, sec] = queue.shift(), q = voice(w), s = sec ?? 2.6 + String(text).length * .055; W.say(q, text, s); gap = s + .5; };
  /* ---- who goes where ---- */
  let stage = null, sent = new Set(), place = new Map(); /* where each was last sent: nobody whose place is still the same is told again, or they would all let go and shuffle whenever something happens */ const muster = () => { const P = T.now.run.posts?.() || {}, now = new Set(); for (const n in P) { const q = who(n); if (!q?.update) continue; now.add(q); const at = JSON.stringify(P[n]); if (sent.has(q) && place.get(q) === at) continue; place.set(q, at); if (W.life?.send(q, { ...P[n], why: 'trouble' }) === false) now.delete(q); /* the story needs them more */ } for (const q of sent) if (!now.has(q)) W.life?.release(q, 'trouble'); sent = now; };
  T.start = (id, o = {}) => { const K = kinds[id]; if (!K || T.now || W.diary.on /* there is a cake, or an orchestra */) return false; const L = K.rooms?.(W) || [], room = o.room || L[Math.floor(Math.random() * L.length)]; if (K.rooms && !room) return false; T.hush(); if (W.gravity?.state === 'off') W.gravity.back(); const now = T.now = { kind: id, name: K.name, room, drill: !!o.drill, t: 0, idle: 0, by: 0, over: 0, at: W.clock?.at }; now.run = K.begin(W, T, now); stage = null; T.helps = 0; return true; };
  T.helped = () => { if (!T.now) return; T.now.idle = 0; T.now.by++; };
  T.done = by => { const n = T.now; if (!n || n.over) return; n.over = .001; n.how = by; n.run.end?.(by); T.log.push({ kind: n.kind, room: n.room, at: W.clock?.at ?? 0, sec: Math.round(n.t), by, drill: n.drill ? 1 : 0 }); save(); };
  T.stop = () => { const n = T.now; if (!n) return; T.hush(); if (!n.over) n.run.end?.('stop'); for (const q of sent) W.life?.release(q, 'trouble'); sent = new Set(); T.now = null; T.calm = 0; show(); };
  T.talk = q => { const n = T.now; if (!n || !q.dept || W.rooms[q.roomId]?.world) return null; return n.run.talk?.(q) ?? null; };
  /* ---- by itself, now and then: never while the visitor is in the middle of something ---- */
  const free = () => !W.diary.on && !W.diary.only && W.started && W.room && !W.room.world && !W.room.outdoors && W.room.id !== 'eva' && W.room.id !== 'airlock' && !W.ride && !W.float && !W.sit && !W.modal && !W.quiet && !W.shot && !W.alert && !W.intro?.active && !W.suited && !W.paws?.on && W.gravity?.state === 'on' && !W.story?.carry?.();
  const due = () => (T.log.some(q => !q.drill) ? 25 + Math.random() * 15 : 11 + Math.random() * 4) * 60; T.next = due();
  T.pick = () => { const L = Object.keys(kinds), l = T.log.filter(q => !q.drill).map(q => q.kind), fresh = L.filter(k => !l.includes(k)), pool = fresh.length ? fresh : L.filter(k => k !== l.at(-1)); return !l.length && kinds.dark ? 'dark' : pool[Math.floor(Math.random() * pool.length)]; };
  W.updates.push((t, dt) => {
    speak(dt); const n = T.now; if (!n) { if (T.mode === 'sometimes' && !DBG && W.started && !W.warming) { T.calm += dt; if (T.calm > T.next && free()) { T.calm = 0; T.next = due(); T.start(T.pick()); } } show(); return; }
    n.t += dt; n.run.update?.(dt, t); if (T.now !== n) return; if (n.over) { n.over += dt; if (n.over > 6) { for (const q of sent) W.life?.release(q, 'trouble'); sent = new Set(); T.now = null; T.calm = 0; T.next = due(); } show(); return; }
    if (n.run.stage !== stage || n.run.again) { stage = n.run.stage; n.run.again = false; muster(); } if (!W.modal) n.idle += dt; if (n.idle > (kinds[n.kind].patience || 200)) { n.idle = (kinds[n.kind].patience || 200) - 25; n.run.crew?.(); } show();
  });
  /* ---- the damage control board ---- */
  T.board = () => { if (T.now) { W.menu('Damage control', T.now.name + (T.now.drill ? ', a drill' : '') + '. ' + (T.goal ? T.goal.go + ': ' + T.goal.at + '.' : ''), [{ t: 'Leave it to the crew', s: 'They have done this before', act: () => { T.now.idle = 1e9; } }, { t: 'Carry on', act: () => { } }]); return; }
    const L = Object.values(kinds).map(k => ({ t: k.drill.t, s: k.drill.s, act: () => { if (!T.start(k.id, { drill: true })) W.say(SHIP, 'Not from where you are standing, I am afraid.'); } })); L.push(T.mode === 'sometimes' ? { t: 'Only when I ask for it', s: 'At the moment things go wrong now and then, by themselves', act: () => { T.mode = 'asked'; save(); W.say(SHIP, 'Then I shall see to it that everything holds. Ask me when you miss it.'); } } : { t: 'Let things go wrong now and then', s: 'At the moment nothing goes wrong unless you ask for it', act: () => { T.mode = 'sometimes'; save(); W.say(SHIP, 'As you like. I did not say when.'); } }); W.menu('Damage control', 'A drill is the real thing with a kettle on.', L); };
  for (const k of Object.values(kinds)) k.install?.(W, T); // whatever a kind keeps aboard every day (lockers, old patches), or has to have ready: built while the ship loads
  { const off = W.gravity?.off; if (off) W.gravity.off = () => { if (T.now && !T.now.over) { W.sfx('deny', .5); W.say(SHIP, 'One thing at a time, please.'); return false; } return off(); }; }
}
