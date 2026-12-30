// Night, for somebody aboard the slow freighter: the sun goes down on both ships, their windows stay lit, and it gets very quiet outside.
//   const N = nightFrom(W, E, O)
//   N.night(k, sec)   1: it gets dark, 0: it gets light again. Both ships go round the world together, as they do on a night watch (night-sky.js: one angle turns sun, ring and stars, and so nothing out there can disagree), so there is a sunset on the way there
//                     and a sunrise on the way back. In less than a second and a half it is simply so: behind a fade, or for somebody who comes back to the page
//   N.k               how dark it is now, 0 to 1.   N.up   degrees the sun stands over the edge of the world
//   N.ours(on)        our own lamp on the bridge, as seen from her window
//   N.stop()          everything as it was, at once
// night-out.js does this for the bridge, and lights the bridge with it. It rests while there is a visit (diary.js), so the two never meet. Only somebody who is aboard her has this night: whoever goes home finds the sky as they left it, and if they come back, it is dark again.
import * as THREE from 'three';
import { SPACE } from './sky.js';
import { LK } from './ship-look.js';
import { LITE } from './device.js';
import { orbit, heavens, norm, D } from './night-sky.js';
import { worldLight } from './night-light.js';
import { beacon } from './ev-hull-who.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const DEEP = -15 /* degrees before sunrise: from her window the ring stands over us then, in the light, and everything under it is dark */, KEYS = ['uPc', 'uSunD', 'uRingN', 'uStM', 'uStarK', 'uSunK', 'uNite', 'uStV'];

export function nightFrom(W, E, O) {
  const S = SPACE, N = { k: 0, up: 25, on: false, phi: 0 }, sky = { up: 0 }, wl = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let was = null, orb = null, phi = 0, way = null, hung = false, rest = 0, drift = 0, hs = null, n = 0, rk = null, star = null, glow = 0, want = 0;
  const begin = () => { if (N.on) return; N.on = true; was = KEYS.map(k => [k, S[k].value.clone ? S[k].value.clone() : S[k].value]); const c = S.uPc.value, d = c.length(); orb = orbit({ c: norm(c.toArray()), d, s: norm(S.uSunD.value.toArray()), n: norm(S.uRingN.value.toArray()) }); phi = rest = orb.phi0; hung = false; way = null; N.orb = orb; };
  const giveBack = () => { for (const [k, v] of was) if (v?.clone) S[k].value.copy(v); else S[k].value = v; LK.uAmK.value.setRGB(1, 1, 1); if (hs) { hs = null; W.shipShade?.(1); } if (rk) { W.rooms.bridge.u.uRk.value.copy(rk); rk = null; } W.skyMoves = false; };
  const deep = () => { let r = orb.rise + DEEP; while (r < phi) r += 360; while (r - 360 >= phi) r -= 360; return r; }, day = () => { let r = orb.phi0; while (r < phi - .01) r += 360; return r; };
  N.night = (k, sec = 40) => { if (!k && !N.on) return; begin(); const to = k ? N.dark ? phi : deep() : day(); N.dark = !!k; const a = phi; if (sec < 1.5) { phi = rest = to; drift = 0; way = null; N.k = k ? 1 : 0; if (!k) end(); return; } way = { t: 0, sec, a, b: to, k0: N.k, k1: k ? 1 : 0 }; };
  const end = () => { if (!N.on) return; if (hung) giveBack(); hung = false; N.on = N.dark = false; N.k = 0; way = null; N.up = 25; };
  N.stop = () => { end(); N.ours(false); glow = 0; if (star) { W.scene.remove(star.me); const i = W.mirror?.hide.indexOf(star.me); if (i >= 0) W.mirror.hide.splice(i, 1); star.me.geometry.dispose(); star.m.dispose(); star = null; } };
  N.jump = d => { begin(); phi = rest = orb.rise + d; drift = 0; way = null; N.k = 1; N.dark = true; }; // for looking at one hour of it
  N.ours = on => { want = on ? 1 : 0; };
  const lampAt = new THREE.Vector3(); N.tick = (dt, t) => {
    const here = !!W.room?.aside && !W.intro?.active; glow += (want - glow) * Math.min(1, dt * 26); if (want || glow > .003) { if (!star) { star = beacon(null, .30); W.scene.add(star.me); W.mirror?.hide.push(star.me); } star.me.visible = here && glow > .003; star.set(glow); lampAt.copy(W.nightOut?.lamp?.at || (W.rooms.bridge ? W.toW(W.rooms.bridge, -2.68, 1.24, -15.5) : lampAt)); star.me.position.copy(lampAt); star.me.updateMatrixWorld(true); } else if (star) star.me.visible = false;
    if (!N.on) return; const p0 = phi; if (way) { const w = way; w.t += dt; const u = cl(w.t / w.sec), e = u * u * u * (u * (u * 6 - 15) + 10); phi = mix(w.a, w.b, e); N.k = mix(w.k0, w.k1, w.k1 ? ss(.25, .92, u) : ss(.05, .62, u)); if (u >= 1) { rest = w.b; drift = 0; way = null; if (!w.k1) { end(); return; } } } else { drift += dt; phi = rest + (N.dark ? 6 : 0) * (1 - Math.exp(-drift / 240)); } N.phi = phi;
    if (!here) { if (hung) { giveBack(); hung = false; } return; } hung = true; W.skyMoves = true;
    const h = heavens(orb, phi, 0, 0, sky); N.up = h.up; S.uPc.value.set(...h.c).multiplyScalar(h.d); S.uSunD.value.set(...h.s); S.uRingN.value.set(...h.n); S.uStM.value.set(...h.x, ...h.y, ...h.z); S.uStV.value.set(...orb.F.n).multiplyScalar(cl(-(phi - p0) * D, -.019, .019)); S.uNite.value = N.k; S.uSunK.value = ss(-.28, .22, h.up);
    /* what is left of the light on both of us, and where the shadows fall while there is any sun to throw them */ worldLight(h, wl); LK.uAmK.value.setRGB(...[0, 1, 2].map(i => mix(1, cl((wl[0][i] + wl[1][i] + wl[2][i]) / (.95 * [.50, .56, .66][i] * 1.9), [.115, .13, .16][i], 1.1), Math.max(N.k, ss(20, 4, h.up)))));
    if (h.up > -1 && n++ % (LITE ? 5 : 3) === 0 && (!hs || Math.abs(hs[0] - h.s[0]) + Math.abs(hs[1] - h.s[1]) + Math.abs(hs[2] - h.s[2]) > .002) && W.ship?.visible) { hs = h.s.slice(); W.shipShade?.(1); }
    /* four people on a bridge with the lamps down */ const R = W.rooms.bridge; if (R) { rk ??= R.u.uRk.value.clone(); const q = N.k; R.u.uRk.value.setRGB(rk.r * (1 - .40 * q), rk.g * (1 - .50 * q), rk.b * (1 - .62 * q)); } };
  return N;
}
