// Render the social graphic from the same fonts and geometric model as the site.
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
)
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    deviceScaleFactor: 2,
  })
  const base = 'https://portfolio.test/Portfolio/'
  await page.route('**/*', (r) => {
    if (!r.request().url().startsWith(base)) return r.abort()
    const file = resolve('dist', r.request().url().slice(base.length) || 'index.html')
    return file.startsWith(resolve('dist') + '/') ? r.fulfill({ path: file }) : r.abort()
  })
  await page.goto(base)
  await page.waitForSelector('canvas.painted')
  const data = await page.evaluate(async () => {
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 630
    const c = canvas.getContext('2d')
    const [stars, corona] = await Promise.all(
      ['night-sky', 'corona'].map(async (name) => {
        const img = new Image()
        img.src = './' + name + '.webp'
        await img.decode()
        return img
      }),
    )
    c.drawImage(stars, 0, 0, 1200, 630)
    const shadow = c.createLinearGradient(0, 0, 900, 0)
    shadow.addColorStop(0, '#090e10')
    shadow.addColorStop(0.43, '#090e10dc')
    shadow.addColorStop(1, '#090e1010')
    c.fillStyle = shadow
    c.fillRect(0, 0, 1200, 630)
    const r = 0.135 * 628
    c.save()
    c.translate(569 + 0.682 * 628, 113 + 0.285 * 422)
    c.strokeStyle = '#ffdeb44b'
    for (const radius of [1.24, 1.42]) {
      c.beginPath()
      c.arc(0, 0, r * radius, 0, Math.PI * 2)
      c.stroke()
      c.setLineDash([2, 3])
    }
    c.setLineDash([])
    c.strokeStyle = '#b6d8dc50'
    for (const scale of [1, 1.13, 1.37]) {
      c.beginPath()
      c.ellipse(0, 0, 2.41 * r * scale, 0.66 * r * scale, -0.45, 0, Math.PI * 2)
      c.stroke()
    }
    c.drawImage(corona, -2.5 * r, -2.5 * r, 5 * r, 5 * r)
    c.beginPath()
    c.fillStyle = '#030709'
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.fill()
    c.translate(0.634 * r, -0.773 * r)
    const flare = c.createRadialGradient(0, 0, 0, 0, 0, 39)
    flare.addColorStop(0, '#fff')
    flare.addColorStop(0.068, '#fff7d2')
    flare.addColorStop(0.25, '#ffab5396')
    flare.addColorStop(1, '#f6953800')
    c.fillStyle = flare
    c.fillRect(-39, -39, 78, 78)
    const ray = c.createLinearGradient(-80, 0, 80, 0)
    ray.addColorStop(0, '#ffeab800')
    ray.addColorStop(0.5, '#ffffef')
    ray.addColorStop(1, '#ffeab800')
    c.fillStyle = ray
    c.fillRect(-80, -0.5, 160, 1)
    c.rotate(-0.96)
    c.scale(0.66, 1)
    c.fillRect(-80, -0.5, 160, 1)
    c.restore()
    c.drawImage(document.querySelector('canvas.painted'), 569, 113, 628, 422)
    c.fillStyle = '#8dedc5'
    c.font = '500 18px "JetBrains Mono"'
    c.fillText('Vancouver, BC', 66, 132)
    c.fillStyle = '#f2f3ed'
    c.font = '575 107px "Bricolage"'
    c.letterSpacing = '-2px'
    c.fillText('Armaan', 62, 253)
    c.fillText('Chahal', 62, 351)
    c.fillStyle = '#8dedc5'
    c.fillText('.', 64 + c.measureText('Chahal').width, 351)
    c.fillStyle = '#bac6c2'
    c.font = '400 24px "Plex"'
    c.letterSpacing = '-.6px'
    c.fillText('Software engineering, machine learning', 66, 434)
    c.fillText('and quantitative research', 66, 468)
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
  })
  await writeFile('public/social.jpg', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
