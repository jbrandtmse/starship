// What the gangway sounds like.
//   gangdock   it has found our door: a soft knock in the whole ship, and three clamps   ganghatch  the round door rolls aside   gangoff  the last step, which does not come down again   ganggrip  her floor, or ours, takes hold of one's feet   gangpat  a hand on cloth
//   evgang     what one hears in it all the time (SCENE in audio-rooms.js): cloth that breathes, hoops and ropes, a lamp against its shade, and from the far end her engine. In the middle there is hardly anything, and a fifth that belongs to nobody
import { FX } from './audio-fx.js';
import { rnd, cl } from './audio-synth.js';
import { creak, sits, follow } from './ev-sound.js';
import { OUR, LEN, MID } from './gang-place.js';
export const evgang = { level: .58, make(S, a) {
  const L = S.loop('pink', .060, [['lowpass', 380, .5]], 1, -.5), Q = S.loop('pink', .060, [['lowpass', 340, .5]], .93, .5), silk = S.loop('white', .0042, [['bandpass', 1700, .9]], 1, .2); S.wander(.16, [L.g, .034], [L.f, 120]); S.wander(.13, [Q.g, .034], [Q.f, 110]); S.wander(.42, [silk.g, .0030], [silk.f, 500]);
  const fifth = [S.osc(174.6, 0, 'sine', -.3), S.osc(261.9, 0, 'sine', .3), S.osc(349.6, 0)]; let d = 10, mid = 0;
  const tell = follow(S, .95, (s, i) => { const g = .10 + .62 * Math.pow(cl(d / LEN), 2.2); sits(a, S.spot(g, .1, .9, 260 + 500 * cl(d / LEN)), s, i, 1, 0, 1); });
  S.feed = (t, W) => { d = cl((W.cam?.position?.x ?? OUR.x + 10) - OUR.x, 0, LEN); tell(t, W); const k = Math.exp(-(((d - MID) / 2.6) ** 2)); if (Math.abs(k - mid) > .02) { mid = k; fifth.forEach((o, i) => o.g.setTargetAtTime([.016, .011, .004][i] * k, t, .7)); for (const q of [L, Q]) q.s.playbackRate.setTargetAtTime(1 - .25 * k, t, .8); } };
  S.every(3.5, 11, t => creak(a, S.spot(rnd(.25, .7), rnd(-.9, .9), .4, 3800), t, rnd(190, 430), rnd(.6, 1.2)));
  S.every(6, 17, t => { const q = S.spot(rnd(.3, .7), undefined, .3, 2400), l = rnd(.5, 1.2); a.noise(q, t, l, { a: l * .4, r: l * .5, g: .05, am: [[rnd(7, 13), rnd(4, 8)], .6], F: [['bandpass', [rnd(500, 800), rnd(900, 1500), rnd(400, 700)], .8]] }); }); /* a fold that goes from one side to the other */
  S.every(8, 23, t => { const q = S.spot(rnd(.2, .5), undefined, .5), f = rnd(1500, 2300); a.modes(q, t, [[f, .12, .030], [f * 2.7, .05, .010]]); if (rnd() < .6) a.modes(q, t + rnd(.16, .34), [[f * 1.003, .09, .016]]); }); } };
FX.ganghatch = (a, d, t, p) => { a.modes(d, t, [[310 * p, .12, .16], [742 * p, .07, .09]]); a.noise(d, t + .10, 1.6, { a: .25, r: .5, g: .20, pink: 1, am: [[9 * p, 15 * p, 8 * p], .7], F: [['lowpass', [240 * p, 420 * p, 200 * p], .8]] }); a.tone(d, t + .1, [52 * p, 61 * p, 49 * p], 1.6, { a: .3, r: .4, g: .22 }); a.modes(d, t + 1.72, [[148 * p, .34, .30], [392 * p, .16, .12], [905 * p, .07, .05]]); };
FX.gangdock = (a, d, t, p) => { a.tone(d, t, [64 * p, 41 * p], .5, { g: .34, a: .01 }); a.noise(d, t, .5, { a: .02, r: .35, g: .20, pink: 1, F: [['lowpass', 210, .7]] }); a.modes(d, t + .07, [[212 * p, .5, .10], [534 * p, .25, .05]]); for (const [k, v] of [[1.1, .10], [1.55, .08], [2.05, .09]]) { a.modes(d, t + k, [[690 * p, .08, v], [1560 * p, .04, v * .5]]); a.noise(d, t + k, .05, { g: v * .8, a: .002, F: [['bandpass', 1300, 1.2]] }); } }; /* and then three clamps */
FX.gangoff = (a, d, t, p) => { a.noise(d, t, .9, { a: .2, r: .6, g: .12, F: [['bandpass', [500 * p, 1500 * p, 2600 * p], .8]] }); a.tone(d, t, [196 * p, 262 * p, 294 * p], 1.1, { a: .3, r: .7, g: .05, vib: [4, 5] }); };
FX.ganggrip = (a, d, t, p) => { a.noise(d, t, .6, { a: .25, r: .2, g: .10, F: [['bandpass', [1800 * p, 700 * p], .8]] }); a.tone(d, t, [180 * p, 92 * p], .55, { a: .2, r: .2, g: .10 }); };
FX.gangpat = (a, d, t, p) => { a.noise(d, t, .16, { a: .004, r: .12, g: .5, pink: 1, F: [['lowpass', [900 * p, 300 * p], .8]] }); a.tone(d, t, [110 * p, 78 * p], .14, { a: .004, g: .3 }); a.noise(d, t + .05, .5, { a: .1, r: .35, g: .06, am: [[22, 14], .6], F: [['bandpass', [1500, 900], .9]] }); };
