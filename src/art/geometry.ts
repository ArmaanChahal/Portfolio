// Orthographic projection of a three-component bivariate normal mixture.
// The three weights sum to 1. The height is rescaled only when projecting.
export const components = [
  [0.48, 0.1, -0.44, 0.83, 1.02, -0.38],
  [0.31, 2.05, 0.98, 0.9, 0.87, 0.34],
  [0.21, -1.96, -1.13, 0.79, 1.09, 0.57],
]
export function density(x: number, z: number) {
  let sum = 0
  for (const [w, mx, mz, sx, sz, r] of components) {
    const a = (x - mx) / sx,
      b = (z - mz) / sz,
      d = 1 - r * r
    sum +=
      (w * Math.exp(-(a * a - 2 * r * a * b + b * b) / (2 * d))) / (2 * Math.PI * sx * sz * Math.sqrt(d))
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
      'Three bivariate Gaussian densities, mixed in proportions of 48%, 31% and 21%. Height shows probability density. Drag to rotate the axes and inspect the peaks.',
  },
  {
    title: 'Neural network',
    description:
      'A fully connected network with four inputs, two hidden layers and two outputs. Each edge is a learned weight. The lines show connectivity, with no trained weights implied.',
  },
  {
    title: 'Efficient frontier',
    description:
      'Long-only portfolios of two synthetic assets with a 0.15 correlation. The bright segment maximizes expected return for each level of risk above the minimum-variance point.',
  },
  {
    title: 'Distributed network',
    description:
      'A five-node hash ring. Each key maps to a primary and two clockwise successors. The highlighted links trace a single replicated write.',
  },
  {
    title: 'Geometric initials',
    description:
      'A, S and C drawn with line segments and circular arcs. The parallel curves show a series of offset samples of the same three paths.',
  },
]
export function twoAssets(w: number): Point {
  const a = 0.1 * (1 - w),
    b = 0.25 * w
  return [Math.sqrt(a * a + b * b + 2 * 0.15 * a * b), 0.045 * (1 - w) + 0.13 * w]
}
export const minWeight = (0.1 ** 2 - 0.15 * 0.1 * 0.25) / (0.1 ** 2 + 0.25 ** 2 - 2 * 0.15 * 0.1 * 0.25)
export function initialPath(i: number, t: number): Point {
  if (i === 0)
    return t < 0.5 ? [88 + 158 * t, 338 - 376 * t] : [167 + 158 * (t - 0.5), 150 + 376 * (t - 0.5)]
  if (i === 1) {
    const a = (t < 0.5 ? t * 2 : 1 - (t - 0.5) * 2) * Math.PI * 1.37 - 0.37 * Math.PI
    return [
      375 - (t < 0.5 ? 1 : -1) * 69 * Math.cos(a + Math.PI * 1.5),
      (t < 0.5 ? 197 : 291) + (t < 0.5 ? 1 : -1) * 47 * Math.sin(a + Math.PI * 1.5),
    ]
  }
  const a = (0.24 + 1.52 * t) * Math.PI
  return [595 + 91 * Math.cos(a), 244 - 94 * Math.sin(a)]
}
