import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshStandardMaterial } from 'three'

// The head the mannequin wears, with the muscles of the face laid bare to match the body. scripts/bake-head.mjs carves its shape and saves it in head.bin.
export const AROUND = 220, RINGS = 190 // points around the head and from top to bottom, closer together at the face
export const MIDDLE = [0.5, -1.5], STEP = 1 / 4096 // centimetres
/** Which way a point of the grid lies from the middle of the head. */
export function direction(ring, turn) {
  const s = ring / RINGS * 2 - 1, t = turn / AROUND * 2 - 1; const up = (s * 0.8 + s ** 3 * 0.2) * Math.PI / 2, round = (t * 0.55 + Math.sign(t) * Math.abs(t) ** 2.4 * 0.45) * Math.PI
  return [Math.cos(up) * Math.cos(round), Math.sin(up), Math.cos(up) * Math.sin(round)]
}

/** A sheet of `rows` by `columns` points. `outward` says whether its front faces out as it is. */
function sheet(points, rows, columns, outward = true) {
  const faces = []; const geometry = new BufferGeometry(); geometry.setAttribute('position', new BufferAttribute(points, 3))
  for (let row = 0; row < rows - 1; row++) for (let column = 0; column < columns - 1; column++) { const a = row * columns + column, b = a + columns; faces.push(...(outward ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b])) }
  geometry.setIndex(faces); geometry.computeVertexNormals(); return geometry
}

function skull(saved) {
  const columns = AROUND + 1, rows = RINGS + 1, half = AROUND / 2, own = half + 1; const far = new Uint16Array(saved, 0, rows * own), tones = new Uint8Array(saved, rows * own * 2)
  const points = new Float32Array(rows * columns * 3), colors = new Float32Array(rows * columns * 3); const bone = new Color('#e6e3da'), muscle = new Color('#aab3b7'), color = new Color()
  for (let ring = 0; ring < rows; ring++) for (let turn = 0; turn < columns; turn++) {
    const at = ring * columns + turn, from = ring * own + Math.abs(turn - half); const r = far[from] * STEP; const way = direction(ring, turn)
    points.set([MIDDLE[0] + way[0] * r, MIDDLE[1] + way[1] * r, way[2] * r], at * 3); color.copy(bone).lerp(muscle, tones[from] / 255).toArray(colors, at * 3)
  }
  const geometry = sheet(points, rows, columns); geometry.setAttribute('color', new BufferAttribute(colors, 3))
  // The two edges meet at the back of the head. Both sides mirror each other, so the surface faces straight back there.
  const { normal } = geometry.attributes
  for (let ring = 0; ring < rows; ring++) for (const turn of [0, columns - 1]) { const at = ring * columns + turn; const x = normal.getX(at), y = normal.getY(at), long = Math.hypot(x, y) || 1; normal.setXYZ(at, x / long, y / long, 0) }
  return geometry
}

const step = (from, to, value) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t) }
const ridge = (value, wide) => Math.exp(-((value / wide) ** 2))
/** One ear: a rim, an inner fold, the flap in front and a hollow. */
function ear(side) {
  const rows = 19, columns = 45; const points = new Float32Array(rows * columns * 3)
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const angle = column / (columns - 1) * Math.PI * 2, r = row / (rows - 1); const u = Math.cos(angle) * r, w = Math.sin(angle) * r; const lobe = step(-0.5, -0.95, w)
    const rim = ridge(r - 0.86, 0.12) * (1 - 0.6 * lobe) * step(1.25, 0.2, u + 0.1 * w), fold = 0.7 * ridge(Math.hypot(u - 0.12, w + 0.05) - 0.52, 0.12) * step(0.5, -0.1, u), flap = 0.75 * ridge(u - 0.66, 0.16) * ridge(w + 0.12, 0.2), hollow = 0.55 * ridge(u - 0.22, 0.3) * ridge(w + 0.1, 0.36)
    const high = (0.55 + 0.45 * Math.max(rim, fold, flap, 0.6 * lobe) - hollow) * Math.sqrt(Math.max(0, 1 - r ** 6))
    // The ear leans back and its rear edge stands away from the head.
    const y = w * 3.05, x = u * 1.75 * (1 - 0.28 * step(0.2, -1, w)); points.set([-1.35 + x - y * 0.16, -1.5 + y + x * 0.1, side * (6.55 + high * 0.95 - u * 0.75 + 0.1 * w)], (row * columns + column) * 3)
  }
  return sheet(points, rows, columns, side > 0)
}

/** Downloads the head. */
export async function loadHead() {
  const answer = await fetch(new URL('./head.bin', import.meta.url)); if (!answer.ok) throw new Error('The head could not be downloaded'); return readHead(await answer.arrayBuffer())
}
/** Puts the head together. */
export function readHead(saved) {
  const face = new Mesh(skull(saved), new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })); const skin = new MeshStandardMaterial({ color: '#d5dadb', roughness: 0.5 })
  const head = new Group(); head.add(face, new Mesh(ear(1), skin), new Mesh(ear(-1), skin)); head.scale.setScalar(0.0102); head.position.x = -0.004
  for (const mesh of head.children) mesh.castShadow = mesh.receiveShadow = true
  return head
}
