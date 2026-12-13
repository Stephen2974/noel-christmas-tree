/**
 * One interleaved buffer, one additive draw for the entire night. Coordinates are
 * projected by Lens so we can also draw the same camera move without WebGL.
 * The last parameter chooses a star PSF, a soft nebula, a ray or a ripple.
 */
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 xySizeType;
layout(location=1) in vec3 light;
uniform vec3 viewport;
out vec3 flux;
out vec2 dir;
flat out float style;
void main(){
  vec2 clip=xySizeType.xy/viewport.xy*2.-1.;
  gl_Position=vec4(clip.x,-clip.y,0.,1.);
  gl_PointSize=max(1.,xySizeType.z*viewport.z);
  style=xySizeType.w; flux=light;
  dir=normalize(clip*viewport.xy+vec2(.0001));
}`
const fragment = `#version 300 es
precision highp float;
in vec3 flux;
in vec2 dir;
flat in float style;
out vec4 frag;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r2=dot(q,q);
  if(r2>1.)discard;
  float a;
  if(style<-.5) {
    a=exp2(-7.6*r2)*smoothstep(.0,.35,1.-r2);
  } else if (style<.5) {
    a=exp2(-28.*r2)+.175*exp2(-5.8*r2);
  } else if (style<1.5) {
    vec2 d=abs(q);
    float s=1.-sqrt(r2);
    float rays=.00105/(.00105+d.x*d.y);
    float diagonal=.00038/(.00038+abs(q.x-q.y)*abs(q.x+q.y));
    a=.24*s*s*s+(.67*rays+.2*diagonal)*s*s+.76*exp2(-250.*r2);
  } else if (style<2.5) {
    float fall=dot(q,dir);
    float dx=q.y*dir.x-q.x*dir.y;
    a=exp2(-360.*dx*dx-2.8*fall*fall)*(1.-smoothstep(.29,1.,abs(fall)))+.087*exp2(-6.*r2);
  } else {
    a=exp2(-7.6*q.x*q.x-2400.*q.y*q.y)*(.97-r2);
  }
  frag=vec4(flux*max(a,0.),1.);
}`

const WORDS = 7
const MAX = 115000
export class Sparks {
  count = 0
  width = 1
  height = 1
  data = new Float32Array(MAX * WORDS)
  gl: WebGL2RenderingContext | null
  ctx: CanvasRenderingContext2D | null = null
  ratio = 1
  present: () => void
  budget = 1
  private sprites = new Map<string, HTMLCanvasElement>()
  private layer: HTMLCanvasElement
  constructor(layer: HTMLCanvasElement, software: boolean) {
    this.layer = layer
    this.gl = software
      ? null
      : layer.getContext('webgl2', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'high-performance',
        })
    if (this.gl) {
      this.present = this.init(this.gl)
      layer.addEventListener('webglcontextlost', (e) => e.preventDefault())
      layer.addEventListener('webglcontextrestored', () => {
        this.present = this.init(this.gl!)
      })
    } else {
      this.ctx = layer.getContext('2d', { alpha: false })
      this.present = () => this.canvasFrame()
    }
  }
  resize(w: number, h: number) {
    this.width = w
    this.height = h
    this.ratio = Math.min(devicePixelRatio || 1, this.gl ? 2 : 1.45, Math.sqrt(3100000 / (w * h)))
    this.layer.width = Math.round(w * this.ratio)
    this.layer.height = Math.round(h * this.ratio)
    this.budget = this.gl ? (w * h < 530000 ? 0.61 : 1) : 0.19
    this.gl?.viewport(0, 0, this.layer.width, this.layer.height)
    this.ctx?.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
  }
  private init(gl: WebGL2RenderingContext) {
    const program = gl.createProgram()!
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(s) ?? 'Shader error')
      gl.attachShader(program, s)
      gl.deleteShader(s)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) ?? 'Shader link error')
    gl.useProgram(program)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, WORDS * 4, 0)
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, WORDS * 4, 16)
    const dims = gl.getUniformLocation(program, 'viewport')
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.clearColor(0, 0, 0, 1)
    return () => {
      if (gl.isContextLost()) return
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform3f(dims, this.width, this.height, this.ratio)
      if (this.count) {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.count * WORDS)
        gl.drawArrays(gl.POINTS, 0, this.count)
      }
    }
  }
  begin() {
    this.count = 0
  }
  add(x: number, y: number, d: number, color: number, intensity: number, style = 0) {
    if (
      intensity < 0.008 ||
      d < 0.3 ||
      x < -0.4 * d ||
      x > this.width + 0.4 * d ||
      y < -0.4 * d ||
      y > this.height + 0.4 * d ||
      this.count >= MAX
    )
      return
    const i = this.count++ * WORDS
    const b = this.data
    b[i] = x
    b[i + 1] = y
    b[i + 2] = d
    b[i + 3] = style
    const power = intensity / 255
    b[i + 4] = (color >> 16) * power
    b[i + 5] = ((color >> 8) & 255) * power
    b[i + 6] = (color & 255) * power
  }
  halo(x: number, y: number, d: number, color: number, power: number) {
    this.add(x, y, d, color, power, -1)
  }
  star(x: number, y: number, d: number, color: number, power: number) {
    this.halo(x, y, d * 2.8, color, 0.16 * power)
    this.halo(x, y, d * 1.12, color, 0.23 * power)
    this.add(x, y, d, color, power * 1.42, 1)
    this.add(x, y, d * 0.35, 0xfffdf4, power * 1.26)
  }
  private image(hex: string, shape: number) {
    const key = hex + shape
    let s = this.sprites.get(key)
    if (s) return s
    s = document.createElement('canvas')
    s.width = s.height = 64
    const c = s.getContext('2d')!
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, hex)
    g.addColorStop(shape === -1 ? 0.34 : 0.17, hex + '83')
    g.addColorStop(shape === -1 ? 0.67 : 0.48, hex + '17')
    g.addColorStop(1, hex + '00')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
    if (shape === 1) {
      c.strokeStyle = hex + 'a0'
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(0, 32)
      c.lineTo(64, 32)
      c.moveTo(32, 0)
      c.lineTo(32, 64)
      c.stroke()
    }
    this.sprites.set(key, s)
    return s
  }
  private canvasFrame() {
    const c = this.ctx!,
      b = this.data
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = 'black'
    c.fillRect(0, 0, this.width, this.height)
    c.globalCompositeOperation = 'lighter'
    for (let j = 0; j < this.count * WORDS; j += WORDS) {
      const x = b[j],
        y = b[j + 1],
        d = b[j + 2],
        s = b[j + 3]
      const r = b[j + 4],
        g = b[j + 5],
        blue = b[j + 6]
      const color =
        r > blue * 1.38
          ? g < r * 0.6
            ? '#ff987f'
            : '#ffdc9a'
          : blue > r * 1.18
            ? '#a2c6ff'
            : g < r * 0.73
              ? '#ff99e8'
              : '#fff8e9'
      c.globalAlpha = Math.min(1, Math.max(r, g, blue))
      if (d < 4 && s === 0) {
        c.fillStyle = color
        const tiny = Math.max(0.6, d * 0.27)
        c.fillRect(x, y, tiny, tiny)
      } else {
        const dy = s === 3 ? Math.max(2, d * 0.055) : d
        c.drawImage(this.image(color, s), x - d * 0.5, y - dy * 0.5, d, dy)
      }
    }
  }
}
