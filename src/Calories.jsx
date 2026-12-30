import { useRef, useState } from 'react'
import { Choice } from './components'
import { formatDate, formatNumber } from './lib'
import { daily, DAYS, fastest, filled, LIMITS, missing, moveEdge, NEW_PLAN, perMeal, POUND, SPLITS, toFeet } from './nutrition'
import './calories.css'

const MACROS = [['protein', 'Protein'], ['carbs', 'Carbs'], ['fat', 'Fat']]
const NEEDS = { sex: 'Choose male or female', age: 'Enter your age', height: 'Enter your height', weight: 'Enter your weight' }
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

/** The day's calories as three plates on a bar. Their widths are their share, and the two edges between them can be dragged. */
function MacroBar({ result, onSplit }) {
  const bar = useRef(null); const [dragging, setDragging] = useState(null); const { share, macros } = result
  const words = MACROS.map(([id, name]) => `${name} ${macros[id].grams} g, ${macros[id].percent}%`).join('; ')
  function drag(event, edge) { const box = bar.current.getBoundingClientRect(); onSplit(moveEdge(share, edge, round((event.clientX - box.left) / box.width, 0.01))) }
  const at = { protein: share.protein, fat: 1 - share.fat }
  return <div className={`macro-bar ${dragging ? 'is-dragging' : ''}`}><div className="macro-plates" ref={bar}>
    {MACROS.map(([id, name]) => <div key={id} className={`macro-plate is-${id}`} style={{ width: `${share[id] * 100}%` }} aria-hidden="true">{share[id] >= 0.13 && <><b>{macros[id].grams} g</b><span>{name}</span></>}</div>)}
    {[['protein', 'Edge between protein and carbs'], ['fat', 'Edge between carbs and fat']].map(([edge, label]) => <button type="button" key={edge} role="slider" className="macro-edge" style={{ left: `${at[edge] * 100}%` }} aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(at[edge] * 100)} aria-valuetext={words}
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setDragging(edge) }} onPointerMove={(event) => { if (dragging === edge) drag(event, edge) }} onPointerUp={() => setDragging(null)} onPointerCancel={() => setDragging(null)}
      onKeyDown={(event) => { const by = { ArrowLeft: -0.01, ArrowDown: -0.01, ArrowRight: 0.01, ArrowUp: 0.01, PageDown: -0.05, PageUp: 0.05, Home: -1, End: 1 }[event.key]; if (by) { event.preventDefault(); onSplit(moveEdge(share, edge, round(at[edge], 0.01) + by)) } }}><i /></button>)}
  </div></div>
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
          <p className="calories-label">Training days a week <b>{full.training}</b></p>
          <div className="pegs" role="group" aria-label="Training days a week">{Array.from({ length: 8 }, (_, count) => <button type="button" key={count} className={count > 0 && count <= full.training ? 'is-loaded' : ''} aria-pressed={count === full.training} aria-label={`${count} ${count === 1 ? 'day' : 'days'}`} onClick={() => set({ training: count })}><i />{count}</button>)}</div>
          <small>{plan.training === undefined && logged ? 'Counted from your last four weeks of workouts. ' : ''}Based on about an hour each time.</small>
        </fieldset>
        <fieldset><legend>Your goal</legend>
          <Choice label="Goal" options={[[-1, 'Lose weight'], [0, 'Keep weight'], [1, 'Gain muscle']]} value={Math.sign(rate)} onChange={(goal) => set({ rate: goal < 0 ? -Math.min(0.5, max) : goal * 0.25 })} />
          <label className="pace"><span aria-live="polite">{pace(rate)}</span><input type="range" min={-max} max="0.5" step="0.05" value={rate} aria-valuetext={pace(rate)} onChange={(event) => set({ rate: Math.round(event.target.value * 20) / 20 })} /></label>
          <div className="pace-ends" aria-hidden="true"><span>Lose faster</span><span>Gain faster</span></div>
        </fieldset>
      </form>
      {result && <button type="button" className="calories-dock" aria-label={`${formatNumber(result.calories)} kcal a day. Go to your macros`} onClick={() => target.current.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}><b>{formatNumber(result.calories)} kcal</b><span>{MACROS.map(([id, name]) => <i key={id}>{name} {result.macros[id].grams} g</i>)}</span></button>}</div>

      <section ref={target} className="calories-result" aria-label="Your daily target">
        <div className="calories-total" aria-live="polite">{result ? <><h2><span>{formatNumber(result.calories)}</span> kcal a day</h2><p>{result.rate ? pace(round(result.rate, 0.01)) : 'To stay the same weight'}</p></> : <><h2 className="is-waiting">{NEEDS[need]}</h2><p>Your target appears here as soon as everything is filled in.</p></>}</div>
        {result ? <>
          {result.limited && result.maintenance > result.calories && <p className="calories-note" role="status">This stops at 1,200 kcal. Going lower should only be done with a doctor or dietitian, so the pace is slower than you asked for.</p>}
          {result.limited && result.maintenance <= result.calories && <p className="calories-note" role="status">You already need so little that eating less isn’t advised without a doctor or dietitian.</p>}
          {result.tooLight && <p className="calories-note" role="status">Your weight is below the healthy range for your height, so this shows what keeps it steady instead. A doctor can help if you want to change it.</p>}
          <MacroBar result={result} onSplit={(split) => set({ split })} />
          <div className="split-choice"><Choice label="Macro split" options={SPLITS} value={own ? 'own' : plan.split} onChange={(split) => set({ split })} /><p>{own ? 'Your own split. ' : ''}Drag the edges between the plates to change it.</p></div>
          <table className="macro-table"><caption className="sr-only">Macros a day</caption><thead><tr><th scope="col">Macro</th><th scope="col">Grams</th><th scope="col">Calories</th><th scope="col">Share</th></tr></thead><tbody>{MACROS.map(([id, name]) => <tr key={id}><th scope="row"><i className={`is-${id}`} />{name}</th><td>{result.macros[id].grams} g</td><td>{formatNumber(result.macros[id].calories)}</td><td>{result.macros[id].percent}%</td></tr>)}</tbody></table>
          <p className="hint">That is {formatNumber(result.macros.protein.perKg)} g of protein for each kg you weigh. Most people who train do well on 1.4 to 2 g.</p>

          <h3>Where the number comes from</h3>
          <dl className="calories-sum"><div><dt>Your body at rest</dt><dd>{formatNumber(result.resting)}</dd></div><div><dt>Moving and training</dt><dd>+ {formatNumber(result.maintenance - result.resting)}</dd></div>{change !== 0 && <div><dt>{change < 0 ? 'Eating less to lose weight' : 'Eating more to gain'}</dt><dd>{change < 0 ? '−' : '+'} {formatNumber(Math.abs(change))}</dd></div>}<div><dt>Your day</dt><dd>{formatNumber(result.calories)} kcal</dd></div></dl>

          <div className="meals-head"><h3>Split over meals</h3><Choice label="Meals a day" options={[2, 3, 4, 5, 6].map((count) => [count, String(count)])} value={plan.meals} onChange={(count) => set({ meals: count })} /></div>
          <ul className="meals">{Array.from({ length: plan.meals }, (_, index) => <li key={index}><strong>Meal {index + 1}</strong><span>{meals.map(([name, grams]) => `${name} ${grams[index]} g`).join(', ')}</span></li>)}</ul>
        </> : <div className="macro-bar is-empty" aria-hidden="true"><div className="macro-plates" /></div>}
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
