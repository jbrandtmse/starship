// Low Harbour: a round crater on a small moon, a lake in it, and a town stacked round it like shelves with lamps in them, in which nobody has ever sat down. See ROOMS.md, "To Low Harbour".
// The numbers: low-plan.js. What it is made of and lit by: low-mats.js, low-look.js, low-light.js. The parts of it: low-quay.js, low-town.js, low-hat.js (the Hall from outside), low-crater.js, low-sky.js, low-water.js, low-her.js (the ship at the quay). What goes on: low-live.js, with every word in low-words.js and every sound in low-sound.js.
import * as THREE from 'three';
import { LOW, WATER, PLANK, BERTH } from '../lo-place.js';
import { LOWFOLK } from '../lo-folk.js';
import { NODE } from '../device.js';
import { Town, PI } from '../low-build.js';
import { LU, surfaces } from '../low-mats.js';
import { looks, halos } from '../low-look.js';
import { gather, forget } from '../low-light.js';
import { quay } from '../low-quay.js';
import { houses, streets, shops } from '../low-town.js';
import { hat } from '../low-hat.js';
import { crater } from '../low-crater.js';
import { sky } from '../low-sky.js';
import { Water } from '../low-water.js';
import { parts, smoke } from '../low-parts.js';
import { signs } from '../low-signs.js';
import { her } from '../low-her.js';
import { live, extraLamps, HIGH, FARDOOR } from '../low-live.js';
import { WORLD, HOUSES, LAMPS, LV, HALLAT, bulbs, SX0, SX1, SZ0, SZ1, H, step, land, INSIDE } from '../low-plan.js';
export { PLACES } from '../low-plan.js';
/* how high the town is, for the light: roofs, levels, the stair */
const tops = (x, z) => { let y = x > -.2 ? WATER : 0; if (x < -17) y = 3.4; if (x < -28.7) y = 9.6; if (x < -47.6) y = 14.4; if (x < -59) y = 19; if (z > SZ0 && z < SZ1 && x < SX0 && x > SX1) y = step(x); if (Math.abs(z) > 47) y = Math.max(land(x, z), x > -.2 ? WATER : 0); const q = H(x - HALLAT.x, z - HALLAT.z); if (q < 41) y = 19 + 10.5 + (41 - q) * .6; for (const h of HOUSES) if (x < h.xf + .2 && x > h.xb - .2 && z > h.z0 && z < h.z1) { const u = Math.abs((z - (h.z0 + h.z1) / 2) / (h.z1 - h.z0) * 2); y = Math.max(y, h.y + h.eave + (h.side ? h.rise * .5 : h.rise * (1 - u))); } return y; };
/* across the water a door stands open, and somebody has come out of it with a lamp */ const farDoor = T => { const [x, y, z] = FARDOOR; T.at(x, y, z, -PI / 2 - .33, () => { T.quad('glow', [-.5, 0, -.2], [.5, 0, -.2], [.5, 2.3, -.2], [-.5, 2.3, -.2], { c4: [[1.5, .82, .34], [1.5, .82, .34], [.9, .46, .18], [.9, .46, .18]], uv: [-1, 0, -1, 0], keep: 1 }); T.box(1.8, .14, 5.4, 'wood', .3, -.02, 2.5, { c: [.36, .27, .19] }); T.box(3.6, 3.1, .3, 'plaster', 0, 1.5, -.38, { c: [.42, .30, .22] }); T.quad('slate', [-2.1, 2.9, .2], [2.1, 2.9, .2], [2.1, 4.1, -1.6], [-2.1, 4.1, -1.6], { c: [.5, .4, .4] }); T.lathe([[.0, 0], [.13, 0], [.15, .45], [.13, .80], [.21, .84], [.17, 1.15], [.20, 1.38], [.07, 1.46]], 'cloth', .5, 0, 3.4, { seg: 9, c: [.20, .10, .08] }); T.sph(.115, 'matte', .5, 1.62, 3.4, { c: [.30, .20, .14], seg: 9 }); }); };
let S = null;
export default {
  id: 'low', later: 1, abroad: 1, quiet: 1, name: 'Low Harbour', sub: 'Mind the step. There is only the one', deck: 4, world: LOW, nobake: true, probe: [-4, 3.4, -20], foot: 'hard', expo: 1.1, arrive: [-1.0, -3.22, PI / 2],
  outdoors: { sun: WORLD.light, sunCol: [2.5, 1.46, .78], sky: [.17, .17, .26], gnd: [.105, .080, .062], fog: [.00075, .006], fogC: [.17, .14, .18], fogS: [.60, .34, .22] },
  *build(k) {
    k.h = {}; const T = new Town(k); if (NODE) { for (const g of [quay(T), streets(T)]) while (!g.next().done); k.solids.push(...T.K.solids); return; } S = { T, k, plank: { on: false } }; this.S = S; k.area((x, z) => !!S?.plank.on && x > -1.1 && x < 1.75 && Math.abs(z - PLANK.z) < .40, 0); const surf = surfaces(); surf.sign = yield* signs(); yield; const M = S.M = yield* looks(k, surf); yield;
    yield* houses(T); yield* streets(T); yield* quay(T); yield* hat(T); yield* shops(T); farDoor(T); S.mesh = yield* T.pour(M); yield; S.crater = yield* crater(k, M); yield; S.sky = sky(k); yield; S.water = new Water(k); yield; S.parts = yield* parts(k, M); yield;
    { const nb = S.parts.boats[0].count, X = extraLamps(); { let y = 0; for (let i = -4; i <= 10; i++) for (let j = -6; j <= 6; j++) y = Math.max(y, land(HIGH[0] + i, HIGH[2] + j)); S.highY = y + 1.6; } for (const l of X) if (l.high) l.p[1] = S.highY; const L = [...LAMPS.filter(l => l.kind !== 'in').map(l => ({ p: l.p, w: l.w, c: l.c, k: l.kind === 'porch' ? 1.6 : 1, s: l.kind === 'porch' ? .34 : .13 })), ...S.crater.lamps, ...bulbs().map(q => ({ ...q, k: .30, s: .055 })), ...X]; S.boatAt = L.length; S.boatLamps = nb; for (let i = 0; i < nb; i++) L.push({ p: [0, -99, 0], w: -1, k: .9, s: .11 }); S.halos = halos(L); k.put(S.halos); k.put(S.smoke = smoke([...T.smoke, ...S.crater.smoke])); } yield;
    S.her = yield* her(k, S.sky); { const g = new THREE.BoxGeometry(.72, 2.12, 1.04), m = S.lobby = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x140b05, side: THREE.BackSide })); m.position.set(BERTH.x - 4.33 + .36, 1.03, PLANK.z); m.name = 'low lobby'; m.visible = false; k.put(m); } S.water.hide.push(S.sky.lid, S.parts.fish, S.parts.pebble, ...S.parts.plank, ...S.parts.wheel, ...S.parts.rope, ...S.parts.hook, ...S.parts.hands, ...S.parts.glass, ...S.parts.arrow, ...S.parts.bell, ...S.parts.folk, ...S.parts.leaves.flat(), S.her.who.g, S.her.flags, S.lobby, S.smoke, ...['soft', 'sign', 'plain'].map(n => S.mesh[n]).filter(Boolean)); yield* gather(tops, (x, z) => { const q = H(x - HALLAT.x, z - HALLAT.z); return q > 34.2 && q < 42 || x > -66.8 && x < -60 ? .62 : .13; }); void LV; void INSIDE; void THREE; void LU; void PI; },
  fold() { S?.her?.dispose(); S = this.S = null; forget(); },
  crew: () => LOWFOLK,
  live(W, R) { return live(W, R, S); },
};
