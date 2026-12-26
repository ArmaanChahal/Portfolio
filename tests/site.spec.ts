import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { projects, resumes, profile } from '../src/data'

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
    await button(page, 'Résumés').click()
    const dl = page.waitForEvent('download', { timeout: 8000 })
    await page.locator('.resume-menu').getByText(resume.label).click()
    const result = await dl
    expect(result.suggestedFilename()).toBe(resume.file)
    expect(result.url()).toBe(baseURL + resume.file)
  }
  // Browser-managed downloads bypass Playwright's network interception.
  // Exercise the real static download links too and verify the complete files.
  const staticPage = await browser.newPage({ javaScriptEnabled: false, acceptDownloads: true })
  await staticPage.goto(pathToFileURL(resolve('dist/index.html')).href)
  for (const resume of resumes) {
    const dl = staticPage.waitForEvent('download')
    await staticPage.locator('footer').getByText(resume.label).click()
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
test('active motion, scroll-driven morph, and manual opt-out', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('html')).not.toHaveClass(/still-mode/)
  await page.evaluate(() => {
    const f = document.querySelector('.figure')!.getBoundingClientRect()
    scrollBy(0, f.y + f.height * 0.25 - 90)
  })
  await expect(page.locator('figcaption')).toContainText('Neural network')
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
    await button(page, 'Résumés').click()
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

test('automatic figures advance, pause, resume and loop without any next clicks', async ({ page }) => {
  const caption = page.locator('figcaption')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const stop = button(page, 'Pause visualizations')
  await expect(stop).toBeVisible()
  await expect(caption).toContainText('Neural network', { timeout: 11500 })
  await stop.click()
  await expect(button(page, 'Play visualizations')).toBeVisible()
  const control = caption.getByRole('slider')
  await control.press('End')
  await expect(caption).toContainText('Geometric initials')
  await page.clock.install()
  await page.clock.runFor(7500)
  await expect(caption).toContainText('Geometric initials')
  await button(page, 'Play visualizations').click()
  await expect(caption).toContainText('Probability surface', { timeout: 11000 })
})
test('the track previews by pointer, supports keyboard navigation and respects reduced motion', async ({
  page,
}) => {
  const caption = page.locator('figcaption'),
    track = caption.getByRole('slider')
  await expect(page.locator('.elapsed')).toHaveCount(0)
  const box = (await track.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2)
  await expect(track).toHaveAttribute('aria-valuenow', '4')
  await expect(caption).toContainText('Distributed network')
  await track.press('ArrowLeft')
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
  expect(files.every((s) => s.includes('Armaan Chahal') && !s.toLowerCase().includes('singh'))).toBe(
    true,
  )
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
