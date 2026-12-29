// Ship's time. A day aboard lasts an hour of the visitor's own, so somebody who stays a while sees the watch change, people go to dinner, and the corridors dimmed for the night.
//   W.clock.day, .h            day 413 is the first; hours from 0 to 24, with the minutes behind the point
//   W.clock.at                 hours since midnight on day 0: for "how long ago"
//   W.clock.watch              0 morning (06 to 14), 1 afternoon (14 to 22), 2 night (22 to 06)
//   W.clock.night              0 by day, 1 at night, and the hour in between at either end
//   W.clock.text()             '09:10'
//   W.clock.until(h)           ship's hours until it is next h o'clock
//   W.clock.skip(h, fn)        a fade, and it is h o'clock (the next one); fn runs in the dark
//   W.clock.on(fn)             fn(watch) when the watch changes
// It carries on where it left off. Somebody who has been away for more than six hours comes back to breakfast, as many days later as they were away.
const HOUR = 150, FIRST = 413, wrap = h => (h % 24 + 24) % 24, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function shipTime(W) {
  const ears = [], C = W.clock = { at: FIRST * 24 + 9.17, rate: 1, away: 0 }, watch = h => h >= 6 && h < 14 ? 0 : h >= 14 && h < 22 ? 1 : 2;
  { const k = W.store.get('clock'); if (k && Number.isFinite(k.at) && k.at >= FIRST * 24 && k.at < 1e6) { C.at = k.at; const gone = (Date.now() - (+k.now || 0)) / 36e5; if (gone > 6 && Number.isFinite(gone)) { const days = Math.min(999, Math.max(1, Math.round(gone / 24))); C.away = days; C.at = (Math.floor(k.at / 24) + days) * 24 + 7.5; } } }
  Object.defineProperties(C, { day: { get: () => Math.floor(C.at / 24) }, h: { get: () => wrap(C.at) }, watch: { get: () => watch(C.h) }, night: { get: () => { const h = C.h; return h >= 12 ? ss(21.6, 22.4, h) : 1 - ss(5.4, 6.2, h); } } });
  C.text = (h = C.h) => { const m = Math.floor(h * 60 + 1e-6); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  C.until = h => wrap(h - C.h); C.on = fn => { ears.push(fn); }; let was = C.watch, t0 = 0;
  const save = C.save = () => W.store.set('clock', { at: +C.at.toFixed(3), now: Date.now() }), turn = () => { const w = C.watch; if (w === was) return; was = w; for (const f of ears) f(w); };
  C.set = h => { C.at += wrap(h - C.h); turn(); save(); };
  C.skip = (h, fn) => W.fade(() => { C.set(h); W.skipped = W.t; fn?.(); }, 1.1);
  W.updates.push((t, dt) => { if (W.warming || W.intro?.active) return; C.at += dt * C.rate / HOUR; turn(); if ((t0 += dt) > 20) { t0 = 0; save(); } });
  addEventListener('pagehide', save);
}
