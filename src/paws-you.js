// The visitor, seen from outside, by her. Nobody knows what they look like, least of all here: to a cat they are mostly warmth, in the shape of somebody sitting very still.
//   const Y = new You(W); Y.show(at)    at: { x, y, z, yaw, seat, lie, R }: where the body was left      Y.hide()      Y.update(dt, eye, k)
//   Y.p  the middle of them, Y.head(o)
import * as THREE from 'three';
import { Person } from './people.js';
import { U, SQUEEZE, NOISE } from './core.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class You {
  constructor(W) { this.W = W; this.on = false; this.p = V(); this.lap = { x: 0, y: 0, z: 0, r: .17 }; }
  build() { if (this.q) return; const W = this.W, q = this.q = new Person(W, { who: 'merrow', plain: true, rank: 0, dept: 'crew', name: undefined, pose: 'sit', clip: 'idleB', hair: 'none', solid: false, shown: false, asleep: 1, mood: .3 }); W.people.splice(W.people.indexOf(q), 1);
    const u = this.u = { uT: U.uTime, uHdr: U.uHdr, uK: { value: 0 }, uB: { value: 0 }, uNear: { value: 0 } }, mat = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, toneMapped: false, uniforms: u, vertexShader: /* glsl */`#include <common>
      #include <skinning_pars_vertex>
      varying vec3 vN, vV, vP; void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vP = transformed; vec4 mv = viewMatrix * vec4(transformed, 1.); vN = normalize(transformedNormal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`, fragmentShader: /* glsl */`uniform float uT, uHdr, uK, uB, uNear; varying vec3 vN, vV, vP; ${NOISE}
      void main(){ float f = abs(dot(normalize(vN), normalize(vV))), n = gV3(vP * 5. - vec3(0., uT * .16, 0.)) * .6 + gV3(vP * 13. - vec3(0., uT * .30, 0.)) * .4; float core = pow(f, 1.6); vec3 c = mix(vec3(.55, .40, .16), vec3(1.05, .86, .48), core) * (.42 + .62 * n) * (.86 + .22 * uB); float a = smoothstep(0., .45, f + n * .35 - .10); if (a * uK < .02) discard; gl_FragColor = vec4(c * 1.25, a * uK * .93); ${SQUEEZE} }` }); for (const m of q.meshes) { m.castShadow = false; if (m === q.skin || m === q.cloth) { m.material = mat; m.renderOrder = 6; } else m.visible = false; } q.root.visible = false; }
  show(at) { this.build(); const q = this.q; this.on = true; Object.assign(q, { x: at.x, y: at.y, z: at.z, yaw: at.yaw, pose: at.lie ? 'lie' : 'sit', seat: at.seat, adrift: 0, fa: 0, fl: 0, lx: undefined }); q.roomId = at.R.id; q.enter(at.R); q.look = null; q.shown = true; this.R = at.R; for (const m of q.meshes) if (m === q.skin || m === q.cloth) m.material = this.mat; for (let i = 0; i < 4; i++) q.update(.05); this.p.set(at.x, at.y + (at.lie ? at.seat : at.seat + .45), at.z); const l = this.lap; l.x = at.x + Math.sin(at.yaw) * .19; l.z = at.z + Math.cos(at.yaw) * .19; l.y = at.y + at.seat + (at.lie ? .20 : .155); l.R = at.R; l.r = at.lie ? .16 : .17; }
  hide() { this.on = false; if (this.q) { this.q.root.visible = false; this.q.shown = false; } }
  head(o = V()) { return this.q ? this.q.headPos(o) : o.copy(this.p); }
  update(dt, near, k) { if (!this.on) return; const q = this.q, v = this.W.show.has(this.R.id); q.root.visible = v; if (!v) return; this.br = (this.br || 0) + dt * 1.25; this.u.uB.value = Math.sin(this.br); this.u.uK.value = k; q.update(dt * .5); }
}
