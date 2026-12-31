import { BufferAttribute, BufferGeometry, CapsuleGeometry, Color, Euler, Group, Matrix4, Mesh, MeshStandardMaterial, Object3D, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three'
import { BONES } from './kit.js'
import { CARVED, chain, HAND, THUMB, TOES } from './rig.js'

// The mannequin's hands and feet. scripts/bake-limbs.mjs carves them and saves them in limbs.bin.
const SCALE = 0.0097, SOLE = 0.01 // metres for a centimetre of the carved hand and foot
const HAND_BONES = 17, FOOT_BONES = 7

/** One limb out of the downloaded file, and where the next one starts. `bare` says how far a height belongs to the plain arm or leg above it. */
function unpack(saved, start, bare) {
  const [count, quads] = new Uint16Array(saved, start, 2); let from = start + 4; const take = (List, long) => { const list = new List(saved, from, long); from += list.byteLength; return list }
  const at = take(Int16Array, count * 3), faces = take(Uint16Array, quads * 4), who = take(Uint8Array, count * 3), much = take(Uint8Array, count * 2), tones = take(Uint8Array, count)
  const colors = new Float32Array(count * 3), index = new Uint16Array(quads * 6), bones = new Uint16Array(count * 4), shares = new Float32Array(count * 4); const pale = new Color('#dbdad4'), muscle = new Color('#a9b2b6'), under = new Color('#c9cdcb'), color = new Color()
  for (let n = 0; n < count; n++) {
    color.copy(pale).lerp(muscle, tones[n] / 255).lerp(under, bare(at[n * 3 + 1] / 1000)).toArray(colors, n * 3); for (let i = 0; i < 3; i++) bones[n * 4 + i] = who[n * 3 + i]
    const one = much[n * 2] / 255, two = much[n * 2 + 1] / 255; shares.set([one, two, Math.max(0, 1 - one - two)], n * 4)
  }
  for (let n = 0; n < quads; n++) { const [a, b, c, d] = faces.subarray(n * 4, n * 4 + 4); index.set([a, b, c, a, c, d], n * 6) }
  const geometry = new BufferGeometry(); geometry.setIndex(new BufferAttribute(index, 1)); geometry.setAttribute('position', new BufferAttribute(Float32Array.from(at, (value) => value / 1000), 3)); geometry.computeVertexNormals(); geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.setAttribute('skinIndex', new BufferAttribute(bones, 4)); geometry.setAttribute('skinWeight', new BufferAttribute(shares, 4)); return [geometry, from + from % 2]
}
/** Downloads the shapes of a hand and a foot. */
export function readLimbs(saved) { const [hand, next] = unpack(saved, 0, (y) => eased(0, -4, y)); return { hand, foot: unpack(saved, next, (y) => eased(1, 6, y))[0] } }
export async function loadLimbs() {
  const answer = await fetch(new URL('./limbs.bin', import.meta.url)); if (!answer.ok) throw new Error('The hands and feet could not be downloaded'); return readLimbs(await answer.arrayBuffer())
}

/** A limb whose bones are placed straight in the world. The carving is of the right side, and the left side is its mirror image. */
function jointed(geometry, count, material, side) {
  const bones = Array.from({ length: count }, () => new Object3D()); const mesh = new SkinnedMesh(geometry, material); mesh.scale.z = side; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true
  mesh.bind(new Skeleton(bones, bones.map(() => new Matrix4())), new Matrix4()); return { mesh, bones: bones.map((bone) => bone.matrixWorld) }
}

// Hands
const GRIP = [-2.4, 7.9]; const REACH = Math.hypot(...GRIP) * SCALE, TILT = Math.atan2(-GRIP[0], GRIP[1]) // where the middle of a bar lies in the hand
const degrees = (value) => value * 180 / Math.PI; const eased = (from, to, value) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t) }
/** The bends that close a finger around a bar of some radius, in centimetres: every bone lies against it. */
function around(finger, radius) {
  let [x, y] = finger.root, heading = 0; return finger.long.map((far, n) => {
    const dx = GRIP[0] - x, dy = GRIP[1] - y; const away = Math.hypot(dx, dy); const wanted = degrees(Math.atan2(-dx, dy) - Math.asin(Math.min(1, (radius + finger.thick[n] * 0.94) / away))) - heading; const bend = Math.min([80, 105, 70][n], Math.max(5, (wanted + 540) % 360 - 180)); heading += bend
    const turned = heading * Math.PI / 180; x -= Math.sin(turned) * far; y += Math.cos(turned) * far; return bend
  })
}
/** Every shape of the hand is a list of numbers, so one can flow into another: three bends and a fan for each finger, then where the joints of the thumb are. */
const shaped = (fingers, thumb) => [...fingers.flat(), ...thumb.flat()]
const SHAPES = {
  grip: shaped(HAND.slice(0, 4).map((finger, i) => [...around(finger, 1.4), [1.5, 0, -1.5, -4][i]]), [[-2.5, 5, 4.2], [-5.2, 6.5, 3.6], [-6.1, 8, 1.5]]),
  cup: shaped([[14, 20, 14, 9], [16, 20, 14, 2], [18, 20, 14, -5], [18, 20, 14, -13]], [[-2.2, 5, 4.6], [-3.6, 7.9, 5.3], [-4.6, 10.3, 5.2]]),
  hook: shaped([[52, 40, 20, 3], [54, 42, 22, 0], [54, 42, 22, -3], [52, 40, 22, -7]], [[-2.2, 5, 4.6], [-3.9, 7.7, 5], [-5.6, 9.7, 4.6]]),
  rest: shaped([[20, 26, 14, 2.5], [25, 30, 16, 0], [30, 34, 18, -2.5], [34, 36, 20, -6]], [[-2, 5.4, 4.2], [-3.1, 8.6, 4.3], [-4, 11, 3.9]]),
  flat: shaped([[9, 13, -4, 7], [8, 14, -4, 1], [9, 13, -4, -6], [11, 13, -4, -15]], [[-1.3, 4.4, 5.3], [-1.6, 6.8, 7.4], [-1.7, 8.7, 9.1]]),
  edge: shaped([[50, 34, 16, 4], [53, 36, 16, 0], [53, 36, 16, -4], [50, 34, 16, -9]], [[-1.3, 4.4, 5.3], [-1.7, 6.6, 7.5], [-2.4, 8.3, 9.2]]),
}
/** A shape part of the way from one to another. */
const between = (from, to, share) => share <= 0 ? from : share >= 1 ? to : from.map((value, n) => value + (to[n] - value) * share)
const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)
const turnTo = new Matrix4(), other = new Matrix4(); const point = new Vector3()
/** Turns `bone` about a joint: the joint goes to `to`. */
const hinge = (bone, joint, to) => { point.set(...joint).applyMatrix4(bone); bone.elements[12] = to[0] - point.x; bone.elements[13] = to[1] - point.y; bone.elements[14] = to[2] - point.z; return bone }
/** Moves the bones of the fingers into a shape, within the hand. */
function curl(shape) {
  const local = Array.from({ length: 16 }, () => new Matrix4())
  HAND.slice(0, 4).forEach((finger, i) => {
    const [one, two, three, fan] = shape.slice(i * 4, i * 4 + 4); const bends = [one, two, three]; const joints = chain(finger, bends, fan); let more = 0
    bends.forEach((bend, n) => { more += bend - CARVED[n]; const bone = local[1 + i * 3 + n]; bone.makeRotationAxis(X, fan * Math.PI / 180).multiply(turnTo.makeRotationAxis(Z, more * Math.PI / 180)).multiply(other.makeRotationAxis(X, -finger.fan * Math.PI / 180)); hinge(bone, finger.joints[n], joints[n]) })
  })
  const { joints } = THUMB; const aims = [0, 1, 2].map((n) => new Vector3(...shape.slice(16 + n * 3, 19 + n * 3))); let at = new Vector3(...joints[0]); const before = new Matrix4(); const from = new Vector3(), to = new Vector3(), axis = new Vector3()
  aims.forEach((aim, n) => {
    from.set(...joints[n + 1]).sub(point.set(...joints[n])); const long = from.length(); from.normalize().transformDirection(before); to.subVectors(aim, at).normalize(); axis.crossVectors(from, to); const turn = Math.atan2(axis.length(), from.dot(to))
    if (axis.lengthSq() > 1e-9) before.premultiply(turnTo.makeRotationAxis(axis.normalize(), turn)); local[13 + n].copy(before); hinge(local[13 + n], joints[n], at.toArray()); at = at.clone().addScaledVector(to, long)
  })
  return local
}
const frame = new Matrix4(), dorsal = new Vector3(), distal = new Vector3(), thumb = new Vector3()
/** Points the axes of `matrix` along the back of the hand, the fingers and the thumb. */
function facing(matrix, along, thumbs, side, at, scale = SCALE, mirrored = 1) {
  distal.copy(along).normalize(); thumb.copy(thumbs).addScaledVector(distal, -thumbs.dot(distal)).normalize(); dorsal.crossVectors(distal, thumb).multiplyScalar(side)
  return matrix.makeBasis(dorsal, distal, thumb).scale(point.set(scale, scale, scale * mirrored)).setPosition(at)
}
/** A plain limb made of rounded parts, for when the carved ones could not be downloaded. */
function plain(parts) {
  const group = new Group(); const material = new MeshStandardMaterial({ color: '#d5dadb', roughness: 0.62 })
  for (const [geometry, at, size, turned = 0] of parts) { const mesh = new Mesh(geometry, material); mesh.position.set(...at); mesh.scale.set(...size); mesh.rotation.z = turned; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh) }
  return group
}
/** One hand. `place` puts its wrist at `wrist`: `along` is where the fingers would point if they were straight, `thumb` the side of the thumb and `arm` the way the forearm runs. */
export function createHand(geometry, material, side) {
  if (!geometry) { const mesh = plain([[new SphereGeometry(0.025, 24, 16), [0, 0, 0], [1, 1, 1]], [new CapsuleGeometry(0.031, 0.06, 6, 18), [0, 0.075, 0], [0.8, 1, 1.15]]]); return { mesh, place({ wrist, along, thumb: thumbs }) { mesh.position.copy(wrist); mesh.quaternion.setFromRotationMatrix(facing(frame, along, thumbs, side, wrist, 1, side)) } } }
  const { mesh, bones } = jointed(geometry, HAND_BONES, material, side); let last = '', local
  return {
    mesh,
    place({ wrist, along, thumb: thumbs, arm, shape }) {
      const key = shape.join(); if (key !== last) { last = key; local = curl(shape) }
      facing(frame, along, thumbs, side, wrist); local.forEach((bone, n) => bones[n].multiplyMatrices(frame, bone)); facing(bones[16], arm, thumbs, side, wrist)
    },
  }
}
/** Where the wrist is and how the hand turns to hold a bar at `at`, with the thumb towards one end of it. */
function hold(arm, at, thumbs, side) {
  const grip = thumbs.clone().addScaledVector(arm, -0.35 * thumbs.dot(arm)).normalize(); const straight = arm.clone().addScaledVector(grip, -arm.dot(grip)).normalize()
  const back = new Vector3().crossVectors(straight, grip).multiplyScalar(side)
  return { wrist: at.clone().addScaledVector(straight, -REACH), along: straight.multiplyScalar(Math.cos(TILT)).addScaledVector(back, Math.sin(TILT)), thumb: grip, shape: SHAPES.grip }
}
/** Everything `place` needs for one hand: `grip` comes from grips.js, `joints` holds the points of this side of the body and `limb` is that side as poses.js works it out. */
export function reachFor(grip, { elbow, hand }, { side, flat, bent }) {
  const arm = new Vector3().subVectors(hand, elbow).normalize(); const thumbs = new Vector3(...grip.thumb)
  if (bent && !grip.along) { const held = hold(new Vector3(...bent).sub(hand).negate().normalize(), hand, thumbs, side); return { ...held, arm: held.wrist.clone().sub(elbow) } }
  if (grip.rack) { const held = hold(arm, elbow.clone().addScaledVector(arm, BONES.forearm), thumbs, side), t = grip.rack; const wrist = held.wrist.clone().lerp(hand, t); return { wrist, along: held.along.lerp(new Vector3(...grip.along), t).normalize(), thumb: held.thumb.lerp(thumbs, t).normalize(), arm: wrist.clone().sub(elbow), shape: between(SHAPES.grip, SHAPES.cup, t) } }
  if (!grip.along) { const held = hold(arm, hand, thumbs, side); return { ...held, arm: held.wrist.clone().sub(elbow) } }
  const far = grip.cup ? BONES.wrist : 0.25 + (BONES.wrist - 0.25) * flat; return { wrist: elbow.clone().addScaledVector(arm, far), along: new Vector3(...grip.along), thumb: thumbs, arm, shape: grip.cup ? arm.y < -0.8 ? SHAPES.hook : SHAPES.cup : between(SHAPES.rest, grip.edge ? SHAPES.edge : SHAPES.flat, flat) }
}

// Feet
/** Each toe: the joint it bends at, how long it is, how far it slopes down as it was carved and how thick its end is. */
const TIPS = TOES.map(({ joints: [root, , tip], thick }) => ({ root, long: Math.hypot(tip[0] - root[0], tip[1] - root[1]), slope: degrees(Math.atan2(root[1] - tip[1], tip[0] - root[0])), thick: thick[2] }))
/** One foot. `pitch` says how far its toes point up, in degrees, `turnout` how far they point outwards, `rolled` how far it leans to its side, and `ground` is the height of what it stands on. */
export function createFoot(geometry, material, side) {
  const turned = new Quaternion(), straight = new Quaternion(), angles = new Euler(); const turn = ({ pitch, turnout, rolled }) => turned.setFromEuler(angles.set(rolled * Math.PI / 180, -turnout * Math.PI / 180, pitch * Math.PI / 180, 'YZX'))
  if (!geometry) {
    const round = new SphereGeometry(1, 30, 20); const mesh = plain([[round, [0, 0, 0], [0.034, 0.034, 0.034]], [round, [-0.026, -0.036, 0], [0.042, 0.042, 0.034]], [new CapsuleGeometry(0.036, 0.12, 6, 20), [0.07, -0.05, 0], [0.82, 1, 1.12], Math.PI / 2], [round, [0.03, -0.022, 0], [0.066, 0.028, 0.032], -0.42]])
    return { mesh, place(pose) { mesh.position.copy(pose.ankle); mesh.quaternion.copy(turn(pose)) } }
  }
  const { mesh, bones } = jointed(geometry, FOOT_BONES, material, side); const toe = new Matrix4(), base = new Matrix4()
  return {
    mesh,
    place(pose) {
      const { ankle, knee, pitch, ground } = pose; turn(pose); bones[0].copy(base.makeRotationFromQuaternion(turned).scale(point.set(SOLE, SOLE, SOLE * side)).setPosition(ankle))
      // Near the ground the toes bend until they lie on it. In the air they hang a little.
      const near = pitch > -110 ? eased(0.075, 0.035, point.set(...TIPS[0].root).applyMatrix4(base).y - ground) : 0
      TIPS.forEach(({ root, long, slope, thick }, n) => {
        const high = point.set(...root).applyMatrix4(base).y - ground; const down = degrees(Math.asin(Math.min(0.85, Math.max(-0.2, (high / SOLE - thick) / long))))
        const lift = Math.min(88, Math.max(-12, -pitch - down + slope)) * near - 7 * (1 - near); toe.makeRotationAxis(Z, lift * Math.PI / 180); bones[1 + n].multiplyMatrices(base, hinge(toe, root, root))
      })
      straight.setFromUnitVectors(point.set(0, 1, 0).applyQuaternion(turned), distal.subVectors(knee, ankle).normalize()).multiply(turned); bones[6].makeRotationFromQuaternion(straight).scale(point.set(SOLE, SOLE, SOLE * side)).setPosition(ankle)
    },
  }
}
