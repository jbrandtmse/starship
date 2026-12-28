# Building a compartment

Read `DESIGN.md` first (the look), then `src/rooms/bridge.js` (a finished example), `src/fittings.js` (shared parts) and `src/kit.js` (primitives).
Each room is one file, `src/rooms/<id>.js`, already registered in `src/rooms/index.js`. Own only your files. Do not edit shared files; put helpers in your own file and report anything shared that needs changing.

This is an **original ship**. Never copy or lightly alter another franchise's sets, consoles, badges, uniforms, ships, props, names or catchphrases. Invent.

```js
export default {
  id, name, sub, deck, slot,           // already set in the stub: keep
  dens: 16,                            // light-map texels per metre (14-20)
  vol: [x0, y0, z0, x1, y1, z1, step], // box that encloses the room's air, for the probe volume (step .5-.8 m, at most ~50 per side)
  box: [x0, y0, z0, x1, y1, z1],       // optional: walls that reflections bend to (default: vol)
  probe: [x, y, z],                    // where the reflection probe stands: open air near the middle, 1.5 m up
  env: [r, g, b],                      // light arriving through open windows from space (tiny, bluish)
  gain: 4,                             // how much stronger lamps are for the baker than they look. Raise if the room is dim
  expo: 1, floors: [0, -.5],           // exposure trim; heights of polished floors that should mirror
  arrive: [x, z, yaw],                 // where the map drops you (default just inside the door)
  foot: 'hard'|'soft'|'metal'|'grass',
  build(k) { ... },                    // geometry only. Also runs in Node for the baker: no DOM, no Math.random (use rnd, reseed)
  crew: [ ... ] or R => [ ... ],       // who works here
  live(W, R) { ... return (t, dt) => { ... } },  // browser only: things to use, things that move
};
```

**Frame.** You enter at the origin through a door in the plane z = 0 and the room lies towards **-z**. x is to your right, y up, metres. Yaw 0 for *people* faces the door (+z); for `W.p.yaw`/`arrive`, 0 looks into the room (-z). Rooms on outer slots (L, C, R) look *forward*, so a window in the far wall (-z) shows the planet, ring and stars for free: leave a hole, add a `'glass'` pane, and give the baker a `k.lamp(...)` just inside it. Rooms may be any size; neighbours are never visible together.

**Kit.** `k.at(x,y,z,ry,()=>{...},scale,rx,rz)` nests frames. `k.box` is centred, `k.bx` stands on y, `k.cyl` stands on y, `k.lathe(profile,mat,x,y,z)`, `k.tube(points,r,mat)`, `k.plate(shape,depth,mat,x,y,z,{b})` (outlines from `shp(points,radius)` or `rrect(w,h,r)`), `k.add(geometry,mat,{x,y,z,rx,ry,rz,s,c,g,k})`. `G.grid`-style surfaces: `grid(nu,nv,(u,v)=>[x,y,z],{to:[x,y,z]})` faces the point `to`. Front faces only are drawn (except glass, leaf): always check that surfaces are not see-through. Options: `c` colour (hex or [r,g,b]), `r` bevel, `lm:true` forces a light-map chart (use it on every large or curved surface; `lm:false` on tiny trim), `sw:1` swaps grain direction, `pl:[0,2]` maps texture from x,z (floors and roofs of odd shape), `us` texture scale, `keep` unit UVs.
Materials: ceramic plaster walnut leather wool weave terrazzo* stone* gloss* brass steel dark chrome plate deck rubber perf flute paint matte satin black moss soil bark rock glass tint leaf glow alarm screen (* mirrors when at a listed floor height). leather, wool, weave, paint, deck, flute, perf, matte, satin take colour from `c`.
Lamps are `glow` geometry: `k.glow(w,h,d,x,y,z,L.warm,k)`; radiance k about 3-9. Light must come from things you can see. `k.lamp` adds an invisible helper for the baker (faces its local +z); use it sparingly (daylight through windows, a little fill).
Put `alarm` strips (c:[1,1,1]) somewhere high: they glow at general quarters. `k.ghost(()=>...)` adds geometry only the baker sees: always close the doorway: `k.ghost(() => k.at(0,0,.02,PI,() => k.add(G.plane(DOOR.w+.3,2.5),'ceramic',{y:1.25})))`.
Front wall: `entry(k, width, height)`. Other walls: `k.at(x,0,z,ry,()=>wall(k,w,h,{low,lowC,...}))`. Vary them; not every room should have the same wall.

**Feet.** `k.zone(x0,x1,z0,z1,y)`, `k.round(x,z,r,y)`, `k.area((x,z)=>bool, y or (x,z)=>y)` say where one can stand (keep them ~.3 m off walls; always include the doorway: `k.zone(-.7,.7,-.9,.2)`). Steps up to .6 m join. `k.solid(x0,x1,z0,z1,y0,y1)`, `k.post(x,z,r,y0,y1)` block. Most fittings add their own.

**Moving parts.** `const g = k.part(() => {...})` returns a THREE.Group with its own pivot at the current frame, lit by probes. Save handles on `k.h = {...}`; they arrive as `R.h` in `live`.

**Crew.** Objects: `{ who, name, job, dept, at:[x,z], up:0, face: yaw, pose, lines:[...], ... }`. `who` picks a face: varga lindqvist haddad tanaka teixeira oyelaran calloway dufour strand rao kahale bram achterberg adeyemi iqbal eriksen merrow sato. `dept`: command engineering science medical security flight crew. `pose`: 'stand' | 'talk' | 'work' (standing at a console: stand .55 m back from it) | 'sit' | 'sitwork' | 'lie'. For seats give `seat` = height of the seat top; `hands:[[x,y,z],[x,y,z]]` (left, right, in the person's own frame: +z is in front of them, +x is their left) puts hands on something (add `carry: true` to keep holding it while walking). Clothes: `jacket`, `trousers`, `colour` hexes. `gazeAt: V(world)` or `look: q => point`. `think: (q, dt, t) => {}` runs each frame for walkers: set `q.v` (m/s), `q.x`, `q.z`, `q.yaw` (they walk the way they face). People face what they work at; two people talking face each other about 1.1 m apart. Lines: short, human, specific, a little dry humour; no franchise references. Give everyone 2-4.

When someone is spoken to they let go of what they are doing, turn to face the visitor, and go back to it afterwards; people in chairs turn from the seat, the waist and the neck. Say so if someone is different: `holds: 1` (or `'L'` / `'R'`) if the thing in their hands comes round with them, together with `W.inHands(R, person, group)` for the thing itself; `keep: 1` if they cannot leave off (rowing, playing); `anchor: 'L'|'R'` if one hand has to stay on something that would fall over; `swivel: radians` for how far they can turn on their seat (a bar stool: 2.4). In a `think`, start with `if (W.attend(q, dt)) return;` so that people on their rounds stop and face whoever spoke.

**Interaction** (in `live`; positions are in the room's frame): `W.use(R, { at:[x,y,z], r:1.6, label:'Pour a coffee' or fn, verb:'Pour', act:()=>{} })`, `pos: () => point` in place of `at` for a prompt that moves, `W.seat(R, { at:[x,z], h:.47, face, label })` (face as for people), `W.say(person or {name,job,dept}, text)`, `W.menu(title, sub, [{t,s,act}])`, `W.sfx(name, volume)` with names: beep confirm deny door hiss hum pour clink whoosh beam charge launch thud hail alarm clear purr splash page switch, `W.lamp(R, { at, c:[r,g,b], k, r })` a live light (change `.k`; at most 8 are used at once, keep to 1-3), `W.fade(fn)`. Every room needs at least three good things to do, and something that moves by itself.

Everything you do should be *seen* to happen, not only heard or read (`test/seen.js` checks). The visitor has hands and can lean in (`src/hands.js`):
- Verbs like Press, Pull, Turn, Ring, Push, Knock and Polish send a hand out to the thing first. Give `tp: [x,y,z]` if the thing to touch is not exactly at `at`, `touch: 'press'|'pull'|'pat'|'knock'` to choose, or `touch: 0` for none. `W.touch(point or () => point, kind, { sec })` does it directly.
- `W.take('coffee', { from: W.toW(R, x, y, z), sec: 7 })` picks something up, looks at it or drinks it, and puts it away. The list is `ITEMS`: mugs, tea, pear, tomato, sweet, can, vial, bottle, and a `card`, `slip` or `book` with `text`. `W.sip(group)` lifts a glass that already stands in the room and puts it back.
- `W.peer(R, [x,y,z], { n: [nx,ny,nz], d: .7, f: 46 })` leans in for a closer look from `d` metres away along `n`, until the visitor walks or turns. Check the picture: people will really look.

**Work loop** (all from the project root; use your own names so parallel builders never collide):
```
node tools/bake.mjs <id> --spp 49 --vspp 192          # a few seconds; --spp 144 when you are happy
OUT=.cache/<id>.html node build.mjs --dev
node tools/shoot.mjs --page '.cache/<id>.html?debug&only=<id>,cor<deck>' --out <scratch>/<id> --sheet 2 a="__sc.view('<id>',[eye x,y,z],[target x,y,z],fov)" ...
```
`only=` loads just those rooms, so pages are ready in about a second. Then *look at the sheet* and single frames, zoom in, fix the worst thing, repeat. A stale light map (geometry changed since the bake) is reported in the console output and shows as flat light: bake again. `W.press('Space')`, `W.go(id,x,z,yaw)`, `W.tick(.016)` and `W.choose()` let you test interactions from a shot's js.

**The bar.** Someone who does this for a living should be impressed. Real thickness, bevels, seams, plinths, reveals, shadow gaps; furniture that touches the floor; nothing floating, intersecting or paper-thin; scale checked against a 1.75 m person. Give the room one memorable idea and a lived-in layer (cups, books, tools, a jacket on a hook). Light it with contrast: pools and falloff, not flat brightness. 15-80k triangles is normal, 150k the most.

**Notes.** A texture's alpha is ignored unless the shader defines `SC_ALPHA` (sprites would show as solid squares otherwise). `W.ride = { label, press(), update(dt, lookYaw, lookPitch) }` takes over the camera, as the gym rings and the flypast do; set it back to null to let go.

**Outdoor worlds** (`planet`, `holo1-3`) have `world` and `outdoors` instead of a slot and a bake: a real sun with cascaded shadows (near 22 m around the walker, far 110 m), hemisphere light, height fog. They are placed far apart in world space, drawn alone, and the space sky is off, so build your own sky dome (a big BackSide mesh with a ShaderMaterial; end its fragment shader with `SQUEEZE` from core.js and pass `uniforms: {...U}`) inside `live`-free code guarded by `NODE` from device.js, attached with `k.put(mesh)`. Kit geometry there casts shadows and gets `SC_FOG`. For your own materials use `patch(material, s => {...}, 'uniquekey')` from core.js. `W.go('planet', x, z, yaw)` moves the visitor; `W.beam(id, x, z, yaw)` does it with the transporter effect.

**Phones and first visits.** A graphics driver finishes a shader the first time it is drawn, separately for each picture format, and that can take a tenth of a second each. So anything that draws the scene again (a mirror, water, a look all round) must use the format the final picture has: `sceneTarget(w, h)` from `src/core.js`, or `samples: CFG.msaa` with half floats, and `W.around(cubeCamera, cube)` for a cube. Places whose plants or weather are only set out on arrival are drawn once while loading (the end of `boot` in `src/main.js`).

Once the ship is ready the page gives back its own copies of drawn pictures and shapes. A canvas that will be painted again later needs `texture.userData.redrawn = true`. Two surfaces at exactly the same height will flicker sooner or later: leave a couple of millimetres.

**The story** is `src/story.js`: ten steps, each with the room it happens in, what the reminder says and what the log says afterwards. It adds its own things to do to the rooms, so a room needs to know nothing about it beyond a few questions (`W.story.probe()`, `asks()`, `logs()`). To try a part of it, open the page with `?debug&hud&story=lab` (any step id, or `end`); nothing is saved in debug mode unless you add `&save`. Something carried from room to room is an item in `src/hands.js` with `body: 1`.

**Heads.** The visitor's head moves apart from the feet (`src/headroom.js`): it keeps about 19 cm from every surface at eye height, leaning away from what the body is pressed against, and stops the body only when it cannot follow. Surfaces built with the kit are noted by themselves. A part that moves and hangs or swings at head height needs `k.part(fn, { head: 1 })`; a mesh put in by hand in the holodeck needs `mesh(..., { head: 1 })`. Anything big enough to walk into still needs its own `k.solid` or `k.post`, or people will walk in behind it.

**Flying.** Samara is flown by `src/fly.js` (how she moves, the camera, starting and stopping), with `src/fly-space.js` (the ring from within, fire, cloud, dust), `src/fly-panel.js` (the instrument and the words on the picture), `src/fly-sound.js` and `src/planet-landing.js` (where she comes down). `W.flight.at` says where she is: `'bay'`, `'fly'`, `'camp'` or `'coming'` (on her way home by herself, because somebody left without her). While she is out `W.room` is not one of the rooms: test `W.flight.on` before relying on it. Distances out there are metres round the ship and 12 000 to one radius of the planet. `test/fly.js` flies the whole trip.

`k.layer(fn, { u })` keeps things apart from the rest of a room without taking them out of its light map, for something that can leave it; `u` is its own set of `roomUniforms`. With `uCar` in that set the light of the room goes with it wherever it is carried.
