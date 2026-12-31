import { useMemo, useState } from 'react'
import { Chart, Icon } from './components'
import { timeOf } from './exercises'
import { amount, completedSets, formatDate, formatLoad, formatNumber, isUnloaded, key, localDate, setCount, today, volume } from './lib'
import { BodyMap } from './BodyMap'
import { Load } from './Load'
import { loadCaption } from './load'
import { exerciseDays, metricPoints, METRICS, metricsFor } from './progress'

const WEEKS = 12
/** Session counts for the last twelve Monday-to-Sunday weeks, oldest first. */
function weeklySessions(sessions) {
  const monday = new Date(`${today()}T12:00:00`); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return Array.from({ length: WEEKS }, (_, index) => {
    const from = new Date(monday); from.setDate(from.getDate() - (WEEKS - 1 - index) * 7); const to = new Date(from); to.setDate(to.getDate() + 6)
    const start = localDate(from), end = localDate(to)
    return { start, count: sessions.filter((s) => s.date >= start && s.date <= end && s.date <= today()).length }
  })
}
/** The lifts trained on the most days, so the overview follows what the person actually does. */
function mainLifts(sessions, personalRecords) {
  const days = new Map()
  for (const session of sessions) for (const exercise of session.exercises) if (exercise.sets.some((set) => set.completed)) days.set(key(exercise.name), (days.get(key(exercise.name)) || 0) + 1)
  return [...personalRecords].sort((a, b) => (b.weight > 0) - (a.weight > 0) || days.get(key(b.name)) - days.get(key(a.name)) || b.weight - a.weight).slice(0, 5)
}

export function Overview({ sessions, routines, bodyweights, personalRecords, calories, draft, onStart, onStartRoutine, onResume, onPage, onFindMuscle }) {
  const [selection, setSelection] = useState('')
  const logged = sessions.filter((s) => !s.legacy)
  const weeks = weeklySessions(logged); const tallest = Math.max(4, ...weeks.map((week) => week.count))
  const lifts = useMemo(() => mainLifts(sessions, personalRecords), [sessions, personalRecords])
  const lift = lifts.find((item) => item.name === selection) || lifts[0]
  const latestWeight = [...bodyweights].sort((a, b) => b.date.localeCompare(a.date))[0]
  const caption = lift && loadCaption(lift.name, lift.weight)
  const days = lift ? exerciseDays(sessions, lift.name) : []; const measure = metricsFor(days, timeOf(lift?.name))[0], metric = METRICS[measure]
  const start = <div className="hero-action"><button className="button primary large" onClick={draft ? onResume : onStart}>{draft ? 'Resume workout' : 'Start a workout'}</button>{draft && <small>{draft.name} is unfinished</small>}</div>

  return <>
    <BodyMap sessions={sessions} onFind={onFindMuscle} action={start} />

    {lift && <section className="hero" aria-label="Best lift">
      <div className="hero-head"><h2>{lift.name}<span>{isUnloaded(lift.name) && !lift.weight ? amount(lift.name, lift.reps) : <>{formatLoad(lift.weight)} <small>× {amount(lift.name, lift.reps)}</small></>}</span></h2><p>Best set, {formatDate(lift.date)}{caption && <span>{caption}</span>}</p></div>
      <div className="platform"><Load key={lift.name} name={lift.name} weight={lift.weight} labels /></div>
      {lifts.length > 1 && <div className="hero-foot"><div className="lift-tabs" role="group" aria-label="Choose a lift">{lifts.map((item) => <button key={item.name} aria-pressed={item === lift} onClick={() => setSelection(item.name)}>{item.name}</button>)}</div></div>}
    </section>}

    {sessions.length > 0 && <div className="split wide-left">
      <section><div className="section-head"><h2>{lift?.name || 'Strength'} over time</h2><button className="link" onClick={() => onPage('progress')}>See all lifts</button></div><Chart points={metricPoints(days, measure)} format={metric.format} whole={metric.whole} label={`${lift?.name}, ${metric.title.toLowerCase()}`} /><p className="hint">{metric.title}</p></section>
      <section><div className="section-head"><h2>{weeks.at(-1).count} {weeks.at(-1).count === 1 ? 'session' : 'sessions'} this week</h2></div>
        <div className="weeks" role="img" aria-label={`Sessions per week: ${weeks.map((week) => `week of ${formatDate(week.start)}, ${week.count}`).join('; ')}`}>{weeks.map((week) => <div key={week.start} title={`Week of ${formatDate(week.start)}: ${week.count}`}>{Array.from({ length: Math.min(week.count, 7) }, (_, index) => <i key={index} style={{ height: `${Math.min(18, 100 / Math.min(tallest, 7) - 2)}%` }} />)}</div>)}</div>
        <div className="weeks-axis"><span>{formatDate(weeks[0].start).replace(/ \d{4}$/, '')}</span><span>This week</span></div><p className="hint">One plate for each session</p></section>
    </div>}

    <div className="split">
      <section><div className="section-head"><h2>Start a routine</h2><button className="link" onClick={() => onPage('routines')}>Manage routines</button></div>
        {routines.length ? <ul className="rows">{routines.slice(0, 5).map((r) => <li key={r._id}><div><strong>{r.name}</strong><small>{r.exercises.map((e) => e.name).join(', ')}</small></div><button className="button quiet small" aria-label={`Start ${r.name}`} onClick={() => onStartRoutine(r)}>Start</button></li>)}</ul> : <p className="quiet-text">Pick a starter routine or save your own, then start it from here.</p>}
      </section>
      <section><div className="section-head"><h2>Recent workouts</h2><button className="link" onClick={() => onPage('history')}>See history</button></div>
        {sessions.length ? <ul className="rows">{sessions.slice(0, 5).map((s) => <li key={s._id}><div><strong>{s.name}</strong><small>{formatDate(s.date)}{s.legacy ? ', earlier log' : ''}</small></div><b>{volume(s) > 0 ? `${formatNumber(volume(s))} kg` : setCount(completedSets(s).length)}</b></li>)}</ul> : <p className="quiet-text">Your saved workouts appear here.</p>}
      </section>
    </div>

    <dl className="totals">
      <div><dt>Sessions logged</dt><dd>{logged.length}</dd></div>
      <div><dt>Total volume</dt><dd>{formatNumber(sessions.reduce((sum, s) => sum + volume(s), 0))} kg</dd></div>
      <div><dt>Exercises tracked</dt><dd>{personalRecords.length}</dd></div>
      <div><dt>Bodyweight</dt><dd><button className="link" onClick={() => onPage('bodyweight')}>{latestWeight ? `${formatNumber(latestWeight.weight)} kg` : <><Icon name="plus" size={18} /> Add</>}</button></dd></div>
      <div><dt>Daily calories</dt><dd><button className="link" onClick={() => onPage('calories')}>{calories ? `${formatNumber(calories)} kcal` : 'Work it out'}</button></dd></div>
    </dl>
  </>
}
