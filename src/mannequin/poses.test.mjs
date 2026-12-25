import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findExercise } from '../exercises.js'
import { BONES, MANNEQUIN_NAMES, muscles, progressAt, solve } from './poses.js'

const distance = (a, b) => Math.hypot(...a.map((value, index) => value - b[index]))
const steps = Array.from({ length: 21 }, (_, index) => index / 20)
for (const name of MANNEQUIN_NAMES) test(`${name}: the mannequin can hold every position`, () => {
  assert.ok(findExercise(name), 'is in the exercise library'); assert.ok(muscles(name).length)
  let previous
  for (const k of steps) {
    const pose = solve(name, k)
    for (const limb of pose.sides) {
      assert.ok(limb.short < 0.012, `out of reach by ${limb.short.toFixed(3)} m at ${k}`)
      assert.ok(Math.abs(distance(limb.hip, limb.knee) - BONES.thigh) < 1e-6 && Math.abs(distance(limb.shoulder, limb.elbow) - BONES.upperArm) < 1e-6)
      for (const joint of ['knee', 'ankle', 'elbow', 'hand']) assert.ok(limb[joint][1] > 0.02, `${joint} below the floor at ${k}: ${limb[joint][1].toFixed(3)}`)
    }
    if (previous) pose.sides.forEach((limb, index) => { for (const joint of ['knee', 'elbow']) assert.ok(distance(limb[joint], previous.sides[index][joint]) < 0.16, `${joint} jumps at ${k}`) })
    previous = pose
  }
})
test('a repetition starts and ends in the same place', () => { assert.equal(progressAt(0), 0); assert.equal(progressAt(0.5), 1); assert.ok(progressAt(0.9999) < 0.001) })
