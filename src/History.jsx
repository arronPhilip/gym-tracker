import { useEffect, useMemo, useRef, useState } from 'react'
import { Empty, Icon } from './components'
import { completedSets, formatNumber, listWords, setCount, setWords, volume } from './lib'
import { Calendar } from './Calendar'
import { recordSets } from './progress'
import { nameMatches } from './search'
import { mainMuscles } from './works'
import './insight.css'

const part = (date, options) => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', options)
const month = (date) => part(date, { month: 'long', year: 'numeric' })
const fullDay = (date) => part(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export function History({ sessions, onEdit, onRepeat, onDelete, onDeleteLegacy, onStart }) {
  const [search, setSearch] = useState(''); const [expanded, setExpanded] = useState(null); const [chosen, setChosen] = useState(null)
  const results = useRef(null)
  const records = useMemo(() => recordSets(sessions), [sessions])
  const ofDay = sessions.filter((session) => session.date === chosen); const day = ofDay.length ? chosen : null
  const filtered = day ? ofDay : sessions.filter((session) => session.date.includes(search.trim()) || [session.name, ...session.exercises.map((exercise) => exercise.name)].some((name) => nameMatches(name, search)))
  const groups = day ? [[fullDay(day), ofDay]] : [...Map.groupBy(filtered, (session) => month(session.date))]
  const logged = sessions.filter((session) => !session.legacy).length; const earlier = sessions.length - logged
  function chooseDay(date) { const next = date === day ? null : date; setChosen(next); setSearch(''); setExpanded(next && sessions.find((session) => session.date === next)._id) }
  // Bring the chosen day into view. A phone has no room for the calendar and the workout together.
  useEffect(() => { if (chosen) results.current?.scrollIntoView({ block: window.matchMedia('(max-width: 900px)').matches ? 'start' : 'nearest' }) }, [chosen])
  return <>
    <div className="page-head"><div><h1>History</h1><p>{logged} {logged === 1 ? 'session' : 'sessions'}{earlier > 0 && `, ${earlier} earlier exercise ${earlier === 1 ? 'log' : 'logs'}`}</p></div><button className="button primary" onClick={onStart}>Start a workout</button></div>
    {sessions.length > 0 && <Calendar sessions={sessions} chosen={day} onChoose={chooseDay} />}
    {sessions.length > 0 && <label className="search"><Icon name="search" /><input type="search" aria-label="Search workout history" placeholder="Search workouts, exercises or dates" value={search} onChange={(event) => { setSearch(event.target.value); setChosen(null) }} /></label>}
    {!filtered.length && <Empty title={search ? 'No matching workouts' : 'No workouts yet'}>{search ? 'Try another exercise, workout name or date.' : 'Workouts you save are listed here by month.'}</Empty>}
    {groups.map(([name, items]) => <section className="month" key={name} ref={day ? results : undefined}>
      {day ? <div className="day-head"><h2>{name}</h2><button className="link" onClick={() => chooseDay(day)}>Show all workouts</button></div> : <h2>{name}</h2>}
      <ul>{items.map((session) => { const isOpen = expanded === session._id; const sets = completedSets(session).length, lifted = volume(session); const worked = isOpen ? mainMuscles(session.exercises, 4, (set) => set.completed) : []; return <li key={session._id} className={isOpen ? 'is-open' : ''}>
        <button className="session" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : session._id)}>
          <span className="session-date"><strong>{part(session.date, { day: 'numeric' })}</strong>{part(session.date, { weekday: 'short' })}</span>
          <span className="session-name"><strong>{session.name}</strong><span>{session.legacy ? 'Earlier log' : session.exercises.map((exercise) => exercise.name).join(', ')}</span></span>
          <span className="session-numbers">{lifted > 0 ? <strong>{formatNumber(lifted)} kg</strong> : <strong>{setCount(sets)}</strong>}<span>{[lifted > 0 && setCount(sets), session.duration > 0 && `${session.duration} min`].filter(Boolean).join(', ')}</span></span>
          <Icon name="chevron" />
        </button>
        {isOpen && <div className="session-details">
          {worked.length > 0 && <p className="worked">Main muscles: {listWords(worked)}</p>}
          {session.exercises.map((exercise) => <div key={exercise.id}><h3>{exercise.name}</h3><ol>{exercise.sets.map((set) => <li key={set.id} className={set.completed ? records.has(set) ? 'is-record' : '' : 'is-missed'}>{setWords(exercise.name, set)}{!set.completed && <small>Not completed</small>}{records.has(set) && <small>Personal record</small>}</li>)}</ol></div>)}
          {session.notes && <p>{session.notes}</p>}
          <div className="actions">{!session.legacy && <><button className="button quiet small" onClick={() => onRepeat(session)}><Icon name="turn" size={17} /> Repeat workout</button><button className="button quiet small" onClick={() => onEdit(session)}><Icon name="edit" size={17} /> Edit workout</button></>}<button className="button remove small" onClick={() => session.legacy ? onDeleteLegacy(session) : onDelete(session)}><Icon name="trash" size={17} /> {session.legacy ? 'Delete earlier log' : 'Delete workout'}</button></div>
        </div>}
      </li> })}</ul>
    </section>)}
  </>
}
