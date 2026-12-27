// Run with Node and Poppler after replacing either of the public, redacted PDFs.
// No services, browser PDF plug-ins, or PDF processing are needed at runtime.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const documents = {}
for (const kind of ['Engineering', 'Quant']) {
  const stem = 'Armaan-Chahal-' + kind
  const pdf = 'public/' + stem + '.pdf'
  if (!/^Pages:\s+1$/m.test(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' })))
    throw Error('Expected a one-page resume')
  const text = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' })
  if (!text.includes('armaanchahal1501@gmail.com') || /\bSingh\b|(?:\d[ ()-]*){10}/i.test(text))
    throw Error('Check the public PDF before regenerating previews')
  const lines = []
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t) continue
    if (
      lines.length >= 2 &&
      ((/^\s/.test(line) && !t.startsWith('•')) || /^(Applied Multivariate|Microservices,)/.test(t))
    ) {
      lines[lines.length - 1] += ' ' + t
    } else lines.push(t.replace(/\s{3,}/g, '\t'))
  }
  // Read the annotation rectangles so the original links still work when enlarged.
  const layout = execFileSync('pdftohtml', ['-i', '-xml', '-zoom', '1', '-stdout', pdf], {
    encoding: 'utf8',
  })
  const links = Array.from(
    layout.matchAll(
      /<text top="(\d+)" left="(\d+)" width="(\d+)" height="(\d+)"[^>]*><a href="([^"]+)">([^<]+)<\/a><\/text>/g,
    ),
  )
    .filter((match) => /\w/.test(match[6]) && /^(https:\/\/|mailto:)/.test(match[5]))
    .map(([, top, left, width, height, href, label]) => ({
      top: +top,
      left: +left,
      width: +width,
      height: +height,
      href,
      label,
    }))
    .sort((a, b) => a.top - b.top || a.left - b.left)
  documents[stem + '.pdf'] = {
    links,
    sha256: createHash('sha256').update(readFileSync(pdf)).digest('hex'),
    lines,
  }
  // Preserve the embedded letter outlines so they stay sharp at every zoom.
  const page = execFileSync('pdftocairo', ['-svg', pdf, '-'], { encoding: 'utf8', maxBuffer: 5000000 })
    .replace(/glyph-/g, 'g')
    .replace(/(\d+\.\d{3})\d+/g, '$1')
    .replace('</defs>', '</defs><rect width="612" height="792" fill="white"/>')
    .replace(/>\n</g, '><')
  if (/<script|<image|href="(?!#)/i.test(page)) throw Error('Expected a self-contained vector page')
  writeFileSync('public/' + stem + '.svg', page)
}
writeFileSync('src/components/resumeText.json', JSON.stringify(documents, null, 2) + '\n')
