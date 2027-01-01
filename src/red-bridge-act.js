// How the seven on the bridge act while the red alert is on (red-bridge.js). people.js seats them, breathes for them and turns their eyes; this comes after it (Person.plays) and has the last word about back, head, shoulders, arms, fingers and feet. What each of them does when, is red-bridge-score.js.
//   const T = troupe(W, F)
//   T.take(names, post)   from now on their bodies are ours: post(name) gives the place they hold { room, at, up, face, pose, seat, hands }. T.off(): theirs again, and nothing of this is left on them
//   T.a.Aln.later(sec, { ... })   the same, by and by.   .stand(name)   to another place (.stands), as soon as nobody can see it
//   T.add(name, person, place), T.drop(name)   somebody besides
//   T.a.Aln               an actor. A.do({ ... }) says what they do from now on; whatever is not mentioned stays as it was:
//       L, R              what each hand does, a name of HANDS or a function like those there; h: both.   lean, turn, tip  the back: forwards, to their left, over to their left (radians)
//       nod, shake        once: a nod, a shake of the head.   hd: [down, left, over]  the head on top of where they look
//       swivel            those who sit: round on the chair
//       at                where they look: a name of GAZE, somebody's last name, a point, or a function; also: a second one they glance at now and then
//       busy              0 to 1.5, how fast the hands work.   breath  0 (held) to 2.   brow, frown, smile, lids, open  the face
//       crouch            0 to 1, for those who stand: knees bent, feet apart
//   T.throw(k, dir)       the ship is hit: everybody catches it in their own time.   T.flinch(k)   only the shoulders
//   T.felt                how the ship pulls at everybody just now, x and z in her own axes; worked out here from the way she flies (S.ship)
//   T.tick(dt)            once in every picture
// Everything about a body is in its own measure: x to their left, y up from their floor, z ahead of them.
import * as THREE from 'three';
import { Body } from './concert-body.js';
import { SHAPE } from './rooms/bridge.js';
const { CX, CZ } = SHAPE, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = x => { x = cl(x); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a), H = Math.hypot, UP = V(0, 1, 0), FIN = v => !!v && Number.isFinite(v.x + v.y + v.z);
const O = [[.35, .30], [.30, .35], [.32, .38], [.34, .40], [.36, .42]], FLAT = [[.10, .05], [.02, .04], [.02, .04], [.02, .05], [.04, .06]], GRIP = [[.55, .55], [.95, 1.05], [1.0, 1.1], [1.05, 1.1], [1.1, 1.1]], POINT = [[.8, .7], [.03, .04], [1.15, 1.3], [1.2, 1.3], [1.2, 1.3]], CUPPED = [[.25, .30], [.38, .42], [.42, .46], [.45, .5], [.5, .52]], MUG = [[.20, .35], [.62, .80], [.66, .84], [.70, .86], [.74, .88]], FIST = [[.7, .8], [1.25, 1.35], [1.3, 1.4], [1.3, 1.4], [1.3, 1.4]];
/* where a hand is and what it does. Each gives o.p (the wrist), o.f (the way the fingers go), o.n (the way the palm faces), o.e (where the elbow goes), o.c (how each finger bends). x is 1 for the left hand, -1 for the right */
const set = (v, x, y, z) => v.set(x, y, z), HANDS = {
  /* at work on the glass in front of them: it goes from one place to another, now and then further off, and the fingers do the rest */
  keys(A, s, x, o, t) { const k = A.key[s]; if (t > k.t) { const far = Math.random() < .16 * A.w.busy; k.t = t + rnd(.22, .9) / Math.max(.25, A.w.busy); k.x = far ? rnd(.10, .26) * x : rnd(-.07, .07); k.z = far ? rnd(-.02, .10) : rnd(-.05, .05); } const e = Math.min(1, A.dt * (5 + 7 * A.w.busy)); k.px += (k.x - k.px) * e; k.pz += (k.z - k.pz) * e; const up = Math.min(.06, H(k.x - k.px, k.z - k.pz) * .5); set(o.p, x * A.g.kx + k.px, A.g.ky + .02 + k.pz * .2 + up, A.g.kz + k.pz); set(o.f, -x * .22, -.12, 1); set(o.n, -x * .12, -1, -.12); o.c = O; o.tap = A.w.busy; },
  hover(A, s, x, o) { HANDS.keys(A, s, x, o, -1); o.p.y += .055; o.p.z -= .03; o.tap = 0; o.c = CUPPED; },
  grab(A, s, x, o) { set(o.p, x * A.g.gx, A.g.gy + .012, A.g.gz - .055); set(o.f, -x * .12, -.42, 1); set(o.n, -x * .05, -1, -.45); o.c = GRIP; },
  flat(A, s, x, o) { set(o.p, x * (A.g.kx + .12), A.g.ky - .012, A.g.kz + .02); set(o.f, x * .10, -.10, 1); set(o.n, 0, -1, -.1); set(o.e, x * 1, -.2, -.3); o.c = FLAT; },
  lap(A, s, x, o) { set(o.p, x * .13, A.g.seat + .17, .25); set(o.f, -x * .3, -.1, 1); set(o.n, -x * .12, -1, -.1); o.c = CUPPED; },
  /* listening: two fingers on what is in the ear */
  ear(A, s, x, o) { const h = A.head(); set(o.p, h.x + x * .165, h.y - .045, h.z + .035); set(o.f, -x * .52, 1, -.12); set(o.n, -x * 1, -.42, -.05); set(o.e, x * 1, -.7, .25); o.c = [[.5, .5], [.12, .12], [.18, .2], [.9, 1], [1, 1.1]]; },
  mouth(A, s, x, o) { const h = A.head(); set(o.p, h.x + x * .075, h.y - .095, h.z + .175); set(o.f, -x * .75, .72, -.10); set(o.n, -x * .25, .12, -1); set(o.e, x * .8, -1, .1); o.c = FLAT; },
  chest(A, s, x, o) { const c = A.B.on('chest', x * .16, A.g.chest - .02, .17, A.v1); o.p.copy(c); set(o.f, -x * 1, .30, .06); set(o.n, -x * .1, .05, -1); set(o.e, x * 1, -.8, 0); o.c = FLAT; },
  /* an arm put out towards what they are looking at, and one finger */
  point(A, s, x, o) { const u = A.shoulder(s), d = A.v2.copy(A.eyeAt).sub(u); d.y += .1; d.normalize(); o.p.copy(u).addScaledVector(d, A.g.arm * .93); o.f.copy(d); set(o.n, -x * .3, -1, 0); set(o.e, x * .9, -.7, -.2); o.c = POINT; },
  half(A, s, x, o) { HANDS.point(A, s, x, o); const u = A.shoulder(s); o.p.sub(u).multiplyScalar(.68).add(u); o.p.y -= .07; },
  up(A, s, x, o) { const u = A.shoulder(s); set(o.p, u.x + x * .10, u.y + .02, u.z + .36); set(o.f, -x * .06, 1, .10); set(o.n, 0, .10, 1); set(o.e, x * .8, -1, -.1); o.c = FLAT; },
  fist(A, s, x, o) { const u = A.shoulder(s); set(o.p, u.x + x * .02, u.y - .20, u.z + .30); set(o.f, -x * .4, .8, .5); set(o.n, -x * 1, -.1, -.3); set(o.e, x * .7, -1, -.2); o.c = FIST; },
  /* an arm in front of the eyes */
  shield(A, s, x, o) { const h = A.head(); set(o.p, h.x - x * .06, h.y + .085, h.z + .24); set(o.f, -x * 1, .25, .05); set(o.n, 0, .15, 1); set(o.e, x * 1, .05, .35); o.c = CUPPED; },
  hang(A, s, x, o) { set(o.p, x * .245, A.g.hang, .06); set(o.f, -x * .03, -1, .16); set(o.n, -x * 1, 0, -.12); set(o.e, x * .4, 0, -1); o.c = CUPPED; },
  behind(A, s, x, o) { set(o.p, x * .06, A.g.hang + .17, -.17); set(o.f, -x * 1, -.35, -.05); set(o.n, 0, -.1, -1); set(o.e, x * 1, 0, -.5); o.c = CUPPED; },
  open(A, s, x, o) { const u = A.shoulder(s); set(o.p, u.x + x * .16, u.y - .30, u.z + .26); set(o.f, x * .35, .10, 1); set(o.n, -x * .25, 1, -.05); set(o.e, x * .7, -1, -.3); o.c = CUPPED; },
  /* the coffee, kept level whatever the floor does (the cup itself is red-bridge-room.js, and asks for A.cup) */
  cup(A, s, x, o) { const u = A.shoulder(s), q = A.felt; set(o.p, u.x + x * -.03 + q.x * .05, u.y - .185, u.z + .30 - q.z * .04); set(o.f, -x * .22, .10, 1); set(o.n, -x * 1, 0, .08); set(o.e, x * .75, -1, -.25); o.c = MUG; },
  sip(A, s, x, o) { const h = A.head(); set(o.p, h.x + x * .075, h.y - .085, h.z + .185); set(o.f, -x * .4, .42, .8); set(o.n, -x * 1, .0, -.3); set(o.e, x * .9, -.8, 0); o.c = MUG; },
  /* the captain's chair: his left hand on the leather of its back, or on its arm when he leans in */
  back(A, s, x, o) { A.own(CHAIR.back, o.p); A.roomDir(CHAIR.backF, o.f); A.roomDir(CHAIR.backN, o.n); set(o.e, x * .7, -.6, -.4); o.c = [[.3, .3], [.5, .62], [.52, .66], [.55, .68], [.6, .7]]; },
  arm(A, s, x, o) { A.own(CHAIR.arm, o.p); A.roomDir(CHAIR.armF, o.f); A.roomDir(CHAIR.armN, o.n); set(o.e, x * .9, .1, -.5); o.c = [[.35, .3], [.42, .55], [.45, .6], [.48, .62], [.5, .64]]; },
  catch(A, s, x, o) { A.own(CHAIR.catch, o.p); set(o.f, .05, -.22, 1); set(o.n, 1, .05, .05); set(o.e, .5, .1, -.6); o.c = MUG; },
  rail(A, s, x, o) { set(o.p, x * .34, A.g.ky - .02, .30); set(o.f, -x * .1, -.3, 1); set(o.n, 0, -1, -.4); o.c = GRIP; },
};
/* the captain's chair, in the room's frame: the top corner of its back, and the front of its right arm */
export const CHAIR = { back: V(CX + .215, .845, CZ + .45), backF: V(-1, -.30, .10), backN: V(-.15, -1, .25), arm: V(CX + .47, .425, CZ - .035), armF: V(-.42, -.16, 1), armN: V(-.05, -1, -.1), cup: V(CX + .44, .3735, CZ + .32), catch: V(CX + .505, .425, CZ - .010) };

class Actor {
  constructor(W, F, T, n, q, post) {
    Object.assign(this, { W, F, T, n, q, post, dt: .016, t: 0, k: 0 /* how much of this body is ours */, on: 1 }); const R = this.R = W.rooms[post.room], f = R.frame, B = this.B = new Body(q), g = q.g, N = B.N, sit = this.sit = /^sit/.test(post.pose), h = post.hands?.[0] || [.2, sit ? .815 : 1.075, sit ? .47 : .42];
    this.x0 = q.x; this.z0 = q.z; this.y0 = q.y; this.yaw = q.yaw; this.f0 = f; this.frame = f; const arm = g.off[N.foreL].length() + g.off[N.twistL].length() + g.off[N.handL].length();
    this.g = { seat: post.seat || .5, kx: Math.abs(h[0]), ky: h[1], kz: h[2], gx: sit ? .40 : .46, gy: sit ? .775 : 1.03, gz: sit ? .43 : .315, arm, chest: g.R[N.chest][0].y + .12, hang: g.R[N.armL][0].y - arm * .985 + .0 };
    this.w = { L: post.hands || /work/.test(post.pose) ? 'keys' : 'hang', R: post.hands || /work/.test(post.pose) ? 'keys' : 'hang', lean: 0, turn: 0, tip: 0, hd: [0, 0, 0], at: 'glass', also: null, busy: .5, breath: .6, brow: .07, frown: 0, smile: .1, lids: 0, open: 0, crouch: 0, swivel: 0, sec: .5 };
    this.key = { L: { t: 0, x: 0, z: 0, px: 0, pz: 0 }, R: { t: 0, x: 0, z: 0, px: 0, pz: 0 } }; const hand = () => ({ p: V(), f: V(0, 0, 1), n: V(0, -1, 0), e: V(), c: O.map(c => c.slice()), tap: 0 }); this.h = {}; for (const s of 'LR') this.h[s] = { name: this.w[s], u: 1, sec: .5, now: hand(), was: hand(), to: hand(), fresh: 1 };
    this.back = { p: [0, 0, 0], v: [0, 0, 0] }; this.hd = { p: [0, 0, 0], v: [0, 0, 0] }; this.sh = { p: [0, 0], v: [0, 0] }; this.fl = 0; this.shrug = 0; this.late = []; this.face = { brow: .07, frown: 0, smile: .1, lids: 0, open: 0 }; this.nodT = this.shakeT = 0; this.crouch = 0; this.felt = { x: 0, z: 0 };
    this.v1 = V(); this.v2 = V(); this.v3 = V(); this.eyeAt = V(0, 1.4, 3); this.look_ = V(0, 1.5, -60); this.gz = { t: 0, two: 0 }; this.sens = rnd(.85, 1.15); this.tilt = rnd(-.02, .02); this.lag = rnd(.02, .11); this.br = rnd(0, 6);
    this.keep = { look: q.look, gazeAt: q.gazeAt, pose: q.pose, hands: q.hands, palms: q.palms, fingers: q.fingers, grip: q.grip, lean: q.lean, away: q.away, mood: q.mood, brows: q.brows, frown: q.frown, lids: q.lids, plays: q.plays, clip: q.clip, tread: q.tread, sunk: q.sunk, think: q.think, duck: q.duck, oo: q.oo };
    q.pose = sit ? 'sit' : 'stand'; q.lean = sit ? .04 : undefined; q.hands = q.palms = q.fingers = undefined; q.grip = undefined; q.think = undefined; q.away = 1; q.heed = 0; q.let = false; q.mate = null; q.nod = 0; q.meet = -99; q.clip = sit ? q.clip : 'idleA'; q.look = () => this.look_; q.gazeAt = undefined; q.plays = (p, dt) => { try { this.play(dt); } catch (e) { (T.faults ??= []).push(n + ': ' + e.message); this.on = 0; } };
    if (!sit) { const fy = g.R[N.footL][0].y; this.ft = {}; for (const [s, x] of [['L', 1], ['R', -1]]) { const a = q.stand(s, x); this.ft[s] = { x: a[0], z: a[2], a: a[3] || 0, u: 1, fx: a[0], fz: a[2], tx: a[0], tz: a[2] }; } this.fy = fy; q.tread = { L: [0, fy, 0, 0, 0], R: [0, fy, 0, 0, 0] }; q.sunk = .004; }
    this.nerve = NERVE[n] || 1; this.soon = []; this.near = n === 'Petrova' || n === 'Silva' ? 'R' : 'L'; this.holdBoth = NERVE[n] > 1; this.yaw0 = this.yaw; this.sw = 0; this.away_ = { x: q.x, y: q.y, z: q.z, yaw: q.yaw };
  }
  do(o) { const w = this.w; for (const k in o) { if (k === 'h') { w.L = w.R = o.h; } else if (k === 'nod') this.nodT = o.nod === true ? .8 : o.nod; else if (k === 'shake') this.shakeT = o.shake === true ? 1.3 : o.shake; else if (k === 'say') continue; else w[k] = o[k]; } if (o.at !== undefined || o.also !== undefined) this.gz.t = 0; return this; }
  later(sec, o) { this.soon.push([this.t + sec, o]); return this; }
  /* somewhere else, but only while nobody is looking: until then it waits (T.unseen) */
  stand(s, now) { const p = this.stands?.[s]; if (!p || this.at_ === s) return this; this.go_ = p; this.goTo = s; if (now) this.move(); return this; }
  move() { const p = this.go_; if (!p) return; const w = this.W.toW(this.R, p.at[0], p.up || 0, p.at[1]), q = this.q; this.at_ = this.goTo; this.go_ = null; this.x0 = q.x = w.x; this.z0 = q.z = w.z; q.y = w.y; this.yaw0 = this.yaw = q.yaw = this.f0.ry + p.face; for (const s of 'LR') { this.h[s].fresh = 1; if (this.ft) Object.assign(this.ft[s], { x: (s === 'L' ? 1 : -1) * .13, z: 0, u: 1 }); } }
  /* the same on foot, in so many seconds, with everybody looking */
  glide(s, sec) { const p = this.stands?.[s]; if (!p || this.at_ === s) return this; const w = this.W.toW(this.R, p.at[0], p.up || 0, p.at[1]); this.gl = { t: 0, sec, a: [this.x0, this.q.y, this.z0, this.yaw0], b: [w.x, w.y, w.z, this.f0.ry + p.face] }; this.at_ = s; this.go_ = null; return this; }
  gliding(dt) { const g = this.gl; if (!g) return; g.t = Math.min(g.sec, g.t + dt); const u = g.t / g.sec, k = ss(u), m = i => g.a[i] + (g.b[i] - g.a[i]) * k, ox = this.x0, oz = this.z0; this.x0 = m(0); this.z0 = m(2); this.q.y = g.a[1] + (g.b[1] - g.a[1]) * ss((u - .35) / .3); this.yaw0 = this.yaw = this.q.yaw = m(3); /* the feet are where they were, seen from a body that has moved on */ const c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = this.x0 - ox, dz = this.z0 - oz, lx = dx * c - dz * s, lz = dx * s + dz * c; for (const n of 'LR') for (const [x, z] of [['x', 'z'], ['fx', 'fz'], ['tx', 'tz']]) { this.ft[n][x] -= lx; this.ft[n][z] -= lz; } if (u >= 1) this.gl = null; }
  /* a place, or a direction, of the room in their own measure, and back */
  own(v, o) { const f = this.f0, k = Math.cos(f.ry), n = Math.sin(f.ry), x = f.x + v.x * k + v.z * n - this.q.x, z = f.z - v.x * n + v.z * k - this.q.z, c = Math.cos(this.yaw), s = Math.sin(this.yaw); return o.set(x * c - z * s, v.y + f.y - this.q.y, x * s + z * c); }
  roomDir(v, o) { const a = this.yaw - this.f0.ry, c = Math.cos(a), s = Math.sin(a), x = v.x, z = v.z; return o.set(x * c - z * s, v.y, x * s + z * c); }
  ownW(v, o) { const x = v.x - this.q.x, z = v.z - this.q.z, c = Math.cos(this.yaw), s = Math.sin(this.yaw); return o.set(x * c - z * s, v.y - this.q.y, x * s + z * c); }
  /* and a direction of the world */ ownDir(v, o) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = v.x, z = v.z; return o.set(x * c - z * s, v.y, x * s + z * c); }
  world(v, o) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return o.set(v.x * c + v.z * s + this.q.x, v.y + this.q.y, -v.x * s + v.z * c + this.q.z); }
  head() { return this.B.P('head'); }
  shoulder(s) { return this.B.P('arm' + s); }
  gaze(dt) { // where they look, and now and then for a moment somewhere else
    const w = this.w, z = this.gz; if ((z.t -= dt) < 0) { z.two = w.also && !z.two && Math.random() < .8 ? 1 : 0; z.t = z.two ? rnd(.5, 1.3) : rnd(1.1, 3.6) / (.5 + w.busy); z.jx = rnd(-.02, .02); z.jy = rnd(-.012, .012); } const p = this.T.where(z.two ? w.also : w.at, this) || this.T.where('glass', this); if (FIN(p)) this.look_.copy(p); const d = H(this.look_.x - this.q.x, this.look_.z - this.q.z); this.look_.x += (z.jx || 0) * d; this.look_.y += (z.jy || 0) * d; this.ownW(this.look_, this.eyeAt); }
  hit(k, dx, dz, wait = 0) { this.late.push({ t: this.lag * (1 + wait) + wait, k: k * this.sens * this.nerve, x: dx + rnd(-.35, .35), z: dz + rnd(-.35, .35) }); }
  spring(o, to, dt, k, c) { for (let i = 0; i < to.length; i++) { o.v[i] += ((to[i] - o.p[i]) * k - o.v[i] * c) * dt; o.p[i] += o.v[i] * dt; } }
  tick(dt) { // what does not need the body: once a picture, before it is posed
    this.dt = dt = Math.min(dt, .05); this.t += dt; for (let i = 0; i < this.soon.length; i++) if (this.t >= this.soon[i][0]) { this.do(this.soon.splice(i--, 1)[0][1]); } this.gaze(dt); const w = this.w, q = this.q, F = this.face, e = Math.min(1, dt * 5); for (let i = this.late.length; i--;) { const l = this.late[i]; if ((l.t -= dt) > 0) continue; this.late.splice(i, 1); const v = this.ownDir(this.v1.set(l.x, 0, l.z), this.v2), m = l.k; this.back.v[0] += v.z * m * 7; this.back.v[2] += v.x * m * 7.5; this.back.v[1] += rnd(-1, 1) * m * 2.4; this.hd.v[0] -= v.z * m * 5; this.hd.v[2] -= v.x * m * 5.5; if (!this.sit) { this.sh.v[0] += v.x * m * 1.9; this.sh.v[1] += v.z * m * 1.7; } if (m > .34) this.brace = Math.max(this.brace || 0, rnd(.7, 1.3)); /* and take hold of something */ this.fl = Math.max(this.fl, Math.min(1, m * 1.4)); }
    if (this.brace > 0 && (this.brace -= dt) <= 0) this.near = Math.random() < .5 ? 'L' : 'R'; this.fl *= Math.exp(-dt * 3.2); const g = this.T.felt, d = this.ownDir(this.v1.set(g.x, 0, g.z), this.v2); this.felt.x += (d.x - this.felt.x) * Math.min(1, dt * 3.2); this.felt.z += (d.z - this.felt.z) * Math.min(1, dt * 3.2);
    if (this.sit) { this.sw += (w.swivel - this.sw) * Math.min(1, dt * 3.4); this.yaw = q.yaw = this.yaw0 + this.sw; }
    /* they lean against what pulls at them, a little late, and those who sit more than those who stand */ const L = this.sit ? 1 : .8, fx = this.felt.x * L, fz = this.felt.z * L; this.spring(this.back, [w.lean + fz * .20 + this.fl * .16, w.turn, w.tip + fx * .34], dt, 44, 7.4); for (let i = 0; i < 3; i++) this.back.p[i] = cl(this.back.p[i], -.62, .62); /* nobody breaks */ this.spring(this.hd, [w.hd[0] - fz * .10 + this.fl * .10, w.hd[1], w.hd[2] - fx * .20 + this.tilt], dt, 70, 11); this.gliding(dt); if (!this.sit) { this.spring(this.sh, [fx * .10, fz * .08], dt, 30, 7); for (let i = 0; i < 2; i++) this.sh.p[i] = cl(this.sh.p[i], -.30, .30); this.step(dt); }
    F.brow += (w.brow + this.fl * .3 - F.brow) * e; F.frown += (w.frown + this.fl * .4 - F.frown) * e; F.smile += (w.smile - F.smile) * e; F.lids += (w.lids + (this.fl > .55 ? .7 : 0) - F.lids) * Math.min(1, dt * 12); F.open += (w.open + this.fl * .12 - F.open) * e; q.brows = F.brow; q.frown = F.frown; q.mood = F.smile; q.lids = F.lids; this.crouch += (w.crouch - this.crouch) * Math.min(1, dt * 4); this.br += dt * (1.3 + w.breath * 1.5 + this.fl * 2);
  }
  /* feet stay where they are until the body has gone too far from them; then one of them goes after it */
  step(dt) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), [ax, az] = this.sh.p, q = this.q, wide = .045 + this.crouch * .085; q.x = this.x0 + ax * c + az * s; q.z = this.z0 - ax * s + az * c; const busy = this.ft.L.u < 1 || this.ft.R.u < 1;
    for (const [n, x] of [['L', 1], ['R', -1]]) { const f = this.ft[n], hx = x * (.105 + wide) + ax, hz = (n === 'L' ? .03 : -.03) * (1 + this.crouch * 2) + az, d = H(hx - f.x, hz - f.z); if (f.u >= 1 && !busy && d > .085 && (!this.stepped || this.stepped !== n || d > .16)) { f.u = 0; f.fx = f.x; f.fz = f.z; f.tx = hx + this.sh.v[0] * .10; f.tz = hz + this.sh.v[1] * .10; this.stepped = n; } if (f.u < 1) { f.u = Math.min(1, f.u + dt / .24); const k = ss(f.u); f.x = f.fx + (f.tx - f.fx) * k; f.z = f.fz + (f.tz - f.fz) * k; } const T = q.tread[n]; T[0] = f.x - ax; T[1] = this.fy; T[2] = f.z - az; T[3] = x * -.02; T[4] = f.u < 1 ? .055 * Math.sin(f.u * Math.PI) : 0; }
    q.sunk = .004 + .055 * this.crouch + Math.min(.05, H(ax, az) * .12) + this.fl * .03;
  }
  /* once people.js has done what it does */
  play(dt) {
    if (!this.on) return; const { B, w, q } = this, k = this.k = Math.min(1, this.k + dt / .7) * (this.leave === undefined ? 1 : 1), K = ss(k), b = this.back.p, h = this.hd.p, br = Math.sin(this.br) * .5 + .5, wb = w.breath;
    if (this.nodT > 0) this.nodT -= dt; if (this.shakeT > 0) this.shakeT -= dt; const nod = this.nodT > 0 ? Math.sin(cl(this.nodT / .8) * Math.PI) * .22 : 0, shake = this.shakeT > 0 ? Math.sin(this.shakeT * 9.5) * .17 * ss(Math.min(this.shakeT, 1.3 - this.shakeT) * 4) : 0;
    B.trunk((b[0] - .018 * wb * br) * K, b[1] * K, b[2] * K); B.head((h[0] + nod) * K, (h[1] + shake) * K, h[2] * K); this.shrug += ((this.fl * .20 + wb * br * .030) - this.shrug) * Math.min(1, dt * 12); B.shrug(this.shrug * K); if (this.face.open > .01) B.open(this.face.open * K);
    for (const [s, x] of [['L', 1], ['R', -1]]) { const P = this.h[s], want = this.brace > 0 && (w[s] === 'hover' || w[s] === 'keys' && (this.holdBoth || s === this.near)) ? 'grab' : w[s], fn = typeof want === 'function' ? want : HANDS[want] || HANDS.hang; if (P.fresh) { /* from however people.js holds them now */ P.fresh = 0; P.now.p.copy(B.P('hand' + s)); P.now.f.set(0, want === 'hang' ? -1 : 0, want === 'hang' ? 0 : 1); P.now.n.set(want === 'hang' ? -x : 0, want === 'hang' ? 0 : -1, 0); P.now.e.set(x * .55, -1, -.55); P.name = null; }
      if (P.name !== want) { P.name = want; P.u = 0; const a = P.was, c = P.now; a.p.copy(c.p); a.f.copy(c.f); a.n.copy(c.n); a.e.copy(c.e); c.c.forEach((v, i) => { a.c[i][0] = v[0]; a.c[i][1] = v[1]; }); P.sec = (this.brace > 0 ? .2 : w.sec) * rnd(.9, 1.15) * (1 + .25 * (s === 'L' ? this.lag : .11 - this.lag) * 8); }
      P.u = Math.min(1, P.u + dt / P.sec); const e = ss(P.u), o = P.to; o.tap = 0; o.e.set(x * .55, -1, -.55); fn(this, s, x, o, this.t); o.f.normalize(); o.n.normalize(); o.e.normalize(); const c = P.now, a = P.was; if (!this.sit && /^(keys|hover|grab|flat|rail)$/.test(want)) { o.p.x -= this.sh.p[0]; o.p.z -= this.sh.p[1]; } if (this.sit && Math.abs(this.sw) > .01 && /^(keys|hover|grab|flat)$/.test(want)) { o.p.applyAxisAngle(UP, -this.sw); o.f.applyAxisAngle(UP, -this.sw); o.n.applyAxisAngle(UP, -this.sw); } const far = a.p.distanceTo(o.p); c.p.lerpVectors(a.p, o.p, e); if (e < 1) { c.p.y += Math.sin(e * Math.PI) * Math.min(.07, far * .16); c.p.z += Math.sin(e * Math.PI) * Math.min(.06, far * .12); } c.f.lerpVectors(a.f, o.f, e).normalize(); c.n.lerpVectors(a.n, o.n, e); if (c.n.lengthSq() < .02) c.n.copy(o.n); c.n.normalize(); c.e.lerpVectors(a.e, o.e, e).normalize();
      if (!FIN(c.p) || !FIN(c.f) || !FIN(c.n)) { c.p.copy(B.P('hand' + s)); c.f.set(0, -1, .1); c.n.set(-x, 0, 0); } B.arm(s, c.p, c.f, c.n, c.e, K); for (let i = 0; i < 5; i++) { const v = c.c[i], y = a.c[i], z = o.c[i]; v[0] = y[0] + (z[0] - y[0]) * e; v[1] = y[1] + (z[1] - y[1]) * e; const tap = o.tap && i ? Math.max(0, Math.sin(this.t * (8 + 5 * o.tap) + i * 2.1 + (s === 'L' ? 0 : 3))) * .20 * Math.min(1, o.tap) : 0; B.curl(s, i + 1, v[0] - tap, v[1] - tap * .3); } }
    B.done();
  }
  /* where the coffee is, if it is in this hand */
  cup(s, o) { const c = this.h[s].now, x = s === 'L' ? 1 : -1; this.v3.copy(this.B.wr[s]).addScaledVector(c.f, .085).addScaledVector(c.n, .048); this.v3.y -= .018; void x; return this.world(this.v3, o); }
  off() { const q = this.q; this.on = 0; for (const k in this.keep) q[k] = this.keep[k]; const o = this.away_; q.x = o.x; q.y = o.y; q.z = o.z; q.yaw = o.yaw; q.feet = undefined; q.tw = 0; q.su = undefined; q.v = 0; q.w.work = 0; q.heed = 0; q.fixed = true; q.meet = -99; q.say = Math.min(q.say || 0, .1); q.gazeAt = this.post.gazeAt; if (q.look?.red) q.look = undefined; }
}
/* how hard each of them takes it. The one who has seen everything hardly moves; the youngest is thrown about most */
const NERVE = { Okafor: .55, Tanaka: 1.2, Petrova: 1.1, Silva: 1.15, Nakamura: .85, Aln: .5, Ruun: .8 };

export function troupe(W, F) {
  const S = F.S, T = { a: {}, felt: { x: 0, z: 0 }, eye: V(), on: false, faults: null, GAZE: {} }, R = W.rooms.bridge, v0 = V(), a = V(), b = V(), last = V(), tmp = V(), pts = {}; let first = 1;
  const at = (x, y, z) => W.toW(R, x, y, z), P = n => pts[n] ??= { glass: at(0, 3.0, -60), far: at(-16, 2, -60), low: at(4, -14, -60), roof: at(CX + .5, 4.2, CZ - 2.2), roof_: at(-3.6, -18.2, -5), plot: at(0, .9, CZ + 2.35), door: at(0, 1.5, 0), kettle: at(...[-2.9, 1.15, -.9]), seat: at(CX, .85, CZ + .16), sill: at(-2.4, .9, CZ - 7.6), port: at(-46, 5, -40), star: at(46, 5, -40) }[n];
  T.where = (n, A) => { if (!n) return null; if (typeof n === 'function') return n(A); if (n.isVector3) return n; if (n === 'you') return T.eye; if (n === 'hawk') return F.S.on ? S.hawkAt(0, 0, 0, tmp) : P('glass'); if (n === 'camp') return S.on ? S.own(v0.copy(S.PC).multiplyScalar(.6), tmp) : P('low'); if (n === 'work') return A.world(v0.set(.05, A.g.ky - .02, A.g.kz + .12), tmp); if (n === 'cup') return A.cup(A.w.L === 'cup' ? 'L' : 'R', tmp);  const o = T.a[n]; if (o) return o.q.headPos(tmp); return P(n) || P('glass'); };
  T.take = (names, post, find) => { T.off(); T.on = true; first = 1; T.felt.x = T.felt.z = 0; T.eye.copy(P('seat')); for (const n of names) { const q = find(n), p = post(n); if (!q || !p) continue; T.a[n] = new Actor(W, F, T, n, q, p); } };
  T.add = (n, q, p) => { T.a[n] = new Actor(W, F, T, n, q, p); return T.a[n]; }; T.drop = n => { const A = T.a[n]; delete T.a[n]; if (A) A.off(); };
  T.clear = () => { for (const n in T.a) if (T.a[n].post.room === 'bridge') T.a[n].soon.length = 0; };
  T.all = (o, not = []) => { for (const n in T.a) if (T.a[n].post.room === 'bridge' && !not.includes(n)) T.a[n].do(o); }; /* those on the bridge */
  T.throw = (k, dir) => { const d = dir || a.set(rnd(-1, 1), 0, rnd(-1, 1)).normalize(); for (const n in T.a) T.a[n].hit(k, d.x, d.z); }; T.flinch = k => { for (const n in T.a) T.a[n].fl = Math.max(T.a[n].fl, k * T.a[n].nerve); };
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(V(), 1.1); T.unseen = A => { const c = W.cam; fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); ball.center.set(A.q.x, A.q.y + .9, A.q.z); if (fr.intersectsSphere(ball)) return false; const w = W.toW(R, A.go_.at[0], .4, A.go_.at[1]); ball.center.copy(w); return !fr.intersectsSphere(ball); };
  /* what the ship does to the people in her: only a little of it gets through the floor, but all of it at once, and in the same moment as the stars outside turn */
  T.tick = dt => { if (!T.on) return; if (S.on) { b.copy(S.ship.v); if (first) { last.copy(b); first = 0; T.q0 = S.ship.q.clone(); } a.subVectors(b, last).divideScalar(Math.max(dt, .001)); last.copy(b); S.ownDir(a, tmp); const e = Math.min(1, dt * 4), l = 1 / 55; /* one g and a half out there is a lean in here */ const w = T.q0 ? yawOf(T.q0, S.ship.q, dt) : 0; T.q0.copy(S.ship.q); T.felt.x += (cl(-tmp.x * l + w * 1.1, -1, 1) - T.felt.x) * e; T.felt.z += (cl(-tmp.z * l, -1, 1) - T.felt.z) * e; } else { T.felt.x *= Math.exp(-dt * 3); T.felt.z *= Math.exp(-dt * 3); }
    for (const n in T.a) { const A = T.a[n]; if (A.go_ && (W.extView || T.unseen(A))) A.move(); A.tick(dt); } };
  const qd = new THREE.Quaternion(), yawOf = (p, q, dt) => { qd.copy(q).invert().multiply(p); return cl(2 * qd.y * Math.sign(qd.w || 1) / Math.max(dt, .001), -1, 1); };
  T.off = () => { for (const n in T.a) try { T.a[n].off(); } catch (e) { (T.faults ??= []).push(n + ' off: ' + e.message); } T.a = {}; T.on = false; };
  return T;
}
