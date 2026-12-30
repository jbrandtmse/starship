// Going close to something and doing something about it, with one button and one's eyes. While a look is on, W.ride is ours: the eye goes to where the thing can be seen best, the lamp comes up, and Space (or the round button) can be pressed or held.
//   const C = closer(W, H)
//   const how = yield* C.look(X, { R, eye, at, f, ... })   'done', or 'left' if they have walked away from it. One look goes over into the next without a jump
//        eye, at      places in the room, or functions of the look (c) that give one         f: how wide, in degrees       roll: the head on one side
//        label(c), verb(c)   what the button does now                                         lamp: [x, y, z] where the left hand holds it, as seen from the eye    aim: where it shines (or 'at')
//        start(c), tick(dt, c), press(c), up(c), end(c)                                       tick may set c.out = 'done'.   stay: 1 if walking off is not possible (somebody is writing)
//        c: { t, down (seconds the button has been held, or 0), lx, ly (how far they have looked away from the middle, -1 to 1), turn (which way they look just now) }
//   yield* C.write(X, i, text)   the list comes up and the pencil writes text in line i
//   yield* C.back()              up again, and one's feet are one's own.   C.drop() the same, at once
import * as THREE from 'three';
import { SHEET } from './engine-list.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = x => { x = cl(x); return x * x * (3 - 2 * x); };
export function closer(W, H) {
  const cam = W.cam, calm = matchMedia('(prefers-reduced-motion: reduce)'), C = { on: null, writing: false }, p0 = V(), q0 = new THREE.Quaternion(), fromP = V(), fromQ = new THREE.Quaternion(), eye = V(), at = V(), m = new THREE.Matrix4(), q1 = new THREE.Quaternion(), e = new THREE.Euler(), UP = V(0, 1, 0), a = V(); let o = null, c = null, k = 1, f0 = 62, fromF = 62, base = 62, lyaw = null, lpit = null, going = 0;
  const wide = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * cl(1.35 / cam.aspect, 1, 1.75)) * 180 / Math.PI;
  const place = (v, out) => { const p = typeof v === 'function' ? v(c) : v; if (p.isVector3) out.copy(p); else out.copy(W.toW(o.R, ...p)); };
  const from = () => { fromP.copy(cam.position); fromQ.copy(cam.quaternion); fromF = cam.fov; k = 0; };
  const ride = { log: 0, get label() { return c && !c.out ? typeof o.label === 'function' ? o.label(c) : o.label || '' : ''; }, get verb() { return c && !c.out ? typeof o.verb === 'function' ? o.verb(c) : o.verb : ''; },
    press() { if (!c || c.out || W.modal) return; c.down = 1e-4; c.hits = (c.hits || 0) + 1; o.press?.(c); },
    update(dt, ly, up) {
      /* where they would be standing, looking on: the walk works that out as always, only with nobody's hand on the keys */
      const K = W.keys, held = [...K]; K.clear(); W.move(dt); for (const q of held) K.add(q); p0.copy(cam.position); q0.copy(cam.quaternion); base = W.zoomed ? W.zoomed(f0) : f0;
      if (c && !c.out) { c.t += dt; if (c.down) c.down += dt; const s = o.span ?? 1, turn = (K.has('r') || K.has('sr') ? 1 : 0) - (K.has('l') || K.has('sl') ? 1 : 0), nod = (K.has('u') ? 1 : 0) - (K.has('d') ? 1 : 0); c.turn = turn; if (lyaw !== null) { c.lx -= (ly - lyaw) * 2.2; c.ly += (up - lpit) * 2.2; } { const v = o.speed || 1.5; c.lx = cl(c.lx + turn * dt * v, -s, s); c.ly = cl(c.ly + nod * dt * v, -s, s); } if (W.room !== c.room) { /* somebody has taken them somewhere else */ c.out = 'left'; C.drop(); return; }
        if (!o.stay && c.t > .5 && (K.has('f') || K.has('b')) && !W.modal) { c.out = 'left'; } else o.tick?.(dt, c); }
      lyaw = ly; lpit = up; k = Math.min(1, k + dt / (calm.matches ? .05 : o?.sec || .75)); const s = ss(k);
      if (o && !going) { if (o.eye) { place(o.eye, eye); place(o.at, at); m.lookAt(eye, at, UP); q1.setFromRotationMatrix(m); if (o.roll) q1.multiply(q0.setFromAxisAngle(a.set(0, 0, 1), typeof o.roll === 'function' ? o.roll(c) : o.roll)); const fr = o.free ?? .07; q1.multiply(q0.setFromEuler(e.set(c.ly * fr * .7, -c.lx * fr, 0, 'YXZ'))); eye.y += Math.sin(W.t * .9) * .0009; eye.x += Math.sin(W.t * .63) * .0008; } else { eye.copy(p0); q1.copy(q0); }
        const F = o.f ? wide(o.f) : base; cam.position.lerpVectors(fromP, eye, s); cam.quaternion.slerpQuaternions(fromQ, q1, s); cam.fov = fromF + (F - fromF) * s; if (o.lamp) { H.lampAt = o.lamp; H.aim = a2; place(o.aim || o.at, a2); } }
      else { cam.position.lerpVectors(fromP, p0, s); cam.quaternion.slerpQuaternions(fromQ, q0, s); cam.fov = fromF + (base - fromF) * s; if (k >= 1) W.ride = null; } } }, a2 = V();
  C.look = function* (X, n) { if (c && !c.out) c.out = 'left'; from(); going = 0; o = n; const me = c = { room: W.room, t: 0, down: 0, lx: 0, ly: 0, turn: 0, out: null, k: 0 }; C.on = me; lyaw = null; if (H.on && W.held?.()?.name !== 'round') W.take('round', { sec: 1e9 }); W.ride = ride; H.mode = n.mode || (n.lamp ? 'close' : 'walk'); n.start?.(me);
    try { while (!me.out) { yield 0; if (W.ride !== ride && !me.out) me.out = 'left'; } } finally { if (!me.out) me.out = 'left'; n.end?.(me); if (C.on === me) C.on = null; } return me.out; };
  C.back = function* () { if (W.ride !== ride) return; from(); going = 1; H.mode = 'walk'; H.tool(null); let t = 0; while (W.ride === ride && t < 3) t += yield 0; o = null; };
  C.drop = () => { if (c && !c.out) c.out = 'left'; H.mode = 'walk'; H.tool(null); H.aim = null; if (W.ride === ride) W.ride = null; o = null; going = 0; };
  C.busy = () => W.ride === ride; C.glide = () => { from(); }; /* the same look, from somewhere else: over to it, not a jump */
  /* writing. Pressing the button again only makes it quicker */
  const pen = Object.assign((p, q) => { const s = H.S.sheet, b = s.at(C.pen[0], C.pen[1]); p.set(b[0], b[1], .0012 + C.pen[2] * .010).applyQuaternion(H.S.board.quaternion).add(H.S.board.position); q.copy(H.S.board.quaternion).multiply(lean); }, { eye: 1 }), lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(.75, 0, -.55)); C.pen = [400, 400, 0];
  C.write = function* (X, i, text, w = {}) { const s = H.S.sheet, I = s.put(i, text, w.size); C.pen = I.at(0); C.writing = true; let d = 0, wait = .55; H.row = i; const how = yield* C.look(X, { R: null, eye: null, mode: 'write', stay: 1, sec: .4, label: '', start() { H.row = i; H.tool('pencil', pen); }, press() { d += 400; wait = 0; }, tick(dt, q) { if ((wait -= dt) > 0 || H.holds() !== 'pencil') return; if (d < I.len) { d += dt * (w.v || 430); C.pen = I.at(Math.min(d, I.len)); s.grow(i, d); if ((q.sc = (q.sc || 0) - dt) < 0) { q.sc = .16; X.sfx('page', .05, { p: 2.2 }); } } else if ((q.rest = (q.rest || 0) + dt) > (w.rest ?? .7)) q.out = 'done'; } }); s.grow(i, 1e9); C.writing = false; H.tool(null); return how; };
  C.pencil = pen; void SHEET;
  for (const n of ['keyup', 'pointerup', 'pointercancel', 'blur']) addEventListener(n, ev => { if (!c || !c.down || n === 'keyup' && !['Space', 'Enter'].includes(ev.code)) return; const t = c.down; c.down = 0; if (!c.out) o?.up?.(c, t); });
  { const map = W.map; W.map = () => { if (W.ride === ride && !C.writing) C.drop(); return map(); }; }
  return C;
}
