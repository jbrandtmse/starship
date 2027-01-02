// The ship's diary: what has this evening, so that no two things want the visitor at once. A birthday, the crew's concert, a night on the bridge and a shift of work each take up a good while and a good many people; an emergency in the middle of any of them would spoil it.
//   W.diary.on             null, or what is on: 'party' | 'concert' | 'watch' | 'work' | 'visit' | 'red'
//   W.diary.set(id, v)     it begins (v true) or is over (false). Safe to call every frame. false back: something else has the evening
//   W.diary.free(id)       whether the visitor could be asked for something now: nothing is on (except id itself), nothing is wrong, and they are not in the middle of anything themselves
//   W.diary.quiet(id, h)   whether at least h of the ship's hours have gone by since anything ELSE was over: nobody is asked for two favours in one day
//   W.diary.due(id)        what somebody may start by themselves: free, quiet for ten hours, and nobody else has asked for tonight first (book)
//   W.diary.book(id)       'I should like this evening': whoever is first gets it, for as long as they go on asking
//   W.diary.last           { id: ship's hours when it was last over }, kept between visits
// ?birthday, ?concert, ?nightwatch, ?freighter in the address start one of them half a minute in, ?work at once. While one of those is there the others keep still, and so does everything that goes wrong by itself.
import { QS } from './device.js';
export function diary(W) {
  const C = W.clock, had = W.store.get('diary'), last = {}; for (const id of ['party', 'concert', 'watch', 'work', 'visit', 'red', 'first']) if (had && typeof had === 'object' && Number.isFinite(had[id]) && had[id] >= 0 && had[id] < 1e6) last[id] = had[id];
  const asked = ['birthday', 'concert', 'nightwatch', 'work', 'freighter', 'gangway', 'harbour', 'redalert', 'firstday'].find(k => QS.has(k)), only = { birthday: 'party', concert: 'concert', nightwatch: 'watch', work: 'work', freighter: 'visit', harbour: 'visit', gangway: 'visit', redalert: 'red', firstday: 'first' }[asked] || null; let first = null, till = -1;
  const D = W.diary = { on: null, last, only,
    set(id, v) { if (v) { if (D.on && D.on !== id) return false; D.on = id; return true; } if (D.on === id) { D.on = null; last[id] = +C.at.toFixed(2); W.store.set('diary', last); } return true; },
    free: id => !!((!D.on || D.on === id) && W.started && W.room && !W.room.world && !W.room.outdoors && !['eva', 'airlock', 'ways', 'shaft'].includes(W.room.id) && !W.ride && !W.float && !W.modal && !W.quiet && !W.shot && !W.alert && !W.intro?.active && !W.suited && !W.paws?.on && !W.flight?.on && !W.dive?.on && !W.warming && W.gravity?.state === 'on' && !W.trouble?.now && !W.story?.carry?.() && !W.story?.due && !W.holo?.busy && !W.beaming?.() && !W.liftDead),
    quiet: (id, h = 10) => Object.entries(last).every(([k, at]) => k === id || C.at - at >= h),
    book: id => { if (only && only !== id) return false; if (first && first !== id && W.t < till) return false; first = id; till = W.t + 20; return true; },
    due: id => D.free() && D.quiet(id) && D.book(id) };
}
