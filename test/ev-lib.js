// What the tests of the slow freighter's kitchen and wheelhouse have in common: somebody who plays them with the real keys. Put in front of test/ev-home.js or test/ev-lamp.js, see their heads.
window.EV = (() => {
  const W = __sc, R = W.rooms.evhome, PI = Math.PI, $ = id => document.getElementById(id), fps = 30, said = [], out = [], bad = [], errs = [];
  const ok = (n, v, x = '') => { out.push(`${v ? 'ok  ' : 'BAD '}${n}${v ? '' : ': ' + x}`); if (!v) bad.push(n); return v; };
  const S = async s => { for (let i = 0; i < s * fps; i++) { W.t += 1 / fps; W.tick(1 / fps); if (i % 60 === 59) await 0; } };
  const key = async (c, hold = 0) => { dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); if (hold) await S(hold); dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })); };
  const prompt = () => +$('prompt').style.opacity > 0 ? $('pt').textContent : '', buttons = () => [...document.querySelectorAll('#panel .opt button')], goal = () => W.ev.wanted?.()?.go || '';
  /* put down in the kitchen (up: 0) or in the wheelhouse (1), in the room's own measure; looking to port is yaw PI / 2 */
  const stand = (x, z, yaw, up = 0) => { if (W.sit) W.stand(); if (W.room !== R) W.go('evhome', .3, -2.3, 0); const f = R.frame, p = W.p; p.x = f.x + x; p.z = f.z + z; p.y = f.y + (up ? 2.85 : 0); p.yaw = yaw; p.pitch = 0; W.feet?.(); };
  const watch = () => { if (W.said_) return; W.said_ = 1; const say = W.say; W.say = (who, t, sec) => { said.push([W.t, who?.name || (who ? String(who) : '-'), String(t)]); return say(who, t, sec); }; const wn = console.warn, ce = console.error; console.warn = (...a) => { if (!/stale|unlit/.test(a[0])) errs.push(a.map(x => String(x?.stack || x)).join(' ').slice(0, 400)); wn(...a); }; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 300)); }; };
  const count = () => [W.inter.length, W.lights.length, W.updates.length, W.scene.children.length, R.group.children.length].join(), begin = async (o = {}) => { watch(); W.pause = true; if (!W.started) { W.start?.(); if (W.intro) W.intro.active = false; W.landed?.(); await S(.5); } if (W.ev.phase) { W.ev.stop(); await S(1); } if (W.room?.aside) W.go('bridge', 0, -1.3); W.ev.kept.n = o.n || 0; W.ev.start({ now: 'here', st: { until: W.clock.at + 40, been: 1, did: o.did || {}, d: {} } }); if (W.modal) W.closePanel(); };
  const report = () => '\n' + out.join('\n') + `\n${bad.length ? bad.length + ' BAD' : 'all good'}`;
  return { W, R, S, key, prompt, buttons, goal, stand, said, out, bad, errs, ok, begin, count, report, PI };
})(); return 'ready';
