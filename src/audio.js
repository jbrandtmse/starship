// All the sound aboard, made while you listen: no recordings and no borrowed tunes.
//   audio-synth.js  the bench: tones, noise, echoes, a rendered piano      audio-fx.js     one-shots and feet
//   audio-rooms.js  room tone, place by place                              audio-music.js  the score
// This file is the desk: levels, distance, how many things may sound at once, and which room you are standing in.
import { Synth, HALLS, NONE, rnd, cl } from './audio-synth.js';
import { FX, FEET } from './audio-fx.js';
import { Scene, placeOf, PLACE } from './audio-rooms.js';
import { Score } from './audio-music.js';

const CEIL = .87, MANY = 26, MOST = 40, SWEEP = 2 * Math.PI / 2.6; // peak never above -1.2 dBFS; voices at once; one turn of the red lamps
const LIMIT = { piano: 14, clink: 5, beep: 5 };
// how loud each one-shot is made before the caller's own volume
const TRIM = { beep: 1.65, confirm: 1.15, deny: 1.6, clink: .68, hail: 2.5, hiss: .8, hum: .62, knock: 1.7, page: .65, piano: 1.5, pour: 2.4, purr: .56, spark: 1.7, splash: 1.15, steam: .55, switch: 2, charge: 1.25, clear: 1.4, arrive: 1.15, engage: .75, launch: .85, alarm: .85, cello: .6 };

export class Sound extends Synth {
  constructor(W, ctx) { super(); this.W = W; this.on = true; this.last = {}; this.foot = 1; this.next = 0; this.sleepAt = 0; if (ctx) { this.sim = 1; this.open(ctx); } }

  start() {
    if (this.x) { this.wake(); return; } const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return;
    try { this.open(new C({ latencyHint: 'interactive' })); } catch (e) { console.warn('no sound', e); this.x = null; return; }
    this.wake(); document.addEventListener('visibilitychange', () => document.hidden ? this.x.suspend() : this.wake());
    for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => this.wake(), { passive: true }); // a phone counts only the lift of a finger, and may take the sound away again later
  }
  wake() { const x = this.x; if (x && this.on && x.state !== 'running' && x.state !== 'closed' && !document.hidden) x.resume()?.catch?.(() => { }); }
  get live() { return !!this.x && (this.x.state === 'running' || !!this.sim); }

  open(x) {
    this.init(x); const lim = x.createDynamicsCompressor(), clip = x.createWaveShaper(), n = 2049, c = new Float32Array(n); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .22;
    for (let i = 0; i < n; i++) { const v = (i / (n - 1) * 2 - 1) * 2, m = Math.abs(v); c[i] = Math.sign(v) * (m < .62 ? m : .62 + (CEIL - .62) * Math.tanh((m - .62) / (CEIL - .62))); } clip.curve = c; // straight up to .62, then a shoulder that never passes CEIL
    this.master = this.gain(this.on ? 1 : 0, x.destination); clip.connect(this.master); lim.connect(this.gain(.5 * .6, clip)); this.sum = this.filter('highpass', 24, .6, lim); // the compressor adds its own make-up gain; .6 takes it off again
    this.fx = this.gain(1, this.sum); this.amb = this.gain(1, this.sum); this.mus = this.gain(1, this.sum); this.rev = this.gain(1); this.musRev = this.gain(1, this.rev);
    this.halls = [0, 1].map(() => { const i = this.gain(0), o = this.gain(1, this.sum); this.rev.connect(i); return { i, o, c: null, k: '' }; }); this.hall = 0; this.moveAt = 0;
    this.score = new Score(this); this.scenes = []; this.hull = this.scene('hull', 0); this.alarmAt = 0; this.duck = 0; this.level = { mus: -1, amb: -1 }; this.place = null;
  }

  /* ---- one-shots ---- */
  play(name, vol = 1, o = NONE) { try { this.sound(name, vol, o); } catch (e) { this.trip(e); } }
  sound(name, vol, o) {
    const f = FX[name]; if (!f) { if (name && name !== 'none' && !(this.odd ??= new Set()).has(name)) { this.odd.add(name); console.warn('no sound: ' + name); } return; } if (!this.live || !this.on) return; o ??= NONE;
    const t = this.x.currentTime + .01, key = name; if (name !== 'piano' && this.last[key] > t - .045) return; let g = vol * (TRIM[name] ?? 1), pan = o.pan || 0, lp = 0, wet = .22;
    if (o.at) { const s = this.where(o.at); g *= s.g; pan = s.pan; lp = s.lp; wet = s.wet; } if (g < .006 || !this.room(name, g)) return; this.last[key] = t;
    const e = this.strip(this.fx, g, pan, wet * (this.place?.w ?? .8), lp), s = this.cur; s.n = name; s.g = g; f(this, e, t, (o.p || o.rate || 1) * (name === 'piano' || name === 'cello' ? 1 : rnd(.975, 1.025)), o); this.cur = null;
    if (name === 'alarm' && this.W.alert) { this.bell = s; this.alarmAt = t + SWEEP * .9; this.rounds = 0; } if (name === 'piano' || name === 'cello') this.duck = t + 7; if (name === 'engage') this.duck = t + 5;
  }
  // is there room for one more? Faint things wait outside; failing that, whatever has been sounding longest makes way
  room(name, g) { const S = this.strips, t = this.x.currentTime; let n = 0, same = 0, old = null, kin = null; for (const s of S) { if (s.cut || s.end < t || !s.n) continue; n++; old ??= s; if (s.n === name) { same++; kin ??= s; if (s.g < kin.g * .5) kin = s; } } if (same >= (LIMIT[name] ?? 4)) this.drop(kin, t); else if (n >= MANY && g < .08) return false; else if (n >= MOST) this.drop(old, t); return true; }
  where(at) { const c = this.W.cam, m = c?.matrixWorld?.elements, p = c?.position || NONE, ax = at.x ?? at[0], ay = at.y ?? at[1], az = at.z ?? at[2], dx = ax - (p.x || 0), dy = (ay ?? p.y ?? 0) - (p.y || 0), dz = az - (p.z || 0), d = Math.hypot(dx, dy * .7, dz), q = this.spot ??= { g: 1, pan: 0, lp: 0, wet: .2 }, side = m ? (dx * m[0] + dy * m[1] + dz * m[2]) / Math.max(1.1, d) : 0; q.g = 1 / (1 + Math.pow(d / 4.6, 1.55)); q.pan = cl(side * .8, -.8, .8); q.lp = d > 6 ? Math.max(700, 15000 / (1 + (d - 6) * .3)) : 0; q.wet = Math.min(1.3, .22 + d * .055); return q; }

  footstep(surface) { try { this.step(surface); } catch (e) { this.trip(e); } }
  step(surface) { if (!this.live || !this.on) return; const t = this.x.currentTime + .008; if (this.last.foot > t - .12) return; this.last.foot = t; const run = (this.W.speed || 0) > 3, s = this.foot = -this.foot, f = Object.hasOwn(FEET, surface) ? FEET[surface] : FEET.hard, e = this.strip(this.fx, (run ? .66 : .46) * rnd(.82, 1.1), s * .1 + rnd(-.03, .03), .3 * (this.place?.w ?? .8)); f(this, e, t, s, run); this.cur = null; }

  toggle() { this.on = !this.on; const x = this.x; if (x) { const g = this.master.gain, t = x.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(this.on ? 1 : 0, t, .035); if (this.on) { this.sleepAt = 0; this.wake(); } else this.sleepAt = performance.now() + 400; } return this.on; }

  /* ---- every frame: next to nothing. Ten times a second: look round ---- */
  update(dt) { try { this.turn(dt); } catch (e) { this.trip(e); } }
  // nothing that goes wrong in here may stop the ship: say so, and after a few times fall silent
  trip(e) { this.trips = (this.trips || 0) + 1; if (this.trips < 4) console.warn('sound:', e); if (this.trips > 20 && this.x && !this.sim) { const x = this.x; this.x = null; x.close?.(); } }
  turn(dt) {
    const x = this.x; if (!x) return; if (this.sleepAt && performance.now() > this.sleepAt) { this.sleepAt = 0; if (!this.sim && !this.on) x.suspend(); } if (!this.live) return;
    if (this.jobs.length) this.work(this.sim ? 50 : 1.6); const t = x.currentTime; const W = this.W, sc = this.score, th = sc.th; if (t < this.next && !(th && !th.home && !sc.show(W))) return; this.next = t + .1; this.sweep(t); this.surround(t, W); this.sirens(t, W);
    const p = this.place, out = !!W.intro?.active; this.set('mus', this.still > .5 ? 0 : W.alert ? .06 : t < this.duck ? .1 : sc.th ? 1 : .62, t, W.alert || t < this.duck ? .25 : 1.6); this.set('amb', (out ? .5 : 1) * (1 - (this.still || 0) /* the ship has stopped: 0 to 1, how much of its hum is missing */), t, .5); sc.tick(t, W, W.alert ? null : p.m);
  }
  set(k, v, t, tau) { if (this.level[k] === v) return; this.level[k] = v; this[k].gain.setTargetAtTime(v, t, tau); }
  scene(id, deck) { const s = new Scene(this, id, deck); this.scenes.push(s); return s; }
  surround(t, W) {
    const p = W.intro?.active ? PLACE.space : W.extView ? (W.ride ? PLACE.ride : PLACE.space) : placeOf(W.room), first = !this.place; if (p !== this.place || W.deck !== this.deck) { const k = first ? .5 : .85; this.place = p; this.deck = W.deck; let s = this.scenes.find(q => q.id === p.s && (p.s !== 'corridor' || q.deck === W.deck)); if (!s) s = this.scene(p.s, W.deck); for (const q of this.scenes) if (q !== this.hull) q.fade(q === s ? 1 : 0, t, k); const h = p.h * (.8 + .06 * (W.deck || 1)); if (h !== this.hull.to) this.hull.fade(h, t, k); }
    const S = this.scenes; for (let i = S.length - 1; i >= 0; i--) { const s = S[i]; if (!s.to && s !== this.hull) { if (t > s.dies) { s.stop(); S.splice(i, 1); } } else s.tick(t, W); }
    // the echo changes with the walls: the old room rings out while the new one takes over
    const H = this.halls, now = H[this.hall]; if (p.v === now.k) return; const key = 'echo:' + p.v, b = this.need(key, null, true); if (!b) return; const o = H[1 - this.hall]; if (o.c && o.k !== p.v) { if (!this.moveAt) { this.moveAt = t + .3; o.o.gain.setTargetAtTime(0, t, .05); return; } if (t < this.moveAt) return; o.i.disconnect(); o.c.disconnect(); o.c = null; }
    this.moveAt = 0; if (!o.c) { const c = this.x.createConvolver(); c.buffer = b; o.i.connect(c); c.connect(o.o); o.c = c; o.k = p.v; o.o.gain.cancelScheduledValues(t); } o.o.gain.setTargetAtTime(HALLS[p.v].g, t, .04); o.i.gain.setTargetAtTime(1, t, .12); now.i.gain.setTargetAtTime(0, t, .12); this.hall = 1 - this.hall;
  }
  // at general quarters the call comes round with the red lamps, twice firmly and then further off
  sirens(t, W) { if (W.alert) { if (!this.alarmAt) this.alarmAt = t; if (t < this.alarmAt - .15) return; const ph = SWEEP - ((W.t || 0) % SWEEP), at = Math.max(t + .02, this.sim && !W.t ? this.alarmAt : t + ph % SWEEP); if (at - t > .3) return; const n = this.rounds = (this.rounds || 0) + 1, v = n < 3 ? .42 : n % 4 === 3 ? .3 : .2; const e = this.strip(this.fx, v * (TRIM.alarm ?? 1), 0, .5, n < 3 ? 0 : 2600), s = this.cur; s.n = 'alarm'; s.g = v; FX.alarm(this, e, at, 1, NONE); this.cur = null; this.bell = s; this.alarmAt = at + SWEEP * .8; } else if (this.alarmAt) { this.alarmAt = 0; if (this.bell) { this.drop(this.bell, t, .06); this.bell = null; } } }
}
