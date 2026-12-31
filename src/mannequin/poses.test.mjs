import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findExercise, LIBRARY } from '../exercises.js'
import { BONES } from './kit.js'
import { isLoop, MANNEQUIN_NAMES, progressAt, repSeconds, solve } from './poses.js'

const distance = (a, b) => Math.hypot(...a.map((value, index) => value - b[index]))
// Longer repetitions and endless ones have quick parts, such as a jump, so they are looked at in smaller steps
const stepsFor = (name) => { const count = repSeconds(name) > 3.6 || isLoop(name) ? 120 : 20; return Array.from({ length: count + 1 }, (_, index) => index / count) }
for (const name of MANNEQUIN_NAMES) test(`${name}: the mannequin can hold every position`, () => {
  assert.ok(findExercise(name), 'is in the exercise library')
  let previous
  for (const k of stepsFor(name)) {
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
test('a loop ends exactly where it began', () => {
  for (const name of MANNEQUIN_NAMES.filter(isLoop)) { assert.equal(progressAt(0.3, name), 0.3); const start = solve(name, 0), end = solve(name, 1); start.sides.forEach((limb, index) => { for (const joint of ['hip', 'knee', 'ankle', 'shoulder', 'elbow', 'hand']) assert.ok(distance(limb[joint], end.sides[index][joint]) < 1e-6, `${name}: ${joint}`) }) }
})
test('moving parts of a machine never come or go during a repetition', () => {
  for (const name of MANNEQUIN_NAMES) { const kinds = (k) => (solve(name, k).props || []).map(({ type }) => type).join(); for (const k of [0.3, 0.7, 1]) assert.equal(kinds(k), kinds(0), name) }
})
test('every exercise in the library has a mannequin', () => { assert.deepEqual(LIBRARY.map((exercise) => exercise.name).filter((name) => !MANNEQUIN_NAMES.includes(name)), []) })
