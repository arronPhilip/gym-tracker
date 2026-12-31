// Finds exercises in the library: by any muscle they work, and also when a word is misspelt, joined up or said another way.
import { KITS, LIBRARY, MUSCLES, usesOf } from './exercises.js'
import { listWords } from './lib.js'
import { muscles, otherNames } from './works.js'

/** The muscles that belong to each group of the library. */
const PARTS = {
  Chest: ['chest', 'upper chest'], Back: ['mid back', 'lats', 'lower back', 'upper traps'], Shoulders: ['front shoulders', 'side shoulders', 'rear shoulders', 'neck'], Arms: ['biceps', 'triceps', 'forearms'],
  Legs: ['front hips', 'side hips', 'glutes', 'quads', 'inner thighs', 'hamstrings', 'calves', 'shins'], Core: ['abs', 'obliques'],
}
/** Short forms and everyday words for what the library calls something else. */
const MEANS = {
  db: 'dumbbell', dbs: 'dumbbell', bb: 'barbell', kb: 'kettlebell', kbs: 'kettlebell', bw: 'bodyweight', ohp: 'overhead press', trx: 'suspension', pec: 'chest', pecs: 'chest', pectorals: 'chest', delt: 'shoulders', delts: 'shoulders', deltoid: 'shoulders', deltoids: 'shoulders',
  tummy: 'abs', stomach: 'abs', belly: 'abs', abdominal: 'abs', abdominals: 'abs', sixpack: 'abs', bum: 'glutes', butt: 'glutes', booty: 'glutes', bis: 'biceps', tris: 'triceps', hams: 'hamstrings', hammies: 'hamstrings', quadriceps: 'quads', thigh: 'quads', thighs: 'quads',
  adductor: 'inner thighs', adductors: 'inner thighs', abductor: 'side hips', abductors: 'side hips', trapezius: 'traps', rhomboids: 'mid back', erectors: 'lower back', wing: 'lats', wings: 'lats', flyes: 'fly', flys: 'fly', flies: 'fly', swiss: 'stability', gymball: 'stability ball', elastic: 'band', theraband: 'band', machines: 'machine', cables: 'cable',
}
/** Muscles that people name with two words. Left as two, "inner thighs" would also find everything for the quads. */
const PHRASES = {
  'front shoulders': ['front shoulder', 'front delts', 'front delt', 'anterior delts', 'anterior delt'], 'side shoulders': ['side shoulder', 'side delts', 'side delt', 'lateral delts', 'medial delts', 'middle delts'], 'rear shoulders': ['rear shoulder', 'rear delts', 'back shoulders', 'posterior delts'],
  'upper traps': ['upper trap', 'neck traps'], 'upper chest': ['upper pecs', 'upper pec'], 'mid back': ['middle back', 'upper back'], 'lower back': ['low back', 'spinal erectors'], 'front hips': ['front hip', 'hip flexors', 'hip flexor'], 'side hips': ['side hip', 'hip abductors', 'side glutes'], 'inner thighs': ['inner thigh', 'hip adductors'],
}
const PHRASE = new Map(Object.entries(PHRASES).flatMap(([muscle, names]) => [muscle, ...names].map((name) => [name, muscle])))
/** Words that say nothing about an exercise. */
const FILLER = new Set(['best', 'day', 'days', 'training', 'session', 'the', 'a', 'an', 'with', 'for', 'and', 'on', 'of', 'to', 'in', 'my', 'exercise', 'exercises', 'workout', 'workouts', 'muscle', 'muscles', 'please'])

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’‘]/g, '')
const split = (text) => plain(text).split(/[^a-z0-9]+/).filter(Boolean)
/** The words of a name. "Push-up" is also found as "pushup". */
const wordsOf = (text) => [...new Set([...split(text), ...plain(text).split(/[\s,/]+/).filter((word) => word.includes('-')).map((word) => word.replaceAll('-', ''))])]
/** Words for its equipment that an exercise can be found by. "Pull-up bar" is left out, because it would match a search for pull-ups. */
const kitWords = (exercise) => ({ none: `${usesOf(exercise)} bodyweight home`, body: 'bodyweight', band: 'resistance band home' })[exercise.equipment] || usesOf(exercise)

/** Muscles as words to look for: each on its own and those of two words together. */
const musclesAs = (names) => [...split(names.join(' ')), ...names.filter((name) => name.includes(' '))]

const INDEX = LIBRARY.map((exercise, order) => {
  const { main, helping, steady } = muscles(exercise.name), others = otherNames(exercise.name); const own = wordsOf(exercise.name)
  const direct = [...new Set([...own, ...others.flatMap(wordsOf), ...split(exercise.muscle), ...split(kitWords(exercise)), ...musclesAs(main)])]
  return { exercise, order, own, direct, helping: musclesAs(helping), steady: musclesAs(steady), names: [exercise.name, ...others].map((name) => split(name).join(' ')), works: { main, helping, steady } }
})
/** Every word an exercise can be found by, with how many exercises have it. */
const KNOWN = new Map()
for (const { direct, helping } of INDEX) for (const word of new Set([...direct, ...helping])) KNOWN.set(word, (KNOWN.get(word) || 0) + 1)
const VOCABULARY = [...KNOWN.keys()]

/**
 * Whether a typed word means this word of an exercise: its beginning, or for longer words any part, so that "lift" finds the deadlift but "row" not the throw.
 * The "up" of a push-up and the "T" of a T-bar are whole words, not the beginning of "upper" and "triceps".
 */
const says = (typed, word) => word === typed || (typed.length < 3 && KNOWN.has(typed) ? false : word.startsWith(typed) || (typed.length > 3 && word.includes(typed)))
const isKnown = (typed) => VOCABULARY.some((word) => says(typed, word))

/** How many letters have to be added, dropped, changed or swapped with their neighbour to turn one word into another. Stops counting above `most`. */
export function distance(a, b, most = Infinity) {
  if (Math.abs(a.length - b.length) > most) return Infinity
  let before = [], last = Array.from({ length: b.length + 1 }, (_, n) => n)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) { row[j] = Math.min(row[j - 1] + 1, last[j] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1) }
    if (Math.min(...row) > most) return Infinity
    before = last; last = row
  }
  return last[b.length]
}
/** What is left of a word when it is only heard: its consonants, each once. "Dumble" and "dumbbell" sound the same. */
const sound = (word) => word[0] + word.slice(1).replace(/ph/g, 'f').replace(/ck|q|c/g, 'k').replace(/z/g, 's').replace(/[aeiouyhw]/g, '').replace(/(.)\1+/g, '$1')

/** The library word that a misspelt one is most likely meant to be, or undefined. */
function nearest(typed) {
  if (typed.length < 4) return undefined
  const most = typed.length < 6 ? 1 : typed.length < 10 ? 2 : 3; let best, least = Infinity
  for (const word of VOCABULARY) {
    if (word.length < 3 || /[\d ]/.test(word)) continue
    let off = distance(typed, word, most)
    if (off > most) { if (typed.length > 4 && word.length > 4 && sound(typed).length > 2 && sound(typed) === sound(word)) off = most; else continue }
    const cost = off + (typed[0] === word[0] ? 0 : 0.6) - Math.min(0.4, KNOWN.get(word) / 500)
    if (cost < least) { least = cost; best = word }
  }
  return best
}
/** One typed word as the library would write it: `words` to look for, and whether that was a guess. In a name every word means itself: a butt kick isn't for the glutes. */
function understood(typed, inName) {
  if (!inName && Object.hasOwn(MEANS, typed)) return { words: MEANS[typed].split(' ') }
  if (isKnown(typed)) return { words: [typed] }
  for (const [end, other] of [['ies', 'y'], ['es', ''], ['s', '']]) if (typed.length > end.length + 1 && typed.endsWith(end)) { const single = typed.slice(0, -end.length) + other; if (Object.hasOwn(MEANS, single)) return { words: MEANS[single].split(' ') }; if (isKnown(single)) return { words: [single] } }
  for (let at = 3; at <= typed.length - 2; at++) { const [a, b] = [typed.slice(0, at), typed.slice(at)]; if (KNOWN.has(a) && KNOWN.has(b)) return { words: [a, b] } }
  const word = nearest(typed); return word ? { words: [word], guessed: true } : { words: [typed] }
}
const startsName = (words) => INDEX.some(({ names }) => names.some((name) => name.startsWith(words.join(' '))))
/** Puts the two words of a muscle together, except in the name of an exercise, such as the hip flexor stretch. */
function asPhrases(words) {
  if (words.length > 2 && startsName(words)) return words
  const joined = []; for (let n = 0; n < words.length; n++) { const muscle = PHRASE.get(`${words[n]} ${words[n + 1]}`); joined.push(muscle || words[n]); if (muscle) n++ }
  return joined
}
/** What somebody typed, put into words of the library. `corrected` is the search in the right spelling, or nothing when it was fine. */
export function understand(query) {
  const typed = split(query); const meant = startsName(typed) ? typed : typed.filter((word) => !FILLER.has(word)); const kept = asPhrases(meant.length ? meant : typed); const said = [], inName = typed.length > 1 && startsName(typed); let guessed = false
  for (let n = 0; n < kept.length; n++) {
    const joined = kept[n] + (kept[n + 1] || ''); const next = kept[n + 1]
    if (kept[n].includes(' ')) { said.push(kept[n]); continue }
    if (!inName && said.length && PHRASE.has(`${said.at(-1)} ${kept[n]}`)) { said.push(PHRASE.get(`${said.pop()} ${kept[n]}`)); continue }
    // "Dumb bell" and "pull down" are one word here
    if (next && KNOWN.has(joined) && !(KNOWN.has(kept[n]) && KNOWN.has(next))) { said.push(joined); n++; continue }
    const { words, guessed: guess } = understood(kept[n], inName); said.push(...words); guessed ||= Boolean(guess)
  }
  return { words: asPhrases(said), corrected: guessed ? said.join(' ') : '' }
}

/** How well a name fits, from 0 for exactly this one. */
function rank({ names, own, direct }, words) {
  const text = words.join(' ')
  if (names.includes(text)) return names[0] === text ? 0 : 0.5
  if (names[0].startsWith(text)) return 1
  if (words.every((word) => own.some((one) => says(word, one)))) return 2
  return words.every((word) => direct.some((one) => says(word, one))) ? 3 : 4
}
const inOrder = (words) => (a, b) => (words.length ? rank(a, words) - rank(b, words) : 0) || a.order - b.order
/** Whether an exercise trains a group of the library besides its own: 1 with a main muscle, 2 with a helping one, 3 when that is only the grip, 0 not at all. */
function alsoWorks({ works }, group) {
  const part = (muscles) => muscles.filter((muscle) => PARTS[group]?.includes(muscle)); const helping = part(works.helping)
  return part(works.main).length ? 1 : !helping.length ? 0 : helping.every((muscle) => muscle === 'forearms') ? 3 : 2
}

/** Everything that fits the words, a group and equipment, in sections with a title. */
function sections(words, group, fits) {
  const has = (entry, word, lists) => lists.some((list) => entry[list].some((one) => says(word, one))); const all = (entry, ...lists) => words.every((word) => has(entry, word, lists))
  const here = INDEX.filter(({ exercise }) => fits(exercise)); const direct = [], also = [], stretches = []
  for (const entry of here) {
    const plainly = all(entry, 'direct'); if (!plainly && !all(entry, 'direct', 'helping')) continue
    const own = !group || entry.exercise.muscle === group; const share = own ? 0 : alsoWorks(entry, group); if (!own && !share) continue
    if (!own && entry.exercise.muscle === 'Stretches') stretches.push(entry); else if (own && plainly) direct.push(entry); else also.push(entry)
  }
  // "Hamstrings row": the muscles that only hold the body still come last, and only when the search says more than a muscle
  const found = new Set([...direct, ...also, ...stretches]); const steady = words.length > 1 || (words.length && !found.size) ? here.filter((entry) => !found.has(entry) && (!group || entry.exercise.muscle === group || alsoWorks(entry, group)) && all(entry, 'direct', 'helping', 'steady')) : []
  const sorted = (entries) => entries.sort(inOrder(words)); const byGroup = Map.groupBy(sorted(direct), ({ exercise }) => exercise.muscle); const titles = MUSCLES.filter((name) => byGroup.has(name))
  if (words.length) titles.sort((a, b) => rank(byGroup.get(a)[0], words) - rank(byGroup.get(b)[0], words))
  if (group) also.sort((a, b) => alsoWorks(a, group) - alsoWorks(b, group)) // training it hard comes before helping
  if (words.length) sorted(also)
  // Names the muscles that were searched for, as long as that stays short
  const named = (part, entries) => { const meant = [...new Set(entries.flatMap(({ works }) => works[part]))].filter((muscle) => words.some((word) => musclesAs([muscle]).some((one) => says(word, one)))); const whole = Object.keys(PARTS).find((name) => meant.every((muscle) => PARTS[name].includes(muscle))); return meant.length < 3 ? listWords(meant) : whole ? whole.toLowerCase() : '' }
  const helped = group ? group.toLowerCase() : named('helping', also), held = named('steady', steady); const title = helped ? `Also ${also.length === 1 ? 'works' : 'work'} your ${helped}` : 'More that match'
  return [...titles.map((name) => ({ title: name, items: byGroup.get(name) })), { title, items: also }, { title: held ? `${steady.length === 1 ? 'Holds' : 'Hold'} your ${held} steady` : 'Hold those muscles steady', items: steady.sort(inOrder(words)) }, { title: `Stretches for your ${group.toLowerCase()}`, items: stretches }].filter(({ items }) => items.length).map(({ title: name, items }) => ({ title: name, items: items.map(({ exercise }) => exercise) }))
}
/** The exercises that share the most with a search that nothing fits completely. Rare words count for more. */
function closest(words) {
  const weight = (word) => 1 / Math.log(3 + INDEX.filter(({ direct }) => direct.some((one) => says(word, one))).length); const weights = words.map(weight), whole = weights.reduce((sum, value) => sum + value, 0)
  const scored = INDEX.map((entry) => ({ entry, score: words.reduce((sum, word, n) => sum + (entry.own.some((one) => says(word, one)) ? weights[n] : entry.direct.some((one) => says(word, one)) ? weights[n] * 0.6 : 0), 0) })).filter(({ score }) => score > whole * 0.45)
  const top = Math.max(...scored.map(({ score }) => score)); return scored.filter(({ score }) => score > top * 0.8).sort((a, b) => b.score - a.score || a.entry.own.length - b.entry.own.length || a.entry.order - b.entry.order).slice(0, 12).map(({ entry }) => entry.exercise)
}
const anyKit = KITS[0][1]
/**
 * Searches the library. A group also brings the exercises of other groups that work it, as a main or a helping muscle.
 * When nothing fits, it looks past the group, then past the equipment, and then for the closest names, and says so in `note`.
 */
export function searchLibrary(query = '', group = '', fits = anyKit) {
  let { words, corrected } = understand(query), note = ''
  // "Arms" means everything that works the arms, the same as choosing that group
  const named = MUSCLES.find((name) => words.length && `${words.join(' ')}s`.startsWith(name.toLowerCase()) && name.toLowerCase().startsWith(words.join(' '))); if (named && (!group || group === named)) { group = named; words = [] }
  let found = sections(words, group, fits)
  if (!found.length && (words.length || named)) {
    if (group && words.length) { found = sections(words, '', fits); if (found.length) note = `Nothing under ${group} matches, so these are from every muscle group.` }
    if (!found.length && fits !== anyKit) { found = sections(words, named || '', anyKit); if (found.length) note = 'Nothing with that equipment matches, so these use other equipment.' }
    if (!found.length && words.length > 1) { const items = closest(words); if (items.length) { found = [{ title: 'Closest matches', items }]; note = 'No exercise matches every word, so these are the closest.' } }
  }
  return { sections: found, results: found.flatMap(({ items }) => items), corrected: found.length ? corrected : '', note }
}
/** Whether a name somebody logged fits a search, misspellings included. The name may be one that the library doesn't know. */
export function nameMatches(name, query) {
  if (plain(name).includes(plain(query.trim()))) return true
  const words = split(query); const own = [...wordsOf(name), ...otherNames(name).flatMap(wordsOf)]; const finds = (list) => list.every((word) => own.some((one) => says(word, one)))
  return words.length > 0 && (finds(words) || finds(understand(query).words))
}
