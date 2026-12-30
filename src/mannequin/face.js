import { BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, ShaderMaterial, TubeGeometry, Vector3 } from 'three'

// The overview's two faces, drawn for Torsa: a blank one and a serious one. The exercise demos and the home page never load this file.
// In centimetres: x to the front, y up, z to the side, eyes at height 0. Flat colours, hard shadows and ink lines, like a cartoon cel.
const mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t)), step = (a, b, t) => { const s = clamp((t - a) / (b - a)); return s * s * (3 - 2 * s) }
const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz; const k = Math.hypot(a, b, c); const g = Math.hypot(a / rx, b / ry, c / rz); return g ? k * (k - 1) / g : -Math.min(rx, ry, rz) }
const rod = (x, y, z, [ax, ay, az, ar], [bx, by, bz, br]) => { const dx = bx - ax, dy = by - ay, dz = bz - az; const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - mix(ar, br, t) }

const SHAPES = {
  funny(x, y, side) {
    const z = Math.abs(side); let d = egg(x, y, z, -0.6, 2.8, 0, 9, 8.6, 7.8)
    d = join(d, egg(x, y, z, 1.8, -2.6, 0, 6.3, 8.2, 6.1), 3.4); d = join(d, rod(x, y, z, [0.4, -5.6, 4.1, 1.5], [4.6, -9.2, 0.8, 1.8]), 3)
    return join(d, rod(x, y, z, [7.2, 0.2, 0, 0.55], [8.7, -3.6, 0, 0.7]), 1.3)
  },
  serious(x, y, side) {
    const z = Math.abs(side); let d = egg(x, y, z, -0.8, 3, 0, 9, 8.4, 7.6)
    d = join(d, egg(x, y, z, 2, -3, 0, 6, 7.4, 5.7), 3); d = join(d, rod(x, y, z, [0.2, -5.6, 4.7, 1.2], [5, -9.4, 1.5, 1.5]), 2.6); d = join(d, egg(x, y, z, 5.6, -9.2, 0, 1.9, 1.6, 2.2), 1.6)
    d = join(d, rod(x, y, z, [6, -2.7, 3.8, 0.8], [1.6, -2, 5.6, 0.7]), 2.2); d = join(d, rod(x, y, z, [6.9, 0.8, 0, 0.7], [9.1, -3.6, 0, 0.72]), 1.2)
    return join(d, rod(x, y, z, [7.4, 1.6, 1, 0.55], [5.6, 2.3, 5, 0.45]), 1.8)
  },
}
/** What differs between the faces. Heights are in cm from the eye line. u runs from -1 at the nose to 1 at the temple. */
const FACES = {
  funny: { top: 0.72, bottom: -0.98, outer: -0.05, inner: 0.02, iris: 0.34, ring: 0.17, cy: 0.1, brow: [2.35, 2.62, 2.55], browThick: 0.2, lid: 0.1, light: [0.6, 0.72, 0.34], edge: -0.42, mouth: [[-1.05, -0.02], [0, 0.06], [1.05, 0]], mouthThick: 0.07 },
  serious: { top: 0.6, bottom: -0.74, outer: 0.72, inner: -0.5, iris: 0.62, ring: 0.3, cy: 0.05, brow: [3.05, 1.98, 0.72], browThick: 0.4, lid: 0.22, light: [0.52, 0.42, 0.74], edge: 0.2, mouth: [[-2.1, -0.3], [0, 0.12], [2.1, -0.3]], mouthThick: 0.09, sharp: true },
}
const EYE = { z: 3.2, half: 2.05 }; const SKIN = '#e6b592', SHADE = '#a8715a', DEEP = '#6b4336', INK = '#17120f'

const geometryOf = (points, faces, normals) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); g.setIndex(faces); if (normals) g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3)); else g.computeVertexNormals(); return g }
/** Two flat tones with a hard edge. The light is fixed to the head, as an artist would draw it. A second one lights the back of the head. */
const cel = (light, edge) => new ShaderMaterial({
  side: DoubleSide, uniforms: { light: { value: new Vector3(...light).normalize() }, edge: { value: edge }, back: { value: edge < 0 ? 0 : 0.3 }, behind: { value: new Vector3(-0.7, 0.45, 0.55) }, skin: { value: new Color(SKIN) }, shade: { value: new Color(SHADE) } },
  vertexShader: 'varying vec3 n; void main(){ n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec3 n; uniform vec3 light; uniform vec3 behind; uniform float edge; uniform float back; uniform vec3 skin; uniform vec3 shade; void main(){ vec3 at = normalize(n); float d = max(dot(at, light) - edge, dot(at, behind) - back); float w = max(fwidth(d), 0.0005); float lit = smoothstep(-w, w, d); vec3 c = mix(shade, skin * (0.95 + 0.08 * smoothstep(0.0, 1.0, d)), lit); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
})
const outline = (bold) => new ShaderMaterial({ side: BackSide, uniforms: { ink: { value: new Color(INK) }, wide: { value: 0.15 * bold } }, vertexShader: 'uniform float wide; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * wide, 1.0); }', fragmentShader: 'uniform vec3 ink; void main(){ gl_FragColor = vec4(ink, 1.0);\n#include <colorspace_fragment>\n}' })

function skull(shape, around = 110, rings = 84) {
  const points = [], normals = [], faces = []
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= around; j++) {
    const lat = (i / rings - 0.5) * Math.PI, lon = j / around * Math.PI * 2 - Math.PI; const dir = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]; const p = out(shape, dir), e = 0.05
    const n = [0, 1, 2].map((k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return shape(...a) - shape(...b) }); const long = Math.hypot(...n) || 1
    points.push(...p); normals.push(...n.map((value) => value / long)); if (i < rings && j < around) { const at = i * (around + 1) + j; faces.push(at, at + around + 1, at + 1, at + 1, at + around + 1, at + around + 2) }
  }
  return geometryOf(points, faces, normals)
}
function out(shape, dir, lift = 0) { let r = 16; for (let n = 0; n < 50; n++) { const d = shape(dir[0] * r, dir[1] * r, dir[2] * r); r -= d * 0.8; if (Math.abs(d) < 0.002) break } return dir.map((value) => value * (r + lift)) }

/** The head and neck of the `funny` or the `serious` face. `bold` thickens the ink, for a head that is drawn small. */
export function buildFace(kind, bold = 1) {
  const face = FACES[kind], shape = SHAPES[kind]; const flat = (color) => new MeshBasicMaterial({ color, side: DoubleSide }); const ink = flat(INK), white = flat('#fbfaf6'), shade = flat(SHADE), deep = flat(DEEP), eye = flat('#3a241a'), shine = flat('#f8dfcb')
  const group = new Group(); const add = (geometry, material) => { const mesh = new Mesh(geometry, material); group.add(mesh); return mesh }
  const onto = (z, y, lift = 0) => { let x = 14; for (let n = 0; n < 60; n++) { const d = shape(x, y, z); x -= d * 0.7; if (d < 0.003) break } return new Vector3(x + lift, y, z) }
  const line = (points, thick, taper = [0.2, 0.2], material = ink) => {
    const curve = new CatmullRomCurve3(points); const tube = new TubeGeometry(curve, 40, 1, 8); const at = tube.attributes.position; const centre = new Vector3()
    for (let i = 0; i <= 40; i++) { const t = i / 40; const wide = thick * bold * Math.min(1, mix(taper[0], 1, step(0, 0.35, t)), mix(taper[1], 1, step(1, 0.65, t))); curve.getPointAt(t, centre); for (let j = 0; j <= 8; j++) { const n = i * 9 + j; at.setXYZ(n, centre.x + (at.getX(n) - centre.x) * wide * 0.5, centre.y + (at.getY(n) - centre.y) * wide, centre.z + (at.getZ(n) - centre.z) * wide) } }
    return add(tube, material)
  }
  /** A flat patch on the front of the face between two curves over z. */
  const patch = (from, to, low, high, material, lift = 0.03) => { const N = 24, M = 6, p = [], f = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const t = i / N, z = mix(from, to, t); p.push(...onto(z, mix(low(t), high(t), j / M), lift).toArray()); if (i < N && j < M) { const a = i * (M + 1) + j; f.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1) } } return add(geometryOf(p, f), material) }
  const skin = cel(face.light, face.edge); const bone = skull(shape); add(bone, skin).castShadow = true; add(bone, outline(bold))

  // Ears: a flat rim with a dark hollow and two ink folds
  for (const side of [1, -1]) {
    const point = (u, w, lift = 0) => { const y = w * 3, x = u * 1.75 * (1 - 0.3 * step(0.2, -1, w)); const r = Math.hypot(u, w); return [-0.6 + x - y * 0.12, -1.3 + y, side * (6.75 + (0.9 - 0.75 * u) * Math.sqrt(Math.max(0, 1 - r ** 5)) + lift)] }
    const oval = (cu, cw, ru, rw, lift, material) => { const p = [], f = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 40; j++) { const a = j / 40 * Math.PI * 2, r = i / 12; p.push(...point(cu + Math.cos(a) * r * ru, cw + Math.sin(a) * r * rw, lift)); if (i < 12 && j < 40) { const k = i * 41 + j; const q = [k, k + 41, k + 1, k + 1, k + 41, k + 42]; f.push(...(side > 0 ? q : q.reverse())) } } const g = geometryOf(p, f); add(g, material); return g }
    const lobe = oval(0, 0, 1, 1, 0, skin); add(lobe, outline(bold)); oval(0.22, -0.1, 0.42, 0.56, 0.04, shade); oval(0.36, -0.16, 0.24, 0.38, 0.07, deep)
    const fold = (list, thick) => line(list.map(([u, w]) => new Vector3(...point(u, w, 0.08))), thick); fold([[0.42, 0.62], [-0.1, 0.72], [-0.55, 0.42], [-0.66, 0], [-0.5, -0.4]], 0.075); fold([[0.0, 0.42], [-0.22, 0.1], [-0.12, -0.35], [0.2, -0.6]], 0.06)
  }

  const arch = (u, bow) => 1 - Math.abs(u) ** bow, tilt = (u) => mix(face.inner, face.outer, (u + 1) / 2)
  // The serious eye is widest near the nose and runs to a point at the temple.
  const upper = (u) => tilt(u) + face.top * arch(u, face.sharp ? 1.7 : 2.8) * (face.sharp ? 0.72 : 1), lower = (u) => tilt(u) + face.bottom * arch(u, face.sharp ? 1.8 : 2.4) * (face.sharp ? 1.1 - 0.35 * u : 1)
  for (const side of [1, -1]) {
    const at = (u, y, lift) => onto(side * (EYE.z + u * EYE.half), y, lift); const span = (u) => side * (EYE.z + u * EYE.half)
    patch(span(-1), span(1), (t) => lower(t * 2 - 1), (t) => upper(t * 2 - 1), white, 0.05)
    if (face.sharp) patch(span(-0.97), span(0.97), (t) => upper(t * 2 - 1) - 0.3 * arch(t * 2 - 1, 2), (t) => upper(t * 2 - 1), flat('#c9c4c0'), 0.07)
    const disc = (radius, lift, material, dz = 0, dy = 0) => { const p = [], f = []; const cy = (upper(0) + lower(0)) / 2 + face.cy; for (let r = 0; r <= 6; r++) for (let a = 0; a <= 28; a++) { const angle = a / 28 * 2 * Math.PI; const u = Math.max(-0.98, Math.min(0.98, (dz + Math.cos(angle) * radius * r / 6) / EYE.half)); const y = cy + dy + Math.sin(angle) * radius * r / 6; p.push(...at(u, Math.min(upper(u) - 0.02, Math.max(lower(u) + 0.02, y)), lift).toArray()); if (r < 6 && a < 28) { const k = r * 29 + a; f.push(k, k + 29, k + 1, k + 1, k + 29, k + 30) } } add(geometryOf(p, f), material) }
    disc(face.iris, 0.1, ink); disc(face.iris * 0.82, 0.13, face.sharp ? eye : flat('#8a5a2b')); disc(face.ring, 0.16, ink); disc(face.iris * 0.2, 0.19, white, -side * face.iris * 0.38, face.iris * 0.38)
    const along = (fn, lift, from = -1, to = 1) => Array.from({ length: 13 }, (_, i) => { const u = mix(from, to, i / 12); return at(u, fn(u), lift) })
    line(along(upper, 0.1, -1.05, 1.06), face.lid, face.sharp ? [0.9, 0.15] : [0.6, 0.6]); line(along(lower, 0.08), 0.06, [0.4, 0.4])
    const [b0, b1, b2] = face.brow; line(along((u) => { const t = (u + 1) / 2; return mix(b2, b0, t) + (b1 - (b0 + b2) / 2) * 4 * t * (1 - t) }, 0.06, face.sharp ? -1.08 : -0.8, face.sharp ? 1.18 : 0.75), face.browThick, face.sharp ? [0.9, 0.08] : [0.85, 0.5])
    if (face.sharp) { patch(span(-1.12), span(0.1), (t) => mix(-0.75, lower(0.1) - 0.22, t ** 0.6), (t) => mix(0.35, lower(0.1) - 0.05, t), shade, 0.02); line(along((u) => lower(u) - 0.34, 0.03, -0.35, 0.5), 0.045); line([onto(side * 0.85, 1.75, 0.04), onto(side * 0.62, 1.2, 0.04), onto(side * 0.72, 0.6, 0.04)], 0.07) }
    else line(along((u) => lower(u) - 0.42, 0.03, -0.45, 0.4), 0.04)
  }
  // A scar through one brow. It belongs to this character.
  line([onto(4.15, 3.75, 0.13), onto(3.85, 2.9, 0.16), onto(3.75, 1.75, 0.13)], 0.1, [0.3, 0.3], flat('#f6d9c4'))

  const MOUTH = -6.4; const curve = (z) => { const [[z0, y0], [, y1], [z2, y2]] = face.mouth; const t = (z - z0) / (z2 - z0); return MOUTH + (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2 }
  line(Array.from({ length: 15 }, (_, i) => { const z = mix(face.mouth[0][0], face.mouth[2][0], i / 14); return onto(z, curve(z), 0.04) }), face.mouthThick, [0.5, 0.5])
  if (face.sharp) {
    patch(-1.15, 1.15, (t) => -7.55 - 0.28 * arch(t * 2 - 1, 2), (t) => -7.35 - 0.02 * arch(t * 2 - 1, 2), shade); patch(-1.15, 1.15, (t) => -4.35 - 0.5 * arch(t * 2 - 1, 1.4), (t) => -4.2 + 0.12 * arch(t * 2 - 1, 2), shade)
    line([onto(-0.62, 0.6, 0.04), onto(-0.72, -0.8, 0.04), onto(-0.66, -2, 0.04)], 0.06); for (const side of [1, -1]) line([onto(side * 0.4, -4.35, 0.05), onto(side * 0.75, -4.2, 0.05)], 0.07)
    for (const z of [-5.1, -4.72]) line([onto(z, -3.1, 0.03), onto(z + 0.3, -4.6, 0.03), onto(z + 0.75, -5.8, 0.03)], 0.045)
  } else { line([onto(-0.42, 0.3, 0.04), onto(-0.46, -2, 0.04), onto(-0.7, -3.7, 0.04), onto(-0.3, -4.5, 0.04)], 0.065); line([onto(0.5, -4.15, 0.04), onto(0.66, -4.05, 0.04)], 0.07) }

  // The highlight on the scalp
  { const p = [], f = []; const [lat0, lon0, tall, wide, bend] = face.sharp ? [0.72, 0.72, 0.36, 0.075, 0.55] : [0.78, 0.62, 0.17, 0.12, 0.3]; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 36; j++) { const a = j / 36 * Math.PI * 2, r = i / 8; const v = Math.sin(a) * r * tall, w = Math.cos(a) * r * wide; const lat = lat0 + v, lon = lon0 + (w - bend * v - (face.sharp ? 0.9 * v * v : 0)) / Math.cos(lat0); p.push(...out(shape, [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)], 0.04)); if (i < 8 && j < 36) { const k = i * 37 + j; f.push(k, k + 37, k + 1, k + 1, k + 37, k + 38) } } add(geometryOf(p, f), shine) }

  // The neck: in the shadow of the chin, with hatching where the shadow ends
  const neck = (z, y, lift = 0) => new Vector3(-1.7 + Math.sqrt(Math.max(0, (4.62 + lift) ** 2 - z * z)), y, z)
  { const p = [], n = [], f = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 48; j++) { const a = j / 48 * Math.PI * 2, y = mix(-19, -3.5, i / 12), r = mix(5.05, 4.5, i / 12); p.push(-1.7 + Math.cos(a) * r, y, Math.sin(a) * r); n.push(Math.cos(a), 0, Math.sin(a)); if (i < 12 && j < 48) { const k = i * 49 + j; f.push(k, k + 49, k + 1, k + 1, k + 49, k + 50) } } add(geometryOf(p, f, n), cel(face.light, face.sharp ? 0.3 : -0.4)) }
  { const p = [], f = []; const end = (a) => -11.3 - 1.1 * Math.cos(a) - (face.sharp ? 1.6 * Math.sin(a + 0.4) : 0); for (let j = 0; j <= 40; j++) { const a = mix(-1.75, 1.75, j / 40); for (const y of [-5, end(a)]) { const r = mix(4.5, 5.05, (-3.5 - y) / 15.5) + 0.05; p.push(-1.7 + Math.cos(a) * r, y, Math.sin(a) * r) } if (j < 40) { const k = j * 2; f.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) } } add(geometryOf(p, f), face.sharp ? deep : shade)
    if (!face.sharp) for (let i = 0; i < 15; i++) { const z = -3.6 + i * 0.5; line([neck(z, -10.4 - 0.15 * (i % 3), 0.32), neck(z + 0.55, -12.3 + 0.35 * Math.abs(i - 7) / 7 - 0.3 * (i % 2), 0.34)], 0.05, [0.8, 0.2]) } }
  group.scale.setScalar(0.0104); return group
}
