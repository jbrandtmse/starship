// What one hears of nine thousand chairs going up a hill. The tune is hers (evtune, ev-sound.js); here are the people who have picked it up.
//   lohum     a great many people hum it, some of them further off. k 0..1: how many. It waits for the next bar of the engine, as evtune does
//   lolaugh   people laugh, one after the other, on their way up a stair. n: how many   d: how long it takes to get to the last of them
//   lohand    a chair goes from two hands into two others.   lohill   the same, all along the line, on the beat: small, and from everywhere
import { FX } from './audio-fx.js';
import { rnd, cl } from './audio-synth.js';
Object.assign(FX, {
  lohum(a, d, t, p, o) { const k = cl(o.k ?? .5), n = 2 + Math.round(k * 5); for (let i = 0; i < n; i++) { const far = i / n, lp = a.filter('lowpass', 1300 - 700 * far, .5, a.pan(((i * .618) % 1 - .5) * 1.5, d)), g = a.gain((.55 - .28 * far) / Math.sqrt(n), lp); FX.evtune(a, g, t, (p || 1) * (1 + (((i * .377) % 1) - .5) * .012), { p: (p || 1) * (1 + (((i * .377) % 1) - .5) * .012), o: i % 3 === 1 ? 1 : 0 }); } },
  lolaugh(a, d, t, p, o) { const n = o.n ?? 6, L = o.d ?? 1.2; for (let i = 0; i < n; i++) { const s = t + L * i / n + rnd(.18), f0 = (i % 2 ? 210 : 132) * rnd(.86, 1.2) * (p || 1), q = a.pan(rnd(-.8, .8), d), m = 3 + (rnd(4) | 0), g = .30 * rnd(.4, 1) * (1 - .4 * i / n); for (let j = 0; j < m; j++) { const u = s + j * rnd(.150, .185), f = f0 * (1.22 - .07 * j); a.vox(q, u, .105, { f: [f * 1.05, f, f * .92], a: .012, r: .06, g: g * (1 - j * .13), br: .16, vib: [5, 0], F: i % 2 ? [[760, 6, 1], [1250, 8, .5], [2700, 9, .16]] : [[640, 6, 1], [1080, 8, .5], [2450, 9, .14]] }); a.noise(q, u + .09, .05, { a: .01, g: g * .10, F: [['bandpass', 1500, .8]] }); } } },
  lohand(a, d, t, p) { const f = rnd(300, 420) * p; a.modes(d, t, [[f, .055, .20], [f * 2.3, .03, .10], [f * 3.9, .016, .05]]); a.noise(d, t, .012, { g: .12, a: .0008, F: [['bandpass', f * 3, 1]] }); a.noise(d, t + .01, .16, { a: .03, r: .10, g: .055, pink: 1, F: [['bandpass', [700, 1050, 600], .8]] }); },
  lohill(a, d, t, p, o) { const k = o.k ?? .5, n = 4 + (k * 7 | 0); for (let i = 0; i < n; i++) { const f = rnd(420, 900) * p, s = a.filter('lowpass', 2400 - 1500 * i / n, .5, a.pan(rnd(-.9, .9), d)); a.modes(s, t + rnd(.16), [[f, .04, .05], [f * 2.4, .02, .022]], rnd(.4, 1)); } },
});
