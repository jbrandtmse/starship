// What happens behind the walls: what turns and flickers there, what she thinks when she comes upon something, the Hoard, what a cat can do there in an emergency, and what is at the end of the way down.
//
//   W.ways.hoard.things()          what lies in the Hoard and may be picked up: [{ id, name, p: place in the world, who }]
//   W.ways.hoard.take(id)          she has it in her mouth now. It is gone from the Hoard until it is laid down again, there or anywhere
//   W.ways.hoard.put(id)           laid down in the Hoard: one of its own things, or a kind of thing from outside: 'spoon', 'sock', 'cork', 'biscuit', 'card', 'pen', 'stone', 'key', 'button'. True if there was room
//   W.ways.hoard.lay(id, R, p)     laid down in a room, at p in the world. If whoever misses it is near, or comes by, they are glad, and never find out how
//                                  (while somebody is her this happens by itself: she stares at a thing there and has it in her mouth, and wherever she puts it down is where it is; whatever she puts down in the Hoard stays there)
//   W.ways.hoard.near(p)           is that point in the Hoard?
//   W.ways.hoard.body(id, R)       what it looks like, for whoever carries it: a THREE.Group, 2 to 12 cm long, on its own origin, in the light of room R. One at a time; null hides it
//   W.ways.leaks.dark              the back of the main breaker: { R, p: where to stare at (world), sit: where from (world), lift(k): 0 to 1, how far she has stared it up }. At 1 it does what a hand would do
//   W.ways.leaks.holes             the backs of the holes in the hull: [{ end, i(): which of run.holes, or -1, p, n (world), near(q): 0 to 1, how close a point is to it }]; whoever settles against one calls run.cork(i, true)
//   W.ways.found, W.ways.home      what she has come upon (ids from FINDS), and whether she has shown you the end of it. Kept between visits (W.store, 'ways')
import * as THREE from 'three';
import { Kit, V, PI } from './kit.js';
import { roomUniforms } from './core.js';
import { LITE } from './device.js';
import { LIT } from './ways-parts.js';
import { FINDS, THINGS, HOARD, SIT, HOME, thing, build, KINDS, PLACES } from './ways-finds.js';
import { mouthOf, deckAt, FOOT } from './ways-map.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function waysLive(W, R, S) {
  const h = R.h, a = V(), q = V(), o2 = V(), calm = matchMedia('(prefers-reduced-motion: reduce)'); let clock = 0, hush = 3, still = 0;
  /* ---- what is kept ---- */
  const kept = (() => { const o = W.store.get('ways'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; })(), ids = L => Array.isArray(L) ? L.filter(s => typeof s === 'string' && s.length < 20) : [];
  const mem = { found: ids(kept.found).filter(i => FINDS.some(f => f.id === i)), seen: ids(kept.seen).filter(thing), gone: ids(kept.gone).filter(i => thing(i)?.back), brought: ids(kept.brought).filter(i => KINDS[i]).slice(0, PLACES.length), home: kept.home ? 1 : 0 }, save = () => W.store.set('ways', mem); S.found = mem.found; S.home = !!mem.home; S.mem = mem;
  const think = (t, sec) => { hush = 3.2 + t.length * .062; W.mind?.(t, sec); }, busy = () => W.modal || W.quiet || hush > 0;

  /* ---- the Hoard ---- */
  const own = h.hoard, cu = R.h.decks[8], extra = PLACES.map((p, i) => ({ p, i, g: null, id: null })), sec = h.sections.hoard;
  const make = (id, u, refl) => { const k = new Kit({ u }); build(k, id); const g = k.finish(); g.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMap = refl; }); return g; };
  const fill = () => extra.forEach((e, i) => { const id = mem.brought[i] || null; if (e.id === id) return; if (e.g) { sec.remove(e.g); e.g.traverse(o => o.geometry?.dispose()); e.g = null; } e.id = id; if (!id) return; const g = e.g = make(id, cu, R.refls[LITE ? 1 : 7]?.texture || R.refl.texture); a.set(...e.p); g.position.set(HOARD.x + a.z, HOARD.y + a.y + .0015, HOARD.z - a.x); g.rotation.y = i * 1.9; g.updateMatrixWorld(true); sec.add(g); });
  const show = () => { for (const t of THINGS) own[t.id].visible = !mem.gone.includes(t.id) && t.id !== mouth; }; let mouth = null;
  const hold = roomUniforms(), bodies = {}; let worn = null, lit = null; const dress = X => { if (lit === X) return; lit = X; for (const n in hold) if (X.u[n]) hold[n].value = X.u[n].value; for (const id in bodies) bodies[id].traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMap = X.refl.texture; }); }; /* like the leaves of the lift: it takes the light of wherever it is */
  const laid = []; const H = S.hoard = {
    near: p => { S.local(p, o2); return o2.x < HOARD.x + .12 && o2.x > HOARD.x - HOARD.d && Math.abs(o2.z - HOARD.z) < HOARD.w / 2 && Math.abs(o2.y - HOARD.y) < .3; },
    things: () => THINGS.filter(t => t.back && own[t.id].visible).map(t => ({ id: t.id, name: t.name, who: t.who, p: own[t.id].getWorldPosition(V()) })),
    take: id => { const t = thing(id); if (!t?.back || mem.gone.includes(id) || mouth) return false; mouth = id; show(); return true; },
    put: id => { if (thing(id)) { if (mouth === id) mouth = null; mem.gone = mem.gone.filter(i => i !== id); } else { if (!KINDS[id]) return false; if (mem.brought.length >= PLACES.length) mem.brought.shift(); mem.brought.push(id); fill(); if (!busy()) think(KINDS[id].think); } H.body(null); show(); save(); W.sfx('pat', .12); return true; },
    lay: (id, X, p) => { const t = thing(id); if (mouth === id) mouth = null; if (!t || !X?.u) return false; if (!mem.gone.includes(id)) mem.gone.push(id); show(); save(); const g = make(id, X.u, X.refl.texture), l = X.group.worldToLocal(p.clone()); g.position.copy(l); X.group.add(g); laid.push({ id, t, X, g, p: p.clone(), at: W.t }); H.body(null); return true; },
    body: (id, X = W.room) => { if (worn) worn.visible = false; worn = null; if (!id || !thing(id) && !KINDS[id]) return null; const g = bodies[id] ??= (() => { const g = make(id, hold, X.refl.texture); W.scene.add(g); return g; })(); lit = null; dress(X); g.visible = true; return worn = g; } };
  /* somebody finds it. They do not ask. It would only spoil it */
  let quiet_ = 0; const glad = () => { for (let i = laid.length; i--;) { const l = laid[i]; if (!W.show.has(l.X.id) || W.t - l.at < 1.5) continue; const p = W.people.find(o => o.name === l.t.who && o.shown && Math.hypot(o.x - l.p.x, o.z - l.p.z) < 2.4 && Math.abs(o.y - l.p.y) < 1.8); if (!p || W.modal || W.t < quiet_) continue; quiet_ = W.t + 6; laid.splice(i, 1); W.say(p, l.t.glad); p.smile = .8; W.words?.note?.('found', l.id); /* and they go on talking about it (life-memory.js) */ setTimeout(() => { l.X.group.remove(l.g); l.g.traverse(o => o.geometry?.dispose()); }, 1800); } };
  fill(); show();
  /* what sort of thing it is that she has carried in from somewhere, by its shape: they are all remembered as one of a kind */
  const kindOf = z => { const [s, m, l] = [...z].sort((x, y) => x - y); return l > m * 3 ? l > .12 ? 'spoon' : m > .012 ? 'key' : 'pen' : s < m * .3 ? l < .062 ? 'biscuit' : 'card' : l < .024 ? 'button' : l < .045 ? 'cork' : 'stone'; };
  /* her mouth: something from the Hoard goes where she puts it down; something from outside, put down here, stays */
  let had = null; const carried = () => { const P = W.paws, it = P?.on ? P.holds : null; if (had && it !== had) { const w = had, here = P?.on && P.p && H.near(P.p); had = null; if (w.hoard) { if (!P?.on || here) { if (mouth === w.hoard) H.put(w.hoard); } else { const x = P.p.x - Math.sin(P.yaw) * .13, z = P.p.z - Math.cos(P.yaw) * .13; H.lay(w.hoard, W.room, V(x, P.p.y + .002, z)); if (!busy()) think('It can stay here. Somebody will come by. Somebody always does.'); } } else if (here && w.size) H.put(kindOf(w.size)); } if (it) had = it; };
  const first = t => { if (H.take(t.id)) { const g = H.body(t.id), b = new THREE.Box3().setFromObject(g).getSize(V()); W.paws.take({ name: t.name, size: [b.x, b.y, b.z], mesh: g, hoard: t.id }); W.sfx('pat', .12); if (!mem.seen.includes(t.id)) mem.seen.push(t.id); } };

  /* ---- emergencies ---- */
  const now = k => W.trouble?.now?.kind === k ? W.trouble.now.run : null, B = h.breaker, wire = h.hot || {}, L = S.leaks = {};
  let up = 1, pull = 0, tried = 0; L.dark = { R, lever: B.lever, get p() { return B.lever.getWorldPosition(V()).add(V(0, -.03, 0)); }, get sit() { const m = mouthOf('breaker'); return W.toW(R, m.x + .62, m.y, m.z); }, lift: k => { pull = k; if (k < 1 || clock - tried < 1) return false; tried = clock; const r = now('dark'), ok = r?.paw?.() !== false && !!r; W.sfx(ok ? 'switch' : 'pat', .5, { at: L.dark.p }); pull = 0; return ok; } };
  L.holes = h.holes.map((o, n) => { const end = 'hole:' + n, m = mouthOf(end), room = n < 2 ? 'observation' : 'cargo'; return { end, o, k: 0, i: () => { const T = W.trouble?.now; if (T?.kind !== 'leak' || T.room !== room || !T.run?.holes) return -1; return n < 2 ? n : T.run.holes.findIndex(q => q.p?.[0] > 7.5); }, get p() { return W.toW(R, m.x, m.y + .16, m.z); }, get n() { const f = R.frame.ry + m.yaw + PI; return V(Math.sin(f), 0, Math.cos(f)); }, near: p => { S.local(p, o2); return ss(.42, .16, Math.hypot(o2.x - m.x, (o2.y - m.y) * .5, o2.z - m.z)); } }; });
  const ember = S.lamp({ at: [0, 0, 0], c: [1, .22, .06], r: 1.3 }), alarm = (t, dt) => { const r = now('dark'), to = r ? r.main ? 1 : 0 : 1; if (r && !to && W.paws?.on && W.paws.eyes?.stare > .3 && W.room === R && S.at?.end === 'breaker') pull = Math.max(pull, W.paws.eyes.stare * .5); up += (Math.max(to, pull * .85) - up) * Math.min(1, dt * (to > up ? 14 : 9)); B.lever.rotation.x = .95 - up * 1.9; pull = Math.max(0, pull - dt * .8); B.on.visible = to > .5; B.off.visible = !B.on.visible;
    const deck = r && !r.fixed ? r.deck : 0, beat = .55 + .45 * Math.sin(t * 1.9); for (const d in wire) { const on = deck && (+d <= Math.max(5, deck) && +d >= Math.min(5, deck)) ? +d === deck ? 1 : .55 : 0, w = wire[d]; w.k = (w.k ?? 0) + (on - (w.k ?? 0)) * Math.min(1, dt * 1.2); w.m.emissive.setRGB(1, .10, .02).multiplyScalar(w.k * (.045 + .085 * beat)); } if (deck) { const [x, y] = deckAt(deck); ember.at = [x + .40, y + .10, -.58]; } ember.k = (wire[deck]?.k ?? 0) * (.07 + .06 * beat); h.tray.visible = !!r;
    for (const o of L.holes) { const i = o.i(), q = i >= 0 ? now('leak').holes[i] : null, k = q ? q.k ?? (q.state === 'open' ? 1 : 0) : 0; o.k += (k - o.k) * Math.min(1, dt * 8); o.o.g.visible = o.k > .01; if (o.k > .01) { o.o.u.value = o.k; o.o.frost.scale.setScalar(.4 + .6 * Math.min(1, (o.age = Math.min(9, (o.age ?? 0) + dt)) / 9)); } else o.age = 0; } };

  /* what a stare can work here, and where it matters that she sits down (paws.js) */
  const lend = () => { const P = W.paws; if (!P?.things || lent) return; lent = 1; P.things.add({ room: 'ways', p: () => L.dark.p, label: 'Stare at the lever: hold', sec: 1.7, far: 1.15, when: () => { const r = now('dark'); return !!r && !r.main; }, act: () => { if (!L.dark.lift(1)) think('It does not want to. Not yet.'); } });
    for (const t of THINGS) if (t.back) P.things.add({ room: 'ways', p: () => own[t.id].getWorldPosition(V()).add(V(0, .012, 0)), label: 'Take ' + t.name + ': hold', sec: 1.1, far: .46, when: () => !P.holds && own[t.id].visible && H.near(W.cam.position), act: () => first(t) });
    for (const o of L.holes) P.spots.add({ room: 'ways', p: () => { const m = mouthOf(o.end); return W.toW(R, m.x - Math.sin(m.yaw) * .17, m.y, m.z - Math.cos(m.yaw) * .17); }, r: .26, on: v => { const i = o.i(), r = now('leak'); if (i < 0 || !r) return; r.cork?.(i, v); if (v && !busy()) think('There. It was only a draught. I have sat on worse.'); } });
    P.spots.add({ room: 'ways', p: () => { const d = now('dark')?.deck || 0, [x, y] = d ? deckAt(d) : [0, -99]; return W.toW(R, x + .40, y + .02, -.60); }, r: .22, on: v => { if (v && now('dark') && !busy()) think('Somebody else’s trouble. It is very comfortable.'); } }); }; let lent = 0;

  /* ---- what she comes upon. She has to be there, slow, and looking at it ---- */
  const cam = W.cam, dir = V(), looks = (x, y, z, m) => { a.copy(W.toW(R, x, y, z)).sub(cam.position); const l = a.length() || 1; return a.dot(dir) / l > m; };
  const wonder = () => { if (busy()) return; for (const f of FINDS) { if (mem.found.includes(f.id) || Math.hypot(q.x - f.at[0], (q.y - f.at[1]) * .7, q.z - f.at[2]) > f.r || f.late && !mem.seen.length || !looks(...f.look, .80)) continue; mem.found.push(f.id); save(); think(f.t); W.words?.note?.('ways', { id: f.id }); return; }
    if (H.near(cam.position)) { let best = null, m = .90; for (const t of THINGS) { if (mem.seen.includes(t.id) || !own[t.id].visible) continue; own[t.id].getWorldPosition(a); a.y += .01; a.sub(cam.position); const l = a.length(), c = a.dot(dir) / l; if (l < .55 && c > m) { m = c; best = t; } } if (best) { mem.seen.push(best.id); save(); think(best.think); } }
    if (h.tray.visible && !S.tray && Math.hypot(q.x - h.trayAt[0], q.y - h.trayAt[1], q.z - h.trayAt[2]) < .45) { S.tray = 1; think('Somebody is stuck in the lift with eleven more of these. He pushed one through the grating. He does not know to whom.'); } };
  /* the end of it. Sit down where somebody sat down. For as long as one stays, it is that day */
  let sat = 0, step = 0; const DAY = [[.6, () => hum(0)], [2.4, () => far('clink', .10, 1.5)], [3.3, () => far('clink', .12, 1.5)], [4.3, () => think(HOME[0])], [5.0, () => far('clink', .09, 1.3)], [6.4, () => far('thud', .10, .8)], [8.1, () => far('clink', .10, 1.5)], [9.0, () => far('clink', .08, 1.5)], [12.2, () => think(HOME[1], 7)], [13.2, () => { if (!mem.home) { mem.home = 1; S.home = true; save(); W.words?.note?.('ways-home'); } }], [19, () => hum(1)]];
  const far = (n, v, r) => W.sfx(n, v, { rate: r, at: W.toW(R, SIT.x - 6, SIT.y + 3, SIT.z - 5) }), hum = v => { S.quiet = 1 - v; };
  const rest = dt => { const there = Math.hypot(q.x - SIT.x, q.z - SIT.z) < .15 && Math.abs(q.y - SIT.y) < .1; S.hush = there /* nothing else that she might think is worth it here (paws.js) */; if (!there) { if (sat) { sat = 0; step = 0; hum(1); } return; } if (still < .9 && !sat) return; sat += dt; while (step < DAY.length && sat > DAY[step][0]) DAY[step++][1](); };

  /* ---- every frame, while the ways are in the picture ---- */
  const fanLamp = S.lamp({ at: [deckAt(1)[0] + .475, deckAt(1)[1] + .70, -1.36], c: [1, .72, .42], k: 0, r: 1.7 }); moon = S.lamp({ at: [FOOT.x + .46, FOOT.y + .075, FOOT.z0 + .02], c: [.70, .86, 1], k: 0, r: 2.6 }); let spin = 0; const last = V(0, -999, 0);
  W.updates.push((t, dt) => { if ((sat || S.hush) && (W.room !== R || !S.at)) { /* taken away from it, by the map or by opening one's own eyes */ sat = step = 0; S.hush = false; hum(1); } lend(); carried(); if (laid.length) glad(); if (worn) dress(W.room); if (!W.show.has('ways')) { still = 0; return; } clock += dt; hush -= dt; const p = LIT.value = W.power?.of('ways') ?? 1; spin += dt * (calm.matches ? .5 : 2.1) * p; for (const g of h.fans) g.rotation.z = spin; for (const [i, g] of (h.needles || []).entries()) g.rotation.z = -.9 + .10 * Math.sin(t * .7 + i) + .03 * Math.sin(t * 7.3); alarm(t, dt);
    const d1 = S.at && S.at.deck === 1; moon.k = h.sections.foot.visible ? .34 * p : 0; fanLamp.k = d1 ? p * (.30 + .16 * Math.sin(spin * 5)) : 0; if (!S.at || W.room !== R || !S.who) return; S.local(S.who, q); S.at.y = q.y; const v = last.distanceTo(q) / Math.max(dt, 1e-3); last.copy(q); still = v < .05 ? still + dt : 0; dir.set(0, 0, -1).applyQuaternion(cam.quaternion); if (v < .7) wonder(); rest(dt); });
}
