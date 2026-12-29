// The orchestra of the Small Theatre at work: what is on the stand (theatre-score.js), how fast it is wanted (theatre-beat.js) and what it sounds like (theatre-band.js), put together a tenth of a second ahead of the ear.
//   O.load(piece), O.beat(t), O.alone(), O.stop(), O.tick()      O.at: where in the piece one hears it to be, in beats
//   O.see(who)     what a player is doing at the moment that is heard now: { e: the note, on, off, n: how many they have played, hot: 0..1 }. The pictures ask for nothing else, so what one sees is what one hears
// The clock is the page's own. The sound card's clock is laid beside it and followed slowly, because it moves in jumps; with the sound switched off nothing is different, except that one hears nothing.
import { LITE } from './device.js';
import { PLAYERS, score } from './theatre-score.js';
import { Follow } from './theatre-beat.js';
import { WHO } from './theatre-band.js';
const AHEAD = LITE ? .125 : .095, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

export class Orchestra {
  constructor(snd, band, clock = () => performance.now() / 1000) { this.snd = snd; this.band = band; this.clock = clock; this.F = null; this.p = null; this.on = []; this.force = 1; this.rest = {}; this.gain = {}; this.was = 0; this.skew = null; this.lag = .02; this.see_ = Object.fromEntries(PLAYERS.map(w => [w, { q: Array.from({ length: 10 }, () => ({ e: null, on: -99, off: -99, n: 0, v: 0 })), i: 0, n: 0, hot: 0, bow: 1 }])); this.beats = []; this.just = new Map(); this.t = this.clock(); }
  load(p) { this.stop(); this.p = p; this.S = score(p); this.F = new Follow(p.n, p.bpm, this.S.beats); this.next = 0; this.state = 'ready'; for (const w of PLAYERS) { const s = this.see_[w]; s.n = 0; s.i = 0; for (const q of s.q) { q.e = null; q.on = q.off = -99; } } }
  get playing() { return this.state === 'play'; }
  /* heard: the time of whatever is coming out of the loudspeaker just now */
  get heard() { return this.t - this.lag; }
  get at() { return this.F ? this.F.at(this.heard) : 0; }
  beat(t = this.clock()) { if (!this.F || this.state === 'over') return 0; const r = this.F.tap(t); if (r) this.beats.push({ t, r }); if (this.beats.length > 8) this.beats.shift(); if (r === 2) { this.state = 'play'; this.F.t = Math.max(t, this.F.t); } return r; }
  /* by themselves: a little slower at the end of each thought, and at the very end */
  alone() { const S = this.S, p = this.p; this.state = 'play'; this.F.alone(this.clock() + .6, b => { const m = S.marks.findLast(q => q.at <= b + .01), end = m.at + m.bars * S.n - b, all = S.beats - b; return p.bpm * (1 + .012 * Math.sin(b * .7)) * (all <= S.n * 1.5 ? .80 : end <= S.n ? .92 : 1); }); }
  stop(tau = .12) { for (const a of this.on) a.h?.off(0, tau); const t = this.heard; for (const a of this.on) if (a.q.off > t) a.q.off = t; this.on.length = 0; for (const w of PLAYERS) for (const q of this.see_[w].q) if (q.on > t) q.on = q.off = -99; if (this.state) this.state = 'still'; this.F = null; }
  /* everything that begins between two places in the piece */
  go(p0, p1, t) {
    const N = this.S.notes; for (let i = this.on.length - 1; i >= 0; i--) { const a = this.on[i]; if (p1 < a.end) continue; a.h?.off(this.wire(t) + (a.leg ? .03 : 0)); a.q.off = t; this.on.splice(i, 1); }
    while (this.next < N.length && N[this.next].at <= p1) { const e = N[this.next++], W = WHO[e.who], s = this.see_[e.who]; if (this.rest[W[5]]) continue; const v = cl(e.v * this.force, .06, 1.15), sec = 60 / this.F.tempo, last = s.q[s.i], q = s.q[s.i = (s.i + 1) % 10]; s.n++; const joined = e.prev?.leg && last.e === e.prev; if (!joined) s.bow = -s.bow; q.e = e; q.on = t; q.off = Infinity; q.n = s.n; q.v = v; q.bow = s.bow; q.sec = sec * e.l; q.leg = joined;
      const long = e.art === 0, end = e.at + e.l * (e.leg ? 1 : e.l > 1 ? .95 : .90), hs = []; if (this.sounding) for (const m of e.m) { /* on a small machine two players on the very same note are heard as one; both are seen to play it. So they are on a large one when everybody plays at once */ if (LITE || this.band.live.size > 20) { const u = this.just.get(m); if (u && u[0] > t - .03 && u[1] >= v * .55 && e.art === u[2]) continue; this.just.set(m, [t, v, e.art]); } const h = this.band.note(e.who, this.wire(t) + (Math.random() - .3) * .007, m, { v: v * (e.m.length > 1 ? .80 : 1), art: e.art, leg: joined, into: e.into || joined && this.p.bpm < 80 && (e.who === 'vc' || e.who === 'v1') && e.l >= 1 && e.prev.l >= 1 && Math.abs(m - e.prev.m[0]) > 4 /* a hand that has to travel is heard travelling */ ? e.prev?.m[0] : 0, bright: this.bright ?? 1 }); if (h) hs.push(h); }
      const h = hs.length ? { off: (a, b) => { for (const k of hs) k.off(a, b); } } : null; if (e.art === 1) { const d = Math.min(e.l * .55 * sec, .17); h?.off(this.wire(t) + d); q.off = t + d; } else if (e.art === 2) q.off = t + Math.min(.5, e.l * sec); else if (!W4(e.who) || long) this.on.push({ h, end, q, leg: e.leg, e }); }
  }
  get sounding() { return !!(this.band.sum && this.snd.live && this.snd.on); }
  wire(t) { return t + (this.skew ?? 0); } // from the page's clock to the sound card's
  tick() {
    const now = this.clock(), gap = now - this.t; this.t = now; const x = this.snd.x; if (gap > .4 && this.F && !this.sim) { this.F.skip(gap); for (const w of PLAYERS) for (const q of this.see_[w].q) { if (q.on > -9) q.on += gap; if (q.off > -9) q.off += gap; } }
    if (this.sounding) { const d = x.currentTime - now; if (this.skew === null || Math.abs(d - this.skew) > .09) this.skew = d; else this.skew += (d - this.skew) * (d > this.skew ? .20 : .02); const L = x.outputLatency || x.baseLatency || .02; this.lag += (cl(L, 0, .35) - this.lag) * .1; } else { this.skew = null; this.lag += (.005 - this.lag) * .1; }
    if (this.F && this.state === 'play') { this.F.step(now + AHEAD, this.each ??= (a, b, t) => this.go(a, b, t)); if (this.F.pos > this.S.beats + .6) { this.state = 'over'; this.over?.(); } }
  }
  see(w) { const s = this.see_[w], t = this.heard; let b = null; for (const q of s.q) if (q.e && q.on <= t && (!b || q.on > b.on)) b = q; return b; }
  /* how many seconds until this one comes in again: people breathe in before they play */
  due(w) { const L = this.S?.by[w], s = this.see_[w], at = this.at; if (!L || !L.length || !this.playing) return 99; let i = s.d || 0; if (i >= L.length || i && L[i - 1].at > at) i = 0; while (i < L.length && L[i].at < at) i++; s.d = i; return i < L.length ? (L[i].at - at) * 60 / this.F.tempo : 99; }
  soon(w, by) { const s = this.see_[w], t = this.heard; for (const q of s.q) if (q.e && q.on > t && q.on < t + by) return q; return null; }
  /* being looked at: the last beat came so long ago that they hold and wait (0..1) */
  get waiting() { if (!this.playing || this.F.auto) return 0; const x = this.F.late(this.t); return this.F.B + this.F.u >= this.S.beats ? 0 : cl((x - 1.35) * 2.2); }
}
const W4 = w => !WHO[w][0];
