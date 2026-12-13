import { asset } from '../files.ts'
import { button, icon } from '../icons.ts'
import type { setupPlayer } from '../player.ts'
import { blend, ease, endTime, sat } from './timing.ts'
import type { Wish } from './fireworks.ts'
import { type Phase, Sequence } from './sequence.ts'
import './film.css'

export function setupFilm(player: ReturnType<typeof setupPlayer>, software: boolean) {
  const overlay = document.querySelector<HTMLElement>('#overture')!
  const world = document.querySelector<HTMLElement>('#world')!
  const bg = overlay.querySelector<HTMLElement>('.hinterland')!
  const herd = overlay.querySelector<HTMLElement>('.herd')!
  const news = overlay.querySelector<HTMLElement>('.loading-note')!
  const skip = button('skip'),
    begin = button('begin'),
    sound = button('audio-switch')
  const transport = button('play-film')
  const range = overlay.querySelector<HTMLInputElement>('#film-time')!
  const replay = button('replay'),
    galaxy = button('galaxy')
  const deer = new Image()
  deer.src = asset('/art/deer.webp')
  herd.style.setProperty('--deer', 'url("' + deer.src + '")')
  const audio = player.audio
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let film: Sequence | undefined
  let phase: Phase = 'waiting'
  let elapsed = 0,
    prev = -1,
    stalledAt = 0,
    now = 0,
    enter = 0,
    back = -1
  let lastInput = 0,
    drag = 0,
    exitAlpha = 1,
    events = 0
  let tap: (Wish & { start: number }) | undefined
  let silent = false,
    reference = 0,
    softPause = false
  let autoResume = false,
    handle = 0
  let pointer: { id: number; x: number; y: number; angle: number; moved: boolean } | null = null
  const dev = import.meta.env.DEV ? new URLSearchParams(location.search) : null
  const frameParam = dev?.get('frame')
  const still = frameParam ? Math.min(endTime - 0.01, Math.max(0, Number(frameParam) || 0)) : null

  function updateSound() {
    const quiet = player.quiet()
    const ready = phase === 'free' && audio.paused
    sound.setAttribute('aria-label', ready ? '播放音乐' : quiet ? '开启声音' : '关闭声音')
    sound.innerHTML = icon(ready ? 'play' : quiet ? 'mute' : 'volume')
    sound.title = sound.getAttribute('aria-label')!
  }
  function paused() {
    if (phase === 'free') updateSound()
    if (phase !== 'playing') return
    const pause = silent ? softPause : audio.paused
    transport.innerHTML = icon(pause ? 'play' : 'pause')
    transport.setAttribute('aria-label', pause ? '继续序幕' : '暂停序幕')
    overlay.classList.toggle('watching', pause)
    lastInput = performance.now()
  }
  sound.onclick = () => {
    if (phase === 'free' && audio.paused) {
      if (player.quiet()) player.mute()
      void player.resume()
    } else player.mute()
    updateSound()
  }
  function switchPhase(p: Phase) {
    phase = p
    overlay.className = p
    overlay.hidden = p === 'tree'
    world.inert = p !== 'tree'
    world.setAttribute('aria-hidden', String(world.inert))
    begin.disabled = p !== 'waiting'
    skip.textContent = p === 'free' ? '回到圣诞树' : p === 'waiting' ? '直接看树' : '跳过序幕'
    news.textContent = ''
    overlay.setAttribute('aria-label', p === 'free' ? '旋转星河' : '星光序幕')
    lastInput = performance.now()
    updateSound()
    if (p === 'tree') {
      exitAlpha = 0
      autoResume = false
      cancelAnimationFrame(handle)
      return
    }
    world.style.visibility = ''
    if (!film) {
      const canvas = overlay.querySelector('canvas')!
      film = new Sequence(canvas, software)
      new ResizeObserver(resize).observe(overlay)
    }
    resize()
    schedule()
  }
  function resize() {
    if (!overlay.hidden && film) {
      film.resize(overlay.clientWidth, overlay.clientHeight)
      prev = -1
      schedule()
    }
  }
  function schedule() {
    cancelAnimationFrame(handle)
    if (phase !== 'tree') handle = requestAnimationFrame(draw)
  }
  function reveal() {
    const returnFocus = phase === 'free' ? galaxy : replay
    const focusInside =
      overlay.contains(document.activeElement) && document.activeElement?.matches(':focus-visible')
    switchPhase('tree')
    if (focusInside) returnFocus.focus({ preventScroll: true })
  }
  function close() {
    if (phase === 'free' && back < 0 && !reduced.matches) {
      back = performance.now()
      pointer = null
      return
    }
    reveal()
  }
  function play() {
    if (phase === 'playing') return
    player.close()
    elapsed = 0
    drag = 0
    silent = false
    softPause = false
    autoResume = false
    stalledAt = 0
    exitAlpha = 1
    overlay.style.opacity = '1'
    switchPhase('playing')
    void player.starlight().then(checkPlayback)
    paused()
  }
  function checkPlayback(ok: boolean | undefined) {
    if (phase === 'playing' && (audio.error || ok === false)) fallback()
  }
  function fallback() {
    if (phase !== 'playing' || silent) return
    silent = true
    softPause = false
    reference = performance.now() - elapsed * 1000
    audio.pause()
    news.textContent = '音乐暂时无法加载，继续观看星光'
    paused()
  }
  const togglePlay = () => {
    autoResume = false
    if (silent) {
      softPause = !softPause
      if (!softPause) reference = performance.now() - elapsed * 1000
      paused()
    } else if (audio.paused) void player.resume().then(checkPlayback)
    else player.toggle()
  }
  transport.onclick = togglePlay
  audio.addEventListener('error', fallback)
  audio.addEventListener('pause', paused)
  audio.addEventListener('play', paused)
  range.max = String(endTime)
  range.oninput = () => {
    stalledAt = 0
    elapsed = Number(range.value)
    if (silent) reference = performance.now() - elapsed * 1000
    else audio.currentTime = elapsed
    prev = -1
  }
  skip.onclick = close
  begin.onclick = play
  replay.onclick = play
  galaxy.onclick = () => {
    player.close()
    enter = performance.now()
    back = -1
    drag = 0
    pointer = null
    events = 0
    tap = undefined
    exitAlpha = 0
    overlay.style.opacity = '0'
    switchPhase('free')
  }
  overlay.addEventListener('click', (e) => {
    // A sound button click can replace the SVG under the pointer before
    // bubbling. Only taps on the actual lake should act as a background play.
    if (phase === 'waiting' && e.target === overlay) play()
  })
  function wish(x?: number, y?: number) {
    tap = { id: events++ % 2 === 0 ? 0 : 1, x, y, start: performance.now(), age: 0 }
  }
  overlay.onpointerdown = (e) => {
    if (phase !== 'free' || (e.target as Element).closest('button') || pointer) return
    overlay.setPointerCapture(e.pointerId)
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: drag, moved: false }
    overlay.classList.add('turning')
  }
  overlay.onpointermove = (e) => {
    lastInput = performance.now()
    if (!pointer || pointer.id !== e.pointerId) return
    const delta = e.clientX - pointer.x
    drag = pointer.angle + (delta / overlay.clientWidth) * Math.PI * 1.75
    pointer.moved ||= Math.hypot(delta, e.clientY - pointer.y) > 6
  }
  overlay.onpointerup = (e) => {
    if (e.pointerId !== pointer?.id) return
    if (!pointer.moved) wish(e.clientX / overlay.clientWidth, e.clientY / overlay.clientHeight)
    pointer = null
    overlay.classList.remove('turning')
  }
  overlay.onlostpointercapture = () => {
    pointer = null
    overlay.classList.remove('turning')
  }
  document.addEventListener('keydown', (e) => {
    if (phase === 'tree') return
    if (e.key === 'Escape') {
      close()
      return
    }
    if ((e.target as Element)?.closest?.('button,input')) return
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (phase === 'waiting') play()
      else if (phase === 'playing') togglePlay()
      else wish()
    } else if (phase === 'free' && e.key.startsWith('Arrow')) {
      drag += e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.25 : 0.25
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (phase !== 'playing') return
    stalledAt = 0
    if (document.hidden) {
      autoResume = silent ? !softPause : !audio.paused
      if (autoResume) {
        if (silent) softPause = true
        else player.toggle()
      }
    } else if (autoResume) {
      if (silent) {
        softPause = false
        reference = performance.now() - elapsed * 1000
        paused()
      } else void player.resume().then(checkPlayback)
      autoResume = false
    }
  })
  function draw(ms: number) {
    if (!film || phase === 'tree') return
    handle = requestAnimationFrame(draw)
    const dt = ms - prev
    if (document.hidden || (prev >= 0 && dt < (phase === 'waiting' ? 30 : 13))) return
    const redraw = prev < 0
    prev = ms
    let t = 0,
      clock = ms * 0.001
    if (phase === 'playing') {
      if (still !== null) t = still
      else if (silent) t = softPause ? elapsed : (ms - reference) / 1000
      else {
        t = audio.currentTime
        // Only count time spent waiting for audio. A deliberate pause or
        // a seek back to zero must not trigger the silent playback clock.
        if (t !== elapsed || audio.paused) {
          stalledAt = 0
          if (news.textContent) news.textContent = ''
        } else {
          stalledAt ||= ms
          if (ms - stalledAt > 1250 && !news.textContent)
            news.textContent = t === 0 ? '正在等第一声铃响…' : '正在等音乐缓冲…'
          if (ms - stalledAt > 7800) fallback()
        }
      }
      if (t >= endTime) {
        reveal()
        return
      }
      overlay.classList.toggle(
        'watching',
        ms - lastInput < 1400 || (!silent && audio.paused) || softPause,
      )
      if (t === elapsed && !redraw) return
      clock = t
      range.style.setProperty('--fill', sat(t / endTime) * 100 + '%')
      range.value = String(t)
      if (redraw || Math.floor(t) !== Math.floor(elapsed))
        range.setAttribute('aria-valuetext', '第 ' + Math.floor(t) + ' 秒，共 24 秒')
      elapsed = t
    } else if (phase === 'free') {
      now = (ms - enter) / 1000
      const reverse = back < 0 ? 0 : (ms - back) / 1000
      if (reverse >= 1.84) {
        reveal()
        return
      }
      const mix =
        back < 0
          ? ease(0.1, 2.05, now)
          : ease(0.1, 2.05, (back - enter) / 1000) * (1 - ease(0, 1.52, reverse))
      t = blend(15.54, 17.36, reduced.matches ? 1 : mix)
      if (tap) {
        tap.age = (ms - tap.start) * 0.001 - 0.17
        if (tap.age > 3.07) tap = undefined
      }
      clock = now + 15.54
    } else if (reduced.matches) clock = 0
    const scene = film.draw(t, clock, phase, drag, phase === 'free' ? player.pulse() : 0, tap)
    exitAlpha =
      phase === 'free'
        ? back < 0
          ? ease(0, 0.61, now)
          : ease(0, 0.61, (back - enter) / 1000) * (1 - ease(0.99, 1.84, (ms - back) / 1000))
        : scene.alpha
    overlay.style.opacity = String(exitAlpha)
    bg.style.opacity = String(scene.scene)
    bg.style.transform =
      'translate3d(' +
      scene.shift * 88 +
      '%,' +
      scene.lift * 100 +
      '%,0) rotate(' +
      -scene.roll * 0.38 +
      'rad) scale(' +
      scene.scale +
      ')'
    herd.style.opacity = String(scene.herd)
    herd.style.transform =
      'translate3d(' +
      scene.shift * 197 +
      '%,' +
      scene.lift * 100 +
      '%,0) scale(' +
      (1 + scene.zoom * 0.68) +
      ')'
  }
  try {
    if (still !== null) switchPhase('playing')
    else switchPhase(reduced.matches ? 'tree' : 'waiting')
  } catch (e) {
    console.error(e)
    replay.hidden = galaxy.hidden = true
    switchPhase('tree')
  }
  return {
    active: () => phase !== 'tree',
    covered: () => phase !== 'tree' && exitAlpha >= 0.999,
  }
}
