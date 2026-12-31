import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './components'
import { formatDate, listWords, setCount, today } from './lib'
import { calendarWeeks, dayName, plateSize, trainingDays } from './progress'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const LABELS = 34, MOST_WEEKS = 26
const MOVES = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }
const monthOf = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { month: 'short' })

/** A plate seen from the front, on the day it was lifted. */
const Plate = () => <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" className="plate-face" /><circle cx="20" cy="20" r="13.5" className="plate-ring" /><circle cx="20" cy="20" r="4" className="plate-hole" /></svg>

/** Training days as plates, one column a week. Only one day is a tab stop: the arrow keys move between days. */
export function Calendar({ sessions, chosen, onChoose }) {
  const box = useRef(null); const grid = useRef(null); const [count, fitWeeks] = useState(0); const [back, setBack] = useState(0); const [focus, setFocus] = useState(null)
  useEffect(() => {
    // A day is at least 44 pixels wide for fingers, and a little less where there is room for half a year.
    const observer = new ResizeObserver(([entry]) => { const room = entry.contentRect.width - LABELS; fitWeeks(Math.max(4, Math.min(MOST_WEEKS, Math.floor(room / (room > 900 ? 38 : 44))))) })
    observer.observe(box.current); return () => observer.disconnect()
  }, [])
  const days = useMemo(() => trainingDays(sessions), [sessions])
  const now = today(); const weeks = calendarWeeks(count, back, now); const from = weeks[0]?.[0] || now; const to = back ? weeks.at(-1)?.[6] : now
  const trained = [...days.keys()].filter((date) => date >= from && date <= to).sort(); const earliest = [...days.keys()].reduce((first, date) => date < first ? date : first, now)
  const stop = [focus, chosen, trained.at(-1), to].find((date) => date && date >= from && date <= to)
  const period = back ? `${count} weeks from ${formatDate(from)}` : `last ${count} weeks`

  function move(event) {
    const cells = weeks.flat().filter((date) => date <= to); const index = cells.indexOf(stop); let next
    if (event.key in MOVES) next = cells[index + MOVES[event.key]]
    else if (event.key === 'Home') next = trained[0]
    else if (event.key === 'End') next = trained.at(-1)
    else return
    event.preventDefault(); if (!next) return
    setFocus(next); grid.current.querySelector(`[data-date="${next}"]`)?.focus()
  }
  const label = (date) => {
    const day = days.get(date); const name = `${formatDate(date)}${date === now ? ', today' : ''}`
    return day ? `${name}: ${listWords(day.sessions.map((session) => session.name))}, ${setCount(day.sets)}` : `${name}: no workout`
  }
  return <section className="calendar" ref={box} aria-label="Training calendar">
    <div className="calendar-head">
      <p role="status"><strong>{trained.length} training {trained.length === 1 ? 'day' : 'days'}</strong> in the {period}</p>
      <div><button className="icon-button" aria-label="Earlier weeks" disabled={!count || from <= earliest} onClick={() => setBack(back + count)}><Icon name="chevron" className="is-earlier" /></button><button className="icon-button" aria-label="Later weeks" disabled={!back} onClick={() => setBack(Math.max(0, back - count))}><Icon name="chevron" className="is-later" /></button></div>
    </div>
    {count > 0 && <div className="calendar-grid" role="grid" aria-label={`Training days in the ${period}`} ref={grid} style={{ '--weeks': count }} onKeyDown={move}>
      <div className="calendar-months" aria-hidden="true">{weeks.map((week, index) => { const name = monthOf(week[0]); const isNew = index ? name !== monthOf(weeks[index - 1][0]) : count < 3 || name === monthOf(weeks[2][0]); return isNew && <span key={week[0]} style={{ gridColumn: index + 2 }}>{name}</span> })}</div>
      {WEEKDAYS.map((weekday, row) => <div role="row" key={weekday}>
        <span role="rowheader"><span aria-hidden="true">{weekday.slice(0, 3)}</span><span className="sr-only">{weekday}</span></span>
        {weeks.map((week) => { const date = week[row]; const day = days.get(date); return <div role="gridcell" key={date}>{date <= to && <button data-date={date} className={`${day ? `is-${plateSize(day.sets)}` : ''} ${date === now ? 'is-today' : ''}`} title={day ? label(date) : dayName(date)} tabIndex={date === stop ? 0 : -1} aria-label={label(date)} aria-current={date === now ? 'date' : undefined} aria-disabled={!day} aria-pressed={day ? date === chosen : undefined} onFocus={() => setFocus(date)} onClick={() => day && onChoose(date)}>{day && <Plate />}</button>}</div> })}
      </div>)}
    </div>}
    <p className="hint">One plate for each training day, and a bigger plate for 10 and for 20 sets. Choose a day to see its workout.</p>
  </section>
}
