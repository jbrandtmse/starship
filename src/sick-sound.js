// The sounds of a morning in sickbay: a heart through a stethoscope, a hiccup, a plaster, a spoon.
import { FX } from './audio-fx.js';
import { rnd } from './audio-synth.js';
/* lub, dub: heard through a tube, so nothing above a hum gets as far as the ear */
FX.sickheart = (a, d, t, p) => { a.tone(d, t, [78 * p, 44 * p], .13, { g: .50, a: .006, lp: 240 }); a.tone(d, t + .19, [96 * p, 58 * p], .09, { g: .30, a: .004, lp: 280 }); a.noise(d, t, .30, { a: .02, r: .14, g: .020, pink: 1, F: [['lowpass', 340, .5]] }); };
/* the lid of a throat */
FX.sickhic = (a, d, t, p) => { a.vox(d, t, .10, { f: [240 * p, 470 * p], F: [[620, 5, 1], [1500, 6, .5]], g: .30, br: .20 }); a.noise(d, t + .085, .018, { a: .001, g: .20, F: [['lowpass', 900, .7]] }); };
FX.sickpeel = (a, d, t, p) => { a.noise(d, t, .22, { a: .03, r: .03, g: .16, am: [[70, 160], .7], F: [['bandpass', [1700 * p, 4200 * p], .9]] }); a.noise(d, t + .34, .05, { a: .004, g: .10, F: [['lowpass', 800, .6]] }); };
FX.sickbreath = (a, d, t, p, o) => { const L = o.d || 1.1; a.noise(d, t, L, { a: L * .3, r: L * .5, g: .10, pink: 1, F: [['bandpass', [520 * p, 1150 * p, 480 * p], .7]] }); };
FX.sickscratch = (a, d, t, p) => { let q = t; for (let i = 0; i < 5; i++) { a.noise(d, q, .06, { a: .01, g: rnd(.04, .08), F: [['bandpass', 3000 * p, 1.2]] }); q += rnd(.07, .13); } };
FX.sickdrip = (a, d, t, p) => { a.tone(d, t, [880 * p, 540 * p], .06, { g: .18, a: .002 }); a.tone(d, t, 2300 * p, .22, { g: .025, a: .001 }); };
