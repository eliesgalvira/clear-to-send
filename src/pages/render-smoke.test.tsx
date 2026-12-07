import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from '@/App.tsx'

const pages: [string, string[]][] = [
  ['/', ['Hold the burst. Share the channel.', 'Fig. 0.1']],
  ['/queues', ['The balance cut', 'Fig. 2.1', 'Fig. 2.2', '0.3336']],
  ['/networks', ['Equal marginal delay', '145.58', '228.0']],
  ['/access', ['Senses and blocks per successful packet', '1.111', '2.00']],
]

/** Visible text only: KaTeX's MathML copy and tags are dropped. */
function text(html: string): string {
  return html
    .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
    .replace(/<!-- -->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
}

describe('pages render', () => {
  for (const [path, expected] of pages) {
    it(path, () => {
      const html = renderToString(
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>,
      )
      const t = text(html).replace(/\s+/g, ' ')
      for (const s of expected) expect(t).toContain(s)
    })
  }
})

describe('copy rules from DESIGN.md', () => {
  for (const [path] of pages) {
    it(`${path} has no em dashes, middle dots or curly quotes`, () => {
      const t = text(
        renderToString(
          <MemoryRouter initialEntries={[path]}>
            <App />
          </MemoryRouter>,
        ),
      )
      expect(t).not.toMatch(/—/)
      expect(t).not.toMatch(/·/)
      expect(t).not.toMatch(/[“”‘’]/)
    })
  }
})
