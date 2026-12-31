// Draws a dinner plate from above: sliced chicken for protein, rice for carbs and avocado with almonds for fat.
// Lengths are shares of the plate's radius. Angles run clockwise from the right.
const TURN = Math.PI * 2
export const RADIUS = 0.455 // of the canvas
const FOOD = 0.73

/** The same random numbers every time, so the food never jumps between frames. */
function dice(seed) { let state = seed; return () => { state = (state * 16807) % 2147483647; return state / 2147483647 } }
const step = (from, to, value) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t) }

function sprite(width, height, scale, paint) {
  const canvas = document.createElement('canvas'); canvas.width = Math.ceil(width * scale); canvas.height = Math.ceil(height * scale)
  const ctx = canvas.getContext('2d'); ctx.scale(scale, scale); ctx.translate(width / 2, height / 2); paint(ctx); return { canvas, width, height }
}
const shadow = (ctx, scale, colour, blur) => { ctx.shadowColor = colour; ctx.shadowBlur = blur * scale }

/** A slice of grilled chicken lying along x, 1 long and 0.3 wide. */
function chicken(scale, seed) {
  const roll = dice(seed); const bump = Array.from({ length: 6 }, () => (roll() - 0.5) * 0.024)
  const path = (ctx, inset = 0) => { ctx.beginPath(); ctx.moveTo(-0.46 + inset, 0.01); ctx.bezierCurveTo(-0.47 + inset, -0.075 + inset + bump[0], -0.24, -0.115 + inset + bump[1], 0.04, -0.13 + inset + bump[2]); ctx.bezierCurveTo(0.3, -0.142 + inset, 0.47 - inset, -0.105 + inset, 0.47 - inset, 0.0 + bump[3]); ctx.bezierCurveTo(0.47 - inset, 0.11 - inset, 0.28, 0.138 - inset + bump[4], 0.02, 0.125 - inset + bump[5]); ctx.bezierCurveTo(-0.22, 0.112 - inset, -0.45 + inset, 0.08 - inset, -0.46 + inset, 0.01); ctx.closePath() }
  return sprite(1.12, 0.42, scale, (ctx) => {
    ctx.save(); shadow(ctx, scale, 'rgba(48,24,8,.6)', 0.045); path(ctx); ctx.fillStyle = '#8a4a1c'; ctx.fill(); ctx.restore()
    path(ctx); ctx.save(); ctx.clip()
    const across = ctx.createLinearGradient(0, -0.14, 0, 0.14); across.addColorStop(0, '#a65d24'); across.addColorStop(0.16, '#d08a42'); across.addColorStop(0.42, '#eab56c'); across.addColorStop(0.68, '#d58f45'); across.addColorStop(0.9, '#a45a22'); across.addColorStop(1, '#7d3f16'); ctx.fillStyle = across; ctx.fillRect(-0.6, -0.2, 1.2, 0.4)
    for (let i = 0; i < 90; i++) { ctx.fillStyle = roll() > 0.5 ? `rgba(255,226,168,${0.05 + roll() * 0.13})` : `rgba(110,52,14,${0.05 + roll() * 0.15})`; ctx.beginPath(); ctx.ellipse((roll() - 0.5) * 0.95, (roll() - 0.5) * 0.26, 0.008 + roll() * 0.03, 0.004 + roll() * 0.008, (roll() - 0.5) * 0.5, 0, TURN); ctx.fill() }
    ctx.lineCap = 'round'; ctx.filter = 'none'
    for (let x = -0.34 + roll() * 0.04; x < 0.45; x += 0.155 + roll() * 0.02) { for (const [wide, colour] of [[0.05, 'rgba(92,40,10,.35)'], [0.03, 'rgba(58,24,8,.82)']]) { ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(x - 0.035, -0.13); ctx.quadraticCurveTo(x + 0.012, 0, x + 0.045, 0.13); ctx.stroke() } }
    ctx.strokeStyle = 'rgba(255,240,205,.5)'; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.moveTo(-0.3, -0.066); ctx.quadraticCurveTo(0.02, -0.1, 0.33, -0.088); ctx.stroke()
    ctx.restore(); path(ctx, 0.002); ctx.strokeStyle = 'rgba(72,32,10,.6)'; ctx.lineWidth = 0.008; ctx.stroke()
  })
}
/** A slice of avocado lying along x: skin side up, stone side down. */
function avocado(scale, seed) {
  const roll = dice(seed); const path = (ctx) => { ctx.beginPath(); ctx.moveTo(-0.46, 0.07); ctx.bezierCurveTo(-0.34, -0.1, -0.1, -0.165, 0.08, -0.16); ctx.bezierCurveTo(0.3, -0.155, 0.45, -0.06, 0.47, 0.075); ctx.bezierCurveTo(0.4, 0.09, 0.34, 0.06, 0.24, 0.02); ctx.bezierCurveTo(0.1, -0.03, -0.06, -0.005, -0.18, 0.045); ctx.bezierCurveTo(-0.28, 0.09, -0.4, 0.105, -0.46, 0.07); ctx.closePath() }
  return sprite(1.12, 0.46, scale, (ctx) => {
    ctx.save(); shadow(ctx, scale, 'rgba(24,36,6,.55)', 0.045); path(ctx); ctx.fillStyle = '#4d6b1c'; ctx.fill(); ctx.restore()
    path(ctx); ctx.save(); ctx.clip()
    const across = ctx.createRadialGradient(0.02, 0.36, 0.3, 0.02, 0.36, 0.56); across.addColorStop(0, '#f3e9a2'); across.addColorStop(0.35, '#e6e283'); across.addColorStop(0.68, '#b5cf57'); across.addColorStop(0.9, '#7fa531'); across.addColorStop(1, '#5c8222'); ctx.fillStyle = across; ctx.fillRect(-0.6, -0.25, 1.2, 0.5)
    for (let i = 0; i < 46; i++) { ctx.strokeStyle = `rgba(${roll() > 0.5 ? '255,255,214' : '120,150,40'},${0.06 + roll() * 0.12})`; ctx.lineWidth = 0.006; const x = (roll() - 0.5) * 0.85, y = (roll() - 0.6) * 0.22; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.03 + roll() * 0.05, y - 0.008 + roll() * 0.016); ctx.stroke() }
    ctx.restore(); ctx.strokeStyle = '#3c5514'; ctx.lineWidth = 0.02; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.45, 0.06); ctx.bezierCurveTo(-0.34, -0.1, -0.1, -0.16, 0.08, -0.155); ctx.bezierCurveTo(0.3, -0.15, 0.44, -0.06, 0.462, 0.065); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,230,.55)'; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(-0.22, -0.055); ctx.quadraticCurveTo(0.05, -0.125, 0.28, -0.07); ctx.stroke()
  })
}
function almond(scale) {
  return sprite(0.28, 0.2, scale, (ctx) => {
    const path = () => { ctx.beginPath(); ctx.moveTo(-0.105, 0); ctx.bezierCurveTo(-0.08, -0.068, 0.02, -0.075, 0.108, 0); ctx.bezierCurveTo(0.02, 0.075, -0.08, 0.068, -0.105, 0); ctx.closePath() }
    ctx.save(); shadow(ctx, scale, 'rgba(40,20,6,.65)', 0.03); path(); ctx.fillStyle = '#8f5526'; ctx.fill(); ctx.restore(); path(); const fill = ctx.createLinearGradient(0, -0.06, 0, 0.06); fill.addColorStop(0, '#d39a5c'); fill.addColorStop(0.45, '#b06f35'); fill.addColorStop(1, '#75401a'); ctx.fillStyle = fill; ctx.fill()
    ctx.strokeStyle = 'rgba(82,42,14,.55)'; ctx.lineWidth = 0.005; for (const y of [-0.026, -0.008, 0.01, 0.028]) { ctx.beginPath(); ctx.moveTo(-0.082, y * 0.7); ctx.quadraticCurveTo(0, y * 1.5, 0.082, y * 0.4); ctx.stroke() }
  })
}
function grain(scale, tone) {
  const [top, side] = [['#fffefa', '#ded3ba'], ['#fbf6ea', '#cfc2a5'], ['#fffdf5', '#d8ccb0'], ['#f4ecd9', '#c3b594']][tone]
  return sprite(0.15, 0.1, scale, (ctx) => { ctx.save(); shadow(ctx, scale, 'rgba(96,74,36,.5)', 0.016); ctx.fillStyle = side; ctx.beginPath(); ctx.ellipse(0, 0, 0.047, 0.0155, 0, 0, TURN); ctx.fill(); ctx.restore(); const fill = ctx.createLinearGradient(0, -0.015, 0, 0.016); fill.addColorStop(0, top); fill.addColorStop(0.55, top); fill.addColorStop(1, side); ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(0, 0, 0.046, 0.0148, 0, 0, TURN); ctx.fill() })
}
/** The empty plate, with its rim, its well and a thin blue line. */
function crockery(scale) {
  return sprite(2.2, 2.2, scale, (ctx) => {
    const ring = (radius, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, radius, 0, TURN); ctx.fill() }
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.42)'; ctx.shadowBlur = 0.08 * scale; ctx.shadowOffsetY = 0.035 * scale; ring(1, '#e8e8e4'); ctx.restore()
    const rim = ctx.createLinearGradient(-0.6, -0.8, 0.6, 0.8); rim.addColorStop(0, '#ffffff'); rim.addColorStop(0.5, '#f3f3ef'); rim.addColorStop(1, '#dcdcd6'); ring(1, rim)
    ctx.strokeStyle = 'rgba(120,122,116,.4)'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.arc(0, 0, 0.996, 0, TURN); ctx.stroke(); ctx.strokeStyle = '#3f6489'; ctx.lineWidth = 0.015; ctx.beginPath(); ctx.arc(0, 0, 0.958, 0, TURN); ctx.stroke()
    const slope = ctx.createLinearGradient(-0.5, -0.6, 0.5, 0.6); slope.addColorStop(0, '#d3d3cc'); slope.addColorStop(0.5, '#ecece7'); slope.addColorStop(1, '#ffffff'); ring(0.795, slope)
    const well = ctx.createRadialGradient(-0.1, -0.14, 0.1, 0, 0, 0.765); well.addColorStop(0, '#fcfcfa'); well.addColorStop(0.85, '#f2f2ee'); well.addColorStop(1, '#e2e2dc'); ring(0.765, well)
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.arc(0, 0, 0.885, -2.7, -1.7); ctx.stroke()
  })
}

/** Where rice may lie: spread evenly over the food's circle in three layers, darkest first. */
const RICE = (() => { const roll = dice(41); return Array.from({ length: 2700 }, (_, index) => ({ r: Math.sqrt(roll()) * 1.0, a: roll() * TURN, spin: roll() * TURN, tone: index < 700 ? 3 : index < 1500 ? 1 : roll() > 0.5 ? 0 : 2, size: 0.88 + roll() * 0.28 })) })()

export function createPlate(canvas) {
  const ctx = canvas.getContext('2d'); let size = 0; let art
  function resize(width) {
    const sharp = Math.min(2, window.devicePixelRatio || 1); const pixels = Math.round(width * sharp); if (pixels === size) return
    size = pixels; canvas.width = canvas.height = pixels; const scale = pixels * RADIUS
    art = { plate: crockery(scale), chicken: [3, 11, 29, 47].map((seed) => chicken(scale, seed)), avocado: [5, 17, 23].map((seed) => avocado(scale, seed)), almond: almond(scale), grains: [0, 1, 2, 3].map((tone) => grain(scale, tone)) }
  }
  const put = ({ canvas: image, width, height }, x, y, angle, wide = 1, tall = wide) => { ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(wide, tall); ctx.drawImage(image, -width / 2, -height / 2, width, height); ctx.restore() }
  /** Long slices side by side, like a fan. Their number follows the width of the portion. */
  function fan(images, from, width, reach, each, long, tall) {
    const count = Math.max(1, Math.round(width / each)); const gap = width / count
    for (let index = 0; index < count; index++) { const angle = from + gap * (index + 0.5); const middle = reach * 0.575; put(images[index % images.length], Math.cos(angle) * middle, Math.sin(angle) * middle, angle, reach * long, reach * tall * Math.min(1.25, gap / each)) }
  }
  /** `share` holds the three parts of the day, `turn` is where protein starts. Without a share the plate is empty. `fill` is how full it is, from 0 to 1. */
  function draw(share, turn, fill = 1) {
    if (!art) return
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, size, size); ctx.setTransform(size * RADIUS, 0, 0, size * RADIUS, size / 2, size / 2); put(art.plate, 0, 0, 0)
    if (!share) return
    const reach = FOOD * fill; const edges = [turn, turn + share.protein * TURN, turn + (share.protein + share.carbs) * TURN]
    // Rice first, since the slices lie on its edges
    { const from = edges[1], width = share.carbs * TURN; const inside = (a) => { const at = ((a - from) % TURN + TURN) % TURN; return Math.min(at, width - at) }
      ctx.save(); ctx.shadowColor = 'rgba(80,60,28,.5)'; ctx.shadowBlur = 0.05 * size * RADIUS; ctx.fillStyle = '#d9ccae'; ctx.beginPath(); ctx.moveTo(Math.cos(from + width / 2) * 0.09, Math.sin(from + width / 2) * 0.09); ctx.arc(0, 0, reach * 0.93, from + Math.min(0.09, width / 4), from + width - Math.min(0.09, width / 4)); ctx.closePath(); ctx.fill(); ctx.restore()
      for (const { r, a, spin, tone, size: large } of RICE) { const depth = inside(a) * r * reach; if (depth < 0.018) continue; const shown = step(0.012, 0.045, depth); put(art.grains[tone], Math.cos(a) * r * reach, Math.sin(a) * r * reach, spin, large * shown) } }
    fan(art.avocado, edges[2], share.fat * TURN, reach, 0.27, 0.86, 1.02)
    { const from = edges[2], width = share.fat * TURN; const count = Math.max(1, Math.round(width / 0.62)); for (let index = 0; index < count; index++) { const angle = from + width * (index + 0.5) / count; const r = reach * (0.9 + 0.07 * Math.sin(index * 2.4)); put(art.almond, Math.cos(angle) * r, Math.sin(angle) * r, angle + 0.8 + index * 1.7, 0.95) } }
    fan(art.chicken, edges[0], share.protein * TURN, reach, 0.31, 0.9, 1.06)
  }
  return { resize, draw }
}
