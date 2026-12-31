import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './components'
import { isStretch } from './exercises'
import { listWords, localDate, sentence, setCount, today } from './lib'
import { loadFigure } from './mannequin/figure'
import { reducedMotion, useMotion, useSeen } from './mannequin/motion'
import { BODY, FULL_WEEK, levelsFor, muscles, muscleSets } from './works'

const SELECTED = '#3f7ff0'

/**
 * The 3D figure standing at ease, from the front and the back. It breathes and shifts its weight until it is paused.
 * `levels` maps a muscle to how red it is, from 0 to 1. The 3D code is only downloaded when this is shown.
 */
export function Body({ levels, selected, onPick, label }) {
  const canvas = useRef(null); const figure = useRef(null); const seconds = useRef(0); const shown = useRef({}); const change = useRef(null); const asked = useRef(false)
  const [state, setState] = useState('loading'); const [alive, setAlive] = useState(() => !reducedMotion()); const onScreen = useSeen(canvas)
  /** Moves the colours on screen towards the wanted ones, so a change of period reads as one body changing. Returns true until they are there. */
  function recolour(now) {
    const { from, levels, selected, quick } = change.current; const t = quick ? 1 : Math.min(1, (now - (change.current.start ??= now)) / 550); const part = 1 - (1 - t) ** 3
    for (const muscle of BODY) shown.current[muscle] = (from[muscle] || 0) + ((levels[muscle] || 0) - (from[muscle] || 0)) * part
    figure.current.paint((muscle) => muscle === selected ? SELECTED : shown.current[muscle] || 0)
    if (t === 1) change.current = null
    return t < 1
  }
  const motion = useMotion(figure, {
    running: state === 'ready' && alive && onScreen, calm: true,
    draw(passed, now) { seconds.current += passed; const changing = !!change.current && recolour(now); figure.current.show(0, { seconds: seconds.current }); return changing },
    // A device without a graphics chip would spend all its time on this, so there the body holds still unless someone wants it to move.
    onSlow() { if (!asked.current) setAlive(false) },
    onTap(event) {
      if (!onPick) return
      const box = event.currentTarget.getBoundingClientRect(); const muscle = figure.current?.pick(event.clientX - box.left, event.clientY - box.top)
      onPick(BODY.includes(muscle) ? muscle : null)
    },
  })
  useEffect(() => {
    let stopped = false; let observer; const element = canvas.current
    loadFigure().then((build) => {
      if (stopped) return
      const made = build(element, '', { body: true }); figure.current = made
      const fit = () => { if (!element.clientWidth) return; made.resize(element.clientWidth, element.clientHeight); made.show(0, { seconds: seconds.current }) }
      made.paint((muscle) => shown.current[muscle] || 0); observer = new ResizeObserver(fit); observer.observe(element); fit(); setState('ready'); motion.wake()
    }).catch(() => { if (!stopped) setState('failed') })
    return () => { stopped = true; observer?.disconnect(); figure.current?.dispose(); figure.current = null }
  }, [motion])
  useEffect(() => {
    const from = { ...shown.current }; const same = BODY.every((muscle) => Math.abs((levels[muscle] || 0) - (from[muscle] || 0)) < 0.001)
    change.current = { levels, selected, from, quick: same || reducedMotion() }; motion.wake()
  }, [levels, selected, motion])
  return <div className={`body-stage is-${state}`}>
    <canvas ref={canvas} role="img" aria-label={label} {...motion.handlers} />
    {state === 'ready' && <button type="button" className="body-pause" aria-label={alive ? 'Hold the body still' : 'Let the body move'} title={alive ? 'Hold still' : 'Let it move'} onClick={() => { asked.current = true; setAlive(!alive) }}><Icon name={alive ? 'pause' : 'play'} size={18} /></button>}
    {state === 'failed' && <p role="status">The 3D body could not be shown on this device. The numbers are still right.</p>}
  </div>
}

const PERIODS = [[7, '7 days'], [30, '30 days']]
/** Few people train these on purpose, so they aren't named among the muscles that got no work. */
const SMALL = ['neck', 'shins']
/** The overview's opening: which muscles the last days of training worked, on the body itself. */
export function BodyMap({ sessions, action, onFind }) {
  const [days, setDays] = useState(7); const [selected, setSelected] = useState(null)
  const view = useMemo(() => {
    const start = new Date(`${today()}T12:00:00`); start.setDate(start.getDate() - days + 1); const from = localDate(start); const to = today()
    const totals = muscleSets(sessions, from, to); const ranked = BODY.filter((muscle) => totals[muscle] > 0).sort((a, b) => totals[b] - totals[a])
    const sources = (muscle) => { const names = new Map(); for (const session of sessions) if (session.date >= from && session.date <= to) for (const exercise of session.exercises.filter(({ name }) => !isStretch(name))) { const { main, helping } = muscles(exercise.name); if (main.includes(muscle) || helping.includes(muscle)) { const sets = exercise.sets.filter((set) => set.completed).length; if (sets) names.set(exercise.name, (names.get(exercise.name) || 0) + sets) } } return [...names].sort((a, b) => b[1] - a[1]).slice(0, 4) }
    const steadied = (muscle) => [...new Set(sessions.filter((session) => session.date >= from && session.date <= to).flatMap((session) => session.exercises).filter((exercise) => exercise.sets.some((set) => set.completed) && muscles(exercise.name).steady.includes(muscle)).map((exercise) => exercise.name))].slice(0, 4)
    const unknown = sessions.filter((session) => session.date >= from && session.date <= to).flatMap((session) => session.exercises).filter((exercise) => !muscles(exercise.name).main.length).reduce((sum, exercise) => sum + exercise.sets.filter((set) => set.completed).length, 0)
    return { unknown, totals, ranked, resting: BODY.filter((muscle) => !totals[muscle] && !SMALL.includes(muscle)), levels: levelsFor(totals, FULL_WEEK * days / 7), sources, steadied }
  }, [sessions, days])
  const { unknown, totals, ranked, resting, levels } = view
  const top = ranked.slice(0, 3); const most = totals[ranked[0]] || 1
  const title = ranked.length ? `${sentence(listWords(top))} did the most work` : sessions.length ? unknown ? 'Your recent sets are not on the body' : `No muscles trained in the last ${days} days` : 'Your body map is blank'
  const from = selected ? view.sources(selected) : []; const held = selected ? view.steadied(selected) : []
  return <section className="body-map" aria-label="Muscles trained">
    <div className="body-map-text">
      <h1>{title}</h1>
      {!ranked.length && <p className="body-map-note">{unknown ? 'Only exercises from the library colour the body. Yours have names it doesn’t know.' : sessions.length ? 'Complete a set and the muscles it works light up here.' : 'Save your first workout and the muscles it worked light up here.'}</p>}
      {action}
      {sessions.length > 0 && <div className="lift-tabs" role="group" aria-label="Period">{PERIODS.map(([value, name]) => <button key={value} aria-pressed={days === value} onClick={() => setDays(value)}>{name}</button>)}</div>}
      {ranked.length > 0 && <ul className="muscle-bars">{ranked.slice(0, 6).map((muscle) => <li key={muscle}><button aria-pressed={selected === muscle} onClick={() => setSelected(selected === muscle ? null : muscle)}><span>{sentence(muscle)}</span><i aria-hidden="true"><b style={{ transform: `scaleX(${totals[muscle] / most})` }} /></i><strong>{setCount(totals[muscle])}</strong></button></li>)}</ul>}
      <div className="muscle-detail" aria-live="polite">
        {selected ? <><p><strong>{sentence(selected)}, {setCount(totals[selected])} in {days} days</strong>{from.length > 0 ? <span>From {listWords(from.map(([name]) => name.toLowerCase()))}.</span> : !held.length && <span>Nothing you logged in this period works it.</span>}{held.length > 0 && <span>{from.length > 0 ? 'Also held' : 'Only held'} you steady in {listWords(held.map((name) => name.toLowerCase()))}, which isn’t counted.</span>}</p><button className="link" onClick={() => onFind(selected)}>Find exercises for {selected}</button></>
          : ranked.length > 0 && resting.length > 0 && <p><span>{resting.length > 8 ? `${resting.length} of ${BODY.length - SMALL.length} muscles were not trained in ${days} days.` : `Not trained in ${days} days: ${listWords(resting)}.`}</span>{unknown > 0 && <span>{sentence(setCount(unknown))} of exercises outside the library {unknown === 1 ? 'is' : 'are'} not included.</span>}</p>}
      </div>
    </div>
    <div className="body-map-figure">
      <Body levels={levels} selected={selected} onPick={setSelected} label={ranked.length ? `Front and back of the body. Most worked in the last ${days} days: ${ranked.slice(0, 6).map((muscle) => `${muscle}, ${setCount(totals[muscle])}`).join('; ')}` : 'Front and back of the body with no muscles coloured'} />
      <p>{sessions.length > 0 ? `Full red is ${Math.round(FULL_WEEK * days / 7)} sets or more in ${days} days. A helping muscle counts half a set, while stretches and muscles that only hold you steady aren’t counted. Tap a muscle, or drag to turn the body.` : 'Drag to turn the body.'}</p>
    </div>
  </section>
}
