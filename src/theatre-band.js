// The instruments of the Small Theatre, as sounds. No recordings: every tone is worked out once from how the thing is made (a bow on a string and the wooden box behind it, a reed and a tube, a skin and a stick),
// rendered ahead by the browser's own offline renderer, away from the picture, and then only played back. A long note goes round in a circle that closes exactly, so it can be held for as long as somebody forgets to beat time.
//   const B = new Band(sound); await B.prepare(k => { }); B.open(); const h = B.note('v1', t, 67, { v: .7 }); h.off(t2); B.close(); B.free()
// Three nodes for each long note and two for each short one, a filter for each player, a level and a place for each group.
import { TAU, cl, mf } from './audio-synth.js';
import { LITE } from './device.js';

let seed = 5; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * (seed / 2147483647); };
const SR = { hi: LITE ? 25000 : 32000, lo: LITE ? 18000 : 24000 }, SHORT = LITE ? .78 : 1;

/* ---------------------------------------------------------------- wooden boxes: which notes they like. [Hz, how sharply, how much] */
export const box = (low, hill, top, n, s) => { seed = s; const M = low.map(q => [...q]); for (let i = 0; i < n; i++) { const f = hill[0] * Math.pow(hill[1] / hill[0], (i + rnd(.1, .9)) / n); M.push([f, rnd(11, 20), rnd(.7, 1.1) * hill[2]]); } for (let i = 0; i < 9; i++) { const u = (i + rnd()) / 9; M.push([hill[1] * Math.pow(top / hill[1], u), rnd(12, 22), hill[2] * .75 * Math.pow(1 - u, 1.4) * rnd(.7, 1.2)]); } return M; };
export const BOX = {
  vn: () => box([[275, 13, .85], [405, 18, .35], [462, 20, 1], [545, 22, 1.05], [700, 16, .5], [860, 18, .55], [1010, 16, .42], [1190, 16, .5], [1480, 14, .34]], [1900, 3300, .62], 7600, 9, 11),
  va: () => box([[222, 12, .9], [330, 17, .4], [372, 19, 1], [440, 20, 1.05], [590, 16, .6], [745, 16, .55], [920, 15, .5], [1150, 14, .42]], [1450, 2700, .52], 6000, 9, 23),
  vc: () => box([[98, 10, .8], [176, 15, 1.05], [204, 16, 1], [290, 14, .7], [385, 14, .7], [510, 14, .6], [640, 13, .5], [820, 13, .42]], [1000, 2100, .46], 4600, 9, 37),
  cb: () => box([[61, 8, .9], [99, 12, 1.1], [121, 12, 1], [172, 12, .8], [236, 12, .7], [330, 12, .55], [450, 12, .42]], [580, 1300, .36], 2800, 8, 41) };
const IRS = new Map(); // worked out once for each box; whatever is drawn by lot afterwards goes on from the same place
const boxIR = (x, id) => { const n = x.sampleRate * .075 | 0, b = x.createBuffer(1, n, x.sampleRate), y = b.getChannelData(0), had = IRS.get(id + x.sampleRate); if (had) { y.set(had.y); seed = had.seed; return b; } const M = BOX[id](); for (const [f, q, g] of M) { if (f > x.sampleRate * .47) continue; const w = TAU * f / x.sampleRate, r = Math.exp(-Math.PI * f / q / x.sampleRate), k = g * f / q * 6.28 / x.sampleRate; let c = 1, s = 0; const cw = Math.cos(w), sw = Math.sin(w); let e = 1; for (let i = 0; i < n; i++) { y[i] += k * e * c; const t = c * cw - s * sw; s = s * cw + c * sw; c = t; e *= r; } } for (let i = 0; i < 60; i++) y[n - 1 - i] *= i / 60; y[0] += .05; IRS.set(id + x.sampleRate, { y: y.slice(), seed }); return b; };

/* ---------------------------------------------------------------- the bench, for one tone at a time. A: how long it takes to settle, L: how long the circle is after that. Whatever moves in it goes round a whole number of times in L */
export class Bench {
  constructor(x, A, L) { this.x = x; this.A = A; this.L = L; this.T = A + L; this.d = x.destination; }
  q(f) { return Math.max(1, Math.round(f * this.L)) / this.L; }
  g(v, to) { const g = this.x.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  bq(type, f, q, to, db) { const b = this.x.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (db) b.gain.value = db; if (to) b.connect(to); return b; }
  path(p, pts) { p.setValueAtTime(pts[0][1], 0); for (const [t, v] of pts.slice(1)) p.linearRampToValueAtTime(v, t); }
  osc(f, w, to) { const o = this.x.createOscillator(); if (typeof w === 'string') o.type = w; else if (w) o.setPeriodicWave(w); o.frequency.value = f; if (to) o.connect(to); o.start(0); return o; }
  wave(h) { const n = h.length + 1, re = new Float32Array(n), im = new Float32Array(n); h.forEach((v, i) => { im[i + 1] = v; }); return this.x.createPeriodicWave(re, im); }
  noise(to) { const n = Math.round(this.L * this.x.sampleRate), b = this.x.createBuffer(1, n, this.x.sampleRate), y = b.getChannelData(0); for (let i = 0; i < n; i++) y[i] = rnd(-1, 1); const s = this.x.createBufferSource(); s.buffer = b; s.loop = true; s.connect(to); s.start(0); return s; }
  // a tremble that waits before it begins
  vib(k, cents, from, full, ...to) { const o = this.osc(k / this.L, 'sine'), g = this.g(0); this.path(g.gain, [[0, 0], [from, 0], [full, 1]]); o.connect(g); for (const [p, v] of [...to, ...(cents || [])]) { const e = this.g(v); g.connect(e); e.connect(p); } }
}
export const saw = (n, f, sr, fn) => { const h = []; for (let i = 1; i <= n && i * f < sr * .48; i++) h.push(fn(i)); return h; };

/* a bow. The string sticks and slips, which makes a row of overtones; the hair hisses; the box answers */
export const bowed = (id, o) => (b, f0) => {
  const { x } = b, sr = x.sampleRate, cv = x.createConvolver(), out = b.g(1, b.d); cv.normalize = false; cv.buffer = boxIR(x, id); cv.connect(out); const lp = b.bq('lowpass', o.dark, .4, cv), mix = b.g(1, lp); b.path(lp.frequency, [[0, o.dark * .8], [o.a * 2.2, o.top], [b.A, o.top * .92]]);
  for (let p = 0; p < o.n; p++) { const f = b.q(f0) + (p ? (p % 2 ? 1 : -1) * Math.ceil(p / 2) / b.L : 0), hs = saw(46, f, sr, i => (Math.abs(Math.sin(i * Math.PI * .127)) * .75 + .25) / Math.pow(i, .94) * rnd(.75, 1.25)), e = b.g(0, mix), s = b.osc(f, b.wave(hs), e), lv = p ? .52 : 1; b.path(s.detune, [[0, -24 - 8 * p], [.055, 3], [.12, 0]]); b.path(e.gain, [[0, 0], [o.a * .5 + p * .011, .55 * lv], [o.a * 1.5 + p * .016, lv], [b.A, .94 * lv]]); b.vib(o.k[p % o.k.length], [[s.detune, o.vib * (p ? .85 : 1)]], .13 + p * .05, .5 + p * .06, [e.gain, (o.pulse ?? .05) * lv]); const w = b.osc((1 + p) / b.L, 'sine'), wg = b.g(.028 * lv, e.gain); w.connect(wg); }
  // hair on string: a scratch as it takes hold, and then a whisper
  const h = b.bq('bandpass', Math.min(sr * .4, o.hiss), .7, b.g(1, cv)), hg = b.g(0, h); b.path(hg.gain, [[0, 0], [.006, o.grip], [.05, o.grip * .45], [.13, o.air], [b.A, o.air]]); b.noise(hg); };

/* a tube that somebody blows. o.h(i, f): how strong overtone i is; o.F: the notes the tube likes [Hz, dB, Q] */
export const blown = o => (b, f0) => {
  const { x } = b, sr = x.sampleRate, f = b.q(f0), top = o.top(f); let to = b.g(1, b.d); for (const [F, db, q] of o.F || []) to = b.bq('peaking', Math.min(F, sr * .45), q, to, db); const lp = b.bq('lowpass', top, .5, to), e = b.g(0, lp), s = b.osc(f, b.wave(saw(o.n || 24, f, sr, i => o.h(i, f) * rnd(.88, 1.12))), e);
  b.path(lp.frequency, [[0, top * (o.shut ?? .35)], [o.a * 1.6, top], [b.A, top * .95]]); b.path(s.detune, [[0, o.scoop ?? -30], [o.a * .8, (o.scoop ?? -30) * -.12], [o.a * 1.8, 0]]); b.path(e.gain, [[0, 0], [o.a * .45, .5], [o.a, 1.06], [o.a * 2.4, .96], [b.A, .95]]);
  if (o.vib) b.vib(o.vib[0], [[s.detune, o.vib[1]]], .22, .62, [e.gain, o.vib[2]]); { const w = b.osc(1 / b.L, 'sine'); w.connect(b.g(.02, e.gain)); const w2 = b.osc(3 / b.L, 'sine'); w2.connect(b.g(1.6, s.detune)); }
  // breath: a small push at the front of the note, and what does not become tone
  const [bf, bq, air, push] = o.air, n = b.bq('bandpass', Math.min(sr * .42, bf(f)), bq, to), ng = b.g(0, n); b.path(ng.gain, [[0, 0], [.012, push], [.07, air * 1.5], [.16, air], [b.A, air]]); b.noise(ng); if (o.lip) { /* brass speaks a shade late, and says so */ const k = b.g(0, to), z = b.osc(f * .5, 'triangle', k); b.path(k.gain, [[0, 0], [.010, o.lip], [.045, 0]]); void z; } };

/* struck or plucked: overtones that each die in their own time. P: [ratio, level, seconds to fall sixty decibels] */
export const struck = (P, o = {}) => (b, f0) => { const { x } = b, sr = x.sampleRate, out = b.g(1, b.d); let to = out; if (o.box) { const cv = x.createConvolver(); cv.normalize = false; cv.buffer = boxIR(x, o.box); cv.connect(b.g(1, out)); to = cv; const s = b.g(o.plain ?? .4, out); to = b.g(1, cv); to.connect(s); } for (const [r, g, t60] of P(f0)) { const f = f0 * r; if (f > sr * .47) continue; const e = b.g(0, to), s = b.osc(f, 'sine', e); e.gain.setValueAtTime(0, 0); e.gain.linearRampToValueAtTime(g, o.a ?? .002); e.gain.setTargetAtTime(0, o.a ?? .002, t60 / 6.9); if (o.drop) { s.frequency.setValueAtTime(f * (1 + o.drop), 0); s.frequency.exponentialRampToValueAtTime(f, .09); } } for (const [f, q, g, t] of o.hit || []) { const n = b.bq('bandpass', Math.min(sr * .4, typeof f === 'function' ? f(f0) : f), q, to), e = b.g(0, n); e.gain.setValueAtTime(0, 0); e.gain.linearRampToValueAtTime(g, .0012); e.gain.setTargetAtTime(0, .0012, t); b.noise(e); } };
export const string = (pick, base, damp, n = 14) => f => Array.from({ length: n }, (_, i) => { const k = i + 1, B = 4e-5 * Math.max(1, f / 200); return [k * Math.sqrt(1 + B * k * k), Math.abs(Math.sin(k * Math.PI * pick)) / Math.pow(k, 1.05), base(f) / (1 + damp * i)]; });

/* a kazoo is somebody humming through a comb, and it is not a joke */
const kazoo = (b, f0) => { const { x } = b, f = b.q(f0), out = b.g(1, b.d), ws = x.createWaveShaper(), n = 1025, c = new Float32Array(n); for (let i = 0; i < n; i++) { const v = i / (n - 1) * 2 - 1; c[i] = Math.tanh(v * 2.2) * .7 + .3 * Math.sin(v * 9) * Math.exp(-v * v * 1.5) + (v > .35 ? .22 : 0); } ws.curve = c; ws.oversample = '4x'; let to = b.bq('highpass', 260, .6, out); to = b.bq('peaking', 640, 1.4, to, 7); to = b.bq('peaking', 1750, 2.2, to, 9); to = b.bq('peaking', 3100, 2.4, to, 8); to = b.bq('lowpass', 5200, .6, to); ws.connect(to); const e = b.g(0, ws), s = b.osc(f, b.wave([1, .55, .34, .2, .13, .08, .05]), e); b.path(s.detune, [[0, -140], [.07, 12], [.13, 0]]); b.path(e.gain, [[0, 0], [.03, .5], [.07, .95], [b.A, .85]]); b.vib(6, [[s.detune, 24]], .20, .55, [e.gain, .10]); const w = b.g(0, to); b.path(w.gain, [[0, 0], [.03, .05], [b.A, .02]]); b.noise(b.bq('bandpass', 2600, .8, w)); };

/* every kind of tone: [recipe, which notes are rendered (whatever lies between is played a little faster or slower), sr, seconds to settle, seconds of circle (0: it dies by itself), level] */
export const KINDS = {
  vn: [bowed('vn', { n: 2, a: .055, dark: 1500, top: 6800, hiss: 4200, grip: .34, air: .040, vib: 13, k: [6, 7] }), [57, 61, 65, 69, 73, 77, 81, 85, 89], 'hi', .62, 1.10, 1],
  va: [bowed('va', { n: 1, a: .060, dark: 1200, top: 6000, hiss: 3300, grip: .32, air: .040, vib: 12, k: [6] }), [54, 58, 62, 66, 70, 75], 'hi', .62, 1.10, 1],
  vc: [bowed('vc', { n: 1, a: .068, dark: 800, top: 4800, hiss: 2400, grip: .34, air: .036, vib: 11, k: [6] }), [37, 42, 47, 51, 55, 59, 63, 67], 'lo', .66, 1.15, 1.05],
  cb: [bowed('cb', { n: 1, a: .085, dark: 420, top: 2700, hiss: 1500, grip: .36, air: .034, vib: 4, pulse: .02, k: [5] }), [30, 35, 40, 45], 'lo', .60, 1.10, 1.2],
  fl: [blown({ h: (i, f) => i === 1 ? 1 : (f < 520 ? [.72, .42, .16, .10, .05, .03] : f < 900 ? [.40, .16, .06, .03, .015, .01] : [.20, .06, .02, .01, 0, 0])[i - 2] || .004, top: f => 2600 + f * 2.6, F: [[850, 2, 1]], a: .055, vib: [5, 7, .13], scoop: -22, air: [f => f * 2.1, .8, .060, .26] }), [61, 66, 71, 76, 81, 86, 91, 95], 'hi', .60, .96, .9],
  ob: [blown({ n: 30, h: i => 1 / Math.pow(i, .62) * (i === 1 ? .62 : 1), top: () => 6200, F: [[1080, 9, 1.8], [2850, 7, 2.4], [500, -3, 1]], a: .032, vib: [5, 9, .07], scoop: -14, air: [() => 4200, .7, .012, .05] }), [60, 65, 70, 75, 80, 86], 'hi', .56, .96, .82],
  cl: [blown({ n: 26, h: (i, f) => { const up = cl((f - 330) / 330); return i % 2 ? 1 / Math.pow(i, .95 + .35 * up) : (.045 + .30 * up) / Math.pow(i, .5 + .5 * up); }, top: f => 2400 + f * 1.7, F: [[1500, 3, 1.4]], a: .040, scoop: -10, air: [f => f * 3, .9, .012, .05] }), [53, 58, 63, 68, 73, 78, 83, 88], 'hi', .50, .90, .86],
  bn: [blown({ n: 34, h: i => 1 / Math.pow(i, .72) * (i === 1 ? .5 : 1), top: () => 3300, F: [[480, 11, 2.0], [1180, 6, 2.2], [2100, -3, 1.4]], a: .036, vib: [5, 6, .05], scoop: -16, air: [() => 1900, .8, .012, .06] }), [35, 40, 45, 50, 55, 60, 65], 'lo', .54, .98, .9],
  hn: [blown({ n: 24, h: i => 1 / Math.pow(i, 1.05), top: f => 1500 + f * 2.6, F: [[355, 6, 1.4], [760, 3, 1.4], [1500, -3, 1]], a: .062, shut: .22, vib: [5, 3, .02], scoop: -34, lip: .16, air: [() => 900, .8, .010, .05] }), [44, 49, 54, 59, 64, 69, 73], 'lo', .60, 1.0, .95],
  tp: [blown({ n: 30, h: i => 1 / Math.pow(i, .52), top: f => 4600 + f, F: [[1250, 8, 1.5], [2300, 4, 1.8]], a: .034, shut: .20, vib: [5, 5, .05], scoop: -26, lip: .12, air: [() => 3000, .8, .010, .05] }), [57, 62, 67, 72, 77, 81], 'hi', .52, .96, .84],
  tb: [blown({ n: 30, h: i => 1 / Math.pow(i, .70), top: f => 3000 + f * 2, F: [[540, 6, 1.4], [1450, 4, 1.6]], a: .046, shut: .18, vib: [5, 4, .03], scoop: -36, lip: .20, air: [() => 1300, .8, .010, .05] }), [40, 45, 50, 55, 60, 65], 'lo', .56, .98, .92],
  kz: [kazoo, [60, 65, 70, 75, 79], 'hi', .50, .96, .8],
  pz: [struck(string(.19, f => .30 + 95 / f, .42), { box: 'vn', plain: .22, hit: [[1700, .8, .5, .004], [420, 1, .5, .010]] }), [57, 62, 67, 72, 77, 82, 87, 93], 'hi', .75, 0, 1],
  pc: [struck(string(.17, f => .55 + 85 / f, .34), { box: 'vc', plain: .25, hit: [[900, .8, .5, .006], [190, 1, .6, .014]] }), [36, 41, 46, 51, 56, 61], 'lo', 1.15, 0, 1.05],
  pb: [struck(string(.15, f => .9 + 45 / f, .36), { box: 'cb', plain: .30, hit: [[600, .8, .5, .008], [95, 1, .7, .02]] }), [25, 30, 35, 40, 46], 'lo', 1.5, 0, 1.2],
  hp: [struck(string(.36, f => cl(1.1 + 330 / f, 1.2, 5.2), .30), { hit: [[f => f * 1.6, .8, .12, .004], [240, 1.2, .14, .012]] }), [27, 33, 38, 43, 48, 53, 58, 63, 68, 74, 80, 87, 95], 'lo', 2.1, 0, .9],
  ce: [struck(f => [[1, 1, 1.9], [2.003, .06, 1.1], [4.01, .20, .40], [6.4, .035, .2], [9.6, .05, .12]], { hit: [[3400, .7, .10, .004], [600, 1, .10, .008]] }), [68, 75, 82, 88, 94, 99], 'hi', 1.5, 0, .7],
  tm: [struck(() => [[1, 1, 1.9], [1.504, .52, 1.4], [1.742, .20, .8], [2.0, .30, 1.0], [2.245, .10, .6], [2.494, .14, .7], [2.98, .06, .4], [.86, .5, .28]], { drop: .035, a: .003, hit: [[420, .6, .35, .012], [1500, .8, .06, .004]] }), [36, 40, 45, 49], 'lo', 1.9, 0, 1.3],
  tr: [struck(() => [[1, .16, 1.6], [1.61, .34, 1.9], [2.42, .5, 1.7], [2.44, .3, 1.5], [3.31, .45, 1.3], [4.13, .32, 1.0], [5.02, .22, .8]], { hit: [[7000, .6, .3, .003]] }), [91, 96], 'hi', 1.9, 0, .5] };
/* who plays which, how loudly beside the others, how far back they sit, and in which group: [long, short or plucked, level, how open the tone is when it is loud (Hz), how much of the hall answers] */
export const GROUPS = ['high', 'low', 'wood', 'brass', 'harp', 'bells', 'drums', 'kazoo'];
export const WHO = {
  v1: ['vn', 'pz', 1.0, 8200, .30, 'high'], v2: ['vn', 'pz', .72, 6800, .30, 'high'], va: ['va', 'pz', .70, 5600, .30, 'low'], vc: ['vc', 'pc', .98, 4800, .28, 'low'], cb: ['cb', 'pb', .95, 2600, .30, 'low'],
  fl: ['fl', 0, .74, 7000, .40, 'wood'], ob: ['ob', 0, .62, 6200, .38, 'wood'], cl: ['cl', 0, .72, 5200, .38, 'wood'], bn: ['bn', 0, .74, 3600, .38, 'wood'],
  h1: ['hn', 0, .80, 3000, .60, 'brass'], h2: ['hn', 0, .72, 2600, .60, 'brass'], tp: ['tp', 0, .60, 6200, .50, 'brass'], tb: ['tb', 0, .70, 4200, .50, 'brass'],
  hp: [0, 'hp', .82, 0, .42, 'harp'], ce: [0, 'ce', .55, 0, .50, 'bells'], tm: [0, 'tm', .95, 0, .55, 'drums'], tr: [0, 'tr', .34, 0, .55, 'drums'], kz: ['kz', 0, 1.10, 5600, .34, 'kazoo'] };

const OAC = () => globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
/* one tone, brought to an even level, and the pitch it really has */
export async function tone(kind, m, K = KINDS) {
  const [make, , rate, A, L, lev] = K[kind], sr = SR[rate] || rate, a = Math.round(A * (L ? 1 : SHORT) * sr) / sr, l = L ? Math.round(L * SHORT * sr) / sr : 0, T = a + (l || .001), x = new (OAC())(1, Math.ceil(T * sr) + 2, sr); seed = 1000 + m * 31 + kind.charCodeAt(0) * 7 + kind.charCodeAt(1);
  const b = new Bench(x, a, l || a), f = mf(m); make(b, f); const buf = await new Promise((r, j) => { x.oncomplete = e => r(e.renderedBuffer); const p = x.startRendering(); p?.catch?.(j); });
  const y = buf.getChannelData(0), i0 = l ? a * sr | 0 : 0, i1 = l ? (a + l) * sr | 0 : Math.min(y.length, sr * .25 | 0); let s = 0; for (let i = i0; i < i1; i++) s += y[i] * y[i]; const g = (l ? .16 : .13) * lev / Math.sqrt(s / Math.max(1, i1 - i0) + 1e-9); let pk = 0; for (let i = 0; i < y.length; i++) { y[i] *= g; const v = Math.abs(y[i]); if (v > pk) pk = v; } if (!l) for (let i = 0, n = sr * .12 | 0; i < n; i++) y[y.length - 1 - i] *= i / n;
  /* the two ends of the circle are laid over each other for a fiftieth of a second, so that nobody can hear where it closes */ if (l) for (let i = 0, n = sr * .02 | 0, e = Math.round((a + l) * sr), z = Math.round(a * sr); i < n; i++) { const w = (i + 1) / n; y[e - n + i] = y[e - n + i] * (1 - w) + y[z - n + i] * w; }
  return { b: buf, f: l ? b.q(f) : f, a, l, pk };
}

const LEVEL = .74; // so that all of them together stay just under what the ship's limiter would lean on
export class Band {
  /* own: another set of players with their instruments { KIND, WHO, GROUPS }: the crew have brought theirs (crew-band.js) */
  constructor(snd, own) { this.K = own?.KIND || KINDS; this.W = own?.WHO || WHO; this.G = own?.GROUPS || GROUPS; this.a = snd; this.bank = {}; this.ready = 0; this.live = new Set(); this.sum = null; }
  /* everything, a few at a time so that the first are there soon: what the first bars need comes first */
  async prepare(said = () => { }, want = Object.keys(this.K)) { if (this.busy) return this.busy; if (!OAC()) return; const L = []; for (const k of want) for (const m of this.K[k][1]) L.push([k, m]); const n = L.length; let d = 0; return this.busy = (async () => { const one = async (k = 0) => { if (k) await new Promise(r => setTimeout(r, k * 14)); while (L.length && !this.gone) { const [k, m] = L.shift(); try { const q = await tone(k, m, this.K); if (this.gone) return; (this.bank[k] ??= new Map()).set(m, q); } catch (e) { console.warn('theatre: no ' + k + m, e); } this.ready = ++d / n; said(this.ready); await new Promise(r => setTimeout(r, LITE ? 8 : 0)); } }; await Promise.all(LITE ? [one(), one(1)] : [one(), one(1), one(2), one(3)]); })(); }
  find(k, m) { const B = this.bank[k]; if (!B) return null; let best = null, bd = 99; for (const r of B.keys()) { const d = Math.abs(r - m); if (d < bd) { bd = d; best = r; } } return best === null ? null : B.get(best); }
  /* the desk. place: { who or group: -1..1 } */
  open(dst, rev) { if (this.sum) return; const a = this.a, x = a.x; this.x = x; this.sum = a.gain(0, dst || a.mus); this.sum.gain.setTargetAtTime(LEVEL, x.currentTime, .05); this.wet = a.gain(1, rev || a.rev); this.grp = {}; this.set = Object.fromEntries(this.G.map(g => [g, { v: 1, pan: 0, wv: .4 }])); this.lp = {}; }
  // a group has a place on the desk from the first note it plays
  desk(g) { return this.grp[g] ??= (() => { const a = this.a, q = this.set[g], e = a.gain(q.v), p = a.pan(cl(q.pan, -.9, .9), this.sum), w = a.gain(q.wv, this.wet); e.connect(p); p.connect(w); return { e, p, w }; })(); }
  via(who) { return LITE ? this.W[who][5] : who; } // on a small machine a section shares one
  // a filter of their own for whoever is playing long notes: soft is dark and loud is bright. It goes again when they have been quiet for a while
  way(who, t) { const W = this.W[who], G = this.desk(W[5]); if (!W[0]) return G.e; const w = this.via(who); let q = this.lp[w]; if (!q) { q = this.lp[w] = { n: this.a.filter('lowpass', 1500, .35), t: 0 }; q.n.connect(G.e); } q.t = Math.max(q.t, t); return q.n; }
  place(g, pan, wet) { if (!this.grp) return; const G = this.grp[g], q = this.set[g], t = this.x.currentTime; if (Math.abs(pan - q.pan) > .02) { q.pan = pan; G?.p.pan.setTargetAtTime(cl(pan, -.9, .9), t, .09); } if (wet !== undefined && Math.abs(wet - q.wv) > .02) { q.wv = wet; G?.w.gain.setTargetAtTime(wet, t, .15); } }
  loud(g, v, tau = .15) { if (!this.grp) return; const q = this.set[g]; if (Math.abs(v - q.v) < .012) return; q.v = v; this.grp[g]?.e.gain.setTargetAtTime(v, this.x.currentTime, tau); }
  /* v: 0..1. art: 0 long, 1 short, 2 plucked. leg: it comes out of the note before without a new bow or breath. into: the note it slides out of */
  note(who, t, m, { v = .6, art = 0, leg = 0, into = 0, bright = 1 } = {}) {
    if (!this.sum) return null; const W = this.W[who], x = this.x, k = art === 2 || !W[0] ? W[1] || W[0] : W[0], S = this.find(k, m); if (!S) return null; const long = S.l > 0, s = x.createBufferSource(), e = x.createGain(), r = mf(m) / S.f * (1 + (Math.random() - .5) * .0016), g = W[2] * Math.pow(v, 1.45) * (long ? 1 : 1.25), D = this.way(who, t); s.buffer = S.b; e.gain.setValueAtTime(0, t);
    if (into) { s.playbackRate.setValueAtTime(r * Math.pow(2, (into - m) / 12), t); s.playbackRate.setTargetAtTime(r, t + .012, .048); } else if (leg && long) { s.playbackRate.setValueAtTime(r * .985, t); s.playbackRate.setTargetAtTime(r, t, .012); } else s.playbackRate.value = r;
    if (long) { s.loop = true; s.loopStart = S.a; s.loopEnd = S.a + S.l; const skip = leg || into ? .11 : art === 1 ? .012 : 0, up = leg || into ? .042 : art === 1 ? .006 : .012; e.gain.linearRampToValueAtTime(g * (art === 1 ? 1.12 : 1), t + up); if (!art) e.gain.setTargetAtTime(g * 1.13, t + .35, .5); const q = this.lp[this.via(who)], c = W[3] * Math.pow(2, 2.3 * (v - .9)) * bright; q.n.frequency.setTargetAtTime(cl(c, 320, 14000), t, .03); s.connect(e); e.connect(D); s.start(t, skip); } else { e.gain.linearRampToValueAtTime(g, t + .0015); s.connect(e); if (who === 'hp' || k[0] === 'p') { /* a soft touch is a dull one */ const f = this.a.filter('lowpass', cl(900 + mf(m) * 2 + v * v * 9000, 500, 14000), .2); e.connect(f); f.connect(D); } else e.connect(D); s.start(t); let n = 0, old = null; /* a few strings and bells may ring on at once; after that the one that has rung longest is put a hand on */ for (const o of this.live) if (!o.long && !o.dead) { n++; if (!old || o.t < old.t) old = o; } if (n >= (LITE ? 6 : 9)) old.off(t, .10); }
    const h = { who, m, t, s, e, n: !long && (who === 'hp' || k[0] === 'p') ? 3 : 2, long, end: long ? Infinity : t + S.b.duration / r, off: (q, tau) => { if (h.dead) return; h.dead = 1; const T = tau ?? (long ? { vn: .055, va: .06, vc: .07, cb: .08, hn: .05, tb: .045 }[k] || .034 : .09) * (long && art === 1 ? .6 : 1); q = Math.max(q, t + .02); e.gain.cancelScheduledValues(q); e.gain.setTargetAtTime(0, q, T); const z = q + T * (art === 1 ? 4.5 : 5.5); if (z < h.end) { h.end = z; e.gain.setTargetAtTime(0, z - .018, .004); /* the last of it does not break off */ } try { s.stop(h.end); } catch { } } }; s.onended = () => { s.disconnect(); e.disconnect(); this.live.delete(h); }; this.live.add(h); return h;
  }
  /* now and then: who has not played for a while puts their filter away */
  sweep(t) { for (const w in this.lp) if (this.lp[w].t < t - (LITE ? 2.5 : 6) && ![...this.live].some(h => this.via(h.who) === w)) { this.lp[w].n.disconnect(); delete this.lp[w]; } }
  nodes() { return (this.sum ? 2 + Object.keys(this.grp).length * 3 : 0) + Object.keys(this.lp || {}).length + [...this.live].reduce((n, h) => n + h.n, 0); }
  hush(tau = .06) { const t = this.x?.currentTime || 0; for (const h of this.live) h.off(t, tau); }
  /* everybody out. Nothing is left connected */
  close(tau = .06) { if (!this.sum) return; const S = this.sum, W = this.wet, t = this.x.currentTime, G = this.grp, L = this.lp, H = [...this.live]; this.sum = null; for (const h of H) { h.off(t, tau); } S.gain.cancelScheduledValues(t); S.gain.setTargetAtTime(0, t, tau); W.gain.setTargetAtTime(0, t, tau); setTimeout(() => { for (const h of H) { try { h.s.disconnect(); h.e.disconnect(); } catch { } } for (const w in L) L[w].n.disconnect(); for (const g in G) { G[g].e.disconnect(); G[g].p.disconnect(); G[g].w.disconnect(); } S.disconnect(); W.disconnect(); }, tau * 9000 + 80); this.live = new Set(); this.lp = {}; this.grp = null; }
  free() { this.gone = 1; this.close(); this.bank = {}; }
}
/* how much memory the tones take, in megabytes */
export const weight = B => Object.values(B.bank).reduce((s, M) => s + [...M.values()].reduce((q, S) => q + S.b.length * 4, 0), 0) / 1048576;
