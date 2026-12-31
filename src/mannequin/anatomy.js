// The mannequin's muscles. Pure maths with no drawing, so every muscle can be tested in every exercise.
// A muscle runs between attachment points that are fixed to bones, so it stretches, shortens and wraps as the joints move.
import { solve } from './poses.js'

// Attachment points are [part, forward, along, out] in metres. Forward is the front of the part and out is away from the body's middle.
// pelvis and chest: `along` goes up the spine, from the hips and from the waist. thigh, shin, arm and forearm: `along` goes down the limb from its upper joint.
// shoulder and hipJoint sit on the joint and turn half as far as the limb, which carries a muscle around it.
// A strap has two edges, `a` and `b`, and `arch` lifts its middle [forward, out] over what lies beneath. A spindle has one `path` and a `width`.
const strap = (muscle, a, b, thick, more) => ({ muscle, a, b, thick, ...more })
const spindle = (muscle, path, width, thick, more) => ({ muscle, path, width, thick, ...more })
export const MUSCLES = [
  // Chest
  strap('upper chest', [['chest', 0.046, 0.322, 0.11], ['chest', 0.07, 0.305, 0.145], ['arm', 0.036, 0.07, 0.01]], [['chest', 0.074, 0.292, -0.004], ['chest', 0.102, 0.262, 0.09], ['arm', 0.036, 0.095, 0.006]], 0.018, { ends: 0.45 }),
  strap('chest', [['chest', 0.082, 0.275, -0.002], ['chest', 0.1, 0.262, 0.075], ['chest', 0.092, 0.262, 0.138], ['arm', 0.032, 0.08, -0.002]], [['chest', 0.09, 0.172, 0.002], ['chest', 0.098, 0.158, 0.09], ['chest', 0.082, 0.188, 0.142], ['arm', 0.026, 0.115, -0.006]], 0.021, { ends: 0.5, peak: 0.46 }),
  ...[0, 1, 2, 3].map((n) => spindle('obliques', [['chest', 0.066 - n * 0.006, 0.142 - n * 0.033, 0.112 - n * 0.002], ['chest', 0.028 - n * 0.006, 0.158 - n * 0.033, 0.134 - n * 0.003], ['chest', -0.03, 0.19 - n * 0.03, 0.134 - n * 0.003]], 0.017, 0.011)),
  // Shoulder
  strap('front shoulders', [['chest', 0.046, 0.322, 0.1], ['shoulder', 0.066, 0.004, -0.012], ['arm', 0.024, 0.15, 0.014]], [['chest', 0.024, 0.342, 0.17], ['shoulder', 0.044, 0.024, 0.044], ['arm', 0.012, 0.155, 0.03]], 0.027, { ends: 0.4, peak: 0.45 }),
  strap('side shoulders', [['chest', 0.026, 0.343, 0.166], ['shoulder', 0.04, 0.018, 0.05], ['arm', 0.014, 0.158, 0.03]], [['chest', -0.03, 0.343, 0.17], ['shoulder', -0.034, 0.018, 0.05], ['arm', -0.008, 0.158, 0.03]], 0.03, { ends: 0.4, peak: 0.45 }),
  strap('rear shoulders', [['chest', -0.03, 0.342, 0.172], ['shoulder', -0.036, 0.022, 0.044], ['arm', -0.006, 0.155, 0.03]], [['chest', -0.088, 0.3, 0.09], ['shoulder', -0.064, -0.012, -0.004], ['arm', -0.022, 0.145, 0.016]], 0.026, { ends: 0.45 }),
  // Back
  strap('upper traps', [['chest', -0.022, 0.44, 0.018], ['chest', -0.012, 0.382, 0.066], ['chest', 0.022, 0.346, 0.158]], [['chest', -0.058, 0.4, 0.004], ['chest', -0.07, 0.345, 0.07], ['chest', -0.036, 0.342, 0.172]], 0.027, { ends: 0.5 }),
  strap('mid back', [['chest', -0.066, 0.388, -0.012], ['chest', -0.086, 0.352, 0.08], ['chest', -0.04, 0.336, 0.164]], [['chest', -0.1, 0.245, -0.012], ['chest', -0.108, 0.268, 0.06], ['chest', -0.082, 0.31, 0.12]], 0.018, { ends: 0.6, arch: [-0.008, 0] }),
  strap('mid back', [['chest', -0.1, 0.272, -0.012], ['chest', -0.11, 0.288, 0.05], ['chest', -0.092, 0.306, 0.1]], [['chest', -0.096, 0.05, -0.004], ['chest', -0.108, 0.165, 0.034], ['chest', -0.1, 0.28, 0.08]], 0.017, { ends: 0.6, arch: [-0.012, 0] }),
  strap('mid back', [['chest', -0.098, 0.285, 0.055], ['chest', -0.098, 0.285, 0.12], ['arm', -0.022, 0.02, 0.012]], [['chest', -0.098, 0.18, 0.08], ['chest', -0.088, 0.21, 0.138], ['arm', -0.02, 0.07, -0.004]], 0.02, { ends: 0.4, arch: [-0.006, 0] }),
  strap('lats', [['chest', -0.098, 0.17, 0.02], ['chest', -0.106, 0.19, 0.09], ['chest', -0.062, 0.225, 0.145], ['arm', -0.004, 0.07, -0.022]], [['pelvis', -0.082, 0.085, 0.05], ['chest', -0.05, 0.05, 0.118], ['chest', -0.016, 0.17, 0.144], ['arm', 0.002, 0.095, -0.02]], 0.022, { ends: 0.4, peak: 0.6, arch: [-0.012, 0.006] }),
  strap('lower back', [['chest', -0.094, 0.19, 0.01], ['chest', -0.088, 0.03, 0.009], ['pelvis', -0.094, 0.09, 0.008], ['pelvis', -0.098, 0.01, 0.01]], [['chest', -0.092, 0.19, 0.055], ['chest', -0.08, 0.03, 0.062], ['pelvis', -0.082, 0.1, 0.052], ['pelvis', -0.092, 0.03, 0.018]], 0.022, { ends: 0.4 }),
  // Middle
  strap('abs', [['chest', 0.092, 0.165, 0.005], ['chest', 0.098, 0.02, 0.004], ['pelvis', 0.098, 0.1, 0.004], ['pelvis', 0.082, -0.055, 0.006]], [['chest', 0.086, 0.15, 0.07], ['chest', 0.086, 0.02, 0.06], ['pelvis', 0.086, 0.1, 0.055], ['pelvis', 0.078, -0.05, 0.022]], 0.017, { ends: 0.55, cuts: [0.2, 0.38, 0.56] }),
  strap('obliques', [['chest', 0.084, 0.13, 0.074], ['chest', 0.082, 0.01, 0.066], ['pelvis', 0.08, 0.09, 0.066], ['pelvis', 0.068, 0.02, 0.09]], [['chest', -0.03, 0.09, 0.126], ['chest', -0.02, 0, 0.114], ['pelvis', -0.018, 0.12, 0.12], ['pelvis', -0.01, 0.075, 0.136]], 0.02, { ends: 0.5, arch: [0.004, 0.012] }),
  // Neck
  spindle('neck', [['chest', 0.045, 0.325, 0.014], ['chest', 0.03, 0.4, 0.04], ['chest', -0.008, 0.475, 0.056]], 0.015, 0.014),
  // Hips
  strap('glutes', [['pelvis', -0.05, 0.1, 0.075], ['hipJoint', -0.075, 0.03, 0.045], ['thigh', -0.012, 0.1, 0.058]], [['pelvis', -0.078, -0.055, 0.012], ['hipJoint', -0.092, -0.085, -0.068], ['thigh', -0.03, 0.17, 0.034]], 0.048, { ends: 0.4, peak: 0.42, arch: [-0.012, 0.004] }),
  strap('side hips', [['pelvis', 0.045, 0.085, 0.118], ['pelvis', 0.022, 0.035, 0.15], ['thigh', 0.012, 0.045, 0.07]], [['pelvis', -0.055, 0.105, 0.08], ['pelvis', -0.04, 0.04, 0.14], ['thigh', -0.02, 0.05, 0.07]], 0.024, { ends: 0.35 }),
  spindle('front hips', [['pelvis', 0.055, 0.07, 0.122], ['hipJoint', 0.055, 0.01, 0.05], ['thigh', 0.03, 0.17, 0.066]], 0.021, 0.016),
  spindle('front hips', [['pelvis', 0.06, 0.03, 0.075], ['hipJoint', 0.062, -0.02, -0.012], ['thigh', 0.024, 0.13, -0.034]], 0.024, 0.018),
  // Thigh
  spindle('quads', [['pelvis', 0.052, 0.03, 0.105], ['thigh', 0.078, 0.14, 0.012], ['thigh', 0.074, 0.27, 0.008], ['thigh', 0.05, 0.39, 0.002], ['shin', 0.046, 0.045, 0]], 0.036, 0.026, { peak: 0.42, ends: 0.32 }),
  strap('quads', [['thigh', 0.045, 0.06, 0.045], ['thigh', 0.064, 0.22, 0.036], ['thigh', 0.052, 0.38, 0.022], ['shin', 0.04, 0.01, 0.016]], [['thigh', -0.018, 0.05, 0.062], ['thigh', -0.012, 0.22, 0.066], ['thigh', 0.01, 0.36, 0.05], ['shin', 0.03, 0.005, 0.03]], 0.03, { ends: 0.3, peak: 0.45 }),
  strap('quads', [['thigh', 0.045, 0.15, -0.014], ['thigh', 0.066, 0.3, -0.02], ['thigh', 0.056, 0.4, -0.018], ['shin', 0.04, 0.012, -0.014]], [['thigh', 0.012, 0.14, -0.045], ['thigh', 0.018, 0.3, -0.058], ['thigh', 0.024, 0.405, -0.052], ['shin', 0.03, 0.01, -0.028]], 0.03, { ends: 0.25, peak: 0.66 }),
  strap('inner thighs', [['pelvis', 0.045, -0.055, 0.035], ['thigh', 0.038, 0.14, -0.05], ['thigh', 0.008, 0.33, -0.042]], [['pelvis', -0.055, -0.07, 0.035], ['thigh', -0.034, 0.14, -0.062], ['thigh', -0.012, 0.36, -0.04]], 0.03, { ends: 0.35, peak: 0.4 }),
  spindle('inner thighs', [['pelvis', 0.055, 0.065, 0.12], ['thigh', 0.086, 0.12, 0.0], ['thigh', 0.045, 0.27, -0.062], ['thigh', -0.004, 0.4, -0.055], ['shin', 0.02, 0.055, -0.034]], 0.012, 0.009, { ends: 0.6 }),
  spindle('hamstrings', [['pelvis', -0.06, -0.07, 0.075], ['thigh', -0.07, 0.17, 0.026], ['thigh', -0.058, 0.32, 0.034], ['thigh', -0.034, 0.425, 0.042], ['shin', -0.008, 0.035, 0.04]], 0.033, 0.03, { peak: 0.5, ends: 0.26 }),
  spindle('hamstrings', [['pelvis', -0.062, -0.07, 0.062], ['thigh', -0.072, 0.17, -0.022], ['thigh', -0.056, 0.32, -0.028], ['thigh', -0.034, 0.425, -0.038], ['shin', 0.004, 0.05, -0.036]], 0.032, 0.029, { peak: 0.46, ends: 0.24 }),
  // Lower leg
  spindle('calves', [['thigh', -0.036, 0.395, -0.02], ['shin', -0.052, 0.045, -0.026], ['shin', -0.06, 0.13, -0.027], ['shin', -0.044, 0.23, -0.014], ['shin', -0.044, 0.41, 0]], 0.029, 0.026, { peak: 0.38, ends: 0.22 }),
  spindle('calves', [['thigh', -0.036, 0.395, 0.02], ['shin', -0.05, 0.045, 0.024], ['shin', -0.056, 0.12, 0.026], ['shin', -0.044, 0.21, 0.014], ['shin', -0.044, 0.41, 0]], 0.027, 0.024, { peak: 0.36, ends: 0.22 }),
  strap('calves', [['shin', -0.016, 0.06, 0.045], ['shin', -0.024, 0.21, 0.04], ['shin', -0.036, 0.33, 0.014], ['shin', -0.046, 0.42, 0.007]], [['shin', -0.016, 0.06, -0.044], ['shin', -0.024, 0.21, -0.04], ['shin', -0.036, 0.33, -0.014], ['shin', -0.046, 0.42, -0.007]], 0.028, { ends: 0.35 }),
  spindle('shins', [['shin', 0.028, 0.04, 0.022], ['shin', 0.036, 0.14, 0.02], ['shin', 0.028, 0.27, 0.01], ['shin', 0.03, 0.4, -0.008]], 0.021, 0.019, { peak: 0.35, ends: 0.25 }),
  spindle('shins', [['shin', 0.004, 0.03, 0.044], ['shin', 0.006, 0.15, 0.044], ['shin', -0.004, 0.28, 0.034], ['shin', -0.014, 0.41, 0.03]], 0.018, 0.014, { peak: 0.38, ends: 0.3 }),
  // Upper arm
  spindle('biceps', [['chest', 0.05, 0.305, 0.178], ['arm', 0.034, 0.09, 0.006], ['arm', 0.042, 0.17, 0.012], ['arm', 0.028, 0.255, 0.006], ['forearm', 0.012, 0.045, 0.004]], 0.02, 0.025, { peak: 0.55, ends: 0.25 }),
  spindle('biceps', [['chest', 0.055, 0.285, 0.155], ['arm', 0.034, 0.09, -0.016], ['arm', 0.041, 0.17, -0.013], ['arm', 0.028, 0.255, -0.004], ['forearm', 0.012, 0.05, -0.004]], 0.02, 0.024, { peak: 0.55, ends: 0.25 }),
  strap('biceps', [['arm', 0.012, 0.13, 0.03], ['arm', 0.018, 0.21, 0.033], ['forearm', 0.012, 0.03, 0.01]], [['arm', 0.012, 0.13, -0.028], ['arm', 0.018, 0.21, -0.03], ['forearm', 0.012, 0.03, -0.008]], 0.02, { ends: 0.35 }),
  spindle('triceps', [['chest', -0.045, 0.262, 0.165], ['arm', -0.042, 0.1, -0.014], ['arm', -0.042, 0.16, -0.015], ['arm', -0.03, 0.24, -0.006], ['forearm', -0.026, -0.004, 0]], 0.024, 0.026, { peak: 0.5, ends: 0.3 }),
  spindle('triceps', [['arm', -0.016, 0.04, 0.026], ['arm', -0.034, 0.115, 0.024], ['arm', -0.032, 0.18, 0.02], ['arm', -0.028, 0.25, 0.007], ['forearm', -0.026, -0.004, 0]], 0.022, 0.024, { peak: 0.42, ends: 0.28 }),
  spindle('triceps', [['arm', -0.014, 0.13, -0.026], ['arm', -0.02, 0.205, -0.028], ['arm', -0.026, 0.26, -0.012], ['forearm', -0.026, -0.004, 0]], 0.018, 0.017, { ends: 0.3 }),
  // Forearm
  spindle('forearms', [['arm', 0.008, 0.21, 0.032], ['forearm', 0.022, 0.0, 0.034], ['forearm', 0.024, 0.075, 0.026], ['forearm', 0.01, 0.17, 0.02], ['forearm', 0.004, 0.25, 0.018]], 0.019, 0.017, { peak: 0.42, ends: 0.26 }),
  spindle('forearms', [['arm', 0.002, 0.27, -0.032], ['forearm', 0.02, 0.06, -0.02], ['forearm', 0.016, 0.13, -0.012], ['forearm', 0.012, 0.25, -0.002]], 0.025, 0.018, { peak: 0.36, ends: 0.26 }),
  spindle('forearms', [['arm', -0.01, 0.262, 0.034], ['forearm', -0.014, 0.06, 0.028], ['forearm', -0.014, 0.13, 0.02], ['forearm', -0.012, 0.25, 0.006]], 0.022, 0.017, { peak: 0.36, ends: 0.28 }),
  spindle('forearms', [['forearm', -0.02, 0.0, -0.016], ['forearm', -0.018, 0.08, -0.02], ['forearm', -0.01, 0.16, -0.014], ['forearm', -0.004, 0.25, -0.016]], 0.019, 0.016, { peak: 0.36, ends: 0.3 }),
]

const add = (a, b, scale = 1) => [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const size = (a) => Math.hypot(a[0], a[1], a[2])
const unit = (a) => { const long = size(a) || 1; return [a[0] / long, a[1] / long, a[2] / long] }
const between = (a, b) => unit(add(b, a, -1))

/** Axes halfway between the resting and the current direction of a limb. */
function halfway(rest, now) {
  const middle = add(rest[1], now[1]); const along = size(middle) > 0.05 ? unit(middle) : rest[0]
  const forward = add(add(rest[0], now[0]), along, -(add(rest[0], now[0]).reduce((sum, value, index) => sum + value * along[index], 0)))
  const front = size(forward) > 0.05 ? unit(forward) : unit(cross(along, rest[2])); const out = cross(front, along)
  return [front, along, out[0] * rest[2][0] + out[1] * rest[2][1] + out[2] * rest[2][2] < 0 && size(middle) > 0.6 ? out.map((value) => -value) : out]
}
/** Where each part of one side of the body is and which way it faces. */
export function frames(pose, limb) {
  const { side } = limb; const mirror = ([front, up, out]) => [front, up, out.map((value) => value * side)]; const pelvis = mirror(pose.pelvis), chest = mirror(pose.chest)
  // The hinge of the knee and elbow gives every limb part its front, even when the limb is straight.
  const limbParts = (root, joint, end, bend) => { const hinge = unit(cross(between(root, end), bend)); return [[root, joint], [joint, end]].map(([from, to]) => { const along = between(from, to); return [unit(cross(hinge, along)), along, hinge.map((value) => value * side)] }) }
  const [thigh, shin] = limbParts(limb.hip, limb.knee, limb.ankle, limb.kneeSide); const [arm, forearm] = limbParts(limb.shoulder, limb.elbow, limb.wrist || limb.hand, limb.elbowSide.map((value) => -value))
  const down = ([front, along, away]) => [front, along.map((value) => -value), away]
  return {
    pelvis: [pose.middle, ...pelvis], chest: [pose.waist, ...chest], thigh: [limb.hip, ...thigh], shin: [limb.knee, ...shin], arm: [limb.shoulder, ...arm], forearm: [limb.elbow, ...forearm],
    shoulder: [limb.shoulder, ...halfway(chest, down(arm))], hipJoint: [limb.hip, ...halfway(pelvis, down(thigh))], lift: pose.shrug || 0, reach: pose.reach || 0, loose: pose.loose || 0, breath: pose.breath || 0,
  }
}
/** Writes a point on the body into `target`, in world space. The collar bones rise with a shrug and come forward with the arms, so points near the top of the chest do too. */
function place(parts, [part, forward, along, out], target, at) {
  const [origin, x, y, z] = parts[part]
  if (part === 'chest') {
    const away = Math.abs(out)
    if (along > 0.25) { const near = Math.min(1, away / 0.14); along += parts.lift * near; forward += parts.reach * near }
    if (along > 0.335) along += parts.loose * 0.02 * Math.max(0, 1 - Math.abs(away - 0.1) / 0.09)
    forward *= 1 + 0.035 * parts.breath; out *= 1 + 0.012 * parts.breath // the ribs open with each breath
  } else if (part === 'shoulder') along -= parts.loose * 0.026 // without tension the shoulder slopes down from the neck
  for (let n = 0; n < 3; n++) target[at + n] = origin[n] + x[n] * forward + y[n] * along + z[n] * out
}
const middleOf = (muscle) => muscle.path || muscle.a.map((point, index) => muscle.b[index][0] === point[0] ? point.map((value, n) => n ? (value + muscle.b[index][n]) / 2 : value) : point)
const MIDDLE = MUSCLES.map(middleOf)
/** Length of a muscle in a pose. */
function muscleLength(index, parts) {
  let long = 0; const line = MIDDLE[index], from = SCRATCH[0]
  for (let i = 0; i < line.length; i++) { place(parts, line[i], from, i * 3); if (i) long += Math.hypot(from[i * 3] - from[i * 3 - 3], from[i * 3 + 1] - from[i * 3 - 2], from[i * 3 + 2] - from[i * 3 - 1]) }
  return long
}
const SCRATCH = [0, 1].map(() => new Float64Array(18))
const resting = solve('Dumbbell shrug', 0), standing = frames(resting, resting.sides[0]); const REST = MUSCLES.map((_, index) => muscleLength(index, standing))

/** How full a muscle is along its length: a belly in the middle and thin tendons at the ends. */
export function fullness({ ends = 0.3, peak = 0.5, cuts = [] }, t) {
  const belly = Math.sin(Math.PI * Math.min(1, Math.max(0, t)) ** (Math.log(0.5) / Math.log(peak))) ** 0.85
  return (ends + (1 - ends) * belly) * cuts.reduce((value, cut) => value * (1 - 0.42 * Math.exp(-(((t - cut) / 0.022) ** 2))), 1)
}
export const RINGS = 26, AROUND = 14
/** What a smooth curve through `count` points takes from its points at t: where the four nearest start in a flat list, and the share of each. */
function mix(count, t) {
  const last = count - 1; const at = Math.min(last - 1e-6, t * last); const i = Math.floor(at); const f = at - i, f2 = f * f, f3 = f2 * f
  let before = (2 * f2 - f - f3) / 2, here = (2 - 5 * f2 + 3 * f3) / 2, next = (f + 4 * f2 - 3 * f3) / 2, after = (f3 - f2) / 2
  // Past either end the curve carries on straight.
  if (i === 0) { here += 2 * before; next -= before; before = 0 }
  if (i === last - 1) { next += 2 * after; here -= after; after = 0 }
  return [Math.max(0, i - 1) * 3, i * 3, (i + 1) * 3, Math.min(last, i + 2) * 3, before, here, next, after]
}
const follow = (points, mixed, n) => points[mixed[0] + n] * mixed[4] + points[mixed[1] + n] * mixed[5] + points[mixed[2] + n] * mixed[6] + points[mixed[3] + n] * mixed[7]
// The parts of the shape that never change, worked out once so that a moving body only has to do the rest.
const COS = Array.from({ length: AROUND + 1 }, (_, turn) => Math.cos(turn / AROUND * Math.PI * 2)), SIN = Array.from({ length: AROUND + 1 }, (_, turn) => Math.sin(turn / AROUND * Math.PI * 2))
const PLANS = MUSCLES.map((muscle) => { const line = muscle.path || muscle.a; return Array.from({ length: RINGS }, (_, ring) => {
  const t = ring / (RINGS - 1); const bone = line[Math.min(line.length - 1, Math.round(t * (line.length - 1)))]
  return { cap: Math.max(0.12, Math.sqrt(1 - Math.abs(2 * t - 1) ** 7)), full: fullness(muscle, t), at: mix(line.length, t), behind: mix(line.length, Math.max(0, t - 0.02)), ahead: mix(line.length, Math.min(1, t + 0.02)), forward: bone[1], out: bone[0] === 'pelvis' || bone[0] === 'chest' ? 0 : bone[3] }
}) })
/** Writes the skin of one muscle into `target` from `offset`, as RINGS rows of AROUND + 1 points. Returns how far it is stretched from rest. */
export function shape(index, parts, target, offset) {
  const muscle = MUSCLES[index]; const stretch = muscleLength(index, parts) / REST[index]; const swell = Math.min(1.3, Math.max(0.78, stretch ** -0.6)), wide = Math.sqrt(swell)
  const [one, two] = SCRATCH; const line = muscle.path || muscle.a, strap = !muscle.path
  for (let i = 0; i < line.length; i++) { place(parts, line[i], one, i * 3); if (strap) place(parts, muscle.b[i], two, i * 3) }
  const [, front, , side] = parts[line[1][0]]; const [archFront, archSide] = muscle.arch || [0, 0]
  let px = 0, py = 0, pz = 0 // the way across the ring before this one
  for (let ring = 0; ring < RINGS; ring++) {
    const { cap, full, at, behind, ahead, forward, out } = PLANS[index][ring]
    let x = follow(one, at, 0), y = follow(one, at, 1), z = follow(one, at, 2)
    let rx = follow(one, ahead, 0) - follow(one, behind, 0), ry = follow(one, ahead, 1) - follow(one, behind, 1), rz = follow(one, ahead, 2) - follow(one, behind, 2); let long = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1; rx /= long; ry /= long; rz /= long
    let ax, ay, az, half
    if (strap) {
      ax = follow(two, at, 0) - x; ay = follow(two, at, 1) - y; az = follow(two, at, 2) - z; x += ax / 2; y += ay / 2; z += az / 2
      half = Math.sqrt(ax * ax + ay * ay + az * az) / 2 * 1.12 * (0.35 + 0.65 * cap)
    } else { // Lay a spindle flat against its limb: its width runs around the limb, square to the way out from the bone.
      const ox = front[0] * forward + side[0] * out, oy = front[1] * forward + side[1] * out, oz = front[2] * forward + side[2] * out
      ax = ry * oz - rz * oy; ay = rz * ox - rx * oz; az = rx * oy - ry * ox; half = muscle.width * full * wide; long = Math.sqrt(ax * ax + ay * ay + az * az)
      if (ring) {
        if (long < 1e-3) { ax = px; ay = py; az = pz; long = 1 }
        const turn = (ax * px + ay * py + az * pz < 0 ? -1 : 1) / (long || 1); ax = ax * turn + px * 1.5; ay = ay * turn + py * 1.5; az = az * turn + pz * 1.5
      }
    }
    const lean = ax * rx + ay * ry + az * rz; ax -= rx * lean; ay -= ry * lean; az -= rz * lean; long = Math.sqrt(ax * ax + ay * ay + az * az) || 1; px = ax /= long; py = ay /= long; pz = az /= long
    half = Math.max(half, 0.004); const deep = Math.max(0.003, muscle.thick * full * swell * cap); const tx = (ry * az - rz * ay) * deep, ty = (rz * ax - rx * az) * deep, tz = (rx * ay - ry * ax) * deep; ax *= half; ay *= half; az *= half
    const bx = front[0] * archFront + side[0] * archSide, by = front[1] * archFront + side[1] * archSide, bz = front[2] * archFront + side[2] * archSide
    for (let turn = 0; turn <= AROUND; turn++) {
      const c = COS[turn], s = SIN[turn]; const lift = s * s
      target[offset++] = x + ax * c + tx * s + lift * bx; target[offset++] = y + ay * c + ty * s + lift * by; target[offset++] = z + az * c + tz * s + lift * bz
    }
  }
  return stretch
}
