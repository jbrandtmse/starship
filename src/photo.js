// Photo mode: the words away, the eye free, time standing still, and the picture kept.
//   W.photo.on       somebody is taking a picture (W.p, W.room, W.ride and all the rest stay exactly as they were)      W.photo.still   and nothing moves meanwhile
//   W.photo.can()    could one, just now?      W.photo.open()   yes, or as soon as a fade or a beam is over      W.photo.close()
//   W.photo.take()   the picture: { blob, w, h, ms }      W.photo.key(code)   the keys, while it is on
// The camera belongs to the visitor's own eye at all times but one: while a frame is drawn (draw). So whatever was going on finds everything where it left it, and leaving is nothing more than letting go.
// Files: photo-still.js time, photo-eye.js where the camera can go, photo-lens.js the picture, photo-ui.js what one sees of it, photo-you.js who is in it, photo-keep.js the string of pictures in the cabin, photo-send.js the postcard.
import * as THREE from 'three';
import { sending } from './photo-send.js';
import { Still, later } from './photo-still.js';
import { Eye } from './photo-eye.js';
import { Lens, LOOKS } from './photo-lens.js';
import { Panel, button } from './photo-ui.js';
import { Sitters } from './photo-you.js';
import { gallery } from './photo-keep.js';
import { SPACE } from './sky.js';
import { touch, NODE } from './device.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
/* how the keys are called here: as when walking and floating */
const GO = { KeyW: ['z', -1], KeyS: ['z', 1], ArrowUp: ['z', -1], ArrowDown: ['z', 1], KeyA: ['x', -1], KeyD: ['x', 1], KeyE: ['y', 1], KeyQ: ['y', -1], ArrowLeft: ['turn', 1], ArrowRight: ['turn', -1], KeyR: ['nod', 1], PageUp: ['nod', 1], KeyF: ['nod', -1], PageDown: ['nod', -1] };
/* the arrows on a phone: the finger turns the view, so left and right are steps to the side */
const PAD = { u: ['z', -1], d: ['z', 1], l: ['x', -1], r: ['x', 1], up: ['y', 1], dn: ['y', -1] };
const FRAMES = [{ name: 'As the screen', a: 0 }, { name: 'Wide', a: 2.35 }, { name: 'Square', a: 1 }, { name: 'Upright', a: 2 / 3 }];
/* what each place is called on a print and in the name of a file, if its own name would not do */
const PLACE = { eva: ['Outside', 'outside'], planet: ['Marrow’s Rest', 'marrows-rest'], own: ['Your cabin', 'your-cabin'], ways: ['Behind the walls', 'behind-the-walls'], shaft: ['The ladder', 'ladder'], lift: ['The lift', 'lift'] };
export const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').replace(/^the /, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'aboard';

/* what there is to be found with it (found.js) */
export const FINDS = [
  { id: 'photo-back', group: 'all', name: 'Somebody looked back', text: 'Everything had stopped, and still they knew. It is the best picture you have, and it is of being noticed.', hint: 'Look at somebody through the camera, and give them a moment. One in three can tell.', ask: 'Press P, put a face in the middle of the picture, and wait two seconds. If nothing happens, try somebody else.' },
  { id: 'photo-hung', group: 'all', name: 'The first one on the string', text: 'It hangs a little crooked. They all do. It is how one knows that nobody was measuring.', hint: 'There is a string in your cabin, with six pegs and nothing on it.', ask: 'Take a picture with P, and choose “Hang it up”.' },
];

export function photo(W) {
  const S = W.photo = { on: false, still: false }; if (NODE || !W.post) return Object.assign(S, { can: () => false, open() { }, close() { }, key() { } });
  const cam = W.cam, L = S.lens = new Lens(W), T = S.time = new Still(W), E = S.eye = new Eye(W, L), who = S.who = new Sitters(W, S), was = { p: V(), q: new THREE.Quaternion(), fov: 62, near: .05 }, o = S.o = { light: 0, soft: 0, at: 2, look: 0, crop: [1, 1], dim: .22 }, ask = { x: 0, y: 0, z: 0, turn: 0, nod: 0, dx: 0, dy: 0, fast: 0 }, keys = new Set(), pad = new Map(), fw = V(), a = V(), b = V();
  let frame = 0, open_ = 0 /* the ring of the lens, 0 shut to 1 */, point = null /* what is sharp, in the world */, wish = 0, first = 0, shot = null, hid = [], told = 0, small = null;

  /* ---- lens, in the numbers photographers use: the picture is 36 by 24 millimetres, upright if the screen is ---- */
  const tall = () => innerWidth < innerHeight, mm = fov => (tall() ? 18 : 12) / Math.tan(fov * RAD / 2), fov = f => 2 * Math.atan((tall() ? 18 : 12) / f) / RAD, stop = v => 16 * Math.pow(1.2 / 16, v), opening = () => o.soft = open_ < .015 ? 0 : Math.min(.06, mm(E.fv) * .0012 / stop(open_));
  const crop = () => { const asp = innerWidth / innerHeight, t = FRAMES[frame].a; o.crop = !t ? [1, 1] : t >= asp ? [1, asp / t] : [t / asp, 1]; };
  const lensOf = { get: () => Math.log(mm(E.fv)), set: v => { E.zoom(fov(Math.exp(v))); opening(); } };
  S.tools = [
    { id: 'lens', key: 1, name: 'Lens', min: Math.log(14), max: Math.log(135), ...lensOf, home: () => Math.log(mm(E.fov0)), say: v => Math.round(Math.exp(v)) + ' mm', used: () => Math.abs(E.fv - E.fov0) > .5 },
    { id: 'tilt', key: 2, name: 'Tilt', min: -45, max: 45, fine: .1, mid: 1, get: () => -E.rl / RAD, set: v => { if (Math.abs(v) < 1.2) v = 0; E.tilt(-v * RAD); U.level(E.rl, o.crop); }, home: () => 0, say: v => { const r = Math.round(v); return r ? `${Math.abs(r)}° ${r > 0 ? 'right' : 'left'}` : 'Level'; }, used: () => Math.abs(E.rl) > .02 },
    { id: 'light', key: 3, name: 'Light', min: -2, max: 2, fine: .05, mid: 1, get: () => o.light, set: v => { o.light = Math.abs(v) < .07 ? 0 : v; }, home: () => 0, say: v => Math.abs(v) < .05 ? 'As it is' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1), used: () => o.light !== 0 },
    { id: 'soft', key: 4, name: 'Soft background', min: 0, max: 1, fine: .01, get: () => open_, set: v => { open_ = v; if (v >= .015 && !point) sharpen(.5, .5, 1); opening(); }, home: () => 0, say: v => v < .015 ? 'All of it sharp' : 'f/' + (stop(v) < 9.5 ? stop(v).toFixed(1) : Math.round(stop(v))), used: () => o.soft > 0 },
    { id: 'look', key: 5, name: 'Look', list: () => LOOKS, get: () => o.look, set: v => { o.look = v; }, say: v => LOOKS[v].name, used: () => o.look > 0 },
    { id: 'frame', key: 6, name: 'Frame', list: () => FRAMES.map(f => { const q = f.a || innerWidth / innerHeight, m = 25; return { name: f.name, shape: q > 1 ? [m, Math.round(m / q)] : [Math.round(m * q), m] }; }), get: () => frame, set: v => { frame = v; crop(); }, say: v => FRAMES[v].name, used: () => frame > 0 },
    { id: 'you', key: 7, name: 'You', list: () => who.LIST, get: () => who.mode, set: v => who.set(v), say: v => who.LIST[v].name, used: () => who.mode > 0, off: () => !who.can() },
    { id: 'time', key: 'T', name: 'Hold to let time pass', hold: 1 },
  ];
  const U = S.ui = new Panel(S); let stir = 0; S.stir = () => { stir = 1; };

  /* ---- what is sharp stays sharp, wherever the camera goes ---- */
  const ahead = () => fw.set(0, 0, -1).applyQuaternion(E.q), ray = (u, v) => { const t = Math.tan(E.fov * RAD / 2); return a.set((u * 2 - 1) * t * innerWidth / innerHeight, (v * 2 - 1) * t, -1).applyQuaternion(E.q); };
  function sharpen(u, v, quiet) { const z = Math.max(.12, Math.min(L.far(u, v), who.near(u, v, E))); point = E.p.clone().addScaledVector(ray(u, v), z); o.at = z; if (!quiet) U.sharp(u * innerWidth, (1 - v) * innerHeight); }
  const keepSharp = () => { if (!point || o.soft <= 0) return; let z = b.copy(point).sub(E.p).dot(ahead()); if (z < .12) { sharpen(.5, .5, 1); z = o.at; } o.at = z; };
  S.tap = (x, y) => { if (!S.on || L.busy) return; if (open_ < .015) { open_ = .72; opening(); } sharpen(x / innerWidth, 1 - y / innerHeight); if (U.open !== 'soft') U.pick('soft'); else U.refresh(); };

  /* ---- in and out ---- */
  S.can = () => !!(W.ready && (W.started || W.room) && !W.modal && !W.intro?.active && !W.warming && !S.on), S.wait = () => W.fading() || (W.dim ?? 1) < .98 || W.beaming?.() || W.paws?.on && W.paws.phase !== 'in' || W.ways?.busy?.();
  S.open = () => { if (!S.can()) return false; if (S.wait()) { wish = 3; return false; } wish = 0;
    S.on = S.still = true; S.t = W.t; T.stop(); W.keys.clear(); keys.clear(); pad.clear(); was.p.copy(cam.position); was.q.copy(cam.quaternion); was.fov = cam.fov; was.near = cam.near; hid = [...cam.children, ...W.ownHands?.() || [], ...W.scene.children.filter(q => q.material?.uniforms?.out_ /* the rim of the helmet (rooms/airlock.js) */)].filter(q => q?.visible); for (const q of hid) q.visible = false;
    Object.assign(o, { light: 0, look: 0, soft: 0, at: 2 }); frame = 0; open_ = 0; point = null; first = 1; shot = null; crop(); const cat = W.post.mAir.uniforms.uCat.value; S.cat = cat.x; cat.x = 0; L.size(); E.start(); who.start(); U.show(true); mark(true);
    if (!told++) U.say(touch ? '<b>Drag</b> to look round. <b>Two fingers</b>: nearer, and tilt. <b>Touch</b> something to have it sharp.' : '<b>Drag</b> to look, <b>W A S D</b> to go, <b>E Q</b> up and down. <b>Click</b> something to have it sharp. <b>Space</b> takes the picture, <b>P</b> puts the camera away.', touch ? 6 : 8); return true; };
  S.close = () => { if (!S.on || L.busy) return false; if (!S.still) S.run(0); who.stop(); for (const q of hid) q.visible = true; hid = []; W.post.mAir.uniforms.uCat.value.x = S.cat; S.on = S.still = false; seat(); cam.near = was.near; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); L.close(); E.stop(); U.show(false); mark(false); drop(); W.keys.clear(); T.away(); W.shadows.dirty = true; document.getElementById('c').focus({ preventScroll: true }); return true; };
  const mark = v => { const c = document.documentElement.classList; if (v) { S.fl = c.contains('afloat'); c.add('afloat'); } else if (!S.fl) c.remove('afloat'); btn?.setAttribute('aria-pressed', String(v)); }, seat = () => { cam.position.copy(was.p); cam.quaternion.copy(was.q); cam.fov = was.fov; };
  /* a moment goes by, for as long as the button is held: the world as it is when nobody touches anything */
  S.run = v => { if (!S.on || L.busy || shot || !v === S.still) return; S.still = !v; if (v) { S.going = 0; T.go(); W.eye = E.p; } else { S.t = W.t; T.stop(); W.eye = S.eyeWas; was.p.copy(cam.position); was.q.copy(cam.quaternion); was.fov = cam.fov; was.near = cam.near; } U.wake(); };

  /* ---- every frame, in place of the ship's own picture (main.js) ---- */
  const floor = () => { const R = W.room, Q = W.through || R; if (!Q || R?.outdoors || Q.mirror === false || W.noMirror) return null; let my = Q.frame.y; const y = E.p.y; if (W.paws?.on && !W.through) return W.paws.floor; for (const f of Q.floors || []) if (y > Q.frame.y + f + .3 && Math.abs(y - 1.5 - Q.frame.y - f) < Math.abs(y - 1.5 - my)) my = Q.frame.y + f; return my; };
  /* what is drawn differently from different places: grass, leaves, water, the country outside a train. Those rooms are asked once more, from where the camera is, and no time passes */
  const round = () => { const list = S.rounds ??= [W.rooms.planet, ...[1, 2, 3, 4, 5, 6].map(i => W.rooms['holo' + i]), W.rooms.conservatory].filter(Boolean); for (const R of list) if (!R.stub && W.show.has(R.id)) R.tick?.(W.t, 0); SPACE.uPx.value = 2 * Math.tan(E.fov * RAD / 2) / W.post.h; };
  S.draw = (dt, raw) => {
    if (S.still) W.t = S.t; else { S.going += dt; if (W.ride || W.float || W.flight?.on || W.dive?.on || W.liftBusy?.()) { /* whoever is being carried takes the camera along */ a.copy(cam.position).sub(was.p); if (a.lengthSq() < 60) { E.along(a); point?.add(a); } } was.p.copy(cam.position); was.q.copy(cam.quaternion); was.fov = cam.fov; was.near = cam.near; if (W.modal || W.fading() && W.dim < .5 || W.intro?.active) { S.run(0); S.close(); return; } }
    T.tick(); if (L.busy) return; const d = Math.min(raw || dt, .05); for (const k in ask) if (k !== 'dx' && k !== 'dy') ask[k] = 0; if (!shot) { for (const c of keys) { const g = GO[c]; if (g) ask[g[0]] = cl(ask[g[0]] + g[1], -1, 1); if (c.startsWith('Shift')) ask.fast = 1; } for (const g of pad.values()) ask[g[0]] = cl(ask[g[0]] + g[1], -1, 1); if (ask.x || ask.y || ask.z || ask.turn || ask.nod) U.wake(); }
    let moved = E.move(d, ask) || first > 0 || !S.still; ask.dx = ask.dy = 0; first = 0; if (who.look(d, E) || stir) moved = true; stir = 0; who.shine(); keepSharp();
    cam.position.copy(E.p); cam.quaternion.copy(E.q); cam.fov = E.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (moved) { round(); const R = W.room, yaw = Math.atan2(-ahead().x, -fw.z), f = W.floorAt(E.p.x, E.p.z, E.p.y); W.shadows.update(E.p, yaw, f && E.p.y - f[0] < 4 ? f[0] : W.paws?.on ? W.paws.floor : W.p.y, !!R?.outdoors); L.floor = floor(); }
    o.dim = U.quiet ? .06 : .20; L.draw(E, o, moved); seat(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.tick(d);
  };
  L.home = () => { seat(); cam.near = was.near; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  W.updates.push((t, dt) => { if (wish > 0 && !S.on) { wish -= dt; if (W.modal || !W.ready) wish = 0; else if (!S.wait() && S.can()) S.open(); } });

  /* ---- the picture ---- */
  const called = () => { const f = W.flight, R = W.room; let n, s; if (f?.on && f.at === 'fly') [n, s] = ['Aboard Samara', 'samara']; else if (W.dive?.on) [n, s] = W.dive.under ? ['Under the lake', 'under-the-lake'] : ['Aboard Dabchick', 'dabchick']; else if (R && PLACE[R.id]) [n, s] = PLACE[R.id]; else if (R?.corridor) [n, s] = [`Deck ${R.deck}`, `deck-${R.deck}`]; else { n = R?.name || 'The ship'; s = slug(n); } return { name: n, slug: s, day: W.clock?.day ?? 0, at: W.clock?.text?.() ?? '' }; };
  S.take = async () => {
    if (!S.on || L.busy || shot) return null; if (!S.still) S.run(0); const c = called(), k = o.crop; shot = { ...c, file: `uss-claude-${c.slug}-day-${c.day}.jpg` }; T.sfx('switch', .9); U.blink(); U.develop(.02);
    /* the picture one has just seen, for the print to begin with */ { const cv = W.renderer.domElement, s = document.createElement('canvas'), w = Math.round(cv.width * k[0]), h = Math.round(cv.height * k[1]), z = Math.min(1, 900 / Math.max(w, h)); s.width = Math.round(w * z); s.height = Math.round(h * z); first = 1; o.now = 1; S.draw(0, 0); o.now = 0; s.getContext('2d').drawImage(cv, (cv.width - w) / 2, (cv.height - h) / 2, w, h, 0, 0, s.width, s.height); small = s; }
    let laid = 0; const lay = () => { if (shot && !laid) { laid = 1; U.print({ small, asp: small.width / small.height, place: c.name, when: `Day ${c.day}, ${c.at}` }); } };
    try {
      later(lay, 240); const cv = await L.shoot(E, o, v => U.develop(v)); shot.w = cv.width; shot.h = cv.height; shot.ms = L.took.ms; const t = performance.now(); shot.blob = await new Promise((r, j) => cv.toBlob(q => q ? r(q) : j(new Error('no picture came out')), 'image/jpeg', .93)); shot.pack = Math.round(performance.now() - t);
      { const z = Math.min(1, 640 / Math.max(cv.width, cv.height)), s = document.createElement('canvas'); s.width = Math.max(1, Math.round(cv.width * z)); s.height = Math.max(1, Math.round(cv.height * z)); const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, s.width, s.height); shot.small = s; } cv.width = cv.height = 1;
    } catch (e) { console.warn('photo:', e); shot = null; U.develop(0); if (document.documentElement.classList.contains('prints')) U.gone('down'); U.say('That one did not come out. Try again.', 4); L.home(); return null; }
    lay(); /* a small picture can be done before that timer: then there was no paper yet to put it on */ L.home(); U.develop(0); shot.url = URL.createObjectURL(shot.blob); S.last = { w: shot.w, h: shot.h, bytes: shot.blob.size, ms: shot.ms, pack: shot.pack, tiles: L.took.tiles, each: L.took.each, blob: shot.blob, file: shot.file }; const wait = Math.max(0, 420 - (performance.now() - (U.at || 0))); await new Promise(r => later(r, wait)); if (!shot) return S.last; T.sfx('page', .4); if ([...who.seen.keys()].some(q => q.shown && !q.hidden)) W.found?.note?.('photo-back'); U.ready(shot.url, 'It is on this device and nowhere else, unless you send it.'); return S.last;
  };
  const drop = () => { if (shot?.url) { const u = shot.url; later(() => URL.revokeObjectURL(u), 4000); } shot = null; small = null; };
  S.printed = async id => { if (!shot?.blob) return;
    if (id === 'save') { const f = new File([shot.blob], shot.file, { type: 'image/jpeg' }); if (touch && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); done('save'); return; } catch (e) { if (e?.name === 'AbortError') return; } } const l = document.createElement('a'); l.href = shot.url; l.download = shot.file; document.body.append(l); l.click(); l.remove(); done('save'); return; }
    if (id === 'hang') { T.sfx('pat', .4); const n = shot, r = S.gallery ? await S.gallery.hang(n.small, { place: n.name, day: n.day, at: n.at }) : 'no'; if (r !== 'no') W.found?.note?.('photo-hung'); U.gone('up', () => U.say(r === 'kept' ? 'On the string in your cabin, deck 2.' : r === 'here' ? 'On the string in your cabin, deck 2. This browser will not keep it for longer than today.' : 'The string is not to be had just now.', 4)); drop(); return; }
    T.sfx('page', .3); U.gone('down'); drop(); };
  const done = id => { const b = U.b?.[id]; if (!b) return; b.textContent = 'Saved'; U.word.textContent = touch ? 'If it has not arrived, hold a finger on the picture. It can hang on your string as well.' : `${shot.file}, ${shot.w} by ${shot.h}. If it has not arrived: right-click the picture.`; U.b.drop.textContent = 'Carry on'; U.b.drop.focus({ preventScroll: true }); };
  S.shot = () => shot;

  /* ---- keys and fingers. While the camera is out nobody else hears them ---- */
  S.key = c => { if (!S.on) return false; if (shot) { if (c === 'Escape' || c === 'KeyP') { if (shot.url && performance.now() - U.at > 500) S.printed('drop'); } return true; } U.wake(); if (c === 'Escape' && U.open) { U.pick(null); return true; } if (c === 'Escape' || c === 'KeyP') { S.close(); return true; } if (c === 'Space' || c === 'Enter') { S.take(); return true; } if (c === 'KeyT') { S.run(1); return true; }
    if (/^(Digit|Numpad)[1-7]$/.test(c)) { const t = S.tools[+c.slice(-1) - 1]; if (!t.off?.()) U.pick(U.open === t.id ? null : t.id); return true; } if (c === 'Minus' || c === 'Comma' || c === 'BracketLeft') { U.step(-1); return true; } if (c === 'Equal' || c === 'Period' || c === 'BracketRight') { U.step(1); return true; } return !!GO[c]; };
  let pressed = null; /* the press that took it out does not put it away again */ addEventListener('keydown', e => { if (!S.on || e === pressed || e.metaKey || e.ctrlKey || e.altKey) return; e.stopImmediatePropagation(); const t = e.target, tag = t?.tagName; if (tag === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return; if (e.code === 'Tab') { U.wake(); return; } if (tag === 'INPUT' && /^(Arrow|Page|Home|End)/.test(e.code)) { U.wake(); return; }
    if (t?.getAttribute?.('role') === 'radio' && e.code.startsWith('Arrow')) { e.preventDefault(); U.step(/Right|Down/.test(e.code) ? 1 : -1); U.opts?.find(b => b.tabIndex === 0)?.focus(); return; } if (GO[e.code] || e.code.startsWith('Shift')) keys.add(e.code); if (e.repeat) { e.preventDefault(); return; } if (S.key(e.code)) e.preventDefault(); }, true);
  addEventListener('keyup', e => { keys.delete(e.code); if (S.on && e.code === 'KeyT') S.run(0); }, true); addEventListener('blur', () => { keys.clear(); pad.clear(); fingers.clear(); if (S.on && !S.still) S.run(0); });
  const fingers = new Map(), cv = W.renderer.domElement, two = () => { const [p, q] = [...fingers.values()]; return [Math.hypot(q.x - p.x, q.y - p.y), Math.atan2(q.y - p.y, q.x - p.x)]; }; let pinch = null;
  addEventListener('pointerdown', e => { if (!S.on) return; U.wake(); const t = e.target, p = t.closest?.('#pad button'); if (p) { e.stopImmediatePropagation(); e.preventDefault(); const k = PAD[['up', 'dn', 'u', 'd', 'l', 'r'].find(c => p.classList.contains(c))]; if (k) { pad.set(e.pointerId, k); try { p.setPointerCapture(e.pointerId); } catch { } } return; } if (t !== cv) return; e.stopImmediatePropagation(); e.preventDefault(); if (shot || e.button > 0 && e.pointerType === 'mouse') return; try { cv.setPointerCapture(e.pointerId); } catch { } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0 }); if (fingers.size === 2) { const [d, w] = two(); pinch = { d, w, f: mm(E.fv), r: E.rl, on: 0 }; for (const f of fingers.values()) f.far = 99; } }, true);
  addEventListener('pointermove', e => { if (!S.on) return; if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 0) U.wake(); const f = fingers.get(e.pointerId); if (!f) return; e.stopImmediatePropagation(); const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.far = Math.max(f.far, Math.hypot(f.x - f.x0, f.y - f.y0)); U.wake();
    if (fingers.size >= 2 && pinch) { const [d, w] = two(), r = Math.atan2(Math.sin(w - pinch.w), Math.cos(w - pinch.w)); lensOf.set(Math.log(cl(pinch.f * d / Math.max(20, pinch.d), 14, 135))); if (Math.abs(r) > .10) pinch.on = 1; /* a pinch is never quite straight: it is only a tilt once it is meant */ if (pinch.on) { let t = cl(pinch.r + r, -45 * RAD, 45 * RAD); if (Math.abs(t) < .025) t = 0; E.tilt(t); U.level(t, o.crop); } U.refresh(); return; }
    if (f.far > 5) { const q = touch ? .0062 : .0042, c = Math.cos(E.roll), s = Math.sin(E.roll); ask.dx += (dx * c - dy * s) * q; ask.dy += (dy * c + dx * s) * q * .85; } }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { pad.delete(e.pointerId); const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; for (const g of fingers.values()) g.far = 99; if (S.on && !shot && n === 'pointerup' && f.far < 7 && performance.now() - f.t < 450) S.tap(e.clientX, e.clientY); }, true);
  addEventListener('lostpointercapture', e => pad.delete(e.pointerId), true);
  addEventListener('wheel', e => { if (!S.on) return; e.preventDefault(); if (shot) return; lensOf.set(cl(Math.log(mm(E.fv)) - e.deltaY * (e.ctrlKey ? .012 : .0016), Math.log(14), Math.log(135))); if (U.open !== 'lens') U.pick('lens'); else U.refresh(); U.wake(); }, { passive: false, capture: true });
  addEventListener('resize', () => { if (S.on) { crop(); first = 1; } }); document.addEventListener('visibilitychange', () => { if (S.on) { if (document.hidden && !S.still) S.run(0); first = 1; } });
  const old = W.onKey; W.onKey = c => { if (c === 'KeyP') { pressed = globalThis.event; S.open(); return; } old?.(c); };
  const btn = button(() => { document.getElementById('c').focus({ preventScroll: true }); S.open(); });
  sending(W, S); const t0 = performance.now(); S.gallery = gallery(W, S); L.warm(); S.ms = Math.round(performance.now() - t0); return S;
}
