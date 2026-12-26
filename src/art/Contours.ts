import { density, type Point } from './geometry'
type Ctx = CanvasRenderingContext2D
type Segment = [Point, Point]

// Intersect triangles with a horizontal plane using linear interpolation.
// Sharing one diagonal per cell avoids ambiguous saddles on the level set.
export function contours(nx = 124, ny = 100) {
  const grid = Array.from({ length: ny + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i) => {
      const x = (i / nx - 0.5) * 6.9,
        y = (j / ny - 0.5) * 5.65
      return { x, y, f: density(x, y) }
    }),
  )
  type Site = (typeof grid)[number][number]
  const levels = Array.from({ length: 19 }, (_, i) => ({
    level: (i + 1) * 0.005,
    lines: [] as Segment[],
  }))
  function clip(a: Site, b: Site, c: Site) {
    const min = Math.min(a.f, b.f, c.f),
      max = Math.max(a.f, b.f, c.f)
    for (const { level, lines } of levels) {
      if (min >= level || max < level) continue
      const cuts: Point[] = []
      for (const [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        if (p.f < level === q.f < level) continue
        const t = (level - p.f) / (q.f - p.f)
        cuts.push([p.x + t * (q.x - p.x), p.y + t * (q.y - p.y)])
      }
      if (cuts.length === 2) lines.push([cuts[0], cuts[1]])
    }
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const u = grid[j],
        v = grid[j + 1]
      clip(u[i], u[i + 1], v[i + 1])
      clip(u[i], v[i], v[i + 1])
    }
  return levels
}
let lines: ReturnType<typeof contours> | undefined
const mint = '#93f4cc',
  gold = '#e3c58f',
  paper = '#c6d6d1'
const xy = ([x, y]: Point): Point => [380 + x * 83, 238 - y * 77]
function mark(c: Ctx, a: Point, b: Point, color: string, width = 1) {
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function text(c: Ctx, label: string, x: number, y: number, color = paper) {
  c.fillStyle = color
  c.font = '17px "JetBrains Mono", monospace'
  c.fillText(label, x, y)
}

export function plotContours(c: Ctx) {
  if (!lines) lines = contours()
  c.save()
  c.textAlign = 'center'
  for (let i = -6; i <= 6; i++) {
    const x = xy([i * 0.5, 0])[0]
    mark(c, [x, 21], [x, 456], i ? '#86bbb32f' : '#93d1be72')
    if (i % 2 === 0) text(c, '' + i * 0.5, x, 482)
  }
  for (let j = -5; j <= 5; j++) {
    const y = xy([0, j * 0.5])[1]
    mark(c, [94, y], [666, y], j ? '#86bbb32f' : '#93d1be72')
    if (j % 2 === 0) text(c, '' + j * 0.5, 68, y + 5)
  }
  text(c, 'x', 666, 482, mint)
  text(c, 'y', 68, 27, mint)
  c.lineCap = 'round'
  for (const { level, lines: segments } of lines) {
    c.beginPath()
    for (const [a, b] of segments) {
      c.moveTo(...xy(a))
      c.lineTo(...xy(b))
    }
    c.strokeStyle = level > 0.075 ? gold : level >= 0.025 ? mint : '#86b6ef'
    c.globalAlpha = 0.45 + level * 5
    c.lineWidth = Math.round(level * 1000) % 25 === 0 ? 2.3 : 1.55
    c.stroke()
  }
  c.restore()
}
export function contourProbe(c: Ctx, x: number) {
  const px = xy([x, 0])[0]
  mark(c, [px, 21], [px, 455], gold, 1.35)
  c.save()
  c.fillStyle = gold
  for (const { lines: segments } of lines ?? []) {
    for (const [[a, b], [d, e]] of segments) {
      if (a < x === d < x) continue
      const y = b + ((e - b) * (x - a)) / (d - a)
      c.beginPath()
      c.arc(...xy([x, y]), 2.75, 0, 2 * Math.PI)
      c.fill()
    }
  }
  c.restore()
}

const profilePoint = (x: number, y: number): Point => [380 + 100 * y, 454 - density(x, y) * 3780]
function section(c: Ctx, x: number) {
  c.beginPath()
  for (let k = 0; k <= 196; k++) c.lineTo(...profilePoint(x, (k / 196 - 0.5) * 5.65))
  c.stroke()
}
export function plotProfiles(c: Ctx) {
  c.save()
  c.textAlign = 'center'
  for (let i = -5; i <= 5; i++) {
    const x = 380 + i * 50
    mark(c, [x, 76], [x, 454], i ? '#86bbb32f' : '#93d1be82')
    if (i % 2 === 0) text(c, '' + i * 0.5, x, 482)
  }
  for (let j = 0; j <= 5; j++) {
    const y = 454 - j * 75.6
    mark(c, [97.5, y], [662.5, y], '#86bbb335')
    text(c, (j * 0.02).toFixed(2), 60, y + 4)
  }
  text(c, 'y', 661, 482, mint)
  text(c, 'f(x, y)', 125, 44, mint)
  c.strokeStyle = '#85eecd4a'
  c.lineWidth = 1.25
  for (let i = -15; i <= 15; i++) section(c, i * 0.21)
  c.restore()
}
export function profileProbe(c: Ctx, x: number) {
  c.save()
  c.strokeStyle = gold
  c.lineWidth = 2.7
  section(c, x)
  c.lineTo(662.5, 454)
  c.lineTo(97.5, 454)
  c.closePath()
  c.fillStyle = '#e3c58f10'
  c.fill()
  for (let j = -14; j <= 14; j++) {
    const a = profilePoint(x, j * 0.2)
    mark(c, a, [a[0], 454], '#f6d39170')
    c.beginPath()
    c.arc(...a, 2.4, 0, Math.PI * 2)
    c.fillStyle = gold
    c.fill()
  }
  c.restore()
}
