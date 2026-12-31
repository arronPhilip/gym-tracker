import { useRef, useState } from 'react'
import { Chart, Choice, Empty, Icon } from './components'
import { isTimed, timeOf } from './exercises'
import { amount, formatDate, formatLoad, formatNumber, isUnloaded, setWords } from './lib'
import { Load } from './Load'
import { loadCaption } from './load'
import { describeChange, exerciseDays, inPeriod, metricPoints, METRICS, metricsFor, PERIODS } from './progress'
import { nameMatches } from './search'
import './insight.css'

const FEW_ROWS = 6
/** The list gets a search field once it is longer than this. */
const LONG_LIST = 8
const PERIOD_WORDS = { 3: 'the last 3 months', 12: 'the last year' }

/** The same days as the chart, newest first, for reading instead of pointing. */
function DayTable({ days, name, metric }) {
  const [all, setAll] = useState(false); const counted = ['reps', 'time', 'minutes'].includes(metric), lifted = !counted && !isTimed(name)
  const rows = [...days].reverse(); const shown = all ? rows : rows.slice(0, FEW_ROWS)
  return <div className="day-table">
    <table data-metric={metric}>
      <caption>Best sets by day</caption>
      <thead><tr><th scope="col">Date</th><th scope="col">{counted ? METRICS[metric].label : 'Heaviest set'}</th>{lifted && <><th scope="col" className="of-estimate">Estimated max</th><th scope="col" className="of-volume">Volume</th></>}</tr></thead>
      <tbody>{shown.map((day) => <tr key={day.date}><th scope="row">{formatDate(day.date)}</th><td>{counted ? METRICS[metric].format(day.mostReps) : setWords(name, day)}</td>{lifted && <><td className="of-estimate">{day.estimate === null ? 'None' : METRICS.estimate.format(day.estimate)}</td><td className="of-volume">{METRICS.volume.format(day.volume)}</td></>}</tr>)}</tbody>
    </table>
    {rows.length > FEW_ROWS && <button className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer days' : `Show all ${rows.length} days`}</button>}
  </div>
}

export function Progress({ sessions, personalRecords, onStart }) {
  const [selection, setSelection] = useState(''); const [wanted, setWanted] = useState('weight'); const [months, setMonths] = useState(0); const [search, setSearch] = useState('')
  const detail = useRef(null)
  const best = personalRecords.find((p) => p.name === selection) || personalRecords.reduce((top, p) => !top || p.weight > top.weight ? p : top, null)
  const all = best ? exerciseDays(sessions, best.name) : []
  if (!best) return <><div className="page-head"><h1>Progress</h1></div><Empty title="No records yet" action={<button className="button primary" onClick={onStart}>Start a workout</button>}>Your first completed sets become your personal records.</Empty></>

  const timed = timeOf(best.name); const metrics = metricsFor(all, timed); const metric = metrics.includes(wanted) ? wanted : metrics[0]; const { title, format, whole } = METRICS[metric]
  const days = inPeriod(all, months); const points = metricPoints(days, metric); const latest = all.at(-1); const weighted = metrics[0] === 'weight'
  const when = months ? `in ${PERIOD_WORDS[months]}` : 'so far'
  const change = describeChange(points, format) || (points.length ? `One day ${when}, so there is no change to show yet.` : '')
  const empty = days.length ? `You have no weighted sets of 1 to 10 reps ${months ? when : 'yet'}, so there is nothing to estimate from.` : `You have not logged this exercise ${when}. The last time was ${formatDate(latest.date)}.`
  const caption = loadCaption(best.name, best.weight)
  const matching = personalRecords.filter((p) => nameMatches(p.name, search))
  function choose(next) { setSelection(next); if (window.matchMedia('(max-width: 900px)').matches) detail.current.scrollIntoView({ block: 'start' }) }

  return <div className="progress">
    <section className="record" ref={detail}>
      <h1>{best.name}</h1>
      <div className="platform"><Load key={best.name} name={best.name} weight={best.weight} labels /></div>
      <dl className="record-numbers">
        {weighted ? <>
          <div><dt>Best completed set</dt><dd>{formatLoad(best.weight)} <span>× {amount(best.name, best.reps)}</span></dd></div>
          <div><dt>Latest daily best</dt><dd>{formatLoad(latest.weight)}</dd></div>
          {!timed && <div><dt>Estimated one-rep max</dt><dd>{best.estimate === null ? 'None' : `${formatNumber(best.estimate)} kg`}</dd></div>}
        </> : <>
          <div><dt>{timed ? 'Longest set' : 'Most reps in one set'}</dt><dd>{amount(best.name, best.reps)}{!isUnloaded(best.name) && <> <span>at bodyweight</span></>}</dd></div>
          <div><dt>Latest daily best</dt><dd>{amount(best.name, latest.mostReps)} <span>on {formatDate(latest.date)}</span></dd></div>
        </>}
      </dl>
      {caption && <p className="hint">Best set: {caption}</p>}

      <div className="chart-controls">
        {metrics.length > 1 && <Choice label="Measure" options={metrics.map((id) => [id, METRICS[id].label])} value={metric} onChange={setWanted} />}
        <Choice label="Period" options={PERIODS} value={months} onChange={setMonths} />
      </div>
      <div className="chart-head"><h2>{title}</h2><p role="status"><span className="sr-only">{best.name}. </span>{change}</p></div>
      <Chart key={`${best.name}:${metric}:${months}`} points={points} label={best.name} height={280} format={format} whole={whole} dated empty={empty} description={points.length ? `${best.name}, ${title.toLowerCase()}, ${points.length} ${points.length === 1 ? 'day' : 'days'} ${when}. ${change.replace(/[^.]$/, '$&.')} The table below lists the days.` : undefined} />
      {days.length > 0 && <DayTable key={`${best.name}:${months}`} days={days} name={best.name} metric={metric} />}
      <p className="hint">{weighted && timed ? `A set of this exercise is measured in ${timed}, so it has no one-rep max and no volume.` : weighted ? 'The one-rep max uses the Epley formula on sets of 1 to 10 reps. It is an estimate, not a recommendation to attempt that weight. Volume is weight times reps, added up over the completed sets of a day.' : isUnloaded(best.name) ? `A set of this exercise is measured in ${timed || 'reps'}.` : `You logged this exercise without weight, so it is measured in ${timed || 'reps'}. Add weight to a set and the weight ${timed ? 'chart appears' : 'charts appear'} here.`}</p>
    </section>
    <section className="records" aria-label="Personal records"><h2>Personal records</h2>
      {personalRecords.length > LONG_LIST && <label className="search"><Icon name="search" /><input type="search" aria-label="Search personal records" placeholder="Search your exercises" value={search} onChange={(event) => setSearch(event.target.value)} /></label>}
      {!matching.length && <p className="quiet-text" role="status">No exercise you logged matches that name.</p>}
      <ul>{matching.map((p) => <li key={p.name}><button aria-pressed={p === best} onClick={() => choose(p.name)}><Load end name={p.name} weight={p.weight} /><span><strong>{p.name}</strong><small>{formatDate(p.date)}</small></span><b>{formatLoad(p.weight)} <small>× {amount(p.name, p.reps)}</small></b></button></li>)}</ul>
    </section>
  </div>
}
