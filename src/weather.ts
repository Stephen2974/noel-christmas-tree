import { rng, TAU } from './scene/model.ts'

function makeFlake() {
  const pic = document.createElement('canvas')
  pic.width = pic.height = 64
  const c = pic.getContext('2d')!
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.27, '#fff9')
  g.addColorStop(0.6, '#ddebff33')
  g.addColorStop(1, '#ddebff00')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  return pic
}

export function winter(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const rand = rng(10986),
    flake = makeFlake()
  const flakes = Array.from({ length: 680 }, () => ({
    x: rand(),
    y: rand(),
    speed: rand(),
    size: rand() ** 3,
    phase: rand() * TAU,
  }))
  const stars = Array.from({ length: 74 }, () => ({
    x: rand(),
    y: rand() * 0.66,
    size: rand() ** 4 * 4 + 0.5,
    phase: rand() * TAU,
  }))
  const glints: { x: number; y: number; vx: number; vy: number; age: number; r: number }[] = []
  let w = 0,
    h = 0,
    count = 0,
    snowTime = 0
  function star(x: number, y: number, r: number) {
    c.beginPath()
    const rw = 0.18 * r
    c.moveTo(x, y - r * 1.47)
    c.quadraticCurveTo(x + rw, y - rw, x + r, y)
    c.quadraticCurveTo(x + rw, y + rw, x, y + r * 1.47)
    c.quadraticCurveTo(x - rw, y + rw, x - r, y)
    c.quadraticCurveTo(x - rw, y - rw, x, y - r * 1.47)
    c.fill()
  }
  return {
    resize(width: number, height: number) {
      w = width
      h = height
      const ratio = Math.min(1.8, window.devicePixelRatio || 1)
      canvas.width = w * ratio
      canvas.height = h * ratio
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      count = Math.min(flakes.length, Math.floor((w * h) / 3030) + 42)
    },
    shine(x: number, y: number, n: number) {
      for (let i = 0; i < n; i++) {
        const a = rand() * TAU,
          v = 32 + rand() * 162
        glints.push({ x, y, vx: Math.sin(a) * v, vy: Math.cos(a) * v - 40, age: 0, r: rand() * 4 + 1.8 })
      }
    },
    draw(dt: number, t: number, snowing: boolean, reduced: boolean) {
      c.clearRect(0, 0, w, h)
      c.fillStyle = '#f6faff'
      for (const a of stars) {
        if (Math.abs(a.x - 0.53) < 0.03 + a.y * 0.21) continue
        const x = w * a.x,
          y = h * a.y
        c.globalAlpha = 0.53 + 0.37 * Math.sin(a.phase + t * 1.4)
        if (a.size > 2.6) c.drawImage(flake, x - 2 * a.size, y - 2 * a.size, 4 * a.size, 4 * a.size)
        star(x, y, a.size)
      }
      if (snowing) {
        if (!reduced) snowTime += dt
        for (let i = 0; i < count; i++) {
          const a = flakes[i]
          const z = a.size
          const x =
            ((a.x * (w + 80) +
              0.3 * w +
              snowTime * (4 + 7 * z) +
              Math.sin(snowTime * 0.57 + a.phase) * (14 + 12 * z)) %
              (w + 80)) -
            40
          const y = ((a.y * (h + 28) + snowTime * (13 + 17 * a.speed + z * 31)) % (h + 28)) - 14
          c.globalAlpha = (0.56 + 0.36 * Math.cos(snowTime * 0.73 + a.phase)) * (z > 0.85 ? 0.8 : 1)
          const size = 0.63 + z * 1.98
          if (z > 0.78) c.drawImage(flake, x - 2.3 * size, y - 2.3 * size, 4.6 * size, 4.6 * size)
          else {
            c.beginPath()
            c.arc(x, y, size, 0, TAU)
            c.fill()
          }
        }
      }
      c.fillStyle = '#ffe294'
      for (let i = glints.length - 1; i >= 0; i--) {
        const g = glints[i]
        g.age += dt
        if (g.age >= 1) {
          glints.splice(i, 1)
          continue
        }
        g.x += g.vx * dt
        g.y += g.vy * dt
        g.vy += dt * 145
        c.globalAlpha = 1 - g.age
        star(g.x, g.y, g.r * (1 - g.age))
      }
      c.globalAlpha = 1
    },
  }
}
