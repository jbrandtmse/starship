// Breath, smoke and powder: soft round puffs that leave somewhere, grow, slow down and are gone. All of them are one shape, worked out here, so however many there are they are drawn in one go, and with none about nothing is drawn or worked out at all.
//   W.puffs.emit(p, v, { k: how thick, s0, s1: how large at first and at the end (metres), life: seconds, c: [r, g, b], drag, rise })
//   W.puffs.clear()
import * as THREE from 'three';
import { LITE, TINY } from './device.js';
const MOST = TINY ? 40 : LITE ? 80 : 190, sm = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export function puffs(W) {
  if (W.puffs) return W.puffs; const N = MOST, P = new Float32Array(N * 12), C = new Float32Array(N * 16), T = new Float32Array(N * 8), I = []; for (let i = 0; i < N; i++) { T.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setIndex(I);
  const c = document.createElement('canvas'); c.width = c.height = 128; { const x = c.getContext('2d'); let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 34, s = 12 + r() * 20, X = 64 + Math.cos(a) * d, Y = 64 + Math.sin(a) * d, b = x.createRadialGradient(X, Y, 0, X, Y, s); b.addColorStop(0, 'rgba(255,255,255,.17)'); b.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = b; x.fillRect(0, 0, 128, 128); } }
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false }); m.defines = { SC_ALPHA: '' }; m.name = 'puffs'; const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 7; me.visible = false; W.scene.add(me);
  const L = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 1, life: 0, k: 0, s0: 0, s1: 0, drag: 0, rise: 0, r: 0, g: 0, b: 0, w: 0 })); let i = 0, live = 0, seen = 0; const X = new THREE.Vector3(), Y = new THREE.Vector3();
  const S = W.puffs = { me, get live() { return live; }, emit(p, v, o = {}) { const s = L[i = (i + 1) % N]; if (s.t >= s.life) live++; s.p.copy(p); s.v.copy(v); s.t = 0; s.life = o.life ?? 2.4; s.k = o.k ?? .4; s.s0 = o.s0 ?? .05; s.s1 = o.s1 ?? .25; s.drag = o.drag ?? 2; s.rise = o.rise ?? .05; const c = o.c || S.grey; s.r = c[0]; s.g = c[1]; s.b = c[2]; s.w = Math.random() * 6.283; }, grey: [.5, .5, .5], clear() { for (const s of L) s.t = s.life = 0; live = 0; me.visible = false; } };
  W.updates.push((t, dt) => {
    if (!W.ready && !seen) { seen = 1; S.emit(X.set(0, -900, 0), Y.set(0, 0, 0), { life: 1e9 }); } /* drawn once, far below, while the ship loads */ else if (W.ready && seen === 1) { seen = 2; S.clear(); }
    if (!live) { if (me.visible) me.visible = false; return; } const e = W.cam.matrixWorld.elements; live = 0;
    for (let n = 0; n < N; n++) { const s = L[n], o = n * 12, a = n * 16; if (s.t >= s.life) { if (P[o] !== 0 || P[o + 3] !== 0) P.fill(0, o, o + 12); continue; } live++; s.t += dt; const u = s.t / s.life, f = Math.exp(-dt * s.drag); s.v.multiplyScalar(f); s.v.y += s.rise * dt; s.p.addScaledVector(s.v, dt); const z = (s.s0 + (s.s1 - s.s0) * Math.sqrt(u)) * .5, k = s.k * sm(u / .12) * (1 - sm((u - .25) / .75)), w = s.w + u * .5, cw = Math.cos(w) * z, sw = Math.sin(w) * z;
      for (let j = 0; j < 4; j++) { const x = j === 1 || j === 2 ? 1 : -1, y = j > 1 ? 1 : -1, r = x * cw - y * sw, q = x * sw + y * cw; P[o + j * 3] = s.p.x + e[0] * r + e[4] * q; P[o + j * 3 + 1] = s.p.y + e[1] * r + e[5] * q; P[o + j * 3 + 2] = s.p.z + e[2] * r + e[6] * q; C[a + j * 4] = s.r; C[a + j * 4 + 1] = s.g; C[a + j * 4 + 2] = s.b; C[a + j * 4 + 3] = k; } }
    me.visible = live > 0; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  });
  return S;
}
