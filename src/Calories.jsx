import { useEffect, useRef, useState } from 'react'
import { Choice } from './components'
import { formatDate, formatNumber } from './lib'
import { daily, DAYS, fastest, filled, LIMITS, missing, NEW_PLAN, perMeal, POUND, SPLITS, toFeet, trade } from './nutrition'
import { createPlate, RADIUS } from './plate'
import './calories.css'

const MACROS = [['protein', 'Protein'], ['carbs', 'Carbs'], ['fat', 'Fat']]
const NEEDS = { sex: 'Choose male or female', age: 'Enter your age', height: 'Enter your height', weight: 'Enter your weight' }
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const START = -2.75 // where the protein portion begins, near the left
const round = (value, step) => Math.round(value / step) * step

/** A number field that keeps what is typed and hands on a number, or null while it can't be used. */
function Measure({ label, unit, value, limits: [low, high], step = 'any', onChange, hint }) {
  const [text, setText] = useState(value === null || value === undefined ? '' : String(value)); const [left, setLeft] = useState(false)
  const number = Number(text); const valid = text !== '' && number >= low && number <= high; const wrong = left && text !== '' && !valid
  return <label className={`measure ${wrong ? 'is-wrong' : ''}`}><span>{label}</span><span className="measure-box"><input type="number" inputMode={step === 1 ? 'numeric' : 'decimal'} min={low} max={high} step={step} value={text} aria-invalid={wrong} onChange={(event) => { const next = event.target.value; setText(next); setLeft(false); const typed = Number(next); onChange(next !== '' && typed >= low && typed <= high && (step !== 1 || Number.isInteger(typed)) ? typed : null) }} onBlur={() => setLeft(true)} onWheel={(event) => event.currentTarget.blur()} /><i>{unit}</i></span>{wrong ? <small className="error-text" role="alert">Use a number from {formatNumber(low)} to {formatNumber(high)}.</small> : hint}</label>
}
function Feet({ value, onChange }) {
  const [start] = useState(() => value ? toFeet(value) : ['', '']); const [parts, setParts] = useState(start); const [left, setLeft] = useState(false)
  const cm = (now) => now[0] === '' ? null : (Number(now[0]) * 12 + Number(now[1] || 0)) * 2.54; const usable = (now) => { const height = cm(now); return height !== null && Number(now[1] || 0) < 12 && Number(now[1] || 0) >= 0 && height >= LIMITS.height[0] && height <= LIMITS.height[1] ? height : null }
  const wrong = left && parts[0] !== '' && usable(parts) === null
  const field = (index, unit, name) => <span className="measure-box"><input type="number" inputMode="decimal" step={index ? 'any' : 1} aria-label={`Height, ${name}`} aria-invalid={wrong} value={parts[index]} onChange={(event) => { const next = parts.map((part, at) => at === index ? event.target.value : part); setParts(next); setLeft(false); onChange(usable(next)) }} onBlur={() => setLeft(true)} onWheel={(event) => event.currentTarget.blur()} /><i>{unit}</i></span>
  return <div className={`measure ${wrong ? 'is-wrong' : ''}`} role="group" aria-label="Height"><span>Height</span><div className="measure-pair">{field(0, 'ft', 'feet')}{field(1, 'in', 'inches')}</div>{wrong && <small className="error-text" role="alert">Use a height from 4 ft to 7 ft 6 in.</small>}</div>
}

/** The shown split glides to a new one, unless it is being dragged or motion is turned down. */
function useGlide(share, still) {
  const [shown, setShown] = useState(share); const now = useRef(share); const key = share && `${share.protein} ${share.carbs} ${share.fat}`
  useEffect(() => {
    const from = now.current; const set = (next) => { now.current = next; setShown(next) }; let frame; let start
    const step = (time) => {
      start ??= time; const t = still || !from || !share || reducedMotion() ? 1 : Math.min(1, (time - start) / 380); const part = 1 - (1 - t) ** 3
      set(t === 1 ? share : { protein: from.protein + (share.protein - from.protein) * part, carbs: from.carbs + (share.carbs - from.carbs) * part, fat: from.fat + (share.fat - from.fat) * part }); if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step); return () => cancelAnimationFrame(frame)
    // The key stands for the three shares.
  }, [key, still]) // eslint-disable-line react-hooks/exhaustive-deps
  return still && share ? share : shown
}
const EDGES = [['protein', 'carbs'], ['carbs', 'fat'], ['fat', 'protein']]
/** The day on a dinner plate. Each portion is a macro's share of the calories, and the handles between them can be dragged round the rim. */
function DinnerPlate({ result, onSplit }) {
  const box = useRef(null); const canvas = useRef(null); const plate = useRef(null); const grab = useRef(null)
  const [width, setWidth] = useState(0); const [dragging, setDragging] = useState(null); const [turn, setTurn] = useState(START)
  const share = result?.share || null; const shown = useGlide(share, dragging !== null)
  // A bigger day fills more of the plate.
  const fill = result ? Math.min(1, Math.max(0.78, Math.sqrt(result.calories / 2800))) : 1
  useEffect(() => { plate.current = createPlate(canvas.current); const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width)); observer.observe(box.current); return () => observer.disconnect() }, [])
  useEffect(() => { if (!width) return; plate.current.resize(width); plate.current.draw(share && shown, turn, fill) }, [width, share, shown, turn, fill])
  const at = shown && { protein: turn + shown.protein * Math.PI * 2, carbs: turn + (shown.protein + shown.carbs) * Math.PI * 2, fat: turn }
  const spot = (angle, radius) => ({ left: `${50 + Math.cos(angle) * radius * RADIUS * 100}%`, top: `${50 + Math.sin(angle) * radius * RADIUS * 100}%` })
  const pointer = (event) => { const area = box.current.getBoundingClientRect(); return Math.atan2(event.clientY - area.top - area.height / 2, event.clientX - area.left - area.width / 2) }
  /** Moves one handle by part of a full turn. Moving the handle where protein starts turns the start with it, so the other two stay where they are. */
  function move(from, edge, amount) { const [before, after] = EDGES[edge]; const next = trade(from.share, before, after, amount); onSplit(next); if (edge === 2) setTurn(from.turn + (next.fat - from.share.fat) * Math.PI * 2) }
  function drag(event) {
    const held = grab.current; if (!held) return
    const angle = pointer(event); let by = angle - held.angle; if (by > Math.PI) by -= Math.PI * 2; if (by < -Math.PI) by += Math.PI * 2
    held.angle = angle; held.moved += by / (Math.PI * 2); move(held.from, held.edge, Math.round(held.moved * 100) / 100)
  }
  const drop = () => { grab.current = null; setDragging(null) }
  const words = result && MACROS.map(([id, name]) => `${name} ${result.macros[id].grams} g, ${result.macros[id].percent}%`).join('; ')
  return <div className="setting">
    <svg className="cutlery" viewBox="0 0 60 320" aria-hidden="true"><defs><linearGradient id="steel" x1="0" x2="1"><stop offset="0" stopColor="#7d868c" /><stop offset=".3" stopColor="#f6f8f9" /><stop offset=".6" stopColor="#bcc4c9" /><stop offset="1" stopColor="#6a7379" /></linearGradient></defs><path d="M12 8c0-4 5-4 5 0l1 62h5L24 8c0-4 5-4 5 0v62h5l0-62c0-4 5-4 5 0l1 62h5L46 8c0-4 5-4 5 0l1 74c0 20-10 28-16 32l4 186c0 14-17 14-17 0l4-186c-6-4-16-12-16-32z" fill="url(#steel)" /></svg>
    <div className={`dinner ${dragging !== null ? 'is-dragging' : ''}`} ref={box}><canvas ref={canvas} aria-hidden="true" />
      {result && shown && <>
        {MACROS.map(([id, name]) => { const middle = { protein: turn + shown.protein * Math.PI, carbs: turn + (shown.protein * 2 + shown.carbs) * Math.PI, fat: turn - shown.fat * Math.PI }[id]; return shown[id] >= 0.1 && <p key={id} className="portion" style={spot(middle, 0.47)} aria-hidden="true"><b>{result.macros[id].grams} g</b>{name}</p> })}
        {EDGES.map(([before, after], edge) => <button type="button" key={before} role="slider" className="dinner-edge" style={spot(at[before], 0.88)} aria-label={`Between ${before} and ${after}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.macros[before].percent} aria-valuetext={words}
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); grab.current = { edge, angle: pointer(event), moved: 0, from: { share, turn } }; setDragging(edge) }} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}
          onKeyDown={(event) => { const by = { ArrowLeft: -0.01, ArrowDown: -0.01, ArrowRight: 0.01, ArrowUp: 0.01, PageDown: -0.05, PageUp: 0.05, Home: -1, End: 1 }[event.key]; if (by) { event.preventDefault(); move({ share, turn }, edge, by) } }}><svg viewBox="0 0 32 32" aria-hidden="true" style={{ transform: `rotate(${at[before]}rad)` }}><circle cx="16" cy="16" r="15" /><path d="m12 11.5 4-4.5 4 4.5M12 20.5l4 4.5 4-4.5" /></svg></button>)}
      </>}
    </div>
    <svg className="cutlery" viewBox="0 0 60 320" aria-hidden="true"><path d="M22 6c18 14 22 60 20 142l-10 2 3 150c0 14-17 14-17 0z" fill="url(#steel)" /></svg>
  </div>
}

export function Calories({ plan, onChange, latest, logged, onPage }) {
  const metric = plan.units === 'metric'; const full = filled(plan, { weight: latest?.weight, training: logged }); const need = missing(full); const result = need ? null : daily(full)
  const target = useRef(null); const [reset, setReset] = useState(0); const set = (changes) => onChange({ ...plan, ...changes })
  const heavy = (kg, digits = 1) => { const value = metric ? kg : kg / POUND; return `${new Intl.NumberFormat('en-GB', { maximumFractionDigits: digits }).format(Math.abs(value))} ${metric ? 'kg' : 'lb'}` }
  const max = full.weight ? fastest(full.weight) : 1; const rate = Math.max(-max, plan.rate); const own = typeof plan.split === 'object'
  const pace = (value) => value < 0 ? `Lose ${heavy(value, 2)} a week` : value > 0 ? `Gain ${heavy(value, 2)} a week` : 'Stay the same weight'
  const change = result ? result.calories - result.maintenance : 0
  const meals = result && MACROS.map(([id, name]) => [name, perMeal(result.macros[id].grams, plan.meals)])
  const followed = plan.weight === undefined && latest
  function useLatest() { const next = { ...plan }; delete next.weight; onChange(next); setReset(reset + 1) }
  return <div className="calories">
    <div className="page-head"><div><h1>Calories and macros</h1><p>An estimate of what to eat each day for your goal.</p></div><Choice label="Units" options={[['metric', 'kg, cm'], ['imperial', 'lb, ft']]} value={plan.units} onChange={(units) => set({ units })} /></div>
    <div className="calories-layout">
      <div className="calories-side"><form className="calories-form" onSubmit={(event) => event.preventDefault()} aria-label="About you">
        <fieldset><legend>About you</legend>
          <div className="calories-sex"><Choice label="Sex" options={[['male', 'Male'], ['female', 'Female']]} value={plan.sex} onChange={(sex) => set({ sex })} /><small>The formula was measured for these two only.</small></div>
          <div className="measures">
            <Measure key={`age${reset}`} label="Age" unit="years" step={1} limits={LIMITS.age} value={plan.age} onChange={(age) => set({ age })} />
            {metric ? <Measure key={`cm${reset}`} label="Height" unit="cm" limits={LIMITS.height} value={plan.height && round(plan.height, 0.5)} onChange={(height) => set({ height })} /> : <Feet key={`feet${reset}`} value={plan.height} onChange={(height) => set({ height })} />}
            <Measure key={`${plan.units}${reset}`} label="Weight" unit={metric ? 'kg' : 'lb'} limits={metric ? LIMITS.weight : LIMITS.weight.map((kg) => Math.round(kg / POUND))} value={full.weight && Number((metric ? full.weight : full.weight / POUND).toFixed(1))} onChange={(weight) => set({ weight: weight === null ? null : metric ? weight : Math.min(LIMITS.weight[1], Math.max(LIMITS.weight[0], weight * POUND)) })}
              hint={followed ? <small>From your entry on {formatDate(latest.date)}.</small> : null} />
          </div>
          {!followed && latest && plan.weight !== undefined && plan.weight !== latest.weight && <button type="button" className="link" onClick={useLatest}>Use {heavy(latest.weight)} from your bodyweight log</button>}
        </fieldset>
        <fieldset><legend>Your week</legend>
          <p className="calories-label" id="calories-day">Your day outside the gym</p>
          <Choice label="Your day outside the gym" options={DAYS} value={plan.day} onChange={(day) => set({ day })} />
          <p className="calories-label">Training days a week</p>
          <div className="days"><Choice label="Training days a week" options={Array.from({ length: 8 }, (_, count) => [count, String(count)])} value={full.training} onChange={(training) => set({ training })} /></div>
          <small>{plan.training === undefined && logged ? 'Counted from your last four weeks of workouts. ' : ''}Based on about an hour each time.</small>
        </fieldset>
        <fieldset><legend>Your goal</legend>
          <Choice label="Goal" options={[[-1, 'Lose weight'], [0, 'Keep weight'], [1, 'Gain muscle']]} value={Math.sign(rate)} onChange={(goal) => set({ rate: goal < 0 ? -Math.min(0.5, max) : goal * 0.25 })} />
          <label className="pace"><span aria-live="polite">{pace(rate)}</span><input type="range" min={-max} max="0.5" step="0.05" value={rate} aria-valuetext={pace(rate)} onChange={(event) => set({ rate: Math.round(event.target.value * 20) / 20 })} /></label>
          <div className="pace-ends" aria-hidden="true"><span>Lose faster</span><span>Gain faster</span></div>
        </fieldset>
      </form>
      {result && <button type="button" className="calories-dock" aria-label={`${formatNumber(result.calories)} kcal a day. Go to your macros`} onClick={() => target.current.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })}><b>{formatNumber(result.calories)} kcal</b><span>{MACROS.map(([id, name]) => <i key={id}>{name} {result.macros[id].grams} g</i>)}</span></button>}</div>

      <section ref={target} className="calories-result" aria-label="Your daily target">
        <div className="calories-total" aria-live="polite">{result ? <><h2><span>{formatNumber(result.calories)}</span> kcal a day</h2><p>{result.rate ? pace(round(result.rate, 0.01)) : 'To stay the same weight'}</p></> : <><h2 className="is-waiting">{NEEDS[need]}</h2><p>Your target appears here as soon as everything is filled in.</p></>}</div>
        <DinnerPlate result={result} onSplit={(split) => set({ split })} />
        {result && <>
          {result.limited && result.maintenance > result.calories && <p className="calories-note" role="status">This stops at 1,200 kcal. Going lower should only be done with a doctor or dietitian, so the pace is slower than you asked for.</p>}
          {result.limited && result.maintenance <= result.calories && <p className="calories-note" role="status">You already need so little that eating less isn’t advised without a doctor or dietitian.</p>}
          {result.tooLight && <p className="calories-note" role="status">Your weight is below the healthy range for your height, so this shows what keeps it steady instead. A doctor can help if you want to change it.</p>}
          <div className="split-choice"><Choice label="Macro split" options={SPLITS} value={own ? 'own' : plan.split} onChange={(split) => set({ split })} /><p>{own ? 'Your own split. ' : ''}Drag the round handles on the plate to change it.</p></div>
          <table className="macro-table"><caption className="sr-only">Macros a day</caption><thead><tr><th scope="col">Macro</th><th scope="col">Grams</th><th scope="col">Calories</th><th scope="col">Share</th></tr></thead><tbody>{MACROS.map(([id, name]) => <tr key={id}><th scope="row"><i className={`is-${id}`} />{name}</th><td>{result.macros[id].grams} g</td><td>{formatNumber(result.macros[id].calories)}</td><td>{result.macros[id].percent}%</td></tr>)}</tbody></table>
          <p className="hint">That is {formatNumber(result.macros.protein.perKg)} g of protein for each kg you weigh. Most people who train do well on 1.4 to 2 g. The portions on the plate show each macro’s share of your calories, not a real serving.</p>

          <h3>Where the number comes from</h3>
          <dl className="calories-sum"><div><dt>Your body at rest</dt><dd>{formatNumber(result.resting)}</dd></div><div><dt>Moving and training</dt><dd>+ {formatNumber(result.maintenance - result.resting)}</dd></div>{change !== 0 && <div><dt>{change < 0 ? 'Eating less to lose weight' : 'Eating more to gain'}</dt><dd>{change < 0 ? '−' : '+'} {formatNumber(Math.abs(change))}</dd></div>}<div><dt>Your day</dt><dd>{formatNumber(result.calories)} kcal</dd></div></dl>

          <div className="meals-head"><h3>Split over meals</h3><Choice label="Meals a day" options={[2, 3, 4, 5, 6].map((count) => [count, String(count)])} value={plan.meals} onChange={(count) => set({ meals: count })} /></div>
          <ul className="meals">{Array.from({ length: plan.meals }, (_, index) => <li key={index}><strong>Meal {index + 1}</strong><span>{meals.map(([name, grams]) => `${name} ${grams[index]} g`).join(', ')}</span></li>)}</ul>
        </>}
      </section>
    </div>
    <details className="calories-about"><summary>How this is worked out, and when not to use it</summary><div>
      <p>Resting calories use the <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noreferrer">Mifflin-St Jeor formula</a>, which was measured in people aged 19 to 78. Movement uses the <a href="https://www.fao.org/4/Y5686e/y5686e07.htm" target="_blank" rel="noreferrer">activity levels of the FAO and WHO</a>. A kilo of bodyweight is counted as 7,700 kcal.</p>
      <p>The protein starting point follows the <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/" target="_blank" rel="noreferrer">International Society of Sports Nutrition</a>: 2 g per kg while losing, 1.8 g while gaining and 1.6 g otherwise. The <a href="https://www.nhs.uk/conditions/obesity/treatment/" target="_blank" rel="noreferrer">NHS advises</a> losing 0.5 to 1 kg a week.</p>
      <p>Every body differs, so treat this as a starting point. Keep an eye on your <button type="button" className="link" onClick={() => onPage('bodyweight')}>bodyweight</button> for two or three weeks and adjust from there.</p>
      <p>It is for adults. Don’t use it if you are pregnant or breastfeeding, have a condition that affects what you eat, or have or had an eating disorder. Ask a doctor or dietitian instead.</p>
      <p>What you enter is encrypted and kept in this browser only. <button type="button" className="link" onClick={() => { onChange(NEW_PLAN); setReset(reset + 1) }}>Clear my details</button></p>
    </div></details>
  </div>
}
