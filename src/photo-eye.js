// The camera's eye, going about by itself while everybody stands still. It drifts rather than walks: slow, with a little weight, wherever one looks.
//   const E = new Eye(W, lens)     E.start()   from exactly where one was looking; what comes first is the picture one had      E.move(dt, ask)   true if anything has changed
//   E.p  E.q  E.fov                where, which way, how wide      E.tilt(a)   E.zoom(f)      ask: { x, y, z (right, up, back; -1 to 1), fast, dx, dy (turned by hand, radians), turn, nod }
// It never goes through anything. Aboard it asks the maps of open air made for floating (float.js, tools/air.mjs), with the doors and the people that are in none. Where there is no map, or for what is too small to be on it, it feels its way: a very small picture is taken towards
// where it is going, only for the distances in it, and what stands there is remembered as points in the world (Lens.around). So the rocks, the tents, the inside of a shuttle and the outside of the ship need nothing prepared.
// And it stays within a few steps of whoever is taking the picture.
import * as THREE from 'three';
import { Air } from './float.js';
import { LITE } from './device.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), X = new V3(1, 0, 0), FACES = [[0, 0], [Math.PI / 2, 0], [Math.PI, 0], [-Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2]];
export const R0 = .15; // as near as it goes: closer than that, and a wide lens would look in behind things
export class Eye {
  constructor(W, lens) {
    this.W = W; this.L = lens; this.p = new V3(); this.q = new Q(); this.base = new Q(); this.v = new V3(); this.o = new V3(); this.n = new V3(); this.a = new V3(); this.b = new V3(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.q1 = new Q(); this.fov = 62;
    this.pts = FACES.map(() => ({ n: 0, at: new V3(1e9, 0, 0), xyz: new Float32Array(32 * 32 * 3) })); this.dir = FACES.map(([y, x]) => new Q().setFromEuler(new THREE.Euler(x, y, 0, 'YXZ'))); this.air = null;
  }
  /* which way is up here: outside it is wherever one's boots are, and in a shuttle it is her own roof */
  start() {
    const W = this.W, c = W.cam, out = W.room?.id === 'eva' || W.flight?.on || W.dive?.on || W.extView; this.p.copy(c.position); this.o.copy(c.position); this.q.copy(c.quaternion); this.fov = this.fov0 = c.fov; this.near = c.near; this.v.set(0, 0, 0); this.gone = 0; this.r = R0;
    if (out) { this.e.setFromQuaternion(c.quaternion); const roll = this.e.z; if (W.dive?.on || Math.abs(roll) < .02) this.base.identity(); else this.base.copy(c.quaternion); } else this.base.identity();
    this.e.setFromQuaternion(this.q1.copy(this.base).invert().multiply(c.quaternion)); this.yaw = this.yw = this.e.y; this.pit = this.pt = this.e.x; this.roll = this.rl = this.e.z; this.fv = this.fov;
    for (const f of this.pts) { f.n = 0; f.at.set(1e9, 0, 0); } this.map = false; const G = W.gravity?.air; this.leash = W.flight?.on || W.room?.id === 'eva' ? 14 : W.room?.world || W.room?.outdoors ? 12 : 16;
    { const g = this.L.panes = []; W.scene.traverseVisible(o => { for (const m of [].concat(o.material || [])) if (m.transparent && !m.depthWrite && m.name === 'glass' && !g.includes(m)) g.push(m); }); }
    /* a map is a few kilobytes until somebody needs it */
    if (!out && W.airMaps?.[W.room?.id]) { const air = this.air = new Air(W, W.airMaps); air.extra.push(...G?.extra || []); for (const id of new Set([W.room.id, ...W.show])) if (air.has(id)) air.load(id); }
  }
  stop() { this.air?.drop(); this.air = null; this.map = false; }
  /* how far from the nearest thing p is, and in n the way from it */
  field(p, n) { const near = this.map ? this.air.at(p, n) : 9e9; let m = 1e9, x = 0, y = 1, z = 0; for (const f of this.pts) { const A = f.xyz; for (let i = 0; i < f.n; i += 3) { const dx = p.x - A[i], dy = p.y - A[i + 1], dz = p.z - A[i + 2], d = dx * dx + dy * dy + dz * dz; if (d < m) { m = d; x = dx; y = dy; z = dz; } } } m = Math.sqrt(m); if (m - .02 >= near) return near; n.set(x, y, z).divideScalar(m || 1); return m - .02; }
  /* one look round, in the direction that matters most; all six when it starts to move */
  feel(all) { const { pts, dir, p, v, L, b } = this; let best = -1, bs = all ? -1e9 : .10; for (let i = 0; i < 6; i++) { const f = pts[i], old = f.at.distanceTo(p); if (all) { f.n = L.around(p, dir[i], .02, f.xyz); f.at.copy(p); continue; } b.set(0, 0, -1).applyQuaternion(dir[i]); const s = old * (1 + 1.6 * Math.max(0, b.dot(v) / (v.length() || 1))); if (s > bs) { bs = s; best = i; } } if (best >= 0) { const f = pts[best]; f.n = L.around(p, dir[best], .02, f.xyz); f.at.copy(p); } }
  step(dt) {
    const { p, v, n, a } = this, L = v.length() * dt; if (L < 1e-6) return false; const k = Math.max(1, Math.ceil(L / .03)), h = dt / k; let went = false;
    for (let i = 0; i < k; i++) { a.copy(p).addScaledVector(v, h); for (let j = 0; j < 4; j++) { const d = this.field(a, n); if (d >= this.r) break; const into = v.dot(n); if (into < 0) v.addScaledVector(n, -into); a.addScaledVector(n, Math.min(this.r - d, .02) + 1e-4); } const d = this.field(a, n); if (d < this.r * .6 || d < .012) { v.multiplyScalar(.3); break; } p.copy(a); this.r = Math.max(this.r, Math.min(R0, d)); /* where it began may have been closer: it need not jump back to be let go */ went = true; }
    /* the leash is made of rubber */ a.copy(p).sub(this.o); const l = a.length(); if (l > this.leash) { p.addScaledVector(a, (this.leash - l) / l); const s = v.dot(a) / l; if (s > 0) v.addScaledVector(a, -s / l); } return went;
  }
  /* carried along, with all that it remembers */
  along(d) { this.p.add(d); this.o.add(d); for (const f of this.pts) { f.at.add(d); const A = f.xyz; for (let i = 0; i < f.n; i += 3) { A[i] += d.x; A[i + 1] += d.y; A[i + 2] += d.z; } } }
  tilt(a) { this.rl = cl(a, -Math.PI / 2, Math.PI / 2); } zoom(f) { this.fv = f; }
  move(dt, k) {
    if (this.air && !this.map) { this.air.work(5, this.W.room.id); if (this.air.maps[this.W.room.id]?.D) { const d = this.air.at(this.p, this.n); this.map = d > .06; this.r = Math.min(this.r, d); } if (this.air.maps[this.W.room.id]?.D && !this.map) { this.air.drop(); this.air = null; } } else this.air?.work(2);
    const far = Math.tan(this.fov * Math.PI / 360) / Math.tan(31 * Math.PI / 180) /* through a long lens everything is quicker */, e = 1 - Math.exp(-dt * 16), E1 = 1 - Math.exp(-dt * 5), S = k.fast ? 2.7 : .95, open = !this.map && (this.W.room?.outdoors || this.leash < 15) ? 1.5 : 1;
    this.yw += (k.dx + k.turn * 1.15 * dt) * Math.min(1.25, far); this.pt = cl(this.pt + (k.dy + k.nod * .9 * dt) * Math.min(1.25, far), -1.54, 1.54);
    const y0 = this.yaw, p0 = this.pit, r0 = this.roll, f0 = this.fov; this.yaw += (this.yw - this.yaw) * e; this.pit += (this.pt - this.pit) * e; this.roll += (this.rl - this.roll) * e; this.fov += (this.fv - this.fov) * (1 - Math.exp(-dt * 11)); if (Math.abs(this.fv - this.fov) < .004) this.fov = this.fv; if (Math.abs(this.yw - this.yaw) < 1e-5) this.yaw = this.yw; if (Math.abs(this.pt - this.pit) < 1e-5) this.pit = this.pt; if (Math.abs(this.rl - this.roll) < 1e-5) this.roll = this.rl;
    const turned = this.yaw !== y0 || this.pit !== p0 || this.roll !== r0 || this.fov !== f0; if (turned || this.gone) this.q.copy(this.base).multiply(this.q1.setFromEuler(this.e.set(this.pit, this.yaw, this.roll, 'YXZ')));
    const ask = k.x || k.y || k.z, w = this.b.set(k.x, 0, k.z).applyQuaternion(this.q); w.addScaledVector(this.a.set(0, 1, 0).applyQuaternion(this.base), k.y); if (w.lengthSq() > 1) w.normalize(); /* close to things it goes carefully: it sees them in time, and so does whoever is composing */ w.multiplyScalar(S * open * cl(.45 + .55 * far, .3, 1) * (this.gone ? cl((this.field(this.p, this.n) - .05) / .75, .24, 1) : .3)); this.v.lerp(w, E1); if (!ask && this.v.lengthSq() < 4e-6) { this.v.set(0, 0, 0); return turned; }
    if (!this.map || !LITE) { /* the maps are coarse, and know nothing of a hand on a rail: where there is strength enough, both are asked */ if (!this.gone) { this.feel(true); this.r = cl(this.field(this.p, this.n), .02, R0); } else if (this.gone % (LITE && this.map ? 3 : 2) === 0) this.feel(); } this.gone++; return this.step(dt) || turned;
  }
}
