// A lamp with a door, worked by hand. One presses for as long as one likes and as often as one likes; when nothing has come for a moment, that was it. (On the bridge of the Claude the same thing is nightwatch-lamp.js, and what is kept of a rhythm is the same: pack, unpack.)
//   const G = keying(W, R, X, { label })
//   G.on = true                     the visitor may work it, from the chair beside it or standing at it
//   yield* G.wait(sec, nudge)       what they sent: [[how long, how long after the last], ...] in seconds, or null.   nudge(n) is called when they have been waited for a while
//   G.far(list)  G.near(list)       the other lamp, or this one by itself: gives how long it takes.   G.busy
//   G.spell('WORDS')                letters as a flicker: the same words always look the same
//   G.words(list, say)              yield*: a few words at a time by the other lamp, and somebody reads them out.   G.stop()
import './nightwatch-lamp.js';
import './ev-home-sound.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, END = .95;
export const shape = s => { const m = s.map(q => q[0]), lo = Math.min(...m), hi = Math.max(...m), c = hi > lo * 1.7 ? (lo + hi) / 2 : hi > .5 ? 0 : 9; return m.map(v => v > c ? 'l' : 's').join(''); };
/* what there is to be said about how somebody does it */
export const manner = s => { if (!s?.length) return 'plain'; const m = s.map(q => q[0]), g = s.slice(1).map(q => q[1]), avg = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); if (s.length > 1 && m.at(-1) > 1.5 * avg(m.slice(0, -1))) return 'last'; if (g.length && avg(g) > .48) return 'gaps'; if (avg(m) < .20 && (!g.length || avg(g) < .24)) return 'quick'; return 'plain'; };
export function keying(W, R, X, o = {}) {
  const K = R.K, G = { on: false, sent: 0, first: null }; let seq = [], down = -1, last = -1, mine = null, play = null, hand = null;
  const at = () => K.keyAt(), near = () => W.room === R && Math.hypot(W.p.x - at().x, W.p.z - at().z) < 2.0 && Math.abs(at().y - W.p.y) < 2.4, reach = () => { if (!hand && W.touch(at, 'pull', { sec: 1e9, soft: 1, far: 2.3 })) hand = 1; }, letGo = () => { if (hand) { hand = null; W.letGo?.(1); } };
  G.down = () => { if (!G.on || down >= 0 || play?.near) return; if (play) { play.key(false); play = null; } reach(); down = W.t; if (!seq.length) mine = null; K.key(true); }; G.up = () => { if (down < 0) return; const on = Math.max(.09, W.t - down), gap = seq.length ? cl(down - last, .06, 1.2) : 0; down = -1; last = W.t; seq.push([on, gap]); K.key(false); G.sent++; if (seq.length >= 12) last = W.t - 2; };
  const off = e => { if (down >= 0 && !(e.type === 'keyup' && !['Space', 'Enter'].includes(e.code))) G.up(); }, EV = ['keyup', 'pointerup', 'pointercancel', 'blur']; for (const n of EV) addEventListener(n, off);
  const rest = () => Math.min(1.9, Math.max(END, ...seq.map(q => q[1] * 1.55), seq.length === 1 ? seq[0][0] * .9 : 0)), show = (L, key, near_) => { const T = []; let t = 0; for (const [on, gap] of L) { t += gap; T.push([t, true]); t += on; T.push([t, false]); } play = { T, t: 0, i: 0, key, near: near_, len: t }; return t; };
  G.far = L => show(L, v => { W.ev?.out?.ours?.(v); K.ours?.(v); if (v) W.sfx('nightglint', .5); }); G.near = L => { reach(); return show(L, v => K.key(v), 1); }; Object.defineProperty(G, 'busy', { get: () => !!play || down >= 0 || seq.length > 0 });
  G.spell = text => { const L = []; let h = 7; for (const c of text.replace(/[^A-Z ]/g, '')) { h = (h * 31 + c.charCodeAt(0)) % 9973; if (c === ' ') { if (L.length) L.at(-1).w = 1; continue; } L.push([h % 3 ? .06 : .17, .07 + (L.at(-1)?.w ? .13 : 0)]); if (h % 2) L.push([h % 5 ? .06 : .15, .06]); } const n = L.length, most = 13; return n > most ? L.filter((_, i) => i % Math.ceil(n / most) === 0) : L; };
  const use = X.use(R, { pos: at, r: 2.1, hi: 5, sit: 1, pri: 2.2, touch: 0, verb: 'Press', label: () => typeof o.label === 'function' ? o.label() : o.label, when: () => G.on && near() && !play?.near, act: () => G.down() }); void use;
  G.tick = dt => { if (down >= 0 && !near()) G.up(); if (hand && !near()) letGo(); if (play) { const P = play; P.t += dt; while (P.i < P.T.length && P.t >= P.T[P.i][0]) P.key(P.T[P.i++][1]); if (P.i >= P.T.length && play === P) { play = null; if (P.near && !G.on) letGo(); } } if (seq.length && down < 0 && W.t - last > rest()) { mine = seq; seq = []; } };
  G.wait = function* (sec, nudge) { let t = 0, n = 0; mine = null; while (!mine && t < sec) { const d = yield 0; if (down < 0 && !seq.length) t += d; if (nudge && !G.busy && t > 9 + n * 11) nudge(n++); } const m = mine; mine = null; return m; };
  G.words = function* (L, say) { for (const t of L) { if (t === '...') { yield 2.4; continue; } yield Math.max(.4, G.far(G.spell(t)) * .8) + .1; yield say(t); } };
  let gone = 0; G.stop = () => { if (gone) return; gone = 1; G.on = false; for (const n of EV) removeEventListener(n, off); if (down >= 0) { down = -1; } play?.key(false); play = null; K.key(false); W.ev?.out?.ours?.(false); letGo(); }; X.undo(G.stop); return G; }
