// More versions of the exercises for the legs: other stances, bars, machines and bands. They work like the ones in `moves.js`.
import { BONES, rad, mix, torso, near, hang, STAND, onBack, lead, squat, lunge, hinge, onToes, support, toward, link, block, rail, cable, through, skeleton, bendJoint, gently, crossed, stack } from './kit.js'
import { MOVES } from './moves.js'
import { MORE, GROUND, PALM, onHips, clasped, band, armsAt, CRAWL, linesAcross, stride } from './moves-more.js'
import { smith, column, leg } from './moves-machines.js'
import { ON_SIDE, PILLOW } from './moves-weights.js'
import { BODY_MOVES, mast, straps, onStrap, bridge } from './moves-body.js'
import { post } from './moves-upper.js'

const ARM_KEYS = new Set(['hands', 'elbow', 'wrist', 'flat', 'palm', 'thumb', 'bar', 'rack', 'dumbbells', 'kettle', 'hung', 'single', 'sits', 'tilt', 'empty', 'handle', 'cable', 'rope'])
const without = (pose) => Object.fromEntries(Object.entries(pose).filter(([key]) => !ARM_KEYS.has(key)))
/** A pose without its arms and whatever they hold, so that they can hold something else. */
export const bare = (pose) => ({ ...without(pose), ...(pose.left && { left: without(pose.left) }) })
/** A bar across the upper back. */
export const backed = (pose, z = 0.36) => { const bar = onBack(pose); return { ...pose, bar, hands: [...bar, z], elbow: [-0.4, -1, 0.2] } }
/** A dumbbell hanging in each hand. */
export const bells = (pose, z = 0.27, way = 'x', ahead = 0.02) => ({ ...pose, hands: hang(pose, torso(pose).shoulder[0] + ahead, z), elbow: [-1, -0.2, 0.2], dumbbells: way })
const handsOnHips = (pose) => ({ ...pose, ...onHips(pose) })
const holding = (pose) => { const { left, ...arms } = clasped(pose); return { ...pose, ...arms, left: { ...pose.left, ...left } } }

/** A loop of band round both legs, on the thighs just above the knees or on the shins (`on` 1). `share` is how far down that bone it sits. */
export function looped(pose, share = 0.8, r = 0.07, on = 0) {
  const { hips } = skeleton(pose)
  const [right, left] = [1, -1].map((side, i) => {
    const own = { ...pose, ...(side < 0 ? pose.left : undefined) }; const flip = ([x, y, z = 0]) => [x, y, z * side]; const { joint, end } = bendJoint(hips[i], flip(own.feet), BONES.thigh, BONES.shin, flip(own.knee)); const [a, b] = on ? [joint, end] : [hips[i], joint]
    const at = mix(a, b, share); const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const across = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long]
    return [[1, 0.35], [0.4, 1], [-0.4, 1], [-1, 0.35]].map(([off, out]) => [at[0] + across[0] * r * off, at[1] + across[1] * r * off, at[2] + side * r * out])
  })
  return [link(right[0], left[0], 0.009, 'band', false), link(right[3], left[3], 0.009, 'band', false), ...[right, left].flatMap((points) => [0, 1, 2].map((n) => link(points[n], points[n + 1], 0.009, 'band', false)))].map((part) => ({ ...part, worn: true }))
}
/** Stepping back into a lunge, with the front foot at `x`. The step is lifted off the floor on its way. */
const stepBack = (k, x = 0.1) => { const { hip, lean, back } = through(k, [[0, { hip: [-0.02, 0.918], lean: 1, back: [-0.02, GROUND, 0] }], [0.4, { hip: [-0.05, 0.86], lean: 4, back: [-0.32, 0.17, -34] }], [0.68, { hip: [-0.12, 0.73], lean: 7, back: [-0.6, 0.158, -50] }], [1, { hip: [-0.16, 0.535], lean: 9, back: [-0.62, onToes(52), -52] }]]); return { hip: [hip[0] + x - 0.1, hip[1]], lean, feet: [x, GROUND, 0.1], knee: [1, 0, 0.1], left: { feet: [back[0] + x - 0.1, back[1], 0.1], toes: back[2], knee: [0.7, -1, 0] }, view: 0.65 } }
const CHAIR_HIGH = { type: 'bench', x: -0.815, length: 0.34, height: 0.45, wide: true }
/** The back foot on a bench, `x` metres further ahead than in the version with dumbbells. */
const raisedBack = (k) => ({ ...bare(lunge(k, [-0.655, 0.524, -170], mix([-0.02, 0.85], [-0.15, 0.55], k))), view: 0.65, props: [CHAIR_HIGH] })
/** Stepping onto a box beside the body and back down. */
const splitStance = (k) => bare(MORE['Split squat'](k))
const forward = (k) => bare(MORE['Forward lunge'](k))
const steppedUp = (k) => bare(MOVES['Step-up'](k))
/** On the balls of the feet on the edge of a step, so that the heels can sink below it. */
const onEdge = (k, step) => { const lift = rad(mix(-17, 32, k)); return { feet: [0.12 - 0.12 * Math.cos(lift) + 0.055 * Math.sin(lift), step + 0.025 + 0.055 * Math.cos(lift) + 0.12 * Math.sin(lift), 0.1], toes: mix(17, -32, k), ground: step } }
/** Lying face down on the floor with the forehead on the hands. */
const FACE_DOWN = { hip: [0, 0.115], lean: 90, hands: [0.72, 0.0215, 0.06], palm: [[0.35, 0, -0.94], [0.94, 0, 0.35]], flat: true, elbow: [0, 0.15, 1] }
/** A dumbbell lying across the body, held at both ends. */
const across = ([x, y]) => [link([x, y, -0.09], [x, y, 0.09], 0.015, 'steel', false), link([x, y, 0.07], [x, y, 0.16], 0.062, 'rubber')]
/** The hips pushed up with the shoulders on a bench. */
const thrust = (k, from = -36, to = 0) => bare(MOVES['Hip thrust'](mix((from + 36) / 36, (to + 36) / 36, k)))
/** Hips up off the floor: how high the bridge is from 0 to 1. */
const bridged = (k, shoulder) => ({ ...bridge(mix(0, 30, k), shoulder), feet: [0.42, GROUND, 0.14], knee: [0.3, 1, 0], hands: [0.1, PALM, 0.33], flat: true, elbow: [0, -0.2, 1] })

const SQUATS = {
  'Low-bar squat': (k) => { const body = squat(k, [-0.33, 0.49], 48, [0, GROUND, 0.2], [1, 0, 0.45]); const bar = near(body, -0.136, 0.012); return { ...body, turnout: 16, bar, hands: [...bar, 0.42], elbow: [-1, -0.55, 0.2] } },
  'Wide-stance squat': (k) => { const body = squat(k, [-0.25, 0.5], 34, [0, GROUND, 0.33], [1, 0, 1]); return { ...backed({ ...body, hip: [body.hip[0], body.hip[1] - 0.03 * (1 - k)] }), turnout: 32, view: 0.85 } },
  'Narrow-stance squat': (k) => ({ ...backed(squat(k, [-0.25, 0.49], 38, [0, GROUND, 0.095], [1, 0, 0.05])), turnout: 4 }),
  'Heel-elevated squat': (k) => { const body = squat(k, [-0.15, 0.47], 20, [0, onToes(14), 0.13], [1, 0, 0.2]); return { ...backed(body), toes: -14, view: 0.55, props: [block([-0.115, 0.017, 0], [0.13, 0.034, 0.52])] } },
  'Safety bar squat': (k) => { const body = squat(k, [-0.26, 0.49], 28, [0, GROUND, 0.19], [1, 0, 0.42]); const bar = near(body, -0.115, 0.075); const at = (f, u, z) => [...near(body, f, u), z]; return { ...body, turnout: 14, bar, hands: at(0.225, -0.045, 0.125), elbow: [0.1, -1, 0.35], thumb: [...near({ hip: [0, 0], lean: body.lean }, 0.55, 0.83).map((value, i) => value - near({ hip: [0, 0], lean: body.lean }, 0, 0)[i]), 0], view: 0.7, props: [{ ...link(at(-0.1, 0.08, 0.13), at(0.05, 0.128, 0.13), 0.034, 'pad'), worn: true }, { ...link(at(0.05, 0.128, 0.13), at(0.165, 0.075, 0.127), 0.03, 'pad'), worn: true }, link(at(0.165, 0.075, 0.127), at(0.265, -0.11, 0.123), 0.014)] } },
  'Barbell hack squat': (k) => { const { hip, lean, x } = through(k, [[0, { hip: [0.02, 0.918], lean: -3, x: -0.15 }], [0.45, { hip: [-0.06, 0.74], lean: 11, x: -0.225 }], [0.75, { hip: [-0.09, 0.635], lean: 19, x: -0.265 }], [1, { hip: [-0.115, 0.535], lean: 26, x: -0.29 }]]); const body = { ...STAND, hip, lean, feet: [0, GROUND, 0.16], knee: [1, 0, 0.3] }; const hands = hang(body, x, 0.29); return { ...body, hands, bar: hands, elbow: [-1, 0, 0.35], view: -0.85 } },
  'Kettlebell front squat': (k) => { const body = squat(k, [-0.22, 0.47], 17, [0, GROUND, 0.19], [1, 0, 0.42]); return { ...body, turnout: 14, hands: [...near(body, 0.205, 0.0), 0.15], elbow: toward(body, 0.12, -1, 0.2), thumb: [-0.92, 0.2, -0.3], hung: [...toward(body, 0.5, -0.2, 0.95)], dumbbells: 'x', kettle: true, view: 0.75 } },
  'Sumo squat': (k) => ({ ...holding(bare(MORE['Dumbbell sumo squat'](k))), view: 0.95, wide: 1.2 }),
  'Chair squat': (k) => { const body = squat(k, [-0.36, 0.575], 38, [0, GROUND, 0.16], [1, 0, 0.3]); return { ...body, hands: armsAt(body, mix(6, 86, lead(k)), 0.18), elbow: [-0.3, -1, 0.2], view: 0.7, props: [{ type: 'chair', x: -0.36, height: 0.46 }] } },
  'Suspension squat': (k) => { const anchor = [0.62, 2.2]; const body = squat(k, [-0.36, 0.46], 24, [0, GROUND, 0.17], [1, 0, 0.35]); const { shoulder } = torso(body); const angle = mix(38, 96, lead(k)); const hands = [...onStrap(anchor, mix(1.09, 1.09, k), [shoulder[0] + mix(0.42, 0.555, k) * Math.sin(rad(angle)), shoulder[1] - mix(0.42, 0.555, k) * Math.cos(rad(angle))]), 0.14]; return { ...body, hands, elbow: [-0.4, -1, 0.25], view: 0.65, wide: 1.6, props: [...mast(1.35, 0.62, 2.2), ...straps(anchor, hands)] } },
  'Skater squat': (k) => { const { hip, lean, back } = through(k, [[0, { hip: [-0.02, 0.915], lean: 4, back: [-0.3, 0.36, -62] }], [0.5, { hip: [-0.13, 0.72], lean: 24, back: [-0.56, 0.34, -92] }], [1, { hip: [-0.21, 0.44], lean: 41, back: [-0.79, 0.24, -112] }]]); const body = { hip, lean, side: -0.045 }; const at = armsAt(body, mix(14, 84, lead(k)), 0.17); return { ...body, feet: [0, GROUND, 0.055], knee: [1, 0, 0.12], hands: at, elbow: [-0.3, -1, 0.3], left: { feet: [back[0], back[1], 0.12], toes: back[2], knee: [0.4, -1, 0] }, view: 0.6, wide: 1.5 } },
  'Dumbbell jump squat': (k) => { const pose = bare(MORE['Jump squat'](k)); return bells(pose, 0.29 + 0.09 * gently(0.95, 0.62, pose.hip[1])) },
  'Pogo jump': (k) => { const t = k % 1; const high = 0.5 - 0.5 * Math.cos(t * 2 * Math.PI), hop = 0.17 * high ** 1.25; return { hip: [0, 0.893 + hop + 0.02 * high], lean: 3, feet: [0.01, GROUND + 0.02 + hop, 0.08], toes: mix(-11, -48, high ** 0.7), knee: [1, 0, 0.1], hands: [0.2 - 0.03 * high, 1.05 + hop * 1.05 + 0.03 * high, 0.27], elbow: [-1, -0.45, 0.3], empty: true, view: 0.7 } },
}

const LUNGES = {
  'Barbell split squat': (k) => ({ ...backed(splitStance(k)), frame: [[0, 1.6]] }),
  'Barbell Bulgarian split squat': (k) => backed(raisedBack(k)),
  'Barbell reverse lunge': (k) => backed(stepBack(k)),
  'Barbell step-up': (k) => ({ ...backed(steppedUp(k)), frame: [[0, 1.95]] }),
  'Dumbbell lunge': (k) => bells(forward(k)),
  'Dumbbell split squat': (k) => bells(splitStance(k)),
  'Bodyweight Bulgarian split squat': (k) => holding(raisedBack(k)),
  'Front-foot elevated split squat': (k) => { const step = 0.12; const body = { hip: mix([-0.1, 0.885], [-0.09, 0.56], k), lean: mix(3, 7, k) }; return handsOnHips({ ...body, feet: [0.22, step + GROUND, 0.1], ground: step, turnout: 0, knee: [1, 0, 0.12], left: { feet: [-0.5, onToes(56), 0.1], toes: -56, ground: 0, knee: [0.6, -1, 0] }, view: 0.6, props: [block([0.265, step / 2, 0.1], [0.36, step, 0.34])] }) },
  'Bodyweight reverse lunge': (k) => handsOnHips(stepBack(k)),
  'Bodyweight walking lunge': (k) => handsOnHips(bare(MOVES['Walking lunge'](k))),
  'Bodyweight step-up': (k) => { const pose = steppedUp(k); return holding(pose) },
  'Lateral step-up': (k) => { const step = 0.3; const { hip, lean, side, foot } = through(k, [[0, { hip: [-0.04, 0.875], lean: 12, side: 0.02, foot: [0, GROUND, 0.13, 0] }], [0.35, { hip: [-0.07, 0.95], lean: 17, side: 0.1, foot: [0, 0.13, 0.09, -22] }], [0.7, { hip: [-0.03, 1.12], lean: 9, side: 0.135, foot: [0.0, 0.29, 0.05, -14] }], [1, { hip: [0, step + 0.918], lean: 2, side: 0.14, foot: [0.02, step + 0.09, 0.035, -4] }]]); const body = { hip, lean, side }; return holding({ ...body, feet: [0, step + GROUND, 0.21], ground: step, knee: [1, 0, 0.12], left: { feet: foot.slice(0, 3), toes: foot[3], ground: -1, knee: [1, 0, 0.05] }, view: 1.05, wide: 1.4, frame: [[0, 1.95]], props: [block([0.02, step / 2, 0.29], [0.46, step, 0.44])] }) },
  'Step-down': (k) => { const step = 0.25; const { hip, lean, foot } = through(k, [[0, { hip: [-0.01, step + 0.917], lean: 2, foot: [0, step + GROUND, 0] }], [0.3, { hip: [-0.03, step + 0.86], lean: 6, foot: [0.2, step + 0.1, 4] }], [1, { hip: [-0.1, 0.84], lean: 17, foot: [0.33, 0.105, 12] }]]); const body = { hip, lean }; return { ...body, feet: [0, step + GROUND, 0.09], ground: step, knee: [1, 0, 0.1], left: { feet: [foot[0], foot[1], 0.1], toes: foot[2], ground: 0, knee: [1, 0, 0.05] }, hands: armsAt(body, mix(8, 66, k), 0.22), elbow: [-0.4, -1, 0.3], empty: true, view: 0.65, wide: 1.3, props: [block([-0.09, step / 2, 0], [0.42, step, 0.56])] } },
}

const HINGES = {
  'B-stance Romanian deadlift': (k) => { const body = { ...hinge(k, 70), feet: [0, GROUND, 0.1], left: { feet: [-0.21, onToes(38), 0.1], toes: -38, knee: [1, 0, 0.1] } }; return { ...body, hands: hang(body, mix(0.17, 0.14, lead(k)), 0.21), dumbbells: 'z', view: 0.6 } },
  'Bodyweight single-leg deadlift': (k) => { const pose = bare(MORE['Single-leg Romanian deadlift'](k)); const { shoulder } = torso(pose); return { ...pose, hands: [shoulder[0] + mix(0.06, 0.03, k), shoulder[1] - 0.585, 0.2], elbow: [-1, 0, 0.25], empty: true } },
  'Dumbbell hip thrust': (k) => { const pose = thrust(k); const at = [pose.hip[0] + 0.005, pose.hip[1] + 0.168]; return { ...pose, hands: [at[0] - 0.045, at[1] + 0.005, 0.19], flat: true, palm: [[1, -0.1, 0], [0.1, 1, 0]], elbow: [-0.2, -0.5, 1], view: 0.75, props: [...pose.props, ...across(at)] } },
  'Bodyweight hip thrust': (k) => { const pose = thrust(k, -34, 4); return { ...pose, ...crossed(pose), view: 0.6 } },
  'Single-leg hip thrust': (k) => { const pose = thrust(k, -30, 0); const [x, y] = pose.hip; const thigh = rad(mix(74, 66, k)), shin = rad(mix(-6, -4, k)); return { ...pose, feet: [0.47, GROUND, 0.1], knee: [0.3, 1, 0.05], hands: [-0.61, 0.479, 0.52], flat: true, palm: [[0, 0, 1], [1, 0, 0]], elbow: [0.2, 0.5, 1], left: { feet: [x + 0.43 * Math.cos(thigh) + 0.42 * Math.cos(shin), y + 0.43 * Math.sin(thigh) + 0.42 * Math.sin(shin), 0.09], toes: 72, knee: [0, 1, 0] }, view: 0.6 } },
  'Barbell glute bridge': (k) => { const pose = bare(bridged(k)); const slope = rad(mix(0, 30, k)); const bar = [pose.hip[0] - 0.15 * Math.sin(slope) + mix(-0.035, 0.02, k), pose.hip[1] + 0.155 * Math.cos(slope)]; return { ...pose, feet: [0.42, GROUND, 0.17], knee: [0.3, 1, 0.1], bar, hands: [...bar, 0.33], elbow: [0, -0.4, 1], view: 0.7 } },
  'Resistance band glute bridge': (k) => { const pose = { ...bridged(k), feet: [0.42, GROUND, 0.17], knee: [0.3, 1, 0.28] }; return { ...pose, view: 0.7, props: looped(pose) } },
  'Feet-elevated glute bridge': (k) => ({ ...bridged(k), ...bridge(mix(3, 36, k)), feet: [0.47, 0.45 + GROUND, 0.12], ground: 0.45, view: 0.55, props: [{ type: 'bench', x: 0.61, length: 0.4, height: 0.45, wide: true }] }),
  'Glute bridge march': (k) => {
    const t = k % 1; const pose = bridged(1); const lifted = (at) => { const share = through(((at % 1) + 1) % 1, [[0, 0], [0.06, 0], [0.24, 1], [0.3, 1], [0.48, 0], [1, 0]], true); const thigh = rad(mix(66, 100, share)); const [x, y] = pose.hip; const up = [x + 0.43 * Math.cos(thigh) + 0.41, y + 0.43 * Math.sin(thigh) - 0.03]; const [fx, fy] = mix([0.42, GROUND], up, share); return { feet: [fx + 0.05 * Math.sin(share * Math.PI), fy, 0.12], toes: mix(0, 24, share), knee: [0.2, 1, 0] } }
    return { ...pose, side: 0.012 * Math.sin(t * 2 * Math.PI) * -1, ...lifted(t), left: lifted(t - 0.5), view: 0.55 }
  },
  'Resistance band glute kickback': (k) => { const { foot } = through(k, [[0, { foot: [-0.618, 0.041] }], [0.45, { foot: [-0.8, 0.2] }], [1, { foot: [-1.025, 0.56] }]], false, false); const pose = { ...CRAWL, feet: [...foot, 0.1], toes: mix(-172, -112, k), knee: [0.5, -1, 0], left: { feet: CRAWL.feet, toes: -172, knee: CRAWL.knee } }; return { ...pose, view: 0.35, wide: 1.9, props: looped(pose, 0.78) } },
  'Standing glute kickback': (k) => { const body = { ...STAND, hip: [-0.02, 0.914], lean: mix(6, 18, k), side: -0.05 }; const angle = rad(mix(-3, 36, k)); return handsOnHips({ ...body, feet: [body.hip[0] - 0.83 * Math.sin(angle), body.hip[1] - 0.83 * Math.cos(angle), 0.1], toes: mix(4, -34, k), ground: -1, knee: [1, 0.1, 0], left: { feet: [0, GROUND, 0.05], toes: 0, ground: 0, knee: [1, 0, 0] }, view: 0.55 }) },
}

const HIPS = {
  'Resistance band clamshell': (k) => { const pose = BODY_MOVES.Clamshell(k); return { ...pose, props: looped(pose, 0.8, 0.066) } },
  'Resistance band hip abduction': (k) => { const pose = leg(mix(4, 34, k), -1); const own = { ...pose, left: { ...pose.left, hands: [0.1, 1.22, 0.5], flat: true, palm: [[0, 1, 0], [1, 0, 0]], elbow: [-0.3, -1, 0.1] }, frame: [[0, 1.75]] }; return { ...own, wide: 1.7, props: [block([0.05, 1.05, -0.562], [0.9, 2.1, 0.06]), ...looped(own, 0.8, 0.052, 1)] } },
  'Monster walk': (k) => {
    const size = 0.52; const foot = (at) => { const { x, y, toes } = stride(at, size, 0.62, { height: 0.07, ahead: 0.16, toes: [-14, 6] }); return { feet: [x, GROUND + y, 0.23], toes, knee: [1, 0, 0.55] } }
    const pose = holding({ hip: [-0.13, 0.79], lean: 24, side: 0.03 * Math.sin((k % 1) * 2 * Math.PI) * -1, turnout: 10, ...foot(k), left: foot(k + 0.5) }); return { ...pose, view: 0.85, wide: 1.5, props: [...looped(pose, 0.8, 0.072), ...linesAcross(size * (k % 1), size)] }
  },
  'Resistance band leg curl': (k) => { const angle = rad(mix(1, 108, k)); const [x, y] = FACE_DOWN.hip; const ankle = [x - 0.43 - 0.42 * Math.cos(angle), y - 0.02 + 0.42 * Math.sin(angle)]; const way = [-Math.cos(angle), Math.sin(angle)]; const behind = [ankle[0] - way[0] * 0.055 + way[1] * 0.05, ankle[1] - way[1] * 0.055 - way[0] * 0.05]; return { ...FACE_DOWN, feet: [...ankle, 0.1], toes: mix(-170, -205, k), knee: [-0.2, -1, 0], view: 0.5, wide: 2.3, frame: [[-1.5, 0.5]], props: [{ ...band([...behind, 0.036], [...behind, 0.164]), worn: true }, band([...behind, 0.036], [-1.52, 0.42, 0.02]), band([...behind, 0.164], [-1.52, 0.42, 0.05]), ...post(-1.57, 0, 0.6)] } },
  'Cable hip flexion': (k) => { const side = -0.06; const body = { ...STAND, hip: [0, 0.918], lean: mix(4, -3, k), side }; const thigh = rad(mix(-16, 84, k)), shin = thigh - rad(mix(6, 88, k)); const down = [Math.sin(shin), -Math.cos(shin)]; const ankle = [body.hip[0] + 0.43 * Math.sin(thigh) + 0.42 * down[0], body.hip[1] - 0.43 * Math.cos(thigh) + 0.42 * down[1]]; const at = (d, off = 0) => [ankle[0] - down[0] * d + down[1] * off, ankle[1] - down[1] * d - down[0] * off, 0.07]; const rest = 0.52; return { ...body, feet: [...ankle, 0.07], toes: shin * 180 / Math.PI + mix(-10, 8, k), ground: -1, knee: [1, 0.3, 0], hands: [0.02, 1.01, 0.17], elbow: [-0.5, 0, 1], left: { feet: [0, GROUND, 0.06], toes: 0, ground: 0, knee: [1, 0, 0], hands: [rest - 0.05, 1.1, 0.3], elbow: [-0.3, -1, 0.4] }, view: 0.7, wide: 2, frame: [[-0.95, 1.6]], props: [{ ...link(at(0.045), at(0.095), 0.046, 'rubber', false), worn: true }, ...cable(at(0.07, 0.066), [-0.82, 0.16, 0.07], false), ...column(-0.92, 0.07, 1.8), link([rest - 0.05, 1.1, -0.2], [rest - 0.05, 1.1, -0.42], 0.015, 'steel', false), block([rest - 0.05, 0.54, -0.45], [0.06, 1.12, 0.05]), block([rest - 0.05, 0.02, -0.45], [0.5, 0.04, 0.2])] } },
  'Side-lying inner thigh raise': (k) => { const { hips: [, low] } = skeleton(ON_SIDE); const angle = rad(mix(-1, 20, k)); return { ...ON_SIDE, feet: [0.33, GROUND, 0.6], toes: 0, turnout: 30, knee: [0.5, 1, 0], hands: [0.27, PALM, 0.02], elbow: [0.3, 1, 0.3], flat: true, left: { feet: [0.02, low[1] + 0.843 * Math.sin(angle), -low[2] - 0.843 * Math.cos(angle)], toes: 6, turnout: 0, rolled: -84, knee: [1, 0, 0], ...PILLOW }, view: 1.15, wide: 2.1 } },
}

const LEG_MACHINES = {
  'Smith machine lunge': (k) => { const pose = stepBack(k, 0.3); const ahead = -onBack(pose)[0]; const body = { ...pose, hip: [pose.hip[0] + ahead, pose.hip[1] - 0.012 * (1 - k)] }; const bar = onBack(body); return { ...backed(body), view: 0.75, wide: 1.6, frame: [[0, 2.05]], props: smith(bar, 2.05) } },
  'Smith machine Bulgarian split squat': (k) => { const pose = raisedBack(k); const ahead = -onBack(pose)[0]; const x = 0.17; const body = { ...pose, hip: [pose.hip[0] + ahead, pose.hip[1]], feet: [0.1 + x, GROUND, 0.1], left: { ...pose.left, feet: [-0.655 + x, 0.524, 0.1] } }; const bar = onBack(body); return { ...backed(body), view: 0.75, wide: 1.6, frame: [[0, 2.05]], props: [{ ...CHAIR_HIGH, x: CHAIR_HIGH.x + x }, ...smith(bar, 2.05)] } },
  'Smith machine Romanian deadlift': (k) => { const body = hinge(k, 72); const hands = hang(body, 0.118, 0.25); return { ...body, hands, bar: hands, view: 0.75, frame: [[0, 2.05]], props: smith(hands, 2.05) } },
  'Smith machine hip thrust': (k) => { const angle = rad(mix(-34, 0, k)); const pose = thrust(k, -34, 0); const x = 0.0; const slope = Math.tan(angle); const y = pose.hip[1] + (x - pose.hip[0]) * slope + 0.152 / Math.cos(angle); return { ...pose, bar: [x, y], hands: [x, y, 0.31], elbow: [0, -0.4, 1], view: 0.8, frame: [[0, 1.55]], props: [...pose.props, ...smith([x, y], 1.55)] } },
  'Smith machine calf raise': (k) => { const step = 0.1; const edge = onEdge(k, step); const body = { ...STAND, ...edge, hip: [0.01, edge.feet[1] + 0.843] }; const own = { ...body, hip: [body.hip[0], body.hip[1]] }; const bar = onBack(own); return { ...backed(own), view: 0.8, frame: [[0, 2.1]], props: [...smith(bar, 2.12), block([0.17, step / 2, 0], [0.2, step, 0.56])] } },
  'Seated leg press': (k) => { const body = { hip: [-0.36, 0.52], lean: -24 }; const reach = mix(0.81, 0.44, k); const ankle = [body.hip[0] + reach * 0.99, body.hip[1] + reach * 0.14 + mix(0, 0.03, k)]; const plate = [ankle[0] + 0.105, ankle[1] + 0.045]; return { ...body, feet: [...ankle, 0.14], toes: 84, knee: [-0.2, 1, 0.12], hands: [-0.26, 0.44, 0.29], elbow: [-1, 0, 0.3], view: 0.6, wide: 1.9, frame: [[-0.95, 1.4]], props: [support(body, 0.02, 0.74, 0.149, 0.36), block([body.hip[0] + 0.05, body.hip[1] - 0.155, 0], [0.4, 0.08, 0.38], 'pad'), block([body.hip[0] + 0.05, 0.19, 0], [0.12, 0.3, 0.2]), block([0.02, 0.03, 0], [1.6, 0.06, 0.14]), block([plate[0], plate[1], 0], [0.04, 0.4, 0.5], 'rubber', -6), link([plate[0] + 0.03, plate[1], 0], [plate[0] + 0.12, 0.14, 0], 0.03, 'steel', false), block([plate[0] + 0.07, 0.1, 0], [0.26, 0.08, 0.2], 'steel'), ...stack(-0.95, 1.4), ...rail([-0.26, 0.44, 0.29], 0.19)] } },
  'Wide-stance leg press': (k) => { const pose = MOVES['Leg press'](k); const [x, y] = pose.feet; return { ...pose, feet: [x, y, 0.32], turnout: 26, knee: [-1, 1, 0.2], hands: [-0.36, 0.34, 0.45], thumb: [1, 0, 0], elbow: [-1, 0, 0.35], view: 0.75, props: [pose.props[0], ...rail([-0.36, 0.34, 0.45], 0.2)] } },
  'Single-leg extension': (k) => { const pose = MOVES['Leg extension'](k), rest = MOVES['Leg extension'](0); return { ...pose, left: { feet: rest.feet, toes: rest.toes, knee: rest.knee }, view: 0.6 } },
  'Single-leg curl': (k) => { const pose = MOVES['Leg curl'](k), rest = MOVES['Leg curl'](0); return { ...pose, left: { feet: rest.feet, toes: rest.toes, knee: rest.knee } } },
}

const CALVES = {
  'Donkey calf raise': (k) => { const step = 0.1; const edge = onEdge(k, step); const hip = [0.0, edge.feet[1] + 0.84]; const top = 0.62; return { hip, lean: mix(83, 87, k), ...edge, knee: [1, 0, 0.05], hands: [0.6, top + PALM, 0.2], flat: true, elbow: [-0.6, 0, 1], view: 0.55, wide: 1.6, props: [block([0.17, step / 2, 0], [0.2, step, 0.5]), block([0.66, top - 0.03, 0], [0.34, 0.06, 0.62], 'pad'), block([0.66, (top - 0.06) / 2, 0.22], [0.06, top - 0.06, 0.06], 'rubber', 0, true), block([0.66, 0.02, 0], [0.36, 0.04, 0.56])] } },
  'Dumbbell calf raise': (k) => bells(bare(MORE['Bodyweight calf raise'](k)), 0.26),
  'Seated calf raise machine': (k) => { const pose = bare(MOVES['Seated calf raise'](k)); const { joint } = bendJoint([pose.hip[0], pose.hip[1], BONES.hipHalf], pose.feet, BONES.thigh, BONES.shin, pose.knee); const pad = [joint[0] - 0.07, joint[1] + 0.105]; const pivot = [0.86, 0.36]; const hold = [pad[0] + 0.03, pad[1] + 0.2]; const mid = mix(pad, pivot, 0.62); return { ...pose, hands: [...hold, 0.13], elbow: [-0.5, -1, 0.4], view: 0.7, wide: 1.4, props: [...pose.props, block([pad[0], pad[1] + 0.012, 0.12], [0.16, 0.07, 0.13], 'pad', -8, true), link([pad[0], pad[1] + 0.06, -0.19], [pad[0], pad[1] + 0.06, 0.19], 0.018, 'steel', false), link([pad[0], pad[1] + 0.06, 0], [hold[0], hold[1], 0], 0.016, 'steel', false), link([hold[0], hold[1], -0.18], [hold[0], hold[1], 0.18], 0.014, 'steel', false), link([pad[0], pad[1] + 0.06, 0.21], [...pivot, 0.21], 0.02), link([pad[0], pad[1] + 0.06, 0.16], [pad[0], pad[1] + 0.06, 0.22], 0.018), link([...pivot, -0.24], [...pivot, 0.24], 0.025, 'steel', false), link([...mid, 0.21], [...mid, 0.3], 0.016), link([...mid, 0.235], [...mid, 0.275], 0.14, 'red'), block([0.86, 0.18, 0], [0.08, 0.36, 0.1]), block([0.3, 0.012, 0], [1.3, 0.024, 0.09])] } },
}

export const LEGS = { ...SQUATS, ...LUNGES, ...HINGES, ...HIPS, ...LEG_MACHINES, ...CALVES }
