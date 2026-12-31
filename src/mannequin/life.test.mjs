import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isLoop, MANNEQUIN_NAMES, moment, repSeconds, solve } from './poses.js'

const distance = (a, b) => Math.hypot(...a.map((value, index) => value - b[index]))
const JOINTS = ['hip', 'knee', 'ankle', 'shoulder', 'elbow', 'hand']
const FRAME = 1 / 60
// How much the speed of a joint may change from one frame to the next, in metres a second. A body that starts or stops dead changes far more.
// Weights that are thrown to the shoulders or overhead are the quickest, then jumps and other endless movements.
const calm = (name) => /clean|snatch|jerk|high pull/i.test(name) ? 1.9 : isLoop(name) ? 1.3 : /wall walk|rowing machine/i.test(name) ? 0.9 : 0.6

for (const name of MANNEQUIN_NAMES) test(`${name}: the moving body stays in one piece and never jerks`, () => {
  let speeds; let before; let jerk = 0; const seconds = repSeconds(name)
  for (let time = 0; time < seconds * 2; time += FRAME) {
    const { k, life } = moment(name, time / seconds % 1, time); const pose = solve(name, k, life); const held = solve(name, k)
    pose.sides.forEach((limb, index) => {
      assert.ok(limb.short < 0.016, `out of reach by ${limb.short.toFixed(3)} m at ${time.toFixed(2)} s`)
      for (const joint of ['knee', 'ankle', 'elbow', 'hand']) assert.ok(limb[joint][1] > 0.02, `${joint} below the floor at ${time.toFixed(2)} s`)
      // What the body stands on or holds on to does not move, however it breathes and sways.
      if (pose.props?.some(({ type }) => type === 'rig')) assert.ok(distance(limb.hand, held.sides[index].hand) < 0.012, 'the hands stay on the bar')
      else assert.ok(distance(limb.ankle, held.sides[index].ankle) < 0.012, 'the feet stay where they are')
      if (pose.bar) assert.ok(Math.abs(distance(limb.hand, [...pose.bar.slice(0, 2), limb.hand[2]]) - distance(held.sides[index].hand, [...held.bar.slice(0, 2), held.sides[index].hand[2]])) < 0.012, 'the hands stay on the bar')
    })
    const now = pose.sides.flatMap((limb) => JOINTS.map((joint) => limb[joint])); const moved = before && now.map((point, index) => point.map((value, n) => (value - before[index][n]) / FRAME))
    if (speeds) moved.forEach((speed, index) => { jerk = Math.max(jerk, distance(speed, speeds[index])) })
    speeds = moved; before = now
  }
  assert.ok(jerk < calm(name), `a joint changes speed by ${jerk.toFixed(2)} m/s in one frame`)
})
test('a repetition reaches both ends of the movement', () => {
  for (const name of MANNEQUIN_NAMES.filter((name) => !isLoop(name))) { const reached = Array.from({ length: 201 }, (_, index) => moment(name, index / 201, 1).k); assert.ok(Math.min(...reached) < 0.002 && Math.max(...reached) > 0.998, name) }
})
test('the standing body is never quite still, but its feet are, and it hardly hurries', () => {
  const at = (seconds) => solve('', 0, { seconds }); const start = at(0); let furthest = 0; let before = start
  for (let time = FRAME; time < 90; time += FRAME) {
    const now = at(time)
    now.sides.forEach((limb, index) => {
      assert.ok(distance(limb.ankle, start.sides[index].ankle) < 0.002, 'a foot slides'); assert.ok(limb.short < 0.002)
      for (const joint of JOINTS) { furthest = Math.max(furthest, distance(limb[joint], start.sides[index][joint])); assert.ok(distance(limb[joint], before.sides[index][joint]) / FRAME < 0.2, `${joint} hurries at ${time.toFixed(1)} s`) }
    })
    before = now
  }
  assert.ok(furthest > 0.03 && furthest < 0.12, `it moves ${furthest.toFixed(3)} m`)
})
