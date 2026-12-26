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
