// The ways: what is behind the walls. A shaft as wide as an arm is long goes down past all six decks; on every deck there is a landing, and from the landings crawls lead to a flap in every compartment aboard. Nobody knows it is there except one.
// Where everything is stands in src/ways-map.js; what it is made of in src/ways-parts.js; what each deck looks like from behind in src/ways-decks.js; what she keeps there, and what she thinks about it, in src/ways-finds.js.
// It is built and lit like any room, but it hangs on no deck: src/ways.js carries all of it to whichever flap somebody is at.
import * as THREE from 'three';
import { G, PI, reseed, shp, grid } from '../kit.js';
import { NODE } from '../device.js';
import { LN } from '../core.js';
import { L } from '../fittings.js';
import { DH, W2, D2, LX, LZ, LH, CW, CH, OFF, deckAt, ENDS, lineOf, mouthOf, LEDGES, BOX, PEEP } from '../ways-map.js';
import { sign } from '../screens.js';
import { SQ, surfaces, prints, slot, crawl, bone, rub, elbow, on, mix, sm } from '../ways-parts.js';
import { DECKS, dressDrop, ledges } from '../ways-decks.js';
import { hoard, foot, left, HOARD, breaker, outer, hot, tray } from '../ways-finds.js';
import { FLAPS } from '../flap-at.js';
const GAIN = 11, BYID_ = { ...FLAPS, own: 1 }, ORDER = Object.keys(ENDS); // which ends have a flap
/* a flat sheet of any outline, with holes, facing +z */
export const sheet = (k, s, mat, x, y, z, o = {}) => { const g = new THREE.ShapeGeometry(s, 8); g.userData.id = new Uint8Array(g.attributes.position.count); k.add(g, mat, { x, y, z, lm: true, uo: 0, ...o }); };
const box = (x0, x1, y0, y1) => shp([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), hole = (s, x, y, w = CW, h = CH) => s.holes.push(new THREE.Path([[x - w / 2, y], [x - w / 2, y + h], [x + w / 2, y + h], [x + w / 2, y]].map(p => new THREE.Vector2(...p))));

/* one landing: floor, roof and three walls, with an opening for every crawl that leaves it */
function landing(k, d) {
  const D = DECKS[d], ends = Object.entries(ENDS).filter(([, e]) => e.deck === d), at = w => ends.filter(([, e]) => w.includes(e.way)).map(([id]) => { const P = lineOf(id)[0], [ox, oy] = deckAt(d); return { id, x: P[0] - ox, y: P[1] - oy, z: P[2] }; }), wd = 2 * LX, dp = LZ - D2;
  // where she walks: from the edge of the Drop to every way out
  const ways = [...at(['WL', 'EL', 'NE']).map(q => [q.x, q.z]), ...at(['EU', 'WU', 'NW']).map(q => [q.x * .72, q.z * (q.z < -1.4 ? .86 : 1)])], hub = [0, -.80], seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  k.add(grid(28, 22, (u, v) => [mix(-LX, LX, u), 0, mix(-LZ, -D2 + .014, v)], { to: [0, 9, -1] }), 'trail', { keep: 1, uv: [0, -9, 1, 0], lm: true, g: (x, y, z) => { let m = seg(x, z, hub, [0, -D2 + .1]); for (const w of ways) m = Math.min(m, seg(x, z, hub, w)); const e = mix(1, .10, sm(.05, .20, m)); return D.tint.map(c => c * e); } });
  for (const w of ways) { const l = Math.hypot(w[0] - hub[0], w[1] - hub[1]) - .10, a = Math.atan2(w[0] - hub[0], w[1] - hub[1]); if (l > .2) k.at(hub[0] + Math.sin(a) * (l / 2 + .06), .0012 + a * .0001, hub[1] + Math.cos(a) * (l / 2 + .06), a, () => prints(k, l, .22)); } k.at(0, .0014, (-D2 + hub[1]) / 2, 0, () => prints(k, .36, .22));
  const roof = D.roof || D.wall, W = D.wall; k.add(grid(1, 1, (u, v) => [mix(-LX, LX, u), LH, mix(-LZ, -D2, v)], { to: [0, 0, -1] }), roof[0], { lm: true, uo: 0, c: roof[1], ...roof[2] });
  for (const s of [-1, 1]) { const q = box(-dp / 2, dp / 2, 0, LH), mid = -(LZ + D2) / 2; for (const e of at(s > 0 ? ['EL', 'EU'] : ['WL', 'WU'])) hole(q, (e.z - mid) * s, e.y); sheet(k, q, W[0], s * LX, 0, mid, { ry: -s * PI / 2, c: W[1], ...W[2] }); k.at(s * (LX + W2) / 2, 0, -D2, 0, () => k.bx(LX - W2 + .01, LH, .03, 'skin', 0, 0, .0, { c: D.bone, r: .004, lm: true })); }
  { const q = box(-LX, LX, 0, LH); for (const e of at(['NE', 'NW'])) hole(q, e.x, e.y); for (const h of D.holes || []) hole(q, ...h); sheet(k, q, W[0], 0, 0, -LZ, { c: W[1], ...W[2] }); }
  for (const q of [...at(['WL', 'EL', 'NE', 'EU', 'WU', 'NW'])]) { const yaw = lineOf(q.id)[0][3]; k.at(q.x, q.y, q.z, yaw + PI, () => door(k, D, q.y > .1)); }
  for (const [x, z, c, p, w = .16] of D.pools || []) k.lamp(w, w, x, LH - .0012, z, c, p, { rx: PI / 2 }); // where a slot or a lamp in the roof throws a pool on the floor
  // the lip over the Drop: a steel nosing worn to a shine
  k.bx(2 * W2, .05, .05, 'iron', 0, -.0495, -D2 + .02, { r: .012, sg: 1 }); rub(k, 0, .0012, -D2 + .02, 0, .5, .10, { rx: 1 });
}
/* the way into a crawl, seen from the landing: a rim with the corners taken off; the upper ones have a step */
const door = (k, D, up) => { const b = .022, o = shp([[-CW / 2 - b, up ? -b : 0], [CW / 2 + b, up ? -b : 0], [CW / 2 + b, CH + b], [-CW / 2 - b, CH + b]], .012), h = new THREE.Path(shp([[-CW / 2 + .006, .0005], [CW / 2 - .006, .0005], [CW / 2 - .006, CH - .006], [-CW / 2 + .006, CH - .006]], .03).getPoints(4).reverse().map(p => new THREE.Vector2(p.x, Math.max(.0005, p.y)))); o.holes.push(h); k.plate(o, .034, 'skin', 0, 0, .006, { b: .005, seg: 1, cs: 2, c: D.bone, lm: true }); if (up) { k.bx(CW + .05, .020, .15, 'skin', 0, -.0205, .085, { r: .006, sg: 1, c: D.bone, lm: true }); for (const x of [-.14, .14]) k.plate(shp([[0, 0], [.10, 0], [.012, -.07], [0, -.07]], .004), .006, 'skin', x, -.021, .004, { ry: -PI / 2, b: .001, seg: 1, cs: 1, c: D.bone, lm: true }); } };

/* the Drop from the roof of one landing to the roof of the next */
function drop(k, d, last) {
  const D = DECKS[d], hh = last ? LH + 1.98 : DH, y0 = LH - hh; k.at(0, 0, 0, 0, () => {
    for (const s of [-1, 1]) k.at(s * W2, y0, 0, -s * PI / 2, () => { const q = box(-D2 - .02, D2 + .02, 0, hh); if (d === 3 && s < 0) hole(q, -HOARD.z, HOARD.y - deckAt(3)[1] - y0, HOARD.w, HOARD.h); sheet(k, q, D.shaft[0], 0, 0, 0, { c: D.shaft[1], ...D.shaft[2] }); }); sheet(k, box(-W2, W2, y0, -.0), D.shaft[0], 0, 0, -D2, { c: D.shaft[1], ...D.shaft[2] });
    // the hull side: padding, quilted between the frames
    const x0 = -W2 - .004, x1 = W2 + .004, nu = 24, nv = Math.round(hh / SQ[1] * 6); k.add(grid(nu, nv, (u, v) => { const x = mix(x0, x1, u), y = v * hh, a = Math.abs(Math.sin((x - x0) / SQ[0] * PI)), b = Math.abs(Math.sin(y / SQ[1] * PI)), q = Math.pow(a, .5) * Math.pow(b, .5); return [x, y0 + y, D2 + .012 - .050 * q * (.86 + .14 * Math.sin(Math.floor((x - x0) / SQ[0]) * 5 + Math.floor(y / SQ[1]) * 3))]; }, { to: [0, 0, -9] }), 'quilted', { keep: 1, lm: true, c: D.quilt }); for (let i = 1; i < 3; i++) for (let j = 1; j < hh / SQ[1]; j++) k.add(G.lathe([[.0085, 0], [.0065, .0035], [.0001, .005]], 10), 'tarn', { x: x0 + i * SQ[0], y: y0 + j * SQ[1], z: D2 + .010, rx: -PI / 2, lm: false }); });
}
/* where two decks do not quite meet: a deck's edge, with a thickness, and what sticks out either side of it closed off */
function joint(k, d) { const a = OFF[d - 1], b = OFF[d], y = deckAt(d + 1)[1] + LH, D = DECKS[d + 1], x0 = Math.max(a, b) - W2, x1 = Math.min(a, b) + W2; k.at(0, y, 0, 0, () => { const s = shp([[Math.min(a, b) - W2 - .01, -D2 - .01], [Math.max(a, b) + W2 + .01, -D2 - .01], [Math.max(a, b) + W2 + .01, D2 + .01], [Math.min(a, b) - W2 - .01, D2 + .01]]), e = .030; s.holes.push(new THREE.Path(shp([[x0 + e, -D2 + e], [x1 - e, -D2 + e], [x1 - e, D2 - e - .02], [x0 + e, D2 - e - .02]], .05).getPoints(5).reverse())); k.plate(s, .06, 'skin', 0, 0, 0, { rx: PI / 2, b: .006, seg: 2, c: D.bone, lm: true }); }); }
export default {
  id: 'ways', name: 'In', sub: 'Behind the walls', quiet: 1, place: { x: 0, y: -240, z: 300, ry: 0 }, dens: 20, vol: [BOX[0] + .05, BOX[1] + .06, BOX[2] + .05, BOX[3] - .05, BOX[4] - .06, BOX[5] - .05, .28], probe: [.05, -DH * 2 + .3, -.75], env: [0, 0, 0], gain: GAIN, expo: 1.9, foot: 'soft', mirror: false, lmq: 86,
  build(k) {
    // in pieces, so that what cannot be seen need not be drawn; and every deck has reflections of its own (src/ways.js takes them), or brass by the drive would shine with the green of the garden
    surfaces(); reseed(613); k.h = { sections: {}, decks: [], lamps: { uLP: { value: Array.from({ length: LN }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: LN }, () => new THREE.Vector4()) }, uLN: { value: 0 }, uTorN: { value: 0 } } /* only their own lamps shine in here: those of the room next door know nothing about walls */ }; const us = k.h.decks, sec = (n, d, fn) => { if (!NODE) us[d] ??= Object.defineProperty({ ...k.u, ...k.h.lamps, uBp: { value: new THREE.Vector3() }, uBa: { value: new THREE.Vector3() }, uBb: { value: new THREE.Vector3() } }, 'toJSON', { value: () => undefined }); const g = k.layer(() => fn(), { name: n, head: 0, u: us[d] }); if (g) k.h.sections[n] = g; };
    for (let d = 1; d <= 6; d++) { const [x, y] = deckAt(d); sec('drop' + d, d, () => { k.at(x, y, 0, 0, () => drop(k, d, d === 6)); if (d < 6) joint(k, d); else reseed(1); if (d === 1) k.at(OFF[0], LH, 0, 0, () => k.add(G.plane(2 * W2 + .08, 2 * D2 + .08), 'skin', { rx: PI / 2, c: 0x4a4740, lm: true })); for (const q of LEDGES) if (q.deck === d) k.at(q.x, q.y, q.z, 0, () => ledges(k, q)); dressDrop(k, d); k.at(x, y, 0, 0, () => { left(k, d); hot(k, d); }); }); }
    for (let d = 1; d <= 6; d++) sec('land' + d, d, () => { const [x, y] = deckAt(d); k.at(x, y, 0, 0, () => { landing(k, d); DECKS[d].dress?.(k); if (d === 4) k.at(-.52, .465, -LZ + .085, .12, () => tray(k)); }); if (d === 4) k.h.trayAt = [x - .52, y + .47, -LZ + .1]; });
    for (const id in ENDS) sec(id, ENDS[id].deck, () => way(k, id)); sec('hoard', 8, () => k.at(HOARD.x, HOARD.y, HOARD.z, PI / 2, () => hoard(k))); sec('foot', 7, () => foot(k));
  },
};
/* one crawl, and what it opens on */
function way(k, id) { const e = ENDS[id], D = DECKS[e.deck], P = lineOf(id), o = { wall: D.wall, roof: D.roof, tint: D.tint, ...D.ways?.[id] }, peep = id.startsWith('peep:'), blind = !peep && !BYID_[id]; const [b0, b1] = P.bend; if (o.open === 1) o.open = [[1, b1 + .02, P.len - .10]]; crawl(k, P, o); elbow(k, P); for (let s = .06; s < P.len - .05; s += .27) if (s < b0 - .02 || s > b1 + .02) bone(k, P, s, { c: D.bone, ...o.bone }); on(k, P, b1 + .02, 0, () => 0); for (const q of [b0 * .5, (b0 + b1) / 2, b1 + (P.len - b1) * .35, b1 + (P.len - b1) * .8]) on(k, P, q, 0, () => k.lamp(.20, .10, 0, CH - .0012, 0, o.c || D.spill, .42, { rx: PI / 2 })); // a little of everything that comes through everywhere, so that it is never quite dark
  const m = mouthOf(id), w = peep ? PEEP.w : .213, h = peep ? PEEP.h : .233, up = peep ? PEEP.y : 0; k.at(m.x, m.y, m.z, m.yaw + PI, () => { // the end of it: a wall with the opening in it, +z back into the crawl
    const s = box(-CW / 2, CW / 2, 0, CH); if (!blind) hole(s, 0, up || .0001, w, h); sheet(k, s, 'skin', 0, 0, 0, { c: D.bone }); if (id === 'breaker') breaker(k); if (id.startsWith('hole:')) outer(k, +id[5]); if (!blind) k.lamp(w * .8, h * .5, 0, up + h * .5, -.006, o.c || D.spill || L.warm, peep ? 2.4 : 1.6); }); const out = Math.sign(Math.sin(P.at(-1)[3] - P[0][3])) > 0 ? 1 : -1; on(k, P, (b0 + b1) / 2, out, () => k.at(0, .285, .004, 0, () => { slot(k, .115, .009, o.c || D.spill, 5.5, { beam: 0, lit: 8 }); sign(k, `${e.deck}.${String(ORDER.indexOf(id) * 3 + 11)} ${'PCS'[ORDER.indexOf(id) % 3]}`, .026, { asp: 4, y: -.034, z: .0012, c: '#2b2620', px: 44, ls: .16 }); })); /* every corner has a light and a number, or one would not know one from another */ o.dress?.(k, P); }
