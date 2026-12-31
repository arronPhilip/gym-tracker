// The coaching points that a mannequin has to show, measured on its joints. What counts as good form differs per exercise, so each rule names the ones it is for.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MANNEQUIN_NAMES, solve } from './poses.js'

const from = (a, b) => b.map((value, index) => value - a[index]), dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0), size = (a) => Math.hypot(...a)
const degrees = (value) => value * 180 / Math.PI, between = (a, b) => degrees(Math.acos(Math.min(1, Math.max(-1, dot(a, b) / size(a) / size(b)))))
const steps = (name, count = 20) => Array.from({ length: count + 1 }, (_, index) => solve(name, index / count))
/** Runs a rule over every moment and both sides of the exercises whose names fit. `least` makes sure that a changed name doesn't leave a rule without exercises. */
const rule = (title, names, least, check) => test(title, () => {
  const chosen = MANNEQUIN_NAMES.filter((name) => names.test(name)); assert.ok(chosen.length >= least, `only ${chosen.length} exercises fit`)
  for (const name of chosen) steps(name).forEach((pose, index, all) => pose.sides.forEach((limb, side) => { if (!limb.empty) check({ pose, limb, name, where: `${name} at ${index / 20}`, first: all[0].sides[side], index }) }))
})
/** How far the upper arm points forward from the body and out to the side, in degrees. */
const upperArm = ({ shoulder, elbow }, { chest: [front, up, out] }) => { const arm = from(shoulder, elbow); return { ahead: degrees(Math.atan2(dot(arm, front), -dot(arm, up))), aside: degrees(Math.asin(Math.abs(dot(arm, out)) / size(arm))) } }

rule('in a curl the elbows stay close to the body and only the forearms move', /^(?!.*(leg|nordic|preacher|spider|high cable|wrist|hamstring|ball|neck|machine|suspension)).*curl$/i, 12, ({ pose, limb, first, where, name }) => {
  const { ahead, aside } = upperArm(limb, pose), start = from(first.shoulder, first.elbow)
  assert.ok(aside < 13, `${where}: the elbow is ${aside.toFixed(0)} degrees out`); if (!/drag/i.test(name)) assert.ok(between(start, from(limb.shoulder, limb.elbow)) < 13, `${where}: the elbow drifts`); assert.ok(ahead > -70 && ahead < 60)
})
rule('dumbbells are pressed with upright forearms', /^(dumbbell (bench|floor|shoulder)|incline dumbbell|decline dumbbell) press$/i, 5, ({ limb, where }) => { const tilt = between(from(limb.elbow, limb.hand), [0, 1, 0]); assert.ok(tilt < 18, `${where}: the forearm leans ${tilt.toFixed(0)} degrees`) })
rule('at the chest the forearms stand under the bar', /barbell bench press$/i, 3, ({ limb, where, index }) => { if (index === 20) { const tilt = between(from(limb.elbow, limb.hand), [0, 1, 0]); assert.ok(tilt < 18, `${where}: the forearm leans ${tilt.toFixed(0)} degrees`) } })
rule('the knees follow the toes in a squat or a lunge', /squat|lunge|leg press|step-up/i, 14, ({ limb, where, pose }) => {
  if (limb.ankle[1] > pose.sides[limb.side > 0 ? 1 : 0].ankle[1] + 0.02 && !/press/.test(where)) return // the other foot carries the body
  const turn = Math.abs(limb.turnout) * Math.PI / 180, bent = between(from(limb.knee, limb.hip), from(limb.knee, limb.ankle)); const [ahead, , aside] = from(limb.ankle, limb.knee); const out = (aside * limb.side * Math.cos(turn) - ahead * Math.sin(turn)) * 100
  if (bent < 115) assert.ok(out > -5 && out < 13, `${where}: the knee is ${out.toFixed(0)} cm ${out < 0 ? 'inside' : 'outside'} the foot`)
})
rule('the body is one straight line in a push-up or a plank', /^(?!pike|elevated pike|hindu|handstand|wall|t push).*(push-up|plank)$/i, 7, ({ pose, limb, where, name }) => { if (/side|copenhagen|bear/i.test(name) || (/spiderman/i.test(name) && between(from(limb.knee, limb.hip), from(limb.knee, limb.ankle)) < 150)) return; const hip = between(from(limb.hip, limb.knee), pose.chest[1].map((value) => -value)); assert.ok(hip < 17, `${where}: the hips bend by ${hip.toFixed(0)} degrees`) })
rule('the elbows are high under a bar on the front of the shoulders', /^front squat$/i, 1, ({ pose, limb, where }) => { const { ahead } = upperArm(limb, pose); assert.ok(ahead > 75, `${where}: the upper arm is only ${ahead.toFixed(0)} degrees up`) })
rule('an upright row stops when the elbows are as high as the shoulders', /upright row/i, 1, ({ limb, where }) => { assert.ok(limb.elbow[1] < limb.shoulder[1] + 0.02, `${where}: the elbow is above the shoulder`) })
rule('at the top of a pull-up the chin is over the bar', /^(pull-up|chin-up|wide-grip pull-up|neutral-grip pull-up)$/i, 3, ({ pose, where, index, limb }) => { if (index === 20) assert.ok(pose.shoulder[1] + 0.2 > limb.hand[1], `${where}: the chin stays below the bar`) })
rule('a bar thrown overhead ends over the shoulders on straight arms', /snatch$|jerk$/i, 5, ({ pose, limb, where, index }) => {
  if (index < 20 || limb.hand[1] < limb.shoulder[1]) return; const elbow = between(from(limb.elbow, limb.shoulder), from(limb.elbow, limb.hand)); assert.ok(elbow > 144, `${where}: the elbow is bent to ${elbow.toFixed(0)} degrees`); assert.ok(Math.abs(limb.hand[0] - pose.shoulder[0]) < 0.1, `${where}: the bar is not over the shoulders`)
})
