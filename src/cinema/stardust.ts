import { rng, TAU } from '../scene/model.ts'
import type { Sparks } from './light.ts'
import {
  arrival,
  bells,
  blend,
  clockPart,
  crownTime,
  diskMix,
  ease,
  insideTree,
  sat,
  strike,
  type Lens,
} from './timing.ts'

const { sin, cos, sqrt, pow, abs, min } = Math
const colors = [0xfff6dd, 0xffdbac, 0xffe5d7, 0xffb6a2, 0xffcdbe, 0xabbcff, 0xe2e6ff, 0xfdedf2, 0xffda97]
const gas = [0x93b5ff, 0x958bff, 0xefa1ff, 0xff88bf, 0xffb69b, 0xc1dcff, 0xb091f3, 0xb5bfef, 0xccaeff]
const count = 41000
const stride = 16
const buffet = new Float32Array(count * stride)
let seeded = false

/** Every grain has a home on a flecked fir and a second home in a barred
 * spiral. Depth is preserved when the two shapes open into one another. */
function seed() {
  if (seeded) return
  const rnd = rng(190919)
  const normal = () => rnd() + rnd() + rnd() + rnd() - 2
  const clusters = Array.from({ length: 220 }, () => {
    const r = 0.09 + 0.95 * rnd() ** 1.22
    return {
      r,
      a: 5.8 * sqrt(r) + (((rnd() * 3) | 0) * TAU) / 3 + normal() * 0.235,
      size: 0.008 + 0.046 * rnd(),
    }
  })
  for (let i = 0; i < count; i++) {
    const k = i * stride
    const t = 1 - rnd() ** 0.602
    const angle = rnd() * TAU
    const ridge = t * 10.83 + 0.24 * sin(angle * 3 + 9 * t) + 0.088 * sin(6 * angle)
    const rim = sat(1 - t)
    const wave = ridge - Math.floor(ridge)
    let radius = (0.031 + 3.33 * rim ** 0.94 + 0.35 * sqrt(rim)) * (1 - 0.237 * wave)
    radius *= rnd() < 0.67 ? 0.8 + 0.245 * rnd() : 0.97 * sqrt(rnd())
    radius *= 0.972 + 0.055 * sin(8 * angle + 6 * t) + 0.085 * normal()
    const v = rnd()
    const kind = v < 0.041 ? -1 : v > 0.9955 ? 1 : 0
    const scale =
      kind < 0 ? 18 + 26 * rnd() : kind === 1 ? 19 + 27 * rnd() : 1.4 + 2.7 * rnd() + 8.95 * rnd() ** 13
    const power =
      kind < 0
        ? 0.026 + 0.035 * rnd()
        : kind === 1
          ? 0.95
          : 0.19 + 0.57 * rnd() + 0.21 * (scale > 5 ? 1 : 0)
    buffet[k] = radius * sin(angle)
    buffet[k + 1] = t * 9.91 + 0.028 * normal() + 0.19 * wave * rim
    buffet[k + 2] = radius * cos(angle)
    buffet[k + 3] = scale
    buffet[k + 4] = power
    buffet[k + 5] = rnd() * TAU
    buffet[k + 6] = 1.55 + rnd() * 3.1
    buffet[k + 7] = colors[(rnd() * colors.length) | 0]
    let r = 0.008 + 1.05 * pow(rnd(), 0.68)
    let a = 5.8 * sqrt(r) + (((rnd() * 3) | 0) * TAU) / 3 + normal() * (0.13 + 0.16 * r)
    const pop = rnd()
    if (pop < 0.27) {
      const c = clusters[(rnd() * clusters.length) | 0]
      r = c.r + normal() * c.size
      a = c.a + (normal() * c.size) / (r + 0.025)
    } else if (pop < 0.58) {
      a = rnd() * TAU
      r = 0.016 + 1.25 * rnd() ** 0.67
    } else if (pop < 0.72) {
      a = rnd() * TAU
      r *= 0.26
    }
    buffet[k + 8] = r * sin(a)
    buffet[k + 9] = r * cos(a)
    buffet[k + 10] = (0.5 + 0.17 * abs(r)) * (pop < 0.27 ? 0.38 : pop < 0.58 ? 1.14 : 0.62) * normal()
    buffet[k + 11] =
      r < 0.21 ? colors[(rnd() * 4) | 0] : gas[((i % 3) * 2 + ((rnd() * 5) | 0)) % gas.length]
    buffet[k + 12] = r
    buffet[k + 13] = kind
    buffet[k + 14] = rnd()
    buffet[k + 15] = 9.89 - 10 * t
  }
  seeded = true
}
const mixColor = (a: number, b: number, f: number) => {
  if (f === 0) return a
  if (f === 1) return b
  return (
    (blend(a >> 16, b >> 16, f) << 16) |
    (blend((a >> 8) & 255, (b >> 8) & 255, f) << 8) |
    blend(a & 255, b & 255, f)
  )
}
export function drawStardust(
  s: Sparks,
  l: Lens,
  t: number,
  seconds: number,
  drag: number,
  energy: number,
  free: boolean,
) {
  seed()
  const flight = insideTree(t)
  const m = diskMix(t)
  const end = arrival(t)
  const spin = seconds * 0.174 + sin(t * 0.76) * 0.08 + (1 - cos(m * Math.PI)) * 0.524
  const angle = seconds * 0.092 + drag
  const si = sin(spin),
    co = cos(spin)
  const sa = sin(angle),
    ca = cos(angle)
  const gain = free ? 0.3 * energy : clockPart(t) * 0.38
  const advance = 4 * sat(m) * (1 - m)
  const forming =
    bells.reduce((acc, b) => acc + ease(b - 0.12, b + 0.54, t), 0) * 0.214 + ease(3.3, 4.1, t) * 0.144
  const awake = ease(0, 0.73, t)
  const glow = ease(8.6, 10.45, t)
  const intensity =
    (0.16 * awake + 0.84 * forming) *
    (0.93 + gain + 0.27 * glow + 0.65 * strike(t, crownTime, 0.53) + 0.45 * advance)
  if (intensity <= 0.01) return
  const maxX = (l.aspect / l.scale) * 6.53
  const reach = min(13, maxX)
  const width = reach * (1 + 0.075 * advance)
  const height = blend(6.18, 6.84, min(1, l.aspect))
  const fovUnit = Math.min(1.72, Math.max(0.53, l.height / 758)) * blend(l.scale ** 0.81, 1, flight)
  const density = 1 / s.budget ** 0.29
  const limit = Math.round(count * s.budget) * stride
  const colorScale = blend(1, 0.88, m)
  for (let k = 0; k < limit; k += stride) {
    const phase = buffet[k + 5]
    const hash = buffet[k + 14]
    let x = buffet[k],
      y = buffet[k + 1],
      z = buffet[k + 2]
    let fade = 1
    if (forming < 1) {
      const local = sat(1.23 * forming - hash * 0.23)
      const spread = (1 - local) ** 2
      x += spread * (hash - 0.5) * 4.2
      y += spread * (sin(phase) * 1.43 - 1.14)
      z += spread * cos(phase) * 2
      fade = 0.22 + 0.78 * ease(hash * 0.94, hash * 0.94 + 0.22, forming)
    }
    let px = x * co + z * si
    let pz = z * co - x * si
    if (m > 0) {
      const r = buffet[k + 12]
      const u = buffet[k + 8] * ca + buffet[k + 9] * sa
      const v = buffet[k + 9] * ca - buffet[k + 8] * sa
      const twist = advance * (hash - 0.5) * 1.89
      const wrapped = m + advance * (hash - 0.5) * 0.16
      const a = u * cos(twist) + v * sin(twist)
      const b = v * cos(twist) - u * sin(twist)
      const diskX = a * width
      const diskZ = b * min(10, reach) * 0.85
      // Tilt the galactic plane toward us. Off-axis rotation makes the
      // northern and southern arms pass behind one another in perspective.
      const diskY = height + buffet[k + 10] * 1.62 + a * 1.81 + b * (1.09 + 0.58 * (1 - l.scale))
      px = blend(px, l.cy * diskX + l.sy * diskZ, wrapped) + advance * sin(phase) * 0.53
      pz = blend(pz, l.cy * diskZ - l.sy * diskX, wrapped) + advance * cos(phase) * 0.62
      y = blend(y, diskY, wrapped) + advance * (1.15 - buffet[k + 15] * 0.085)
      const core = ease(0.016, 0.45, r)
      fade *= blend(
        1,
        (0.18 + core * 0.72) * (1 - ease(0.77, 1.37, r) * 0.78) * (0.36 + 0.64 * l.scale),
        m,
      )
    }
    if (!l.see(px, y, pz)) continue
    const scale = min(sqrt(18.5 / l.z), 4.7)
    const close = flight * ease(5, 0.25, l.z)
    const kind = buffet[k + 13],
      flick = 0.5 + 0.5 * sin(seconds * buffet[k + 6] + phase)
    const sparkle = kind === 1 ? 0.076 + flick ** 7 * 1.67 : 0.54 + 0.91 * flick * flick
    let size = buffet[k + 3] * scale * fovUnit * density
    let p = buffet[k + 4] * sparkle * intensity * fade * colorScale
    if (!m && flight < 0.1) p *= 0.78 + 0.22 * sat((l.distance - l.z) * 0.28 + 0.42)
    if (kind === -1) {
      size *= 1 + m * 0.91
      p *= 0.88 + 0.19 * m
    } else if (kind === 0 && m > 0 && hash < 0.053) {
      size *= 1 + m * 3.62
      p *= 1 - m * 0.87
    }
    if (flight > 0) {
      p *= 1 + flight * (0.43 - 0.93 * ease(7, 0.9, l.z))
      size *= 1 - 0.24 * flight
    }
    if (end > 0) p *= 1 - 0.69 * end
    const tint = mixColor(buffet[k + 7], buffet[k + 11], m)
    if (close > 0.38 && kind === 0 && size > 6 && hash > 0.59) {
      s.add(l.x, l.y, min(78, size * (1 + close * 3.25)), tint, p * 1.47, 2)
    } else {
      s.add(l.x, l.y, min(156, size), tint, p, kind)
    }
  }
  if (m > 0 && l.face(0, height, 0)) {
    const w = l.width
    s.halo(l.x, l.y, min(w * 0.84, l.height * 0.92), 0xff9b6e, 0.095 * m)
    s.halo(l.x, l.y, min(w * 0.38, l.height * 0.44), 0xffd49d, 0.26 * m)
    s.add(l.x, l.y, min(w * 0.52, l.height * 0.79), 0xffdeb5, 0.23 * m, 3)
    s.star(l.x, l.y, min(w * 0.16, l.height * 0.18), 0xffdda4, 0.74 * m)
  }
}
