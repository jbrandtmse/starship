// How the train goes: a number of metres, a speed, and where that puts everything else. The carriages never move; the country is turned and slid past them as one stiff piece, so whatever is right in one frame is right in all of them.
//   ride.S, ride.v         metres come (0 .. LEN), metres a second     ride.odo   metres altogether
//   ride.stand             seconds it has been standing at the halt, or -1
//   ride.ready()           may it leave? set by whoever knows where the visitor is (train-do.js)
//   ride.hear(name, where) something has happened that makes a noise
import * as THREE from 'three';
import { V, PI } from './kit.js';
import { clamp, sst } from './holo-lib.js';
import { LEN, FLOOR, pose, gap, wrap, heading, LAMPS, TUN, VIA, OTHER, otherAt, loopX, at, inTunnel } from './train-map.js';
import { TR } from './train-light.js';
import { WEST } from './train-land.js';
export const HALTS = 120; // how long it stands
/* over the arches and past the village it goes slower still, so that one can look */
export const cruise = S => 10.6 - 3.3 * sst(VIA[0] - 60, VIA[0] - 5, S) * sst(VIA[1] + 40, VIA[1], S) - 2.0 * sst(560, 620, S) * sst(890, 840, S) - 1.6 * sst(TUN[1] + 10, TUN[1] + 50, S) * sst(2010, 1950, S);
const JOINT = 11.4, AXLES = [1.05, -.65, -4.8, -6.5, -9.9, -11.6, -15.6, -17.3, -21.8, -23.5]; // a rail is so long; the wheels come over each gap in pairs
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Ride {
  constructor(C, S = 60) { this.C = C; this.S = S; this.v = cruise(S); this.odo = S; this.stand = -1; this.ready = () => true; this.hear = () => { }; this.p = {}; this.m = new THREE.Matrix4(); this.r = new THREE.Matrix4(); this.tick = 0; this.roll = 0; this.bump = 0; this.night = 0; this.t = 0; this.swayX = 0; this.soft = 1; this.lit = LAMPS.map(l => { const [X, Z] = at(l[0], l[1]); return { u: l[0], p: V(X, l[2], Z), c: V(...l[3]).multiplyScalar(l[4]) }; }); this.q = V(); this.eye = V(); }
  /* one step. The brakes are gentle: a third of a metre a second, every second */
  step(dt) { this.t += dt; if (this.stand >= 0) { this.stand += dt; this.v = 0; if (this.stand > HALTS && this.ready()) this.go(); return; }
    const left = LEN - this.S, want = Math.min(cruise(this.S), Math.sqrt(2 * .30 * left) + .03), a = want < this.v ? .62 : .34 * (1 - .4 * this.v / 11); this.v += clamp(want - this.v, -a * dt, a * dt); const d = Math.min(this.v * dt, left), was = this.S; this.S += d; this.odo += d; if (left > 40 && left - d <= 40) this.hear('brake'); if (LEN - this.S < .006) { this.S = 0; this.v = 0; this.stand = 0; this.hear('stop'); }
    // wheels over the joints
    for (let i = 0; i < AXLES.length; i++) { const u0 = was + AXLES[i], u1 = was + d + AXLES[i]; if (Math.floor(u0 / JOINT) !== Math.floor(u1 / JOINT)) { this.hear('joint', AXLES[i]); if (!calm) this.bump = Math.min(1, this.bump + .22 * Math.min(1, this.v / 7) * (Math.abs(AXLES[i] - (this.eyeZ || 0)) < 4 ? 1.6 : .4)); } } }
  go() { this.stand = -1; this.v = .02; this.hear('start'); }
  /* put the country where it belongs. cam: where the eye is, in the carriage's own frame */
  place(cam, dt = 0) { const C = this.C, p = pose(this.S, this.p), c = Math.cos(p.th), s = Math.sin(p.th), k = Math.min(1, this.v / 9), t = this.t; this.eyeZ = cam.z; this.bump *= Math.exp(-dt * 11);
    const sw = calm ? 0 : k; this.roll = sw * (.0030 * Math.sin(t * 1.9) + .0016 * Math.sin(t * 3.3 + 1) + .0008 * Math.sin(t * 7.1)); this.swayX = sw * (.004 * Math.sin(t * 1.9 + .6) + .002 * Math.sin(t * 4.3)); const by = sw * .0016 * Math.sin(t * 11.3) - this.bump * .0022;
    this.m.makeRotationY(-p.th); this.m.elements[12] = -(p.X * c - p.Z * s); this.m.elements[14] = -(p.X * s + p.Z * c); this.m.elements[13] = -FLOOR; this.r.makeRotationZ(this.roll); this.r.elements[12] = this.swayX; this.r.elements[13] = -by; C.group.matrix.multiplyMatrices(this.r, this.m); C.group.matrixWorldNeedsUpdate = true;
    const H = TR.trH.value, G = TR.trG.value; H.x = c; H.y = s; H.z = this.night; const u = wrap(this.S + clamp(cam.z, -27, 4)); H.w = sst(TUN[0] - 2, TUN[0] + 6, u) * sst(TUN[1] + 2, TUN[1] - 6, u); this.tun = H.w; G.set(WEST[0] * c - WEST[1] * s, .13, WEST[0] * s + WEST[1] * c); TR.trS.value.set(this.S, this.v, this.lamps ?? 1, 1);
    // the two lamps out there that matter most
    let a = -1, b = -1, da = 80, db = 80; for (let i = 0; i < this.lit.length; i++) { const d = Math.abs(gap(this.lit[i].u, this.S + clamp(cam.z, -24, 0))); if (d < da) { b = a; db = da; a = i; da = d; } else if (d < db) { b = i; db = d; } } [a, b].forEach((i, j) => { const P = TR.trL.value[j], K = TR.trK.value[j]; if (i < 0) { P.set(0, -99, 0, 0); return; } this.q.copy(this.lit[i].p).applyMatrix4(C.group.matrix); P.set(this.q.x, this.q.y, this.q.z, 27); K.copy(this.lit[i].c).multiplyScalar(5.2 * sst(80, 50, j ? db : da)); });
    // tunnel lamps, and the train that comes the other way
    const inT = this.S + 4 > TUN[0] && this.S - 28 < TUN[1], D = TR.trD.value; D.x = this.S % 14; D.y = inT ? 1 : 0; const uo = otherAt(this.S), near = Math.abs(gap(this.S, OTHER.meet)) < 300; D.w = 0; if (C.other) { C.other.visible = near; if (near) { for (let i = 0; i < C.other.children.length; i++) { const g = C.other.children[i], u1 = uo + g.userData.u0, u2 = u1 + g.userData.len, a1 = at(u1, loopX(wrap(u1))), a2 = at(u2, loopX(wrap(u2))); g.position.set(a2[0], 0, a2[1]); g.rotation.y = Math.atan2(a1[0] - a2[0], a1[1] - a2[1]); g.updateMatrix(); g.matrixWorldNeedsUpdate = true; } const z = gap(uo, this.S); D.z = z; D.w = sst(z - 2, z + 2, cam.z) * sst(z + OTHER.len + 2, z + OTHER.len - 6, cam.z) * (this.S > OTHER.from && this.S < OTHER.to ? 1 : 0); } } }
  /* the eye on the map, for whoever has to know what is near it */
  onMap(x, z, out) { const p = this.p, c = Math.cos(p.th), s = Math.sin(p.th); out.x = p.X + x * c + z * s; out.z = p.Z - x * s + z * c; return out; }
}
