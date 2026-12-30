// What is outside on a night watch, and the light it throws in. nightwatch.js decides when; this makes it.
//   const O = nightOut(W)      nothing is made yet
//   O.make()                   a generator: everything there is, a few milliseconds at a time (for (const _ of O.make()) or one next() a frame). O.ready says that it is through
//   O.light(k, sec)            the bridge at night: 0 as the ship does it by herself, 1 with four people awake in it. The first time, she also turns to face the way she is going, and flies on into the dark; with a third word, true, she is there already (somebody comes back in the middle of a night: do it behind a fade)
//   O.pass(hours, sec, { on, to })   the hours go by; W.clock.at goes with them, by exactly that much. on(u) every frame, the last time with 1. -> { stop(), done: Promise(true, or false if it was stopped) }
//   O.sunrise(sec, { on })     the last one: it ends in the sky of an ordinary day, as it was before the night began. The same answer as pass
//   O.lean(k, sec)             a little to port (1) or to starboard (-1): two degrees
//   O.ship.come(sec), .go(sec), .show(on), .there, .at      somebody else, a long way off. show is their lamp, at a point of the world one can look at
//   O.lamp.uncover(), .cover(), .key(down), .at, .stand     our own: at is its lamp in the world, stand = [x, z, yaw] where one works it, in the bridge's own frame
//   O.duck.come(), .go(), .at, .best      a piece of ice; best says from 0 to 1 how much of a duck it is just now
//   O.patter(sec)              small ice on the shield
//   O.stop()                   at once: the sky, the light and everything out there exactly as before. After O.sunrise() has ended nobody can see it happen; at any other time do it behind a fade, or when no window is in view
// Everybody else aboard with a window has the same sky. Whoever leaves the ship (the shuttle, a walk outside) has the ordinary one until they are back: suspended().
import * as THREE from 'three';
import { SPACE } from './sky.js';
import { sceneTarget } from './core.js';
import { FX } from './audio-fx.js';
import { clearKit } from './kit.js';
import { orbit, heavens, course, norm, cl, ss, mix, ORBIT, D } from './night-sky.js';
import { nightLight } from './night-light.js';
import { otherShip, outLight } from './night-ship.js';
import { nightLamp } from './night-lamp.js';
import { nightDuck } from './night-duck.js';
import { nightStorm, nightWords } from './night-storm.js';
/* she turns: hardly a sound, more that the floor means something else by its silence. And plates that have been in the dark tick when the sun finds them, and again when it has gone */
FX.turning = (a, d, t, p, o) => { const l = Math.max(4, o.d || 12); for (const [f, g] of [[1, .20], [1.502, .09], [2.004, .06], [3.01, .02]]) a.tone(a.pan(Math.sin(f * 5) * .4, d), t, [41 * f, 39.4 * f, 37.2 * f, 38.4 * f, 41 * f], l, { a: l * .3, r: l * .4, g: g * .8, am: [[.31, .23, .4], .3] }); a.noise(d, t, l, { a: l * .35, r: l * .45, g: .030, pink: 1, F: [['lowpass', [130, 230, 120], .6]] }); };
FX.hullticks = (a, d, t, p) => { let q = t; for (let i = 0, n = 6 + Math.floor(Math.random() * 5); i < n; i++) { q += .12 + Math.random() * Math.random() * 1.3; const f = (820 + Math.random() * 1500) * p; a.modes(a.pan(Math.random() * 1.6 - .8, d), q, [[f, .035, .05], [f * 2.71, .02, .03], [f * .43, .05, .035]], 1, 1); } };
const REST = [-27, -19, -34, -23]; // where a passing hour ends, in degrees before sunrise: never twice the same dark

export function nightOut(W) {
  const R = W.rooms.bridge, calm = matchMedia('(prefers-reduced-motion: reduce)'), O = { on: false, ready: false, sky: { up: 0 } }; if (!R) return O;
  const S = SPACE, sky = O.sky; let was = null, orb = null, phi = 0, trim = 0, lean = 0, way = null, turning = null, leaning = null, rest = 0, drift = 0, slack = 12, hung = false, turned = false;

  /* ---- what is borrowed, and given back ---- */
  const KEYS = ['uPc', 'uSunD', 'uRingN', 'uStM', 'uStarK', 'uSunK', 'uNite', 'uStV'];
  const begin = () => { if (O.on) return; O.on = true; was = KEYS.map(k => [k, S[k].value.clone ? S[k].value.clone() : S[k].value]); const c = S.uPc.value, d = c.length(); orb = orbit({ c: norm(c.toArray()), d, s: norm(S.uSunD.value.toArray()), n: norm(S.uRingN.value.toArray()) }); phi = O.phi = orb.phi0; trim = lean = 0; rest = phi; way = turning = leaning = null; hung = turned = false; drift = 0; slack = 12; W.skyMoves = true; if (!tick.on) { tick.on = 1; W.updates.push(tick); } /* after everything else has had its say about the light */ };
  const giveBack = () => { for (const [k, v] of was) if (v?.clone) S[k].value.copy(v); else S[k].value = v; };
  const suspended = () => !!(W.flight?.on || W.eva?.world || W.dive?.on || W.intro?.active || W.extView || W.room?.outdoors || W.room?.world || S.uJump.value > 0);
  const hang = () => { const h = heavens(orb, phi, trim, lean, sky); S.uPc.value.set(...h.c).multiplyScalar(h.d); S.uSunD.value.set(...h.s); S.uRingN.value.set(...h.n); S.uStM.value.set(...h.x, ...h.y, ...h.z); };

  /* ---- the way round ---- */
  const go = (to, sec, o = {}) => { way?.end(false); let end; const done = new Promise(r => { end = r; }), c = course(phi, to, sec, .07, .07, orb.rise, o.slow), w = { c, t: 0, p: 0, hours: o.hours, loud: o.hours ? W.sfx('turning', .55, { d: c.len }) : 0, on: o.on, trim: o.trim, trim0: trim, end: v => { if (way === w) way = null; rest = phi; drift = 0; slack = o.slack ?? 12; end(v); o.then?.(v); } }; way = w; return { stop: () => { if (way === w) w.end(false); }, done }; };
  const dark = (from, i) => { const r = orb.rise + REST[i % REST.length]; return r + 360 * Math.ceil((from - r) / 360); }; let nth = 0;

  const next = p => { let r = orb.rise; while (r < p) r += 360; while (r - 360 >= p) r -= 360; return r; }; // the first sunrise from there on
  O.light = (k, sec = 8, there) => { if (!k && !O.on) return; begin(); light.to(k, sec); if (k && !turned && there) { turned = true; trim = 1; O.phi = phi = rest = dark(phi + 90, nth++); way?.end(false); way = null; rest = phi; } if (k && !turned) { turned = true; turning = { t: 0, sec: Math.max(40, sec) }; if (!way) go(dark(phi + 90, nth++), Math.max(75, sec)); } };
  O.pass = (hours, sec, o = {}) => { begin(); const far = Math.max(1, Math.round(hours / ORBIT)) * 360, want = dark(phi + far - 60, nth++); if (calm.matches) sec *= 1.6; return go(want, sec, { ...o, hours }); };
  O.sunrise = (sec = 35, o = {}) => { begin(); let to = orb.phi0; while (to < next(phi + 6) + 30) to += 360; /* there is always one sunrise on the way */ if (calm.matches) sec *= 1.4; return go(to, sec, { slow: .17, slack: 0, ...o, trim: 0 }); };
  O.lean = (k, sec = 6) => { begin(); leaning = { a: lean, b: calm.matches ? 0 : 2 * cl(k, -1, 1), t: 0, sec }; };

  const light = O.lights = nightLight(W, R, O), ship = O.ship = otherShip(W, R, O), lamp = O.lamp = nightLamp(W, R, O), duck = O.duck = nightDuck(W, R, O); O.patter = sec => duck.patter(sec); { /* she comes up with the first blue behind her; the ice wants the sun itself, low, on the other side of it */ const a = ship.come, b = duck.come; ship.come = (s = 25) => { a(s); if (O.on) go(next(phi + 3) - 5.8, Math.max(16, s), { slack: 3, slow: .8 }); }; duck.come = () => { b(); if (O.on) go(next(phi - 2) + 3.2, 33, { slack: 5, slow: .5 }); }; }
  const storm = O.storm = nightStorm(W, R, O), words = nightWords(W, R);
  let turn_ = 0, small = null; O.make = function* () { if (O.ready) return; const me = ++turn_; for (const p of [light, storm, ship, lamp, duck, { make: warm }]) for (const _ of p.make()) { yield; if (me !== turn_) return; /* stopped, and perhaps begun again by somebody else */ } clearKit(); /* the kit keeps every shape it was asked for, in case it is asked again */ O.ready = true; };
  /* a graphics driver finishes a shader the first time something is really drawn with it, and that can take a tenth of a second. So each new kind of thing is drawn once now, very small, one a frame */
  const warm = function* () { const gl = W.renderer, all = [...light.things(), ...ship.things(), ...lamp.things(), ...duck.things()], seen = new Set(), L = all.filter(([, m]) => { const k = m.isShaderMaterial ? m.uuid : m.customProgramCacheKey() + !!m.envMap + m.side + !!m.map + m.type; return !seen.has(k) && seen.add(k); }), G = new THREE.Group(), n0 = new Set(gl.info.programs), rt = small = sceneTarget(16, 16); yield* light.warm(rt); yield;
    for (const [g, m, p] of L) { const o = p ? new THREE.Points(g, m) : new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.position.y = -900; G.add(o); } G.updateMatrixWorld(true); const with_ = f => { const old = gl.getRenderTarget(); gl.setRenderTarget(rt); try { f(); } finally { gl.setRenderTarget(old); } };
    for (const o of [...G.children]) { with_(() => gl.compile(o, W.cam, W.scene)); yield; } for (const p of gl.info.programs) if (!n0.has(p)) while (p.isReady && !p.isReady()) yield;
    for (const o of [...G.children]) { const kids = W.scene.children.filter(k => k.visible && !k.isLight), up = W.shadows.l.map(l => l.shadow.needsUpdate); kids.forEach(k => { k.visible = false; }); W.shadows.l.forEach(l => { l.shadow.needsUpdate = false; }); W.scene.add(o); with_(() => gl.render(W.scene, W.cam)); W.scene.remove(o); kids.forEach(k => { k.visible = true; }); W.shadows.l.forEach((l, i) => { l.shadow.needsUpdate = up[i]; }); yield; } tidy(); }, tidy = () => { small?.depthTexture?.dispose(); small?.dispose(); small = null; };
  O.stop = () => { turn_++; tidy(); O.ready = false; if (O.on) { O.on = false; way?.end(false); giveBack(); } /* also what has been made, or half made, for a night that never began */ for (const p of [duck, ship, lamp, storm, words, light]) p.stop(); W.skyMoves = false; };

  function tick(t, dt) {
    if (!O.on) return; /* time goes on, whether or not anybody is here to see it */
    if (way) { const w = way; w.t += dt; phi = w.c.at(w.t); const u = cl(w.t / w.c.len); if (w.trim !== undefined) trim = mix(w.trim0, w.trim, ss(.46, 1, u)); /* she looks at it for a while before she turns back */ if (w.hours) { const p = u >= 1 ? 1 : (phi - w.c.a) / (w.c.b - w.c.a); W.clock.at += w.hours * (p - w.p); w.p = p; } if (u >= 1) { w.end(true); w.on?.(1); } else w.on?.(u); if (!O.on) return; /* somebody has had enough of it just now */ }
    else { drift += dt; phi = rest + slack * (1 - Math.exp(-drift / 170)); } // she never quite stands still
    if (turning) { turning.t += dt; trim = Math.max(trim, ss(0, turning.sec, turning.t)); if (turning.t >= turning.sec) turning = null; }
    if (leaning) { leaning.t += dt; lean = mix(leaning.a, leaning.b, ss(0, leaning.sec, leaning.t)); if (leaning.t >= leaning.sec) leaning = null; }
    if (suspended()) { if (!hung) { hung = true; giveBack(); light.away(); ship.hide(); duck.hide(); } O.phi = phi; return; } const back = hung; hung = false;
    O.fore = false; for (const id of W.show) if (W.rooms[id].hull) O.fore = true; /* somebody at a window that looks ahead: the bridge, the Long View, the study, the conference room. They see whoever goes by as well */
    const up0 = sky.up; { const v = back ? 0 : -(phi - O.phi) * D; S.uStV.value.set(...orb.F.n).multiplyScalar(cl(v, -.019, .019)); /* never longer than eight points of the picture can draw without a gap */ } O.phi = phi; O.trim = trim; hang(); if (up0 < .1 !== sky.up < .1 && W.show.has('bridge') && Math.abs(up0 - sky.up) < 6) W.sfx('hullticks', sky.up > up0 ? .55 : .35, { p: sky.up > up0 ? 1 : .8 }); for (const q of W.ship?.children || []) if (q.userData.moves) q.visible = false; /* the tenders are in at night */ S.uNite.value = light.k; S.uSunK.value = ss(-.28, .22, sky.up) * (1 - .93 * duck.veil) * (1 + light.dazzle); storm.tick(t, dt); light.tick(t, dt); outLight(O, light.free); ship.glass(); words.tick(light.k, dt, sky.up); ship.tick(t, dt); lamp.tick(t, dt); duck.tick(t, dt);
  }
  W.nightOut = O; return O;
}
