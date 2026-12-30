import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanPlan, daily, fastest, filled, LIMITS, missing, NEW_PLAN, perMeal, SHARE, SPLITS, toFeet, trade, trainingDays } from './nutrition.js'
const PERSON = { ...NEW_PLAN, sex: 'male', age: 30, height: 180, weight: 80, training: 3 }
test('resting and daily calories follow the published formula', () => {
  const man = daily(PERSON); assert.equal(man.resting, 1780); assert.equal(man.maintenance, Math.round(1780 * 1.49 / 10) * 10); assert.equal(man.calories, man.maintenance)
  const woman = daily({ ...PERSON, sex: 'female', age: 40, height: 165, weight: 65, day: 'physical', training: 0 }); assert.equal(woman.resting, 1320); assert.equal(woman.maintenance, Math.round(1320.25 * 1.75 / 10) * 10)
})
test('the goal changes calories by 1,100 a day for each kg a week', () => {
  const keep = daily(PERSON); assert.equal(daily({ ...PERSON, rate: -0.5 }).calories, keep.maintenance - 550); assert.equal(daily({ ...PERSON, rate: 0.2 }).calories, keep.maintenance + 220)
  assert.equal(daily({ ...PERSON, rate: -0.5 }).macros.protein.grams, 160)
})
test('calories never go below the lowest level, and the pace shown matches', () => {
  const small = daily({ ...PERSON, sex: 'female', age: 60, height: 158, weight: 62, training: 0, rate: -0.6 }); assert.equal(small.calories, 1200); assert.equal(small.limited, true); assert.ok(small.rate > -0.6 && small.rate < 0); assert.equal(Math.round(small.rate * 1100), 1200 - small.maintenance)
  const tiny = daily({ ...PERSON, sex: 'female', age: 95, height: 140, weight: 40, training: 0, rate: -0.4 }); assert.ok(tiny.maintenance < 1200); assert.equal(tiny.calories, tiny.maintenance)
  assert.equal(fastest(60), 0.6); assert.equal(fastest(150), 1)
})
test('an underweight person gets no weight-loss target', () => {
  const light = daily({ ...PERSON, weight: 55, rate: -0.5 }); assert.equal(light.tooLight, true); assert.equal(light.calories, light.maintenance); assert.equal(daily({ ...PERSON, weight: 55, rate: 0.25 }).tooLight, false)
})
test('macros always add up to the calories, for every kind of person', () => {
  for (const sex of ['male', 'female']) for (const age of [18, 45, 100]) for (const height of LIMITS.height.concat(175)) for (const weight of LIMITS.weight.concat(75, 120)) for (const rate of [-1, -0.35, 0, 0.5]) for (const split of [...SPLITS.map(([id]) => id), { protein: 0.35, fat: 0.6 }]) {
    const { calories, macros, share } = daily({ ...PERSON, sex, age, height, weight, rate, split })
    const sum = Object.values(macros).reduce((total, macro) => total + macro.calories, 0);
    assert.ok(Math.abs(sum - calories) <= 2, `${sum} is not ${calories}`); for (const macro of Object.values(macros)) assert.ok(macro.grams >= 0); assert.ok(Math.abs(share.protein + share.carbs + share.fat - 1) < 1e-9)
  }
})
test('trading calories between two macros keeps the third and stays within limits', () => {
  const share = { protein: 0.3, carbs: 0.4, fat: 0.3 }
  assert.deepEqual(trade(share, 'protein', 'carbs', 0.15), { protein: 0.45, fat: 0.3 }); assert.deepEqual(trade(share, 'carbs', 'fat', 0.05), { protein: 0.3, fat: 0.25 }); assert.deepEqual(trade(share, 'fat', 'protein', -0.1), { protein: 0.4, fat: 0.2 })
  const names = Object.keys(share)
  for (const start of [share, { protein: 0.1, carbs: 0.75, fat: 0.15 }, { protein: 0.35, carbs: 0.05, fat: 0.6 }]) for (const grow of names) for (const shrink of names) if (grow !== shrink) for (const amount of [-2, -0.013, 0, 0.21, 2]) {
    const moved = trade(start, grow, shrink, amount); const next = { ...moved, carbs: 1 - moved.protein - moved.fat }; const third = names.find((name) => name !== grow && name !== shrink); assert.ok(Math.abs(next[third] - start[third]) < 1e-9)
    for (const name of names) assert.ok(next[name] >= SHARE[name][0] - 1e-9 && next[name] <= SHARE[name][1] + 1e-9, `${name} ${next[name]}`)
    assert.deepEqual(cleanPlan({ split: moved }).split, moved)
  }
})
test('meals add up to the day', () => { assert.deepEqual(perMeal(10, 4), [3, 3, 2, 2]); assert.equal(perMeal(157, 6).reduce((a, b) => a + b), 157) })
test('training days come from the last four weeks of the log', () => {
  const on = (...dates) => dates.map((date) => ({ date })); assert.equal(trainingDays([], '2026-12-30'), null); assert.equal(trainingDays(on('2026-12-02'), '2026-12-30'), null); assert.equal(trainingDays(on('2026-12-03'), '2026-12-30'), 1)
  assert.equal(trainingDays(on(...Array.from({ length: 12 }, (_, i) => `2026-12-${10 + i}`), '2026-12-10'), '2026-12-30'), 3)
})
test('stored plans are checked and gaps are filled from the log', () => {
  assert.equal(cleanPlan(null), NEW_PLAN); const odd = cleanPlan({ sex: 'x', age: 7, height: '180', weight: 9999, day: 'moon', training: 99, rate: -8, split: { protein: 2, fat: 2 }, meals: 40 }); assert.deepEqual(odd, NEW_PLAN)
  const own = { ...PERSON, weight: 71.5, split: { protein: 0.25, fat: 0.35 } }; assert.deepEqual(cleanPlan(JSON.parse(JSON.stringify(own))), own)
  assert.equal(filled(NEW_PLAN, { weight: 82, training: null }).weight, 82); assert.equal(filled(NEW_PLAN, {}).training, 3); assert.equal(filled({ ...NEW_PLAN, weight: null }, { weight: 82 }).weight, null); assert.equal(filled({ ...NEW_PLAN, training: 0 }, { training: 4 }).training, 0)
  assert.equal(missing(NEW_PLAN), 'sex'); assert.equal(missing({ ...PERSON, age: 17 }), 'age'); assert.equal(missing(PERSON), undefined); assert.deepEqual(toFeet(182.88), [6, 0]); assert.deepEqual(toFeet(182.7), [6, 0])
})
