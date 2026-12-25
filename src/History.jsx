import { useState } from 'react'
import { Empty, Icon } from './components'
import { completedSets, formatLoad, formatNumber, volume } from './lib'

const part = (date, options) => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', options)
const month = (date) => part(date, { month: 'long', year: 'numeric' })

export function History({ sessions, onEdit, onDelete, onDeleteLegacy, onStart }) {
  const [search, setSearch] = useState(''); const [expanded, setExpanded] = useState(null)
  const filtered = sessions.filter((session) => `${session.name} ${session.date} ${session.exercises.map((exercise) => exercise.name).join(' ')}`.toLowerCase().includes(search.toLowerCase()))
  const months = [...Map.groupBy(filtered, (session) => month(session.date))]
  const logged = sessions.filter((session) => !session.legacy).length; const earlier = sessions.length - logged
  return <>
    <div className="page-head"><div><h1>History</h1><p>{logged} {logged === 1 ? 'session' : 'sessions'}{earlier > 0 && `, ${earlier} earlier exercise ${earlier === 1 ? 'log' : 'logs'}`}</p></div><button className="button primary" onClick={onStart}>Start a workout</button></div>
    {sessions.length > 0 && <label className="search"><Icon name="search" /><input type="search" aria-label="Search workout history" placeholder="Search workouts, exercises or dates" value={search} onChange={(event) => setSearch(event.target.value)} /></label>}
    {!filtered.length && <Empty title={search ? 'No matching workouts' : 'No workouts yet'}>{search ? 'Try another exercise, workout name or date.' : 'Workouts you save are listed here by month.'}</Empty>}
    {months.map(([name, items]) => <section className="month" key={name}>
      <h2>{name}</h2>
      <ul>{items.map((session) => { const isOpen = expanded === session._id; const sets = completedSets(session).length; return <li key={session._id} className={isOpen ? 'is-open' : ''}>
        <button className="session" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : session._id)}>
          <span className="session-date"><strong>{part(session.date, { day: 'numeric' })}</strong>{part(session.date, { weekday: 'short' })}</span>
          <span className="session-name"><strong>{session.name}</strong><span>{session.legacy ? 'Earlier log' : session.exercises.map((exercise) => exercise.name).join(', ')}</span></span>
          <span className="session-numbers"><strong>{formatNumber(volume(session))} kg</strong><span>{sets} {sets === 1 ? 'set' : 'sets'}{session.duration > 0 && `, ${session.duration} min`}</span></span>
          <Icon name="chevron" />
        </button>
        {isOpen && <div className="session-details">
          {session.exercises.map((exercise) => <div key={exercise.id}><h3>{exercise.name}</h3><ol>{exercise.sets.map((set) => <li key={set.id} className={set.completed ? '' : 'is-missed'}>{formatLoad(set.weight)} × {set.reps}{!set.completed && <small>Not completed</small>}</li>)}</ol></div>)}
          {session.notes && <p>{session.notes}</p>}
          <div className="actions">{!session.legacy && <button className="button quiet small" onClick={() => onEdit(session)}><Icon name="edit" size={17} /> Edit workout</button>}<button className="button remove small" onClick={() => session.legacy ? onDeleteLegacy(session) : onDelete(session)}><Icon name="trash" size={17} /> {session.legacy ? 'Delete earlier log' : 'Delete workout'}</button></div>
        </div>}
      </li> })}</ul>
    </section>)}
  </>
}
