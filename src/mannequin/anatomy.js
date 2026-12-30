// The mannequin's muscles. Pure maths with no drawing, so every muscle can be tested in every exercise.
// A muscle runs between attachment points that are fixed to bones, so it stretches, shortens and wraps as the joints move.
import { solve } from './poses.js'

// What each exercise works: the main muscles, then the ones that help.
const WORKS = {
  Squat: ['quads, glutes', 'inner thighs, lower back'], 'Front squat': ['quads', 'glutes, inner thighs, lower back'], 'Goblet squat': ['quads, glutes', 'inner thighs'],
  Deadlift: ['glutes, hamstrings, lower back', 'quads, upper traps, lats, forearms'], 'Sumo deadlift': ['glutes, quads, inner thighs', 'hamstrings, lower back, upper traps, forearms'], 'Romanian deadlift': ['hamstrings, glutes', 'lower back, forearms'], 'Good morning': ['hamstrings, glutes', 'lower back'],
  'Hip thrust': ['glutes', 'hamstrings, quads'], 'Glute bridge': ['glutes', 'hamstrings'], 'Reverse lunge': ['quads, glutes', 'hamstrings, inner thighs'], 'Bulgarian split squat': ['quads, glutes', 'hamstrings, inner thighs'], 'Leg press': ['quads', 'glutes, inner thighs'],
  'Leg extension': ['quads', ''], 'Leg curl': ['hamstrings', 'calves'], 'Calf raise': ['calves', ''], 'Kettlebell swing': ['glutes, hamstrings', 'lower back, quads'],
  'Barbell bench press': ['chest', 'triceps, front shoulders'], 'Close-grip bench press': ['triceps', 'chest, front shoulders'], 'Dumbbell bench press': ['chest', 'triceps, front shoulders'], 'Dumbbell fly': ['chest', 'front shoulders'],
  'Incline barbell bench press': ['upper chest', 'chest, front shoulders, triceps'], 'Incline dumbbell press': ['upper chest', 'chest, front shoulders, triceps'], 'Incline dumbbell fly': ['upper chest', 'chest, front shoulders'], 'Push-up': ['chest', 'triceps, front shoulders, abs'],
  'Pull-up': ['lats', 'biceps, mid back, forearms'], 'Chin-up': ['lats, biceps', 'mid back, forearms'], 'Lat pulldown': ['lats', 'biceps, mid back, forearms'], 'Barbell row': ['lats, mid back', 'biceps, rear shoulders, lower back, forearms'], 'Dumbbell row': ['lats, mid back', 'biceps, rear shoulders, forearms'], 'Seated cable row': ['lats, mid back', 'biceps, rear shoulders, forearms'],
  'Face pull': ['rear shoulders, mid back', 'side shoulders, biceps'], 'Rear delt fly': ['rear shoulders', 'mid back'], 'Overhead press': ['front shoulders, side shoulders', 'triceps, upper traps, upper chest'], 'Dumbbell shoulder press': ['front shoulders, side shoulders', 'triceps, upper traps'],
  'Lateral raise': ['side shoulders', 'upper traps'], 'Front raise': ['front shoulders', 'side shoulders, upper chest'], 'Upright row': ['side shoulders, upper traps', 'front shoulders, biceps'], 'Barbell shrug': ['upper traps', 'forearms'], 'Dumbbell shrug': ['upper traps', 'forearms'],
  'Biceps curl': ['biceps', 'forearms'], 'Hammer curl': ['biceps, forearms', ''], 'Barbell curl': ['biceps', 'forearms'], 'Skull crusher': ['triceps', ''], 'Overhead triceps extension': ['triceps', ''], 'Triceps pushdown': ['triceps', ''],
  Crunch: ['abs', 'obliques'], 'Hanging leg raise': ['abs', 'obliques, front hips'], 'Hanging knee raise': ['abs', 'obliques, front hips'], 'Dead bug': ['abs', 'obliques, front hips'], 'Mountain climber': ['abs', 'front hips, quads, front shoulders'],
}
const words = (text) => text.split(', ').filter(Boolean)
/** The muscles an exercise works, as `{ main, helping }` lists of names. */
export const muscles = (name) => { const [main, helping] = WORKS[name]; return { main: words(main), helping: words(helping) } }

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
  const { side } = limb; const out = [0, 0, side]; const spine = unit([pose.waist[0] - pose.hip[0], pose.waist[1] - pose.hip[1], 0]); const up = [...pose.up, 0]
  const pelvis = [[spine[1], -spine[0], 0], spine, out], chest = [[...pose.front, 0], up, out]
  // The hinge of the knee and elbow gives every limb part its front, even when the limb is straight.
  const limbParts = (root, joint, end, bend) => { const hinge = unit(cross(between(root, end), bend)); return [[root, joint], [joint, end]].map(([from, to]) => { const along = between(from, to); return [unit(cross(hinge, along)), along, hinge.map((value) => value * side)] }) }
  const [thigh, shin] = limbParts(limb.hip, limb.knee, limb.ankle, limb.kneeSide); const [arm, forearm] = limbParts(limb.shoulder, limb.elbow, limb.hand, limb.elbowSide.map((value) => -value))
  const down = ([front, along, away]) => [front, along.map((value) => -value), away]
  return {
    pelvis: [[...pose.hip, 0], ...pelvis], chest: [[...pose.waist, 0], ...chest], thigh: [limb.hip, ...thigh], shin: [limb.knee, ...shin], arm: [limb.shoulder, ...arm], forearm: [limb.elbow, ...forearm],
    shoulder: [limb.shoulder, ...halfway(chest, down(arm))], hipJoint: [limb.hip, ...halfway(pelvis, down(thigh))], lift: (pose.shrug || 0),
  }
}
/** A point on the body in world space. The collar bones rise with a shrug, so points near the top of the chest do too. */
function place(parts, [part, forward, along, out]) {
  const [origin, x, y, z] = parts[part]; const lifted = part === 'chest' && along > 0.25 ? along + parts.lift * Math.min(1, out / 0.14) : along
  return [0, 1, 2].map((index) => origin[index] + x[index] * forward + y[index] * lifted + z[index] * out)
}
/** Position on a smooth curve through the points, for t from 0 to 1. */
function curve(points, t) {
  const last = points.length - 1; const at = Math.min(last - 1e-6, t * last); const i = Math.floor(at); const f = at - i
  const b = points[i], c = points[i + 1]; const a = points[i - 1] || add(b, add(c, b, -1), -1), d = points[i + 2] || add(c, add(c, b, -1))
  return [0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f * f * f))
}
const pathLength = (points) => points.reduce((sum, point, index) => index ? sum + size(add(point, points[index - 1], -1)) : 0, 0)
const middleOf = (muscle) => muscle.path || muscle.a.map((point, index) => muscle.b[index][0] === point[0] ? point.map((value, n) => n ? (value + muscle.b[index][n]) / 2 : value) : point)
/** Length of a muscle in a pose. */
export const muscleLength = (muscle, parts) => pathLength(middleOf(muscle).map((point) => place(parts, point)))
const resting = solve('Dumbbell shrug', 0); const REST = MUSCLES.map((muscle) => muscleLength(muscle, frames(resting, resting.sides[0])))

/** How full a muscle is along its length: a belly in the middle and thin tendons at the ends. */
export function fullness({ ends = 0.3, peak = 0.5, cuts = [] }, t) {
  const belly = Math.sin(Math.PI * Math.min(1, Math.max(0, t)) ** (Math.log(0.5) / Math.log(peak))) ** 0.85
  return (ends + (1 - ends) * belly) * cuts.reduce((value, cut) => value * (1 - 0.42 * Math.exp(-(((t - cut) / 0.022) ** 2))), 1)
}
export const RINGS = 26, AROUND = 14
/** Writes the skin of one muscle into `target` from `offset`, as RINGS rows of AROUND + 1 points. Returns how far it is stretched from rest. */
export function shape(index, parts, target, offset) {
  const muscle = MUSCLES[index]; const stretch = muscleLength(muscle, parts) / REST[index]; const swell = Math.min(1.3, Math.max(0.78, stretch ** -0.6))
  const lines = muscle.path ? [muscle.path.map((point) => place(parts, point))] : [muscle.a.map((point) => place(parts, point)), muscle.b.map((point) => place(parts, point))]
  const [, forwardAxis, , outAxis] = parts[(muscle.path || muscle.a)[1][0]]; const arch = muscle.arch || [0, 0]; let previous
  for (let ring = 0; ring < RINGS; ring++) {
    const t = ring / (RINGS - 1); const cap = Math.max(0.12, Math.sqrt(1 - Math.abs(2 * t - 1) ** 7)); const full = fullness(muscle, t); const first = curve(lines[0], t); const second = lines[1] && curve(lines[1], t)
    const centre = second ? add(first, second).map((value) => value / 2) : first
    const ahead = Math.min(1, t + 0.02), behind = Math.max(0, t - 0.02); const run = between(curve(lines[0], behind), curve(lines[0], ahead))
    let across = second ? add(second, first, -1) : null; let half = second ? size(across) / 2 * 1.12 * (0.35 + 0.65 * cap) : muscle.width * full * Math.sqrt(swell)
    if (!second) { // Lay a spindle flat against its limb: its width runs around the limb, square to the way out from the bone.
      const bone = muscle.path[Math.min(muscle.path.length - 1, Math.round(t * (muscle.path.length - 1)))]; const outward = add(forwardAxis.map((value) => value * bone[1]), outAxis, bone[0] === 'pelvis' || bone[0] === 'chest' ? 0 : bone[3])
      across = cross(run, outward); if (size(across) < 1e-3 && previous) across = previous
      if (previous) { if (across[0] * previous[0] + across[1] * previous[1] + across[2] * previous[2] < 0) across = across.map((value) => -value); across = add(unit(across), previous, 1.5) }
    }
    across = unit(add(across, run, -(across[0] * run[0] + across[1] * run[1] + across[2] * run[2]))); previous = across
    const thick = cross(run, across); half = Math.max(half, 0.004); const deep = Math.max(0.003, muscle.thick * full * swell * cap)
    for (let turn = 0; turn <= AROUND; turn++) {
      const angle = turn / AROUND * Math.PI * 2; const c = Math.cos(angle), s = Math.sin(angle); const lift = 1 - c * c
      for (let n = 0; n < 3; n++) target[offset++] = centre[n] + across[n] * half * c + thick[n] * deep * s + lift * (forwardAxis[n] * arch[0] + outAxis[n] * arch[1])
    }
  }
  return stretch
}
