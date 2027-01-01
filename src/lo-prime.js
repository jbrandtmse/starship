// A town all at once is half a second in which nothing moves: every shape and every picture of it goes to the graphics card when it is drawn for the first time. So it is drawn beforehand, a piece at a time, into a picture of sixteen dots that nobody sees, while there is nothing but space in the window.
//   X.also(prime(W, () => [group, ...]))     a generator, some milliseconds a step. Nothing is left changed between two steps
import * as THREE from 'three';
import { sceneTarget } from './core.js';
const drawn = o => o.isMesh || o.isPoints || o.isLine;
export function* prime(W, what, ms = 4) {
  const r = W.renderer, leaves = [], cam = new THREE.PerspectiveCamera(50, 1, .1, 900); for (const g of what()) g?.traverse(o => { if (drawn(o)) leaves.push(o); }); if (!leaves.length || !r.setRenderTarget) return 0; const t = sceneTarget(16, 16); let n = 0;
  try {
    /* their shaders first. The driver makes them by itself, if one only asks and does not wait at once: whoever draws with one that is not ready holds up everything */
    const M = new Set(), p = r.properties, old = r.getRenderTarget(), t1 = performance.now(); for (const g of what()) { if (!g) continue; r.setRenderTarget(t); try { r.compile(g, cam, W.scene); } finally { r.setRenderTarget(old); } yield 0; } for (const o of leaves) for (const m of [].concat(o.material || [])) M.add(m); const late = () => { for (const m of M) { const q = p.get(m).currentProgram; if (q?.isReady && !q.isReady()) return true; } return false; }; while (performance.now() - t1 < 9000 && late()) yield 0;
    while (n < leaves.length) {
      const t0 = performance.now(), old = r.getRenderTarget(), top = W.scene.children.map(o => o.visible), vis = leaves.map(o => o.visible), due = W.shadows.l.map(l => l.shadow.needsUpdate); W.shadows.l.forEach(l => { l.shadow.needsUpdate = false; }); W.scene.children.forEach(o => { if (!o.isLight) o.visible = false; }); for (const o of leaves) o.visible = false;
      try {
        r.setRenderTarget(t);
        do { const o = leaves[n++], c = o.frustumCulled, up = []; for (let p = o; p && p !== W.scene; p = p.parent) { up.push([p, p.visible]); p.visible = true; } o.frustumCulled = false; if (up.at(-1)?.[0].parent === W.scene) { cam.position.copy(W.cam.position); cam.quaternion.copy(W.cam.quaternion); r.render(W.scene, cam); } o.frustumCulled = c; for (const [p, v] of up) p.visible = v; } while (n < leaves.length && performance.now() - t0 < ms);
      } finally { r.setRenderTarget(old); W.scene.children.forEach((o, i) => { if (i < top.length) o.visible = top[i]; }); leaves.forEach((o, i) => { o.visible = vis[i]; }); W.shadows.l.forEach((l, i) => { l.shadow.needsUpdate = due[i]; }); }
      yield performance.now() - t0 > 45 ? .4 : 0; /* some drivers only make a shader when something is drawn with it, and nothing helps against that: then at least not two of them running */
    }
  } catch (e) { console.warn('lo-prime', e); } finally { t.dispose(); }
  return n;
}
