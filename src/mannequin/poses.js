// How the mannequin moves. Pure maths with no drawing, so every movement can be tested.
import { BONES, bendJoint, onToes, rad, torso, STAND, skeleton } from './kit.js'
import { MOVES as MAIN } from './moves.js'
import { MORE } from './moves-more.js'
import { MACHINES } from './moves-machines.js'
import { WEIGHTS } from './moves-weights.js'
import { BODY_MOVES } from './moves-body.js'
import { OTHER } from './moves-other.js'
import { UPPER } from './moves-upper.js'
import { ARMS } from './moves-arms.js'
import { LEGS } from './moves-legs.js'
import { CORE } from './moves-core.js'
import { REST } from './moves-rest.js'

const MOVES = { ...MAIN, ...MORE, ...MACHINES, ...WEIGHTS, ...BODY_MOVES, ...OTHER, ...UPPER, ...ARMS, ...LEGS, ...CORE, ...REST }
const wave = (seconds, period, start = 0) => Math.sin(seconds / period * Math.PI * 2 + start)
/** Holds one side for a while, then moves over to the other, from -1 to 1. */
const shifting = (seconds, period, start, hold) => Math.tanh(hold * wave(seconds, period, start))
/** -1 with empty lungs, 1 with full ones. Breathing in is a little quicker than breathing out. */
const breathing = (seconds) => Math.sin(seconds / 4.4 * Math.PI * 2 + 0.4 * wave(seconds, 4.4))

/** The body at ease: weight on one leg and then the other, shoulders and hips countering each other, always breathing. */
function atEase(seconds) {
  const weight = shifting(seconds, 17, 1.2, 2.2), breath = breathing(seconds)
  return {
    ...STAND, breath, hip: [0.004 * wave(seconds, 7.3), 0.9235], side: 0.03 * weight, tip: 2.4 * weight, turnHips: -2 * weight, lean: -2.5 + 0.35 * wave(seconds, 6.1, 1) - 0.25 * breath, bend: 3.2 - 0.5 * breath, list: -1.6 * weight, twist: 2.2 * weight + 1.2 * wave(seconds, 9.7),
    shrug: -0.034 + 0.006 * breath, reach: 0.016, loose: 1, feet: [0.012, BONES.ankle, 0.118], turnout: 13, knee: [1, 0, 0.22], left: { feet: [-0.012, BONES.ankle, 0.118] },
    head: { yaw: 8 * shifting(seconds, 14.3, 0.5, 1.8) + 1.2 * wave(seconds, 3.7), nod: 1.6 * wave(seconds, 6.9) - 0.6 * breath, roll: 1.2 * weight },
  }
}
/** Standing relaxed. The arms hang from the shoulders and follow them a moment later. */
function standing({ seconds = 0 } = {}) {
  const pose = atEase(seconds); const now = skeleton(pose).shoulders, before = skeleton(atEase(seconds - 0.35)).shoulders
  const arm = (index) => { const at = now[index], late = before[index]; return { hands: [at[0] + 0.07 + (late[0] - at[0]) * 1.5, at[1] - 0.598, Math.abs(at[2]) + 0.05 + (late[2] - at[2]) * (index ? -1.2 : 1.2)], elbow: [-1, 0, 0.3] } }
  return { ...pose, ...arm(0), left: { ...pose.left, ...arm(1) } }
}

const ALTERNATE = new Set(['Mountain climber', 'Cross-body mountain climber', 'Flutter kick'])
/** These swing back and forth without stopping at either end. */
const SWINGING = new Set([...ALTERNATE, 'Bicycle crunch', 'Russian twist', 'Weighted Russian twist', 'Hollow rock', 'Leg swing', 'Single-arm kettlebell swing', 'American kettlebell swing', 'Hanging windshield wiper', 'Kettlebell swing', 'Landmine rotation', 'Windshield wiper', 'Heel tap'])
/** Movements that don't come back the way they went, or take longer than one lift, with their seconds. Loops run round from 0 to 1 and end where they began. */
const LOOPS = {
  'Walking lunge': 5, 'Bodyweight walking lunge': 5, 'Dumbbell jump squat': 3.2, 'Pogo jump': 0.62, 'Monster walk': 2, 'Glute bridge march': 5.6, 'Scissor kick': 2.4, "Devil's press": 7.4, 'Squat thrust': 3.6, 'Butt kick': 0.86, 'Shadow boxing': 2.6, 'Step jack': 2.2, 'Front rack carry': 2, 'Yoke carry': 1.9, 'Outdoor run': 0.84, 'Outdoor walk': 1.2, 'Recumbent bike': 1.1, 'Punching bag': 2.6, 'Double under': 0.8, 'Arm circle': 2.4, 'Plank pull-through': 7, 'Stir the pot': 3.4, Burpee: 6, 'T push-up': 9, 'Hindu push-up': 4.8, 'Archer pull-up': 6.4, 'Box jump': 5.4, 'Gorilla row': 5.6, 'Kettlebell halo': 5, 'Zottman curl': 5, 'Alternating dumbbell curl': 5.6, 'Cross-body hammer curl': 5.6, 'Clap push-up': 2.8, 'Hand-release push-up': 4.6, 'Spiderman push-up': 6.4, 'Cossack squat': 6.4, 'Jumping lunge': 3.2, 'Plank jack': 1.7, 'Up-down plank': 6.4, 'Crab walk': 1.9,
  'Medicine ball slam': 3, 'Wall ball': 3.2, 'Medicine ball chest pass': 2.6, 'Rotational ball throw': 3, 'Tyre flip': 7, 'Tuck jump': 3.2, 'Broad jump': 4, 'Depth jump': 6.5, 'Suitcase carry': 2, 'Overhead carry': 2, 'Sandbag carry': 2, 'Battle ropes': 0.9, 'Sled push': 1.5, 'Backward sled drag': 1.6,
  'Treadmill run': 0.82, 'Incline treadmill walk': 1.4, 'Exercise bike': 1.1, 'Air bike': 1.2, 'Elliptical trainer': 1.6, 'Stair climber': 2.2, 'Jump rope': 0.7,
  'Archer push-up': 5.6, 'Renegade row': 5.6, 'Jump squat': 3.2, 'Banded lateral walk': 2, 'Bird dog': 7.5, 'Plank shoulder tap': 4.4,
  'Jumping jack': 1.7, 'High knees': 1.4, 'Bear crawl': 2.6, 'Skater jump': 3.6, "Farmer's carry": 2,
}
const SECONDS = { ...LOOPS, 'Bicycle crunch': 2.4, 'Russian twist': 2.4, 'Weighted Russian twist': 2.6, 'Hollow rock': 2, 'Leg swing': 1.9, 'Standing side crunch': 4.4, 'Side plank rotation': 5, 'Hanging windshield wiper': 4.4, 'Clean and press': 6.4, 'Push press': 4.4, 'Dumbbell push press': 4.8, 'Power clean': 6.2, 'Dumbbell snatch': 5.4, 'Dumbbell thruster': 4.2, 'Toes-to-bar': 4.6, 'Cuban press': 7, 'Barbell thruster': 4.4, 'Kettlebell clean and press': 5.6, 'Kettlebell snatch': 5, 'Kettlebell windmill': 5.4, 'Turkish get-up': 16, Clean: 8, 'Hang clean': 7, 'Hang power clean': 6, 'Hang snatch': 7.8, 'Clean pull': 4.6, 'Log press': 4, 'Atlas stone lift': 7, 'Kettlebell clean': 4, 'Dumbbell clean and press': 6.4, 'Kettlebell thruster': 4.2, 'Thread the needle': 5, 'Open book': 6, 'Clean and jerk': 13, Snatch: 8, 'Power snatch': 7, 'High pull': 5, 'Push jerk': 5, 'Split jerk': 7, 'Rowing machine': 3, 'Ski machine': 2.2, 'Cat-cow': 6, "World's greatest stretch": 9, 'Wrist roller': 8, 'Muscle-up': 6, 'Wall walk': 16, 'Hamstring walkout': 8, 'Windshield wiper': 4, 'Heel tap': 2.4, 'Shrimp squat': 4.4, 'Landmine rotation': 3.4, 'V-up': 4, Inchworm: 10.5 }
export const isLoop = (name) => Object.hasOwn(LOOPS, name)

export { bendJoint }
export const hasMannequin = (name) => Object.hasOwn(MOVES, name)
export const MANNEQUIN_NAMES = Object.keys(MOVES)
/** Seconds for one repetition. */
export const repSeconds = (name) => ALTERNATE.has(name) ? 1.3 : SECONDS[name] || 3.6
/** Whether a repetition starts by letting the weight or the body down, as in a squat, instead of by lifting it. */
const downFirst = new Map()
function lowersFirst(name) {
  if (!downFirst.has(name)) { const height = (k) => { const { hip, hands, feet, cable, handle } = MOVES[name](k); return cable || handle ? 0 : hip[1] + hands[1] + feet[1] }; downFirst.set(name, hasMannequin(name) && height(1) < height(0) - 0.05) }
  return downFirst.get(name)
}
const gently = (from, to, value) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t) }
/** The way people move a limb from one place to another: it gathers speed and slows down evenly. */
const reachOver = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (10 - 15 * t + 6 * t * t) }
/** Position in the movement for a point in the repetition. Lifting is a little quicker than lowering, with a short turn at each end. */
export function progressAt(phase, name) {
  if (isLoop(name)) return phase
  if (SWINGING.has(name)) return (1 - Math.cos(phase * Math.PI * 2)) / 2
  const [out, back, from] = lowersFirst(name) ? [0.48, 0.42, 0] : [0.42, 0.48, 0.06]
  return phase < 0.5 ? reachOver((phase - from) / out) : 1 - reachOver((phase - 0.52) / back)
}
/** Everything needed to draw one moment of an exercise: how far along it is, and how the rest of the body lives with it. */
export function moment(name, phase, seconds) {
  if (!hasMannequin(name)) return { k: 0, life: { seconds } }
  const wide = 0.02; const at = (point) => progressAt((point + 1) % 1, name); const k = at(phase); if (isLoop(name)) return { k, life: { seconds, speed: 0, push: 0, breath: breathing(seconds) } }
  const before = at(phase - wide), after = at(phase + wide); const breath = Math.cos(phase * Math.PI * 2) * (lowersFirst(name) ? -1 : 1)
  return { k, life: { seconds, breath, speed: (after - before) / wide / 9, push: (after - 2 * k + before) / wide ** 2 / 33 } }
}

/** Turns points about a pivot, the way a body leans forward by some degrees. */
const leaned = ([px, py], degrees) => { const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)); return (point) => point && [px + (point[0] - px) * c + (point[1] - py) * s, py - (point[0] - px) * s + (point[1] - py) * c, ...point.slice(2)] }
/** Lays breathing, balance and follow-through over an exercise. Hands and feet stay on whatever they hold or stand on. */
function enliven(name, pose, { seconds, speed, push, breath }) {
  const props = pose.props || []; const own = isLoop(name); const flat = !own && pose.flat; const reclined = gently(50, 80, Math.abs(pose.lean)); const next = { ...pose, breath, shrug: (pose.shrug || 0) + 0.003 * breath }
  const move = (turn, keys) => { for (const key of keys) next[key] = turn(next[key]); if (next.left) { next.left = { ...next.left }; for (const key of keys) if (next.left[key]) next.left[key] = turn(next.left[key]) } }
  const hanging = props.some(({ type }) => type === 'rig')
  if (hanging) { const swing = 1.1 * wave(seconds, 2.9) + 1.3 * push; move(leaned(pose.hands, swing), ['hip', 'feet']); next.lean += swing }
  const upright = gently(0.2, 0.6, pose.hip[1] - pose.feet[1]) * (1 - reclined) * gently(0.28, 0.15, pose.feet[1]) // less sway the deeper the squat, and none when seated, lying or with a foot in the air
  if (!hanging && !own && !flat && upright > 0 && props.every(({ type }) => type === 'bench' || type === 'tower')) {
    const free = !pose.cable && !pose.handle; const held = free ? ['hands', 'bar'] : []
    if (!pose.left) { const sway = upright * ((free ? 0.4 : 0.15) * (wave(seconds, 4.9) + 0.6 * wave(seconds, 2.9, 1)) - (free ? 0.6 : 0.2) * push); move(leaned(pose.feet, sway), ['hip', ...held]); next.lean += sway }
    const late = pose.bar ? 0 : -upright * (free ? 1.5 : 0.4) * speed; // a heavy bar never swings
    move(leaned(torso(next).waist, late), held); next.bend = (next.bend || 0) + late
    next.side = (next.side || 0) + upright * 0.005 * wave(seconds, 6.1)
  }
  const calm = flat ? 0.4 : 1 - 0.6 * reclined; next.head = pose.head || { yaw: calm * 2.2 * wave(seconds, 7.7, 0.6), nod: calm * (1.2 * wave(seconds, 5.3) - 2.6 * speed), roll: calm * 0.8 * wave(seconds, 9.1) }
  return next
}

/** Every joint position for an exercise at a point in its movement. With no exercise the body stands at ease. `life` comes from `moment`; without it the body is held still. */
export function solve(name, k, life) {
  let pose = MOVES[name] ? MOVES[name](k) : standing(life); if (MOVES[name] && life) pose = enliven(name, pose, life)
  const body = skeleton(pose)
  const sides = [1, -1].map((side, index) => {
    const own = { ...pose, ...(side < 0 ? pose.left : undefined) }; const flip = ([x, y, z = 0]) => [x, y, z * side]; const hip = body.hips[index], shoulder = body.shoulders[index]
    // A foot on its toes stands on the ball of the foot, which never sinks into what it stands on.
    const { ground = 0, toes = 0 } = own; const feet = [...own.feet]; if (toes < 0 && toes > -110) feet[1] = Math.max(feet[1], ground + onToes(-toes))
    // `wrist` is for exercises that bend the wrist: it says where that is, while `hands` is still what the hand holds.
    const leg = bendJoint(hip, flip(feet), BONES.thigh, BONES.shin, flip(own.knee)); const flat = Number(own.flat || 0), forearm = BONES.forearm + (BONES.wrist - BONES.forearm) * (own.single ? 1 : Math.max(flat, Number(own.rack || 0))); const arm = bendJoint(shoulder, flip(own.wrist || own.hands), BONES.upperArm, own.wrist ? 0.25 : forearm, flip(own.elbow))
    return { side, hip, knee: leg.joint, kneeSide: leg.side, ankle: leg.end, toes, turnout: (own.turnout ?? 8) * side, rolled: own.rolled || 0, shoulder, elbow: arm.joint, elbowSide: arm.side, hand: own.wrist ? flip(own.hands) : arm.end, bent: own.wrist && arm.end, flat, forearm, ground, empty: !!own.empty, short: Math.max(leg.short, arm.short) }
  })
  return { ...pose, ...body, sides }
}
