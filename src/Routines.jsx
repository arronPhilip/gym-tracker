import { useState } from 'react'
import { Empty, Icon } from './components'
import { amount, formatNumber, key, listWords } from './lib'
import { Load } from './Load'
import { PLACES, STARTERS } from './starters'
import { mainMuscles } from './works'
import './insight.css'

function target({ name, sets }) {
  const weights = new Set(sets.map((set) => set.weight)); const reps = new Set(sets.map((set) => set.reps))
  const count = reps.size === 1 ? `${sets.length} × ${amount(name, sets[0].reps)}` : `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`
  return weights.size === 1 && sets[0].weight > 0 ? `${count} at ${formatNumber(sets[0].weight)} kg` : count
}
function Works({ exercises }) { const muscles = mainMuscles(exercises, 5); return muscles.length > 0 && <p className="works">Main muscles: {listWords(muscles)}</p> }

function Starters({ routines, onAdd, onStart }) {
  const [place, setPlace] = useState(PLACES[0]); const [busy, setBusy] = useState(''); const [error, setError] = useState(null)
  async function add(starter) { setBusy(starter.name); setError(null); try { await onAdd({ name: starter.name, notes: starter.notes, exercises: starter.exercises }) } catch (err) { setError({ name: starter.name, message: err.message }) } finally { setBusy('') } }
  return <section className="starters" id="starter-routines" aria-label="Starter routines">
    <h2>Starter routines</h2>
    <p>Simple, common templates with sets and reps. They are not coaching, and every weight is 0 kg until you fill in your own.</p>
    <div className="lift-tabs" role="group" aria-label="Where you train">{PLACES.map((name) => <button type="button" key={name} aria-pressed={place === name} onClick={() => setPlace(name)}>{name}</button>)}</div>
    <ul>{STARTERS.filter((starter) => starter.place === place).map((starter) => { const added = routines.some((routine) => key(routine.name) === key(starter.name)); return <li key={starter.name}>
      <div className="starter-text">
        <h3>{starter.name}</h3><p>{starter.about}</p>
        <div className="actions">
          <button className="button quiet small" aria-label={added ? `${starter.name} is in your routines` : `Add ${starter.name} to my routines`} disabled={added || busy !== ''} onClick={() => add(starter)}>{added ? <><Icon name="check" size={17} /> In your routines</> : busy === starter.name ? 'Adding…' : 'Add to my routines'}</button>
          <button className="button quiet small" aria-label={`Start ${starter.name}`} onClick={() => onStart(starter)}>Start</button>
        </div>
        {error?.name === starter.name && <p className="error-text" role="alert">{error.message}</p>}
      </div>
      <div><ol>{starter.exercises.map((exercise) => <li key={exercise.id}><span>{exercise.name}</span><b>{target(exercise)}</b></li>)}</ol><Works exercises={starter.exercises} /></div>
    </li> })}</ul>
  </section>
}

export function Routines({ routines, onCreate, onStart, onAdd, onEdit, onDelete }) {
  const [browsing, setBrowsing] = useState(false); const open = browsing || !routines.length
  return <>
    <div className="page-head"><div><h1>Routines</h1><p>Workouts you repeat, with target weights and reps.</p></div><button className="button primary" onClick={onCreate}><Icon name="plus" /> Create routine</button></div>
    {!routines.length && <div className="routines-empty"><Empty title="No routines yet">Create one with your usual exercises, or begin with a starter routine. Starting a routine fills in the weights and reps for you.</Empty></div>}
    <div className="routines">{routines.map((r) => <article key={r._id}>
      <div className="routine-head"><div><h2>{r.name}</h2><Works exercises={r.exercises} /></div><button className="button primary" onClick={() => onStart(r)}>Start routine</button></div>
      <ul>{r.exercises.map((e) => { const heaviest = Math.max(...e.sets.map((s) => s.weight)); return <li key={e.id}><Load end name={e.name} weight={heaviest} /><strong>{e.name}</strong><span>{target(e)}</span></li> })}</ul>
      <div className="actions"><button className="button quiet small" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)}><Icon name="edit" size={17} /> Edit</button><button className="button remove small" aria-label={`Delete ${r.name}`} onClick={() => onDelete(r)}><Icon name="trash" size={17} /> Delete</button></div>
    </article>)}</div>
    {routines.length > 0 && <button className="link browse" aria-expanded={open} aria-controls="starter-routines" onClick={() => setBrowsing(!browsing)}>{open ? 'Hide starter routines' : 'Browse starter routines'}</button>}
    {open && <Starters routines={routines} onAdd={async (starter) => { await onAdd(starter); setBrowsing(true) }} onStart={onStart} />}
  </>
}
