import { useEffect, useRef, useState } from 'react'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** 45 degrees, in pixels of dragging. */
export const TURN = -Math.PI / 4 / 0.009
const TAP = 6 // pixels a finger may slip and still count as a tap

/** True while the element is within `margin` of the window. With `once` it stays true after the first time. */
export function useSeen(ref, margin = '0px', once = false) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { setSeen(entry.isIntersecting); if (once && entry.isIntersecting) observer.disconnect() }, { rootMargin: margin })
    observer.observe(ref.current); return () => observer.disconnect()
  }, [ref, margin, once])
  return seen
}

export function createMotion(figure, options) {
  let frame = 0, last = 0, drawn = 0, measure = false, busy = false, waiting = 0, held = null, spin = 0, slow = 0
  const step = (now) => {
    const made = figure.current; if (!made) { frame = 0; last = 0; return }
    // A hidden tab stops asking for frames, so never jump ahead by more than a moment.
    const { running, calm, draw } = options.current; const passed = last ? Math.min(100, now - last) : 0
    if (measure) { made.pace(now - last); slow = now - last > 100 ? slow + 1 : 0; if (slow === 20) options.current.onSlow?.() }
    if (!held && spin) { made.rotate(spin * passed / 1000, 0); spin *= Math.exp(-passed / 220); if (Math.abs(spin) < 6) spin = 0 }
    const turning = made.ease(passed / 1000, reducedMotion() ? 1000 : held ? 20 : 8) || spin !== 0
    last = now; if (running) waiting += passed
    measure = turning || busy || !calm || now - drawn > 30
    if (measure) { busy = draw(waiting / 1000, now) === true; waiting = 0; drawn = now }
    if (running || turning || busy) frame = requestAnimationFrame(step); else { frame = 0; last = 0; measure = false }
  }
  const wake = () => { busy = true; if (!frame && figure.current) frame = requestAnimationFrame(step) }
  const turn = (dx, dy = 0) => { figure.current?.rotate(dx, dy); wake() }
  return {
    /** Draws the figure again on the next frame, and goes on for as long as something moves. */
    wake, turn,
    stop() { cancelAnimationFrame(frame); frame = 0; last = 0; measure = false },
    handlers: {
      onPointerDown(event) { if (held) return; spin = 0; held = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0, trail: [] }; event.currentTarget.setPointerCapture(event.pointerId) },
      onPointerMove(event) {
        if (held?.id !== event.pointerId) return
        const dx = event.clientX - held.x, dy = event.clientY - held.y; held.x = event.clientX; held.y = event.clientY; held.moved += Math.abs(dx) + Math.abs(dy)
        if (held.moved > TAP) { held.trail.push([event.timeStamp, dx]); turn(dx, dy) }
      },
      onPointerUp(event) {
        if (held?.id !== event.pointerId) return
        const { moved, trail } = held; held = null
        if (moved <= TAP) { options.current.onTap?.(event); return }
        const speed = trail.reduce((sum, [at, dx]) => event.timeStamp - at < 90 ? sum + dx : sum, 0) / 0.09
        if (Math.abs(speed) > 60 && !reducedMotion()) { spin = Math.max(-1100, Math.min(1100, speed)); wake() }
      },
      onPointerCancel(event) { if (held?.id === event.pointerId) held = null },
    },
  }
}

/**
 * Moves a 3D figure: on its own while `running`, and by hand at any time.
 * A drag is followed closely but never jerkily, and a flick keeps the figure turning for a moment.
 * `draw` gets the seconds that passed, or 0 while the figure's own movement is paused, and the time of the frame. It returns true while something else still changes.
 * With `calm`, a figure that hardly moves is drawn half as often, which saves the battery.
 * `onSlow` is called when the device can't keep up even with fewer pixels: twenty frames in a row took more than a tenth of a second.
 */
export function useMotion(figure, options) {
  const latest = useRef(options); useEffect(() => { latest.current = options })
  const [motion] = useState(() => createMotion(figure, latest)); const { running } = options
  useEffect(() => { if (running) motion.wake() }, [motion, running])
  useEffect(() => () => motion.stop(), [motion])
  return motion
}
