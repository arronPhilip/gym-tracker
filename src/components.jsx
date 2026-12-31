import { useEffect, useId, useRef, useState } from 'react'
import { formatDate, formatNumber } from './lib'
import { LARGE_MARK, MARK_BOX, SMALL_MARK } from './mark'
const paths = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  dumbbell: <><path d="m6 6 12 12M5 3l-2 2 4 4 2-2m6 10 2-2 4 4-2 2M3 10l7-7m4 18 7-7" /></>,
  chart: <><path d="M4 3v17h17M7 14l4-5 4 3 5-7" /></>,
  history: <><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v5l3 2" /></>,
  book: <><path d="M4 4h13a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3zm0 14a3 3 0 0 1 3-3h13M8 8h8" /></>,
  weight: <><path d="M4 6h16v15H4zM8 6a4 4 0 0 1 8 0M12 11l2 3" /></>,
  flame: <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 1.5-2 .5-6 2-9.5z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  check: <path d="m5 12 4 4L19 6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  trophy: <><path d="M8 3h8v6a4 4 0 0 1-8 0zM8 5H4v3a4 4 0 0 0 5 4m7-7h4v3a4 4 0 0 1-5 4M12 13v7m-4 1h8" /></>,
  download: <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />,
  trash: <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />,
  edit: <><path d="m4 15-1 6 6-1L20 9l-5-5zM13 6l5 5" /></>,
  play: <path d="M8 5v14l11-7z" fill="currentColor" />,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="3.2" />,
  turn: <path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5" />,
  minus: <path d="M5 12h14" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  search: <><circle cx="10" cy="10" r="6" /><path d="m15 15 6 6" /></>,
}
export function Icon({ name, size = 20, ...props }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name] || paths.dumbbell}</svg> }
/** The logo and the name. `stacked` puts a larger logo above the name, for screens with little else on them. */
export function Brand({ onClick, stacked = false }) {
  const { body, stripes: [stripe, second], width } = stacked ? LARGE_MARK : SMALL_MARK
  return <a className={stacked ? 'brand is-stacked' : 'brand'} href="/" onClick={onClick}>
    <svg viewBox={MARK_BOX} aria-hidden="true" fill="none" strokeWidth={width}><path d={body} fill="currentColor" /><path className="brand-stripe" d={stripe} />{second && <path d={second} stroke="currentColor" />}</svg>
    <span>Torsa</span>
  </a>
}
export function Empty({ title, children, action }) { return <div className="empty"><h3>{title}</h3><p>{children}</p>{action}</div> }
export function Modal({ title, children, onClose, wide = false }) {
  const ref = useRef(null); const titleId = useId()
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close() }, [])
  return <dialog ref={ref} className={wide ? 'is-wide' : undefined} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}><div className="modal-head"><h2 id={titleId}>{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>{children}</dialog>
}
const DAY = 86400000
const time = (date) => new Date(`${date}T12:00:00`).getTime()
const shortDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
function niceTicks(low, high, whole) {
  const rough = whole ? Math.max(1, (high - low) / 3) : (high - low) / 3; const power = 10 ** Math.floor(Math.log10(rough)); const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough && (!whole || Number.isInteger(n)))
  const ticks = []; for (let value = Math.max(0, Math.floor(low / step) * step); value < high + step; value += step) ticks.push(value)
  return ticks
}
/** Buttons where one is always chosen, such as a period. `options` holds [value, label] pairs. */
export function Choice({ label, options, value, onChange }) { return <div className="choice" role="group" aria-label={label}>{options.map(([option, name]) => <button type="button" key={option} aria-pressed={option === value} onClick={() => onChange(option)}>{name}</button>)}</div> }
/**
 * `format` writes a value with its unit, `whole` keeps the scale to whole numbers, `dated` adds years to the dates
 * and `description` replaces the point-by-point text for screen readers where a table already gives it.
 */
export function Chart({ points, unit = 'kg', label = 'Progress', height = 250, empty = 'Complete a set to start this chart.', format = (value) => `${formatNumber(value)} ${unit}`, whole = false, dated = false, description }) {
  const box = useRef(null); const [width, setWidth] = useState(0); const [active, setActive] = useState(null)
  useEffect(() => { const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width)); observer.observe(box.current); return () => observer.disconnect() }, [])
  if (!points.length) return <div ref={box} className="chart-empty" style={{ minHeight: height }}><p>{empty}</p></div>
  const values = points.map((p) => p.value); const spread = Math.max(...values) - Math.min(...values) || Math.max(4, values[0] * .1)
  const ticks = niceTicks(Math.max(0, Math.min(...values) - spread * .1), Math.max(...values) + spread * .1, whole)
  const widest = Math.max(...ticks.map((tick) => formatNumber(tick).length)); const day = dated ? formatDate : shortDate
  const left = widest > 5 ? 14 + widest * 7.5 : 44, right = 20, top = 34, bottom = 30; const low = ticks[0], high = ticks.at(-1)
  const start = time(points[0].date), span = Math.max(DAY, time(points.at(-1).date) - start)
  const spots = points.map((p) => ({ ...p, x: points.length === 1 ? (left + width - right) / 2 : left + (time(p.date) - start) / span * (width - left - right), y: top + (high - p.value) / (high - low) * (height - top - bottom) }))
  const shown = spots[active ?? spots.length - 1] || spots.at(-1)
  function follow(event) { const x = event.clientX - box.current.getBoundingClientRect().left; setActive(spots.reduce((best, spot, index) => Math.abs(spot.x - x) < Math.abs(spots[best].x - x) ? index : best, 0)) }
  const anchor = shown.x > width - 90 ? 'end' : shown.x < 110 ? 'start' : 'middle'
  return <div className="chart" ref={box} style={{ minHeight: height }}>{width > 0 && <svg width={width} height={height} role="img" aria-label={description || `${label}: ${points.map((p) => `${formatDate(p.date)} ${format(p.value)}`).join('; ')}`} onPointerMove={follow} onPointerDown={follow} onPointerLeave={() => setActive(null)}>
    {ticks.map((tick) => { const y = top + (high - tick) / (high - low) * (height - top - bottom); return <g key={tick}><line x1={left} x2={width - right} y1={y} y2={y} className="chart-grid" /><text x={left - 10} y={y + 4} textAnchor="end">{formatNumber(tick)}</text></g> })}
    <path d={spots.map((spot, index) => `${index ? 'L' : 'M'}${spot.x},${spot.y}`).join(' ')} className="chart-line" />
    {spots.length <= 30 && spots.map((spot) => <circle key={spot.date} cx={spot.x} cy={spot.y} r="3" className="chart-dot" />)}
    {active !== null && <line x1={shown.x} x2={shown.x} y1={top} y2={height - bottom} className="chart-guide" />}
    <circle cx={shown.x} cy={shown.y} r="6.5" className="chart-active" />
    <text x={anchor === 'end' ? shown.x + 7 : anchor === 'start' ? shown.x - 7 : shown.x} y={Math.max(14, shown.y - 16)} textAnchor={anchor} className="chart-value">{format(shown.value)}{active !== null ? `, ${day(shown.date)}` : ''}</text>
    <text x={spots.length === 1 ? spots[0].x : left} y={height - 6} textAnchor={spots.length === 1 ? 'middle' : 'start'}>{day(points[0].date)}</text>{points.length > 1 && <text x={width - right} y={height - 6} textAnchor="end">{day(points.at(-1).date)}</text>}
  </svg>}</div>
}
