import { findExercise } from './exercises.js'

// How a weight looks in the gym: which plates go on the bar, and which equipment an exercise uses.
export const BAR_KG = 20
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25]

/** Plates for one side of a 20 kg bar, heaviest first. `rest` is the part of the total that standard plates can't make. */
export function platesPerSide(total) {
  let side = (Number(total) - BAR_KG) / 2
  if (!(side > 0)) return { plates: [], rest: 0 }
  const plates = []
  for (const plate of PLATES) while (side >= plate - 1e-9) { plates.push(plate); side -= plate }
  return { plates, rest: Math.round(side * 100) / 100 }
}

/** [25, 25, 10] becomes "2 × 25 + 10". */
export function describePlates(plates) {
  const counts = new Map()
  for (const plate of plates) counts.set(plate, (counts.get(plate) || 0) + 1)
  return [...counts].map(([plate, count]) => count > 1 ? `${count} × ${plate}` : `${plate}`).join(' + ')
}

const DUMBBELL = /dumbbell|lateral raise|biceps curl|hammer curl|kettlebell/i
const MACHINE = /machine|cable|pulldown|pushdown|leg (press|curl|extension)|smith|seated|calf raise|fly/i
const BARBELL = /barbell|bench press|squat|deadlift|overhead press|military press|hip thrust|snatch|clean|good morning/i

/** These use a barbell in another way, or another bar, so "per side on a 20 kg bar" would be wrong and no drawing fits. */
const OTHER_BAR = new Set(['Landmine press', 'Landmine squat', 'Landmine rotation', 'Meadows row', 'Trap bar deadlift'])
/** What to draw for a weight: 'none' when nothing fits, so that a picture of the exercise can take its place. Exercises we can't place are drawn as a weight stack, which makes no claim about plates. */
export function equipment(name = '', weight = 0) {
  const entry = findExercise(name), known = entry?.equipment
  if (known === 'bar') return OTHER_BAR.has(entry.name) ? 'none' : 'bar'
  if (['band', 'gear', 'cardio'].includes(known)) return 'none'
  if (!(Number(weight) > 0)) return known === 'body' ? 'body' : 'none'
  if (known) return known === 'stack' ? 'stack' : 'dumbbell'
  if (DUMBBELL.test(name)) return 'dumbbell'
  if (MACHINE.test(name)) return 'stack'
  return BARBELL.test(name) ? 'bar' : 'stack'
}

/** One line under a barbell drawing, or an empty string for other equipment. */
export function loadCaption(name, weight) {
  if (equipment(name, weight) !== 'bar') return ''
  if (!(weight > 0)) return ''
  if (weight < BAR_KG) return `Lighter than a ${BAR_KG} kg bar`
  const { plates, rest } = platesPerSide(weight)
  if (!plates.length) return `Empty ${BAR_KG} kg bar`
  return `${describePlates(plates)} per side on a ${BAR_KG} kg bar${rest ? `, ${rest * 2} kg short` : ''}`
}
