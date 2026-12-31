import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { gripOf, restingThumb } from './grips.js'
import { createFoot, createHand, reachFor, readLimbs } from './limbs.js'
import { MANNEQUIN_NAMES, solve } from './poses.js'

const file = await readFile(new URL('./limbs.bin', import.meta.url)); const carved = readLimbs(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
const v = (point) => new Vector3(...point); const point = new Vector3(); const degrees = (value) => value * 180 / Math.PI; const cm = (value) => (value * 100).toFixed(1)
const both = (create, geometry) => [1, -1].map((side) => create(geometry, undefined, side)); const feet = both(createFoot, carved.foot), hands = both(createHand, carved.hand)
const stand = (side) => ({ ankle: v(side.ankle), knee: v(side.knee), pitch: side.toes, turnout: side.turnout, rolled: side.rolled, ground: side.ground })
/** The lowest point of a carved limb the way it is drawn: every point moved by its bones. */
function lowest({ mesh }) { mesh.updateMatrixWorld(true); let low = Infinity; for (let n = 0; n < mesh.geometry.attributes.position.count; n += 3) low = Math.min(low, mesh.getVertexPosition(n, point).applyMatrix4(mesh.matrixWorld).y); return low }

for (const name of MANNEQUIN_NAMES) test(`${name}: hands and feet look natural`, () => {
  const problems = []
  for (let step = 0; step <= 8; step++) { const k = step / 8, pose = solve(name, k); pose.sides.forEach((side, index) => {
    const label = `${index ? 'left' : 'right'} at ${k}`; feet[index].place(stand(side)); const heel = side.ground > 0 ? 0.18 * Math.max(0, Math.sin(side.toes * Math.PI / 180)) : 0 // hangs below the edge of a step, and lower than the toes on a slope
    const sole = lowest(feet[index]) - side.ground + heel; if (sole < -0.008) problems.push(`the foot is ${cm(-sole)} cm in the floor, ${label}`)
    const grip = gripOf(name, pose, index), held = reachFor(grip, { elbow: v(side.elbow), hand: v(side.hand) }, side); hands[index].place(held)
    assert.ok([held.wrist, held.along, held.thumb].every((vector) => vector.toArray().every(Number.isFinite)), label); const low = lowest(hands[index]); if (low < -0.004) problems.push(`the hand is ${cm(-low)} cm in the floor, ${label}`)
    if (side.flat === 1 && side.hand[1] < 0.0295 && low > 0.004) problems.push(`the hand floats ${cm(low)} cm above the floor, ${label}`)
    if (grip.open) return
    // The forearm can only turn so far, and the wrist stays where the forearm ends
    const arm = v(side.hand).sub(v(side.elbow)).normalize(), across = held.thumb.clone().addScaledVector(arm, -held.thumb.dot(arm)).normalize(); const twist = degrees(Math.acos(Math.min(1, Math.max(-1, across.dot(v(restingThumb(side))))))); if (twist > 115) problems.push(`the forearm twists ${Math.round(twist)} degrees, ${label}`)
    const far = held.wrist.distanceTo(v(side.elbow)); if (!grip.cup && (far < 0.2 || far > 0.295)) problems.push(`the wrist is ${cm(far)} cm from the elbow, ${label}`)
  }) }
  assert.deepEqual(problems, [])
})

test('in kneeling exercises the feet lie on the floor, and in standing ones the soles do', () => {
  for (const name of ['Bird dog', 'Cable crunch', 'Ab wheel rollout', 'Bodyweight squat', 'Barbell curl', 'Romanian deadlift', 'Plank', 'Push-up']) { const pose = solve(name, 0); pose.sides.forEach((side, index) => { feet[index].place(stand(side)); const low = lowest(feet[index]); assert.ok(Math.abs(low) < 0.008, `${name}: ${cm(low)} cm`) }) }
})

test('the hands close around what they hold', () => {
  // A finger curled round a bar stays on it: some of the hand is right next to the bar on every side
  for (const name of ['Pull-up', 'Barbell curl', 'Lateral raise', 'Resistance band row', 'Leg extension', 'Cable woodchop', 'Kettlebell swing']) for (const index of [0, 1]) {
    const pose = solve(name, 0.5), side = pose.sides[index], grip = gripOf(name, pose, index); assert.ok(!grip.open, `${name} has an open hand`); const held = reachFor(grip, { elbow: v(side.elbow), hand: v(side.hand) }, side); hands[index].place(held)
    const { mesh } = hands[index]; mesh.updateMatrixWorld(true); const around = new Set(); const one = held.along.clone().addScaledVector(held.thumb, -held.along.dot(held.thumb)).normalize(), two = new Vector3().crossVectors(held.thumb, one)
    for (let n = 0; n < mesh.geometry.attributes.position.count; n += 2) { const from = mesh.getVertexPosition(n, point).applyMatrix4(mesh.matrixWorld).sub(v(side.hand)); const x = from.dot(one), y = from.dot(two); if (Math.abs(from.dot(held.thumb)) < 0.04 && Math.hypot(x, y) < 0.021) around.add(Math.floor((degrees(Math.atan2(y, x)) + 180) / 45) % 8) }
    assert.ok(around.size >= 6, `${name}: the hand covers ${around.size} of 8 sides`)
  }
})

test('plain hands and feet take over when the carved ones cannot be downloaded', () => {
  const pose = solve('Barbell curl', 0.5), side = pose.sides[1]; const [, hand] = both(createHand), [, foot] = both(createFoot); const held = reachFor(gripOf('Barbell curl', pose, 1), { elbow: v(side.elbow), hand: v(side.hand) }, side)
  hand.place(held); foot.place(stand(side)); assert.ok(hand.mesh.position.distanceTo(held.wrist) < 1e-9); assert.ok(foot.mesh.position.distanceTo(v(side.ankle)) < 1e-9)
})
