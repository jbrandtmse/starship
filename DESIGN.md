# USS Claude: design notes

A walk-through of an original exploration starship. It does the jobs a big science-fiction flagship does
(bridge, sickbay, forward lounge, a room that can be anywhere, transporter...) with its own hull, interiors, uniforms, markings,
console graphics, crew and sounds. Nothing here copies an existing ship, set, badge, uniform or character.

## The ship

- **USS Claude, EXV-12.** Exploration vessel, 452 m long, about 430 crew, in orbit over *Marrow's Rest*, an ocean world with a pale ring.
- **Hull:** one long willow-leaf body, no saucer, no neck, no nacelles. The bow splits into two tines (a tuning fork) with the
  forward lounge glazed into the root of the cleft. The bridge is a glass brow on the dorsal ridge.
- **Drive:** the *Corona*, a flower of twelve swept petals at the stern, glowing coral and amber along their inner faces.
- **Finish:** bone-white ceramic tiles, warm grey service bands, one terracotta stripe down the spine, brass edges. Running lights amber/teal.

## Interior language

- Ceramic ribs, fluted panels, walnut-toned composite, terracotta upholstery, aged brass, charcoal terrazzo and wool carpet. Deep teal as the cool accent.
- The motif is a **twelve-ray sunburst**: bridge ceiling, crew pin, door medallions, drive.
- Light comes from things you can see: cove seams, ray slots, glowing wainscots, lamps. Warm 3200-4000 K in living spaces, neutral in work spaces, cool in science.
- Console graphics ("Meridian"): near-black glass, hairline radial plots, dot matrices, tick rulers, small caps. Ivory ink with coral, amber and teal.
  No pastel blocks with rounded elbows.
- Uniform: stone-grey jacket, asymmetric placket, standing collar, coloured collar + cuff + placket piping, sunburst pin.
  Command terracotta, engineering ochre, science teal, medical sage on white, security plum, flight slate blue.

## Compartments

| Deck | Rooms |
| --- | --- |
| 1 Command | Bridge, Captain's Study, Observation Room (conference) |
| 2 Residence | Captain's Quarters, officer's cabin, shared crew cabin, the visitor's own cabin, gymnasium |
| 3 Science | Sickbay, Science Lab, Star Chart (cartography dome), Conservatory (arboretum) |
| 4 Commons | The Long View (forward lounge), Elsewhere (the room that can be anywhere), Transporter Room, galley hatch |
| 5 Security | Brig, Torpedo Bay, Computer Core, crawlway |
| 6 Engineering | Main Engineering, Shuttle Bay, Cargo Bay |
| - | Planet surface: survey camp by the lake, with a recall beacon |

Corridors and lifts join every deck. A map jumps anywhere.

## Rendering

- three.js 0.170, one self-contained HTML file, same build as the sibling projects.
- Architecture: light maps path-traced offline (`tools/bake`), one per room. Props and people: probe volume from the same bake.
- Reflections: box-projected probe per room, planar mirror for polished floors. AO, bloom, filmic tone map.
- Sky: planet, ring, atmosphere, stars and drive glow are one shader evaluated by view direction, so every window agrees.

## Conventions

- Metres. x = starboard, y = up, -z = forward. Decks 5 m apart.
- People: MakeHuman CC0 meshes, retargeted CMU motion, procedural layers on top (`tools/people`).
