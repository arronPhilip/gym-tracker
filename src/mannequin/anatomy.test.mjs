import { test } from 'node:test'
import assert from 'node:assert/strict'
import { muscles } from '../works.js'
import { AROUND, frames, MUSCLES, RINGS, shape } from './anatomy.js'
import { MANNEQUIN_NAMES, solve } from './poses.js'

const known = new Set(MUSCLES.map((muscle) => muscle.muscle))
for (const name of MANNEQUIN_NAMES) test(`${name}: every muscle keeps a believable length and size`, () => {
  const { main, helping } = muscles(name); assert.ok(main.length); assert.equal(new Set([...main, ...helping]).size, main.length + helping.length)
  for (const muscle of [...main, ...helping]) assert.ok(known.has(muscle), `${muscle} is not on the mannequin`)
  const points = new Float32Array(RINGS * (AROUND + 1) * 3); const problems = []
  for (const k of [0, 0.25, 0.5, 0.75, 1]) { const pose = solve(name, k); for (const limb of pose.sides) { const parts = frames(pose, limb); MUSCLES.forEach((muscle, index) => {
    const stretch = shape(index, parts, points, 0); const label = `${muscle.muscle} ${index} at ${k}`
    if (!points.every(Number.isFinite)) problems.push(`${label} has a missing point`)
    if (stretch < 0.45 || stretch > 1.8) problems.push(`${label} is ${stretch.toFixed(2)} times its resting length`)
  }) } }
  assert.deepEqual(problems, [])
})
