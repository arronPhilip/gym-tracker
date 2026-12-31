import { useState } from 'react'
import { Icon } from './components'
import { amount, completedSets, formatDate, formatNumber, isUnloaded, key, lastTime, nameExercise, newBest, newExercise, newSet, renameExercise, setWords, tickSet, volume } from './lib'
import { Load } from './Load'
import { equipment, loadCaption } from './load'
import { findExercise, isTimed, timeOf } from './exercises'
import { ExercisePicker } from './Exercises'

export function RestTimer({ seconds, total, onAdd, onDismiss }) {
  return <div className={`rest ${seconds ? '' : 'is-done'}`}>
    <div className="rest-track" aria-hidden="true"><i style={{ transform: `scaleX(${seconds ? Math.min(1, seconds / total) : 1})` }} /></div>
    <strong role="timer" aria-label="Rest time left">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong>
    <span role="status">{seconds ? 'Rest' : 'Rest is over'}</span>
    <button type="button" className="button small" onClick={onAdd}>Add 30 s</button>
    <button type="button" className="icon-button" aria-label="Dismiss rest timer" onClick={onDismiss}><Icon name="close" /></button>
  </div>
}

export function WorkoutStart({ routines, last, onStart, onStartRoutine, onRepeat, onPage }) {
  return <>
    <div className="page-head"><div><h1>Start a workout</h1><p>Your draft is saved on this device as you go.</p></div></div>
    <div className="platform start-platform"><Load plates={[]} /></div>
    <div className="start-options">
      <button className="button primary large" onClick={onStart}>Start an empty workout</button>
      <section><h2>{last || routines.length > 0 ? 'Or start from something you know' : 'New to this?'}</h2><ul className="rows">{last && <li><div><strong>Repeat {last.name}</strong><small>{formatDate(last.date)}: {last.exercises.map((e) => e.name).join(', ')}</small></div><button className="button quiet small" aria-label={`Repeat ${last.name}`} onClick={() => onRepeat(last)}>Repeat</button></li>}{!routines.length && <li><div><strong>Starter routines</strong><small>Simple templates you can edit</small></div><button className="button quiet small" onClick={() => onPage('routines')}>See routines</button></li>}{routines.map((r) => <li key={r._id}><div><strong>{r.name}</strong><small>{r.exercises.map((e) => e.name).join(', ')}</small></div><button className="button quiet small" aria-label={`Start ${r.name}`} onClick={() => onStartRoutine(r)}>Start</button></li>)}</ul></section>
    </div>
  </>
}

/** "3 × 8 at 75 kg" when every set was the same, otherwise each set in turn. */
function describeSets(name, sets) {
  const [first] = sets
  if (sets.length > 1 && sets.every((set) => set.weight === first.weight && set.reps === first.reps)) return `${sets.length} × ${amount(name, first.reps)}${first.weight > 0 ? ` at ${formatNumber(first.weight)} kg` : ''}`
  const shown = sets.slice(0, 5).map((set) => set.weight > 0 ? `${formatNumber(set.weight)} kg × ${amount(name, set.reps)}` : isTimed(name) ? amount(name, set.reps) : `${set.reps} reps`).join(', ')
  return sets.length > 5 ? `${shown} and ${sets.length - 5} more` : shown
}
const parse = (text) => text === '' ? '' : Number(text)

export function Field({ label, visible, value, step, big, onChange, ...limits }) {
  const move = (by) => onChange(Math.min(limits.max, Math.max(limits.min, Math.round(((Number(value) || 0) + by) * 100) / 100)))
  return <div className="field">
    {big && <button type="button" className="step" aria-label={`Lower ${label} by ${step}`} disabled={Number(value) <= limits.min} onClick={() => move(-step)}><Icon name="minus" /></button>}
    <div><input aria-label={label} required type="number" inputMode={limits.inputStep === 1 ? 'numeric' : 'decimal'} min={limits.min} max={limits.max} step={limits.inputStep === 1 ? 1 : 'any'} value={value} onFocus={(e) => e.target.select()} onChange={(e) => onChange(parse(e.target.value))} /><span aria-hidden="true">{visible}</span></div>
    {big && <button type="button" className="step" aria-label={`Raise ${label} by ${step}`} disabled={Number(value) >= limits.max} onClick={() => move(step)}><Icon name="plus" /></button>}
  </div>
}

export function WorkoutEditor({ value, onChange, onSave, routine = false, sessions = [], personalRecords, timer, rest = 0, onRest, onRestStart, onVideo, onDiscard }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [activeId, setActiveId] = useState(null)
  // The exercise the library is choosing for: an id to rename, 'new' to add one, or null when closed.
  const [picking, setPicking] = useState(null)
  const update = (patch) => onChange({ ...value, ...patch })
  const updateExercise = (id, patch) => update({ exercises: value.exercises.map((e) => e.id === id ? { ...e, ...patch } : e) })
  const updateSet = (exercise, id, patch) => updateExercise(exercise.id, { sets: exercise.sets.map((s) => s.id === id ? { ...s, ...patch } : s) })
  const total = value.exercises.reduce((sum, e) => sum + e.sets.length, 0); const done = completedSets(value).length
  // The next set to lift: stay on the exercise last worked on, then move to the first one with sets left.
  const open = (exercise) => exercise?.sets.find((set) => !set.completed)
  const current = routine || value.editingId ? null : open(value.exercises.find((e) => e.id === activeId)) || open(value.exercises.find(open))
  function pick(name) {
    update({ exercises: picking === 'new' ? [...value.exercises, newExercise(name, lastTime(sessions, name)?.sets)] : value.exercises.map((e) => e.id === picking ? nameExercise(e, name, lastTime(sessions, name)?.sets) : e) })
    setPicking(null)
  }
  // Enter in a field would save the whole workout. It only finishes that field.
  function keepEditing(event) { if (event.key === 'Enter' && event.target.matches('input:not([type=checkbox])')) { event.preventDefault(); event.target.blur() } }
  function moveUp(index) { const exercises = [...value.exercises]; exercises.splice(index - 1, 2, exercises[index], exercises[index - 1]); update({ exercises }) }
  function complete(exercise, set, completed) {
    setActiveId(exercise.id); updateExercise(exercise.id, { sets: tickSet(exercise.sets, set.id, completed) })
    if (completed && rest && !value.editingId && done + 1 < total) onRestStart(rest)
  }
  async function submit(event) {
    event.preventDefault(); setError('')
    if (!routine && !done) { setError('Tick at least one completed set before saving.'); return }
    setBusy(true); try { await onSave(value) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <><form className="editor" onSubmit={submit} onKeyDown={keepEditing}>
    <div className="editor-head">
      <label className="title-field"><span>{routine ? 'Routine name' : 'Workout name'}</span><input required maxLength={100} value={value.name} onChange={(e) => update({ name: e.target.value })} placeholder="e.g. Upper body A" /></label>
      {!routine && <label>Date<input required type="date" min="1900-01-01" max="2100-12-31" value={value.date} onChange={(e) => update({ date: e.target.value })} /></label>}
      <button type="button" className="button quiet" onClick={onDiscard}>{routine ? 'Cancel' : value.editingId ? 'Discard changes' : 'Discard draft'}</button>
    </div>
    <p className="editor-note">{routine ? 'Set your target weights and reps. You can adjust them when you train.' : 'Only completed sets count towards your progress. This draft is saved on this device.'}</p>

    {value.exercises.map((exercise, index) => {
      const best = personalRecords.find((p) => key(p.name) === key(exercise.name)); const known = findExercise(exercise.name), unit = timeOf(exercise.name) || 'reps'; const isCurrent = exercise.sets.includes(current)
      const last = exercise.name && lastTime(sessions, exercise.name, value.editingId); const beaten = !routine && !value.editingId && newBest(exercise.sets, best)
      const same = last && last.sets.length === exercise.sets.length && last.sets.every((set, at) => set.weight === exercise.sets[at].weight && set.reps === exercise.sets[at].reps)
      return <section className={`exercise ${isCurrent ? 'is-current' : ''}`} key={exercise.id} aria-label={exercise.name || `Exercise ${index + 1}`}>
        <div className="exercise-head">
          <label><span className="sr-only">Exercise {index + 1} name</span><input required maxLength={100} list="exercise-library" placeholder="Choose or type an exercise" value={exercise.name} onChange={(e) => updateExercise(exercise.id, renameExercise(exercise, e.target.value))} /></label>
          {index > 0 && <button type="button" className="icon-button" aria-label={`Move exercise ${index + 1} up`} onClick={() => moveUp(index)}><Icon name="chevron" className="is-up" /></button>}
          <button type="button" className="icon-button" aria-label={`Remove exercise ${index + 1}`} disabled={value.exercises.length === 1} onClick={() => update({ exercises: value.exercises.filter((e) => e.id !== exercise.id) })}><Icon name="trash" /></button>
        </div>
        {(best || known || !exercise.name) && <div className="exercise-info">
          {beaten ? <p className="is-record" role="status"><Icon name="trophy" size={18} />New best set: {setWords(exercise.name, beaten)}</p> : best && <p>Best set: {setWords(exercise.name, best)}</p>}
          {last && <p>Last time, {formatDate(last.date).replace(/ \d{4}$/, '')}: {describeSets(exercise.name, last.sets)}</p>}
          {last && !same && !exercise.sets.some((set) => set.completed) && <button type="button" className="link" aria-label={`Use last time’s sets for exercise ${index + 1}`} onClick={() => updateExercise(exercise.id, { sets: last.sets.map(newSet) })}>Use these sets</button>}
          {known && <button type="button" className="link" aria-label={`Watch ${known.name} demo`} onClick={() => onVideo(known)}><Icon name="play" size={16} /> Watch demo</button>}
          {!exercise.name && <button type="button" className="link" onClick={() => setPicking(exercise.id)}>Choose from the library</button>}
        </div>}
        <div className="sets">{exercise.sets.map((set, setIndex) => {
          const big = set === current; const bare = isUnloaded(exercise.name) && !(set.weight > 0); const label = `Exercise ${index + 1} set ${setIndex + 1}`; const caption = big && loadCaption(exercise.name, set.weight)
          return <div className={`set ${big ? 'is-next' : ''} ${set.completed && !routine ? 'is-done' : ''} ${routine ? 'is-target' : ''} ${bare ? 'is-bare' : ''}`} key={set.id}>
            <span className="set-number">{big && 'Set '}{setIndex + 1}{big && <small> of {exercise.sets.length}</small>}</span>
            {big && equipment(exercise.name, set.weight) !== 'none' && <div className="set-load"><Load name={exercise.name} weight={Number(set.weight) || 0} labels />{caption && <p>{caption}</p>}</div>}
            {!bare && <Field label={`${label} weight`} visible="kg" value={set.weight} step={2.5} inputStep={0.25} min={0} max={2000} big={big} onChange={(weight) => updateSet(exercise, set.id, { weight })} />}
            <Field label={`${label} ${unit}`} visible={unit} value={set.reps} step={unit === 'seconds' ? 5 : 1} inputStep={1} min={1} max={1000} big={big} onChange={(reps) => updateSet(exercise, set.id, { reps })} />
            {!routine && <label className="set-check"><input type="checkbox" aria-label={`Complete exercise ${index + 1} set ${setIndex + 1}`} checked={set.completed} onChange={(e) => complete(exercise, set, e.target.checked)} /><span><Icon name="check" />{big && 'Complete set'}</span></label>}
            <button type="button" className="icon-button set-remove" disabled={exercise.sets.length === 1} aria-label={`Remove exercise ${index + 1} set ${setIndex + 1}`} onClick={() => updateExercise(exercise.id, { sets: exercise.sets.filter((s) => s.id !== set.id) })}><Icon name="close" size={18} /></button>
          </div>
        })}</div>
        <button type="button" className="link add-set" disabled={exercise.sets.length >= 30} onClick={() => updateExercise(exercise.id, { sets: [...exercise.sets, newSet(exercise.sets.at(-1))] })}><Icon name="plus" size={18} /> Add set</button>
      </section>
    })}
    <button type="button" className="button quiet add-exercise" disabled={value.exercises.length >= 30} onClick={() => setPicking('new')}><Icon name="plus" /> Add exercise</button>
    <div className="editor-notes"><label>Notes (optional)<textarea rows={3} maxLength={2000} placeholder="Anything to remember next time?" value={value.notes} onChange={(e) => update({ notes: e.target.value })} /></label>{!routine && value.editingId && <label>Duration (minutes)<input type="number" min="0" max="2880" value={value.duration} onChange={(e) => update({ duration: Number(e.target.value) })} /></label>}</div>
    {error && <div className="banner error" role="alert">{error}</div>}
    <div className={`dock ${!routine && !done ? 'is-fresh' : ''}`}>
      {timer}
      <div className="dock-row">
        <p>{routine ? <><strong>{total} sets</strong><span>{value.exercises.length} {value.exercises.length === 1 ? 'exercise' : 'exercises'}</span></> : <><strong>{done} of {total} sets</strong><span>{formatNumber(volume(value))} kg volume</span></>}</p>
        {!routine && !timer && !value.editingId && <div className="rest-start" role="group" aria-label="Rest timer after each set"><span>Rest after each set</span>{[0, 60, 90, 120].map((seconds) => <button type="button" key={seconds} aria-pressed={rest === seconds} aria-label={seconds ? `Rest ${seconds} seconds` : 'No rest timer'} onClick={() => { onRest(seconds); if (seconds && done > 0) onRestStart(seconds) }}>{seconds ? `${seconds} s` : 'Off'}</button>)}</div>}
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : routine ? 'Save routine' : 'Save workout'}</button>
      </div>
    </div>
  </form>
    {picking && <ExercisePicker onPick={pick} onVideo={onVideo} onClose={() => setPicking(null)} />}</>
}
