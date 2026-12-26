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
    c.fillStyle = '#0a0e0f'
    c.fillRect(0, 0, 1200, 630)
    const gradient = c.createRadialGradient(882, 294, 0, 882, 294, 392)
    gradient.addColorStop(0, '#112b24')
    gradient.addColorStop(1, '#0a0e0f')
    c.fillStyle = gradient
    c.fillRect(470, 0, 730, 630)
    c.fillStyle = '#84ccac11'
    for (let x = 595; x < 1200; x += 45) c.fillRect(x, 0, 1, 630)
    for (let y = 0; y < 630; y += 45) c.fillRect(595, y, 605, 1)
    c.drawImage(document.querySelector('canvas.painted'), 569, 113, 628, 422)
    c.fillStyle = '#8dedc5'
    c.font = '500 18px "JetBrains Mono"'
    c.fillText('VANCOUVER, BC', 66, 132)
    c.fillStyle = '#f2f3ed'
    c.font = '540 81px Geist'
    c.letterSpacing = '-4px'
    c.fillText('Armaan', 62, 258)
    c.fillText('Singh Chahal', 62, 345)
    c.fillStyle = '#8dedc5'
    c.fillText('.', 64 + c.measureText('Singh Chahal').width, 345)
    c.fillStyle = '#bac6c2'
    c.font = '400 24px Geist'
    c.letterSpacing = '-.6px'
    c.fillText('Software engineering, machine learning', 66, 434)
    c.fillText('and quantitative research', 66, 468)
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
  })
  await writeFile('public/social.jpg', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
