import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LIBRARY } from './exercises.js'
import { BODY, mainMuscles, muscles, muscleSets } from './works.js'

test('every library exercise says which known muscles it works', () => {
  for (const { name } of LIBRARY) { const { main, helping, steady } = muscles(name); assert.ok(main.length, name); const all = [...main, ...helping, ...steady]; assert.equal(new Set(all).size, all.length, name); for (const muscle of all) assert.ok(BODY.includes(muscle), `${name}: ${muscle}`) }
  assert.deepEqual(muscles('My own lift'), { main: [], helping: [], steady: [] })
})
test('muscles that hold the body up are named only where nothing else does it', () => {
  const all = (name) => { const { main, helping, steady } = muscles(name); return [...main, ...helping, ...steady] }
  // Bent over on your own feet, the hamstrings and glutes always work. The lower back does too, whatever it holds.
  for (const name of ['Barbell row', 'Pendlay row', 'T-bar row', 'Rear delt fly', 'Triceps kickback', 'Inverted row', 'Deadlift', 'Sumo deadlift', 'Trap bar deadlift', 'Rack pull', 'Romanian deadlift', 'Good morning', 'Kettlebell swing', 'Clean and press', 'Power clean', 'Dumbbell snatch']) for (const muscle of ['hamstrings', 'glutes', 'lower back']) assert.ok(all(name).includes(muscle), `${name}: ${muscle}`)
  for (const name of ['Incline dumbbell row', 'Machine row', 'Seated cable row', 'Lat pulldown', 'Machine chest press', 'Dumbbell shoulder press', 'Preacher curl', 'Incline dumbbell curl']) for (const muscle of ['hamstrings', 'glutes']) assert.ok(!all(name).includes(muscle), `${name}: ${muscle}`)
  // Facing up, the back of the body holds a reverse plank, and in these machines the weight doesn't rest on the shoulders.
  for (const { name } of LIBRARY.filter((exercise) => /push-up|plank|squat|deadlift/i.test(exercise.name) && !/reverse plank|hack|pendulum|belt|deep squat/i.test(exercise.name))) assert.ok(all(name).includes('abs') || name === 'Bodyweight squat', `${name}: abs`)
})
test('sets per muscle count completed sets in range, with half for helping muscles and nothing for steady ones', () => {
  const set = (completed = true) => ({ completed }); const sessions = [{ date: '2026-12-28', exercises: [{ name: ' barbell bench press', sets: [set(), set(), set(false)] }, { name: 'Sled drag', sets: [set()] }] }, { date: '2026-12-01', exercises: [{ name: 'Squat', sets: [set()] }] }]
  const totals = muscleSets(sessions, '2026-12-24', '2026-12-30'); assert.equal(totals.chest, 2); assert.equal(totals.triceps, 1); assert.equal(totals.quads, 0); assert.equal(muscleSets(sessions).quads, 1)
  const rows = muscleSets([{ date: '2026-12-28', exercises: [{ name: 'Barbell row', sets: [set(), set()] }] }]); assert.equal(rows.lats, 2); assert.equal(rows['lower back'], 1); assert.equal(rows.hamstrings, 0); assert.equal(rows.glutes, 0)
})
test('a stretch works no muscle, while cardio does', () => {
  const day = (name) => ({ date: '2026-12-28', exercises: [{ name, sets: [{ completed: true }] }] })
  assert.ok(Object.values(muscleSets([day('Hamstring stretch')])).every((sets) => sets === 0)); assert.deepEqual(mainMuscles(day('Hamstring stretch').exercises), []); assert.equal(muscleSets([day('Rowing machine')]).quads, 1)
})
test('common spellings share the muscles of their library exercise', () => {
  for (const [typed, name] of [['Bench press', 'Barbell bench press'], ['Pull ups', 'Pull-up'], ['push-ups', 'Push-up'], ['Back  Squat', 'Squat'], ['Squats', 'Squat'], ['Lunges in the park', 'x']]) assert.deepEqual(muscles(typed), muscles(name), typed)
  for (const name of ['Biceps', 'Press', 'constructor']) assert.deepEqual(muscles(name).main, [], name)
})
test('other names lead to an exercise in the library', async () => {
  const { otherNames } = await import('./works.js'); const { findExercise, LIBRARY } = await import('./exercises.js')
  assert.ok(otherNames('Push-up').includes('press-up')); assert.deepEqual(muscles('Press-ups'), muscles('Push-up'))
  for (const { name } of LIBRARY) for (const other of otherNames(name)) { assert.equal(findExercise(other), undefined, other); assert.deepEqual(muscles(other), muscles(name), other) }
})
