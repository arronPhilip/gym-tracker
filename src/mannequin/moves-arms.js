// More versions of the exercises for the arms: other grips, benches, bars and equipment. They work like the ones in `moves.js`.
import { rad, mix, torso, near, turn, STAND, BENCH, LIE, INCLINE, INCLINE_BENCH, SEAT, under, bentArm, rolled, gently, curl, plank, link, block, cable, onToes, CHAIR, held } from './kit.js'
import { MOVES } from './moves.js'
import { band, MORE } from './moves-more.js'
import { smith, ring, column, onHip } from './moves-machines.js'
import { overKnees } from './moves-weights.js'
import { highBar, mast, straps, onStrap, straight } from './moves-body.js'
import { held2, post, loosely } from './moves-upper.js'

/** A pose without some of what is in it. */
const without = (pose, ...keys) => Object.fromEntries(Object.entries(pose).filter(([key]) => !keys.includes(key)))

/** Hands on the sloping grips of a curl bar, with the forearms at some angle, as in `turn`. The palms turn towards each other a little, facing up (1) or down (-1). */
const ez = (pose, degrees, way) => ({ ...held(pose), thumb: rolled(degrees, 62 * way), ez: { turn: degrees, way } })
const preacher = (k) => MOVES['Preacher curl'](k)
const LEAN = { ...STAND, lean: 13, hip: [-0.09, 0.915] }

const CURLS = {
  'EZ-bar curl': (k) => ({ ...ez(curl({}, 0.207, 25)(k), mix(25, 138, k), 1), view: 0.75 }),
  'Wide-grip barbell curl': (k) => ({ ...held({ ...STAND, ...bentArm(STAND, mix(8, 12, k), 9, mix(16, 136, k), 0.36) }), view: 0.8 }),
  'Close-grip barbell curl': (k) => ({ ...held({ ...STAND, ...bentArm(STAND, mix(8, 12, k), 0, mix(25, 138, k), 0.15) }), view: 0.8 }),
  'EZ-bar preacher curl': (k) => { const pose = without(preacher(k), 'handle'); return { ...ez({ ...pose, hands: [pose.hands[0], pose.hands[1], 0.207] }, mix(66, 172, k), 1), view: 0.75, props: pose.props.slice(0, 5) } },
  'Dumbbell preacher curl': (k) => { const pose = without(preacher(k), 'handle'); return { ...pose, hands: [pose.hands[0], pose.hands[1], 0.2], dumbbells: 'z', view: 0.75, props: pose.props.slice(0, 5) } },
  'Alternating dumbbell curl': (k) => {
    const arm = (t) => { const s = gently(0, 0.42, t) - gently(0.52, 1, t); const angle = mix(12, 138, s); return { ...bentArm(STAND, mix(6, 12, s), 4, angle, mix(0.27, 0.23, gently(0, 0.5, s))), thumb: rolled(angle, 90 * gently(0.05, 0.6, s)) } }
    return { ...STAND, ...arm(Math.min(1, k * 2)), dumbbells: 'z', left: arm(Math.max(0, k * 2 - 1)), view: 0.75 }
  },
  'Seated dumbbell curl': (k) => { const body = { ...SEAT, lean: 0 }; const angle = mix(4, 138, k); return { ...body, ...bentArm(body, mix(2, 8, k), 7, angle, mix(0.3, 0.245, gently(0.55, 1, k))), dumbbells: 'z', thumb: rolled(angle, 90 * gently(0.35, 0.85, k)), view: 0.75, props: [{ type: 'stool', x: -0.05, height: 0.46 }] } },
  'Incline hammer curl': (k) => ({ ...INCLINE, ...bentArm(INCLINE, 0, 7, mix(6, 135, k), 0.275), dumbbells: 'forearm', view: 0.7, props: [INCLINE_BENCH] }),
  'Dumbbell reverse curl': (k) => ({ ...curl({ dumbbells: 'z' }, mix(0.27, 0.235, gently(0, 0.5, k)))(k), thumb: rolled(mix(14, 138, k), mix(-35, -90, gently(0.02, 0.45, k))), view: 0.75 }),
  // One dumbbell stands on end between the palms, like a tray
  'Waiter curl': (k) => { const angle = mix(38, 126, k); return { ...STAND, ...bentArm(STAND, mix(10, 14, k), 2, angle, 0.085, 0.265), single: 'y', sits: [0.075, 0.05], view: 0.75 } },
  'Single-arm cable curl': (k) => { const body = { ...STAND, hip: [-0.02, 0.922] }; const arm = bentArm(body, mix(8, 12, k), 4, mix(20, 138, k), 0.23); return { ...body, ...arm, thumb: [0, 0, 1], left: { ...onHip(body), empty: true }, view: 0.75, wide: 1.3, frame: [[0.75, 1.3]], props: [...cable(arm.hands, [0.52, 0.14, 0.22], false), ring(arm.hands), ...column(0.64, 0.22, 1.7)] } },
  'Cable reverse curl': (k) => ({ ...MOVES['Cable curl'](k) }),
  // Leaning back from the straps with the elbows high, and only the forearms bend
  'Suspension curl': (k) => {
    const heel = [0.6, 0.073], anchor = [0.36, 2.2], degrees = mix(38, 58, k); const line = [-Math.cos(rad(degrees)), Math.sin(rad(degrees))]; const body = { hip: [heel[0] + line[0] * 0.845, heel[1] + line[1] * 0.845], lean: degrees - 90 }; const { shoulder, front, up } = torso(body)
    const from = Math.atan2(anchor[1] - shoulder[1], anchor[0] - shoulder[0]); const hands = [...onStrap(anchor, 0.926, mix([shoulder[0] + 0.61 * Math.cos(from), shoulder[1] + 0.61 * Math.sin(from)], near(body, 0.2, 0.17), k)), mix(0.17, 0.13, k)]
    return { ...body, feet: [...heel, 0.09], toes: 60, knee: [0, 1, 0], hands, thumb: [0, 0, 1], elbow: [front[0] - up[0] * 0.25, front[1] - up[1] * 0.25, 0.12], view: 0.6, wide: 1.7, props: [...mast(1.35, 0.36, 2.2), ...straps(anchor, hands)] }
  },
}

/** A forearm that folds back over the head, `degrees` as in `turn`, about an elbow that points up. `along` is where the elbow is from the shoulder. */
const overHead = (body, degrees, z, along = [0.05, 0.28]) => { const { shoulder: [x, y] } = torso(body); return { hands: turn([x + along[0], y + along[1]], degrees, z), elbow: [along[0], along[1], 0.02] } }

const TRICEPS = {
  'EZ-bar skull crusher': (k) => { const pose = MOVES['Skull crusher'](k); return { ...ez({ ...pose, hands: [pose.hands[0], pose.hands[1], 0.207] }, mix(180, 283, k), -1), view: 0.65 } },
  'Incline skull crusher': (k) => { const degrees = mix(180, 286, k); return { ...ez({ ...INCLINE, ...overHead(INCLINE, degrees, 0.207, [-0.06, 0.28]) }, degrees, -1), view: 0.65, props: [INCLINE_BENCH] } },
  'Barbell overhead triceps extension': (k) => held({ ...STAND, ...overHead(STAND, mix(301, 187, k), 0.17), view: 0.65, frame: [[0, 2.1]] }),
  'Seated overhead triceps extension': (k) => { const pose = MOVES['Overhead triceps extension'](k); const body = { ...SEAT, lean: -4 }; const from = torso(STAND).shoulder, to = torso(body).shoulder; return { ...pose, ...body, hands: [pose.hands[0] + to[0] - from[0], pose.hands[1] + to[1] - from[1], pose.hands[2]], elbow: pose.elbow, view: 0.7, frame: [[0, 1.75]], props: [CHAIR] } },
  'Single-arm overhead triceps extension': (k) => { const arm = overHead(STAND, mix(304, 187, k), mix(0.12, 0.185, k), [0.045, 0.283]); return { ...STAND, ...arm, dumbbells: 'forearm', left: { ...onHip(STAND), empty: true }, view: 0.7, frame: [[0, 2.1]] } },
  'Single-arm triceps pushdown': (k) => { const { shoulder } = torso(LEAN); const hands = turn([shoulder[0], shoulder[1] - 0.285], mix(112, 12, k), 0.2); return { ...LEAN, hands, elbow: [-1, -0.2, 0], thumb: [0, 0, -1], left: { ...onHip(LEAN), empty: true }, view: 0.7, wide: 1.2, frame: [[0.8, 2.1]], props: [...cable(hands, [0.42, 2.0, 0.2], false), ring(hands), ...column(0.8, 0, 2.08), block([0.6, 2.06, 0.1], [0.5, 0.07, 0.34])] } },
  'Reverse-grip triceps pushdown': (k) => MOVES['Triceps pushdown'](k),
  'Cable skull crusher': (k) => { const pose = without(MOVES['Skull crusher'](k), 'bar'); const [x, y] = pose.hands; return { ...pose, hands: [x, y, 0.18], handle: [x, y, 0.26], cable: [-1.05, 0.3], view: 0.65, wide: 1.7, props: [BENCH, { type: 'tower', x: -1.13, y: 1.45 }] } },
  'Smith machine close-grip bench press': (k) => { const { shoulder } = torso(LIE); const hands = [shoulder[0] + 0.175, shoulder[1] + mix(0.57, 0.165, k), 0.2]; return held({ ...LIE, hands, elbow: under(LIE, hands), view: 0.75, frame: [[0, 1.9]], props: [BENCH, ...smith(hands, 1.95)] }) },
  'Resistance band overhead triceps extension': (k) => { const pose = without(MORE['Overhead cable triceps extension'](k), 'rope', 'cable'); return { ...pose, hands: [pose.hands[0], pose.hands[1], 0.075], thumb: [0, 0, -1], view: 0.75, frame: [[-0.9, 2.0]], props: [held2([pose.hands[0], pose.hands[1], 0.075], [0, 0, 1], 0.05), band([pose.hands[0], pose.hands[1], 0.12], [-0.95, 1.9, 0.04]), ...post(-1.0)] } },
  'Suspension triceps extension': (k) => { const body = straight([-0.72, onToes(62)], mix(55, 40, k)); const anchor = [0.62, 2.2]; const hands = [...onStrap(anchor, 1.07, [0.62, 1.0]), mix(0.17, 0.15, k)]; return { ...plank(0), ...body, feet: [-0.72, onToes(62), 0.1], toes: -62, hands, flat: false, thumb: [0, 0, -1], elbow: [0.1, -1, 0.25], view: 0.6, wide: 1.7, props: [...highBar(0.62, 2.2, 0.85), ...straps(anchor, hands, [0, 0, 1], 0.2)] } },
  'Triceps dip': (k) => { const pose = MOVES['Chest dip'](k); return { ...pose, hip: mix([-0.01, 1.2], [-0.025, 0.985], k), lean: mix(3, 10, k), feet: mix([-0.31, 0.5, 0.08], [-0.33, 0.29, 0.08], k), elbow: [-1, 0.1, 0.12], view: 0.75 } },
}

/** Standing with the arm bent and something held out in front. */
const HANDS = {
  'Barbell wrist curl': (k) => { const pose = without(overKnees(mix(-42, 48, k), 1), 'dumbbells'); return { ...pose, bar: pose.hands.slice(0, 2), view: 0.8, wide: 1.5 } },
  // The bar hangs behind the thighs, and the hands roll it up
  'Behind-the-back wrist curl': (k) => { const body = { ...STAND, hip: [0.015, 0.924], lean: 1 }; const bend = rad(mix(4, 74, k)); const wrist = [-0.125, 0.912, 0.25]; return { ...body, wrist, hands: [wrist[0] - 0.08 * Math.sin(bend), wrist[1] - 0.08 * Math.cos(bend), 0.25], bar: [wrist[0] - 0.08 * Math.sin(bend), wrist[1] - 0.08 * Math.cos(bend)], elbow: [-1, 0, 0.35], thumb: [0, 0, -1], view: -0.85, wide: 1.5 } },
  'Dumbbell wrist rotation': (k) => { const pose = overKnees(2, 1); const way = rad(mix(-8, 176, k)); return { ...pose, thumb: [0, Math.sin(way), Math.cos(way)], view: 0.9 } },
  'Hand gripper': (k) => { const arm = bentArm(STAND, 12, 6, 88, 0.235); const [x, y, z] = arm.hands; const gap = mix(0.07, 0.044, k), top = y + 0.1; return { ...STAND, ...arm, thumb: [0, 1, 0], left: loosely(STAND), view: 0.95, wide: 0.9, props: [link([x, y - 0.065, z], [x + 0.004, y + 0.065, z], 0.013, 'rubber', false), link([x + 0.004, y + 0.065, z], [x + 0.012, top, z], 0.005, 'steel', false), link([x + 0.012, top, z - 0.018], [x + 0.012, top, z + 0.018], 0.014, 'steel', false), link([x + 0.012, top, z], [x + 0.02 + gap * 0.35, y + 0.055, z], 0.005, 'steel', false), link([x + 0.02 + gap * 0.35, y + 0.055, z], [x + 0.02 + gap, y - 0.065, z], 0.01, 'rubber', false)] } },
}
export const ARMS = { ...CURLS, ...TRICEPS, ...HANDS }
