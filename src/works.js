// What each exercise works: the main muscles, the ones that help, then the ones that hold the body steady.
// Helping muscles move something under load, or hold against enough of it to be trained: the grip and the lower back
// in a heavy pull, the abs in a push-up. Steady ones only keep the position, like the hamstrings and glutes in a
// bent-over row, and are left out where a bench, a seat or a pad does that. Put together from published exercise guides
// and studies of muscle activity (the README names them). No trainer has checked it.
const WORKS = {
  // Chest
  'Barbell bench press': ['chest', 'upper chest, triceps, front shoulders', 'mid back, forearms'],
  'Incline barbell bench press': ['upper chest', 'chest, front shoulders, triceps', 'mid back, forearms'],
  'Decline barbell bench press': ['chest', 'upper chest, triceps, front shoulders', 'mid back, forearms'],
  'Dumbbell bench press': ['chest', 'upper chest, triceps, front shoulders', 'mid back, forearms'],
  'Incline dumbbell press': ['upper chest', 'chest, front shoulders, triceps', 'mid back, forearms'],
  'Decline dumbbell press': ['chest', 'upper chest, triceps, front shoulders', 'mid back, forearms'],
  'Dumbbell floor press': ['chest, triceps', 'upper chest, front shoulders', 'mid back, forearms'],
  'Dumbbell fly': ['chest', 'upper chest, front shoulders', 'biceps, forearms'],
  'Incline dumbbell fly': ['upper chest', 'chest, front shoulders', 'biceps, forearms'],
  'Dumbbell pullover': ['chest, lats', 'triceps', 'abs, forearms'],
  'Machine chest press': ['chest', 'upper chest, triceps, front shoulders', ''],
  'Cable chest press': ['chest', 'upper chest, triceps, front shoulders', 'abs, obliques, glutes'],
  'Cable fly': ['chest', 'upper chest, front shoulders', 'biceps, abs, obliques'],
  'Machine chest fly': ['chest', 'upper chest, front shoulders', ''],
  'Push-up': ['chest', 'upper chest, triceps, front shoulders, abs', 'obliques, glutes, quads'],
  'Incline push-up': ['chest', 'upper chest, triceps, front shoulders, abs', 'obliques, glutes, quads'],
  'Knee push-up': ['chest', 'upper chest, triceps, front shoulders, abs', 'obliques, glutes'],
  'Wide push-up': ['chest', 'upper chest, front shoulders, triceps, abs', 'obliques, glutes, quads'],
  'Decline push-up': ['upper chest', 'chest, front shoulders, triceps, abs', 'obliques, glutes, quads'],
  'Archer push-up': ['chest', 'upper chest, triceps, front shoulders, abs, obliques', 'glutes, quads'],
  'Chest dip': ['chest, triceps', 'front shoulders', 'lats, mid back, forearms, abs'],
  // Back
  'Deadlift': ['glutes, hamstrings, lower back', 'quads, inner thighs, upper traps, forearms', 'lats, mid back, abs, obliques'],
  'Rack pull': ['glutes, lower back', 'hamstrings, upper traps, forearms', 'lats, mid back, abs, obliques'],
  'Barbell row': ['lats, mid back', 'biceps, rear shoulders, lower back, forearms', 'hamstrings, glutes, abs'],
  'Pendlay row': ['lats, mid back', 'biceps, rear shoulders, lower back, forearms', 'hamstrings, glutes, abs'],
  'T-bar row': ['lats, mid back', 'biceps, rear shoulders, lower back, forearms', 'hamstrings, glutes, abs'],
  'Dumbbell row': ['lats, mid back', 'biceps, rear shoulders, forearms', 'lower back, abs, obliques'],
  'Incline dumbbell row': ['lats, mid back', 'biceps, rear shoulders, forearms', ''],
  'Renegade row': ['lats, mid back', 'biceps, rear shoulders, forearms, abs, obliques', 'chest, front shoulders, triceps, glutes, quads'],
  'Seated cable row': ['lats, mid back', 'biceps, rear shoulders, forearms', 'lower back'],
  'Machine row': ['lats, mid back', 'biceps, rear shoulders, forearms', ''],
  'Lat pulldown': ['lats', 'biceps, mid back, rear shoulders, forearms', ''],
  'Close-grip lat pulldown': ['lats', 'biceps, mid back, rear shoulders, forearms', ''],
  'Straight-arm pulldown': ['lats', 'rear shoulders, triceps', 'abs, obliques, forearms'],
  'Resistance band row': ['lats, mid back', 'biceps, rear shoulders, forearms', 'lower back, abs'],
  'Pull-up': ['lats', 'biceps, mid back, rear shoulders, forearms', 'abs, obliques'],
  'Chin-up': ['lats, biceps', 'mid back, rear shoulders, forearms', 'abs, obliques'],
  'Wide-grip pull-up': ['lats', 'mid back, rear shoulders, biceps, forearms', 'abs, obliques'],
  'Scapular pull-up': ['mid back, lats', 'forearms', 'abs'],
  'Inverted row': ['mid back, lats', 'biceps, rear shoulders, forearms', 'glutes, hamstrings, lower back, abs'],
  'Back extension': ['lower back, glutes', 'hamstrings', ''],
  'Superman': ['lower back', 'glutes, hamstrings, mid back', 'rear shoulders'],
  'Reverse snow angel': ['mid back, rear shoulders', 'lower back, lats', 'glutes'],
  // Shoulders
  'Overhead press': ['front shoulders, side shoulders', 'triceps, upper traps, upper chest', 'abs, obliques, lower back, glutes'],
  'Push press': ['front shoulders, side shoulders', 'triceps, quads, glutes, inner thighs, upper traps, upper chest', 'abs, obliques, lower back'],
  'Upright row': ['side shoulders, upper traps', 'front shoulders, biceps', 'forearms, abs, lower back'],
  'Barbell shrug': ['upper traps', 'forearms', 'mid back, lower back, abs'],
  'Landmine press': ['front shoulders', 'upper chest, triceps', 'abs, obliques, glutes'],
  'Dumbbell shoulder press': ['front shoulders, side shoulders', 'triceps, upper traps', ''],
  'Arnold press': ['front shoulders, side shoulders', 'triceps, upper traps', ''],
  'Lateral raise': ['side shoulders', 'front shoulders, rear shoulders, upper traps', 'forearms'],
  'Front raise': ['front shoulders', 'side shoulders, upper chest', 'forearms, abs, lower back'],
  'Rear delt fly': ['rear shoulders', 'mid back', 'lower back, hamstrings, glutes'],
  'Dumbbell shrug': ['upper traps', 'forearms', 'mid back, lower back, abs'],
  'Cable lateral raise': ['side shoulders', 'front shoulders, rear shoulders, upper traps', 'forearms, obliques'],
  'Face pull': ['rear shoulders, mid back', 'side shoulders, biceps', 'forearms, abs, glutes'],
  'Machine shoulder press': ['front shoulders, side shoulders', 'triceps, upper traps', ''],
  'Resistance band shoulder press': ['front shoulders, side shoulders', 'triceps, upper traps, upper chest', 'abs, obliques, lower back, glutes'],
  'Band pull-apart': ['rear shoulders, mid back', 'side shoulders', 'forearms, abs'],
  'Pike push-up': ['front shoulders', 'triceps, side shoulders, upper traps, upper chest', 'abs, quads'],
  'Handstand push-up': ['front shoulders, triceps', 'side shoulders, upper traps', 'abs, obliques, glutes'],
  // Arms
  'Biceps curl': ['biceps', 'forearms', 'front shoulders, abs'],
  'Barbell curl': ['biceps', 'forearms', 'front shoulders, abs, lower back'],
  'Reverse curl': ['forearms', 'biceps', 'front shoulders, abs, lower back'],
  'Hammer curl': ['biceps, forearms', '', 'front shoulders, abs'],
  'Incline dumbbell curl': ['biceps', 'forearms', ''],
  'Concentration curl': ['biceps', 'forearms', ''],
  'Preacher curl': ['biceps', 'forearms', ''],
  'Cable curl': ['biceps', 'forearms', 'front shoulders, abs'],
  'Rope hammer curl': ['biceps, forearms', '', 'front shoulders, abs'],
  'Resistance band curl': ['biceps', 'forearms', 'front shoulders, abs'],
  'Close-grip bench press': ['triceps', 'chest, upper chest, front shoulders', 'mid back, forearms'],
  'Skull crusher': ['triceps', '', 'forearms'],
  'Dumbbell skull crusher': ['triceps', '', 'forearms'],
  'Overhead triceps extension': ['triceps', '', 'front shoulders, forearms, abs'],
  'Triceps kickback': ['triceps', 'rear shoulders', 'lower back, hamstrings, glutes'],
  'Triceps pushdown': ['triceps', '', 'lats, forearms, abs'],
  'Overhead cable triceps extension': ['triceps', '', 'front shoulders, forearms, abs'],
  'Bench dip': ['triceps', 'chest, front shoulders', 'mid back'],
  'Diamond push-up': ['triceps', 'chest, upper chest, front shoulders, abs', 'obliques, glutes, quads'],
  'Bodyweight triceps extension': ['triceps', 'abs', 'obliques, glutes, forearms'],
  // Legs
  'Squat': ['quads, glutes', 'inner thighs, lower back', 'hamstrings, calves, abs, obliques'],
  'Front squat': ['quads', 'glutes, inner thighs, lower back', 'mid back, front shoulders, abs, hamstrings, calves'],
  'Goblet squat': ['quads, glutes', 'inner thighs', 'lower back, abs, biceps, forearms, hamstrings, calves'],
  'Dumbbell sumo squat': ['glutes, quads, inner thighs', '', 'hamstrings, lower back, abs, forearms, calves'],
  'Bodyweight squat': ['quads, glutes', 'inner thighs', 'hamstrings, lower back, calves'],
  'Jump squat': ['quads, glutes', 'calves, hamstrings, inner thighs', 'lower back, abs'],
  'Pistol squat': ['quads, glutes', 'side hips, front hips, inner thighs, hamstrings', 'abs, lower back, calves'],
  'Wall sit': ['quads', 'glutes', 'hamstrings, calves'],
  'Hack squat': ['quads', 'glutes, inner thighs', 'hamstrings, calves'],
  'Leg press': ['quads', 'glutes, inner thighs', 'hamstrings, calves'],
  'Bulgarian split squat': ['quads, glutes', 'hamstrings, inner thighs', 'side hips, lower back, abs, forearms, calves'],
  'Split squat': ['quads, glutes', 'hamstrings, inner thighs', 'side hips, abs, calves'],
  'Walking lunge': ['quads, glutes', 'hamstrings, inner thighs', 'side hips, lower back, abs, forearms, calves'],
  'Reverse lunge': ['quads, glutes', 'hamstrings, inner thighs', 'side hips, lower back, abs, forearms, calves'],
  'Forward lunge': ['quads, glutes', 'hamstrings, inner thighs', 'side hips, abs, calves'],
  'Side lunge': ['quads, glutes, inner thighs', 'side hips, hamstrings', 'lower back, abs, calves'],
  'Curtsy lunge': ['glutes, quads', 'side hips, inner thighs, hamstrings', 'abs, calves'],
  'Step-up': ['quads, glutes', 'hamstrings, inner thighs', 'side hips, lower back, forearms, calves'],
  'Romanian deadlift': ['hamstrings, glutes', 'lower back, inner thighs, forearms', 'upper traps, mid back, lats, abs, calves'],
  'Dumbbell Romanian deadlift': ['hamstrings, glutes', 'lower back, inner thighs, forearms', 'upper traps, mid back, lats, abs, calves'],
  'Single-leg Romanian deadlift': ['hamstrings, glutes', 'side hips, lower back, inner thighs, forearms', 'mid back, abs, obliques, calves'],
  'Sumo deadlift': ['glutes, quads, inner thighs', 'hamstrings, lower back, upper traps, forearms', 'lats, mid back, abs, obliques'],
  'Trap bar deadlift': ['quads, glutes', 'hamstrings, lower back, inner thighs, upper traps, forearms', 'lats, mid back, abs, obliques'],
  'Good morning': ['hamstrings, glutes', 'lower back, inner thighs', 'mid back, abs, calves'],
  'Hip thrust': ['glutes', 'hamstrings, quads, lower back, inner thighs', 'abs'],
  'Glute bridge': ['glutes', 'hamstrings', 'lower back, quads, abs'],
  'Single-leg glute bridge': ['glutes', 'hamstrings, side hips', 'lower back, quads, abs, obliques'],
  'Donkey kick': ['glutes', 'hamstrings', 'lower back, abs, obliques'],
  'Fire hydrant': ['side hips', 'glutes', 'lower back, abs, obliques'],
  'Banded lateral walk': ['side hips', 'glutes, quads', 'lower back, abs, calves'],
  'Cable glute kickback': ['glutes', 'hamstrings', 'side hips, lower back, abs'],
  'Cable pull-through': ['glutes, hamstrings', 'lower back, inner thighs', 'forearms, abs, calves'],
  'Hip abduction machine': ['side hips', 'glutes', ''],
  'Hip adduction machine': ['inner thighs', '', ''],
  'Leg extension': ['quads', '', ''],
  'Leg curl': ['hamstrings', 'calves', ''],
  'Seated leg curl': ['hamstrings', 'calves', ''],
  'Nordic curl': ['hamstrings', 'calves', 'glutes, lower back, abs'],
  'Calf raise': ['calves', '', 'lower back, abs'],
  'Seated calf raise': ['calves', '', ''],
  'Bodyweight calf raise': ['calves', '', ''],
  'Single-leg calf raise': ['calves', '', 'side hips'],
  // Core
  'Crunch': ['abs', 'obliques', ''],
  'Bicycle crunch': ['abs, obliques', 'front hips', 'quads'],
  'Reverse crunch': ['abs', 'obliques, front hips', ''],
  'Sit-up': ['abs', 'front hips, obliques', ''],
  'Decline sit-up': ['abs', 'front hips, obliques', ''],
  'V-up': ['abs', 'front hips, obliques', 'quads'],
  'Toe touch': ['abs', 'obliques', 'front hips, quads'],
  'Lying leg raise': ['abs', 'front hips, obliques', 'quads'],
  'Flutter kick': ['abs, front hips', 'quads', 'obliques'],
  'Cable crunch': ['abs', 'obliques', ''],
  'Hanging leg raise': ['abs', 'obliques, front hips', 'forearms, lats, quads'],
  'Hanging knee raise': ['abs', 'obliques, front hips', 'forearms, lats'],
  'Toes-to-bar': ['abs', 'front hips, lats, forearms, obliques', 'quads'],
  'Plank': ['abs', 'obliques', 'front shoulders, lower back, glutes, quads'],
  'Side plank': ['obliques', 'abs, side hips', 'side shoulders, lower back, glutes'],
  'Hollow hold': ['abs', 'front hips, obliques', 'quads'],
  'Plank shoulder tap': ['abs, obliques', 'front shoulders, triceps', 'chest, glutes, quads'],
  'Russian twist': ['obliques', 'abs, front hips', 'lower back'],
  'Cable woodchop': ['obliques', 'abs, front shoulders', 'lower back, glutes, quads'],
  'Pallof press': ['obliques, abs', '', 'front shoulders, chest, triceps, glutes'],
  'Dumbbell side bend': ['obliques', 'lower back, forearms', 'upper traps, abs, side hips'],
  'Ab wheel rollout': ['abs', 'lats, obliques', 'front shoulders, chest, triceps, glutes'],
  'Dead bug': ['abs', 'obliques, front hips', ''],
  'Bird dog': ['lower back, abs', 'glutes, rear shoulders', 'hamstrings, side hips, obliques, front shoulders'],
  'Mountain climber': ['abs', 'obliques, front hips, quads', 'front shoulders, chest, triceps, glutes'],
  // Full body
  'Kettlebell swing': ['glutes, hamstrings', 'lower back, quads, inner thighs, forearms', 'side hips, abs, obliques, upper traps'],
  'Clean and press': ['glutes, hamstrings, front shoulders', 'quads, inner thighs, lower back, upper traps, side shoulders, triceps, forearms', 'mid back, abs, obliques, calves'],
  'Power clean': ['glutes, hamstrings, upper traps', 'quads, inner thighs, lower back, forearms, front shoulders', 'mid back, abs, obliques, calves'],
  'Dumbbell snatch': ['glutes, hamstrings, front shoulders', 'quads, inner thighs, lower back, upper traps, side shoulders, forearms', 'triceps, mid back, abs, obliques'],
  'Dumbbell thruster': ['quads, glutes, front shoulders', 'side shoulders, triceps, inner thighs, upper traps', 'lower back, abs, hamstrings, calves'],
  "Farmer's carry": ['forearms, upper traps', 'obliques, abs, lower back, glutes, quads, calves', 'side hips, mid back, side shoulders'],
  'Burpee': ['quads, chest', 'upper chest, front shoulders, triceps, abs, front hips, glutes, calves', 'obliques, hamstrings, lower back'],
  'Box jump': ['quads, glutes', 'calves, hamstrings, inner thighs, front hips', 'lower back, abs'],
  'Jumping jack': ['calves, side shoulders', 'side hips, inner thighs, quads', 'upper traps, abs'],
  'High knees': ['front hips, quads', 'calves, abs', 'glutes, side hips, obliques'],
  'Skater jump': ['glutes, quads', 'side hips, inner thighs, calves', 'hamstrings, lower back, abs'],
  'Inchworm': ['abs, front shoulders', 'hamstrings, chest, triceps', 'obliques, lower back, quads'],
  'Bear crawl': ['front shoulders, abs', 'quads, triceps, chest, front hips, obliques', 'glutes, lower back, calves'],
}
/** Every muscle the app counts, from the top of the body down. */
export const BODY = ['upper traps', 'front shoulders', 'side shoulders', 'rear shoulders', 'upper chest', 'chest', 'mid back', 'lats', 'lower back', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'front hips', 'side hips', 'glutes', 'quads', 'inner thighs', 'hamstrings', 'calves']
const words = (text) => text.split(', ').filter(Boolean)
const byName = new Map(Object.entries(WORKS).map(([name, [main, helping, steady]]) => [name.toLowerCase(), { main: words(main), helping: words(helping), steady: words(steady) }]))
// Common ways to write a library exercise. Only the muscles are shared: records still go by the exact name.
const ALIASES = { 'bench press': 'barbell bench press', 'incline bench press': 'incline barbell bench press', bench: 'barbell bench press', 'back squat': 'squat', 'barbell squat': 'squat', 'barbell deadlift': 'deadlift', 'conventional deadlift': 'deadlift', rdl: 'romanian deadlift', 'military press': 'overhead press', 'shoulder press': 'overhead press', 'barbell overhead press': 'overhead press', 'dumbbell curl': 'biceps curl', 'bicep curl': 'biceps curl', 'dumbbell biceps curl': 'biceps curl', 'bent-over row': 'barbell row', 'bent over row': 'barbell row', 'tricep pushdown': 'triceps pushdown', 'dumbbell lateral raise': 'lateral raise', 'lat pull-down': 'lat pulldown', 'lat pull down': 'lat pulldown', 'pull up': 'pull-up', pullup: 'pull-up', 'chin up': 'chin-up', chinup: 'chin-up', 'push up': 'push-up', pushup: 'push-up', 'kneeling push-up': 'knee push-up', 'close-grip push-up': 'diamond push-up', hspu: 'handstand push-up', 'air squat': 'bodyweight squat', 'squat jump': 'jump squat', lunge: 'forward lunge', 'bodyweight lunge': 'forward lunge', 'lateral lunge': 'side lunge', 'hex bar deadlift': 'trap bar deadlift', 'nordic hamstring curl': 'nordic curl', 'leg raise': 'lying leg raise', 'toes to bar': 'toes-to-bar', situp: 'sit-up', 'sit up': 'sit-up', 'star jump': 'jumping jack', 'farmer walk': "farmer's carry", "farmer's walk": "farmer's carry", 'farmers walk': "farmer's carry", 'farmers carry': "farmer's carry", 'band row': 'resistance band row', 'band curl': 'resistance band curl', 'tricep kickback': 'triceps kickback', 'dumbbell rdl': 'dumbbell romanian deadlift', 'single-leg rdl': 'single-leg romanian deadlift', woodchop: 'cable woodchop', 'cable kickback': 'cable glute kickback', 'press-up': 'push-up', 'press up': 'push-up', 'knee press-up': 'knee push-up', 'incline press-up': 'incline push-up', 'decline press-up': 'decline push-up', 'wide press-up': 'wide push-up', 'diamond press-up': 'diamond push-up', 'archer press-up': 'archer push-up', 'pike press-up': 'pike push-up', 'handstand press-up': 'handstand push-up', 'body weight squat': 'bodyweight squat', 'tricep dip': 'bench dip', 'triceps dip': 'bench dip', 'chair dip': 'bench dip', 'kb swing': 'kettlebell swing', 'banded row': 'resistance band row' }
/** Other names of an exercise, so that a search for "press-up" finds the push-up. */
export const otherNames = (name) => Object.keys(ALIASES).filter((other) => ALIASES[other] === name.toLowerCase())
/** The muscles an exercise works, as `{ main, helping, steady }` lists of names. A name the app doesn't know has none. */
export function muscles(name = '') {
  const plain = name.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' '); const single = plain.replace(/(?<=[^s])s$/, '')
  for (const text of [plain, single]) { const found = byName.get(text) || byName.get(ALIASES[text]); if (found) return found }
  return { main: [], helping: [], steady: [] }
}
/** Completed sets per muscle in sessions from `from` to `to`, both included. A main muscle counts a whole set, a helping one half, and one that only holds the body steady nothing. */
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
