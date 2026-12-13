import { Sparks } from './light.ts'
import { Lens, insideTree, diskMix, arrival, ease, cuts, sat } from './timing.ts'
import { midnight, fourWishes, ribbon } from './comet.ts'
import { drawStardust } from './stardust.ts'
import { display, drawMotifs, type Wish } from './fireworks.ts'

export type Phase = 'waiting' | 'playing' | 'free' | 'tree'

export class Sequence {
  readonly lens = new Lens()
  readonly points: Sparks
  constructor(canvas: HTMLCanvasElement, software = false) {
    this.points = new Sparks(canvas, software)
  }
  resize(w: number, h: number) {
    this.points.resize(w, h)
  }
  draw(t: number, clock: number, phase: Phase, drag: number, light: number, tap?: Wish) {
    const idle = phase === 'waiting',
      free = phase === 'free'
    const l = this.lens,
      s = this.points
    const snap = free ? 1 - ease(15.56, 16.19, t) : ease(21.87, 22.97, t)
    l.set(s.width, s.height, t, snap)
    s.begin()
    midnight(s, l, t, clock, idle, free)
    if (!idle) {
      drawStardust(s, l, t, clock, drag, light, free)
      if (!free) fourWishes(s, l, t)
      ribbon(s, l, t, clock, free)
      if (!free) {
        if (t > 6 && t < 18) display(s, t)
        if (t > cuts.frost - 0.3 && t < cuts.end) drawMotifs(s, t)
      } else if (tap) drawMotifs(s, clock, tap)
    }
    s.present()
    const flight = insideTree(t),
      m = diskMix(t)
    const zoom = sat((18.1 - l.distance) / 11.4)
    const level = l.aspect <= 0.9 ? 0.761 : 0.791
    const base = l.face(0, 0, 0) ? l.y / s.height : 1.25
    const lift = idle ? 0 : Math.max(-0.283, Math.min(0.43, base - 0.079 - level))
    const shift = l.sy * -0.035 + zoom * 0.041
    // Keep the aurora beyond the top edge at the steepest camera pitch.
    // Scaling about the shoreline leaves the water and the herd in place.
    const framing = 1.035 + zoom * 0.29 + Math.abs(shift) * 1.4
    const coverage = 1 + (lift + 0.03 + Math.abs(l.sr) * l.aspect * 0.26) / level
    const scale = Math.max(framing, coverage)
    return {
      scene: 1 - flight * 0.988 - m * 0.32,
      shift,
      scale,
      lift,
      zoom,
      roll: l.sr,
      herd: (1 - ease(0.22, 0.63, zoom)) * (1 - flight),
      alpha: free ? 1 : 1 - arrival(t),
    }
  }
}
