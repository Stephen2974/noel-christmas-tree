import { project, type Layout, type Tree, type Pendant, type Point, type Spark } from './model.ts'
import { branches, images, motif } from './atlas.ts'
import type { TreeRenderer } from './webgl.ts'

type Position = ReturnType<typeof project>
type Paint = { depth: number; paint: () => void }

function bitmap(size: number) {
  const el = document.createElement('canvas')
  el.width = el.height = size
  return el.getContext('2d')!
}
function bulb() {
  const ctx = bitmap(124)
  const g = ctx.createRadialGradient(62, 62, 0, 62, 62, 62)
  for (const [pos, c] of [
    [0, '#ffffec'],
    [0.08, '#ffffd9'],
    [0.14, '#ffc55be3'],
    [0.28, '#ff982666'],
    [0.57, '#ff840526'],
    [1, '#f77c0000'],
  ] as const)
    g.addColorStop(pos, c)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 124, 124)
  return ctx.canvas
}

/** Software path for browsers where accelerated graphics are unavailable.
 * Reuse the 3D model, cache the depth-sorted branches until the next drag. */
export function fallback(canvas: HTMLCanvasElement, tree: Tree): TreeRenderer {
  const ctx = canvas.getContext('2d')!
  const scene = bitmap(1)
  const shine = bulb()
  let l: Layout,
    lastAngle = Infinity,
    ratio = 1,
    u = 1
  let lights: { spark: Spark; pt: Position }[] = [],
    halos: { p: Pendant; pt: Position }[] = []
  function glow(x: number, y: number, d: number, alpha: number) {
    ctx.globalAlpha = Math.min(1, Math.max(0, alpha))
    ctx.drawImage(shine, x - d / 2, y - d / 2, d, d)
  }
  const boughs = branches.map(([x, y, w, h]) => {
    const c = bitmap(266)
    const source = images.bough
    c.drawImage(
      source,
      x * source.width,
      y * source.height,
      w * source.width,
      h * source.height,
      0,
      0,
      266,
      266,
    )
    c.globalCompositeOperation = 'source-atop'
    const grad = c.createLinearGradient(0, 0, 266, 0)
    grad.addColorStop(0, '#010d20da')
    grad.addColorStop(0.52, '#031d32a6')
    grad.addColorStop(1, '#00254047')
    c.fillStyle = grad
    c.fillRect(0, 0, 266, 266)
    return c.canvas
  })
  const globe = [
    ['#ff9065', '#ce1326', '#59091c'],
    ['#ffffcf', '#ffc05b', '#894108'],
    ['#fff', '#ffe5c1', '#a79378'],
  ].map(([light, color, shadow]) => {
    const c = bitmap(64)
    const grad = c.createRadialGradient(22, 18, 1, 31, 30, 31)
    grad.addColorStop(0, '#fff6d5')
    grad.addColorStop(0.18, light)
    grad.addColorStop(0.47, color)
    grad.addColorStop(0.85, shadow)
    grad.addColorStop(1, color)
    c.fillStyle = grad
    c.beginPath()
    c.arc(32, 32, 31, 0, Math.PI * 2)
    c.fill()
    return c.canvas
  })
  function fill(angle: number) {
    const paint: Paint[] = []
    const at = (p: Point) => project(p, angle, l)
    scene.clearRect(0, 0, l.width, l.height)
    scene.fillStyle = '#031b1e'
    scene.beginPath()
    scene.moveTo(l.center, l.floor - 896 * u)
    scene.lineTo(l.center + 271 * u, l.floor - 90 * u)
    scene.lineTo(l.center - 271 * u, l.floor - 90 * u)
    scene.fill()
    for (const b of tree.boughs) {
      const a = at(b.root),
        end = at(b.tip)
      if (end.face < -0.6 && end.depth < -42) continue
      const dx = end.x - a.x,
        dy = end.y - a.y
      const height = b.width * u * (0.73 + Math.abs(Math.cos(b.roll)) * 0.39)
      const len = Math.max(Math.hypot(dx, dy), height * 0.76)
      paint.push({
        depth: end.depth * 0.81 + a.depth * 0.19,
        paint() {
          scene.save()
          scene.translate(a.x, a.y)
          scene.rotate(Math.atan2(dy, dx))
          scene.drawImage(boughs[b.sprite], 0, -height / 2, len, height)
          scene.restore()
        },
      })
    }
    for (const line of tree.strings) {
      for (let i = 2; i < line.length; i += 2) {
        const a = at(line[i - 2]),
          b = at(line[i])
        if (a.face < 0) continue
        paint.push({
          depth: a.depth,
          paint() {
            scene.lineWidth = Math.max(0.55, u * 1.3)
            scene.strokeStyle = '#e8ab59cc'
            scene.beginPath()
            scene.moveTo(a.x, a.y)
            scene.lineTo(b.x, b.y)
            scene.stroke()
          },
        })
      }
    }
    halos = []
    for (const obj of tree.pendants) {
      const pt = project(obj, obj.grounded ? 0 : angle, l)
      if (pt.face < -0.12 && obj.shape !== 'topper') continue
      const size = obj.size * u
      if (obj.gift !== undefined || obj.shape === 'topper') halos.push({ p: obj, pt })
      paint.push({
        depth: pt.depth,
        paint() {
          if (obj.shape === 'globe') {
            scene.drawImage(globe[obj.variant], pt.x - size * 0.5, pt.y - size * 0.5, size, size)
          } else {
            const {
              image,
              w,
              h,
              rect: [sx, sy, sw, sh],
            } = motif(obj)
            scene.save()
            scene.translate(pt.x, pt.y)
            scene.rotate(-obj.spin)
            if (!obj.grounded && obj.shape !== 'topper') scene.scale(0.73 + 0.27 * Math.abs(pt.face), 1)
            scene.drawImage(
              image,
              sx * image.width,
              sy * image.height,
              sw * image.width,
              sh * image.height,
              (-w * u) / 2,
              (-h * u) / 2,
              w * u,
              h * u,
            )
            scene.restore()
          }
        },
      })
    }
    paint.sort((a, b) => a.depth - b.depth)
    for (const q of paint) q.paint()
    lights = tree.sparks.map((spark) => ({ spark, pt: at(spark) })).filter(({ pt }) => pt.face > -0.1)
  }
  return {
    resize(rect: Layout) {
      l = rect
      u = l.unit
      lastAngle = Infinity
      ratio = Math.min(1.65, window.devicePixelRatio || 1)
      canvas.width = scene.canvas.width = l.width * ratio
      canvas.height = scene.canvas.height = l.height * ratio
      scene.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    },
    draw({ angle, seconds, energy, focus, burst }) {
      if (Math.abs(lastAngle - angle) > 0.0007) {
        fill(angle)
        lastAngle = angle
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, l.width, l.height)
      ctx.drawImage(scene.canvas, 0, 0, l.width, l.height)
      ctx.globalCompositeOperation = 'lighter'
      for (const { spark: s, pt } of lights) {
        // Several bulbs project to the same pixel at the edges of a garland.
        const facing = s.type === 'dust' ? 1 : 0.32 + 0.68 * Math.min(1, Math.max(0, pt.face * 1.5))
        const power =
          (0.76 + 0.22 * Math.sin(seconds * 1.7 + s.phase * 6) + energy * 0.2 + burst * 0.29) * facing
        const size = s.size * u
        if (s.type === 'bead') {
          ctx.fillStyle = '#ffcb71'
          ctx.globalAlpha = 0.89 * facing
          ctx.fillRect(pt.x - size / 2, pt.y - size / 2, size, size)
        } else {
          glow(
            pt.x,
            pt.y,
            size * (s.type === 'shine' ? 12 : 7.8),
            power * (s.type === 'dust' ? 0.66 : 0.93),
          )
        }
      }
      for (const { p, pt } of halos) {
        const gold = p.shape === 'topper'
        const strength =
          (gold ? 0.41 : p.shape === 'parcel' ? 0.12 : 0.38) + 0.08 * Math.sin(seconds * 2 + p.y)
        glow(pt.x, pt.y, p.size * u * 2.6, strength + (focus === (p.gift ?? 12) ? 0.42 : 0))
      }
    },
  }
}
