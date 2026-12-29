// The sound of a small hole: air going out through it, which one finds by turning one's head. And what thin air does to every other sound.
//   const S = new LeakSound(W)
//   S.hole(i, { p: Vector3, k: how hard it blows, 0..1, f: its note, shut: 1 if a finger is on it, door: 1 if it is heard through a shut door })
//   S.thin(0..1)      how much of the air is gone: everything else grows dull and far away
//   S.off()
// Each hole is a hiss with a note in it. Facing it one hears the edge of the note, an octave and a fifth higher, that is not there from the side: ears are poor at front and back, so this helps them a little.
import { rnd } from './audio-synth.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export class LeakSound {
  constructor(W) { this.W = W; this.v = []; this.t = 0; this.lp = null; }
  voice(i) { if (this.v[i]) return this.v[i]; const S = this.W.snd, x = S?.x; if (!x || !S.live) return null; const out = S.gain(0), lp = S.filter('lowpass', 6000, .5), pan = S.pan(0, S.sum), wet = S.gain(.16, S.rev), v = { out, lp, pan, all: [] }; out.connect(lp); lp.connect(pan); lp.connect(wet); v.wet = wet;
    const hiss = (fr, Q, g) => { const s = x.createBufferSource(), b = S.filter('bandpass', fr, Q), k = S.gain(g, out); s.buffer = S.white; s.loop = true; s.connect(b); b.connect(k); s.start(0, rnd(2.5)); v.all.push(s); return { f: b.frequency, g: k.gain }; }, tone = (type, g) => { const o = x.createOscillator(), k = S.gain(g, out); o.type = type; o.connect(k); o.start(); v.all.push(o); return { f: o.frequency, g: k.gain }; };
    v.a = hiss(1500, 24, .55); v.b = hiss(4200, 1.1, .020); v.n = tone('sine', .035); v.e = hiss(4500, 30, 0);
    const d = x.createBufferSource(), dk = S.gain(38); d.buffer = S.drift; d.loop = true; d.playbackRate.value = 5; d.connect(dk); dk.connect(v.n.f); dk.connect(v.a.f); d.start(0, rnd(12)); v.all.push(d); /* it is never quite the same note */ return this.v[i] = v; }
  hole(i, o) { (this.now ??= [])[i] = o; }
  thin(k) { this.k = k; const S = this.W.snd, x = S?.x; if (!x || !S.live) return; if (!this.lp) { if (k < .02) return; this.lp = S.filter('lowpass', 20000, .4, S.sum); for (const n of ['fx', 'amb']) { S[n].disconnect(); S[n].connect(this.lp); } } }
  update(dt) { if ((this.t += dt) < .045) return; this.t = 0; const W = this.W, S = W.snd, x = S?.x; if (!x || !S.live) return; const t = x.currentTime, m = W.cam.matrixWorld.elements, c = W.cam.position; if (this.lp) this.lp.frequency.setTargetAtTime(20000 * Math.pow(.055, cl(this.k || 0)), t, .25);
    if (this.now?.some(o => o && !o.door && o.k > .1)) S.duck = Math.max(S.duck || 0, t + 1.5); /* and the music waits */
    (this.now || []).forEach((o, i) => { if (!o) return; const v = this.voice(i); if (!v) return; const dx = o.p.x - c.x, dy = o.p.y - c.y, dz = o.p.z - c.z, d = Math.hypot(dx, dy, dz) || 1, side = (dx * m[0] + dy * m[1] + dz * m[2]) / d, front = -(dx * m[8] + dy * m[9] + dz * m[10]) / d, face = .5 + .5 * front, near = 1 / (1 + Math.pow(d / 2.3, 1.5)), g = o.k * near * (.44 + .56 * face * face) /* from behind it is still louder than the room, or nobody would know to turn round */ * (o.shut ? .03 : 1) * (o.door ? .5 : 1);
      v.out.gain.setTargetAtTime(g * 1.05, t, .06); v.pan.pan.setTargetAtTime(cl(side * .9, -.9, .9), t, .05); v.lp.frequency.setTargetAtTime(o.door ? 620 : 1700 + 9500 * face * face, t, .06); const f = o.f * (.90 + .10 * o.k); v.a.f.setTargetAtTime(f, t, .2); v.n.f.setTargetAtTime(f, t, .2); v.e.f.setTargetAtTime(f * 3, t, .2); v.e.g.setTargetAtTime(Math.pow(cl(front), 14) * 1.3, t, .06); v.wet.gain.setTargetAtTime(.10 + .25 * (1 - near), t, .1); }); }
  still(i) { const v = this.v[i]; if (this.now) this.now[i] = null; if (!v) return; this.v[i] = null; try { const t = this.W.snd.x.currentTime; v.out.gain.setTargetAtTime(0, t, .05); for (const s of v.all) s.stop(t + .6); setTimeout(() => { v.pan.disconnect(); v.wet.disconnect(); }, 900); } catch { } }
  off() { for (let i = 0; i < this.v.length; i++) this.still(i); this.now = null; const S = this.W.snd, l = this.lp; this.lp = null; this.k = 0; if (l) try { for (const n of ['fx', 'amb']) { S[n].disconnect(); S[n].connect(S.sum); } l.disconnect(); } catch { } }
}
