import { TAU, rng } from '../scene/model.ts'
import {
  bells,
  blend,
  ease,
  sat,
  strike,
  cuts,
  crownTime,
  insideTree,
  diskMix,
  beat,
  type Lens,
} from './timing.ts'
import type { Sparks } from './light.ts'
const { cos, sin, sqrt, min, max, abs } = Math
const random = rng(7134)
const seeds = Array.from({ length: 7600 }, () => ({
  a: random() * TAU,
  b: random(),
  c: random(),
  d: random(),
  size: random() ** 6,
  j: random() + random() + random() - 1.5,
}))
const tones = [0xaddcff, 0xff9dcc, 0xffb789, 0xffd369]
const cream = 0xffdf99

/** Four comets turn up on alternate sides of the lake and leave a spray at
 * the instant of each pitched bell. The touchdown is on the tree itself. */
export function fourWishes(s: Sparks, l: Lens, t: number) {
  if (t > 4.41) return
  const h = s.height,
    w = s.width,
    u = min(w, h),
    k = Math.max(0.63, u / 805)
  for (let i = 0; i < 4; i++) {
    const now = t - bells[i]
    if (now < -0.8 || now > 1.17) continue
    const dir = i % 2 ? -1 : 1
    const a = -i * 2.43
    const high = [4.74, 7.24, 5.81, 2.84][i]
    const r = (10 - high) * 0.257
    if (!l.see(r * sin(a), high, r * cos(a))) continue
    const dstX = l.x,
      dstY = l.y
    const beginX = w * (i % 2 ? 0.926 : 0.064),
      beginY = h * [0.45, 0.295, 0.118, 0.47][i]
    const color = tones[i]
    const progress = sat(1 + now / 0.744)
    const opacity = ease(-0.815, -0.645, now) * (1 - ease(0.07, 0.45, now))
    let front = 0,
      top = 0
    const num = s.gl ? 1100 : 315
    for (let j = 0; j < num; j++) {
      const p = seeds[j]
      const tail = (j / num) ** 1.37
      const q = max(0, progress - tail * 0.58 - max(0, now) * 1.84 * tail)
      const curved = q * q * (1.46 - 0.46 * q)
      const bend = sin(q * Math.PI)
      const waviness = p.j * tail * 19 * k
      const x = blend(beginX, dstX, curved) + dir * bend * 0.056 * w + waviness
      const y =
        blend(beginY, dstY, curved) - h * (i === 0 ? 0.09 : 0.062) * bend + sin(p.a) * tail * 10 * k
      if (!j) {
        front = x
        top = y
      }
      const light = opacity * (1 - tail) ** 1.3 * (0.17 + p.size * 0.86)
      s.add(x, y, (1.37 + p.c * 2.9 + p.size * 5) * k, j % 3 ? color : 0xffffff, light)
    }
    s.star(front, top, 81 * k, color, opacity * 1.85)
    s.add(front, top, 184 * k, color, 0.47 * opacity, 3)
    if (now >= 0) {
      s.halo(dstX, dstY, 282 * k, color, strike(t, bells[i], 0.247) * 0.53)
      s.star(dstX, dstY, 144 * k, color, strike(t, bells[i], 0.112) * 1.72)
      for (let j = 0; j < (s.gl ? 780 : 205); j++) {
        const p = seeds[j]
        const speed = p.c ** 2
        const d = (1 - Math.exp(-4.2 * now)) * speed * u * 0.197
        const x = dstX + cos(p.a) * d * (0.5 + p.b)
        const y = dstY + sin(p.a) * d - p.b * 10 * now + now * now * 27
        const f = 1 - ease(0.016, 0.47 + 0.62 * p.d, now)
        s.add(x, y, k * (2 + 4 * p.b), color, f * (0.21 + p.size))
      }
    }
  }
}

export function ribbon(s: Sparks, l: Lens, t: number, seconds: number, free: boolean) {
  const lift = cuts.dive + 0.05,
    fly = sat((t - lift) / (crownTime - lift))
  const disk = diskMix(t)
  if (t < lift || disk === 1) return
  const base = ease(lift, lift + 0.47, t) * (1 - disk)
  const n = s.gl ? 7520 : 1670
  const glow = ease(3.97, 4.75, t) * (1 - ease(crownTime, crownTime + 0.46, t))
  const unit = min(1.58, max(0.6, l.height / 756)) * l.scale ** 0.48
  const spin = seconds * 0.174 + sin(t * 0.76) * 0.08
  const inside = insideTree(t)
  for (let j = 0; j < n; j++) {
    const p = seeds[j]
    const leading = j < 0.34 * n
    const lag = leading ? 0.104 * (j / (n * 0.34)) ** 1.5 : (j / n - 0.34) / 0.66
    const q = fly - lag
    if (q <= 0 || (leading && glow < 0.02)) continue
    const angle = TAU * (4.47 * q + 0.029) + spin
    const progress = q ** 1.04
    const depth = leading ? 1 : 0
    const wander = (0.017 + lag * 0.041) * (1 + depth * 0.34)
    const radius = (1 - progress) ** 0.92 * 3.73 + 0.035 + p.j * wander
    const y = 0.169 + 9.82 * progress + sin(p.a) * wander * (0.29 + p.d)
    if (!l.see(sin(angle) * radius, y, cos(angle) * radius)) continue
    const proj = min(3.8, sqrt(18 / l.z))
    const lit = leading
      ? glow * (1 - lag / 0.109) * 0.61
      : 0.052 + 1.38 * ease(-0.43, 0.34, (l.distance - l.z) / max(0.3, radius))
    const col = j % 5 ? 0xffcd79 : 0xfff9ed
    const f = lit * base * (0.61 + 0.39 * sin(seconds * 4 + p.a)) * (1 - inside * 0.54)
    s.add(l.x, l.y, proj * unit * (2.1 + p.c * 2 + p.size * 6.4), col, f * (leading ? 0.86 : 1.12))
    if (p.size > 0.54) s.halo(l.x, l.y, proj * unit * 28, col, f * 0.152)
  }
  if (glow > 0) {
    const q = fly ** 1.04
    const a = TAU * (4.47 * fly + 0.029) + spin
    const r = (1 - q) ** 0.92 * 3.73 + 0.035
    if (l.see(sin(a) * r, 0.169 + 9.82 * q, cos(a) * r)) {
      const power = glow * (1 - inside * 0.49)
      s.star(l.x, l.y, 117 * unit, cream, 1.93 * power)
      s.add(l.x, l.y, 220 * unit, 0xffeed0, power * 0.56, 3)
    }
  }
  if (t > crownTime - 0.22 && l.see(0, 10, 0)) {
    const p = free ? 0.2 : strike(t, crownTime, 0.34)
    const end = ease(15.91, 16.72, t)
    const strength = (1 - disk) * ease(crownTime - 0.22, crownTime, t)
    const g = unit * (1 + 0.053 * sin(seconds * 3))
    const x = l.x,
      y = l.y
    const size = g * (61 + p * 174)
    s.halo(x, y, g * 228, cream, (0.115 + p * 0.37) * strength)
    s.halo(x, y, g * 426, 0xffc486, 0.18 * strength * p)
    s.star(x, y, size, 0xfff3d3, (1.24 + p * 1.38) * strength)
    s.add(x, y, g * (109 + p * 620), 0xfff8e8, (0.28 + p * 1.66) * strength, 3)
    const scale = unit * (15 + 14 * p)
    for (let i = 0; i < 360; i++) {
      const frac = i / 36,
        v = Math.floor(frac)
      const a = (TAU * v) / 10 - TAU * 0.25,
        b = a + TAU / 10
      const r = v % 2 ? 0.436 : 1
      const dx = blend(cos(a) * r, cos(b) * (1.436 - r), frac - v)
      const dy = blend(sin(a) * r, sin(b) * (1.436 - r), frac - v)
      s.add(x + dx * scale, y + dy * scale, 3.9 * unit, 0xffe6a1, strength * 0.47)
    }
    if (end > 0 && end < 1) {
      for (let i = 0; i < 240; i++) {
        const q = (end * i) / 240
        s.add(x + 36 * g * sin(16 * q) * q, y + q * 143 * g, 2.8 * g, cream, 0.55 * (1 - q))
      }
    }
  }
}

/** Sparkle on the ice, stray stars and far-away dust. */
export function midnight(s: Sparks, l: Lens, t: number, clock: number, idle: boolean, free: boolean) {
  const w = s.width,
    h = s.height,
    u = min(w, h),
    ratio = max(0.69, min(1.38, h / 755))
  const k = insideTree(t)
  const light = idle
    ? 0.35
    : free
      ? 0.49
      : 0.13 + 0.58 * ease(0.26, 5, t) + 0.29 * strike(t, beat(12), 1.36)
  const m = diskMix(t)
  const floor = idle ? h * 0.852 : h * (0.875 - (1 - l.scale) * 0.26)
  const placed = l.face(0, 0, 0)
  const middle = idle ? w / 2 : l.middle
  const water = idle ? floor : placed ? l.y : 2 * h
  const up = 1 - k
  const budget = s.budget
  if (up > 0.004) {
    for (let j = 0; j < 952 * budget; j++) {
      const p = seeds[j]
      const x = ((p.b + clock * (0.00038 + p.d * 0.00075)) % 1) * w
      const y = p.c * 0.755 * h
      const f = 0.57 + 0.43 * sin(clock * (p.b + 0.86) + p.a)
      const tint = j % 3 ? 0x9cc9ff : cream
      s.add(x, y, ratio * (p.size * 4 + 1.53), tint, f * 0.88 * up)
      if (p.size > 0.93) s.add(x, y, ratio * (p.size * 18), tint, f ** 3 * up * 0.54, 1)
    }
  }
  if (water < h * 1.33 && water > h * 0.33 && up > 0.001) {
    const y = water
    const n = Math.round(5420 * budget)
    const expand = idle ? 1 : min(2.9, 19 / l.distance)
    const pool = light * (1 - m * 0.68) * up
    for (let j = 0; j < n; j++) {
      const p = seeds[j]
      const dx = sin(p.a) * (p.d ** 1.6 + 0.076)
      const dz = cos(p.a) * (p.d ** 1.6 + 0.076)
      const x = middle + dx * w * 0.82 * expand + sin(clock * 0.42 + p.b * 6) * u * 0.028
      const py = y + dz * h * 0.17 * expand + p.j * 14 * ratio
      const f = 0.5 + 0.5 * sin(p.b * clock * 3.4 + p.a + clock)
      const tint = j % 4 ? 0xd3e3ff : cream
      const power = up * (0.045 + 0.8 * f ** 4) * (0.33 + p.d * 0.69) * (idle ? 0.86 : 0.82)
      s.add(x, py, (1.26 + p.size * 6.3) * ratio * expand, tint, power)
      if (j % 17 === 0) s.add(x, py, 25 * ratio, tint, power * 0.53, 3)
      if (j < 0.35 * n) {
        const a = p.a + 0.19 * clock
        const rad = (0.207 + 0.027 * sin(p.b * 9 + clock) + p.j * 0.008) * u * expand
        const x = middle + sin(a) * rad
        const fy = y + cos(a) * rad * 0.127 + p.j * 11
        s.add(x, fy, (2.75 + 4.6 * p.size) * ratio, j % 2 ? cream : 0xc1eaff, pool * (0.22 + 0.96 * f))
      }
    }
    // Broken, foreshortened reflection, brightest nearest the foot of the fir.
    const power = pool * (idle ? 0.66 : 1)
    for (let i = 0; i < 280; i++) {
      const p = seeds[i]
      const dx = p.j * u * 0.14 * expand
      const dy = p.c ** 2 * h * 0.293
      const f = 0.71 + 0.29 * sin(clock * 3.2 + p.a)
      s.add(
        middle + dx + 3 * sin(clock * 2 + p.a),
        y + dy,
        (p.d * 81 + 21) * ratio,
        0xffd18e,
        f * power * (1 - p.c) * 0.41,
        3,
      )
    }
    s.halo(middle, y, u * 0.5, cream, pool * 0.11)
    s.add(middle, y, u * 0.87, cream, pool * 0.43, 3)
  }
  if (k > 0) {
    for (let j = 0; j < 6730 * budget; j++) {
      const p = seeds[j]
      const angle = p.a + 0.165 * clock
      const r = p.b * 10 + 1.3
      if (!l.see(cos(angle) * r, p.c * 15 + 1, sin(angle) * r)) continue
      const scale = min(5, sqrt(10 / l.z))
      s.add(
        l.x,
        l.y,
        (1.1 + p.size * 4.3) * scale * ratio,
        j % 3 ? 0xffe7da : 0xa3cffd,
        (0.14 + 0.46 * p.d) * k,
      )
    }
  }
  if (!idle) return
  // Two drifting rings of dust surround the opening star, leaving clear space
  // for the title and the invitation below it.
  const x = w * 0.5
  const y = h * 0.226
  const r = min(h * 0.179, w * 0.26)
  const time = clock * 0.29
  const wave = 0.5 + 0.5 * sin(clock * 1.79)
  for (let i = 0; i < 2260 * budget; i++) {
    const p = seeds[i]
    const u = p.b + time * 0.124
    const angle = u * TAU
    const d = r * (0.38 + 0.62 * p.c) + r * p.j * 0.096
    const xx = x + sin(angle) * d
    const yy = y + cos(angle) * d * 0.178 - sin(angle) * d * 0.136 + p.j * r * (p.c * 0.152 + 0.02)
    const alpha = 0.31 + 0.26 * sin(3 * clock * p.c + p.a)
    const col = i % 4 ? 0xffd993 : 0xbedcff
    s.add(xx, yy, ratio * (1.53 + p.size * 6.04), col, alpha * (1 - p.c ** 2))
    if (i % 13 === 1) s.add(xx, yy, ratio * 15, col, alpha * 0.32, 1)
  }
  const sz = min(108, min(w * 0.216, h * 0.158)) * (0.94 + wave * 0.12)
  s.halo(x, y, sz * 4.32, 0xffc88f, 0.11)
  s.star(x, y, sz * 1.31, cream, 1.55 + wave * 0.46)
  s.add(x, y, sz * 2.54, 0xffdeac, 0.41, 3)
  if (abs(sin(time)) < 0.74) {
    const phase = (clock % 7.8) / 1.8
    if (phase < 1) {
      for (let i = 0; i < 149; i++) {
        const f = phase - i / 700
        const v = ease(0, 0.19, phase) * (1 - ease(0.62, 1, phase)) * (1 - i / 149)
        const x = w * (0.93 - 0.374 * f),
          y = h * (0.023 + 0.193 * f)
        s.add(x, y, 1.67, 0xfff8df, 0.32 * v)
        if (!i) s.star(x, y, 12, 0xfffdfa, v)
      }
    }
  }
}
