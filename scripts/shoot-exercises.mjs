// Takes the still pictures of the exercise library from the 3D mannequin and saves them in public/exercises, and the first picture of the welcome page in src. Run `npm run pictures` after
// changing a pose or the figure, or `npm run pictures -- "Squat" "Plank"` for some exercises. It draws them in a browser and needs Playwright, which is not one of the project's packages: npm install --no-save playwright && npx playwright install chromium
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { findExercise, LIBRARY, pictureOf } from '../src/exercises.js'

const WIDTH = 480, HEIGHT = 270
/** How far into the repetition the picture is taken, from 0 (the start) to 1, where halfway doesn't show the exercise best. */
const MOMENTS = {
  'Side lunge': 0.95, 'Forward lunge': 0.9, 'Reverse lunge': 0.9, 'Curtsy lunge': 0.9, 'Walking lunge': 0.25, 'Bird dog': 0.25, 'Mountain climber': 0.25, 'Toes-to-bar': 0.9, 'V-up': 0.9, 'Dumbbell snatch': 0.92, 'Dumbbell thruster': 0.85, 'Clean and press': 0.9, 'Power clean': 0.95, Inchworm: 0.3, 'Dumbbell side bend': 0.9, 'Lateral raise': 0.9, 'Front raise': 0.9, 'Renegade row': 0.25, 'Plank shoulder tap': 0.25, Superman: 1, 'Fire hydrant': 1, 'Band pull-apart': 0.9, 'Skater jump': 0, 'Pistol squat': 0.9, 'Kettlebell swing': 0.9, 'Rear delt fly': 0.9, 'Box jump': 0.4, 'Jump squat': 0.8, 'Banded lateral walk': 0.25, 'Dumbbell sumo squat': 0.9, 'Hip abduction machine': 0.9, 'Step-up': 0.75, 'Single-leg Romanian deadlift': 0.9, 'Hanging leg raise': 0.8, 'Hanging knee raise': 0.9, 'Cable crunch': 0.9, 'Sit-up': 0.4, 'Bicycle crunch': 0.25, 'Cable woodchop': 0.8,
  'Kettlebell halo': 0.2, 'Cross-body hammer curl': 0.25, 'Spiderman push-up': 0.25, 'Cossack squat': 0.25, 'Hip hitch': 0, 'Barbell lunge': 1, 'Shrimp squat': 0.95, Snatch: 0.7, Clean: 0.72, 'Clean and jerk': 0.85, 'Hang clean': 1, 'Power snatch': 1, 'High pull': 1, 'Push jerk': 1, 'Kettlebell snatch': 1, 'Kettlebell clean and press': 1, 'Medicine ball slam': 0.1, 'Tuck jump': 0.55, 'Broad jump': 0.36, "World's greatest stretch": 1, 'Cable front raise': 0.9, 'Plate front raise': 0.9, 'Incline Y raise': 0.95, 'Cable hip abduction': 1, 'Cable hip adduction': 1, 'Glute kickback machine': 0.95, 'Cable glute kickback': 0.95, 'Standing leg curl': 0.95, Clamshell: 1, 'Donkey kick': 1, 'Side-lying external rotation': 1, 'Ski machine': 0.15, 'Low-to-high woodchop': 0.9, 'Low-to-high cable fly': 0.9, 'Kettlebell windmill': 0.8, 'Side-lying leg raise': 1, 'Machine lateral raise': 0.9, 'Landmine rotation': 0.2,
}
const PAGE = `<!doctype html><script type="module">
  import { loadFigure } from '/src/mannequin/figure.js'
  import { moment } from '/src/mannequin/poses.js'
  const build = await loadFigure()
  const draw = (name, { width, height, floor, background, k, life }) => {
    const figure = document.createElement('canvas'), picture = Object.assign(document.createElement('canvas'), { width, height })
    const mannequin = build(figure, name, { floor }); mannequin.resize(width, height); mannequin.show(k, life)
    const pen = picture.getContext('2d'); if (background) { pen.fillStyle = background; pen.fillRect(0, 0, width, height) }
    pen.drawImage(figure, 0, 0, width, height); mannequin.dispose()
    return picture.toDataURL('image/webp', 0.82).split(',')[1]
  }
  window.shoot = (name, k) => draw(name, { width: ${WIDTH}, height: ${HEIGHT}, background: '#1a1f23', k })
  // The same moment and size as the figure the welcome page puts in its place.
  window.shootWelcome = () => draw('Deadlift', { width: 1500, height: 1000, floor: 1.3, ...moment('Deadlift', 0, 0) })
  document.title = 'ready'
</script>`

const wanted = process.argv.slice(2), names = wanted.length ? wanted.map((name) => findExercise(name)?.name ?? name) : LIBRARY.map((exercise) => exercise.name)
const unknown = names.filter((name) => !findExercise(name)); if (unknown.length) throw new Error(`Not in the library: ${unknown.join(', ')}`)
const { chromium } = createRequire(import.meta.url)('playwright')
const root = fileURLToPath(new URL('../', import.meta.url)), folder = `${root}public/exercises/`; await mkdir(folder, { recursive: true })
const page = { name: 'pictures', configureServer: (server) => { server.middlewares.use('/pictures', (_, response) => { response.setHeader('Content-Type', 'text/html'); response.end(PAGE) }) } }
const server = await createServer({ root, configFile: false, appType: 'custom', logLevel: 'error', cacheDir: 'node_modules/.vite-pictures', plugins: [page], server: { host: '127.0.0.1', port: 5199 }, optimizeDeps: { entries: ['src/mannequin/scene.js'] } })
await server.listen(); const browser = await chromium.launch()
const open = async () => { const tab = await browser.newPage(); tab.on('pageerror', (error) => console.error(error.message)); await tab.goto(`${server.resolvedUrls.local[0]}pictures`); await tab.waitForFunction(() => globalThis.document.title === 'ready'); return tab }
try {
  const queue = [...names]
  await Promise.all(Array.from({ length: Math.min(3, queue.length) }, async () => {
    const tab = await open()
    for (let name = queue.shift(); name; name = queue.shift()) await writeFile(folder + pictureOf(name).split('/').at(-1), Buffer.from(await tab.evaluate(([exercise, k]) => globalThis.shoot(exercise, k), [name, MOMENTS[name] ?? 0.5]), 'base64'))
  }))
  if (!wanted.length) await writeFile(`${root}src/welcome-still.webp`, Buffer.from(await (await open()).evaluate(() => globalThis.shootWelcome()), 'base64'))
  console.log(`${names.length} pictures saved in public/exercises`)
} finally { await browser.close(); await server.close() }
