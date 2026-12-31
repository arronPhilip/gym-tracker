import { useId } from 'react'
import { findExercise, pictureOf } from './exercises'
import { equipment, platesPerSide } from './load'

// Drawn to scale in millimetres: a 2.2 m bar and 450 mm plates, seen side-on.
const SIZE = { 25: [450, 56], 20: [450, 50], 15: [400, 44], 10: [325, 36], 5: [230, 28], 2.5: [190, 22], 1.25: [160, 18] }
const FLOOR = 470; const AXIS = FLOOR - 225; const SLEEVE = 415; const LEFT = 445; const RIGHT = 1815

function Gradients({ id }) {
  return <defs>
    <linearGradient id={`${id}round`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset=".14" stopColor="#fff" stopOpacity=".42" /><stop offset=".36" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#000" stopOpacity=".1" /><stop offset="1" stopColor="#000" stopOpacity=".52" /></linearGradient>
    <linearGradient id={`${id}edge`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".34" /><stop offset=".16" stopColor="#000" stopOpacity="0" /><stop offset=".84" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></linearGradient>
    <linearGradient id={`${id}steel`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d868c" /><stop offset=".22" stopColor="#f4f6f7" /><stop offset=".45" stopColor="#b4bcc1" /><stop offset=".8" stopColor="#626b71" /><stop offset="1" stopColor="#3c4348" /></linearGradient>
    <pattern id={`${id}knurl`} width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9 9 0M0 0l9 9" stroke="#1b2024" strokeOpacity=".42" strokeWidth="1.6" /></pattern>
    <radialGradient id={`${id}shade`}><stop offset="0" stopColor="#000" stopOpacity=".5" /><stop offset=".6" stopColor="#000" stopOpacity=".2" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
  </defs>
}

function Solid({ id, x, y, width, height, fill, radius = 9 }) {
  return <>{[fill, `url(#${id}round)`, `url(#${id}edge)`].map((paint) => <rect key={paint} x={x} y={y} width={width} height={height} rx={radius} fill={paint} />)}</>
}

function Bar({ id, plates, labels }) {
  const total = plates.reduce((sum, plate) => sum + SIZE[plate][1] + 3, 0)
  const squeeze = Math.min(1, (SLEEVE - 30) / (total || 1))
  const placed = plates.map((plate, index) => ({ plate, offset: plates.slice(0, index).reduce((sum, item) => sum + (SIZE[item][1] + 3) * squeeze, 0), width: SIZE[plate][1] * squeeze }))
  // The bar rests on its largest plates, or on the floor when it is empty.
  const drop = 225 - (plates.length ? SIZE[plates[0]][0] / 2 : 40)
  const reach = placed.length ? placed.at(-1).offset + placed.at(-1).width : 0
  return <>
    {reach > 0 && [LEFT - reach / 2, RIGHT + reach / 2].map((x) => <ellipse key={x} cx={x} cy={FLOOR + 2} rx={reach / 2 + 70} ry="17" fill={`url(#${id}shade)`} />)}
    <g className="bar" style={{ transform: `translateY(${drop}px)` }}>
    <rect x={LEFT} y={AXIS - 14} width={RIGHT - LEFT} height="28" fill={`url(#${id}steel)`} />
    {[[LEFT + 60, 420], [1040, 180], [RIGHT - 480, 420]].map(([x, width]) => <rect key={x} x={x} y={AXIS - 14} width={width} height="28" fill={`url(#${id}knurl)`} />)}
    {[LEFT - SLEEVE, RIGHT].map((x) => <rect key={x} x={x} y={AXIS - 25} width={SLEEVE} height="50" rx="5" fill={`url(#${id}steel)`} />)}
    {[LEFT, RIGHT - 30].map((x) => <rect key={x} x={x} y={AXIS - 40} width="30" height="80" rx="6" fill={`url(#${id}steel)`} />)}
    {[-1, 1].map((side) => placed.map(({ plate, offset, width }, index) => {
      const height = SIZE[plate][0]; const x = side > 0 ? RIGHT + offset : LEFT - offset - width
      return <g key={`${side}:${index}:${plate}`} className={`plate ${side > 0 ? 'from-right' : 'from-left'}`} style={{ animationDelay: `${index * 35}ms` }}>
        <Solid id={id} x={x} y={AXIS - height / 2} width={width} height={height} fill={`var(--plate-${String(plate).replace('.', '-')})`} />
        {labels && width > 30 && <text x={x + width / 2} y={AXIS} transform={`rotate(-90 ${x + width / 2} ${AXIS})`} textAnchor="middle" dominantBaseline="central" className={plate === 15 ? 'on-light' : ''}>{plate}</text>}
      </g>
    }))}
    </g>
  </>
}

function Dumbbell({ id, weight, resting }) {
  const grow = Math.min(1, weight / 50); const height = 105 + grow * 110; const width = 62 + grow * 62; const axis = resting ? 246 - height / 2 : 122
  return <>
    <ellipse cx="830" cy={axis + height / 2 + 1} rx={width + 120} ry="9" fill={`url(#${id}shade)`} />
    <rect x="750" y={axis - 16} width="160" height="32" fill={`url(#${id}steel)`} /><rect x="762" y={axis - 16} width="136" height="32" fill={`url(#${id}knurl)`} />
    {[755 - width, 905].map((x) => <Solid key={x} id={id} x={x} y={axis - height / 2} width={width} height={height} fill="var(--rubber)" radius={16} />)}
    {[755 - width - 9, 905 + width].map((x) => <rect key={x} x={x} y={axis - height * .3} width="9" height={height * .6} rx="3" fill={`url(#${id}steel)`} />)}
  </>
}

function Stack({ id, weight }) {
  const step = weight <= 100 ? 5 : 10; const lifted = Math.max(1, Math.min(20, Math.round(weight / step)))
  return <>
    <ellipse cx="830" cy="238" rx="210" ry="7" fill={`url(#${id}shade)`} />
    {[735, 915].map((x) => <rect key={x} x={x} y="0" width="10" height="236" fill={`url(#${id}steel)`} />)}
    <rect x="826" y="0" width="8" height="20" fill="var(--rubber)" />
    {Array.from({ length: 20 }, (_, index) => { const y = (index < lifted ? 4 : 15) + index * 11; return <g key={index} opacity={index < lifted ? 1 : .38}><rect x="690" y={y} width="280" height="9.6" rx="2" fill="var(--rubber)" /><rect x="690" y={y} width="280" height="2.4" rx="1.2" fill="#fff" opacity=".22" /></g> })}
    <rect x="905" y={5 + (lifted - 1) * 11} width="105" height="7.5" rx="3.5" fill="var(--plate-15)" /><circle cx="1012" cy={8.8 + (lifted - 1) * 11} r="9" fill="var(--plate-15)" />
  </>
}

/** A weight drawn on the equipment the exercise uses, or a picture of the exercise when there is no weight to draw. `end` crops to one side for small sizes. Decorative: always pair it with text. */
export function Load({ name = '', weight = 0, plates, end = false, labels = false, className = '' }) {
  const id = useId().replaceAll(':', '')
  const kind = plates ? 'bar' : equipment(name, weight)
  const known = kind === 'none' && findExercise(name)
  if (kind === 'none') return known ? <img className={`load-picture ${className}`} src={pictureOf(known.name)} alt="" width="480" height="270" loading="lazy" decoding="async" /> : null
  const wide = kind === 'bar' || kind === 'body'
  const viewBox = wide ? (end ? '1640 5 600 490' : '0 0 2260 500') : '590 0 480 248'
  return <svg className={`load ${wide ? '' : 'is-compact'} ${className}`} viewBox={viewBox} aria-hidden="true">
    <Gradients id={id} />
    {kind === 'bar' && <Bar id={id} plates={plates || platesPerSide(weight).plates} labels={labels} />}
    {kind === 'dumbbell' && <Dumbbell id={id} weight={weight} resting={!end} />}
    {kind === 'stack' && <Stack id={id} weight={weight} />}
    {kind === 'body' && <><rect x="0" y="228" width="2260" height="34" fill={`url(#${id}steel)`} />{[190, 820, 1230, 1860].map((x) => <rect key={x} x={x} y="225" width="210" height="40" rx="10" fill="var(--rubber)" />)}</>}
  </svg>
}
