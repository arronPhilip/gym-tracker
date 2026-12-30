// Daily calories and macros for adults. Sources:
// Resting energy: Mifflin and St Jeor, 1990, studied in people aged 19 to 78.
// Activity: the lifestyle levels in FAO/WHO/UNU, Human energy requirements, 2004, table 5.3. About an hour of exercise a day takes a mostly seated person from 1.55 to 1.75, so 0.03 for each weekly hour.
// Protein: International Society of Sports Nutrition, 2017, 1.4 to 2 g per kg for most people who train, with more while losing weight.
// Pace: the NHS advises losing 0.5 to 1 kg a week.
export const DAYS = [['sitting', 'Mostly sitting', 1.4], ['standing', 'On my feet for part of it', 1.55], ['physical', 'Physical work', 1.75]]
export const SPLITS = [['balanced', 'Balanced', 0.3], ['more', 'More carbs', 0.2], ['fewer', 'Fewer carbs', 0.4]]
export const LIMITS = { age: [18, 100], height: [120, 230], weight: [30, 300] }
export const NEW_PLAN = { units: 'metric', sex: null, age: null, height: null, day: 'sitting', rate: 0, split: 'balanced', meals: 4 }
export const KCAL = { protein: 4, carbs: 4, fat: 9 }
export const LOWEST = 1200
const KCAL_PER_KG = 7700
/** The share of calories each macro keeps at least, and at most, when the plates are dragged. */
export const SHARE = { protein: [0.1, 0.6], fat: [0.15, 0.6], carbs: [0.05, 0.75] }

const clamp = (value, [low, high]) => Math.min(high, Math.max(low, value))
const inside = (value, [low, high]) => typeof value === 'number' && value >= low && value <= high
const tens = (value) => Math.round(value / 10) * 10

/** The first thing still needed before anything can be worked out, or undefined. */
export const missing = (plan) => !plan.sex ? 'sex' : ['age', 'height', 'weight'].find((field) => !inside(plan[field], LIMITS[field]))
/** The fastest weight loss offered: 1 kg a week, or less for a light person. */
export const fastest = (weight) => Math.min(1, Math.floor(weight * 0.01 * 20 + 1e-9) / 20)

/** Works out a full plan. `plan.weight` and `plan.training` must be filled in. */
export function daily(plan) {
  const { sex, age, height, weight, training } = plan
  const resting = 10 * weight + 6.25 * height - 5 * age + (sex === 'male' ? 5 : -161)
  const level = DAYS.find(([id]) => id === plan.day)[2] + 0.03 * training
  const maintenance = tens(resting * level); const bmi = weight / (height / 100) ** 2
  const tooLight = bmi < 18.5 && plan.rate < 0
  const rate = tooLight ? 0 : Math.max(-fastest(weight), plan.rate)
  const wanted = tens(maintenance + rate * KCAL_PER_KG / 7); const floor = Math.min(LOWEST, maintenance)
  const calories = Math.max(floor, wanted)
  // Protein follows bodyweight, but not above a BMI of 30, where extra weight is mostly fat.
  const perKg = rate < 0 ? 2 : rate > 0 ? 1.8 : 1.6; const share = shares(plan, calories, perKg * Math.min(weight, 30 * (height / 100) ** 2))
  return { resting: tens(resting), maintenance, calories, bmi, tooLight, limited: calories > wanted, rate: calories > wanted ? (calories - maintenance) * 7 / KCAL_PER_KG : rate, macros: macros(calories, share, weight), share }
}
function shares({ split }, calories, proteinGrams) {
  if (typeof split === 'object') return { protein: split.protein, fat: split.fat, carbs: 1 - split.protein - split.fat }
  const fat = SPLITS.find(([id]) => id === split)[2]; const protein = clamp(proteinGrams * 4 / calories, [0.1, 0.4]); return { protein, fat, carbs: 1 - protein - fat }
}
/** Whole grams that still add up to the calories. Carbs take the rounding. */
function macros(calories, share, weight) {
  const protein = Math.round(calories * share.protein / 4), fat = Math.round(calories * share.fat / 9), carbs = Math.round((calories - protein * 4 - fat * 9) / 4)
  return Object.fromEntries(Object.entries({ protein, carbs, fat }).map(([name, grams]) => [name, { grams, calories: grams * KCAL[name], percent: Math.round(share[name] * 100), perKg: grams / weight }]))
}
/** Moves the line between protein and carbs, or between carbs and fat, to `at` (0 to 1). The third macro stays put. */
export function moveEdge(share, edge, at) {
  if (edge === 'protein') { const [low, high] = SHARE.protein; const protein = clamp(at, [Math.max(low, 1 - share.fat - SHARE.carbs[1]), Math.min(high, 1 - share.fat - SHARE.carbs[0])]); return { protein, fat: share.fat } }
  const [low, high] = SHARE.fat; const fat = clamp(1 - at, [Math.max(low, 1 - share.protein - SHARE.carbs[1]), Math.min(high, 1 - share.protein - SHARE.carbs[0])]); return { protein: share.protein, fat }
}
/** Grams for each meal. Early meals take what doesn't divide evenly, so the meals add up to the day. */
export const perMeal = (grams, meals) => Array.from({ length: meals }, (_, index) => Math.floor(grams / meals) + (index < grams % meals ? 1 : 0))
/** Training days a week over the last four weeks, from the log. Null without a workout in that time. */
export function trainingDays(sessions, day) {
  const from = new Date(`${day}T12:00:00Z`); from.setUTCDate(from.getUTCDate() - 27); const start = from.toISOString().slice(0, 10)
  const days = new Set(sessions.filter((s) => s.date >= start && s.date <= day).map((s) => s.date)); return days.size ? Math.min(7, Math.max(1, Math.round(days.size / 4))) : null
}
/** Keeps only the parts of a stored plan that are still understood. */
export function cleanPlan(value) {
  if (!value || typeof value !== 'object') return NEW_PLAN
  const number = (field) => inside(value[field], LIMITS[field]) ? value[field] : null; const from = (options, choice, other) => options.some(([id]) => id === choice) ? choice : other
  const { split } = value; const own = split && typeof split === 'object' && inside(split.protein, SHARE.protein) && inside(split.fat, SHARE.fat) && inside(1 - split.protein - split.fat, [SHARE.carbs[0] - 1e-9, SHARE.carbs[1] + 1e-9])
  return { units: value.units === 'imperial' ? 'imperial' : 'metric', sex: ['male', 'female'].includes(value.sex) ? value.sex : null, age: number('age'), height: number('height'), ...(number('weight') ? { weight: value.weight } : {}), day: from(DAYS, value.day, 'sitting'), ...(Number.isInteger(value.training) && inside(value.training, [0, 7]) ? { training: value.training } : {}), rate: inside(value.rate, [-1, 0.5]) ? value.rate : 0, split: own ? { protein: split.protein, fat: split.fat } : from(SPLITS, split, 'balanced'), meals: [2, 3, 4, 5, 6].includes(value.meals) ? value.meals : 4 }
}
/** The plan with today's bodyweight and training filled in from the log wherever the person hasn't typed their own. */
export function filled(plan, { weight, training }) { return { ...plan, weight: plan.weight === undefined ? weight ?? null : plan.weight, training: plan.training ?? training ?? 3 } }
export const POUND = 0.45359237
export const toFeet = (cm) => { const inches = Math.round(cm / 2.54 * 2) / 2; return [Math.floor(inches / 12), inches % 12] }
