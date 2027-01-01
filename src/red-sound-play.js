// Whoever stands in front of the orchestra of the red alert and looks at the picture. The music is written in sections (red-score.js), and every one of them begins with something that happens on the picture: a cut, a shot, an explosion. So nothing here counts seconds from the beginning of the film: a section begins when it is told to, at once, and what goes before it is made to be over by then.
// How does it know when that will be? As every conductor of film music does: from a list of cues. The list is not written down anywhere, because then it would be wrong tomorrow: before the film begins, it is run through once by itself, without a picture and without waiting (rehearse), and everything it calls is noted with its time. If a scene is cut differently, the list is different, and the music with it.
//   const rows = yield* rehearse(S, F)          [[...] if Okafor says the words, [...] if the visitor does]: { t seconds, y how many times it waits for a picture, k what }
//   const P = new Play(rows, { note, hit, word })    P.cue(k, T, m, by)   something has happened: 'score:fire', 'hit:beam', 'cut:seat', 'cut:out', 'ask', 'given'   P.tick(T, m)   T: seconds of film, m: seconds of music   P.stop(tau)   P.due(section, T): how long until then
// Of the two clocks T stands still in a menu; m is the sound card's, set forward by however long it has been standing still.
import { film, SCENES as ACTS } from './red-film.js';
import { score, level } from './red-score.js';
import { CUES } from './red-bridge-score.js';
import { LITE } from './device.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, AHEAD = LITE ? .15 : .10, no = () => { };

/* ---------------------------------------------------------------- the film without a picture */
const len = t => 1.7 + String(t).length * .052; // how long a line stands (work-script.js)
export function* rehearse(S, real) {
  const out = []; for (const by of [false, true]) {
    const L = [], near = { in: 1 }, more = []; let t = 0, y = 0, soon = [], home = true; const log = k => { L.push({ t, y, k }); }, later = o => { if (o?.on) soon.push({ t: t + (o.sec || 1), f: o.on }); }, any = o => new Proxy(o, { get: (q, k) => k in q ? q[k] : k === 'then' ? undefined : no }), spot = S.hawk.p.clone();
    const F = any({ raid: 0, S, H: any({ gun: () => no, tail: () => no }), D: any({ camp: () => no }), B: any({ line: (n, s, c) => CUES[c]?.cut ? near : null }), A: any({ FUSE: real?.A?.FUSE || 0, bolt: (a, b, o) => later(o), torpedo: (i, to, o) => { later(o); return { p: spot, to: no }; } }), M: any({ score: k => log('score:' + k), hit: k => { if (k !== 'bolt' || !F.raid /* it goes on shooting while somebody is waited for: that is noise, and not a cue */) log('hit:' + k); } }), cut: c => { const h = !!(c?.seat || c?.in); if (!h) log('cut:out'); else if (!home) log('cut:home'); home = h; }, side: () => no, behind: () => no, word: function* () { log('ask'); log('given'); return by; } });
    const X = any({ say: (n, s) => !s ? .1 : len(s) + (n === null ? .85 : .25), call: (n, s) => len(s) + .55, also: g => { more.push({ g: typeof g === 'function' ? g() : g, t }); } }), G = film(X, F);
    for (const id of ACTS) { F.id = id; const g = G[id](); for (let n = 0; n < 900; n++) { const r = g.next(1 / 60); if (r.done) break; const w = typeof r.value === 'number' ? r.value : 0, z = t + w; y++; /* what is said over the picture meanwhile cuts nothing and calls nothing; but who knows */ for (let i = more.length - 1; i >= 0; i--) { const q = more[i]; for (let k = 0; k < 60 && q.t <= z; k++) { const e = q.g.next(1 / 60); if (e.done) { more.splice(i, 1); break; } q.t += typeof e.value === 'number' ? e.value : 0; } } soon.sort((a, b) => a.t - b.t); while (soon.length && soon[0].t <= z) { const e = soon.shift(); t = Math.max(t, e.t); try { e.f(spot.clone()); } catch { } } t = z; } if (id === 'shield' || id === 'lost') yield 0; }
    log('end'); out.push(L); yield 0; }
  return out;
}

/* ---------------------------------------------------------------- */
const FROM = { shield: 'strike/well', fire: 'between/waits' }; // these scenes begin in the middle of something
export class Play {
  constructor(rows, to) { this.rows = rows || []; this.to = to; this.L = score(); this.by = 0; this.row = -1; this.T0 = 0; this.s = null; this.q = []; this.on = []; this.kept = new Map(); this.dt = 1 / 60; this.log = []; this.met = new Set(); this.where = this.rows.map(R => this.lay(R)); }
  /* the list and the paper, side by side: which entry begins which section. A section waits for the next thing of its kind, but never beyond the next change of scene; if that has been cut out of the film, so has the section. A cut that comes together with something larger is not a cut of its own */
  lay(R) { const M = new Map(), big = s => /^score|unfold$/.test(s.on), L = this.L; let j = -1, t = -9; for (const s of L) { const z = big(s) ? null : L.find(q => q.i > s.i && big(q)), end = z ? R.findIndex((r, i) => i > j && r.k === z.on) : -1; let k = j + 1; while (k < R.length && (end < 0 || k < end) && !(R[k].k === s.on && !(s.on.startsWith('cut') && R[k].t - t < .25))) k++; if (k >= R.length || end >= 0 && k >= end) continue; j = k; t = R[k].t; M.set(k, s); M.set(s, k); } return M; }
  /* whoever comes in in the middle of something, for tests */ late_(T, m) { const id = this.act_?.(); if (this.s || !FROM[id]) return; const s = this.L.find(q => q.tag === FROM[id]), R = this.rows[this.by], k = { shield: 'hit:shields', fire: 'score:fire' }[id], z = R ? R.findIndex(r => r.k === k) : -1; if (z > 0) { let j = z; while (j > 0 && R[j].k !== 'ask') j--; this.row = j - 1; for (let i = 0; i < j; i++) this.met.add(i); } this.T0 = T; this.enter(s, T, m, s.loop[0]); }

  /* where we are in the list: the next entry of this kind that has not been used, not too far on, and perhaps one or two back, if two things happened the other way round */
  seen(k, T) { const R = this.rows[this.by]; if (!R) return -1; const far = /^score|unfold$/.test(k), z = far ? R.length : Math.min(R.length, this.row + 15); for (let j = far ? 0 : Math.max(0, this.row - 4); j < z; j++) { if (R[j].k === k && !this.met.has(j)) { this.met.add(j); if (far) for (let i = 0; i < j; i++) this.met.add(i); if (j > this.row) { this.row = j; this.T0 = T; } return j; } if (!far && j > this.row && /^score/.test(R[j].k)) return -1; } return -1; }
  /* how long until this section: seconds of film; for ever, if somebody has to be waited for first */
  due(s, T) { const R = this.rows[this.by], r = R?.[this.row]; if (!r) return Infinity; const z = s ? this.where[this.by].get(s) ?? -1 : R.length - 1; if (z <= this.row) return s ? this.due(s.next, T) : Infinity; const q = R[z]; for (let j = this.row + 1; j <= z; j++) if (R[j].k === 'given') return Infinity; return Math.max(0, q.t - r.t + (q.y - r.y) * this.dt * .5 - (T - this.T0)); }

  cue(k, T, m, by) { this.late_(T, m); if (k === 'given') this.by = by && this.rows[1] ? 1 : 0; const j = this.seen(k, T), s = this.s, n = j >= 0 ? this.where[this.by].get(j) : this.rows.length ? null : s?.next?.on === k || !s ? this.L.find(q => q.i > (s?.i ?? -1) && q.on === k) : null; if (n && n !== s) this.enter(n, T, m); else if (s && k === 'given') this.again(T, m); }
  /* now. Everybody else stops */
  enter(s, T, m, bar = 0) {
    const cut = s.cut ?? .06, stay = s.let || []; for (const a of this.on) { if (stay.includes(a.who)) { a.h.bend(this.to.wire(m), 1, .08); a.h.off(this.to.wire(m) + 2.4, .75); } else a.h.off(this.to.wire(m), cut); } this.on.length = 0; this.q.length = 0; this.log.push([T, s.tag, m]); if (this.log.length > 90) this.log.shift();
    const keep = new Set((s.keep || []).map(k => k[0] + k[1])); for (const [k, h] of this.kept) if (!keep.has(k)) { h.off(this.to.wire(m), Math.max(cut, .05)); this.kept.delete(k); } for (const [w, n, v] of s.keep || []) if (!this.kept.has(w + n)) { const h = this.to.note(w, this.to.wire(m), n, { v, sec: 30, bright: .8 }); if (h) this.kept.set(w + n, h); }
    this.s = s; this.i = bar; this.Ts = T; this.m0 = m; this.o = 0; this.pass = 0; this.over = 0; this.plan(T, m); this.run(m, 1);
  }
  /* one bar, or what is left of one: how many units, and how long each of them is */
  plan(T, m) {
    const s = this.s, n = s.n, o = this.o, room = n - o, rem = this.due(s.next, T), left = m + rem - this.m0; let u = s.u, N = room, end = false;
    if (left < 600) { if (s.loop) { const all = Math.max(1, Math.round(left / s.u)), tail = Math.max(3, s.out ? s.out.n : 0); if (all < room + tail) { N = all; end = true; } u = cl(left / all, s.u * .8, s.u * 1.3); } else { u = cl(left / Math.max(1, s.units - this.i * n - o), s.u * .7, s.u * 1.5); end = this.i === s.bars - 1; } } else if (!s.loop && this.i === s.bars - 1) end = true;
    const P = [], out = end && s.out ? s.out : null, from = out ? N - out.n : 1e9, more = 1 + Math.min(.16, this.pass * .05); let i = this.i, at = 0, a = o; // what is on paper, from here on; if it is longer than a bar, the next one lends a few of its units
    while (at < N - .001) { const z = Math.min(n - a, N - at), b = i * n + a; for (const e of s.notes) if (e.at >= b - .001 && e.at < b + z - .001) { const p = at + e.at - b, l = e.l, v = level(s.dyn, e.at / n) * more; if (e.hit && out?.D && p >= from - .01) continue; let to = level(s.dyn, Math.min(s.bars, (e.at + l) / n)) * more; if (out && p + l > from) to *= 1.22; P.push({ e, m: this.m0 + p * u, d: l * u, v: v * e.g, to: to * e.g, stay: end && p + l >= N - .02 }); } at += z; a += z; if (a >= n - .001) { a = 0; i++; if (i >= (s.loop ? s.loop[1] : s.bars)) { if (!s.loop) break; i = s.loop[0]; } } }
    if (out) for (const e of out.notes) { const p = from + e.at; if (p < -.01) continue; const v = level(out.dyn, e.at / out.n), to = level(out.dyn, Math.min(1, (e.at + e.l) / out.n)); P.push({ e, m: this.m0 + p * u, d: e.l * u, v: v * e.g, to: to * e.g, stay: p + e.l >= N - .02 && e.at + e.l >= out.n - .02 }); }
    /* and just before the picture changes, whoever is beating lifts their hands for a moment: otherwise nobody hears that it has */ const z = end && left < 600 ? this.m0 + N * u - .075 : 1e12; P.sort((x, y) => x.m - y.m); let k = this.q.length; for (const e of P) { if (e.m > z && (e.e.hit || e.e.art)) continue; while (k && this.q[k - 1].m > e.m) k--; this.q.splice(k, 0, e); k = this.q.length; } this.bar = { m: this.m0, u, o, i: this.i }; this.m0 += N * u; this.o = 0; if (end) this.over = 1; else { this.i++; if (this.i >= (s.loop ? s.loop[1] : s.bars)) { this.i = s.loop ? s.loop[0] : s.bars - 1; this.pass++; } }
  }
  /* the word has been said: from the next unit on we know how long it will be */
  again(T, m) { const s = this.s, b = this.bar; if (!b || !s.loop || this.over) return; const p = Math.max(0, Math.ceil((m + .03 - b.m) / b.u)) + b.o; if (p >= s.n) return; const z = b.m + (p - b.o) * b.u; this.q = this.q.filter(e => e.m < z - .001); this.m0 = z; this.i = b.i; this.o = p; }
  tick(T, m) {
    this.late_(T, m); const s = this.s; if (!s) return; for (let n = 0; n < 8 && !this.over && this.m0 < m + AHEAD + .02; n++) this.plan(T, m); /* the picture is late: whoever goes round goes round once more; the others wait on their last note */ if (this.over && s.loop && m > this.m0 + .4) { this.over = 0; this.m0 = m + .05; this.i = s.loop[0]; this.o = 0; } this.run(m);
  }
  run(m, now) {
    const q = this.q, on = this.on; while (q.length && q[0].m < m + AHEAD) { const p = q.shift(), e = p.e, late = m - p.m; if (late > (e.hit || e.art ? .12 : .6)) continue; const first = now && p.m <= m + .001, r = Math.random;
      if (e.hit) { this.to.hit(e.who, this.to.wire(p.m + (first ? 0 : (r() - .5) * .006)), cl(p.v * (.95 + r() * .1), .03, 1.5)); continue; } if (e.who === 'wd') { this.to.word?.(this.to.wire(p.m), p.v); continue; }
      const slow = !e.art && !first && /^(v[hl]|lo|c[mwu])$/.test(e.who) ? .022 : 0 /* a bow takes a moment, and so it sets out a moment before */, w = this.to.wire(p.m - slow + (first ? 0 : (r() - .5) * .008)), end = p.stay ? Infinity : p.m + p.d * (e.leg ? 1.03 : e.art === 1 ? Math.min(.6, .13 / p.d) : e.l > 1 ? .97 : .93); for (const n of e.m) { const h = this.to.note(e.who, w, n, { v: cl(p.v * (.97 + r() * .06), .03, 1.5), to: cl(p.to, .03, 1.5), sec: Math.min(12, p.d), art: e.art, leg: e.joined ? 1 : 0, into: e.into ? e.from : 0 }); if (h && h.long) on.push({ h, end, who: e.who }); } }
    for (let i = on.length - 1; i >= 0; i--) if (on[i].end < m + AHEAD * .5) { on[i].h.off(this.to.wire(on[i].end)); on.splice(i, 1); }
  }
  stop(tau = .1, t = 0) { for (const a of this.on) a.h.off(t, tau); for (const h of this.kept.values()) h.off(t, tau); this.on.length = 0; this.q.length = 0; this.kept.clear(); this.s = null; }
}
