// What one hears in Small Theatre, No Audience. The same tools as every other scene: see Scene in audio-rooms.js.
// An empty house is never quite quiet: old wood remembers who sat on it, a rope ticks against its neighbour, rain that is not falling runs along a gutter that is not there. The orchestra is theatre-band.js; the sounds of what one can lay hands on are here too, because they belong to the same walls.
import { rnd, pick } from './audio-synth.js';
import { FX } from './audio-fx.js';

/* one pair of hands, in the dark, a long way up */
const palm = (a, d, t, g, p) => { a.noise(d, t, .012, { g: 1.0 * g, a: .0006, F: [['bandpass', 1150 * p, 1.1]] }); a.noise(d, t + .001, .05, { g: .50 * g, a: .0012, F: [['bandpass', 760 * p, .9]] }); a.tone(d, t, [310 * p, 210 * p], .035, { g: .22 * g, a: .001 }); };
Object.assign(FX, {
  onehand(a, d, t, p) { palm(a, d, t, .62, p); },
  /* two metres of iron, shaken by its lower edge: it wobbles first, and then it is weather */
  sheetiron(a, d, t, p, o) { const L = o.d ?? 3.4, M = [[41, .9], [57, 1], [73, .8], [96, .7], [131, .55], [178, .42], [246, .3], [338, .2]]; for (const [f, g] of M) { const q = a.pan(rnd(-.4, .4), d); a.tone(q, t + rnd(.05), [f * .97, f * 1.05, f * .96, f], L * rnd(.7, 1), { a: .12, r: L * .55, g: g * .15, am: [[rnd(5, 8), rnd(7, 11), rnd(3, 5)], .8] }); } a.noise(d, t, L, { a: .08, r: L * .6, g: .85, pink: 1, am: [[9, 13, 6], .7], F: [['lowpass', [420, 900, 300, 120], .7]] }); a.noise(d, t, L * .7, { a: .05, r: L * .4, g: .16, am: [[17, 23, 11], .8], F: [['bandpass', [1700, 2600, 1200], .8]] }); a.tone(d, t, [70, 44, 36], L * .8, { a: .06, r: L * .5, g: .38 }); },
  /* slats under canvas, turned by a handle: it finds its pitch, leans on it, and lets it go */
  windcloth(a, d, t, p, o) { const L = o.d ?? 3.2; for (const [k, g, q] of [[1, .55, 5], [1.51, .30, 6], [2.3, .16, 5]]) a.noise(d, t, L, { a: L * .35, r: L * .5, g, F: [['bandpass', [190 * k, 430 * k, 640 * k, 520 * k, 210 * k], q]] }); a.noise(d, t, L, { a: L * .3, r: L * .45, g: .22, pink: 1, am: [[7, 15, 19, 8], .5], F: [['bandpass', [420, 900, 700, 380], .8]] }); for (let i = 0; i < 7; i++) a.modes(d, t + L * (.06 + i * .13) + rnd(.03), [[540, .05, .018], [1130, .03, .012]], 1, rnd(.9, 1.1)); },
  traplid(a, d, t, p, o) { a.noise(d, t, .5, { a: .1, r: .3, g: .10, am: [[31, 47, 22], .8], F: [['bandpass', [620, 980, 540], 2.2]] }); if (o.shut) { a.tone(d, t + .62, [130, 66, 50], .34, { g: .6, a: .003 }); a.noise(d, t + .62, .12, { g: .40, F: [['lowpass', 560, .6]] }); a.modes(d, t + .62, [[212, .3, .12], [347, .2, .07]]); } else a.modes(d, t + .55, [[180, .22, .10], [290, .16, .05]]); },
  /* wood on brass: everybody is asked to look up */
  rap(a, d, t, p) { for (const k of [0, .14, .30]) { const v = rnd(.96, 1.04) * p; a.modes(d, t + k, [[1480 * v, .05, .16], [2510 * v, .035, .10], [690 * v, .06, .10]], 1); a.noise(d, t + k, .006, { g: .32, a: .0006, F: [['bandpass', 3000, 1]] }); } },
  tipseat(a, d, t, p) { a.noise(d, t, .18, { a: .04, r: .1, g: .10, am: [[33, 52], .7], F: [['bandpass', [900 * p, 640 * p], 2]] }); a.tone(d, t + .16, [128 * p, 82 * p], .10, { g: .30, a: .003 }); a.noise(d, t + .16, .07, { g: .16, F: [['lowpass', 480, .6]] }); },
  sweepfloor(a, d, t, p) { a.noise(d, t, .42, { a: .14, r: .22, g: .16, am: [[60, 90, 70], .35], F: [['bandpass', [1800 * p, 3300 * p, 2300 * p], .8]] }); },
});
const creak = (a, d, t, f) => { let q = t; const n = 5 + rnd(9) | 0; for (let i = 0; i < n; i++) { const v = f * (1 + i * .025) * rnd(.97, 1.03); a.modes(d, q, [[v, .035, .05], [v * 2.3, .02, .025], [v * 3.7, .012, .012]]); q += rnd(.022, .06) * (1 + i * .03); } };
export default { level: .7, make(S, a) {
  const low = S.loop('pink', .055, [['lowpass', 170, .5]]), air = S.loop('pink', .016, [['bandpass', 420, .6]], 1, .2); S.wander(.3, [low.g, .018], [low.f, 30]); S.wander(.5, [air.g, .007], [air.f, 90]);
  /* while somebody conducts, the building holds its breath */ let was = -1; S.feed = (t, W) => { const v = W.rooms?.holo6?.C?.busy ? .35 : 1; if (v === was) return; was = v; low.g.setTargetAtTime(.055 * v, t, 1.2); air.g.setTargetAtTime(.016 * v, t, 1.2); S.hush = v < 1; };
  S.every(9, 27, t => { if (!S.hush) creak(a, S.spot(rnd(.4, .9), undefined, 1.0, 2600), t, rnd(260, 620)); });
  S.every(13, 38, t => { if (S.hush) return; const d = S.spot(rnd(.4, .8), pick([.5, .6, .7]), 1.2, 2200), n = 2 + rnd(3) | 0; for (let i = 0; i < n; i++) a.modes(d, t + i * rnd(.35, .6), [[330, .06, .05], [710, .03, .025]], Math.pow(.7, i)); });
  S.every(21, 58, t => { if (S.hush) return; const d = S.spot(.6, rnd(-.6, .6), 1.4, 1500); for (let i = 0; i < 3; i++) a.tone(d, t + i * .9, [rnd(520, 700), rnd(900, 1300)], .05, { g: .028, a: .003 }); });
  S.every(31, 80, t => { if (!S.hush) a.modes(S.spot(.5, rnd(-.3, .3), 2.2, 1800), t, [[146.8, 1.4, .022], [293.7, .9, .012], [440, .5, .006]]); }); /* and now and then a string, somewhere, remembers a note */
} };
