// Carves the mannequin's hand and foot and saves them as src/mannequin/limbs.bin. Run `npm run limbs` after changing a shape.
// Both are made of simple rounded shapes melted together, in centimetres. Working out their skin takes seconds, so visitors download the result: points, which bones move them, and faces.
import { writeFile } from 'node:fs/promises'
import { HAND, THUMB, TOES } from '../src/mannequin/rig.js'

const mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t)), step = (a, b, t) => { const s = clamp((t - a) / (b - a)); return s * s * (3 - 2 * s) }
const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
const cut = (a, b, k) => -join(-a, b, k)
const egg = ([x, y, z], [cx, cy, cz], [rx, ry, rz]) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz; const k = Math.hypot(a, b, c); const g = Math.hypot(a / rx, b / ry, c / rz); return g ? k * (k - 1) / g : -Math.min(rx, ry, rz) }
const nearest = ([x, y, z], [ax, ay, az], [bx, by, bz]) => { const dx = bx - ax, dy = by - ay, dz = bz - az; const t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz); const s = clamp(t); return [Math.hypot(x - ax - dx * s, y - ay - dy * s, z - az - dz * s), t] }
/** A rounded bar that runs from one thickness to another. `flat` makes it flatter from front to back. */
const rod = (p, a, b, ra, rb, flat = 1) => { const [far, t] = nearest(flat === 1 ? p : [p[0] / flat, p[1], p[2]], flat === 1 ? a : [a[0] / flat, a[1], a[2]], flat === 1 ? b : [b[0] / flat, b[1], b[2]]); return (far - mix(ra, rb, clamp(t))) * Math.min(1, flat) }
const middle = (a, b, t = 0.5) => a.map((value, i) => mix(value, b[i], t))
const less = (a, b) => a.map((value, i) => value - b[i]), dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0)

/** One finger with a bulge at each joint, a pad under the tip and a flat top where the nail is. */
function finger(p, { joints: [root, second, third, tip], thick: [one, two, three] }, last = 0.72) {
  let d = rod(p, root, middle(root, second), one, one * 0.94)
  d = join(d, rod(p, middle(root, second), second, one * 0.94, two), 0.6)
  d = join(d, rod(p, second, middle(second, third), two, two * 0.93), 0.6)
  d = join(d, rod(p, middle(second, third), third, two * 0.93, three * 1.02), 0.6)
  return join(d, rod(p, third, middle(third, tip, 0.86), three * 1.02, three * last / 0.78), 0.5)
}
const KNUCKLES = HAND.slice(0, 4).map(({ joints }) => joints[0]); const WRIST = [[0.1, 1.2, 1.3], [0.2, 1.1, 0.5], [0.15, 1.1, -0.5], [0, 1.2, -1.3]]
const TENDONS = KNUCKLES.map(([x, y, z], i) => [[1.45, 0.4, [0.75, 0.3, -0.15, -0.6][i]], [x + 1.02, y - 0.3, z]])

function hand(p) {
  const [x, y, z] = p
  // The wrist and the end of the forearm
  let d = rod(p, [0, -6.5, 0], [0, -1.5, 0], 1.7, 2.45, 0.8)
  d = join(d, rod(p, [0, -1.5, 0], [0, 1.6, 0], 2.5, 2.55, 0.76), 0.8)
  d = join(d, egg(p, [0.55, -1.6, -1.8], [0.75, 1, 0.7]), 0.9) // the knob on the little finger's side
  KNUCKLES.forEach((knuckle, i) => { d = join(d, rod(p, WRIST[i], knuckle, 1.15, [1.1, 1.12, 1.06, 0.98][i]), 1.3) })
  d = join(d, egg(p, [-0.35, 5.2, -0.2], [1.25, 4.4, 3.5]), 1)
  d = join(d, rod(p, [-0.9, 1.8, -2.1], [-0.85, 6, -3], 1.15, 0.95), 1.2) // the edge of the hand
  const [base, ball, joint, tip] = THUMB.joints
  let thumb = rod(p, base, middle(base, ball), 1.35, 1.4); thumb = join(thumb, rod(p, middle(base, ball), ball, 1.4, 1.15), 0.6)
  thumb = join(thumb, rod(p, ball, joint, 1.12, 1), 0.5); thumb = join(thumb, rod(p, joint, middle(joint, tip, 0.45), 1, 1.02), 0.4); thumb = join(thumb, rod(p, middle(joint, tip, 0.45), middle(joint, tip, 0.86), 1.02, 0.74), 0.4)
  d = join(d, thumb, 1.1)
  d = join(d, rod(p, [-0.6, 6.4, 2.9], middle(base, ball, 0.86), 0.55, 0.6), 1.5) // the web beside the thumb
  d = join(d, rod(p, [-0.95, 2.4, 1.6], [-1.5, 4.9, 3.3], 1.3, 1.25), 1) // the ball of the thumb
  d = cut(d, egg(p, [-2.6, 5.6, 0.1], [1.5, 2.8, 1.7]), 1.4) // the hollow of the hand
  let fingers = Infinity; for (const one of HAND.slice(0, 4)) fingers = join(fingers, finger(p, one), 0.16)
  d = join(d, fingers, 0.75)
  KNUCKLES.forEach(([kx, ky, kz], i) => { d = join(d, egg(p, [kx + 0.42, ky + 0.05, kz], [0.85, 0.95, 0.72 - (i === 3 ? 0.08 : 0)]), 0.5) })
  for (const [from, to] of TENDONS) d = join(d, rod(p, from, to, 0.24, 0.2), 0.55)
  if (y > 2.4 && y < 8 && x > 0) for (let i = 0; i < 3; i++) { const t = (y - 1.2) / 7.4; const at = (mix(WRIST[i][2], KNUCKLES[i][2], t) + mix(WRIST[i + 1][2], KNUCKLES[i + 1][2], t)) / 2; d += 0.16 * Math.exp(-(((z - at) / 0.42) ** 2)) * step(2.4, 4.4, y) * step(8, 6.6, y) * step(0, 0.7, x) } // furrows between the bones
  return d
}
/** How far a point of the hand lies on a muscle, from 0 on tendon and bone to 1. */
function handTone(p) {
  const [x, y, z] = p; const [base, ball] = THUMB.joints
  const back = step(0.2, 0.9, x) * step(2, 3.4, y) * step(7.9, 6.6, y); const sinew = Math.min(...TENDONS.map(([from, to]) => nearest(p, from, to)[0]))
  let tone = back * step(0.34, 0.75, sinew)
  tone = Math.max(tone, step(-0.4, -1.1, x) * step(1.35, 0.75, nearest(p, [-1.9, 2.2, 1.7], [-2.4, 5, 3.6])[0] - 0.6)) // the ball of the thumb
  tone = Math.max(tone, step(-0.5, -1.2, x) * step(1.2, 0.6, nearest(p, [-1.7, 2.2, -2.4], [-1.6, 5.8, -3.1])[0] - 0.5)) // the edge of the hand
  tone = Math.max(tone, step(-0.2, 0.5, x) * step(1.5, 0.7, nearest(p, [0.6, 4.2, 3], [0.3, 6.6, 3.5])[0] - 0.2)) // between thumb and first finger
  if (z > 3.6 && nearest(p, base, ball)[1] > 0.9) tone = 0
  return 0.12 + 0.88 * tone
}

const SOLE = -8
function foot(p) {
  const y = p[1]
  // The heel, the ankle with its two knobs, and the tendon behind it
  let d = egg(p, [-2.1, -5.1, 0.1], [3.75, 3.2, 2.9])
  d = join(d, rod([p[0], p[1], p[2] / 0.94], [0.2, 9, 0], [0.2, 1, 0], 2.35, 2.9, 0.98), 1)
  d = join(d, egg(p, [0.6, -1.6, 0], [3.3, 3, 2.85]), 1.4)
  d = join(d, rod(p, [-3.7, -4.6, 0.1], [-3.15, 1.2, 0], 1.55, 0.95), 1.5); d = join(d, rod(p, [-3.15, 1.2, 0], [-2.3, 7.5, 0], 0.95, 1), 1.2)
  d = join(d, egg(p, [0.5, 0.35, -2.6], [1.3, 1.7, 0.85]), 1.2); d = join(d, egg(p, [-0.5, -0.45, 2.7], [1.15, 1.8, 0.8]), 1.2)
  // The top of the foot slopes from the ankle down to the toes and is highest on the inside
  d = join(d, rod(p, [2.6, -2.4, -0.6], [10.8, -5.9, -2.6], 2.35, 1.75), 2)
  d = join(d, rod(p, [2.4, -3, 0.2], [11.6, -6.2, -0.8], 2.2, 1.25), 1.8)
  d = join(d, rod(p, [1.8, -3.9, 1], [10.2, -6.4, 1.8], 2.1, 1.2), 1.6)
  d = join(d, rod(p, [0.4, -5.6, 1.4], [8.7, -6.7, 3.8], 1.7, 1.15), 1.5)
  d = join(d, egg(p, [11.3, -6.4, -2.9], [2.3, 1.7, 1.75]), 1); d = join(d, egg(p, [9.4, -6.9, 0.6], [2.9, 1.25, 4]), 1.2)
  d = cut(d, egg(p, [4.6, -8.7, -3.3], [4.9, 2.6, 2.7]), 1.6) // the arch
  let toes = Infinity; for (const { joints: [root, second, tip], thick: [one, two, three] } of TOES) { let toe = rod(p, root, second, one, two); toe = join(toe, rod(p, second, middle(second, tip, 0.9), two, three), 0.4); toes = join(toes, toe, 0.5) }
  d = join(d, toes, 0.7)
  for (const { joints: [root] } of TOES.slice(0, 4)) d = join(d, rod(p, [3.6, -0.75, -0.9], [root[0] - 0.4, root[1] + (root[2] < -2 ? 1.62 : 1.15), root[2]], 0.3, 0.2), 0.55) // tendons to the toes
  d = join(d, rod(p, [3.2, 4.5, -0.6], [3.6, -0.75, -0.9], 0.35, 0.4), 0.8)
  return y < SOLE + 1.5 ? cut(d, y - SOLE, 0.9) : d // flat underneath
}
function footTone(p) {
  const [x, y] = p; const top = step(-6.6, -5.4, y + Math.max(0, 6 - x) * 0.1)
  const sinew = Math.min(...TOES.slice(0, 4).map(({ joints: [root] }) => nearest(p, [3.6, -0.75, -0.9], [root[0] - 0.4, root[1] + (root[2] < -2 ? 1.62 : 1.15), root[2]])[0]))
  let tone = top * step(3, 4.6, x) * step(11, 8.6, x) * step(0.4, 0.95, sinew)
  tone = Math.max(tone, step(0.2, 1.2, p[2]) * step(1.6, 0.7, Math.hypot((x - 4.4) / 2.4, (y + 3.7) / 1.3, (p[2] - 2.4) / 1.6))) // the short muscle in front of the outer ankle
  return 0.12 + 0.8 * tone
}

/** Skin over a shape: one point in every cell the surface runs through, joined to its neighbours. */
function skin(shape, from, to, cell) {
  const size = from.map((value, i) => Math.ceil((to[i] - value) / cell) + 1); const [nx, ny, nz] = size; const id = (i, j, k) => i + nx * (j + ny * k); const at = (i, j, k) => [from[0] + i * cell, from[1] + j * cell, from[2] + k * cell]
  const field = new Float32Array(nx * ny * nz); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) field[id(i, j, k)] = shape(at(i, j, k))
  const points = [], quads = [], cells = new Int32Array(nx * ny * nz).fill(-1); const slope = (p) => { const e = 0.02; const g = [0, 1, 2].map((n) => { const a = [...p], b = [...p]; a[n] += e; b[n] -= e; return (shape(a) - shape(b)) / (2 * e) }); return g }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const corners = []; for (let n = 0; n < 8; n++) corners.push(field[id(i + (n & 1), j + (n >> 1 & 1), k + (n >> 2))]); if (corners.every((v) => v > 0) || corners.every((v) => v <= 0)) continue
    let sum = [0, 0, 0], count = 0
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { const b = a | bit; if (b === a || corners[a] > 0 === corners[b] > 0) continue; const t = corners[a] / (corners[a] - corners[b]); [0, 1, 2].forEach((n) => { sum[n] += (a >> n & 1) + (1 << n === bit ? t : 0) }); count++ }
    const home = at(i, j, k); let p = home.map((value, n) => value + sum[n] / count * cell)
    for (let n = 0; n < 3; n++) { const d = shape(p), g = slope(p); const long = dot(g, g) || 1; p = p.map((value, m) => Math.min(home[m] + cell * 1.1, Math.max(home[m] - cell * 0.1, value - g[m] * d / long * 0.9))) }
    cells[id(i, j, k)] = points.length; points.push(p)
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const here = field[id(i, j, k)] <= 0
    for (const [n, u, w] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) { const next = [i, j, k]; next[n]++; if (here === field[id(...next)] <= 0) continue
      const cellAt = (a, b) => { const c = [i, j, k]; c[u] -= a; c[w] -= b; return cells[id(...c)] }; const quad = [cellAt(1, 1), cellAt(0, 1), cellAt(0, 0), cellAt(1, 0)]; quads.push(here ? quad : quad.reverse()) } }
  return { points, quads }
}

/** Shares of the bones that move each point of the hand: 0 the palm, then three for each finger and the thumb, last the forearm. */
function handBones(p) {
  const share = new Float64Array(17); const own = HAND.map(({ joints, thick }, i) => {
    const line = i < 4 ? [WRIST[i], ...joints] : joints; let best = [Infinity]; let along = i < 4 ? -Math.hypot(...less(line[1], line[0])) : 0
    for (let n = 0; n < line.length - 1; n++) { const long = Math.hypot(...less(line[n + 1], line[n])); const [far, t] = nearest(p, line[n], line[n + 1]); if (far - thick[Math.min(2, n)] < best[0]) best = [far - thick[Math.min(2, n)], along + clamp(t) * long]; along += long }
    return best
  })
  const four = own.slice(0, 4); const closest = four.reduce((best, now, i) => now[0] < four[best][0] ? i : best, 0)
  const bend = (first, along, lengths, wide) => { let left = 1; const marks = lengths.map((_, n) => lengths.slice(0, n).reduce((a, b) => a + b, 0)); for (let n = 2; n >= 0; n--) { const s = step(marks[n] - wide[n], marks[n] + wide[n], along); share[first + n] += left * s; left *= 1 - s } return left }
  const thumbness = step(-0.7, 0.9, four[closest][0] - own[4][0]) * step(1.4, 3.2, p[1] + Math.max(0, p[2] - 2) * 0.8)
  const palm = bend(1 + closest * 3, four[closest][1], HAND[closest].long, [1.1, 0.8, 0.65]); for (let n = 0; n < 16; n++) share[n] *= 1 - thumbness; share[0] += palm * (1 - thumbness)
  if (thumbness) { const { joints } = THUMB; const lengths = [0, 1, 2].map((n) => Math.hypot(...less(joints[n + 1], joints[n]))); const before = share.slice(); share.fill(0); const left = bend(13, own[4][1] + 1, [lengths[0] + 1, lengths[1], lengths[2]], [1, 0.9, 0.7]); for (let n = 0; n < 17; n++) share[n] = share[n] * thumbness + before[n]; share[0] += left * thumbness }
  const arm = step(1, -1.6, p[1]); for (let n = 0; n < 16; n++) share[n] *= 1 - arm; share[16] = arm
  return share
}
/** 0 the foot, one for each toe, last the shin. */
function footBones(p) {
  const share = new Float64Array(7); const own = TOES.map(({ joints, thick }) => Math.min(nearest(p, joints[0], joints[1])[0] - thick[0], nearest(p, joints[1], joints[2])[0] - thick[1])); const closest = own.indexOf(Math.min(...own))
  const toe = step(-1.1, 1.5, p[0] - TOES[closest].joints[0][0]); const shin = step(-1.6, 2.2, p[1] + 0.25 * Math.min(0, p[0] + 1)) * step(5, 3, p[0]); share[1 + closest] = toe; share[0] = (1 - toe) * (1 - shin); share[6] = shin * (1 - toe); return share
}

function pack(shape, tone, bones, from, to, cell) {
  const { points, quads } = skin(shape, from, to, cell); let shares = points.map(bones); const near = points.map(() => new Set()); for (const quad of quads) quad.forEach((a, n) => { near[a].add(quad[(n + 1) % 4]); near[quad[(n + 1) % 4]].add(a) })
  for (let round = 0; round < 4; round++) shares = shares.map((share, n) => share.map((value, bone) => { let sum = value; for (const other of near[n]) sum += shares[other][bone]; return sum / (near[n].size + 1) })) // soften the borders between bones
  const count = points.length; const at = new Int16Array(count * 3), who = new Uint8Array(count * 3), much = new Uint8Array(count * 2), tones = new Uint8Array(count); const faces = new Uint16Array(quads.length * 4)
  points.forEach((p, n) => {
    at.set(p.map((value) => Math.round(value * 1000)), n * 3); tones[n] = Math.round(tone(p) * 255)
    const top = [...shares[n]].map((value, bone) => [value, bone]).sort((a, b) => b[0] - a[0]).slice(0, 3); const sum = top.reduce((total, [value]) => total + value, 0); who.set(top.map(([, bone]) => bone), n * 3); much.set([0, 1].map((i) => Math.round(top[i][0] / sum * 255)), n * 2)
  })
  quads.forEach((quad, n) => faces.set(quad, n * 4)); console.log(`${count} points, ${quads.length} faces`)
  // Two-byte numbers first, so that each list starts at an even place
  const parts = [new Uint16Array([count, quads.length]), at, faces, who, much, tones].map((list) => Buffer.from(list.buffer)); const whole = Buffer.concat(parts); return whole.length % 2 ? Buffer.concat([whole, Buffer.alloc(1)]) : whole
}
const saved = Buffer.concat([pack(hand, handTone, handBones, [-8, -6, -5.5], [3, 20.5, 8], 0.42), pack(foot, footTone, footBones, [-7, -9, -5.5], [20, 8.6, 6.5], 0.48)])
await writeFile(new URL('../src/mannequin/limbs.bin', import.meta.url), saved); console.log(`Saved ${saved.length} bytes`)
