import {
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Mesh,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Texture,
} from 'three'
import type { Pendant, Point } from './model.ts'
import { motif } from './atlas.ts'

export type SceneUniforms = {
  seconds: { value: number }
  energy: { value: number }
  focus: { value: number }
  burst: { value: number }
}

/** One draw call per atlas. Small rounded plaques hang from points in the
 * rotating canopy. Their front surfaces follow the viewer like free-hanging
 * pendants, with the outer edges receding into the foliage. */
export function ornaments(all: Pendant[], texture: Texture, uniforms: SceneUniforms, parcel: boolean) {
  const data: number[] = [],
    shape: number[] = [],
    frames: number[] = [],
    ids: number[] = []
  for (const p of all) {
    if ((p.shape === 'parcel') !== parcel || p.shape === 'globe' || p.shape === 'topper') continue
    const {
      rect: [x, y, w, h],
      w: width,
      h: height,
    } = motif(p)
    data.push(p.x, p.y, p.z)
    frames.push(x, 1 - y - h, w, h)
    shape.push(width, height, p.spin, Number(p.grounded ?? false))
    ids.push(p.gift === undefined ? -2 : p.gift)
  }
  const plane = new PlaneGeometry(1, 1, 6, 5)
  const geo = new InstancedBufferGeometry()
  geo.index = plane.index
  geo.setAttribute('position', plane.getAttribute('position'))
  geo.setAttribute('uv', plane.getAttribute('uv'))
  geo.setAttribute('origin', new InstancedBufferAttribute(new Float32Array(data), 3))
  geo.setAttribute('bounds', new InstancedBufferAttribute(new Float32Array(shape), 4))
  geo.setAttribute('sprite', new InstancedBufferAttribute(new Float32Array(frames), 4))
  geo.setAttribute('itemId', new InstancedBufferAttribute(new Float32Array(ids), 1))
  geo.instanceCount = ids.length
  const mat = new ShaderMaterial({
    uniforms: { ...uniforms, atlas: { value: texture } },
    alphaToCoverage: true,
    vertexShader: `
      uniform float seconds, focus;
      attribute vec3 origin;
      attribute vec4 bounds;
      attribute vec4 sprite;
      attribute float itemId;
      varying vec2 vUv;
      varying float shade;
      varying float glow;
      void main(){
        vec4 mv=modelViewMatrix*vec4(origin,1.);
        vec3 world = (modelMatrix*vec4(origin,1.)).xyz;
        float dir = normalize(vec2(world.x,dot(world.yz,vec2(-.0829,.99656)))).y;
        float front = smoothstep(-.45,.42,dir);
        shade = mix(.36,1.,front);
        float isGift = step(-.5,itemId);
        glow = float(abs(itemId-focus)<.1)*front;
        vUv = sprite.xy + sprite.zw * uv;
        float fixedPos = bounds.w;
        float twist = bounds.z + (1.-fixedPos)*(.03+glow*.075)*sin(seconds*1.4+origin.x);
        vec2 size = bounds.xy * (1.+.12*glow);
        vec2 pt = size*position.xy;
        pt.x *= mix(.73+.27*abs(dir),1.,fixedPos);
        mv.xy += mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*pt;
        mv.z += (.55+.34*isGift-1.4*dot(position.xy,position.xy)) * size.x*.24*(1.-fixedPos);
        shade = mix(shade*(.98+.04*isGift),1.,fixedPos) + .10*glow;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec2 vUv;
      varying float shade;
      varying float glow;
      void main(){
        vec4 c = texture2D(atlas,vUv);
        float a = smoothstep(.21,.77,c.a);
        if(a<.08) discard;
        gl_FragColor=vec4(c.rgb*shade*vec3(1.05,1.,.98)+glow*vec3(.06,.045,.02), a);
      }
    `,
  })
  const objects = new Mesh(geo, mat)
  objects.frustumCulled = false
  return objects
}

/** Small glass globes. The analytic reflection includes the snowy horizon,
 * pine silhouettes, sky, and high-intensity points from the nearby garland. */
export function glass(pendants: Pendant[], uniforms: SceneUniforms) {
  const globes = pendants.filter((p) => p.shape === 'globe')
  const g = new SphereGeometry(0.5, 18, 14)
  g.setAttribute(
    'finish',
    new InstancedBufferAttribute(new Float32Array(globes.map((p) => p.variant)), 1),
  )
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute float finish;
      varying float kind;
      varying vec3 n;
      varying float side;
      void main(){
        kind = finish;
        n = normalMatrix*normal;
        vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.);
        side=clamp((p.z+2430.)*.006+.3,.23,1.);
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec3 n;
      varying float kind;
      varying float side;
      uniform float seconds;
      float reflection(vec3 n,vec2 pt,float r){
        return pow(max(0.,dot(n,normalize(vec3(pt,1.)))),r);
      }
      void main(){
        vec3 N=normalize(n);
        float rim = pow(1.-abs(N.z),1.5);
        float y = N.y;
        vec3 col = kind < .5 ? vec3(.89,.022,.07) : kind < 1.5 ? vec3(1.,.66,.16) : vec3(.92,.87,.70);
        float horizon = smoothstep(-.15,.22,abs(y+.04+.053*sin(18.*N.x)));
        col *= .39 + .43*horizon + .16*y;
        col += .14*col * sin(13.*y);
        col += vec3(1.,.74,.48)*(.4*rim + .5*reflection(N,vec2(.86,-.6),7.));
        col += vec3(.7,.82,1.)*(.34*max(y,0.)+.36*rim+.50*reflection(N,vec2(1.2,.57),40.));
        col += vec3(1.,.93,.78)* (1.9*reflection(N,vec2(-.46,.58),100.) + .5*reflection(N,vec2(-.46,.58),11.) +
          1.4*reflection(N,vec2(.56,.18),420.) + 1.5*reflection(N,vec2(-.78,-.17),410.) +
          .64*reflection(N,vec2(.15+.07*sin(seconds),-.28),350.));
        gl_FragColor = vec4(col*side,1.);
      }
    `,
  })
  const mesh = new InstancedMesh(g, material, globes.length)
  const caps = new InstancedMesh(
    new CylinderGeometry(0.092, 0.14, 0.14, 10),
    new ShaderMaterial({
      vertexShader: `
      varying float highlight;
      void main(){
        highlight = .6 + .38*sin(normal.x*12.);
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying float highlight;
      void main(){gl_FragColor=vec4(vec3(1.,.79,.44)*highlight,1.);}
    `,
    }),
    globes.length,
  )
  const o = new Object3D()
  globes.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z)
    o.scale.setScalar(p.size)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    o.position.y += p.size * 0.52
    o.updateMatrix()
    caps.setMatrixAt(i, o.matrix)
  })
  return new Group().add(mesh, caps)
}

export function tinsel(strings: Point[][]) {
  const positions: number[] = [],
    indices: number[] = []
  strings.forEach((line, k) => {
    const width = k ? 0.69 : 0.96
    let count = positions.length / 3
    for (let i = 0; i < line.length; i++) {
      const { x, y, z } = line[i]
      positions.push(x, y - width, z, x, y + width, z)
      if (i > 0) indices.push(count - 2, count, count - 1, count - 1, count, count + 1)
      count += 2
    }
  })
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  return new Mesh(
    geo,
    new ShaderMaterial({
      side: 2,
      vertexShader: `
      void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
      fragmentShader: `
      void main(){ gl_FragColor=vec4(.84,.53,.18,1.); }
    `,
    }),
  )
}

/** Ten folded facets and a raised bevel catch moonlight around the edge. */
export function star(uniforms: SceneUniforms) {
  const group = new Group()
  group.position.set(0, 945, 0)
  const radius = 61
  const pos: number[] = [],
    colors: number[] = []
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI * 0.5 - (i * Math.PI) / 5
    const r = i % 2 ? radius * 0.451 : radius
    return new Vector3(r * Math.cos(a), r * Math.sin(a), i % 2 ? 2 : 0)
  })
  const inner = points.map((p) =>
    p
      .clone()
      .multiplyScalar(0.87)
      .add(new Vector3(0, 0, 3)),
  )
  const center = new Vector3(0, 0, 18)
  const put = (p: Vector3, c: number[]) => {
    pos.push(p.x, p.y, p.z)
    colors.push(...c)
  }
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10
    const q = [0.84, 0.33, 0.81, 0.41, 0.96, 0.38, 0.93, 0.36, 0.95, 0.49][i]
    const a = [1.12, q, 0.27 * q],
      b = [1.06, q * 1.04, 0.58 * q]
    const edge = [1.22, 1.04, 0.68],
      dark = [1, 0.57, 0.13]
    put(center, [1.38, 0.79 + 0.22 * q, 0.51 * q])
    put(inner[i], a)
    put(inner[j], b)
    put(points[i], edge)
    put(points[j], edge)
    put(inner[i], i % 2 ? edge : dark)
    put(inner[i], i % 2 ? edge : dark)
    put(inner[j], dark)
    put(points[j], edge)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('tone', new Float32BufferAttribute(colors, 3))
  group.add(
    new Mesh(
      geo,
      new ShaderMaterial({
        uniforms,
        side: 2,
        vertexShader: `
      attribute vec3 tone;
      varying vec3 tint;
      varying vec2 p;
      void main(){ tint=tone; p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
        fragmentShader: `
      varying vec3 tint;
      varying vec2 p;
      uniform float seconds;
      void main(){
        float flake=fract(sin(dot(floor(1.7*p),vec2(12.6,74.5)))*36462.32);
        float shine= .21*pow(flake,9.)+.08*sin(seconds*1.7);
        gl_FragColor=vec4(tint+shine,1.);
      }
    `,
      }),
    ),
  )
  const metal = new ShaderMaterial({ fragmentShader: 'void main(){gl_FragColor=vec4(.85,.56,.25,1.);}' })
  const stem = new Mesh(new CylinderGeometry(2, 5, 45, 10), metal)
  stem.position.y = -33
  group.add(stem)
  return group
}

export function heartwood() {
  const tree = new Group()
  const core = new Mesh(
    new CylinderGeometry(1, 258, 794, 24, 10),
    new ShaderMaterial({
      fragmentShader: 'void main(){gl_FragColor=vec4(.014,.069,.072,1.);}',
    }),
  )
  core.position.y = 503
  tree.add(core)
  const trunk = new Mesh(
    new CylinderGeometry(12, 38, 240, 18),
    new ShaderMaterial({
      fragmentShader: 'void main(){gl_FragColor=vec4(.13,.073,.055,1.);}',
    }),
  )
  trunk.position.y = 120
  tree.add(trunk)
  const shade = new Mesh(
    new CircleGeometry(1, 64),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 vUv;
      void main(){ vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
      fragmentShader: `
      varying vec2 vUv;
      void main(){ gl_FragColor=vec4(.018,.038,.105,.88*(1.-smoothstep(.56,1.,length(vUv-.5)*2.))); }
    `,
    }),
  )
  shade.scale.set(374, 54, 1)
  shade.position.set(0, 42, -15)
  tree.add(shade)
  return tree
}
