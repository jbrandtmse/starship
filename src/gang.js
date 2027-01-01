// The gangway: a tunnel of cloth between our side door (deck 1) and hers, for as long as the Eventually lies alongside. One walks across. In the middle there are a few metres where neither ship's gravity reaches.
//   const G = gangway(W, E)                W.ev.gang
//   G.state      'in' it is folded up aboard her | 'running' it is being run out | 'out' one can walk over | 'taking' it is being taken in       G.k  how far out it is, 0 to 1
//   G.run(sec)   G.take(sec)               slowly, for whoever is at a window (gang-out.js draws it).   G.here()   G.gone()   the same at once
//   G.open       one can go over now: it is out, she is there, and nobody has moved anything
//   G.d          how far along it the visitor is, in metres from our end; null if they are not in it
//   G.adrift     they are in the middle of it, and nothing holds them down
//   G.hatch      how far our round door is open, 0 to 1 (rooms/side.js: R.K.hatch(k)).   G.side  where the room behind it stands: 'deck' beside the corridor, 'hull' where it belongs
//   G.lock       what the two lamps in there say: 'shut' | 'turn' one of the two is moving | 'open'
//   G.pass(q)    for her people, who come by here as well (ev-day.js)
// The numbers are gang-place.js. Inside: rooms/evgang.js (gang-cloth.js). Outside: gang-out.js. Our side door: rooms/side.js. What is said, and who one meets in it: gang-folk.js.
//
// The two doors. Our side door is a room with a door to the corridor and a round one to the outside, and the two are never open together. That is how one does it; and it is also when the room is carried from the deck, where it was built, to where it is on the hull.
// So whoever looks out of a window in the tunnel sees both ships exactly where they are. Her own side door opens for whoever is close to it, and ours is shut by then: nobody can see from one ship into the other. That is because of the draught.
import * as THREE from 'three';
import { Drift, Grip } from './float.js';
import { haul } from './lo-sea.js';
import { GANG, SIDE_OUT, LEN, END, GAP, MID, EYE, HATCH, floorY, bow, inside, outside } from './gang-place.js';
import { SIDE } from './lo-sea-door.js';
import './gang-sound.js';
import { gangOut } from './gang-out.js';
import { gangFolk } from './gang-folk.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const DOCK = 20.4 / 26; /* when it finds us (RUN in gang-out-pose.js) */
export function gangway(W, E) {
  const S = W.rooms.side, R = W.rooms.evgang, H = W.rooms.evhome, cam = W.cam, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = { state: 'in', k: 0, open: false, d: null, adrift: false, hatch: 0, side: 'deck', lock: 'shut', lean: 0, run() { }, take() { }, here() { }, gone() { }, tick() { }, pass: () => false, can: () => false }; if (!S || !R || !H) return G;
  const door = W.doors.find(d => d.b === 'side'), DECK = { ...S.frame }, out = G.view = gangOut(W, E, G); S.joins = []; R.joins = []; let t0 = 0, sec = 1, want = 0, seen = 0;

  /* ---- out and in ---- */
  G.run = (s = 26) => { if (G.state === 'out' || G.state === 'running') return; G.state = 'running'; t0 = G.k * s; sec = s; }; G.take = (s = 17) => { if (G.state === 'in' || G.state === 'taking') return; G.state = 'taking'; t0 = (1 - G.k) * s; sec = s; };
  G.here = () => { G.state = 'out'; G.k = 1; }; G.gone = () => { G.state = 'in'; G.k = 0; want = 0; };
  const reel = dt => { if (G.state !== 'running' && G.state !== 'taking') return; t0 += dt; const u = cl(t0 / sec); const k0 = G.k; G.k = G.state === 'running' ? u : 1 - u; if (G.state === 'running' && k0 < DOCK && G.k >= DOCK && W.room && !W.room.world && !W.room.outdoors) W.sfx('gangdock', ['side', 'cor1', 'bridge', 'observation', 'study'].includes(W.room.id) ? .5 : .2); /* one feels it in one's feet */ if (u >= 1) G.state = G.state === 'running' ? 'out' : 'in'; };
  const near = (Q, id) => W.room === Q || W.room?.id === id, loc = (Q, p = W.p) => { const f = Q.frame, dx = p.x - f.x, dz = p.z - f.z, c = Math.cos(f.ry), s = Math.sin(f.ry); return [dx * c - dz * s, dx * s + dz * c]; };

  /* ---- our side door: from the deck to the hull and back, when nobody can see the corridor ---- */
  const carry = on => { if (on === (G.side === 'hull')) return; G.side = on ? 'hull' : 'deck'; const F = on ? SIDE_OUT : DECK; haul(W, S, F.x, F.y, F.z, F.ry); if (door) { door.x = F.x; door.y = F.y; door.z = F.z; door.g.position.set(F.x, F.y, F.z); door.g.rotation.y = F.ry; door.g.updateMatrixWorld(true); door.locked = on; } S.hull = on ? 1 : 0; G.carried?.(on); };
  const pose = () => { S.K?.hatch?.(G.hatch); G.lock = G.hatch > .99 ? 'open' : G.hatch > .01 || want ? 'turn' : 'shut'; };
  G.can = () => G.open && !R.stub; /* whether the round door may be opened */ G.knock = () => { if (!G.can()) return false; want = 1; return true; }; G.close = () => { want = 0; };
  const locks = dt => { const inS = W.room === S, inG = W.room === R, z = inS ? loc(S)[1] : 0; if (inG) { carry(true); want = G.d < 9 || G.d < 22 && Math.cos(W.p.yaw - R.frame.ry) < (want ? .3 : -.3) /* on their way home: then it is open by the time they are there */ || G.folk?.ours > 0 && !(H.K?.side?.k > 0) ? 1 : 0; } else if (!inS) { want = 0; if (G.hatch || G.side === 'hull') { G.hatch = 0; pose(); carry(false); } return; } else if (!G.open) want = 0; else if (G.folk?.ours > 0 && z < -2.5) want = 1; else if (want && G.hatch > .9 && z > -2.5) want = 0; /* they are on their way out into the corridor */
    const go = want && (G.side === 'hull' || inS && (!door || door.open < .01) && z < -2.5); if (go && G.side !== 'hull') carry(true); const k = G.hatch; G.hatch = cl(G.hatch + (go && G.can() ? dt / 1.9 : -dt / 1.5)); if (k === 0 && G.hatch > 0) W.sfx('ganghatch', .5, { at: W.toW(S, 0, 1, HATCH.z) }); else if (k === 1 && G.hatch < 1) W.sfx('ganghatch', .45, { p: .9, at: W.toW(S, 0, 1, HATCH.z) }); if (k !== G.hatch || go !== seen) { seen = go; pose(); } if (!G.hatch && !want && inS && G.side === 'hull') carry(false); };

  /* ---- hers ---- */
  const hers = dt => { const D = H.K?.side; if (!D || H.stub || E.away) return; const inH = W.room === H, f = H.frame, x = W.p.x - f.x, z = W.p.z - f.z, by = inH && W.p.y - f.y < 1 && x < -2.2 && Math.abs(z - SIDE.zc) < 1.35, up = G.open && !G.knocking && (W.room === R && G.d > LEN - 9 && !G.hatch || by && !R.stub), on = up && (by || G.d > LEN - 4) || G.open && G.folk?.hers > 0 && !G.hatch; if (up && !D.half && !D.want) D.top(1) /* the upper half first: one sees the light */; else if (!up && !on && D.half && !D.want && !G.knocking) D.top(0); D.walk = G.open && !R.stub ? 1 : 0; if (on !== !!D.want) D.to(on, 1.1); if (!W.show.has('evhome')) D.tick(dt); /* otherwise her kitchen does it (ev-home-live.js) */ const see = D.k > .005 || D.h2 > .005; if (W.room === R && (see || G.d > LEN - 7 && !G.hatch) /* from close by, the door is the real one, shut or not */) R.joins.push('evhome'); if (inH && see && !R.stub) H.joins.push('evgang'); if (E.out) E.out.shut = !(see || W.room === R && G.d > LEN - 7 && !G.hatch); };

  /* ---- the middle of it ---- */
  const grip = new Grip(W), D = G.body = new Drift({ calm, r: .33, top: 1.7, swim: .95, drag: .07, stop: 2.2 /* whoever lets go of everything comes to rest somewhere in the middle, and not on the other side */, bounce: .28, field: (p, n) => { const q = R.group.worldToLocal(lp.copy(p)); let d = inside(q, n, false); for (const f of [G.things, G.folk?.near]) { const e = f?.(q, n2) ?? 9; if (e < d) { d = e; n.copy(n2); } } n.transformDirection(R.group.matrixWorld); return d; } }), n2 = V(), lp = V(), a = V(), b = V(), last = { x: 0, y: 0, z: 0, yaw: 0 }, qa = new THREE.Quaternion(), ea = new THREE.Euler(); let land = null, cool = 0;
  const keep = () => { const p = W.p; last.x = p.x; last.y = p.y; last.z = p.z; last.yaw = p.yaw; }, along = (x, y, d) => R.group.localToWorld(a.set(x, y, -d));
  const F = { label: '', verb: 'Push', gang: 1,
    move(dt, dpit) { const p = W.p; if (land) return landing(dt, dpit); if (Math.hypot(p.x - last.x, p.z - last.z) > 2) { leave(); return; } const g = grip.read(); g.dyaw = p.yaw - last.yaw; g.dpit = dpit; cool -= dt; D.look(dt, g); D.go(dt, g); const q = R.group.worldToLocal(lp.copy(D.p)), d = -q.z; G.d = d;
      if (D.hit > .25 && cool < .6) { cool = 1.1; W.sfx('gangpat', Math.min(.6, .2 + D.hit * .3)); G.struck?.(q, D.hit); W.touch?.(b.copy(D.p).addScaledVector(D.n, -D.near).clone(), 'press', { sec: .2, soft: 1 }); }
      const s = d < MID ? -1 : 1, by = d < MID ? GAP[0] - d : d - GAP[1], go = (-D.v.x * Math.sin(R.frame.ry) - D.v.z * Math.cos(R.frame.ry)) * s /* how fast they are leaving the middle */; if (by > .06 && go > .04 || by > .5) { land = { t: 0, from: D.p.clone(), x: cl(q.x - bow(d), -.34, .34), d, v: cl(go, .35, 1.5) * s, roll: D.roll }; W.sfx('ganggrip', .35); return landing(dt, 0); }
      F.label = D.v.length() < .22 ? 'Push off' : ''; show(); },
    press() { if (cool > .7 || land) return; cool = 1.1; const w = D.near < .9, d = D.dir(0, 0, -1, a); if (w && -d.dot(D.n) > .3) d.copy(D.n).addScaledVector(D.dir(0, 0, -1, b), .3).normalize(); D.kick(d, w ? 1.25 : .5); W.sfx(w ? 'gangpat' : 'swim', .4); },
    says: () => null };
  const show = () => { const p = W.p, t = W.t, k = calm ? 0 : 1; p.x = D.p.x; p.y = D.p.y - EYE; p.z = D.p.z; p.yaw = D.yaw; p.pitch = D.pit; keep(); W.speed = D.v.length(); D.aim(cam.quaternion); cam.position.copy(D.p); cam.position.y += Math.sin(t * .9) * .010 * k; cam.quaternion.multiply(qa.setFromEuler(ea.set(Math.sin(t * .53) * .006 * k, 0, Math.sin(t * .41) * .022 * k))); };
  /* somebody comes off the end of the carpet, walking: the last step does not come down again */
  const lift = () => { const f = V(-Math.sin(W.p.yaw), 0, -Math.cos(W.p.yaw)), K = W.keys, ah = (K.has('f') ? 1 : 0) - (K.has('b') ? 1 : 0), sd = (K.has('sr') ? 1 : 0) - (K.has('sl') ? 1 : 0), v = Math.max(.95, Math.min(1.5, W.speed * .55)); D.place(cam.position, W.p.yaw, cam.rotation.x); D.v.set(f.x * ah - f.z * sd, 0, f.z * ah + f.x * sd).normalize().multiplyScalar(v); D.v.y = .10; W.float = F; land = null; G.adrift = true; cool = .4; keep(); W.sfx('gangoff', .4); G.lifted?.(); };
  /* and here somebody takes hold of their feet again, politely */
  const landing = (dt, dpit) => { const L = land, p = W.p; L.t += dt / .62; const k = ss(0, 1, L.t), d = L.d += L.v * dt * (1 - .55 * k); D.yaw += p.yaw - last.yaw; D.pit = cl(D.pit + dpit, -1.3, 1.3); D.roll *= Math.exp(-dt * 6); const w = along(bow(d) + L.x, floorY(d) + EYE - .055 * Math.sin(Math.PI * cl((L.t - .55) / .45)), d); D.p.lerpVectors(L.from, w, k); D.v.set(0, 0, 0); G.d = d; show(); if (L.t >= 1) { p.y = R.frame.y + floorY(d); leave(); W.sfx('thud', .16, { p: 1.3 }); G.landed?.(d > MID ? 1 : -1); } };
  const leave = () => { land = null; G.adrift = false; if (W.float === F) W.float = null; const q = W.p.pitch; W.feet?.(); W.p.pitch = q; };
  const middle = () => { if (W.float === F || W.sit || W.modal || W.ride || W.shot) return; const d = G.d, K = W.keys, yaw = W.p.yaw - R.frame.ry, ah = (K.has('f') ? 1 : 0) - (K.has('b') ? 1 : 0), sd = (K.has('sr') ? 1 : 0) - (K.has('sl') ? 1 : 0); if (!ah && !sd) return; const to = Math.cos(yaw) * ah + Math.sin(yaw) * sd * 1 /* towards her */, e = d < MID ? GAP[0] - d : d - GAP[1]; if (e < .30 && (d < MID ? to > .35 : to < -.35)) lift(); };

  /* her own gravity is eleven years old, and leans. And cloth gives under one's feet */ let sway = 0; const tilt = (dt, t) => { if (W.room !== R || W.ride || W.shot) { G.lean = 0; return; } const d = G.d ?? 0, L = calm ? 0 : .075 * ss(GAP[1] - .3, GAP[1] + 2.2, d) * (1 - ss(LEN - 9, LEN - 1.5, d)), w = W.float ? 0 : Math.min(1, W.speed / 2.2); G.lean += (L - G.lean) * Math.min(1, dt * 3); sway += W.speed * dt; if (calm || W.float) { if (!G.lean) return; } else cam.position.y += (Math.sin(sway * 4.2) * .020 - .010) * w + Math.sin(t * .8) * .006; qa.setFromAxisAngle(b.set(-Math.sin(R.frame.ry), 0, -Math.cos(R.frame.ry)), G.lean); cam.quaternion.premultiply(qa); cam.updateMatrixWorld(); };

  /* ---- every frame: after the visibility of this one, and before that of the next ---- */
  let was = null, still = 0; G.tick = (t, dt) => {
    reel(dt); G.open = G.state === 'out' && E.phase === 'here' && !E.apart && !E.away; const r = W.room; if (r !== was) { if (r === H && was === R) W.beamed?.('evhome'); /* whoever comes on foot has arrived as well (ev.js, ev-home.js) */ if (r === S && was === R) W.beamed?.('side'); was = r; }
    if (r === R) { if (W.float !== F) { const [x, z] = loc(R), d = G.d = cl(-z, 0, LEN), p = W.p; if (!W.sit && !W.ride && !W.beaming?.() && !W.floorAt(p.x, p.z, p.y + .3)) { /* nobody stands beside the carpet: whoever has been put down there is put back on it */ const e = d > GAP[0] - .15 && d < GAP[1] + .15 ? (d < MID ? GAP[0] - .2 : GAP[1] + .2) : d, q = G.at(e, cl(x - bow(e), -.3, .3)); p.x = q.x; p.y = q.y; p.z = q.z; W.feet?.(); G.d = e; } } } else G.d = null; if (W.float === F && r !== R) leave(); R.joins.length = S.joins.length = 0; locks(dt); hers(dt); if (G.hatch > .005) { if (r === R) R.joins.push('side'); if (r === S && !R.stub) S.joins.push('evgang'); } if (r === R) middle(); still = !G.adrift ? Math.min(0, still) : W.speed < .32 ? still + dt : Math.max(Math.min(still, 0), still - dt) /* somebody going past gives one a nudge */; if (still > 15) { still = -1e9; W.found?.note?.('ev-nobody'); } tilt(dt, t); out.tick(t, dt); G.folk?.tick(dt, t); };
  /* how near to it somebody outside is: in the world, and the way off it */
  G.dist = p => out.dist(p); /* how near to it somebody outside is, wherever it is just now (gang-out.js) */
  G.at = (d, x = 0, y = 0, o = V()) => o.set(GANG.x + d, GANG.y + floorY(d) + y, GANG.z + bow(d) + x);
  G.folk = gangFolk(W, E, G); pose(); return G;
}
