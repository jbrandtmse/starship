// A tear in the gangway, and somebody with a needle. Afterwards some of it is the visitor's, for good (kept.patch: which of the four). One of the parts of the freighter's day (ev-parts.js); the words are MEND in gang-words.js, the cloth itself is R.K.patch (gang-cloth.js).
import { V, PI } from './kit.js';
import { MEND as T } from './gang-words.js';
import { HOOPS, floorY, bow } from './gang-place.js';
import { FX } from './audio-fx.js';
export const AT = { d: (HOOPS[13] + HOOPS[14]) / 2, side: -1, y: 1.35 }, STITCHES = 28;
FX.gangstitch = (a, d, t, p) => { a.noise(d, t, .05, { a: .004, r: .03, g: .30, F: [['bandpass', 2600 * p, 2.2]] }); a.noise(d, t + .10, .24, { a: .08, r: .10, g: .10, am: [[46 * p, 30 * p], .7], F: [['bandpass', [1500 * p, 2300 * p], 2]] }); };
/* whatever state it is in, when the room has been made, and after that */
export const show = (W, E, k = 1) => { const K = W.rooms.evgang?.K; K?.patch?.(E.kept.patch || 0, E.kept.patch ? k : 0); /* until somebody has given a bit of theirs, it is torn */ };
export default {
  id: 'patch', rooms: ['evgang'], when: E => !!E.gang?.open && E.at === 'gang' && E.did('tea') && !E.kept.patch && !E.gang.folk?.list.size && Math.abs((E.gang.d ?? 0) - AT.d) > 7,
  *run(X, E) {
    const W = X.W, G = E.gang, F = G.folk, R = W.rooms.evgang, q = X.q('Roux'), say = X.say, until = X.until, in_ = () => W.room === R, p = V(), at = () => W.toW(R, bow(AT.d) - 1.02, floorY(AT.d) + AT.y, -AT.d), close = () => in_() && Math.abs(G.d - AT.d) < 2.2; if (!q?.worn || !R.K?.patch) return 'left';
    const spot = { room: 'evgang', at: [bow(AT.d) - .28, -AT.d - .12], up: floorY(AT.d), face: -PI / 2, pose: 'work', hands: [[.16, 1.36, .44], [-.13, 1.30, .46]] }; X.place('Roux', spot); R.K.patch(0, 0); let done = 0, kind = 0; try {
    if (!(yield* until(() => close() || !in_(), 400)) || !in_()) return 'left'; X.turn('Roux'); yield say('Roux', T.call); X.goal(...T.goal); let held = 0; const u = X.use(R, { pos: at, r: 1.9, hi: 2.6, pri: 3, touch: 'press', verb: 'Hold', label: T.hold, when: () => !held, act: () => { held = 1; W.touch(at, 'press', { sec: 3.2, soft: 1 }); X.sfx('gangpat', .4); R.K.hit?.(p.copy(R.group.worldToLocal(at())), .5); } });
    yield* until(() => held || !in_(), 60); u.stop(); X.goal(null); if (!in_() || !held) return 'left'; yield .5; yield say('Roux', T.other); yield .3; yield say('Roux', T.torn[0]); yield say('Roux', T.torn[1]); if (!close()) return 'left';
    const i = yield* X.pick('Roux', T.sub, T.what.map(([t, s]) => [t, s]), -1); if (!in_()) return 'left'; kind = i < 0 ? 1 : i + 1; E.kept.patch = kind; /* from here on it is theirs, whatever they do now */ E.save(); done = 1; yield .3; yield say('Roux', i < 0 ? T.self : T.what[i][2]); R.K.patch(kind, .001); X.look('Roux', at, 30); W.lookAt?.(at, 2.4);
    X.also(function* () { yield 1.2; yield say('Roux', T.sew[0]); yield 2.6; yield say('Roux', T.sew[1]); }); for (let n = 1; n <= STITCHES; n++) { R.K.patch(kind, n / STITCHES); X.sfx('gangstitch', .35, { p: .9 + .2 * (n * .618 % 1) }); yield .40 + .12 * ((n * .37) % 1); } yield .8; X.turn('Roux'); yield say('Roux', T.done[0]); W.found?.note?.('ev-patch'); yield say('Roux', T.done[1]); yield 1.2;
    let home = 0; F.walk(q, { from: AT.d, to: 53.95, v: .85, then: () => { home = 1; } }); yield* until(() => home || !in_(), 90); } finally { X.goal(null); if (!done) show(W, E); F.home(q, () => X.home('Roux')); }
  },
  says(q, E) { return q.nick === 'Roux' && q.roomId === 'evgang' && !E.did('patch') ? T.busy : null; },
  install(W, E) { if (!W.rooms.evgang) return; let R = null, was = -1; W.updates.push(() => { const Q = W.rooms.evgang; if (!Q?.K) { R = null; return; } if (Q.K !== R || was !== (E.kept.patch || 0)) { R = Q.K; if (!E.busy()) show(W, E); was = E.kept.patch || 0; } }); /* and on any later day one can go and look at it */ let n = 0; W.use(W.rooms.evgang, { at: [bow(AT.d) - 1.02, floorY(AT.d) + AT.y, -AT.d], r: 1.5, hi: 2.6, pri: .2, touch: 'pat', verb: 'Look', label: T.look, when: () => !!E.kept.patch && !E.busy(), act: () => W.say(null, T.see[n++ % T.see.length]) }); },
};
