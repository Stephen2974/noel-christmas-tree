import {
  AdditiveBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
import type { Point, Tree } from './model.ts'
import type { SceneUniforms } from './trim.ts'

/** Camera-facing, depth-tested pools of amber light. Rendering the bright
 * cores and the halos together avoids a full-screen bloom pass on phones. */
export function illumination(tree: Tree, uniforms: SceneUniforms, fixed: boolean) {
  const data: number[] = [],
    attributes: number[] = []
  const add = (p: Point, size: number, type: number, phase: number, id = -2) => {
    data.push(p.x, p.y, p.z)
    attributes.push(size, type, phase, id)
  }
  if (!fixed)
    for (const s of tree.sparks) {
      const type = { lamp: 0, bead: 1, shine: 2, dust: 3 }[s.type]
      add(s, s.size * [10, 2.4, 14, 10][type], type, s.phase)
    }
  for (const p of tree.pendants) {
    if (!!p.grounded !== fixed) continue
    if (p.gift !== undefined) {
      add(
        { x: p.x, y: p.y, z: p.z },
        p.size * (p.shape === 'parcel' ? 2.32 : 2.94),
        p.shape === 'parcel' ? 4 : 5,
        p.y,
        p.gift,
      )
    } else if (p.shape === 'topper') {
      add({ x: 0, y: 945, z: 32 }, 356, 6, 0, 12)
    }
  }
  const plane = new PlaneGeometry(1, 1)
  const geo = new InstancedBufferGeometry()
  geo.index = plane.index
  geo.setAttribute('position', plane.getAttribute('position'))
  geo.setAttribute('origin', new InstancedBufferAttribute(new Float32Array(data), 3))
  geo.setAttribute('settings', new InstancedBufferAttribute(new Float32Array(attributes), 4))
  geo.instanceCount = data.length / 3

  const mat = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    premultipliedAlpha: true,
    vertexShader: `
      attribute vec3 origin;
      attribute vec4 settings;
      uniform float seconds,energy,focus,burst;
      varying vec2 uvLocal;
      varying vec3 info;
      void main() {
        float phase=settings.z;
        float type=settings.y;
        vec4 p=modelViewMatrix*vec4(origin,1.);
        float blink = .87 + .16*sin(seconds*1.86+phase*7.)+.08*sin(seconds*3.88+phase);
        float over = float(abs(settings.w-focus)<.2);
        float amount = blink + energy*(.28+.12*sin(phase)) + .46*burst;
        if(type<3.) {
          vec3 world=(modelMatrix*vec4(origin,1.)).xyz;
          float face = dot(world.yz,vec2(-.0829,.99656))/max(1.,length(origin.xz));
          amount *= .36+.64*smoothstep(-.15,.64,face);
        }
        if(type==3.) {
          p.x += 6.*sin(.94*seconds+phase);
          p.y += 11.*sin(.82*seconds+phase*4.);
          amount*= .48+.5*sin(seconds*1.39+phase*7.);
        }
        if(type==4. || type==5.) {
          float visible = smoothstep(-10.,32.,p.z+2400.);
          amount *= visible;
          p.z += settings.x*.096;
        }
        if(type==5.) p.y-=settings.x*.029;
        if(type==6.) p.z+=40.;
        p.z+=.9;
        uvLocal = position.xy*2.;
        info=vec3(type,amount,over);
        p.xy += position.xy*settings.x*(1.+.12*over);
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec2 uvLocal;
      varying vec3 info;
      uniform float seconds,energy,burst;
      float rays(vec2 uv,float width) {
        vec2 d=abs(uv);
        float dist=length(uv);
        return pow(max(0.,1.-dist),3.)*width/(width+d.x*d.y);
      }
      void main(){
        float r=length(uvLocal);
        if(r>1.)discard;
        float type=info.x;
        float p=info.y;
        float over=info.z;
        float s=max(0.,1.-r);
        float glow = s*s*s;
        vec3 yellow=vec3(1.,.51,.115);
        vec3 gold=vec3(1.,.68,.24);
        vec3 white=vec3(1.,.965,.76);
        vec3 light;
        if(type==6.) {
          float a = seconds*.07;
          vec2 uv=mat2(cos(a),sin(a),-sin(a),cos(a))*uvLocal;
          light = yellow*.43*pow(s,3.) + gold*.12*s*s;
          light += vec3(1.,.82,.44)*(rays(uv,.00032)*.9+rays(mat2(.707,.707,-.707,.707)*uv,.00016)*.66);
          light += white*.26*exp(-r*15.);
          light *= .92+.12*sin(seconds*2.)+.8*over+burst*.3;
        } else if(type==5.) {
          light = .37*gold*glow + .26*yellow*pow(s,2.);
          light += .28*white*pow(max(0.,1.-r*4.),2.);
          light += gold*(.077+.25*over)*smoothstep(.14,.32,r)*pow(1.-r,2.);
          light *= .76+.28*p+over*.61;
        } else if(type==4.) {
          light = gold * ((.12+over*.49)*glow + .08*s*s)*p;
        } else if(type==1.) {
          light=gold * (.72*p*s);
          light+=white*.61*(1.-smoothstep(.06,.47,r));
        } else {
          float factor=type==2.?1.44:1.;
          float core=1.-smoothstep(.048,.132,r*factor);
          light = yellow*.48*glow + gold*.44*pow(s,8.);
          light += white*1.07*core;
          light += gold*(.18+.65*over)*pow(s,12.);
          if(type==2.)light+=white*(.77*rays(uvLocal,.0012));
          if(type==3.)light+=gold*rays(uvLocal,.0025);
          light *= p;
        }
        gl_FragColor = vec4(light,min(1.,light.r*.72));
      }
    `,
  })
  const mesh = new Mesh(geo, mat)
  mesh.renderOrder = 5
  mesh.frustumCulled = false
  return mesh
}
