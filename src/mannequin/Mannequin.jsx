import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components'
import { muscles } from './anatomy'
import { progressAt, repSeconds } from './poses'

const TURN = Math.PI / 4
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const list = (words) => words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]

/** An animated 3D figure doing one exercise. The 3D code is only downloaded when this is shown. */
export function Mannequin({ name }) {
  const canvas = useRef(null); const figure = useRef(null); const phase = useRef(0); const grab = useRef(null)
  const [state, setState] = useState('loading'); const [playing, setPlaying] = useState(() => !reducedMotion()); const [slow, setSlow] = useState(false)
  const redraw = () => figure.current?.show(progressAt(phase.current))

  useEffect(() => {
    let stopped = false; let observer; const element = canvas.current
    import('./scene.js').then(({ createMannequin }) => {
      if (stopped) return
      const made = createMannequin(element, name); figure.current = made
      const fit = () => { if (!element.clientWidth) return; made.resize(element.clientWidth, element.clientHeight); redraw() }
      observer = new ResizeObserver(fit); observer.observe(element); fit(); setState('ready')
    }).catch(() => { if (!stopped) setState('failed') })
    return () => { stopped = true; observer?.disconnect(); figure.current?.dispose(); figure.current = null }
  }, [name])

  useEffect(() => {
    if (state !== 'ready' || !playing) return
    let last; let frame
    const step = (now) => {
      // A hidden tab stops asking for frames, so never jump ahead by more than a moment.
      phase.current = (phase.current + Math.min(100, now - (last ?? now)) / 1000 / repSeconds(name) * (slow ? 0.4 : 1)) % 1
      last = now; redraw(); frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [state, playing, slow, name])

  const turn = (dx, dy = 0) => { figure.current?.rotate(dx, dy); if (!playing) redraw() }
  const drag = (event) => { if (!grab.current) return; turn(event.clientX - grab.current[0], event.clientY - grab.current[1]); grab.current = [event.clientX, event.clientY] }
  const { main, helping } = muscles(name)
  if (state === 'failed') return <p className="mannequin-failed" role="status">The 3D mannequin could not be shown on this device. The video still works.</p>
  return <div className="mannequin">
    <canvas ref={canvas} role="img" aria-label={`3D mannequin showing the ${name.toLowerCase()}`} onPointerDown={(e) => { grab.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={drag} onPointerUp={() => { grab.current = null }} onPointerCancel={() => { grab.current = null }} />
    {state === 'loading' && <p role="status">Loading the mannequin…</p>}
    <div className="mannequin-controls">
      <button type="button" onClick={() => setPlaying(!playing)}><Icon name={playing ? 'pause' : 'play'} size={18} />{playing ? 'Pause' : 'Play'}</button>
      <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>Slow</button>
      <button type="button" onClick={() => turn(-TURN / 0.009)}><Icon name="turn" size={18} />Turn</button>
    </div>
    <p className="mannequin-note"><span><i aria-hidden="true" />Main muscles in red: {list(main)}.</span>{helping.length > 0 && <span><i className="is-helping" aria-hidden="true" />Helping in a lighter shade: {list(helping)}.</span>}<span>Drag to look around.</span></p>
  </div>
}
