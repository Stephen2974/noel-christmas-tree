import { layout, tilt } from '../scene/model.ts'

/** The film is sampled in seconds from Starlight's playhead. No setTimeout
 * chains: a late frame, a suspended tab or a buffering track can never move
 * the camera independently of its score. */
export const bells = [0.74, 1.58, 2.405, 3.24]
export const beat = (n: number) => 4 + (n * 60) / 96
export const endTime = beat(32)
export const crownTime = beat(10)
export const galaxyTime = beat(20)
export const cuts = {
  dive: beat(0),
  blasts: [beat(4), beat(5.5), beat(7)],
  emerge: beat(8),
  crown: crownTime,
  wide: beat(12),
  river: galaxyTime,
  frost: beat(22),
  star: beat(25),
  return: beat(28),
  end: endTime,
}
export const sat = (a: number) => Math.max(0, Math.min(1, a))
export const blend = (a: number, b: number, q: number) => a + (b - a) * q
export function ease(a: number, b: number, t: number) {
  const f = sat((t - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export const envelope = (t: number, from: number, to: number, attack = 0.3, release = 0.6) =>
  ease(from, from + attack, t) * (1 - ease(to - release, to, t))
export const strike = (time: number, hit: number, decay = 0.32) =>
  time < hit ? 0 : Math.exp(-(time - hit) / decay)
export const diskMix = (t: number) =>
  ease(cuts.river - 0.7, cuts.river + 0.46, t) * (1 - ease(cuts.return + 0.05, cuts.end - 0.51, t))
export const insideTree = (t: number) => envelope(t, 5.35, 9.43, 1.04, 0.68)
export const arrival = (t: number) => ease(endTime - 1.36, endTime, t)
export const clockPart = (t: number) => (t < 4 ? 0 : Math.exp(-((t - 4) % 0.625) * 6.1))

// Seconds, distance to trunk, altitude, pitch, orbit, roll, focal multiplier.
// Camera follows the lake, pitches up inside the branches, then looks back
// from just beyond the crown. Monotone tangents preserve intentional holds.
const rail = [
  [0, 19.45, 2.48, 0.116, -0.12, 0, 1],
  [3.6, 18.6, 2.34, 0.126, 0.015, 0, 1],
  [4.02, 17.65, 2.19, 0.134, 0.05, -0.007, 1],
  [4.65, 13.0, 1.23, 0.099, 0.31, -0.042, 0.96],
  [5.36, 9.0, 0.69, 0.065, 0.86, -0.09, 0.91],
  [5.85, 5.48, 0.64, 0.154, 1.38, -0.096, 0.86],
  [6.23, 2.55, 0.95, 0.551, 1.91, -0.061, 0.78],
  [6.58, 1.04, 1.65, 1.288, 2.48, 0.047, 0.73],
  [7.35, 0.28, 3.24, 1.5, 3.27, 0.178, 0.76],
  [8.34, 0.21, 5.83, 1.517, 4.55, 0.107, 0.79],
  [8.74, 0.57, 6.95, 1.327, 5.24, 0.03, 0.78],
  [9.03, 2.75, 7.79, 0.322, 5.76, -0.052, 0.84],
  [9.58, 6.59, 7.53, 0.294, 6.15, -0.031, 0.98],
  [10.25, 8.09, 6.82, 0.372, 6.32, 0, 1.015],
  [10.91, 9.25, 6.44, 0.327, 6.385, 0.009, 1],
  [11.5, 14.1, 3.74, 0.134, 6.502, 0.012, 0.986],
  [12.28, 18.07, 2.39, 0.127, 6.54, 0, 1],
  [15.72, 17.82, 2.42, 0.13, 6.67, 0, 1],
  [16.5, 19.45, 2.28, 0.127, 6.72, -0.014, 0.98],
  [17.57, 19.21, 2.26, 0.126, 6.75, 0, 1],
  [21.36, 18.42, 2.25, 0.131, 6.86, 0, 1],
  [22.25, 16.8, 2.16, 0.144, 6.91, 0.023, 1.04],
  [23.32, 18.1, 2.35, 0.124, 6.95, 0, 1],
  [24, 18.1, 2.35, 0.124, 6.97, 0, 1],
]
const slope = (index: number, col: number) => {
  if (index < 1 || index >= rail.length - 1) return 0
  const a = rail[index - 1],
    b = rail[index],
    c = rail[index + 1]
  const left = (b[col] - a[col]) / (b[0] - a[0]),
    right = (c[col] - b[col]) / (c[0] - b[0])
  return left * right > 0 ? (2 * left * right) / (left + right) : 0
}
export function cameraAt(t: number) {
  let i = 0
  while (i < rail.length - 2 && t > rail[i + 1][0]) i++
  const a = rail[i],
    b = rail[i + 1]
  const length = b[0] - a[0],
    f = sat((t - a[0]) / length)
  const read = (k: number) =>
    blend(a[k], b[k], f * f * (3 - 2 * f)) +
    length * f * (1 - f) * ((1 - f) * slope(i, k) - f * slope(i + 1, k))
  return {
    distance: read(1),
    altitude: read(2),
    pitch: read(3),
    yaw: read(4),
    roll: read(5),
    lens: read(6),
  }
}

export class Lens {
  width = 1
  height = 1
  middle = 0
  horizon = 0
  focal = 0
  scale = 0
  aspect = 1
  distance = 18
  altitude = 2
  sy = 0
  cy = 1
  sp = 0
  cp = 1
  sr = 0
  cr = 1
  x = 0
  y = 0
  z = 0
  magnification = 0
  set(w: number, h: number, time: number, snap = 0) {
    this.width = w
    this.height = h
    this.aspect = w / h
    const key = cameraAt(time)
    this.distance = key.distance
    this.altitude = key.altitude
    this.sy = Math.sin(key.yaw)
    this.cy = Math.cos(key.yaw)
    this.sp = Math.sin(key.pitch)
    this.cp = Math.cos(key.pitch)
    this.sr = Math.sin(key.roll)
    this.cr = Math.cos(key.roll)
    this.scale = Math.min(1, this.aspect * 1.38)
    this.middle = w / 2
    this.horizon = h * (0.502 + (1 - this.scale) * 0.16)
    this.focal = h * 1.326 * key.lens * blend(this.scale, 1, insideTree(time) * 0.83)
    if (snap > 0) {
      // Project onto exactly the same crown and trunk as the interactive fir.
      const next = layout(w, h)
      const angle = (y: number) =>
        ((y - this.altitude) * this.cp - this.distance * this.sp) /
        (this.distance * this.cp + (y - this.altitude) * this.sp)
      const top = next.floor - Math.cos(tilt) * 945 * next.unit
      const goal = (next.floor - 51 * next.unit - top) / (angle(10) - angle(0))
      this.focal = blend(this.focal, goal, snap)
      this.horizon = blend(this.horizon, top + angle(10) * goal, snap)
      this.middle = blend(this.middle, next.center, snap)
    }
  }
  /** Projection in camera coordinates. Values are cached to avoid allocating
   * tens of thousands of temporary vectors for the star field each frame. */
  see(x: number, y: number, z: number) {
    const u = this.cy * x - this.sy * z
    const v = y - this.altitude
    const d = this.distance - z * this.cy - x * this.sy
    const depth = d * this.cp + v * this.sp
    if (depth < 0.19) return false
    const s = this.focal / depth
    const up = v * this.cp - d * this.sp
    this.x = this.middle + (u * this.cr - up * this.sr) * s
    this.y = this.horizon - (up * this.cr + u * this.sr) * s
    this.z = depth
    this.magnification = s
    return true
  }
  /** Place a point in the camera's meridian, useful for a fixed horizon. */
  face(x: number, y: number, z: number) {
    return this.see(this.cy * x + this.sy * z, y, this.cy * z - this.sy * x)
  }
}
