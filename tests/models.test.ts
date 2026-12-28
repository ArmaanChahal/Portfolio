import { clampPhase, covered, framing, position } from '../src/art/occultation'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import mathNotes from '../src/art/mathNotes.json'
import pages from '../src/components/resumeText.json'
import { shapes } from '../src/art/geometry'
import { resumes } from '../src/data'
import { contours } from '../src/art/Contours'
import { positions } from '../src/art/Routes'
import { messageRoute, scaleCosts } from '../src/lab/Charts'
import { expect, it } from 'vitest'
import {
  bars,
  efficient,
  initialCluster,
  operate,
  pick,
  portfolio,
  replicas,
  simulate,
  sum,
  tape,
  train,
} from '../src/lab/models'
import { density, minWeight, twoAssets, weightAtVolatility, initialPath } from '../src/art/geometry'
import { order, projects, jobs } from '../src/data'
it('the Gaussian mixture integrates to unit probability', () => {
  let s = 0
  for (let x = -9; x <= 9; x += 0.11) for (let y = -9; y <= 9; y += 0.11) s += density(x, y) * 0.11 ** 2
  expect(s).toBeCloseTo(1, 7)
})
it('places the minimum variance point at the turning point', () => {
  expect(twoAssets(minWeight)[0]).toBeLessThan(twoAssets(minWeight + 0.01)[0])
  expect(twoAssets(minWeight)[0]).toBeLessThan(twoAssets(minWeight - 0.01)[0])
})
it('honors long-only weight caps and excludes dominated portfolios', () => {
  for (const cap of [40, 65, 100]) {
    const { set, edge } = efficient(cap, 25)
    expect(
      set.every(
        (p) =>
          Math.max(...p.weights) <= cap / 100 + 1e-9 &&
          Math.min(...p.weights) >= 0 &&
          Math.abs(sum(p.weights) - 1) < 1e-9,
      ),
    ).toBe(true)
    expect(edge.every((p, i) => i === 0 || (p.vol >= edge[i - 1].vol && p.net > edge[i - 1].net))).toBe(
      true,
    )
    expect(pick(edge, 0)).toBe(set[0])
    expect(pick(edge, 100).net).toBe(Math.max(...set.map((p) => p.net)))
  }
})
it('charges basis points on one-way turnover, with zero cost at equal weights', () => {
  expect(portfolio([1 / 3, 1 / 3, 1 / 3], 40).cost).toBe(0)
  expect(portfolio([1, 0, 0], 30).cost).toBeCloseTo(0.002, 8)
  expect(portfolio([1, 0, 0], 30).net).toBeCloseTo(0.04, 8)
})
it('refuses writes and reads with fewer than two out of three owners', () => {
  const key = 'alpha',
    owners = replicas(key)
  let s = initialCluster()
  for (const node of owners.slice(0, 2)) s = operate(s, { type: 'toggle', node })
  s = operate(s, { type: 'write', key, value: 'blocked' })
  expect(s.seq).toBe(0)
  expect(operate(s, { type: 'read', key }).log[0]).toContain('rejected')
  expect(s.nodes.every((n) => !n.data[key] && !n.hints[key])).toBe(true)
})
it('delivers only the newest hinted value and keeps other keys separate', () => {
  const key = 'gamma',
    node = replicas(key)[0]
  let s = operate(initialCluster(), { type: 'toggle', node })
  for (const value of ['v1', 'v2']) s = operate(s, { type: 'write', key, value })
  expect(s.nodes[node].data[key]).toBeUndefined()
  expect(s.nodes[node].hints[key].version).toBe(2)
  s = operate(s, { type: 'toggle', node })
  expect(s.nodes[node].data[key].value).toBe('v2')
  expect(s.nodes[node].hints).toEqual({})
  expect(operate(s, { type: 'read', key: 'beta' }).log[0]).toContain('no value')
})
it('uses the newest available replica to repair a stale read', () => {
  let s = operate(initialCluster(), { type: 'write', key: 'alpha', value: 'latest' })
  s.nodes[0].data.alpha = { version: 0, value: 'stale' }
  s = operate(s, { type: 'read', key: 'alpha' })
  expect(s.nodes[0].data.alpha.value).toBe('latest')
  expect(s.log[0]).toContain('Repaired')
})
it('uses reproducible shared paths and fills every order by its deadline', () => {
  for (const horizon of [30, 60, 120]) {
    const result = simulate(4, 30, horizon, 20, 32)
    expect(result).toEqual(simulate(4, 30, horizon, 20, 32))
    for (const p of result) {
      expect(p.remaining[0]).toBeCloseTo(1)
      expect(p.remaining.at(-1)).toBeCloseTo(0)
      expect(p.remaining.every((x, i) => !i || x <= p.remaining[i - 1] + 1e-10)).toBe(true)
      expect(Number.isFinite(p.avg) && p.sd > 0).toBe(true)
    }
  }
})
it('preserves volume and recomputes VWAP and OHLC for each bar', () => {
  for (const t of [5, 15, 30, 60, 180]) {
    const rows = bars(t)
    expect(sum(rows.map((x) => x.volume))).toEqual(sum(tape.map((x) => x.size)))
    expect(
      rows.every(
        (x) =>
          x.low <= x.vwap &&
          x.vwap <= x.high &&
          x.high >= x.close &&
          x.low <= x.open &&
          Math.abs(x.imbalance) <= 1,
      ),
    ).toBe(true)
    expect(sum(rows.map((x) => x.volume * x.vwap))).toBeCloseTo(
      sum(tape.map((x) => x.size * x.price)),
      4,
    )
  }
})
it('both training methods converge to the objective minimum for skewed clients', () => {
  for (const n of [1, 5, 9]) {
    const data = train(n, 120)
    expect(data.avg.at(-1)).toBeCloseTo(data.optimum, 5)
    expect(data.admm.at(-1)).toBeCloseTo(data.optimum, 5)
  }
})
it('exposes seven unique case studies and keeps incoming roles free of conjecture', () => {
  expect(new Set(order['All work']).size).toBe(7)
  expect(
    projects
      .filter((p) => p.developing)
      .map((p) => p.id)
      .sort(),
  ).toEqual(['execution', 'store'])
  expect(jobs.filter((j) => j.incoming).every((j) => !j.details.length)).toBe(true)
})
it('maps hovered volatility back to a valid point on the efficient branch', () => {
  for (const w of [minWeight, 0.25, 0.5, 0.78, 1]) {
    expect(weightAtVolatility(twoAssets(w)[0])).toBeCloseTo(w, 6)
  }
  expect(weightAtVolatility(0)).toBeCloseTo(minWeight, 6)
  expect(weightAtVolatility(0.35)).toBeCloseTo(1, 6)
})
it('keeps both strokes of the AC mark continuous across the corners', () => {
  for (let i = 0; i < 2; i++) {
    const points = Array.from({ length: 501 }, (_, j) => initialPath(i, j / 500))
    expect(
      points.every(([x, y], k) => !k || Math.hypot(x - points[k - 1][0], y - points[k - 1][1]) < 2),
    ).toBe(true)
  }
})

it('all contour vertices lie on the requested mixture level to mesh precision', () => {
  const all = contours()
  expect(all).toHaveLength(19)
  for (const { level, lines } of all) {
    expect(lines.length).toBeGreaterThan(0)
    const error = Math.max(...lines.flat().map(([x, y]) => Math.abs(density(x, y) - level)))
    expect(error).toBeLessThan(0.00019)
  }
})
it('histograms count all paths and use the same extent and bin width for all policies', () => {
  for (const sigma of [5, 25, 60]) {
    const results = simulate(4, sigma, 60, 17, 320)
    const data = scaleCosts(results)
    expect(data.peak).toBeGreaterThan(0)
    results.forEach((row, i) => {
      expect(sum(data.bins[i])).toBe(320)
      expect(row.costs.length).toBe(320)
      expect(Math.max(...row.costs)).toBeLessThanOrEqual(data.hi)
      expect(Math.min(...row.costs)).toBeGreaterThanOrEqual(data.lo)
      expect(sum(row.costs) / 320).toBeCloseTo(row.avg)
    })
  }
})
it('signals only the actual destinations of successful writes, reads and handoff', () => {
  const [a, b, c] = replicas('alpha')
  const op = { type: 'write', key: 'alpha', value: '42' } as const
  let s = operate(initialCluster(), { type: 'toggle', node: a })
  expect(messageRoute(op, s, [b, c], op.key)).toEqual({ nodes: [b, c], kind: 'write' })
  s = operate(s, op)
  expect(messageRoute({ type: 'toggle', node: a }, s, [b, c], op.key)).toEqual({
    nodes: [a],
    kind: 'handoff',
  })
  expect(messageRoute({ type: 'toggle', node: a }, s, [b, c], 'other').kind).toBe('idle')
  s = operate(s, { type: 'toggle', node: b })
  expect(messageRoute(op, s, [c], op.key).nodes).toHaveLength(0)
  expect(messageRoute({ type: 'read', key: op.key }, s, [c], op.key).nodes).toHaveLength(0)
})
it('the ring challenge counts all starts and excludes non-returning paths', () => {
  let returns = 0
  for (let start = 0; start < 5; start++)
    for (let mask = 0; mask < 64; mask++) {
      const sequence = positions(Array.from({ length: 6 }, (_, j) => (mask & (1 << j) ? 1 : -1)))
      if ((sequence.at(-1)! + start + 10) % 5 === start) returns++
    }
  expect(returns).toBe(100)
})

it('each visualization has local notes and verifiable article links', () => {
  expect(mathNotes.figures.map((n) => n.title)).toEqual(shapes.map((s) => s.title))
  for (const note of mathNotes.figures) {
    expect(note.sources.length).toBeGreaterThan(0)
    expect(note.formula.length).toBeGreaterThan(8)
    for (const source of note.sources)
      expect(new URL(source.url).origin).toBe('https://en.wikipedia.org')
  }
})
it('the three summands in the readout agree with the plotted height', () => {
  for (const [x, y] of [
    [0, 0],
    [1.3, -0.4],
    [-1.96, -1.13],
    [3.1, 0.87],
  ]) {
    const terms: number[] = []
    const total = density(x, y, terms)
    expect(terms).toHaveLength(3)
    expect(terms.every((t) => t >= 0)).toBe(true)
    expect(terms.reduce((a, b) => a + b, 0)).toBeCloseTo(total, 12)
  }
})
it('previews match both current public PDFs and do not embed external code', () => {
  for (const r of resumes) {
    const pdf = readFileSync('public/' + r.file)
    const doc = pages[r.file as keyof typeof pages]
    expect(doc.sha256).toBe(createHash('sha256').update(pdf).digest('hex'))
    expect(doc.lines.join(' ')).not.toMatch(/Singh|1411@gmail/)
    expect(doc.lines[0]).toBe('Armaan Chahal')
    const svg = readFileSync('public/' + r.file.replace('.pdf', '.svg'), 'utf8')
    expect(svg).toContain('viewBox="0 0 612 792"')
    expect(svg).not.toMatch(/<script|<image|href="(?!#)/)
  }
})

it('computes overlap from contact to totality and back for equal discs', () => {
  expect(covered(-1)).toBe(0)
  expect(covered(0)).toBe(1)
  expect(covered(1)).toBe(0)
  expect(covered(0.5)).toBeCloseTo(2 / 3 - Math.sqrt(3) / (2 * Math.PI), 12)
  for (let i = 1; i <= 100; i++) {
    const t = i / 100
    expect(covered(-t)).toBe(covered(t))
    expect(covered(t)).toBeLessThan(covered((i - 1) / 100))
    expect(Math.hypot(...position(t))).toBeCloseTo(2 * t, 12)
  }
  expect(clampPhase(-1.25)).toBe(-1)
  expect(covered(2)).toBe(0)
})
it('keeps the disc above the water on phones, desktops and wallpaper exports', () => {
  for (const [width, height] of [
    [320, 700],
    [1440, 2560],
    [1366, 768],
    [3840, 2160],
    [844, 390],
  ]) {
    const { x, y, radius, water, breadth } = framing(width, height)
    expect(breadth).toBeGreaterThanOrEqual(width)
    expect(x - radius).toBeGreaterThan(0)
    expect(x + radius).toBeLessThan(width)
    expect(y - radius).toBeGreaterThan(0)
    expect(y + radius).toBeLessThan(water)
    expect(water).toBeLessThan(height)
  }
})
