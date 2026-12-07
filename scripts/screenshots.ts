// Full-page screenshots of every route at three widths, plus a check for
// horizontal overflow. Start `pnpm dev` first, then `pnpm shots [baseUrl]`.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const base = process.argv[2] ?? 'http://localhost:5173'
const routes = (process.argv[3] ?? '/,/queues,/networks,/access').split(',')
const widths = [1440, 1080, 390]
const out = 'shots'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch()
let problems = 0
for (const width of widths) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    deviceScaleFactor: width < 600 ? 2 : 1,
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => {
    problems++
    console.error(`[${width}] page error: ${e.message}`)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      problems++
      console.error(`[${width}] console: ${m.text()}`)
    }
  })
  for (const route of routes) {
    await page.goto(base + route, { waitUntil: 'networkidle' })
    await page.waitForTimeout(400)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    if (overflow > 0) {
      problems++
      console.error(`[${width}] ${route} overflows by ${overflow}px`)
    }
    const name = route === '/' ? 'home' : route.slice(1).replaceAll('/', '-')
    await page.screenshot({
      path: `${out}/${name}-${width}.png`,
      fullPage: true,
    })
    console.log(`${out}/${name}-${width}.png`)
  }
  await page.close()
}
await browser.close()
process.exit(problems > 0 ? 1 : 0)
