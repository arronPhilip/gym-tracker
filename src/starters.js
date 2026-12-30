// Common templates to begin from. They set exercises, sets and reps only: every weight is 0 kg until the person fills it in.
const ROUTINES = [
  ['Full body A', 'Squat, press and row. Alternate it with full body B.', [['Squat', 3, 8], ['Barbell bench press', 3, 8], ['Barbell row', 3, 8], ['Lateral raise', 2, 12], ['Crunch', 2, 15]]],
  ['Full body B', 'Hinge, overhead press and pulldown. Alternate it with full body A.', [['Romanian deadlift', 3, 8], ['Overhead press', 3, 8], ['Lat pulldown', 3, 10], ['Leg press', 2, 12], ['Biceps curl', 2, 12]]],
  ['Push', 'The pressing day of a push, pull and legs split.', [['Barbell bench press', 3, 8], ['Overhead press', 3, 8], ['Incline dumbbell press', 3, 10], ['Lateral raise', 3, 12], ['Triceps pushdown', 3, 12]]],
  ['Pull', 'The rowing and pulling day of a push, pull and legs split.', [['Barbell row', 3, 8], ['Lat pulldown', 3, 10], ['Seated cable row', 3, 10], ['Face pull', 3, 15], ['Biceps curl', 3, 12]]],
  ['Legs', 'The leg day of a push, pull and legs split.', [['Squat', 3, 8], ['Romanian deadlift', 3, 8], ['Leg press', 3, 10], ['Leg curl', 3, 12], ['Calf raise', 3, 15]]],
  ['Dumbbells at home', 'The whole body with dumbbells and some floor space. No bench needed.', [['Goblet squat', 3, 10], ['Push-up', 3, 10], ['Dumbbell row', 3, 10], ['Reverse lunge', 2, 10], ['Dumbbell shoulder press', 3, 10], ['Biceps curl', 2, 12]]],
]
export const STARTERS = ROUTINES.map(([name, about, exercises]) => ({
  name, about, notes: '',
  exercises: exercises.map(([exercise, sets, reps], index) => ({ id: `${name}-${index}`, name: exercise, sets: Array.from({ length: sets }, (_, set) => ({ id: `${name}-${index}-${set}`, reps, weight: 0, completed: false })) })),
}))
