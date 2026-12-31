// What the three days of the voyage have in common (lo-sail.js, lo-post.js, lo-wheel.js): somebody may go home by beam in the middle of a sentence, and come back to it hours later.
//   here()             the visitor is in her kitchen or her wheelhouse
//   say(n, t, sec)     as X.say, a little brisker; while the visitor is away it waits, and so does whoever yields it
//   tube(n, t, job)    the same, by tube or from outside: whoever says it need not be in sight
//   until(fn, sec)     as X.until, but the seconds only count while the visitor is with her
//   all(list, gap)     one after the other
//   hold(fn)           fn puts something into the visitor's hands, now, and again when they come back without it.   hold(null)
const len = t => 1.7 + String(t).length * .052;
export function aboard(X, E, pace = .86) {
  const W = X.W, here = () => E.at === 'home'; let was = here(), back = -9, mine = null, own = 0;
  X.also(function* () { while (true) { yield 0; const h = here(); if (h && !was) { back = W.t + 3.4; if (mine) { yield 2.2; if (mine && here() && !X.has) mine(); } } was = h; } });
  /* somebody else is in the middle of a word of their own: they may finish it */ const other = () => { const q = W.life.quiet || 0; return q > own + .4 && W.t < q - .5; }, free = () => here() && was && W.t > back && !other(), go = f => { const s = f() || .1; own = W.t + s + .5; return s; };
  const later = f => { if (free()) return go(f); const t = W.t; let end = 0; return () => { if (end) return W.t >= end; if (free() || here() && was && W.t > back && W.t > t + 3.5) end = W.t + go(f); return false; }; };
  const say = (n, t, s) => later(() => X.say(n, t, s ?? len(t) * pace + (n === null ? .4 : 0))), tube = (n, t, job) => later(() => { const q = X.q(n), s = len(t) * pace; W.say({ name: q?.name || n, job, dept: 'crew' }, t, s + .5); return s + .25; });
  return { here, say, tube, until: function* (f, sec = 1e9) { let t = 0; while (!f()) { if (t >= sec || X.over) return false; const dt = yield 0; if (E.trip.there()) t += dt; } return true; }, all: function* (l, gap = .15) { for (const [n, t] of l) { yield say(n, t); yield gap; } }, hold: f => { mine = f; f?.(); } };
}
