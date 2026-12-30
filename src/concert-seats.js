// Where everybody is at the crew's own concert: numbers only, no pictures. In the Small Theatre's own measure (theatre-plan.js), which has the podium at PODIUM and the house behind it, towards +z.
// Nobody is hidden behind anybody: whoever stands is behind somebody who sits, or at the end of a row; and there is a lane between the first row and the second, past the footlights and round behind the drum, that has to stay clear, because Mr. Tanabe has never played standing still.
import { PODIUM, APRON, TIER, STAGE } from './theatre-plan.js';
const D = Math.PI / 180, T1 = TIER[0].y, T2 = TIER[1].y, T3 = TIER[2].y;
/* a: degrees to the right of straight ahead, r: metres from the podium. turn: how far they are turned from looking at whoever conducts */
const S = (a, r, y, o = {}) => { const x = Math.sin(a * D) * r, z = PODIUM.z - Math.cos(a * D) * r; return { x, z, y, a, r, ry: Math.atan2(-x, PODIUM.z - z) + (o.turn || 0), pose: 'sit', seat: .455, chair: 1, ...o }; };
export const PLACES = {
  petrova: S(-13.5, 3.17, T1, { turn: .30, stand: [-.37, .50, .45] }), varga: S(3.5, 3.12, T1, { stand: 0 }), sato: S(20, 3.16, T1), etim: S(32.5, 3.22, T1, { chair: 0, seat: .36, crate: 1 }), malik: S(-28.5, 3.17, T1, { stand: [-.40, .44, .5] }),
  tanaka: S(-36, 2.06, APRON.y, { lean: .06 }), achterberg: S(-63, 2.42, APRON.y), merrow: S(34.5, 2.0, APRON.y), teixeira: S(55, 2.14, APRON.y),
  dufour: S(-26, 4.30, T2, { pose: 'stand', chair: 0 }), kahale: S(-8.5, 4.16, T2, { pose: 'stand', chair: 0 }), silva: S(9.5, 4.22, T2), boateng: S(29.5, 4.46, T2, { pose: 'stand', chair: 0 }), /* well out: the only way up to the drum goes past here, and somebody has to be carried up it */
  hagen: S(3.5, 5.32, T3, { turn: .12 }), sorokina: S(77, 2.62, APRON.y, { chair: 0, seat: .49, bench: 1, turn: 0 }), tanabe: { x: -1.2, z: -17.72, y: STAGE, ry: .17, pose: 'stand', walks: 1 } /* till it begins he waits behind the drum: anywhere else on his way round he is in somebody's */ };
/* the way round: past the footlights, up on to the boards beside the great frame, behind everybody, and down again on the other side. [x, z] */
export const ROUND = [[2.30, -13.02], [1.2, -13.05], [0, -13.03], [-1.2, -13.05], [-2.30, -13.02], [-2.86, -13.28], [-2.95, -14.1], [-3.02, -15.0], [-2.86, -16.2], [-2.30, -17.25], [-1.2, -17.75], [0, -17.9], [1.2, -17.75], [2.30, -17.25], [2.86, -16.2], [2.98, -15.0], [2.95, -14.1], [2.86, -13.28]];

