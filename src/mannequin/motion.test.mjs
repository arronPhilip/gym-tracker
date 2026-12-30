import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMotion } from './motion.js'

/** A figure that only knows which way it faces, and a clock that is moved by hand. */
function setUp({ running = false, calm = false, still = false, onTap, onSlow } = {}) {
  let next = null, now = 0; const figure = { current: { aim: 0, yaw: 0, rotate(dx) { this.aim += dx }, ease(seconds, rate) { this.yaw += (this.aim - this.yaw) * (1 - Math.exp(-seconds * rate)); if (Math.abs(this.aim - this.yaw) > 0.1) return true; this.yaw = this.aim; return false }, pace() {} } }
  globalThis.window = { matchMedia: () => ({ matches: still }) }; globalThis.requestAnimationFrame = (step) => { next = step; return 1 }; globalThis.cancelAnimationFrame = () => { next = null }
  const drawn = []; const options = { current: { running, calm, onTap, onSlow, draw(passed) { drawn.push(passed) } } }; const motion = createMotion(figure, options)
  const event = (x, id = 1) => ({ pointerId: id, clientX: x, clientY: 0, timeStamp: now, currentTarget: { setPointerCapture() {} } })
  return { motion, options, drawn, figure: figure.current, event, waiting: () => !!next, tick(frames = 1, long = 16) { const seen = []; for (let i = 0; i < frames && next; i++) { now += long; const step = next; next = null; step(now); seen.push(figure.current.yaw) } return seen } }
}
/** Drags to the right by 10 pixels a frame. */
function drag({ motion, event, tick }, frames = 10) { const seen = []; motion.handlers.onPointerDown(event(0)); for (let i = 1; i <= frames; i++) { motion.handlers.onPointerMove(event(i * 10)); seen.push(...tick()) } return seen }

test('a dragged figure follows evenly, turns on after a flick and comes to rest', () => {
  const made = setUp(); const seen = drag(made); const steps = seen.map((yaw, i) => yaw - (seen[i - 1] ?? 0)); assert.ok(steps.every((step, i) => step >= 0 && Math.abs(step - (steps[i - 1] ?? 0)) < 6), `no step is much larger than the one before: ${steps.map((step) => step.toFixed(1))}`)
  made.motion.handlers.onPointerUp(made.event(100)); const after = made.tick(400)
  assert.ok(after.at(-1) > 150 && after.at(-1) < 350, `rests at ${after.at(-1)}`); assert.ok(after.every((yaw, i) => !i || yaw >= after[i - 1])); assert.equal(made.waiting(), false); assert.ok(after.length < 200)
})
test('letting go after holding still does not fling the figure', () => {
  const made = setUp(); drag(made); made.tick(3); for (let i = 0; i < 12; i++) made.motion.wake(), made.tick(); const { event, motion } = made; motion.handlers.onPointerUp({ ...event(100), timeStamp: 1000 }); made.tick(200); assert.equal(made.figure.yaw, made.figure.aim); assert.equal(made.figure.aim, 100)
})
test('with less motion the figure follows at once and never flings', () => { const made = setUp({ still: true }); const seen = drag(made); assert.ok(Math.abs(seen.at(-1) - 100) < 0.2); made.motion.handlers.onPointerUp(made.event(100)); made.tick(50); assert.equal(made.figure.yaw, 100) })
test('a small slip of the finger is still a tap, and a second finger is ignored', () => {
  let taps = 0; const made = setUp({ onTap: () => { taps++ } }); const { motion, event } = made; motion.handlers.onPointerDown(event(0)); motion.handlers.onPointerMove(event(4)); motion.handlers.onPointerUp(event(4)); assert.equal(taps, 1); assert.equal(made.figure.aim, 0)
  motion.handlers.onPointerDown(event(0)); motion.handlers.onPointerDown(event(300, 2)); motion.handlers.onPointerMove(event(400, 2)); motion.handlers.onPointerUp(event(400, 2)); assert.equal(made.figure.aim, 0); assert.equal(taps, 1); motion.handlers.onPointerUp(event(0)); assert.equal(taps, 2)
})
test('time passes only while the figure runs, in full, and a calm figure is drawn half as often', () => {
  const lively = setUp({ running: true }); lively.motion.wake(); lively.tick(61); assert.equal(lively.drawn.length, 61); assert.ok(Math.abs(lively.drawn.reduce((a, b) => a + b) - 0.96) < 1e-9)
  const calm = setUp({ running: true, calm: true }); calm.motion.wake(); calm.tick(61); assert.ok(calm.drawn.length > 28 && calm.drawn.length < 33, `${calm.drawn.length} drawings`); assert.ok(Math.abs(calm.drawn.reduce((a, b) => a + b) - 0.96) < 0.02)
  const paused = setUp(); paused.motion.wake(); paused.tick(5); assert.deepEqual(paused.drawn, [0]); assert.equal(paused.waiting(), false)
  const hidden = setUp({ running: true }); hidden.motion.wake(); hidden.tick(1); hidden.tick(1, 60000); assert.ok(hidden.drawn.at(-1) <= 0.1, 'a tab that comes back does not jump ahead')
})
test('a device that cannot keep up is reported once, and one slow frame is not held against it', () => {
  let slow = 0; const made = setUp({ running: true, calm: true, onSlow: () => { slow++ } }); made.motion.wake(); made.tick(10); made.tick(1, 5000); made.tick(20); assert.equal(slow, 0); made.tick(19, 200); assert.equal(slow, 0); made.tick(30, 200); assert.equal(slow, 1)
})
