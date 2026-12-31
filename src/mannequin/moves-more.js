// More movements: home and bodyweight training, resistance bands, and the rest of the gym. They work like the ones in `moves.js`.
import { BONES, rad, mix, along, torso, near, hang, pulls, turn, STAND, BENCH, LIE, HINGE, hinge, lead, squat, press, pushed, under, racked, held, gently, curl, plank, hangFrom, leaning, onToes, beside, aim, toward, link, block, roll, cable, through, DECLINE, DECLINE_BENCH, crossed, skeleton, atLeast } from './kit.js'

export const GROUND = BONES.ankle, PALM = 0.029
export const FLOOR = { hip: [0.2, 0.12], lean: -90, feet: [0.62, GROUND, 0.17], knee: [0.3, 1, 0.1] }
/** Hands on the hips, for a body that stays more or less upright. */
export const onHips = ({ hip }) => ({ hands: [hip[0] + 0.02, hip[1] + 0.09, 0.17], elbow: [-0.5, 0, 1] })
/** Hands together in front of the chest. The body may have moved to one side. */
export const clasped = (body, f = 0.24, u = -0.13) => { const at = near(body, f, u), side = body.side || 0; return { hands: [...at, side + 0.045], elbow: [0.1, -1, 0.5], left: { hands: [...at, 0.045 - side], elbow: [0.1, -1, 0.5] } } }
/** A stretched band between two points, or one on each side. */
export const band = (a, b, both = true) => link(a, b, 0.009, 'band', both)
/** A band that the feet stand on, coming up beside them. `z` is where it leaves the floor. */
export const underfoot = (x, z = 0.205) => [link([x, 0.012, 0.115 - z], [x, 0.012, z - 0.115], 0.009, 'band', false), link([x, 0.012, z - 0.015], [x, 0.012, z], 0.009, 'band')]
/** Straight arms swung from hanging down (0) to straight ahead (90) and overhead (180). */
export const armsAt = (body, degrees, z = 0.2, reach = 0.6) => { const { shoulder } = torso(body); return [shoulder[0] + reach * Math.sin(rad(degrees)), shoulder[1] - reach * Math.cos(rad(degrees)), z] }

/** On hands and knees. */
export const CRAWL = { hip: [-0.2, 0.5], lean: 81, feet: [-0.618, 0.041, 0.1], toes: -172, knee: [0.5, -1, 0], hands: [0.3, PALM, 0.2], elbow: [-1, 0, 0.35], flat: true }
/** The right leg of `CRAWL`, bent at a right angle and lifted behind the body (`back`) or out to the side (`out`), in degrees. */
export function bentLeg(back, out = 0) {
  const slope = back - 4 * Math.max(0, 1 - back / 30) // kneeling, the ankle lies a little lower than the knee
  const up = Math.cos(rad(out)), wide = Math.sin(rad(out)); const { hip } = CRAWL; const thigh = [-Math.sin(rad(back)), -Math.cos(rad(back)) * up, wide], shin = [-Math.cos(rad(slope)), Math.sin(rad(slope)), 0]
  return { feet: [hip[0] + 0.43 * thigh[0] + 0.42 * shin[0], hip[1] + 0.43 * thigh[1] + 0.42 * shin[1], BONES.hipHalf + 0.43 * thigh[2]], knee: thigh.map((value, i) => value - shin[i]) }
}
/** Lying on the back with straight legs raised by some degrees. */
export const legsUp = ([x, y], degrees, reach = 0.835) => ({ feet: [x + reach * Math.cos(rad(degrees)), y + reach * Math.sin(rad(degrees)), 0.075], toes: degrees + 42, knee: [0, 1, 0] })
export const ON_FLOOR = { hands: [0.13, 0.029, 0.3], elbow: [0, -0.2, 1], flat: true }
/** Knees on the floor and a straight body from there up, `degrees` from the floor. */
export const fromKnees = (degrees, [x, y] = [-0.5, 0.065]) => ({ hip: [x + 0.43 * Math.cos(rad(degrees)), y + 0.43 * Math.sin(rad(degrees))], lean: 90 - degrees })

/** Lines on the floor that slide by, so that a body walking on the spot is seen to move. They run across x, or along it. */
export const linesAcross = (gone, gap = 0.6) => [-3, -2, -1, 0, 1, 2, 3].map((n) => { const x = n * gap - gone % gap; const wide = 0.5 * Math.sqrt(Math.max(0.0001, 1.75 ** 2 - x * x)); return link([x, 0.002, -wide], [x, 0.002, wide], 0.006, 'rubber', false) })
export const linesAlong = (gone, gap = 0.4) => [-3, -2, -1, 0, 1, 2, 3].map((n) => { const z = n * gap - gone % gap; const wide = 0.4 * Math.sqrt(Math.max(0.0001, 1.2 ** 2 - z * z)); return link([-wide, 0.002, z], [wide, 0.002, z], 0.006, 'rubber', false) })

/** A walking foot at a moment of its stride, seen from the moving hips: on the ground until `lift`, then through the air to the next step. */
export function stride(t, size, lift, { height = 0.1, ahead = 0.25, toes = [-32, 12] } = {}) {
  const at = ((t % 1) + 1) % 1; const [go, y, turned] = through(at, [[0, [0, 0, toes[1] * 0.5]], [0.08, [0, 0, 0]], [lift - 0.18, [0, 0, 0]], [lift, [0.03, height * 0.55, toes[0]]], [(lift + 1) / 2 + 0.04, [0.55, height, toes[0] * 0.2]], [1, [1, 0, toes[1] * 0.5]]])
  return { x: go * size - at * size + ahead, y, toes: turned }
}

/** A barbell from the floor to the shoulders in one pull. */
export function cleaned(k) {
  return through(k, [...pulls([0, 0.3, 0.41, 0.46, 0.5]), ...turnedOver([0.6, 0.715, 0.94], { hip: [-0.11, 0.79], lean: 5 }), [1, racked({ hip: [-0.03, 0.92], lean: 0 })]])
}
/** Where the elbow points while it goes from beside the bar, under it, to the front. It turns evenly about the line from the shoulder to the hand. */
function around(body, hands, share) {
  const { shoulder } = torso(body); const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const unit = (v) => v.map((value) => value / Math.hypot(...v)); const line = unit([hands[0] - shoulder[0], hands[1] - shoulder[1], hands[2] - BONES.shoulderHalf])
  const down = toward(body, 0, -1, 0); const u = unit(down.map((value, i) => value - dot(down, line) * line[i])); const v = [line[1] * u[2] - line[2] * u[1], line[2] * u[0] - line[0] * u[2], line[0] * u[1] - line[1] * u[0]]; const angle = (pole) => Math.atan2(dot(pole, v), dot(pole, u))
  const turned = mix(angle(toward(body, -0.07, -0.4, 0.91)), angle(toward(body, 1, 0.1, 0.4)), share); return u.map((value, i) => value * Math.cos(turned) + v[i] * Math.sin(turned))
}
/** From the last of the pull to the shoulders: the elbows go up and then swing round in front of the bar, while the body drops to catch it in `low`. */
export function turnedOver([high, round, caught], low) {
  const swung = (share) => { const body = { hip: mix([-0.03, 0.91], low.hip, gently(0, 1, share)), lean: mix(-2, low.lean, share) }; const hands = [...near(body, mix(0.172, 0.12, share), 0), mix(0.27, 0.3, share)]; return { ...held({ ...body, hands, elbow: around(body, hands, share) }), bar: near(body, mix(0.172, 0.095, share), 0.065 * share ** 3), rack: gently(0.1, 1, share) } }
  return [[high, held({ hip: [-0.03, 0.925], lean: -3, hands: [0.13, 1.13, 0.27], elbow: [-0.3, 0.4, 1] })], ...[0, 0.2, 0.4, 0.6, 0.8].map((share) => [mix(round, caught, share), swung(share)]), [caught, racked(low)]]
}

const UPPER = {
  'Decline barbell bench press': (k) => { const pose = press(DECLINE, [0.34, 0.35], [0.17, -0.15], [0.5, -1, 0.9], { props: DECLINE_BENCH })(k); return { ...pose, bar: pose.hands, elbow: under(DECLINE, pose.hands) } },
  'Dumbbell floor press': (k) => ({ ...FLOOR, ...pushed(FLOOR, 1 - k, [-13, 74], [48, 82]), dumbbells: 'z', view: 0.55 }),
  'Dumbbell pullover': (k) => { const { shoulder } = torso(LIE); const angle = mix(-4, 98, k); return { ...LIE, hands: [shoulder[0] - 0.51 * Math.sin(rad(angle)), shoulder[1] + 0.51 * Math.cos(rad(angle)), 0.085], elbow: [0, 0, 1], single: 'y', sits: [0.09, -0.01], tilt: angle, view: 0.5, props: [BENCH] } },
  'Knee push-up': (k) => ({ ...fromKnees(mix(32, 8, k)), feet: [-0.86, 0.29, 0.07], toes: -150, knee: [0.3, -1, 0], hands: [0.27, PALM, 0.27], flat: true, elbow: [-1, 0.6, 0.7], view: 0.5, wide: 1.6 }),
  'Wide push-up': (k) => plank(k, { hands: [0.52, PALM, 0.47], elbow: [-0.35, 0.6, 1], view: 0.75 }, { top: 14.8, low: 4.8 }),
  'Decline push-up': (k) => plank(k, { hands: [0.5, PALM, 0.29], elbow: [-1, 0.3, 0.9], ground: 0.45, view: 0.55, props: [{ type: 'bench', x: -0.78, length: 0.34, height: 0.45, wide: true }] }, { top: -1.2, low: -14, ankle: [-0.72, 0.45 + onToes(72)] }),
  'Archer push-up': (k) => {
    // Down to one hand and back up, then down to the other
    const half = (time, low, over) => [time, { low, over }]; const { low, over } = through(k, [half(0, 0, 0), half(0.25, 1, 1), half(0.5, 0, 0), half(0.75, 1, -1), half(1, 0, 0)], true)
    const c = 0.165 * over, tip = Math.asin(c / 1.345) / Math.PI * 180; const pose = plank(low, {}, { top: 13.6, low: 5.6 }); const elbow = [-0.4, 0.5, 1]
    return { ...pose, side: 0.845 * Math.sin(rad(tip)), tip: -tip, list: -tip, feet: [-0.705, onToes(72), 0.13], hands: [0.56, PALM, 0.5], elbow, view: 0.95, wide: 1.5 }
  },

  'Wide-grip pull-up': (k) => ({ ...hangFrom(k, 0.52, [0, -1, 0.9], 0.08), hip: [mix(-0.06, -0.14, k), mix(1.24, 1.58, k)], shrug: 0 }),
  'Scapular pull-up': (k) => { const pose = hangFrom(0, 0.3, [0, -1, 0.4]); return { ...pose, shrug: mix(0.045, -0.045, k), hip: [mix(-0.06, 0, k), mix(1.115, 1.205, k)], lean: mix(0, -7, k), feet: [mix(-0.22, -0.18, k), mix(0.37, 0.465, k), 0.09] } },
  Superman: (k) => { const body = { hip: [-0.1, 0.125], lean: 91, bend: mix(0, -20, k) }; const angle = mix(2, 13, k); return { ...body, feet: [body.hip[0] - 0.84 * Math.cos(rad(angle)), 0.095 + 0.84 * Math.sin(rad(angle)), 0.1], toes: -176 - angle, knee: [0, -1, 0], hands: [...near(body, mix(0.028, -0.02, k), 0.6), 0.2], elbow: [0, 0.3, 1], view: 0.45, wide: 2.1 } },
  'Reverse snow angel': (k) => { const body = { hip: [-0.1, 0.125], lean: 91, bend: -9 }; const { shoulder } = torso(body); const angle = mix(12, 166, k); return { ...body, feet: [-0.94, 0.1, 0.1], toes: -176, knee: [0, -1, 0], hands: [shoulder[0] + 0.6 * Math.cos(rad(angle)), shoulder[1] + 0.02, BONES.shoulderHalf + 0.6 * Math.sin(rad(angle))], elbow: [0, 1, 0], view: 0.6, wide: 2.1 } },
  'Renegade row': (k) => {
    const y = 0.06, down = [0.52, y, 0.2], up = [0.2, 0.52, 0.25]; const key = (time, right, left, twist) => [time, { right, left, twist }]
    const { right, left, twist } = through(k, [key(0, down, down, 0), key(0.05, down, down, 0), key(0.24, up, down, -9), key(0.45, down, down, 0), key(0.55, down, down, 0), key(0.74, down, up, 9), key(0.95, down, down, 0), key(1, down, down, 0)], true)
    return { ...plank(0, { hands: right, twist, feet: [-0.72, 0.13, 0.24], flat: false, elbow: [-0.7, 0.7, 0.25], dumbbells: 'x', left: { hands: left }, view: 0.6 }, { top: 23.4 }) }
  },
  'Resistance band row': (k) => { const body = { hip: [-0.3, 0.12], lean: mix(8, -4, k) }; const { shoulder } = torso(body); const hands = mix([shoulder[0] + 0.56, shoulder[1] - 0.2, 0.12], [...near(body, 0.17, -0.28), 0.2], k); return { ...body, feet: [0.52, 0.12, 0.09], toes: 82, knee: [0.1, 1, 0], hands, elbow: [-1, -0.4, 0.25], thumb: [0, 1, 0], view: 0.6, props: [band(hands, [0.615, 0.12, 0.155]), link([0.615, 0.12, -0.155], [0.615, 0.12, 0.155], 0.009, 'band', false)] } },

  'Pike push-up': (k) => { const lean = mix(131, 143, k); return { hip: mix([-0.07, 0.865], [0.12, 0.73], k), lean, feet: [-0.45, 0.13, 0.12], toes: -52, knee: [1, 0.2, 0], hands: [0.5, PALM, 0.27], flat: true, elbow: [-1, 0.2, 0.55], view: 0.5 } },
  'Handstand push-up': (k) => { const y = mix(0.578, 0.42, k); return { hip: [mix(-0.01, -0.04, k), y + 0.5], lean: 180, feet: [-0.17, y + 0.5 + 0.828, 0.09], toes: 118, knee: [-1, 0, 0], hands: [0.02, PALM, 0.29], flat: true, elbow: [1, 0.2, 0.9], view: 0.85, wide: 1.3, frame: [[-0.4, 2.0], [0.4, 0]], props: [block([-0.32, 1.05, 0], [0.07, 2.1, 1.15], 'rubber')] } },
  'Band pull-apart': (k) => { const angle = rad(mix(12, 76, k)); const hands = [0.58 * Math.cos(angle) + 0.02, 1.4, BONES.shoulderHalf + 0.58 * Math.sin(angle)]; return { ...STAND, hands, elbow: [-0.3, -1, 0.3], thumb: [Math.sin(angle), 0, -Math.cos(angle)], view: 0.95, wide: 1.8, props: [band([hands[0] + 0.01, hands[1], -hands[2]], [hands[0] + 0.01, hands[1], hands[2]], false)] } },
  'Landmine press': (k) => {
    const pivot = [1.72, 0.06, 0]; const angle = rad(mix(39, 53, k)), reach = mix(1.95, 2, k); const hands = [pivot[0] - reach * Math.cos(angle), pivot[1] + reach * Math.sin(angle), 0.13]; const body = { hip: [mix(-0.02, 0.055, k), 0.89], lean: mix(3, 13, k) }; const at = (d) => pivot.map((value, i) => value + (hands[i] - value) * d)
    return { ...STAND, ...body, feet: [-0.29, 0.13, 0.13], toes: -24, knee: [1, 0, 0.1], hands, elbow: [-0.2, -1, 0.35], left: { ...onHips(body), feet: [0.24, GROUND, 0.12], toes: 0 }, view: 0.55, wide: 2.2, frame: [[1.8, 0.1]], props: [link(at(0), at(1.035), 0.02, 'steel', false), link(at(0.81), at(0.835), 0.17, 'blue', false), block([pivot[0], 0.03, 0], [0.26, 0.06, 0.3])] }
  },
  'Resistance band shoulder press': (k) => { const hands = mix([0.12, 1.48, 0.32], [0.06, 2.0, 0.26], k); const [x, y, z] = hands; return { ...STAND, feet: [0, GROUND, 0.22], hands, elbow: [0.2, -1, 0.02], thumb: [0, 0, -1], view: 0.85, props: [band([x, y, z - 0.04], [x, y, z + 0.045]), band([x, y, z + 0.045], [0.12, 0.02, 0.295]), ...underfoot(0.12, 0.295)] } },

  'Diamond push-up': (k) => plank(k, { hands: [0.44, PALM, 0.05], elbow: [-1, 0.3, 0.7], view: 0.7 }, { top: 17.2 }),
  'Triceps kickback': (k) => { const body = { ...HINGE, lean: 68 }; const [x, y] = near(body, 0.02, -0.285); return { ...body, hands: turn([x, y], mix(14, -80, k), 0.252), elbow: toward(body, -0.4, -1, 0.1), dumbbells: 'forearm', view: 0.6 } },
  'Reverse curl': (k) => { const pose = curl({}, 0.24)(k); return { ...pose, bar: pose.hands } },
  'Rope hammer curl': (k) => ({ ...curl({ rope: 'below', cable: [0.5, 0.14] }, mix(0.15, 0.125, k), 30)(k), view: 0.75, frame: [[0.7, 1.3]], props: [{ type: 'tower', x: 0.62, y: 1.7 }] }),
  'Overhead cable triceps extension': (k) => { const body = { ...STAND, hip: [0.02, 0.88], lean: 20 }; const { shoulder } = torso(body); const hands = turn([shoulder[0] + 0.17, shoulder[1] + 0.225], mix(282, 138, k), 0.06); return { ...body, feet: [0.3, GROUND, 0.12], left: { feet: [-0.28, 0.12, 0.12], toes: -20 }, hands, elbow: [0.6, 1, 0.3], rope: true, cable: [-0.72, 1.9], view: 0.75, props: [{ type: 'tower', x: -1.0, y: 1.9, to: -0.72 }] } },
  'Resistance band curl': (k) => { const pose = curl({}, 0.23)(k); return { ...pose, thumb: [0, 0, 1], view: 0.7, props: [band(pose.hands, [0.06, 0.02, 0.205]), ...underfoot(0.06)] } },
  'Bodyweight triceps extension': (k) => { const bar = [0.5, 0.87]; return { ...plank(k, { hands: [...bar, 0.17], flat: false, elbow: [0.1, -1, 0.2], feet: [-0.95, 0.13, 0.1], view: 0.6, props: [link([...bar, -0.72], [...bar, 0.72], 0.016, 'steel', false), block([0.5, 0.45, 0.72], [0.07, 0.9, 0.07], 'rubber', 0, true), block([0.5, 0.02, 0.72], [0.6, 0.04, 0.09], 'rubber', 0, true)] }, { top: 46.5, low: 31, ankle: [-0.95, 0.13] }) } },
}

const LEGS = {
  'Bodyweight squat': (k) => { const body = squat(k, [-0.27, 0.5], 34); return { ...body, hands: armsAt(body, mix(6, 88, lead(k)), 0.17), elbow: [-0.3, -1, 0.2] } },
  'Jump squat': (k) => {
    const out = [-1, -0.2, 0.3]; const key = (time, hip, lean, feet, toes, hands) => [time, { hip, lean, feet: [...feet, 0.16], toes, hands }]
    const pose = through(k, [key(0, [0, 0.92], 2, [0, GROUND], 0, [0.05, 0.84, 0.25]), key(0.3, [-0.24, 0.56], 38, [0, GROUND], 0, [-0.26, 0.62, 0.27]), key(0.43, [-0.04, 0.88], 14, [0.02, 0.1], -14, [0.1, 0.8, 0.26]), key(0.5, [0.02, 1.05], 4, [0.03, 0.22], -45, [0.12, 0.96, 0.27]), key(0.58, [0.02, 1.16], 2, [0.02, 0.33], -52, [0.1, 1.07, 0.29]), key(0.66, [0, 1.03], 5, [0.01, 0.19], -28, [0.13, 0.95, 0.28]), key(0.72, [-0.03, 0.87], 12, [0, GROUND], 0, [0.16, 0.8, 0.27]), key(0.82, [-0.17, 0.69], 27, [0, GROUND], 0, [0.18, 0.67, 0.26]), key(1, [0, 0.92], 2, [0, GROUND], 0, [0.05, 0.84, 0.25])], true)
    return { ...pose, knee: [1, 0, 0.35], elbow: out, view: 0.7 }
  },
  'Dumbbell sumo squat': (k) => { const body = { ...STAND, hip: [mix(0, -0.12, k), mix(0.865, 0.55, k)], lean: mix(2, 16, lead(k)), feet: [0, GROUND, 0.37], knee: [0.65, 0, 1.2], turnout: 40 }; const [x, y] = hang(body, mix(0.13, 0.11, k)); return { ...body, hands: [x, y + 0.067, 0.09], elbow: [-0.3, 0, 1], single: 'y', sits: [0.08, 0.04], view: 0.95, wide: 1.2 } },
  'Split squat': (k) => { const body = { hip: mix([-0.13, 0.84], [-0.16, 0.53], k), lean: mix(3, 7, k) }; return { ...body, ...onHips(body), feet: [0.16, GROUND, 0.1], knee: [1, 0, 0.1], left: { feet: [-0.6, onToes(52), 0.1], toes: -52, knee: [0.6, -1, 0] }, view: 0.6 } },
  'Forward lunge': (k) => { const pose = through(k, [[0, { hip: [-0.3, 0.92], lean: 1, front: [-0.3, GROUND, 0], back: [-0.3, GROUND, 0] }], [0.48, { hip: [-0.07, 0.86], lean: 4, front: [0.2, 0.14, 8], back: [-0.3, 0.11, -18] }], [0.7, { hip: [0.08, 0.72], lean: 5, front: [0.42, GROUND, 0], back: [-0.29, 0.15, -36] }], [1, { hip: [0.16, 0.53], lean: 7, front: [0.42, GROUND, 0], back: [-0.3, onToes(54), -54] }]]); const { hip, lean, front, back } = pose; return { hip, lean, ...onHips(pose), feet: [front[0], front[1], 0.1], toes: front[2], knee: [1, 0, 0.1], left: { feet: [back[0], back[1], 0.1], toes: back[2], knee: [0.7, -1, 0] }, view: 0.6 } },
  'Side lunge': (k) => { const pose = through(k, [[0, { hip: [0, 0.92], lean: 1, side: -0.32, right: [GROUND, -0.2] }], [0.42, { hip: [-0.04, 0.86], lean: 7, side: -0.1, right: [0.13, 0.24] }], [0.76, { hip: [-0.12, 0.72], lean: 21, side: 0.2, right: [GROUND, 0.62] }], [1, { hip: [-0.22, 0.54], lean: 33, side: 0.29, right: [GROUND, 0.62] }]]); const { hip, lean, side, right } = pose; const arms = clasped(pose); return { hip, lean, side, ...arms, feet: [0, ...right], turnout: 14, knee: [1, 0, mix(0.3, 1.8, k) + mix(0, -0.7, k ** 5)], left: { ...arms.left, feet: [0, GROUND, 0.44], knee: [1, 0, 0.1] }, view: 1.2, wide: 1.9 } },
  'Curtsy lunge': (k) => { const body = { hip: mix([0, 0.92], [-0.1, 0.56], k), lean: mix(1, 15, k), turnHips: mix(0, -12, k) }; const arms = clasped(body); return { ...body, ...arms, feet: [0.12, GROUND, 0.1], knee: [1, 0, 0.1], left: { ...arms.left, feet: mix([0, GROUND, 0.12], [-0.46, onToes(52), -0.26], k), toes: mix(0, -52, k), knee: mix([1, 0, 0.1], [0.5, -1, 0.1], lead(k)) }, view: 0.95, wide: 1.4 } },
  'Pistol squat': (k) => { const body = { hip: [mix(-0.03, -0.24, lead(k)), mix(0.915, 0.38, k)], lean: mix(3, 44, lead(k)), side: 0.05 * -1 }; return { ...body, feet: [0, GROUND, 0.05], knee: [1, 0, 0.15], hands: [...armsAt(body, mix(35, 90, k), 0.15).slice(0, 2), 0.12], elbow: [-0.3, -1, 0.3], left: { hands: [...armsAt(body, mix(35, 90, k), 0.15).slice(0, 2), 0.22], feet: mix([0.26, 0.2, 0.13], [0.55, 0.36, 0.13], k), toes: mix(18, 72, k), knee: [0.3, 1, 0] }, view: 0.7 } },
  'Wall sit': (k) => { const body = { hip: [-0.2, mix(0.505, 0.497, k)], lean: -1 }; return { ...body, feet: [0.23, GROUND, 0.13], knee: [0.6, 1, 0.1], hands: [0.0, 0.612, 0.145], flat: true, elbow: [-1, 0, 0.5], view: 0.8, frame: [[-0.4, 1.5]], props: [block([-0.388, 0.85, 0], [0.08, 1.7, 1.2])] } },
  'Single-leg glute bridge': (k) => { const angle = mix(0, 30, k); const hip = [-0.42 + 0.5 * Math.cos(rad(angle)), 0.12 + 0.5 * Math.sin(rad(angle))]; return { hip, lean: -90 - angle, feet: [0.42, GROUND, 0.1], knee: [0.3, 1, 0], hands: [0.1, 0.029, 0.33], flat: true, elbow: [0, -0.2, 1], left: { ...legsUp(hip, mix(34, 32, k), 0.83) }, view: 0.55 } },
  'Donkey kick': (k) => ({ ...CRAWL, ...bentLeg(mix(0, 98, k)), toes: mix(-172, -122, k) - mix(0, 98, k), left: { feet: CRAWL.feet, toes: -172, knee: CRAWL.knee }, view: 0.35, wide: 1.5 }),
  'Fire hydrant': (k) => ({ ...CRAWL, ...bentLeg(0, mix(0, 72, k)), tip: mix(0, 6, k), left: { feet: CRAWL.feet, knee: CRAWL.knee }, view: -0.75, wide: 1.5 }),
  'Bodyweight calf raise': (k) => raised(k),
  'Single-leg calf raise': (k) => raised(k, { side: -0.055, left: { feet: [-0.24, 0.4, 0.09], toes: -66, knee: [1, -0.2, 0] } }, 0.045),
  'Dumbbell Romanian deadlift': (k) => { const body = hinge(k, 72); return { ...body, hands: hang(body, mix(0.17, 0.14, lead(k)), 0.2), dumbbells: 'z' } },
  'Single-leg Romanian deadlift': (k) => { const lean = mix(3, 80, k); const hip = [mix(0, -0.09, k), mix(0.92, 0.88, k)]; const body = { hip, lean }; return { ...STAND, ...body, feet: [0, GROUND, 0.07], left: { feet: [hip[0] - 0.832 * Math.sin(rad(lean)), Math.max(GROUND + 0.012, hip[1] - 0.832 * Math.cos(rad(lean))), 0.1], toes: -lean, knee: [0.6, -1, 0] }, hands: hang(body, atLeast(torso(body).shoulder[0] + 0.02, 0.17), 0.21), dumbbells: 'z', view: 0.6 } },
  'Nordic curl': (k) => { const knee = [-0.25, 0.11]; const body = fromKnees(mix(90, 20, k), knee); return { ...body, bend: mix(0, -2, k), feet: [knee[0] - 0.415, 0.046, 0.1], toes: -160, knee: [0.5, -1, 0], hands: [...near(body, mix(0.24, 0.2, k), mix(-0.12, 0.02, k)), 0.22], elbow: toward(body, 0, -1, 0.6), view: 0.5, wide: 1.8, props: [block([-0.3, 0.025, 0], [0.5, 0.05, 0.5], 'pad'), roll([-0.6, 0.16], 0.3), block([-0.6, 0.09, 0.33], [0.06, 0.18, 0.06], 'rubber', 0, true), block([-0.61, 0.02, 0.33], [0.4, 0.04, 0.08], 'rubber', 0, true)] } },
  'Trap bar deadlift': (k) => {
    const body = { ...STAND, hip: [mix(-0.3, 0, k), mix(0.52, 0.92, lead(k))], lean: mix(49, 0, k), feet: [-0.03, GROUND, 0.12], knee: [1, 0, 0.2] }; const [x, y, z] = hang(body, 0.05, 0.31); const front = 0.36, corner = 0.17, wide = 0.45; const bars = [1, -1].flatMap((way) => [link([x + way * front, y, 0], [x + way * front, y, corner], 0.016), link([x + way * front, y, corner], [x, y, wide], 0.016)])
    return { ...body, hands: [x, y, z], view: 0.8, wide: 1.7, props: [...bars, link([x - 0.18, y, z], [x + 0.18, y, z], 0.015), link([x, y, wide], [x, y, 0.86], 0.024), link([x, y, 0.56], [x, y, 0.61], 0.2, 'red'), link([x, y, 0.616], [x, y, 0.655], 0.2, 'blue')] }
  },
  'Cable glute kickback': (k) => { const body = { ...STAND, hip: [-0.08, 0.905], lean: 24 }; const angle = mix(-14, 40, k); const ankle = [body.hip[0] - 0.79 * Math.sin(rad(angle)), body.hip[1] - 0.79 * Math.cos(rad(angle)), 0.1]; const way = along(angle), shin = (d, out = 0) => [ankle[0] + way[0] * d + way[1] * out, ankle[1] + way[1] * d - way[0] * out, 0.1]; return { ...body, feet: ankle, toes: -angle + 6, knee: [1, 0.2, 0], hands: [0.6, 1.16, 0.17], elbow: [0, -1, 0.5], left: { feet: [-0.02, GROUND, 0.1], toes: 0, knee: [1, 0, 0] }, view: 0.45, props: [{ ...link(shin(0.045), shin(0.095), 0.046, 'rubber', false), worn: true }, ...cable(shin(0.07, 0.066), [0.72, 0.16, 0.1], false), block([0.8, 0.85, 0], [0.12, 1.7, 0.3]), block([0.8, 0.02, 0], [0.4, 0.04, 0.56]), link([0.6, 1.16, -0.24], [0.6, 1.16, 0.24], 0.016, 'steel', false), link([0.6, 1.16, 0.14], [0.76, 1.16, 0.14], 0.014)] } },
  'Cable pull-through': (k) => { const body = { ...hinge(k, 64), feet: [0, GROUND, 0.25], knee: [1, 0, 0.6] }; const hands = mix([0.13, 0.842, 0.04], [-0.1, 0.58, 0.04], k); return { ...body, hands, elbow: [-0.3, 0.3, 1], rope: 'below', thumb: [Math.cos(rad(mix(62, 25, k))), Math.sin(rad(mix(62, 25, k))), 0], cable: [-0.92, 0.22], view: 0.6, props: [{ type: 'tower', x: -1.02, y: 1.5 }] } },
  'Banded lateral walk': (k) => {
    const step = 0.36, gone = step * (k % 1), narrow = 0.15; const foot = (start, end) => { const [go, y] = through(k % 1, [[0, [0, 0]], [start, [0, 0]], [(start + end) / 2, [0.5, 0.07]], [end, [1, 0]], [1, [1, 0]]]); return [go * step - gone, GROUND + y] }
    const [r, ry] = foot(0.02, 0.44), [l, ly] = foot(0.54, 0.96); const side = through(k % 1, [[0, 0], [0.5, 0.045], [1, 0]], true); const right = narrow + 0.02 + r, left = narrow - 0.02 - l; const body = { hip: [-0.1, 0.8], lean: 20, side }; const arms = clasped(body)
    const ring = (x) => link([x, ry + 0.07, right + 0.055], [x, ly + 0.07, -left - 0.055], 0.012, 'band', false), end = (y, z) => link([0.088, y + 0.07, z], [-0.045, y + 0.07, z], 0.012, 'band', false)
    return { ...body, ...arms, feet: [0, ry, right], knee: [1, 0, 0.5], left: { ...arms.left, feet: [0, ly, left], knee: [1, 0, 0.5] }, view: 1.0, wide: 1.6, props: [ring(0.088), ring(-0.045), end(ry, right + 0.055), end(ly, -left - 0.055), ...linesAlong(gone, step)] }
  },
}
/** On the toes. The heels start on the floor. */
function raised(k, extra = {}, z = 0.1) { const lift = rad(mix(0, 34, k)); const ankle = [0.12 - 0.12 * Math.cos(lift) + 0.055 * Math.sin(lift), 0.025 + 0.055 * Math.cos(lift) + 0.12 * Math.sin(lift)]; const body = { ...STAND, hip: [0.01, ankle[1] + 0.847], feet: [...ankle, z], toes: mix(0, -34, k), ...extra }; return { ...body, ...onHips(body), left: extra.left && { ...extra.left, feet: [extra.left.feet[0], extra.left.feet[1] + ankle[1] - GROUND, extra.left.feet[2]] } } }

const CORE = {
  Plank: (k) => { const y = mix(0.342, 0.334, k); const angle = Math.asin((y - onToes(72)) / 1.345); const ankle = [-0.72, onToes(72)]; const reach = ankle[0] + 1.345 * Math.cos(angle); return { hip: [ankle[0] + 0.845 * Math.cos(angle), ankle[1] + 0.845 * Math.sin(angle)], lean: 90 - angle / Math.PI * 180, feet: [...ankle, 0.1], toes: -72, knee: [0, -1, 0], hands: [reach + 0.255, 0.029, 0.13], elbow: [0, -1, 0.1], flat: true, view: 0.5, wide: 1.9 } },
  'Side plank': (k) => {
    const tip = mix(72, 72.6, k); const hip = [0, mix(0.361, 0.353, k)], side = -0.084; const { shoulders } = skeleton({ hip, side, tip, list: tip, lean: 0 }); const [top, low] = shoulders; const foot = 0.72
    return { hip, side, tip, list: tip, lean: 0, feet: [0.01, 0.145, foot + 0.012], knee: [1, 0, 0], toes: 0, rolled: -72, turnout: 0, hands: [0.02, top[1] + 0.6, top[2]], elbow: [-1, 0, 0], left: { feet: [0, 0.071, -(foot - 0.012)], hands: [0.255, 0.029, -low[2]], elbow: [0, -1, 0], flat: true }, view: 1.15, wide: 2.2 }
  },
  'Hollow hold': (k) => { const body = { hip: [0.02, 0.115], lean: -90, bend: mix(24, 26, k) }; return { ...body, ...legsUp(body.hip, mix(17, 19, k)), hands: [...near(body, 0.13, 0.59), 0.17], elbow: [0, 0, 1], view: 0.5, wide: 2.1 } },
  'Sit-up': (k) => { const body = { hip: [0.02, 0.125], lean: mix(-90, -24, k), bend: through(k, [[0, 0], [0.4, 30], [1, 20]]) }; return { ...body, ...crossed(body), feet: [0.47, GROUND, 0.13], knee: [0.3, 1, 0], view: 0.55 } },
  'Reverse crunch': (k) => { const lean = mix(-90, -138, k); const hip = [-0.1 - 0.2 * Math.sin(rad(lean)), 0.12 - 0.2 * Math.cos(rad(lean))]; return { hip, lean, bend: -90 - lean, feet: mix([0.5, 0.53, 0.08], [0.2, 0.83, 0.08], k), toes: mix(62, 100, k), knee: [-1, 0.8, 0], ...ON_FLOOR, view: 0.5 } },
  'Lying leg raise': (k) => ({ hip: [0, 0.12], lean: -90, ...legsUp([0, 0.12], mix(5, 88, k)), ...ON_FLOOR, hands: [0, 0.029, 0.28], view: 0.5 }),
  'Flutter kick': (k) => { const body = { hip: [0, 0.12], lean: -90, bend: 17 }; const { feet, ...leg } = legsUp(body.hip, mix(8, 27, k)); const other = legsUp(body.hip, mix(27, 8, k)); return { ...body, ...leg, feet, left: other, ...ON_FLOOR, hands: [0, 0.029, 0.28], view: 0.5 } },
  'V-up': (k) => { const body = { hip: [0, 0.12], lean: mix(-90, -38, k), bend: mix(0, 24, k) }; const { shoulder } = torso(body); const angle = rad(mix(178, 22, k)); return { ...body, ...legsUp(body.hip, mix(3, 59, k)), hands: [shoulder[0] + 0.6 * Math.cos(angle), shoulder[1] + 0.6 * Math.sin(angle), 0.17], elbow: [0, 0, 1], view: 0.5, wide: 2.1 } },
  'Toe touch': (k) => { const body = { hip: [0.12, 0.12], lean: mix(-90, -80, k), bend: mix(4, 48, k) }; const { shoulder } = torso(body); const angle = rad(mix(84, 62, k)); return { ...body, ...legsUp(body.hip, 87), hands: [shoulder[0] + 0.59 * Math.cos(angle), shoulder[1] + 0.59 * Math.sin(angle), 0.12], elbow: [0, 0, 1], view: 0.5 } },
  'Bird dog': (k) => {
    const { hip } = CRAWL; const floor = { hands: CRAWL.hands, elbow: [-1, 0, 0.35], feet: CRAWL.feet, knee: [0.5, -1, 0], toes: -172 }, { shoulder } = torso(CRAWL)
    const lifted = { hands: [...shoulder.map((value, i) => value + (i ? 0.03 : 0.585)), 0.2], elbow: [0, -0.7, 0.7] }, long = { feet: [hip[0] - 0.832, hip[1] + 0.02, 0.1], knee: [0.2, -1, 0], toes: -112 }; const key = (time, right, left) => [time, { right: { ...floor, ...right }, left: { ...floor, ...left } }]
    const { right, left } = through(k, [key(0), key(0.04), key(0.2, lifted, long), key(0.3, lifted, long), key(0.46), key(0.54), key(0.7, long, lifted), key(0.8, long, lifted), key(0.96), key(1)], true)
    const own = (side) => ({ ...side, flat: leaning(side.hands[1]) }); return { ...CRAWL, ...own(right), left: own(left), view: 0.4, wide: 1.9, frame: [[-1.05, 0.5], [0.9, 0.6]] }
  },
  'Plank shoulder tap': (k) => {
    const { hip, lean } = plank(0); const { shoulder } = torso({ hip, lean }); const down = [0.53, PALM, 0.19], tap = [shoulder[0] + 0.02, shoulder[1] - 0.11, -0.13], over = [0.6, 0.24, 0.12]; const prop = [-1, 0.2, 0.6], out = [-0.2, -0.6, 0.9]
    const key = (time, right, left, side) => [time, { right, left, side }], hand = (hands, elbow) => ({ hands, elbow }); const rest = hand(down, prop), mid = hand(over, [-0.7, -0.2, 0.8]), up = hand(tap, out)
    const { right, left, side } = through(k, [key(0, rest, rest, 0), key(0.04, rest, rest, -0.01), key(0.14, mid, rest, -0.022), key(0.25, up, rest, -0.026), key(0.36, mid, rest, -0.022), key(0.46, rest, rest, -0.01), key(0.54, rest, rest, 0.01), key(0.64, rest, mid, 0.022), key(0.75, rest, up, 0.026), key(0.86, rest, mid, 0.022), key(0.96, rest, rest, 0.01), key(1, rest, rest, 0)], true)
    return { ...plank(0, { feet: [-0.72, 0.13, 0.22], side, ...right, flat: leaning(right.hands[1]), left: { ...left, flat: leaning(left.hands[1]) }, view: 0.75 }) }
  },
  'Pallof press': (k) => { const body = { ...STAND, hip: [-0.03, 0.885], lean: 5, feet: [0, GROUND, 0.19], knee: [1, 0, 0.3] }; const [x, y] = mix(near(body, 0.2, -0.14), near(body, 0.57, -0.1), k); return { ...body, hands: [x, y, 0.045], elbow: [-0.3, -0.7, 0.9], view: 0.75, wide: 2.3, props: sideCable([x, y, 0], [0.1, y, -1.05], 1.9) } },
  'Cable woodchop': (k) => {
    const turned = mix(1, -1, k); const body = { ...STAND, hip: [-0.05, mix(0.9, 0.84, k)], lean: mix(2, 17, k), twist: 46 * turned, turnHips: 16 * turned, feet: [0, GROUND, 0.22], knee: [1, 0, 0.3] }; const u = mix(0.2, -0.42, k), f = Math.sqrt(0.55 ** 2 - u ** 2); const arm = (side) => ({ hands: beside(body, f, u, 0.04, side), elbow: aim(body, -0.2, -0.8, 0.6, side) }); const right = arm(1), left = arm(-1)
    // One short handle runs through both hands and turns with the shoulders
    const one = right.hands, two = [left.hands[0], left.hands[1], -left.hands[2]], end = (share) => mix(one, two, share); return { ...body, ...right, left, view: 0.85, wide: 2.3, frame: [[0, 2.0]], props: sideCable(end(1.8), [0.4, 1.95, -1.05], 2.05, [end(-0.8), end(1.8)]) }
  },
  'Dumbbell side bend': (k) => { const list = mix(-24, 14, k); const body = { ...STAND, hip: [0, 0.922], list, tip: list * 0.2, side: -list * 0.0016 }; const [right] = skeleton(body).shoulders; const z = atLeast(right[2] + 0.045, 0.262 + body.side); return { ...body, hands: [0.02, right[1] - Math.sqrt(0.606 ** 2 - (z - right[2]) ** 2), z], elbow: [-1, 0, 0.2], dumbbells: 'x', left: { ...onHips(body), hands: [0.02, 1.02, 0.18 - body.side], empty: true }, view: 1.15, wide: 1.2 } },
  'Toes-to-bar': (k) => { const { shoulder, lean, foot } = through(k, [[0, { shoulder: [-0.06, 1.66], lean: 0, foot: [-0.12, 0.33, -60] }], [0.45, { shoulder: [-0.16, 1.69], lean: -20, foot: [0.8, 1.02, 18] }], [0.72, { shoulder: [-0.25, 1.73], lean: -40, foot: [0.74, 1.75, 62] }], [1, { shoulder: [-0.32, 1.77], lean: -58, foot: [0.07, 2.3, 118] }]]); const hipAt = [shoulder[0] - 0.5 * Math.sin(rad(lean)), shoulder[1] - 0.5 * Math.cos(rad(lean))]; return { ...hangFrom(0, 0.3, [0, -1, 0.4]), shrug: 0, hip: hipAt, lean, feet: [foot[0], foot[1], 0.08], toes: foot[2], knee: [hipAt[1] - foot[1], foot[0] - hipAt[0], 0], view: 0.6 } },
}
/** A cable column standing on the far side, with the cable running from the hands to its wheel. */
function sideCable(hands, wheel, height, ends = [-0.09, 0.09].map((z) => [hands[0], hands[1], z])) { return [...cable(hands, wheel, false), link(...ends, 0.014, 'steel', false), block([wheel[0], height / 2, wheel[2] - 0.06], [0.12, height, 0.09]), block([wheel[0], 0.02, wheel[2] - 0.06], [0.5, 0.04, 0.4])] }

const WHOLE = {
  'Jumping jack': (k) => { const { arm, wide, hip, y } = through(k, [[0, { arm: 9, wide: 0.1, hip: 0.915, y: GROUND }], [0.24, { arm: 88, wide: 0.26, hip: 0.95, y: 0.15 }], [0.5, { arm: 160, wide: 0.4, hip: 0.862, y: GROUND }], [0.76, { arm: 88, wide: 0.26, hip: 0.95, y: 0.15 }], [1, { arm: 9, wide: 0.1, hip: 0.915, y: GROUND }]], true); const { shoulder } = torso({ hip: [0, hip], lean: 0 }); return { hip: [0, hip], lean: 0, feet: [0, y, wide], toes: -(y - GROUND) * 480, turnout: 12, knee: [1, 0, 0.4], hands: [0.05, shoulder[1] - 0.59 * Math.cos(rad(arm)), BONES.shoulderHalf + 0.59 * Math.sin(rad(arm))], elbow: [-1, 0, 0], view: 1.15, wide: 1.7 } },
  'High knees': (k) => {
    const up = [0.37, 0.52, -8], stand = [-0.02, GROUND, 0], push = [-0.04, 0.16, -30], rise = [0.05, 0.27, -34]; const fore = { hands: [0.32, 1.26, 0.2], elbow: [-1, -0.6, 0.2] }, aft = { hands: [0.06, 1.04, 0.24], elbow: [-1, 0.5, 0.2] }
    const key = (time, hip, right, left, a, b) => [time, { hip: [-0.02, hip], right, left, a, b }]; const { hip, right, left, a, b } = through(k, [key(0, 0.925, up, stand, aft, fore), key(0.25, 0.955, rise, push, { hands: [0.2, 1.1, 0.23], elbow: [-1, -0.1, 0.2] }, { hands: [0.2, 1.1, 0.23], elbow: [-1, -0.1, 0.2] }), key(0.5, 0.925, stand, up, fore, aft), key(0.75, 0.955, push, rise, { hands: [0.2, 1.1, 0.23], elbow: [-1, -0.1, 0.2] }, { hands: [0.2, 1.1, 0.23], elbow: [-1, -0.1, 0.2] }), key(1, 0.925, up, stand, aft, fore)], true)
    const leg = ([x, y, toes]) => ({ feet: [x, y, 0.09], toes, knee: [1, 0.1, 0] }); return { hip, lean: 3, ...leg(right), ...a, left: { ...leg(left), ...b }, view: 0.6 }
  },
  Inchworm: (k) => {
    // Down, then out in small steps of the hands. The way back is the same in reverse.
    const key = (time, hip, lean, ankle, right, left, elbow) => [time, { hip, lean, ankle, right, left, elbow }]; const down = PALM, up = 0.1; const arms = [-0.4, 0, 1];
    const { hip, lean, ankle, right, left, elbow } = through(k, [
      key(0, [-0.45, 0.92], 1, [-0.45, GROUND, 0], [-0.4, 0.84], [-0.4, 0.84], [-1, 0, 0.4]), key(0.09, [-0.5, 0.915], 38, [-0.45, GROUND, 0], [-0.1, 0.73], [-0.1, 0.73], [-0.9, 0, 0.6]), key(0.18, [-0.53, 0.9], 88, [-0.45, GROUND, 0], [0.0, 0.33], [0.0, 0.33], [-0.8, 0, 0.8]), key(0.28, [-0.52, 0.87], 140, [-0.45, GROUND, 0], [0.0, down], [0.0, down], arms),
      key(0.35, [-0.44, 0.86], 136, [-0.45, GROUND, 0], [0.1, up], [0.0, down], arms), key(0.42, [-0.36, 0.85], 130, [-0.45, 0.085, -4], [0.2, down], [0.02, down], arms), key(0.5, [-0.25, 0.81], 122, [-0.44, 0.09, -14], [0.2, down], [0.22, up], arms), key(0.58, [-0.14, 0.75], 113, [-0.42, 0.1, -28], [0.22, down], [0.44, down], arms),
      key(0.67, [0.0, 0.66], 101, [-0.4, 0.115, -46], [0.46, up], [0.45, down], arms), key(0.77, [0.13, 0.54], 88, [-0.38, 0.125, -60], [0.74, down], [0.48, down], arms), key(0.88, [0.28, 0.45], 77, [-0.37, 0.13, -70], [0.76, down], [0.64, up * 0.8], arms), key(1, [0.433, 0.412], 71.8, [-0.37, 0.13, -72], [0.87, down], [0.87, down], [-1, 0.3, 0.7])])
    const hand = (at) => ({ hands: [...at, 0.24], flat: leaning(at[1], 0.4) }); return { hip, lean, feet: [ankle[0], ankle[1], 0.1], toes: ankle[2], knee: [1, -0.1, 0], elbow, ...hand(right), left: hand(left), view: 0.55 }
  },
  'Bear crawl': (k) => {
    const size = 0.4; const arm = (t) => stride(t, size, 0.52, { height: 0.09, ahead: 0.2 }), leg = (t) => stride(t, size, 0.52, { height: 0.07, ahead: 0.2 }); const body = { hip: [-0.2, 0.545], lean: 89, side: 0.012 * Math.sin(k * Math.PI * 2), twist: 3 * Math.sin(k * Math.PI * 2) }
    const side = (t) => { const a = arm(t), b = leg(t + 0.5); return { hands: [0.32 + a.x - 0.03, PALM + a.y, 0.2], flat: true, elbow: [-1, 0, 0.5], feet: [-0.5 + b.x, 0.13 + b.y, 0.13], toes: -66, knee: [0.7, -1, 0.1] } }
    return { ...body, ...side(k), left: side(k + 0.5), view: 0.5, wide: 1.6, props: linesAcross(size * (k % 1), size) }
  },
  'Skater jump': (k) => {
    const land = { hip: [-0.17, 0.68], lean: 37, side: 0.36, right: [0, GROUND, 0.42, 0], left: [-0.36, 0.27, 0.3, -42], a: [-0.05, 0.66, 0.68], b: [0.42, 0.72, 0.18] }, air = { hip: [-0.06, 1.0], lean: 16, side: 0, right: [-0.06, 0.26, 0.24, -34], left: [-0.06, 0.26, -0.24, -34], a: [0.22, 0.94, 0.34], b: [0.22, 0.94, -0.34] }, push = { hip: [-0.1, 0.83], lean: 25, side: 0.2, right: [0.01, 0.1, 0.42, -12], left: [-0.2, 0.3, 0.1, -36], a: [0.16, 0.76, 0.55], b: [0.3, 0.78, -0.02] }
    const over = ({ hip, lean, side, right, left, a, b }) => { const flip = ([x, y, z, ...more]) => [x, y, -z, ...more]; return { hip, lean, side: -side, right: flip(left), left: flip(right), a: flip(b), b: flip(a) } }
    const { hip, lean, side, right, left, a, b } = through(k, [[0, land], [0.14, push], [0.25, air], [0.38, { ...over(push), hip: [-0.1, 0.86] }], [0.5, over(land)], [0.64, over(push)], [0.75, air], [0.88, { ...push, hip: [-0.1, 0.86] }], [1, land]], true)
    return { hip, lean, side, feet: right.slice(0, 3), toes: right[3], knee: [1, 0, 0], hands: a, elbow: [-0.8, 0, 0.7], left: { feet: [left[0], left[1], -left[2]], toes: left[3], knee: [1, 0, 0], hands: [b[0], b[1], -b[2]], elbow: [-0.8, 0, 0.7] }, view: 1.2, wide: 2 }
  },
  'Dumbbell thruster': (k) => { const pose = through(k, [[0, { hip: [-0.24, 0.5], lean: 19, hands: [0.11, 1.055, 0.26] }], [0.5, { hip: [-0.05, 0.84], lean: 6, hands: [0.185, 1.415, 0.268] }], [0.66, { hip: [0, 0.918], lean: 1, hands: [0.15, 1.56, 0.25] }], [1, { hip: [0, 0.922], lean: 0, hands: [0.03, 2.01, 0.23] }]]); return { ...STAND, ...pose, feet: [0, GROUND, 0.17], knee: [1, 0, 0.35], elbow: [0.6, -1, 0.25], dumbbells: 'x', view: 0.7, frame: [[0, 2.12]] } },
  'Dumbbell snatch': (k) => {
    const pose = through(k, [[0, { hip: [-0.36, 0.58], lean: 57, hands: [0.13, 0.25, 0.03], elbow: [-0.6, 0.1, 0.8] }], [0.3, { hip: [-0.29, 0.8], lean: 47, hands: [0.13, 0.55, 0.06], elbow: [-0.6, 0.1, 0.8] }], [0.46, { hip: [-0.07, 0.9], lean: 10, hands: [0.15, 0.88, 0.12], elbow: [-0.4, 0.2, 1] }], [0.6, { hip: [0, 0.925], lean: -2, hands: [0.22, 1.25, 0.23], elbow: [-0.2, 0.1, 1] }], [0.69, { hip: [-0.02, 0.89], lean: 1, hands: [0.25, 1.46, 0.25], elbow: [0.15, -0.3, 1] }], [0.78, { hip: [-0.05, 0.85], lean: 4, hands: [0.2, 1.68, 0.24], elbow: [0.5, -0.65, 0.7] }], [0.89, { hip: [-0.04, 0.86], lean: 3, hands: [0.08, 1.9, 0.21], elbow: [0.5, -0.8, 0.5] }], [1, { hip: [0, 0.922], lean: 0, hands: [0.02, 2.015, 0.2], elbow: [0.5, -1, 0.3] }]])
    const { shoulder } = torso(pose); return { ...STAND, ...pose, feet: [-0.05, GROUND, 0.2], knee: [1, 0, 0.3], dumbbells: 'z', left: { hands: [shoulder[0] + 0.02 - pose.lean * 0.002, shoulder[1] - 0.585, 0.3], elbow: [-1, 0, 0.4], empty: true }, view: 0.75, frame: [[0, 2.18]] }
  },
  'Power clean': (k) => { const pose = cleaned(k); return { ...STAND, feet: [-0.05, GROUND, 0.14], ...pose, view: 0.75, frame: [[0, 1.85]] } },
  "Farmer's carry": (k) => {
    const size = 1; const t = k % 1; const right = stride(t, size, 0.6), left = stride(t + 0.5, size, 0.6); const body = { hip: [0, 0.885 - 0.012 * Math.cos(t * Math.PI * 4 + 0.6)], lean: 3, side: 0.012 * Math.sin(t * Math.PI * 2 + 0.5), turnHips: 4 * Math.cos(t * Math.PI * 2), twist: -3 * Math.cos(t * Math.PI * 2) }
    const foot = ({ x, y, toes }) => ({ feet: [x, GROUND + y, 0.08], toes, knee: [1, 0, 0.05] }); const swing2 = 0.035 * Math.cos(t * Math.PI * 2); const { shoulder } = torso(body); const hand = (way) => ({ hands: [shoulder[0] + 0.015 - way * swing2, shoulder[1] - 0.6, 0.27], elbow: [-1, 0, 0.2] })
    return { ...body, ...foot(right), ...hand(1), left: { ...foot(left), ...hand(-1) }, dumbbells: 'x', view: 0.7, wide: 1.5, props: linesAcross(size * t, size / 2) }
  },
}
export const MORE = { ...UPPER, ...LEGS, ...CORE, ...WHOLE }
