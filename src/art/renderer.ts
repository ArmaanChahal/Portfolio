import {
  density,
  weightAtVolatility,
  pointOn,
  project,
  twoAssets,
  minWeight,
  initialPath,
  type Camera,
  type Point,
} from './geometry'
type Ctx = CanvasRenderingContext2D
const mint = '#9affd8',
  gold = '#e1c48a',
  dim = '#8fa49e'
const path = (c: Ctx, pts: Point[], color: string, w = 1) => {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  c.lineWidth = w
  c.strokeStyle = color
  c.stroke()
}
const disc = (c: Ctx, [x, y]: Point, r: number, fill: string, stroke?: string) => {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineWidth = 1
    c.strokeStyle = stroke
    c.stroke()
  }
}
const label = (
  c: Ctx,
  [x, y]: Point,
  txt: string,
  color = dim,
  font = '14px "JetBrains Mono", monospace',
) => {
  c.fillStyle = color
  c.font = font
  c.fillText(txt, x, y)
}
function pin(c: Ctx, p: Point, hue = mint) {
  const g = c.createRadialGradient(...p, 0, ...p, 17)
  g.addColorStop(0, hue + '99')
  g.addColorStop(1, hue + '00')
  c.fillStyle = g
  c.fillRect(p[0] - 17, p[1] - 17, 34, 34)
  disc(c, p, 8.5, '#0d1e1bbc', hue + 'a0')
  disc(c, p, 3.7, hue)
}
const N = 144,
  M = 90
const at = (i: number, j: number, cam: Camera) =>
  pointOn((i / N) * 6.9 - 3.45, (j / M) * 5.65 - 2.825, cam)
export function distribution(c: Ctx, cam: Camera) {
  const { yaw } = cam
  const opacity = c.globalAlpha
  // Draw a projected reference grid and the density from the far side forward.
  c.save()
  const base = (x: number, z: number) => project(x, z, -0.047, cam)
  for (let i = -8; i <= 8; i++) {
    path(c, [base(i * 0.5, -3.1), base(i * 0.5, 3.1)], '#6ba79629', 0.72)
    path(c, [base(-4, i * 0.4), base(4, i * 0.4)], '#6ba79629', 0.72)
  }
  c.setLineDash([4, 5])
  path(c, [base(0, 0), project(0, 0, 1.22, cam)], '#a7dcca5e', 1)
  path(c, [base(-4, 0), base(4, 0)], '#a7dcca76', 1)
  path(c, [base(0, -3.55), base(0, 3.55)], '#a7dcca76', 1)
  c.setLineDash([])
  const direction = Math.cos(yaw) < 0 ? -1 : 1
  const rows: Point[][] = []
  for (let j = 0; j <= M; j++) {
    const row: Point[] = []
    for (let i = 0; i <= N; i++) row.push(at(i, direction > 0 ? j : M - j, cam))
    rows.push(row)
  }
  for (let j = 0; j <= M; j++) {
    const pts = rows[j]
    const fade = Math.min(1, 0.1 + Math.min(j, M - j) / 16)
    // Attenuate occluded strands without making the mesh opaque.
    if (j < M) {
      c.beginPath()
      for (const p of pts) c.lineTo(...p)
      for (let i = N; i >= 0; i--) c.lineTo(...rows[j + 1][i])
      c.fillStyle = 'rgba(7,26,23,' + 0.48 * fade + ')'
      c.fill()
    }
    const grad = c.createLinearGradient(0, 60, 0, 445)
    grad.addColorStop(0, '#d6ffea')
    grad.addColorStop(0.32, '#7af6c1')
    grad.addColorStop(0.64, '#38cd99')
    grad.addColorStop(1, '#1c876d')
    c.strokeStyle = grad
    c.lineWidth = j % 5 === 0 ? 1.1 : 0.78
    c.globalAlpha = opacity * fade * (j % 5 === 0 ? 0.94 : 0.79)
    c.beginPath()
    for (const p of pts) c.lineTo(...p)
    c.stroke()
    if (j > 0) {
      c.beginPath()
      for (let i = 0; i <= N; i += 2) {
        c.moveTo(...rows[j - 1][i])
        c.lineTo(...pts[i])
      }
      c.lineWidth = 0.63
      c.globalAlpha = opacity * fade * 0.55
      c.stroke()
    }
    c.globalAlpha = opacity * fade
    c.fillStyle = '#b5ffe1'
    for (let i = 0; i <= N; i += 2) {
      const [x, y] = pts[i]
      const d = j % 3 === 0 && i % 6 === 0 ? 1.72 : 1.02
      c.fillRect(x - d / 2, y - d / 2, d, d)
    }
    c.globalAlpha = opacity
  }
  // Soften the finite edges of the domain.
  c.globalCompositeOperation = 'destination-in'
  const mask = c.createRadialGradient(380, 245, 150, 380, 245, 390)
  mask.addColorStop(0, '#fff')
  mask.addColorStop(0.55, '#ffffffea')
  mask.addColorStop(1, '#ffffff00')
  c.fillStyle = mask
  c.fillRect(0, 0, 760, 510)
  c.restore()
  if (Math.abs(yaw + 0.39) < 0.45) {
    const main = pointOn(0.1, -0.44, cam),
      second = pointOn(2.05, 0.98, cam),
      left = pointOn(-1.96, -1.13, cam)
    c.setLineDash([3, 4])
    path(
      c,
      [main, [main[0], Math.max(main[1] - 36, 21)], [main[0] + 66, Math.max(main[1] - 36, 21)]],
      '#bddfd0a8',
    )
    path(c, [second, base(2.05, 0.98)], '#d9bc86b0')
    path(c, [left, base(-1.96, -1.13)], '#9afeda7f')
    c.setLineDash([])
    label(
      c,
      [main[0] + 75, Math.max(26, main[1] - 30)],
      'f (x, y)',
      '#d0dfd6',
      'italic 22px Georgia, serif',
    )
    pin(c, main)
    pin(c, second, gold)
    pin(c, left)
    const [x, y] = base(2.68, 2.95)
    label(c, [x - 14, y + 19], 'x', '#a2bcb3', 'italic 19px Georgia')
    const q = base(-3.4, 2.87)
    label(c, [q[0] - 12, q[1] + 9], 'y', '#a2bcb3', 'italic 19px Georgia')
  }
}

function nearest(nodes: Point[], cursor: Point) {
  let best = Infinity,
    index = 0
  nodes.forEach(([x, y], i) => {
    const d = (x - cursor[0]) ** 2 + (y - cursor[1]) ** 2
    if (d < best) {
      best = d
      index = i
    }
  })
  return index
}

// Sample a point on the actual projected surface, preferring the front at a fold.
export function inspectDensity(c: Ctx, cam: Camera, cursor: Point) {
  let best = Infinity,
    x = 0,
    z = 0
  function consider(i: number, j: number) {
    if (i < 0 || i > N || j < 0 || j > M) return
    const [u, v] = at(i, j, cam)
    const d = (u - cursor[0]) ** 2 + (v - cursor[1]) ** 2
    if (d <= best) {
      x = i
      z = j
      best = d
    }
  }
  for (let j = 0; j <= M; j += 3) for (let i = 0; i <= N; i += 3) consider(i, j)
  const [a, b] = [x, z]
  for (let j = b - 3; j <= b + 3; j += 0.5) for (let i = a - 3; i <= a + 3; i += 0.5) consider(i, j)
  if (best > 115 ** 2) return
  const p = at(x, z, cam),
    xv = (x / N) * 6.9 - 3.45,
    zv = (z / M) * 5.65 - 2.825
  path(
    c,
    Array.from({ length: N + 1 }, (_, k) => at(k, z, cam)),
    gold + 'c0',
    1.5,
  )
  path(
    c,
    Array.from({ length: M + 1 }, (_, k) => at(x, k, cam)),
    mint + 'a0',
    1.2,
  )
  pin(c, p, gold)
  const left = Math.max(5, Math.min(514, p[0] - 121)),
    top = p[1] > 90 ? p[1] - 75 : p[1] + 16
  c.fillStyle = '#081210f2'
  c.fillRect(left, top, 242, 55)
  label(
    c,
    [left + 10, top + 21],
    'x = ' + xv.toFixed(2) + '   y = ' + zv.toFixed(2),
    '#c2d9cf',
    '16px monospace',
  )
  label(c, [left + 10, top + 43], 'f(x, y) = ' + density(xv, zv).toFixed(5), gold, '17px monospace')
}

function network(c: Ctx, cam: Camera, ring: boolean, cursor?: Point, phase?: number) {
  const angle = cam.yaw + 0.39
  if (ring) {
    const nodes = Array.from({ length: 5 }, (_, i): Point => {
      const a = angle + i * Math.PI * 0.4 - Math.PI / 2
      return [380 + 243 * Math.cos(a), 254 + 178 * Math.sin(a)]
    })
    const primary = cursor ? nearest(nodes, cursor) : 0
    const order = (i: number) => (i - primary + 5) % 5
    c.setLineDash([5, 6])
    c.beginPath()
    c.ellipse(380, 254, 243, 178, 0, 0, Math.PI * 2)
    c.strokeStyle = '#94dbc196'
    c.stroke()
    c.setLineDash([])
    nodes.forEach((p, i) => nodes.slice(i + 1).forEach((q) => path(c, [p, q], '#6ff0c539', 1.1)))
    const origin = nodes[primary]
    nodes.forEach((p, i) => {
      if (order(i) === 1 || order(i) === 2) {
        path(c, [origin, p], mint, 2)
        if (phase !== undefined) {
          const t = (phase * 3) % 1
          disc(c, [origin[0] + (p[0] - origin[0]) * t, origin[1] + (p[1] - origin[1]) * t], 5, gold)
        }
      }
    })
    nodes.forEach(([x, y], i) => {
      const hue = i === primary ? gold : order(i) <= 2 ? mint : dim
      disc(c, [x, y], 36, '#0b1917', hue)
      disc(c, [x, y], 30, '#0e231f', hue + '77')
      label(c, [x - 13, y + 7], 'N' + (i + 1), hue, '21px monospace')
      if (i === primary) {
        c.textAlign = 'center'
        label(c, [x, y < 255 ? y - 47 : y + 58], 'Primary', gold, '16px monospace')
        c.textAlign = 'start'
      }
    })
    return
  }
  const counts = [4, 7, 6, 2]
  const columns = counts.map((n, i) =>
    Array.from({ length: n }, (_, j): Point => {
      const z = j - (n - 1) / 2
      return [
        380 + (i - 1.5) * 164 * Math.cos(angle * 0.35) + z * 36 * Math.sin(angle),
        253 + z * (48 + cam.tilt * 39) - (i - 1.5) * 36 * Math.sin(angle),
      ]
    }),
  )
  const nodes = columns.flat()
  const chosen = cursor ? nodes[nearest(nodes, cursor)] : null
  columns.forEach((col, i) =>
    col.forEach((p, j) => {
      if (i === 0) return
      columns[i - 1].forEach((q, k) => {
        const active = chosen ? chosen === p || chosen === q : (k + j) % 4 === 0
        path(
          c,
          [q, p],
          active ? (chosen ? gold + 'da' : '#79eec6aa') : '#5edad237',
          active ? 1.85 : 0.95,
        )
        if (active && phase !== undefined) {
          const t = ((phase * 6) % 3) - (i - 1)
          if (t >= 0 && t <= 1) disc(c, [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t], 3.5, gold)
        }
      })
    }),
  )
  columns.forEach((col, i) =>
    col.forEach((p, j) => {
      const hue = i === 3 || p === chosen ? gold : mint
      disc(c, p, 15, '#0a1d19', hue)
      disc(c, p, 5, hue)
      if (p === chosen) {
        disc(c, p, 21, '#0000', hue)
        c.textAlign = 'center'
        label(
          c,
          [380, 490],
          ['Input', 'Hidden layer 1', 'Hidden layer 2', 'Output'][i] +
            '   /   ' +
            (j + 1) +
            ' of ' +
            col.length,
          hue,
          '18px monospace',
        )
        c.textAlign = 'start'
      }
    }),
  )
}
function frontier(c: Ctx, cam: Camera, cursor?: Point, phase?: number) {
  const curve: Point[] = []
  const ft = (w: number): Point => {
    const [x, y] = twoAssets(w)
    return [118 + (x - 0.093) * 3150, 415 - (y - 0.045) * 3800]
  }
  for (let i = 0; i <= 100; i++) {
    curve.push(ft(i / 100))
  }
  for (let i = 0; i < 7; i++) {
    path(
      c,
      [
        [80, 66 + i * 60],
        [673, 66 + i * 60],
      ],
      '#90bfa42a',
    )
    path(
      c,
      [
        [101 + i * 92, 53],
        [101 + i * 92, 427],
      ],
      '#90bfa42a',
    )
  }
  label(c, [86, 38], 'Expected return')
  label(c, [541, 465], 'Volatility')
  const split = Math.ceil(minWeight * 100)
  path(c, curve.slice(0, split + 1), dim, 2)
  path(c, curve.slice(split), mint, 3)
  for (let i = 0; i < 101; i += 5) disc(c, curve[i], 3, mint)
  const w = cursor
    ? weightAtVolatility(0.093 + (cursor[0] - 118) / 3150)
    : Math.max(
        minWeight,
        Math.min(
          1,
          0.61 + cam.yaw * 0.4 + (phase === undefined ? 0 : 0.27 * Math.sin(phase * 2 * Math.PI)),
        ),
      )
  const p = ft(w)
  c.setLineDash([3, 4])
  path(c, [[80, p[1]], p, [p[0], 426]], gold)
  c.setLineDash([])
  pin(c, p, gold)
  const [risk, ret] = twoAssets(w)
  label(c, [p[0] + 16, p[1] - 13], (100 * ret).toFixed(2) + '%', gold)
  label(c, [p[0] - 22, 451], (100 * risk).toFixed(2) + '%', gold)
}
function initials(c: Ctx, cam: Camera, cursor?: Point, phase?: number) {
  const x = cursor ? (cursor[0] - 380) / 290 : 0
  const angle = cam.yaw + x + (phase === undefined ? 0 : 0.32 * Math.sin(phase * Math.PI * 2))
  for (let i = 0; i < 2; i++)
    for (let j = -16; j <= 16; j++) {
      const pts: Point[] = []
      for (let k = 0; k <= 120; k++) {
        const [x, y] = initialPath(i, k / 120)
        pts.push([x + j * 1.78 * Math.cos(angle), y + Math.sin(angle) * j * 2.4])
      }
      path(c, pts, j === 0 ? gold : '#76fac9a5', j === 0 ? 2 : 1)
    }
  pin(c, [661, 365], mint)
}
export function paint(c: Ctx, idx: number, cam: Camera, cursor?: Point, phase?: number) {
  if (idx === 0) distribution(c, cam)
  if (idx === 1 || idx === 3) network(c, cam, idx === 3, cursor, phase)
  if (idx === 2) frontier(c, cam, cursor, phase)
  if (idx === 4) initials(c, cam, cursor, phase)
}

// Match samples by row and column to retain spatial coherence during morphs.
function sample(idx: number, u: number, v: number, cam: Camera): Point {
  if (idx === 0) return at(u * N, v * M, cam)
  if (idx === 4) return initialPath(Math.floor(u * 1.9999), (u * 1.9999) % 1)
  if (idx === 2) {
    const [x, y] = twoAssets(u)
    return [118 + (x - 0.093) * 3150, 415 - (y - 0.045) * 3800]
  }
  if (idx === 3) {
    const a = cam.yaw + 0.39 + Math.PI * 0.4 * Math.floor(u * 4.999) - Math.PI / 2
    const b = a + 0.4 * Math.PI * (1 + Math.floor(v * 3))
    const t = (u * 4.999) % 1
    return [
      380 + 243 * ((1 - t) * Math.cos(a) + t * Math.cos(b)),
      257 + 180 * ((1 - t) * Math.sin(a) + t * Math.sin(b)),
    ]
  }
  const col = Math.floor(3.999 * u),
    n = [4, 7, 6, 2][col],
    j = Math.floor(n * 0.999 * v) - (n - 1) / 2
  return [380 + (col - 1.5) * 164, 253 + j * 62]
}
export function morph(c: Ctx, from: number, to: number, cam: Camera, t: number) {
  c.globalAlpha = Math.abs(t - 0.5) * 2
  paint(c, t < 0.5 ? from : to, cam)
  c.globalAlpha = Math.sin(t * Math.PI) * 0.86
  c.fillStyle = mint
  for (let j = 0; j <= 48; j++)
    for (let i = 0; i <= 112; i++) {
      const u = i / 112,
        v = j / 48,
        a = sample(from, u, v, cam),
        b = sample(to, u, v, cam)
      c.fillRect(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.6, 1.6)
    }
  c.globalAlpha = 1
}
