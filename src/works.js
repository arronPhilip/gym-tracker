// What each exercise works: the main muscles, then the ones that help.
const WORKS = {
  Squat: ['quads, glutes', 'inner thighs, lower back'], 'Front squat': ['quads', 'glutes, inner thighs, lower back'], 'Goblet squat': ['quads, glutes', 'inner thighs'],
  Deadlift: ['glutes, hamstrings, lower back', 'quads, upper traps, lats, forearms'], 'Sumo deadlift': ['glutes, quads, inner thighs', 'hamstrings, lower back, upper traps, forearms'], 'Romanian deadlift': ['hamstrings, glutes', 'lower back, forearms'], 'Good morning': ['hamstrings, glutes', 'lower back'],
  'Hip thrust': ['glutes', 'hamstrings, quads'], 'Glute bridge': ['glutes', 'hamstrings'], 'Reverse lunge': ['quads, glutes', 'hamstrings, inner thighs'], 'Bulgarian split squat': ['quads, glutes', 'hamstrings, inner thighs'], 'Leg press': ['quads', 'glutes, inner thighs'],
  'Leg extension': ['quads', ''], 'Leg curl': ['hamstrings', 'calves'], 'Calf raise': ['calves', ''], 'Kettlebell swing': ['glutes, hamstrings', 'lower back, quads'],
  'Barbell bench press': ['chest', 'triceps, front shoulders'], 'Close-grip bench press': ['triceps', 'chest, front shoulders'], 'Dumbbell bench press': ['chest', 'triceps, front shoulders'], 'Dumbbell fly': ['chest', 'front shoulders'],
  'Incline barbell bench press': ['upper chest', 'chest, front shoulders, triceps'], 'Incline dumbbell press': ['upper chest', 'chest, front shoulders, triceps'], 'Incline dumbbell fly': ['upper chest', 'chest, front shoulders'], 'Push-up': ['chest', 'triceps, front shoulders, abs'],
  'Pull-up': ['lats', 'biceps, mid back, forearms'], 'Chin-up': ['lats, biceps', 'mid back, forearms'], 'Lat pulldown': ['lats', 'biceps, mid back, forearms'], 'Barbell row': ['lats, mid back', 'biceps, rear shoulders, lower back, forearms'], 'Dumbbell row': ['lats, mid back', 'biceps, rear shoulders, forearms'], 'Seated cable row': ['lats, mid back', 'biceps, rear shoulders, forearms'],
  'Face pull': ['rear shoulders, mid back', 'side shoulders, biceps'], 'Rear delt fly': ['rear shoulders', 'mid back'], 'Overhead press': ['front shoulders, side shoulders', 'triceps, upper traps, upper chest'], 'Dumbbell shoulder press': ['front shoulders, side shoulders', 'triceps, upper traps'],
  'Lateral raise': ['side shoulders', 'upper traps'], 'Front raise': ['front shoulders', 'side shoulders, upper chest'], 'Upright row': ['side shoulders, upper traps', 'front shoulders, biceps'], 'Barbell shrug': ['upper traps', 'forearms'], 'Dumbbell shrug': ['upper traps', 'forearms'],
  'Biceps curl': ['biceps', 'forearms'], 'Hammer curl': ['biceps, forearms', ''], 'Barbell curl': ['biceps', 'forearms'], 'Skull crusher': ['triceps', ''], 'Overhead triceps extension': ['triceps', ''], 'Triceps pushdown': ['triceps', ''],
  Crunch: ['abs', 'obliques'], 'Hanging leg raise': ['abs', 'obliques, front hips'], 'Hanging knee raise': ['abs', 'obliques, front hips'], 'Dead bug': ['abs', 'obliques, front hips'], 'Mountain climber': ['abs', 'front hips, quads, front shoulders'],
  'Decline dumbbell press': ['chest', 'triceps, front shoulders'], 'Machine chest press': ['chest', 'triceps, front shoulders'], 'Cable chest press': ['chest', 'triceps, front shoulders, abs'], 'Cable fly': ['chest', 'front shoulders'], 'Machine chest fly': ['chest', 'front shoulders'], 'Incline push-up': ['chest', 'triceps, front shoulders, abs'], 'Chest dip': ['chest, triceps', 'front shoulders'],
  'Rack pull': ['glutes, lower back', 'hamstrings, upper traps, lats, forearms'], 'Pendlay row': ['lats, mid back', 'biceps, rear shoulders, lower back, forearms'], 'T-bar row': ['lats, mid back', 'biceps, rear shoulders, lower back, forearms'], 'Incline dumbbell row': ['lats, mid back', 'biceps, rear shoulders, forearms'], 'Machine row': ['lats, mid back', 'biceps, rear shoulders, forearms'], 'Close-grip lat pulldown': ['lats', 'biceps, mid back, forearms'], 'Straight-arm pulldown': ['lats', 'triceps, abs'], 'Inverted row': ['mid back, lats', 'biceps, rear shoulders, forearms'], 'Back extension': ['lower back', 'glutes, hamstrings'],
  'Push press': ['front shoulders, side shoulders', 'triceps, quads, glutes, upper traps'], 'Arnold press': ['front shoulders, side shoulders', 'triceps, upper traps'], 'Cable lateral raise': ['side shoulders', 'upper traps'], 'Machine shoulder press': ['front shoulders, side shoulders', 'triceps, upper traps'],
  'Incline dumbbell curl': ['biceps', 'forearms'], 'Concentration curl': ['biceps', 'forearms'], 'Preacher curl': ['biceps', 'forearms'], 'Cable curl': ['biceps', 'forearms'], 'Dumbbell skull crusher': ['triceps', ''], 'Bench dip': ['triceps', 'chest, front shoulders'],
  'Hack squat': ['quads', 'glutes, inner thighs'], 'Walking lunge': ['quads, glutes', 'hamstrings, inner thighs'], 'Step-up': ['quads, glutes', 'hamstrings'], 'Hip abduction machine': ['side hips', 'glutes'], 'Hip adduction machine': ['inner thighs', ''], 'Seated leg curl': ['hamstrings', 'calves'], 'Seated calf raise': ['calves', ''],
  'Bicycle crunch': ['abs, obliques', 'front hips'], 'Decline sit-up': ['abs', 'front hips, obliques'], 'Cable crunch': ['abs', 'obliques'], 'Russian twist': ['obliques', 'abs, front hips'], 'Ab wheel rollout': ['abs', 'lats, obliques, front shoulders'],
  'Clean and press': ['glutes, hamstrings, front shoulders', 'quads, upper traps, triceps, lower back, forearms'], Burpee: ['quads, chest', 'front shoulders, triceps, abs, glutes'], 'Box jump': ['quads, glutes', 'calves, hamstrings'],
}
/** Every muscle the app counts, from the top of the body down. */
export const BODY = ['upper traps', 'front shoulders', 'side shoulders', 'rear shoulders', 'upper chest', 'chest', 'mid back', 'lats', 'lower back', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'front hips', 'side hips', 'glutes', 'quads', 'inner thighs', 'hamstrings', 'calves']
const words = (text) => text.split(', ').filter(Boolean)
const byName = new Map(Object.entries(WORKS).map(([name, [main, helping]]) => [name.toLowerCase(), { main: words(main), helping: words(helping) }]))
// Common ways to write a library exercise. Only the muscles are shared: records still go by the exact name.
const ALIASES = { 'bench press': 'barbell bench press', 'incline bench press': 'incline barbell bench press', bench: 'barbell bench press', 'back squat': 'squat', 'barbell squat': 'squat', 'barbell deadlift': 'deadlift', 'conventional deadlift': 'deadlift', rdl: 'romanian deadlift', 'military press': 'overhead press', 'shoulder press': 'overhead press', 'barbell overhead press': 'overhead press', 'dumbbell curl': 'biceps curl', 'bicep curl': 'biceps curl', 'dumbbell biceps curl': 'biceps curl', 'bent-over row': 'barbell row', 'bent over row': 'barbell row', 'tricep pushdown': 'triceps pushdown', 'dumbbell lateral raise': 'lateral raise', 'lat pull-down': 'lat pulldown', 'lat pull down': 'lat pulldown', 'pull up': 'pull-up', pullup: 'pull-up', 'chin up': 'chin-up', chinup: 'chin-up', 'push up': 'push-up', pushup: 'push-up' }
/** The muscles an exercise works, as `{ main, helping }` lists of names. A name the app doesn't know has none. */
export function muscles(name = '') {
  const plain = name.trim().toLowerCase().replace(/\s+/g, ' '); const single = plain.replace(/(?<=[^s])s$/, '')
  for (const text of [plain, single]) { const found = byName.get(text) || byName.get(ALIASES[text]); if (found) return found }
  return { main: [], helping: [] }
}
/** Completed sets per muscle in sessions from `from` to `to`, both included. A main muscle counts a whole set and a helping one half. */
export function muscleSets(sessions, from = '', to = '9999') {
  const totals = Object.fromEntries(BODY.map((muscle) => [muscle, 0]))
  for (const session of sessions) if (session.date >= from && session.date <= to) for (const exercise of session.exercises) {
    const sets = exercise.sets.filter((set) => set.completed).length; const { main, helping } = muscles(exercise.name)
    for (const muscle of main) totals[muscle] += sets
    for (const muscle of helping) totals[muscle] += sets / 2
  }
  return totals
}
/** Ten sets a week for one muscle is shown as full red. */
export const FULL_WEEK = 10
/** How red each muscle is on the body, from 0 to 1. Even half a set is visible. */
export const levelsFor = (totals, full) => Object.fromEntries(Object.entries(totals).map(([muscle, sets]) => [muscle, sets ? 0.16 + 0.84 * Math.min(1, sets / full) : 0]))
/** The main muscles of a list of exercises, the ones with the most sets first. `counts` says which sets to count. */
export function mainMuscles(exercises, limit = 4, counts = () => true) {
  const totals = new Map()
  for (const exercise of exercises) {
    const sets = exercise.sets.filter(counts).length
    if (sets) for (const muscle of muscles(exercise.name).main) totals.set(muscle, (totals.get(muscle) || 0) + sets)
  }
  return [...totals].sort((a, b) => b[1] - a[1] || BODY.indexOf(a[0]) - BODY.indexOf(b[0])).slice(0, limit).map(([muscle]) => muscle)
}
