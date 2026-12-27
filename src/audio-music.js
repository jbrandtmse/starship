// The score. Written by hand in short phrases, played by a small invisible band that chooses their order, their colours and its silences.
// One figure runs through all of it: third, second, fifth, and up to the sixth. It opens the approach theme and turns up, slower or darker, wherever you go.
import { rnd, pick, cl, mf } from './audio-synth.js';

const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pc = s => (N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12, note = s => { const o = +s[s.length - 1]; return 12 * (o + 1) + N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0); };
// 'D2:F# A C# E|...' bass and colours, one chord a bar. 'F#5:1 E5:2 -:2|...' notes with beats, - is a rest
const chords = s => s.split('|').map(c => { const [b, r] = c.trim().split(':'); return { b: note(b), pcs: r.trim().split(' ').map(pc) }; });
const tune = s => s.split('|').map(b => { let at = 0; const o = []; for (const w of b.trim().split(' ')) { const i = w.lastIndexOf(':'), l = +w.slice(i + 1), n = w.slice(0, i); if (n !== '-') o.push({ at, m: note(n), l }); at += l; } return o; });

/* bpm, n beats in a bar, wait before the first phrase, rest between groups of phrases, P the phrases [chords, melody], forms the orders they may come in,
   play the colours a phrase may wear: a lead (or -) and what is under it. swing pushes off-beats. at: register of the pad */
const MOOD = {
  // in orbit: D with a raised fourth, five slow beats, a great deal of room
  orbit: { bpm: 58, n: 5, wait: [5, 10], rest: [32, 58], at: 62, P: {
    A: ['D2:F# A C# E|D2:E G# B F#|B1:D F# A C#|G1:B D F# A', 'F#5:1 E5:2 A5:2|G#5:4 -:1|-:1 F#5:2 C#5:2|D5:4 -:1'],
    B: ['B1:D F# A C#|C#2:E A B|D2:F# A E|E2:A B D', 'D5:3 C#5:1 B4:1|A4:3 E5:2|F#5:1 E5:2 A4:2|B4:4 -:1'],
    C: ['G1:B D F# C#|F#1:C# E A|E2:G B D F#|A1:D E G B', '-:1 C#5:2 D5:2|A4:4 -:1|-:1 G4:2 B4:2|E5:4 -:1'],
    D: ['D2:F# A E|C2:E G B D|G1:B D A|A1:D E B', 'A4:2 F#5:3|E5:3 D5:1 B4:1|D5:5|-:5'] }, forms: ['ABD', 'BCA', 'CAD', 'ACB', 'DBA'], play: ['glass pad bass', 'piano pad bass', 'flute pad bass harp', '- pad bass glint', 'glass pad bass harp', 'piano pad glint'] },
  // lounge and quarters: G, a waltz at walking pace
  hearth: { bpm: 74, n: 3, wait: [3, 8], rest: [28, 52], at: 60, P: {
    A: ['G2:B D A|F#2:A D E|E2:G B D|C2:E G B|B1:D G A|A1:C E G|D2:G A C|D2:F# A C', 'B4:2 A4:1|D5:3|B4:1 G4:1 A4:1|E4:3|D4:1 G4:1 B4:1|C5:2 B4:1|A4:3|-:3'],
    B: ['E2:G B D|B1:D F# A|C2:E G B|B1:D G|A1:C E G B|C2:Eb G A|D2:G B|D2:G A C', 'G4:1 B4:1 E5:1|D5:2 B4:1|E4:1 G4:1 C5:1|B4:3|C5:2 B4:1|A4:1 G4:1 Eb4:1|D4:3|-:3'],
    C: ['C2:E G B D|C2:F# A D|B1:D F# A|E2:G B D|A1:C E G|D2:F# A C|G1:B D A|G1:B D G', 'E5:2 D5:1|F#5:3|D5:1 B4:1 A4:1|G4:3|C5:1 B4:1 A4:1|F#4:2 A4:1|B4:2 A4:1|G4:3'],
    D: ['G2:B D F#|G2:C E A|F#2:A C D|G2:B D|E2:G B|A1:C# E G|D2:G A E|D2:F# A', 'D5:3|C5:1 B4:1 A4:1|A4:2 F#4:1|G4:3|-:1 E5:1 D5:1|C#5:2 E5:1|D5:3|-:3'] }, forms: ['ABC', 'DAC', 'BDC', 'ADC', 'BAC'], play: ['piano lh', 'piano lh pad', 'piano lh bass', 'flute lh pad', '- lh pad glint', 'piano lh pad glint'] },
  // the chart, the core: hardly there
  still: { bpm: 40, n: 4, wait: [7, 14], rest: [40, 75], at: 57, P: {
    A: ['E2:B F# G|C2:G B E F#|A1:E B C|B1:F# E A', 'B5:2 -:2|-:1 F#5:3|-:4|-:2 E5:2'],
    B: ['C2:G D E|G1:D A B|D2:A E F#|E2:B F#', '-:2 G5:2|F#5:3 -:1|-:1 D5:1 B4:2|-:4'],
    C: ['A1:E G B|F1:C E G B|E2:B D G|E2:B F#', '-:4|E5:1 B5:3|-:2 A5:1 G5:1|F#5:4'] }, forms: ['A', 'B', 'AC', 'CB', 'BA'], play: ['glass low', 'glass pad', '- pad low', 'piano low', 'glass pad low'] },
  // under a sky: A, over a held fifth, a flute that takes its time
  open: { bpm: 63, n: 4, wait: [5, 11], rest: [30, 56], at: 61, P: {
    A: ['A1:E B C#|A1:D G B|A1:D F# A|A1:C# E B', 'C#5:.5 B4:1.5 E5:2|-:1 D5:1.5 B4:.5 G4:1|A4:1 D5:1 F#5:2|E5:3 -:1'],
    B: ['F#2:A C# E|E2:G# B E|D2:F# A E|A1:C# E A', 'A4:1 C#5:1 E5:2|B4:1.5 C#5:.5 G#4:2|F#4:1 A4:1 D5:1.5 C#5:.5|C#5:3 -:1'],
    C: ['B1:D F# A|D2:F# A C#|A1:C# E B|E2:A B D', 'D5:2.5 C#5:.5 B4:1|A4:1 F#5:3|E5:1.5 C#5:.5 A4:2|B4:3 -:1'],
    D: ['D2:A E F#|C#2:A E|B1:F# A D|E2:G# B D', '-:4|E5:2 A5:2|F#5:1.5 E5:.5 D5:1 C#5:1|B4:4'] }, forms: ['ABD', 'BCA', 'DAB', 'ACB'], play: ['flute drone harp', 'flute pad drone', '- pad harp', 'glass drone harp', 'flute drone pad harp'] },
  // the working ship: A minor with a bright sixth, a few notes ticking over
  drift: { bpm: 76, n: 4, wait: [9, 18], rest: [45, 85], at: 58, P: {
    A: ['A1:C E G B|A1:C E G B|D2:A C F# E|D2:A C F#', '-:4|C5:1 B4:2 E5:1|F#5:3 E5:1|-:4'],
    B: ['F1:A C E G|G1:B D A|A1:C E B|E2:G B D', '-:2 A4:1 C5:1|B4:3 -:1|-:1 E5:1.5 D5:1.5|B4:3 -:1'],
    C: ['D2:F# A C E|F1:A C E|C2:E G B D|E2:G A D', '-:4|-:1 G4:1 A4:2|E5:2 D5:1 B4:1|A4:4'] }, forms: ['AB', 'CA', 'BC', 'AC', 'ABC'], play: ['- pulse pad', 'piano pulse pad', 'glass pulse bass', '- pulse bass glint', 'piano pad bass'] },
  // sickbay, the garden: F, six gentle eighths, harp and breath
  care: { bpm: 104, n: 6, wait: [5, 11], rest: [32, 60], at: 60, P: {
    A: ['F2:A C E G|D2:F A C E|Bb1:D F A C|C2:F G Bb', 'A4:2 G4:1 C5:3|-:1 A4:1 C5:1 D5:3|D5:2 C5:1 A4:3|G4:5 -:1'],
    B: ['Bb1:D F A|A1:C F G|G1:Bb D F A|C2:E G Bb D', 'F5:3 D5:2 C5:1|C5:3 A4:3|-:1 Bb4:1 A4:1 D5:3|C5:5 -:1'],
    C: ['D2:F A C|A1:C E G|Bb1:D F C|F1:A C G', '-:3 F4:1 A4:1 C5:1|E5:4 C5:2|D5:2 F4:1 A4:3|G4:5 -:1'] }, forms: ['AB', 'CA', 'ABC', 'BCA', 'BA'], play: ['flute harp', '- harp pad', 'glass harp pad', 'piano harp', 'flute harp pad'] },
  // wet cloth and far lights: E flat and its dark side, late
  rain: { bpm: 56, n: 4, wait: [4, 9], rest: [26, 50], at: 58, P: {
    A: ['C2:Eb G Bb D|F2:Ab C Eb G|Bb1:Ab C D G|Eb2:G Bb D F', '-:.5 Eb5:.5 D5:1 G4:2|Ab4:2.5 G4:.5 F4:1|-:1 D5:1 C5:1.5 Bb4:.5|G4:3 -:1'],
    B: ['Ab1:C Eb G|F2:Ab C Eb|D2:F Ab C|G1:F B Eb', 'C5:1.5 Bb4:.5 Eb4:2|-:1 Ab4:.5 C5:.5 F5:2|Eb5:1 D5:.5 C5:.5 Ab4:2|B4:3 -:1'],
    C: ['Eb2:G Bb D|Ab1:C Eb G Bb|G1:Bb D F|C2:Eb G D', 'G4:1 Bb4:1 F5:2|Eb5:3 -:1|-:.5 D5:1 Bb4:.5 F4:2|G4:4'] }, forms: ['ABC', 'BCA', 'CAB', 'AC'], play: ['piano comp', 'piano comp bass', 'piano comp pad', '- comp glint pad', 'flute comp bass'] } };
for (const k in MOOD) for (const p in MOOD[k].P) { const o = MOOD[k].P[p]; MOOD[k].P[p] = { s: o, c: null, t: null }; }
const phrase = p => { if (!p.c) { p.c = chords(p.s[0]); p.t = tune(p.s[1]); } return p; };

// The approach. Four parts of the band enter over a running figure in the low strings; the last bar leans on A until the visitor's feet touch the bridge, then everything comes home to D
const THEME = { n: 5, pre: { s: ['D2:D A E', '-:5'] },
  A: { s: ['D2:F# A E|B1:D F# A|G1:B D A|A1:D E B', 'F#4:1 E4:2 A4:2|B4:3 F#4:1 E4:1|G4:3 F#4:1 D4:1|E4:3 A4:1 B4:1'] },
  B: { s: ['F#1:A D E|F#1:A C# E|G1:B D F#|Bb1:D F A C', 'F#4:1 E4:2 A4:2|D5:3 C#5:1 A4:1|B4:3 G4:1 F#4:1|A4:5'] },
  C: { s: ['G1:B D F# A|C#2:E A B|C2:E G B D|A1:D E A', 'B4:1 A4:2 D5:2|E5:3 B4:1 A4:1|C5:3 B4:1 G4:1|A4:5'] },
  // the short telling, for the flight to the bridge: the figure, the figure a fourth higher, and the climb that wants D
  S: { s: ['D2:F# A E|G1:B D F# A|A1:D E G B', 'F#4:1 E4:2 A4:2|B4:1 A4:2 D5:2|E5:3 B4:1 C#5:1'] },
  hold: { s: ['A1:D E G B|A1:C# E A', '-:3 E4:1 A4:1|B4:5'] } };

export class Score {
  constructor(a) { this.a = a; this.q = []; this.mood = ''; this.want = ''; this.held = []; this.at = 0; this.th = null; this.kit = {}; this.voicing = null; this.key = 0; }
  // each player has a chair: a place in the stereo field and a distance from the walls
  chair(id, pan, wet, g = 1) { let c = this.kit[id]; if (!c) { const a = this.a, p = a.pan(pan, a.mus); p.connect(a.gain(wet, a.musRev)); c = this.kit[id] = a.gain(g, p); } return c; }
  add(t, f) { const q = this.q; let i = q.length; while (i && q[i - 1].t > t) i--; q.splice(i, 0, { t, f }); }

  /* ---- the players ---- */
  piano(t, m, l, v) { const a = this.a; a.cur = null; a.piano(this.chair('piano', -.14, .3, .8), t, m, v, l); }
  // notes that ring in air: struck glass
  glass(t, m, l, v) { const a = this.a, f = mf(m), d = this.chair('glass', .3, .7, .5), L = Math.min(5, 1.8 + l * .5); a.cur = null; a.tone(d, t, f, L, { g: v * .24, a: .012 }); a.tone(d, t, f * 1.0025, L * .9, { g: v * .11, a: .03 }); a.tone(d, t, f * 3.01, L * .3, { g: v * .045, a: .004 }); a.tone(d, t, f * 5.43, .16, { g: v * .02, a: .002 }); }
  harp(t, m, l, v) { const a = this.a, f = mf(m), d = this.chair('harp', -.36, .45, .5), L = cl(3 - (m - 45) * .04, .8, 3); a.cur = null; for (const [k, g, q] of [[1, .3, 1], [2.002, .13, .62], [3.006, .07, .4], [4.02, .03, .26]]) a.tone(d, t, f * k, L * q, { g: g * v, a: .003 }); a.noise(d, t, .012, { g: v * .04, a: .001, F: [['bandpass', 1700, .8]] }); }
  pulse(t, m, l, v) { const a = this.a, f = mf(m), d = this.chair('pulse', .34, .45, .5); a.cur = null; a.tone(d, t, f, .5, { g: v * .3, a: .004 }); a.tone(d, t, f * 3.93, .09, { g: v * .06, a: .002 }); a.noise(d, t, .014, { g: v * .06, F: [['bandpass', 900, 1]] }); }
  bass(t, m, l, v) { const a = this.a, f = mf(m), d = this.chair('bass', 0, .12, .5); a.cur = null; const L = l * 1.08; a.tone(d, t, f, L, { a: .09, r: L * .5, g: v * .17 }); a.tone(d, t, f * 2, L * .85, { a: .07, r: L * .5, g: v * .085 }); a.tone(d, t, f * 3, L * .5, { a: .05, g: v * .03 }); }
  // breath through wood; from is the note it slides out of
  flute(t, m, l, v, from) { const a = this.a, f = mf(m), f0 = from ? mf(from) : f * .985, d = this.chair('flute', .12, .6, .5), L = l + .12, x = a.x, s = x.createOscillator(), e = x.createGain(), w = a.wave('flute', [1, .2, .11, .03, .015]); a.cur = null; s.setPeriodicWave(w); s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f, t + .055); if (l > .6) { const o = x.createOscillator(), k = x.createGain(); o.frequency.value = rnd(4.6, 5.3); k.gain.setValueAtTime(0, t + .25); k.gain.linearRampToValueAtTime(11, t + .7); o.connect(k); k.connect(s.detune); o.start(t); o.stop(t + L); } a.shape(e.gain, t, L, { a: .075, r: Math.min(.28, L * .4) }, v * .19); s.connect(e); e.connect(d); s.start(t); s.stop(t + L + .02); a.noise(d, t, L, { a: .05, r: .2, g: v * .035, F: [['bandpass', f * 1.5, 1.6]] }); }
  // two horns that open as they grow
  horn(t, m, l, v) { const a = this.a, f = mf(m), d = this.chair('horn', -.2, .55, .5), w = a.wave('horn', [1, .82, .66, .46, .3, .19, .12, .08, .05, .03]), L = l + .1, b = 380 + v * 2300; a.cur = null; for (const e of [-4, 5]) a.tone(d, t, [f * .99, f, f, f, f, f], L, { wave: w, det: e, a: .075, r: Math.min(.22, L * .35), g: v * .27, lp: [b * .35, b, b * .85, b * .75, b * .5], vib: l > 1 ? [4.7, 5] : null }); }
  strings(t, m, l, v, soft = 0) { const a = this.a, f = mf(m), d = this.chair('strings', 0, .5, .5), L = l + .3, b = 700 + v * 2600; a.cur = null; for (const [e, p] of [[-10, -.7], [-3, .35], [4, -.25], [11, .75]]) a.tone(this.side(d, p), t, f, L, { type: 'sawtooth', det: e + rnd(-1.5, 1.5), a: soft || Math.min(.24, L * .3), r: Math.min(.6, L * .4), g: v * .052, lp: [b * .5, b, b * .9, b * .55], vib: [rnd(4.4, 5.4), 5] }); }
  side(d, p) { return this.kit['s' + p] ??= this.a.pan(p, d); }
  spicc(t, m, v) { const a = this.a, f = mf(m), d = this.chair('low', .22, .35, .5); a.cur = null; for (const e of [-6, 6]) a.tone(d, t, f, .24, { type: 'sawtooth', det: e, a: .012, g: v * .19, lp: [1500, 420] }); }
  timp(t, m, v) { const a = this.a, f = mf(m), d = this.chair('timp', .05, .6, .5); a.cur = null; a.tone(d, t, [f * 1.07, f, f], 1.5, { g: v * .5, a: .004 }); a.tone(d, t, f * 1.5, .7, { g: v * .14 }); a.noise(d, t, .07, { g: v * .3, F: [['lowpass', 420, .6]] }); }
  // the pad holds a note through as many chords as share it, so harmony moves by the voices that must
  hold(t, notes, v, k = 1.5) { const a = this.a, x = a.x, H = this.held; for (let i = H.length - 1; i >= 0; i--) if (!notes.includes(H[i].m)) { this.free(H[i], t); H.splice(i, 1); } const w = a.wave('pad', [1, .42, .3, .13, .1, .05, .035, .02, .012]); for (const m of notes) { if (H.some(h => h.m === m)) continue; const f = mf(m), e = x.createGain(), b = a.filter('lowpass', 500 + f * 1.6, .3), o = []; e.gain.setValueAtTime(0, t); e.gain.setTargetAtTime(v * .034, t, k); for (const [c, p] of [[-7, -.6], [1, 0], [6, .6]]) { const s = x.createOscillator(); s.setPeriodicWave(w); s.frequency.value = f; s.detune.value = c + rnd(-1, 1); s.connect(a.pan(p, b)); s.start(t); o.push(s); } b.connect(e); e.connect(this.chair('pad', 0, .55, .5)); H.push({ m, e, o, b }); } }
  free(h, t, k = 1) { h.e.gain.setTargetAtTime(0, t, k); for (const s of h.o) s.stop(t + k * 7); h.o[0].onended = () => { h.e.disconnect(); h.b.disconnect(); }; }
  hush(t, k = 1.2) { for (const h of this.held) this.free(h, t, k); this.held.length = 0; this.q.length = 0; this.voicing = null; }

  // four voices move from where they are to the nearest notes of the next chord, keep their order, and leave out nothing that matters
  lead(pcs, mid, n = 4) { const C = []; for (let w = 10; C.length < n + 1; w += 2) { C.length = 0; for (let m = mid - w; m <= mid + w; m++) if (pcs.includes(m % 12)) C.push(m); } const was = this.voicing, best = { s: 1e9, v: null }, cur = []; const go = (i, from, s) => { if (s >= best.s) return; if (i === n) { let q = s; for (let k = 0; k < pcs.length; k++) if (!cur.some(m => m % 12 === pcs[k])) q += k < 2 ? 9 : 4; if (q < best.s) { best.s = q; best.v = cur.slice(); } return; } for (let j = from; j < C.length; j++) { const m = C[j], gap = i ? m - cur[i - 1] : 9; const d = was ? Math.abs(m - was[i]) : Math.abs(m - (mid - 7 + i * 5)) * .6; cur.push(m); go(i + 1, j + 1, s + d + (gap < 3 ? (gap < 2 ? 5 : 1.4) : gap > 9 ? 2 : 0) + Math.abs(m - (mid - 7 + i * 5)) * .12); cur.pop(); } }; go(0, 0, 0); return this.voicing = best.v || C.slice(0, n); }

  /* ---- one bar of one phrase ---- */
  bar(M, P, i, t, beat, on, v) {
    const K = this.key, c0 = P.c[i % P.c.length], c = K ? { b: c0.b + K, pcs: c0.pcs.map(p => (p + K + 12) % 12) } : c0, T = P.t[i], L = beat * M.n, vo = this.lead(c.pcs, M.at), has = k => on.includes(k), hum = () => rnd(-.012, .02), lead = on[0], last = i === P.c.length - 1;
    if (has('pad')) this.add(t, q => this.hold(q, vo, v * (lead === '-' ? 1.15 : .85)));
    if (has('drone') && i % 2 === 0) this.add(t, q => { this.bass(q, 45 + K, L * 2, v * .5); this.bass(q + .3, 52 + K, L * 1.9, v * .32); });
    if (has('bass')) this.add(t + hum(), q => this.bass(q, c.b < 31 ? c.b + 12 : c.b, L * .94, v * .8));
    if (has('low')) this.add(t, q => { this.bass(q, c.b, L * .96, v * .7); });
    if (has('lh')) { this.add(t + hum(), q => this.piano(q, c.b < 35 ? c.b + 12 : c.b, L * 1.05, .34 * v)); for (const b of rnd() < .22 ? [1] : [1, 2]) { const u = b === 1 ? [vo[0], vo[2]] : [vo[1], vo[2]]; for (const m of u) this.add(t + b * beat + rnd(.02), q => this.piano(q, m, beat * (3 - b) * .98, rnd(.2, .27) * v)); } }
    if (has('comp')) { this.add(t + hum(), q => this.piano(q, c.b < 34 ? c.b + 12 : c.b, L, .36 * v)); vo.forEach((m, k) => this.add(t + beat * .02 + k * .018, q => this.piano(q, m, beat * 2.2, rnd(.22, .29) * v))); if (rnd() < .7) for (const m of vo.slice(1, 3 + rnd(2) | 0)) this.add(t + beat * 2.62 + rnd(.02), q => this.piano(q, m, beat * 1.3, .19 * v)); }
    if (has('harp')) { const n = M.n === 6 ? 6 : M.n * 2, step = L / n, up = [vo[0] - 12, vo[1], vo[2], vo[3], vo[1] + 12, vo[3], vo[2], vo[1], vo[0], vo[2]], s = M.n === 6 ? 0 : 1; for (let k = 0; k < n; k++) if (k === 0 || rnd() < (M.n === 6 ? .9 : .62)) this.add(t + k * step + hum(), q => this.harp(q, up[(k + s * (i % 2)) % up.length], 1, v * (k === 0 ? .62 : rnd(.28, .46)))); }
    if (has('pulse')) { const G = this.groove; for (let k = 0; k < 8; k++) if (G[k] && rnd() < .92) this.add(t + (k + (k % 2 ? .08 : 0)) * beat / 2, q => this.pulse(q, vo[G[k] - 1] + (k > 4 && rnd() < .15 ? 12 : 0), 1, v * (k ? rnd(.26, .42) : .5))); }
    if (has('glint') && rnd() < .7) { const m = pick(vo) + 24; this.add(t + beat * (rnd(M.n - 1) | 0) + beat * .5, q => this.glass(q, m > 91 ? m - 12 : m, 2, v * .28)); }
    if (lead !== '-' && T) for (let k = 0; k < T.length; k++) { const n = T[k], prev = T[k - 1], m = n.m + K + (this.lift || 0), g = v * (.72 + .28 * Math.sin(Math.PI * (i + n.at / M.n) / P.c.length)) * (n.at === 0 ? 1.06 : .95), l = n.l * beat;
      if (this.again && last && k === T.length - 1 && T.length > 2) continue; // second time round, leave the last word unsaid
      this.add(t + n.at * beat + (lead === 'piano' ? rnd(-.012, .03) : rnd(.015)), q => lead === 'piano' ? this.piano(q, m, l * 1.15, .55 * g) : lead === 'flute' ? this.flute(q, m, l * .98, .8 * g, prev && prev.at + prev.l === n.at ? prev.m + K + (this.lift || 0) : 0) : this.glass(q, m > 90 ? m - 12 : m, l, .8 * g));
      if (lead === 'piano' && n.l >= 2 && rnd() < .16) this.add(t + (n.at + n.l - .5) * beat, q => this.piano(q, vo[3] === m ? vo[2] : vo[3], beat * .5, .26 * g)); // an inner voice answers a long note
      if (last && k === T.length - 1 && rnd() < .3) this.add(t + (n.at + 1.5) * beat, q => this.glass(q, m + 12 > 90 ? m : m + 12, 2, .22 * g)); }
  }

  /* ---- what comes next. Called ten times a second ---- */
  // what the theme is for: the approach, or the flypast in the shuttle
  show(W) { return W.intro?.active ? W.intro : W.ride && W.extView ? W.ride : null; }
  tick(t, W, mood) {
    const show = this.show(W), th = this.th; if (!show) this.told = null; if (show && !th && this.told !== show && !W.alert) { this.told = show; this.begin(t, show); } if (th && !th.home) { if (!show || W.alert) this.land(t + .03); else if (th.whole && th.i >= th.solid && t > th.at - .15) this.land(Math.max(t + .03, th.at)); }
    if (this.th) this.theme(t); else { if (mood !== null && mood !== this.want) { this.want = mood; this.turn = t + 2.2; } if (this.want !== this.mood && t > this.turn) { this.hush(t); this.mood = this.want; const M = MOOD[this.mood]; this.group = null; this.at = t + (M ? rnd(...M.wait) : 0); } this.go(t); }
    const q = this.q; while (q.length && q[0].t < t + .3) { const e = q.shift(); if (e.t > t - .35) e.f(Math.max(e.t, t + .012)); }
  }
  go(t) {
    const M = MOOD[this.mood]; if (!M || t < this.at - .4) return; if (this.at < t) this.at = t + .05; let g = this.group;
    if (!g) { let f; do f = pick(M.forms); while (f === this.form && M.forms.length > 1); this.form = f; this.key = pick([0, 0, 0, -2, 3, -4]); g = this.group = { f, i: 0, b: 0 }; this.dress(M, null); this.groove = this.rhythm(); }
    const P = phrase(M.P[g.f[g.i]]), end = g.i === g.f.length - 1, last = g.b === P.c.length - 1, beat = 60 / M.bpm * (last ? (end ? 1.12 : 1.05) : 1) * (1 + .012 * Math.sin(g.b * 1.7)), v = (g.i === 0 ? .86 : end ? .8 : 1) * rnd(.95, 1.03);
    this.bar(M, P, g.b, this.at, beat, this.on, v); this.at += beat * M.n; g.b++;
    if (g.b >= P.c.length) { g.b = 0; g.i++; if (g.i >= g.f.length) { const z = this.at; this.add(z, q => { for (const h of this.held) this.free(h, q, 1.6); this.held.length = 0; this.voicing = null; }); this.group = null; this.at = z + rnd(...M.rest); } else { this.dress(M, this.on); if (rnd() < .45) this.at += beat * (M.n === 3 ? 3 : 1 + (rnd(2) | 0)); } }
  }
  // new colours for the next phrase, never the same twice running
  dress(M, was) { let p, n = 0; do p = pick(M.play); while (p === this.wore && ++n < 9); this.wore = p; const on = p.split(' '); if (was && was.includes('pad') && !on.includes('pad')) this.add(this.at, q => { for (const h of this.held) this.free(h, q, 1.4); this.held.length = 0; }); this.on = on; this.again = was && rnd() < .3; this.lift = on[0] === 'glass' && M !== MOOD.still && rnd() < .4 ? 12 : on[0] === 'piano' && rnd() < .16 ? 12 : 0; }
  rhythm() { const G = pick([[1, 0, 0, 3, 0, 0, 2, 0], [1, 0, 3, 0, 0, 4, 0, 0], [2, 0, 0, 1, 0, 3, 0, 0], [1, 0, 0, 0, 4, 0, 2, 0], [3, 0, 1, 0, 0, 2, 0, 4]]); return G; }

  /* ---- the approach ---- */
  begin(t, I) { this.hush(t, .3); const D = (I.T || I.len || 0) - (I.t || 0), whole = !!I.len, th = this.th = { at: t + .05, i: 0, len: 2.5, bars: [], home: 0, whole }; const form = D > 55 ? 'ABAC' : D > 38 ? 'ABC' : D > 24 ? 'AC' : D > 13 ? 'C' : 'S'; const put = (p, k) => { phrase(p).c.forEach((c, i) => th.bars.push({ c, t: p.t[i] || [], k, i })); }; if (form !== 'S') put(THEME.pre, 'pre'); for (const f of form) put(THEME[f], f); th.solid = th.bars.length; put(THEME.hold, 'hold'); if (D > 0) th.len = cl((D - (whole ? 6 : .05)) / th.solid, 1.7, 3.9); }
  theme(t) {
    const th = this.th; if (th.home) { if (t > th.home + 13) { this.th = null; this.mood = this.want = ''; this.turn = 0; this.at = t; } return; }
    if (t < th.at - .4 || (th.whole && th.i >= th.solid)) return; const n = th.i < th.bars.length ? th.i : th.solid + (th.i - th.solid) % 2, b = th.bars[n], beat = th.len / 5, T0 = th.at, vo = this.lead(b.c.pcs, 61), k = b.k, big = k === 'C' ? .92 + b.i * .06 : k === 'B' ? .74 + b.i * .04 : k === 'hold' ? .72 : k === 'A' ? .5 + b.i * .04 : k === 'S' ? .66 + b.i * .15 : .34, V = big; th.i++; th.at += th.len;
    const R = [0, 12, 7, 12, 0, 12, 7, 0, 7, 12]; for (let j = 0; j < 10; j++) this.add(T0 + j * beat / 2, q => this.spicc(q, (b.c.b < 36 ? b.c.b + 12 : b.c.b) + R[j], (j === 0 || j === 6 ? .8 : .5) * (k === 'pre' ? .35 + j * .04 : .5 + .4 * big)));
    this.add(T0, q => { this.bass(q, b.c.b < 31 ? b.c.b + 12 : b.c.b, th.len * .98, .8 * V); this.hold(q, vo, .9 * V, .5); }); if (k !== 'pre') { this.add(T0, q => this.timp(q, b.c.b < 38 ? b.c.b + 12 : b.c.b, .6 * V)); if (b.i % 2) this.add(T0 + 3 * beat, q => this.timp(q, 45, .4 * V)); }
    if (k === 'B' || k === 'C' || k === 'hold' || (k === 'S' && b.i)) for (const m of vo.slice(1)) this.add(T0, q => this.strings(q, m + (k === 'C' ? 12 : 0), th.len * .96, .62 * V));
    if (k === 'C' || k === 'B' || k === 'S') for (let j = 0; j < 5; j++) this.add(T0 + (j + .5) * beat, q => this.glass(q, vo[(j * 2 + b.i) % 4] + 24, 1, .26 * V));
    if (k === 'hold' || (k === 'S' && b.i === 2)) for (let j = 0; j < 8; j++) this.add(T0 + (3 + j / 4) * beat, q => this.timp(q, 45, .12 + j * .035));
    b.t.forEach((x, j) => { const l = x.l * beat; this.add(T0 + x.at * beat, q => { this.horn(q, x.m, l * .97, .78 * V * (x.at ? .95 : 1.05)); if (k === 'C' || k === 'B' || k === 'S') this.strings(q, x.m + 12, l * .97, .95 * V, .09); else if (k === 'A' && b.i > 1) this.flute(q, x.m + 12, l * .97, .4); }); });
    if (k === 'A' && b.i === 3) [57, 59, 61, 64].forEach((m, j) => this.add(T0 + (1 + j) * beat, q => this.strings(q, m, beat * (4 - j) * .9, .5)));
  }
  // home: a short breath in if it was cut off early, then D, wide open, and the figure once more, small, on the piano
  land(t) {
    const th = this.th, last = th.bars[Math.min(th.i, th.bars.length) - 1], ready = last && (last.k === 'hold' || (last.k === 'C' && last.i === 3) || (last.k === 'S' && last.i === 2)); this.q = this.q.filter(e => e.t < t - .02); let h = t; th.home = h;
    if (!ready) { for (const k of this.held) this.free(k, h, .3); this.held.length = 0; this.horn(h, 64, .3, .5); this.horn(h + .32, 69, .34, .62); for (const m of [57, 62, 64]) this.strings(h, m, .6, .5, .05); for (let j = 0; j < 5; j++) this.timp(h + j * .13, 45, .16 + j * .05); h += .68; th.home = h; }
    this.add(h, q => { for (const k of this.held) this.free(k, q, .35); this.held.length = 0; this.timp(q, 38, .8); this.bass(q, 38, 5.5, .8); this.horn(q, 74, 3.4, .72); this.horn(q, 66, 3.4, .4); this.horn(q, 57, 3.4, .4); for (const m of [50, 57, 62, 66, 69, 74, 78]) this.strings(q, m, 3.9, m > 70 ? .62 : .72, .1); this.glass(q, 86, 4, .4); this.glass(q + .09, 90, 4, .26); });
    this.add(h + 2.6, q => { this.hold(q, [57, 62, 66, 76], .55, 1.4); }); [[78, 0, .7], [76, .72, 1.4], [81, 2.16, 1.5], [83, 3.7, 2.2], [74, 5.6, 4]].forEach(([m, k, l]) => this.add(h + 4.3 + k, q => { this.piano(q, m, l * 1.4, .4); if (m === 74) { this.piano(q, 50, 5, .3); this.piano(q + .02, 57, 5, .26); this.piano(q + .04, 66, 5, .26); } })); this.add(h + 11.2, q => { for (const k of this.held) this.free(k, q, 1.8); this.held.length = 0; });
  }
}
