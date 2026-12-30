import { useEffect, useMemo, useRef, useState } from 'react'
import { Brand, Chart, Icon } from './components'
import { LIBRARY, MUSCLES } from './exercises'
import { exerciseTrend, formatNumber, listWords, localDate, records, sentence, setCount } from './lib'
import { Load } from './Load'
import { BAR_KG, describePlates, loadCaption, PLATES } from './load'
import { Body } from './BodyMap'
import { Field } from './Workout'
import { hasMannequin, MANNEQUIN_NAMES, progressAt, repSeconds } from './mannequin/poses'
import { BODY, FULL_WEEK, levelsFor, muscles, muscleSets } from './works'
import still from './welcome-still.webp'
import './welcome.css'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** True while the element is within `margin` of the window. With `once` it stays true after the first time. */
function useSeen(ref, margin = '0px', once = false) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { setSeen(entry.isIntersecting); if (once && entry.isIntersecting) observer.disconnect() }, { rootMargin: margin })
    observer.observe(ref.current); return () => observer.disconnect()
  }, [ref, margin, once])
  return seen
}

// Enough pixels to look sharp without slowing down large screens.
const MOST_PIXELS = 2600000
/**
 * The mannequin repeating one lift. Its 3D view exists only while it is near the window and moves only while it is on screen.
 * `image` is shown until the 3D is ready and stays when it can't be shown.
 */
function Lifter({ name, label, floor, image }) {
  const box = useRef(null); const figure = useRef(null); const phase = useRef(0); const grab = useRef(null)
  const near = useSeen(box, '50%'); const onScreen = useSeen(box)
  const [drawn, setDrawn] = useState(null); const [playing, setPlaying] = useState(() => !reducedMotion())
  const state = drawn?.name === name ? drawn.state : 'loading'

  useEffect(() => {
    if (!near) return
    let stopped = false; let observer; let made; const holder = box.current; const canvas = document.createElement('canvas'); holder.prepend(canvas)
    phase.current = reducedMotion() && !image ? 0.25 : 0
    import('./mannequin/scene.js').then(({ createMannequin }) => {
      if (stopped) return
      made = createMannequin(canvas, name, { floor }); figure.current = made
      const fit = () => {
        const { clientWidth: width, clientHeight: height } = holder; if (!width || !height) return
        const sharp = Math.min(2, window.devicePixelRatio || 1); const scale = Math.min(1, Math.sqrt(MOST_PIXELS / (width * height)) / sharp)
        made.resize(width * scale, height * scale); made.show(progressAt(phase.current))
      }
      observer = new ResizeObserver(fit); observer.observe(holder); fit(); setDrawn({ name, state: 'ready' })
    }).catch(() => { if (!stopped) setDrawn({ name, state: 'failed' }) })
    // Give the graphics memory back at once, because the browser only allows a few 3D views.
    return () => { stopped = true; observer?.disconnect(); made?.dispose(); if (made) canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); figure.current = null; setDrawn(null) }
  }, [near, name, floor, image])

  useEffect(() => {
    if (state !== 'ready' || !playing || !onScreen) return
    let last; let frame; let time = 0; let swayed = 0
    const step = (now) => {
      const passed = Math.min(100, now - (last ?? now)) / 1000; last = now; time += passed
      phase.current = (phase.current + passed / repSeconds(name)) % 1
      // The view drifts a little to each side, so the figure reads as solid.
      const sway = 26 * Math.sin(time * 0.45); figure.current?.rotate(sway - swayed, 0); swayed = sway
      figure.current?.show(progressAt(phase.current)); frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [state, playing, onScreen, name])

  function turn(dx, dy = 0) { figure.current?.rotate(dx, dy); if (!playing) figure.current?.show() }
  function drag(event) { if (!grab.current) return; turn(event.clientX - grab.current[0], event.clientY - grab.current[1]); grab.current = [event.clientX, event.clientY] }
  const drop = () => { grab.current = null }
  return <div className={`lifter is-${state}`}>
    <div className="lifter-view" ref={box} role="img" aria-label={label} onPointerDown={(e) => { grab.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
      {image && <img src={image} alt="" width="1500" height="1000" />}
    </div>
    {!image && state !== 'ready' && <p role="status">{state === 'failed' ? 'The 3D mannequin could not be shown on this device.' : 'Loading the mannequin…'}</p>}
    {state !== 'failed' && <div className="lifter-controls">
      <button type="button" disabled={state !== 'ready'} onClick={() => setPlaying(!playing)}><Icon name={playing ? 'pause' : 'play'} size={18} />{playing ? 'Pause' : 'Play'}</button>
      <button type="button" disabled={state !== 'ready'} onClick={() => turn(-Math.PI / 4 / 0.009)}><Icon name="turn" size={18} />Turn</button>
    </div>}
  </div>
}

const TRY = ['Squat', 'Pull-up', 'Barbell bench press', 'Barbell row', 'Overhead press', 'Barbell curl', 'Hanging leg raise', 'Calf raise']
const TRY_SETS = 10
const DAY = '2026-01-01'
/** Completed sets for some exercises, in the shape the app saves them. */
const sample = (lifts, date = DAY) => ({ date, exercises: lifts.map(({ name, weight = 0, reps = 8, sets = TRY_SETS }) => ({ name, sets: Array.from({ length: sets }, () => ({ weight, reps, completed: true })) })) })

function TryBody() {
  const stage = useRef(null); const near = useSeen(stage, '50%', true)
  const [picked, setPicked] = useState(['Squat', 'Pull-up']); const [selected, setSelected] = useState(null)
  const totals = useMemo(() => muscleSets([sample(picked.map((name) => ({ name })))]), [picked])
  const levels = useMemo(() => levelsFor(totals, FULL_WEEK), [totals])
  const ranked = BODY.filter((muscle) => totals[muscle] > 0).sort((a, b) => totals[b] - totals[a])
  const most = ranked.filter((muscle) => totals[muscle] === totals[ranked[0]]).slice(0, 4)
  const from = picked.filter((name) => { const { main, helping } = muscles(name); return main.includes(selected) || helping.includes(selected) })
  function toggle(name) { setSelected(null); setPicked(picked.includes(name) ? picked.filter((item) => item !== name) : [...picked, name]) }
  return <section className="try-body" aria-labelledby="try-body">
    <div className="try-body-text">
      <h2 id="try-body">Pick some lifts and watch the body fill in.</h2>
      <p>Your overview opens with this body, coloured by the sets you logged. In this example each lift counts as {TRY_SETS} sets in one week.</p>
      <ul aria-label="Lifts in the example">{TRY.map((name) => <li key={name}><button type="button" aria-pressed={picked.includes(name)} onClick={() => toggle(name)}><i aria-hidden="true" />{name}</button></li>)}</ul>
    </div>
    <div className="try-body-stage room" ref={stage}>
      {near ? <Body levels={levels} selected={selected} onPick={setSelected} label={`Front and back of the body. ${ranked.length ? ranked.map((muscle) => `${sentence(muscle)}, ${setCount(totals[muscle])}`).join('; ') : 'No muscles coloured'}`} /> : <div className="body-stage" />}
      <p className="try-body-result" aria-live="polite">{selected
        ? <><strong>{sentence(selected)}, {setCount(totals[selected])}</strong><span>{from.length ? `From ${listWords(from.map((name) => name.toLowerCase()))}.` : 'None of the lifts you picked works it.'}</span></>
        : ranked.length ? <><strong>{sentence(listWords(most))}: {setCount(totals[most[0]])}{most.length > 1 && ' each'}</strong><span>Full red is {FULL_WEEK} sets or more in a week. A helping muscle counts half a set. Tap a muscle, or drag to turn the body.</span></>
          : <><strong>Nothing trained yet</strong><span>Pick a lift to colour the muscles it works.</span></>}</p>
    </div>
  </section>
}

const MAX_PLATES = 7
const weigh = (plates) => BAR_KG + 2 * plates.reduce((sum, plate) => sum + plate, 0)
function PlateDemo({ plates, setPlates }) {
  return <section className="plate-demo" aria-label="Load a bar">
    <div className="plate-intro"><h2>See the bar you are lifting.</h2><p>Torsa draws a barbell weight as plates, so you can see what goes on each side. Load this one.</p></div>
    <div className="platform"><Load plates={plates} labels /></div>
    <div className="plate-controls">
      <p aria-live="polite"><strong>{weigh(plates)} kg</strong><span>{plates.length ? `${describePlates(plates)} per side on a ${BAR_KG} kg bar` : `Empty ${BAR_KG} kg bar`}</span></p>
      <div className="plate-buttons">{PLATES.map((plate) => <button type="button" key={plate} style={{ '--plate': `var(--plate-${String(plate).replace('.', '-')})` }} className={plate === 15 || plate === 10 || plate === 5 || plate === 1.25 ? 'on-light' : ''} disabled={plates.length >= MAX_PLATES} aria-label={`Add a ${plate} kg plate to each side`} onClick={() => setPlates([...plates, plate].sort((a, b) => b - a))}>{plate}</button>)}</div>
      <button type="button" className="button quiet" disabled={!plates.length} onClick={() => setPlates([])}><Icon name="close" size={16} /> Clear the bar</button>
    </div>
  </section>
}

const LOGGED = 'Barbell bench press'
const freshSets = () => [1, 2, 3].map((id) => ({ id, weight: 60, reps: 8, completed: id === 1 }))
function TryLog() {
  const [sets, setSets] = useState(freshSets); const next = sets.find((set) => !set.completed); const done = sets.filter((set) => set.completed)
  const change = (id, patch) => setSets(sets.map((set) => set.id === id ? { ...set, ...patch } : set))
  const { main, helping } = muscles(LOGGED); const volume = done.reduce((sum, set) => sum + (Number(set.weight) || 0) * (Number(set.reps) || 0), 0)
  return <section className="try-log" aria-labelledby="try-log">
    <div><h2 id="try-log">The next set is always the big one.</h2><p>Change the weight or the reps if you need to, then complete the set. Torsa brings up the next one.</p><p>Start from a routine you saved, or add exercises as you go.</p></div>
    <div>
      <div className="exercise">
        <h3>{LOGGED}</h3>
        <div className="sets">{sets.map((set) => {
          const big = set === next; const label = `Example set ${set.id}`; const caption = big && loadCaption(LOGGED, set.weight)
          return <div className={`set ${big ? 'is-next' : ''} ${set.completed ? 'is-done' : ''}`} key={set.id}>
            <span className="set-number">{big && 'Set '}{set.id}{big && <small> of {sets.length}</small>}</span>
            {big && <div className="set-load"><Load name={LOGGED} weight={Number(set.weight) || 0} labels /><p>{caption || 'Type a weight to load the bar'}</p></div>}
            <Field label={`${label} weight`} visible="kg" value={set.weight} step={2.5} inputStep={0.25} min={0} max={300} big={big} onChange={(weight) => change(set.id, { weight })} />
            <Field label={`${label} reps`} visible="reps" value={set.reps} step={1} inputStep={1} min={1} max={100} big={big} onChange={(reps) => change(set.id, { reps })} />
            <label className="set-check"><input type="checkbox" aria-label={`Complete example set ${set.id}`} checked={set.completed} onChange={(e) => change(set.id, { completed: e.target.checked })} /><span><Icon name="check" />{big && 'Complete set'}</span></label>
          </div>
        })}</div>
        <div className="try-log-foot"><p aria-live="polite"><strong>{done.length} of {sets.length} sets, {formatNumber(volume)} kg volume</strong><span>{done.length ? `${sentence(listWords(main))} got ${setCount(done.length)}. ${sentence(listWords(helping))} got ${formatNumber(done.length / 2)} each.` : 'Complete a set to count it.'}</span></p>
          <button type="button" className="link" onClick={() => setSets(freshSets())}>Start again</button></div>
      </div>
      <p className="hint">This is a working example. Nothing here is saved.</p>
    </div>
  </section>
}

function Library() {
  const [group, setGroup] = useState(MUSCLES[0]); const [name, setName] = useState(LIBRARY.find((item) => hasMannequin(item.name)).name)
  const shown = LIBRARY.filter((item) => item.muscle === group)
  function open(next) { setGroup(next); const first = LIBRARY.find((item) => item.muscle === next && hasMannequin(item.name)); if (first) setName(first.name) }
  const { main, helping } = muscles(name)
  return <section className="library-tour room" aria-labelledby="library-tour">
    <div className="library-tour-head"><h2 id="library-tour">{LIBRARY.length} exercises, each with a short video.</h2><p>{MANNEQUIN_NAMES.length} of them also have a 3D mannequin you can turn around. If yours is missing, type its name and log it anyway.</p></div>
    <div className="library-tour-figure">
      <Lifter name={name} floor={1.1} label={`3D mannequin showing the ${name.toLowerCase()}`} />
      <p aria-live="polite"><strong>{name}</strong><span>{sentence(listWords(main))} in red{helping.length > 0 && `, ${listWords(helping)} in a lighter shade`}.</span></p>
    </div>
    <div className="library-tour-names">
      <div className="lift-tabs" role="group" aria-label="Muscle group">{MUSCLES.map((item) => <button type="button" key={item} aria-pressed={item === group} onClick={() => open(item)}>{item}</button>)}</div>
      <ul>{shown.map((item) => <li key={item.name}>{hasMannequin(item.name) ? <button type="button" aria-pressed={item.name === name} aria-label={`Show ${item.name}`} onClick={() => setName(item.name)}>{item.name}</button> : <span>{item.name}</span>}</li>)}</ul>
      <p>The large names have a mannequin. The small ones have a video only, which plays from YouTube once you are signed in.</p>
    </div>
  </section>
}

// Twelve weeks of made-up training, put through the same sums as a real log.
const GROWTH = { Squat: [85, 85, 90, 90, 92.5, 95, 95, 97.5, 100, 100, 102.5, 105], 'Barbell bench press': [60, 60, 62.5, 62.5, 62.5, 65, 65, 67.5, 65, 67.5, 70, 70], Deadlift: [110, 115, 115, 120, 120, 125, 122.5, 125, 130, 130, 132.5, 135] }
const REPS = { Squat: 5, 'Barbell bench press': 8, Deadlift: 5 }
function sampleLog() {
  return Array.from({ length: 12 }, (_, week) => { const date = new Date(); date.setDate(date.getDate() - (11 - week) * 7 - 1); return sample(Object.keys(GROWTH).map((name) => ({ name, weight: GROWTH[name][week], reps: REPS[name], sets: 3 })), localDate(date)) })
}
function SampleProgress() {
  const [log] = useState(sampleLog); const [name, setName] = useState('Squat')
  const best = records(log).find((item) => item.name === name)
  return <section className="sample-progress" aria-labelledby="sample-progress">
    <div className="sample-progress-text"><h2 id="sample-progress">See how each lift has changed.</h2><p>Torsa keeps your best set for every exercise and charts the heaviest set of each day.</p>
      <p className="sample-record"><strong>{formatNumber(best.weight)} kg <small>× {best.reps}</small></strong><span>Best set in this sample</span></p>
      <p className="sample-record is-small"><strong>{formatNumber(best.estimate)} kg</strong><span>Estimated one-rep max, from the Epley formula</span></p></div>
    <div className="sample-progress-chart">
      <div className="lift-tabs" role="group" aria-label="Sample lift">{Object.keys(GROWTH).map((item) => <button type="button" key={item} aria-pressed={item === name} onClick={() => setName(item)}>{item}</button>)}</div>
      <Chart points={exerciseTrend(log, name)} label={`Sample data, ${name.toLowerCase()}`} height={380} />
      <p className="hint">Sample data, not a real person’s log. Heaviest completed set each day over 12 weeks.</p>
    </div>
  </section>
}

export default function Welcome({ signIn }) {
  const [plates, setPlates] = useState([25, 15, 5]); const door = useRef(null)
  useEffect(() => { document.title = 'Torsa, a workout log that shows your muscles'; window.scrollTo(0, 0) }, [])
  function goToSignIn() { door.current.scrollIntoView({ block: 'end', behavior: reducedMotion() ? 'auto' : 'smooth' }); door.current.focus({ preventScroll: true }) }
  return <div className="welcome">
    <main>
      <section className="opening room" aria-labelledby="opening">
        <header><Brand /><a href="/privacy">Privacy information</a></header>
        <h1 id="opening"><span>Log the set.</span> <span>See the muscles.</span></h1>
        <div className="opening-door"><p>Torsa is a private workout log. Every set you complete colours the muscles it worked on a 3D body.</p><div className="sign-in" ref={door} tabIndex={-1} role="group" aria-label="Sign in">{signIn}</div></div>
        <Lifter name="Deadlift" floor={1.3} image={still} label="3D mannequin doing a deadlift. The glutes, hamstrings and lower back are red because the lift works them most." />
      </section>
      <TryBody />
      <PlateDemo plates={plates} setPlates={setPlates} />
      <TryLog />
      <Library />
      <SampleProgress />
      <section className="your-data" aria-labelledby="your-data">
        <h2 id="your-data">Nobody else on Torsa can open your log.</h2>
        <dl>
          <div><dt>Private to your account</dt><dd>Other Torsa users cannot access your workouts, routines, bodyweight or exports.</dd></div>
          <div><dt>Yours to take away</dt><dd>Export everything you saved as JSON, or your workouts as CSV for a spreadsheet.</dd></div>
          <div><dt>Unfinished workouts stay on your device</dt><dd>A draft is encrypted and kept in the browser you started it in, until you save it.</dd></div>
          <div><dt>No Google password</dt><dd>Google handles the sign-in. Torsa stores your account identifier, email and name, and never your password.</dd></div>
        </dl>
      </section>
      <section className="closing room" aria-labelledby="closing">
        <h2 id="closing">{plates.length ? `Your ${weigh(plates)} kg bar is ready.` : 'Your bar is ready.'}</h2>
        <div className="platform"><Load plates={plates} labels /></div>
        <div><p>Sign in with Google to log your first set.</p><button type="button" className="button primary large" onClick={goToSignIn}>Go to sign-in</button></div>
      </section>
    </main>
    <footer className="room"><Brand /><p>An early personal project, not medical advice. Keep an export as your backup.</p><nav aria-label="About Torsa"><a href="/privacy">Privacy information</a><a href="https://github.com/arronPhilip/gym-tracker">Project repository</a></nav></footer>
  </div>
}
