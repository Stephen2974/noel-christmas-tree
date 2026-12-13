import { TAU } from './model.ts'

/** All speeds and exponential damping are in seconds, independent of display Hz. */
export class Spin {
  angle = 0
  auto = false
  dragging = false
  speed = 0
  destination: number | null = null
  private lastTime = 0
  private lastX = 0

  start(x: number, now: number) {
    this.lastX = x
    this.lastTime = now
    this.dragging = true
    this.destination = null
    this.speed = 0
  }
  move(x: number, now: number, width: number) {
    if (!this.dragging) return
    const turn = ((x - this.lastX) / width) * Math.PI
    this.angle += turn
    const dt = Math.max(0.012, (now - this.lastTime) / 1000)
    this.speed = 0.43 * this.speed + 0.57 * Math.min(6, Math.max(-6, turn / dt))
    this.lastTime = now
    this.lastX = x
  }
  release(now: number) {
    this.dragging = false
    if (now - this.lastTime > 100) this.speed = 0
  }
  goTo(yaw: number) {
    this.auto = false
    this.dragging = false
    this.destination = this.angle + Math.atan2(Math.sin(-yaw - this.angle), Math.cos(-yaw - this.angle))
  }
  step(dt: number, reduced: boolean) {
    if (this.dragging) return
    if (this.destination !== null) {
      this.speed = 0
      const delta = this.destination - this.angle
      if (reduced || Math.abs(delta) < 0.002) {
        this.angle = this.destination
        this.destination = null
      } else this.angle += delta * (1 - Math.exp(-6 * dt))
      return
    }
    const target = this.auto ? 0.175 : 0
    const decay = Math.exp(-4.6 * dt)
    if (reduced) this.speed = target
    this.angle = (this.angle + target * dt + ((this.speed - target) * (1 - decay)) / 4.6) % TAU
    this.speed = target + (this.speed - target) * decay
  }
}
