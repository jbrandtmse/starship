// What one sees of the gangway from outside: folded up in a frame round her side door, on its way across, lying there, and being pulled in again. gang.js decides when.
//   const V = gangOut(W, E, G)
//   V.tick(t, dt)     every frame, after ev-out.js has put her where she is. It makes itself, a little at a time, as soon as there is anything of her, and is thrown away when she is
//   V.dist(p)         metres from p (world) to the cloth, wherever it is just now: gang.js gives it on to whoever flies (G.dist)
//   V.ready           it is made.   V.make(): all of it at once, for tests and for somebody who comes back to the page
//   V.pose            where the hoops are (gang-out-pose.js; RUN and TAKE there say what happens at which second)
//   V.tip(o)          where the end of it is, in the world: to look at, or to speak to
// It is drawn in her frame, with her light (ev-hull-look.js): gang-out-cloth.js. Halldora, who is on the end of it: gang-out-rider.js. Our own side door is a part of our hull (sideDoor in ship-hull.js); only the leaf of it is put in from here, because it has to be away when the room behind it can be seen.
// Nobody who is in it sees it from outside. Where one does not see what it is made fast to one does not see it either, as with her lines (ev-out.js).
import * as THREE from 'three';
import { LITE } from './device.js';
import { prime } from './lo-prime.js';
import { K } from './ev-hull-look.js';
import { ropes } from './ev-out-bits.js';
import { HOME } from './ev-place.js';
import { OUR, RAD, BAY } from './gang-place.js';
import { pose, RUN, N } from './gang-out-pose.js';
import { cloth } from './gang-out-cloth.js';
import { rider } from './gang-out-rider.js';
import { sideLeaf } from './ship-hull.js';
import { top, edgeX } from './ship-form.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/* the lines that keep it from swinging: [hoop, how far round it, a place on our hull in the world or on her in her own frame, slack] */
const LINES = [[6, 1.9, [36.6, 0, OUR.z + 5.3], .25, 0], [6, -1.9, [36.6, 0, OUR.z - 5.3], .25, 0], [13, 2.0, [40.2, 0, OUR.z + 12], .5, 0], [13, -2.0, [40.2, 0, OUR.z - 12], .5, 0], [35, .9, [-4.36, 2.9, -3.9], .2, 1], [35, -.9, [-4.36, 2.9, -11.1], .2, 1], [29, 1.1, [-4.40, 5.5, -3.9], .5, 1], [30, 2.3, [-4.36, -.45, .2], .6, 1]];

export function gangOut(W, E, G) {
  const V = { ready: false, pose: pose(), tip: o => o, dist: () => 1e4, tick() { }, make() { } }, O = () => E.out, lim = W.scene; let her = null, work = null, C = null, R = null, L = null, rest = 0, flick = 1;
  /* ---- the leaf of our own door: it is there on every day of the year ---- */
  let leaf = null; const hang = () => { if (leaf !== null || !W.ship) return; leaf = false; let m = null; W.ship.traverse(o => { if (o.material?.defines?.MOVE) m = o.material; }); if (!m) return; const M = sideLeaf(), n = M.nv, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(M.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.normals(), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(M.T.slice(0, n * 4), 4)); g.setAttribute('aM', new THREE.BufferAttribute(M.M.slice(0, n * 4), 4)); g.setAttribute('aQ', new THREE.BufferAttribute(M.Q2.slice(0, n * 2), 2)); g.setIndex(new THREE.BufferAttribute(M.I.slice(0, M.ni), 1)); leaf = new THREE.Mesh(g, m); leaf.name = 'our side door'; leaf.frustumCulled = false; leaf.matrixAutoUpdate = false; W.ship.add(leaf); };

  /* ---- made ---- */
  function* make() { const c = cloth(); yield; const r = rider(), l = ropes(LINES.length); yield; c.me.visible = c.lamps.visible = l.me.visible = false; her.add(c.me, c.lamps, r.me, l.me); C = c; R = r; L = l; place(0, 0); yield; yield* prime(W, () => [c.me, c.lamps, r.me, l.me], LITE ? 3 : 4); c.me.visible = c.lamps.visible = l.me.visible = true; r.me.visible = false; V.ready = true; }
  const drop = () => { work = null; V.ready = false; her = null; if (!C) return; for (const o of [C.me, C.lamps, R.me, L.me]) o.removeFromParent(); C.dispose(); R.dispose(); L.dispose(); C = R = L = null; };
  V.make = () => { const g = find(); if (!g) return false; if (her !== g) { drop(); her = g; } work ??= V.ready ? null : make(); const t0 = performance.now(); while (work && performance.now() - t0 < 4000) { if (work.next().done) work = null; } return V.ready; };
  const find = () => W.scene.children.find(o => o.name === 'eventually') || null;

  /* ---- where it is ---- */
  const inv = new THREE.Matrix3(), m3 = new THREE.Matrix3(), ours = new THREE.Matrix4(), a = V3(), b = V3(), c = V3(), near = [0, 0, 0], toHer = (x, y, z, o = b) => { o.set(x, y, z).sub(O().at).applyMatrix3(inv); return o; };
  const place = (t, dt) => { m3.copy(K.uTo.value); inv.copy(m3).transpose(); ours.setFromMatrix3(m3).setPosition(O().at); toHer(OUR.x, OUR.y, OUR.z, a); near[0] = a.x - (OUR.x - HOME.x); near[1] = a.y - (OUR.y - HOME.y); near[2] = a.z - (OUR.z - HOME.z); const mode = { in: 'in', running: 'running', out: 'out', taking: 'taking' }[G.state]; const P = V.pose.at(mode, G.k, t, near);
    /* the last lamp of all, the one at our end: on, off, and on again, when somebody has hit it */ { const T = P.T; flick = mode === 'running' ? T < RUN.last ? 0 : T < RUN.last + .16 ? 1 : T < RUN.last + .5 ? .04 : T < RUN.last + .58 ? .8 : T < RUN.last + .68 ? .1 : 1 : 1; }
    if (!C) return; C.set(P, { t, lit: flick, ours }); R.tick(P, mode, t, dt, (x, y, z) => toHer(x, y, z, c));
    /* the lines go over to both ships when it is fast, one after the other */ const on = mode === 'out' ? 9 : mode === 'running' ? (P.T - RUN.home - .4) / .32 : mode === 'taking' ? (P.T < .9 ? 9 - P.T * 10 : 0) : 0; LINES.forEach(([i, w, q, slack, hers], j) => { const k = ss(0, 1, cl(on - j * .55)); const h = P.H[i]; a.set(h.ax, h.ay, h.az); b.set(0, 1, 0).addScaledVector(a, -a.y).normalize(); c.crossVectors(b, a); const A = lineA.set(h.x, h.y, h.z).addScaledVector(b, Math.cos(w) * (RAD + .05)).addScaledVector(c, Math.sin(w) * (RAD + .05)), B = lineB; if (hers) B.set(...q); else toHer(q[0], top(Math.min(q[0], edgeX(q[2]) - .6), q[2]) + .42, q[2], B); B.lerpVectors(A, B, k); L.set(j, A, B, slack * (.3 + .7 * k) + (1 - k) * .6, k > .02); }); }; const lineA = V3(), lineB = V3();

  V.tip = (o = V3()) => { const h = V.pose.H[0]; return o.set(h.x, h.y, h.z).applyMatrix3(m3.copy(K.uTo.value)).add(O().at); };
  /* ---- how near it is ---- */
  const p_ = V3(); V.dist = p => { if (G.k < .02 || !O()?.seen || E.away) return 1e4; toHer(p.x, p.y, p.z, p_); const H = V.pose.H; let m = 1e9; for (let i = 0; i < N - 1; i++) { const A = H[i], B = H[i + 1], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, l = dx * dx + dy * dy + dz * dz || 1e-6, u = cl(((p_.x - A.x) * dx + (p_.y - A.y) * dy + (p_.z - A.z) * dz) / l), r = l > 9 ? RAD + (BAY - RAD) * Math.sin(Math.PI * u) : RAD, q = Math.hypot(p_.x - A.x - dx * u, p_.y - A.y - dy * u, p_.z - A.z - dz * u) - r - .12; if (q < m) m = q; } return m; };

  /* ---- every frame ---- */
  V.tick = (t, dt) => { hang(); /* somebody comes back in the middle of a visit: she is there behind the title already (ev-out.js), and so is this */ if (!E.phase) { const s = E.kept?.st; if (W.intro?.active && O()?.there && s && !s.away && G.state === 'in') G.here(); else if (G.k && !O()?.seen) G.gone(); } if (leaf) leaf.visible = !W.show.has('side'); const g = O()?.ready || O()?.seen ? find() : null; if (!g) { if (C || work) drop(); return; } if (g !== her) { drop(); her = g; } if (!O().ready) return;
    if (!V.ready) { work ??= make(); if (rest > 0) rest -= dt; else { const t0 = performance.now(), ms = LITE ? 3 : 4; let r; do { r = work.next(); if (r.value > 0) { rest = r.value; break; } if (r.value === 0) break; } while (!r.done && performance.now() - t0 < ms); if (r.done) work = null; } if (!V.ready) { if (G.k > 0) V.pose.at(G.state, G.k, t, near); return; } }
    place(t, dt); const r = W.room, ext = !!(W.extView || W.intro?.active), inn = !ext && (r?.id === 'evgang' || r?.id === 'side'), id = ext ? null : r?.aside ? 'her' : [...W.show].find(i => W.rooms[i]?.hull) || null, v = !E.away && !inn && (ext || !!id); C.me.visible = v; C.lamps.visible = v && V.pose.lamps > 0; L.me.visible = v && V.pose.grip > 0; if (!v) R.me.visible = false; else if (!R.on) R.me.visible = false; };
  void lim; return V;
}
