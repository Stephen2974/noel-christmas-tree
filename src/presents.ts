import { button, icon } from './icons.ts'
import { keepsakes, key, restore, type Keepsake } from './keepsakes.ts'
import { STAR } from './scene/pick.ts'
import { asset } from './files.ts'
import type { setupPlayer } from './player.ts'
import { parcel } from './unpack.ts'
import './presents.css'

const closeButton = '<button class="dismiss" aria-label="关闭">' + icon('close') + '</button>'
const goldenDust = Array.from({ length: 21 }, (_, i) => {
  const a = (2 * Math.PI * i) / 21
  const r = 66 + ((i * 43) % 63)
  return (
    '<i style="--x:' + Math.cos(a) * r + 'px;--y:' + Math.sin(a) * r + 'px;--d:' + i * 0.014 + 's"></i>'
  )
}).join('')

async function souvenir(card: NonNullable<Keepsake['card']>) {
  const print = document.createElement('canvas')
  print.width = 1320
  print.height = 1480
  const ctx = print.getContext('2d')!
  const illustration = new Image()
  illustration.src = asset('/postcards/' + card.picture + '.webp')
  await Promise.all([illustration.decode(), document.fonts.ready])
  ctx.fillStyle = '#fff5dd'
  ctx.fillRect(0, 0, 1320, 1480)
  ctx.strokeStyle = '#c79358'
  ctx.lineWidth = 2
  ctx.strokeRect(31, 31, 1258, 1418)
  ctx.drawImage(illustration, 60, 60, 1200, 795)
  ctx.fillStyle = '#8d2a2d'
  ctx.font = '84px "Great Vibes", cursive'
  ctx.fillText('To You', 102, 1002)
  ctx.fillStyle = '#553525'
  ctx.font = '45px "STKaiti","Kaiti","Songti SC","SimSun",serif'
  card.message.forEach((line, i) => ctx.fillText(line, 103, 1111 + i * 78, 1120))
  ctx.textAlign = 'right'
  ctx.fillStyle = '#8d2a2d'
  ctx.font = '66px "Great Vibes", cursive'
  ctx.fillText('Merry Christmas', 1205, 1382)
  ctx.save()
  ctx.translate(1112, 955)
  ctx.rotate(0.174)
  ctx.textAlign = 'center'
  ctx.strokeStyle = ctx.fillStyle = '#a13c34a8'
  for (const r of [79, 86]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.font = '600 53px "Cormorant Garamond",serif'
  ctx.fillText('Noël', 0, -12)
  ctx.font = '27px Georgia,serif'
  ctx.fillText('✧', 0, 18)
  ctx.font = '26px Georgia,serif'
  ctx.fillText('25 DEC', 0, 49)
  ctx.restore()
  return new Promise<Blob>((resolve, reject) => {
    print.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Unable to create the postcard image.'))),
      'image/png',
    )
  })
}

export function setupGifts(locate: (id: number) => void, player: ReturnType<typeof setupPlayer>) {
  const modal = document.querySelector<HTMLDialogElement>('#overlay')!
  const collection = button('collection')
  let photoUrl = ''
  let stopWatching: (() => void) | undefined
  function discardPrint() {
    stopWatching?.()
    stopWatching = undefined
    if (photoUrl) URL.revokeObjectURL(photoUrl)
    photoUrl = ''
  }
  modal.addEventListener('close', discardPrint)
  let saved: string | null = null
  try {
    saved = localStorage.getItem(key)
  } catch {
    /* session-only mode */
  }
  const mine = restore(saved)
  const update = () => {
    collection.querySelector('b')!.textContent = String(mine.size)
    collection.setAttribute(
      'aria-label',
      '我的礼物，已收集 ' + mine.size + ' 件，共 ' + keepsakes.length + ' 件',
    )
  }
  update()
  const show = (markup: string, kind: string) => {
    discardPrint()
    player.close()
    modal.className = kind
    modal.innerHTML = markup
    if (!modal.open) modal.showModal()
    modal.scrollTop = 0
    const x = modal.querySelector<HTMLButtonElement>('.dismiss')!
    x.onclick = () => modal.close()
    x.focus({ preventScroll: true })
  }
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
      modal.close()
  })
  function card(id: number) {
    const item = keepsakes[id].card!
    show(
      `
      <article class="postcard">
        ${closeButton}
        <img class="land" src="${asset('/postcards/' + item.picture + '.webp')}" alt="${item.scene}">
        <div class="letter">
          <h2 id="dialog-title" lang="en">To You</h2>
          <span class="postmark" aria-hidden="true">Noël <b>✧</b><small>25 DEC</small></span>
          <p>${item.message.join('<br>')}</p>
          <span class="signed">Merry Christmas</span>
        </div>
      </article>
      <div class="post-actions">
        <button id="back-to-present">${icon('gift')}查看礼物</button>
        <a id="save" download="Noel-${item.scene}.png" aria-disabled="true">${icon('save')}保存明信片</a>
      </div>
    `,
      'paper-wrap',
    )
    button('back-to-present').onclick = () => reveal(id)
    const save = modal.querySelector<HTMLAnchorElement>('#save')!
    const prepare = async () => {
      try {
        const photo = await souvenir(item)
        if (!save.isConnected || !modal.open) return
        photoUrl = URL.createObjectURL(photo)
        save.href = photoUrl
        save.removeAttribute('aria-disabled')
        save.onclick = () => {
          // Some in-app browsers suppress automatic downloads. Make the exact
          // printable image available for touch-and-hold as well.
          if (!modal.querySelector('.preview-image')) {
            const image = new Image()
            image.className = 'preview-image'
            // The original illustration and text stay accessible to screen readers.
            image.alt = ''
            image.src = photoUrl
            const panel = modal.querySelector<HTMLElement>('.postcard')!
            panel.insertBefore(image, panel.children[1])
            panel.classList.add('print-ready')
            save.insertAdjacentHTML(
              'afterend',
              '<span class="save-note">也可以长按或右键保存上方图片</span>',
            )
          }
        }
      } catch {
        save.removeAttribute('aria-disabled')
        save.href = '#'
        save.textContent = '轻点重试'
        save.onclick = (e) => {
          e.preventDefault()
          save.setAttribute('aria-disabled', 'true')
          save.removeAttribute('href')
          save.innerHTML = icon('save') + '保存明信片'
          void prepare()
        }
      }
    }
    void prepare()
  }

  function reveal(id: number) {
    if (id === STAR) {
      show(
        `<div class="wish">
        ${closeButton}
        <div class="wish-star">✦</div>
        <h2 id="dialog-title">给摘到星星的你</h2>
        <p>你抬头找星星的那一刻，<br>我正好在看你。</p>
        <p>如果今晚只能许一个愿，<br>我希望明年这时，<br>还能牵着你的手等初雪。</p>
        <span class="signed">With love</span>
        <button class="primary" id="received">${icon('heart')}收下心愿</button>
      </div>`,
        'framed',
      )
      button('received').onclick = () => modal.close()
      return
    }
    const gift = keepsakes[id]
    const first = !mine.has(id)
    const interactive = id === 1 || id === 10
    const flurry =
      id === 1
        ? Array.from(
            { length: 42 },
            (_, i) =>
              '<i style="left:' +
              ((i * 29) % 100) +
              '%;--t:' +
              (1.1 + (i % 11) * 0.087) +
              's;--wait:' +
              (i % 12) * 0.07 +
              's"></i>',
          ).join('')
        : ''
    mine.add(id)
    try {
      localStorage.setItem(key, JSON.stringify([...mine]))
    } catch {
      /* keep it in memory */
    }
    update()
    show(
      `
      <article class="reveal ${first ? 'first' : ''}">
        ${closeButton}
        <${interactive ? 'button' : 'div'} class="object"${interactive ? ' id="touch-object" aria-label="' + (id === 1 ? '摇一摇水晶球' : '播放圆舞曲') + '"' : ''}>
          ${first ? parcel : ''}
          <span class="dust" aria-hidden="true">${goldenDust}</span>
          <span class="keepsake">
            <img src="${asset('/keepsakes/' + id + '.webp')}" alt="${gift.name}" draggable="false">
            ${id === 1 ? '<span class="inside-globe" aria-hidden="true">' + flurry + '</span>' : ''}
            ${id === 10 ? '<span class="waltz-indicator"></span>' : ''}
          </span>
        </${interactive ? 'button' : 'div'}>
        <span class="ribbon" lang="en">For You</span>
        <h2 id="dialog-title">${gift.name}</h2>
        <p>${gift.line.replace('\n', '<br>')}</p>
        <button class="primary" id="received">
          ${gift.card ? icon('mail') + '打开明信片' : icon('heart') + (first ? '收下礼物' : '回到圣诞树')}
        </button>
        ${first && mine.size === keepsakes.length ? '<span class="all-found">礼物已集齐，再去摘一颗树顶的星星吧</span>' : ''}
      </article>
    `,
      'framed',
    )
    button('received').onclick = () => (gift.card ? card(id) : modal.close())
    if (id === 1) {
      const globe = button('touch-object')
      globe.onclick = () => {
        globe.classList.remove('flurry')
        void globe.offsetWidth
        globe.classList.add('flurry')
      }
    }
    if (id === 10) {
      const toy = button('touch-object')
      toy.onclick = player.waltz
      stopWatching = player.watchWaltz((on) => {
        toy.setAttribute('aria-label', on ? '暂停圆舞曲' : '播放圆舞曲')
        toy.querySelector('.waltz-indicator')!.innerHTML = icon(on ? 'pause' : 'play')
      })
    }
  }
  collection.onclick = () => {
    show(
      `
      <section class="album">
        ${closeButton}
        <h2 id="dialog-title">${icon('gift')}我的礼物</h2>
        <p>已收集 ${mine.size} / ${keepsakes.length}</p>
        <div class="album-grid">
          ${keepsakes
            .map(
              (
                g,
                id,
              ) => `<button class="slot ${mine.has(id) ? 'found' : 'missing'}" data-id="${id}" aria-label="${mine.has(id) ? '查看' + g.name : '定位第 ' + (id + 1) + ' 件礼物'}">
            ${mine.has(id) ? `<img src="${asset('/keepsakes/' + id + '.webp')}" alt="">${g.card ? icon('mail') : ''}` : `<span class="sealed" aria-hidden="true">${icon('gift')}</span>`}
            <span>${mine.has(id) ? g.name : '待发现'}</span>
          </button>`,
            )
            .join('')}
        </div>
        <p class="tip">${mine.size === keepsakes.length ? '全部收齐啦！别忘了树顶还有一颗星星。' : '轻点「待发现」，转到礼物所在的那一面'}</p>
      </section>
    `,
      'framed album-wrap',
    )
    modal.querySelectorAll<HTMLButtonElement>('.slot').forEach((el) => {
      el.onclick = () => {
        const id = Number(el.dataset.id)
        if (mine.has(id)) reveal(id)
        else {
          modal.close()
          locate(id)
        }
      }
    })
  }
  return { reveal }
}
