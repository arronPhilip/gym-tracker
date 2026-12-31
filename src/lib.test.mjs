import { test } from 'node:test'
import assert from 'node:assert/strict'
import { completedSets, exerciseTrend, records, volume } from './lib.js'
const sessions = [
  { date: '2026-10-01', exercises: [{ name: 'Bench press', sets: [{ reps: 8, weight: 50, completed: true }, { reps: 1, weight: 200, completed: false }] }] },
  { date: '2026-10-03', exercises: [{ name: ' bench PRESS ', sets: [{ reps: 6, weight: 55, completed: true }, { reps: 8, weight: 55, completed: true }] }] },
  { date: '2026-10-03', exercises: [{ name: 'Bench press', sets: [{ reps: 1, weight: 57.5, completed: true }] }] },
]
test('only completed sets contribute to volume', () => { assert.equal(completedSets(sessions[0]).length, 1); assert.equal(volume(sessions[0]), 400) })
test('records ignore incomplete sets and normalise exercise names', () => { const result = records(sessions); assert.equal(result.length, 1); assert.equal(result[0].weight, 57.5); assert.equal(result[0].reps, 1); assert.ok(Math.abs(result[0].estimate - 55 * (1 + 8 / 30)) < .001) })
test('progress uses the daily maximum and sorts dates', () => { assert.deepEqual(exerciseTrend([...sessions].reverse(), 'BENCH PRESS'), [{ date: '2026-10-01', value: 50 }, { date: '2026-10-03', value: 57.5 }]) })
test('zero-weight and empty sessions produce truthful statistics', () => { const zero = { date: '2026-10-01', exercises: [{ name: 'Push-up', sets: [{ reps: 10, weight: 0, completed: true }] }] }; assert.equal(volume(zero), 0); assert.equal(records([zero])[0].estimate, null); assert.deepEqual(records([]), []); assert.deepEqual(exerciseTrend([], 'Test'), []) })
test('record ties prefer higher repetitions', () => { assert.equal(records(sessions.slice(0, 2))[0].reps, 8) })
test('last time finds the most recent completed sets and starts a new exercise from them', async () => {
  const { lastTime, newExercise } = await import('./lib.js'); const set = (weight, reps, completed = true) => ({ id: 'old', weight, reps, completed })
  const sessions = [{ _id: 'c', date: '2026-12-29', exercises: [{ name: 'Squat', sets: [set(200, 1, false)] }] }, { _id: 'b', date: '2026-12-20', exercises: [{ name: ' squat', sets: [set(100, 5), set(95, 6)] }] }, { _id: 'a', date: '2026-12-10', exercises: [{ name: 'Squat', sets: [set(90, 5)] }] }]
  const last = lastTime(sessions, 'Squat'); assert.equal(last.date, '2026-12-20'); assert.equal(lastTime(sessions, 'Squat', 'b').date, '2026-12-10'); assert.equal(lastTime(sessions, 'Row'), null)
  const made = newExercise('Squat', last.sets); assert.deepEqual(made.sets.map((s) => [s.weight, s.reps, s.completed]), [[100, 5, false], [95, 6, false]]); assert.ok(made.sets.every((s) => s.id !== 'old')); assert.equal(newExercise('Row', []).sets.length, 3)
})
test('a new best set beats the earlier best on weight, then reps', async () => {
  const { newBest } = await import('./lib.js'); const set = (weight, reps, completed = true) => ({ weight, reps, completed }); const best = { weight: 100, reps: 5 }
  assert.equal(newBest([set(100, 5), set(110, 5, false)], best), null); assert.equal(newBest([set(100, 6)], best).reps, 6); assert.equal(newBest([set(102.5, 3), set(105, 1), set(100, 9)], best).weight, 105); assert.equal(newBest([set(50, 5)], undefined), null)
})
test('naming an exercise never replaces sets someone typed or ticked', async () => {
  const { nameExercise, newExercise } = await import('./lib.js'); const last = [{ weight: 100, reps: 5 }]
  const blank = newExercise(); const filled = nameExercise(blank, 'Squat', last); assert.equal(filled.id, blank.id); assert.equal(filled.sets[0].weight, 100)
  for (const patch of [{ weight: 60 }, { reps: 8 }, { completed: true }]) { const touched = newExercise(); Object.assign(touched.sets[0], patch); assert.deepEqual(nameExercise(touched, 'Squat', last), { ...touched, name: 'Squat' }) }
})
test('ticking a set gives its weight to later sets that have none', async () => {
  const { tickSet } = await import('./lib.js'); const set = (id, weight, completed = false) => ({ id, weight, reps: 8, completed })
  assert.deepEqual(tickSet([set('a', 0), set('b', 40), set('c', 0), set('d', 30), set('e', 0, true)], 'b', true).map((s) => [s.weight, s.completed]), [[0, false], [40, true], [40, false], [30, false], [0, true]])
  assert.deepEqual(tickSet([set('a', 40, true), set('b', 0)], 'a', false).map((s) => [s.weight, s.completed]), [[40, false], [0, false]])
})
test('timed exercises are counted in seconds, without volume or a one-rep max', async () => {
  const { amount, nameExercise, newExercise, renameExercise, setWords } = await import('./lib.js')
  assert.equal(amount('Plank', 40), '40 s'); assert.equal(amount('Squat', 8), '8'); assert.equal(amount('Rowing machine', 20), '20 min')
  assert.equal(setWords('Plank', { weight: 0, reps: 40 }), 'Bodyweight × 40 s'); assert.equal(setWords('Squat', { weight: 80, reps: 8 }), '80 kg × 8'); assert.equal(setWords('Rowing machine', { weight: 0, reps: 20 }), '20 min'); assert.equal(setWords('Calf stretch', { weight: 0, reps: 30 }), '30 s')
  assert.deepEqual(newExercise('Exercise bike').sets.map((set) => set.reps), [20]); assert.deepEqual(nameExercise(newExercise(), 'Exercise bike').sets.map((set) => set.reps), [20])
  assert.equal(nameExercise({ ...newExercise(), sets: [{ id: 'a', reps: 12, weight: 0, completed: false }, { id: 'b', reps: 10, weight: 0, completed: false }] }, 'Exercise bike').sets.length, 2)
  const held = { date: '2026-10-01', exercises: [{ name: 'Wall sit', sets: [{ reps: 40, weight: 10, completed: true }] }, { name: 'Plank', sets: [{ reps: 9, weight: 5, completed: true }] }] }
  assert.equal(volume(held), 0); assert.ok(records([held]).every((record) => !record.estimate))
  assert.deepEqual(newExercise('Plank').sets.map((set) => set.reps), [30, 30, 30])
  // Untouched sets follow the name while it is typed; a number someone typed stays.
  const plank = renameExercise(newExercise('Plan'), 'Plank'); assert.ok(plank.sets.every((set) => set.reps === 30)); assert.ok(renameExercise(plank, 'Plank shoulder tap').sets.every((set) => set.reps === 10))
  const typed = { ...newExercise('Plan'), sets: [{ id: 'a', reps: 12, weight: 0, completed: false }] }; assert.equal(renameExercise(typed, 'Plank').sets[0].reps, 12)
  assert.equal(nameExercise(newExercise('Plan'), 'Plank', undefined).sets[0].reps, 30)
})
