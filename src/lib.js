import { isStretch, isTimed, timeOf } from './exercises.js'

export const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const today = () => localDate(new Date())
export const uid = () => crypto.randomUUID()
export const key = (name) => name.trim().toLocaleLowerCase()
export const formatNumber = (value) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 }).format(value)
/** Zero means a bodyweight or unweighted exercise. */
export const formatLoad = (weight) => weight > 0 ? `${formatNumber(weight)} kg` : 'Bodyweight'
/** How much of an exercise a set holds: "8", "30 s" for one that is held or kept up for a time, or "20 min" on a cardio machine. */
export const amount = (name, reps) => ({ seconds: `${reps} s`, minutes: `${reps} min` })[timeOf(name)] || `${reps}`
/** Cardio machines and stretches, which nobody loads with a weight. */
export const isUnloaded = (name) => timeOf(name) === 'minutes' || isStretch(name)
/** A set in words: "80 kg × 8", "Bodyweight × 30 s", or just "20 min" for an exercise without a load. */
export const setWords = (name, { weight, reps }) => isUnloaded(name) && !(weight > 0) ? amount(name, reps) : `${formatLoad(weight)} × ${amount(name, reps)}`
export const formatDate = (value) => new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const usualReps = (name) => ({ seconds: 30, minutes: 20 })[timeOf(name)] || 10
export const newSet = (source = {}) => ({ id: uid(), reps: source.reps ?? 10, weight: source.weight ?? 0, completed: false })
/** With `last`, the sets of an earlier day, the new exercise starts from those weights and reps. Without, from three sets, or one go on a cardio machine. */
export const newExercise = (name = '', last) => ({ id: uid(), name, sets: last?.length ? last.map(newSet) : Array.from({ length: timeOf(name) === 'minutes' ? 1 : 3 }, () => newSet({ reps: usualReps(name) })) })
export const newDraft = () => ({ name: 'My workout', date: today(), notes: '', duration: 0, startedAt: Date.now(), exercises: [newExercise()] })
export const draftStorageKey = user => `gymtrack.draft.v2:${user.id}`
export const planStorageKey = user => `torsa.calories.v1:${user.id}`
function decode64(value) { return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)) }
function encode64(value) { const bytes = new Uint8Array(value); let text = ''; for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(text) }
async function draftCryptoKey(user) { if (!user?.id || !user?.draftKey) throw new Error('Sign in before accessing a draft.'); return crypto.subtle.importKey('raw', decode64(user.draftKey), 'AES-GCM', false, ['encrypt', 'decrypt']) }
async function readPrivate(user, storageKey) {
  const raw = localStorage.getItem(storageKey); if (!raw) return null
  const record = JSON.parse(raw); const key = await draftCryptoKey(user)
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode64(record.iv), additionalData: new TextEncoder().encode(user.id) }, key, decode64(record.ciphertext))
  return JSON.parse(new TextDecoder().decode(plain))
}
export async function readDraft(user) {
  const value = await readPrivate(user, draftStorageKey(user))
  if (value && typeof value.name === 'string' && Array.isArray(value.exercises) && value.exercises.length && value.exercises.every(e => typeof e.name === 'string' && Array.isArray(e.sets) && e.sets.length)) return value
  return null
}
let draftQueue = Promise.resolve()
export const writeDraft = (user, value) => writePrivate(user, draftStorageKey(user), value)
/** What someone entered in the calorie calculator, encrypted like a draft. */
export const readPlan = (user) => readPrivate(user, planStorageKey(user))
export const writePlan = (user, value) => writePrivate(user, planStorageKey(user), value)
function writePrivate(user, storageKey, value) {
  const snapshot = value ? JSON.stringify(value) : null
  const operation = draftQueue.then(async () => {
    if (!snapshot) { localStorage.removeItem(storageKey); return }
    const key = await draftCryptoKey(user); const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(user.id) }, key, new TextEncoder().encode(snapshot))
    localStorage.setItem(storageKey, JSON.stringify({ version: 2, iv: encode64(iv), ciphertext: encode64(encrypted) }))
  })
  draftQueue = operation.catch(() => {}); return operation
}
let csrfToken = ''; let accountId = ''
export const setCsrfToken = value => { csrfToken = value || '' }
export const setAccountId = value => { accountId = value || '' }
export function completedSets(session) { return session.exercises.flatMap((exercise) => exercise.sets.filter((set) => set.completed).map((set) => ({ ...set, name: exercise.name }))) }
/** Weight times reps. Seconds are not reps, so timed exercises add nothing. */
export function volume(session) { return completedSets(session).reduce((sum, set) => sum + (isTimed(set.name) ? 0 : set.weight * set.reps), 0) }
export function records(sessions) {
  const map = new Map()
  for (const session of sessions) for (const set of completedSets(session)) {
    const nameKey = key(set.name)
    const previous = map.get(nameKey)
    const estimate = set.reps <= 10 && set.weight > 0 && !isTimed(set.name) ? set.weight * (1 + set.reps / 30) : null
    const best = previous ?? { name: set.name, weight: -1, reps: 0, date: '', estimate: null }
    if (set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps)) { best.weight = set.weight; best.reps = set.reps; best.date = session.date }
    if (estimate !== null && (best.estimate === null || estimate > best.estimate)) best.estimate = estimate
    map.set(nameKey, best)
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}
/** The most recent day an exercise was done: its date and completed sets, or null. */
export function lastTime(sessions, name, exceptId) {
  let found = null
  for (const session of sessions) if (session._id !== exceptId && (!found || session.date > found.date)) {
    const sets = session.exercises.filter((exercise) => key(exercise.name) === key(name)).flatMap((exercise) => exercise.sets.filter((set) => set.completed && set.reps >= 1))
    if (sets.length) found = { date: session.date, sets: sets.slice(0, 30) }
  }
  return found
}
/** The completed set that beats the earlier best, heavier or as heavy with more reps, or null. The first time an exercise is done sets the starting point. */
export function newBest(sets, best) {
  if (!best) return null
  return sets.filter((set) => set.completed && (set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps))).reduce((top, set) => !top || set.weight > top.weight || (set.weight === top.weight && set.reps > top.reps) ? set : top, null)
}
/** Ticks a set. Later sets that still have no weight take this one's, so it is only typed once. */
export function tickSet(sets, id, completed) {
  const at = sets.findIndex((set) => set.id === id); const { weight } = sets[at]
  return sets.map((set, index) => index === at ? { ...set, completed } : completed && index > at && !set.completed && !set.weight && weight > 0 ? { ...set, weight } : set)
}
/** An exercise given a name from the library. It starts from last time's sets, or one go on a cardio machine, only while nothing has been typed or ticked in it. */
export function nameExercise(exercise, name, last) { return isUntouched(exercise) && (last?.length || timeOf(name) === 'minutes') ? { ...newExercise(name, last), id: exercise.id } : renameExercise(exercise, name) }
const isUntouched = ({ name, sets }) => sets.every((set) => !set.completed && set.reps === usualReps(name) && set.weight === 0)
/** An exercise given another name. Sets nobody has touched change between 10 reps, 30 seconds and 20 minutes with it. */
export function renameExercise(exercise, name) { const reps = usualReps(name); return isUntouched(exercise) && reps !== usualReps(exercise.name) ? { ...exercise, name, sets: exercise.sets.map((set) => ({ ...set, reps })) } : { ...exercise, name } }
export function exerciseTrend(sessions, name) {
  const dates = new Map()
  for (const session of sessions) for (const exercise of session.exercises.filter((e) => key(e.name) === key(name))) {
    const sets = exercise.sets.filter((set) => set.completed)
    if (sets.length) dates.set(session.date, Math.max(dates.get(session.date) ?? 0, ...sets.map((set) => set.weight)))
  }
  return [...dates].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date))
}
export async function request(path, options = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(`/api/${path}`, { ...options, credentials: 'same-origin', signal: controller.signal, headers: { 'Content-Type': 'application/json', ...(csrfToken ? { 'X-GymTrack-CSRF': csrfToken } : {}), ...(accountId ? { 'X-GymTrack-Account': accountId } : {}), ...options.headers } })
    const data = await response.json().catch(() => ({}))
    if (response.status === 401 && typeof window !== 'undefined' && !path.startsWith('auth/')) window.dispatchEvent(new Event('gymtrack:expired'))
    if (!response.ok) throw new Error(data.message || 'The request failed. Please try again.')
    return data
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('The server took too long to respond. Your draft is still here.', { cause: error })
    if (error instanceof TypeError) throw new Error('Cannot reach the server. Check that the backend is running.', { cause: error })
    throw error
  } finally { clearTimeout(timeout) }
}
export function download(data, filename, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const listWords = (words) => words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0] || ''
export const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1)
export const setCount = (sets) => `${formatNumber(sets)} ${sets === 1 ? 'set' : 'sets'}`
