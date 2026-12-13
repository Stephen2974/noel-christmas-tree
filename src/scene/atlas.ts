import type { Pendant } from './model.ts'
import type { Target } from './pick.ts'
import { asset } from '../files.ts'

export const images = {
  bough: new Image(),
  baubles: new Image(),
  gifts: new Image(),
}
export const ready = Promise.all(
  Object.entries(images).map(([key, image]) => {
    image.src = asset('/art/' + key + '.webp')
    return image.decode()
  }),
)

// Normalized source rectangles. Texture packing is a little uneven at the
// extremities of the ribbons; crop each motif independently.
export type Rect = [number, number, number, number]
export const branches: Rect[] = [
  [0, 0, 0.499, 0.486],
  [0.5, 0, 0.5, 0.488],
  [0, 0.497, 0.499, 0.49],
  [0.5, 0.5, 0.5, 0.5],
]
export const trinkets: Rect[] = [
  [8, 3, 408, 386],
  [423, 19, 410, 364],
  [844, 2, 402, 384],
  [27, 391, 358, 416],
  [443, 389, 363, 417],
  [860, 386, 363, 421],
  [55, 809, 273, 441],
  [424, 809, 404, 428],
  [866, 809, 364, 438],
].map((bounds) => bounds.map((v) => v / 1254) as Rect)
export const parcels: Rect[] = [
  [20, 0, 476, 506],
  [540, 0, 452, 504],
  [1050, 0, 470, 507],
  [1, 541, 536, 451],
  [552, 512, 430, 511],
  [1045, 524, 474, 494],
].map(([x, y, w, h]) => [x / 1536, y / 1024, w / 1536, h / 1024])

export function motif(p: Pendant) {
  const isParcel = p.shape === 'parcel'
  const rect = isParcel ? parcels[p.variant] : trinkets[p.variant]
  const h = p.size * (isParcel && p.variant === 3 ? 0.81 : 1)
  const w = p.size * (isParcel ? (p.variant === 4 ? 0.85 : 1) : rect[2] / rect[3])
  return { rect, w, h, image: isParcel ? images.gifts : images.baubles }
}

// Alpha testing prevents tapping the empty space beside a bow from picking
// the large front parcel instead of a visible present immediately behind it.
const masks = new WeakMap<HTMLImageElement, ImageData>()
export function matchesSprite({ p, face }: Target, dx: number, dy: number) {
  if (p.shape === 'topper') return Math.hypot(dx, dy) < p.size * 0.5
  const {
    rect: [x, y, w, h],
    image,
    w: width,
    h: height,
  } = motif(p)
  const c = Math.cos(p.spin),
    s = Math.sin(p.spin)
  const u = 0.5 + (dx * c - dy * s) / (width * (p.grounded ? 1 : 0.73 + 0.27 * Math.abs(face)))
  const v = 0.5 + (dx * s + dy * c) / height
  if (u < 0 || v < 0 || u > 1 || v > 1 || !image.naturalWidth) return false
  let mask = masks.get(image)
  if (!mask) {
    const temp = document.createElement('canvas')
    const context = temp.getContext('2d')!
    temp.width = 512
    temp.height = Math.round((512 * image.naturalHeight) / image.naturalWidth)
    context.drawImage(image, 0, 0, temp.width, temp.height)
    mask = context.getImageData(0, 0, temp.width, temp.height)
    masks.set(image, mask)
  }
  const i = Math.floor((x + w * u) * mask.width)
  const j = Math.floor((y + h * v) * mask.height)
  return mask.data[(j * mask.width + i) * 4 + 3] > 50
}
