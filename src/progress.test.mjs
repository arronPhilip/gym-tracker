import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendarWeeks, describeChange, exerciseDays, inPeriod, metricPoints, metricsFor, monday, periodStart, plateSize, recordSets, trainingDays } from './progress.js'
import { exerciseTrend, records } from './lib.js'
import { mainMuscles } from './works.js'

const set = (weight, reps, completed = true) => ({ weight, reps, completed })
const session = (date, exercises, more = {}) => ({ date, exercises: Object.entries(exercises).map(([name, sets]) => ({ name, sets })), ...more })
const lifts = [
  session('2026-10-03', { 'Bench press': [set(57.5, 1)] }, { createdAt: '2026-10-03T18:00:00Z' }),
  session('2026-10-03', { ' bench PRESS ': [set(55, 6), set(55, 8), set(200, 1, false)] }, { createdAt: '2026-10-03T08:00:00Z' }),
  session('2026-10-01', { 'Bench press': [set(50, 12), set(50, 10)] }, { legacy: true }),
]
test('a day joins its sessions, ignores incomplete sets and matches names in any case', () => {
  const days = exerciseDays(lifts, 'BENCH PRESS')
  assert.deepEqual(days.map((day) => day.date), ['2026-10-01', '2026-10-03'])
  const day = days[1]; assert.equal(day.weight, 57.5); assert.equal(day.reps, 1); assert.equal(day.mostReps, 8); assert.equal(day.volume, 55 * 14 + 57.5)
  assert.ok(Math.abs(day.estimate - 55 * (1 + 8 / 30)) < 1e-9)
})
test('the metrics agree with records() and exerciseTrend()', () => {
  const days = exerciseDays(lifts, 'Bench press'); const [best] = records(lifts)
  assert.deepEqual(metricPoints(days, 'weight'), exerciseTrend(lifts, 'Bench press'))
  assert.equal(Math.max(...metricPoints(days, 'estimate').map((point) => point.value)), best.estimate)
})
test('days without a usable estimate are left out instead of drawn as zero', () => {
  const days = exerciseDays([session('2026-10-01', { Squat: [set(60, 15)] }), session('2026-10-05', { Squat: [set(0, 5), set(60, 10)] })], 'Squat')
  assert.deepEqual(metricPoints(days, 'estimate').map((point) => point.date), ['2026-10-05'])
})
test('an exercise that never had weight is measured in reps', () => {
  const pull = [session('2026-10-01', { 'Pull-up': [set(0, 6), set(0, 8)] })]
  assert.deepEqual(metricsFor(exerciseDays(pull, 'Pull-up')), ['reps']); assert.equal(metricPoints(exerciseDays(pull, 'Pull-up'), 'reps')[0].value, 8)
  assert.deepEqual(metricsFor(exerciseDays([...pull, session('2026-10-02', { 'Pull-up': [set(5, 5)] })], 'Pull-up')), ['weight', 'estimate', 'volume'])
  assert.deepEqual(exerciseDays([], 'Pull-up'), [])
})
test('periods end today and stop at the end of shorter months', () => {
  assert.equal(periodStart(3, '2026-12-30'), '2026-09-30'); assert.equal(periodStart(3, '2026-05-31'), '2026-02-28'); assert.equal(periodStart(12, '2028-02-29'), '2027-02-28'); assert.equal(periodStart(3, '2026-02-10'), '2025-11-10'); assert.equal(periodStart(0), '')
  const points = ['2025-01-01', '2026-09-29', '2026-09-30', '2026-12-30', '2027-01-04'].map((date) => ({ date, value: 1 }))
  assert.deepEqual(inPeriod(points, 3, '2026-12-30').map((point) => point.date), ['2026-09-30', '2026-12-30'])
  assert.equal(inPeriod(points, 0, '2026-12-30').length, 5); assert.deepEqual(inPeriod(points, 3, '2030-01-01'), [])
})
test('the change over a period is said in words', () => {
  const say = (...values) => describeChange(values.map((value, index) => ({ date: `2026-10-0${index + 3}`, value })), undefined, '2026-12-30')
  assert.equal(say(87.5, 90, 100), 'Up 12.5 kg since 3 Oct'); assert.equal(say(100, 95), 'Down 5 kg since 3 Oct'); assert.equal(say(100, 110, 100), 'No change since 3 Oct'); assert.equal(say(100), ''); assert.equal(say(), '')
  assert.match(describeChange([{ date: '2025-10-03', value: 1 }, { date: '2026-10-03', value: 2 }], (value) => `${value} rep`, '2026-12-30'), /^Up 1 rep since 3 Oct 2025$/)
})
test('a record beats every earlier set, and the first session only sets the start', () => {
  const [late, early, first] = lifts; const found = recordSets(lifts)
  assert.ok(!found.has(first.exercises[0].sets[0]))
  assert.deepEqual(early.exercises[0].sets.map((item) => found.has(item)), [false, true, false])
  assert.ok(found.has(late.exercises[0].sets[0])); assert.equal(found.size, 2)
  const ramp = session('2026-10-01', { Squat: [set(60, 5), set(80, 5)], ' squat': [set(100, 1)] }); assert.equal(recordSets([ramp]).size, 0)
  assert.equal(recordSets([session('2026-10-02', { Squat: [set(100, 9)] }), ramp]).size, 1)
})
test('same-day sessions without a time are read in the server order, newest first', () => {
  const older = session('2026-10-02', { Squat: [set(60, 5)] }), newer = session('2026-10-02', { Squat: [set(70, 5)] })
  assert.equal(recordSets([newer, older]).size, 1); assert.equal(recordSets([older, newer]).size, 0)
})
test('calendar weeks start on Monday and end with this week', () => {
  assert.equal(monday('2026-12-30'), '2026-12-28'); assert.equal(monday('2027-01-03'), '2026-12-28')
  const weeks = calendarWeeks(26, 0, '2026-12-30'); assert.equal(weeks.length, 26); assert.equal(weeks.at(-1)[0], '2026-12-28'); assert.equal(weeks.at(-1)[6], '2027-01-03'); assert.equal(weeks[0][0], '2026-07-06')
  assert.equal(new Set(weeks.flat()).size, 182); assert.equal(calendarWeeks(4, 4, '2026-12-30').at(-1)[0], '2026-11-30')
})
test('training days add up every session of a day', () => {
  const day = trainingDays(lifts).get('2026-10-03'); assert.equal(day.sessions.length, 2); assert.equal(day.sets, 3); assert.equal(day.volume, 827.5)
  assert.deepEqual([1, 9, 10, 19, 20, 60].map(plateSize), ['small', 'small', 'medium', 'medium', 'large', 'large'])
})
test('main muscles are ranked by sets and can skip incomplete ones', () => {
  const push = session('2026-10-01', { 'Barbell bench press': [set(60, 8), set(60, 8)], 'Triceps pushdown': [set(20, 10), set(20, 10), set(20, 10)], Crunch: [set(0, 10, false)], 'My own lift': [set(1, 1)] })
  assert.deepEqual(mainMuscles(push.exercises, 4, (item) => item.completed), ['triceps', 'chest']); assert.deepEqual(mainMuscles(push.exercises), ['triceps', 'chest', 'abs']); assert.deepEqual(mainMuscles([]), [])
})
test('a timed exercise is measured in seconds', () => {
  const session = (date, reps, weight = 0) => ({ date, exercises: [{ name: 'Plank', sets: [{ reps, weight, completed: true }] }] })
  const free = exerciseDays([session('2026-10-01', 30), session('2026-10-02', 45)], 'plank')
  assert.deepEqual(metricsFor(free, true), ['time']); assert.deepEqual(metricPoints(free, 'time').map((point) => point.value), [30, 45])
  const loaded = exerciseDays([session('2026-10-01', 8, 10)], 'plank')
  assert.deepEqual(metricsFor(loaded, true), ['weight', 'time']); assert.equal(loaded[0].volume, 0); assert.equal(loaded[0].estimate, null)
})
