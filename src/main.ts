import './night.css'
import { button, icon, mountIcons, notify } from './icons.ts'
import { setupPlayer } from './player.ts'
import { growTree, layout, project } from './scene/model.ts'
import { matchesSprite, ready } from './scene/atlas.ts'
import { Spin } from './scene/motion.ts'
import { atPoint, itemOf, pickTargets, STAR } from './scene/pick.ts'
import type { TreeRenderer } from './scene/webgl.ts'
import { winter } from './weather.ts'
import { setupGifts } from './presents.ts'
import { setupFilm } from './cinema/film.ts'

mountIcons()
const host = document.querySelector<HTMLElement>('#night')!
const canvas = document.querySelector<HTMLCanvasElement>('#tree')!
const area = document.querySelector<HTMLDivElement>('#hit-area')!
const modal = document.querySelector<HTMLDialogElement>('#overlay')!
const rotate = button('rotate'),
  snow = button('snow'),
  full = button('full')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const player = setupPlayer()
const checkCanvas =
  import.meta.env.DEV && new URLSearchParams(location.search).get('renderer') === 'canvas'
const film = setupFilm(player, checkCanvas)
const weather = winter(document.querySelector<HTMLCanvasElement>('#weather')!)
const tree = growTree()
const spin = new Spin()
let renderer: TreeRenderer
let l = layout(host.clientWidth, host.clientHeight)
let reduced = reduce.matches,
  snowing = !reduced
let focus = -1,
  highlight = -1,
  highlightUntil = 0,
  burst = 0
let screen = pickTargets(tree.pendants, spin.angle, l)
let needsUpdate = true

const setAuto = (value: boolean) => {
  spin.auto = value
  rotate.setAttribute('aria-pressed', String(value))
  rotate.setAttribute('aria-label', value ? '停止旋转' : '自动旋转')
  needsUpdate = true
}
rotate.onclick = () => {
  spin.destination = null
  setAuto(!spin.auto)
}
const snowControl = () => {
  snow.setAttribute('aria-pressed', String(snowing))
  snow.setAttribute('aria-label', snowing ? '关闭飘雪' : '开启飘雪')
  needsUpdate = true
}
snowControl()
snow.onclick = () => {
  snowing = !snowing
  snowControl()
}
reduce.addEventListener('change', (e) => {
  reduced = e.matches
  snowing = !reduced
  snowControl()
})

function updateFull() {
  const active = !!document.fullscreenElement || host.classList.contains('immersive')
  full.innerHTML = icon(active ? 'shrink' : 'expand')
  full.setAttribute('aria-label', active ? '退出全屏' : '全屏')
}
document.addEventListener('fullscreenchange', updateFull)
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await host.requestFullscreen()
    else host.classList.toggle('immersive')
  } catch {
    host.classList.toggle('immersive')
  }
  updateFull()
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && host.classList.contains('immersive')) {
    host.classList.remove('immersive')
    updateFull()
  }
})

const album = setupGifts((id) => {
  const found = tree.pendants.find((p) => p.gift === id && !p.grounded)!
  setAuto(false)
  spin.goTo(found.yaw)
  highlight = id
  highlightUntil = performance.now() + 6200
  notify(found.shape === 'parcel' ? '轻点金圈里的礼盒' : '轻点金圈里的光球')
}, player)

function open(id: number, x: number, y: number) {
  highlight = focus = -1
  area.classList.remove('over')
  if (!reduced) weather.shine(x, y, id === STAR ? 72 : 32)
  if (id === STAR) burst = 1
  spin.speed = 0
  player.close()
  album.reveal(id)
  needsUpdate = true
}
const controls = tree.pendants
  .filter((p) => !p.grounded && (p.gift !== undefined || p.shape === 'topper'))
  .map((p) => {
    const id = p.gift ?? STAR
    const btn = document.createElement('button')
    btn.className = 'pick'
    btn.setAttribute(
      'aria-label',
      id === STAR ? '树顶星星' : (p.shape === 'parcel' ? '拆开礼物' : '打开光球') + ' ' + (id + 1),
    )
    btn.onfocus = () => {
      focus = id
      setAuto(false)
      spin.speed = 0
    }
    btn.onblur = () => {
      focus = -1
      needsUpdate = true
    }
    btn.onclick = () => {
      const pos = project(p, spin.angle, l)
      open(id, pos.x, pos.y)
    }
    area.appendChild(btn)
    return { btn, p }
  })
let located = -1
function markLocation(id: number) {
  if (located === id) return
  located = id
  for (const { btn, p } of controls) btn.classList.toggle('located', p.gift === id)
}
const positionControls = () => {
  for (const { btn, p } of controls) {
    const pos = project(p, spin.angle, l)
    btn.hidden = p.shape !== 'topper' && pos.face < 0.08
    if (!btn.hidden) {
      const size = Math.max(32, p.size * l.unit)
      btn.style.cssText =
        'left:' + pos.x + 'px;top:' + pos.y + 'px;width:' + size + 'px;height:' + size + 'px'
    }
  }
}
let pointer: { id: number; x: number; y: number; moved: boolean } | null = null
const targetAt = (event: PointerEvent) =>
  atPoint(event.clientX, event.clientY, l, screen, event.pointerType !== 'mouse', matchesSprite)
area.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || pointer || modal.open) return
  area.setPointerCapture(e.pointerId)
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
  spin.start(e.clientX, e.timeStamp)
  highlight = -1
  focus = -1
  needsUpdate = true
})
area.addEventListener('pointermove', (e) => {
  if (pointer && pointer.id === e.pointerId) {
    if (!pointer.moved && Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) > 5) {
      pointer.moved = true
      area.classList.remove('over')
      area.classList.add('dragging')
      setAuto(false)
    }
    if (pointer.moved) spin.move(e.clientX, e.timeStamp, Math.max(240, l.unit * 800))
  } else if (!pointer && e.pointerType === 'mouse') {
    const t = targetAt(e)
    area.classList.toggle('over', !!t)
    focus = t ? itemOf(t) : -1
    needsUpdate = true
  }
})
function release(e: PointerEvent) {
  if (!pointer || pointer.id !== e.pointerId) return
  const tapped = !pointer.moved && e.type === 'pointerup'
  pointer = null
  area.classList.remove('dragging')
  spin.release(e.timeStamp)
  if (tapped) {
    const t = targetAt(e)
    if (t) open(itemOf(t), t.x, t.y)
    else if (!reduced) weather.shine(e.clientX, e.clientY, 10)
  }
}
area.addEventListener('pointerup', release)
area.addEventListener('pointercancel', release)
area.addEventListener('lostpointercapture', release)
area.onpointerleave = () => {
  focus = -1
  area.classList.remove('over')
  needsUpdate = true
}
area.onkeydown = (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    setAuto(false)
    spin.goTo(-spin.angle + (e.key === 'ArrowLeft' ? 0.55 : -0.55))
    area.focus()
  } else if (e.target === area && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault()
    const t = screen.targets
      .filter((t) => !t.p.grounded && t.p.gift !== undefined)
      .sort((a, b) => b.face - a.face)[0]
    if (t) open(itemOf(t), t.x, t.y)
  }
}
function resize() {
  l = layout(host.clientWidth, host.clientHeight)
  host.style.setProperty('--size', l.unit * 1000 + 'px')
  host.style.setProperty('--center', l.center + 'px')
  host.style.setProperty('--floor', l.floor + 'px')
  for (const { el, p } of softShadows) {
    const pt = project(p, 0, l)
    const w = p.size * l.unit
    const h = p.variant === 3 ? 0.81 * w : w
    el.style.cssText =
      'left:' +
      pt.x +
      'px;top:' +
      (pt.y + h * 0.435) +
      'px;width:' +
      w * 1.4 +
      'px;height:' +
      w * 0.32 +
      'px'
  }
  renderer?.resize(l)
  weather.resize(l.width, l.height)
  screen = pickTargets(tree.pendants, spin.angle, l)
  positionControls()
  needsUpdate = true
}
const softShadows = tree.pendants
  .filter((p) => p.grounded)
  .map((p) => {
    const el = document.createElement('div')
    el.className = 'contact'
    canvas.before(el)
    return { el, p }
  })
new ResizeObserver(resize).observe(host)
let previous = 0,
  seconds = 0,
  oldAngle = Infinity,
  lastFocus = -1
function render(timestamp: number) {
  requestAnimationFrame(render)
  const elapsed = timestamp - previous
  if (elapsed < (modal.open ? 55 : spin.dragging ? 8 : 15) && !needsUpdate) return
  if (document.hidden) return
  if (film.covered() && !needsUpdate && oldAngle !== Infinity) {
    previous = timestamp
    return
  }
  previous = timestamp
  const dt = Math.min(elapsed / 1000, 0.08)
  if (!modal.open && !film.active()) spin.step(dt, reduced)
  markLocation(timestamp < highlightUntil && spin.destination === null ? highlight : -1)
  const light = focus !== -1 ? focus : timestamp < highlightUntil ? highlight : -1
  if (reduced && !needsUpdate && oldAngle === spin.angle && lastFocus === light) return
  needsUpdate = false
  lastFocus = light
  const energy = reduced ? 0 : player.pulse()
  if (!reduced) seconds += dt
  if (oldAngle !== spin.angle) {
    screen = pickTargets(tree.pendants, spin.angle, l)
    positionControls()
    oldAngle = spin.angle
  }
  burst = Math.max(0, burst - dt * 0.6)
  renderer.draw({ angle: spin.angle, seconds, focus: light, energy, burst })
  weather.draw(dt, seconds, snowing, reduced)
}
async function start() {
  const gl = checkCanvas
    ? null
    : canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' })
  if (gl) {
    const [module] = await Promise.all([import('./scene/webgl.ts'), ready])
    renderer = module.webgl(canvas, gl, tree)
  } else {
    const [module] = await Promise.all([import('./scene/fallback.ts'), ready])
    renderer = module.fallback(canvas, tree)
  }
  resize()
  requestAnimationFrame(render)
}
start().catch((e) => {
  console.error(e)
  notify('松枝和灯光还没有加载好，请刷新后重试')
})
