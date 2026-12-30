// The small sounds of the engine round. Each only says once more what can be seen anyway.
import { FX } from './audio-fx.js';
/* a pump, through a brass rod and half a metre of walnut: a soft knock, and the water after it. p over 1: this one is out of breath */
FX.engpump = (a, d, t, p) => { a.tone(d, t, [92 * p, 58 * p], .11, { g: .34, a: .004 }); a.noise(d, t, .03, { g: .16, F: [['lowpass', 420, .6]] }); a.noise(d, t + .10, .20, { a: .05, r: .10, g: .05, F: [['bandpass', [520, 300], 1.1]] }); if (p > 1.05) a.noise(d, t + .30, .09, { a: .02, g: .06, F: [['bandpass', 1700, 2]] }); };
FX.engknock = (a, d, t, p) => { a.modes(d, t, [[1240, .10, .16], [2980, .05, .07], [410, .06, .22]], 1, p); a.noise(d, t, .008, { g: .22, a: .0008, F: [['bandpass', 2100, 1.2]] }); };
FX.engplink = (a, d, t, p) => { a.tone(d, t, [980 * p, 1680 * p], .07, { g: .16, a: .002 }); a.tone(d, t + .05, [1420 * p, 1890 * p], .05, { g: .06, a: .003 }); a.modes(d, t, [[2350, .5, .03], [3720, .3, .015]], 1, p); };
FX.engdrop = (a, d, t, p) => { a.tone(d, t, [420 * p, 610 * p], .05, { g: .12, a: .004 }); };
FX.engwind = (a, d, t, p) => { for (let i = 0; i < 4; i++) { const q = t + i * .055; a.noise(d, q, .010, { g: .20, a: .001, F: [['bandpass', 2600 * p, 2.4]] }); a.tone(d, q, 760 * p, .012, { g: .05, a: .001 }); } };
FX.engnut = (a, d, t, p) => { a.noise(d, t, .014, { g: .24, a: .001, F: [['bandpass', 1500 * p, 2]] }); a.tone(d, t, [240 * p, 170 * p], .05, { g: .20, a: .002 }); };
FX.engrub = (a, d, t, p) => { a.noise(d, t, .16, { a: .05, r: .06, g: .10, F: [['bandpass', [900 * p, 1500 * p, 1000 * p], 1.6]] }); };
/* the flower opens: her own note, very softly, and what stands over it. n: how many petals */
FX.engflower = (a, d, t, p, o) => { const n = o?.n || 4, F = [116.54, 174.61, 233.08, 293.66, 349.23].slice(0, n); F.forEach((f, i) => { a.tone(d, t + i * .34, [f, f, f], 4.6 - i * .3, { a: .9, r: 2.2, g: .060 / (1 + i * .25) }); a.tone(d, t + i * .34, [f * 2.003, f * 2.003], 3.2, { a: 1.1, r: 1.6, g: .014 }); }); };
FX.englid = (a, d, t, p) => { a.noise(d, t, .5, { a: .1, r: .2, g: .07, F: [['bandpass', [700, 1500, 900], 1.4]] }); a.modes(d, t + .42, [[640, .8, .10], [1530, .5, .05], [2720, .3, .03]], 1, p); };
