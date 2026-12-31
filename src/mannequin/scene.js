import { AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, PCFShadowMap, Raycaster, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from 'three'
import { gripOf } from './grips.js'
import { createFoot, createHand, reachFor } from './limbs.js'
import { AROUND, frames, fullness, MUSCLES, RINGS, shape } from './anatomy.js'
import { solve } from './poses.js'
import { platesPerSide } from '../load.js'
import { muscles } from '../works.js'

const UP = new Vector3(0, 1, 0); const SIDE = new Vector3(0, 0, 1)
const v = (point) => new Vector3(point[0], point[1], point[2] || 0)
/** Half of a curl bar with bends: how far out each point is, and how far above the middle of the grip. */
const EZ_BAR = [[0, 0.02], [0.05, 0.02], [0.145, -0.033], [0.27, 0.033], [0.75, 0.033]]
const PLATE = { 25: ['#d02a2f', 0.225, 0.05], 20: ['#2360c4', 0.225, 0.045] }

/** A limb turned from a profile of [height 0-1, radius] pairs. */
function turned(profile, length) {
  const curve = []; const steps = 28
  for (let i = 0; i <= steps; i++) { const t = i / steps; let j = 1; while (j < profile.length - 1 && profile[j][0] < t) j++; const [a, ra] = profile[j - 1], [b, rb] = profile[j]; const x = Math.min(1, Math.max(0, (t - a) / (b - a))); curve.push(new Vector2(Math.max(0.0001, ra + (rb - ra) * x * x * (3 - 2 * x)), t * length)) }
  return new LatheGeometry(curve, 36)
}

/** Fine streaks that run the length of a muscle. */
function fibreTexture() {
  if (typeof document === 'undefined') return null
  const width = 128; const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = 4; const paint = canvas.getContext('2d'); let seed = 7
  for (let x = 0; x < width; x++) { seed = (seed * 16807) % 2147483647; const shade = 228 + Math.round(9 * Math.sin(x * Math.PI / 4) + seed % 17); paint.fillStyle = `rgb(${shade},${shade},${shade})`; paint.fillRect(x, 0, 1, 4) }
  const texture = new CanvasTexture(canvas); texture.wrapS = texture.wrapT = RepeatWrapping; texture.anisotropy = 4; return texture
}

/** Builds the body and the equipment of one exercise without drawing them, so that tests can measure the very same shapes. `head` is another head to wear, from head.js. Equipment is marked with `userData.gear`. */
export function buildFigure(name = '', { floor: platform = 2.1, head: worn, limbs } = {}) {
  const scene = new Scene(); const world = new Group(); scene.add(world)
  scene.add(new HemisphereLight('#f4f8fa', '#3a4146', 1.5), new AmbientLight('#ffffff', 0.25))
  const sun = new DirectionalLight('#ffffff', 2.6); sun.position.set(2.2, 4.2, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1.2, near: 0.5, far: 10 }); scene.add(sun)
  const rim = new DirectionalLight('#bcd3e6', 1.4); rim.position.set(-3, 2.5, -3); scene.add(rim)

  const material = (color, roughness = 0.62, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness })
  const skin = material('#d5dadb'), under = material('#c9cdcb', 0.6), steel = material('#b9c1c5', 0.32, 0.75), rubber = material('#3b4349', 0.8), pad = material('#596269', 0.75), yellow = material('#f2b600', 0.5)
  let gear = false
  const make = (geometry, surface, parent = world) => { const mesh = new Mesh(geometry, surface); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.gear = gear; parent.add(mesh); return mesh }
  const floor = make(new CircleGeometry(platform, 72), material('#343b40', 0.95)); floor.rotation.x = -Math.PI / 2; floor.castShadow = false

  // Body: a plain figure underneath, with the muscles laid over it. Torso parts have x to the front, y up the spine and z to the side.
  const ball = (radius, surface) => make(new SphereGeometry(radius, 32, 24), surface)
  const pelvis = new Group(), chest = new Group(); world.add(pelvis, chest)
  const blob = (parent, surface, [x, y, z], [sx, sy, sz]) => { const mesh = make(new SphereGeometry(1, 36, 28), surface, parent); mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); return mesh }
  blob(pelvis, under, [-0.004, 0.02, 0], [0.084, 0.1, 0.138]); blob(pelvis, under, [0, -0.05, 0], [0.066, 0.05, 0.07])
  const belly = blob(pelvis, under, [0.004, 0.16, 0], [0.086, 0.13, 0.116])
  const ribs = make(turned([[0, 0.105], [0.25, 0.125], [0.6, 0.138], [0.84, 0.118], [1, 0.045]], 0.37), under, chest); ribs.scale.set(0.72, 1, 1.02)
  const neck = make(new CylinderGeometry(0.044, 0.052, 0.15, 28), under, chest); neck.position.set(0.002, 0.395, 0)
  const head = new Group(); chest.add(head); head.position.set(0.02, 0.525, 0)
  if (worn) head.add(worn); else plainHead()
  function plainHead() {
    const skull = new SphereGeometry(1, 48, 40); const spots = skull.attributes.position
    for (let i = 0; i < spots.count; i++) {
      const x = spots.getX(i), y = spots.getY(i), z = spots.getZ(i); const low = Math.max(0, -y), ahead = Math.max(0, x); const nose = 0.017 * Math.exp(-((z / 0.17) ** 2) - (((y + 0.22) / 0.2) ** 2)) * ahead; const brow = 0.004 * Math.exp(-(((y - 0.06) / 0.09) ** 2)) * ahead; const eyes = 0.007 * Math.exp(-(((Math.abs(z) - 0.38) / 0.16) ** 2) - (((y + 0.1) / 0.1) ** 2)) * ahead; const mouth = 0.003 * Math.exp(-((z / 0.3) ** 2) - (((y + 0.58) / 0.03) ** 2)) * ahead
      spots.setXYZ(i, x * 0.098 * (1 - 0.3 * low) + low * 0.026 + nose + brow - eyes - mouth, y * 0.124, z * 0.077 * (1 - 0.26 * low * low))
    }
    skull.computeVertexNormals(); make(skull, skin, head)
    for (const z of [-0.073, 0.073]) blob(head, skin, [-0.006, -0.012, z], [0.015, 0.025, 0.008])
  }

  // The forearm and the shin end inside the carved wrist and ankle
  const LIMBS = {
    upperArm: turned([[0, 0.034], [0.3, 0.032], [0.7, 0.027], [1, 0.03]], 0.29), forearm: turned([[0, 0.032], [0.3, 0.031], [0.7, 0.023], ...(limbs ? [[0.78, 0.022], [0.9, 0.012]] : [[1, 0.022]])], 0.25),
    thigh: turned([[0, 0.062], [0.3, 0.062], [0.7, 0.046], [1, 0.043]], 0.43), shin: turned([[0, 0.044], [0.3, 0.036], [0.65, 0.028], ...(limbs ? [[0.8, 0.027], [0.92, 0.014]] : [[1, 0.028]])], 0.42),
  }
  const grain = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
  const sides = [1, -1].map((side) => {
    const limb = Object.fromEntries(Object.entries(LIMBS).map(([key, geometry]) => [key, make(geometry, under)]))
    limb.shoulderBall = ball(0.05, under); limb.elbowBall = ball(0.032, under); limb.hipBall = ball(0.07, under); limb.kneeBall = ball(0.046, under)
    limb.palm = createHand(limbs?.hand, grain, side); limb.sole = createFoot(limbs?.foot, grain, side); limb.palm.mesh.name = 'hand'; limb.sole.mesh.name = 'foot'; world.add(limb.palm.mesh, limb.sole.mesh)
    return limb
  })

  // Muscles share one mesh whose points are worked out again for every pose
  const row = AROUND + 1, perMuscle = RINGS * row, total = MUSCLES.length * 2 * perMuscle; const flesh = new BufferGeometry(); const points = new Float32Array(total * 3), normals = new Float32Array(total * 3)
  const colors = new Float32Array(total * 3)
  /** Colours every muscle. `level` gives 0 for a muscle at rest up to 1 for full red, or a colour of its own. */
  function paint(level) {
    const tendon = new Color('#e6e3da'), rest = new Color('#b9c0c3'), warm = new Color('#e08d80'), full = new Color('#d5332e'), belly = new Color(), tint = new Color()
    for (let n = 0; n < MUSCLES.length * 2; n++) { const muscle = MUSCLES[n % MUSCLES.length]; const amount = level(muscle.muscle); if (typeof amount === 'string') belly.set(amount); else if (amount <= 0.5) belly.lerpColors(rest, warm, amount * 2); else belly.lerpColors(warm, full, amount * 2 - 1)
      for (let ring = 0; ring < RINGS; ring++) for (let turn = 0; turn < row; turn++) { const at = n * perMuscle + ring * row + turn; const t = ring / (RINGS - 1); const { ends = 0.3 } = muscle
        tint.copy(tendon).lerp(belly, Math.min(1, Math.max(0, (fullness(muscle, t) - ends * 0.9) / (1 - ends) * 2.6))).toArray(colors, at * 3) } }
    if (flesh.attributes.color) flesh.attributes.color.needsUpdate = true
  }
  { const { main, helping, steady } = muscles(name); paint((muscle) => main.includes(muscle) ? 1 : helping.includes(muscle) ? 0.5 : steady.includes(muscle) ? 0.24 : 0); const uvs = new Float32Array(total * 2), faces = []
    for (let n = 0; n < MUSCLES.length * 2; n++) for (let ring = 0; ring < RINGS; ring++) for (let turn = 0; turn < row; turn++) { const at = n * perMuscle + ring * row + turn; uvs.set([turn / AROUND * (MUSCLES[n % MUSCLES.length].path ? 1 : 3), ring / (RINGS - 1)], at * 2); if (ring < RINGS - 1 && turn < AROUND) faces.push(at, at + 1, at + row, at + 1, at + row + 1, at + row) }
    flesh.setIndex(faces); flesh.setAttribute('position', new BufferAttribute(points, 3)); flesh.setAttribute('normal', new BufferAttribute(normals, 3)); flesh.setAttribute('color', new BufferAttribute(colors, 3)); flesh.setAttribute('uv', new BufferAttribute(uvs, 2)) }
  const fibres = fibreTexture(); const body = make(flesh, new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, map: fibres, bumpMap: fibres, bumpScale: 1.2 })); body.frustumCulled = false
  function flex(now) {
    now.sides.forEach((limb, index) => { const parts = frames(now, limb); MUSCLES.forEach((_, n) => shape(n, parts, points, (index * MUSCLES.length + n) * perMuscle * 3)) })
    for (let start = 0; start < total; start += perMuscle) for (let ring = 0; ring < RINGS; ring++) for (let turn = 0; turn < row; turn++) {
      const at = start + ring * row; const a = (at + (turn + 1) % AROUND) * 3, b = (at + (turn - 1 + AROUND) % AROUND) * 3, c = (start + Math.min(RINGS - 1, ring + 1) * row + turn) * 3, d = (start + Math.max(0, ring - 1) * row + turn) * 3
      const x1 = points[a] - points[b], y1 = points[a + 1] - points[b + 1], z1 = points[a + 2] - points[b + 2], x2 = points[c] - points[d], y2 = points[c + 1] - points[d + 1], z2 = points[c + 2] - points[d + 2]
      const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, long = Math.sqrt(x * x + y * y + z * z) || 1; const to = (at + turn) * 3; normals[to] = x / long; normals[to + 1] = y / long; normals[to + 2] = z / long
    }
    flesh.attributes.position.needsUpdate = flesh.attributes.normal.needsUpdate = true
  }

  // Equipment that moves with the hands
  gear = true
  const rod = (radius, length, surface, parent) => { const mesh = make(new CylinderGeometry(radius, radius, length, 28), surface, parent); mesh.rotation.x = Math.PI / 2; return mesh }
  const first = solve(name, 0); const held = new Group(); world.add(held)
  if (first.bar) {
    if (first.ez) for (const side of [1, -1]) EZ_BAR.slice(1).forEach(([out, off], index) => { const from = new Vector3(0, EZ_BAR[index][1], EZ_BAR[index][0] * side), to = new Vector3(0, off, out * side); const part = make(new CylinderGeometry(0.014, 0.014, from.distanceTo(to), 20), steel, held); part.position.copy(from).lerp(to, 0.5); part.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize()) })
    else rod(0.014, 1.5, steel, held)
    const heavy = /squat|deadlift|rack pull|thrust|good morning|calf|shrug/i.test(name) && !/front|overhead|thruster/i.test(name)
    const plates = platesPerSide(/curl|skull|upright|triceps/i.test(name) ? 0 : heavy ? 110 : 60).plates.filter((plate) => PLATE[plate])
    for (const side of [1, -1]) { rod(0.025, 0.36, steel, held).position.z = side * 0.88; let z = 0.7; for (const plate of plates) { const [color, radius, width] = PLATE[plate]; const disc = rod(radius, width, material(color, 0.55), held); disc.position.z = side * (z + width / 2); rod(0.07, width + 0.008, steel, held).position.z = side * (z + width / 2); z += width + 0.006 } if (!plates.length) for (const [radius, width] of [[0.13, 0.034]]) rod(radius, width, material('#1f9353', 0.55), held).position.z = side * (z + width / 2) }
  }
  if (first.handle) { const wide = first.handle[2]; rod(0.014, wide * 2, steel, held) }
  const dumbbell = (parent) => { rod(0.014, 0.14, steel, parent); for (const z of [-0.1, 0.1]) { const end = rod(0.052, 0.075, rubber, parent); end.position.z = z; const cap = rod(0.036, 0.079, steel, parent); cap.position.z = z } }
  const kettle = (parent) => { const body = make(new SphereGeometry(0.095, 32, 24), rubber, parent); body.position.y = -0.15; const arch = rod(0.013, 0.18, steel, parent); arch.position.y = 0; for (const z of [-0.08, 0.08]) { const post = make(new CylinderGeometry(0.013, 0.016, 0.1, 16), steel, parent); post.position.set(0, -0.045, z) } }
  const bells = sides.map((_, index) => { const group = new Group(); world.add(group); if (first.dumbbells && !first.sides[index].empty) (first.kettle ? kettle : dumbbell)(group); return group })
  if (first.single) dumbbell(held)
  if (first.kettlebell) kettle(held)
  const pulled = first.rope === 'below' ? -1 : 1 // the cable runs to the thumb end of a rope, unless it comes from below
  const ropes = first.rope ? sides.map(() => { const group = new Group(); world.add(group); rod(0.01, 0.17, rubber, group); const knot = make(new SphereGeometry(0.017, 20, 14), rubber, group); knot.position.z = -0.085 * pulled; return group }) : []
  const cables = first.cable ? (first.rope ? [0, 1] : [0]).map(() => { const line = make(new CylinderGeometry(0.005, 0.005, 1, 8), rubber); line.castShadow = false; return line }) : []

  // Equipment that stays put, except pads that follow the shins and a leg press sled that follows the feet
  const box = (size, position, surface = pad, tilt = 0) => { const mesh = make(new BoxGeometry(...size), surface); mesh.position.set(...position); mesh.rotation.z = tilt; return mesh }
  const cushion = (length, width, position, tilt = 0) => { const mesh = make(new CapsuleGeometry(0.035, length - 0.07, 6, 20), pad); mesh.scale.z = width / 0.07; mesh.rotation.z = Math.PI / 2 + tilt; mesh.position.set(...position); return mesh }
  const followers = []; const tones = { steel, rubber, pad, yellow, red: material(PLATE[25][0], 0.55), blue: material(PLATE[20][0], 0.55), band: material('#2f9e6b', 0.7) }
  const line = new Vector3(), point = new Vector3(); const stretch = (mesh, from, to) => { line.subVectors(to, from); mesh.position.copy(from); mesh.quaternion.setFromUnitVectors(UP, line.normalize()) }
  // Machines are put together from these two parts. Both may move: a link is a round bar between two points, a block is a box or a cushion.
  ;(first.props || []).forEach(({ type, both, tone, r, size, worn: cuff }, index) => { if (type === 'link' || type === 'block') for (const side of both ? [1, -1] : [1]) {
    const at = ([x, y, z = 0]) => new Vector3(x, y, z * side); const link = type === 'link'; const soft = tone === 'pad' && !link
    const mesh = link ? make(new CylinderGeometry(r, r, 1, r > 0.1 ? 40 : 20), tones[tone]) : make(soft ? new CapsuleGeometry(size[1] / 2, size[0] - size[1], 6, 20) : new BoxGeometry(...size), tones[tone]); if (soft) mesh.scale.z = size[2] / size[1]
    if (link && r < 0.01) mesh.castShadow = false
    mesh.userData.worn = cuff
    followers.push((pose) => { const prop = pose.props[index]; if (link) { const a = at(prop.a), b = at(prop.b); stretch(mesh, a, b); mesh.scale.y = a.distanceTo(b); mesh.position.lerp(b, 0.5) } else { mesh.position.copy(at(prop.at)); mesh.rotation.z = (soft ? Math.PI / 2 : 0) + prop.tilt * Math.PI / 180 } })
  } })
  // Balls may be squashed a little, and move like the rest
  ;(first.props || []).forEach(({ type, both, tone, r, squash = [1, 1, 1] }, index) => { if (type === 'ball') for (const side of both ? [1, -1] : [1]) { const mesh = make(new SphereGeometry(r, 40, 28), tones[tone]); mesh.scale.set(...squash); followers.push((pose) => { const { at, tilt = 0 } = pose.props[index]; mesh.position.set(at[0], at[1], (at[2] || 0) * side); mesh.rotation.z = tilt * Math.PI / 180 }) } })
  for (const prop of first.props || []) {
    const { type, x = 0, z = 0, height = 0 } = prop
    if (type === 'bench') { const width = prop.wide ? 1.0 : 0.27; if (prop.wide) box([prop.length, 0.08, width], [x, height - 0.04, z]); else cushion(prop.length, width, [x, height - 0.035, z]); for (const end of [-1, 1]) prop.wide ? [-0.4, 0.4].forEach((side) => box([0.05, height - 0.08, 0.05], [x + end * (prop.length / 2 - 0.05), (height - 0.08) / 2, side], rubber)) : (box([0.05, height - 0.06, 0.05], [x + end * (prop.length / 2 - 0.14), (height - 0.06) / 2, z], rubber), box([0.06, 0.04, 0.36], [x + end * (prop.length / 2 - 0.14), 0.02, z], rubber)) }
    if (type === 'incline') { const tilt = (90 + prop.lean) * Math.PI / 180; cushion(0.36, 0.3, [x + 0.12, height - 0.035, 0]); const from = [first.hip[0] - 0.02, height + 0.0]; const length = 0.86; cushion(length, 0.29, [from[0] - Math.cos(tilt) * length / 2 - Math.sin(tilt) * 0.048, from[1] + Math.sin(tilt) * length / 2 - Math.cos(tilt) * 0.048, 0], -tilt); box([0.05, height - 0.05, 0.05], [x + 0.1, (height - 0.05) / 2, 0], rubber); box([0.05, 0.62, 0.05], [x - 0.42, 0.31, 0], rubber); box([0.8, 0.04, 0.06], [x - 0.16, 0.02, 0], rubber); for (const end of [0.12, -0.44]) box([0.06, 0.04, 0.42], [x + end, 0.02, 0], rubber) }
    if (type === 'chair') { cushion(0.44, 0.36, [x + 0.04, height - 0.035, 0]); cushion(0.62, 0.32, [x - 0.252, height + 0.34, 0], -Math.PI / 2 + 0.12); box([0.07, height - 0.06, 0.07], [x, (height - 0.06) / 2, 0], rubber); box([0.5, 0.04, 0.42], [x, 0.02, 0], rubber) }
    if (type === 'stool') { cushion(0.36, 0.32, [x, height - 0.035, 0]); box([0.06, height - 0.06, 0.06], [x, (height - 0.06) / 2, 0], rubber); box([0.42, 0.04, 0.36], [x, 0.02, 0], rubber) }
    if (type === 'tower') { box([0.09, prop.y + 0.08, 0.12], [x, (prop.y + 0.08) / 2, 0], rubber); box([0.3, 0.04, 0.5], [x, 0.02, 0], rubber); if (prop.to !== undefined) box([Math.abs(x - prop.to) + 0.1, 0.07, 0.08], [(x + prop.to) / 2, prop.y + 0.05, 0], rubber); const wheel = rod(0.045, 0.03, yellow); wheel.position.set(...first.cable, 0) }
    if (type === 'rig') { rod(0.016, 1.5, steel).position.set(0, prop.y, 0); for (const side of [-0.74, 0.74]) { box([0.07, prop.y + 0.06, 0.07], [0, (prop.y + 0.06) / 2, side], rubber); box([0.6, 0.04, 0.09], [0, 0.02, side], rubber) } }
    if (type === 'plate') box([0.03, 0.34, 0.5], [prop.at[0], prop.at[1], 0], rubber, -0.35)
    if (type === 'pad') { const roll = rod(0.05, 0.42, pad); followers.push((pose) => roll.position.set(...pose.props.find((p) => p.type === 'pad').at, 0)) }
    if (type === 'sled') { const tilt = 42 * Math.PI / 180; cushion(0.42, 0.42, [prop.hip[0] - 0.02, prop.hip[1] - 0.14, 0], tilt * 0.3); cushion(0.78, 0.4, [prop.hip[0] - 0.372, prop.hip[1] + 0.137, 0], -tilt); const platform = box([0.05, 0.46, 0.62], [0, 0, 0], rubber, tilt); const back = [0.16, -0.16].map(() => rod(0.16, 0.05, material(PLATE[25][0], 0.55))); followers.push((pose) => { const at = pose.props[0].at; const x2 = at[0] + 0.1, y2 = at[1] + 0.09; platform.position.set(x2, y2, 0); back.forEach((disc, index) => disc.position.set(x2 + 0.1, y2 + 0.08, index ? -0.42 : 0.42)) }); const rail = 1.35; for (const side of [-0.34, 0.34]) box([rail, 0.05, 0.05], [prop.hip[0] + 0.55, prop.hip[1] + 0.2, side], rubber, tilt); box([0.06, 0.95, 0.72], [0.72, 0.47, 0], rubber); box([0.06, 0.3, 0.5], [-0.62, 0.15, 0], rubber); box([1.4, 0.04, 0.08], [0.05, 0.02, 0], rubber) }
  }

  const basis = new Matrix4()
  const place = (group, at, [front, up, out]) => { basis.makeBasis(v(front), v(up), v(out)); group.position.set(...at); group.quaternion.setFromRotationMatrix(basis) }
  const gently = (from, to, value) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t) }
  function pose(k, life) {
    const now = solve(name, k, life); const breath = now.breath || 0
    place(pelvis, now.middle, now.pelvis); place(chest, now.waist, now.chest); belly.rotation.z = -(now.bend || 0) * Math.PI / 360
    ribs.scale.set(0.72 * (1 + 0.035 * breath), 1, 1.02 * (1 + 0.012 * breath)); belly.scale.x = 0.086 * (1 + 0.03 * breath)
    // Keep the face looking ahead instead of at the floor in standing hinges. The head turns on top of the neck.
    const { yaw: look = 0, nod = 0, roll = 0 } = now.head || {}; const up = now.lean * Math.PI / 500 * gently(8, 34, now.lean) * (1 - gently(74, 90, now.lean))
    head.rotation.set(-roll * Math.PI / 180, look * Math.PI / 180, up - nod * Math.PI / 180, 'YZX'); head.position.set(0.012, 0.055, 0).applyEuler(head.rotation); head.position.x += 0.008; head.position.y += 0.47
    now.sides.forEach((side, index) => {
      const limb = sides[index]; const p = Object.fromEntries(['hip', 'knee', 'ankle', 'shoulder', 'elbow', 'hand'].map((key) => [key, v(side[key])]))
      const grip = gripOf(name, now, index), hand = reachFor(grip, p, side); side.wrist = hand.wrist.toArray(); limb.palm.place(hand)
      stretch(limb.thigh, p.hip, p.knee); stretch(limb.shin, p.knee, p.ankle); stretch(limb.upperArm, p.shoulder, p.elbow); stretch(limb.forearm, p.elbow, hand.wrist); limb.forearm.scale.y = p.elbow.distanceTo(hand.wrist) / 0.25
      limb.shoulderBall.position.copy(p.shoulder); limb.elbowBall.position.copy(p.elbow); limb.hipBall.position.copy(p.hip); limb.kneeBall.position.copy(p.knee)
      limb.sole.place({ ankle: p.ankle, knee: p.knee, pitch: side.toes, turnout: side.turnout, rolled: side.rolled, ground: side.ground })
      // What each hand holds turns with it
      for (const thing of [bells[index], ropes[index]]) if (thing) { thing.position.copy(p.hand); thing.quaternion.setFromUnitVectors(SIDE, hand.thumb) }
      // A kettlebell hangs from its handle, or lies against the back of the forearm where `hung` says so. One that both hands hold is at `bell`
      if (now.kettle) { const own = index ? now.left?.hung || now.hung : now.hung; line.set(...(own || [0, -1, 0])); if (index) line.z *= -1; line.addScaledVector(hand.thumb, -line.dot(hand.thumb)).normalize().negate(); bells[index].quaternion.setFromRotationMatrix(basis.makeBasis(point.crossVectors(line, hand.thumb), line, hand.thumb)); if (now.bell && !index) bells[0].position.set(...now.bell) }
    })
    if (now.bar || now.handle) held.position.set(...(now.bar || now.handle).slice(0, 2), 0)
    if (now.ez) held.rotation.z = (now.ez.turn - 90 * now.ez.way) * Math.PI / 180 // it lies across the forearms
    if (now.single || now.kettlebell) { held.position.set(now.hands[0], now.hands[1], 0); if (now.single) { // its upper end is between the palms
      const tilt = (now.tilt || 0) * Math.PI / 180; const { along } = gripOf(name, now, 0); held.rotation.set(Math.PI / 2, 0, tilt, 'ZYX'); const [ahead, higher] = now.sits || [0.1, 0]; held.position.x += along[0] * ahead + Math.sin(tilt) * (0.1 - higher); held.position.y += along[1] * ahead - Math.cos(tilt) * (0.1 - higher)
    } else { const { elbow, hand } = now.sides[0]; const [ahead, down] = now.hung || [hand[0] - elbow[0], hand[1] - elbow[1]]; held.rotation.z = Math.atan2(ahead, -down) } }
    cables.forEach((cable, index) => { const from = now.rope ? new Vector3(0, 0, 0.085 * pulled).applyQuaternion(ropes[index].quaternion).add(ropes[index].position) : new Vector3(held.position.x, held.position.y, 0); const to = v(now.cable); cable.scale.y = from.distanceTo(to); line.subVectors(to, from); cable.position.copy(from).addScaledVector(line, 0.5); cable.quaternion.setFromUnitVectors(UP, line.normalize()) })
    followers.forEach((follow) => follow(now)); flex(now)
    return now
  }

  return { scene, world, sun, floor, body, flesh, fibres, perMuscle, first, pad, paint, pose }
}

/** Draws one exercise, or with `body` the figure standing on its own, seen from the front and the back and coloured by `paint`. `floor` is the radius of the platform. */
export function createMannequin(canvas, name = '', { body: alone = false, floor: platform = alone ? 0.5 : 2.1, head: worn, limbs } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.outputColorSpace = SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap
  const camera = new PerspectiveCamera(30, 1, 0.1, 40); const { scene, sun, floor, body, flesh, fibres, perMuscle, first, paint, pose } = buildFigure(name, { floor: platform, head: worn, limbs })

  // Frame the whole movement once, so the camera never has to move. Start behind the body when the main muscles are there.
  const low = new Vector3(Infinity, 0, 0), high = new Vector3(-Infinity, 0.6, 0)
  for (let i = 0; i <= 8; i++) { const now = solve(name, i / 8); const points = [now.shoulder.map((value, index) => value + now.chest[1][index] * 0.36), ...now.sides.flatMap((side) => [side.hand, side.knee, side.ankle, side.hip]), ...(now.cable ? [now.cable] : []), ...(now.frame || []), ...(first.props?.[0]?.type === 'sled' ? [[0.8, 1.3], [-0.95, 0]] : [])]; for (const [x, y] of points) { low.x = Math.min(low.x, x - 0.12); high.x = Math.max(high.x, x + 0.12); high.y = Math.max(high.y, y + 0.08) } }
  const target = new Vector3((low.x + high.x) / 2, high.y / 2, 0); floor.position.x = target.x
  const spread = alone ? 0.86 : Math.max(high.x - low.x, first.wide || (first.bar ? 1.5 : 1.0)); const behind = ['lats', 'mid back', 'rear shoulders', 'upper traps', 'hamstrings', 'glutes', 'calves'].includes(muscles(name).main[0]) && !/row|leg curl|thrust|bridge/i.test(name); let yaw = name === 'Hip thrust' ? 1.05 : behind || name === 'Barbell row' || name === 'Seated cable row' ? -0.8 : 0.62; let pitch = alone ? 0.06 : 0.2; let aspect = 1.6; let wide = 1, tall = 1; if (first.view !== undefined) yaw = first.view; if (alone) yaw = Math.PI / 2 - 0.35
  let aimYaw = yaw, aimPitch = pitch
  function draw() {
    const half = Math.tan(15 * Math.PI / 180); const distance = Math.max((high.y / 2 + 0.1) / half, (spread / 2 + 0.12) / (half * aspect)) + (alone ? 0.15 : 0.55)
    camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * distance, target.y + Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance); camera.lookAt(target)
    if (alone) sun.position.set(target.x + Math.sin(yaw - 0.7) * 3.4, 4.2, Math.cos(yaw - 0.7) * 3.4) // Light both views from the camera's side
    renderer.render(scene, camera)
  }
  /** The body from the front on the left half and from the back on the right half. */
  function drawBoth() {
    const front = yaw; renderer.setScissorTest(true)
    for (const side of [0, 1]) { yaw = front + side * Math.PI; renderer.setViewport(side * wide / 2, 0, wide / 2, tall); renderer.setScissor(side * wide / 2, 0, wide / 2, tall); draw() }
    yaw = front
  }
  const ray = new Raycaster()
  /** The muscle at a point of the canvas, in CSS pixels, or undefined. */
  function pick(x, y) {
    const half = alone ? wide / 2 : wide; const side = alone && x > half ? 1 : 0; const front = yaw; yaw += side * Math.PI; draw(); yaw = front
    ray.setFromCamera(new Vector2((x - side * half) / half * 2 - 1, 1 - y / tall * 2), camera); flesh.computeBoundingSphere(); const [hit] = ray.intersectObject(body); show()
    return hit && MUSCLES[Math.floor(hit.face.a / perMuscle) % MUSCLES.length].muscle
  }
  let sharpest = 2; let late = 17
  let shown = 0, lived; const show = (k = shown, life = lived) => { shown = k; lived = life; pose(k, life); if (alone) drawBoth(); else draw() }
  // A phone may take the graphics memory back from a hidden tab. Draw again once it returns, also when nothing is moving.
  const restored = () => show(); canvas.addEventListener('webglcontextrestored', restored)
  return {
    show, draw, paint, pick,
    resize(width, height) { wide = width; tall = height; aspect = (alone ? width / 2 : width) / height; camera.aspect = aspect; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(sharpest, window.devicePixelRatio || 1)); renderer.setSize(width, height, false) },
    /** Asks for another view. `ease` brings the figure there. */
    rotate(dx, dy) { aimYaw -= dx * 0.009; aimPitch = Math.min(1.1, Math.max(0.02, aimPitch + dy * 0.006)) },
    /** Turns part of the way to the view asked for, as much as fits in the time, and says whether there is more to come. */
    ease(seconds, rate = 6) { const part = 1 - Math.exp(-seconds * rate); yaw += (aimYaw - yaw) * part; pitch += (aimPitch - pitch) * part; if (Math.abs(aimYaw - yaw) + Math.abs(aimPitch - pitch) > 0.0008) return true; yaw = aimYaw; pitch = aimPitch; return false },
    drift(radians) { yaw += radians; aimYaw += radians },
    /** Tells the scene how long a frame took. When frames keep coming late, it draws fewer pixels. */
    pace(milliseconds) {
      if (milliseconds > 250) return
      late = late * 0.95 + milliseconds * 0.05
      if (late > 30 && sharpest > 1) { sharpest = sharpest > 1.5 ? 1.5 : 1; late = 17; renderer.setPixelRatio(Math.min(sharpest, window.devicePixelRatio || 1)) }
    },
    background(color) { scene.background = new Color(color) },
    dispose() { canvas.removeEventListener('webglcontextrestored', restored); scene.traverse((item) => { item.geometry?.dispose(); item.material?.dispose(); item.skeleton?.dispose() }); fibres?.dispose(); renderer.dispose() },
  }
}
