import { useRef, useState } from 'react'
import { Chart, Empty } from './components'
import { exerciseTrend, formatDate, formatLoad, formatNumber } from './lib'
import { Load } from './Load'
import { loadCaption } from './load'

export function Progress({ sessions, personalRecords, onStart }) {
  const [selection, setSelection] = useState(''); const detail = useRef(null)
  const best = personalRecords.find((p) => p.name === selection) || personalRecords.reduce((top, p) => !top || p.weight > top.weight ? p : top, null)
  if (!best) return <><div className="page-head"><h1>Progress</h1></div><Empty title="No records yet" action={<button className="button primary" onClick={onStart}>Start a workout</button>}>Your first completed sets become your personal records.</Empty></>
  const points = exerciseTrend(sessions, best.name); const caption = loadCaption(best.name, best.weight)
  function choose(name) { setSelection(name); if (window.matchMedia('(max-width: 900px)').matches) detail.current.scrollIntoView({ block: 'start' }) }
  return <div className="progress">
    <section className="record" ref={detail} aria-live="polite">
      <h1>{best.name}</h1>
      <div className="platform"><Load key={best.name} name={best.name} weight={best.weight} labels /></div>
      <dl className="record-numbers">
        <div><dt>Best completed set</dt><dd>{formatLoad(best.weight)} <span>× {best.reps}</span></dd></div>
        <div><dt>Latest daily best</dt><dd>{formatLoad(points.at(-1)?.value || 0)}</dd></div>
        <div><dt>Estimated one-rep max</dt><dd>{best.estimate === null ? 'None' : `${formatNumber(best.estimate)} kg`}</dd></div>
      </dl>
      {caption && <p className="hint">Best set: {caption}</p>}
      <h2>Heaviest set per day</h2>
      <Chart points={points} label={best.name} height={280} />
      <p className="hint">The one-rep max uses the Epley formula on sets of 1–10 reps. It is an estimate, not a recommendation to attempt that weight. Zero weight means a bodyweight or unweighted exercise, and its volume is recorded as zero.</p>
    </section>
    <section className="records" aria-label="Personal records"><h2>Personal records</h2>
      <ul>{personalRecords.map((p) => <li key={p.name}><button aria-pressed={p === best} onClick={() => choose(p.name)}><Load end name={p.name} weight={p.weight} /><span><strong>{p.name}</strong><small>{formatDate(p.date)}</small></span><b>{formatLoad(p.weight)} <small>× {p.reps}</small></b></button></li>)}</ul>
    </section>
  </div>
}
