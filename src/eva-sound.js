// There is no sound outside. What there is comes from the suit: a fan, your own breath, a voice in a small speaker by the ear, and whatever travels up through boots and gloves.
// One set of voices, made when the outer door opens and let go when it has shut.
import { rnd } from './audio-synth.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const BREATH = 4.1; // seconds, in and out, at rest: the mist on the visor keeps time with it

export class SuitSound {
  constructor(W) { this.W = W; this.n = null; this.t = 0; this.ph = 0; this.work = 0; }
  on() { try { if (this.n) return; const S = this.W.snd, x = S?.x; if (!x || !S.live) return; const out = S.gain(0, S.sum), n = this.n = { out, all: [], x }; const loop = (buf, g, F) => { const s = x.createBufferSource(), k = S.gain(g, out); s.buffer = buf; s.loop = true; if (buf === S.pink) s.loopStart = S.pinkLoop; let q = s; const f = []; for (const [ty, fr, Q] of F) { const b = S.filter(ty, fr, Q); q.connect(b); q = b; f.push(b); } q.connect(k); s.start(0, rnd(1.5)); n.all.push(s); return { g: k.gain, f }; };
      n.fan = loop(S.pink, .010, [['bandpass', 420, .8], ['lowpass', 1500, .5]]); n.breath = loop(S.white, 0, [['bandpass', 900, .9], ['lowpass', 2600, .4]]); n.low = loop(S.pink, 0, [['lowpass', 260, .6]]); n.jet = loop(S.white, 0, [['bandpass', 1700, .7], ['lowpass', 4200, .5]]); n.hull = loop(S.pink, 0, [['lowpass', 90, .7]]); // the ship herself, through the soles
      const o = x.createOscillator(), k = S.gain(.0016, out); o.type = 'triangle'; o.frequency.value = 212; o.connect(k); o.start(); n.all.push(o); n.chord = [58.27, 87.31, 116.54, 174.61].map((f, i) => { const a = x.createOscillator(), b = x.createOscillator(), g = S.gain(0, out); a.frequency.value = f; b.frequency.value = f * 1.004; a.type = b.type = i > 1 ? 'triangle' : 'sine'; a.connect(g); b.connect(g); a.start(); b.start(); n.all.push(a, b); return g.gain; }); // the shawl, when it is awake: B flat, like the drive
      out.gain.setTargetAtTime(1, x.currentTime, .8); S.amb.gain.setTargetAtTime(0, x.currentTime, .8); /* and nothing at all from outside the suit */ } catch (e) { console.warn('sound:', e); this.n = null; } }
  off() { const n = this.n; this.n = null; if (!n) return; try { const t = n.x.currentTime; n.out.gain.setTargetAtTime(0, t, .5); this.W.snd.amb.gain.setTargetAtTime(1, t, .8); for (const o of n.all) o.stop(t + 3); setTimeout(() => n.out.disconnect(), 3400); } catch { } }
  /* effort 0..1, jets 0..1, standing 0..1, shawl 0..1 */
  update(dt, effort, jets, standing, shawl) { this.work += (effort - this.work) * Math.min(1, dt * .25); this.ph = (this.ph + dt / (BREATH * (1 - .38 * this.work))) % 1; const p = this.ph, inn = p < .38 ? Math.sin(p / .38 * Math.PI) : 0, exh = p > .46 && p < .92 ? Math.pow(Math.sin((p - .46) / .46 * Math.PI), .8) : 0; this.out = exh; if (!this.n && this.W.snd?.live) this.on(); const n = this.n; if (!n || (this.t += dt) < .045) return; this.t = 0; const t = n.x.currentTime, s = (q, v, k = .07) => q.setTargetAtTime(v, t, k), w = .75 + .6 * this.work; s(n.breath.g, (inn * .030 + exh * .021) * w); s(n.breath.f[0].frequency, inn ? 1250 : 720); s(n.low.g, exh * .030 * w); s(n.jet.g, jets * .050, .05); s(n.hull.g, standing * .020, .3); n.chord.forEach((g, i) => s(g, shawl * [.017, .010, .0075, .0028][i] * (.35 + .65 * standing) * (.8 + .2 * Math.sin(t * (.21 + i * .07))), .6)); }
  /* one-shots, all of them muffled: they arrive through bone */
  hit(name, v = 1) { try { const S = this.W.snd; if (!S?.live || !S.on || !this.n) return; const t = S.x.currentTime + .01, e = S.strip(S.sum, v * .68, rnd(-.12, .12), 0, name === 'radio' ? 0 : 1400); this[name](S, e, t); S.cur = null; } catch (e) { console.warn('sound:', e); } }
  boot(a, d, t) { const v = rnd(.94, 1.06); a.tone(d, t, [92 * v, 54 * v], .11, { g: .34, a: .003 }); a.modes(d, t, [[212, .16, .06], [388, .10, .03], [702, .05, .014]], 1, v); a.noise(d, t, .03, { g: .12, a: .001, F: [['lowpass', 900, .6]] }); }
  lift(a, d, t) { a.tone(d, t, [140, 210], .05, { g: .06, a: .01 }); a.noise(d, t, .05, { g: .05, a: .01, F: [['bandpass', 600, 1]] }); }
  grab(a, d, t) { a.noise(d, t, .06, { g: .16, a: .006, F: [['lowpass', 620, .6]] }); a.tone(d, t, [120, 84], .06, { g: .10, a: .004 }); }
  clunk(a, d, t) { a.tone(d, t, [78, 46], .22, { g: .42, a: .003 }); a.modes(d, t, [[143, .38, .12], [257, .28, .07], [431, .2, .04], [688, .12, .02]], 1); a.noise(d, t, .05, { g: .16, a: .001, F: [['lowpass', 800, .6]] }); }
  seat(a, d, t) { a.noise(d, t, .16, { g: .10, a: .04, F: [['bandpass', [300, 700], .9]] }); this.clunk(a, d, t + .15); }
  bell(a, d, t) { a.modes(d, t, [[523, .5, .14], [1244, .3, .05]], 1); }
  radio(a, d, t) { a.noise(d, t, .10, { g: .22, a: .004, F: [['bandpass', 2100, 1.2]] }); a.tone(d, t + .02, 1180, .05, { g: .075, a: .004 }); }
  wake(a, d, t) { for (const [f, q, g] of [[58.27, 0, .20], [87.31, .9, .11], [116.54, 1.8, .09], [174.61, 2.9, .05], [233.08, 4.2, .032]]) a.tone(d, t + q, f, 9 - q * .8, { g, a: 1.6, r: 3.5, vib: [.5, 6] }); }
}
