import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { STARTERS } from './starters.js'
import { findExercise } from './exercises.js'
import { mainMuscles } from './works.js'
const { routine } = createRequire(import.meta.url)('../server/validation.js')

test('starter routines have their own names and use library exercises, spelled the same', () => {
  assert.equal(new Set(STARTERS.map((starter) => starter.name)).size, STARTERS.length)
  for (const { name, exercises } of STARTERS) for (const exercise of exercises) assert.equal(findExercise(exercise.name)?.name, exercise.name, `${name}: ${exercise.name}`)
})
test('starter routines pass the server limits, with every weight left at zero', () => {
  for (const starter of STARTERS) { const saved = routine(starter); assert.equal(saved.name, starter.name); assert.ok(saved.exercises.every((exercise) => exercise.sets.every((set) => set.weight === 0 && !set.completed))); assert.ok(mainMuscles(starter.exercises).length > 1) }
})
test('the home routine needs only dumbbells', () => {
  for (const exercise of STARTERS.find((starter) => starter.name === 'Dumbbells at home').exercises) assert.ok(['dumbbell', 'none'].includes(findExercise(exercise.name).equipment), exercise.name)
})
