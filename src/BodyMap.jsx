import { useEffect, useMemo, useRef, useState } from 'react'
import { listWords, localDate, sentence, setCount, slacking, today } from './lib'
import { BODY, FULL_WEEK, levelsFor, muscles, muscleSets } from './works'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const SELECTED = '#3f7ff0'
const BOLD = 1.8 // the head is small here, so its ink lines are drawn thicker

/**
 * The 3D figure standing still, from the front and the back.
 * `levels` maps a muscle to how red it is, from 0 to 1. `face` is `funny` or `serious`; without it the figure keeps its plain head. The 3D code is only downloaded when this is shown.
 */
export function Body({ levels, selected, onPick, label, face }) {
  const canvas = useRef(null); const figure = useRef(null); const grab = useRef(null); const wanted = useRef({ levels, selected }); const shown = useRef({})
  const [state, setState] = useState('loading')
  useEffect(() => {
    let stopped = false; let observer; const element = canvas.current
    Promise.all([import('./mannequin/scene.js'), face && import('./mannequin/face.js')]).then(([{ createMannequin }, faces]) => {
      if (stopped) return
      const made = createMannequin(element, '', { body: true, face: faces?.buildFace(face, BOLD) }); figure.current = made
      const fit = () => { if (!element.clientWidth) return; made.resize(element.clientWidth, element.clientHeight); made.show() }
      made.paint(() => 0); observer = new ResizeObserver(fit); observer.observe(element); fit(); setState('ready')
    }).catch(() => { if (!stopped) setState('failed') })
    return () => { stopped = true; observer?.disconnect(); figure.current?.dispose(); figure.current = null }
  }, [face])
  // Move from the colours on screen to the wanted ones, so a change of period reads as one body changing.
  useEffect(() => {
    wanted.current = { levels, selected }
    if (state !== 'ready') return
    const from = { ...shown.current }; let frame; let start
    const paint = (part) => {
      for (const muscle of BODY) shown.current[muscle] = (from[muscle] || 0) + ((levels[muscle] || 0) - (from[muscle] || 0)) * part
      figure.current?.paint((muscle) => muscle === selected ? SELECTED : shown.current[muscle] || 0); figure.current?.show()
    }
    const changed = BODY.some((muscle) => Math.abs((levels[muscle] || 0) - (from[muscle] || 0)) > 0.001)
    if (!changed || reducedMotion()) { paint(1); return }
    const step = (now) => { start ??= now; const t = Math.min(1, (now - start) / 550); paint(1 - (1 - t) ** 3); if (t < 1) frame = requestAnimationFrame(step) }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [levels, selected, state])
  function down(event) { grab.current = { x: event.clientX, y: event.clientY, moved: 0 }; event.currentTarget.setPointerCapture(event.pointerId) }
  function move(event) {
    const held = grab.current; if (!held) return
    const dx = event.clientX - held.x, dy = event.clientY - held.y; held.x = event.clientX; held.y = event.clientY; held.moved += Math.abs(dx) + Math.abs(dy)
    if (held.moved > 6) { figure.current?.rotate(dx, dy); figure.current?.show() }
  }
  function up(event) {
    const held = grab.current; grab.current = null
    if (!held || held.moved > 6 || !onPick) return
    const box = event.currentTarget.getBoundingClientRect(); const muscle = figure.current?.pick(event.clientX - box.left, event.clientY - box.top)
    onPick(BODY.includes(muscle) ? muscle : null)
  }
  return <div className={`body-stage is-${state}`}>
    <canvas ref={canvas} role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { grab.current = null }} />
    {state === 'failed' && <p role="status">The 3D body could not be shown on this device. The numbers are still right.</p>}
  </div>
}

const PERIODS = [[7, '7 days'], [30, '30 days']]
/** The overview's opening: which muscles the last days of training worked, on the body itself. */
export function BodyMap({ sessions, action, onFind }) {
  const [days, setDays] = useState(7); const [selected, setSelected] = useState(null)
  const view = useMemo(() => {
    const start = new Date(`${today()}T12:00:00`); start.setDate(start.getDate() - days + 1); const from = localDate(start); const to = today()
    const totals = muscleSets(sessions, from, to); const ranked = BODY.filter((muscle) => totals[muscle] > 0).sort((a, b) => totals[b] - totals[a])
    const sources = (muscle) => { const names = new Map(); for (const session of sessions) if (session.date >= from && session.date <= to) for (const exercise of session.exercises) { const { main, helping } = muscles(exercise.name); if (main.includes(muscle) || helping.includes(muscle)) { const sets = exercise.sets.filter((set) => set.completed).length; if (sets) names.set(exercise.name, (names.get(exercise.name) || 0) + sets) } } return [...names].sort((a, b) => b[1] - a[1]).slice(0, 4) }
    const unknown = sessions.filter((session) => session.date >= from && session.date <= to).flatMap((session) => session.exercises).filter((exercise) => !muscles(exercise.name).main.length).reduce((sum, exercise) => sum + exercise.sets.filter((set) => set.completed).length, 0)
    return { unknown, totals, ranked, resting: BODY.filter((muscle) => !totals[muscle]), levels: levelsFor(totals, FULL_WEEK * days / 7), sources }
  }, [sessions, days])
  const { unknown, totals, ranked, resting, levels } = view
  const top = ranked.slice(0, 3); const most = totals[ranked[0]] || 1
  const title = ranked.length ? `${sentence(listWords(top))} did the most work` : sessions.length ? unknown ? 'Your recent sets are not on the body' : `No muscles trained in the last ${days} days` : 'Your body map is blank'
  const from = selected ? view.sources(selected) : []; const idle = slacking(sessions)
  return <section className="body-map" aria-label="Muscles trained">
    <div className="body-map-text">
      <h1>{title}</h1>
      {!ranked.length && <p className="body-map-note">{unknown ? 'Only exercises from the library colour the body. Yours have names it doesn’t know.' : sessions.length ? 'Complete a set and the muscles it works light up here.' : 'Save your first workout and the muscles it worked light up here.'}</p>}
      {action}
      {sessions.length > 0 && <div className="lift-tabs" role="group" aria-label="Period">{PERIODS.map(([value, name]) => <button key={value} aria-pressed={days === value} onClick={() => setDays(value)}>{name}</button>)}</div>}
      {ranked.length > 0 && <ul className="muscle-bars">{ranked.slice(0, 6).map((muscle) => <li key={muscle}><button aria-pressed={selected === muscle} onClick={() => setSelected(selected === muscle ? null : muscle)}><span>{sentence(muscle)}</span><i aria-hidden="true"><b style={{ transform: `scaleX(${totals[muscle] / most})` }} /></i><strong>{setCount(totals[muscle])}</strong></button></li>)}</ul>}
      <div className="muscle-detail" aria-live="polite">
        {selected ? <><p><strong>{sentence(selected)}, {setCount(totals[selected])} in {days} days</strong>{from.length > 0 ? <span>From {listWords(from.map(([name]) => name.toLowerCase()))}.</span> : <span>Nothing you logged in this period works it.</span>}</p><button className="link" onClick={() => onFind(selected)}>Find exercises for {selected}</button></>
          : ranked.length > 0 && resting.length > 0 && <p><span>{resting.length > 8 ? `${resting.length} of ${BODY.length} muscles were not trained in ${days} days.` : `Not trained in ${days} days: ${listWords(resting)}.`}</span>{unknown > 0 && <span>{sentence(setCount(unknown))} of exercises outside the library {unknown === 1 ? 'is' : 'are'} not included.</span>}</p>}
      </div>
    </div>
    <div className="body-map-figure">
      <Body key={idle ? 'funny' : 'serious'} face={idle ? 'funny' : 'serious'} levels={levels} selected={selected} onPick={setSelected} label={ranked.length ? `Front and back of the body. Most worked in the last ${days} days: ${ranked.slice(0, 6).map((muscle) => `${muscle}, ${setCount(totals[muscle])}`).join('; ')}` : 'Front and back of the body with no muscles coloured'} />
      {idle && <p className="body-map-idle">That is your face after 7 days without a workout. Log one and it gets serious again.</p>}
      <p>{sessions.length > 0 ? `Full red is ${Math.round(FULL_WEEK * days / 7)} sets or more in ${days} days. A helping muscle counts half a set. Tap a muscle, or drag to turn the body.` : 'Drag to turn the body.'}</p>
    </div>
  </section>
}
