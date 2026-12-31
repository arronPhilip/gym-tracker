// Draws the browser tab icon and the phone icons from the logo in src/mark.js and saves them in public. Run `npm run icons` after changing the logo. It needs Playwright, like scripts/shoot-exercises.mjs.
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { SMALL_MARK } from '../src/mark.js'

const INK = '#14171a', PAPER = '#eef1f2', RED = '#e0353a', DEEP_RED = '#cf262d', folder = fileURLToPath(new URL('../public/', import.meta.url))
const { body, stripes: [stripe], width } = SMALL_MARK
/** The logo on a red tile. `share` is how much of the tile it takes and `radius` rounds the corners, for devices that don't cut the icon to their own shape. */
const tile = (share, radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${radius}" fill="${RED}"/><g transform="translate(${50 - share * 50} ${50 - share * 52}) scale(${share})"><path d="${body}" fill="#fff"/><path d="${stripe}" fill="none" stroke="${INK}" stroke-width="${width}"/></g></svg>`

// Without a tile the tab icon stays legible at 16 pixels. Its colours follow the browser's own light or dark look.
await writeFile(`${folder}favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 3 98 98"><style>.t{fill:${INK}}.s{stroke:${DEEP_RED}}@media (prefers-color-scheme:dark){.t{fill:${PAPER}}.s{stroke:${RED}}}</style><path class="t" d="${body}"/><path class="s" d="${stripe}" fill="none" stroke-width="${width}"/></svg>\n`)
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
for (const [file, size, drawing] of [['icon-192.png', 192, tile(0.68, 23)], ['icon-512.png', 512, tile(0.68, 23)], ['icon-maskable-512.png', 512, tile(0.6, 0)], ['apple-touch-icon.png', 180, tile(0.66, 0)]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style>${drawing}`); await page.screenshot({ path: folder + file, omitBackground: true }); await page.close()
}
await browser.close(); console.log('Icons saved in public')
