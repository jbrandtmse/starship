// The chair comes home, eleven years late. One of the parts of the freighter's day (ev-parts.js says what a part is).
// It begins wherever the visitor stands when they have it in their arms. They carry it across, along the corridor, down in the lift; people ask. In the floor of the Core there are four small brass studs that nobody has ever been able to explain, and its feet fit them.
// The ship ordered it: the first thing she ever ordered, when she was four days old and there was nobody aboard. She does not say much about it, and then she does.
//   AT       where it stands in the Core, and which way it looks: [x, z, yaw] in that room's own frame
//   E.carry()    it is in the visitor's arms now (the part in the hold may ask for it before its own last words)
// Afterwards it stays there for good (W.ev.kept.chair), one can sit on it, and now and then the ship has something to say to whoever does.
import * as THREE from 'three';
import { Kit, V, PI } from './kit.js';
import { ITEMS } from './hands.js';
import { FX } from './audio-fx.js';
import { chair, SEAT, WIDE, DEEP, BACK } from './ev-chair.js';
import * as C from './ev-chair.js';
import { TH } from './rooms/core.js';
import { ASK, WAY, PUT, ORDER, SAID, SIT, AFTER, STUDS } from './ev-core-words.js';
const CZ = -5.4, R0 = 2.66, A0 = .46 /* to the right of the ear, as one comes in */, H = Math.hypot, LEGS = C.LEGS || [-1, 1].flatMap(x => [-1, 1].map(z => [x * (WIDE / 2 - .02), z * (DEEP / 2 - .02)]));
export const AT = [Math.sin(A0) * R0, CZ + Math.cos(A0) * R0, Math.atan2(-Math.sin(A0), -Math.cos(A0))];
const WAIT = { at: [-2.20, 0, -7.45], ry: .35 }; // where it stands while the engine has need of its bearer
const ship = { name: 'Claude', job: 'Ship', dept: 'command' }, rnd = l => l[Math.floor(Math.random() * l.length)], len = t => 1.9 + t.length * .055;

/* four feet finding four studs, one after the other */
FX.fourfeet = (a, d, t, p) => { for (const [o, f, g] of [[0, 1, .30], [.085, 1.12, .24], [.19, .94, .28], [.265, 1.06, .34]]) { a.noise(d, t + o, .05, { a: .001, g, F: [['bandpass', 460 * f * p, 1.6]] }); a.tone(d, t + o, 172 * f * p, .11, { g: g * .30, a: .001 }); a.tone(d, t + o + .004, 2093 * f * p, .30, { g: .020, a: .001 }); } };

/* carried in front of one, its back towards the visitor: one looks at the twelve rays all the way */
{ const w = Math.abs(LEGS[3][0]), y = .735, z = LEGS[3][1] - (y - SEAT) * (C.RAKE || 0), T = { x: .028, y: -.055, z: -.070, f: [.12, .55, .83], p: [.96, -.10, -.20], g: 1.5 }; /* thumbs in front, fingers round the posts */
  ITEMS.evchair = { body: 1, at: [0, -.905, -.44], tip: [.34, PI, 0], bk: .02, w: [-(w + T.x), y + T.y, z + T.z], f: T.f, p: T.p, g: T.g, left: { w: [w + T.x, y + T.y, z + T.z], f: [-T.f[0], T.f[1], T.f[2]], p: [-T.p[0], T.p[1], T.p[2]], g: T.g }, make: k => chair(k, { own: 1 }) }; }

export default {
  id: 'core', rooms: null, goal: ['Take the chair where it belongs', 'Deck 5, centre'], listed: 'Where it belongs', when: E => E.did('chair') && !E.did('core'),
  install(W, E) {
    const R = W.rooms.core; E.carry = () => { const x = E.x; if (x && x.has !== 'evchair' && !E.did('core')) x.carry('evchair', {}); }; if (!R) return; const [ax, az, ay] = AT, c = Math.cos(ay), s = Math.sin(ay);
    /* the studs have been there since the keel was laid */
    { const k = new Kit({ u: R.u }); for (const [x, z] of LEGS) k.lathe([[.0001, .0042], [.0125, .0040], [.0150, .0026], [.0158, 0]].reverse(), 'brass', ax + x * c + z * s, 0, az - x * s + z * c, { seg: 24, lm: false }); const g = k.finish(); R.group.add(g); g.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMap = R.refl?.texture || null; }); g.updateMatrixWorld(true); }
    { const m = W.mind; if (m) W.mind = (...a) => S.telling ? undefined : m(...a); } E.chairAt = AT; const S = E.chair = { there: false, sat: 0, used: 0, g: null };
    const make = () => { if (S.g) return S.g; const k = new Kit({ u: R.u }); chair(k, { own: 1 }); const g = S.g = k.finish(); g.position.set(ax, .004, az); g.rotation.y = ay; R.group.add(g); g.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = false; if (o.material?.isMeshStandardMaterial) o.material.envMap = R.refl?.texture || null; } }); g.updateMatrixWorld(true); g.visible = false; return g; };
    const solid = { x: ax, z: az, r: .24, y0: 0, y1: .9 }; S.show = v => { if (v === S.there) return; S.there = v; make().visible = v; const i = R.solids.indexOf(solid); if (v && i < 0) R.solids.push(solid); if (!v && i >= 0) R.solids.splice(i, 1); W.shadows.dirty = true; };
    W.use(R, { at: [ax, .35, az], r: 1.5, pri: .35, touch: 0, label: STUDS.label, verb: 'Look', when: () => !S.there && !(E.x?.has === 'evchair'), act: (n => () => { W.peer(R, [ax, .02, az], { d: .80, n: [Math.sin(ay) * -.35, 1, Math.cos(ay) * -.35] }); const q = R.people?.[0], near = q && q.shown && !q.hidden && W.show.has(q.roomId); W.say(near ? q : null, (near ? STUDS.kuroda : STUDS.none)[n++ % 3]); W.found?.note?.('studs'); })(0) });
    /* on any day, afterwards */
    W.seat(R, { at: [ax, az], h: SEAT, face: ay, label: SIT.label, off: [ax + Math.sin(ay + 1.25) * .62, az + Math.cos(ay + 1.25) * .62], extra: { when: () => S.there && !E.x?.has }, on: () => { S.sat = W.t; S.used++; if (S.telling) return; TH.uTh.value.set(W.t, .8); W.sfx('beam', .10); if (S.used > 1 || !E.on) W.later(R, 1.6, () => { if (W.sit?.R !== R || S.telling) return; const L = kept().said; const free = AFTER.map((_, i) => i).filter(i => !L.includes(i)); if (!free.length) { L.length = 0; free.push(0); } if (W.t - (S.last ?? -1e3) < 70) return; S.last = W.t; const i = free[0]; L.push(i); E.save(); W.say(ship, AFTER[i]); }); } });
    const kept = () => { const o = E.kept.core ??= {}; if (!Array.isArray(o.said)) o.said = []; return o; };
    if (E.kept.chair) S.show(true);
  },
  now(E) { E.chair?.show(true); },
  stop(E) { if (E.chair) E.chair.telling = 0; if (!E.kept.chair) E.chair?.show(false); },
  *run(X, E) {
    const { W } = X, R = W.rooms.core, S = E.chair, st = X.st, K = 'Kuroda', tell = function* (t, more = .5) { if (W.room !== R) return; TH.uTh.value.set(W.t, .9); W.say(ship, t, len(t) + .5); yield len(t) + more; }; if (!R || !S) { X.lay(1); return; }
    const aboard = () => !!W.room && !W.room.world && W.room.id !== 'eva' && !W.flight?.on, [ax, az] = AT, spot = W.toW(R, ax, 0, az), off = () => H(W.p.x - spot.x, W.p.z - spot.z);
    /* ---- on the way: whoever comes by has something to say, but not all of them ---- */
    const fit = () => { ITEMS.evchair.at = W.cam.aspect < .9 ? [0, -1.06, -.68] : [0, -.95, -.53]; }; /* a tall screen is a narrow one: further off, and lower */ fit(); X.also(function* () { while (!st.down) { fit(); yield 1; } });
    X.carry('evchair', {}); X.goal(WAY.goal[0], WAY.goal[1]); let on = true; const heard = new Set();
    X.also(function* () { let n = 0, wait = 0; while (on && n < 6) { yield .4; if (wait > 0) { wait -= .4; continue; } if (!aboard() || W.modal || W.t < (W.life.quiet || 0) + .5 || X.has !== 'evchair' || W.room === R) continue; const q = W.people.filter(q => q.shown && !q.hidden && !q.asleep && !heard.has(q) && W.show.has(q.roomId) && q.roomId === W.room.id && H(q.x - W.p.x, q.z - W.p.z) < 3.4 && Math.abs(q.y - W.p.y) < 1.5).sort((a, b) => H(a.x - W.p.x, a.z - W.p.z) - H(b.x - W.p.x, b.z - W.p.z))[0]; if (!q) continue; heard.add(q); const own = WAY.who[q.nick], l = own || WAY.any.filter(t => !heard.has(t)); if (!l.length) break; const t = own ? rnd(own) : l[0]; heard.add(t); X.turn(q); yield X.say(q, t); n++; wait = 7; } });
    X.also(function* () { const t0 = W.t; let told = 0; while (on) { yield 2; if (W.room === R || !aboard()) continue; if (!told && W.t - t0 > 75) { told = 1; W.say(null, WAY.where); X.goal(WAY.goal[0], WAY.goal2); } } });
    /* the engine wants both hands: meanwhile it stands inside the door, and nobody has to say anything about it more than once */
    X.also(function* () { let g = null; const Q = W.rooms.evengine, away = () => { if (!g) return; g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); g = null; }; X.undo(away); while (on && Q) { yield .25; if (W.room === Q && !Q.stub && X.has === 'evchair' && !W.beaming?.()) { X.lay(); const k = new Kit({ u: Q.u }); chair(k, { own: 1 }); g = k.finish(); g.position.set(...WAIT.at); g.rotation.y = WAIT.ry; g.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMap = Q.refl?.texture || null; }); Q.group.add(g); g.updateMatrixWorld(true); W.sfx('fourfeet', .3, { at: W.toW(Q, ...WAIT.at) }); if (!st.waited && X.seen('Moreau')) { st.waited = 1; yield X.say('Moreau', WAY.engine); } } else if (g && W.room !== Q && !W.beaming?.()) { away(); X.carry('evchair', {}); } } });
    yield* X.until(() => W.room === R, 1800); if (W.room !== R) { on = false; return 'left'; } on = false;
    /* ---- in the Core ---- */
    const q = X.q(K), him = () => q && X.seen(q) && q.roomId === 'core'; X.goal(PUT.goal[0], PUT.goal[1]);
    let down = false; const put = X.use(R, { at: [ax, .5, az], r: 2.1, pri: 2.4, label: PUT.label, verb: 'Put', touch: 0, when: () => X.has === 'evchair' && !down && off() < 2.1, act: () => { down = true; } }); yield* X.until(() => down, 1.2); let hint = 0; if (!down && him()) { X.turn(K); X.say(K, PUT.in); } X.also(function* () { yield* X.until(() => down, 20); if (!down && W.room === R) { W.lookAt?.(() => V(spot.x, spot.y + .1, spot.z), 3.5); if (him()) yield X.say(K, PUT.hint); hint = 1; } });
    yield* X.until(() => down || W.room !== R, 150); if (!down && W.room !== R) { put.stop(); return 'left'; } put.stop(); if (!down && him()) { X.turn(K); yield X.say(K, PUT.allow); } down = true;
    X.goal(null); X.lay(1); S.telling = 1; X.also(function* () { while (S.telling) { if (W.cat) W.cat.hush = .6; yield .3; } }); /* she knows when to keep her thoughts to herself */ S.show(true); W.sfx('fourfeet', .55, { at: V(spot.x, spot.y + .1, spot.z) }); st.down = 1; W.lookAt?.(() => V(spot.x, spot.y + .25, spot.z), 2.6); TH.uTh.value.set(W.t + .4, 1.2);
    yield 1.9; if (him()) { X.look(K, spot.clone().setY(spot.y + .05), 5); yield X.say(K, PUT.fits[0]); yield .7; yield X.say(K, PUT.fits[1]); }
    yield 1.6; yield* tell(ORDER.ah, 1.2); yield* tell(ORDER.found, .9);
    if (him()) { X.turn(K); yield X.say(K, PUT.you); yield 1.0; } yield* tell(ORDER.yes, .8); if (him()) { yield X.say(K, PUT.goes); X.send(K, { room: 'core', at: [3.05, -3.05], face: -1.02, pose: 'sitwork', seat: .47, lean: .14 }); }
    X.goal(SIT.goal[0], SIT.goal[1]); const sits = () => W.sit?.R === R && H(W.p.x - spot.x, W.p.z - spot.z) < .5; let wait = 0; while (!sits() && W.room === R && wait < 70) { wait += yield 0; if (wait > 22 && !hint) hint = 1; if (wait > 24 && hint === 1) { hint = 2; yield* tell(SIT.hint, 0); } } X.goal(null); const sat = sits(), here = () => W.room === R;
    if (here()) {
      yield sat ? 2.2 : .8; for (const t of sat ? ORDER.first : ORDER.stood) { if (!here()) break; yield* tell(t, 1.0); }
      if (here() && (sat || wait < 70)) {
        const a = yield* X.pick('Claude', ASK.sub, ASK.items, 2); st.said = a; yield .8; for (const t of SAID[a]) { if (!here()) break; yield* tell(t, 1.1); }
        /* and then nobody says anything for a while */
        if (here() && sits()) { yield* tell(ORDER.stay, .4); X.fact('sat'); for (let i = 0; i < 3 && sits(); i++) { TH.uTh.value.set(W.t, .75 + .25 * i); W.sfx('beam', .06 + .03 * i); yield 3.4; } if (sits()) yield* tell(ORDER.there, 1.2); }
      }
      if (here()) yield* tell(ORDER.last, .8);
    }
    S.telling = 0; S.last = W.t; E.kept.chair = 1; E.save(); W.found?.note?.('whoever'); W.words?.note?.('chair');
    /* Theo's number: it is not one of the nine thousand, so it does not need one */ X.soon(16, () => W.keep?.give?.('plate', { after: 4 }));
  },
  says(q, E) { if (q.nick === 'Kuroda' && q.roomId === 'core' && E.did('core')) { const i = q.evk = ((q.evk ?? -1) + 1); return i < PUT.after.length ? PUT.after[i] : null; } return null; },
};
export const FINDS = [
  { id: 'studs', room: 'core', group: 'd5', name: 'Four studs', text: 'There is no drawing that says what they are for. There is a card in the catalogue. It says: “Studs, brass, four. Waiting.”', hint: 'In the floor of the quietest room aboard there is something that nobody has ever been able to explain.', ask: 'The Computer Core. Look at the floor, between the brass ear and the desk.' },
  { id: 'whoever', room: 'core', group: 'ev', name: 'For whoever comes', text: 'It was ordered when there was nobody. It took eleven years. It was not late.', hint: 'Somebody aboard once ordered something, and said that there was no hurry.', ask: 'When the slow ship is alongside: go across, find what they have brought, and take it where the slip says.' },
];
