// Screenshots of each <figure> on a route at one width: `node scripts/figure-shots.ts <url> <width>`.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:5173/'
const width = Number(process.argv[3] ?? 1440)
mkdirSync('shots', { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: { width, height: 900 },
  deviceScaleFactor: width < 600 ? 2 : 1,
  reducedMotion: 'reduce',
})
page.on('console', (m) => {
  if (m.type() === 'error') console.error(m.text())
})
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(300)
const figures = await page.locator('figure').all()
const slug = new URL(url).pathname.replaceAll('/', '') || 'home'
for (const [i, f] of figures.entries()) {
  const path = `shots/fig-${slug}-${i + 1}-${width}.png`
  await f.screenshot({ path })
  console.log(path)
}
await browser.close()
