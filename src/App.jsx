import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Brand, Icon, Modal } from './components'
import { download, key, lastTime, nameExercise, newDraft, newExercise, readDraft, readPlan, records, request, today, uid, writeDraft, writePlan } from './lib'
import { EXERCISES, isTimed, timeOf } from './exercises'
import { AuthBoundary } from './Auth'
import { Overview } from './Overview'
import { RestTimer, WorkoutEditor, WorkoutStart } from './Workout'
import { History } from './History'
import { Routines } from './Routines'
import { Progress } from './Progress'
import { Bodyweight } from './Bodyweight'
import { Calories } from './Calories'
import { cleanPlan, daily, filled, missing, NEW_PLAN, trainingDays } from './nutrition'
import { ExerciseVideo, Exercises } from './Exercises'
import { Summary } from './Summary'

const NAV = [['overview', 'grid', 'Overview'], ['workout', 'dumbbell', 'Workout'], ['history', 'history', 'History'], ['exercises', 'play', 'Exercises'], ['progress', 'chart', 'Progress'], ['routines', 'book', 'Routines'], ['bodyweight', 'weight', 'Bodyweight'], ['calories', 'flame', 'Calories']]
const pageFromAddress = () => { const id = window.location.hash.slice(1); return NAV.some(([known]) => known === id) ? id : 'overview' }
const REST_KEY = 'torsa.rest'
function savedRest() { try { const seconds = Number(localStorage.getItem(REST_KEY)); return [60, 90, 120].includes(seconds) ? seconds : 0 } catch { return 0 } }
function App() { return <AuthBoundary>{(user, onSignOut) => <TrainingApp key={user.id} user={user} onSignOut={onSignOut} />}</AuthBoundary> }
function TrainingApp({ user, onSignOut }) {
  const [page, showPage] = useState(pageFromAddress)
  const [data, setData] = useState({ sessions: [], routines: [], bodyweights: [] })
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [mode, setMode] = useState('')
  const [draft, setDraft] = useState(null); const [routineDraft, setRoutineDraft] = useState(null)
  const [draftLoaded, setDraftLoaded] = useState(false); const [draftLoading, setDraftLoading] = useState(true)
  const [confirm, setConfirm] = useState(null); const [confirmBusy, setConfirmBusy] = useState(false); const [exportOpen, setExportOpen] = useState(false); const [video, setVideo] = useState(null); const [accountOpen, setAccountOpen] = useState(false)
  const confirmRunning = useRef(false); useEffect(() => { confirmRunning.current = confirmBusy }, [confirmBusy])
  const [finished, setFinished] = useState(null); const [restLength, setRestLength] = useState(savedRest)
  const [librarySearch, setLibrarySearch] = useState('')
  const [plan, setPlan] = useState(null); const planChanged = useRef(false)
  const [storageError, setStorageError] = useState('')
  const [rest, setRest] = useState(null); const [now, setNow] = useState(() => Date.now())
  const refresh = useCallback(async () => {
    setLoading(true); setError('')
    try { const [health, sessions, routines, bodyweights] = await Promise.all([request('health'), request('sessions'), request('routines'), request('bodyweights')]); setMode(health.mode); setData({ sessions, routines, bodyweights }) }
    catch (err) { setError(err.message) } finally { setLoading(false) }
  }, [])
  useEffect(() => { const id = setTimeout(refresh, 0); return () => clearTimeout(id) }, [refresh])
  useEffect(() => { let active = true; readDraft(user).then(value => { if (active) { setDraft(value); setDraftLoaded(true); setDraftLoading(false) } }).catch(() => { if (active) { setStorageError('Your encrypted draft could not be loaded. It has not been overwritten. Keep this page open until you save any new workout.'); setDraftLoading(false) } }); return () => { active = false } }, [user])
  useEffect(() => { if (!draftLoaded) return; let active = true; writeDraft(user, draft).catch(() => { if (active) setStorageError('Browser draft storage is unavailable. Keep this page open until you save your workout.') }); return () => { active = false } }, [draft, draftLoaded, user])
  // The calculator's details. If stored ones can't be read, they stay as they are until something new is entered.
  useEffect(() => { let active = true; readPlan(user).catch(() => null).then((value) => { if (active) setPlan(cleanPlan(value)) }); return () => { active = false } }, [user])
  useEffect(() => { if (!planChanged.current) return; const save = () => { writePlan(user, plan === NEW_PLAN ? null : plan).catch(() => setStorageError('Your calculator details could not be saved in this browser. They last until you close this page.')) }; const id = setTimeout(save, 300); window.addEventListener('pagehide', save); return () => { clearTimeout(id); window.removeEventListener('pagehide', save) } }, [plan, user])
  function changePlan(next) { planChanged.current = true; setPlan(next) }
  useEffect(() => { if (!rest) return; const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id) }, [rest])
  useEffect(() => { if (!notice) return; const id = setTimeout(() => setNotice(''), 7000); return () => clearTimeout(id) }, [notice])
  const personalRecords = useMemo(() => records(data.sessions), [data.sessions])
  // Every page has an address, so the browser's back button and a reload work as people expect.
  const setPage = useCallback((next) => { if (next !== pageFromAddress()) window.history.pushState(null, '', `#${next}`); setLibrarySearch(''); showPage(next) }, [])
  useEffect(() => { const back = () => { showPage(pageFromAddress()); setLibrarySearch(''); if (!confirmRunning.current) setConfirm(null); setVideo(null); setAccountOpen(false); setExportOpen(false); setFinished(null) }; window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back) }, [])
  useEffect(() => { window.scrollTo(0, 0); document.title = `${NAV.find(([id]) => id === page)[2]} | Torsa` }, [page])
  const latestWeight = useMemo(() => [...data.bodyweights].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''))[0], [data.bodyweights])
  const logged = useMemo(() => trainingDays(data.sessions, today()), [data.sessions])
  const target = useMemo(() => { if (!plan) return null; const full = filled(plan, { weight: latestWeight?.weight, training: logged }); return missing(full) ? null : daily(full).calories }, [plan, latestWeight, logged])
  const allExercises = useMemo(() => [...new Set([...EXERCISES, ...data.sessions.flatMap((s) => s.exercises.map((e) => e.name)), ...data.routines.flatMap((r) => r.exercises.map((e) => e.name))])].sort(), [data])
  function replaceDraft(next) {
    const action = () => { setDraft(next); setPage('workout'); setRest(null); setNotice('') }
    if (draft) setConfirm({ title: 'Replace your current draft?', message: 'Your unfinished workout will be replaced. Save it first if you want to keep it.', button: 'Replace draft', action })
    else action()
  }
  function fromRoutine(routine) { replaceDraft({ ...newDraft(), name: routine.name, notes: routine.notes, exercises: routine.exercises.map((e) => ({ ...e, id: uid(), sets: e.sets.map((s) => ({ ...s, id: uid(), completed: false })) })) }) }
  function editSession(session) { replaceDraft({ ...structuredClone(session), editingId: session._id, _id: undefined, startedAt: undefined }) }
  function deleteRecord(type, record, label) {
    const path = type === 'legacy' ? `legacy/${record._id.slice('legacy:'.length)}` : `${type}/${record._id}`
    const message = type === 'legacy'
      ? 'This permanently removes the earlier exercise log from your database, history, progress and future exports. This cannot be undone.'
      : 'This permanently removes this record from your database. This cannot be undone.'
    setConfirm({ title: `Delete ${label}?`, message, button: 'Delete', danger: true, action: async () => { await request(path, { method: 'DELETE' }); setNotice(`${label} deleted.`); await refresh() } })
  }
  async function saveWorkout(value) {
    // After six hours the draft was most likely left open, so the time is unknown and saved as zero.
    const minutes = value.startedAt && Math.max(1, Math.round((Date.now() - value.startedAt) / 60000)); const duration = !value.startedAt ? value.duration : minutes > 360 ? 0 : minutes
    await request(value.editingId ? `sessions/${value.editingId}` : 'sessions', { method: value.editingId ? 'PUT' : 'POST', body: JSON.stringify({ ...value, duration }) })
    setDraft(null); setRest(null); setPage('history')
    if (value.editingId) setNotice('Workout saved.')
    else setFinished({ session: { ...value, duration }, records: new Map(personalRecords.map((record) => [key(record.name), record])) })
    await refresh()
  }
  async function saveRoutine(value) { await request(value.editingId ? `routines/${value.editingId}` : 'routines', { method: value.editingId ? 'PUT' : 'POST', body: JSON.stringify(value) }); setRoutineDraft(null); setNotice('Routine saved.'); await refresh() }
  async function addRoutine(value) { await request('routines', { method: 'POST', body: JSON.stringify(value) }); setNotice(`${value.name} added to your routines.`); await refresh() }
  async function exportData(format) {
    try {
      const exported = await request('export')
      if (format === 'json') download(JSON.stringify(exported, null, 2), `torsa-${today()}.json`)
      else {
        const cell = (value) => { let text = String(value ?? ''); if (typeof value === 'string' && /^[\s]*[=+\-@]/.test(text)) text = `'${text}`; return `"${text.replaceAll('"', '""')}"` }
        const time = (name, reps) => ({ seconds: reps, minutes: reps * 60 })[timeOf(name)] ?? ''
        const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Reps', 'Weight (kg)', 'Completed', 'Source', 'Seconds']]
        for (const s of exported.sessions) for (const e of s.exercises) e.sets.forEach((set, i) => rows.push([s.date, s.name, e.name, i + 1, isTimed(e.name) ? '' : set.reps, set.weight, set.completed, 'Session', time(e.name, set.reps)]))
        for (const w of exported.earlierExerciseLogs) rows.push([new Date(w.date).toISOString().slice(0, 10), w.exercise, w.exercise, `${w.sets} sets`, isTimed(w.exercise || '') ? '' : w.reps, w.weight, true, 'Earlier log', time(w.exercise || '', w.reps)])
        download('\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n'), `torsa-workouts-${today()}.csv`, 'text/csv;charset=utf-8')
      }
      setExportOpen(false); setNotice(format === 'json' ? 'Full data export downloaded.' : 'Workout CSV downloaded. Use JSON to include routines and bodyweight.')
    } catch (err) { setError(err.message) }
  }
  async function signOut() { try { if (draftLoaded) await writeDraft(user, draft); await onSignOut() } catch (err) { setError(err.message) } }
  function addToWorkout(name) {
    setVideo(null)
    if (!draft) { replaceDraft({ ...newDraft(), exercises: [newExercise(name, lastTime(data.sessions, name)?.sets)] }); return }
    // Fill the blank exercise a new workout starts with before adding another.
    const blank = draft.exercises.findIndex((e) => !e.name.trim())
    if (blank < 0 && draft.exercises.length >= 30) { setNotice('A workout can hold 30 exercises.'); return }
    setDraft({ ...draft, exercises: blank < 0 ? [...draft.exercises, newExercise(name, lastTime(data.sessions, name)?.sets)] : draft.exercises.map((e, index) => index === blank ? nameExercise(e, name, lastTime(data.sessions, name)?.sets) : e) })
    setNotice(`${name} added to ${draft.name}.`)
  }
  function chooseRest(seconds) { setRestLength(seconds); try { localStorage.setItem(REST_KEY, String(seconds)) } catch { /* The choice then lasts until the page closes. */ } }
  function startRest(seconds) { const start = Date.now(); setNow(start); setRest({ end: start + seconds * 1000, total: seconds }) }
  const timer = rest && <RestTimer seconds={Math.max(0, Math.ceil((rest.end - now) / 1000))} total={rest.total} onAdd={() => { const start = Date.now(); const from = Math.max(start, rest.end); setNow(start); setRest({ end: from + 30000, total: Math.round((from - start) / 1000) + 30 }) }} onDismiss={() => setRest(null)} />
  const discardDraft = () => setConfirm({ title: 'Discard workout draft?', message: 'Only the unfinished draft will be removed. Your saved workouts are not affected.', button: 'Discard draft', danger: true, action: () => { setDraft(null); setRest(null) } })
  const discardRoutine = () => setConfirm({ title: 'Discard routine changes?', message: 'Unsaved changes to this routine will be lost.', button: 'Discard changes', danger: true, action: () => setRoutineDraft(null) })
  const editing = (page === 'workout' && draft) || (page === 'routines' && routineDraft)
  if (draftLoading) return <main className="splash"><Brand stacked /><p role="status">Unlocking your private draft…</p></main>
  return <div className="app">
    <aside className="rail">
      <Brand onClick={(e) => { e.preventDefault(); setPage('overview') }} />
      <nav aria-label="Main navigation">{NAV.map(([id, icon, label]) => <button key={id} className={`nav-item nav-${id}`} aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}><Icon name={icon} /><span>{label}</span>{id === 'workout' && draft && <i className="draft-dot" role="img" aria-label="Unfinished workout" />}</button>)}</nav>
      <div className="rail-account"><p>{user.name || user.email}</p><button onClick={() => setExportOpen(true)}><Icon name="download" size={17} /> Export your data</button><button onClick={signOut}>Sign out</button></div>
    </aside>
    <header className="phone-bar"><Brand onClick={(e) => { e.preventDefault(); setPage('overview') }} /><button className="icon-button" aria-label="Account, routines, bodyweight and calories" onClick={() => setAccountOpen(true)}><Icon name="user" size={22} /></button></header>
    <main className={`main ${editing ? 'is-editing' : ''}`}>
      <div className="banners">
        {mode === 'test' && <div className="banner">Test mode. These workouts are temporary and are not your saved data.</div>}
        {error && <div className="banner error" role="alert"><span>{error}</span><button className="button quiet small" onClick={refresh} disabled={loading}>{loading ? 'Retrying…' : 'Retry connection'}</button></div>}
        {storageError && <div className="banner error" role="alert">{storageError}</div>}
      </div>
      {loading && !mode && !data.sessions.length && !editing ? <p className="loading" role="status">Loading your training data…</p> : <>
        {page === 'overview' && <Overview sessions={data.sessions} routines={data.routines} bodyweights={data.bodyweights} personalRecords={personalRecords} calories={target} draft={draft} onStart={() => replaceDraft(newDraft())} onStartRoutine={fromRoutine} onResume={() => setPage('workout')} onPage={setPage} onFindMuscle={(muscle) => { setPage('exercises'); setLibrarySearch(muscle) }} />}
        {page === 'workout' && (draft ? <WorkoutEditor value={draft} onChange={setDraft} onSave={saveWorkout} sessions={data.sessions} personalRecords={personalRecords} onVideo={setVideo} timer={timer} rest={restLength} onRest={chooseRest} onRestStart={startRest} onDiscard={discardDraft} /> : <WorkoutStart routines={data.routines} last={data.sessions.find((s) => !s.legacy)} onRepeat={(s) => fromRoutine({ ...s, notes: '' })} onPage={setPage} onStart={() => replaceDraft(newDraft())} onStartRoutine={fromRoutine} />)}
        {page === 'history' && <History sessions={data.sessions} onEdit={editSession} onRepeat={(s) => fromRoutine({ ...s, notes: '' })} onDelete={(s) => deleteRecord('sessions', s, 'workout')} onDeleteLegacy={(s) => deleteRecord('legacy', s, 'earlier exercise log')} onStart={() => replaceDraft(newDraft())} />}
        {page === 'exercises' && <Exercises key={librarySearch} initialSearch={librarySearch} onOpen={setVideo} />}
        {page === 'routines' && (routineDraft ? <WorkoutEditor routine value={routineDraft} onChange={setRoutineDraft} onSave={saveRoutine} sessions={data.sessions} personalRecords={personalRecords} onVideo={setVideo} onDiscard={discardRoutine} /> : <Routines routines={data.routines} onCreate={() => setRoutineDraft({ ...newDraft(), name: 'New routine' })} onStart={fromRoutine} onAdd={addRoutine} onEdit={(r) => setRoutineDraft({ ...structuredClone(r), editingId: r._id })} onDelete={(r) => deleteRecord('routines', r, 'routine')} />)}
        {page === 'progress' && <Progress sessions={data.sessions} personalRecords={personalRecords} onStart={() => replaceDraft(newDraft())} />}
        {page === 'bodyweight' && <Bodyweight entries={data.bodyweights} onSave={async (value, id) => { await request(id ? `bodyweights/${id}` : 'bodyweights', { method: id ? 'PUT' : 'POST', body: JSON.stringify(value) }); setNotice('Bodyweight saved.'); await refresh() }} onDelete={(w) => deleteRecord('bodyweights', w, 'bodyweight entry')} />}
        {page === 'calories' && plan && <Calories plan={plan} onChange={changePlan} latest={latestWeight} logged={logged} onPage={setPage} />}
      </>}
    </main>
    <div className="floating">{notice && <div className="toast" role="status"><Icon name="check" size={18} />{notice}</div>}{timer && !(page === 'workout' && draft) && <div className="floating-timer">{timer}</div>}</div>
    {confirm && <Modal title={confirm.title} onClose={() => { if (!confirmBusy) setConfirm(null) }}><p>{confirm.message}</p><div className="modal-actions"><button className="button quiet" disabled={confirmBusy} onClick={() => setConfirm(null)}>Cancel</button><button className={`button ${confirm.danger ? 'danger' : 'primary'}`} disabled={confirmBusy} onClick={async () => { setConfirmBusy(true); try { await confirm.action(); setConfirm(null) } catch (err) { setError(err.message); setConfirm(null) } finally { setConfirmBusy(false) } }}>{confirmBusy ? 'Working…' : confirm.button}</button></div></Modal>}
    {video && <ExerciseVideo exercise={video} best={personalRecords.find((p) => key(p.name) === key(video.name))} action={page === 'exercises' && <button className="button primary" onClick={() => addToWorkout(video.name)}>{draft ? 'Add to workout' : 'Start a workout with this'}</button>} onClose={() => setVideo(null)} />}
    {finished && <Summary {...finished} onClose={() => setFinished(null)} />}
    {accountOpen && <Modal title={user.name || 'Your account'} onClose={() => setAccountOpen(false)}><p>{user.email}</p><ul className="account-links">{[['routines', 'book', 'Routines'], ['bodyweight', 'weight', 'Bodyweight'], ['calories', 'flame', 'Calories and macros']].map(([id, icon, label]) => <li key={id}><button onClick={() => { setAccountOpen(false); setPage(id) }}><Icon name={icon} />{label}</button></li>)}</ul><div className="modal-actions"><button className="button quiet" onClick={signOut}>Sign out</button><button className="button primary" onClick={() => { setAccountOpen(false); setExportOpen(true) }}><Icon name="download" size={18} /> Export your data</button></div></Modal>}
    {exportOpen && <Modal title="Export your data" onClose={() => setExportOpen(false)}><p>JSON includes saved sessions, routines, bodyweight and unchanged earlier exercise logs. CSV includes workout entries only. Unfinished drafts and the calorie calculator are not exported.</p><div className="modal-actions"><button className="button quiet" onClick={() => exportData('csv')}>Workout CSV</button><button className="button primary" onClick={() => exportData('json')}>Full JSON export</button></div></Modal>}
    <datalist id="exercise-library">{allExercises.map((name) => <option key={name} value={name} />)}</datalist>
  </div>
}
export default App
