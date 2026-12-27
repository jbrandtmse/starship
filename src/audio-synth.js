// The bench every sound aboard is made on: tones, noise, voices, echoes, and a few sounds rendered ahead in thin slices between frames.
export const TAU = Math.PI * 2, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pick = a => a[Math.floor(Math.random() * a.length)], mf = m => 440 * Math.pow(2, (m - 69) / 12);
export const NONE = Object.freeze({});
// how hard the Corona is working: 1 at rest. Rooms may keep it as a number or as { out }
export const power = W => { const d = W.drive, v = typeof d === 'number' ? d : d?.out; return v >= 0 ? Math.min(3, v) : 1; };

// Echoes, by size: t seconds to fall 60 dB, pre ms before the first wall, hi and lo how bright it starts and ends (one-pole), m metres between walls, g level, ring how metallic
export const HALLS = {
  close: { t: .3, pre: 1, hi: .75, lo: .3, m: 1.1, g: .5 }, cabin: { t: .5, pre: 3, hi: .5, lo: .2, m: 3.4, g: .5 }, room: { t: .85, pre: 6, hi: .55, lo: .22, m: 6, g: .55 }, hall: { t: 1.5, pre: 11, hi: .55, lo: .2, m: 11, g: .6 },
  bay: { t: 3.4, pre: 22, hi: .5, lo: .13, m: 21, g: .75, ring: 1 }, glass: { t: 2.4, pre: 9, hi: .85, lo: .45, m: 7, g: .7 }, vast: { t: 5.2, pre: 34, hi: .34, lo: .1, m: 17, g: .95 }, open: { t: 1.5, pre: 60, hi: .22, lo: .08, m: 48, g: .3, thin: 1 } };

export class Synth {
  init(x) {
    this.x = x; this.sr = x.sampleRate; this.strips = []; this.jobs = []; this.kept = new Map(); this.cur = null;
    const sr = this.sr, wb = this.white = x.createBuffer(1, sr * 3 | 0, sr), w = wb.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    const pb = this.pink = x.createBuffer(1, sr * 7 | 0, sr), p = pb.getChannelData(0), f = sr * .3 | 0; let a = 0, b = 0, c = 0; for (let i = 0; i < p.length; i++) { const n = Math.random() * 2 - 1; a = .997 * a + .03 * n; b = .985 * b + .06 * n; c = .95 * c + .12 * n; p[i] = a + b + c + n * .03; } for (let i = 0; i < f; i++) { const u = i / f, k = p.length - f + i; p[k] = p[k] * Math.sqrt(1 - u) + p[i] * Math.sqrt(u); } this.pinkLoop = f / sr; // the end melts into the start
    // a slow, smooth, endless wander between -1 and 1: gusts, swells and drift without any work per frame
    const db = this.drift = x.createBuffer(1, 8000 * 16, 8000), d = db.getChannelData(0), n = 19, q = Array.from({ length: n }, () => rnd(-1, 1)); for (let i = 0; i < d.length; i++) { const u = i / d.length * n, k = u | 0, e = u - k, s = e * e * (3 - 2 * e); d[i] = q[k] + (q[(k + 1) % n] - q[k]) * s; }
  }
  gain(v, dst) { const g = this.x.createGain(); g.gain.value = v; if (dst) g.connect(dst); return g; }
  filter(ty, f, q, dst, db) { const b = this.x.createBiquadFilter(); b.type = ty; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (db) b.gain.value = db; if (dst) b.connect(dst); return b; }
  pan(p, dst) { const n = this.x.createStereoPanner(); n.pan.value = p; n.connect(dst); return n; }
  wave(key, h) { this.waves ??= {}; return this.waves[key] ??= this.x.createPeriodicWave(new Float32Array(h.length + 1), Float32Array.from([0, ...h])); }

  /* a strip carries one sounding thing: level, muffling by distance, place, and how much of the room answers. It is thrown away when it has rung out */
  strip(dst, g, pan = 0, wet = .2, lp = 0) { const e = this.gain(g), p = this.pan(cl(pan, -1, 1), dst), w = this.gain(wet, this.rev), s = { e, p, w, b: null, end: this.x.currentTime + .2, cut: 0 }; if (lp) { s.b = this.filter('lowpass', lp, .5, p); e.connect(s.b); } else e.connect(p); p.connect(w); this.strips.push(s); this.cur = s; return e; }
  mark(t) { if (this.cur && t > this.cur.end) this.cur.end = t; }
  drop(s, t, k = .03) { if (s.cut) return; s.cut = 1; s.e.gain.setTargetAtTime(0, t, k); s.end = Math.min(s.end, t + k * 8); }
  sweep(t) { const S = this.strips; for (let i = S.length - 1; i >= 0; i--) { const s = S[i]; if (s.end + .15 > t) continue; s.e.disconnect(); s.b?.disconnect(); s.p.disconnect(); s.w.disconnect(); S[i] = S[S.length - 1]; S.pop(); } }

  /* ---- shapes over time ---- */
  // a number stays put; a list is travelled evenly over the duration
  glide(p, t, d, f) { if (typeof f === 'number') { p.setValueAtTime(f, t); return; } p.setValueAtTime(Math.max(1, f[0]), t); for (let i = 1; i < f.length; i++) p.exponentialRampToValueAtTime(Math.max(1, f[i]), t + d * i / (f.length - 1)); }
  // struck (o.r absent): rises over a, then dies away. Held (o.r given): rises, stays, and lets go over r
  shape(p, t, d, o, g) { const a = Math.min(o.a ?? .004, d * .6); p.value = 0; p.setValueAtTime(0, t); p.linearRampToValueAtTime(g, t + a); if (o.r === undefined) { p.setTargetAtTime(0, t + a, (d - a) / 7); } else { const r = Math.min(o.r, d - a); p.setValueAtTime(g, t + d - r); p.linearRampToValueAtTime(g * .28, t + d - r * .5); p.linearRampToValueAtTime(0, t + d); } this.mark(t + d); }
  tremble(p, t, d, [rate, depth], g) { const o = this.x.createOscillator(), k = this.gain(g * depth, p); this.glide(o.frequency, t, d, rate); o.connect(k); o.start(t); o.stop(t + d + .02); }
  tone(dst, t, f, d, o = NONE) { const x = this.x, s = x.createOscillator(), e = x.createGain(), g = o.g ?? .3; if (o.wave) s.setPeriodicWave(o.wave); else s.type = o.type || 'sine'; if (o.det) s.detune.value = o.det; this.glide(s.frequency, t, d, f); if (o.vib) this.tremble(s.detune, t, d, o.vib, 1); this.shape(e.gain, t, d, o, g); let q = s; if (o.am) { const m = this.gain(1 - o.am[1] * .5, e); this.tremble(m.gain, t, d, o.am, .5); q.connect(m); } else q.connect(e); if (o.lp) { const b = x.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = .4; this.glide(b.frequency, t, d, o.lp); e.connect(b); b.connect(dst); } else e.connect(dst); s.start(t); s.stop(t + d + .03); return s; }
  // noise through a row of filters F [[type, frequency or path, Q, dB]] and, if B is given, a rank of parallel resonances [[f, Q, gain]]
  noise(dst, t, d, o = NONE) { const x = this.x, s = x.createBufferSource(), e = x.createGain(); s.buffer = o.pink ? this.pink : this.white; s.loop = true; if (o.pink) s.loopStart = this.pinkLoop; if (o.rate) this.glide(s.playbackRate, t, d, o.rate); let q = s; if (o.F) for (const [ty, f, Q, db] of o.F) { const b = x.createBiquadFilter(); b.type = ty; if (Q !== undefined) b.Q.value = Q; if (db) b.gain.value = db; this.glide(b.frequency, t, d, f); q.connect(b); q = b; } this.shape(e.gain, t, d, o, o.g ?? .3); if (o.am) { const m = this.gain(1 - o.am[1] * .5, e); this.tremble(m.gain, t, d, o.am, .5); q.connect(m); } else if (o.B) for (const [f, Q, g] of o.B) { const b = this.filter('bandpass', 1, Q), k = this.gain(g, e); this.glide(b.frequency, t, d, f); q.connect(b); b.connect(k); } else q.connect(e); e.connect(dst); s.start(t, o.pink ? this.pinkLoop + rnd(5) : rnd(2.9)); s.stop(t + d + .03); return s; }
  // struck solids: [[frequency, seconds, level]...]
  modes(dst, t, M, k = 1, p = 1) { for (const [f, d, g] of M) this.tone(dst, t, f * p, d, { g: g * k, a: .0015 }); }
  // a throat: buzz and breath through moving formants
  vox(dst, t, d, o) { const x = this.x, e = x.createGain(), s = x.createOscillator(), mix = this.gain(1), n = x.createBufferSource(), ng = this.gain(o.br ?? .06, mix); s.type = 'sawtooth'; this.glide(s.frequency, t, d, o.f); if (o.vib) this.tremble(s.detune, t, d, o.vib, 1); s.connect(mix); n.buffer = this.white; n.loop = true; n.connect(ng); for (const [f, q, g] of o.F) { const b = this.filter('bandpass', 1, q), k = this.gain(g, e); this.glide(b.frequency, t, d, f); mix.connect(b); b.connect(k); } this.shape(e.gain, t, d, o, o.g ?? .3); e.connect(dst); s.start(t); s.stop(t + d + .03); n.start(t, rnd(2.9)); n.stop(t + d + .03); }

  /* ---- things rendered ahead. Each is a generator that yields often, so no frame waits for one ---- */
  need(key, then, front) { const b = this.kept.get(key); if (b) return then?.(b), b; let j = this.jobs.find(q => q.key === key); if (!j) { const [k, v] = key.split(':'); j = { key, it: MAKE[k](this, v), then: [] }; front ? this.jobs.unshift(j) : this.jobs.push(j); } if (then) j.then.push(then); return null; }
  work(ms) { const t = performance.now(); do { const j = this.jobs[0]; if (!j) return; let r; try { r = j.it.next(); } catch (e) { this.jobs.splice(this.jobs.indexOf(j), 1); throw e; } if (r.done) { this.jobs.splice(this.jobs.indexOf(j), 1); this.kept.set(j.key, r.value); for (const f of j.then) f(r.value); } } while (performance.now() - t < ms); }
  buffer(ch, sr) { const b = this.x.createBuffer(ch.length, ch[0].length, sr); ch.forEach((c, i) => b.copyToChannel(c, i)); return b; }

  /* ---- piano: struck strings, rendered every third key when first wanted. Until then a lighter live one answers ---- */
  piano(dst, t, m, v = .5, d = 0) {
    if (!(m > 0)) return; const x = this.x, k = cl(Math.round(m / 3) * 3, 24, 105), b = this.need('piano:' + k), f = mf(m), g = .62 * Math.pow(v, 1.35), rel = .13;
    if (!b) { const L = cl(5.5 - (m - 40) * .06, 1, 5.5), D = d ? Math.min(L, d + rel * 3) : L; for (let n = 1; n < 7; n++) if (f * n < 7000) this.tone(dst, t, f * n * Math.sqrt(1 + 4e-4 * n * n), D / (1 + n * .28), { g: g * .5 * Math.exp(-(n - 1) * (1.25 - v * .5)), a: .003 }); this.noise(dst, t, .04, { g: g * .12, F: [['lowpass', 700, .5]] }); return; }
    const s = x.createBufferSource(), l = this.filter('lowpass', Math.min(15000, 500 + f * 1.2 + v * v * 6500), .3), e = x.createGain(); s.buffer = b; s.playbackRate.value = f / mf(k); e.gain.setValueAtTime(g, t); let end = t + b.duration / s.playbackRate.value; if (d && t + d < end) { e.gain.setTargetAtTime(0, t + d, rel); end = Math.min(end, t + d + rel * 8); } s.connect(l); l.connect(e); e.connect(dst); s.start(t); s.stop(end); this.mark(end);
  }
}

const MAKE = {
  * echo(a, id) {
    const h = HALLS[id], sr = a.sr, L = Math.ceil(sr * (h.t * 1.05 + h.pre / 1000)), ch = [new Float32Array(L), new Float32Array(L)], p0 = sr * h.pre / 1000 | 0, k0 = 6.9 / (h.t * sr), rt = h.m / 343 * sr; let n = 0;
    for (let c = 0; c < 2; c++) { const y = ch[c]; let lp = 0, l2 = 0, hp = 0; for (let i = p0; i < L; i++) { const u = (i - p0) / (L - p0), e = Math.exp(-k0 * (i - p0)), dense = h.thin ? .15 + .85 * Math.min(1, u * 5) : Math.min(1, .25 + (i - p0) / (rt * 4)), k = h.lo + (h.hi - h.lo) * Math.exp(-u * 4), w = Math.random() * 2 - 1; lp += (w - lp) * k; l2 += (lp - l2) * Math.min(1, k * 1.8); hp += (l2 - hp) * .012; y[i] = (l2 - hp) * e * dense * Math.min(1, (L - i) / (sr * .02)); if ((++n & 4095) === 0) yield; }
      // the first few walls, one by one, and in a metal hall the slap that runs up and down it
      const J = h.ring ? 16 : 9; for (let j = 1; j <= J; j++) { const s = p0 + rt * (h.ring && j > 6 ? (j - 5) * 2 : j * .72) * rnd(.9, 1.1) | 0, g = (h.thin ? .5 : 1.2) * Math.pow(h.ring ? .8 : .72, j) * (j % 2 ? 1 : -1) * rnd(.6, 1), wd = 3 + j * (h.ring ? 4 : 3); for (let i = 0; i < wd * 2 && s + i < L; i++) y[s + i] += g * (.5 - .5 * Math.cos(TAU * i / (wd * 2))) * (1 - 2 * (i / (wd * 2) > .5)); } yield;
      if (h.ring) for (let j = 0; j < 12; j++) { const f = 140 * Math.pow(1.31, j) * rnd(.96, 1.04), r = Math.exp(-6.9 / (rnd(1.2, 2.8) * sr)), w = TAU * f / sr, A = 2 * r * Math.cos(w), B = r * r, g = .02 / (1 + j * .2); let y1 = 0, y2 = -Math.sin(w) * g; for (let i = p0; i < L; i++) { const v = A * y1 - B * y2; y2 = y1; y1 = v; y[i] += v * Math.min(1, (i - p0) / 900); if ((++n & 8191) === 0) yield; } } }
    return a.buffer(ch, sr);
  },
  * piano(a, id) {
    const m = +id, sr = 32000, f0 = mf(m), L = sr * cl(6.6 - (m - 40) * .062, 1.4, 6.8) | 0, y = new Float32Array(L), B = m > 48 ? 1.6e-4 * Math.exp((m - 48) * .062) : 1.6e-4 * (1 + (48 - m) * .03), T = cl(11 * Math.pow(2, -(m - 45) / 19), .9, 14); let c = 0;
    for (let n = 1; n < 26; n++) { const f = n * f0 * Math.sqrt((1 + B * n * n) / (1 + B)); if (f > 9500) break; const A = (Math.abs(Math.sin(n * Math.PI * .123)) + .06) / Math.pow(n, .3) / (1 + Math.pow(f / 1050, 1.75)), t60 = T / (1 + Math.pow(f / 1500, 1.15)); // every partial is two strings: one gives its sound away quickly, one a shade off pitch lingers
      for (const [q, dt, dk] of [[.74, 1, .36], [.26, 1 + rnd(1.5e-4, 4.5e-4), 1.25]]) { const r = Math.exp(-6.9 / (t60 * dk * sr)), w = TAU * f * dt / sr, C = 2 * r * Math.cos(w), D = r * r, N = Math.min(L, t60 * dk * sr * 1.3 | 0); let y1 = 0, y2 = -Math.sin(w) * A * q; for (let i = 0; i < N; i++) { const v = C * y1 - D * y2; y2 = y1; y1 = v; y[i] += v; if ((++c & 8191) === 0) yield; } } }
    const ta = sr * cl(.0045 - (m - 30) * .00004, .0015, .005); let lp = 0, s = 0; const nk = Math.min(.5, 700 / f0) * .22, kl = cl(f0 * 2.2 / sr * TAU, .05, .5); for (let i = 0; i < L; i++) { const w = i < sr * .08 ? Math.exp(-i / (sr * .011)) : 0; lp += ((Math.random() * 2 - 1) * w - lp) * kl; y[i] = (y[i] * (1 - Math.exp(-i / ta)) + lp * nk * Math.min(1, i / 40)) * Math.min(1, (L - i) / (sr * .25)); if (i < sr * .4) s += y[i] * y[i]; } const g = .23 / Math.sqrt(s / Math.min(L, sr * .4)); let pk = 0; for (let i = 0; i < L; i++) { y[i] *= g; pk = Math.max(pk, Math.abs(y[i])); } if (pk > .95) for (let i = 0; i < L; i++) y[i] *= .95 / pk;
    return a.buffer([y], sr);
  },
  // small bubbles: each one a rising chirp that dies at once
  * brook(a) { const sr = 24000, L = sr * 11, ch = [new Float32Array(L), new Float32Array(L)]; for (let j = 0; j < 620; j++) { const f = 380 * Math.pow(2, rnd() * rnd() * 3.1), d = (.012 + 14 / f * rnd(.4, 1.3)) * sr | 0, s = rnd(L) | 0, g = Math.pow(rnd(), 2.2) * .5 * Math.pow(400 / f, .35), p = rnd(.15, .85), up = rnd(.05, .4); let ph = 0; for (let i = 0; i < d * 5; i++) { const q = (s + i) % L, v = Math.sin(ph) * Math.exp(-i / d) * Math.min(1, i / 24) * Math.min(1, (d * 5 - i) / d) * g; ph += TAU * f * (1 + up * i / d / 5) / sr; ch[0][q] += v * (1 - p); ch[1][q] += v * p; } if ((j & 7) === 0) yield; } return a.buffer(ch, sr); },
  // drops on stretched cloth: a dull skin, a little spatter
  * awning(a) { const sr = 24000, L = sr * 9, ch = [new Float32Array(L), new Float32Array(L)]; for (let j = 0; j < 1500; j++) { const big = rnd() < .1, f = big ? rnd(170, 420) : rnd(420, 1900), d = (big ? rnd(.012, .03) : rnd(.003, .010)) * sr, s = rnd(L) | 0, g = (big ? .34 : .16) * Math.pow(rnd(), 1.5), p = rnd(.1, .9), w = TAU * f / sr; for (let i = 0; i < d * 6; i++) { const q = (s + i) % L, e = Math.exp(-i / d) * Math.min(1, i / 9) * g, v = (Math.sin(w * i) * .7 + (Math.random() * 2 - 1) * .3 * Math.exp(-i / (d * .4))) * e; ch[0][q] += v * (1 - p); ch[1][q] += v * p; } if ((j & 15) === 0) yield; } return a.buffer(ch, sr); },
  // a wood fire: pops come in flurries
  * fire(a) { const sr = 24000, L = sr * 13, y = new Float32Array(L); let t = 0, busy = 1; while (t < L) { if (rnd() < .06) busy = rnd(.25, 3.2); t += sr * (.012 + -Math.log(1 - Math.random()) * .085 / busy) | 0; const pop = rnd() < .07, d = sr * (pop ? rnd(.006, .016) : rnd(.0008, .004)), g = (pop ? .95 : .7) * Math.pow(rnd(), 1.25), k = rnd(.18, .75); let lp = 0, l2 = 0; for (let i = 0; i < d * 7; i++) { const w = (Math.random() * 2 - 1) * Math.exp(-i / d) * Math.min(1, i / 5); lp += (w - lp) * k; l2 += (lp - l2) * .06; y[(t + i) % L] += (lp - l2) * g; } yield; } return a.buffer([y], sr); },
  // people talking across a room: seven throats, no words
  * murmur(a) {
    const sr = 16000, L = sr * 17, ch = [new Float32Array(L), new Float32Array(L)], VW = [[640, 1190, 2390], [530, 1840, 2480], [390, 1990, 2550], [570, 840, 2410], [440, 1020, 2240], [490, 1350, 1690], [300, 870, 2240], [660, 1720, 2410]]; let c = 0;
    for (let j = 0; j < 7; j++) { const f0 = [98, 112, 126, 171, 188, 204, 219][j] * rnd(.95, 1.05), size = f0 > 150 ? 1.13 : 1, pn = [.2, .8, .5, .32, .7, .1, .92][j], far = rnd(.55, 1); let t = rnd(2.5) * sr | 0;
      while (t < L - sr * 3) { const syl = 3 + rnd(9) | 0, laugh = rnd() < .07; let ph = 0, from = pick(VW), y1 = [0, 0, 0], y2 = [0, 0, 0], lp = 0; for (let s = 0; s < syl; s++) { const to = laugh ? VW[0] : pick(VW), d = sr * (laugh ? .15 : rnd(.11, .25)) | 0, st = laugh ? .8 : rnd(.35, 1), u0 = s / syl, pitch = f0 * (laugh ? 1.5 - u0 * .5 : (1.16 - .3 * u0) * rnd(.93, 1.09)), con = rnd() < .45 ? rnd(.015, .04) * sr : 0; let A = [0, 0, 0], B = [0, 0, 0], G = [0, 0, 0];
          for (let i = 0; i < d; i++) { if (i % 80 === 0) { const e = Math.min(1, i / d * 2.4); for (let k = 0; k < 3; k++) { const F = (from[k] + (to[k] - from[k]) * e) * size, r = Math.exp(-Math.PI * [80, 110, 170][k] / sr); A[k] = 2 * r * Math.cos(TAU * F / sr); B[k] = r * r; G[k] = (1 - r) * [1, .55, .3][k]; } } ph += pitch / sr; if (ph > 1) ph -= 1; const gl = ph < .62 ? Math.sin(Math.PI * ph / .62) ** 2 : -.35 * Math.sin(Math.PI * (ph - .62) / .38), env = Math.sin(Math.PI * Math.min(1, i / d)) ** .7 * st, w = Math.random() * 2 - 1; lp += (gl - lp) * .55; const src = (gl - lp * .4 + w * .05) * env + (i < con ? w * .16 * Math.sin(Math.PI * i / con) : 0); let v = 0; for (let k = 0; k < 3; k++) { const q = A[k] * y1[k] - B[k] * y2[k] + src * G[k]; y2[k] = y1[k]; y1[k] = q; v += q; } v *= far; ch[0][t + i] += v * (1 - pn); ch[1][t + i] += v * pn; if ((++c & 2047) === 0) yield; }
          t += d; from = to; if (t > L - sr) break; } t += sr * (rnd() < .3 ? rnd(2, 4.6) : rnd(.3, 1.4)) | 0; } }
    return a.buffer(ch, sr);
  }
};
