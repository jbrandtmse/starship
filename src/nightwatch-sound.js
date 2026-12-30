// The sounds of a quiet night aboard. What is outside, the lamp and the ice are in night-*.js; the captain's cello is solo in crew-play.js.
import { FX } from './audio-fx.js';
import { rnd } from './audio-synth.js';
const mf = m => 440 * Math.pow(2, (m - 69) / 12);

/* the ship's own bell, struck with felt, somewhere ahead */
FX.nightbell = (a, d, t, p) => { a.modes(d, t, [[262, 5.2, .15], [263.1, 4.6, .11], [524, 3.4, .20], [628, 2.4, .13], [786, 1.8, .08], [1052, 1.3, .07], [1571, .6, .03]], 1, p); a.noise(d, t, .05, { g: .10, F: [['lowpass', 900, .5]] }); };
/* something comes up out of the floor, and is there */
FX.nightrise = (a, d, t, p) => { a.tone(d, t, [58 * p, 74 * p, 74 * p, 60 * p], 2.5, { a: .5, r: .5, g: .13, type: 'triangle', lp: 420 }); a.noise(d, t, 2.4, { a: .4, r: .5, g: .05, pink: 1, am: [[17, 23], .4], F: [['bandpass', [360, 520, 440], 1.2]] }); a.tone(d, t + 2.45, [150, 96], .16, { g: .22, a: .002 }); a.noise(d, t + 2.45, .05, { g: .13, F: [['lowpass', 700, .5]] }); };
/* one raisin into one bowl */
FX.nightplop = (a, d, t, p) => { a.tone(d, t, [620 * p, 410 * p], .07, { g: .20, a: .002 }); a.tone(d, t, 1930 * p, .20, { g: .035, a: .001 }); a.tone(d, t + .10, [560 * p, 400 * p], .05, { g: .06, a: .002 }); };
/* the plate on the far side: down, and up again a little later */
FX.nightclick = (a, d, t, p) => { for (const [q, g] of [[0, 1], [.13, .55]]) { a.noise(d, t + q, .014, { g: .6 * g, a: .0006, F: [['bandpass', 1900 * p, 1.4]] }); a.modes(d, t + q, [[311, .34, .20], [742, .20, .14], [1388, .11, .10], [2240, .05, .06]], g, p); a.tone(d, t + q, [140 * p, 92 * p], .09, { g: .26 * g, a: .001 }); } };
/* somebody has been put out of bed, two decks away, by a very polite turn to port */
FX.nightthud = (a, d, t, p) => { a.tone(d, t, [96 * p, 48 * p], .24, { g: .40, a: .004 }); a.noise(d, t, .20, { g: .20, pink: 1, F: [['lowpass', 260, .6]] }); a.noise(d, t + .34, .42, { a: .1, r: .2, g: .05, F: [['bandpass', [700, 420], .8]] }); };
FX.nightpen = (a, d, t, p) => { let q = t; for (let i = 0; i < 11; i++) { const l = rnd(.05, .15); a.noise(d, q, l, { a: .01, r: .02, g: rnd(.07, .15), am: [[90, 140], .6], F: [['bandpass', [2600 * p, 3900 * p], 1.1]] }); q += l + rnd(.02, .09); } };
FX.nightcloth = (a, d, t, p) => { a.noise(d, t, .62, { a: .10, r: .3, g: .24, pink: 1, F: [['bandpass', [520 * p, 1500 * p, 700 * p], .6]] }); a.noise(d, t + .5, .16, { a: .03, g: .10, F: [['lowpass', 420, .5]] }); };
FX.nightclap = (a, d, t) => { for (let k = 0; k < 3; k++) { let q = t + k * .07; for (let i = 0; i < 9 - k; i++) { a.noise(d, q, .045, { a: .001, g: .26 + .06 * k, F: [['bandpass', 1150 + k * 260 + rnd(-90, 90), 1.3]] }); q += .23 + k * .03 + rnd(-.02, .02); } } };
/* everybody on one deck turning over */
FX.nightturn = (a, d, t, p) => { for (let i = 0; i < 5; i++) { const q = t + rnd(1.6); a.noise(d, q, rnd(.4, .9), { a: .15, r: .3, g: .045, pink: 1, F: [['bandpass', [rnd(420, 700) * p, rnd(700, 1100) * p], .7]] }); } a.tone(d, t + rnd(.6, 1.4), [230, 196, 180], .5, { a: .12, r: .3, g: .012, type: 'triangle', lp: 700 }); };
/* a mouth organ, two reeds at once, a long way down in its range. n: which of the two chords */
FX.nightreed = (a, d, t, p, o) => { const [x, y] = [[55, 62], [53, 60], [50, 57]][(o.n || 0) % 3], L = o.d || 2.2, b = a.filter('bandpass', 760, .7, a.filter('lowpass', 2300, .6, d)); for (const [m, g] of [[x, .20], [y, .15]]) for (const e of [-4, 5]) a.tone(b, t, [mf(m) * .985, mf(m), mf(m), mf(m) * .99], L, { type: 'sawtooth', det: e, a: .16, r: .5, g, am: [5.2, .22], lp: [900, 1700, 1200] }); a.noise(d, t, L, { a: .1, r: .4, g: .012, F: [['bandpass', 2400, .8]] }); };
/* somebody down at the camp, singing to himself with the channel open: three vowels, much joy, and a small loudspeaker. n: which line of it */
export const SONG = [[[60, 1], [64, 1], [67, 1], [69, 1.5], [67, .5], [64, 1], [65, 1], [69, 1], [72, 1], [71, 3]], [[72, 1.5], [71, .5], [69, 1], [67, 2], [64, 1], [65, 1], [64, 1], [62, 1], [60, 3]], [[60, 1], [64, 1], [67, 1], [69, 1.5], [67, .5], [72, 1], [74, 2], [71, 1], [72, 3]]];
FX.nightsing = (a, d, t, p, o) => { const B = .40, out = a.filter('highpass', 430, .7, a.filter('lowpass', 2500, .8, d)), V = [[640, 1080, 2300], [430, 820, 2250], [560, 1500, 2350]]; let q = t; for (const [i, [m, l]] of SONG[(o.n || 0) % SONG.length].entries()) { const f = mf(m - 12) * p * (1 + rnd(-.006, .009)), L = l * B * .96, v = V[i % 3]; for (const [j, g] of [[0, .30], [1, .17], [2, .055]]) a.tone(a.filter('bandpass', v[j] * rnd(.97, 1.03), 7, out), q, [f * (i ? .955 : .93), f, f * 1.004, f * .996], L, { type: 'sawtooth', a: .045, r: .09, g: g * 2.1, vib: [5.4, l > 1.4 ? 34 : 12] }); q += l * B; } a.noise(d, t, q - t, { a: .2, r: .4, g: .010, F: [['bandpass', 1800, .6]] }); };
export const SUNG = SONG.map(l => l.reduce((s, n) => s + n[1], 0) * .40);

