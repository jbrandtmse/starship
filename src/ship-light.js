// The light aboard, apart from what each room does with its own: the night watch, power that goes and comes back room by room, torches, and what hangs in the air.
//   W.power.cut(ids, { sec })     the lamps and screens of these rooms go out ('all', a deck as 'deck3', one id, or a list), one after the other over sec
//   W.power.mend(ids, { sec })    and come back, with the stutter of lamps that have to think about it
//   W.power.dim(id, k)            burn at k (0 to 1) without going out
//   W.power.of(id)                how brightly they burn now
//   W.power.strips = 0..1         the emergency strips: the same ones that go red at general quarters, but amber and steady
//   W.torch.on, W.torch.set(v)    the visitor's own (key L; on a phone a button that is there when it is dark)
//   W.torches                     a Set of everybody else's: { p, d: Vector3, c: [r, g, b], k, r, w: cosine of the edge }. The nearest few are drawn
//   W.haze.set(id, { k, y, soft, c, move, sec })    smoke, steam or mist in a room: k how thick (.1 thin, 1 hand before your eyes), y from what height above its floor, soft over how many metres it thins out
//                                 (negative: it lies on the floor below y), c its colour, move how much it moves. W.haze.clear(id, sec)
// A room goes on setting its own R.u.uRk as if nothing else existed: what is worked out here is laid on top after every room has had its say, and taken off again before the next one does.
import * as THREE from 'three';
import { U, TORN } from './core.js';
import { LITE, touch } from './device.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/* the night watch: how much of its light a room keeps, and in what colour. Whoever is not here keeps their own hours */
const COR = [.34, .37, .46], NIGHT = { bridge: [.50, .52, .62], study: [.72, .68, .62], observation: [.55, .57, .66], side: [.66, .58, .50], captain: [.62, .55, .48], cabin: [.55, .50, .44], bunks: [.30, .30, .36], gym: [.60, .62, .68], lab: [.55, .60, .68], sickbay: [.52, .58, .62], chart: [.8, .8, .9], transporter: [.70, .70, .74], lounge: [.74, .66, .58], galley: [.58, .50, .42] /* the lamps go down, and what is left comes from the oven and the hearth */, torpedo: [.66, .66, .74], core: [.85, .85, .9], brig: [.55, .54, .62], crawlway: [.8, .8, .8], cargo: [.52, .54, .62], engineering: [.86, .84, .82], shuttlebay: [.60, .62, .70], cor1: COR, cor2: COR, cor3: COR, cor4: COR, cor5: COR, cor6: COR, lift: [.6, .6, .66] };
export function shipLight(W) {
  const rooms = W.rooms, S = {}, st = id => S[id] ??= { k: 1, to: 1, t: 9, wait: 0, len: 1, seed: id.length * 1.7 % 1 }, base = new Map(), tmp = new THREE.Color();
  const list = ids => ids === 'all' ? Object.values(rooms).filter(R => !R.world && !R.outdoors && R.id !== 'eva').map(R => R.id) : [].concat(ids).flatMap(i => /^deck\d$/.test(i) ? Object.values(rooms).filter(R => R.deck === +i[4] && !R.world && !R.lift).map(R => R.id) : [i]);
  const P = W.power = { strips: 0, cut: (ids, o = {}) => change(ids, 0, o), mend: (ids, o = {}) => change(ids, 1, o), dim: (id, k) => { const s = st(id); s.to = k; s.t = 9; }, of: id => S[id]?.k ?? 1, dark: () => !!W.room && P.of(W.room.id) < .4 };
  const change = (ids, to, { sec = .5 } = {}) => list(ids).forEach((id, i, L) => { const s = st(id); if (s.to === to) return; s.from = s.k; s.to = to; s.t = 0; s.wait = L.length > 1 ? sec * ((i * .618) % 1) : 0; s.len = to ? .9 + s.seed * .9 : .35 + s.seed * .5; });
  /* going: a dip, a rally, out. Coming: two or three goes at it, then a little too bright, then right */
  const course = s => { const u = (s.t - s.wait) / s.len, a = s.from ?? s.k; if (u <= 0) return a; if (u >= 1) return s.to; if (!s.to) return a * (u < .18 ? 1 - u * 4 : u < .45 ? .28 + .6 * Math.abs(Math.sin(u * 40 + s.seed * 9)) : .5 * (1 - u) * (1 - u)); return u < .22 ? .55 * Math.max(0, Math.sin(u * 55 + s.seed * 7)) : u < .40 ? .04 : u < .60 ? .75 * Math.max(.1, Math.sin(u * 47 + s.seed * 5)) : 1.12 - .12 * ss(.6, 1, u) - .5 * Math.max(0, Math.sin(u * 60)) * (1 - ss(.6, .8, u)); };
  /* ---- torches ---- */
  const cam = W.cam, me = { p: V(), d: V(0, 0, -1), c: [1, .87, .66], k: 29, r: 17, w: Math.cos(.43) }, T = W.torch = { on: false, me, set: v => { if (T.on === !!v) return; T.on = !!v; button.classList.toggle('lit', T.on); W.sfx('switch', .5, { p: v ? 1.2 : .95 }); if (v) me.d.set(0, 0, -1).applyQuaternion(cam.quaternion); } }, others = W.torches = new Set(), aim = V(), hand = V();
  const old = W.onKey; W.onKey = c => { if (c === 'KeyL' && !W.ride && !W.paws?.on && !W.room?.world && W.room?.id !== 'eva') { T.set(!T.on); return; } old?.(c); };
  const button = document.createElement('button'); button.id = 'btorch'; button.setAttribute('aria-label', 'Torch'); button.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 3h8v4l-2 3v10h-4V10L8 7zM8 7h8M12 13v2"/></svg><span>Torch</span>'; button.style.display = 'none'; button.onclick = () => { T.set(!T.on); document.getElementById('c').focus(); }; document.getElementById('tools')?.prepend(button); let shownB = false;
  /* ---- the air ---- */
  const H = {}, haze = W.haze = { set: (id, o) => { const h = H[id] ??= { k: 0, y: 2.6, soft: .5, c: new THREE.Color(.16, .15, .14), move: 1, to: {} }; if (h.k < .002) { h.y = o.y ?? h.y; h.soft = o.soft ?? h.soft; if (o.c) h.c.setRGB(...o.c); } Object.assign(h.to, o); h.sec = o.sec ?? 2; }, clear: (id, sec = 4) => { if (H[id]) { H[id].to.k = 0; H[id].sec = sec; } }, of: id => H[id]?.k || 0 };
  let seen = null; const airs = dt => { for (const id in H) { const h = H[id], e = Math.min(1, dt / Math.max(.05, h.sec) * 3), q = h.to; for (const n of ['k', 'y', 'soft', 'move']) if (q[n] !== undefined) h[n] += (q[n] - h[n]) * e; if (q.c) h.c.lerp(tmp.setRGB(...q.c), e); if (q.k === 0 && h.k < .003) delete H[id]; }
    const R = W.room; let id = R && H[R.id] ? R.id : null, k = 1; if (!id && R) for (const q of W.show) if (H[q] && q !== R.id) { id = q; k = .22; } const u = U.uAirK.value; if (!id) { u.x = 0; seen = null; return; } const h = H[id], y = rooms[id].frame.y; u.set(h.k * k, y + h.y, h.soft, h.move); const l = .12 + .88 * P.of(id) * lum(id); U.uAirC.value.copy(h.c).multiplyScalar(l); seen = id; };
  const lum = id => { const n = NIGHT[id], q = W.clock?.night || 0; return n ? 1 - q * (1 - (n[0] + n[1] + n[2]) / 3) : 1; };
  const amber = new THREE.Color(1, .46, .10), red = new THREE.Color(1, .12, .05);
  W.updates.unshift(() => { for (const [R, c] of base) R.u.uRk.value.copy(c); base.clear(); });
  let ad = 1; W.updates.push((t, dt) => {
    const night = W.clock?.night || 0; for (const id in S) { const s = S[id]; if (s.t < s.len + s.wait + .05) { s.t += dt; s.k = course(s); } else s.k += (s.to - s.k) * Math.min(1, dt * 5); }
    for (const id of W.show) { const R = rooms[id]; if (!R || R.world || R.outdoors || !R.u) continue; const k = P.of(id), n = NIGHT[id]; R.u.uPwr.value.x = k * (n ? 1 - night * .25 : 1); if (k > .999 && !(n && night > .001)) continue; base.set(R, R.u.uRk.value.clone()); const c = R.u.uRk.value; if (n && night) { c.r *= 1 - night * (1 - n[0]); c.g *= 1 - night * (1 - n[1]); c.b *= 1 - night * (1 - n[2]); } if (k < 1) { const f = .032 * (1 - k); c.setRGB(c.r * (k + f * .7), c.g * (k + f * .85), c.b * (k + f * 1.25)); } /* what still comes in at the windows, and what eyes can make of it */ }
    if (P.strips > .001 && W.room && !W.room.world) { const a = U.uAlert.value; U.uAlertC.value.copy(amber).lerp(red, cl(a * 3)); U.uAlert.value = Math.max(a, P.strips * (.62 + .02 * Math.sin(t * 5.1) * Math.sin(t * 1.7))); } else U.uAlertC.value.copy(red);
    /* eyes get used to it, slowly; and to the light again, quickly */ const dark = W.room && !W.room.outdoors && !W.paws?.on ? 1 - P.of(W.room.id) * lum(W.room.id) : 0, to = 1 + .75 * dark; ad += (to - ad) * Math.min(1, dt * (to > ad ? .5 : 1.6)); W.adapt = ad;
    /* the visitor's torch hangs a little behind where they look, as a thing in a hand does */
    let n = 0; const put = q => { if (n >= TORN) return; U.uTorP.value[n].set(q.p.x, q.p.y, q.p.z, q.r); U.uTorD.value[n].set(q.d.x, q.d.y, q.d.z, q.w); U.uTorC.value[n].set(q.c[0] * q.k, q.c[1] * q.k, q.c[2] * q.k, 0); n++; };
    if (T.on && !W.ride && !W.paws?.on && !W.room?.world) { aim.set(Math.sin(t * .9) * .012 - .118, Math.sin(t * 1.3) * .010 + .112, -1) /* it is held low and to the right, and pointed at what one looks at: the beam crosses the line of sight a good arm's length away */.normalize().applyQuaternion(cam.quaternion); me.d.lerp(aim, Math.min(1, dt * 9)).normalize(); me.p.copy(hand.set(.20, -.20, -.08).applyQuaternion(cam.quaternion)).add(cam.position); put(me); }
    if (others.size) [...others].map(q => [q.p.distanceToSquared(cam.position), q]).filter(q => q[0] < 500).sort((a, b) => a[0] - b[0]).forEach(q => put(q[1])); U.uTorN.value = n;
    const b = touch && (T.on || P.dark() || P.strips > .3) && !W.ride; if (b !== shownB) { shownB = b; button.style.display = b ? '' : 'none'; } airs(dt);
  });
}
