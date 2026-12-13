const paths = {
  gift: '<path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9c-2-7-7-7-7-3 0 2 2 3 7 3zm0 0c2-7 7-7 7-3 0 2-2 3-7 3z"/>',
  snow: '<path d="M12 2v20m-3-18 3 3 3-3M9 20l3-3 3 3M3.34 7l17.32 10M3.6 10.6l4-1.1L6.5 5.4M17.5 18.6l-1.1-4.1 4-1.1M3.34 17 20.66 7M3.6 13.4l4 1.1-1.1 4.1M17.5 5.4l-1.1 4.1 4 1.1"/>',
  expand: '<path d="M9 4H4v5M15 4h5v5M4 15v5h5M15 20h5v-5"/>',
  shrink: '<path d="M4 9h5V4M20 9h-5V4M9 20v-5H4m11 5v-5h5"/>',
  orbit:
    '<path d="M12 3a7 9 0 0 1 0 18M12 3a7 9 0 0 0 0 18" opacity=".55"/><path d="M6 8C.5 9.5.5 13.5 5 15q4 1.3 9 1M14 16l-3-2m3 2-3 2M18 16c6-2 5-6-1-8M16 8l3-1.5M16 8l2.4 2.6"/>',
  turn: '<path d="M5.2 7.6C-1 10.1 1 14.5 6 15.8c2 .6 4.3.9 7 .7m.5 0-3.2-2.9m3.2 2.9L10.9 20M17.6 15.6c8.9-3.8 2.6-9-6.7-9H9m0 0 2.5-2.9M9 6.6l2.7 2.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  play: '<path fill="currentColor" stroke="none" d="M6.8 4.7c0-1.3 1.1-1.9 2.2-1.2l11.5 7.3c.8.5.8 1.9 0 2.4L9 20.5c-1.1.7-2.2.1-2.2-1.2z"/>',
  pause:
    '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
  next: '<path fill="currentColor" stroke="none" d="M4 5.2c0-1 1-1.6 1.8-1l9.4 6.7a1.3 1.3 0 0 1 0 2.2l-9.4 6.7C5 20.4 4 19.8 4 18.8zM18 4q2 0 2 1.5v13Q20 20 18 20q-1 0-1-1.5v-13Q17 4 18 4"/>',
  up: '<path d="m5.5 15 6.5-6.5 6.5 6.5"/>',
  list: '<path d="M3 5.5h12m-12 6h9m-9 6h5m10 0V6l3 1.5"/><ellipse cx="15.5" cy="17.5" rx="2.8" ry="2.4"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8c2.2 2 2.2 6 0 8m3-11c4 3.5 4 10.5 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  mail: '<rect x="2" y="5" width="20" height="14" rx="2.4"/><path d="m3 7 8 6q1 .8 2 0l8-6"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  sparkle: '<path d="M10 3q1 9 8 10-7 1-8 9-1-8-8-9 7-1 8-10ZM19 2v6m-3-3h6"/>',
  heart: '<path d="M12 20C-2 12 3 1 9 5q2 1 3 3 1-2 3-3c6-4 12 7-3 15Z"/>',
  replay:
    '<path d="M4 9a8.2 8.2 0 1 1 .2 6M4 3v6h6"/><path fill="currentColor" stroke="none" d="m10 8 6 4-6 4Z"/>',
  galaxy:
    '<path d="M2 14c-1-7 10-12 15-8 3.7 3 1.4 8.5-3.3 9.6M22 10c1 7-10 12-15 8-3.7-3-1.4-8.5 3.3-9.6"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><path d="M20 1v4m-2-2h4M4 19v3m-1.5-1.5h3"/>',
}
export type Icon = keyof typeof paths
export const icon = (name: Icon) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  paths[name] +
  '</svg>'
export function mountIcons() {
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon as Icon)
  })
}
export const button = (id: string) => document.getElementById(id) as HTMLButtonElement
let timer = 0
export function notify(text: string) {
  const toast = document.getElementById('toast')!
  toast.textContent = text
  toast.classList.add('visible')
  clearTimeout(timer)
  timer = window.setTimeout(() => toast.classList.remove('visible'), 2600)
}
