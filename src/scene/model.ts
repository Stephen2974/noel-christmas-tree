/** The same world coordinates drive the 3D geometry, picking, and the Canvas fallback. */
export type Point = { x: number; y: number; z: number }
export type Bough = {
  root: Point
  tip: Point
  width: number
  roll: number
  sprite: number
  shade: number
  curve: number
}
export type Pendant = Point & {
  shape: 'trinket' | 'parcel' | 'globe' | 'topper'
  variant: number
  size: number
  spin: number
  gift?: number
  grounded?: boolean
  yaw: number
}
export type Spark = Point & { size: number; type: 'lamp' | 'bead' | 'shine' | 'dust'; phase: number }
export type Tree = ReturnType<typeof growTree>
export type Layout = { width: number; height: number; center: number; floor: number; unit: number }
export const TAU = Math.PI * 2
export const tilt = 0.083
const sin = Math.sin,
  cos = Math.cos
const ct = cos(tilt),
  st = sin(tilt)

export function layout(width: number, height: number): Layout {
  const ratio = width / height
  const narrow = ratio <= 1.12
  let size = Math.min(height * 0.852, width * 1.135)
  let floor = height * 0.897
  if (narrow) {
    floor = height - Math.min(156, Math.max(115, height * 0.156))
    size = Math.min(floor - Math.max(136, height * 0.23), width * 1.21)
    floor -= Math.max(0, floor - size - height * 0.235) * 0.32
  } else if (height < 620) {
    floor = height - 46
    size = floor - 28
  }
  size = Math.max(126, size)
  const center = width * (narrow ? 0.5 : ratio > 1.55 ? 0.523 : 0.549)
  return { width, height, center, floor, unit: size / 1000 }
}

export function project(p: Point, angle: number, l: Layout) {
  const x = p.x * cos(angle) + p.z * sin(angle)
  const z = p.z * cos(angle) - p.x * sin(angle)
  return {
    x: l.center + x * l.unit,
    y: l.floor - (p.y * ct - z * st) * l.unit,
    depth: p.y * st + z * ct,
    face: z / Math.max(1, Math.hypot(p.x, p.z)),
  }
}

export function rng(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function point(y: number, r: number, a: number): Point {
  return { x: sin(a) * r, y, z: cos(a) * r }
}

/** Fir outline, tapering to a single lead shoot near the crown. */
export function radius(y: number) {
  const t = Math.max(0, (917 - y) / 814)
  return 6 + 315 * t ** 1.05 + 32 * Math.sqrt(t)
}

export function growTree(seed = 241225) {
  const random = rng(seed)
  const between = (a: number, b: number) => a + (b - a) * random()
  const boughs: Bough[] = [],
    pendants: Pendant[] = [],
    sparks: Spark[] = []
  const strings: Point[][] = []
  const whorls = [106, 185, 258, 328, 398, 465, 527, 585, 637, 687, 734, 775, 812, 843, 870, 891, 909]

  // Each main bough carries forked sprays. Their tips form uneven skirts at the
  // boundaries between whorls. Roll around each stem keeps the crown full in profile.
  whorls.forEach((y, layer) => {
    const r = radius(y)
    const n = Math.round(7 + 27 * Math.sqrt(r / 350))
    const offset = random() * TAU
    const span = Math.min(205, 24 + r * 0.57)
    for (let i = 0; i < n; i++) {
      const a = offset + ((i + between(-0.22, 0.22)) / n) * TAU
      const R = r * between(0.935, 1.057)
      const len = span * between(0.82, 1.12)
      const end = y + between(-0.09, 0.11) * len
      const from = point(end + len * between(0.19, 0.38), Math.max(0, R - len), a)
      const to = point(end, R, a + between(-0.065, 0.065))
      const snow = random()
      const frosted = snow < 0.23 ? 3 : snow < 0.61 ? 2 : snow < 0.78 ? 1 : 0
      boughs.push({
        root: from,
        tip: to,
        width: len * between(0.45, 0.67),
        roll: between(0.14, 1.45) * (i % 2 ? -1 : 1),
        sprite: frosted,
        shade: between(0.76, 1.04),
        curve: between(0.03, 0.14) * len,
      })
      for (const side of [-1, 1]) {
        const L = len * between(0.38, 0.75)
        const angle = a + between(0.46, 0.97) * side
        const base = point(end + L * between(-0.07, 0.37), Math.max(0, R - L * between(0.72, 1.02)), a)
        const tip = {
          x: base.x + L * sin(angle),
          y: base.y + L * between(-0.45, 0.14),
          z: base.z + L * cos(angle),
        }
        boughs.push({
          root: base,
          tip,
          width: L * between(0.42, 0.58),
          roll: between(-1.27, 1.27),
          sprite: random() < 0.53 ? 0 : random() < 0.48 ? 1 : 2,
          shade: between(0.65, 1.02),
          curve: between(-0.06, 0.08) * L,
        })
      }
      if (layer < 14) {
        const rad = r * between(0.72, 0.91)
        boughs.push({
          root: point(y + 0.55 * len, Math.max(0, rad - len), a),
          tip: point(end + 0.24 * len, rad, a + 0.15),
          width: len * 0.67,
          roll: between(-0.81, 0.81),
          sprite: 0,
          shade: 0.52,
          curve: -0.04 * len,
        })
      }
    }
  })

  function hanger(
    y: number,
    a: number,
    size: number,
    shape: Pendant['shape'],
    variant: number,
    extra: number,
    spin: number,
    gift?: number,
  ) {
    const pos = point(y, radius(y) + extra, a)
    const pendant = { ...pos, size, shape, variant, spin, gift, yaw: a }
    pendants.push(pendant)
    return pendant
  }

  // The taller gold glass globes alternate with little packages; reserve negative
  // space for them before placing the smaller decorative ornaments.
  const keepsakes: [number, number, number, number, number][] = [
    // id, branch height, azimuth, width, box wrap (-1 for a glass bauble)
    [1, 765, -0.55, 52, -1],
    [0, 628, 0.71, 70, 0],
    [3, 507, -0.87, 80, 1],
    [4, 438, 0.18, 62, -1],
    [6, 310, 0.93, 87, 0],
    [8, 219, -0.51, 71, -1],
    [9, 720, 3.48, 65, 1],
    [11, 584, 2.32, 57, -1],
    [7, 469, 3.94, 72, 0],
    [5, 366, 3.05, 75, 3],
    [2, 239, 4.23, 66, -1],
    [10, 236, 2.26, 84, 1],
  ]
  for (const [id, y, a, size, wrap] of keepsakes) {
    hanger(
      y,
      a,
      size,
      wrap < 0 ? 'trinket' : 'parcel',
      wrap < 0 ? 4 : wrap,
      size * 0.22 + 4,
      wrap < 0 ? 0 : ((id % 3) - 1) * 0.17 + 0.055,
      id,
    )
  }
  function crowded(p: Point, size: number) {
    return pendants.some(
      (q) =>
        (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2 <
        ((q.size + size) * (q.gift === undefined ? 0.51 : 0.68)) ** 2,
    )
  }
  const featured = [
    [832, 0.32, 57, 0],
    [693, -0.72, 54, 1],
    [683, 1.22, 45, 3],
    [574, -0.16, 64, 0],
    [519, 1.16, 53, 6],
    [464, -0.36, 49, 3],
    [397, -1.17, 74, 0],
    [372, 0.59, 56, 1],
    [312, -0.11, 59, 7],
    [269, -0.95, 54, 6],
    [198, 0.59, 73, 0],
    [140, -1.1, 56, 3],
  ]
  for (const [y, a, size, kind] of featured) {
    if (!crowded(point(y, radius(y) + 12, a), size))
      hanger(y, a, size, 'trinket', kind, 13, kind === 6 ? -0.38 : between(-0.18, 0.18))
  }
  for (let i = 0; i < 440; i++) {
    const y = 114 + 722 * (1 - Math.sqrt(random()))
    const a = random() * TAU
    const p = random()
    const k =
      p < 0.18
        ? 0
        : p < 0.29
          ? 1
          : p < 0.44
            ? 2
            : p < 0.6
              ? 3
              : p < 0.78
                ? 5
                : p < 0.88
                  ? 6
                  : p < 0.94
                    ? 7
                    : 8
    const size =
      (k === 0 ? between(49, 70) : k === 6 ? between(46, 63) : between(30, 49)) * (1.06 - y / 2950)
    if (crowded(point(y, radius(y) + 12, a), size)) continue
    hanger(y, a, size, 'trinket', k, 12, k === 6 ? between(-0.65, 0.3) : between(-0.23, 0.23))
    if (pendants.length >= 84) break
  }
  // Actual mirrored spheres sit at different depths amongst the tips.
  for (let i = 0; i < 1150; i++) {
    const y = between(94, 860)
    const a = random() * TAU
    const size = between(11, 31) * (1.05 - y / 2900)
    const offset = between(-24, 14)
    if (crowded(point(y, radius(y) + offset, a), size)) continue
    hanger(y, a, size, 'globe', random() < 0.52 ? 0 : random() < 0.78 ? 1 : 2, offset, 0)
    if (pendants.length >= 285) break
  }
  function light(p: Point, size: number, type: Spark['type']) {
    sparks.push({ ...p, size, type, phase: random() * TAU })
  }

  // Drape two strands around the tree. Arc-length sampling makes the lights
  // equally spaced even on the much smaller loops close to the star.
  for (const strand of [0, 1]) {
    const string: Point[] = []
    let distance = 0,
      next = 0
    for (let i = 0; i <= 1260; i++) {
      const t = i / 1260
      const a = TAU * (5.47 * t + 0.13) + 0.62 * strand
      const y =
        898 - 790 * t ** 1.21 - (10 + 15 * t) * sin(3 * a + t * 13) - (strand ? 17 + 7 * sin(5 * a) : 0)
      const sink = Math.max(0, (t - 0.978) / 0.022)
      const r = radius(y) + (strand ? 4 : 12) + (6 + t * 5) * sin(7 * a + 2 * t) - 125 * sink ** 2
      const pos = point(y, r, a)
      if (i) {
        const prev = string[i - 1]
        distance += Math.hypot(pos.x - prev.x, pos.y - prev.y, pos.z - prev.z)
      }
      string.push(pos)
      if (distance >= next) {
        if (!strand) light(pos, between(3.6, 6.8), 'lamp')
        else light(pos, between(2.5, 4), 'bead')
        next = distance + (strand ? 4.6 : between(11.3, 17.8))
      }
    }
    strings.push(string)
  }

  for (let i = 0; i < 990; i++) {
    const y = 72 + 837 * (1 - Math.sqrt(random()))
    light(
      point(y, radius(y) + between(-55, 20), random() * TAU),
      between(1.7, 6.4),
      random() < 0.06 ? 'shine' : 'lamp',
    )
  }
  for (let i = 0; i < 253; i++) {
    const y = between(70, 931)
    light(point(y, radius(y) + between(14, 106), random() * TAU), between(0.85, 3.1), 'dust')
  }

  // The drooping outer tips supporting the larger ornaments should extend
  // almost to the caps, including when seen edge-on while rotating.
  for (const p of pendants) {
    if (p.shape === 'globe') continue
    const r = Math.hypot(p.x, p.z),
      len = Math.min(r * 0.88, p.size * 1.36)
    for (const side of [-1, 0, 1]) {
      const a = p.yaw + (side * len * 0.32) / r
      const root = point(p.y + len * 0.53, r - len, p.yaw)
      const tip = point(p.y + len * between(-0.21, 0.26), r - len * between(0.07, 0.18), a)
      boughs.push({
        root,
        tip,
        width: len * between(0.46, 0.65),
        roll: side * 0.87,
        shade: between(0.68, 1.05),
        curve: len * 0.07,
        sprite: random() < 0.48 ? 2 : 1,
      })
    }
  }
  // Short, outward-facing sprays carry the detail at the front of each skirt.
  for (let i = 0; i < 480; i++) {
    const y = between(100, 848),
      r = radius(y),
      a = random() * TAU
    const span = Math.min(between(33, 102), r * 0.69)
    const sign = random() > 0.5 ? -1 : 1
    const root = point(y + span * 0.36, r - span * 0.63, a)
    const tip = point(
      y - span * between(0.04, 0.41),
      r + span * between(-0.23, 0.11),
      a + (sign * 0.7 * span) / r,
    )
    boughs.push({
      root,
      tip,
      width: span * between(0.37, 0.53),
      roll: between(-1.2, 1.2),
      shade: between(0.63, 1.06),
      curve: span * 0.06,
      sprite: random() < 0.52 ? 1 : random() < 0.6 ? 2 : 3,
    })
  }

  // Presents underneath stay put on the snow as the fir turns.
  const bundles = [
    [-276, 25, 300, 111, 0, 0],
    [-182, 27, 328, 140, 4, 6],
    [-97, 20, 339, 90, 2, 7],
    [231, 19, 305, 109, 1, 8],
    [148, 20, 341, 127, 0, 9],
    [81, 14, 355, 80, 5, 10],
    [-231, 8, 378, 104, 3, 3],
    [-151, 0, 397, 76, 1, 11],
    [-64, 11, 400, 75, 0, 5],
    [184, 2, 399, 92, 2, 2],
    [279, 13, 384, 95, 3, 4],
    [25, 7, 402, 79, 3, 1],
  ]
  for (const [x, base, z, size, variant, gift] of bundles) {
    const height = size * (variant === 3 ? 0.79 : 1)
    pendants.push({
      x,
      y: base + z * st + height * 0.49,
      z,
      shape: 'parcel',
      variant,
      size,
      gift,
      spin: 0,
      yaw: 0,
      grounded: true,
    })
  }
  pendants.push({ x: 0, y: 945, z: 0, shape: 'topper', variant: 2, size: 119, spin: 0, yaw: 0 })
  return { boughs, pendants, sparks, strings }
}
