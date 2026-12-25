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
const hinge = (k, lean = 70) => ({ ...STAND, hip: mix([0, 0.92], [-0.26, 0.85], k), lean: mix(2, lean, k) })
const onBack = (body) => near(body, -0.09, 0.035)

function squat(k, depth, lean, feet = [0, BONES.ankle, 0.17], knee = [1, 0, 0.35]) { return { ...STAND, hip: mix([0, 0.92], depth, k), lean: mix(3, lean, k), feet, knee } }
function press(body, z, low, elbow, prop) { return (k) => { const { shoulder } = torso(body); const top = Math.sqrt(0.61 ** 2 - (z[0] - BONES.shoulderHalf) ** 2); return { ...body, hands: mix([shoulder[0] + 0.03, shoulder[1] + top, z[0]], [...near(body, ...low), z[1]], k), elbow, ...prop } } }
function fly(body, prop) { return (k) => { const { shoulder } = torso(body); const angle = rad(mix(4, 82, k)); return { ...body, hands: [shoulder[0] + 0.02, shoulder[1] + 0.57 * Math.cos(angle), BONES.shoulderHalf + 0.57 * Math.sin(angle)], elbow: [0.2, -1, 0.1], ...prop } } }
function curl(prop, z = 0.21) { return (k) => { const elbow = [0.0, STAND.hip[1] + 0.5 - 0.29]; return { ...STAND, hands: turn(elbow, mix(8, 138, k), z), elbow: [-1, -0.3, 0], ...prop } } }
function plank(k, extra = {}) {
  const angle = mix(22.5, 6, k); const ankle = [-0.72, 0.13]; const along2 = [Math.cos(rad(angle)), Math.sin(rad(angle))]
  return { hip: [ankle[0] + along2[0] * 0.845, ankle[1] + along2[1] * 0.845], lean: 90 - angle, feet: [...ankle, 0.1], toes: -72, knee: [0, -1, 0], hands: [0.53, 0.035, 0.27], flat: true, elbow: [-1, 0.6, 0.7], ...extra }
}
function hangFrom(k, z, elbow) { return { hip: mix([-0.06, 1.16], [-0.16, 1.6], k), lean: mix(0, -10, k), feet: mix([-0.22, 0.42, 0.09], [-0.36, 0.88, 0.09], k), toes: -60, knee: [1, 0.1, 0], hands: [0, 2.25, z], elbow, props: [{ type: 'rig', y: 2.25 }] } }
function lunge(k, back, hips, props = []) { const body = { hip: hips, lean: mix(2, 10, k) }; return { ...STAND, ...body, feet: [0.1, BONES.ankle, 0.1], left: { feet: [back[0], back[1], 0.1], toes: back[2], knee: [0.5, -1, 0] }, hands: hang(body, torso(body).shoulder[0] + 0.02, 0.27), dumbbells: 'x', props } }

const MOVES = {
  Squat: [['quads', 'glutes'], (k) => { const body = squat(k, [-0.29, 0.5], 40); const bar = onBack(body); return { ...body, bar, hands: [...bar, 0.36], elbow: [-0.6, -1, 0.2] } }],
  'Front squat': [['quads', 'glutes'], (k) => { const body = squat(k, [-0.23, 0.48], 20); const bar = near(body, 0.12, 0.04); return { ...body, bar, hands: [...bar, 0.25], elbow: [1, -0.25, 0.1] } }],
  'Goblet squat': [['quads', 'glutes'], (k) => { const body = squat(k, [-0.23, 0.47], 20); return { ...body, hands: [...near(body, 0.2, -0.13), 0.06], elbow: [0.1, -1, 0.35], single: 'y' } }],
  Deadlift: [['glutes', 'hamstrings', 'back'], (k) => { const body = { ...STAND, hip: mix([-0.35, 0.575], [0, 0.92], k), lean: mix(57, 0, k), feet: [-0.05, BONES.ankle, 0.12] }; const hands = hang(body, 0.09, 0.27); return { ...body, hands, bar: hands } }],
  'Sumo deadlift': [['glutes', 'quads', 'back'], (k) => { const body = { ...STAND, hip: mix([-0.24, 0.56], [0, 0.87], k), lean: mix(47, 0, k), feet: [0, BONES.ankle, 0.4], knee: [0.8, 0, 1], turnout: 38 }; const hands = hang(body, 0.09, 0.14); return { ...body, hands, bar: hands } }],
  'Romanian deadlift': [['hamstrings', 'glutes'], (k) => { const body = hinge(k, 72); const hands = hang(body, 0.11, 0.25); return { ...body, hands, bar: hands } }],
  'Good morning': [['hamstrings', 'glutes', 'back'], (k) => { const body = hinge(k, 66); const bar = onBack(body); return { ...body, bar, hands: [...bar, 0.36], elbow: [-0.5, -1, 0.1] } }],
  'Hip thrust': [['glutes', 'hamstrings'], (k) => { const angle = mix(-36, 0, k); const hip = [-0.43 + 0.5 * Math.cos(rad(angle)), 0.55 + 0.5 * Math.sin(rad(angle))]; const body = { hip, lean: -90 - angle }; const bar = [hip[0], hip[1] + 0.15]; return { ...body, feet: [0.5, BONES.ankle, 0.17], knee: [0.3, 1, 0.2], bar, hands: [...bar, 0.31], elbow: [0, -0.4, 1], props: [{ type: 'bench', x: -0.55, length: 0.34, height: 0.45, wide: true }] } }],
  'Reverse lunge': [['quads', 'glutes'], (k) => lunge(k, mix([0, BONES.ankle, 0], [-0.62, 0.2, -52], k), mix([0.04, 0.915], [-0.16, 0.53], k))],
  'Bulgarian split squat': [['quads', 'glutes'], (k) => lunge(k, [-0.66, 0.53, -100], mix([-0.02, 0.85], [-0.15, 0.55], k), [{ type: 'bench', x: -0.72, length: 0.34, height: 0.45, wide: true }])],
  'Leg press': [['quads', 'glutes'], (k) => { const hip = [-0.3, 0.42]; const reach = mix(0.8, 0.47, k); const ankle = [hip[0] + reach * 0.75, hip[1] + reach * 0.66]; return { hip, lean: -48, feet: [...ankle, 0.15], toes: 132, knee: [-1, 1, 0.3], hands: [-0.2, 0.36, 0.33], elbow: [-1, 0, 0.3], props: [{ type: 'sled', at: ankle, lean: -48, hip }] } }],
  'Leg extension': [['quads'], (k) => { const hip = [-0.2, 0.62]; const angle = rad(mix(-8, 82, k)); const ankle = [hip[0] + 0.43 + 0.42 * Math.sin(angle), hip[1] - 0.42 * Math.cos(angle)]; return { hip, lean: -10, feet: [...ankle, 0.1], toes: mix(0, 75, k), knee: [0.2, 1, 0], hands: [-0.12, 0.55, 0.27], elbow: [-1, 0, 0.3], props: [{ type: 'chair', x: -0.12, height: 0.51 }, { type: 'pad', at: [ankle[0] + 0.07 * Math.cos(angle), ankle[1] + 0.07 * Math.sin(angle) + 0.05] }] } }],
  'Leg curl': [['hamstrings'], (k) => { const hip = [0, 0.62]; const angle = rad(mix(4, 112, k)); const ankle = [hip[0] - 0.43 - 0.42 * Math.cos(angle), hip[1] + 0.42 * Math.sin(angle)]; return { hip, lean: 90, feet: [...ankle, 0.1], toes: mix(-95, -165, k) - 20, knee: [-0.2, -1, 0], hands: [0.72, 0.4, 0.2], elbow: [0, -0.3, 1], props: [{ type: 'bench', x: 0.12, length: 1.12, height: 0.5 }, { type: 'pad', at: [ankle[0] + 0.07 * Math.sin(angle), ankle[1] + 0.07 * Math.cos(angle)] }] } }],
  'Calf raise': [['calves'], (k) => { const lift = rad(mix(0, 34, k)); const ankle = [0.12 - 0.12 * Math.cos(lift) + 0.055 * Math.sin(lift), 0.025 + 0.055 * Math.cos(lift) + 0.12 * Math.sin(lift)]; const body = { ...STAND, hip: [0.01, ankle[1] + 0.847], feet: [...ankle, 0.1], toes: mix(0, -34, k) }; const bar = onBack(body); return { ...body, bar, hands: [...bar, 0.36], elbow: [-0.5, -1, 0.1] } }],

  'Barbell bench press': [['chest', 'triceps'], (k) => { const pose = press(LIE, [0.35, 0.36], [0.17, -0.12], [0.5, -1, 0.9], { props: [BENCH] })(k); return { ...pose, bar: pose.hands } }],
  'Close-grip bench press': [['triceps', 'chest'], (k) => { const pose = press(LIE, [0.2, 0.2], [0.17, -0.16], [1, -0.6, 0.25], { props: [BENCH] })(k); return { ...pose, bar: pose.hands } }],
  'Dumbbell bench press': [['chest', 'triceps'], press(LIE, [0.21, 0.38], [0.13, -0.08], [0.4, -1, 0.8], { dumbbells: 'z', props: [BENCH] })],
  'Dumbbell fly': [['chest'], fly(LIE, { dumbbells: 'x', props: [BENCH] })],
  'Incline barbell bench press': [['chest', 'shoulders'], (k) => { const pose = press(INCLINE, [0.35, 0.36], [0.17, -0.05], [0.3, -1, 0.8], { props: [INCLINE_BENCH] })(k); return { ...pose, bar: pose.hands } }],
  'Incline dumbbell press': [['chest', 'shoulders'], press(INCLINE, [0.21, 0.38], [0.13, -0.02], [0.2, -1, 0.7], { dumbbells: 'z', props: [INCLINE_BENCH] })],
  'Incline dumbbell fly': [['chest'], fly(INCLINE, { dumbbells: 'x', props: [INCLINE_BENCH] })],
  'Push-up': [['chest', 'triceps'], (k) => plank(k)],

  'Pull-up': [['back', 'biceps'], (k) => hangFrom(k, 0.36, [0.1, -1, 0.7])],
  'Chin-up': [['back', 'biceps'], (k) => hangFrom(k, 0.18, [1, -1, 0.1])],
  'Barbell row': [['back', 'biceps'], (k) => { const body = { ...HINGE, lean: 62 }; const low = hang(body, 0.16, 0.27); const hands = mix(low, [...near(body, 0.17, -0.3), 0.27], k); return { ...body, hands, bar: hands, elbow: [-0.6, 1, 0.3] } }],
  'Dumbbell row': [['back', 'biceps'], (k) => { const body = { hip: [-0.18, 0.9], lean: 79 }; return { ...body, feet: [-0.22, BONES.ankle, 0.27], knee: [1, 0, 0.1], hands: mix([0.33, 0.43, 0.23], [0.08, 0.83, 0.23], k), elbow: [-0.6, 1, 0.1], dumbbells: 'x', left: { feet: [-0.58, 0.52, 0.1], toes: -178, knee: [0.3, -1, 0], hands: [0.38, 0.49, 0.16], elbow: [-1, 0, 0.3], flat: true, empty: true }, props: [{ ...BENCH, x: 0.02, z: -0.13, length: 1.2 }] } }],
  'Lat pulldown': [['back', 'biceps'], (k) => { const body = { ...SEAT, hip: [-0.05, 0.6], lean: mix(-2, -14, k) }; const { shoulder } = torso(body); const hands = mix([shoulder[0] + 0.12, shoulder[1] + 0.555, 0.4], [...near(body, 0.14, 0.02), 0.4], k); return { ...body, hands, handle: [hands[0], hands[1], 0.5], elbow: [0, -1, 0.4], cable: [0.12, 2.12], props: [{ type: 'stool', x: -0.05, height: 0.49 }, { type: 'tower', x: 0.62, y: 2.12, to: 0.12 }] } }],
  'Seated cable row': [['back', 'biceps'], (k) => { const body = { hip: [-0.25, 0.5], lean: mix(12, -5, k) }; const { shoulder } = torso(body); const hands = mix([shoulder[0] + 0.57, shoulder[1] - 0.2, 0.09], [...near(body, 0.2, -0.27), 0.09], k); return { ...body, feet: [0.45, 0.32, 0.13], toes: 68, knee: [0.1, 1, 0.1], hands, handle: [hands[0], hands[1], 0.11], elbow: [-1, -0.5, 0.25], cable: [0.86, 0.72], props: [{ type: 'bench', x: -0.3, length: 0.62, height: 0.39 }, { type: 'plate', at: [0.53, 0.33] }, { type: 'tower', x: 0.9, y: 1.3 }] } }],
  'Face pull': [['shoulders', 'back'], (k) => { const body = { ...STAND, lean: -3 }; const hands = mix([0.55, 1.46, 0.08], [0.15, 1.56, 0.27], k); return { ...body, hands, rope: true, elbow: [-0.4, 0.15, 1], cable: [0.95, 1.55], props: [{ type: 'tower', x: 1.0, y: 1.95 }] } }],

  'Overhead press': [['shoulders', 'triceps'], (k) => { const hands = mix([0.14, 1.46, 0.27], [0.02, 2.02, 0.27], k); return { ...STAND, hands, bar: hands, elbow: [0.5, -1, 0.2] } }],
  'Dumbbell shoulder press': [['shoulders', 'triceps'], (k) => { const { shoulder } = torso(SEAT); return { ...SEAT, hands: mix([shoulder[0] + 0.05, shoulder[1] + 0.07, 0.42], [shoulder[0] + 0.03, shoulder[1] + 0.6, 0.24], k), elbow: [0.15, -1, 0.5], dumbbells: 'z', props: [{ type: 'chair', x: -0.02, height: 0.46 }] } }],
  'Lateral raise': [['shoulders'], (k) => { const angle = rad(mix(9, 86, k)); return { ...STAND, hands: [0.06, 1.425 - 0.6 * Math.cos(angle), 0.19 + 0.6 * Math.sin(angle)], elbow: [-1, 0.2, 0], dumbbells: 'x' } }],
  'Front raise': [['shoulders'], (k) => { const angle = rad(mix(6, 90, k)); return { ...STAND, hands: [0.02 + 0.6 * Math.sin(angle), 1.425 - 0.6 * Math.cos(angle), 0.2], elbow: [-0.6, -0.5, 0.6], dumbbells: 'z' } }],
  'Rear delt fly': [['shoulders', 'back'], (k) => { const { shoulder } = torso(HINGE); const angle = rad(mix(-4, 80, k)); return { ...HINGE, hands: [shoulder[0] + 0.03, shoulder[1] - 0.57 * Math.cos(angle), 0.19 + 0.57 * Math.sin(angle)], elbow: [-0.6, 0.6, 0.6], dumbbells: 'x' } }],
  'Upright row': [['shoulders'], (k) => { const hands = mix([0.12, 0.83, 0.22], [0.14, 1.3, 0.22], k); return { ...STAND, hands, bar: hands, elbow: [0, 0.5, 1] } }],
  'Barbell shrug': [['traps'], (k) => { const body = { ...STAND, shrug: mix(0, 0.07, k) }; const hands = hang(body, 0.12, 0.27); return { ...body, hands, bar: hands } }],
  'Dumbbell shrug': [['traps'], (k) => { const body = { ...STAND, shrug: mix(0, 0.07, k) }; return { ...body, hands: hang(body, 0.02, 0.27), dumbbells: 'x' } }],

  'Biceps curl': [['biceps'], curl({ dumbbells: 'z' }, 0.24)],
  'Hammer curl': [['biceps'], curl({ dumbbells: 'forearm' }, 0.22)],
  'Barbell curl': [['biceps'], (k) => { const pose = curl({}, 0.23)(k); return { ...pose, bar: pose.hands } }],
  'Skull crusher': [['triceps'], (k) => { const { shoulder } = torso(LIE); const hands = turn([shoulder[0] - 0.05, shoulder[1] + 0.285], mix(180, 283, k), 0.2); return { ...LIE, hands, bar: hands, elbow: [0.2, 1, 0], props: [BENCH] } }],
  'Overhead triceps extension': [['triceps'], (k) => { const hands = turn([0.05, 1.425 + 0.28], mix(303, 187, k), 0.05); return { ...STAND, hands, elbow: [1, 0.7, 0.35], single: 'y' } }],
  'Triceps pushdown': [['triceps'], (k) => { const body = { ...STAND, lean: 7, hip: [-0.05, 0.92] }; const { shoulder } = torso(body); const hands = turn([shoulder[0], shoulder[1] - 0.285], mix(112, 8, k), 0.17); return { ...body, hands, handle: [hands[0], hands[1], 0.24], elbow: [-1, -0.2, 0], cable: [0.42, 2.0], props: [{ type: 'tower', x: 0.8, y: 2.0, to: 0.42 }] } }],

  Crunch: [['abs'], (k) => { const body = { hip: [0.12, 0.12], lean: -90, bend: mix(0, 38, k) }; return { ...body, feet: [0.56, BONES.ankle, 0.13], knee: [0.3, 1, 0], hands: [...near(body, 0.03, 0.2), 0.12], elbow: [0, 0, 1] } }],
  'Glute bridge': [['glutes', 'hamstrings'], (k) => { const angle = mix(0, 30, k); return { hip: [-0.42 + 0.5 * Math.cos(rad(angle)), 0.12 + 0.5 * Math.sin(rad(angle))], lean: -90 - angle, feet: [0.42, BONES.ankle, 0.14], knee: [0.3, 1, 0], hands: [0.12, 0.04, 0.33], flat: true, elbow: [0, -0.2, 1] } }],
  'Hanging leg raise': [['abs'], (k) => { const angle = rad(mix(0, 88, k)); const pose = hangFrom(0, 0.3, [0, -1, 0.4]); return { ...pose, lean: mix(0, -8, k), feet: [pose.hip[0] + 0.838 * Math.sin(angle), pose.hip[1] - 0.838 * Math.cos(angle), 0.08], toes: mix(-60, 25, k), knee: [1, 0.3, 0] } }],
  'Hanging knee raise': [['abs'], (k) => { const angle = rad(mix(4, 98, k)); const pose = hangFrom(0, 0.3, [0, -1, 0.4]); const knee = [pose.hip[0] + 0.43 * Math.sin(angle), pose.hip[1] - 0.43 * Math.cos(angle)]; return { ...pose, lean: mix(0, -8, k), feet: [knee[0] - 0.42 * Math.sin(rad(12)), knee[1] - 0.41, 0.08], toes: -40, knee: [1, 0.3, 0] } }],
  'Dead bug': [['abs'], (k) => { const bent = [0.57, 0.52, 0.1], long = [0.95, 0.2, 0.1], up = [-0.36, 0.72, 0.19], back = [-0.93, 0.24, 0.19]; return { hip: [0.14, 0.12], lean: -90, feet: mix(bent, long, k), toes: 70, knee: [0, 1, 0], hands: up, elbow: [0.4, 0, 0.6], left: { feet: bent, toes: 70, knee: [0, 1, 0], hands: mix(up, back, k), elbow: [0.4, 1, 0.3] } } }],
  'Mountain climber': [['abs', 'quads'], (k) => { const back = [-0.72, 0.13, 0.1], tucked = [0.02, 0.24, 0.1]; return plank(0, { feet: mix(tucked, back, k), toes: mix(-40, -72, k), knee: [1, -0.4, 0.1], left: { feet: mix(back, tucked, k), toes: mix(-72, -40, k), knee: [1, -0.4, 0.1] } }) }],
  'Kettlebell swing': [['glutes', 'hamstrings'], (k) => { const body = { ...STAND, hip: mix([-0.29, 0.78], [0, 0.925], k), lean: mix(58, -2, k), feet: [0, BONES.ankle, 0.2], knee: [1, 0, 0.2] }; const { shoulder } = torso(body); const angle = rad(mix(-24, 84, k)); return { ...body, hands: [shoulder[0] + 0.585 * Math.sin(angle), shoulder[1] - 0.585 * Math.cos(angle), 0.05], elbow: [-0.3, -0.4, 1], kettlebell: true } }],
}
const ALTERNATE = new Set(['Mountain climber'])

export const hasMannequin = (name) => Object.hasOwn(MOVES, name)
export const MANNEQUIN_NAMES = Object.keys(MOVES)
export const muscles = (name) => MOVES[name][0]
/** Seconds for one repetition. */
export const repSeconds = (name) => ALTERNATE.has(name) ? 1.3 : 3.6
/** Position in the movement for a point in the repetition: a short pause at each end, with a slightly slower return. */
export function progressAt(phase) {
  const ease = (x) => x * x * (3 - 2 * x)
  if (phase < 0.06) return 0
  if (phase < 0.46) return ease((phase - 0.06) / 0.4)
  if (phase < 0.54) return 1
  return 1 - ease((phase - 0.54) / 0.46)
}

const subtract = (a, b) => a.map((value, index) => value - b[index]); const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0); const length = (a) => Math.hypot(...a)
/** Two-bone joint: where the knee or elbow goes so that both bones keep their length. `short` is how far the target was out of reach. */
export function bendJoint(root, target, first, second, pole) {
  const line = subtract(target, root); const full = length(line); const reach = Math.min(first + second - 1e-4, Math.max(Math.abs(first - second) + 1e-4, full)); const unit = line.map((value) => value / full)
  const forward = (first ** 2 - second ** 2 + reach ** 2) / (2 * reach); const out = Math.sqrt(Math.max(0, first ** 2 - forward ** 2))
  let side = subtract(pole, unit.map((value) => value * dot(pole, unit))); const size = length(side) || 1; side = side.map((value) => value / size)
  return { joint: root.map((value, index) => value + unit[index] * forward + side[index] * out), end: root.map((value, index) => value + unit[index] * reach), short: Math.abs(full - reach) }
}

/** Every joint position for an exercise at a point in its movement. */
export function solve(name, k) {
  const pose = MOVES[name][1](k); const body = torso(pose)
  const sides = [1, -1].map((side) => {
    const own = { ...pose, ...(side < 0 ? pose.left : undefined) }; const flip = ([x, y, z = 0]) => [x, y, z * side]
    const hip = [...pose.hip, BONES.hipHalf * side], shoulder = [...body.shoulder, BONES.shoulderHalf * side]
    const leg = bendJoint(hip, flip(own.feet), BONES.thigh, BONES.shin, flip(own.knee)); const arm = bendJoint(shoulder, flip(own.hands), BONES.upperArm, BONES.forearm, flip(own.elbow))
    return { side, hip, knee: leg.joint, ankle: leg.end, toes: own.toes || 0, turnout: (own.turnout ?? 8) * side, shoulder, elbow: arm.joint, hand: arm.end, flat: !!own.flat, empty: !!own.empty, short: Math.max(leg.short, arm.short) }
  })
  return { ...pose, ...body, sides }
}
