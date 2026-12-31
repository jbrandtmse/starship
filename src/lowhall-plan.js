// Where nine thousand people have their places in the Hall of Low Harbour. Numbers only: the room, the chairs, the crowd, the two parts of the evening and the tests all ask here, so none of them can disagree. Runs in Node.
//   Frame of the room: the middle of the platform is x = 0, z = 0; the big doors are at +z. a: the angle round the Hall, 0 at the doors, x = sin a * r, z = cos a * r.
//   Rows and numbers are counted from the doors inwards, as one comes in: row 1 is the one along the wall, number 1 is the first on the left of the doors, and the galleries go on where the floor leaves off.
//   P = plan()      { n: 9000, X, Y, Z, A (the way a chair looks: to the middle, as for people), ROW, LEVEL (0 the floor, 1.. the galleries), rows: [{ row, level, r, y, from, n }] }; the place with the number no is at index no - 1
//   YOURS           the visitor's own: number 3,206, row 14 (it is printed on the ticket that Tamsin gives them, E.trip.ticket). Far side of the platform, so that one sees the doors, and everybody who comes in by them; four chairs from the next aisle, with room for those one has met on either side.
//                   It is also the chair that is left over in the end, whether they have sat on it or not: 9,000 chairs, 8,999 people, and a guest who goes home. The town gives it to Emrys, for the top window
//   AISLES          the ways between the wedges: [angle, how wide]. The first one leads from the doors to the platform
export const YOURS = { no: 3206, row: 14 }, TOTAL = 9000;
/* Nan's own chair, from the front row: it is the one that stands on the platform. There are nine thousand, and not one more */ export const NANS = 4446;
export const PITCH = .86 /* from row to row */, SPACE = .5325 /* from chair to chair */, ROW1 = 27.7 /* the first row, along the wall. These three decide where every number falls: 3,206 has to stay in row 14 (test/lo-hall.js, and the line below) */, ROWS = 25, STAGE = { r: 3.4, h: .96, steps: [[4.5, .32], [3.95, .64], [3.4, .96]] /* three round steps: from the fourteenth row one sees whoever sits up there between two heads, and from no lower */ }, ARRIVE = [0, 27.9] /* inside the doors, where there is no gallery overhead: who is put down under one lands on it */;
/* whoever stands or sits between number 3,206 and the platform: they are not tall, and have left their large hats at home */ export const SIGHT = i => { const P = plan(), a = YOURS.no - 1, x = P.X[a], z = P.Z[a], l = Math.hypot(x, z), d = -(P.X[i] - x) * x / l - (P.Z[i] - z) * z / l, s = Math.abs((P.X[i] - x) * z / l - (P.Z[i] - z) * x / l); return P.LEVEL[i] === 0 && d > .3 && d < l && s < .62; };
export const AISLES = [[0, 2.6], ...[1, 2, 3, 4, 5, 6, 7].map(i => [i * Math.PI / 4, 1.4])];
export const GALLERY = { r0: 28.9, pitch: .84, rows: 5, y: [4.6, 8.8, 13.0], rise: .30, back: .10 /* the first row of each stands so much further from the front than its number says: that is where the knees go */ };
/* and whoever sits in it keeps their feet under the chair, and one leg beside the other (lo-crowd.js, tight) */ export const TIGHT = i => { const P = plan(); return P.LEVEL[i] > 0 && (P.ROW[i] - ROWS - 1) % GALLERY.rows === 0; };
/* two small doors in the wall, on every floor: the stair up to the galleries. The angle of each */ export const STAIRS = [Math.PI * .5 + .12, Math.PI * 1.5 - .12];
const TAU = Math.PI * 2;
let made = null;
export function plan() {
  if (made) return made; const P = { n: TOTAL, X: new Float32Array(TOTAL), Y: new Float32Array(TOTAL), Z: new Float32Array(TOTAL), A: new Float32Array(TOTAL), ROW: new Uint8Array(TOTAL), LEVEL: new Uint8Array(TOTAL), rows: [] }; let i = 0;
  const lay = (row, level, r, y, b = 0) => { const from = i; for (let w = 0; w < AISLES.length && i < TOTAL; w++) { const [a0, w0] = AISLES[w], [a1, w1] = AISLES[(w + 1) % AISLES.length], s = a0 + w0 / 2 / r, e = (w === AISLES.length - 1 ? TAU : a1) - w1 / 2 / r, m = Math.max(1, Math.floor((e - s) * r / SPACE)), st = (e - s) / m; for (let j = 0; j < m && i < TOTAL; j++, i++) { const a = s + (j + .5) * st; P.X[i] = Math.sin(a) * (r + b); P.Z[i] = Math.cos(a) * (r + b); P.Y[i] = y; P.A[i] = a + Math.PI; P.ROW[i] = row; P.LEVEL[i] = level; } } P.rows.push({ row, level, r: r + b, y, from, n: i - from }); };
  for (let k = 0; k < ROWS; k++) lay(k + 1, 0, ROW1 - k * PITCH, 0); let row = ROWS; GALLERY.y.forEach((y, g) => { for (let k = 0; k < GALLERY.rows && i < TOTAL; k++) lay(++row, g + 1, GALLERY.r0 + k * GALLERY.pitch, y + k * GALLERY.rise, k ? 0 : GALLERY.back); }); P.laid = i;
  const v = YOURS.no - 1; if (i !== TOTAL || P.ROW[v] !== YOURS.row || P.LEVEL[v]) throw new Error('lowhall-plan: number ' + YOURS.no + ' stands in row ' + P.ROW[v] + ', and the ticket says ' + YOURS.row);
  return made = P;
}
