// The outside of the ship, the approach at the start, and the flypast.
import * as THREE from 'three';
import { buildHull, tender, canopyGrid, NAME, REG, O_, L_ } from './ship-hull.js';
import { LK, Gather, hullMat, windowMesh, lampMesh, plume, canopyMesh, names } from './ship-look.js';
import { SPACE } from './sky.js';
import { flights } from './ship-fly.js';
import { cl, sm, skin, N } from './ship-form.js';

export async function buildShip(W) {
  const t0 = performance.now(); LK.tName.value = names(); const nw = names.w; NAME.L = NAME.h * nw.name / 444; REG.L = REG.h * nw.reg / 444; const { M, win, lights, floods, panes } = buildHull(), nor = M.normals(), t1 = performance.now(), G = new THREE.Group(); G.name = 'ship';
  const g = new THREE.BufferGeometry(), nv = M.nv; g.setAttribute('position', new THREE.BufferAttribute(M.P.slice(0, nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(M.T.slice(0, nv * 4), 4)); g.setAttribute('aM', new THREE.BufferAttribute(M.M.slice(0, nv * 4), 4)); g.setAttribute('aQ', new THREE.BufferAttribute(M.Q2.slice(0, nv * 2), 2)); g.setIndex(new THREE.BufferAttribute(M.I.slice(0, M.ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -13, 80), 260);
  const decals = lettering(nw);
  const hull = new THREE.Mesh(g, hullMat(decals, floods)); hull.name = 'hull'; hull.frustumCulled = false; G.add(hull); G.add(windowMesh(win), lampMesh(lights), plume(), canopyMesh(canopyGrid()), ...panes.map(canopyMesh));
  // what a room inside may see of it: from the bridge everything ahead; from the lounge the two tines, slid aft so that the root of the fork meets that room's own glass
  const part = keep => { const I = M.I, P = M.P, a = []; for (let i = 0; i < M.ni; i += 3) if (keep(I[i] * 3, P) && keep(I[i + 1] * 3, P) && keep(I[i + 2] * 3, P)) a.push(I[i], I[i + 1], I[i + 2]); const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(a), 1)); q.boundingSphere = g.boundingSphere; const m = new THREE.Mesh(q, hull.material); m.frustumCulled = false; m.visible = false; G.add(m); return m; };
  const bow = part((v, P) => P[v + 2] < 3), fork = part((v, P) => P[v + 2] < -33.5 && !(Math.abs(P[v]) < 8.8 && P[v + 2] > -37)), parts = [hull, bow, fork], outside = G.children.filter(o => !parts.includes(o) && !o.geometry?.isInstancedBufferGeometry), lounge = W.rooms.lounge, standin = lounge?.group.getObjectByName('tines'); for (const id of ['bridge', 'lounge', 'observation', 'study']) if (W.rooms[id]) W.rooms[id].hull = 1; ['study', 'observation'].forEach((id, i) => { const R = W.rooms[id]; if (!R) return; const f = R.frame, b = R.box; LK.uCutF.value[i].set(f.x, f.z, Math.cos(f.ry), Math.sin(f.ry)); LK.uCutB.value[i].set(b[0] - .08, b[3] + .08, b[2] - .08, .3); }); // the rooms whose windows look out along her
  const craft = tenders(G, decals, floods);
  G.traverse(o => { if (!o.userData.moves) o.matrixAutoUpdate = false; }); W.scene.add(G); W.ship = G; W.mirror.hide.push(G);
  const gather = new Gather(W.renderer, g, nv, M.P, nor); gather.run(W.sky);
  const pts = []; for (let i = 0; i < nv; i += Math.ceil(nv / 2600)) pts.push(M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]);
  const dist = p => { let d = 1e9; for (let i = 0; i < pts.length; i += 3) { const x = pts[i] - p.x, y = pts[i + 1] - p.y, z = pts[i + 2] - p.z; d = Math.min(d, x * x + y * y + z * z); } return Math.sqrt(d); };
  let mode = -1; W.shipDist = dist; flights(W, dist);
  console.info('ship', JSON.stringify({ tris: M.ni / 3 | 0, verts: nv, windows: win.length, lamps: lights.length, geometry: Math.round(t1 - t0), all: Math.round(performance.now() - t0) }));
  W.updates.push(() => { if (!G.visible) { if (W.cam.near !== .05) { W.cam.near = .05; W.cam.updateProjectionMatrix(); } return; } LK.uDrive.value = W.drive ?? 1; { const c = SPACE.uPc.value, r = c.length(), d = (Math.acos(cl(SPACE.uSunD.value.dot(c) / r, -1, 1)) - Math.asin(Math.min(1, 1 / r))) * 57.3, v = sm(-.4, .7, d), h = sm(-.2, 5, d); LK.uSunC.value.setRGB(3.95 * v, 3.66 * v * (.42 + .58 * h), 3.25 * v * (.16 + .84 * h)); } /* the planet can stand in front of the sun */ LK.uPxA.value = 2 * Math.tan(W.cam.fov * Math.PI / 360) / W.post.h; const out = !!(W.extView || W.intro?.active), md = out ? 0 : W.show.has('lounge') ? 2 : 1; LK.uCut.value = md === 1 ? 1 : 0; if (md !== mode) { mode = md; parts.forEach((m, i) => { m.visible = i === md; }); outside.forEach(m => { m.visible = md === 0; }); LK.uOff.value.set(0, 0, md === 2 ? 18.6 : 0); LK.uClip.value = [1e4, 3, -34][md]; if (standin) standin.visible = false; } const n = out ? cl((dist(W.cam.position) - 5) * .35, .05, W.ride ? .28 : 10) : .05; if (W.cam.near !== n) { W.cam.near = n; W.cam.updateProjectionMatrix(); } if (gather.key !== gather.now()) gather.run(W.sky); craft(W.t, md !== 2); });
}

/* where the name goes. o: lower left corner, u and v: across and up, divided by the length twice so that a dot product gives 0..1 */
function lettering(w) {
  const D = [], put = (o, right, up, n, h, r, wpx, hpx, c, flood) => { const W = h * wpx / hpx, q = (a, L) => a.map(v => v / L); D.push({ o, u: q(right, W), v: q(up, h), n, r, c, W, flood }); return W; }; const rn = [12 / 4096, 1 - 492 / 1024, w.name / 4096, 444 / 1024], rr = [12 / 4096, 1 - 1004 / 1024, w.reg / 4096, 444 / 1024], nm = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
  // along the flank below the shoulder, and higher up on the back; each reads from its own side
  for (const [q, r, px] of [[NAME, rn, w.name], [REG, rr, w.reg]]) for (const s of [1, -1]) { const x = O_(q.z) - q.d, p = skin(1, x, q.z, .4), n = nm([N[0], N[1], 0]), up = [-n[1], n[0], 0]; put([(p[0] - up[0] * q.h / 2) * s, p[1] - up[1] * q.h / 2, q.z + s * q.L / 2], [0, 0, -s], [up[0] * s, up[1], 0], [n[0] * s, n[1], 0], q.h, r, px, 444, q === REG ? 1 : 0); }
  // the twelve-rayed sun, on each tine
  for (const s of [1, -1]) { const z = -72, x = (L_(z) + O_(z)) / 2 - .5, p = skin(1, x, z, 0), h = 8.6; put([(p[0]) * s + h / 2 * s, 0, z + s * h / 2], [0, 0, -s], [-s, 0, 0], [0, 1, 0], h, [2752 / 4096, 1 - 1016 / 1024, 496 / 4096, 496 / 1024], 1, 1, 1); }
  return D;
}

/* three tenders on their rounds: closed curves, always moving, nose first */
function tenders(G, decals, floods) {
  const M = tender(), g = new THREE.BufferGeometry(), n = M.nv; g.setAttribute('position', new THREE.BufferAttribute(M.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.normals(), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(M.T.slice(0, n * 4), 4)); g.setAttribute('aM', new THREE.BufferAttribute(M.M.slice(0, n * 4), 4)); g.setAttribute('aQ', new THREE.BufferAttribute(M.Q2.slice(0, n * 2), 2)); g.setIndex(new THREE.BufferAttribute(M.I.slice(0, M.ni), 1));
  const mat = hullMat(decals.slice(0, 1), floods.slice(0, 1), 1), lampG = lampMesh([{ p: [2.95, -.2, 3.6], tone: 160, size: .34, k: 1.2 }, { p: [-2.95, -.2, 3.6], tone: 160, size: .34, k: 1.2 }, { p: [0, 2.5, 2.1], tone: 120, size: .09, k: 2, blink: 1 }, { p: [1.8, 0, -1.5], tone: 80, size: .08, k: 1.5 }, { p: [-1.8, 0, -1.5], tone: 40, size: .08, k: 1.5 }]);
  const R = [ // closed rounds: metres; seconds for one; where along it to begin
    [[[78, -16, 92], [92, -10, 20], [74, 6, -70], [30, 22, -118], [-34, 24, -104], [-84, 14, -20], [-96, 2, 90], [-70, 20, 190], [0, 44, 230], [62, 24, 190], [84, -6, 140]], 88, .62],
    [[[-20, 26, 40], [-44, 24, 100], [-40, 26, 160], [-8, 34, 196], [30, 28, 150], [40, 24, 84], [18, 24, 34], [0, 22, 10]], 60, .2],
    [[[44, -48, 40], [8, -58, -30], [-40, -46, 10], [-58, -44, 90], [-30, -54, 170], [20, -50, 196], [56, -40, 130]], 74, .5] ].map(([p, T, o]) => { const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q)), true, 'centripetal'); c.arcLengthDivisions = 400; const q = new THREE.Group(), a = new THREE.Mesh(g, mat), b = lampG.clone(); a.frustumCulled = b.frustumCulled = false; q.userData.moves = a.userData.moves = b.userData.moves = 1; q.add(a, b); G.add(q); return { c, T, o, q }; }), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(), m4 = new THREE.Matrix4();
  return (t, on = true) => { for (const r of R) { r.q.visible = on; if (!on) continue; const u = ((t / r.T + r.o) % 1 + 1) % 1; r.c.getPointAt(u, P); r.c.getTangentAt(u, A); r.c.getTangentAt((u + .02) % 1, B); up.set(0, 1, 0).addScaledVector(B.sub(A), 1.6).normalize(); m4.lookAt(P, B.copy(P).add(A), up); r.q.position.copy(P); r.q.quaternion.setFromRotationMatrix(m4); } }; }
