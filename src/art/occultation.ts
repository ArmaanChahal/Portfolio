import { drawHarbour } from './harbour'
import { seeded } from '../lab/models'

export const clampPhase = (x: number) => Math.max(-1, Math.min(1, x))
// The angular radii are equal. The signed position is measured in solar diameters.
export function covered(phase: number) {
  const u = Math.abs(clampPhase(phase))
  return (2 * (Math.acos(u) - u * Math.sqrt(1 - u * u))) / Math.PI
}

export const tilt = -0.17
export function framing(w: number, h: number) {
  const radius = Math.min(h * 0.163, w * 0.226),
    x = w * 0.5,
    y = h * (w < h ? 0.337 : 0.315)
  const breadth = Math.max(w, Math.min(h * 1.78, w * 3.45))
  const water = h * (w / h > 2.2 ? 0.77 : 0.738)
  return { x, y, radius, water, breadth }
}
export function position(phase: number) {
  const t = 2 * clampPhase(phase)
  return [t * Math.cos(tilt), t * Math.sin(tilt)]
}
type Ctx = CanvasRenderingContext2D
type Textures = { sky: HTMLImageElement; corona: HTMLImageElement }
async function texture(file: string) {
  const image = new Image()
  image.src = './' + file + '.webp'
  await image.decode()
  return image
}
export async function textures(): Promise<Textures> {
  const [sky, corona] = await Promise.all([texture('night-sky'), texture('corona')])
  return { sky, corona }
}

function circle(c: Ctx, x: number, y: number, r: number, ink: string | CanvasGradient) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = ink
  c.fill()
}
function flare(c: Ctx, x: number, y: number, r: number) {
  const halo = c.createRadialGradient(x, y, 0, x, y, r)
  halo.addColorStop(0, '#fff')
  halo.addColorStop(0.066, '#fff9db')
  halo.addColorStop(0.17, '#ffdca795')
  halo.addColorStop(0.46, '#ff9e5627')
  halo.addColorStop(1, '#ff8f1900')
  circle(c, x, y, r, halo)
  c.save()
  c.translate(x, y)
  for (const [angle, scale] of [
    [0, 2.6],
    [-0.97, 0.96],
    [0.91, 0.74],
  ]) {
    c.save()
    c.rotate(angle)
    const width = r * scale
    const ray = c.createLinearGradient(-width, 0, width, 0)
    ray.addColorStop(0, '#ffdd9a00')
    ray.addColorStop(0.5, '#fffada')
    ray.addColorStop(1, '#ffdd9a00')
    c.fillStyle = ray
    c.fillRect(-width, -r * 0.01, width * 2, r * 0.02)
    c.restore()
  }
  c.restore()
}
function diagram(c: Ctx, r: number, dx: number, dy: number) {
  const stroke = (ink: string) => {
    c.strokeStyle = ink
    c.stroke()
  }
  c.save()
  c.lineWidth = Math.max(1, r / 96)
  c.font = 'italic ' + Math.max(14, r * 0.135) + 'px Georgia,serif'
  c.setLineDash([r * 0.04, r * 0.035])
  c.beginPath()
  c.arc(dx, dy, r, 0, Math.PI * 2)
  stroke('#c8fff6d9')
  c.beginPath()
  c.arc(0, 0, r, 0, Math.PI * 2)
  stroke('#ffecbd')
  c.setLineDash([])
  c.rotate(tilt)
  c.beginPath()
  c.moveTo(0, 0)
  const dist = Math.sign(dx) * Math.hypot(dx, dy)
  c.lineTo(dist, 0)
  stroke('#76eec6')
  c.beginPath()
  c.moveTo(0, 0)
  const height = Math.sqrt(Math.max(0, r * r - (dist / 2) ** 2))
  c.lineTo(dist / 2, -height)
  stroke('#eeb875')
  c.lineTo(dist / 2, height)
  stroke('#ffc18f')
  c.textAlign = 'center'
  function letter(label: string, x: number, y: number) {
    c.lineWidth = 3
    c.strokeStyle = '#142021'
    c.strokeText(label, x, y)
    c.fillStyle = '#f3fffa'
    c.fillText(label, x, y)
  }
  if (height > r * 0.32) letter('r', dist / 4 - r * 0.115, -height * 0.48)
  if (Math.abs(dist) > r * 0.18) letter('d', dist / 2, r * 0.19)
  circle(c, 0, 0, 3, '#ffe4b6')
  circle(c, dist, 0, 3, '#8ef4d7')
  c.restore()
}

function buffer(w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = Math.round(w)
  el.height = Math.round(h)
  return el
}

function landscape(w: number, h: number, mode: number) {
  const { breadth, water } = framing(w, h)
  const scenery = buffer(1, 1)
  drawHarbour(scenery, mode, Math.min(4800, Math.round(breadth)), true, true)
  const output = buffer(w, h)
  const c = output.getContext('2d')!
  const y = water - (285 * breadth) / 1600
  c.drawImage(scenery, (w - breadth) * 0.5, y, breadth, (breadth * 390) / 1600)
  const bottom = y + (breadth * 390) / 1600
  if (bottom < h) {
    c.drawImage(output, 0, Math.floor(bottom - 5), w, 4, 0, bottom - 1, w, h - bottom + 1)
  }
  const dark = c.createLinearGradient(0, water, 0, h)
  dark.addColorStop(0, '#050b1000')
  dark.addColorStop(0.43, '#050b1076')
  dark.addColorStop(1, '#050b10')
  c.fillStyle = dark
  c.fillRect(0, water, w, h - water)
  return output
}

// Scenes are laid out once per viewport. During a pass only the sky tint, lunar
// position and highlights change. A print uses the very same projection.
export function painter(canvas: HTMLCanvasElement, assets: Textures, printPhase?: number) {
  const c = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  const { radius: r, x, y, water } = framing(w, h)
  const night = landscape(w, h, 2)
  const dusk = printPhase === undefined || covered(printPhase) < 1 ? landscape(w, h, 1) : null
  const stars = buffer(w, h)
  const star = stars.getContext('2d')!
  star.fillStyle = '#050a0e'
  star.fillRect(0, 0, w, h)
  const f = Math.max(w / assets.sky.width, h / assets.sky.height)
  star.drawImage(
    assets.sky,
    (w - assets.sky.width * f) * 0.5,
    (h - assets.sky.height * f) * 0.5,
    f * assets.sky.width,
    f * assets.sky.height,
  )
  const mist = star.createLinearGradient(0, 0, 0, water)
  mist.addColorStop(0, '#050b1075')
  mist.addColorStop(0.39, '#07101505')
  mist.addColorStop(0.79, '#2b697c91')
  mist.addColorStop(1, '#63bab9')
  star.fillStyle = mist
  star.fillRect(0, 0, w, h)

  const light = c.createLinearGradient(0, 0, 0, water)
  light.addColorStop(0, '#0b202b')
  light.addColorStop(0.36, '#2c5365')
  light.addColorStop(0.62, '#cb8971')
  light.addColorStop(0.79, '#ffc592')
  light.addColorStop(1, '#edac80')
  const irradiance = c.createRadialGradient(x, y, 0, x, y, r * 3.2)
  irradiance.addColorStop(0, '#fffade')
  irradiance.addColorStop(0.3, '#ffe590c9')
  irradiance.addColorStop(0.34, '#ffb5628f')
  irradiance.addColorStop(0.65, '#f8894c3b')
  irradiance.addColorStop(1, '#ef885100')
  const surface = c.createRadialGradient(0, 0, 0, 0, 0, r)
  surface.addColorStop(0, '#fffbea')
  surface.addColorStop(0.84, '#ffe7ae')
  surface.addColorStop(0.965, '#ffcd87')
  surface.addColorStop(1, '#fff2c1')
  const sea = buffer(w, h - water)
  const glints = sea.getContext('2d')!
  const random = seeded(2027)
  for (let j = 0; j < 980; j++) {
    const yy = random() ** 1.6 * (h - water)
    const xx = x + (random() - random()) * (r * 0.65 + yy * 0.54)
    glints.globalAlpha = (1 - yy / (h - water)) ** 2 * random() * 0.82
    glints.fillStyle = j % 3 ? '#ffbc67' : '#fffce8'
    glints.fillRect(xx, yy, (0.013 + random() * 0.14) * r, r * 0.008 + random() * 0.7)
  }

  return (phase: number, geometry: boolean) => {
    const shade = covered(phase),
      glow = Math.pow(1 - shade, 0.58)
    const [mx, my] = position(phase)
    const dx = mx * r,
      dy = my * r
    c.drawImage(stars, 0, 0)
    c.globalAlpha = glow
    c.fillStyle = light
    c.fillRect(0, 0, w, h)
    c.fillStyle = irradiance
    c.fillRect(0, 0, w, h)
    c.globalAlpha = 1
    c.save()
    c.translate(x, y)
    c.globalAlpha = 1 - 0.85 * glow
    c.drawImage(assets.corona, -2.5 * r, -2.5 * r, r * 5, r * 5)
    c.globalAlpha = 1
    circle(c, 0, 0, r, surface)
    c.save()
    c.clip()
    // Fine horizontal linework echoes the illustrated shoreline.
    for (let i = -101; i < 101; i += 2) {
      const offset = (i * r) / 102
      c.fillStyle = 'rgba(232,113,30,' + (0.03 + 0.065 * Math.sin(i * 13) ** 2) + ')'
      c.fillRect(-r, offset, 2 * r, Math.max(1, r * 0.005))
    }
    circle(c, dx, dy, r, '#03080b')
    c.restore()
    if (shade > 0.7) {
      c.globalAlpha = Math.min(1, (shade - 0.7) * 4)
      const contact = phase === 0 ? -0.92 : -Math.acos(phase) + tilt
      flare(c, Math.cos(contact) * r, Math.sin(contact) * r, r * (0.29 + 0.23 * shade))
      c.globalAlpha = 1
    }
    if (geometry) diagram(c, r, dx, dy)
    c.restore()
    c.drawImage(night, 0, 0)
    c.globalAlpha = glow
    if (dusk) c.drawImage(dusk, 0, 0)
    c.globalAlpha = 0.15 + 0.85 * glow
    c.drawImage(sea, 0, water)
    c.globalAlpha = 1
  }
}
