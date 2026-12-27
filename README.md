# USS Claude

A 3D starship you can walk around in your browser. She is an exploration vessel in orbit over an ocean world, and her crew are on duty.

The ship is an original design: her hull, rooms, uniforms, markings, console graphics, crew, music and sounds were all made for her.

## Run it

**[Come aboard in your browser](https://jbrandtmse.github.io/starship/)**. The page is about 19 MB, and the first visit takes longest, while the graphics are being prepared; after that it opens much faster.

Or download [`uss-claude.html`](uss-claude.html) and open it. It is one self-contained file: nothing to install, and it works offline. It has been tested in Chrome on a Mac and on Android, and in Safari on simulated iPhones, but not yet on a real iPhone or iPad, or in Firefox.

| Key | Action |
| --- | --- |
| Arrow keys | Walk and turn |
| W A S D | Walk and sidestep |
| Shift | Walk faster |
| Space | Talk, sit, use whatever you're facing |
| Drag | Look around |
| M | Ship map: jump to any compartment |
| B | On the planet: beam back up |
| Esc | Stand up, or close a menu |
| H | Help |

On a phone or tablet, the arrow buttons walk and turn, dragging looks around, and the round button does what Space does.

If it runs slowly, add `?q=med` or `?q=low` to the end of the address (`uss-claude.html?q=low`). `?q=tiny` is lighter still.

## Aboard

| Deck | Compartments |
| --- | --- |
| 1 Command | Bridge, Captain's Study, Observation Room |
| 2 Residence | Captain's Quarters, Officer's Cabin, Crew Cabin, Gymnasium |
| 3 Science | Science Laboratory, Sickbay, Conservatory, Star Chart |
| 4 Commons | Transporter Room, The Long View (forward lounge), Elsewhere (the room that can be anywhere) |
| 5 Security | Torpedo Bay, Computer Core, Brig, Service Crawlway, Airlock |
| 6 Engineering | Cargo Bay, Main Engineering, Shuttle Bay |

The lift is halfway along every corridor. Elsewhere, on deck 4, runs three programmes: an old forest after rain, a cove at dusk, and a night market in the rain. The transporter on deck 4 goes to the survey camp on Marrow's Rest; the beacon there (or the B key) brings you back.

## Build it

```
npm install
node build.mjs                 # writes uss-claude.html
node tools/bake.mjs            # re-lights every room (needs clang++ and cwebp); name rooms to do just those
```

- `src/` is the ship. `ROOMS.md` explains how a compartment is made, and `DESIGN.md` how she should look.
- `tools/bake` is a small path tracer that lights the rooms. `tools/people` turns the source meshes and motion capture into the crew.
- `tools/shoot.mjs` takes screenshots from headless Chrome; `test/` has scripts to run through it.

After changing a room's shape, light it again: `node tools/bake.mjs <room> --spp 484 --vspp 768` is the quality used for the finished ship, about a minute a room. The page warns in the console about any room whose light is out of date.

To run a test on the built page:

```
node tools/shoot.mjs --timeout 90 --page 'uss-claude.html?debug' --out .cache/x _w="$(cat test/walk.js)"
```

`face.js` checks that everyone turns to you when you talk to them, `seen.js` that everything you can do changes something you can see, `edges.js` (open the page with `&keep` as well) looks for drops without a rail, and `walls.js` (also with `&keep`) pushes you against everything there is and checks that you never see through it.

`uses.js`, `doors.js` and `walls.js` are the slow ones. Do part of the job with `_o='window.ONLY=["lounge","brig"]; return 1'` (rooms, for `uses.js`) or `_o='window.PART=[0,3]; return 1'` (a third of the doors, for `doors.js`) before the test, and give each part its own browser with `SHOOT_PORT=9334` and so on. `node tools/shoot.mjs --quit` closes the browser.

Built with [three.js](https://threejs.org). See [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) for the crew meshes, motion capture and planet textures.
