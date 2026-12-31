import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describePlates, equipment, loadCaption, platesPerSide } from './load.js'

test('plates add up to the total on a 20 kg bar', () => {
  assert.deepEqual(platesPerSide(100), { plates: [25, 15], rest: 0 })
  assert.deepEqual(platesPerSide(142.5), { plates: [25, 25, 10, 1.25], rest: 0 })
  for (let total = 20; total <= 400; total += 2.5) assert.equal(20 + 2 * platesPerSide(total).plates.reduce((sum, plate) => sum + plate, 0), total)
})
test('weights that plates cannot make report what is missing', () => {
  assert.deepEqual(platesPerSide(61), { plates: [20], rest: 0.5 })
  assert.equal(loadCaption('Squat', 61), '20 per side on a 20 kg bar, 1 kg short')
})
test('empty, light and invalid weights load no plates', () => {
  for (const value of [20, 10, 0, '', undefined]) assert.deepEqual(platesPerSide(value), { plates: [], rest: 0 })
  assert.equal(loadCaption('Squat', 20), 'Empty 20 kg bar')
  assert.equal(loadCaption('Squat', 15), 'Lighter than a 20 kg bar')
})
test('repeated plates are grouped', () => { assert.equal(describePlates([25, 25, 10]), '2 × 25 + 10') })
test('plates are only suggested for barbell exercises', () => {
  assert.equal(equipment('Barbell bench press', 60), 'bar'); assert.equal(equipment('Incline dumbbell press', 24), 'dumbbell')
  assert.equal(equipment('Lat pulldown', 55), 'stack'); assert.equal(equipment('Pull-up', 0), 'body'); assert.equal(equipment('Push-up', 0), 'none')
  assert.equal(equipment('Hack squat', 80), 'stack'); assert.equal(equipment('goblet squat ', 24), 'dumbbell'); assert.equal(equipment('Squat', 0), 'bar')
  assert.equal(equipment('My own exercise', 40), 'stack'); assert.equal(loadCaption('Lat pulldown', 55), '')
})
test('nothing is drawn where a bar, a dumbbell or a stack would be wrong', () => {
  for (const name of ['Landmine press', 'Trap bar deadlift', 'Resistance band row']) { assert.equal(equipment(name, 40), 'none', name); assert.equal(loadCaption(name, 40), '') }
  assert.equal(equipment('Plank', 0), 'none'); assert.equal(equipment('Plank', 10), 'dumbbell'); assert.equal(equipment('Pull-up', 10), 'dumbbell')
})
