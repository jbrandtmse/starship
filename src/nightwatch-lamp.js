// The light, a little after three. Somebody else is up, a long way off, and there is an old lamp under a cloth.
//   lampGame(W, X)     -> { run: a script (nightwatch.js runs it), at(): the visitor stands at our lamp, down(), up(), tick(dt), stop(), first: the first rhythm the visitor sent, on }
// One presses for as long as one likes and as often as one likes, and the other lamp says it back in exactly that rhythm, and then once more with one for themselves. There is no way to get it wrong: whatever is sent comes back. After a while it turns into talk,
// and at the end, when they are nearly gone, what comes is not talk: it is the very first thing that the visitor sent. That is what a visitor takes home, and next time it is how the light out there says hello.
import { LAMP } from './nightwatch-words.js';
import { FX } from './audio-fx.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, CALL = [[.26, 0], [.26, .30], [.85, .30]], END = .95; // seconds of nothing before a phrase counts as finished; more for somebody who takes their time over it (rest)
/* a far lamp makes no sound; the slats of ours do (night-lamp.js). This is only somebody breathing in */
FX.nightglint = (a, d, t, p) => { a.tone(d, t, [1318 * p, 1320 * p], .16, { g: .012, a: .02 }); };
/* what is kept of a rhythm between visits: [on, gap before], in hundredths; and what comes back is checked */
export const pack = s => s.slice(0, 12).map(([a, b]) => [Math.round(cl(a, .08, 4) * 100), Math.round(cl(b, 0, 1.2) * 100)]), unpack = s => Array.isArray(s) && s.length && s.length <= 12 && s.every(q => Array.isArray(q) && q.length === 2 && q.every(v => Number.isFinite(v) && v >= 0 && v <= 400)) ? s.map(([a, b]) => [Math.max(.08, a / 100), b / 100]) : null;
/* short or long is a matter of the company it keeps */
const shape = s => { const m = s.map(q => q[0]), lo = Math.min(...m), hi = Math.max(...m), c = hi > lo * 1.7 ? (lo + hi) / 2 : hi > .5 ? 0 : 9; return m.map(v => v > c ? 'l' : 's').join(''); }, alike = (a, b) => a.length === b.length && (a.length < 2 || shape(a) === shape(b));

export function lampGame(W, X) {
  const S = { on: false, first: null, sent: 0 }, B = W.rooms.bridge, O = () => X.O; let seq = [], down = -1, last = -1, mine = null, play = null, hand = 0, theirs = null, auto = null, ready = false;
  S.glass = 0; S.looked = -99; S.ready = () => ready; S.still = () => ready && !play && !auto && down < 0 && !seq.length; const stand = () => { const s = O().lamp.stand; return s && W.toW(B, s[0], 0, s[1]); };
  S.at = () => { const p = stand(); return !!p && W.room === B && !W.sit && Math.hypot(W.p.x - p.x, W.p.z - p.z) < .95; };
  const grip = () => O().lamp.grip || O().lamp.at;
  const touch = () => { if (hand || W.busy?.() || !grip()) return; if (W.touch(() => { const g = grip(); return (g.clone ? g.clone() : g).setY(g.y - (down >= 0 ? .012 : 0)); }, 'pull', { sec: 1e9, soft: 1, far: 1.7 })) hand = 1; }, letGo = () => { if (!hand) return; hand = 0; W.letGo?.(1); };
  /* ours, by hand */
  S.down = () => { if (!ready || down >= 0 || auto) return; if (play) { play = null; O().ship.show(false); theirs = null; } /* somebody is speaking: they stop, and listen */ touch(); down = W.t; if (!seq.length) mine = null; O().lamp.key(true); };
  S.up = () => { if (down < 0) return; const on = Math.max(.09, W.t - down), gap = seq.length ? cl(down - last, .06, 1.2) : 0; down = -1; last = W.t; seq.push([on, gap]); O().lamp.key(false); S.sent++; if (seq.length >= 12) last = W.t - 2; };
  const rest = () => Math.min(1.9, Math.max(END, ...seq.map(q => q[1] * 1.55), seq.length === 1 ? seq[0][0] * .9 : 0));
  /* a list of flashes, on one lamp or the other. Answers how long it takes */
  const show = (L, key) => { const T = []; let t = 0; for (const [on, gap] of L) { t += gap; T.push([t, true]); t += on; T.push([t, false]); } return { T, t: 0, i: 0, len: t, key }; }, step = (P, dt) => { P.t += dt; while (P.i < P.T.length && P.t >= P.T[P.i][0]) P.key(P.T[P.i++][1]); return P.i < P.T.length; };
  const far = L => { play = show(L, v => { O().ship.show(v); if (v) W.sfx('nightglint', .5); }); return play.len; }, near = L => { auto = show(L, v => O().lamp.key(v)); return auto.len; };
  /* letters are only ever a flicker: how long depends on how much is said, and the same words always look the same */
  const spell = text => { const L = []; let h = 7; for (const c of text.replace(/[^A-Z ]/g, '')) { h = (h * 31 + c.charCodeAt(0)) % 9973; if (c === ' ') { if (L.length) L.at(-1).w = 1; continue; } L.push([h % 3 ? .06 : .17, .07 + (L.at(-1)?.w ? .13 : 0)]); if (h % 2) L.push([h % 5 ? .06 : .15, .06]); } const n = L.length, most = 13; return n > most ? L.filter((_, i) => i % Math.ceil(n / most) === 0) : L; };

  S.tick = dt => { if (!S.on) return; if (down >= 0 && !S.at()) S.up(); if (hand && !S.at()) letGo(); if (play && !step(play, dt)) play = null; if (auto && !step(auto, dt)) auto = null; if (seq.length && down < 0 && W.t - last > rest()) { mine = seq; seq = []; } };
  S.stop = () => { S.on = ready = false; S.glass = 0; seq = []; down = -1; play = auto = mine = null; letGo(); };
  for (const n of ['keyup', 'pointerup', 'pointercancel', 'blur']) addEventListener(n, e => { if (S.on && down >= 0 && !(n === 'keyup' && !['Space', 'Enter'].includes(e.code))) S.up(); });

  const each = (sec, now = 0) => { let n = now; return t => t >= n && (n = t + sec, true); }, think = n => .45 + Math.random() * .75 + Math.min(.5, n * .05) + (Math.random() < .2 ? .8 : 0) /* there is a hand on that lamp as well, and now and then it has to put down a cup first */, one = (L, i) => L[Math.min(i, L.length - 1)], N = t => X.say('Nasser', t), quiet = () => W.t > (W.life.quiet || 0) + .25, still = () => !play && !auto;
  /* until somebody sends something, or has clearly had enough of it. Meanwhile the other one goes on asking, not very often */
  const wait = function* (sec, ask) { let t = 0, n = 0; mine = null; while (!mine && t < sec) { const d = yield 0; if (down < 0 && !seq.length) t += d; if (ask && still() && down < 0 && !seq.length && t > 6 + n * 9) { n++; far(ask); } } const m = mine; mine = null; return m; };
  const chunk = function* (t) { if (t === '...') { yield 2.4; return; } yield far(spell(t)) * .8 + .05; yield N('“' + t + '”') * .74; };
  const says = function* (L) { for (const t of L) yield* chunk(t); };

  /* ---- the whole of it ---- */
  S.run = function* (kept) { const old = unpack(kept.beat), sh = O().ship, back = !!old, ev = W.ev?.kept, us = ev && (ev.n > 0 || ev.chair) ? LAMP.known : null /* they have been alongside for a day, and have a name */; S.on = true; S.first = null; S.sent = 0; S.long = S.got = 0; S.how = 'away'; sh.come(26); yield 7; const call = old || CALL; far(call); yield 2.2 + (old ? play?.len || 0 : 0);
    if (!X.here()) { X.call('Nasser', LAMP.away); let t = 0; const again = each(9, 4); while (!X.here() && t < 75) { t += yield 0; if (still() && again(t)) far(call); } if (!X.here()) { /* they manage */ far(call); X.fact('light', 'without'); yield 20; sh.go(20); S.on = false; return 'without'; } }
    if (sh && O().lamp.ready === false) W.lookAt?.(() => X.q('Nasser').headPos(X.v), 2.4); /* one looks round at whoever speaks; and what has always stood there is there when one looks back */ yield* X.all(back ? (us || LAMP).back.slice(0, 1) : (us || LAMP).see); far(call); W.lookAt?.(() => sh.at, 3.5); yield 2.6; if (back) yield* X.all((us || LAMP).back.slice(1)); yield 1.2; if (!back) { yield* X.all((us || LAMP).cloth); }
    /* the cloth, and the first press */ ready = false; X.goal('A light, outside', 'The old lamp by the glass'); S.want = 'cloth'; let t = 0; const again = each(8, 3); while (S.want === 'cloth') { t += yield 0; if (still() && again(t)) far(call); if (!X.here() && t > 40 || t > 110) { S.want = null; X.goal(null); return yield* alone(sh); } }
    ready = true; X.goal(null); let m = yield* wait(45, call); if (!m) return yield* alone(sh); S.first = m; S.how = 'spoke'; let ex = 0, lastT = null;
    /* copying each other */ for (;;) { const held = m.some(q => q[0] > 2.4), match = lastT && alike(m, lastT); yield think(m.length); if (match && !S.got) { S.got = 1; yield N(LAMP.got) * .8; { far(Array.from({ length: 7 }, (_, i) => [.05, i ? .055 : 0])); yield 1.1; yield N(LAMP.laugh); } } if (held && !S.long) { S.long = 1; N(LAMP.long); yield 2.8; }
      far(m); yield play.len + .35; if (!seq.length && down < 0 && !match && ex < 3) yield N(held && ex ? LAMP.held : one(LAMP.same, ex)) * .9; if (seq.length || down >= 0) { /* they are off again: then it is their turn */ m = yield* wait(20); lastT = null; if (!m || ++ex > 11) break; continue; }
      const s = Math.min(...m.map(q => q[0]), .4), more = m.length < 11 ? [...m, [Math.max(.16, s), Math.max(.24, Math.min(.5, m.at(-1)[1] || .32))]] : m; yield think(2); far(more); lastT = more; yield play.len + .3; if (ex < 2) yield N(LAMP.more[ex]) * .85; if (!ex) yield N(LAMP.yours[0]); ex++; /* for as long as one likes: it turns into talk when the hand has rested for a moment */ if (ex > 11) break; m = yield* wait(ex > 1 ? 4.2 : 20, ex > 1 ? null : more); if (!m) break; }
    if (!X.here()) return yield* leave(sh);
    /* talk */ yield .6; far(spell('ANYBODY UP AT THIS HOUR')); yield N(LAMP.turn); if (!back) { far(spell('ANYBODY UP')); yield 1.5; yield N(LAMP.first); } const T = us ? LAMP.talk3(!!ev.chair) : back ? LAMP.talk2 : LAMP.talk;
    for (const [i, q] of T.entries()) { let a = null; if (S.at()) { yield .2; a = yield* X.pick('Nasser', i ? q.q : LAMP.turn && q.q, q.a.map(o => o[0])); } if (a === null) a = 0; if (!X.here()) return yield* leave(sh); const [, out, L] = q.a[a]; touch(); yield near(spell(out)) + think(3); yield* says(L); yield .4; if (i === 1 && !back || i === 0 && back) yield* glass(sh, us); }
    yield N((us || LAMP).going); yield* says(LAMP.last); yield N(LAMP.bye); /* and once more by hand */ S.want = 'bye'; mine = null; m = yield* wait(14); S.want = null; if (m) { yield think(4); far(m); yield play.len + .8; } sh.go(24); yield 2.4;
    /* not spelling */ far(S.first); yield play.len + .5; if (!back) yield N(LAMP.tune[0][1]); far(S.first); yield play.len + .3; yield N(LAMP.tune[1][1]); yield .8; far(S.first); yield play.len + 2.6; ready = false; letGo(); if (!back) yield* X.all(LAMP.quiet); yield 1; kept.beat = pack(S.first); return 'spoke'; };
  /* and there is a glass on the sill. One sees her, all of her, and then one window with a lamp in it, and that there is somebody at it */
  const glass = function* (sh, us) { yield* says(LAMP.look); yield* X.all(LAMP.hint); S.glass = 1; S.looked = -99; let t = 0; while (S.looked < 0 && t < 14) t += yield 0; if (S.looked > 0) { yield 5.4; sh.wave?.(); yield 2.6; yield N((us || LAMP).wave[0]); let u = 0; while (W.peering?.() && u < 5) u += yield 0; } else { sh.wave?.(); yield N((us || LAMP).wave[1]); } S.glass = 0; yield .6; };
  /* nobody touched it: then somebody else does, quite simply */
  const alone = function* (sh) { S.want = null; ready = false; if (X.here()) { O().lamp.uncover(); yield 1; yield near(CALL) + 1; far(CALL); yield 3; yield* says(['GOOD.', 'SOMEBODY IS UP.']); yield N(LAMP.last[1] === 'GOOD WATCH.' ? LAMP.bye : ''); } else yield 12; sh.go(24); yield 5; return 'without'; }, leave = function* (sh) { ready = false; letGo(); sh.go(24); yield 4; return S.first ? 'spoke' : 'without'; };
  return S;
}
