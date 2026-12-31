// The parts that movements are put together from: the size of the body, starting positions, equipment and small bits of maths.
// Metres. x points forward, y up and z to the side. Poses are built for one side and mirrored unless they set `left`.
// The forearm reaches to the middle of whatever the hand holds. Hands that lie flat, or carry one dumbbell between them, are placed by their wrists instead.
// `sits` moves one dumbbell between two hands: how far ahead of the wrists it is, and how much higher.
// lean: 0 stands upright, 90 lies face down, -90 lies face up. k runs from the start of a repetition (0) to its far end (1).
export const BONES = { thigh: 0.43, shin: 0.42, upperArm: 0.29, forearm: 0.33, wrist: 0.265, waist: 0.2, chest: 0.3, hipHalf: 0.1, shoulderHalf: 0.19, ankle: 0.08 }
export const rad = (degrees) => degrees * Math.PI / 180
export const mix = (a, b, k) => Array.isArray(a) ? a.map((value, index) => mix(value, b[index], k)) : a + (b - a) * k
export const along = (degrees) => [Math.sin(rad(degrees)), Math.cos(rad(degrees))]

/** Middle of the shoulders for a hip position and lean, plus the body's own up and front directions there. */
export function torso({ hip, lean, bend = 0, shrug = 0 }) {
  const low = along(lean), up = along(lean + bend); const waist = [hip[0] + low[0] * BONES.waist, hip[1] + low[1] * BONES.waist]
  return { waist, up, front: [up[1], -up[0]], shoulder: [waist[0] + up[0] * (BONES.chest + shrug), waist[1] + up[1] * (BONES.chest + shrug)] }
}
/** Which way the chest faces and where its +z side points. A twist turns it about the spine, bringing the +z shoulder forward. */
export function chestAxes(body) { const { front } = torso(body); const c = Math.cos(rad(body.twist || 0)), s = Math.sin(rad(body.twist || 0)); return { facing: [front[0] * c, front[1] * c, -s], across: [front[0] * s, front[1] * s, c] } }
/** A point beside the shoulder: `f` metres to the front of the body and `u` metres up along it. */
export const near = (body, f, u) => { const { shoulder, front, up } = torso(body); return [shoulder[0] + front[0] * f + up[0] * u, shoulder[1] + front[1] * f + up[1] * u] }
/** Straight arms holding something at a given x, hanging straight down. */
export const hang = (body, x, z = 0.24) => { const { shoulder } = torso(body); const side = z - BONES.shoulderHalf; return [x, shoulder[1] - Math.sqrt(0.615 ** 2 - (x - shoulder[0]) ** 2 - side ** 2), z] }
/** A deadlift from the floor. The knees make way before the bar gets to them, then the hips come through, and the bar goes straight up along the legs. */
export function pulled(k) { const { x, ...body } = through(k, [[0, { hip: [-0.36, 0.56], lean: 56, x: 0.09 }], [0.4, { hip: [-0.31, 0.79], lean: 52, x: 0.085 }], [0.7, { hip: [-0.17, 0.875], lean: 27, x: 0.072 }], [1, { hip: [-0.035, 0.92], lean: -1, x: 0.092 }]], false, false); return { body: { ...STAND, ...body, feet: [-0.05, BONES.ankle, 0.12] }, hands: hang(body, x, 0.27) } }
/** The first part of a clean at five given times: off the floor as in a deadlift, then faster and faster past the thighs. */
export const pulls = (times) => [[[-0.36, 0.56], 56, 0.09], [[-0.31, 0.79], 52, 0.085], [[-0.18, 0.87], 29, 0.08], [[-0.105, 0.9], 16, 0.085], [[-0.055, 0.915], 6, 0.095]].map(([hip, lean, at], n) => { const body = { hip, lean }; const [x, y, z] = hang(body, at, 0.27); return [times[n], { ...body, hands: [x, y + 0.012, z], bar: [x, y + 0.012], rack: 0, elbow: [-0.6, 0.1, 0.8] }] })
/** A pose in which the hands are closed round the bar. */
export const held = (pose) => ({ ...pose, bar: pose.hands.slice(0, 2), rack: 0 })
/** A bar lying on the front of the shoulders, on the fingers of open hands, with the elbows high. */
export const racked = (body) => ({ ...body, bar: near(body, 0.09, 0.07), hands: [...near(body, 0.115, 0.01), 0.3], elbow: [...toward(body, 1, 0.1, 0.4)], rack: 1 })
/** A bar pushed from the shoulders to overhead. It goes up close to the face while the chest leans back out of its way, and then in over the head. */
export const overhead = (k) => through(k, [[0, { hands: [0.135, 1.46, 0.27], bend: 0 }], [0.26, { hands: [0.135, 1.6, 0.27], bend: -6 }], [0.5, { hands: [0.115, 1.74, 0.27], bend: -5 }], [1, { hands: [0.02, 2.02, 0.27], bend: 0 }]], false, false)
/** A hand turning about an elbow that stays put. 0 is straight down, 90 forward, 180 up. */
export const turn = (elbow, degrees, z = 0.2) => [elbow[0] + BONES.forearm * Math.sin(rad(degrees)), elbow[1] - BONES.forearm * Math.cos(rad(degrees)), z]

/** How high the ankle is above the floor for somebody on the balls of the feet, with the heel lifted and the foot pointing down by some degrees. */
export const onToes = (degrees) => 0.0165 + 0.1335 * Math.sin(rad(degrees + 27.9))
/** How much a hand at some height leans on the floor, from 0 in the air to 1. It gets ready below `from` metres. */
export const leaning = (height, from = 0.15) => { const t = Math.min(1, Math.max(0, (from - height) / (from - 0.045))); return t * t * (3 - 2 * t) }

export const FEET = [0, BONES.ankle, 0.14]
export const STAND = { hip: [0, 0.925], lean: 0, feet: FEET, knee: [1, 0, 0.15], elbow: [-1, -0.2, 0.2] }
export const BENCH = { type: 'bench', x: -0.12, length: 1.15, height: 0.445 }
export const LIE = { hip: [0.2, 0.56], lean: -90, feet: [0.52, BONES.ankle, 0.27], knee: [0.6, 1, 0.2] }
export const INCLINE = { hip: [0.12, 0.57], lean: -52, feet: [0.55, BONES.ankle, 0.25], knee: [0.6, 1, 0.2] }
export const INCLINE_BENCH = { type: 'incline', x: 0.1, height: 0.46, lean: -52 }
export const SEAT = { hip: [-0.05, 0.57], lean: -6, feet: [0.4, BONES.ankle, 0.2], knee: [0.6, 1, 0.1] }
export const HINGE = { hip: [-0.24, 0.84], lean: 70, feet: FEET, knee: [1, 0, 0.1] }
export const hinge = (k, lean = 70) => ({ ...STAND, hip: [mix(0, -0.26, lead(k)), mix(0.92, 0.85, k)], lean: mix(2, lean, k) })
export const onBack = (body) => near(body, -0.108, 0.062)

/** Runs ahead of k and settles at the end, so one part of the body can lead another. */
export const lead = (k) => 1 - (1 - k) ** 1.4, trail = (k) => k ** 1.3
export function squat(k, depth, lean, feet = [0, BONES.ankle, 0.17], knee = [1, 0, 0.35]) { return { ...STAND, hip: [mix(0, depth[0], lead(k)), mix(0.92, depth[1], k)], lean: mix(3, lean, lead(k)), feet, knee } }
/** An arm with its elbow at a set place, so that it can't drift: the upper arm points `forward` degrees ahead of hanging down and `out` degrees away from the body, and the forearm turns about the elbow as in `turn`, with the hand `z` metres to the side. */
export function bentArm(body, forward, out, degrees, z = 0.21, forearm = BONES.forearm) {
  const { shoulder } = torso(body); const flat = BONES.upperArm * Math.cos(rad(out)); const upper = [flat * Math.sin(rad(forward)), -flat * Math.cos(rad(forward)), BONES.upperArm * Math.sin(rad(out))]
  const long = Math.sqrt(forearm ** 2 - (z - BONES.shoulderHalf - upper[2]) ** 2); return { hands: [shoulder[0] + upper[0] + long * Math.sin(rad(degrees)), shoulder[1] + upper[1] - long * Math.cos(rad(degrees)), z], elbow: upper }
}
/** The way to the elbow that puts the forearm straight under what a hand pushes up. */
export const under = (body, hands) => { const { shoulder } = torso(body); return [hands[0] - shoulder[0], hands[1] - BONES.forearm - shoulder[1], hands[2] - BONES.shoulderHalf] }
/** The same for a push in any direction `way`: the elbow stays right behind the hand. */
export const behind = (body, hands, way, forearm = BONES.forearm) => { const { shoulder } = torso(body); const long = Math.hypot(...way); return [0, 1, 2].map((i) => hands[i] - way[i] / long * forearm - (i < 2 ? shoulder[i] : BONES.shoulderHalf)) }
/** A hand `reach` metres from the shoulder: `up` degrees above level, and `way` degrees from straight ahead (0) round to the side (90). */
export const armTo = (body, up, way, reach = 0.6) => { const { shoulder } = torso(body); const flat = reach * Math.cos(rad(up)); return [shoulder[0] + flat * Math.cos(rad(way)), shoulder[1] + reach * Math.sin(rad(up)), BONES.shoulderHalf + flat * Math.sin(rad(way))] }
/** Two dumbbells pushed up with the forearms upright. The upper arm goes from `low` to `high`, in degrees above level, and points `way` degrees from straight ahead to the side at both ends. */
export function pushed(body, k, [low, high], [from, to], close = 14) {
  const { shoulder } = torso(body); const up = rad(mix(low, high, k)), way = rad(mix(from, to, k)), lean = rad(close * k); const upper = [Math.cos(up) * Math.cos(way), Math.sin(up), Math.cos(up) * Math.sin(way)].map((value) => value * BONES.upperArm)
  return { hands: [shoulder[0] + upper[0], shoulder[1] + upper[1] + BONES.forearm * Math.cos(lean), BONES.shoulderHalf + upper[2] - BONES.forearm * Math.sin(lean)], elbow: upper }
}
export function press(body, z, low, elbow, prop) { return (k) => { const { shoulder } = torso(body); const top = Math.sqrt(0.61 ** 2 - (z[0] - BONES.shoulderHalf) ** 2); return { ...body, hands: mix([shoulder[0] + 0.03, shoulder[1] + top, z[0]], [...near(body, ...low), z[1]], k), elbow, ...prop } } }
export function fly(body, prop) { return (k) => { const { shoulder } = torso(body); const angle = rad(mix(4, 82, k)); return { ...body, hands: [shoulder[0] + 0.02, shoulder[1] + 0.57 * Math.cos(angle), BONES.shoulderHalf + 0.57 * Math.sin(angle)], elbow: [0.2, -1, 0.1], ...prop } } }
/** A curl on the feet. The elbows stay by the ribs from start to end; only the forearms move. */
export const curl = (prop, z = 0.21, from = 14) => (k) => ({ ...STAND, ...bentArm(STAND, mix(8, 12, k), 4, mix(from, 138, k), z), ...prop })
/** Which way the thumb points when a forearm at some angle, as in `turn`, is rolled from palm inward (0) to palm up (90). */
export const rolled = (angle, degrees) => [Math.cos(rad(angle)) * Math.cos(rad(degrees)), Math.sin(rad(angle)) * Math.cos(rad(degrees)), Math.sin(rad(degrees))]
/** A smooth step from 0 at `from` to 1 at `to`. */
export const gently = (from, to, value) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t) }
/** The larger of two numbers, with the corner between them rounded off. */
export const atLeast = (a, b, soft = 0.03) => (a + b + Math.hypot(a - b, soft)) / 2
/** A push-up. The body goes from `top` to `low`, in degrees from the floor, about the ankles. */
export function plank(k, extra = {}, { top = 18.2, low = 5.2, ankle = [-0.72, onToes(72)] } = {}) {
  const angle = mix(top, low, k); const along2 = [Math.cos(rad(angle)), Math.sin(rad(angle))]
  return { hip: [ankle[0] + along2[0] * 0.845, ankle[1] + along2[1] * 0.845], lean: 90 - angle, feet: [...ankle, 0.1], toes: -72, knee: [0, -1, 0], hands: [0.53, 0.029, 0.27], flat: true, elbow: [-1, 0.6, 0.7], ...extra }
}
/** Hanging from a bar and pulling up to it. `lift` raises both ends, for a grip so wide that the arms reach less far down. */
export function hangFrom(k, z, elbow, lift = 0) { const loose = 0.04 * (1 - Math.min(1, k * 2)) ** 2; return { shrug: loose, hip: [mix(-0.06, -0.16, trail(k)), mix(1.16 + lift, 1.6, k) - loose], lean: mix(0, -10, k), feet: [mix(-0.22, -0.36, k), mix(0.42 + lift, 0.88, k) - loose, 0.09], toes: -60, knee: [1, 0.1, 0], hands: [0, 2.25, z], elbow, props: [{ type: 'rig', y: 2.25 }] } }
export function lunge(k, back, hips, props = []) { const body = { hip: hips, lean: mix(2, 10, k) }; return { ...STAND, ...body, feet: [0.1, BONES.ankle, 0.1], left: { feet: [back[0], back[1], 0.1], toes: back[2], knee: [0.5, -1, 0] }, hands: hang(body, torso(body).shoulder[0] + 0.02, 0.27), dumbbells: 'x', props } }

/** Like `near`, for a chest that may be twisted, with `out` metres to the side. Side -1 gives the point for `left`. */
export const beside = (body, f, u, out, side = 1) => { const { shoulder, up } = torso(body); const { facing, across } = chestAxes(body); const at = [...shoulder, 0].map((value, i) => value + facing[i] * f + (up[i] || 0) * u + across[i] * out * side); return [at[0], at[1], at[2] * side] }
/** A direction given in the axes of a twisted chest. */
export const aim = (body, f, u, out, side = 1) => { const { up } = torso(body); const { facing, across } = chestAxes(body); const way = [0, 1, 2].map((i) => facing[i] * f + (up[i] || 0) * u + across[i] * out * side); return [way[0], way[1], way[2] * side] }
/** A direction for the elbow, given in the body's own front, up and outward. */
export const toward = (body, f, u, out) => { const { front, up } = torso(body); return [front[0] * f + up[0] * u, front[1] * f + up[1] * u, out] }
/** A handle on a machine arm that swings about a pivot, with angles as in `turn`. */
export const swing = (pivot, radius, degrees, z) => [pivot[0] + radius * Math.sin(rad(degrees)), pivot[1] - radius * Math.cos(rad(degrees)), z]

// Machines: links are round bars between two points and blocks are boxes, or cushions when the tone is `pad`. `both` mirrors them to the other side.
export const link = (a, b, r = 0.02, tone = 'steel', both = true) => ({ type: 'link', a, b, r, tone, both })
export const block = (at, size, tone = 'rubber', tilt = 0, both = false) => ({ type: 'block', at, size, tone, tilt, both })
export const roll = ([x, y], half = 0.21, r = 0.05) => link([x, y, -half], [x, y, half], r, 'pad', false)
export const cable = (hand, to, both = true) => [link(hand, to, 0.005, 'rubber', both), link([to[0], to[1], to[2] - 0.015], [to[0], to[1], to[2] + 0.015], 0.045, 'yellow', both)]
/** A handle beside a seat, to pull yourself down on: a bar along the seat with a stay at each end that runs in to `inner`, `drop` metres lower. */
export const rail = ([x, y, z], inner = 0.15, drop = 0.06) => [link([x - 0.075, y, z], [x + 0.075, y, z], 0.014), ...[-0.075, 0.075].map((end) => link([x + end, y, z], [x + end, y - drop, inner], 0.012))]
export const grip = ([x, y, z], inner = 0.06, outer = 0.06) => link([x, y, z - inner], [x, y, z + outer], 0.014)
/** A cushion under or behind the body: from `s` metres up the spine line from the hip, `gap` metres off it. Negative gaps are in front. */
export const along3 = ({ hip, lean }, s, gap) => { const up = along(lean); return [hip[0] + up[0] * s - up[1] * gap, hip[1] + up[1] * s + up[0] * gap, 0] }
export const support = (body, from, to, gap = 0.145, width = 0.29) => block(along3(body, (from + to) / 2, gap), [to - from, 0.07, width], 'pad', 90 - body.lean)

/** `to`, or where a limb from `from` stops short of it. */
export const atMost = (from, to, reach = 0.6) => { const long = Math.hypot(...to.map((value, i) => value - from[i])); return mix(from, to, Math.min(1, reach / long)) }

/** Runs smoothly through poses given as [time, pose], without overshooting any of them. A loop ends where it starts. With `ease` false it does not slow down at the ends, for movements that `k` already eases. */
export function through(k, keys, loop = false, ease = true) {
  const times = keys.map(([time]) => time); const last = times.length - 1; let i = 0; while (i < last - 1 && k > times[i + 1]) i++
  const wide = times[i + 1] - times[i]; const t = Math.min(1, Math.max(0, (k - times[i]) / wide))
  const number = (values) => {
    const slope = (n) => (values[n + 1] - values[n]) / (times[n + 1] - times[n])
    const speed = (n) => { if (!loop && (n === 0 || n === last)) return ease ? 0 : slope(n === 0 ? 0 : last - 1); const a = slope(n === 0 ? last - 1 : n - 1), b = slope(n === last ? 0 : n); return a * b <= 0 ? 0 : 2 * a * b / (a + b) }
    return values[i] * (1 + 2 * t) * (1 - t) ** 2 + speed(i) * wide * t * (1 - t) ** 2 + values[i + 1] * t * t * (3 - 2 * t) - speed(i + 1) * wide * t * t * (1 - t)
  }
  const blend = (values) => typeof values[0] === 'number' ? number(values) : Array.isArray(values[0]) ? values[0].map((_, n) => blend(values.map((value) => value[n]))) : Object.fromEntries(Object.keys(values[0]).map((key) => [key, blend(values.map((value) => value[key]))]))
  return blend(keys.map(([, pose]) => pose))
}

export const DECLINE = { hip: [0.2, 0.62], lean: -110, feet: [0.71, 0.36, 0.12], toes: -8, knee: [0.4, 1, 0.05] }
export const DECLINE_BENCH = [support(DECLINE, -0.2, 0.78, 0.148), roll([0.51, 0.594]), roll([0.8, 0.43]), link([0.51, 0.594, 0], [0.8, 0.43, 0], 0.018, 'steel', false), block([0.53, 0.29, 0], [0.06, 0.58, 0.06]), block([-0.36, 0.13, 0], [0.06, 0.26, 0.06]), block([0.08, 0.02, 0], [1.1, 0.04, 0.06]), block([0.56, 0.02, 0], [0.06, 0.04, 0.42]), block([-0.4, 0.02, 0], [0.06, 0.04, 0.42])]
export const CHAIR = { type: 'chair', x: -0.02, height: 0.46 }
/** A weight stack: a frame with plates in it. */
export const stack = (x, height = 1.75) => [block([x, height / 2, 0.24], [0.07, height, 0.05], 'rubber', 0, true), block([x, height - 0.03, 0], [0.09, 0.06, 0.53]), block([x, 0.03, 0], [0.34, 0.06, 0.6]), block([x, 0.33, 0], [0.12, 0.54, 0.36], 'steel')]
/** Two cable columns, one on each side. */
export const columns = (x, z, height) => [block([x, height / 2, z], [0.09, height, 0.1], 'rubber', 0, true), block([x, 0.02, z], [0.44, 0.04, 0.34], 'rubber', 0, true), block([x, height - 0.03, 0], [0.09, 0.06, 2 * z])]
/** A press or row machine: arms hang from an overhead beam on a weight stack and the hands hold their ends. */
export const hanging = (pivot, hand, x) => [...stack(x, pivot[1] + 0.04), link([pivot[0], pivot[1], -0.47], [pivot[0], pivot[1], 0.47], 0.025, 'steel', false), block([(x + pivot[0]) / 2, pivot[1], 0.24], [Math.abs(x - pivot[0]), 0.05, 0.05], 'rubber', 0, true), link([pivot[0], pivot[1], hand[2] + 0.09], [hand[0], hand[1], hand[2] + 0.09]), grip(hand, 0.05, 0.1)]
export const crossed = (body) => ({ hands: [...near(body, 0.15, -0.09), -0.05], elbow: toward(body, 0.35, -1, 0.6), left: { hands: [...near(body, 0.19, -0.13), -0.05], elbow: toward(body, 0.35, -1, 0.6) } })
/** Legs of a seated hip machine, opened by an angle. The pads press on the outside or the inside of the knees. */
export function opened(angle, outside) {
  const c = Math.cos(rad(angle)), s = Math.sin(rad(angle)); const hip = [-0.05, 0.57]; const at = (d, off, y) => [hip[0] + c * d - s * off, y, BONES.hipHalf + s * d + c * off]; const off = outside ? 0.115 : -0.115
  return { ...SEAT, feet: at(0.47, 0, 0.17), knee: [c, 1.6, s], turnout: angle, hands: [-0.13, 0.52, 0.28], elbow: [-1, 0, 0.3], view: 1.1, wide: 1.2, props: [CHAIR, ...rail([-0.13, 0.52, 0.28], 0.175), ...stack(-0.6, 1.4), link(at(0.26, off, 0.57), at(0.46, off, 0.57), 0.05, 'pad'), link(at(0.36, off, 0.52), at(0.36, off, 0.3)), link(at(0.36, off, 0.3), [hip[0], 0.3, 0.1]), link([hip[0], 0.3, 0.1], [hip[0], 0.3, 0], 0.03), link(at(0.46, 0, 0.068), at(0.6, 0, 0.068), 0.022), link(at(0.36, off, 0.3), at(0.53, off, 0.068), 0.016), link(at(0.53, off, 0.068), at(0.53, 0, 0.068), 0.016)] }
}

/** Lifts the +z side of a body part by some degrees. The axes are its front, its up and its way out to +z. */
const tilted = ([front, up, out], degrees = 0) => { const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)); return [front, up.map((value, i) => value * c - out[i] * s), out.map((value, i) => value * c + up[i] * s)] }
/** Turns a body part about its own up, bringing the +z side forward. */
const turned = ([front, up, out], degrees = 0) => { const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)); return [front.map((value, i) => value * c - out[i] * s), up, front.map((value, i) => value * s + out[i] * c)] }
/** The trunk in space: hips, waist and shoulders, with the axes of the pelvis and the chest. */
export function skeleton(pose) {
  const axes = (degrees) => { const [x, y] = along(degrees); return [[y, -x, 0], [x, y, 0], [0, 0, 1]] }; const from = (point, way, far) => point.map((value, i) => value + way[i] * far)
  const pelvis = tilted(turned(axes(pose.lean), pose.turnHips), pose.tip), chest = tilted(turned(axes(pose.lean + (pose.bend || 0)), pose.twist), pose.list)
  const middle = [...pose.hip, pose.side || 0]; const waist = from(middle, pelvis[1], BONES.waist); const shoulder = from(waist, chest[1], BONES.chest + (pose.shrug || 0))
  return { middle, pelvis, waist, chest, shoulder, hips: [1, -1].map((side) => from(middle, pelvis[2], BONES.hipHalf * side)), shoulders: [1, -1].map((side) => from(from(shoulder, chest[2], BONES.shoulderHalf * side), chest[0], pose.reach || 0)) }
}

const subtract = (a, b) => a.map((value, index) => value - b[index]); const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0); const length = (a) => Math.hypot(...a)
const EASE = 0.008 // metres
/** Two-bone joint: where the knee or elbow goes so that both bones keep their length. `short` is how far the target was out of reach. */
export function bendJoint(root, target, first, second, pole) {
  const line = subtract(target, root); const full = length(line); const soft = first + second - EASE
  // A limb slows down just before it is straight, because a joint that locks out at full speed snaps.
  const reach = Math.max(Math.abs(first - second) + 1e-4, full < soft ? full : soft + EASE * (1 - Math.exp((soft - full) / EASE))); const unit = line.map((value) => value / full)
  const forward = (first ** 2 - second ** 2 + reach ** 2) / (2 * reach); const out = Math.sqrt(Math.max(0, first ** 2 - forward ** 2))
  let side = subtract(pole, unit.map((value) => value * dot(pole, unit))); const size = length(side) || 1; side = side.map((value) => value / size)
  return { joint: root.map((value, index) => value + unit[index] * forward + side[index] * out), side, end: root.map((value, index) => value + unit[index] * reach), short: Math.abs(full - reach) }
}
