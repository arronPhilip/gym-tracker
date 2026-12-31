import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { PLACES, STARTERS } from './starters.js'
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
test('starter routines are sorted by where they can be done', () => {
  for (const place of PLACES) assert.ok(STARTERS.filter((starter) => starter.place === place).length >= 5, place); assert.ok(STARTERS.every((starter) => PLACES.includes(starter.place)))
})
test('the other home routines need what they say and no more', () => {
  const routine = (name) => STARTERS.find((starter) => starter.name === name).exercises.map((exercise) => findExercise(exercise.name))
  for (const name of ['No equipment A', 'No equipment B', 'Quick home cardio', 'Core at home']) for (const exercise of routine(name)) assert.ok(exercise.equipment === 'none' && !exercise.needs, `${name}: ${exercise.name}`)
  for (const exercise of routine('Resistance bands')) assert.ok(['band', 'none'].includes(exercise.equipment) && !exercise.needs, exercise.name)
})
