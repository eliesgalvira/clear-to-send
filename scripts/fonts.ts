// Copies the self-hosted faces from Fontsource into public/fonts.
// Run with `pnpm fonts` after changing a weight or subset.
import { copyFileSync, mkdirSync } from 'node:fs'

const FACES: Record<string, string[]> = {
  archivo: ['latin-500-normal', 'latin-600-normal'],
  'ibm-plex-sans': [
    'latin-400-normal',
    'latin-400-italic',
    'latin-500-normal',
    'greek-400-normal',
  ],
  'jetbrains-mono': [
    'latin-400-normal',
    'latin-500-normal',
    'greek-400-normal',
  ],
}

mkdirSync('public/fonts', { recursive: true })
for (const [family, files] of Object.entries(FACES)) {
  const dir = `node_modules/@fontsource/${family}`
  copyFileSync(`${dir}/LICENSE`, `public/fonts/LICENSE-${family}.txt`)
  for (const f of files) {
    copyFileSync(
      `${dir}/files/${family}-${f}.woff2`,
      `public/fonts/${family}-${f}.woff2`,
    )
  }
}
console.log('fonts copied')
