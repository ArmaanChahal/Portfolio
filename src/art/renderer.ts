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
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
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
// Scan the projected strips for the upper and lower envelope. Filling just the
// visible silhouette keeps sky in the open areas when the visitor turns the mesh.
function occludeSky(c: Ctx, rows: Point[][]) {
  const top = new Float32Array(761).fill(1000),
    bottom = new Float32Array(761).fill(-1000)
  function segment([x, y]: Point, [u, v]: Point) {
    const d = u - x
    if (Math.abs(d) < 0.001) return
    for (let i = Math.max(0, Math.ceil(Math.min(x, u))); i <= Math.min(760, Math.max(x, u)); i++) {
      const h = y + (v - y) * ((i - x) / d)
      if (h < top[i]) top[i] = h
      if (h > bottom[i]) bottom[i] = h
    }
  }
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      if (i) segment(rows[j][i - 1], rows[j][i])
      if (j) segment(rows[j - 1][i], rows[j][i])
    }
  const ink = c.createLinearGradient(0, 84, 0, 420)
  ink.addColorStop(0, '#123136')
  ink.addColorStop(0.63, '#04191b')
  ink.addColorStop(1, '#0610138a')
  c.fillStyle = ink
  c.beginPath()
  for (let i = 0; i <= 760; i++) if (top[i] < 1000) c.lineTo(i, top[i])
  for (let i = 760; i >= 0; i--) if (bottom[i] > -1000) c.lineTo(i, bottom[i])
  c.fill()
  c.beginPath()
  for (let i = 0; i <= 760; i++) if (top[i] < 1000) c.lineTo(i, top[i])
  const light = c.createLinearGradient(0, 72, 0, 370)
  light.addColorStop(0, '#f1ffef')
  light.addColorStop(0.46, '#75fadbb3')
  light.addColorStop(1, '#75fadb00')
  c.strokeStyle = light
  c.lineWidth = 1.9
  c.stroke()
}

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
  const grad = c.createLinearGradient(0, 60, 0, 445)
  grad.addColorStop(0, '#d6ffea')
  grad.addColorStop(0.32, '#8bffcf')
  grad.addColorStop(0.64, '#46deb0')
  grad.addColorStop(1, '#1e9c92')
  const rows: Point[][] = []
  for (let j = 0; j <= M; j++) {
    const row: Point[] = []
    for (let i = 0; i <= N; i++) row.push(at(i, direction > 0 ? j : M - j, cam))
    rows.push(row)
  }
  occludeSky(c, rows)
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
      [main, [main[0], Math.max(main[1] - 36, 21)], [main[0] - 66, Math.max(main[1] - 36, 21)]],
      '#bddfd0a8',
    )
    path(c, [second, base(2.05, 0.98)], '#d9bc86b0')
    path(c, [left, base(-1.96, -1.13)], '#9afeda7f')
    c.setLineDash([])
    label(
      c,
      [main[0] - 126, Math.max(26, main[1] - 30)],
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
  if (best > 115 ** 2) return ''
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
  const terms: number[] = []
  const value = density(xv, zv, terms)
  label(c, [left + 10, top + 43], 'f(x, y) = ' + value.toFixed(5), gold, '17px monospace')
  return terms.map((v) => v.toFixed(5)).join(' + ') + ' ≈ ' + value.toFixed(5)
}

// Travelling points remain on the projected grid, including after camera rotation.
function currents(c: Ctx, cam: Camera, phase: number) {
  c.save()
  for (let k = 0; k < 127; k++) {
    const u = (phase + ((k * 0.618034) % 1)) % 1,
      v = ((k * 37) % M) / M
    const point = at((k % 2 ? u : 1 - u) * N, v * M, cam)
    const energy = (0.62 + 0.38 * Math.sin(k * 21 + phase * Math.PI * 6)) * Math.sin(Math.PI * u)
    c.globalAlpha = energy * 0.8
    c.fillStyle = k % 7 ? '#baffed' : '#ffdda7'
    c.beginPath()
    c.arc(...point, 0.72 + 1.26 * energy, 0, Math.PI * 2)
    c.fill()
    if (k % 7 === 0) {
      c.globalAlpha = energy * 0.19
      c.beginPath()
      c.arc(...point, 2.5 + 2.5 * energy, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
}
// Sweep a vertical section through the cached surface without repainting the mesh.
export function sweep(c: Ctx, cam: Camera, phase: number, sectionX?: number) {
  c.save()
  if (sectionX === undefined) currents(c, cam, phase)
  const s = Math.sin(Math.PI * phase)
  c.globalAlpha = sectionX === undefined ? Math.min(1, s * 3) : 1
  const i = N * (sectionX === undefined ? 0.06 + 0.88 * phase : sectionX / 6.9 + 0.5)
  const slice = Array.from({ length: M + 1 }, (_, j) => at(i, j, cam))
  const edge = (j: number) => project((6.9 * i) / N - 3.45, (5.65 * j) / M - 2.825, -0.047, cam)
  const outline = [...slice, edge(M), edge(0), slice[0]]
  path(c, outline, '#9afcd671', 0.87)
  c.fillStyle = '#97efc30b'
  c.fill()
  for (let j = 0; j <= M; j += 5) path(c, [slice[j], edge(j)], '#e0bb883e', 0.7)
  path(c, slice, '#ffdfa9dc', 1.45)
  const p = slice.reduce((a, b) => (a[1] < b[1] ? a : b))
  disc(c, p, 4, '#1e251d', gold)
  disc(c, p, 1.8, '#ffe5b4')
  c.restore()
}

function plotRing(c: Ctx, cam: Camera, cursor?: Point, phase?: number) {
  const angle = cam.yaw + 0.39
  const ry = 130 + 80 * cam.tilt
  const centre: Point = [380, 252]
  const orbit = (t: number, f = 1): Point => [380 + f * 251 * Math.cos(t), 252 + f * ry * Math.sin(t)]
  const nodes = Array.from({ length: 5 }, (_, i) => orbit(angle + i * Math.PI * 0.4 - Math.PI / 2))
  const primary = cursor ? nearest(nodes, cursor) : 0
  const order = (i: number) => (i - primary + 5) % 5
  for (let i = 0; i < 180; i++) {
    const t = (i * Math.PI) / 90
    path(
      c,
      [orbit(t, 1.11), orbit(t, i % 9 === 0 ? 1.18 : 1.13)],
      i % 9 === 0 ? '#abc6bb98' : '#91e5c34a',
      0.94,
    )
  }
  for (const f of [0.61, 0.85, 0.98, 1, 1.09]) {
    c.beginPath()
    c.ellipse(...centre, 251 * f, ry * f, 0, 0, Math.PI * 2)
    c.setLineDash(f < 0.9 ? [3, 6] : [])
    c.lineWidth = f === 1 ? 1.65 : 0.9
    c.strokeStyle = f === 1 ? '#97fdd7b8' : '#94dbc15f'
    c.stroke()
  }
  c.setLineDash([])
  nodes.forEach((p, i) => nodes.slice(i + 1).forEach((q) => path(c, [p, q], '#70f2c733', 1)))
  const origin = nodes[primary]
  nodes.forEach(([x, y], i) => {
    const n = order(i)
    if (n !== 1 && n !== 2) return
    const [ox, oy] = origin
    const lift = n === 1 ? 68 : 95
    const pulse = (t: number): Point => [ox + t * (x - ox), oy + t * (y - oy) - lift * 4 * t * (1 - t)]
    for (let j = -2; j <= 2; j++) {
      const curve = Array.from({ length: 63 }, (_, k): Point => {
        const [a, b] = pulse(k / 62)
        return [a, b + j * 4 * Math.sin((k * Math.PI) / 62)]
      })
      path(c, curve, j === 0 ? mint : '#86efc676', j === 0 ? 1.7 : 0.91)
    }
    const t = phase === undefined ? (n === 1 ? 0.42 : 0.67) : (0.7 + n * 0.32 + phase * 3) % 1
    for (let k = 13; k > 0; k--) {
      const a = t - k * 0.0075
      if (a > 0) disc(c, pulse(a), 3 - k * 0.17, '#f3ca8790')
    }
    pin(c, pulse(t), gold)
  })
  nodes.forEach(([x, y], i) => {
    const hue = i === primary ? gold : order(i) <= 2 ? mint : dim
    c.save()
    c.translate(x, y)
    for (let k = 0; k < 4; k++) {
      const h = 21 - k * 11
      const face: Point[] = [
        [-54, h],
        [0, h - 23],
        [54, h],
        [0, h + 23],
        [-54, h],
      ]
      const q: Point[] = [
        [-54, h],
        [0, h + 23],
        [54, h],
        [54, h + 8],
        [0, h + 31],
        [-54, h + 8],
        [-54, h],
      ]
      path(c, q, hue + 'da', 1.3)
      c.fillStyle = '#0a1717'
      c.fill()
      path(
        c,
        [
          [0, h + 23],
          [0, h + 31],
        ],
        hue,
      )
      for (let a = 1; a < 7; a++)
        path(
          c,
          [
            [a * 5, h + 26 - a * 2.13],
            [a * 5 + 2, h + 28 - a * 2.13],
          ],
          hue + '98',
          1.3,
        )
      disc(c, [-42, h + 9], 1.7, hue)
      disc(c, [-35, h + 12], 1.4, hue + '9f')
      path(c, face, hue, 1.55)
      c.fillStyle = order(i) > 2 ? '#0e1b1d' : i === primary ? '#302a21' : '#10332e'
      c.fill()
      if (k === 3)
        path(
          c,
          face.map(([a, b]) => [a * 0.83, h + (b - h) * 0.83]),
          hue + '88',
        )
    }
    c.textAlign = 'center'
    label(c, [0, -5], 'N' + (i + 1), hue, 'bold 18px monospace')
    if (i === primary) label(c, [0, y < 253 ? -50 : 74], 'Primary', gold, '16px monospace')
    c.restore()
  })
  return [0, 1, 2].map((offset) => 'N' + (((primary + offset) % 5) + 1)).join('  →  ')
}
function network(c: Ctx, cam: Camera, ring: boolean, cursor?: Point, phase?: number) {
  if (ring) return plotRing(c, cam, cursor, phase)
  const angle = cam.yaw + 0.39
  const counts = [4, 7, 6, 2]
  const columns = counts.map((n, i) =>
    Array.from({ length: n }, (_, j): Point => {
      const z = j - (n - 1) / 2
      return [
        380 + (i - 1.5) * 175 * Math.cos(angle * 0.35) + z * 36 * Math.sin(angle),
        251 + z * (47 + cam.tilt * 39) - (i - 1.5) * 36 * Math.sin(angle),
      ]
    }),
  )
  const nodes = columns.flat()
  const chosen = cursor ? nodes[nearest(nodes, cursor)] : null
  const hues = ['#90bff3', mint, '#77dcdb', gold]
  columns.forEach((col, i) => {
    const a = col[0],
      b = col.at(-1)!,
      hue = hues[i]
    const frame = (u: number, v: number): Point => [
      a[0] + (b[0] - a[0]) * v + u * 36,
      a[1] + (b[1] - a[1]) * v + (v - 0.5) * 71 + u * 15,
    ]
    const pts = [frame(-1, 0), frame(1, 0), frame(1, 1), frame(-1, 1), frame(-1, 0)]
    path(c, pts, hue + '4f')
    c.fillStyle = hue + '09'
    c.fill()
    for (let j = 0; j <= 10; j++)
      path(c, [frame(j * 0.2 - 1, 0), frame(j * 0.2 - 1, 1)], hue + '1a', 0.64)
    for (let j = 0; j <= 7 * col.length; j++)
      path(c, [frame(-1, j / (7 * col.length)), frame(1, j / (7 * col.length))], hue + '26', 0.64)
    pts.slice(0, 4).forEach((v) => disc(c, v, 1.92, hue + 'b8'))
  })
  // Cubic splines join the four fully connected layers. Travelling pulses use
  // the same control points, so a highlighted signal stays on its own wire.
  columns.forEach((col, i) =>
    col.forEach((p, j) => {
      if (!i) return
      columns[i - 1].forEach((q, k) => {
        const active = chosen ? chosen === p || chosen === q : (k + j) % 4 === 0
        const mid = (p[0] + q[0]) / 2
        c.beginPath()
        c.moveTo(...q)
        c.bezierCurveTo(mid, q[1], mid, p[1], ...p)
        c.lineWidth = active ? 1.66 : 0.92
        c.strokeStyle = active
          ? chosen
            ? gold + 'e9'
            : hues[i - 1] + 'bd'
          : hues[i - 1] + (chosen ? '26' : '61')
        c.stroke()
        if (active) {
          const t =
            phase === undefined ? 0.18 + ((j * 3 + k * 7 + i) % 11) / 16 : ((phase * 6) % 3) - (i - 1)
          if (t >= 0 && t <= 1) {
            const x = q[0] * (1 - t) ** 3 + 3 * (1 - t) * t * mid + p[0] * t ** 3,
              y = q[1] + (p[1] - q[1]) * (3 * t * t - 2 * t ** 3)
            disc(c, [x, y], 3.1, chosen ? gold : '#dbfff0')
          }
        }
      })
    }),
  )
  columns.forEach((col, i) =>
    col.forEach((p, j) => {
      const hue = p === chosen ? gold : hues[i]
      disc(c, p, 17, '#0a181a', hue)
      disc(c, p, 13, hue + '26', hue + '7a')
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6
        disc(c, [p[0] + 10 * Math.cos(a), p[1] + 10 * Math.sin(a)], 0.95, hue + 'b8')
      }
      disc(c, p, 5, hue)
      if (p === chosen) {
        disc(c, p, 22, '#0000', hue)
        c.textAlign = 'center'
        label(
          c,
          [380, 493],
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
  if (!chosen) return ''
  const layer = columns.findIndex((col) => col.includes(chosen))
  return (
    ['Input', 'Hidden 1', 'Hidden 2', 'Output'][layer] +
    '  ·  ' +
    (counts[layer - 1] ?? 0) +
    ' in  ·  ' +
    (counts[layer + 1] ?? 0) +
    ' out'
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
  // The end points are fixed. Changing the asset correlation bends only the interior.
  const sweep: Point[][] = []
  for (let j = 0; j <= 28; j++) {
    const rho = -0.15 + j * 0.04
    const line: Point[] = curve.map(([, y], k) => {
      const w = k / 100
      const [vol] = twoAssets(w, rho)
      return [118 + (vol - 0.093) * 3150, y]
    })
    sweep.push(line)
    path(c, line, rho < 0.15 ? '#8eefe449' : '#80c3ff58', 0.92)
  }
  for (let j = 2; j < 100; j += 3) {
    path(
      c,
      sweep.map((line) => line[j]),
      '#98ccdb48',
      0.75,
    )
  }
  c.save()
  c.setLineDash([3, 6])
  path(c, [curve[0], curve[100]], '#bdcecf6a', 1.3)
  c.restore()
  label(c, [408, 40], 'ρ = 0.15', mint, 'italic 21px Georgia')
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
  label(c, [16, p[1] + 4], (100 * ret).toFixed(2) + '%', gold)
  label(c, [p[0] - 22, 451], (100 * risk).toFixed(2) + '%', gold)
  return (
    'w ' +
    (100 * w).toFixed(1) +
    '%  ·  σ ' +
    (risk * 100).toFixed(2) +
    '%  ·  E[R] ' +
    (ret * 100).toFixed(2) +
    '%'
  )
}
function initials(c: Ctx, cam: Camera, cursor?: Point, phase?: number) {
  const x = cursor ? (cursor[0] - 380) / 290 : 0
  const angle = cam.yaw + x + (phase === undefined ? 0 : 0.32 * Math.sin(phase * Math.PI * 2))
  // Construction lines for the two legs and the two tangencies of the C.
  c.save()
  for (const y of [143, 254, 365]) {
    path(
      c,
      [
        [64, y],
        [685, y],
      ],
      '#a0d8c269',
    )
    for (let k = 0; k < 60; k++) {
      const x = 78 + k * 10
      path(
        c,
        [
          [x, y],
          [x, y + (k % 5 === 0 ? 7 : 3)],
        ],
        '#a5c5c168',
        0.74,
      )
    }
  }
  c.setLineDash([3, 5])
  for (const x of [126, 246, 366, 407, 518, 605])
    path(
      c,
      [
        [x, 75],
        [x, 427],
      ],
      '#8eded276',
    )
  disc(c, [518, 254], 111, '#07171618', '#a8e4d493')
  c.setLineDash([])
  disc(c, [518, 254], 140, '#0000', '#9bc6c845')
  for (let j = 0; j < 120; j++) {
    const a = (j * Math.PI) / 60
    const onCircle = (r: number): Point => [518 + r * Math.cos(a), 254 + r * Math.sin(a)]
    path(c, [onCircle(140), onCircle(j % 5 ? 144 : 152)], j % 5 ? '#82bbaf5e' : '#e3cb9690')
  }
  path(
    c,
    [
      [246, 139],
      [246, 251],
      [307, 254],
    ],
    '#e1c48a80',
  )
  path(
    c,
    [
      [518, 254],
      [518, 143],
    ],
    gold,
  )
  label(c, [531, 209], 'r', gold, 'italic 20px Georgia')
  disc(c, [518, 254], 3.4, gold)
  c.restore()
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
  return (
    'θ = ' +
    ((angle * 180) / Math.PI).toFixed(1) +
    '°  ·  Δ = (' +
    (1.78 * Math.cos(angle)).toFixed(2) +
    ', ' +
    (2.4 * Math.sin(angle)).toFixed(2) +
    ')'
  )
}
export function paint(c: Ctx, idx: number, cam: Camera, cursor?: Point, phase?: number) {
  if (idx === 0) distribution(c, cam)
  if (idx === 1 || idx === 3) return network(c, cam, idx === 3, cursor, phase)
  if (idx === 2) return frontier(c, cam, cursor, phase)
  if (idx === 4) return initials(c, cam, cursor, phase)
  return ''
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
// Project the two endpoints once. Intermediate frames interpolate the saved
// coordinates without recomputing thousands of density samples.
export function transition(from: number, to: number, cam: Camera, mesh?: ImageBitmap) {
  const columns = 113,
    rows = 49,
    count = columns * rows
  const points = new Float32Array(count * 4)
  let k = 0
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const u = i / (columns - 1),
        v = j / (rows - 1)
      const a = sample(from, u, v, cam),
        b = sample(to, u, v, cam)
      points[k++] = a[0]
      points[k++] = a[1]
      points[k++] = b[0] - a[0]
      points[k++] = b[1] - a[1]
    }
  return (c: Ctx, t: number) => {
    c.globalAlpha = Math.abs(t - 0.5) * 2
    const current = t < 0.5 ? from : to
    if (!current && mesh) c.drawImage(mesh, 0, 0, 760, 510)
    else paint(c, current, cam)
    // Bend the paths perpendicular to each displacement. The curl vanishes
    // at both ends and reversing a selection retraces the same arcs.
    const turn = from < to ? 0.21 : -0.21
    const swell = Math.sin(t * Math.PI)
    const curl = turn * swell
    const earlier = Math.max(0, t - 0.064)
    const tail = turn * Math.sin(earlier * Math.PI)
    c.globalAlpha = swell * 0.82
    c.fillStyle = mint
    c.beginPath()
    for (let i = 0; i < points.length; i += 4) {
      const dx = points[i + 2],
        dy = points[i + 3]
      const x = points[i] + dx * t - dy * curl
      const y = points[i + 1] + dy * t + dx * curl
      if (i % 148 === 0) {
        c.moveTo(points[i] + dx * earlier - dy * tail, points[i + 1] + dy * earlier + dx * tail)
        c.lineTo(x, y)
      }
      c.fillRect(x, y, 1.6, 1.6)
    }
    c.strokeStyle = gold
    c.lineWidth = 1
    c.globalAlpha = 0.63 * swell
    c.stroke()
    c.globalAlpha = 1
  }
}
