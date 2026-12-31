// Measures whether equipment goes into the body. Only tests use this: it takes the shapes of a figure from scene.js as they are drawn and looks how deep one lies in the other.
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { AROUND, MUSCLES, RINGS } from './anatomy.js'
import { readHead } from './head.js'
import { readLimbs } from './limbs.js'
import { buildFigure } from './scene.js'

const read = async (name) => { const file = await readFile(new URL(name, import.meta.url)); return file.buffer.slice(file.byteOffset, file.byteOffset + file.length) }
const limbs = readLimbs(await read('./limbs.bin')), saved = await read('./head.bin')
export const figureOf = (name) => buildFigure(name, { head: readHead(saved), limbs })

const at = new Vector3()
/** The faces of a grid of points that closes on itself along each row, with both ends closed. `down` and `across` leave points out of a very fine one, and `index` finds a point. */
function tube(rows, columns, [down, across] = [1, 1], index = (row, column) => row * columns + column) {
  const faces = [], ring = (row) => Array.from({ length: Math.floor((columns - 1) / across) + 1 }, (_, n) => index(row, n * across)); const all = []; for (let row = 0; row < rows; row += down) all.push(ring(row)); if ((rows - 1) % down) all.push(ring(rows - 1))
  for (let n = 0; n < all.length - 1; n++) for (let i = 0; i < all[n].length - 1; i++) { const a = all[n][i], b = all[n][i + 1], c = all[n + 1][i], d = all[n + 1][i + 1]; faces.push(a, b, c, b, d, c) }
  for (const [end, way] of [[all[0], 1], [all.at(-1), -1]]) for (let i = 1; i < end.length - 2; i++) faces.push(...(way > 0 ? [end[0], end[i + 1], end[i]] : [end[0], end[i], end[i + 1]]))
  return faces
}
const MUSCLE = tube(RINGS, AROUND + 1), SKULL = tube(191, 221, [5, 5]), shafts = new Map()
/** The faces of an arm or leg beneath the muscles. */
const shaft = (rows, columns) => { const key = `${rows} ${columns}`; if (!shafts.has(key)) shafts.set(key, tube(rows, columns, [3, 4], (row, column) => column * rows + row)); return shafts.get(key) }

const used = new Map()
/** The points that a list of faces makes use of, each named once. */
const cornersOf = (faces) => { if (!used.has(faces)) used.set(faces, Uint32Array.from(new Set(faces))); return used.get(faces) }
/** A closed surface as flat lists of world points and faces, with the box around it. */
function solid(label, points, faces) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; const corners = cornersOf(faces); for (const n of corners) for (let i = 0; i < 3; i++) { const value = points[n * 3 + i]; if (value < low[i]) low[i] = value; if (value > high[i]) high[i] = value }
  return { label, points, faces, corners, low, high }
}
const world = (mesh, faces) => { const list = new Float32Array(mesh.geometry.attributes.position.count * 3); for (const n of cornersOf(faces)) mesh.getVertexPosition(n, at).applyMatrix4(mesh.matrixWorld).toArray(list, n * 3); return list }

/** The body of a posed figure (`pose` first): solids for the muscles, the arms and legs beneath them, the head, the hands and the feet, and ellipsoids for the rest. */
export function bodyOf(figure) {
  figure.world.updateMatrixWorld(true); const solids = [], balls = []; const { flesh, body } = figure; const points = flesh.attributes.position.array, each = figure.perMuscle * 3
  for (let n = 0; n < MUSCLES.length * 2; n++) solids.push(solid(`${MUSCLES[n % MUSCLES.length].muscle} ${n < MUSCLES.length ? 'right' : 'left'}`, points.subarray(n * each, (n + 1) * each), MUSCLE))
  figure.world.traverse((mesh) => {
    if (!mesh.isMesh || mesh.userData.gear || mesh === body || mesh === figure.floor) return
    const { type, parameters } = mesh.geometry; const add = (label, faces) => solids.push(solid(label, world(mesh, faces), faces))
    if (mesh.isSkinnedMesh) add(mesh.name, mesh.geometry.index.array)
    else if (type === 'SphereGeometry') balls.push({ label: 'body', inverse: mesh.matrixWorld.clone().invert(), size: mesh.scale.clone().multiplyScalar(parameters.radius), radius: parameters.radius })
    else if (type === 'LatheGeometry') add('bone', shaft(parameters.points.length, parameters.segments + 1))
    else if (type === 'CylinderGeometry') add('neck', mesh.geometry.index.array)
    else if (mesh.geometry.attributes.position.count === 191 * 221) add('head', SKULL)
  })
  return { solids, balls }
}

/** How far a point lies from a face, squared, or `best` where that is nearer. */
function toFace(px, py, pz, points, a, b, c, best) {
  const ax = points[a], ay = points[a + 1], az = points[a + 2], abx = points[b] - ax, aby = points[b + 1] - ay, abz = points[b + 2] - az, acx = points[c] - ax, acy = points[c + 1] - ay, acz = points[c + 2] - az, apx = px - ax, apy = py - ay, apz = pz - az
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let v = 0, w = 0
  if (d1 > 0 || d2 > 0) {
    const bb = abx * abx + aby * aby + abz * abz, cc = acx * acx + acy * acy + acz * acz, bc = abx * acx + aby * acy + abz * acz
    const d3 = d1 - bb, d4 = d2 - bc, d5 = d1 - bc, d6 = d2 - cc; const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4
    if (d3 >= 0 && d4 <= d3) v = 1; else if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3); else if (d6 >= 0 && d5 <= d6) w = 1; else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6)
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v = 1 - w } else { const all = 1 / (va + vb + vc); v = vb * all; w = vc * all }
  }
  const x = apx - abx * v - acx * w, y = apy - aby * v - acy * w, z = apz - abz * v - acz * w; return Math.min(best, x * x + y * y + z * z)
}
/** Whether a point is inside a surface: the faces around it then fill its whole view. This also holds where a stretched muscle folds over itself. */
function within(px, py, pz, { points, faces }) {
  let view = 0
  for (let f = 0; f < faces.length; f += 3) {
    const a = faces[f] * 3, b = faces[f + 1] * 3, c = faces[f + 2] * 3; const ax = points[a] - px, ay = points[a + 1] - py, az = points[a + 2] - pz, bx = points[b] - px, by = points[b + 1] - py, bz = points[b + 2] - pz, cx = points[c] - px, cy = points[c + 1] - py, cz = points[c + 2] - pz
    const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(cx * cx + cy * cy + cz * cz)
    view += Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb)
  }
  return Math.abs(view) > Math.PI
}
/** How deep a ball lies in the body: 0 when it is clear, and with its middle on the skin its own radius. */
export function depthIn({ solids, balls }, x, y, z, radius, skip) {
  let deep = 0, where = ''
  for (const part of solids) {
    const { low, high, points, faces, label } = part; const need = radius - deep; if (x < low[0] - need || y < low[1] - need || z < low[2] - need || x > high[0] + need || y > high[1] + need || z > high[2] + need || skip?.(label)) continue
    let far = Infinity; for (let f = 0; f < faces.length; f += 3) far = toFace(x, y, z, points, faces[f] * 3, faces[f + 1] * 3, faces[f + 2] * 3, far)
    far = Math.sqrt(far); if (radius + far <= deep) continue
    const found = within(x, y, z, part) ? radius + far : radius - far; if (found > deep) { deep = found; where = label }
  }
  for (const { inverse: into, size, radius: whole, label } of balls) {
    at.set(x, y, z).applyMatrix4(into).divideScalar(whole); const near = at.length(); if (near > 1 + radius / Math.min(size.x, size.y, size.z)) continue
    const slope = Math.hypot(at.x / size.x, at.y / size.y, at.z / size.z) || 1; const found = radius - near * (near - 1) / slope; if (found > deep) { deep = found; where = label }
  }
  return { deep, where }
}

/** Every piece of equipment of a posed figure: `inside` says how deep a point lies in it, and `line` holds the balls that a round bar is made of. */
export function gearOf(figure) {
  const pieces = []
  figure.world.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.userData.gear || mesh.userData.worn) return
    const { type, parameters: p } = mesh.geometry; const into = mesh.matrixWorld.clone().invert(), out = mesh.matrixWorld; const { x: sx, y: sy, z: sz } = mesh.scale; let inside, line = [], reach
    if (type === 'CylinderGeometry') {
      const r = p.radiusTop, half = p.height * sy / 2; reach = Math.hypot(r, half); inside = ({ x, y, z }) => Math.min(r - Math.hypot(x, z), half - Math.abs(y * sy))
      if (r < 0.06 && half > r) { const steps = Math.max(1, Math.ceil((half - r) * 2 / 0.015)); line = Array.from({ length: steps + 1 }, (_, n) => [...new Vector3(0, (half - r) * (2 * n / steps - 1) / sy, 0).applyMatrix4(out).toArray(), r]) }
    } else if (type === 'BoxGeometry') { reach = Math.hypot(p.width, p.height, p.depth) / 2; inside = ({ x, y, z }) => Math.min(p.width / 2 - Math.abs(x), p.height / 2 - Math.abs(y), p.depth / 2 - Math.abs(z)) }
    else if (type === 'CapsuleGeometry') { const half = p.height / 2; reach = Math.max(half + p.radius, p.radius * sz * 1.1) * 1.2; inside = ({ x, y, z }) => p.radius - Math.hypot(x, Math.max(0, Math.abs(y) - half), z) }
    else { const r = p.radius * sx; reach = r; inside = ({ x, y, z }) => r - Math.hypot(x, y, z); line = [[...new Vector3().applyMatrix4(out).toArray(), r]] }
    const middle = new Vector3().applyMatrix4(out)
    pieces.push({ mesh, type, soft: mesh.material === figure.pad, parameters: p, middle, reach, line, inside: (x, y, z) => (x - middle.x) ** 2 + (y - middle.y) ** 2 + (z - middle.z) ** 2 > reach ** 2 ? -1 : inside(at.set(x, y, z).applyMatrix4(into)) })
  })
  return pieces
}

const inHand = ({ inside, line }, [x, y, z]) => inside(x, y, z) > -0.02 && inside(x, y, z) !== -1 || line.some(([a, b, c, r]) => Math.hypot(a - x, b - y, c - z) < r + 0.02)
/** Every place where equipment lies deeper in the body than it may, deepest first, in metres. Padding gives way a little and hands may close around what they hold. `now` is what `pose` returned and `body` comes from `bodyOf`. */
export function overlaps(figure, now, body, { hard = 0.01, soft = 0.028 } = {}) {
  const found = []; const hands = now.sides.map(({ hand }) => hand)
  const low = [0, 1, 2].map((i) => Math.min(...body.solids.map((part) => part.low[i]))), high = [0, 1, 2].map((i) => Math.max(...body.solids.map((part) => part.high[i])))
  for (const piece of gearOf(figure)) {
    const { line, reach, inside, middle: { x, y, z }, type, parameters } = piece; const near = (from, to) => x + reach > from[0] && y + reach > from[1] && z + reach > from[2] && x - reach < to[0] && y - reach < to[1] && z - reach < to[2]
    if (y < 0.005 || !near(low, high)) continue // lines painted on the floor, and what stands well clear
    const most = piece.soft ? soft : hard, held = now.single || hands.some((hand) => inHand(piece, hand)), skip = (label) => label === 'hand' && held; const what = `${type.replace('Geometry', '').toLowerCase()} ${Object.values(parameters).slice(0, 3).map((value) => Math.round(value * 1000) / 1000).join(' × ')}`; let worst = { deep: most }
    const note = (deep, where, at) => { if (deep > worst.deep) worst = { deep, where, at, what } }
    for (const [a, b, c, r] of line) { const { deep, where } = depthIn(body, a, b, c, r, skip); note(deep, where, [a, b, c]) }
    // Wide things, such as plates and seats, may hold a part of the body that is nowhere near their middle
    if (!line.length || parameters.radiusTop > 0.04) for (const part of body.solids) if (!skip(part.label) && near(part.low, part.high)) for (const n of part.corners) { const a = part.points[n * 3], b = part.points[n * 3 + 1], c = part.points[n * 3 + 2]; const deep = inside(a, b, c); if (deep > worst.deep) note(deep, part.label, [a, b, c]) }
    if (worst.what) found.push(worst)
  }
  return found.sort((a, b) => b.deep - a.deep)
}
const OWN = /biceps|triceps|forearm|shoulder|traps|chest|lats|mid back|hand|bone|body/
/** Every forearm that goes deeper than `most` into the trunk, the head, a leg or the other arm. */
export function armsInBody(now, { solids, balls }, most = 0.035) {
  const body = { solids, balls: balls.filter(({ size }) => Math.min(size.x, size.y, size.z) > 0.055) }, found = []
  now.sides.forEach(({ side, elbow, wrist }) => {
    const own = side > 0 ? 'right' : 'left'; const skip = (label) => OWN.test(label) && (label.endsWith(own) || !/(left|right)$/.test(label))
    for (let t = 0.15; t < 1; t += 0.12) { const at = elbow.map((value, i) => value + (wrist[i] - value) * t); const { deep, where } = depthIn(body, ...at, 0.03, skip); if (deep > most) found.push({ deep, where, at, what: `${own} forearm` }) }
  })
  return found.sort((a, b) => b.deep - a.deep)
}
