import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
  DoubleSide,
  type Texture,
} from 'three'
import { branches } from './atlas.ts'
import type { Bough } from './model.ts'

/** Build all curved, rolled fir sprays in a single indexed geometry. Each
 * primary branch and each fork occupies its own plane in 3D space. */
export function foliage(boughs: Bough[], texture: Texture) {
  const positions: number[] = [],
    colours: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const up = new Vector3(0, 1, 0)
  const segments = 5
  for (const bough of boughs) {
    const root = new Vector3().copy(bough.root)
    const axis = new Vector3().copy(bough.tip).sub(root)
    const direction = axis.clone().normalize()
    const side = new Vector3().crossVectors(direction, up).normalize()
    const width = new Vector3().crossVectors(side, direction).applyAxisAngle(direction, bough.roll)
    const offset = positions.length / 3
    const [x, y, w, h] = branches[bough.sprite]
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const center = root.clone().addScaledVector(axis, t)
      center.y -= Math.sin(t * Math.PI) * bough.curve
      const local = width.clone().applyAxisAngle(direction, Math.sin(t * Math.PI) * bough.roll * 0.32)
      for (const edge of [-1, 1]) {
        const v = center.clone().addScaledVector(local, bough.width * 0.5 * edge)
        positions.push(v.x, v.y, v.z)
        const f = bough.shade * (0.39 + 0.66 * t) * (1 + edge * 0.07)
        colours.push(f, t, bough.sprite)
        uv.push(x + t * w, 1 - (y + (1 - edge) * 0.5 * h))
      }
      if (i > 0) {
        const a = offset + (i - 1) * 2
        index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('spray', new Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { atlas: { value: texture } },
    alphaToCoverage: true,
    vertexShader: `
      attribute vec3 spray;
      varying vec3 vTint;
      varying vec2 vUv;
      varying float frost;
      void main(){
        vec3 world = (modelMatrix*vec4(position,1.)).xyz;
        float rim = smoothstep(.68, 1., abs(normalize(world.xz).x));
        float moon = .9 + .24 * normalize(world.xz).x;
        vTint = mix(vec3(.6,.91,.97), vec3(.75,.92,1.22), rim)*spray.x*moon;
        vTint += vec3(.09,.12,.21) * rim * spray.y;
        vUv=uv;
        frost=spray.z;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec3 vTint;
      varying vec2 vUv;
      varying float frost;
      void main(){
        vec4 texel = texture2D(atlas,vUv);
        float a = smoothstep(.11,.69,texel.a);
        if (a < .08) discard;
        vec3 c = texel.rgb;
        float snowy = smoothstep(.29,.65,c.b)*step(1.5,frost);
        c = c*vTint + vec3(.008,.017,.04);
        c += vec3(.14,.125,.15)*snowy;
        gl_FragColor=vec4(c, a);
      }
    `,
  })
  const result = new Mesh(geometry, material)
  result.renderOrder = -1
  return result
}
