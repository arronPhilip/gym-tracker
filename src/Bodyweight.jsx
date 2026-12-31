import { useRef, useState } from 'react'
import { Chart, Choice, Icon } from './components'
import { formatDate, formatNumber, today } from './lib'
import { describeChange, inPeriod, PERIODS } from './progress'
import './insight.css'

const FEW_ENTRIES = 12

export function Bodyweight({ entries, onSave, onDelete }) {
  const [weight, setWeight] = useState(''); const [date, setDate] = useState(today()); const [editing, setEditing] = useState(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [months, setMonths] = useState(0); const [all, setAll] = useState(false)
  const field = useRef(null)
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || ''))
  const points = [...new Map(sorted.map((entry) => [entry.date, { date: entry.date, value: entry.weight }])).values()]
  const shown = inPeriod(points, months); const change = describeChange(shown); const newest = [...sorted].reverse()
  function reset() { setWeight(''); setDate(today()); setEditing(null); setError('') }
  function edit(entry) { setEditing(entry._id); setDate(entry.date); setWeight(entry.weight); field.current.focus() }
  async function submit(event) { event.preventDefault(); setBusy(true); setError(''); try { await onSave({ date, weight: Number(weight) }, editing); reset() } catch (err) { setError(err.message) } finally { setBusy(false) } }
  return <>
    <div className="page-head"><div><h1>Bodyweight</h1>{points.length > 0 && <p>{formatNumber(points.at(-1).value)} kg on {formatDate(points.at(-1).date)}</p>}</div></div>
    <div className={`split wide-left ${points.length ? '' : 'is-first'}`}>
      <section>{points.length > 0 && <div className="chart-head"><p role="status">{change || (shown.length ? 'One entry, so there is no change to show yet.' : '')}</p><Choice label="Period" options={PERIODS} value={months} onChange={setMonths} /></div>}<Chart key={months} points={shown} label="Bodyweight" height={320} dated empty={points.length ? `No entries in this period. The latest is from ${formatDate(points.at(-1).date)}.` : 'Save your first entry to start this chart.'} /><p className="hint">When several entries share a date, the chart uses the newest one. All entries stay in your list.</p></section>
      <form className="weigh-in" onSubmit={submit}>
        <h2>{editing ? 'Edit entry' : 'Add an entry'}</h2>
        <label className="weigh-in-value"><span>Weight (kg)</span><input ref={field} type="number" inputMode="decimal" required min="1" max="600" step="0.1" placeholder="e.g. 75.5" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
        <label>Date<input type="date" required min="1900-01-01" max="2100-12-31" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="button primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Update entry' : 'Save bodyweight'}</button>
        {editing && <button type="button" className="button quiet" onClick={reset}>Cancel edit</button>}
      </form>
    </div>
    {entries.length > 0 && <section className="entries"><h2>Entries</h2><ul className="rows">{(all ? newest : newest.slice(0, FEW_ENTRIES)).map((entry) => <li key={entry._id}><span>{formatDate(entry.date)}</span><b>{formatNumber(entry.weight)} kg</b><div><button className="icon-button" aria-label={`Edit bodyweight ${entry.weight} kg on ${entry.date}`} onClick={() => edit(entry)}><Icon name="edit" size={18} /></button><button className="icon-button" aria-label={`Delete bodyweight ${entry.weight} kg on ${entry.date}`} onClick={() => onDelete(entry)}><Icon name="trash" size={18} /></button></div></li>)}</ul>{newest.length > FEW_ENTRIES && <button className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer entries' : `Show all ${newest.length} entries`}</button>}</section>}
  </>
}
