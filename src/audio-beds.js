// What one hears in Kitchen Garden, Enlarged: the same garden as always, from below. Everything is a little lower than life and takes a little longer: birds far overhead and slow, a bee like a motorboat, soil settling,
// and somebody whistling behind the wall who does not know that anybody is listening. The same tools as every other scene: see Scene in audio-rooms.js.
import { FX } from './audio-fx.js';
import { rnd, pick, cl } from './audio-synth.js';
const S_ = W => W.rooms?.holo5?.S;
Object.assign(FX, {
  // a drop moves; a drop bursts; a very large one bursts a long way off
  gplip(a, d, t, p) { a.tone(d, t, [210 * p, 330 * p, 520 * p], .13, { g: .30, a: .012 }); a.tone(d, t + .05, [420 * p, 760 * p], .08, { g: .09, a: .008 }); a.noise(d, t, .10, { g: .10, a: .02, F: [['lowpass', 900, .6]] }); },
  gburst(a, d, t, p) { a.tone(d, t, [150 * p, 64 * p], .22, { g: .5, a: .003 }); a.noise(d, t, .30, { g: .42, a: .003, F: [['lowpass', [2600, 520], .5]] }); a.noise(d, t + .02, .34, { g: .12, a: .02, F: [['highpass', 2400, .5]] }); for (let i = 0; i < 7; i++) { const f = rnd(420, 1300); a.tone(d, t + .10 + rnd(.45), [f, f * 1.7], rnd(.03, .07), { g: rnd(.03, .09), a: .004 }); } },
  gboom(a, d, t, p) { a.tone(d, t, [74 * p, 38 * p], 1.5, { g: .55, a: .02 }); a.tone(d, t + .03, [112 * p, 52 * p], .8, { g: .20, a: .02 }); a.noise(d, t, 1.3, { g: .30, a: .03, pink: 1, F: [['lowpass', [420, 130], .5]] }); a.noise(d, t + .30, .9, { g: .06, a: .25, F: [['bandpass', [900, 420], .6]] }); },
  // a thread, and the drops along it: glasses, each filled to a different height
  gstring(a, d, t, p) { a.tone(d, t, [98 * p, 97 * p], 1.6, { g: .22, a: .002, type: 'triangle', lp: 700, vib: [6, 9] }); a.tone(d, t, 196 * p, .9, { g: .08, a: .002 }); a.noise(d, t, .03, { g: .16, F: [['bandpass', 1500, 1]] }); },
  // felt, an eye drawn in, a small hard foot
  gfelt(a, d, t, p) { a.noise(d, t, .22, { g: .34, a: .03, F: [['lowpass', 520 * p, .5]] }); a.noise(d, t + .04, .26, { g: .07, a: .06, F: [['bandpass', 1700, .6]] }); a.tone(d, t, [92, 61], .10, { g: .18, a: .008 }); },
  gblip(a, d, t, p) { a.tone(d, t, [300 * p, 120 * p], .16, { g: .20, a: .006 }); a.noise(d, t, .14, { g: .09, a: .01, F: [['bandpass', [900, 300], 1.4]] }); },
  gtick(a, d, t, p) { for (let i = 0; i < 6; i++) a.noise(d, t + i * .045 + rnd(.012), .010, { g: .13, a: .001, F: [['bandpass', rnd(1500, 2700) * p, 3]] }); },
  gmunch(a, d, t, p) { for (const [k, g] of [[0, .5], [.30, .3], [.58, .22]]) { a.noise(d, t + k, .13, { g: g * .8, a: .006, am: [[60, 38], .8], F: [['bandpass', [1300 * p, 620 * p], .8]] }); a.tone(d, t + k, [150, 82], .10, { g: g * .4, a: .004 }); } },
  // a boot, a hundred metres away and the size of a house; a back door
  gstep(a, d, t, p) { a.tone(d, t, [58 * p, 31 * p], .85, { g: .62, a: .015 }); a.tone(d, t + .02, [97 * p, 44 * p], .4, { g: .20, a: .01 }); a.noise(d, t, .7, { g: .34, a: .02, pink: 1, F: [['lowpass', [300, 90], .5]] }); a.noise(d, t + .12, .8, { g: .07, a: .2, am: [[23, 14], .6], F: [['bandpass', [700, 380], .7]] }); },
  gdoor(a, d, t, p) { a.tone(d, t, [210, 178, 233, 190], 1.1, { a: .3, r: .4, g: .05, type: 'sawtooth', lp: 760, vib: [11, 40] }); a.tone(d, t + 1.35, [70 * p, 40 * p], .9, { g: .6, a: .006 }); a.noise(d, t + 1.35, .6, { g: .34, a: .005, pink: 1, F: [['lowpass', [620, 140], .5]] }); a.tone(d, t + 1.52, 420, .09, { g: .06, a: .003 }); a.noise(d, t + 1.52, .05, { g: .10, F: [['bandpass', 1300, 1.2]] }); },
});
for (let i = 0; i < 6; i++) FX['gring' + i] = (a, d, t, p) => { const f = 392 * p; a.tone(d, t, f, 2.3, { g: .16, a: .004 }); a.tone(d, t, f * 2.71 * (1 + i * .003), 1.1, { g: .045, a: .003 }); a.tone(d, t, f * 5.18, .45, { g: .018, a: .002 }); a.tone(d, t + .01, f * 1.004, 1.8, { g: .06, a: .03 }); }; // six of them, so that they may ring into one another

const WHISTLE = [[[0, .5], [2, .25], [4, .25], [7, .8], [4, .4], [5, .6], [2, 1.1]], [[7, .4], [9, .2], [7, .3], [4, .7], [2, .3], [0, 1.2]], [[4, .3], [4, .3], [5, .3], [7, .9], [12, .5], [11, .3], [7, 1.3]]];
export default { level: .5, make(S, a) {
  const air = S.loop('pink', .055, [['lowpass', 520, .4], ['highpass', 70, .5]]), leaf = S.loop('white', .006, [['bandpass', 1500, .6], ['highpass', 600, .5]], .8, .3), low = S.loop('pink', .05, [['lowpass', 120, .6]], .6, -.2); S.wander(.55, [air.g, .03], [leaf.g, .005], [leaf.f, 480]); S.wander(.3, [low.g, .03]);
  /* the bee: two notes a hair apart and a rough edge, placed where it is and pitched by how fast it comes or goes */
  const x = a.x, pn = x.createStereoPanner(), bg = a.gain(0, pn), lp = a.filter('lowpass', 900, .7, bg); pn.connect(S.out); const o1 = S.osc(74, .5, 'sawtooth', 0, lp), o2 = S.osc(75.3, .4, 'sawtooth', 0, lp), o3 = S.osc(148, .16, 'square', 0, lp), fl = S.osc(21, 9, 'sine', 0, o1.f); void fl; let was = 9;
  const lg = a.gain(0, S.out), lb = a.filter('bandpass', 240, 1.2, lg), l1 = S.osc(118, .5, 'sawtooth', 0, lb); let bee_ = null;
  S.feed = (t, W) => { const G = S_(W), b = G?.folk?.bee, c = W.cam; if (!b || W.room?.id !== 'holo5') { bg.gain.setTargetAtTime(0, t, .2); lg.gain.setTargetAtTime(0, t, .2); return; } const F = W.room.frame, dx = b.p.x + F.x - c.position.x, dy = b.p.y - c.position.y, dz = b.p.z + F.z - c.position.z, d = Math.hypot(dx, dy, dz) || 1, m = c.matrixWorld.elements, side = (dx * m[0] + dy * m[1] + dz * m[2]) / Math.max(1.2, d), v = (was - d) / .1; was = d; const k = 1 + cl(v / 34, -.14, .14), n = b.on ? .82 : 1, g = b.loud * .56 / (1 + Math.pow(d / 3.4, 1.7)); pn.pan.setTargetAtTime(cl(side * .85, -.85, .85), t, .08); bg.gain.setTargetAtTime(g, t, .09); lp.frequency.setTargetAtTime(cl(2600 / (1 + d * .22), 260, 1500), t, .1); o1.f.setTargetAtTime(74 * k * n, t, .07); o2.f.setTargetAtTime(75.4 * k * n, t, .07); o3.f.setTargetAtTime(148.5 * k * n, t, .07);
    const L = G.folk, lz = L.L.p, ld = Math.hypot(lz.x + F.x - c.position.x, lz.y - c.position.y, lz.z + F.z - c.position.z); lg.gain.setTargetAtTime((L.ladyV || 0) * .18 / (1 + ld * ld * .12), t, .05); };
  // birds, a long way up: the same songs as anywhere, but slower and lower, because one is small
  S.every(3.5, 11, t => { const d = S.spot(rnd(.3, .8), undefined, 1.6, 2600), f = rnd(950, 1500), n = 2 + rnd(4) | 0; let q = t; for (let i = 0; i < n; i++) { const g = f * pick([.8, .89, 1, 1.12, 1.33]), l = rnd(.20, .42); a.tone(d, q, [g * .95, g * 1.06, g * .9], l, { a: .06, r: .14, g: .09 }); a.tone(d, q, [g * 1.9, g * 2.1, g * 1.8], l, { a: .06, r: .14, g: .010 }); q += l + rnd(.05, .22); } });
  S.every(9, 26, t => { const d = S.spot(rnd(.4, .8), undefined, 2, 1300); for (const [k, l, r] of [[0, .5, 1], [.62, 1.0, .86], [1.9, .9, .86]]) { a.tone(d, t + k, [265 * r, 276 * r, 268 * r], l, { a: .14, r: .35, g: .12 }); a.noise(d, t + k, l, { a: .14, r: .35, g: .04, F: [['bandpass', 270 * r, 8]] }); } }); // a pigeon, in no hurry
  // soil, as it warms: a crumb lets go of another
  S.every(.9, 3.6, t => { const d = S.spot(rnd(.2, .9), undefined, .3), n = 1 + rnd(4) | 0; for (let i = 0; i < n; i++) { const q = t + i * rnd(.03, .16), f = rnd(420, 1500); a.noise(d, q, rnd(.006, .02), { g: rnd(.05, .16), a: .001, F: [['bandpass', f, 2.4]] }); if (rnd() < .3) a.tone(d, q, [f * .42, f * .3], .04, { g: .05, a: .002 }); } });
  // drops from leaf to leaf
  S.every(2.4, 8, t => { const d = S.spot(rnd(.25, .7), undefined, .5, 3200), f = rnd(240, 520); a.tone(d, t, [f, f * 1.5], .09, { g: .15, a: .006 }); a.noise(d, t, .05, { g: .07, F: [['lowpass', 900, .5]] }); });
  // somebody behind the wall, at work
  S.every(34, 80, t => { const d = S.spot(rnd(.35, .6), rnd(-.7, .7), 2.2, 1500), k = 2 ** (pick([0, -2, -4]) / 12) * 523; let q = t; for (const [n, l] of pick(WHISTLE)) { const f = k * 2 ** (n / 12), L = l * .62; a.tone(d, q, [f * .97, f, f * .995], L, { a: .05, r: .10, g: .10, vib: [5.2, 16] }); a.noise(d, q, L, { a: .05, r: .1, g: .018, F: [['bandpass', f, 12]] }); q += L * .98; } }, 21);
  S.every(40, 95, t => { const d = S.spot(.5, rnd(-.6, .6), 1.8, 700); for (let i = 0; i < 3; i++) { a.noise(d, t + i * 1.3, .34, { a: .05, r: .15, g: .22, F: [['bandpass', [520, 900], .7]] }); a.tone(d, t + i * 1.3 + .33, [88, 60], .14, { g: .22, a: .004 }); } }, 50); // and a spade
} };
