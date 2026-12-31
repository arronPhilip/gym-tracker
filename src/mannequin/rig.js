// The joints of the hand and the foot, in centimetres. scripts/bake-limbs.mjs carves the shapes around them and limbs.js bends the shapes at them.
// Hand: x to the back of the hand, y to the fingertips and z to the thumb, from the wrist. Foot: x to the toes, y up and z to the little toe, from the ankle.
const rad = (degrees) => degrees * Math.PI / 180
/** A finger as it was carved: where its knuckle is, how far it points to the thumb side, the lengths of its three bones and how thick it is there. */
const FINGERS = [
  { root: [0.3, 8.6, 2.85], fan: 5, long: [4.3, 2.6, 2.1], thick: [0.98, 0.9, 0.78] },
  { root: [0.5, 8.9, 0.75], fan: 0.5, long: [4.8, 3, 2.2], thick: [0.98, 0.9, 0.78] },
  { root: [0.35, 8.4, -1.3], fan: -4.5, long: [4.4, 2.8, 2.2], thick: [0.92, 0.85, 0.74] },
  { root: [0, 7.6, -3.1], fan: -10, long: [3.5, 2, 1.9], thick: [0.82, 0.74, 0.65] },
]
export const CARVED = [22, 34, 20] // how far every finger is bent in the carving, at each of its joints
/** The way a finger points when it is bent by some degrees and fanned out by some more. */
export const pointing = (bent, fan) => [-Math.sin(rad(bent)), Math.cos(rad(bent)) * Math.cos(rad(fan)), Math.cos(rad(bent)) * Math.sin(rad(fan))]
const reach = (from, way, far) => from.map((value, i) => value + way[i] * far)
/** The joints of a finger from its knuckle to its tip. */
export function chain({ root, fan, long }, bends, fanned = fan) { const joints = [root]; let bent = 0; long.forEach((far, i) => { bent += bends[i]; joints.push(reach(joints[i], pointing(bent, fanned), far)) }); return joints }
export const THUMB = { joints: [[-0.5, 1.9, 2.1], [-1.7, 5.5, 4.5], [-2.6, 8.6, 5.5], [-3.5, 11.1, 5.7]], thick: [1.25, 1.1, 1] }
export const HAND = [...FINGERS.map((finger) => ({ ...finger, joints: chain(finger, CARVED) })), THUMB]

export const TOES = [
  { joints: [[11.8, -6.25, -2.9], [15, -6.35, -2.85], [17.7, -6.75, -2.5]], thick: [1.6, 1.35, 1.1] },
  { joints: [[12.5, -6.35, -0.85], [15.7, -6.1, -0.6], [17.8, -7.1, -0.5]], thick: [0.98, 0.84, 0.76] },
  { joints: [[11.9, -6.4, 0.95], [14.8, -6.2, 1.25], [16.8, -7.15, 1.3]], thick: [0.95, 0.82, 0.74] },
  { joints: [[10.6, -6.5, 2.6], [13.4, -6.35, 2.95], [15.3, -7.2, 2.95]], thick: [0.92, 0.8, 0.72] },
  { joints: [[8.9, -6.6, 4], [11.7, -6.6, 4.4], [13.4, -7.25, 4.15]], thick: [0.95, 0.8, 0.7] },
]
