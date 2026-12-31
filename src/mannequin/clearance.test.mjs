import assert from 'node:assert/strict'
import test from 'node:test'
import { armsInBody, depthIn, bodyOf, figureOf, overlaps } from './clearance.js'
import { isLoop, MANNEQUIN_NAMES, moment, repSeconds } from './poses.js'

const STEPS = 12
const tell = ({ deep, what, where, at }, phase) => `${Math.round(deep * 1000) / 10} cm of ${what} in ${where} at ${at.map((value) => value.toFixed(2)).join(', ')}, ${Math.round(phase * 100)}% through`

for (const name of MANNEQUIN_NAMES) test(`${name}: nothing passes through the body`, () => {
  const figure = figureOf(name); const found = []
  for (let n = 0; n < STEPS; n++) {
    const phase = n / STEPS + (isLoop(name) ? 0 : 0.004); const { k, life } = moment(name, phase, phase * repSeconds(name) + 3); const now = figure.pose(k, life), body = bodyOf(figure)
    found.push(...[...overlaps(figure, now, body), ...armsInBody(now, body)].slice(0, 1).map((worst) => tell(worst, phase)))
  }
  assert.deepEqual(found, [])
})

test('A bar held through the legs is noticed', () => {
  const figure = figureOf('Deadlift'); const now = figure.pose(0.5), body = bodyOf(figure); assert.deepEqual(overlaps(figure, now, body), [])
  figure.world.traverse((mesh) => { if (mesh.userData.gear && mesh.parent !== figure.world) mesh.parent.position.x = now.sides[0].knee[0] }); figure.world.updateMatrixWorld(true)
  assert.ok(overlaps(figure, now, body)[0].deep > 0.03)
})

test('Depth is measured from the skin', () => {
  const figure = figureOf('Plank'); const now = figure.pose(0); const body = bodyOf(figure); const [x, y, z] = now.waist
  assert.equal(depthIn(body, 0, 3, 0, 0.05).deep, 0); assert.ok(depthIn(body, x, y, z, 0.02).deep > 0.08); assert.equal(depthIn(body, x, y - 0.2, z, 0.02).deep, 0)
})
