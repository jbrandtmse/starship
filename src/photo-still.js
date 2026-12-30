// Time standing still. Whoever takes a picture wants the cup to stay where it is, half way to the mouth, and wants it to go on from there afterwards as if nothing had been.
//   const T = new Still(W)      T.stop()   T.go()      as often as one likes
// The picture is the easy part: nobody is asked to move (main.js, W.tick). Three clocks go on by themselves and have to be held as well:
//   what was put off until later (setTimeout, and with it W.later): everything that is waiting is taken down with the time it still had, and hung up again. What is asked for while time stands still is not held: only the camera asks then;
//   the sound card's own clock: the whole desk is put to sleep, so that a tune goes on with the very note it stopped at. Pictures that follow the music (theatre-play.js, crew-play.js) already know what to do about a gap: it is the same as looking away to another tab;
//   the day aboard (ship-time.js) counts only frames, so it stands by itself.
// It is not silent meanwhile. The room goes on humming, softly: a second, small desk (audio.js) with nothing on it but the tone of the place one is in. It is thrown away afterwards.
import { Sound } from './audio.js';
const G = globalThis, set = G.setTimeout, clear = G.clearTimeout, page = typeof window !== 'undefined', wait = new Map(); let held = false, last = 2e9;
export const later = (f, ms) => set.call(G, f, ms), never = id => clear.call(G, id);
if (page) {
  const arm = (id, j, ms) => { j.at = performance.now() + ms; j.t = set.call(G, () => { wait.delete(id); j.f(...j.a); }, ms); };
  G.setTimeout = (f, ms = 0, ...a) => { if (typeof f !== 'function' || held) return set.call(G, f, ms, ...a); const id = ++last, j = { f, a }; wait.set(id, j); arm(id, j, Math.max(0, +ms || 0)); return id; };
  G.clearTimeout = id => { const j = wait.get(id); if (!j) return clear.call(G, id); clear.call(G, j.t); wait.delete(id); };
  var hold = () => { if (held) return; held = true; const now = performance.now(); for (const j of wait.values()) { clear.call(G, j.t); j.left = Math.max(0, j.at - now); } }, let_go = () => { if (!held) return; held = false; for (const [id, j] of wait) arm(id, j, j.left); };
}
export const waiting = () => [...wait.values()].map(j => held ? j.left : j.at - performance.now()); // for the tests

export class Still {
  constructor(W) { this.W = W; this.on = false; this.n = 0; }
  stop() { if (this.on) return; this.on = true; hold(); const s = this.W.snd, x = s?.x, n = ++this.n; if (!x || !s.on) return; s.wake = () => { }; /* or the first touch would start it again */ const g = s.master.gain, t = x.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .022); later(() => { if (this.on && this.n === n) x.suspend()?.catch?.(() => { }); }, 110); this.hum(1); }
  go() { if (!this.on) return; this.on = false; this.n++; let_go(); const s = this.W.snd, x = s?.x; if (s) delete s.wake; this.hum(0); if (!x || !s.on) return; s.wake(); const g = s.master.gain, t = x.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1, t + .02, .06); }

  /* ---- the room, and nothing but the room ---- */
  hum(k) {
    if (k && !this.h) { const C = G.AudioContext || G.webkitAudioContext; try { const x = new C({ latencyHint: 'interactive' }); this.h = new Sound(this.W, x); this.h.master.gain.value = 0; this.at = 0; x.resume()?.catch?.(() => { }); } catch (e) { console.warn('no hum', e); this.h = null; } }
    const h = this.h; if (!h) return; const g = h.master.gain, t = h.x.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k ? .7 : 0, t, k ? .35 : .12);
  }
  /* every frame, while a picture is being taken */
  tick() { const h = this.h; if (!h || h.x.state !== 'running') return; const t = h.x.currentTime; if (t < this.at) return; this.at = t + .1; try { h.sweep(t); if (this.on) h.surround(t, this.W); if (h.jobs.length) h.work(1.5); } catch (e) { console.warn('hum:', e); this.away(); } }
  sfx(name, v = 1, o) { if (this.h && this.W.snd?.on) this.h.play(name, v, o); else this.W.sfx(name, v, o); }
  /* the picture is taken, and everybody goes home */
  away() { this.go(); const h = this.h; this.h = null; if (h) later(() => h.x.close?.()?.catch?.(() => { }), 700); }
}
