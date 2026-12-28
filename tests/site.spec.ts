import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { projects, resumes, profile } from '../src/data'
import notes from '../src/art/mathNotes.json' with { type: 'json' }

// Intercept the production artifact under the real repository prefix.
// No live profile, market data or external host is needed.
const errors = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page, baseURL }) => {
  const failed: string[] = []
  errors.set(page, failed)
  page.on('pageerror', (error) => failed.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') failed.push(msg.text())
  })
  await page.route('**/*', async (route) => {
    const url = route.request().url()
    if (!url.startsWith(baseURL!)) return route.abort()
    const path = resolve('dist', url.slice(baseURL!.length).split(/[?#]/)[0] || 'index.html')
    if (!path.startsWith(resolve('dist') + '/')) return route.abort()
    try {
      await route.fulfill({ path })
    } catch {
      failed.push(url)
      await route.abort()
    }
  })
  await page.goto('./')
  await expect(page.locator('.figure canvas')).toHaveClass('painted')
})
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const close = async (page: Page) => {
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function overflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1)
  const dlg = page.getByRole('dialog')
  if (await dlg.count())
    expect(await dlg.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
}
test('overview, reduced motion, keyboard controls and employer navigation', async ({ page }) => {
  await expect(page.getByRole('heading', { name: profile.name })).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/still-mode/)
  await expect(page.locator('.intro h1>span').first()).toHaveCSS('animation-name', 'none')
  for (const title of [
    'Neural network',
    'Efficient frontier',
    'Distributed network',
    'Geometric initials',
    'Probability surface',
  ]) {
    await button(page, 'Next visualization').click()
    await expect(page.locator('figcaption')).toContainText(title)
  }
  await button(page, 'Expand visualization').click()
  await page.locator('dialog canvas').press('ArrowRight')
  await button(page, 'Reset orientation').click()
  await close(page)
  await page.getByTitle('Show BCI experience').click()
  await expect(page.locator('#job-bci')).toContainText('50+')
  await expect(page.locator('#job-bci .role-info')).toBeVisible()
  await overflow(page)
})
test('recruiter summary, verified email and both PDF downloads', async ({ page, browser, baseURL }) => {
  await button(page, 'Recruiter view').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Incoming January 2027')
  await expect(dialog).toContainText('Incoming May 2027')
  await expect(dialog.getByText(profile.email, { exact: true })).toHaveAttribute(
    'href',
    'mailto:' + profile.email,
  )
  await overflow(page)
  await close(page)
  for (const resume of resumes) {
    await button(page, 'Resumes').click()
    const downloads: string[] = []
    page.on('download', (d) => downloads.push(d.suggestedFilename()))
    await page.locator('.resume-menu').getByText(resume.label).click()
    await expect(dialog).toHaveAccessibleName('Resume preview')
    const region = dialog.getByRole('region', { name: resume.label + ' resume' })
    await expect(region).toBeVisible()
    await expect(button(page, page.viewportSize()!.width <= 640 ? 'Text' : 'Page')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await button(page, 'Text').click()
    await expect(region.getByRole('heading', { name: 'Armaan Chahal' })).toBeVisible()
    await expect(region).toContainText('50+ hours weekly')
    await expect(region).toContainText(profile.email)
    await button(page, 'Page').click()
    await expect(region.getByRole('img')).toHaveAttribute(
      'src',
      './' + resume.file.replace('.pdf', '.svg'),
    )
    await expect
      .poll(() => region.getByRole('img').evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBe(612)
    await expect(region.getByRole('link', { name: profile.email })).toHaveAttribute(
      'href',
      'mailto:' + profile.email,
    )
    await button(page, 'Zoom in').click()
    await expect(page.getByTitle('Fit width')).toHaveText('125%')
    await overflow(page)
    await page.getByTitle('Fit width').click()
    expect(downloads).toHaveLength(0)
    const dl = page.waitForEvent('download', { timeout: 8000 })
    await dialog.getByRole('link', { name: 'Download PDF' }).click()
    const result = await dl
    expect(result.suggestedFilename()).toBe(resume.file)
    expect(result.url()).toBe(baseURL + resume.file)
    await close(page)
    await expect(button(page, 'Resumes')).toBeFocused()
  }
  // Browser-managed downloads bypass Playwright's network interception.
  // Exercise the real static download links too and verify the complete files.
  const staticPage = await browser.newPage({ javaScriptEnabled: false, acceptDownloads: true })
  await staticPage.goto(pathToFileURL(resolve('dist/index.html')).href)
  for (const resume of resumes) {
    const dl = staticPage.waitForEvent('download')
    await staticPage
      .locator('footer')
      .getByRole('link', { name: 'Download ' + resume.label + ' PDF' })
      .click()
    const result = await dl
    expect(result.suggestedFilename()).toBe(resume.file)
    expect((await readFile(await result.path())).equals(await readFile('public/' + resume.file))).toBe(
      true,
    )
  }
  await staticPage.close()
})
test('work filters, all studies and browser history', async ({ page }) => {
  await page.getByRole('link', { name: 'View projects' }).click()
  await button(page, 'Quantitative research').click()
  await expect(page.locator('.work-list button')).toHaveCount(3)
  await page.locator('#projects').getByRole('button', { name: 'Machine learning' }).click()
  await expect(page.locator('.spotlight h3')).toHaveText('AI Clinic')
  await button(page, 'Software engineering').click()
  await expect(page.locator('.spotlight h3')).toHaveText('Distributed Key-Value Store')
  await button(page, 'All work').click()
  for (const p of projects) {
    await page.locator('.work-list button').filter({ hasText: p.short }).click()
    await expect(page.locator('dialog h2')).toHaveText(p.title)
    await expect(page).toHaveURL(new RegExp('#project/' + p.id + '$'))
    await overflow(page)
    await page.goBack()
    await expect(page.locator('dialog')).toHaveCount(0)
  }
})
test('palette, deep links and the data workstation', async ({ page }) => {
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('tick data')
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog h2')).toContainText('Tick Data Engine')
  await page.reload()
  await button(page, '1m').click()
  await page.getByRole('combobox', { name: 'Query' }).selectOption({ label: 'Imbalance' })
  await page.getByRole('slider', { name: 'Bars back' }).press('End')
  await expect(page.locator('dialog .event')).toContainText('Imbalance')
  await close(page)
  await page.keyboard.press('Meta+k')
  await page.getByRole('combobox').fill('quantitative research')
  await page.keyboard.press('Enter')
  await expect(button(page, 'Quantitative research')).toHaveAttribute('aria-pressed', 'true')
})
test('lab recalculates allocation, fails over, recovers and reruns execution', async ({ page }) => {
  await page.locator('#lab').scrollIntoViewIfNeeded()
  const metric = page.locator('#lab .readouts strong').first()
  const before = await metric.innerText()
  for (const [name, key] of [
    ['Risk tolerance', 'End'],
    ['Max weight per asset', 'Home'],
    ['Cost per trade', 'End'],
  ]) {
    await page.getByRole('slider', { name }).press(key)
  }
  await expect(metric).not.toHaveText(before)
  await button(page, 'Replica failures').click()
  await page.getByTitle('Disable node 1').click()
  await button(page, 'Write').click()
  await expect(page.locator('.event')).toContainText('hint queued')
  await page.getByTitle('Disable node 2').click()
  await button(page, 'Read').click()
  await expect(page.locator('.event')).toContainText('Quorum unavailable')
  await page.getByTitle('Restore node 1').click()
  await expect(page.locator('.event')).toContainText('hinted handoff')
  await button(page, 'Read').click()
  await expect(page.locator('.event')).toContainText('42')
  await button(page, 'Order execution').click()
  await button(page, '120 min').click()
  await page.getByRole('slider', { name: 'Annual volatility' }).press('End')
  await page.getByRole('slider', { name: 'Order size' }).press('Home')
  const result = page.locator('tbody td').nth(1)
  const a = await result.innerText()
  await button(page, 'Run 320 new paths').click()
  await expect(result).not.toHaveText(a)
  await overflow(page)
})
test('skill graph, pipeline and original mathematics challenge', async ({ page }) => {
  await page.locator('.domains button').filter({ hasText: 'Machine learning' }).click()
  await button(page, 'ONNX').click()
  await page.locator('.connections button').first().click()
  await button(page, 'TVM / LLVM').click()
  await expect(page.locator('.pipeline p')).toContainText('machine code')
  await close(page)
  await button(page, 'Try a counting problem').click()
  await button(page, '20').click()
  await expect(page.locator('.challenge [role=status]')).toContainText('Try again')
  await button(page, '100').click()
  await expect(page.locator('.challenge [role=status]')).toContainText('Correct')
})
test('manual selection survives scroll, topic previews and motion opt-out', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('html')).not.toHaveClass(/still-mode/)
  await button(page, 'Geometric initials').click()
  await page.locator('.intro').getByText('neural networks').hover()
  await page.evaluate(() => {
    const f = document.querySelector('.figure')!.getBoundingClientRect()
    scrollBy(0, f.y + f.height * 0.25 - 90)
  })
  await expect(page.locator('figcaption')).toContainText('Geometric initials')
  await button(page, 'Reduce motion').click()
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/still-mode/)
})
test('axe WCAG A and AA checks on overview, lab and recruiter summary', async ({ page }) => {
  await page.locator('#lab').scrollIntoViewIfNeeded()
  await expect(page.locator('#lab .experiment')).toBeVisible()
  async function check() {
    const res = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(
      res.violations.map((v) => [v.id, v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary])]),
    ).toEqual([])
  }
  await check()
  await button(page, 'Recruiter view').click()
  await check()
})
test('compact layouts keep the plot, menus and diagrams within the viewport', async ({
  page,
}, testInfo) => {
  const widths =
    testInfo.project.name === 'mobile'
      ? [320, 350, 375, 390, 420, 530]
      : testInfo.project.name === 'tablet'
        ? [561, 740, 750, 815, 900, 940]
        : [1080, 1141, 1250, 1280, 1366, 1600]
  for (const width of widths) {
    await page.setViewportSize({ width, height: 760 })
    await overflow(page)
    await button(page, 'Resumes').click()
    const menu = (await page.locator('.resume-menu .downloads').boundingBox())!
    expect(menu.x).toBeGreaterThanOrEqual(0)
    expect(menu.x + menu.width).toBeLessThanOrEqual(width)
    await page.keyboard.press('Escape')
    const r = await page.locator('.figure>.plot').boundingBox()
    const h = await page.locator('h1').boundingBox()
    expect(r!.x + r!.width).toBeLessThanOrEqual(width + 1)
    if (width < 740) expect(r!.y).toBeGreaterThan(h!.y + h!.height)
  }
})
test('navigation, mobile menu, deep links and lab accessibility', async ({ page }, testInfo) => {
  if (testInfo.project.name !== 'desktop') {
    await button(page, 'Open menu').click()
    await page.getByRole('dialog').getByText('Experience').click()
  } else await page.locator('.top nav a[href="#experience"]').click()
  await expect(page).toHaveURL(/#experience$/)
  await button(page, 'Expand all').click()
  await expect(page.locator('.role-info:visible')).toHaveCount(5)
  await button(page, 'Collapse all').click()
  await button(page, 'Replica failures').click()
  await expect(page.locator('.ring')).toBeVisible()
  await page.getByTitle('Disable node 1').click()
  const results = await new AxeBuilder({ page })
    .include('#lab')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations.map((v) => [v.id, v.nodes[0]?.failureSummary])).toEqual([])
})
test('finds roles and copies the same email as the structured profile', async ({ page, context }) => {
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('Borealis')
  await page.keyboard.press('Enter')
  await expect(page.locator('#job-borealis .role-info')).toBeVisible()
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('copy email')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Email copied', { exact: true })).toBeVisible()
  const json = await page.evaluate(async () => (await fetch('./resume.json')).json())
  expect(json.email).toBe(profile.email)
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(json.email)
  expect(json.projects).toHaveLength(7)
  expect(json.education.graduation).toBe('December 2027')
})

test('the view holds indefinitely, optional playback wraps and selection stops it', async ({ page }) => {
  const caption = page.locator('figcaption')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await button(page, 'Geometric initials').click()
  await expect(button(page, 'Play visualizations')).toBeVisible()
  await expect(page.locator('.timeline,.elapsed')).toHaveCount(0)
  await page.clock.install()
  await page.clock.fastForward(68000)
  await expect(caption).toContainText('Geometric initials')
  await button(page, 'Play visualizations').click()
  await expect(button(page, 'Pause visualizations')).toBeVisible()
  await page.locator('.figure canvas').hover()
  await expect(page.locator('#figure-formula')).toBeVisible()
  await page.clock.fastForward(34000)
  await expect(caption).toContainText('Geometric initials')
  await page.mouse.move(1, 1)
  await expect(page.locator('#figure-formula')).toBeHidden()
  await page.clock.fastForward(19000)
  await expect(caption).toContainText('Probability surface')
  await button(page, 'Neural network').click()
  await expect(button(page, 'Play visualizations')).toBeVisible()
  await page.clock.fastForward(39000)
  await expect(caption).toContainText('Neural network')
})
test('choose by name or keyboard and jump to the correct study', async ({ page }) => {
  const caption = page.locator('figcaption')
  const choice = button(page, 'Distributed network')
  await choice.click()
  await expect(choice).toHaveAttribute('aria-pressed', 'true')
  await expect(caption).toContainText('Distributed network')
  await choice.press('ArrowLeft')
  await expect(caption).toContainText('Efficient frontier')
  await button(page, 'Expand visualization').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Equity research' }).click()
  await expect(page.locator('dialog h2')).toContainText('Quantitative Equity Research')
  await close(page)
  await page.locator('.intro').getByRole('button', { name: 'neural networks' }).click()
  await expect(page.locator('dialog h2')).toHaveText('AI Clinic')
})
test('the static profile, metadata and logo use the short name', async ({ page }) => {
  await expect(page).toHaveTitle(/^Armaan Chahal /)
  await expect(page.locator('h1')).toHaveAccessibleName('Armaan Chahal')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/Portfolio/ac.svg')
  const files = await page.evaluate(async () =>
    Promise.all(
      ['./', './resume.json', './portfolio.md', './llms.txt'].map(async (file) =>
        (await fetch(file)).text(),
      ),
    ),
  )
  expect(files.every((s) => s.includes('Armaan Chahal') && !/singh|résumé/i.test(s))).toBe(true)
})
test('dragging on the frontier moves risk and updates the allocation', async ({ page }) => {
  await page.locator('#lab').scrollIntoViewIfNeeded()
  const chart = page.locator('#lab .frontier-chart')
  await expect(chart).toBeVisible()
  await chart.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const r = (await chart.boundingBox())!
  const risk = page.getByRole('slider', { name: 'Risk tolerance' })
  await page.mouse.move(r.x + r.width * 0.25, r.y + r.height * 0.5)
  await page.mouse.down()
  await expect.poll(async () => Number(await risk.inputValue())).toBeLessThan(35)
  await page.mouse.move(r.x + r.width * 0.93, r.y + r.height * 0.55, { steps: 5 })
  await page.mouse.up()
  await expect(risk).toHaveValue('100')
  await overflow(page)
})
test('touch swipes step through figures while vertical gestures leave them in place', async ({
  page,
}) => {
  const el = page.locator('.figure canvas')
  async function swipe(dx: number, dy: number) {
    await el.dispatchEvent('pointerdown', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 146,
      clientY: 320,
    })
    await el.dispatchEvent('pointerup', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 146 + dx,
      clientY: 320 + dy,
    })
  }
  await swipe(-105, 8)
  await expect(page.locator('figcaption')).toContainText('Neural network')
  await swipe(-20, 150)
  await expect(page.locator('figcaption')).toContainText('Neural network')
  await swipe(105, 1)
  await expect(page.locator('figcaption')).toContainText('Probability surface')
})

test('topic previews and artwork lead into their matching studies', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const caption = page.locator('figcaption')
  for (const [name, figure] of [
    ['distributed systems', 'Distributed network'],
    ['neural networks', 'Neural network'],
    ['equity signals', 'Efficient frontier'],
  ]) {
    await page.locator('.intro').getByRole('button', { name }).hover()
    await expect(caption).toContainText(figure)
  }
  await page.getByRole('link', { name: 'View projects' }).click()
  await page.locator('.spotlight .preview-art').scrollIntoViewIfNeeded()
  const r = (await page.locator('.spotlight .preview-art').boundingBox())!
  await page.mouse.click(r.x + r.width * 0.4, r.y + r.height / 2)
  await expect(page.locator('dialog h2')).toContainText('Quantitative Equity Research')
})

test('the enlarged surface shares x across the contour map and section', async ({ page }) => {
  await button(page, 'Expand visualization').click()
  await button(page, 'Contours').click()
  const field = page.getByRole('slider', { name: 'Slice at x' })
  await field.press('End')
  await expect(field).toHaveValue('3.4')
  await expect(page.locator('dialog canvas')).toHaveAccessibleName(/contours/i)
  await button(page, 'Cross-section').click()
  await expect(field).toHaveValue('3.4')
  await page.locator('dialog canvas').press('ArrowLeft')
  await expect(field).toHaveValue('3.3')
  await button(page, 'Surface').click()
  await button(page, 'Reset orientation').click()
  await expect(field).toHaveValue('0.1')
  await overflow(page)
})
test('the project browser advances, wraps and handles touch without opening a study', async ({
  page,
}) => {
  const next = button(page, 'Next project preview')
  const title = page.locator('.spotlight h3')
  await button(page, 'Previous project preview').click()
  await expect(title).toHaveText(projects.at(-1)!.title)
  await next.click()
  await expect(title).toHaveText(projects[0].title)
  const art = page.locator('.spotlight .preview-art')
  const touch = { pointerType: 'touch', clientY: 123, pointerId: 22 }
  await art.dispatchEvent('pointerdown', { ...touch, clientX: 221 })
  await art.dispatchEvent('pointerup', { ...touch, clientX: 71 })
  await expect(title).toHaveText(projects[1].title)
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(page.locator('.work-list .index-mark')).toHaveCount(projects.length)
  await overflow(page)
})
test('selecting a date opens a matching role and shows verified workflows only', async ({ page }) => {
  for (const id of ['cjsf', 'wlu', 'bci', 'borealis', 'microsoft']) {
    const mark = page.locator('.career [aria-controls="info-' + id + '"]')
    await mark.click()
    await expect(mark).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#job-' + id + ' .role-info')).toBeVisible()
    await expect(page.locator('#job-' + id + ' .job-flow')).toHaveCount(
      ['borealis', 'microsoft'].includes(id) ? 0 : 1,
    )
  }
  await button(page, 'Collapse all').click()
  await expect(page.locator('.role-info:visible')).toHaveCount(0)
  await overflow(page)
})
test('allocation triangle moves the frontier and histograms follow the selected schedule', async ({
  page,
}) => {
  await page.locator('#lab').scrollIntoViewIfNeeded()
  const triangle = page.locator('.weight-map')
  await expect(triangle).toBeVisible()
  await triangle.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const r = (await triangle.boundingBox())!
  await page.mouse.click(r.x + r.width * 0.85, r.y + r.height * 0.86)
  const risk = page.getByRole('slider', { name: 'Risk tolerance' })
  expect(Number(await risk.inputValue())).toBeGreaterThan(65)
  await button(page, 'Order execution').click()
  await expect(page.locator('.histogram')).toHaveCount(4)
  await button(page, 'POV').click()
  await expect(page.locator('.selected-policy')).toContainText('POV')
  await expect(page.locator('#lab .trace').first()).toHaveAttribute('opacity', '0.18')
  await button(page, 'POV').click()
  await expect(page.locator('#lab .trace').first()).toHaveAttribute('opacity', '1')
  await overflow(page)
})
test('an offline replica receives a hint only after recovery', async ({ page }) => {
  await button(page, 'Replica failures').click()
  await page.getByTitle('Disable node 1').click()
  await button(page, 'Write').click()
  await expect(page.locator('.packet.write')).toHaveCount(2)
  await expect(page.locator('.pending')).toHaveCount(1)
  await page.getByTitle('Disable node 2').click()
  await button(page, 'Write').click()
  await expect(page.locator('.packet')).toHaveCount(0)
  await page.getByTitle('Restore node 1').click()
  await expect(page.locator('.packet.handoff')).toHaveCount(1)
  await expect(page.locator('.pending')).toHaveCount(0)
  await button(page, 'Read').click()
  await expect(page.locator('.packet.read')).toHaveCount(2)
})
test('the candlestick chart and quote book use the same time selection', async ({ page }) => {
  await page.evaluate(() => (location.hash = 'project/ticks'))
  const candles = page.locator('.tape-chart .chart')
  await expect(candles).toBeVisible()
  await candles.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const box = (await candles.boundingBox())!
  await page.mouse.click(box.x + box.width * 0.083, box.y + box.height * 0.5)
  await expect(page.getByRole('slider', { name: 'Bars back' })).toHaveValue('29')
  await expect(page.locator('dialog .lab-grid')).toContainText('09:30:29')
  await button(page, '5s').click()
  await expect(page.getByRole('slider', { name: 'Bars back' })).toHaveValue('0')
  await expect(page.locator('dialog .lab-grid')).toContainText('09:44:59')
  await overflow(page)
})
test('counting exercise lets a visitor build a six-step walk and change the start', async ({ page }) => {
  await button(page, 'Try a counting problem').click()
  await button(page, 'Start at server 4').click()
  for (const name of ['Clockwise', 'Counterclockwise'])
    for (let i = 0; i < 3; i++) await button(page, name).click()
  await expect(page.locator('.walk-study small')).toContainText('Back at the start')
  await expect(page.locator('.walk-study small')).toContainText('N4 → N5 → N1 → N2 → N1 → N5 → N4')
  await expect(button(page, 'Clockwise')).toBeDisabled()
  await button(page, 'Reset').click()
  await expect(button(page, 'Clockwise')).toBeEnabled()
  await overflow(page)
})
test('the waterfront changes ink palettes and exports a 4800-pixel PNG', async ({ page }) => {
  await page.locator('a.location').click()
  const scene = page.locator('.inlet canvas')
  const pixel = async () =>
    scene.evaluate((el) =>
      Array.from((el as HTMLCanvasElement).getContext('2d')!.getImageData(1, 135, 1, 1).data).join(','),
    )
  await expect(scene).toHaveAccessibleName(/^Dusk over Burrard Inlet/)
  const dusk = await pixel()
  await button(page, 'Dawn').click()
  await expect.poll(pixel).not.toBe(dusk)
  const dawn = await pixel()
  await button(page, 'Night').click()
  await expect.poll(pixel).not.toBe(dawn)
  const downloaded = page.waitForEvent('download')
  await button(page, 'Save panorama as PNG').click()
  const png = await downloaded
  expect(png.suggestedFilename()).toBe('Vancouver-Night-Armaan-Chahal.png')
  const data = await readFile(await png.path())
  expect(data.subarray(1, 4).toString()).toBe('PNG')
  expect(data.readUInt32BE(16)).toBe(4800)
  expect(data.readUInt32BE(20)).toBe(1170)
  await overflow(page)
})

test('all formulas, live values and sources work locally', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('wikipedia.org')) external.push(r.url())
  })
  const plot = page.locator('.figure>.plot canvas')
  const note = page.locator('#figure-formula')
  const caption = page.locator('figcaption')
  for (const item of notes.figures) {
    await caption.getByRole('button', { name: item.title, exact: true }).click()
    await plot.hover()
    await expect(note).toBeVisible()
    await expect(note).toContainText(item.formula)
    const box = (await plot.boundingBox())!
    const read = note.locator('.sample-value')
    await page.mouse.move(box.x + 0.28 * box.width, box.y + 0.46 * box.height)
    await expect(read).not.toHaveText(item.fallback)
    const value = await read.innerText()
    await page.mouse.move(box.x + box.width * 0.84, box.y + box.height * 0.51)
    await expect(read).not.toHaveText(value)
    await page.keyboard.press('Escape')
    await expect(note).toBeHidden()
    await button(page, 'Expand visualization').click()
    const panel = page.locator('#figure-detail')
    await expect(panel.getByRole('heading')).toHaveText(item.subject)
    await expect(panel).toContainText(item.formula)
    for (const source of item.sources)
      await expect(panel.getByRole('link', { name: source.title })).toHaveAttribute('href', source.url)
    await overflow(page)
    await close(page)
  }
  expect(external).toEqual([])
})
test('math is available by keyboard and pinned across changes', async ({ page }) => {
  const pin = button(page, 'Keep math visible')
  await pin.press('Enter')
  await expect(pin).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Neural network').click()
  await expect(page.locator('#figure-formula')).toBeVisible()
  await expect(page.locator('#figure-formula')).toContainText(notes.figures[1].formula)
  await pin.click()
  await expect(page.locator('#figure-formula')).toBeHidden()
})
test('touch or focus the model to see its formula', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'desktop') {
    await button(page, 'Expand visualization').focus()
    await page.locator('.figure canvas').press('ArrowRight')
    await expect(page.locator('#figure-formula')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#figure-formula')).toBeHidden()
    return
  }
  const expression = page.locator('#figure-formula')
  await page.locator('.figure canvas').tap()
  await expect(expression).toBeVisible()
  await page.locator('.figure canvas').tap()
  await expect(expression).toBeHidden()
})
test('preview from recruiter, footer and commands, with no PDF requests', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('.pdf')) requests.push(r.url())
  })
  const reader = page.getByRole('dialog', { name: 'Resume preview' })
  await button(page, 'Recruiter view').click()
  await page.locator('dialog').getByText(resumes[0].label).click()
  await expect(reader.getByRole('region')).toHaveAccessibleName(resumes[0].label + ' resume')
  await button(page, 'Quant / Research').click()
  await expect(reader.getByRole('link', { name: 'Download PDF' })).toHaveAttribute(
    'href',
    './' + resumes[1].file,
  )
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Recruiter view' })).toBeVisible()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await close(page)
  await page.locator('footer').getByText(resumes[1].label).click()
  await expect(reader.getByRole('region')).toHaveAccessibleName(resumes[1].label + ' resume')
  await close(page)
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill(resumes[0].label)
  await page.keyboard.press('Enter')
  await expect(reader.getByRole('region')).toHaveAccessibleName(resumes[0].label + ' resume')
  await close(page)
  expect(requests).toEqual([])
})
test('the inspector and both reading modes pass accessibility checks', async ({ page }) => {
  const check = async () => {
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(report.violations.map((v) => [v.id, v.nodes[0]?.target, v.nodes[0]?.failureSummary])).toEqual(
      [],
    )
  }
  await button(page, 'Expand visualization').click()
  await expect(page.locator('dialog canvas')).toHaveClass('painted')
  await check()
  await close(page)
  await button(page, 'Resumes').click()
  await page.locator('.resume-menu').getByText(resumes[0].label).click()
  await button(page, 'Page').click()
  await check()
  await button(page, 'Text').click()
  await check()
})

test('drag, step and inspect the Vancouver eclipse without external requests', async ({ page }) => {
  const urls: string[] = []
  page.on('request', (req) => {
    if (req.url().includes('wikipedia.org')) urls.push(req.url())
  })
  const open = button(page, 'Explore eclipse')
  await open.click()
  await expect(page.getByRole('dialog', { name: 'Solar eclipse' })).toBeVisible()
  await expect(button(page, 'Save wallpaper')).toBeEnabled()
  const box = (await page.locator('.eclipse-stage canvas').boundingBox())!
  const slider = page.getByRole('slider', { name: 'Moon position' })
  await expect(slider).toHaveAttribute('aria-valuetext', 'Totality, 100.0% covered')
  await page.mouse.move(box.width / 2, box.height * 0.32)
  await page.mouse.down()
  await page.mouse.move(box.width * 0.43, box.height * 0.32, { steps: 4 })
  await page.mouse.up()
  expect(Number(await slider.inputValue())).toBeLessThan(0)
  await slider.press('Home')
  await expect(slider).toHaveValue('-1000')
  await slider.press('ArrowRight')
  await expect(slider).toHaveValue('-975')
  await slider.press('End')
  await expect(slider).toHaveAttribute('aria-valuetext', 'Last contact, 0.0% covered')
  await button(page, 'Moon entering').click()
  await expect(slider).toHaveAttribute('aria-valuetext', 'Partial eclipse, 39.1% covered')
  await button(page, 'Geometry').click()
  await expect(page.locator('.orbit-notes')).toContainText(notes.eclipse.formula)
  await expect(page.locator('.orbit-notes a')).toHaveAttribute('href', notes.eclipse.source.url)
  expect(urls).toEqual([])
  const heading = (await page.locator('dialog .label').boundingBox())!
  expect(heading.x + heading.width).toBeLessThan((await button(page, 'Geometry').boundingBox())!.x)
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(report.violations.map((v) => [v.id, v.nodes[0]?.target, v.nodes[0]?.failureSummary])).toEqual(
    [],
  )
  await overflow(page)
  await close(page)
  await expect(open).toBeFocused()
})

test('eclipse playback resumes from a selected phase and saves an unobstructed PNG', async ({
  page,
}) => {
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('solar eclipse')
  await page.keyboard.press('Enter')
  await expect(button(page, 'Save wallpaper')).toBeEnabled()
  const slider = page.getByRole('slider', { name: 'Moon position' })
  await button(page, 'Moon leaving').click()
  await button(page, 'Play eclipse').click()
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(500)
  await button(page, 'Pause eclipse').click()
  const paused = Number(await slider.inputValue())
  await button(page, 'Play eclipse').click()
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(paused)
  await button(page, 'Totality').click()
  await expect(button(page, 'Play eclipse')).toBeVisible()
  await button(page, 'Geometry').click()
  const download = page.waitForEvent('download')
  await button(page, 'Save wallpaper').click()
  const png = await download
  const data = await readFile(await png.path())
  expect(data.subarray(1, 4).toString()).toBe('PNG')
  const { width, height } = page.viewportSize()!
  const size = width < height ? [1440, 2560] : [3840, 2160]
  expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual(size)
  expect(png.suggestedFilename()).toBe('Vancouver-Eclipse-' + size.join('x') + '.png')
  await close(page)
  await page.locator('a.location').click()
  await button(page, 'Eclipse').click()
  await expect(button(page, 'Save wallpaper')).toBeEnabled()
  await close(page)
  await overflow(page)
})
