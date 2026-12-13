import { project, type Layout, type Pendant } from './model.ts'

export const STAR = 12
export function pickTargets(objects: Pendant[], angle: number, l: Layout) {
  const visible = objects
    .map((p) => ({
      ...project(p, p.grounded ? 0 : angle, l),
      p,
    }))
    .filter((q) => q.p.shape === 'topper' || q.p.grounded || q.face > 0.04)
  const targets = visible.filter((q) => q.p.gift !== undefined || q.p.shape === 'topper')
  targets.sort((a, b) => b.depth - a.depth)
  return { visible, targets }
}

type Screen = ReturnType<typeof pickTargets>
export type Target = Screen['targets'][number]

export const itemOf = (t: Target) => t.p.gift ?? STAR

export function atPoint(
  x: number,
  y: number,
  l: Layout,
  screen: Screen,
  touch: boolean,
  mask?: (t: Target, x: number, y: number) => boolean,
) {
  const distance = (t: Target) => Math.hypot(t.x - x, t.y - y)
  const hit = (t: Target) => distance(t) <= t.p.size * l.unit * 0.56
  const exact = screen.targets.find((t) =>
    mask ? mask(t, (x - t.x) / l.unit, (y - t.y) / l.unit) : hit(t),
  )
  if (exact) return exact
  let closest: Target | undefined
  let best = touch ? 24 : 11
  for (const t of screen.targets) {
    const d = distance(t)
    if (d < best) {
      best = d
      closest = t
    }
  }
  if (closest) return closest
  // Little baubles share the gift on their branch. The empty spaces between
  // branches remain available for starting a drag.
  if (!screen.visible.some((t) => t.p.gift === undefined && (hit(t) || distance(t) < (touch ? 13 : 7))))
    return
  best = Infinity
  for (const t of screen.targets) {
    if (t.p.grounded || t.p.shape === 'topper') continue
    const d = distance(t)
    if (d < best) {
      best = d
      closest = t
    }
  }
  return closest
}
