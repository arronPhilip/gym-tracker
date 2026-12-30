import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LIBRARY } from './exercises.js'
import { BODY, muscles, muscleSets } from './works.js'

test('every library exercise says which known muscles it works', () => {
  for (const { name } of LIBRARY) { const { main, helping } = muscles(name); assert.ok(main.length, name); const all = [...main, ...helping]; assert.equal(new Set(all).size, all.length, name); for (const muscle of all) assert.ok(BODY.includes(muscle), `${name}: ${muscle}`) }
  assert.deepEqual(muscles('My own lift'), { main: [], helping: [] })
})
test('sets per muscle count completed sets in range, with half for helping muscles', () => {
  const set = (completed = true) => ({ completed }); const sessions = [{ date: '2026-12-28', exercises: [{ name: ' barbell bench press', sets: [set(), set(), set(false)] }, { name: 'Sled drag', sets: [set()] }] }, { date: '2026-12-01', exercises: [{ name: 'Squat', sets: [set()] }] }]
  const totals = muscleSets(sessions, '2026-12-24', '2026-12-30'); assert.equal(totals.chest, 2); assert.equal(totals.triceps, 1); assert.equal(totals.quads, 0); assert.equal(muscleSets(sessions).quads, 1)
})
test('common spellings share the muscles of their library exercise', () => {
  for (const [typed, name] of [['Bench press', 'Barbell bench press'], ['Pull ups', 'Pull-up'], ['push-ups', 'Push-up'], ['Back  Squat', 'Squat'], ['Squats', 'Squat'], ['Lunges in the park', 'x']]) assert.deepEqual(muscles(typed), muscles(name), typed)
  for (const name of ['Biceps', 'Press', 'constructor']) assert.deepEqual(muscles(name).main, [], name)
})
