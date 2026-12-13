import { icon, notify } from './icons.ts'
import { asset } from './files.ts'
import './player.css'

const tracks = [
  { name: 'Starlight', file: 'starlight', seconds: 56 },
  { name: 'Silent Night', file: 'silent-night', seconds: 73 },
  { name: 'O Christmas Tree', file: 'o-christmas-tree', seconds: 87 },
  { name: 'We Wish You a Merry Christmas', file: 'we-wish-you', seconds: 72 },
  { name: 'Jingle Bells', file: 'jingle-bells', seconds: 85 },
  { name: 'Noël Waltz', file: 'noel-waltz', seconds: 88 },
]
const duration = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0')
const bars = '<span class="bars" aria-hidden="true">' + '<i></i>'.repeat(5) + '</span>'

export function setupPlayer() {
  const host = document.querySelector<HTMLElement>('#jukebox')!
  host.innerHTML = `
  <div id="playlist" class="playlist glass" hidden>
    <div class="playlist-top">
      <span>${icon('list')}圣诞歌单</span>
      <button type="button" class="fold" aria-label="收起歌单">${icon('close')}</button>
    </div>
    <div class="tracks">
      ${tracks
        .map(
          (track, i) => `<button class="song" data-song="${i}">
        <span class="song-mark">${icon('play')}${bars}</span>
        <span class="song-text" lang="en">${track.name}</span>
        <span class="length">${duration(track.seconds)}</span>
      </button>`,
        )
        .join('')}
    </div>
    <div class="seek-line">
      <span class="past">0:00</span>
      <input class="range seek" type="range" min="0" max="1000" value="0" aria-label="播放进度">
      <span class="total">${duration(tracks[0].seconds)}</span>
    </div>
    <div class="volume-line">
      <button class="mute" aria-label="静音">${icon('volume')}</button>
      <input class="range level" aria-label="音量" type="range" min="0" max="100" value="72">
    </div>
  </div>
  <div class="deck glass">
    <button class="opener" aria-expanded="false" aria-controls="playlist" aria-label="展开 Jukebox 歌单">
      <span class="disc" aria-hidden="true">
        <span class="vinyl"><span class="label"><b>✦</b></span></span>
        <svg class="arm" viewBox="0 0 70 70" aria-hidden="true">
          <path d="M61 9l2 21q.15 2-2 4L49 46" stroke="#351f13" fill="none" stroke-width="5"/>
          <path d="M61 9l2 21q.15 2-2 4L49 46" stroke="#f6d5a0" fill="none" stroke-width="2.4"/>
          <circle cx="61" cy="9" r="4.7" fill="#b28547" stroke="#f7d495"/>
          <circle cx="61" cy="9" r="2" fill="#76562d"/>
          <path d="M44 47l7-8 5 4-7 8Z" fill="#eac484" stroke="#75562e"/>
        </svg>
      </span>
      <span class="meta">
        <span class="player-label">Jukebox ${icon('up')}${bars}<span class="quiet-indicator" aria-hidden="true">${icon('mute')}</span></span>
        <span class="title-window"><span class="song-title" lang="en">${tracks[0].name}</span></span>
      </span>
    </button>
    <div class="controls">
      <button class="skip prev" aria-label="上一首">${icon('next')}</button>
      <button class="toggle" aria-label="播放">${icon('play')}</button>
      <button class="skip next" aria-label="下一首">${icon('next')}</button>
    </div>
  </div>`
  const el = <T extends HTMLElement = HTMLButtonElement>(selector: string) =>
    host.querySelector<T>(selector)!
  const opener = el('.opener'),
    playlist = el<HTMLDivElement>('.playlist'),
    toggle = el('.toggle')
  const rows = Array.from(host.querySelectorAll<HTMLButtonElement>('.song'))
  const title = el<HTMLElement>('.song-title'),
    slider = el<HTMLInputElement>('.seek')
  const volume = el<HTMLInputElement>('.level'),
    mute = el('.mute')
  const audio = new Audio()
  audio.preload = 'metadata'
  audio.volume = 0.72
  let current = 0
  let intent = 0
  let context: AudioContext | undefined
  let analyser: AnalyserNode | undefined
  let gain: GainNode | undefined
  let energy = 0
  const wave = new Uint8Array(256)
  const state = () => {
    const on = !audio.paused
    host.classList.toggle('playing', on)
    toggle.setAttribute('aria-label', on ? '暂停' : '播放')
    toggle.innerHTML = icon(on ? 'pause' : 'play')
    rows.forEach((row, i) => {
      row.classList.toggle('selected', current === i)
      row.setAttribute('aria-pressed', String(current === i && on))
      row.setAttribute('aria-label', (current === i && on ? '暂停 ' : '播放 ') + tracks[i].name)
    })
    title.textContent = tracks[current].name
    title.title = tracks[current].name
    title.classList.toggle('long', tracks[current].name.length > 14)
    el('.total').textContent = duration(tracks[current].seconds)
  }
  const paint = (input: HTMLInputElement) =>
    input.style.setProperty('--fill', (Number(input.value) / Number(input.max)) * 100 + '%')
  const time = () => {
    const length = audio.duration || tracks[current].seconds
    const t = audio.currentTime
    slider.value = String(Math.round((t / length) * 1000))
    el('.past').textContent = duration(t)
    slider.setAttribute('aria-valuetext', duration(t) + ' / ' + duration(length))
    paint(slider)
  }
  const changeVolume = () => {
    const level = audio.muted ? 0 : Number(volume.value) / 100
    host.classList.toggle('quiet', level === 0)
    if (gain && context) gain.gain.setTargetAtTime(level, context.currentTime, 0.016)
    else audio.volume = level
    mute.innerHTML = icon(level === 0 ? 'mute' : 'volume')
    mute.setAttribute('aria-label', level === 0 ? '取消静音' : '静音')
    paint(volume)
    if (audio.muted) volume.style.setProperty('--fill', '0%')
  }
  const select = (index: number) => {
    current = (index + tracks.length) % tracks.length
    audio.src = asset('/music/' + tracks[current].file + '.mp3')
    time()
    state()
  }
  const play = async (index?: number) => {
    const token = ++intent
    if (index !== undefined && index !== current) select(index)
    if (!context && window.AudioContext) {
      try {
        context = new AudioContext()
        analyser = context.createAnalyser()
        analyser.fftSize = wave.length
        gain = context.createGain()
        context
          .createMediaElementSource(audio)
          .connect(analyser)
          .connect(gain)
          .connect(context.destination)
        audio.volume = 1
        changeVolume()
      } catch {
        /* HTMLAudioElement is usable without a spectrum analyser. */
      }
    }
    if (context && context.state !== 'running') void context.resume().catch(() => {})
    try {
      await audio.play()
    } catch {
      if (token !== intent) return
      if (!host.closest('[inert]')) notify('这首歌暂时无法播放，请重试或切换下一首')
      state()
      return false
    }
    state()
    return true
  }
  const playOrPause = () => {
    if (audio.paused) void play()
    else {
      intent++
      audio.pause()
    }
  }
  const expand = (open: boolean) => {
    playlist.hidden = !open
    opener.setAttribute('aria-expanded', String(open))
    opener.setAttribute('aria-label', open ? '收起 Jukebox 歌单' : '展开 Jukebox 歌单')
    host.classList.toggle('expanded', open)
  }
  opener.onclick = () => expand(!!playlist.hidden)
  el('.fold').onclick = () => {
    expand(false)
    opener.focus()
  }
  document.addEventListener('pointerdown', (e) => {
    if (!host.contains(e.target as Node)) expand(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !playlist.hidden) {
      expand(false)
      opener.focus()
    }
  })
  toggle.onclick = playOrPause
  el('.prev').onclick = () => void play(current - 1)
  el('.next').onclick = () => void play(current + 1)
  rows.forEach((row, i) => (row.onclick = () => (current === i ? playOrPause() : void play(i))))
  audio.addEventListener('ended', () => void play(current + 1))
  audio.addEventListener('pause', state)
  audio.addEventListener('play', state)
  audio.addEventListener('timeupdate', time)
  audio.addEventListener('loadedmetadata', time)
  slider.oninput = () => {
    audio.currentTime = (Number(slider.value) / 1000) * (audio.duration || tracks[current].seconds)
    time()
  }
  volume.oninput = () => {
    audio.muted = false
    changeVolume()
  }
  mute.onclick = () => {
    if (volume.value === '0') {
      volume.value = '72'
      audio.muted = false
    } else audio.muted = !audio.muted
    changeVolume()
  }
  select(0)
  changeVolume()
  return {
    close: () => expand(false),
    audio,
    starlight: () => {
      if (current !== 0 || audio.error) select(0)
      else audio.currentTime = 0
      return play()
    },
    resume: () => play(),
    toggle: playOrPause,
    mute: () => mute.click(),
    quiet: () => audio.muted || volume.value === '0',
    waltz: () => {
      const index = tracks.findIndex((t) => t.file === 'noel-waltz')
      if (current === index) playOrPause()
      else void play(index)
    },
    watchWaltz: (refresh: (playing: boolean) => void) => {
      const update = () => refresh(tracks[current].file === 'noel-waltz' && !audio.paused)
      audio.addEventListener('play', update)
      audio.addEventListener('pause', update)
      update()
      return () => {
        audio.removeEventListener('play', update)
        audio.removeEventListener('pause', update)
      }
    },
    pulse: () => {
      if (audio.paused || !analyser || audio.muted || volume.value === '0') return (energy *= 0.91)
      analyser.getByteTimeDomainData(wave)
      let total = 0
      for (const a of wave) total += (a - 128) ** 2
      const sample = Math.min(1.4, Math.sqrt(total / wave.length) * 0.085)
      return (energy += (sample - energy) * (sample > energy ? 0.42 : 0.112))
    },
  }
}
