// How the hands of the mannequin turn: which way the thumb points in every exercise and what the hand does there. Pure maths, like poses.js.
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0), size = (a) => Math.hypot(...a), unit = (a) => { const long = size(a) || 1; return a.map((value) => value / long) }
const from = (a, b) => b.map((value, index) => value - a[index]); const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const square = (a, to) => unit(a.map((value, index) => value - to[index] * dot(a, to)))
/** Turns `a` about a unit axis. */
export const spun = (a, axis, degrees) => { const c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180); const over = cross(axis, a), along = dot(axis, a) * (1 - c); return a.map((value, index) => value * c + over[index] * s + axis[index] * along) }

// With a bar across the body the thumbs point at each other, unless the palms are turned up or back.
const UNDERHAND = /chin-up|preacher|concentration|underhand|reverse-grip|biceps curl|(?<!reverse |hammer )curl$/i
const isUnder = (name) => UNDERHAND.test(name) && !/leg curl|nordic|hammer|reverse (curl|wrist)/i.test(name)

/** The way the thumb points when the forearm is halfway between palm up and palm down: into the bend of the elbow. */
export const restingThumb = (limb) => square(limb.elbowSide.map((value) => -value), unit(from(limb.elbow, limb.hand)))
/** The end of a bar that the thumb is at. */
function thumbOn(axis, limb) { const rest = restingThumb(limb); return dot(axis, rest) < 0 ? axis.map((value) => -value) : axis }

/** What a hand holds on to and how: the way its thumb points along the thing it holds, or `open` when it holds nothing. The fingers of a hand with an `edge` hang over the front of what it leans on. */
export function gripOf(name, pose, index) {
  const limb = pose.sides[index], { side } = limb; const arm = unit(from(limb.elbow, limb.hand)); const own = { ...pose, ...(side < 0 ? pose.left : undefined) }; const flip = ([x, y, z = 0]) => [x, y, z * side]
  const across = [0, 0, isUnder(name) ? side : -side]
  const busy = !own.empty && !limb.flat
  // A bar on the front of the shoulders lies on the fingers of an open hand. `rack` says how far the hand has let go of it.
  if (own.rack > 0) return { thumb: across, rack: Number(own.rack), along: unit(from(limb.hand, [pose.bar[0] + 0.035, pose.bar[1] - 0.005, limb.hand[2]])) }
  // An open palm laid on something: the way the fingers point and the way the thumb does. The hand is placed by its wrist, as with `flat`.
  if (own.palm) { const along = unit(flip(own.palm[0])), thumb = square(flip(own.palm[1]), along); return own.pinch ? { cup: true, along, thumb } : { open: true, edge: Boolean(own.edge), along, thumb } }
  // A hand that is busy with something else does not take over the grip of the other one
  if (own.thumb && (busy || (side < 0 ? pose.left?.thumb : pose.thumb))) return { thumb: flip(own.thumb) }
  if (own.dumbbells && busy) return { thumb: own.dumbbells === 'x' ? thumbOn([1, 0, 0], limb) : own.dumbbells === 'forearm' ? unit([-arm[1], arm[0], 0]) : across }
  if (busy && (pose.bar || pose.handle || pose.kettlebell || pose.props?.some(({ type }) => type === 'rig'))) return { thumb: across }
  if (busy && pose.rope) return { thumb: restingThumb(limb) }
  if (pose.single) { // Both hands hold the upper end of a dumbbell from the sides and from below
    const lean = (pose.tilt || 0) * Math.PI / 180, up = [-Math.sin(lean), Math.cos(lean), 0]; const down = dot(arm, up) < -0.8; const along = unit(arm.map((value, i) => value + (down ? 0 : 0.55 * up[i])).map((value, i) => i === 2 ? value * 0.5 : value))
    const palm = square([0.6 * up[0], 0.6 * up[1], -side], along); return { cup: true, along, thumb: cross(along, palm).map((value) => value * side) }
  }
  if (busy) for (const { type, r, a, b } of pose.props || []) if (type === 'link' && r > 0.009 && r < 0.03) for (const mirrored of [1, -1]) {
    const [one, two] = [a, b].map(([x, y, z = 0]) => [x, y, z * mirrored]); const line = from(one, two), long = size(line); const way = unit(line); const t = dot(from(one, limb.hand), way); const away = size(from(one.map((value, i) => value + way[i] * t), limb.hand))
    if (away < 0.012 && t > -0.03 && t < long + 0.03) return { thumb: Math.abs(way[2]) > 0.8 ? across : thumbOn(way, limb) }
  }
  const free = { along: arm, thumb: spun(restingThumb(limb), arm, -side * 25) }; const lying = { along: [1, 0, 0], thumb: [0, 0, -side] }; const blend = (key) => unit(free[key].map((value, i) => value + (lying[key][i] - value) * limb.flat))
  return { open: true, edge: Boolean(own.edge), along: blend('along'), thumb: blend('thumb') }
}
