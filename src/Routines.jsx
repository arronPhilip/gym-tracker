import { Empty, Icon } from './components'
import { formatNumber } from './lib'
import { Load } from './Load'

function target({ sets }) {
  const weights = new Set(sets.map((set) => set.weight)); const reps = new Set(sets.map((set) => set.reps))
  const count = reps.size === 1 ? `${sets.length} × ${sets[0].reps}` : `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`
  return weights.size === 1 && sets[0].weight > 0 ? `${count} at ${formatNumber(sets[0].weight)} kg` : count
}

export function Routines({ routines, onCreate, onStart, onEdit, onDelete }) {
  return <>
    <div className="page-head"><div><h1>Routines</h1><p>Workouts you repeat, with target weights and reps.</p></div><button className="button primary" onClick={onCreate}><Icon name="plus" /> Create routine</button></div>
    {!routines.length && <Empty title="No routines yet">Create one with your usual exercises. Starting it fills in the weights and reps for you.</Empty>}
    <div className="routines">{routines.map((r) => <article key={r._id}>
      <div className="routine-head"><h2>{r.name}</h2><button className="button primary" onClick={() => onStart(r)}>Start routine</button></div>
      <ul>{r.exercises.map((e) => { const heaviest = Math.max(...e.sets.map((s) => s.weight)); return <li key={e.id}><Load end name={e.name} weight={heaviest} /><strong>{e.name}</strong><span>{target(e)}</span></li> })}</ul>
      <div className="actions"><button className="button quiet small" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)}><Icon name="edit" size={17} /> Edit</button><button className="button remove small" aria-label={`Delete ${r.name}`} onClick={() => onDelete(r)}><Icon name="trash" size={17} /> Delete</button></div>
    </article>)}</div>
  </>
}
