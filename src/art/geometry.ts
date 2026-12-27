// Orthographic projection of a three-component bivariate normal mixture.
// The three weights sum to 1. The height is rescaled only when projecting.
export const components = [
  [0.48, 0.1, -0.44, 0.83, 1.02, -0.38],
  [0.31, 2.05, 0.98, 0.9, 0.87, 0.34],
  [0.21, -1.96, -1.13, 0.79, 1.09, 0.57],
]
export function density(x: number, z: number, terms?: number[]) {
  let sum = 0
  for (const [w, mx, mz, sx, sz, r] of components) {
    const a = (x - mx) / sx,
      b = (z - mz) / sz,
      d = 1 - r * r
    const contribution =
      (w * Math.exp(-(a * a - 2 * r * a * b + b * b) / (2 * d))) / (2 * Math.PI * sx * sz * Math.sqrt(d))
    terms?.push(contribution)
    sum += contribution
  }
  return sum
}
export type Point = [number, number]
export type Camera = { yaw: number; tilt: number }
export function project(x: number, z: number, h: number, cam: Camera): Point {
  const s = Math.sin(cam.yaw),
    c = Math.cos(cam.yaw)
  return [
    380 + 91 * (x * c - z * s),
    326 + 91 * cam.tilt * (z * c + x * s) - h * 256 * Math.sqrt(1 - cam.tilt * cam.tilt),
  ]
}
export const defaultCamera: Camera = { yaw: -0.39, tilt: 0.355 }
export const pointOn = (x: number, z: number, cam: Camera) => project(x, z, density(x, z) * 10.35, cam)
export const shapes = [
  {
    title: 'Probability surface',
    description:
      'Three bivariate Gaussian densities, mixed in proportions of 48%, 31% and 21%. Drag the surface to rotate it. The gold slice follows the same x value in every view. Adjacent contours differ in density by 0.005.',
  },
  {
    title: 'Neural network',
    description:
      'A fully connected network with four inputs, two hidden layers and two outputs. Point at a neuron to trace its incoming and outgoing connections. The diagram shows the architecture before training.',
  },
  {
    title: 'Efficient frontier',
    description:
      'The mint line shows long-only portfolios of two synthetic assets with a 0.15 correlation. Fine curves show how risk changes at other correlations. Move along the curve to compare expected return and volatility above the minimum-variance point.',
  },
  {
    title: 'Distributed network',
    description:
      'A five-node hash ring. Each key maps to a primary and two clockwise successors. Point at a node to make it the primary and trace a replicated write.',
  },
  {
    title: 'Geometric initials',
    description:
      'The AC mark uses straight segments and a semicircle. Drag to change the angle between the 33 outlines.',
  },
]
export function twoAssets(w: number, correlation = 0.15): Point {
  const a = 0.1 * (1 - w),
    b = 0.25 * w
  return [Math.sqrt(a * a + b * b + 2 * correlation * a * b), 0.045 * (1 - w) + 0.13 * w]
}
export const minWeight = (0.1 ** 2 - 0.15 * 0.1 * 0.25) / (0.1 ** 2 + 0.25 ** 2 - 2 * 0.15 * 0.1 * 0.25)
// Each segment of the monogram is continuous. The endpoints mirror the header mark.
export function initialPath(i: number, t: number): Point {
  if (i === 0) {
    if (t < 0.38) return [126 + (120 * t) / 0.38, 365 - (222 * t) / 0.38]
    if (t < 0.76) return [246 + (120 * (t - 0.38)) / 0.38, 143 + (222 * (t - 0.38)) / 0.38]
    return [366 - (137 * (t - 0.76)) / 0.24, 365]
  }
  if (t < 0.16) return [605 - (87 * t) / 0.16, 143]
  if (t > 0.84) return [518 + (87 * (t - 0.84)) / 0.16, 365]
  const a = ((t - 0.16) / 0.68) * Math.PI
  return [518 - 111 * Math.sin(a), 254 - 111 * Math.cos(a)]
}

// The higher-return half of the frontier is monotone in volatility.
export function weightAtVolatility(target: number) {
  let low = minWeight,
    high = 1
  for (let i = 0; i < 26; i++) {
    const mid = (low + high) / 2
    if (twoAssets(mid)[0] < target) low = mid
    else high = mid
  }
  return (low + high) / 2
}
