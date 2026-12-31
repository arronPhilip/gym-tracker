// Common templates to begin from. They set exercises, sets and reps (seconds for holds) only: every weight is 0 kg until the person fills it in.
export const PLACES = ['At the gym', 'At home']
const GYM = [
  ['Full body A', 'Squat, press and row. Alternate it with full body B.', [['Squat', 3, 8], ['Barbell bench press', 3, 8], ['Barbell row', 3, 8], ['Lateral raise', 2, 12], ['Crunch', 2, 15]]],
  ['Full body B', 'Hinge, overhead press and pulldown. Alternate it with full body A.', [['Romanian deadlift', 3, 8], ['Overhead press', 3, 8], ['Lat pulldown', 3, 10], ['Leg press', 2, 12], ['Biceps curl', 2, 12]]],
  ['Push', 'The pressing day of a push, pull and legs split.', [['Barbell bench press', 3, 8], ['Overhead press', 3, 8], ['Incline dumbbell press', 3, 10], ['Lateral raise', 3, 12], ['Triceps pushdown', 3, 12]]],
  ['Pull', 'The rowing and pulling day of a push, pull and legs split.', [['Barbell row', 3, 8], ['Lat pulldown', 3, 10], ['Seated cable row', 3, 10], ['Face pull', 3, 15], ['Biceps curl', 3, 12]]],
  ['Legs', 'The leg day of a push, pull and legs split.', [['Squat', 3, 8], ['Romanian deadlift', 3, 8], ['Leg press', 3, 10], ['Leg curl', 3, 12], ['Calf raise', 3, 15]]],
]
const HOME = [
  ['Dumbbells at home', 'The whole body with dumbbells and some floor space. No bench needed.', [['Goblet squat', 3, 10], ['Push-up', 3, 10], ['Dumbbell row', 3, 10], ['Reverse lunge', 2, 10], ['Dumbbell shoulder press', 3, 10], ['Biceps curl', 2, 12]]],
  ['No equipment A', 'The whole body with nothing but the floor. Alternate it with no equipment B.', [['Bodyweight squat', 3, 15], ['Push-up', 3, 10], ['Reverse snow angel', 3, 12], ['Glute bridge', 3, 15], ['Plank', 3, 30]]],
  ['No equipment B', 'Lunges, shoulders and the back of the body. Alternate it with no equipment A.', [['Forward lunge', 3, 10], ['Pike push-up', 3, 8], ['Superman', 3, 12], ['Single-leg glute bridge', 3, 10], ['Side plank', 2, 30]]],
  ['Quick home cardio', 'Short, lively rounds that raise the heart rate in a small space.', [['Jumping jack', 3, 30], ['Bodyweight squat', 3, 15], ['High knees', 3, 30], ['Mountain climber', 3, 20], ['Skater jump', 3, 16]]],
  ['Core at home', 'The front, sides and back of the middle, all on the floor.', [['Dead bug', 3, 10], ['Reverse crunch', 3, 12], ['Bird dog', 3, 10], ['Side plank', 2, 30], ['Hollow hold', 3, 20]]],
  ['Resistance bands', 'The whole body with one long band and one loop band.', [['Bodyweight squat', 3, 15], ['Resistance band row', 3, 12], ['Resistance band shoulder press', 3, 12], ['Banded lateral walk', 2, 12], ['Band pull-apart', 3, 15], ['Resistance band curl', 2, 12]]],
]
export const STARTERS = [GYM, HOME].flatMap((routines, place) => routines.map(([name, about, exercises]) => ({
  name, about, place: PLACES[place], notes: '',
  exercises: exercises.map(([exercise, sets, reps], index) => ({ id: `${name}-${index}`, name: exercise, sets: Array.from({ length: sets }, (_, set) => ({ id: `${name}-${index}-${set}`, reps, weight: 0, completed: false })) })),
})))
