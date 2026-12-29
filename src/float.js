// Floating: how somebody moves when nothing holds them down. Used indoors when the gravity is off (gravity.js), and by whoever goes outside.
//
//   new Drift({ field, r, ... })   a body with a place, a speed and a view. field(p, n) gives the distance to the nearest surface and its direction away from it
//   new Grip(W)                    what the player is asking for, from keys, pad and dragging, in the body's own terms
//   new Air(W, get)                the rooms' maps of open air (tools/air.mjs) as such a field
//
// She goes where she looks. Pushing off something is quick; swimming in the middle of a room is slow; and nobody can hurt themselves.
import * as THREE from 'three';
import { spreading } from './air.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, E = new THREE.Euler(0, 0, 0, 'YXZ'), qa = new THREE.Quaternion(), va = V(), vb = V(), nn = V();
export const EYE = 1.66;

export class Drift {
  constructor(o) { Object.assign(this, { p: V(), v: V(), base: new THREE.Quaternion() /* which way is up: turn this when 'up' changes */, yaw: 0, pit: 0, roll: 0, vt: 0, vp: 0, r: .30, swim: 1.35, drag: .42 /* of the air, a second */, stop: 1.5 /* more of it when nobody is asking for anything */, top: 2.1, bounce: .16, near: 9, n: V(0, 1, 0), hit: 0, moved: 0 }, o); }
  aim(o = new THREE.Quaternion()) { return o.copy(this.base).multiply(qa.setFromEuler(E.set(this.pit, this.yaw, this.roll))); }
  dir(x, y, z, o = V()) { return o.set(x, y, z).applyQuaternion(qa.setFromEuler(E.set(this.pit, this.yaw, 0))).applyQuaternion(this.base); } // ahead is (0, 0, -1)
  place(p, yaw, pit) { this.p.copy(p); this.v.set(0, 0, 0); this.near = 9; this.good = null; if (yaw !== undefined) this.yaw = yaw; if (pit !== undefined) this.pit = pit; this.vt = this.vp = 0; return this; }
  /* turning has weight, and she banks a little into it. g: a Grip's answer; look: the pitch asked for by dragging */
  look(dt, g, lim = 1.45) { this.vt += (g.turn * 1.6 - this.vt) * Math.min(1, dt * 7); this.vp += (g.climb * 1.1 - this.vp) * Math.min(1, dt * 7); this.yaw += this.vt * dt + g.dyaw; this.pit = cl(this.pit + this.vp * dt + g.dpit, -lim, lim); this.roll += ((this.calm ? 0 : cl(this.vt * .055 + g.dyaw / Math.max(dt, .004) * .012 - g.side * .03, -.11, .11)) - this.roll) * Math.min(1, dt * 2.6); }
  go(dt, g) {
    const w = this.dir(g.side, 0, -g.ahead, va); w.addScaledVector(vb.set(0, 1, 0).applyQuaternion(this.base), g.rise); const l = w.length(), ask = l > .01; if (l > 1) w.divideScalar(l);
    const hold = this.near < .95 ? 1.7 : 1, run = g.run ? 1.5 : 1; if (ask) this.v.addScaledVector(w, this.swim * hold * run * dt); this.v.multiplyScalar(Math.exp(-dt * (ask ? this.drag : this.drag + this.stop * (this.near < .95 ? 1 : .35)))); const top = this.top * run, s = this.v.length(); if (s > top) this.v.multiplyScalar(1 - (1 - top / s) * Math.min(1, dt * 2.5)); this.step(dt); }
  kick(d, k) { this.v.addScaledVector(d, k); }
  // along the way, a few centimetres at a time, pushed out of whatever is nearer than r
  step(dt) { this.hit = 0; const L = this.v.length() * dt, n = Math.max(1, Math.ceil(L / .05)), h = dt / n; va.copy(this.p); for (let i = 0; i < n; i++) { this.p.addScaledVector(this.v, h); for (let k = 0; k < 3; k++) { const d = this.near = this.field(this.p, nn); this.n.copy(nn); if (d >= this.r) break; this.p.addScaledVector(nn, Math.min(this.r - d, d > .13 ? .022 : .06) /* something that comes up to you moves you aside; it does not throw you */); const a = this.v.dot(nn); if (a < 0) { this.hit = Math.max(this.hit, -a); this.v.addScaledVector(nn, -a * (1 + this.bounce)); } } } if (this.near > .04) (this.good ??= V()).copy(this.p); else if (this.good && this.good.distanceTo(this.p) < 3) { this.p.copy(this.good); this.v.multiplyScalar(-.2); } /* never on the wrong side of anything */ this.moved = va.distanceTo(this.p); }
}

/* the player's wishes. Dragging turns the view directly; keys turn it with weight. Arrow keys, W A S D and the pad as when walking; E and Q (or the two extra buttons) up and down */
export class Grip {
  constructor(W, on) { this.W = W; this.raw = new Set(); this.on = on; this.out = { turn: 0, climb: 0, ahead: 0, side: 0, rise: 0, run: 0, dyaw: 0, dpit: 0, any: 0 }; addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey && !e.altKey) this.raw.add(e.code); }); addEventListener('keyup', e => this.raw.delete(e.code)); addEventListener('blur', () => this.raw.clear()); this.up = 0; for (const [c, v] of [['up', 1], ['dn', -1]]) { const b = document.querySelector('#pad .' + c); if (!b) continue; b.addEventListener('pointerdown', e => { e.preventDefault(); this.up = v; try { b.setPointerCapture(e.pointerId); } catch { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (this.up === v) this.up = 0; }); b.addEventListener('contextmenu', e => e.preventDefault()); } }
  static show(on) { document.documentElement.classList.toggle('afloat', !!on); } // the two buttons, and their lines in the help
  read() { const k = this.W.keys, r = this.raw, o = this.out, h = n => k.has(n) ? 1 : 0; if (this.W.modal) { for (const n in o) o[n] = 0; return o; }
    const q = r.has('KeyQ') && !r.has('ArrowLeft') ? 1 : 0, e = r.has('KeyE') && !r.has('ArrowRight') ? 1 : 0; o.turn = h('l') * (1 - q) - h('r') * (1 - e); o.climb = h('u') - h('d'); o.ahead = h('f') - h('b'); o.side = h('sr') - h('sl'); o.rise = cl((r.has('KeyE') ? 1 : 0) - (r.has('KeyQ') ? 1 : 0) + this.up, -1, 1); o.run = h('run'); o.any = o.turn || o.climb || o.ahead || o.side || o.rise ? 1 : 0; return o; } // dyaw and dpit are filled in by whoever reads the dragging
}

/* the air in the rooms. A map is a few kilobytes until somebody floats near it; then the distance to the nearest surface is worked out for every box of it, a little each frame */
const DEEP = 1.6;
export class Air {
  constructor(W, zips) { this.W = W; this.zips = zips; this.maps = {}; this.queue = []; this.extra = []; /* other things in the way: (p, n) => distance */ }
  has(id) { return !!this.zips[id]; }
  async load(id) { if (!this.zips[id]) return null; const m = this.maps[id]; if (m) return m.ready; const o = this.maps[id] = { id }; o.ready = (async () => { const a = new Uint8Array(await new Response(new Blob([this.zips[id]]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), h = JSON.parse(new TextDecoder().decode(a.subarray(0, 96))), [X, Y, Z] = h.n, N = X * Y * Z, F = new Uint8Array(N); for (let i = 0; i < N; i++) F[i] = a[96 + (i >> 3)] >> (i & 7) & 1 ^ 1; o.h = h; o.work = spreading(F, h.n, 9000); await new Promise(r => { o.done = r; this.queue.push(o); }); return o; })(); return o.ready; }
  /* a few milliseconds of it, or all of it for a room that is needed now */
  work(ms, need) { const t = performance.now(); if (need && this.maps[need]?.work) { const o = this.maps[need]; let r; do r = o.work.next(); while (!r.done); this.settle(o, r.value); } while (this.queue.length && performance.now() - t < ms) { const o = this.queue[0]; if (!o.work) { this.queue.shift(); continue; } const r = o.work.next(); if (r.done) { this.queue.shift(); this.settle(o, r.value); } } }
  settle(o, D) { const s = o.h.s, N = D.length, B = o.D = new Uint8Array(N); for (let i = 0; i < N; i++) { const d = (D[i] - .5) * s; B[i] = d <= 0 ? 0 : d >= DEEP ? 255 : Math.round(d / DEEP * 255); } o.work = null; o.done?.(o); }
  drop() { this.maps = {}; this.queue.length = 0; } // back to a few kilobytes
  sample(o, x, y, z) { const { n: [X, Y, Z], s, o: c } = o.h, B = o.D; x = (x - c[0]) / s - .5; y = (y - c[1]) / s - .5; z = (z - c[2]) / s - .5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i >= X - 1 || j >= Y - 1 || k >= Z - 1) return 0; x -= i; y -= j; z -= k; const a = (k * Y + j) * X + i, b = a + X, d = a + X * Y, e = d + X, u = 1 - x; return ((B[a] * u + B[a + 1] * x) * (1 - y) * (1 - z) + (B[b] * u + B[b + 1] * x) * y * (1 - z) + (B[d] * u + B[d + 1] * x) * (1 - y) * z + (B[e] * u + B[e + 1] * x) * y * z) * DEEP / 255; }
  /* how far from anything at p (in the world), among the rooms that can be seen; n: the way out. Rooms overlap a little in their doorways, and the more open one counts. Sets this.R to the room p is in */
  at(p, n) { const W = this.W; let best = -1, bo = null, bl = null, ry = 0; const seen = [W.room, ...W.show]; for (let i = 0; i < seen.length; i++) { const R = i ? W.rooms[seen[i]] : seen[i], o = R && (!i || R !== W.room) && this.maps[R.id]; if (!o?.D) continue; const f = R.frame, dx = p.x - f.x, dz = p.z - f.z, c = Math.cos(f.ry), s = Math.sin(f.ry), l = [dx * c - dz * s, p.y - f.y, dx * s + dz * c], d = this.sample(o, ...l) + (i ? 0 : .02); if (d > best) { best = d; bo = o; bl = l; ry = f.ry; this.R = R; } } if (!bo) { n.set(0, 1, 0); return 9; }
    const e = bo.h.s * .8, [x, y, z] = bl, gx = this.sample(bo, x + e, y, z) - this.sample(bo, x - e, y, z), gy = this.sample(bo, x, y + e, z) - this.sample(bo, x, y - e, z), gz = this.sample(bo, x, y, z + e) - this.sample(bo, x, y, z - e), c = Math.cos(ry), s = Math.sin(ry); n.set(gx * c + gz * s, gy, gz * c - gx * s); if (n.lengthSq() < 1e-8) n.set(0, 1, 0); else n.normalize(); let d = best;
    for (const f of this.extra) { const q = f(p, vb); if (q < d) { d = q; n.copy(vb); } } return d; }
}
