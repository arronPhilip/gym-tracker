import { isTimed } from './exercises.js'
import { completedSets, formatDate, formatNumber, key, localDate, newBest, today, volume } from './lib.js'

// Everything the Progress, History and Bodyweight screens calculate. A lift is matched by name the way records() does it.

export const PERIODS = [[3, '3 months'], [12, '1 year'], [0, 'All time']]
const noon = (date) => new Date(`${date}T12:00:00`)

/** The first day of a period of `months` that ends on `until`. Zero months means everything. */
export function periodStart(months, until = today()) {
  if (!months) return ''
  const [year, month, day] = until.split('-').map(Number)
  // The 31st may not exist in the earlier month, so stop at its last day.
  const last = new Date(year, month - months, 0, 12).getDate()
  return localDate(new Date(year, month - 1 - months, Math.min(day, last), 12))
}
/** The points of a period that ends on `until`. "All time" keeps every point, also ones dated ahead. */
export function inPeriod(points, months, until = today()) {
  const from = periodStart(months, until)
  return from ? points.filter((point) => point.date >= from && point.date <= until) : points
}

/** The Epley estimate, or null where the rule doesn't apply: more than ten reps, or no weight. */
export const oneRepMax = (set) => set.weight > 0 && set.reps >= 1 && set.reps <= 10 ? set.weight * (1 + set.reps / 30) : null

/**
 * One row for each day an exercise was trained, oldest first: the best set, the most reps in a set,
 * the estimated one-rep max (or null) and the volume of all its completed sets that day. Timed exercises have seconds
 * or minutes for reps, so they have no one-rep max and no volume.
 */
export function exerciseDays(sessions, name) {
  const days = new Map(); const wanted = key(name), timed = isTimed(name)
  for (const session of sessions) for (const set of completedSets(session)) {
    if (key(set.name) !== wanted) continue
    const day = days.get(session.date) || { date: session.date, weight: -1, reps: 0, mostReps: 0, estimate: null, volume: 0 }
    if (set.weight > day.weight || (set.weight === day.weight && set.reps > day.reps)) { day.weight = set.weight; day.reps = set.reps }
    day.mostReps = Math.max(day.mostReps, set.reps); if (timed) { days.set(session.date, day); continue }
    day.volume += set.weight * set.reps
    const estimate = oneRepMax(set); if (estimate !== null && (day.estimate === null || estimate > day.estimate)) day.estimate = estimate
    days.set(session.date, day)
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date))
}

const kilos = (value) => `${formatNumber(value)} kg`
const reps = (value) => `${formatNumber(value)} ${value === 1 ? 'rep' : 'reps'}`
export const METRICS = {
  weight: { label: 'Heaviest set', title: 'Heaviest set each day', format: kilos, value: (day) => day.weight },
  estimate: { label: 'Estimated one-rep max', title: 'Estimated one-rep max each day', format: kilos, value: (day) => day.estimate },
  volume: { label: 'Volume', title: 'Volume each day', format: kilos, value: (day) => day.volume },
  time: { label: 'Longest set', title: 'Longest set each day', format: (value) => `${formatNumber(value)} s`, value: (day) => day.mostReps, whole: true },
  minutes: { label: 'Longest set', title: 'Longest set each day', format: (value) => `${formatNumber(value)} min`, value: (day) => day.mostReps, whole: true },
  reps: { label: 'Most reps', title: 'Most reps in one set each day', format: reps, value: (day) => day.mostReps, whole: true },
}
/** Weight says nothing about an exercise that never had any, so that one is measured in reps, or in seconds or minutes when it is `timed` in them. */
export const metricsFor = (days, timed) => { const time = timed === 'minutes' ? 'minutes' : 'time'; return days.some((day) => day.weight > 0) ? timed ? ['weight', time] : ['weight', 'estimate', 'volume'] : [timed ? time : 'reps'] }
/** Chart points for a metric. Days it can't be worked out for are left out, not drawn as zero. */
export const metricPoints = (days, metric) => days.map((day) => ({ date: day.date, value: METRICS[metric].value(day) })).filter((point) => point.value !== null)

/** "3 Oct" this year, "3 Oct 2024" otherwise. */
export const dayName = (date, until = today()) => date.slice(0, 4) === until.slice(0, 4) ? formatDate(date).replace(/ \d{4}$/, '') : formatDate(date)
/** What happened between the first and the last point, in words. */
export function describeChange(points, format = kilos, until = today()) {
  if (points.length < 2) return ''
  const first = points[0], last = points.at(-1); const change = Math.round((last.value - first.value) * 10) / 10
  const since = dayName(first.date, until)
  return change ? `${change > 0 ? 'Up' : 'Down'} ${format(Math.abs(change))} since ${since}` : `No change since ${since}`
}

/** Sessions in the order they were done. The server lists a day's newest session first. */
export const oldestFirst = (sessions) => [...sessions].reverse().sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || ''))
/**
 * The set of each session that beat everything logged for its exercise before: heavier, or as heavy with more reps.
 * The session where an exercise first appears sets the starting point, so nothing in it counts.
 */
export function recordSets(sessions) {
  const best = new Map(); const found = new Set()
  for (const session of oldestFirst(sessions)) for (const [name, exercises] of Map.groupBy(session.exercises, (exercise) => key(exercise.name))) {
    const sets = exercises.flatMap((exercise) => exercise.sets); const earlier = best.get(name)
    const top = newBest(sets, earlier ?? { weight: -1, reps: 0 })
    if (!top) continue
    if (earlier) found.add(top)
    best.set(name, top)
  }
  return found
}

const shift = (date, days) => { const next = noon(date); next.setDate(next.getDate() + days); return localDate(next) }
/** The Monday of the week a date is in. */
export const monday = (date) => shift(date, -((noon(date).getDay() + 6) % 7))
/** `count` weeks of seven days, Monday first. The last one is `back` weeks before the week of `until`. */
export function calendarWeeks(count, back = 0, until = today()) {
  const first = shift(monday(until), -7 * (count - 1 + back))
  return Array.from({ length: count }, (_, week) => Array.from({ length: 7 }, (_, day) => shift(first, week * 7 + day)))
}
/** Sessions by date, with the completed sets and volume of each day. */
export function trainingDays(sessions) {
  const days = new Map()
  for (const session of sessions) {
    const day = days.get(session.date) || { sessions: [], sets: 0, volume: 0 }
    day.sessions.push(session); day.sets += completedSets(session).length; day.volume += volume(session); days.set(session.date, day)
  }
  return days
}
/** How big a day's plate is drawn: under 10 sets, 10 to 19, or 20 and more. */
export const plateSize = (sets) => sets >= 20 ? 'large' : sets >= 10 ? 'medium' : 'small'
