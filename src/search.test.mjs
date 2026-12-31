import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KITS, LIBRARY, MUSCLES } from './exercises.js'
import { distance, nameMatches, searchLibrary, understand } from './search.js'
import { muscles } from './works.js'

const found = (query, group, kit) => searchLibrary(query, group, KITS.find(([name]) => name === (kit || KITS[0][0]))[1])
const names = (...search) => found(...search).results.map((exercise) => exercise.name)
const titles = (...search) => found(...search).sections.map(({ title }) => title)

test('without a search the whole library is there, by muscle group', () => {
  assert.equal(names().length, LIBRARY.length); assert.deepEqual(titles(), MUSCLES)
})
test('a muscle group also has every exercise that trains it as a main or a helping muscle', () => {
  const parts = { Chest: ['chest', 'upper chest'], Back: ['lats', 'mid back', 'lower back', 'upper traps'], Shoulders: ['front shoulders', 'side shoulders', 'rear shoulders'], Arms: ['biceps', 'triceps', 'forearms'], Legs: ['quads', 'hamstrings', 'glutes', 'calves'], Core: ['abs', 'obliques'] }
  for (const [group, part] of Object.entries(parts)) {
    const listed = names('', group)
    for (const { name } of LIBRARY) { const { main, helping } = muscles(name); if ([...main, ...helping].some((muscle) => part.includes(muscle))) assert.ok(listed.includes(name), `${group}: ${name}`) }
    assert.equal(found('', group).sections[0].title, group); assert.equal(titles('', group)[1], `Also work your ${group.toLowerCase()}`)
  }
  for (const group of ['Chest', 'Shoulders', 'Arms']) assert.ok(names('', group).includes('Close-grip bench press'), group)
  assert.ok(!names('', 'Chest').includes('Squat'))
})
test('no exercise is listed twice', () => {
  for (const group of ['', ...MUSCLES]) for (const query of ['', 'press', 'glutes', 'back', 'hamstrings row']) { const all = names(query, group); assert.equal(new Set(all).size, all.length, `${query} ${group}`) }
})
test('a search for a muscle has the exercises for it first, then those where it helps', () => {
  const { sections } = found('triceps'); assert.equal(sections[0].title, 'Arms'); const also = sections.find(({ title }) => title === 'Also work your triceps'); assert.ok(also.items.some(({ name }) => name === 'Barbell bench press'))
  assert.deepEqual(names('arms'), names('', 'Arms')); assert.deepEqual(names('shoulder'), names('', 'Shoulders'))
  assert.ok(names('triceps', 'Chest').includes('Close-grip bench press')); assert.ok(names('hamstrings row').includes('Barbell row'))
  const thighs = found('inner thighs'); assert.ok(thighs.results.every(({ name }) => { const { main, helping } = muscles(name); return [...main, ...helping].includes('inner thighs') }))
})
test('misspelt words are put right, and it says so', () => {
  for (const [typed, meant] of [['dumbell row', 'dumbbell row'], ['dumbel curl', 'dumbbell curl'], ['dumble press', 'dumbbell press'], ['barble row', 'barbell row'], ['ketlebell swing', 'kettlebell swing'], ['sqaut', 'squat'], ['deadlit', 'deadlift'], ['bicpes', 'biceps'], ['sholder press', 'shoulder press'], ['bulgerian split squat', 'bulgarian split squat'], ['tredmill', 'treadmill'], ['romainian deadlift', 'romanian deadlift'], ['innr thighs', 'inner thighs']]) {
    const result = found(typed); assert.equal(result.corrected, meant, typed); assert.deepEqual(result.results, found(meant).results, typed)
  }
  assert.equal(found('dumbell row').results[0].name, 'Dumbbell row')
})
test('words that are fine stay as they are', () => {
  for (const query of ['dumbbell', 'dumbb', 'barbel', 'row', 'press', 'glute', 'plank', 'pull ups', 'deadlif', 'skull', 'Zumba']) assert.equal(found(query).corrected, '', query)
  assert.deepEqual(names('zumba'), [])
})
test('every exercise is found by its own name, and first', () => {
  for (const { name } of LIBRARY) { const result = found(name); assert.equal(result.results[0]?.name, name); assert.equal(result.corrected, '', name) }
})
test('every exercise is still found with two letters of its longest word swapped', () => {
  for (const { name } of LIBRARY) { const word = name.toLowerCase().split(/[^a-z]+/).sort((a, b) => b.length - a.length)[0]; if (word.length < 6 || word[2] === word[3]) continue; const typo = name.toLowerCase().replace(word, word.slice(0, 2) + word[3] + word[2] + word.slice(4)); assert.ok(names(typo).includes(name), typo) }
})
test('one word or two, joined or with a hyphen', () => {
  for (const [typed, name] of [['pushup', 'Push-up'], ['push ups', 'Push-up'], ['pull up', 'Pull-up'], ['lat pull down', 'Lat pulldown'], ['latpulldown', 'Lat pulldown'], ['dead lift', 'Deadlift'], ['dumb bell fly', 'Dumbbell fly'], ['benchpress', 'Barbell bench press'], ['tbar row', 'T-bar row'], ['t bar row', 'T-bar row'], ['skullcrusher', 'Skull crusher'], ['farmers walk', "Farmer's carry"], ['press ups', 'Push-up']]) assert.ok(names(typed).slice(0, 3).includes(name), `${typed}: ${names(typed).slice(0, 3)}`)
})
test('short forms and everyday words', () => {
  for (const [typed, name] of [['db bench press', 'Dumbbell bench press'], ['bb row', 'Barbell row'], ['kb swing', 'Kettlebell swing'], ['ohp', 'Overhead press'], ['rdl', 'Romanian deadlift'], ['pecs', 'Barbell bench press'], ['hammies', 'Romanian deadlift'], ['stomach', 'Crunch'], ['rear delts', 'Rear delt fly'], ['hip flexors', 'High knees']]) assert.ok(names(typed).includes(name), typed)
})
test('a short word is the beginning of a word, or a whole one', () => {
  assert.ok(!names('row').includes('Rotational ball throw')); assert.ok(names('lift').includes('Deadlift')); assert.ok(names('press up').every((name) => /-up/.test(name)))
})
test('when nothing fits, it looks further and says where', () => {
  const elsewhere = found('leg curl', 'Shoulders'); assert.equal(elsewhere.results[0].name, 'Leg curl'); assert.match(elsewhere.note, /^Nothing under Shoulders/)
  const other = found('plank', '', 'Barbell'); assert.equal(other.results[0].name, 'Plank'); assert.match(other.note, /other equipment/)
  assert.equal(found('cardio', '', 'Barbell').results[0].muscle, 'Cardio')
  const close = found('close script bench press'); assert.equal(close.results[0].name, 'Close-grip bench press'); assert.match(close.note, /closest/)
  assert.equal(found('press', 'Chest').note, ''); assert.deepEqual(found('xyzzy').sections, [])
})
test('letters apart', () => {
  assert.equal(distance('squat', 'squat'), 0); assert.equal(distance('sqaut', 'squat'), 1); assert.equal(distance('dumbel', 'dumbbell'), 2); assert.equal(distance('a', 'dumbbell', 2), Infinity); assert.equal(distance('curl', 'plank', 2), Infinity)
  assert.deepEqual(understand('the best dumbell curls for my arms').words, ['dumbbell', 'curl', 'arms'])
})
test('logged names are matched the same way, also those the library does not know', () => {
  assert.ok(nameMatches('Dumbbell row', 'dumbell')); assert.ok(nameMatches('Bench press', 'benchpress')); assert.ok(nameMatches('My garage lift', 'garage')); assert.ok(nameMatches('Push day', 'push day')); assert.ok(nameMatches('Squat', '')); assert.ok(!nameMatches('Dumbbell row', 'squat')); assert.ok(!nameMatches('Zumba', 'dumbell'))
})
