import type { Sparks } from './light.ts'
import { beat, ease, blend, cuts, sat } from './timing.ts'
import { rng, TAU } from '../scene/model.ts'

type Shell = {
  start: number
  cx: number
  cy: number
  radius: number
  color: number
  fuse: number
  trail: number
  life: number
}
export const shells: Shell[] = [
  {
    start: cuts.blasts[0],
    cx: 0.5,
    cy: 0.466,
    radius: 0.38,
    color: 0xffd490,
    fuse: 389,
    trail: 1,
    life: 1.21,
  },
  {
    start: cuts.blasts[1],
    cx: 0.49,
    cy: 0.494,
    radius: 0.421,
    color: 0xff99c4,
    fuse: 189,
    trail: 1,
    life: 1.29,
  },
  {
    start: cuts.blasts[2],
    cx: 0.502,
    cy: 0.49,
    radius: 0.39,
    color: 0xb1d1ff,
    fuse: 441,
    trail: 1,
    life: 1.22,
  },
  {
    start: beat(8.25),
    cx: 0.746,
    cy: 0.316,
    radius: 0.163,
    color: 0xffbe8d,
    fuse: 444,
    trail: 0.73,
    life: 2.32,
  },
  {
    start: beat(9),
    cx: 0.226,
    cy: 0.34,
    radius: 0.19,
    color: 0xff9ebc,
    fuse: 839,
    trail: 0.93,
    life: 2.48,
  },
  {
    start: beat(9.5),
    cx: 0.416,
    cy: 0.182,
    radius: 0.093,
    color: 0xa4dcff,
    fuse: 231,
    trail: 0.85,
    life: 1.85,
  },
  {
    start: beat(10.7),
    cx: 0.872,
    cy: 0.467,
    radius: 0.139,
    color: 0xffe3ae,
    fuse: 628,
    trail: 0.69,
    life: 2.28,
  },
  {
    start: beat(11),
    cx: 0.133,
    cy: 0.483,
    radius: 0.098,
    color: 0xffcf92,
    fuse: 402,
    trail: 0.92,
    life: 1.81,
  },
  {
    start: beat(12),
    cx: 0.214,
    cy: 0.296,
    radius: 0.257,
    color: 0x93bfff,
    fuse: 420,
    trail: 1.23,
    life: 3.66,
  },
  {
    start: beat(12.75),
    cx: 0.773,
    cy: 0.277,
    radius: 0.243,
    color: 0xffd490,
    fuse: 702,
    trail: 1.26,
    life: 3.73,
  },
  {
    start: beat(14.5),
    cx: 0.89,
    cy: 0.433,
    radius: 0.151,
    color: 0xffa68d,
    fuse: 412,
    trail: 0.85,
    life: 2.11,
  },
  {
    start: beat(15),
    cx: 0.146,
    cy: 0.405,
    radius: 0.11,
    color: 0xf4b2ff,
    fuse: 123,
    trail: 0.97,
    life: 2.07,
  },
  {
    start: beat(16),
    cx: 0.674,
    cy: 0.448,
    radius: 0.139,
    color: 0x9fe5ff,
    fuse: 66,
    trail: 0.91,
    life: 2.33,
  },
  {
    start: beat(17.5),
    cx: 0.265,
    cy: 0.223,
    radius: 0.152,
    color: 0xffb6a2,
    fuse: 901,
    trail: 1.13,
    life: 2.46,
  },
  {
    start: beat(18.5),
    cx: 0.823,
    cy: 0.204,
    radius: 0.109,
    color: 0xe2cbff,
    fuse: 734,
    trail: 1,
    life: 1.86,
  },
]
const { sin, cos, exp, sqrt, min, max } = Math

// Each trail is sampled from a ballistically launched spark. A sphere of
// initial directions, air drag and gravity give the willow its falling ends.
function trails(fuse: number) {
  const random = rng(fuse)
  return Array.from({ length: 119 }, (_, i) => {
    const a = ((i + random() * 0.8) * TAU) / 119
    const z = 2 * random() - 1
    const v = (0.69 + 0.57 * random()) * sqrt(1 - 0.82 * z * z)
    const warm = random() < 0.34
    return {
      x: cos(a) * v,
      y: sin(a) * v,
      z,
      warm,
      rate: 2.6 + random() * 2.25,
      life: 0.64 + 0.55 * random(),
      jitter: random() * TAU,
      thick: 0.5 + random() * 0.69,
    }
  })
}
const preset = shells.map((s) => ({ s, paths: trails(s.fuse) }))
export function display(s: Sparks, t: number) {
  for (const { s: shell, paths } of preset) {
    const dt = t - shell.start
    const close = shell.start < cuts.emerge
    const life = shell.life,
      f = dt / life
    if (f > 1.2 || dt < -(close ? 0.05 : 0.69)) continue
    const unit = min(s.height, s.width * 1.04)
    const radius = unit * shell.radius
    const phone = s.width / s.height < 0.95
    const drift = (close ? 0 : 1) * (1 - ease(cuts.wide - 0.6, cuts.wide + 0.7, t))
    const x = s.width * (shell.cx + drift * (shell.cx - 0.5) * 0.129)
    const y = s.height * shell.cy + drift * s.height * 0.038
    if (dt < 0) {
      if (!close) {
        const launch = sat(-dt / 0.69)
        const opacity = ease(1, 0.63, launch)
        for (let i = 0; i < 33; i++) {
          const a = launch + i * 0.006
          s.add(
            x + radius * 0.13 * sin(4 * a),
            y + radius * 1.79 * a ** 1.69,
            3.6,
            shell.color,
            0.58 * opacity * (1 - i / 33),
          )
        }
        s.star(
          x + radius * 0.13 * sin(4 * launch),
          y + radius * 1.79 * launch ** 1.69,
          10,
          shell.color,
          0.6 * opacity,
        )
      }
      continue
    }
    const flash = exp(-dt * 10.2)
    const rise = sat(dt / 0.06)
    s.halo(x, y, radius * (0.8 + rise * 1.62), shell.color, flash * 0.29 + 0.07 * (1 - sat(f)) ** 2)
    s.star(x, y, radius * 0.83, shell.color, flash * 2.1)
    const n = Math.floor((close ? 98 : 119) * Math.min(1, s.budget + 0.27))
    const samples = Math.floor((close ? 32 : 40) * shell.trail * (s.gl ? 1 : 0.46))
    for (let i = 0; i < n; i++) {
      const p = paths[(i * 47) % 119]
      const tail = 1 - ease(0.45 * p.life, p.life, f)
      if (tail < 0.004) continue
      const col = p.warm ? 0xffebcc : shell.color
      const streak = min(0.32 * shell.trail, f)
      const width = p.thick * (phone ? 0.84 : 1) * (close ? 1.42 : 1.28) * Math.max(0.92, unit / 747)
      const glimmer = 0.7 + 0.3 * sin(29 * dt + p.jitter * 5)
      for (let j = 0; j < samples; j++) {
        const frac = j / samples
        const age = f - streak * frac
        const move = (1 - exp(-age * p.rate)) * radius
        const depth = 1 / (1 - (p.z * move) / (radius * (close ? 4 : 5)))
        const scatter = (0.8 + frac * 2.28) * sin(j * 218.8 + p.jitter) * age * shell.trail
        const sx = x + move * p.x * depth + scatter
        const sy =
          y +
          move * p.y * depth +
          age * age * radius * (close ? 0.37 : 0.95) * shell.trail +
          scatter * sin(j * 6.1)
        const salt = 0.54 + 0.46 * sin(j * 186 + p.jitter + age * 85)
        const size = width * (j === 0 ? 6.7 : 3.4 + 1.35 * salt)
        const power = tail * (1 - frac * 0.86) * (j === 0 ? 1.21 * glimmer : 0.37 + 0.73 * salt)
        s.add(sx, sy, size * depth, col, power)
        if (j === 0 && i % 9 === 0) s.add(sx, sy, size * 3.2, 0xfff6ec, power * 0.52, 1)
      }
    }
  }
}

// Branched ice crystals and a little gold star, built from particles. Each
// spark spirals in from a different depth and escapes at a different speed.
const motifs = (() => {
  const rnd = rng(282)
  const list: { x: number; y: number; angle: number; size: number; id: number; lag: number }[] = []
  const stroke = (x: number, y: number, u: number, v: number, id: number) => {
    const n = Math.ceil(Math.hypot(x - u, y - v) * 156)
    for (let j = 0; j < n; j++) {
      const a = j / n
      list.push({
        x: blend(x, u, a) + (rnd() - 0.5) * 0.042,
        y: blend(y, v, a) + (rnd() - 0.5) * 0.042,
        angle: rnd() * TAU,
        size: rnd() ** 6,
        id,
        lag: rnd(),
      })
    }
  }
  const tip = (i: number) => {
    const a = (i * Math.PI) / 5 - TAU * 0.25,
      r = i % 2 ? 0.465 : 1
    return { x: cos(a) * r, y: sin(a) * r }
  }
  for (let j = 0; j < 6; j++) {
    const a = (j / 6 - 0.25) * TAU
    stroke(0, 0, cos(a), sin(a), 0)
    for (const k of [0.45, 0.71])
      for (const dir of [-1, 1]) {
        const b = a + dir * 0.93
        stroke(k * cos(a), k * sin(a), k * cos(a) + 0.235 * cos(b), k * sin(a) + 0.235 * sin(b), 0)
      }
  }
  for (let i = 0; i < 10; i++) {
    const a = tip(i),
      b = tip(i + 1)
    stroke(a.x, a.y, b.x, b.y, 1)
  }
  return list
})()
export type Wish = { id: 0 | 1; age: number; x?: number; y?: number }
export function drawMotifs(s: Sparks, t: number, wish?: Wish) {
  const short = min(s.height, s.width)
  for (let id = 0; id < 2; id++) {
    if (wish && wish.id !== id) continue
    const start = id ? cuts.star : cuts.frost
    const age = wish?.age ?? t - start,
      life = id ? 2.86 : 2.48
    if (age < -0.3 || age > life + 0.16) continue
    const enter = ease(-0.15, 0.54, age),
      exit = ease(life - 0.57, life + 0.14, age)
    const inward = id && !wish ? ease(1.73, 2.7, age) : 0
    const rim = short * 0.176
    const x =
      wish?.x !== undefined
        ? min(s.width - rim, max(rim, s.width * wish.x))
        : s.width * blend(id ? 0.666 : 0.324, 0.5, inward)
    const y =
      wish?.y !== undefined
        ? min(s.height - rim - 42, max(rim + 44, s.height * wish.y))
        : s.height * blend(id ? 0.304 : s.width / s.height < 0.9 ? 0.54 : 0.488, 0.385, inward)
    const radius = short * (id ? 0.153 : 0.131) * (0.24 + enter * 0.76) * (1 - 0.82 * exit)
    const tint = id ? 0xffd07a : 0x91caff
    const twirl = (id ? -0.36 : 0.37) * (1 - enter + exit) + age * (id ? 0.061 : -0.138)
    const alpha = ease(-0.26, 0.24, age) * (1 - exit)
    const a = cos(twirl),
      b = sin(twirl)
    if (!wish) s.halo(x, y, radius * 4, tint, 0.12 * alpha)
    s.star(x, y, radius * 1.22, tint, alpha * (id ? 0.6 : 1))
    for (let k = 0; k < motifs.length; k += s.gl ? 1 : 3) {
      const p = motifs[k]
      if (p.id !== id) continue
      const scatter = p.lag ** 2 * ((1 - enter) ** 2 + exit * 2)
      const dx = p.x * a - p.y * b + cos(p.angle) * scatter * 1.4
      const dy = p.y * a + p.x * b + sin(p.angle) * scatter * 1.4
      const r = radius * (0.88 + ease(0.13, 0.65, age) * 0.12)
      const sx = x + r * dx,
        sy = y + r * dy
      const sparkle = 0.56 + 0.44 * sin(9 * t + p.angle)
      s.add(
        sx,
        sy,
        (2.6 + sparkle * 2.5 + p.size * 11) * max(0.57, short / 820),
        tint,
        alpha * (0.36 + sparkle * 0.82),
      )
      if (p.size > 0.904) s.add(sx, sy, min(39, short * 0.051), 0xfff7da, alpha * sparkle ** 3, 1)
    }
  }
}
