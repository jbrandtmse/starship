// Where the slow freighter lies when she is alongside: to starboard of us, bow the same way as ours, and at her true place next to our hull (the bridge of the Claude stands at 0, 0, 0). See ev.js.
// The top window of her wheelhouse is in her port wall, and from there one looks straight across at our bridge.
//   HOME, HOLD, ENGINE   the frames of her three rooms in the world: x is starboard, -z is forward, floors at y = 0, and nothing is turned
//   DOORS                the ways between them: [forward room, aft room, x]. Each room builds its own half of the passage, HALF metres of it
export const HALF = .4, KITCHEN = { x0: -3.9, x1: 3.9, z0: -10.6, z1: 0, h: 2.55 }, WHEEL = { x0: -3.9, x1: 3.9, z0: -10.6, z1: -4.2, y: 2.85, h: 2.5 }, HOLDBOX = { x0: -3.6, x1: 3.6, z0: -27, z1: 0, h: 6.6 }, ENGBOX = { x0: -3.6, x1: 3.6, z0: -8, z1: 0, h: 5.6 };
export const HOME = { x: 92, y: 8, z: -30, ry: 0 }, HOLD = { x: 92, y: 8, z: HOME.z + HALF * 2 + 27, ry: 0 }, ENGINE = { x: 92, y: 8, z: HOLD.z + HALF * 2 + 8, ry: 0 };
export const DOORS = [['evhome', 'evhold', 1.6], ['evhold', 'evengine', -1.2]], DOORW = 1.0, DOORH = 2.05;
export const ROOMS = ['evhome', 'evhold', 'evengine'];
