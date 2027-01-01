// Discoveries: what there is to be found aboard, what the visitor has found, and how many are left. The ship is full of small things that nobody points out; this gives them names, once they have been found.
//   W.found.note(id)              this has been found: safe to call as often as one likes, and nothing happens the second time
//   W.found.has(id), W.found.count(), W.found.total
//   W.found.open()                the list (N, the box at the top, or the log)
//   W.found.groups                [{ id, name, sub, L: [discovery], done }], for the list and for the brass counter on deck 2
//   W.found.hint()                one clearer hint from the ship, now and then: { q, t } or { wait: minutes } or { none: text }
// What there is, and how each thing is noticed, is found-list.js: nearly all of it by listening in on what the ship does anyway (W.say, W.mind, W.take, W.use), so that no room has to know about any of this.
// The list on the screen is found-panel.js. What changes aboard when a part of the ship has nothing left to show is found-plate.js.
// Kept with W.store as 'found': { f: { id: the day, counted from 1970, or 0 if it was so before anybody wrote it down }, in the order in which they were found, end: [parts that are done], all: 1 (all of it), 2 (and seen on deck 2), h: { id: 1 } hints given, ht: when the last one was, off: 1 }.
//
// To bring more: export FINDS from your file, as the jobs do (see the head of found-list.js for what one looks like), and add it to MORE. A room's own go to its deck; group: 'all' (or any id of GROUPS) puts one somewhere else. As long as a list is empty nobody hears of it.
import { QS, touch } from './device.js';
import { LIST, BYID } from './rooms/index.js';
import { GROUPS } from './found-list.js';
import { panel } from './found-panel.js';
import { plate } from './found-plate.js';
import { FINDS as galley } from './work-galley.js';
import { FINDS as engine } from './work-engine.js';
import { FINDS as sick } from './work-sick.js';
import { FINDS as beam } from './work-beam.js';
import { FINDS as photo } from './photo.js';
import { FINDS as freighter } from './ev-parts.js';
import { LOFINDS } from './lo-parts.js';
import { RED_FINDS } from './red-folk.js';
export const MORE = [...galley, ...engine, ...sick, ...beam, ...photo, ...freighter.map(q => ({ group: 'ev', ...q })), ...LOFINDS.map(q => ({ ...q, group: 'low' })), ...RED_FINDS];

const DBG = QS.has('debug'), H = Math.hypot, REST = 8 * 60e3 /* between two hints */, MARK = '<svg width="18" height="18" viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" aria-hidden="true">' + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, s = Math.sin(a), c = Math.cos(a); return `<path d="M${(s * 5.6).toFixed(1)} ${(c * 5.6).toFixed(1)}L${(s * 9.8).toFixed(1)} ${(c * 9.8).toFixed(1)}"/>`; }).join('') + '<circle r="2.200"/></svg>';
const plain = s => String(s).replace(/[\u2018\u2019]/g, '\'').replace(/[\u201c\u201d]/g, '"'), list = v => v === undefined ? [] : [].concat(v), today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 864e5); };
const deckOf = id => { const r = BYID[id]; return !r ? 'all' : r.id === 'planet' ? 'camp' : r.world ? 'else' : r.deck ? 'd' + r.deck : 'all'; };
/* what is left of a record once everything that makes no sense has been taken out of it */
export const read = (o, ids) => { o = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; const f = {}, src = o.f && typeof o.f === 'object' && !Array.isArray(o.f) ? o.f : {}; for (const id of Object.keys(src)) if (ids.has(id)) f[id] = Number.isInteger(src[id]) && src[id] > 0 && src[id] < 1e5 ? src[id] : 0; const h = {}; if (o.h && typeof o.h === 'object') for (const id of Object.keys(o.h)) if (ids.has(id)) h[id] = 1; return { f, h, ht: Number.isFinite(o.ht) && o.ht > 0 && o.ht <= Date.now() ? o.ht : 0, end: (Array.isArray(o.end) ? o.end : []).filter(id => GROUPS.some(g => g.id === id)), all: o.all === 2 ? 2 : o.all ? 1 : 0, off: o.off ? 1 : 0 }; };

export function found(W) {
  const $ = i => document.getElementById(i), by = {}, S = W.found = { by }, TOUR = LIST.filter(r => !r.corridor && !r.lift && !r.quiet);
  const mk = (g, q) => { if (by[q.id]) { if (DBG) console.warn('found: twice', q.id); return; } q.by ??= {}; q.g = g; q.said = list(q.by.said).map(s => s instanceof RegExp ? s : plain(s)); g.L.push(by[q.id] = q); };
  S.groups = GROUPS.map(g => { const G = { ...g, L: [] }; for (const [id, room, name, text, hint, ask, how, know] of g.L) mk(G, { id, room, name, text, hint, ask, by: how, know }); return G; });
  for (const q of MORE) if (q?.id && q.name) mk(S.groups.find(g => g.id === (q.group || deckOf(q.room))) || S.groups.at(-1), { ...q, hint: String(q.hint || '').replace(/[^.?!…]$/, '$&.') });
  const ALL = Object.values(by), had = W.store.get('found'), M = S.mem = read(had, new Set(Object.keys(by))), save = () => W.store.set('found', { f: M.f, ...(Object.keys(M.h).length ? { h: M.h, ht: M.ht } : {}), ...(M.end.length ? { end: M.end } : {}), ...(M.all ? { all: M.all } : {}), ...(M.off ? { off: 1 } : {}) });
  for (const q of ALL) Object.defineProperty(q, 'got', { get: () => Object.hasOwn(M.f, q.id) }); for (const g of S.groups) Object.defineProperties(g, { n: { get: () => g.L.filter(q => q.got).length }, done: { get: () => M.end.includes(g.id) } });
  S.total = ALL.length; S.count = () => Object.keys(M.f).length; S.has = id => Object.hasOwn(M.f, id); S.off = v => { if (v !== undefined) { M.off = v ? 1 : 0; news.length = tail.length = 0; save(); } return !!M.off; };
  S.read = o => read(o, new Set(Object.keys(by))); S.lately = n => Object.keys(M.f).filter(id => M.f[id]).slice(-n).reverse().map(id => by[id]); S.day = id => M.f[id] || 0;
  S.rooms = () => [TOUR.filter(r => W.seen.has(r.id)).length, TOUR.length];
  /* has one been where it is? Then there is a hint; if not, only a mark */
  const seenDeck = d => LIST.some(r => r.deck === d && !r.world && W.seen.has(r.id)); S.knows = q => { const f = q.know || q.g.know; if (f) return !!f(W); const r = BYID[q.room]; return r ? r.corridor ? seenDeck(r.deck) : W.seen.has(r.id) : true; };

  /* ---- the box at the top ---- */
  S.bar = () => { const e = $('tour'); if (!e) return; const n = S.count(), [r, R] = S.rooms(); if (!e.firstChild) { e.innerHTML = MARK + '<b></b><span></span>'; e.onclick = () => W.modal ? W.closePanel() : S.open(); } e.children[1].textContent = n; e.children[2].textContent = `of ${S.total} found`; const s = `What you have found: ${n} of ${S.total} things, and ${r} of ${R} compartments visited`; e.title = s; e.setAttribute('aria-label', s); };

  /* ---- found ---- */
  const news = [], tail = []; let shown = 0;
  S.note = (id, o = {}) => { const q = by[id]; if (!q || q.got || W.warming) return false; M.f[id] = o.quiet ? 0 : today(); const g = q.g, whole = !g.done && g.L.every(q => q.got); if (whole) M.end.push(g.id); const all = !M.all && S.groups.every(g => g.done); if (all) M.all = 1; save(); S.bar(); if (!o.quiet && !M.off) { news.push([q, W.t]); if (whole) tail.push(g); if (all) tail.push(null); } return true; };
  S.seenAll = () => { if (M.all === 1) { M.all = 2; save(); } };
  /* what has been said, thought at somebody, or read by them */
  let waits = ALL.filter(q => q.said.length && !q.got); const heard = text => { const t = plain(text); let hit = 0; for (const q of waits) if ((!q.by.if || q.by.if(W)) && q.said.some(s => s instanceof RegExp ? s.test(t) : t.includes(s))) hit = S.note(q.id) || hit; if (hit) waits = waits.filter(q => !q.got); };
  const box = $('say'); { const say = W.say; W.say = (who, text, sec) => { const r = say(who, text, sec); if (waits.length && box?.lastChild && plain(box.lastChild.textContent) === plain(text)) heard(text); /* somebody who is out says nothing (life.js) */ return r; }; }
  if (W.mind) { const mind = W.mind; W.mind = (text, sec) => { const r = mind(text, sec); if (waits.length) heard(text); return r; }; }
  if (W.take) { const take = W.take; W.take = (n, o) => { const it = take(n, o); if (it && o?.text && waits.length) heard(o.text); return it; }; }
  /* things that have been used: matched by room and label, now, and again for what a world brings along when it is folded out */
  const USES = ALL.filter(q => q.by.use), fits = (u, l) => u instanceof RegExp ? u.test(l) : u === l, any = q => q.room === 'cat' || q.room === 'all';
  const tie = i => { for (const q of USES) { if (!any(q) && i.R?.id !== q.room) continue; const fn = typeof i.label === 'function'; if (fn ? any(q) : !fits(q.by.use, i.label)) continue; q.tied = 1; const act = i.act; i.act = function (...a) { let l = i.label; if (fn) try { l = i.label(i); } catch { l = ''; } const r = act.apply(this, a); if (fits(q.by.use, l)) S.note(q.id); return r; }; } };
  plate(W, S); for (const i of W.inter) tie(i); { const use = W.use; W.use = (R, o) => { const i = use(R, o); tie(i); return i; }; }
  if (DBG) for (const q of USES) if (!q.tied && (any(q) && !QS.has('only') || W.rooms[q.room] && !W.rooms[q.room].stub)) console.warn(`found: nothing in "${q.room}" is called ${q.by.use} any more (${q.id})`);

  /* ---- looked at for a moment, from near by, standing still, with nothing in between ---- */
  const LOOKS = ALL.filter(q => q.by.look), V = W.cam.position.constructor, p = new V(), n = new V(), f = new V();
  const inside = (s, x, z) => { if (s.r !== undefined && s.x !== undefined) return H(x - s.x, z - s.z) < s.r; if (s.seg) { const [a, b] = s.seg, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return H(x - a[0] - dx * t, z - a[1] - dz * t) < s.r; } if (!s.q) return false; let g = 0; for (let i = 0; i < 4; i++) { const a = s.q[i], b = s.q[(i + 1) % 4], c = Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])); if (g && c && c !== g) return false; g = c || g; } return true; };
  const open = (R, e, q) => { const F = R.frame, c = Math.cos(F.ry), s = Math.sin(F.ry), l = e.distanceTo(q), N = Math.ceil(l / .12); for (let i = 1; i < N; i++) { const k = i / N; if (l * (1 - k) < .22) break; const X = e.x + (q.x - e.x) * k - F.x, Y = e.y + (q.y - e.y) * k - F.y, Z = e.z + (q.z - e.z) * k - F.z, x = X * c - Z * s, z = X * s + Z * c; for (const o of R.solids || []) if (Y > o.y0 && Y < o.y1 && inside(o, x, z)) return false; } return true; };
  /* is it in the middle of the picture, near enough, seen from the front? A wide thing may be a little to one side */
  const sees = (R, L, e, front) => { const l = p.distanceTo(e); if (l > (L.d || 2.5) || l < .15) return false; const x = (p.x - e.x) / l, y = (p.y - e.y) / l, z = (p.z - e.z) / l; return x * f.x + y * f.y + z * f.z > Math.cos(Math.atan(.20 / l) + (L.wide || .14)) && (!front || -(x * n.x + y * n.y + z * n.z) > .3) && (L.through || open(R, e, p)); };
  const at = (R, L, e) => { W.cam.getWorldDirection(f); if (L.of) { for (const o of L.of(W, R) || []) { o.getWorldPosition(p); p.y += .1; if (sees(R, L, e)) return true; } return false; } const F = R.frame, c = Math.cos(F.ry), s = Math.sin(F.ry); for (const m of L.many || [L]) { p.set(F.x + m.at[0] * c + m.at[2] * s, F.y + m.at[1], F.z - m.at[0] * s + m.at[2] * c); n.set(m.n[0] * c + m.n[2] * s, m.n[1], m.n[2] * c - m.n[0] * s); if (sees(R, L, e, 1)) return true; } return false; };
  const looks = dt => { const R = W.room, still = R && (W.started || DBG) && !W.modal && !W.shot && !W.warming && !W.intro?.active && !W.paws?.on && !W.beaming?.() && (W.dim ?? 1) > .9 && (W.sit || (W.speed || 0) < .35); for (const q of LOOKS) { if (q.got || q.room !== R?.id) continue; q.t = still && at(R, q.by.look, W.cam.position) ? (q.t || 0) + dt : 0; if (q.t >= (q.by.look.sec || 2)) S.note(q.id); } };

  /* ---- what is so, asked now and then. The first time, before anybody has done anything, it only says what was so already ---- */
  const FACTS = ALL.filter(q => q.by.is), facts = (dt, quiet) => { for (const q of FACTS) if (!q.got) { let v = false; try { v = q.by.is(W, dt); } catch (e) { if (DBG) console.warn('found:', q.id, e.message); } if (v) S.note(q.id, { quiet }); } };
  facts(0, 1); let greet = had === undefined && S.count() ? S.count() : 0;

  /* ---- told: one line under the box at the top, when there is a quiet moment for it. Several at once are one line ---- */
  const el = document.createElement('div'); el.id = 'found'; el.setAttribute('role', 'status'); $('hud')?.append(el); { const s = document.createElement('style'); s.textContent = `#found{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(66px,calc(env(safe-area-inset-top) + 58px));display:flex;align-items:flex-start;gap:10px;max-width:min(360px,76vw);padding:8px 2px 8px 10px;font-size:16px;line-height:1.3;color:var(--ink);text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 12px rgba(0,0,0,.85);opacity:0;transform:translateY(-6px);transition:opacity .7s,transform .7s}#found.on{opacity:1;transform:none}#found svg{flex:none;margin-top:1px;color:var(--amber);filter:drop-shadow(0 0 3px rgba(0,0,0,.9))}#found b{display:block;font-weight:600}#found span{color:#cdbfa5;font-size:14px}@media (max-width:760px){#found{font-size:15px}:is(.flying,.diving,.outside) #found{top:max(150px,calc(env(safe-area-inset-top) + 142px))}}@media (prefers-reduced-motion:reduce){#found{transform:none}}`; document.head.append(s); }
  const op = e => +(e?.style.opacity || 0), mind = $('mind'), place = $('place'), calm = () => (W.started || DBG) && (W.dim ?? 1) > .97 && !W.modal && !W.shot && !W.warming && !W.intro?.active && !W.quiet && !W.photo?.on && !W.beaming?.() && op(box) < .4 && op(mind) < .4 && !(innerWidth < 760 && op(place) > .3) && !scene();
  /* scenes that would rather be left alone. What is found on the night watch is only written down */
  const night = () => ['over', 'night', 'dawn'].includes(W.nightwatch?.phase), scene = () => { const c = W.rooms.holo6?.C; return night() || !!W.trouble?.now && !W.trouble.now.over || ['gather', 'play', 'end'].includes(W.concert?.phase) || W.party?.phase === 'party' || W.room?.id === 'holo6' && c && (c.mode !== 'off' || c.busy) || W.dive?.on && W.dive.inn > .3 || !!W.alert; };
  const line = (a, b, sec) => { el.innerHTML = MARK; const d = document.createElement('div'), x = document.createElement('b'), y = document.createElement('span'); x.textContent = a; y.textContent = b; d.append(x, y); el.append(d); el.classList.add('on'); shown = sec; W.sfx('page', .14); };
  const NUM = 'no one two three four five six seven eight nine ten'.split(' '), num = n => NUM[n] || n;
  const tell = L => { const a = L[0].name, k = L.length; line(k > 2 ? `${a}, and ${num(k - 1)} other things` : k > 1 ? `${a}, and ${/^(The|A|An|One|Two|Three|What|Where|Who|Somebody|It|With|In|Always) /.test(L[1].name) ? L[1].name[0].toLowerCase() + L[1].name.slice(1) : L[1].name}` : a, `Found. ${S.count()} of ${S.total}`, 5.2 + .6 * Math.min(3, k)); };
  /* the last thing in some part of the ship: whoever it belongs to has a word to say about it. In person if they are standing there, and otherwise by intercom */
  const SHIP = { name: 'Claude', job: 'Ship', dept: 'command' }, ended = g => { if (!g) return W.say(SHIP, 'You have now found all of it. I have just gone through my own list, to be sure. Would you go to deck two, when it suits you, and look at the counter beside the lift? I have had to count again.', 13); if (!g.by) return W.mind?.(g.end, 9); const [name, job, dept] = g.by, q = W.people.find(q => q.name === name); if (q?.shown && !q.hidden && !q.asleep && W.show.has(q.roomId) && H(q.x - W.p.x, q.z - W.p.z) < 7) return W.say(q, g.end); const R = q && W.rooms[q.roomId]; W.sfx('hail', .13, { p: 1.2 }); W.say(g.id === 'all' || g.id === 'else' ? SHIP : { name, job: g.id === 'lake' ? W.dive?.on ? job : job + ', by radio' : (R && !R.corridor && !R.lift ? R.name + ', ' : '') + (W.room?.outdoors || W.room?.id === 'eva' || W.flight?.on || g.id === 'camp' ? 'by radio' : 'by intercom'), dept }, g.end); };

  let a = 0, b = 0, c = 0, been = W.seen.size; W.updates.push((t, dt) => {
    if (W.warming) return; if ((a += dt) > .2) { looks(a); a = 0; } if ((b += dt) > 1) { facts(b); b = 0; if (W.seen.size !== been) { been = W.seen.size; W.store.set('seen', [...W.seen]); S.bar(); } /* where one has been is remembered at once, or the hints would forget it */ }
    if (shown > 0) { if ((shown -= dt) <= 0 || W.modal) { shown = 0; el.classList.remove('on'); c = -1.4; } return; } if (!news.length && !tail.length && !greet) { c = 0; return; } if (night() || M.off) { news.length = tail.length = greet = 0; return; }
    c = calm() ? c + dt : Math.min(c, 0); if (c < (news.length && t - news[0][1] > 8 ? .1 /* where people chat all evening, the moment between two of them will do */ : .9)) return; if (greet) { line(`${greet === 1 ? 'One thing' : greet + ' things'} you have found already`, touch ? 'There is a list now, in the box above' : 'There is a list now: the box above, or N', 8); greet = 0; return; }
    if (news.length) { const L = news.splice(0).filter(q => W.t - q[1] < 420).map(q => q[0]); c = 0; if (L.length) tell(L); return; } if (c > 1.8 && !W.ride) { c = -2; ended(tail.shift()); } });

  /* ---- for whoever is stuck: the ship has a clearer word, but only one at a time ---- */
  S.hint = () => { const left = REST - (Date.now() - M.ht); if (left > 0) return { wait: Math.max(1, Math.ceil(left / 60e3)) }; const L = ALL.filter(q => !q.got && q.ask && S.knows(q) && !M.h[q.id]); if (!L.length) { const r = TOUR.filter(r => !W.seen.has(r.id) && !r.world), q = r[Math.floor(Math.random() * r.length)]; return { none: S.count() === S.total ? 'There is nothing left for me to give away. I have rather enjoyed it.' : q ? `Everything else that I know about is somewhere you have not been. You have never been in here, for example: ${q.name}, deck ${q.deck}.` : 'I have told you everything that I know. It is more than I ought to have.' }; }
    const near = L.filter(q => q.room === W.room?.id), pool = near.length && Math.random() < .7 ? near : L, q = pool[Math.floor(Math.random() * pool.length)]; M.h[q.id] = 1; M.ht = Date.now(); save(); return { q, t: q.ask }; };
  S.waits = () => Math.max(0, Math.ceil((REST - (Date.now() - M.ht)) / 60e3)); S.hinted = q => !!M.h[q.id];
  /* and she knows how many people there are aboard */
  if (W.story?.asks) { const asks = W.story.asks; W.story.asks = ask => [...asks(ask), ...(S.has('aboard') ? [ask('How many people are there aboard?', M.all === 2 ? 'Four hundred and thirty-one. I have counted you. I hope that you do not mind. You do know your way about.' : 'Four hundred and thirty. Visitors are not in it. They come and go, and I find that I mind less if I have not counted them.')] : [])]; }

  S.open = () => { if (W.modal || W.ride && !W.ride.log && !W.flight?.on && !W.dive?.on || W.intro?.active) return; el.classList.remove('on'); shown = 0; news.length = 0; panel(W, S); };
  S.bar(); return S;
}
