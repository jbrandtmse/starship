// A graphics driver only finishes a shader when something is really drawn with it, and that can take a third of a second. So whatever will be needed later in the middle of things is drawn once while the ship loads: far below, where nobody looks, but in the picture itself.
// A group inside a room will not do: only the rooms that are shown are drawn.
//   warm(W, object)     takes it, draws it until the ship is ready, and throws it away
export function warm(W, o) {
  o.traverse(q => { q.frustumCulled = false; q.visible = true; }); o.position.y = -900; W.scene.add(o); o.updateMatrixWorld(true);
  const off = () => { if (!W.ready) return; W.scene.remove(o); W.updates.splice(W.updates.indexOf(off), 1); }; W.updates.push(off); return o;
}
