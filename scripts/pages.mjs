// The original GitHub Pages deployment serves the repository root.
// Only previously generated assets are removed during a refresh.
import { cp, rm, readdir, readFile, mkdir } from 'node:fs/promises'
const html = await readFile('dist/index.html', 'utf8')
if (!html.includes('src="/Portfolio/assets/'))
  throw new Error('Build with PUBLIC_BASE=/Portfolio/ for GitHub Pages')
await mkdir('assets', { recursive: true })
for (const file of await readdir('assets')) {
  if (/-[a-zA-Z0-9_-]{8}\.(js|css|woff2)$/.test(file)) await rm('assets/' + file)
}
for (const file of await readdir('dist')) await cp('dist/' + file, file, { recursive: true })
