import {
  Group,
  OrthographicCamera,
  Scene,
  Texture,
  WebGLRenderer,
  LinearMipmapLinearFilter,
} from 'three'
import { tilt, type Layout, type Tree } from './model.ts'
import { images } from './atlas.ts'
import { foliage } from './foliage.ts'
import { illumination } from './lighting.ts'
import { glass, ornaments, star, heartwood, tinsel } from './trim.ts'

export interface Frame {
  angle: number
  seconds: number
  energy: number
  focus: number
  burst: number
}
export interface TreeRenderer {
  resize: (l: Layout) => void
  draw: (frame: Frame) => void
}

export function webgl(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  tree: Tree,
): TreeRenderer {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4000)
  camera.position.z = 2400
  const scene = new Scene()
  const lean = new Group(),
    root = new Group()
  scene.add(lean)
  lean.rotation.x = tilt
  lean.add(root)
  const uniforms = {
    seconds: { value: 0 },
    energy: { value: 0 },
    focus: { value: -1 },
    burst: { value: 0 },
  }
  const makeTexture = (image: HTMLImageElement) => {
    const texture = new Texture(image)
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    texture.minFilter = LinearMipmapLinearFilter
    texture.needsUpdate = true
    return texture
  }
  const baubles = makeTexture(images.baubles),
    gifts = makeTexture(images.gifts)
  const top = star(uniforms)
  const hanging = tree.pendants.filter((p) => !p.grounded)
  root.add(
    foliage(tree.boughs, makeTexture(images.bough)),
    glass(hanging, uniforms),
    ornaments(hanging, baubles, uniforms, false),
    ornaments(hanging, gifts, uniforms, true),
    tinsel(tree.strings),
    illumination(tree, uniforms, false),
  )
  lean.add(
    heartwood(),
    top,
    ornaments(
      tree.pendants.filter((p) => p.grounded),
      gifts,
      uniforms,
      true,
    ),
    illumination(tree, uniforms, true),
  )
  return {
    resize({ width, height, floor, center, unit }) {
      const pixels = Math.min(window.devicePixelRatio || 1, 2.25, Math.sqrt(4200000 / (width * height)))
      renderer.setPixelRatio(pixels)
      renderer.setSize(width, height, false)
      camera.left = -center / unit
      camera.right = (width - center) / unit
      camera.top = floor / unit
      camera.bottom = (floor - height) / unit
      camera.updateProjectionMatrix()
    },
    draw({ angle, seconds, energy, focus, burst }) {
      uniforms.seconds.value = seconds
      uniforms.energy.value = energy
      uniforms.focus.value = focus
      uniforms.burst.value = burst
      root.rotation.y = angle
      top.rotation.y = 0.24 * Math.sin(angle) + 0.085 * Math.sin(seconds * 0.6)
      top.rotation.z = 0.025 * Math.sin(seconds * 0.7)
      renderer.render(scene, camera)
    },
  }
}
