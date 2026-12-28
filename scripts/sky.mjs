// Render the two plates for the sky once, outside the page's animation loop.
// node scripts/sky.mjs requires ImageMagick with WebP support.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const { max, min, floor, sin, cos, exp, hypot, PI, abs, pow } = Math
let state = 1501
function random() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return state / 4294967296
}
const lattice = Float32Array.from({ length: 512 * 512 }, () => 2 * random() - 1)
const lerp = (a, b, t) => a + (b - a) * t
const ease = (x) => x * x * (3 - 2 * x)
const clip = (x) => min(1, max(0, x))
function noise(x, y) {
  const a = floor(x),
    b = floor(y),
    dx = ease(x - a),
    dy = ease(y - b)
  const left = a & 511,
    right = (a + 1) & 511,
    top = (b & 511) << 9,
    bottom = ((b + 1) & 511) << 9
  return lerp(
    lerp(lattice[left + top], lattice[right + top], dx),
    lerp(lattice[left + bottom], lattice[right + bottom], dx),
    dy,
  )
}
function cloud(x, y, iterations) {
  let response = 0,
    scale = 0.58
  for (let n = 0; n < iterations; n++) {
    response += scale * noise(x, y)
    const u = 1.82 * x + 0.89 * y
    y = 1.82 * y - 0.89 * x + 18.8
    x = u + 1.21
    scale *= 0.57
  }
  return response
}
function plate(w, h) {
  const pixels = new Float32Array(w * h * 3)
  function paint(x, y, r, g, b) {
    if (x < 0 || x >= w || y < 0 || y >= h) return
    const i = (floor(y) * w + floor(x)) * 3
    pixels[i] += r
    pixels[i + 1] += g
    pixels[i + 2] += b
  }
  function save(name, quality) {
    const raw = Buffer.alloc(w * h * 3)
    for (let i = 0; i < raw.length; i++) raw[i] = max(0, min(255, Math.round(pixels[i])))
    const alpha = name === 'corona'
    const buffer = alpha ? Buffer.alloc(w * h * 4) : raw
    if (alpha)
      for (let k = 0; k < w * h; k++) {
        const i = k * 3,
          a = Math.max(raw[i], raw[i + 1], raw[i + 2])
        if (a < 5) continue
        for (let j = 0; j < 3; j++) buffer[k * 4 + j] = Math.round((raw[i + j] * 255) / a)
        // Quantise the faint rays more finely than the bright inner edge.
        buffer[k * 4 + 3] = Math.round(255 * (Math.round(Math.sqrt(a / 255) * 40) / 40) ** 2)
      }
    // Export the small opening plates from the same raw pixels. The portrait
    // crop is anchored at the same horizontal position as the mobile CSS.
    function render(file, sizeArgs = [], q = quality) {
      const result = execFileSync(
        'magick',
        [
          '-size',
          w + 'x' + h,
          '-depth',
          '8',
          alpha ? 'rgba:-' : 'rgb:-',
          ...sizeArgs,
          '-quality',
          String(q),
          '-define',
          'webp:method=6',
          'webp:-',
        ],
        { input: buffer, maxBuffer: 10_000_000 },
      )
      writeFileSync('public/' + file + '.webp', result)
      console.log(file, result.length)
    }
    render(name)
    if (alpha) render('sun', ['-resize', '800x800'], 80)
    else
      render(
        'night-sky-mobile',
        ['-crop', '1100x1260+' + Math.round((w - 1100) * 0.61) + '+0', '+repage'],
        85,
      )
  }
  return { paint, save }
}

function corona() {
  // Keep the disc diameter at 40% of the plate. Nested arcs and radial streams
  // use periodic angular coordinates, so there is no seam on the limb.
  const size = 1440,
    radius = size / 5
  const { paint, save } = plate(size, size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5 - size / 2) / radius,
        v = (y + 0.5 - size / 2) / radius
      const r = hypot(u, v),
        d = max(0, r - 1)
      if (r < 0.974 || r >= 2.5) continue
      const angle = Math.atan2(v, u),
        a = u / r,
        b = v / r
      const curl = 0.035 * noise(7 * a + 3 * d, 7 * b - 2 * d) + 0.06 * sin(angle * 5 + 0.7)
      const t = angle + curl * d + 0.1 * sin(angle * 3 - 0.4) * d
      const c = cos(t),
        s = sin(t)
      const knots = cloud(c * 12 + d * 7, s * 12 - d * 5, 5)
      const field =
        0.84 +
        0.28 * cos(angle * 2 - 0.03) +
        0.2 * sin(7 * t + 2) +
        0.13 * sin(t * 14) +
        0.34 * noise(8 * c, 8 * s)
      const beams =
        0.43 * cloud(42 * c + d * 2, 42 * s, 4) +
        0.31 * cloud(132 * c, 132 * s + d, 3) +
        0.25 * noise(c * 283 + d, s * 283)
      const radiusNoise = noise(108 * c, 108 * s)
      const limb = exp(-max(0, d - 0.004) * 210) * (1.25 + 0.33 * radiusNoise)
      const filaments = exp(-d * 27) * (0.86 + 0.93 * knots + 0.38 * beams)
      const glow = exp(-d * 7.4) * (0.36 + 0.42 * cloud(8 * c, 8 * s, 3))
      const rays =
        pow(max(0, 0.64 + beams + 0.21 * knots), 1.75) * exp((-d * 3.45) / max(0.2, field)) * field
      const prominences = max(0, knots - 0.14) * 3.4 * exp(-abs(d - 0.017) * 24)
      const edge = ease(clip((2.5 - r) * 1.48))
      const strength = edge * (0.96 + 0.1 * random())
      const grain = (random() - 0.5) * 0.25
      const core = limb + max(0, filaments)
      paint(
        x,
        y,
        (435 * core + 154 * rays + 213 * glow + 270 * prominences + grain * 8) * strength,
        (330 * limb + 126 * filaments + 119 * rays + 119 * glow + 71 * prominences + grain * 7) *
          strength,
        (235 * limb + 45 * filaments + 97 * rays + 72 * glow + 12 * prominences + grain * 6) * strength,
      )
    }
  save('corona', 81)
}

function night() {
  const w = 2400,
    h = 1260
  const { paint, save } = plate(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h
      const drift = cloud(u * 5 + 56, v * 4, 5)
      const f = cloud(u * 8 + drift * 1.8, v * 6 + drift - 0.21, 6)
      const gas = cloud(u * 16 + f * 2.2, v * 11 + drift, 6)
      const val = v - 0.91 + u * 0.78 + drift * 0.19
      const plane = exp(-val * val * 16)
      const fine = exp(-Math.abs(val + 0.14 * f) * 16) * (0.8 + 0.25 * gas)
      const body = pow(max(0.02, 1 + f + gas * 0.41), 1.65) * (plane * 0.34 + fine * 0.56)
      const blue = plane * (1.08 + gas + 0.38 * drift)
      const gold = pow(max(0, 0.68 + gas - 0.24 * f), 2.4) * fine
      const grain = (random() - 0.5) * (2.3 + body * 7)
      paint(
        x,
        y,
        3 + body * 17 + gold * 46 + grain,
        9 + body * 24 + blue * 13 + gold * 27 + grain,
        12 + body * 28 + blue * 17 + gold * 11 + grain,
      )
    }
  function star(x, y, size, strength, cross) {
    const temp = random()
    const R = temp < 0.2 ? 1 : 0.78 + temp * 0.2,
      G = temp < 0.2 ? 0.81 : 0.95,
      B = temp < 0.2 ? 0.52 : 1
    const spread = Math.ceil(size * (cross ? 12 : 3))
    for (let j = -spread; j <= spread; j++)
      for (let i = -spread; i <= spread; i++) {
        const p = i - (x - floor(x)),
          q = j - (y - floor(y)),
          r = hypot(p, q) / size
        let energy = exp(-r * r * 1.3) + 0.069 * exp(-r * 0.54)
        if (cross) energy += 0.15 * exp(-r * 0.4) + 0.55 * exp(-min(abs(p), abs(q)) * 2 - r * 0.23)
        const v = strength * energy
        paint(x + i, y + j, v * R, v * G, v * B)
      }
  }
  for (let i = 0; i < 11800; i++) {
    const u = random(),
      v = random()
    const inBand = abs(v - 0.91 + u * 0.78) < 0.21
    if (!inBand && random() > 0.27) continue
    const z = random() ** 5
    star(w * u, h * v, 0.42 + random() * 0.54 + z * 0.29, 50 + 110 * z + random() * 62, false)
  }
  for (let i = 0; i < 100; i++)
    star(random() * w, random() * h, 0.66 + random() ** 3 * 1.49, 180 + random() * 255, i % 4 === 0)
  save('night-sky', 88)
}
night()
corona()
