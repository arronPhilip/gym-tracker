import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components'
import { isStretch } from '../exercises'
import { listWords } from '../lib'
import { muscles } from '../works'
import { loadFigure } from './figure'
import { reducedMotion, TURN, useMotion, useSeen } from './motion'
import { moment, repSeconds } from './poses'

/** An animated 3D figure doing one exercise. The 3D code is only downloaded when this is shown. */
export function Mannequin({ name }) {
  const canvas = useRef(null); const figure = useRef(null); const time = useRef({ phase: 0, seconds: 0 })
  const [state, setState] = useState('loading'); const [playing, setPlaying] = useState(() => !reducedMotion()); const [slow, setSlow] = useState(false)
  const onScreen = useSeen(canvas)
  const motion = useMotion(figure, {
    running: state === 'ready' && playing && onScreen,
    draw(passed) {
      const at = time.current; at.seconds += passed; at.phase = (at.phase + passed / repSeconds(name) * (slow ? 0.4 : 1)) % 1
      const { k, life } = moment(name, at.phase, at.seconds); figure.current?.show(k, life)
    },
  })

  useEffect(() => {
    let stopped = false; let observer; const element = canvas.current
    loadFigure().then((build) => {
      if (stopped) return
      const made = build(element, name); figure.current = made
      const fit = () => { if (!element.clientWidth) return; made.resize(element.clientWidth, element.clientHeight); const { k, life } = moment(name, time.current.phase, time.current.seconds); made.show(k, life) }
      observer = new ResizeObserver(fit); observer.observe(element); fit(); setState('ready'); motion.wake()
    }).catch(() => { if (!stopped) setState('failed') })
    return () => { stopped = true; observer?.disconnect(); figure.current?.dispose(); figure.current = null }
  }, [name, motion])

  const { main, helping, steady } = muscles(name); const stretch = isStretch(name)
  if (state === 'failed') return <p className="mannequin-failed" role="status">The 3D mannequin could not be shown on this device. The video still works.</p>
  return <div className="mannequin">
    <canvas ref={canvas} role="img" aria-label={`3D mannequin showing the ${name.toLowerCase()}`} {...motion.handlers} />
    {state === 'loading' && <p role="status">Loading the mannequin…</p>}
    <div className="mannequin-controls">
      <button type="button" onClick={() => setPlaying(!playing)}><Icon name={playing ? 'pause' : 'play'} size={18} />{playing ? 'Pause' : 'Play'}</button>
      <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>Slow</button>
      <button type="button" onClick={() => motion.turn(TURN)}><Icon name="turn" size={18} />Turn</button>
    </div>
    <p className="mannequin-note"><span><i aria-hidden="true" />{stretch ? 'Stretched' : 'Main muscles'} in red: {listWords(main)}.</span>{helping.length > 0 && <span><i className="is-helping" aria-hidden="true" />{stretch ? 'Stretched a little' : 'Helping'} in a lighter shade: {listWords(helping)}.</span>}{steady.length > 0 && <span><i className="is-steady" aria-hidden="true" />Holding you steady, in the palest shade: {listWords(steady)}.</span>}<span>Drag to look around.</span></p>
  </div>
}
