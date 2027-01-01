// Where the cat may be found: chosen from what tools/perch.mjs lists, and looked at. at: where she lies, in the room's own frame. yaw: which way she faces (0: towards the door, like people). up: where on the floor she jumps from.
// A room can bring its own as 'perches' on its module; those are used too. floor: 1 for a place on the ground. unless: steps of the story at which somebody else needs it.
export const PLACES = {
  bridge: [{ at: [0, .12, -8.44], yaw: 2.9, pose: 'loaf', up: [1.45, -.54, -8.3] /* the captain's chair */ }, { at: [0, .33, -6.05], yaw: .25, pose: 'loaf', up: [-.13, -.54, -5.3] /* on the plotting table, under the planet */ }],
  study: [{ at: [.58, .78, -5.26], yaw: .5, pose: 'loaf', up: [.71, 0, -5.62] }, { at: [1.98, .46, -1.67], yaw: -1.2, pose: 'curl', up: [1.7, 0, -1.95] }],
  observation: [{ at: [.55, .75, -4.42], yaw: .2, pose: 'loaf', up: [.95, 0, -4.43] }, { at: [-.42, .47, -8.7], yaw: 2.6, pose: 'sit', up: [-.42, 0, -8.36] }],
  side: [{ at: [-2.425, .128, -1.02], yaw: 1.57, pose: 'curl', up: [-1.95, 0, -1.02] /* there is one pigeon-hole that is not for visitors */ }, { at: [2.37, .515, -1.94], yaw: -1.5, pose: 'loaf', up: [1.85, 0, -1.94] }],
  captain: [{ at: [2.78, .58, -5.47], yaw: -.6, pose: 'curl', up: [2.78, 0, -4.8] }, { at: [4.05, .92, -.60], yaw: -2.4, pose: 'sit', up: [3.8, 0, -.85] }, { at: [-2.83, .45, -3.67], yaw: 1.2, pose: 'side', up: [-2.65, 0, -3.3] }],
  cabin: [{ at: [.96, .68, -5.40], yaw: -.5, pose: 'loaf', up: [.96, 0, -4.38] }],
  bunks: [{ at: [-.04, .49, -5.72], yaw: .15, pose: 'sit', up: [-.04, 0, -5.36] }],
  gym: [{ at: [-4.0, .24, -7.8], yaw: 1.3, pose: 'side', up: [-3.6, 0, -7.7] }],
  lab: [{ at: [-2.35, .91, -.62], yaw: 3.0, pose: 'sit', up: [-2.2, 0, -1.0] }, { at: [-.16, .93, -4.62], yaw: .2, pose: 'loaf', up: [-.16, 0, -3.85], unless: ['crate', 'lab'] /* the stone goes there */ }],
  sickbay: [{ at: [4.93, .68, -5.32], yaw: -1.0, pose: 'curl', up: [4.93, 0, -4.8] }, { at: [2.93, .75, -1.32], yaw: -2.8, pose: 'sit', up: [2.93, 0, -.95] }],
  conservatory: [{ at: [-1.92, .48, -11.1], yaw: 1.0, pose: 'loaf', up: [-1.75, 0, -10.7] }],
  lounge: [{ at: [-7.03, 1.08, -3.70], yaw: 1.7, pose: 'loaf', up: [-6.6, 0, -3.6] }, { at: [-3.42, -.43, -6.63], yaw: .6, pose: 'curl', up: [-3.1, -.9, -6.95] }],
  transporter: [{ at: [4.07, .51, -3.92], yaw: -1.3, pose: 'loaf', up: [3.75, 0, -4.2] }, { at: [0, .30, -6.0], yaw: 0, pose: 'sit', up: [0, 0, -3.5] }],
  core: [{ at: [.58, .61, -4.25], yaw: .2, pose: 'loaf', up: [.62, 0, -3.5] }],
  brig: [{ at: [-3.08, .51, -.38], yaw: 3.0, pose: 'loaf', up: [-2.95, 0, -.75] }],
  airlock: [{ at: [-3.66, .55, -2.0], yaw: 1.4, pose: 'loaf', up: [-3.25, 0, -1.9] }],
  cargo: [{ at: [-4.72, 1.10, -2.03], yaw: .3, pose: 'loaf', up: [-4.72, 0, -1.6] }, { at: [-3.60, .82, -11.43], yaw: .5, pose: 'sit', up: [-3.3, 0, -10.7], unless: ['ask', 'crate'] /* on the crate that knocks */ }],
  engineering: [{ at: [2.3, 0, -3.6], yaw: 2.9, pose: 'side', floor: 1 }],
  shuttlebay: [{ at: [9.38, .51, -1.02], yaw: 3.0, pose: 'loaf', up: [9.38, 0, -1.5] }],
};
export const STEP = { holo3: { at: [-2.36, 0, -12.95], yaw: Math.PI / 2 + .1, pose: 'sit', floor: 1 } }; // in the night market, on the pavement under one of the posters: for whoever has met her
