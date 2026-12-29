// Following somebody who beats time. Nothing in here makes a sound or a picture, and it runs anywhere: times go in, and what the orchestra makes of them comes out.
//
// The orchestra always knows a little of what is coming: from the last few beats it guesses when the next one will be, and plays towards it. If the beat comes early it hurries, if it comes late it leans back,
// and if none comes it goes on to the next beat, slows down on it, holds whatever it is playing, and waits. So one cannot do it wrong; one can only do it differently.
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const LEAN = .30; // how far past the next beat it still creeps while it waits

export class Follow {
  constructor(n, bpm, beats) { this.n = n; this.bpm = bpm; this.beats = beats; this.t = 0; this.pos = 0; this.P = 60 / bpm; this.u = 1; this.B = -1; this.tau = 0; this.on = 0; this.up = 0; this.taps = 0; this.H = []; this.hi = 0; this.last = -9; this.auto = null; }
  /* somebody beats. Gives back 0: nothing (a finger that bounced), 1: the first one, everybody lifts, 2: and off, 3: a beat like any other, 4: a beat after a long wait */
  tap(t) {
    const d = t - this.last; if (d < .20) return 0; this.last = t; this.taps++;
    if (!this.on) { if (!this.up || t - this.up > 2.6) { this.up = t; return 1; } /* the two that begin it say how fast, and whether each is a beat, a half bar or a bar */ const L = this.n === 3 ? [1, 3] : [1, 2, .5, 4]; let best = 1, bd = 9; for (const u of L) { const e = Math.abs(Math.log(60 * u / d / this.bpm)) + (u === 1 ? 0 : .25); if (e < bd) { bd = e; best = u; } } this.u = best; this.P = this.keep(d); this.on = 1; this.B = 0; this.tau = t; this.t = t; this.pos = -.02; this.H.length = 0; this.hi = 0; return 2; }
    const x = d / this.P, wait = x > 1 + LEAN + .25; if (!wait) this.P = this.keep(this.P + (d - this.P) * (x < .55 ? .22 : .45)); this.B += this.u; /* nobody gets so far ahead that the band could not catch up */ if (this.B > this.pos + 1.25 * this.u) this.B = Math.max(Math.ceil(this.pos / this.u) * this.u, this.B - this.u); if (this.B < this.pos - .6 * this.u) this.B = Math.floor(this.pos / this.u) * this.u; this.tau = t; return wait ? 4 : 3;
  }
  keep(P) { const lo = 60 * this.u / Math.max(168, this.bpm * 1.25), hi = 60 * this.u / Math.min(50, this.bpm * .6); return cl(P, lo, hi); }
  get tempo() { return 60 * this.u / this.P; }
  /* how long since the last beat, in beats of theirs: above 1.3 it is being waited for */
  late(t) { return this.on ? (t - this.tau) / this.P : 0; }
  want(t) { const x = (t - this.tau) / this.P; if (this.B + this.u >= this.beats - .01) return this.B + this.u * x; /* the last beat needs nobody */ return this.B + this.u * (x < 1 ? x : 1 + LEAN * (1 - Math.exp(-(x - 1) / LEAN))); }
  /* nobody there: it plays by itself, at bpm(beat) */
  alone(t, bpm) { this.auto = bpm; this.u = 1; this.on = 1; this.B = 0; this.tau = this.t = this.last = t; this.P = 60 / bpm(0); this.pos = -.02; this.H.length = 0; this.hi = 0; }
  /* on to time t1. each(pos before, pos after, time) is told of every small step */
  step(t1, each) {
    if (!this.on) { this.t = t1; return; } const h = .004; while (this.t < t1 - 1e-6) { const d = Math.min(h, t1 - this.t); if (this.auto && this.pos >= this.B + this.u - .002) { this.B += this.u; this.tau = this.last = this.t; this.P = 60 * this.u / this.auto(this.B); } const w0 = this.want(this.t), w1 = this.want(this.t + d), k = 3.4 / this.P, top = 2.3 * this.u / this.P * d; let m = (w1 - w0) + (w0 - this.pos) * Math.min(1, k * d); m = cl(m, 0, top); const p0 = this.pos; this.pos += m; this.t += d; each?.(p0, this.pos, this.t); }
    const H = this.H, i = this.hi++ % 256; (H[i] ??= [0, 0])[0] = this.t; H[i][1] = this.pos;
  }
  /* where it was at a moment not long ago, or will be in a moment: what is heard now was decided a little earlier */
  at(t) { const H = this.H, n = Math.min(this.hi, 256); if (!n) return this.pos; let a = null, b = null; for (let j = 1; j <= n; j++) { const q = H[(this.hi - j) % 256]; if (q[0] <= t) { a = q; break; } b = q; } if (!a) return b[1]; if (!b) return a[1]; return a[1] + (b[1] - a[1]) * (t - a[0]) / Math.max(1e-6, b[0] - a[0]); }
  /* the page was put away for g seconds: as if they had not been */
  skip(g) { this.t += g; this.tau += g; this.last += g; if (this.up) this.up += g; for (const q of this.H) q[0] += g; }
}
