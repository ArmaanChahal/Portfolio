// All model inputs in this file are synthetic. No market or employer data.
export const assets = ['Defensive', 'Balanced', 'Growth']
export const rates = [0.042, 0.078, 0.126]
export const volatilities = [0.065, 0.146, 0.276]
export const correlations = [
  [1, 0.19, -0.08],
  [0.19, 1, 0.42],
  [-0.08, 0.42, 1],
]
export function portfolio(weights: number[], bps: number) {
  let variance = 0
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      variance += weights[i] * weights[j] * volatilities[i] * volatilities[j] * correlations[i][j]
  const turnover = weights.reduce((s, w) => s + Math.abs(w - 1 / 3), 0) / 2
  const cost = (turnover * bps) / 10000
  return {
    weights,
    vol: Math.sqrt(variance),
    net: weights.reduce((s, w, i) => s + w * rates[i], 0) - cost,
    turnover,
    cost,
  }
}
export type Allocation = ReturnType<typeof portfolio>
export function efficient(cap: number, bps: number) {
  const set: Allocation[] = []
  for (let i = 0; i <= 90; i++)
    for (let j = 0; j <= 90 - i; j++) {
      const w = [i / 90, j / 90, (90 - i - j) / 90]
      if (Math.max(...w) <= cap / 100 + 1e-12) set.push(portfolio(w, bps))
    }
  set.sort((a, b) => a.vol - b.vol || b.net - a.net)
  const edge: Allocation[] = []
  for (const p of set) if (!edge.length || p.net > edge.at(-1)!.net + 1e-10) edge.push(p)
  return { set, edge }
}
export function pick(edge: Allocation[], risk: number) {
  const limit = edge[0].vol + ((edge.at(-1)!.vol - edge[0].vol) * risk) / 100
  return edge.findLast((p) => p.vol <= limit + 1e-10)!
}
export function seeded(seed = 25) {
  let state = seed
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967296
  }
}
export const sum = (data: number[]) => data.reduce((a, b) => a + b, 0)
const normalized = (values: number[]) => {
  const total = sum(values)
  return values.map((x) => x / total)
}
export const policies = ['TWAP', 'VWAP', 'POV', 'Almgren–Chriss']
export function simulate(size: number, sigma: number, horizon: number, seed = 17, paths = 320) {
  const rand = seeded(seed),
    normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(rand() * 2 * Math.PI)
  const n = horizon / 5,
    target = size / 100
  const time = Array.from({ length: n }, (_, i) => (i + 0.5) / n)
  const forecast = normalized(time.map((t) => 0.65 + 2.2 * (t - 0.5) ** 2))
  const k = ((2.7 * sigma) / 25) * Math.sqrt(horizon / 60)
  const inventory = (i: number) => Math.sinh(k * (1 - i / n)) / Math.sinh(k)
  const ac = time.map((_, i) => inventory(i) - inventory(i + 1))
  const stats = policies.map((name) => ({
    name,
    costs: [] as number[],
    remaining: Array(n + 1).fill(0) as number[],
  }))
  for (let run = 0; run < paths; run++) {
    const volume = forecast.map((v) => ((v * horizon) / 390) * Math.exp(normal() * 0.36 - 0.0648))
    let remaining = 1
    const pov = volume.map((v, i) => {
      const q = i === n - 1 ? remaining : Math.min(remaining, (390 / horizon) * v)
      remaining = Math.max(0, remaining - q)
      return q
    })
    const quantities = [time.map(() => 1 / n), forecast, pov, ac]
    let s = sigma / 100,
      mid = 0
    const moves = time.map(() => {
      const previous = mid
      mid += s * Math.sqrt(5 / (252 * 390)) * normal() * 10000
      s *= Math.exp(0.08 * normal() - 0.0032)
      return previous
    })
    quantities.forEach((q, p) => {
      let done = 0,
        cost = 0
      stats[p].remaining[0] += 1 / paths
      q.forEach((slice, i) => {
        const temporary = (16 * slice * target) / volume[i]
        const permanent = 85 * target * (done + 0.5 * slice)
        cost += slice * (moves[i] + 1.5 + temporary + permanent)
        done += slice
        stats[p].remaining[i + 1] += (1 - done) / paths
      })
      stats[p].costs.push(cost)
    })
  }
  return stats.map(({ name, costs, remaining }) => {
    const avg = sum(costs) / paths
    return { name, avg, costs, sd: Math.sqrt(sum(costs.map((c) => (c - avg) ** 2)) / paths), remaining }
  })
}

// Single-writer model. Keys choose the first clockwise token and its successors.
export type Entry = { value: string; version: number }
type NodeState = { up: boolean; data: Record<string, Entry>; hints: Record<string, Entry> }
export type Cluster = { nodes: NodeState[]; seq: number; log: string[] }
export function replicas(key: string) {
  let hash = 0
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) % 1009
  const first = Math.floor((hash * 5) / 1009)
  return [first, (first + 1) % 5, (first + 2) % 5]
}
export const initialCluster = (): Cluster => ({
  nodes: Array.from({ length: 5 }, () => ({ up: true, data: {}, hints: {} })),
  seq: 0,
  log: ['Ready. Choose a key and write a value.'],
})
export type Operation =
  | { type: 'read'; key: string }
  | { type: 'write'; key: string; value: string }
  | { type: 'toggle'; node: number }
  | { type: 'reset' }
export function operate(state: Cluster, op: Operation): Cluster {
  if (op.type === 'reset') return initialCluster()
  const next = structuredClone(state)
  const record = (msg: string) => {
    next.log = [msg, ...state.log].slice(0, 4)
    return next
  }
  if (op.type === 'toggle') {
    const n = next.nodes[op.node]
    n.up = !n.up
    const id = 'N' + (op.node + 1)
    if (!n.up) return record(id + ' offline. Its local copies are retained.')
    const count = Object.keys(n.hints).length
    Object.assign(n.data, n.hints)
    n.hints = {}
    return record(
      id +
        ' online. ' +
        (count
          ? count + ' pending update' + (count === 1 ? '' : 's') + ' delivered by hinted handoff.'
          : 'No pending updates.'),
    )
  }
  const owners = replicas(op.key).map((i) => next.nodes[i])
  const alive = owners.filter((n) => n.up)
  if (alive.length < 2)
    return record(
      'Quorum unavailable. ' +
        alive.length +
        ' of 3 replicas online. ' +
        (op.type === 'read' ? 'Read' : 'Write') +
        ' rejected.',
    )
  if (op.type === 'write') {
    const entry = { value: op.value, version: ++next.seq }
    for (const n of owners) (n.up ? n.data : n.hints)[op.key] = entry
    return record(
      'Wrote “' +
        op.value +
        '” to ' +
        alive.length +
        ' of 3 replicas at v' +
        entry.version +
        '.' +
        (alive.length < 3 ? ' One hint queued.' : ''),
    )
  }
  const latest = alive
    .map((n) => n.data[op.key])
    .filter(Boolean)
    .sort((a, b) => b.version - a.version)[0]
  if (!latest) return record('Key “' + op.key + '” has no value.')
  let count = 0
  for (const n of alive)
    if (n.data[op.key]?.version !== latest.version) {
      n.data[op.key] = latest
      count++
    }
  return record(
    'Read “' +
      latest.value +
      '” at v' +
      latest.version +
      ' from ' +
      alive.length +
      ' replicas.' +
      (count ? ' Repaired ' + count + ' stale copies.' : ''),
  )
}

export type Tick = {
  time: number
  price: number
  size: number
  bid: number
  ask: number
  bidQty: number
  askQty: number
}
export function syntheticTape() {
  const r = seeded(246)
  const tape: Tick[] = []
  let mid = 10000,
    quoteTime = -1,
    bid = 0,
    ask = 0,
    bidQty = 0,
    askQty = 0
  for (let time = 0; time < 900; time++) {
    if (time > quoteTime) {
      quoteTime = time + Math.floor(r() * 4)
      mid += Math.round((r() - 0.51) * 6)
      const spread = r() > 0.68 ? 2 : 1
      bid = (mid - spread) / 100
      ask = (mid + spread) / 100
      bidQty = Math.round(100 + 900 * r())
      askQty = Math.round(100 + 900 * r())
    }
    tape.push({
      time,
      price: r() > 0.5 ? bid : ask,
      size: 10 * Math.ceil(r() * 30),
      bid,
      ask,
      bidQty,
      askQty,
    })
  }
  return tape
}
export const tape = syntheticTape()
export function bars(interval: number) {
  const rows = []
  for (let i = 0; i < tape.length; i += interval) {
    const chunk = tape.slice(i, i + interval),
      prices = chunk.map((t) => t.price)
    const volume = sum(chunk.map((t) => t.size)),
      depth = sum(chunk.map((t) => t.bidQty + t.askQty))
    rows.push({
      time: i,
      open: prices[0],
      high: Math.max(...prices),
      low: Math.min(...prices),
      close: prices.at(-1)!,
      volume,
      vwap: sum(chunk.map((t) => Math.round(t.price * 100) * t.size)) / (100 * volume),
      spread: sum(chunk.map((t) => t.ask - t.bid)) / chunk.length,
      imbalance: sum(chunk.map((t) => t.bidQty - t.askQty)) / depth,
      last: chunk.at(-1)!,
    })
  }
  return rows
}
export function orderBook(tick: Tick) {
  const r = seeded(tick.time)
  const side = (price: number, qty: number, direction: number) => {
    let total = 0
    return Array.from({ length: 22 }, (_, i) => {
      total += i ? Math.round(50 + 1100 * r()) : qty
      return { price: price + i * direction * 0.01, total }
    })
  }
  return [side(tick.bid, tick.bidQty, -1), side(tick.ask, tick.askQty, 1)]
}

// Minimize sum_i w_i (x - target_i)^2 / 2 with consensus ADMM or FedAvg.
export function train(skew: number, rounds = 18) {
  const weights = normalized([1, 1, skew]),
    targets = [1, 3, 9],
    optimum = sum(weights.map((w, i) => w * targets[i]))
  const avg = [0],
    admm = [0],
    u = [0, 0, 0],
    rho = 0.4
  for (let r = 0; r < rounds; r++) {
    const locals = targets.map((t) => avg[r] + 0.28 * (t - avg[r]))
    avg.push(sum(locals.map((v, i) => v * weights[i])))
    const x = targets.map((t, i) => (weights[i] * t + rho * (admm[r] - u[i])) / (weights[i] + rho))
    const z = sum(x.map((v, i) => v + u[i])) / 3
    admm.push(z)
    x.forEach((v, i) => {
      u[i] += v - z
    })
  }
  return { avg, admm, optimum }
}
