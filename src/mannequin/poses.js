// How the mannequin moves. Pure maths with no drawing, so every movement can be tested.
// Metres. x points forward, y up and z to the side. Poses are built for one side and mirrored unless they set `left`.
// lean: 0 stands upright, 90 lies face down, -90 lies face up. k runs from the start of a repetition (0) to its far end (1).
export const BONES = { thigh: 0.43, shin: 0.42, upperArm: 0.29, forearm: 0.33, waist: 0.2, chest: 0.3, hipHalf: 0.1, shoulderHalf: 0.19, ankle: 0.08 }
const rad = (degrees) => degrees * Math.PI / 180
const mix = (a, b, k) => Array.isArray(a) ? a.map((value, index) => mix(value, b[index], k)) : a + (b - a) * k
const along = (degrees) => [Math.sin(rad(degrees)), Math.cos(rad(degrees))]

/** Middle of the shoulders for a hip position and lean, plus the body's own up and front directions there. */
function torso({ hip, lean, bend = 0, shrug = 0 }) {
  const low = along(lean), up = along(lean + bend); const waist = [hip[0] + low[0] * BONES.waist, hip[1] + low[1] * BONES.waist]
  return { waist, up, front: [up[1], -up[0]], shoulder: [waist[0] + up[0] * (BONES.chest + shrug), waist[1] + up[1] * (BONES.chest + shrug)] }
}
/** Which way the chest faces and where its +z side points. A twist turns it about the spine, bringing the +z shoulder forward. */
function chestAxes(body) { const { front } = torso(body); const c = Math.cos(rad(body.twist || 0)), s = Math.sin(rad(body.twist || 0)); return { facing: [front[0] * c, front[1] * c, -s], across: [front[0] * s, front[1] * s, c] } }
/** A point beside the shoulder: `f` metres to the front of the body and `u` metres up along it. */
const near = (body, f, u) => { const { shoulder, front, up } = torso(body); return [shoulder[0] + front[0] * f + up[0] * u, shoulder[1] + front[1] * f + up[1] * u] }
/** Straight arms holding something at a given x, hanging straight down. */
const hang = (body, x, z = 0.24) => { const { shoulder } = torso(body); const side = z - BONES.shoulderHalf; return [x, shoulder[1] - Math.sqrt(0.615 ** 2 - (x - shoulder[0]) ** 2 - side ** 2), z] }
/** A hand turning about an elbow that stays put. 0 is straight down, 90 forward, 180 up. */
const turn = (elbow, degrees, z = 0.2) => [elbow[0] + BONES.forearm * Math.sin(rad(degrees)), elbow[1] - BONES.forearm * Math.cos(rad(degrees)), z]

const FEET = [0, BONES.ankle, 0.14]
const STAND = { hip: [0, 0.925], lean: 0, feet: FEET, knee: [1, 0, 0.15], elbow: [-1, -0.2, 0.2] }
const BENCH = { type: 'bench', x: -0.12, length: 1.15, height: 0.45 }
const LIE = { hip: [0.2, 0.56], lean: -90, feet: [0.52, BONES.ankle, 0.27], knee: [0.6, 1, 0.2] }
const INCLINE = { hip: [0.12, 0.57], lean: -52, feet: [0.55, BONES.ankle, 0.25], knee: [0.6, 1, 0.2] }
const INCLINE_BENCH = { type: 'incline', x: 0.1, height: 0.46, lean: -52 }
const SEAT = { hip: [-0.05, 0.57], lean: -6, feet: [0.4, BONES.ankle, 0.2], knee: [0.6, 1, 0.1] }
const HINGE = { hip: [-0.24, 0.84], lean: 70, feet: FEET, knee: [1, 0, 0.1] }
const hinge = (k, lean = 70) => ({ ...STAND, hip: [mix(0, -0.26, lead(k)), mix(0.92, 0.85, k)], lean: mix(2, lean, k) })
const onBack = (body) => near(body, -0.09, 0.035)

/** Runs ahead of k and settles at the end, so one part of the body can lead another. */
const lead = (k) => 1 - (1 - k) ** 1.4, trail = (k) => k ** 1.3
function squat(k, depth, lean, feet = [0, BONES.ankle, 0.17], knee = [1, 0, 0.35]) { return { ...STAND, hip: [mix(0, depth[0], lead(k)), mix(0.92, depth[1], k)], lean: mix(3, lean, lead(k)), feet, knee } }
function press(body, z, low, elbow, prop) { return (k) => { const { shoulder } = torso(body); const top = Math.sqrt(0.61 ** 2 - (z[0] - BONES.shoulderHalf) ** 2); return { ...body, hands: mix([shoulder[0] + 0.03, shoulder[1] + top, z[0]], [...near(body, ...low), z[1]], k), elbow, ...prop } } }
function fly(body, prop) { return (k) => { const { shoulder } = torso(body); const angle = rad(mix(4, 82, k)); return { ...body, hands: [shoulder[0] + 0.02, shoulder[1] + 0.57 * Math.cos(angle), BONES.shoulderHalf + 0.57 * Math.sin(angle)], elbow: [0.2, -1, 0.1], ...prop } } }
function curl(prop, z = 0.21) { return (k) => { const swung = rad(8 * trail(k)); const elbow = [0.29 * Math.sin(swung), STAND.hip[1] + 0.5 - 0.29 * Math.cos(swung)]; return { ...STAND, hands: turn(elbow, mix(8, 138, k), z), elbow: [-1, -0.3, 0], ...prop } } }
function plank(k, extra = {}) {
  const angle = mix(22.5, 6, k); const ankle = [-0.72, 0.13]; const along2 = [Math.cos(rad(angle)), Math.sin(rad(angle))]
  return { hip: [ankle[0] + along2[0] * 0.845, ankle[1] + along2[1] * 0.845], lean: 90 - angle, feet: [...ankle, 0.1], toes: -72, knee: [0, -1, 0], hands: [0.53, 0.035, 0.27], flat: true, elbow: [-1, 0.6, 0.7], ...extra }
}
function hangFrom(k, z, elbow) { const loose = 0.04 * (1 - Math.min(1, k * 2)) ** 2; return { shrug: loose, hip: [mix(-0.06, -0.16, trail(k)), mix(1.16, 1.6, k) - loose], lean: mix(0, -10, k), feet: [mix(-0.22, -0.36, k), mix(0.42, 0.88, k) - loose, 0.09], toes: -60, knee: [1, 0.1, 0], hands: [0, 2.25, z], elbow, props: [{ type: 'rig', y: 2.25 }] } }
function lunge(k, back, hips, props = []) { const body = { hip: hips, lean: mix(2, 10, k) }; return { ...STAND, ...body, feet: [0.1, BONES.ankle, 0.1], left: { feet: [back[0], back[1], 0.1], toes: back[2], knee: [0.5, -1, 0] }, hands: hang(body, torso(body).shoulder[0] + 0.02, 0.27), dumbbells: 'x', props } }

/** Like `near`, for a chest that may be twisted, with `out` metres to the side. Side -1 gives the point for `left`. */
const beside = (body, f, u, out, side = 1) => { const { shoulder, up } = torso(body); const { facing, across } = chestAxes(body); const at = [...shoulder, 0].map((value, i) => value + facing[i] * f + (up[i] || 0) * u + across[i] * out * side); return [at[0], at[1], at[2] * side] }
/** A direction given in the axes of a twisted chest. */
const aim = (body, f, u, out, side = 1) => { const { up } = torso(body); const { facing, across } = chestAxes(body); const way = [0, 1, 2].map((i) => facing[i] * f + (up[i] || 0) * u + across[i] * out * side); return [way[0], way[1], way[2] * side] }
/** A direction for the elbow, given in the body's own front, up and outward. */
const toward = (body, f, u, out) => { const { front, up } = torso(body); return [front[0] * f + up[0] * u, front[1] * f + up[1] * u, out] }
/** A handle on a machine arm that swings about a pivot, with angles as in `turn`. */
const swing = (pivot, radius, degrees, z) => [pivot[0] + radius * Math.sin(rad(degrees)), pivot[1] - radius * Math.cos(rad(degrees)), z]

// Machines: links are round bars between two points and blocks are boxes, or cushions when the tone is `pad`. `both` mirrors them to the other side.
const link = (a, b, r = 0.02, tone = 'steel', both = true) => ({ type: 'link', a, b, r, tone, both })
const block = (at, size, tone = 'rubber', tilt = 0, both = false) => ({ type: 'block', at, size, tone, tilt, both })
const roll = ([x, y], half = 0.21, r = 0.05) => link([x, y, -half], [x, y, half], r, 'pad', false)
const cable = (hand, to, both = true) => [link(hand, to, 0.005, 'rubber', both), link([to[0], to[1], to[2] - 0.015], [to[0], to[1], to[2] + 0.015], 0.045, 'yellow', both)]
const grip = ([x, y, z], inner = 0.06, outer = 0.06) => link([x, y, z - inner], [x, y, z + outer], 0.014)
/** A cushion under or behind the body: from `s` metres up the spine line from the hip, `gap` metres off it. Negative gaps are in front. */
const along3 = ({ hip, lean }, s, gap) => { const up = along(lean); return [hip[0] + up[0] * s - up[1] * gap, hip[1] + up[1] * s + up[0] * gap, 0] }
const support = (body, from, to, gap = 0.145, width = 0.29) => block(along3(body, (from + to) / 2, gap), [to - from, 0.07, width], 'pad', 90 - body.lean)

/** Runs smoothly through poses given as [time, pose], without overshooting any of them. A loop ends where it starts. */
function through(k, keys, loop = false) {
  const times = keys.map(([time]) => time); const last = times.length - 1; let i = 0; while (i < last - 1 && k > times[i + 1]) i++
  const wide = times[i + 1] - times[i]; const t = Math.min(1, Math.max(0, (k - times[i]) / wide))
  const number = (values) => {
    const slope = (n) => (values[n + 1] - values[n]) / (times[n + 1] - times[n])
    const speed = (n) => { if (!loop && (n === 0 || n === last)) return 0; const a = slope(n === 0 ? last - 1 : n - 1), b = slope(n === last ? 0 : n); return a * b <= 0 ? 0 : 2 * a * b / (a + b) }
    return values[i] * (1 + 2 * t) * (1 - t) ** 2 + speed(i) * wide * t * (1 - t) ** 2 + values[i + 1] * t * t * (3 - 2 * t) - speed(i + 1) * wide * t * t * (1 - t)
  }
  const blend = (values) => typeof values[0] === 'number' ? number(values) : Array.isArray(values[0]) ? values[0].map((_, n) => blend(values.map((value) => value[n]))) : Object.fromEntries(Object.keys(values[0]).map((key) => [key, blend(values.map((value) => value[key]))]))
  return blend(keys.map(([, pose]) => pose))
}

const DECLINE = { hip: [0.2, 0.62], lean: -110, feet: [0.71, 0.36, 0.12], toes: -8, knee: [0.4, 1, 0.05] }
const DECLINE_BENCH = [support(DECLINE, -0.36, 0.78), roll([0.655, 0.665]), roll([0.8, 0.425]), link([0.655, 0.665, 0], [0.8, 0.425, 0], 0.018, 'steel', false), block([0.56, 0.3, 0], [0.06, 0.6, 0.06]), block([-0.36, 0.13, 0], [0.06, 0.26, 0.06]), block([0.08, 0.02, 0], [1.1, 0.04, 0.06]), block([0.56, 0.02, 0], [0.06, 0.04, 0.42]), block([-0.4, 0.02, 0], [0.06, 0.04, 0.42])]
const CHAIR = { type: 'chair', x: -0.02, height: 0.46 }
/** A weight stack: a frame with plates in it. */
const stack = (x, height = 1.75) => [block([x, height / 2, 0.24], [0.07, height, 0.05], 'rubber', 0, true), block([x, height - 0.03, 0], [0.09, 0.06, 0.53]), block([x, 0.03, 0], [0.34, 0.06, 0.6]), block([x, 0.33, 0], [0.12, 0.54, 0.36], 'steel')]
/** Two cable columns, one on each side. */
const columns = (x, z, height) => [block([x, height / 2, z], [0.09, height, 0.1], 'rubber', 0, true), block([x, 0.02, z], [0.44, 0.04, 0.34], 'rubber', 0, true), block([x, height - 0.03, 0], [0.09, 0.06, 2 * z])]
/** A press or row machine: arms hang from an overhead beam on a weight stack and the hands hold their ends. */
const hanging = (pivot, hand, x) => [...stack(x, pivot[1] + 0.04), link([pivot[0], pivot[1], -0.47], [pivot[0], pivot[1], 0.47], 0.025, 'steel', false), block([(x + pivot[0]) / 2, pivot[1], 0.24], [Math.abs(x - pivot[0]), 0.05, 0.05], 'rubber', 0, true), link([pivot[0], pivot[1], hand[2] + 0.09], [hand[0], hand[1], hand[2] + 0.09]), grip(hand, 0.05, 0.1)]
const crossed = (body) => ({ hands: [...near(body, 0.15, -0.09), -0.05], elbow: toward(body, 0.35, -1, 0.6), left: { hands: [...near(body, 0.19, -0.13), -0.05], elbow: toward(body, 0.35, -1, 0.6) } })
/** Legs of a seated hip machine, opened by an angle. The pads press on the outside or the inside of the knees. */
function opened(angle, outside) {
  const c = Math.cos(rad(angle)), s = Math.sin(rad(angle)); const hip = [-0.05, 0.57]; const at = (d, off, y) => [hip[0] + c * d - s * off, y, BONES.hipHalf + s * d + c * off]; const off = outside ? 0.115 : -0.115
  return { ...SEAT, feet: at(0.47, 0, 0.17), knee: [c, 1.6, s], turnout: angle, hands: [-0.03, 0.55, 0.27], elbow: [-1, 0, 0.3], view: 1.1, wide: 1.2, props: [CHAIR, ...stack(-0.6, 1.4), link(at(0.26, off, 0.57), at(0.46, off, 0.57), 0.05, 'pad'), link(at(0.36, off, 0.52), at(0.36, off, 0.3)), link(at(0.36, off, 0.3), [hip[0], 0.3, 0.1]), link([hip[0], 0.3, 0.1], [hip[0], 0.3, 0], 0.03), link(at(0.46, 0, 0.075), at(0.6, 0, 0.075), 0.022), link(at(0.36, off, 0.3), at(0.5, 0, 0.075), 0.016)] }
}

const MOVES = {
  Squat: (k) => { const body = squat(k, [-0.29, 0.5], 40); const bar = onBack(body); return { ...body, bar, hands: [...bar, 0.36], elbow: [-0.6, -1, 0.2] } },
  'Front squat': (k) => { const body = squat(k, [-0.23, 0.48], 20); const bar = near(body, 0.12, 0.04); return { ...body, bar, hands: [...bar, 0.25], elbow: [1, -0.25, 0.1] } },
  'Goblet squat': (k) => { const body = squat(k, [-0.23, 0.47], 20); return { ...body, hands: [...near(body, 0.2, -0.13), 0.06], elbow: [0.1, -1, 0.35], single: 'y' } },
  Deadlift: (k) => { const body = { ...STAND, hip: [mix(-0.35, 0, k), mix(0.575, 0.92, lead(k))], lean: mix(57, 0, trail(k)), feet: [-0.05, BONES.ankle, 0.12] }; const hands = hang(body, 0.09, 0.27); return { ...body, hands, bar: hands } },
  'Sumo deadlift': (k) => { const body = { ...STAND, hip: [mix(-0.24, 0, k), mix(0.56, 0.87, lead(k))], lean: mix(47, 0, trail(k)), feet: [0, BONES.ankle, 0.4], knee: [0.8, 0, 1], turnout: 38 }; const hands = hang(body, 0.09, 0.14); return { ...body, hands, bar: hands } },
  'Romanian deadlift': (k) => { const body = hinge(k, 72); const hands = hang(body, 0.11, 0.25); return { ...body, hands, bar: hands } },
  'Good morning': (k) => { const body = hinge(k, 66); const bar = onBack(body); return { ...body, bar, hands: [...bar, 0.36], elbow: [-0.5, -1, 0.1] } },
  'Hip thrust': (k) => { const angle = mix(-36, 0, k); const hip = [-0.43 + 0.5 * Math.cos(rad(angle)), 0.55 + 0.5 * Math.sin(rad(angle))]; const body = { hip, lean: -90 - angle }; const bar = [hip[0], hip[1] + 0.15]; return { ...body, feet: [0.5, BONES.ankle, 0.17], knee: [0.3, 1, 0.2], bar, hands: [...bar, 0.31], elbow: [0, -0.4, 1], props: [{ type: 'bench', x: -0.55, length: 0.34, height: 0.45, wide: true }] } },
  'Reverse lunge': (k) => lunge(k, mix([0, BONES.ankle, 0], [-0.62, 0.2, -52], k), mix([0.04, 0.915], [-0.16, 0.53], k)),
  'Bulgarian split squat': (k) => lunge(k, [-0.66, 0.53, -100], mix([-0.02, 0.85], [-0.15, 0.55], k), [{ type: 'bench', x: -0.72, length: 0.34, height: 0.45, wide: true }]),
  'Leg press': (k) => { const hip = [-0.3, 0.42]; const reach = mix(0.8, 0.47, k); const ankle = [hip[0] + reach * 0.75, hip[1] + reach * 0.66]; return { hip, lean: -48, feet: [...ankle, 0.15], toes: 132, knee: [-1, 1, 0.3], hands: [-0.2, 0.36, 0.33], elbow: [-1, 0, 0.3], props: [{ type: 'sled', at: ankle, lean: -48, hip }] } },
  'Leg extension': (k) => { const hip = [-0.2, 0.62]; const angle = rad(mix(-8, 82, k)); const ankle = [hip[0] + 0.43 + 0.42 * Math.sin(angle), hip[1] - 0.42 * Math.cos(angle)]; return { hip, lean: -10, feet: [...ankle, 0.1], toes: mix(0, 75, k), knee: [0.2, 1, 0], hands: [-0.12, 0.55, 0.27], elbow: [-1, 0, 0.3], props: [{ type: 'chair', x: -0.12, height: 0.51 }, { type: 'pad', at: [ankle[0] + 0.07 * Math.cos(angle), ankle[1] + 0.07 * Math.sin(angle) + 0.05] }] } },
  'Leg curl': (k) => { const hip = [0, 0.62]; const angle = rad(mix(4, 112, k)); const ankle = [hip[0] - 0.43 - 0.42 * Math.cos(angle), hip[1] + 0.42 * Math.sin(angle)]; return { hip, lean: 90, feet: [...ankle, 0.1], toes: mix(-95, -165, k) - 20, knee: [-0.2, -1, 0], hands: [0.72, 0.4, 0.2], elbow: [0, -0.3, 1], props: [{ type: 'bench', x: 0.12, length: 1.12, height: 0.5 }, { type: 'pad', at: [ankle[0] + 0.07 * Math.sin(angle), ankle[1] + 0.07 * Math.cos(angle)] }] } },
  'Calf raise': (k) => { const lift = rad(mix(0, 34, k)); const ankle = [0.12 - 0.12 * Math.cos(lift) + 0.055 * Math.sin(lift), 0.025 + 0.055 * Math.cos(lift) + 0.12 * Math.sin(lift)]; const body = { ...STAND, hip: [0.01, ankle[1] + 0.847], feet: [...ankle, 0.1], toes: mix(0, -34, k) }; const bar = onBack(body); return { ...body, bar, hands: [...bar, 0.36], elbow: [-0.5, -1, 0.1] } },

  'Barbell bench press': (k) => { const pose = press(LIE, [0.35, 0.36], [0.17, -0.12], [0.5, -1, 0.9], { props: [BENCH] })(k); return { ...pose, bar: pose.hands } },
  'Close-grip bench press': (k) => { const pose = press(LIE, [0.2, 0.2], [0.17, -0.16], [1, -0.6, 0.25], { props: [BENCH] })(k); return { ...pose, bar: pose.hands } },
  'Dumbbell bench press': press(LIE, [0.21, 0.38], [0.13, -0.08], [0.4, -1, 0.8], { dumbbells: 'z', props: [BENCH] }),
  'Dumbbell fly': fly(LIE, { dumbbells: 'x', props: [BENCH] }),
  'Incline barbell bench press': (k) => { const pose = press(INCLINE, [0.35, 0.36], [0.17, -0.05], [0.3, -1, 0.8], { props: [INCLINE_BENCH] })(k); return { ...pose, bar: pose.hands } },
  'Incline dumbbell press': press(INCLINE, [0.21, 0.38], [0.13, -0.02], [0.2, -1, 0.7], { dumbbells: 'z', props: [INCLINE_BENCH] }),
  'Incline dumbbell fly': fly(INCLINE, { dumbbells: 'x', props: [INCLINE_BENCH] }),
  'Push-up': (k) => plank(k),

  'Pull-up': (k) => hangFrom(k, 0.36, [0.1, -1, 0.7]),
  'Chin-up': (k) => hangFrom(k, 0.18, [1, -1, 0.1]),
  'Barbell row': (k) => { const body = { ...HINGE, lean: 62 }; const low = hang(body, 0.16, 0.27); const hands = mix(low, [...near(body, 0.17, -0.3), 0.27], k); return { ...body, hands, bar: hands, elbow: [-0.6, 1, 0.3] } },
  'Dumbbell row': (k) => { const body = { hip: [-0.18, 0.9], lean: 79 }; return { ...body, feet: [-0.22, BONES.ankle, 0.27], knee: [1, 0, 0.1], hands: mix([0.33, 0.43, 0.23], [0.08, 0.83, 0.23], k), elbow: [-0.6, 1, 0.1], dumbbells: 'x', left: { feet: [-0.58, 0.52, 0.1], toes: -178, knee: [0.3, -1, 0], hands: [0.38, 0.49, 0.16], elbow: [-1, 0, 0.3], flat: true, empty: true }, props: [{ ...BENCH, x: 0.02, z: -0.13, length: 1.2 }] } },
  'Lat pulldown': (k) => { const body = { ...SEAT, hip: [-0.05, 0.6], lean: mix(-2, -14, k) }; const { shoulder } = torso(body); const hands = mix([shoulder[0] + 0.12, shoulder[1] + 0.555, 0.4], [...near(body, 0.14, 0.02), 0.4], k); return { ...body, hands, handle: [hands[0], hands[1], 0.5], elbow: [0, -1, 0.4], cable: [0.12, 2.12], props: [{ type: 'stool', x: -0.05, height: 0.49 }, { type: 'tower', x: 0.62, y: 2.12, to: 0.12 }] } },
  'Seated cable row': (k) => { const body = { hip: [-0.25, 0.5], lean: mix(12, -5, k) }; const { shoulder } = torso(body); const hands = mix([shoulder[0] + 0.57, shoulder[1] - 0.2, 0.09], [...near(body, 0.2, -0.27), 0.09], k); return { ...body, feet: [0.45, 0.32, 0.13], toes: 68, knee: [0.1, 1, 0.1], hands, handle: [hands[0], hands[1], 0.11], elbow: [-1, -0.5, 0.25], cable: [0.86, 0.72], props: [{ type: 'bench', x: -0.3, length: 0.62, height: 0.39 }, { type: 'plate', at: [0.53, 0.33] }, { type: 'tower', x: 0.9, y: 1.3 }] } },
  'Face pull': (k) => { const body = { ...STAND, lean: -3 }; const hands = mix([0.55, 1.46, 0.08], [0.15, 1.56, 0.27], k); return { ...body, hands, rope: true, elbow: [-0.4, 0.15, 1], cable: [0.95, 1.55], props: [{ type: 'tower', x: 1.0, y: 1.95 }] } },

  'Overhead press': (k) => { const hands = mix([0.14, 1.46, 0.27], [0.02, 2.02, 0.27], k); return { ...STAND, hands, bar: hands, elbow: [0.5, -1, 0.2] } },
  'Dumbbell shoulder press': (k) => { const { shoulder } = torso(SEAT); return { ...SEAT, hands: mix([shoulder[0] + 0.05, shoulder[1] + 0.07, 0.42], [shoulder[0] + 0.03, shoulder[1] + 0.6, 0.24], k), elbow: [0.15, -1, 0.5], dumbbells: 'z', props: [{ type: 'chair', x: -0.02, height: 0.46 }] } },
  'Lateral raise': (k) => { const angle = rad(mix(9, 86, k)); return { ...STAND, hands: [0.06, 1.425 - 0.6 * Math.cos(angle), 0.19 + 0.6 * Math.sin(angle)], elbow: [-1, 0.2, 0], dumbbells: 'x' } },
  'Front raise': (k) => { const angle = rad(mix(6, 90, k)); return { ...STAND, hands: [0.02 + 0.6 * Math.sin(angle), 1.425 - 0.6 * Math.cos(angle), 0.2], elbow: [-0.6, -0.5, 0.6], dumbbells: 'z' } },
  'Rear delt fly': (k) => { const { shoulder } = torso(HINGE); const angle = rad(mix(-4, 80, k)); return { ...HINGE, hands: [shoulder[0] + 0.03, shoulder[1] - 0.57 * Math.cos(angle), 0.19 + 0.57 * Math.sin(angle)], elbow: [-0.6, 0.6, 0.6], dumbbells: 'x' } },
  'Upright row': (k) => { const hands = mix([0.12, 0.83, 0.22], [0.14, 1.3, 0.22], k); return { ...STAND, hands, bar: hands, elbow: [0, 0.5, 1] } },
  'Barbell shrug': (k) => { const body = { ...STAND, shrug: mix(0, 0.07, k) }; const hands = hang(body, 0.12, 0.27); return { ...body, hands, bar: hands } },
  'Dumbbell shrug': (k) => { const body = { ...STAND, shrug: mix(0, 0.07, k) }; return { ...body, hands: hang(body, 0.02, 0.27), dumbbells: 'x' } },

  'Biceps curl': curl({ dumbbells: 'z' }, 0.24),
  'Hammer curl': curl({ dumbbells: 'forearm' }, 0.22),
  'Barbell curl': (k) => { const pose = curl({}, 0.23)(k); return { ...pose, bar: pose.hands } },
  'Skull crusher': (k) => { const { shoulder } = torso(LIE); const hands = turn([shoulder[0] - 0.05, shoulder[1] + 0.285], mix(180, 283, k), 0.2); return { ...LIE, hands, bar: hands, elbow: [0.2, 1, 0], props: [BENCH] } },
  'Overhead triceps extension': (k) => { const hands = turn([0.05, 1.425 + 0.28], mix(303, 187, k), 0.05); return { ...STAND, hands, elbow: [1, 0.7, 0.35], single: 'y' } },
  'Triceps pushdown': (k) => { const body = { ...STAND, lean: 7, hip: [-0.05, 0.92] }; const { shoulder } = torso(body); const hands = turn([shoulder[0], shoulder[1] - 0.285], mix(112, 8, k), 0.17); return { ...body, hands, handle: [hands[0], hands[1], 0.24], elbow: [-1, -0.2, 0], cable: [0.42, 2.0], props: [{ type: 'tower', x: 0.8, y: 2.0, to: 0.42 }] } },

  Crunch: (k) => { const body = { hip: [0.12, 0.12], lean: -90, bend: mix(0, 38, k) }; return { ...body, feet: [0.56, BONES.ankle, 0.13], knee: [0.3, 1, 0], hands: [...near(body, 0.03, 0.2), 0.12], elbow: [0, 0, 1] } },
  'Glute bridge': (k) => { const angle = mix(0, 30, k); return { hip: [-0.42 + 0.5 * Math.cos(rad(angle)), 0.12 + 0.5 * Math.sin(rad(angle))], lean: -90 - angle, feet: [0.42, BONES.ankle, 0.14], knee: [0.3, 1, 0], hands: [0.12, 0.04, 0.33], flat: true, elbow: [0, -0.2, 1] } },
  'Hanging leg raise': (k) => { const angle = rad(mix(0, 88, k)); const pose = hangFrom(0, 0.3, [0, -1, 0.4]); return { ...pose, lean: mix(0, -8, k), feet: [pose.hip[0] + 0.838 * Math.sin(angle), pose.hip[1] - 0.838 * Math.cos(angle), 0.08], toes: mix(-60, 25, k), knee: [1, 0.3, 0] } },
  'Hanging knee raise': (k) => { const angle = rad(mix(4, 98, k)); const pose = hangFrom(0, 0.3, [0, -1, 0.4]); const knee = [pose.hip[0] + 0.43 * Math.sin(angle), pose.hip[1] - 0.43 * Math.cos(angle)]; return { ...pose, lean: mix(0, -8, k), feet: [knee[0] - 0.42 * Math.sin(rad(12)), knee[1] - 0.41, 0.08], toes: -40, knee: [1, 0.3, 0] } },
  'Dead bug': (k) => { const bent = [0.57, 0.52, 0.1], long = [0.95, 0.2, 0.1], up = [-0.36, 0.72, 0.19], back = [-0.93, 0.24, 0.19]; return { hip: [0.14, 0.12], lean: -90, feet: mix(bent, long, k), toes: 70, knee: [0, 1, 0], hands: up, elbow: [0.4, 0, 0.6], left: { feet: bent, toes: 70, knee: [0, 1, 0], hands: mix(up, back, k), elbow: [0.4, 1, 0.3] } } },
  'Mountain climber': (k) => { const back = [-0.72, 0.13, 0.1], tucked = [0.02, 0.24, 0.1]; return plank(0, { feet: mix(tucked, back, k), toes: mix(-40, -72, k), knee: [1, -0.4, 0.1], left: { feet: mix(back, tucked, k), toes: mix(-72, -40, k), knee: [1, -0.4, 0.1] } }) },
  'Kettlebell swing': (k) => { const body = { ...STAND, hip: mix([-0.29, 0.78], [0, 0.925], k), lean: mix(58, -2, k), feet: [0, BONES.ankle, 0.2], knee: [1, 0, 0.2] }; const { shoulder } = torso(body); const angle = rad(mix(-24, 84, k)); return { ...body, hands: [shoulder[0] + 0.585 * Math.sin(angle), shoulder[1] - 0.585 * Math.cos(angle), 0.05], elbow: [-0.3, -0.4, 1], kettlebell: true } },

  'Decline dumbbell press': press(DECLINE, [0.21, 0.38], [0.13, -0.1], [0.4, -1, 0.8], { dumbbells: 'z', props: DECLINE_BENCH }),
  'Machine chest press': (k) => { const pivot = [0.3, 1.75]; const hands = swing(pivot, 0.75, mix(-17, 14, k), 0.27); return { ...SEAT, hands, elbow: [-0.3, -0.6, 1], view: 1.15, frame: [[-0.75, 1.75]], props: [CHAIR, ...hanging(pivot, hands, -0.62)] } },
  'Cable chest press': (k) => { const body = { ...STAND, hip: [0, 0.89], lean: 8 }; const { shoulder } = torso(body); const hands = mix([shoulder[0] + 0.1, shoulder[1] - 0.09, 0.4], [shoulder[0] + 0.57, shoulder[1] - 0.04, 0.15], k); return { ...body, feet: [0.26, BONES.ankle, 0.12], left: { feet: [-0.32, 0.12, 0.12], toes: -20 }, hands, elbow: [-0.6, -0.35, 0.5], view: 0.75, wide: 2.1, frame: [[-0.95, 1.9]], props: [...columns(-0.75, 0.85, 1.9), ...cable(hands, [-0.7, 1.3, 0.85]), grip(hands)] } },
  'Cable fly': (k) => { const body = { ...STAND, hip: [0, 0.89], lean: 10 }; const { shoulder } = torso(body); const angle = rad(mix(-6, 104, k)); const down = mix(0.03, -0.26, k); const flat = Math.sqrt(0.575 ** 2 - down ** 2); const hands = [shoulder[0] + flat * Math.sin(angle), shoulder[1] + down, 0.19 + flat * Math.cos(angle)]; return { ...body, feet: [0.26, BONES.ankle, 0.12], left: { feet: [-0.32, 0.12, 0.12], toes: -20 }, hands, elbow: mix([-1, -0.5, 0], [-0.2, -0.3, 1], k), view: 0.85, wide: 2.5, frame: [[-0.55, 2.2]], props: [...columns(-0.55, 1.05, 2.05), ...cable(hands, [-0.5, 1.9, 1.05]), grip(hands)] } },
  'Machine chest fly': (k) => { const { shoulder } = torso(SEAT); const angle = rad(mix(-2, 100, k)); const y = shoulder[1] - 0.04; const at = (d) => [shoulder[0] + d * Math.sin(angle), 0.19 + d * Math.cos(angle)]; const hands = [at(0.57)[0], y, at(0.57)[1]]; const top = 1.62; const arm = (d, height) => [at(d)[0], height, at(d)[1]]; return { ...SEAT, hands, elbow: mix([-1, -0.4, 0], [-0.1, -0.4, 1], k), view: 0.85, wide: 1.7, frame: [[-0.75, 1.75]], props: [CHAIR, ...stack(-0.62, 1.72), block([(-0.62 + shoulder[0]) / 2, top + 0.06, 0.19], [Math.abs(-0.62 - shoulder[0]) + 0.06, 0.05, 0.05], 'rubber', 0, true), link([shoulder[0], top - 0.04, 0.19], [shoulder[0], top + 0.08, 0.19], 0.03), link(arm(0, top), arm(0.57, top)), link(arm(0.57, top), arm(0.57, y - 0.09), 0.016)] } },
  'Incline push-up': (k) => { const angle = mix(40, 24.5, k); const ankle = [-0.8, 0.13]; return plank(0, { hip: [ankle[0] + 0.845 * Math.cos(rad(angle)), ankle[1] + 0.845 * Math.sin(rad(angle))], lean: 90 - angle, feet: [...ankle, 0.1], hands: [0.42, 0.435, 0.27], props: [{ type: 'bench', x: 0.46, length: 0.34, height: 0.4, wide: true }] }) },
  'Chest dip': (k) => { const body = { hip: mix([-0.12, 1.2], [-0.27, 0.98], k), lean: mix(12, 32, k) }; return { ...body, feet: mix([-0.42, 0.52, 0.08], [-0.6, 0.36, 0.08], k), toes: -60, knee: [1, -0.2, 0], hands: [0.04, 1.1, 0.29], elbow: [-1, 0.2, 0.35], wide: 1.3, props: [link([-0.4, 1.09, 0.29], [0.4, 1.09, 0.29], 0.018), block([0.4, 0.55, 0.33], [0.07, 1.1, 0.07], 'rubber', 0, true), block([-0.4, 0.55, 0.33], [0.07, 1.1, 0.07], 'rubber', 0, true), block([0, 0.02, 0.33], [1.1, 0.04, 0.09], 'rubber', 0, true), block([0.4, 0.02, 0], [0.07, 0.04, 0.66])] } },
  'Rack pull': (k) => { const pull = (at) => { const body = { ...STAND, hip: mix([-0.29, 0.79], [0, 0.92], at), lean: mix(47, 0, at), feet: [-0.05, BONES.ankle, 0.12] }; return { body, hands: hang(body, 0.09, 0.27) } }; const { body, hands } = pull(k); const pins = pull(0).hands[1] - 0.034; return { ...body, hands, bar: hands, view: 0.7, props: [block([0.2, 0.9, 0.6], [0.07, 1.8, 0.07], 'rubber', 0, true), block([0.2, 1.8, 0], [0.07, 0.07, 1.27]), block([0.1, 0.02, 0.6], [0.9, 0.04, 0.09], 'rubber', 0, true), link([0.2, pins, 0.6], [-0.08, pins, 0.6], 0.02)] } },
  'Pendlay row': (k) => { const body = { ...HINGE, hip: [-0.33, 0.8], lean: 84 }; const { shoulder } = torso(body); const low = [shoulder[0] + 0.03, 0.235, 0.27]; const hands = mix(low, [...near(body, 0.17, -0.2), 0.27], k); return { ...body, hands, bar: hands, elbow: [-0.6, 1, 0.3], view: 0.62 } },
  'T-bar row': (k) => { const body = { ...HINGE, hip: [-0.26, 0.82], lean: 46, feet: [0, BONES.ankle, 0.25], knee: [1, 0, 0.35] }; const pivot = [-1.05, 0.06]; const radius = 1.32; const angle = mix(21, 34, k); const at = (d) => [pivot[0] + d * Math.cos(rad(angle)), pivot[1] + d * Math.sin(rad(angle)), 0]; const up = [-Math.sin(rad(angle)) * 0.06, Math.cos(rad(angle)) * 0.06]; const [x, y] = at(radius); const hands = [x + up[0], y + up[1], 0.09]; return { ...body, hands, elbow: [-0.6, 0.5, 0.35], view: 0.62, frame: [[-1.12, 0.1]], props: [link(at(0), at(radius + 0.56), 0.02, 'steel', false), link(at(radius + 0.43), at(radius + 0.47), 0.16, 'blue', false), link(at(radius + 0.38), at(radius + 0.42), 0.16, 'blue', false), link([x, y, 0], [x + up[0], y + up[1], 0], 0.018, 'steel', false), link([hands[0], hands[1], -0.15], [hands[0], hands[1], 0.15], 0.014, 'steel', false), block([pivot[0], 0.03, 0], [0.24, 0.06, 0.3])] } },
  'Incline dumbbell row': (k) => { const body = { hip: [-0.24, 0.74], lean: 46 }; const { shoulder } = torso(body); return { ...body, feet: [-0.55, 0.11, 0.24], toes: -25, knee: [1, 0, 0.35], hands: mix([shoulder[0] + 0.02, shoulder[1] - 0.605, 0.25], [...near(body, 0.12, -0.32), 0.27], k), elbow: [-0.6, 0.6, 0.35], dumbbells: 'x', view: 0.5, props: [support(body, -0.06, 0.6, -0.145, 0.27), block([0.16, 0.36, 0], [0.06, 0.72, 0.06]), block([-0.1, 0.25, 0], [0.05, 0.5, 0.05]), block([0.03, 0.02, 0], [0.7, 0.04, 0.06]), block([0.3, 0.02, 0], [0.06, 0.04, 0.42]), block([-0.28, 0.02, 0], [0.06, 0.04, 0.3])] } },
  'Machine row': (k) => { const body = { ...SEAT, hip: [-0.1, 0.57], lean: 4 }; const pivot = [0.3, 1.75]; const hands = swing(pivot, 0.8, mix(17, -21, k), 0.24); const pad = along3(body, 0.38, -0.155); return { ...body, hands, elbow: [-1, -0.35, 0.2], view: 0.62, frame: [[0.95, 1.75]], props: [{ type: 'stool', x: -0.1, height: 0.46 }, support(body, 0.22, 0.52, -0.155, 0.22), block([pad[0] + 0.09, pad[1] / 2, 0], [0.06, pad[1], 0.06]), block([0.42, 0.02, 0], [0.8, 0.04, 0.08]), ...hanging(pivot, hands, 0.82)] } },
  'Close-grip lat pulldown': (k) => { const body = { ...SEAT, hip: [-0.05, 0.6], lean: mix(0, -14, k) }; const { shoulder } = torso(body); const hands = mix([shoulder[0] + 0.12, shoulder[1] + 0.58, 0.08], [...near(body, 0.19, -0.05), 0.08], k); return { ...body, hands, handle: [hands[0], hands[1], 0.13], elbow: [0.3, -1, 0.35], cable: [0.14, 2.12], props: [{ type: 'stool', x: -0.05, height: 0.49 }, { type: 'tower', x: 0.62, y: 2.12, to: 0.14 }] } },
  'Straight-arm pulldown': (k) => { const body = { ...STAND, hip: [-0.12, 0.9], lean: 18 }; const { shoulder } = torso(body); const angle = rad(mix(112, 14, k)); const hands = [shoulder[0] + 0.605 * Math.sin(angle), shoulder[1] - 0.605 * Math.cos(angle), 0.22]; return { ...body, hands, handle: [hands[0], hands[1], 0.32], elbow: [-0.3, 0.3, 1], cable: [0.62, 2.1], props: [{ type: 'tower', x: 1.0, y: 2.1, to: 0.62 }] } },
  'Inverted row': (k) => { const heel = [0.99, 0.09]; const angle = mix(14, 31, k); const line = [-Math.cos(rad(angle)), Math.sin(rad(angle))]; return { hip: [heel[0] + line[0] * 0.845, heel[1] + line[1] * 0.845], lean: angle - 90, feet: [...heel, 0.09], toes: 72, knee: [0, 1, 0], hands: [0, 0.9, 0.29], elbow: [0.2, -1, 0.6], view: 0.62, props: [{ type: 'rig', y: 0.9 }] } },
  'Back extension': (k) => { const hip = [0.02, 0.98]; const body = { hip, lean: mix(122, 45, k) }; const legs = { hip, lean: 45 }; const ankle = along3(legs, -0.845, 0); const at = (s, gap) => along3(legs, s, gap); return { ...body, ...crossed(body), feet: [ankle[0], ankle[1], 0.1], toes: -45, knee: [1, -1, 0], view: 0.5, props: [block(at(-0.2, -0.155), [0.3, 0.08, 0.4], 'pad', 45), link(at(-0.22, -0.2), [0.02, 0.05, 0], 0.03, 'rubber', false), roll(at(-0.76, 0.1), 0.2), block(at(-0.935, -0.05), [0.3, 0.03, 0.42], 'rubber', -45), link(at(-0.95, -0.02), at(-0.76, 0.1), 0.016, 'steel', false), link(at(-0.94, -0.14), at(-0.3, -0.23), 0.025, 'rubber', false), block([-0.2, 0.02, 0], [1.1, 0.04, 0.08]), block([0.3, 0.02, 0], [0.07, 0.04, 0.5]), block([-0.7, 0.02, 0], [0.07, 0.04, 0.5])] } },

  'Push press': (k) => through(k, [[0, { hip: [0, 0.925], lean: 0, hands: [0.14, 1.46, 0.27], elbow: [0.5, -1, 0.2] }], [0.28, { hip: [-0.04, 0.8], lean: 3, hands: [0.14, 1.34, 0.27], elbow: [0.5, -1, 0.2] }], [0.54, { hip: [0, 0.922], lean: 0, hands: [0.13, 1.56, 0.27], elbow: [0.5, -1, 0.2] }], [1, { hip: [0, 0.925], lean: 0, hands: [0.02, 2.02, 0.27], elbow: [0.5, -1, 0.2] }]].map(([time, pose]) => [time, { ...STAND, ...pose, bar: pose.hands, frame: [[0, 2.18]] }])),
  'Arnold press': (k) => { const { shoulder: [x, y] } = torso(SEAT); return { ...SEAT, ...through(k, [[0, { hands: [x + 0.27, y + 0.04, 0.17], elbow: [0.7, -1, 0.1] }], [0.45, { hands: [x + 0.1, y + 0.14, 0.42], elbow: [0.15, -1, 0.5] }], [1, { hands: [x + 0.03, y + 0.6, 0.24], elbow: [0.15, -1, 0.5] }]]), dumbbells: 'z', view: 0.9, props: [CHAIR] } },
  'Cable lateral raise': (k) => { const angle = rad(mix(6, 86, k)); const hands = [mix(0.16, 0.08, k), 1.425 - 0.6 * Math.cos(angle), 0.19 + 0.59 * Math.sin(angle)]; return { ...STAND, hands, elbow: [-1, 0.2, 0], left: { hands: [0.03, 1.02, 0.19], elbow: [-0.3, 0, 1] }, view: 1.15, wide: 2, props: [...cable(hands, [0.26, 0.2, -0.75], false), link([hands[0] - 0.06, hands[1], hands[2]], [hands[0] + 0.06, hands[1], hands[2]], 0.014, 'steel', false), block([0.26, 0.95, -0.82], [0.12, 1.9, 0.09]), block([0.26, 0.02, -0.82], [0.5, 0.04, 0.4])] } },
  'Machine shoulder press': (k) => { const pivot = [-0.77, 1.4]; const hands = swing(pivot, 0.76, mix(71, 108, k), 0.32); return { ...SEAT, hands, elbow: [0.15, -1, 0.5], view: 0.75, frame: [[-0.95, 1.75]], wide: 1.4, props: [CHAIR, ...stack(-0.78, 1.75), link([pivot[0], pivot[1], -0.44], [pivot[0], pivot[1], 0.44], 0.025, 'steel', false), link([pivot[0], pivot[1], 0.44], [hands[0], hands[1], 0.44]), grip(hands, 0.06, 0.12)] } },

  'Incline dumbbell curl': (k) => { const { shoulder } = torso(INCLINE); return { ...INCLINE, hands: turn([shoulder[0], shoulder[1] - 0.288], mix(6, 135, k), 0.24), elbow: [-1, -0.3, 0], dumbbells: 'z', props: [INCLINE_BENCH] } },
  'Concentration curl': (k) => { const body = { hip: [-0.12, 0.56], lean: 42 }; const { shoulder } = torso(body); return { ...body, feet: [0.28, BONES.ankle, 0.36], knee: [0.5, 1, 0.55], turnout: 25, hands: turn([shoulder[0] + 0.03, shoulder[1] - 0.284], mix(6, 128, k), 0.12), elbow: [-1, -0.3, 0], dumbbells: 'z', left: { hands: [0.16, 0.655, 0.25], elbow: [-0.6, 0.2, 1], empty: true }, view: 1.0, props: [{ type: 'bench', x: -0.25, length: 0.7, height: 0.45 }] } },
  'Preacher curl': (k) => { const body = { ...SEAT, hip: [-0.1, 0.57], lean: 12 }; const { shoulder } = torso(body); const arm = [Math.sin(rad(57)), -Math.cos(rad(57))]; const at = (d, below) => [shoulder[0] + arm[0] * d + arm[1] * below, shoulder[1] + arm[1] * d - arm[0] * below, 0]; const elbow = at(0.288, 0); const hands = turn(elbow, mix(66, 172, k), 0.19); return { ...body, hands, handle: [hands[0], hands[1], 0.38], elbow: [0.2, -1, 0], view: 0.62, props: [{ type: 'stool', x: -0.1, height: 0.46 }, block(at(0.33, 0.085), [0.26, 0.07, 0.68], 'pad', -33), link(at(0.33, 0.12), [at(0.33, 0.12)[0], 0.03, 0], 0.03, 'rubber', false), block([0.2, 0.02, 0], [0.9, 0.04, 0.08]), block([0.55, 0.02, 0], [0.08, 0.04, 0.5]), link([elbow[0], elbow[1], 0.37], [hands[0], hands[1], 0.37], 0.016), link([elbow[0], elbow[1], 0.355], [elbow[0], elbow[1], 0.4], 0.03)] } },
  'Cable curl': (k) => { const pose = curl({}, 0.19)(k); return { ...pose, handle: [...pose.hands.slice(0, 2), 0.28], cable: [0.5, 0.14], view: 0.75, frame: [[0.7, 1.3]], props: [{ type: 'tower', x: 0.62, y: 1.7 }] } },
  'Dumbbell skull crusher': (k) => { const { shoulder } = torso(LIE); return { ...LIE, hands: turn([shoulder[0] - 0.05, shoulder[1] + 0.285], mix(180, 283, k), 0.2), elbow: [0.2, 1, 0], dumbbells: 'forearm', props: [BENCH] } },
  'Bench dip': (k) => { const body = { hip: mix([-0.02, 0.56], [0.02, 0.3], k), lean: mix(-3, 3, k) }; return { ...body, feet: [0.66, 0.085, 0.1], toes: 55, knee: [0.2, 1, 0], hands: [-0.24, 0.485, 0.25], flat: true, elbow: [-1, 0.1, 0.1], view: 0.62, props: [{ type: 'bench', x: -0.35, length: 0.34, height: 0.45, wide: true }] } },

  'Hack squat': (k) => { const ankle = [0.5, 0.24]; const body = { hip: mix([-0.03, 0.89], [0.165, 0.525], k), lean: -28 }; const pad = near(body, 0.0, 0.1); const top = along3(body, 0.62, 0.22), low = along3(body, -0.1, 0.22); return { ...body, feet: [...ankle, 0.17], toes: 25, knee: [0.7, 1, 0.3], hands: [...near(body, 0.17, 0.07), 0.25], elbow: toward(body, 0.4, -1, 0.3), view: 0.7, frame: [[-0.6, 1.72]], props: [support(body, -0.08, 0.74, 0.145, 0.36), block([pad[0], pad[1] + 0.01, 0.16], [0.24, 0.07, 0.11], 'pad', -28 + 0, true), link([...near(body, -0.13, 0.12), 0.25], [...near(body, 0.21, 0.07), 0.25], 0.016), link([low[0], low[1], -0.62], [low[0], low[1], 0.62], 0.025, 'steel', false), link([low[0], low[1], 0.44], [low[0], low[1], 0.49], 0.2, 'red'), link(low, top, 0.03, 'rubber', false), link([0.42, 0.02, 0.36], [-0.485, 1.725, 0.36], 0.028, 'rubber'), link([-0.485, 0.02, 0.36], [-0.485, 1.725, 0.36], 0.028, 'rubber'), link([-0.485, 1.71, -0.36], [-0.485, 1.71, 0.36], 0.028, 'rubber', false), block([ankle[0] + 0.1, ankle[1] - 0.06, 0], [0.4, 0.05, 0.6], 'rubber', 25), block([ankle[0] + 0.2, 0.09, 0], [0.05, 0.18, 0.5]), block([0, 0.02, 0.36], [1.4, 0.04, 0.07], 'rubber', 0, true)] } },
  'Walking lunge': (k) => {
    // Two steps, one with each leg, while the lines on the floor slide by at walking speed
    const step = 0.8, y = BONES.ankle, travel = 2 * step * (k % 1)
    const half = [[0, [0, 0.9], 3, [0, 0.24, -12], [0, y, 0]], [0.2, [0.14, 0.9], 3, [0.42, 0.27, 5], [0, y, 0]], [0.36, [0.4, 0.74], 5, [step, y, 0], [0.02, 0.13, -28]], [0.54, [0.49, 0.54], 7, [step, y, 0], [0.05, 0.19, -52]], [0.74, [0.6, 0.76], 7, [step, y, 0], [0.16, 0.24, -52]]]
    const keys = [0, 1, 2].flatMap((n) => half.slice(0, n < 2 ? 5 : 1).map(([time, hip, lean, front, back]) => { const [right, left] = (n % 2 ? [back, front] : [front, back]).map(([x, height, toes]) => [x + n * step, height, toes]); return [(time + n) / 2, { hip: [hip[0] + n * step, hip[1]], lean, right, left }] }))
    const { hip, lean, right, left } = through(k % 1, keys, true); const foot = ([x, height, toes]) => ({ feet: [x - travel, height, 0.1], toes, knee: [1, 0, 0.1] }); const body = { hip: [hip[0] - travel, hip[1]], lean }
    const lines = [-2, -1, 0, 1, 2, 3].map((n) => { const x = n * step - travel % step; const wide = 0.5 * Math.sqrt(Math.max(0.0001, 1.9 ** 2 - x * x)); return link([x, 0.002, -wide], [x, 0.002, wide], 0.006, 'rubber', false) })
    return { ...STAND, ...body, ...foot(right), left: foot(left), hands: hang(body, torso(body).shoulder[0] + 0.02, 0.27), dumbbells: 'x', view: 0.75, wide: 1.5, props: lines }
  },
  'Step-up': (k) => { const top = 0.4; const { hip, lean, left } = through(k, [[0, { hip: [-0.3, 0.87], lean: 14, left: { feet: [-0.44, 0.1, 0.1], toes: -12 } }], [0.3, { hip: [-0.1, 1.0], lean: 14, left: { feet: [-0.42, 0.24, 0.1], toes: -40 } }], [0.72, { hip: [-0.01, 1.24], lean: 5, left: { feet: [-0.24, 0.66, 0.1], toes: -30 } }], [1, { hip: [0, top + 0.92], lean: 1, left: { feet: [0, top + BONES.ankle, 0.1], toes: 0 } }]]); const body = { hip, lean }; return { ...body, feet: [0, top + BONES.ankle, 0.1], knee: [1, 0.2, 0.1], left: { ...left, knee: [1, 0.1, 0.1] }, hands: hang(body, torso(body).shoulder[0] + 0.02, 0.27), elbow: [-1, -0.2, 0.2], dumbbells: 'x', view: -0.3, props: [block([0.06, top / 2, 0], [0.46, top, 0.62])] } },
  'Hip abduction machine': (k) => opened(mix(4, 46, k), true),
  'Hip adduction machine': (k) => opened(mix(46, 8, k), false),
  'Seated leg curl': (k) => { const hip = [-0.2, 0.62]; const degrees = mix(80, -22, k); const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)); const joint = [hip[0] + 0.43, hip[1]]; const at = (d, off) => [joint[0] + s * d + c * off, joint[1] - c * d + s * off]; const ankle = at(0.42, 0); return { hip, lean: -10, feet: [...ankle, 0.1], toes: degrees - 5, knee: [0.4, 1, 0], hands: [-0.12, 0.55, 0.27], elbow: [-1, 0, 0.3], view: 0.62, props: [{ type: 'chair', x: -0.12, height: 0.51 }, roll(at(0.36, -0.09)), roll([hip[0] + 0.33, hip[1] + 0.135]), link([...joint, 0.24], [...at(0.36, -0.09), 0.24], 0.018, 'steel'), link([...at(0.36, -0.09), 0.2], [...at(0.36, -0.09), 0.25], 0.018), link([...joint, 0.24], [hip[0] + 0.33, hip[1] + 0.135, 0.24], 0.016), link([hip[0] + 0.33, hip[1] + 0.135, 0.2], [hip[0] + 0.33, hip[1] + 0.135, 0.25], 0.016), link([...joint, 0.24], [-0.1, 0.47, 0.24], 0.02), link([-0.1, 0.47, 0.24], [-0.1, 0.47, 0], 0.02)] } },
  'Seated calf raise': (k) => { const lift = rad(mix(-14, 32, k)); const ankle = [0.4 - 0.12 * Math.cos(lift) + 0.055 * Math.sin(lift), 0.115 + 0.055 * Math.cos(lift) + 0.12 * Math.sin(lift)]; return { hip: [-0.14, 0.56], lean: 6, feet: [...ankle, 0.12], toes: mix(14, -32, k), knee: [0.4, 1, 0], hands: [0.18, ankle[1] + 0.55, 0.19], elbow: [-0.8, -0.1, 0.7], dumbbells: 'z', view: 0.75, props: [{ type: 'bench', x: -0.25, length: 0.62, height: 0.45 }, block([0.45, 0.045, 0], [0.14, 0.09, 0.5])] } },

  'Bicycle crunch': (k) => { const body = { hip: [0.1, 0.12], lean: -90, bend: 36, twist: mix(32, -32, k) }; const long = [0.88, 0.3, 0.1], tucked = [0.42, 0.5, 0.1]; const arm = (side) => ({ hands: beside(body, 0.02, 0.2, 0.115, side), elbow: aim(body, 0.5, 0.1, 1, side) }); return { ...body, ...arm(1), feet: mix(long, tucked, k), toes: mix(40, 20, k), knee: [0, 1, 0], view: 0.5, left: { ...arm(-1), feet: mix(tucked, long, k), toes: mix(20, 40, k), knee: [0, 1, 0] } } },
  'Decline sit-up': (k) => { const body = { ...DECLINE, lean: mix(-110, -30, k), bend: mix(0, 32, k) }; return { ...body, ...crossed(body), props: DECLINE_BENCH } },
  'Cable crunch': (k) => { const body = { hip: [-0.12, 0.47], lean: mix(10, 46, k), bend: mix(0, 46, k) }; return { ...body, feet: [-0.44, 0.075, 0.1], toes: -172, knee: [1, -1, 0], hands: [...near(body, 0.17, 0.12), 0.125], elbow: toward(body, 0.5, -1, 0.5), rope: true, cable: [0.45, 1.85], view: 0.62, props: [{ type: 'tower', x: 0.85, y: 1.85, to: 0.45 }] } },
  'Russian twist': (k) => { const turned = mix(1, -1, k); const body = { hip: [-0.1, 0.115], lean: -38, twist: 42 * turned }; const arm = (side) => ({ hands: beside(body, 0.34, -0.2 - 0.09 * turned * turned, 0.03 - 0.1 * turned * side, side), elbow: aim(body, 0, -0.8, 1, side) }); return { ...body, ...arm(1), feet: [0.42, 0.2, 0.09], toes: 12, knee: [0, 1, 0], view: 0.95, left: arm(-1) } },
  'Ab wheel rollout': (k) => { const knee = [-0.5, 0.06]; const thigh = rad(mix(86, 40, k)); const hip = [knee[0] + 0.43 * Math.cos(thigh), knee[1] + 0.43 * Math.sin(thigh)]; const body = { hip, lean: mix(66, 97, k), bend: mix(6, 0, k) }; const { shoulder } = torso(body); const y = 0.09; const x = shoulder[0] + Math.sqrt(0.6 ** 2 - (shoulder[1] - y) ** 2 - 0.07 ** 2); return { ...body, feet: [knee[0] - 0.419, 0.075, 0.1], toes: -172, knee: [0.2, -1, 0], hands: [x, y, 0.12], elbow: [-0.2, 0.3, 1], view: 0.5, wide: 1.9, props: [link([x, y, -0.025], [x, y, 0.025], 0.09, 'rubber', false), link([x, y, -0.03], [x, y, 0.03], 0.05, 'steel', false), link([x, y, -0.17], [x, y, 0.17], 0.014, 'steel', false)] } },

  'Clean and press': (k) => { const pull = (hip, lean) => { const body = { hip, lean }; const [x, y, z] = hang(body, 0.09, 0.27); return { ...body, hands: [x, y + 0.012, z], elbow: [-0.6, 0.1, 0.8] } }; const pose = through(k, [[0, pull([-0.32, 0.56], 56)], [0.2, pull([-0.3, 0.73], 51)], [0.28, pull([-0.18, 0.83], 31)], [0.315, pull([-0.1, 0.875], 19)], [0.345, pull([-0.045, 0.895], 9)], [0.46, { hip: [0, 0.925], lean: -3, hands: [0.14, 1.12, 0.27], elbow: [-0.3, 0.4, 1] }], [0.54, { hip: [-0.02, 0.89], lean: 0, hands: [0.2, 1.28, 0.27], elbow: [0, -0.15, 1] }], [0.61, { hip: [-0.05, 0.83], lean: 4, hands: [0.17, 1.36, 0.27], elbow: [0.3, -0.5, 0.85] }], [0.7, { hip: [0, 0.92], lean: 0, hands: [0.14, 1.46, 0.27], elbow: [0.5, -1, 0.2] }], [1, { hip: [0, 0.92], lean: 0, hands: [0.02, 2.015, 0.27], elbow: [0.5, -1, 0.2] }]]); return { ...STAND, feet: [-0.02, BONES.ankle, 0.14], ...pose, bar: pose.hands, view: 0.75, frame: [[0, 2.18]] } },
  Burpee: (k) => {
    const y = BONES.ankle, floor = [0.53, 0.035, 0.27]; const down = [-1, 0.4, 0.75], out = [-0.2, -0.2, 1]
    const key = (time, hip, lean, feet, toes, hands, elbow) => [time, { hip, lean, feet: [...feet, 0.12], toes, hands, elbow }]
    const push = (time, at) => { const { hip, lean, feet } = plank(at); return key(time, hip, lean, feet.slice(0, 2), -72, floor, down) }
    const crouch = (time) => key(time, [-0.02, 0.42], 66, [0.1, 0.13], -28, floor, down), kick = (time) => key(time, [-0.03, 0.585], 85, [-0.58, 0.24], -62, floor, down)
    const stand = (time) => key(time, [0.1, 0.92], 2, [0.1, y], 0, [0.16, 0.85, 0.26], [-1, -0.2, 0.3])
    const pose = through(k, [stand(0), key(0.06, [0.0, 0.68], 36, [0.1, y], 0, [0.5, 0.58, 0.27], [-1, 0, 0.6]), crouch(0.12), kick(0.19), push(0.25, 0), push(0.38, 1), push(0.5, 0), kick(0.56), crouch(0.63), key(0.69, [0.03, 0.7], 30, [0.1, y], 0, [0.6, 0.85, 0.27], out), key(0.75, [0.1, 0.96], 3, [0.1, 0.13], -30, [0.36, 1.85, 0.24], [0.6, -0.6, 0.8]), key(0.82, [0.1, 1.2], 0, [0.1, 0.37], -50, [0.13, 2.27, 0.22], [0.6, -0.3, 0.6]), key(0.9, [0.06, 0.87], 8, [0.1, y], 0, [0.45, 1.5, 0.28], [0.3, -0.8, 0.8]), stand(1)], true)
    return { ...pose, knee: [1, -1, 0.15], flat: pose.hands[1] < 0.06, view: 0.6, frame: [[0.1, 2.27]] }
  },
  'Box jump': (k) => {
    const top = 0.45, on = [0.76, top + BONES.ankle, 0], ground = [0, BONES.ankle, 0]; const back = [-1, 0.3, 0.3], ahead = [0.2, -1, 0.4]
    const key = (time, hip, lean, right, left, hands, elbow) => [time, { hip, lean, right, left, hands, elbow }]; const side = [-1, -0.2, 0.3]
    const { hip, lean, right, left, hands, elbow } = through(k, [
      key(0, [0, 0.92], 2, ground, ground, [0.05, 0.84, 0.26], side), key(0.11, [-0.21, 0.64], 40, ground, ground, [-0.3, 0.68, 0.27], back), key(0.15, [-0.07, 0.82], 24, [0.01, 0.1, -10], [0.01, 0.1, -10], [0.18, 0.74, 0.27], [-1, -0.7, 0.5]), key(0.2, [0.08, 0.98], 10, [0.03, 0.16, -38], [0.03, 0.16, -38], [0.6, 1.24, 0.24], ahead),
      key(0.29, [0.4, 1.16], 24, [0.4, 0.72, -8], [0.4, 0.72, -8], [0.95, 1.5, 0.24], ahead), key(0.37, [0.52, 0.92], 36, on, on, [1.12, 1.05, 0.24], ahead), key(0.46, [0.76, top + 0.92], 2, on, on, [0.81, top + 0.84, 0.26], side), key(0.54, [0.76, top + 0.92], 2, on, on, [0.81, top + 0.84, 0.26], side),
      key(0.61, [0.68, 1.24], 14, [0.54, 0.64, -20], on, [0.84, 1.11, 0.27], side), key(0.67, [0.46, 1.05], 18, [0.22, 0.5, -25], on, [0.68, 0.96, 0.27], side), key(0.74, [0.27, 0.87], 16, [0, 0.1, -10], on, [0.47, 0.78, 0.27], side),
      key(0.81, [0.14, 0.9], 10, ground, [0.5, 0.66, -15], [0.27, 0.81, 0.27], side), key(0.87, [0.05, 0.91], 6, ground, [0.2, 0.46, -20], [0.14, 0.82, 0.26], side), key(0.93, [0, 0.92], 3, ground, ground, [0.06, 0.84, 0.26], side), key(1, [0, 0.92], 2, ground, ground, [0.05, 0.84, 0.26], side)], true)
    const foot = ([x, y, toes]) => ({ feet: [x, y, 0.11], toes, knee: [1, 0, 0.15] })
    return { hip, lean, hands, elbow, ...foot(right), left: foot(left), view: 0.5, props: [block([0.82, top / 2, 0], [0.56, top, 0.66])] }
  },
}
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

const ALTERNATE = new Set(['Mountain climber'])
/** These swing back and forth without stopping at either end. */
const SWINGING = new Set([...ALTERNATE, 'Bicycle crunch', 'Russian twist', 'Kettlebell swing'])
/** Movements that don't come back the way they went, or take longer than one lift, with their seconds. Loops run round from 0 to 1 and end where they began. */
const LOOPS = { 'Walking lunge': 5, Burpee: 6, 'Box jump': 5.4 }
const SECONDS = { ...LOOPS, 'Bicycle crunch': 2.4, 'Russian twist': 2.4, 'Clean and press': 6.4, 'Push press': 4.4 }
export const isLoop = (name) => Object.hasOwn(LOOPS, name)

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
  const upright = gently(0.2, 0.6, pose.hip[1] - pose.feet[1]) * (1 - reclined) // less sway the deeper the squat, and none when seated or lying
  if (!hanging && !own && !flat && pose.feet[1] < 0.15 && upright > 0 && props.every(({ type }) => type === 'bench' || type === 'tower')) {
    const free = !pose.cable && !pose.handle; const held = free ? ['hands', 'bar'] : []
    if (!pose.left) { const sway = upright * ((free ? 0.4 : 0.15) * (wave(seconds, 4.9) + 0.6 * wave(seconds, 2.9, 1)) - (free ? 0.6 : 0.2) * push); move(leaned(pose.feet, sway), ['hip', ...held]); next.lean += sway }
    const late = -upright * (free ? 1.5 : 0.4) * speed; move(leaned(torso(next).waist, late), held); next.bend = (next.bend || 0) + late
    next.side = upright * 0.005 * wave(seconds, 6.1)
  }
  const calm = flat ? 0.4 : 1 - 0.6 * reclined; next.head = { yaw: calm * 2.2 * wave(seconds, 7.7, 0.6), nod: calm * (1.2 * wave(seconds, 5.3) - 2.6 * speed), roll: calm * 0.8 * wave(seconds, 9.1) }
  return next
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

/** Lifts the +z side of a body part by some degrees. The axes are its front, its up and its way out to +z. */
const tilted = ([front, up, out], degrees = 0) => { const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)); return [front, up.map((value, i) => value * c - out[i] * s), out.map((value, i) => value * c + up[i] * s)] }
/** Turns a body part about its own up, bringing the +z side forward. */
const turned = ([front, up, out], degrees = 0) => { const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)); return [front.map((value, i) => value * c - out[i] * s), up, front.map((value, i) => value * s + out[i] * c)] }
/** The trunk in space: hips, waist and shoulders, with the axes of the pelvis and the chest. */
function skeleton(pose) {
  const axes = (degrees) => { const [x, y] = along(degrees); return [[y, -x, 0], [x, y, 0], [0, 0, 1]] }; const from = (point, way, far) => point.map((value, i) => value + way[i] * far)
  const pelvis = tilted(turned(axes(pose.lean), pose.turnHips), pose.tip), chest = tilted(turned(axes(pose.lean + (pose.bend || 0)), pose.twist), pose.list)
  const middle = [...pose.hip, pose.side || 0]; const waist = from(middle, pelvis[1], BONES.waist); const shoulder = from(waist, chest[1], BONES.chest + (pose.shrug || 0))
  return { middle, pelvis, waist, chest, shoulder, hips: [1, -1].map((side) => from(middle, pelvis[2], BONES.hipHalf * side)), shoulders: [1, -1].map((side) => from(from(shoulder, chest[2], BONES.shoulderHalf * side), chest[0], pose.reach || 0)) }
}

/** Every joint position for an exercise at a point in its movement. With no exercise the body stands at ease. `life` comes from `moment`; without it the body is held still. */
export function solve(name, k, life) {
  let pose = MOVES[name] ? MOVES[name](k) : standing(life); if (MOVES[name] && life) pose = enliven(name, pose, life)
  const body = skeleton(pose)
  const sides = [1, -1].map((side, index) => {
    const own = { ...pose, ...(side < 0 ? pose.left : undefined) }; const flip = ([x, y, z = 0]) => [x, y, z * side]; const hip = body.hips[index], shoulder = body.shoulders[index]
    const leg = bendJoint(hip, flip(own.feet), BONES.thigh, BONES.shin, flip(own.knee)); const arm = bendJoint(shoulder, flip(own.hands), BONES.upperArm, BONES.forearm, flip(own.elbow))
    return { side, hip, knee: leg.joint, kneeSide: leg.side, ankle: leg.end, toes: own.toes || 0, turnout: (own.turnout ?? 8) * side, shoulder, elbow: arm.joint, elbowSide: arm.side, hand: arm.end, flat: !!own.flat, empty: !!own.empty, short: Math.max(leg.short, arm.short) }
  })
  return { ...pose, ...body, sides }
}
