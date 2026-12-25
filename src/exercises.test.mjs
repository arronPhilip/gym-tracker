import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findExercise, LIBRARY, MUSCLES } from './exercises.js'

test('library entries are complete and unique', () => {
  for (const field of ['name', 'video']) assert.equal(new Set(LIBRARY.map((e) => field === 'name' ? e.name.toLowerCase() : e.video)).size, LIBRARY.length)
  for (const e of LIBRARY) { assert.ok(e.name.length <= 100); assert.ok(MUSCLES.includes(e.muscle)); assert.ok(['bar', 'dumbbell', 'stack', 'body', 'none'].includes(e.equipment)); assert.match(e.video, /^[\w-]{11}$/) }
})
test('exercises offered before the library existed are still in it', () => {
  for (const name of ['Barbell bench press', 'Dumbbell bench press', 'Incline dumbbell press', 'Squat', 'Deadlift', 'Romanian deadlift', 'Leg press', 'Pull-up', 'Lat pulldown', 'Barbell row', 'Seated cable row', 'Overhead press', 'Lateral raise', 'Biceps curl', 'Triceps pushdown', 'Leg curl', 'Leg extension', 'Calf raise', 'Push-up', 'Hip thrust']) assert.ok(findExercise(name), name)
  assert.equal(findExercise(' SQUAT ').name, 'Squat'); assert.equal(findExercise('My own'), undefined)
})
