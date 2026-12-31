// Where things are in Low Harbour (LOW is the frame of the whole place in the world; rooms/low.js). x < 0 is the town, which climbs; x > 0 the lake; north is -z. y = 0 is the top of the quay.
//   BERTH    where the frame of her kitchen stands (in the frame of LOW) when the Eventually lies at the quay, port side to it, bow to the north: her side door opens on to the quay. Nothing of her is turned
//   SHIFT    from where her three rooms are built (ev-place.js, HOME) to there: what they are carried by
//   HALL     the frame of the inside of the Hall in the world; STAIR its foot and its head, and DOORS where its doors are, in the frame of LOW
import { HOME } from './ev-place.js';
export const LOW = { x: 18000, y: 0, z: 0, ry: 0 }, WATER = -1.7, QUAY = { x0: -9, x1: 0, z0: -46, z1: 46 } /* its edge towards the lake is at x = 0 */;
export const BERTH = { x: 5.0, y: 0, z: 6.0 }, SHIFT = { x: LOW.x + BERTH.x - HOME.x, y: LOW.y + BERTH.y - HOME.y, z: LOW.z + BERTH.z - HOME.z };
export const DOOR = { z0: -9.72, z1: -8.72, x: -3.9 } /* her side door, in the kitchen's own frame */, PLANK = { x0: 0, x1: BERTH.x + DOOR.x, z: BERTH.z + (DOOR.z0 + DOOR.z1) / 2 };
export const STAIR = { foot: [-9, 0, -4], head: [-62, 19, -4], w: 9 }, DOORS = { x: -70, y: 19, z: -4, w: 5.2 };
export const HALL = { x: 18000, y: 0, z: 4000, ry: 0 }, HALLBOX = { r: 34, h: 30 } /* round. Eight metres higher than was planned: there are three galleries, and somebody in a hat in the uppermost */;
export const ABROAD = ['low', 'lowhall'];
