import { pointOn, project, twoAssets, minWeight, initialPath, type Camera, type Point } from './geometry'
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
function distribution(c: Ctx, cam: Camera) {
  const { yaw } = cam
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
    c.globalAlpha = fade * (j % 5 === 0 ? 0.94 : 0.79)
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
      c.globalAlpha = fade * 0.55
      c.stroke()
    }
    c.globalAlpha = fade
    c.fillStyle = '#b5ffe1'
    for (let i = 0; i <= N; i += 2) {
      const [x, y] = pts[i]
      const d = j % 3 === 0 && i % 6 === 0 ? 1.72 : 1.02
      c.fillRect(x - d / 2, y - d / 2, d, d)
    }
    c.globalAlpha = 1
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

function network(c: Ctx, cam: Camera, ring: boolean) {
  const angle = cam.yaw + 0.39
  const nodes: Point[][] = []
  if (ring) {
    for (let i = 0; i < 5; i++) {
      const a = angle + i * Math.PI * 0.4 - Math.PI / 2
      nodes.push([[380 + 243 * Math.cos(a), 257 + 180 * Math.sin(a)]])
    }
    c.setLineDash([5, 6])
    c.beginPath()
    c.ellipse(380, 257, 243, 180, 0, 0, Math.PI * 2)
    c.strokeStyle = '#94dbc173'
    c.stroke()
    c.setLineDash([])
    nodes.forEach(([p], i) => {
      nodes
        .slice(i + 1)
        .forEach(([q], j) =>
          path(c, [p, q], i < 2 && i + j < 2 ? '#88ffd0' : '#66edcd40', i < 2 && i + j < 2 ? 2 : 1),
        )
    })
    nodes.forEach(([p], i) => {
      disc(c, p, 35, '#0b1917', i === 0 ? gold : i <= 2 ? mint : dim)
      disc(c, p, 29, '#0d211d', '#4d776a')
      label(
        c,
        [p[0] - 13, p[1] + 6],
        'N' + (i + 1),
        i === 0 ? gold : i <= 2 ? mint : dim,
        '19px monospace',
      )
    })
    return nodes
  }
  const counts = [4, 7, 6, 2]
  for (let i = 0; i < 4; i++) {
    const col: Point[] = []
    for (let j = 0; j < counts[i]; j++) {
      const z = j - (counts[i] - 1) / 2
      const p: Point = [
        380 + (i - 1.5) * 164 * Math.cos(angle * 0.35) + z * 36 * Math.sin(angle),
        253 + z * (48 + cam.tilt * 39) - (i - 1.5) * 36 * Math.sin(angle),
      ]
      col.push(p)
      if (i > 0)
        nodes[i - 1].forEach((q, k) =>
          path(c, [q, p], (k + j) % 4 === 0 ? '#79eec6aa' : '#5edad239', (k + j) % 4 === 0 ? 1.8 : 0.9),
        )
    }
    nodes.push(col)
  }
  nodes.forEach((col, i) =>
    col.forEach((p) => {
      disc(c, p, 15, '#0a1d19', i === 3 ? gold : mint)
      disc(c, p, 5, i === 3 ? gold : mint)
    }),
  )
  return nodes
}
function frontier(c: Ctx, cam: Camera) {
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
  const w = Math.max(minWeight, Math.min(1, 0.61 + cam.yaw * 0.4))
  const p = ft(w)
  c.setLineDash([3, 4])
  path(c, [[80, p[1]], p, [p[0], 426]], gold)
  c.setLineDash([])
  pin(c, p, gold)
  const [risk, ret] = twoAssets(w)
  label(c, [p[0] + 16, p[1] - 13], (100 * ret).toFixed(2) + '%', gold)
  label(c, [p[0] - 22, 451], (100 * risk).toFixed(2) + '%', gold)
}
function initials(c: Ctx, cam: Camera) {
  for (let i = 0; i < 3; i++)
    for (let j = -16; j <= 16; j++) {
      const pts: Point[] = []
      for (let k = 0; k <= 120; k++) {
        const [x, y] = initialPath(i, k / 120)
        pts.push([x + j * 1.5 * Math.cos(cam.yaw), y + Math.sin(cam.yaw) * j * 2])
      }
      path(c, pts, j === 0 ? gold : '#76fac977', j === 0 ? 2 : 1)
    }
}
export function paint(c: Ctx, idx: number, cam: Camera) {
  if (idx === 0) distribution(c, cam)
  if (idx === 1 || idx === 3) network(c, cam, idx === 3)
  if (idx === 2) frontier(c, cam)
  if (idx === 4) initials(c, cam)
}

// Match samples by row and column to retain spatial coherence during morphs.
function sample(idx: number, u: number, v: number, cam: Camera): Point {
  if (idx === 0) return at(u * N, v * M, cam)
  if (idx === 4) return initialPath(Math.floor(u * 2.9999), (u * 2.9999) % 1)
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
