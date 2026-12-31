// Carves the muscle anatomy head the mannequin wears and saves it as src/mannequin/head.bin. Run `npm run head` after changing the shape.
// Working the shape out takes seconds, so visitors download the result instead: how far the surface is from the middle of the head in every direction, and how far the point lies inside a muscle.
import { writeFile } from 'node:fs/promises'
import { AROUND, direction, MIDDLE, RINGS, STEP } from '../src/mannequin/head.js'

// The head is made of simple rounded shapes, in centimetres: x to the front, y up, z to the side, eyes at height 0.
const mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t)), step = (a, b, t) => { const s = clamp((t - a) / (b - a)); return s * s * (3 - 2 * s) }
const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
const cut = (a, b, k) => -join(-a, b, k)
const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz; const k = Math.hypot(a, b, c); const g = Math.hypot(a / rx, b / ry, c / rz); return g ? k * (k - 1) / g : -Math.min(rx, ry, rz) }
const rod = (x, y, z, [ax, ay, az, ar], [bx, by, bz, br]) => { const dx = bx - ax, dy = by - ay, dz = bz - az; const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - mix(ar, br, t) }

const EYE = [6.55, 0, 3.15]
function face(x, y, side) {
  const z = Math.abs(side)
  let d = egg(x, y, z, -1.1, 2.9, 0, 9.1, 8.1, 7.35)
  d = join(d, egg(x, y, z, 2.6, 2.2, 0, 6.3, 6.6, 6.5), 2)
  d = join(d, egg(x, y, z, 2.9, -4, 0, 5.3, 6.4, 5.2), 2.5)
  d = join(d, rod(x, y, z, [-0.6, -1.5, 5.6, 1.1], [0.4, -6.4, 5, 1.2]), 2.4)
  d = join(d, rod(x, y, z, [0.4, -6.4, 4.9, 1.2], [6.2, -10, 1.7, 1.35]), 2.2)
  d = join(d, egg(x, y, z, 6.8, -9.9, 0, 1.75, 1.5, 2), 1.4)
  d = join(d, egg(x, y, z, 3, -8, 0, 4, 2.2, 3.6), 2)
  d = join(d, rod(x, y, z, [6.3, -2.9, 3.9, 1], [1.4, -1.8, 5.9, 0.8]), 2.6)
  d = join(d, egg(x, y, z, 3.2, -4.8, 3.2, 3.4, 3.4, 2.5), 2.4)
  d = join(d, rod(x, y, z, [-3.4, -4.5, 0, 4.5], [-2.3, -9, 0, 4.2]), 2)
  d = join(d, egg(x, y, z, 6.3, -6.5, 0, 2.3, 2.4, 2.9), 1.6)
  // Eye sockets, then the brow and the nose over them
  d = cut(d, egg(x, y, z, 9.3, -0.1, 3.3, 2.3, 1.35, 2), 1.5)
  d = join(d, rod(x, y, z, [8.1, 1.75, 1.4, 0.7], [6.3, 2, 5, 0.55]), 1.3)
  d = join(d, rod(x, y, z, [8, 0.9, 0, 0.75], [9.9, -3.2, 0, 0.72]), 1.1)
  d = join(d, egg(x, y, z, 10, -3.7, 0, 1.05, 0.85, 0.95), 0.6)
  d = join(d, egg(x, y, z, 8.8, -4.1, 1.2, 1.05, 0.72, 0.62), 0.5)
  d = cut(d, egg(x, y, z, 9.5, -4.85, 0.6, 0.65, 0.5, 0.36), 0.35)
  // Closed eyes: the ball under the lid, and the line where the lids meet
  d = join(d, Math.hypot(x - EYE[0], y - EYE[1], z - EYE[2]) - 1.42, 0.4)
  if (x > 5) d += 0.11 * Math.exp(-(((y + 0.5 - 0.1 * (z - 3.15) ** 2) / 0.1) ** 2)) * (1 - step(1.1, 1.6, Math.abs(z - 3.15)))
  // Mouth
  d = join(d, rod(x, y, z, [8.55, -6.35, 0.35, 0.42], [7.5, -6.75, 2.3, 0.1]), 0.8)
  d = join(d, rod(x, y, z, [8.35, -7.35, 0, 0.55], [7.4, -7, 2.1, 0.1]), 0.8)
  if (x > 5) d += 0.16 * Math.exp(-(((y + 6.85 + 0.05 * Math.cos(z * 2.4)) / 0.13) ** 2)) * (1 - step(1.7, 2.9, z))
  d = cut(d, rod(x, y, z, [9.35, -5.2, 0, 0.22], [9.25, -5.9, 0, 0.25]), 0.5)
  d = cut(d, egg(x, y, z, 8.6, -8.5, 0, 0.7, 0.5, 1.6), 0.9)
  return d
}

function lips(x, y, side) { const z = Math.abs(side); return x > 6 ? 1 - step(0.7, 1.05, Math.hypot((y + 6.9) / 0.95, z / 2.3)) : 0 }

/** Muscles of the face: how far each point lies inside one, and the grooves of its fibres. */
function strand(x, y, side) {
  const z = Math.abs(side); let tone = 0.32, groove = 0
  // `inside` runs from 0 at the edge of a muscle to 1 in its middle, `across` counts its fibres.
  const lay = (inside, across) => { if (inside <= 0) return; const s = step(0, 0.35, inside); tone = mix(tone, 1, s); groove = mix(groove, 0.028 * Math.sin(across * 6.283) - 0.2 * step(0, 0.9, inside), s) + 0.07 * step(0, 0.1, inside) * step(0.3, 0.1, inside) }
  const oval = (a, b, p = 2) => 1 - (Math.abs(a) ** p + Math.abs(b) ** p)
  if (z > 3) lay(oval((x + 0.7) / 5.7, (y - 2.7) / 5, 2.3), Math.atan2(y + 3.6, x - 1.6) * 9) // temple
  if (x < -5) lay(oval((y - 0.2) / 2.6, (z - 2.8) / 2.4, 2.5), z * 1.5) // back of the head
  if (x > 1) lay(oval((y - 4.9) / 4.1, (z - 2.5 - 0.08 * (y - 4)) / 2.5, 3), (z - 0.1 * y) * 1.6) // forehead
  { const t = clamp((y + 1.8) / -6.4); if (z > 3) lay(oval((x - mix(2.9, 1.1, t)) / mix(2.9, 2.2, t), (y + 5) / 3.9, 2.6), (x + y * 0.28) * 1.5) } // jaw
  { const t = (z - 2.4) / 3; const mid = mix(-6.4, -2.3, clamp(t)); if (x > 3) lay(oval((y - mid) / 1.05, (t - 0.5) / 0.62, 2.4), (y - mid) * 2.4) } // cheek
  if (x > 5) lay(oval((z - 1.75 - 0.12 * (y + 3.5)) / 0.75, (y + 3.6) / 2.3, 2.4), z * 2.4) // beside the nose
  if (x > 3) { const e = Math.hypot((y - 0.1) / 0.86, z - 3.25); lay(1 - Math.abs(e - 1.95) / 0.75, e * 2.2) } // around the eye
  if (x > 5) { const e = Math.hypot((y + 6.9) / 0.72, z / 1.15); lay(1 - Math.abs(e - 1.95) / 0.95, e * 1.9) } // around the mouth
  if (x > 3.5) lay(oval((z - 1.75) / 1.7, (y + 9.9) / 1.4, 2.4), (z + y * 0.5) * 1.8) // chin
  if (x > 7) lay(oval(z / 0.95, (y + 1) / 1.9, 2.4), y * 1.5) // nose
  if (x > 5) tone *= 1 - 0.8 * lips(x, y, z)
  const nape = step(-5.2, -7, y) * step(1, -1, x); return { tone: mix(tone, 0.75, nape), groove: groove * (1 - nape) }
}

const surface = (x, y, z) => face(x, y, z) + strand(x, y, z).groove

// Only one side is saved, because the other is its mirror image.
const rows = RINGS + 1, columns = AROUND / 2 + 1; const far = new Uint16Array(rows * columns), tones = new Uint8Array(rows * columns)
for (let ring = 0; ring < rows; ring++) for (let turn = 0; turn < columns; turn++) {
  const [x, y, z] = direction(ring, turn + AROUND / 2); const at = (r) => [MIDDLE[0] + x * r, MIDDLE[1] + y * r, z * r]
  let r = 15; for (let n = 0; n < 60; n++) { const d = surface(...at(r)); r -= d * 0.7; if (Math.abs(d) < 0.001 || r < 1) break }
  far[ring * columns + turn] = Math.round(r / STEP); tones[ring * columns + turn] = Math.round(strand(...at(r)).tone * 255)
}
await writeFile(new URL('../src/mannequin/head.bin', import.meta.url), Buffer.concat([Buffer.from(far.buffer), Buffer.from(tones.buffer)]))
console.log(`Saved ${rows * columns} points`)
