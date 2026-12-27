// A stylised view of Burrard Inlet. All coordinates are in the 1600 × 390 print.
// Reuse the same seed for all three ink palettes so the skyline never jumps.
import { seeded } from '../lab/models'
type Point = [number, number]
export const skies = ['Dawn', 'Dusk', 'Night']
const inks = [
  {
    sky: '#193a48',
    air: '#a4caca',
    horizon: '#ffd5ae',
    sun: '#fff2cb',
    snow: '#ffe4c5',
    far: '#608799',
    mid: '#365f73',
    hills: '#203e51',
    light: '#c3e2df',
    shadow: '#132432',
    sea: '#24435a',
    windows: '#ffe6c0',
  },
  {
    sky: '#101e27',
    air: '#435f6d',
    horizon: '#ebaa80',
    sun: '#ffdeaa',
    snow: '#ffcca1',
    far: '#567481',
    mid: '#264956',
    hills: '#163139',
    light: '#83c5bd',
    shadow: '#0b1a20',
    sea: '#132e37',
    windows: '#ffcf91',
  },
  {
    sky: '#080f1a',
    air: '#183448',
    horizon: '#40787f',
    sun: '#fff6d9',
    snow: '#9ed2d5',
    far: '#2a5061',
    mid: '#142f40',
    hills: '#0d202b',
    light: '#77b2c5',
    shadow: '#081319',
    sea: '#091922',
    windows: '#ffdb99',
  },
]
export function drawHarbour(
  canvas: HTMLCanvasElement,
  mode: number,
  width: number,
  panorama = false,
  foreground = false,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const c = ctx
  const rand = seeded(1501)
  const p = inks[mode],
    night = mode === 2
  const water = 285,
    skyX = [690, 594, 763][mode],
    skyY = [124, 135, 83][mode],
    radius = night ? 24 : 46
  const scale = width / 1600
  canvas.width = width
  canvas.height = Math.round(390 * scale)
  c.scale(scale, scale)
  c.lineJoin = 'round'
  function line(points: Point[], stroke: string, w = 1, fill?: string) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (fill) {
      c.fillStyle = fill
      c.fill()
      c.closePath()
    }
    if (w) {
      c.strokeStyle = stroke
      c.lineWidth = w
      c.stroke()
    }
  }
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function circle(x: number, y: number, r: number, ink: string, w = 0) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    if (w) {
      c.strokeStyle = ink
      c.lineWidth = w
      c.stroke()
    } else {
      c.fillStyle = ink
      c.fill()
    }
  }
  // Bands of colour narrow towards the horizon.
  const sky = c.createLinearGradient(0, 0, 0, 247)
  sky.addColorStop(0, panorama ? p.sky : '#0a0e0f')
  sky.addColorStop(0.18, p.sky)
  sky.addColorStop(0.59, p.air)
  sky.addColorStop(0.92, p.horizon)
  sky.addColorStop(1, p.far)
  c.fillStyle = sky
  c.fillRect(0, 0, 1600, water)
  for (let i = 0; i < 340; i++) {
    const x = rand() * 1600,
      y = rand() * 160,
      r = rand()
    c.globalAlpha = (night ? 0.85 : mode ? 0.55 : 0.16) * r * (1 - y / 194)
    circle(x, y, r * 0.77 + 0.12, '#ebfff9')
    if (i % 22 === 0) {
      rect(x - 2.8, y - 0.27, 5.6, 0.54, 'white')
      rect(x - 0.27, y - 3.5, 0.54, 7, 'white')
    }
  }
  c.globalAlpha = 1
  circle(skyX, skyY, radius, p.sun)
  for (let i = 1; i < 4; i++) circle(skyX, skyY, radius + i ** 2 * 5, p.sun + '48', 0.65)
  // Small clusters of wind-stretched clouds. All three scenes share the same weather.
  for (let i = 0; i < 25; i++) {
    const x = rand() * 1600,
      y = 65 + rand() * 139
    for (let j = 0; j < 13; j++) {
      const a = x + rand() * 106,
        b = y + j * 1.4
      const len = 5 + rand() * 90,
        h = 0.35 + rand() * 1.7
      c.globalAlpha = (night ? 0.04 : 0.13) * rand()
      rect(a, b, len, h, j < 8 ? p.far : p.sun)
    }
  }
  c.globalAlpha = 1
  // Clear only the sky in the eclipse composite. Consuming the same seeded
  // strokes above keeps every roof, mountain and window at its original position.
  if (foreground) c.clearRect(0, 0, 1600, 390)
  function ridge(pins: Point[], ink: string, amplitude: number, snow: boolean) {
    function split(a: Point, b: Point): Point[] {
      const span = b[0] - a[0]
      if (span <= 1.5) return [a]
      const m: Point = [
        a[0] + span * 0.5,
        (a[1] + b[1]) * 0.5 + (rand() - 0.5) * Math.pow(span, 0.74) * amplitude,
      ]
      return [...split(a, m), ...split(m, b)]
    }
    const rim = pins.slice(1).flatMap((b, i) => split(pins[i], b))
    line([...rim, [1602, water], [-2, water]], ink, 0, ink)
    if (snow) {
      rim.forEach(([x, y], i) => {
        const drop = rand()
        if (i < 4 || y > 154 || rim[i - 4][1] < y) return
        const h = (154 - y) * (0.1 + drop * 0.72)
        line(
          [
            [x, y],
            [x - h * 0.74, y + h * 0.38],
            [x - h * 0.58, y + h * 0.37],
            [x - 1.4 * h, y + h],
          ],
          p.snow + '4c',
          0.72,
          p.snow + (drop > 0.55 ? '68' : '37'),
        )
      })
      line(rim, p.snow + 'b6', 0.9)
    }
    return rim
  }
  ridge(
    [
      [-3, 102],
      [100, 158],
      [220, 110],
      [277, 141],
      [405, 77],
      [433, 107],
      [468, 81],
      [501, 119],
      [623, 194],
      [688, 160],
      [752, 138],
      [813, 93],
      [870, 139],
      [921, 118],
      [1044, 168],
      [1138, 112],
      [1226, 89],
      [1338, 138],
      [1455, 58],
      [1499, 109],
      [1533, 92],
      [1605, 132],
    ],
    p.far,
    0.92,
    true,
  )
  ridge(
    [
      [-2, 155],
      [171, 176],
      [265, 150],
      [314, 163],
      [421, 129],
      [477, 140],
      [586, 199],
      [676, 192],
      [759, 148],
      [805, 165],
      [867, 134],
      [1015, 173],
      [1155, 202],
      [1240, 183],
      [1319, 151],
      [1378, 167],
      [1540, 125],
      [1602, 153],
    ],
    p.mid,
    0.71,
    true,
  )
  const coast = ridge(
    [
      [-2, 181],
      [90, 216],
      [187, 188],
      [324, 206],
      [411, 180],
      [485, 196],
      [606, 244],
      [738, 237],
      [789, 215],
      [953, 194],
      [1226, 227],
      [1387, 189],
      [1491, 207],
      [1602, 157],
    ],
    p.hills,
    0.65,
    false,
  )
  function tree(x: number, y: number, h: number, ink: string) {
    line(
      [
        [x - h * 0.22, y],
        [x - h * 0.1, y - 0.5 * h],
        [x - h * 0.16, y - 0.44 * h],
        [x, y - h],
        [x + h * 0.17, y - 0.4 * h],
        [x + h * 0.09, y - 0.44 * h],
        [x + h * 0.23, y],
      ],
      ink,
      0,
      ink,
    )
  }
  coast.forEach(([x, y]) => {
    tree(x, y + 2, 3 + rand() * 6, p.hills)
    if (rand() > 0.5) rect(x, y + 20 + rand() * 28, 1 + rand() * 2, 1, p.windows + '92')
  })
  function building(x: number, top: number, w: number, ink: string, front: boolean) {
    const side = w * (0.18 + rand() * 0.34),
      pane = front ? 4 : 3.4,
      lit = mode === 0 ? 0.12 : night ? 0.59 : 0.35
    rect(x, top, w, water - top, ink)
    rect(x + 2, top - 2, w - 5, 2, ink)
    rect(x + w * 0.35, top - 4, 3 + rand() * 3, 4, ink)
    rect(x, top, side, water - top, p.light + '20')
    line(
      [
        [x, water],
        [x, top],
        [x + w, top],
      ],
      p.light + '9b',
      0.72,
    )
    const bands = rand() > 0.55
    for (let y = top + 3; y < water; y += pane + 1.1) {
      if (bands) rect(x, y - 1, w, 0.64, p.light + '35')
      for (let off = 2; off < w - 1.5; off += pane) {
        const bright = rand(),
          warm = rand()
        if (bright < lit)
          rect(
            x + off,
            y,
            pane - 1.45,
            1.7,
            (warm > 0.41 ? p.windows : p.light) + (bright < lit * 0.3 ? 'dd' : '72'),
          )
        else if (off < side || warm > 0.65) rect(x + off, y, pane - 1.5, 1.5, p.light + '29')
      }
    }
    if (!bands) for (let j = 1; j < w; j += 5) rect(x + j, top, 0.48, water - top, p.light + '39')
  }
  for (let x = 0; x < 1600;) {
    const w = rand() * 16 + 3
    building(x, water - 6 - rand() * 33, w, p.mid, false)
    x += w
  }
  for (let x = 695; x < 1510;) {
    const w = rand() * 24 + 12
    building(
      x,
      water - 18 - (24 + rand() * 85) * Math.sin((Math.PI * (x - 693)) / 815),
      w,
      p.hills,
      false,
    )
    x += w * 0.85
  }
  // Lions Gate Bridge. Vertical suspenders sample the same parabolas as the cables.
  const a = 154,
    b = 411
  function deck(x: number) {
    return 244 + 0.00017 * (x - 284) ** 2
  }
  const cable = (x: number) =>
    x < a
      ? 126 + (a - x) * 0.92 - 0.001 * (a - x) ** 2
      : x > b
        ? 126 + (x - b) * 0.92 - 0.001 * (x - b) ** 2
        : 126 + 86 * (1 - ((x - (a + b) * 0.5) / ((b - a) / 2)) ** 2)
  const samples = Array.from({ length: 151 }, (_, i) => i * 4 - 12)
  samples.forEach((x) => {
    if (cable(x) < deck(x))
      line(
        [
          [x, cable(x)],
          [x, deck(x)],
        ],
        p.shadow,
        0.89,
      )
  })
  line(
    samples.map((x) => [x, cable(x)]),
    p.shadow,
    2.25,
  )
  line(
    samples.map((x) => [x, cable(x) - 1.3]),
    p.light,
    0.55,
  )
  line(
    samples.map((x) => [x, deck(x)]),
    p.shadow,
    6,
  )
  line(
    samples.map((x) => [x, deck(x) - 2.6]),
    p.light,
    0.9,
  )
  for (const x of [a, b]) {
    rect(x - 9, 272, 18, 13, p.shadow)
    for (const s of [-1, 1]) {
      line(
        [
          [x + s * 6, 278],
          [x + s * 4, 118],
        ],
        p.shadow,
        3.6,
      )
      line(
        [
          [x + s * 6 - 1.5, 266],
          [x + s * 4 - 1.5, 118],
        ],
        p.light,
        1,
      )
      circle(x + s * 4, 117, 1.25, '#ffc19e')
    }
    for (let y = 123; y < 265; y += 19) {
      rect(x - 5, y, 10, 3, p.shadow)
      line(
        [
          [x - 4, y + 2],
          [x + 4, y + 19],
          [x + 4, y],
          [x - 4, y + 19],
        ],
        p.shadow,
        1.5,
      )
    }
  }
  for (let x = 4; x < 575; x += 18) circle(x, deck(x) - 4.5, 1.15, p.windows)
  // Harbour Centre lookout and towers.
  const t = 899
  rect(t - 5, 129, 10, 156, p.shadow)
  rect(t - 3.5, 128, 1.3, 107, p.light)
  for (let k = 0; k < 6; k++) rect(t - 1, 84 + 7 * k, 2, 7, p.light)
  circle(t, 83, 1.6, p.windows)
  rect(t - 6, 113, 12, 17, p.shadow)
  line(
    [
      [t - 24, 130],
      [t - 13, 124],
      [t + 13, 124],
      [t + 24, 130],
      [t + 12, 146],
      [t - 12, 146],
    ],
    p.light,
    1,
    p.shadow,
  )
  rect(t - 25, 128, 50, 2, p.light)
  rect(t - 21, 135, 42, 1.5, p.windows)
  for (let j = -6; j <= 6; j++) rect(t + j * 3, 131, 1.7, 2.6, p.windows + 'cb')
  for (const [x, y, w] of [
    [811, 189, 29],
    [851, 167, 26],
    [935, 159, 32],
    [982, 124, 46],
    [1040, 144, 28],
    [1088, 99, 38],
    [1132, 128, 37],
    [1199, 149, 45],
    [1282, 169, 27],
    [1324, 184, 31],
    [1382, 159, 29],
    [1408, 175, 24],
  ]) {
    building(x, y, w, p.shadow, true)
    if (y < 150) {
      building(x + w * 0.14, y - 11, w * 0.72, p.shadow, true)
      line(
        [
          [x + w * 0.14, y - 13],
          [x + w * 0.87, y - 13],
        ],
        p.windows,
        0.85,
      )
    }
  }
  for (let x = 701; x < 1520;) {
    const w = rand() * 27 + 14
    building(
      x,
      water - 10 - (18 + rand() * 57) * Math.sin((Math.PI * (x - 681)) / 857),
      w,
      p.shadow,
      true,
    )
    x += w * 0.98
  }
  // Five white fabric sails above the pier.
  rect(666, 265, 231, 20, p.shadow)
  for (let i = 0; i < 5; i++) {
    const x = 676 + i * 39,
      y = 212 + i * 4
    line(
      [
        [x - 8, 267],
        [x + 32, y],
        [x + 30, 254],
        [x + 43, 267],
      ],
      p.light,
      0.8,
      night ? '#477985' : '#76a7a5',
    )
    line(
      [
        [x - 8, 267],
        [x + 32, y],
        [x + 13, 259],
      ],
      p.sun,
      0.8,
      night ? '#98d1d1' : '#eedbc2',
    )
    line(
      [
        [x + 32, y - 5],
        [x + 32, 265],
      ],
      p.sun,
      0.9,
    )
  }
  for (let i = 668; i < 896; i += 6) rect(i, 270, 3.8, 3, p.windows)
  // Shoreline, Stanley Park, masts and short reflected highlights.
  for (let x = -3; x < 610; x += 1.5) {
    const h = Math.max(0, 1 - ((x - 534) / 89) ** 2, 1 - (x / 153) ** 2)
    const y = water - 25 * h ** 0.65
    if (h > 0) {
      rect(x, y, 2, water - y, p.shadow)
      tree(x, y + 1, h * (10 + rand() * 46), p.shadow)
    }
  }
  for (let x = 1480; x < 1604; x += 1.5) tree(x, water, (x - 1480) * (0.35 + 0.6 * rand()), p.shadow)
  rect(0, water - 5, 1600, 5, p.shadow)
  for (let i = 0; i < 218; i++) {
    const x = rand() * 1600
    if (x < 80 || x > 1500) continue
    rect(x, water - rand() * 3 - 3, rand() * 5, 0.7 + rand() * 0.95, i % 3 === 0 ? p.light : p.windows)
  }
  rect(0, water, 1600, 110, p.sea)
  // Snapshot the shoreline just once. Reading from the destination for every
  // ripple can trigger hundreds of full-canvas copies on high-DPI devices.
  const shoreline = document.createElement('canvas')
  const top = Math.floor((water - 175) * scale)
  shoreline.width = width
  shoreline.height = Math.ceil(water * scale) - top
  const mirror = shoreline.getContext('2d')!
  mirror.drawImage(canvas, 0, -top)
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  for (let i = 0; i < canvas.height - water * scale; i++) {
    const t = i / scale
    c.globalAlpha = 0.63 * Math.exp(-t / 55)
    const dx = Math.round((rand() - 0.5) * (3 + 0.53 * t) * scale)
    c.drawImage(
      shoreline,
      0,
      Math.floor((water - 1 - t * 1.6) * scale) - top,
      width,
      1,
      dx,
      Math.round(water * scale) + i,
      width,
      1,
    )
  }
  c.restore()
  for (let i = 0; i < 2850; i++) {
    const x = rand() * 1600,
      y = rand() ** 1.5 * 106
    const shine = Math.abs(x - skyX) < (14 + y * 0.31) * rand()
    c.globalAlpha = (0.2 + rand() * 0.75) * (shine ? 0.91 : 0.4) * (1 - y / 118)
    rect(
      x,
      water + y,
      1 + rand() * (5 + y * 0.22),
      0.4 + rand() * 0.9,
      shine ? p.sun : i % 3 === 0 ? p.shadow : i % 4 === 0 && x > 610 ? p.windows : p.light,
    )
  }
  c.globalAlpha = 1
  // A small passenger ferry, its wake, and gulls outside the harbour.
  const fx = 763,
    fy = 314
  line(
    [
      [fx - 141, fy + 5],
      [fx + 9, fy],
      [fx - 84, fy + 2],
    ],
    p.light + 'a2',
    0.85,
  )
  line(
    [
      [fx - 46, fy - 9],
      [fx + 41, fy - 9],
      [fx + 34, fy],
      [fx - 42, fy],
    ],
    p.light,
    0.8,
    p.shadow,
  )
  rect(fx - 32, fy - 20, 60, 11, p.light)
  rect(fx - 14, fy - 25, 21, 5, p.shadow)
  rect(fx, fy - 31, 1, 7, p.light)
  for (let j = -30; j < 27; j += 6) rect(fx + j, fy - 18, 4.6, 5, p.shadow)
  rect(fx - 40, fy - 7, 74, 1, p.windows)
  for (let j = 0; j < 60; j++)
    rect(fx - 46 + rand() * 79, fy + 2 + rand() * 10, rand() * 9, 0.7, j % 2 ? p.shadow : p.light + '4c')
  for (const [x, y, s] of [
    [480, 84, 5],
    [505, 72, 8],
    [519, 91, 4],
    [715, 120, 5],
    [729, 114, 3],
  ]) {
    line(
      [
        [x - s, y - 2],
        [x - s * 0.35, y - 1],
        [x, y + 2],
        [x + s * 0.4, y - 1.3],
        [x + s, y - 1.7],
      ],
      p.light,
      1.1,
    )
  }
  if (!panorama) {
    const fall = c.createLinearGradient(0, 314, 0, 390)
    fall.addColorStop(0, '#0a0e0f00')
    fall.addColorStop(1, '#0a0e0f')
    c.fillStyle = fall
    c.fillRect(0, 314, 1600, 76)
  }
}
