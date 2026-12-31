import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { findExercise, isStretch, isTimed, KITS, LIBRARY, MUSCLES, pictureOf, timeOf, usesOf } from './exercises.js'

test('library entries are complete and unique', () => {
  for (const field of ['name', 'video']) assert.equal(new Set(LIBRARY.map((e) => field === 'name' ? e.name.toLowerCase() : e.video)).size, LIBRARY.length)
  for (const e of LIBRARY) { assert.ok(e.name.length <= 100); assert.ok(MUSCLES.includes(e.muscle)); assert.ok(['bar', 'dumbbell', 'stack', 'band', 'body', 'gear', 'cardio', 'none'].includes(e.equipment)); assert.match(e.video, /^[\w-]{11}$/) }
})
test('exercises offered before the library existed are still in it', () => {
  for (const name of ['Barbell bench press', 'Dumbbell bench press', 'Incline dumbbell press', 'Squat', 'Deadlift', 'Romanian deadlift', 'Leg press', 'Pull-up', 'Lat pulldown', 'Barbell row', 'Seated cable row', 'Overhead press', 'Lateral raise', 'Biceps curl', 'Triceps pushdown', 'Leg curl', 'Leg extension', 'Calf raise', 'Push-up', 'Hip thrust']) assert.ok(findExercise(name), name)
  assert.equal(findExercise(' SQUAT ').name, 'Squat'); assert.equal(findExercise('Farmer’s carry').name, "Farmer's carry"); assert.equal(findExercise('My own'), undefined)
})
test('every exercise has its own picture file', () => {
  assert.equal(new Set(LIBRARY.map((e) => pictureOf(e.name))).size, LIBRARY.length)
  for (const e of LIBRARY) assert.ok(existsSync(new URL(`../public${pictureOf(e.name)}`, import.meta.url)), e.name)
})
test('the library can be narrowed down to the equipment at hand', () => {
  const kit = (name) => LIBRARY.filter(KITS.find(([label]) => label === name)[1]).map((e) => e.name)
  assert.equal(kit('Any equipment').length, LIBRARY.length); const free = kit('No equipment'); assert.ok(free.length > 40)
  for (const name of ['Push-up', 'Bodyweight squat', 'Plank', 'Burpee']) assert.ok(free.includes(name), name)
  for (const name of ['Bench dip', 'Box jump', 'Pull-up', 'Ab wheel rollout']) { assert.ok(!free.includes(name), name); assert.ok(kit('Bodyweight').includes(name), name) }
  // Every exercise is found under one kind of equipment, and says what it needs.
  for (const e of LIBRARY) { assert.equal(['Bodyweight', 'Dumbbells', 'Resistance band', 'Barbell', 'Machine or cable', 'Cardio machine', 'Other gear'].filter((name) => kit(name).includes(e.name)).length, 1, e.name); assert.ok(usesOf(e), e.name); if (e.equipment === 'gear') assert.ok(e.needs, e.name); if (['bar', 'dumbbell', 'stack', 'cardio'].includes(e.equipment)) assert.equal(e.needs, undefined, e.name) }
  assert.equal(usesOf(findExercise('Bench dip')), 'Bodyweight and a bench'); assert.equal(usesOf(findExercise('Wall ball')), 'A medicine ball'); assert.equal(usesOf(findExercise('Band-assisted pull-up')), 'Resistance band and a pull-up bar')
})
test('exercises that are held for a time are counted in seconds', () => {
  for (const name of ['Plank', ' side PLANK', 'Wall sit', 'Farmer’s carry']) assert.ok(isTimed(name), name)
  for (const name of ['Plank shoulder tap', 'Squat', 'My own', '']) assert.ok(!isTimed(name), name)
  for (const { name, equipment, muscle } of LIBRARY) { if (equipment === 'cardio') assert.equal(timeOf(name), 'minutes', name); else if (/plank$|hold$|carry$|^sled/i.test(name) && name !== 'Up-down plank') assert.equal(timeOf(name), 'seconds', name); assert.equal(isStretch(name), muscle === 'Stretches', name) }
  assert.equal(timeOf('Hamstring stretch'), 'seconds'); assert.equal(timeOf('Cat-cow'), undefined); assert.equal(timeOf('Jump rope'), 'seconds')
})
