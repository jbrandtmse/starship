// The orchestra of the red alert. It is large: sections of strings, horns, trombones, voices, drums in four sizes, metal, a bell, one cello that belongs to the captain, the ship's own drive as an instrument, and the thing that calls itself Qwen.
// No recordings. As in the theatre (theatre-band.js) every tone is worked out once from how it is made, by the browser's offline renderer and away from the picture, and then only played back. What is new here: a section is not one string made louder but several players who do not begin quite together, are not quite in tune and do not tremble at the same pace, set out from left to right (two channels, on a phone one);
// and because no two of them ever agree, a long tone does not close in a circle: its end melts into its beginning.
//   const B = new RedBand(snd); yield* B.make(['vh', ...]); B.open(out, hall); const h = B.note('vh', t, 74, { v: .7, to: .9, sec: 2 }); h.off(t2); h.bend(t, 1); B.close(.2); B.free()
//   B.hit('dg', t, v, { pan })   whatever has no pitch       KIND: every kind of tone   WHO: who plays what, how loudly, how open, how much of the hall
// Two nodes for each note; a filter, a level and a way to the hall for each group of players.
import { TAU, cl, mf } from './audio-synth.js';
import { LITE } from './device.js';
import { BOX, Bench, KINDS, saw, struck, string } from './theatre-band.js';
import { CREW_KIND } from './crew-band.js';

let seed = 7; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + (b - a) * r; };
const HI = LITE ? 22050 : 32000, MID = LITE ? 18000 : 24000, LO = LITE ? 14000 : 20000, OAC = () => globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;

/* ---------------------------------------------------------------- what every recipe uses */
const IRS = new Map();
/* the wooden box behind a string, as the sound of one knock on it */
const wood = (x, id) => { const sr = x.sampleRate, n = sr * .07 | 0, b = x.createBuffer(1, n, sr), key = id + sr; let y = IRS.get(key); if (!y) { y = new Float32Array(n); for (const [f, q, g] of BOX[id]()) { if (f > sr * .46) continue; const w = TAU * f / sr, r = Math.exp(-Math.PI * f / q / sr), k = g * f / q * TAU / sr, cw = Math.cos(w), sw = Math.sin(w); let c = 1, s = 0, e = 1; for (let i = 0; i < n; i++) { y[i] += k * e * c; const t = c * cw - s * sw; s = s * cw + c * sw; c = t; e *= r; } } for (let i = 0; i < 80; i++) y[n - 1 - i] *= i / 80; y[0] += .05; IRS.set(key, y); } b.copyToChannel(y, 0); return b; };
const NB = new Map(), noise_ = sr => { let y = NB.get(sr); if (!y) { y = new Float32Array(sr * 1.7 | 0); for (let i = 0; i < y.length; i++) y[i] = Math.random() * 2 - 1; NB.set(sr, y); } return y; };
const hiss = (b, to, t0 = 0) => { const y = noise_(b.x.sampleRate), q = b.x.createBuffer(1, y.length, b.x.sampleRate), s = b.x.createBufferSource(); q.copyToChannel(y, 0); s.buffer = q; s.loop = true; s.connect(to); s.start(t0, rnd(1.6)); return s; };
const wob = (b, hz, ...to) => { const o = b.osc(hz * rnd(.85, 1.15), 'sine'); for (const [p, v] of to) o.connect(b.g(v * (rnd() < .5 ? -1 : 1), p)); return o; }; // something that is never quite steady
const ping = (b, to, f, g, t60, { t = 0, a = .0015, drop = 0, dt = .05 } = {}) => { if (f > b.x.sampleRate * .46) return; const e = b.g(0, to), s = b.osc(f, 'sine', e); if (drop) { s.frequency.setValueAtTime(f * (1 + drop), t); s.frequency.setTargetAtTime(f, t, dt); } e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.setTargetAtTime(0, t + a, t60 / 6.9); };
const puff = (b, to, type, f, q, g, tau, { t = 0, a = .001 } = {}) => { const e = b.g(0, b.bq(type, Math.min(f, b.x.sampleRate * .45), q, to)); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.setTargetAtTime(0, t + a, tau); hiss(b, e); };
/* in every section somebody leads, or the others would now and then put the note out between them */ const part = (p, n, k = .5) => (p ? k : 1) / Math.sqrt(1 + k * k * (n - 1)), beside = (p, n, c, r) => 2 ** ((p ? (p % 2 ? 1 : -1) * Math.ceil(p / 2) * c / n + rnd(-r, r) : 0) / 1200);
const warm = (b, k, to) => { const w = b.x.createWaveShaper(), n = 1025, c = new Float32Array(n), z = Math.tanh(k); for (let i = 0; i < n; i++) { const v = i / (n - 1) * 2 - 1; c[i] = Math.tanh(v * k + .12 * v * v * k) / z; } w.curve = c; w.connect(to); return w; }; // pushed a little too hard: a drum gets a voice that a small loudspeaker can carry

/* ---------------------------------------------------------------- strings, by the desk. o: n players, a how quickly they take hold, late how far apart they begin, top how bright, tre strokes a second (each of them their own) */
const bows = (id, o) => (b, f0) => {
  const { x } = b, sr = x.sampleRate, N = Math.max(2, o.n - (LITE ? 1 : 0)), out = b.g(1, b.d), cv = x.createConvolver(); cv.normalize = false; cv.buffer = wood(x, id); cv.connect(out); const lp = b.bq('lowpass', o.top, .4, cv); lp.connect(b.g(o.dry ?? .22, out)); b.path(lp.frequency, [[0, o.top * .45], [o.a * 2, o.top], [b.T, o.top * .94]]);
  for (let p = 0; p < N; p++) for (const oct of o.oct ? [1, .5] : [1]) {
    const f = f0 * oct * beside(p, N, 15, 3), late = p ? rnd(o.late) : 0, lv = (oct < 1 ? o.oct : 1) * part(p, N), e = b.g(0, lp), s = b.osc(f, b.wave(saw(LITE ? 26 : 40, f, sr, i => (Math.abs(Math.sin(i * Math.PI * rnd(.11, .15))) * .75 + .25) / i ** .95 * rnd(.7, 1.3))), e);
    b.path(s.detune, [[0, -22], [late + .05, 4], [late + .13, 0]]); b.vib((o.vr ?? 5.6) * rnd(.9, 1.12) * b.L, [[s.detune, o.vib * rnd(.7, 1.2)]], .12 + rnd(.12), .5 + rnd(.3)); wob(b, .5, [s.detune, 3.5]);
    b.path(e.gain, [[0, 0], [late, 0], [late + o.a * .5, .55 * lv], [late + o.a * 1.5, lv], [b.T, .95 * lv]]);
    if (o.tre) { const m = b.osc(o.tre * rnd(.88, 1.14), 'triangle'); m.connect(b.g(.42 * lv, e.gain)); }
  }
  const h = b.bq('bandpass', Math.min(sr * .42, o.hiss), .6, b.g(1, out)), hg = b.g(0, h); b.path(hg.gain, [[0, 0], [.01, o.grip], [.07, o.grip * .4], [.2, o.air], [b.T, o.air]]); hiss(b, hg); if (o.tre) wob(b, o.tre, [hg.gain, o.air * .7]);
};
/* the same people, with a short stroke that leaves the string again. The box goes on for a moment without them */
const strokes = (id, o) => (b, f0) => {
  const { x } = b, sr = x.sampleRate, N = Math.max(2, o.n - (LITE ? 1 : 0)), out = b.g(1, b.d), cv = x.createConvolver(); cv.normalize = false; cv.buffer = wood(x, id); cv.connect(out); const lp = b.bq('lowpass', o.top, .5, cv); lp.connect(b.g(o.dry ?? .3, out)); b.path(lp.frequency, [[0, o.top], [.16, o.top * .4], [b.T, o.top * .2]]);
  for (let p = 0; p < N; p++) for (const oct of o.oct ? [1, .5] : [1]) { const f = f0 * oct * beside(p, N, 14, 3), t = p ? rnd(.010) : 0, lv = (oct < 1 ? o.oct : 1) * part(p, N), e = b.g(0, lp), s = b.osc(f, b.wave(saw(LITE ? 28 : 44, f, sr, i => (Math.abs(Math.sin(i * Math.PI * rnd(.10, .16))) * .8 + .2) / i ** .88 * rnd(.7, 1.3))), e); b.path(s.detune, [[0, 26], [t + .03, 4], [t + .08, 0]]); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(lv, t + .006); e.gain.setTargetAtTime(lv * .75, t + .008, .03); e.gain.setTargetAtTime(lv * .10, t + o.len, .022); e.gain.setTargetAtTime(0, t + o.len + .07, .07); }
  puff(b, out, 'bandpass', o.hiss, .7, o.grip, .012); puff(b, out, 'bandpass', o.hiss * .4, .8, o.grip * .6, .02);
};
/* brass, several of them. o: h the row of overtones, F the bells they blow into, a, shut how closed it begins, over how far it opens beyond that at first */
const brass = o => (b, f0) => {
  const { x } = b, sr = x.sampleRate, N = Math.max(2, o.n - (LITE ? 1 : 0)), top = o.top(f0); let to = b.g(1, b.d); for (const [F, db, q] of o.F) to = b.bq('peaking', Math.min(F, sr * .44), q, to, db); to = warm(b, o.push, b.g(1, to)); const lp = b.bq('lowpass', top, .6, to); b.path(lp.frequency, [[0, top * o.shut], [o.a * 1.2, top * (o.over ?? 1.1)], [o.a * 5, top * .85], [b.T, top * .82]]);
  for (let p = 0; p < N; p++) { const f = f0 * beside(p, N, 12, 2), t = p ? rnd(o.late ?? .014) : 0, lv = .72 * part(p, N, .42), e = b.g(0, lp), s = b.osc(f, b.wave(saw(LITE ? 24 : 34, f, sr, i => o.h(i) * rnd(.85, 1.15))), e); b.path(s.detune, [[0, -(o.scoop ?? 40)], [t + o.a * .8, 6], [t + o.a * 2, 0]]); b.path(e.gain, [[0, 0], [t, 0], [t + o.a * .5, .5 * lv], [t + o.a, 1.1 * lv], [t + o.a * 4, .92 * lv], [b.T, .9 * lv]]); wob(b, 4.8, [s.detune, o.vib ?? 2], [e.gain, .02 * lv]); wob(b, .6, [s.detune, 3]); }
  puff(b, to, 'bandpass', o.lip, .8, .16, .018, { a: .006 }); const n = b.g(.006, b.bq('bandpass', Math.min(sr * .4, o.lip * 2), .6, to)); hiss(b, n);
};
/* voices without a word. V: the places where a mouth answers [Hz, how wide, how much] */
const VOW = { oh: [[430, 85, 1], [820, 95, .62], [2500, 170, .34], [3000, 200, .24], [3900, 280, .08]], ah: [[760, 100, 1], [1180, 115, .66], [2750, 170, .32], [3600, 230, .20], [4500, 300, .07]], oo: [[330, 75, 1], [720, 95, .24], [2450, 190, .05], [3300, 260, .03]] };
const voices = (V, o) => (b, f0) => {
  const { x } = b, sr = x.sampleRate, N = Math.max(3, o.n - (LITE ? 2 : 0)), out = b.g(1, b.d), src = b.g(1); for (const [F, w, g] of V) { if (F > sr * .45) continue; src.connect(b.bq('bandpass', F * (o.size || 1), F / w, b.g(g, out))); } src.connect(b.bq('lowpass', f0 * 1.35, .6, b.g(o.chest ?? .28, out)));
  for (let p = 0; p < N; p++) { const f = f0 * beside(p, N, 22, 4), t = p ? rnd(o.late ?? .07) : 0, lv = part(p, N, .32), e = b.g(0, src), s = b.osc(f, b.wave(saw(LITE ? 24 : 34, f, sr, k => k ** -1.05 * rnd(.9, 1.1))), e); b.path(s.detune, [[0, -(o.scoop ?? 50) - rnd(20)], [t + .10, -6], [t + .2, 0]]); b.vib(rnd(4.9, 6.2) * b.L, [[s.detune, o.vib * rnd(.6, 1.3)]], .25 + rnd(.2), .8 + rnd(.3)); wob(b, .7, [s.detune, 6]); b.path(e.gain, [[0, 0], [t, 0], [t + o.a * .6, .55 * lv], [t + o.a * 1.4, lv], [b.T, .96 * lv]]); }
  const br = b.g(0, src); b.path(br.gain, [[0, .02], [.06, .11], [.22, .05], [b.T, .045]]); hiss(b, b.bq('highpass', 900, .5, br));
};
/* one voice: hers begins with a breath, and leans on the end of every note. It sings the Qwen's word, from beginning to end: two short notes and the long one, which goes round until it is allowed to go on */
const ONE = [69, 70, 64], AT = [0, .74, 1.50];
const alone = b => {
  const { x } = b, sr = x.sampleRate, out = b.g(1, b.d), src = b.g(1), V = [[430, 90, 1], [900, 100, .5], [2650, 170, .22], [3400, 230, .14], [4300, 300, .05]], F = V.map(([f, w, g]) => { const q = b.bq('bandpass', f, f / w, b.g(g, out)); src.connect(q); return q; }), ch = b.bq('lowpass', 560, .6, b.g(.34, out)); src.connect(ch);
  const e = b.g(0, src), s = b.osc(mf(69), b.wave(saw(36, 400, sr, k => k ** -1.12)), e), f = s.frequency; f.setValueAtTime(mf(68.2), 0); f.setTargetAtTime(mf(69), .02, .05); f.setTargetAtTime(mf(70), AT[1] - .03, .035); f.setTargetAtTime(mf(64), AT[2] - .06, .055);
  b.path(e.gain, [[0, 0], [.14, .62], [.45, .80], [AT[1] - .03, .60], [AT[1] + .14, .86], [AT[1] + .5, .9], [AT[2] - .05, .62], [AT[2] + .22, 1], [AT[2] + .9, 1.04], [b.T, .95]]); /* the mouth: closed on the first, open on the second, and round again */ b.path(F[0].frequency, [[0, 360], [.3, 430], [AT[1], 460], [AT[1] + .3, 640], [AT[2] - .1, 600], [AT[2] + .4, 420], [b.T, 420]]); b.path(F[1].frequency, [[0, 780], [AT[1], 900], [AT[1] + .3, 1120], [AT[2] + .4, 820], [b.T, 820]]);
  b.vib(5.3 * b.L, [[s.detune, 19]], AT[2] + .35, AT[2] + 1.1, [e.gain, .05]); wob(b, .9, [s.detune, 5]); wob(b, 2.3, [s.detune, 3]); const br = b.g(0, b.bq('bandpass', 1700, .5, out)); b.path(br.gain, [[0, .05], [.09, .03], [.2, .010], [b.T, .012]]); hiss(b, br);
};
/* a plate of steel, and a bow. This is not an instrument that anybody plays: it is what the word sounds like when there are two hundred metres of the one who says it */
const plate = (b, f0) => {
  const { x } = b, out = b.g(1, b.d), R = b.g(1), sh = warm(b, 3, R), mix = b.g(.8, sh), am = b.g(.72, mix), e = b.g(0, am); b.path(e.gain, [[0, 0], [.03, .35], [.10, 1], [.5, .85], [b.T, .8]]); for (const [k, g] of [[1, 1], [1.0035, .7], [.5, .5], [2.003, .25]]) { const s = b.osc(f0 * k, 'sawtooth', b.g(g * .5, e)); b.path(s.detune, [[0, -70], [.06, 12], [.14, 0]]); wob(b, .8, [s.detune, 7]); }
  wob(b, 31, [am.gain, .26]); wob(b, 7.3, [am.gain, .10]); for (const [k, q, g] of [[1, 8, .62], [1.503, 14, .62], [2.27, 15, .85], [2.79, 16, .80], [3.62, 16, .85], [4.47, 18, .75], [5.93, 18, .62], [8.1, 20, .42]]) { if (f0 * k > x.sampleRate * .45) continue; const p = b.bq('bandpass', f0 * k, q, b.g(g, out)); R.connect(p); wob(b, .4, [p.detune, 22]); } R.connect(b.bq('lowpass', f0 * 5, .5, b.g(.20, out))); const n = b.g(.02, b.bq('bandpass', 2900, 1.2, out)); hiss(b, n); wob(b, 31, [n.gain, .014]);
};
/* a wet finger on the rim of a glass, high up. Nearly nothing but the note */
const rim = (b, f0) => { const out = b.g(1, b.d); for (const [r, g, at] of [[1, 1, .5], [1.0016, .5, .8], [2.01, .05, .5], [3.02, .03, .6]]) { const e = b.g(0, out); b.osc(f0 * r, 'sine', e); b.path(e.gain, [[0, 0], [at * .6, g * .7], [at + .2, g], [b.T, g]]); wob(b, 1.1, [e.gain, .12 * g]); } const n = b.g(.010, b.bq('bandpass', f0 * 2, 5, out)); hiss(b, n); };
/* the Corona herself: twelve petals round one note, and each of them comes past in turn */
const corona = (b, f0, c) => { const { x } = b, out = b.g(1, b.d), lp = b.bq('lowpass', Math.min(x.sampleRate * .4, 900 + f0 * 5), .5, out), turn = .5, env = b.g(0, lp); b.path(env.gain, [[0, 0], [.22, .8], [.5, 1], [b.T, 1]]); for (let k = 1; k <= 12; k++) { const f = f0 * k; if (f > x.sampleRate * .42) break; const g = k ** -.75 * (k === 3 || k === 5 ? 1.5 : 1) * .3, e = b.g(g * .6, env); b.osc(f, 'sine', e); const ph = TAU * (k * 5 % 12) / 12 + (c ? 1.6 : 0), q = b.g(g * .38, e.gain); b.osc(turn * (1 + (k % 3)), x.createPeriodicWave(Float32Array.of(0, Math.cos(ph)), Float32Array.of(0, Math.sin(ph))), q); } b.osc(f0 * 1.0045, 'sine', b.g(.12, env)); };

/* ---------------------------------------------------------------- drums. P: how many people, f: how large, M: [ratio, level, seconds to fall sixty decibels] */
const SKIN = [[1, 1, 1], [1.59, .80, .62], [2.14, .72, .50], [2.30, .55, .46], [2.65, .66, .40], [2.92, .52, .36], [3.16, .50, .32], [3.60, .52, .30], [4.06, .44, .26], [4.9, .38, .22], [6.2, .32, .18], [7.7, .24, .14], [9.4, .18, .11]];
const skin = o => b => { const out = b.g(1, b.d), w = warm(b, o.push, b.g(1, out)), k = Math.max(1, o.P - (LITE ? 1 : 0)); for (let p = 0; p < k; p++) { const t = p ? rnd(.004, .013) : 0, d = 2 ** rnd(-.05, .05), g = (p ? .7 : 1) * .55 / Math.sqrt(k); for (const [r, a, t60] of SKIN) ping(b, w, o.f * r * d, a * g * rnd(.8, 1.2) * (r === 1 ? o.deep ?? 1 : 1), o.t60 * t60 * rnd(.85, 1.15), { t, drop: o.drop / r ** .5, dt: .028, a: .0022 }); puff(b, w, 'lowpass', o.f * 9, .7, g * o.thud, .018, { t }); puff(b, out, 'bandpass', o.stick, .9, g * o.click, .007, { t }); puff(b, out, 'bandpass', o.stick * 2.7, .8, g * o.click * .4, .003, { t }); } puff(b, w, 'bandpass', o.f * 4, .6, .10, o.t60 * .10); };
/* wood on wood, and a clock: tick, and a little lower, tock */
const wooden = M => b => { const out = b.g(1, b.d); for (const [f, g, t] of M) ping(b, out, f, g, t, { a: .0006 }); puff(b, out, 'bandpass', 3200, 1, .35, .0018, { a: .0004 }); puff(b, out, 'bandpass', 900, 1, .25, .004, { a: .0006 }); };
/* a rack of black torpedoes, struck with something */
const anvil = b => { const out = b.g(1, b.d); for (const [f, g, t] of [[287, .5, .5], [431, .7, .7], [689, .8, .9], [1042, .65, 1.1], [1327, .5, .9], [1878, .5, .8], [2446, .35, .6], [3110, .3, .5], [4205, .2, .35], [5730, .12, .22]]) for (const k of [1, 1.004]) ping(b, out, f * k * rnd(.995, 1.005), g * .35 * rnd(.7, 1.3), t); puff(b, out, 'bandpass', 2600, .7, .8, .006); puff(b, out, 'lowpass', 300, .7, .6, .02); };
/* a very large sheet: it says nothing at first, and then it says everything */
const sheet = b => { const out = b.g(1, b.d), n = LITE ? 46 : 84; for (let i = 0; i < n; i++) { const u = (i + rnd()) / n, f = 62 * 2 ** (u * 6), a = .015 + Math.min(1, f / 2600) * rnd(.25, .8), g = .22 * (f < 200 ? .9 : 1) / (1 + f / 2600); if (f > b.x.sampleRate * .45) continue; const e = b.g(0, out); b.osc(f, 'sine', e); e.gain.setValueAtTime(0, 0); e.gain.linearRampToValueAtTime(g * .16, .01); e.gain.linearRampToValueAtTime(g * rnd(.5, 1.2), a + .02); e.gain.setTargetAtTime(0, a + .02, rnd(.8, 1.25) * 1.05 / (1 + f / 1800)); } };
const BELL = f => [[.5, .55, 7.5], [1, 1, 6], [1.003, .5, 5], [1.19, .58, 4.4], [1.505, .30, 3.2], [2, .62, 3.6], [2.013, .3, 3], [2.51, .26, 1.9], [2.67, .18, 1.6], [3.01, .30, 1.4], [4.15, .20, .85], [5.42, .12, .5], [6.8, .07, .3]].map(([r, g, t]) => [r, g, t * Math.min(1, 140 / f + .3)]);
/* something small and hard that goes along with everything that runs: on a telephone this is what carries the beat */
const ice = b => { const out = b.g(1, b.d); puff(b, out, 'bandpass', 5200, .8, .8, .010, { a: .0006 }); puff(b, out, 'bandpass', 8200, .7, .5, .016, { a: .001 }); for (const [f, g] of [[3310, .12], [4720, .09], [6150, .06]]) ping(b, out, f * rnd(.98, 1.02), g, .07); };

/* every kind of tone: [recipe, which notes are rendered, sample rate, seconds to settle, seconds that go round (0: it dies by itself, and lasts as long as it took to settle), level, how many of it] */
const TB = { n: 3, a: .040, shut: .16, over: 1.25, push: 1.7, lip: 900, h: i => i ** -.62, top: f => 2600 + f * 3, F: [[180, 3, 1.2], [520, 5, 1.3], [1350, 4, 1.4], [2300, 2, 1.6]] }, HN = { n: 4, a: .058, shut: .22, over: 1.1, push: 1.2, lip: 800, h: i => i ** -.95, top: f => 1500 + f * 2.8, F: [[355, 5, 1.3], [760, 3.5, 1.4], [1500, -2, 1]] }, TP = { n: 3, a: .032, shut: .2, over: 1.3, push: 1.3, lip: 1900, h: i => i ** -.5, top: f => 4200 + f * 1.4, F: [[1250, 7, 1.4], [2400, 4, 1.7]], scoop: 24, vib: 3 };
export const KIND = {
  vh: [bows('vn', { n: 5, a: .075, late: .05, top: 6400, vib: 14, hiss: 4600, grip: .05, air: .012 }), [58, 64, 70, 76, 82, 89], HI, .8, 1.9, 1],
  vp: [bows('vn', { n: 3, a: .12, late: .08, top: 4200, vib: 2, hiss: 4600, grip: .02, air: .016 }), [82], MID, .9, LITE ? 5 : 7.5, 1], // one note that is held for a very long time, without a tremble
  vl: [bows('va', { n: 4, a: .085, late: .05, top: 4600, vib: 12, hiss: 3000, grip: .05, air: .012 }), [47, 53, 59, 65, 71], MID, .8, 1.9, 1],
  lo: [bows('vc', { n: 4, a: .080, late: .05, top: 3000, vib: 9, vr: 5, hiss: 1900, grip: .06, air: .012, oct: .85 }), [34, 39, 44, 49, 54], LO, .8, 2.1, 1.1],
  vt: [bows('vn', { n: 4, a: .05, late: .05, top: 6000, vib: 5, hiss: 4600, grip: .04, air: .020, tre: 12.5 }), [58, 64, 70, 76, 82], HI, .6, 1.6, .95],
  lt: [bows('vc', { n: 4, a: .05, late: .05, top: 3600, vib: 4, hiss: 2300, grip: .05, air: .020, tre: 11.5 }), [40, 46, 52, 58], MID, .6, 1.6, 1],
  ss: [strokes('vc', { n: 4, len: .062, top: 6800, dry: .55, hiss: 2500, grip: 1.3, oct: .7 }), [36, 40, 44, 48, 52, 56, 60, 65], MID, .52, 0, 1.15],
  sh: [strokes('vn', { n: 4, len: .055, top: 7000, hiss: 4300, grip: .8 }), [58, 63, 68, 73, 78, 83, 88], HI, .42, 0, 1],
  hn: [brass(HN), [43, 48, 53, 58, 63, 68, 73], MID, .7, 1.5, 1],
  tb: [brass(TB), [28, 33, 38, 43, 48, 53, 58], MID, .6, 1.5, 1.1],
  tp: [brass(TP), [58, 63, 68, 73, 78, 82], HI, .5, 1.4, .9],
  cm: [voices(VOW.oh, { n: 6, a: .11, vib: 20, late: .06 }), [43, 48, 53, 58, 62], MID, .9, 1.7, 1],
  cw: [voices(VOW.ah, { n: 6, a: .12, vib: 24, size: 1.08 }), [58, 63, 68, 73, 78], MID, .9, 1.7, .95],
  cu: [voices(VOW.oo, { n: 5, a: .16, vib: 17, size: 1.08, chest: .45 }), [58, 64, 70, 76], MID, .9, 1.7, .9],
  so: [alone, [64], MID, 2.9, 2.6, .95],
  bm: [plate, [40, 46, 52, 57, 63, 69], MID, .7, 1.7, 1],
  gl: [rim, [64, 70, 76, 82, 88], MID, 1.1, 2.4, .7],
  en: [corona, [41, 46, 53, 60, 70, 77, 82], MID, .7, 2.6, .9],
  sc: [CREW_KIND.cv[0], [48, 52, 56, 60, 64, 68, 72], MID, .66, 1.15, 1.05, 'theirs'],
  hp: [struck(string(.36, f => cl(1.1 + 330 / f, 1.2, 4.6), .30), { hit: [[f => f * 1.6, .8, .12, .004], [240, 1.2, .14, .012]] }), [36, 43, 50, 57, 64, 71, 78, 86, 94], MID, 2.0, 0, .9, 'theirs'],
  ce: [KINDS.ce[0], [73, 80, 87, 94, 101], HI, 1.4, 0, .7, 'theirs'],
  tm: [struck(() => [[1, 1, 1.9], [1.504, .55, 1.4], [1.742, .22, .8], [2.0, .34, 1.0], [2.245, .14, .6], [2.494, .20, .7], [2.98, .12, .4], [.86, .5, .28]], { drop: .035, a: .003, hit: [[420, .6, .45, .012], [1500, .8, .14, .005]] }), [36, 41, 46], LO, 1.7, 0, 1.25, 'theirs'],
  bl: [struck(BELL, { hit: [[1900, .8, .12, .006]] }), [41, 46, 53], MID, 4.8, 0, 1],
  dg: [skin({ P: 3, f: 54, t60: 1.5, drop: .30, push: 3.4, thud: 2.0, stick: 1300, click: 1.2, deep: .95 }), [0, 1, 2], MID, 1.5, 0, 1.3],
  dm: [skin({ P: 3, f: 98, t60: .85, drop: .22, push: 2.6, thud: 1.5, stick: 1800, click: 1.2 }), [0, 1, 2], MID, .9, 0, 1.15],
  dh: [skin({ P: 2, f: 196, t60: .42, drop: .16, push: 1.7, thud: .9, stick: 2500, click: 1.0 }), [0, 1], HI, .5, 0, 1],
  dw: [wooden([[930, .5, .09], [1490, .4, .06], [2310, .25, .04], [610, .3, .06]]), [0], HI, .16, 0, .8],
  ck: [wooden([[1720, .4, .07], [2630, .5, .05], [3950, .22, .035], [520, .28, .06]]), [0], HI, .16, 0, .8], co: [wooden([[1380, .5, .08], [2120, .4, .05], [3300, .16, .03], [430, .34, .07]]), [0], HI, .16, 0, .8],
  da: [anvil, [0, 1], HI, 1.1, 0, .9], ds: [sheet, [0], MID, 5.2, 0, 1.0], di: [ice, [0, 1], HI, .12, 0, .7] };
/* on a phone every other note of the long ones: what lies between is played a little faster or slower */
if (LITE) for (const k of ['vh', 'vl', 'lo', 'vt', 'hn', 'tb', 'tp', 'cm', 'cw', 'en', 'ss', 'sh', 'sc', 'hp', 'gl', 'bm']) { const L = KIND[k][1]; KIND[k][1] = L.filter((_, i) => i % 2 === (L.length % 2 ? 0 : i < L.length / 2 ? 0 : 1)); KIND[k][4] *= .8; }

/* who plays: [kind, level, how open the tone is when it is loud (Hz), how much of it goes to the hall, how quickly it stops, where (-1..1)] */
export const WHO = {
  vh: ['vh', .62, 9000, .42, .11, -.12], vl: ['vl', .66, 6000, .40, .11, .10], lo: ['lo', .80, 3800, .26, .10, .06], vp: ['vp', .62, 9000, .42, .11, -.12], vt: ['vt', .52, 8000, .42, .10, -.1], lt: ['lt', .66, 4600, .36, .10, .12], ss: ['ss', .98, 0, .24, .06, .14], sh: ['sh', .62, 0, .36, .05, -.16],
  hn: ['hn', .92, 4200, .55, .08, -.24], tb: ['tb', .92, 5200, .42, .07, .24], tp: ['tp', .62, 8000, .48, .06, .12], cm: ['cm', .92, 4200, .60, .14, .10], cw: ['cw', .74, 6500, .62, .16, -.10], cu: ['cu', 1.0, 4000, .62, .22, -.06], so: ['so', .78, 7000, .62, .45, 0], bm: ['bm', 1.25, 5200, .50, .10, 0], gl: ['gl', .42, 6000, .70, .35, .2],
  en: ['en', .95, 5200, .34, .20, 0], sc: ['sc', .92, 5600, .46, .09, .08], hp: ['hp', 1.1, 0, .50, .2, -.3], ce: ['ce', .8, 0, .55, .2, .34], tm: ['tm', 1.5, 0, .46, .12, .1], bl: ['bl', 1.5, 0, .60, .3, -.05] };
/* and what has no pitch */
export const HITS = { dg: [2.3, .34], dm: [2.0, .34, .12], dh: [1.45, .34, -.2], dw: [.9, .4, .3], ck: [.6, .5, -.05], co: [.6, .5, .05], da: [.80, .5, -.1], ds: [.85, .5], di: [.95, .22, .22] };
const SHARE = { vt: 'vh', vp: 'vh', lt: 'vl', cu: 'cw', sh: 'st', ss: 'st', hp: 'st', ce: 'st', tm: 'st', bl: 'st', gl: 'cw', en: 'lo' }; // on a small machine these share a way to the ear

/* one tone, brought to an even level */
export async function tone(k, m) {
  const [make, , sr, A, L0, lev, theirs] = KIND[k], drum = m < 10, two = !LITE && !theirs && !/^(so|gl|en|bl|ck|co|dw|di)$/.test(k), L = L0, T = A + L, n = Math.ceil(T * sr), x = new (OAC())(two ? 2 : 1, n + 2, sr), f = drum ? 440 : mf(m), hp = x.createBiquadFilter(), mer = two ? x.createChannelMerger(2) : null; hp.type = 'highpass'; hp.frequency.value = drum ? 28 : Math.min(60, f * .5); hp.connect(x.destination); /* nothing leans to one side */ mer?.connect(hp);
  for (let c = 0; c < (two ? 2 : 1); c++) { seed = 1013 + m * 37 + k.charCodeAt(0) * 7 + k.charCodeAt(1) + c * 7919; const b = new Bench(x, A, L || A); b.T = T; b.d = x.createGain(); if (two) /* nobody sits only on one side */ for (const o of [0, 1]) { const g = x.createGain(); g.gain.value = o === c ? .90 : .20; b.d.connect(g); g.connect(mer, 0, o); } else b.d.connect(hp); make(b, f, c); }
  const buf = await new Promise((r, j) => { x.oncomplete = e => r(e.renderedBuffer); const p = x.startRendering(); p?.catch?.(j); }), Y = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const i0 = L ? A * sr | 0 : 0, i1 = L ? T * sr | 0 : Math.min(n, sr * .25 | 0); let s = 0; for (const y of Y) for (let i = i0; i < i1; i++) s += y[i] * y[i]; const g = (L ? .16 : .15) * lev / Math.sqrt(s / Math.max(1, (i1 - i0) * Y.length) + 1e-9);
  /* only the ends are touched; how much louder it has to be is written beside it */ const xf = theirs ? sr * .02 | 0 : sr * Math.min(.34, A * .5) | 0, e = Math.round(T * sr), z = Math.round(A * sr); for (const y of Y) if (L) for (let i = 0; i < xf; i++) { const w = (i + 1) / xf, a = theirs ? 1 - w : Math.cos(w * Math.PI / 2), q = theirs ? w : Math.sin(w * Math.PI / 2); y[e - xf + i] = y[e - xf + i] * a + y[z - xf + i] * q; } else for (let i = 0, q = sr * .08 | 0; i < q; i++) y[y.length - 1 - i] *= i / q;
  return { b: buf, f, g, a: z / sr, l: L ? (e - z) / sr : 0 };
}

export class RedBand {
  constructor() { this.bank = {}; this.live = new Set(); this.sum = null; this.turn = 0; }
  /* so much at once, and the page goes on in between: a generator, one short step for each picture */
  *make(want, many = LITE ? 2 : 4) { if (!OAC()) return; const L = []; for (const k of want) for (const m of KIND[k][1]) if (!this.bank[k]?.has(m)) L.push([k, m]); let busy = 0, bad = 0; const n = L.length; let done = 0; while (L.length || busy) { if (this.gone) return; if (busy < many && L.length) { const [k, m] = L.shift(); busy++; tone(k, m).then(q => { if (!this.gone) (this.bank[k] ??= new Map()).set(m, q); }).catch(e => { if (!bad++) console.warn('red: no ' + k + m, e); }).finally(() => { busy--; done++; this.ready = done / n; }); } yield 0; } }
  find(k, m) { const B = this.bank[k]; if (!B) return null; let best = null, bd = 99; for (const r of B.keys()) { const d = Math.abs(r - m); if (d < bd) { bd = d; best = r; } } return best === null ? null : B.get(best); }
  open(snd, out, hall) { this.a = snd; this.x = snd.x; this.sum = snd.gain(1, out); this.hall = hall; this.way = {}; this.live = new Set(); }
  /* every group of players has a level, a filter and a way to the hall, from the first note it plays */
  via(who, W, pitched) { const id = LITE ? SHARE[who] || who : who; return this.way[id] ??= (() => { const a = this.a, e = a.gain(1), p = W[5] && !LITE ? a.pan(W[5], this.sum) : null, w = a.gain(W[3] ?? .4, this.hall), f = pitched && W[2] ? a.filter('lowpass', 1800, .35, e) : null; e.connect(p || this.sum); e.connect(w); return { e, p, w, f, in: f || e, t: 0 }; })(); }
  /* v: how loud, to: how loud at the end of it (sec). art 0 long, 1 short, 2 plucked. leg: it comes out of the one before. into: the note it slides out of. late: how much is left out at the beginning */
  note(who, t, m, { v = .6, to = v, sec = 1, art = 0, leg = 0, into = 0, bright = 1 } = {}) {
    const W = WHO[who]; if (!this.sum || !W) return null; const S = this.find(W[0], who === 'so' ? 64 : m); if (!S) return null; const x = this.x, D = this.via(who, W, 1), s = x.createBufferSource(), e = x.createGain(), long = S.l > 0, r = who === 'so' ? 1 : mf(m) / S.f, g = q => S.g * W[1] * cl(q, .02, 1.6) ** 2; s.buffer = S.b; const G = e.gain; G.setValueAtTime(0, t);
    if (into) { s.playbackRate.setValueAtTime(r * 2 ** (cl(into - m, -7, 7) / 12), t); s.playbackRate.setTargetAtTime(r, t + .015, who === 'lo' ? .16 : .06); } else s.playbackRate.value = r;
    if (long) { s.loop = true; s.loopStart = S.a; s.loopEnd = S.a + S.l; const up = leg || into ? .06 : .010; G.linearRampToValueAtTime(g(v), t + up); if (to !== v && sec > .1) G.linearRampToValueAtTime(g(to), t + Math.max(up + .02, sec)); else if (!art && sec > .8 && who !== 'gl' && who !== 'en' && who !== 'so') { /* nobody holds a note as a wall holds a picture */ G.linearRampToValueAtTime(g(v) * 1.14, t + sec * .45); G.linearRampToValueAtTime(g(v) * .92, t + sec); }
      if (D.f) { const c = q => cl(W[2] * 2 ** (2.6 * (q - .95)) * bright, 260, 15000), F = D.f.frequency; F.setTargetAtTime(c(v), t, .02); if (to !== v) F.setTargetAtTime(c(to), t + .06, sec * .45); } s.start(t, leg || into ? Math.min(.14, S.a * .3) : 0); }
    else { G.linearRampToValueAtTime(g(v), t + .001); if (who === 'hp' || who === 'ce' || who === 'ss' || who === 'sh') { /* a soft touch is a dull one */ const f = this.a.filter('lowpass', cl((who === 'ss' ? 900 : 1200) + mf(m) * 2 + v * v * 10000, 500, 14000), .3, D.in); s.connect(e); e.connect(f); s.start(t); return this.keep({ who, m, t, s, e, f, long, end: t + S.b.duration / r }); } s.start(t); }
    s.connect(e); e.connect(D.in); return this.keep({ who, m, t, s, e, long, r, end: long ? Infinity : t + S.b.duration / r }, W[4] * (art === 1 ? .55 : 1));
  }
  hit(k, t, v = .7, { pan, rate = 1 } = {}) { const H = HITS[k], B = this.bank[k]; if (!this.sum || !B || !H) return null; const L = [...B.values()], S = L[this.turn++ % L.length], x = this.x, D = this.via(k[0] === 'd' ? k : 'ck', [k, 1, 0, H[1], .1, H[2] || 0]), s = x.createBufferSource(), e = x.createGain(); s.buffer = S.b; s.playbackRate.value = rate * (.985 + Math.random() * .03); e.gain.value = S.g * H[0] * v ** 2; let to = D.in, p = null; if (pan !== undefined && !LITE) { p = this.a.pan(cl(pan, -1, 1), to); to = p; } s.connect(e); e.connect(to); s.start(t); return this.keep({ who: k, m: 0, t, s, e, f: p, long: false, end: t + S.b.duration }); }
  keep(h, let_ = .08) { h.off = (q, tau = let_) => { if (h.dead) return; h.dead = 1; const G = h.e.gain; q = Math.max(q, this.x.currentTime + .002); if (q <= h.t + .004) { /* it had not begun yet, and now it does not */ G.cancelScheduledValues(0); G.setValueAtTime(0, 0); G.value = 0; h.end = q + .01; } else { if (G.cancelAndHoldAtTime) G.cancelAndHoldAtTime(q); else { const v = G.value; G.cancelScheduledValues(q); G.setValueAtTime(v, q); } G.setTargetAtTime(0, q, tau); const z = q + tau * 6; if (z < h.end) { h.end = z; G.setTargetAtTime(0, z - .02, .004); } } try { h.s.stop(h.end); } catch { } }; h.bend = (q, n, tau = .09) => { try { h.s.playbackRate.setTargetAtTime((h.r || 1) * 2 ** (n / 12), q, tau); } catch { } }; h.s.onended = () => this.gone_(h); this.live.add(h); return h; }
  gone_(h) { h.s.disconnect(); h.e.disconnect(); h.f?.disconnect(); this.live.delete(h); }
  /* an offline renderer tells nobody when something has ended until all of it is over; and a phone may forget to */ sweep(t) { for (const h of this.live) if (h.end < t - .25) this.gone_(h); }
  nodes() { return (this.sum ? 1 : 0) + Object.values(this.way || {}).reduce((n, w) => n + 2 + !!w.p + !!w.f, 0) + [...this.live].reduce((n, h) => n + 2 + !!h.f, 0); }
  close(tau = .1) { if (!this.sum) return; const S = this.sum, w = this.way, H = [...this.live], t = this.x.currentTime; this.sum = null; for (const h of H) h.off(t, tau); this.live = new Set(); this.way = {}; const end = () => { for (const h of H) try { h.s.disconnect(); h.e.disconnect(); h.f?.disconnect(); } catch { } for (const k in w) for (const n of ['e', 'p', 'w', 'f']) w[k][n]?.disconnect(); S.disconnect(); }; return end; }
  free() { this.gone = 1; this.bank = {}; IRS.clear(); NB.clear(); }
  get weight() { let n = 0; for (const M of Object.values(this.bank)) for (const S of M.values()) n += S.b.length * S.b.numberOfChannels * 4; return n / 1048576; }
}
