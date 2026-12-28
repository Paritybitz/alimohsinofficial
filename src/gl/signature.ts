/**
 * The live signature on the first screen. One object, two names: from the
 * front it reads "Ali Mohsin", from the side علی.
 * Swap it with `identity.signature` in portfolio.ts ('solid' | 'metal').
 * Own small canvas with a clear background, so the paper and the ink water
 * of the page stay visible around it. It draws only when something moves.
 */
import { hex } from './engine'
import { ali, gap, hand, name, tall, type Shape } from './signatureShapes'

export type SignatureKind = 'solid' | 'metal'
export interface Signature {
  setColors(tone: { paper: string; ink: string; second: string; accent: string; cross: string }): void
  destroy(): void
}

interface Field {
  r: Float32Array
  w: number
  h: number
  box: number[]
}

/** Squared distance to the nearest zero cell (Felzenszwalb). */
function edt(f: Float64Array, w: number, h: number) {
  const n = Math.max(w, h)
  const v = new Int32Array(n)
  const z = new Float64Array(n + 1)
  const g = new Float64Array(n)
  const line = (o: number, s: number, m: number) => {
    let k = 0
    v[0] = 0
    z[0] = -1e20
    z[1] = 1e20
    for (let q = 0; q < m; q++) g[q] = f[o + q * s]
    for (let q = 1; q < m; q++) {
      let x: number
      do {
        const r = v[k]
        x = (g[q] - g[r] + q * q - r * r) / (2 * q - 2 * r)
      } while (x <= z[k] && --k > -1)
      k++
      v[k] = q
      z[k] = x
      z[k + 1] = 1e20
    }
    k = 0
    for (let q = 0; q < m; q++) {
      while (z[k + 1] < q) k++
      f[o + q * s] = (q - v[k]) * (q - v[k]) + g[v[k]]
    }
  }
  for (let x = 0; x < w; x++) line(x, w, h)
  for (let y = 0; y < h; y++) line(y * w, 1, w)
}

/** Distance to the outline of a shape, negative inside. */
export function sdf(shape: Shape, box: number[], w: number): Field {
  const s = w / (box[2] - box[0])
  const h = Math.round((box[3] - box[1]) * s)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.setTransform(s, 0, 0, s, -box[0] * s, -box[1] * s)
  g.fill(new Path2D(shape.d), 'evenodd')
  const a = g.getImageData(0, 0, w, h).data
  const o = new Float64Array(w * h)
  const i = new Float64Array(w * h)
  const r = new Float32Array(w * h)
  for (let k = 0; k < w * h; k++) {
    const v = a[k * 4 + 3] / 255
    o[k] = v >= 1 ? 0 : v <= 0 ? 1e20 : Math.max(0, 0.5 - v) ** 2
    i[k] = v <= 0 ? 0 : v >= 1 ? 1e20 : Math.max(0, v - 0.5) ** 2
  }
  edt(o, w, h)
  edt(i, w, h)
  for (let k = 0; k < w * h; k++) r[k] = (Math.sqrt(o[k]) - Math.sqrt(i[k])) / s
  return { r, w, h, box }
}

/** A smooth rounded volume inside the letters (soap film). */
function inflate(f: Field): Field {
  const { w, h, r, box } = f
  const cell = (box[2] - box[0]) / w
  const p = new Float32Array(w * h)
  const inside: number[] = []
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (r[y * w + x] < 0) inside.push(y * w + x)
  for (let n = 0; n < 320; n++) for (const k of inside) p[k] += 1.86 * ((p[k - 1] + p[k + 1] + p[k - w] + p[k + w] + cell * cell * 2) * 0.25 - p[k])
  return { ...f, r: p }
}

export const grow = (b: number[], m: number) => [b[0] - m, b[1] - m, b[2] + m, b[3] + m]
const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * t * (t * (6 * t - 15) + 10)
}

const VERT = `#version 300 es
in vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}`
const HEAD = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform vec2 res;uniform float t;
const vec3 PAPER=vec3(.953,.941,.902);uniform vec3 accent;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 srgb(vec3 c){return pow(max(c,0.),vec3(1./2.2));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
`

const SOLID = `uniform sampler2D E,U;uniform vec4 bE,bU;uniform float th,ph,vh;uniform vec3 ink;
  float f2(sampler2D s,vec4 b,vec2 p){p.y=-p.y;vec2 q=clamp(p,b.xy,b.zw);float a=length(p-q),d=texture(s,(q-b.xy)/(b.zw-b.xy)).r;return a>0.?max(a,d-a):d;}
  vec2 parts(vec3 p){return vec2(f2(E,bE,p.xy),f2(U,bU,vec2(-p.z,p.y)));}
  float map(vec3 p){vec2 d=parts(p)+.012;float k=.02,h=max(k-abs(d.x-d.y),0.)/k;return max(d.x,d.y)+h*h*k*.25-.012;}
  vec3 nor(vec3 p){vec2 e=vec2(.014,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))+1e-6);}
  void main(){
    vec2 q=(uv-.5)*vec2(res.x/res.y,1.)*vh;float px=vh/res.y;
    vec3 r=vec3(cos(th),0,-sin(th)),f=vec3(-sin(th),0,-cos(th)),up=vec3(0,1,0);
    vec3 F=f*cos(ph)-up*sin(ph),Y=up*cos(ph)+f*sin(ph);
    vec3 ro=r*q.x+Y*q.y-F*4.;float s=0.,near=1.;bool hit=false;
    for(int i=0;i<300;i++){float d=map(ro+F*s);if(d<.0015){hit=true;break;}near=min(near,d);s+=max(d*.92,.004);if(s>8.)break;}
    float shade=0.;
    // shadow on the ground
    if(F.y<-.02){float g=(-.53-ro.y)/F.y;vec3 p=ro+F*g,l=normalize(vec3(.35,1.,.45));float a=1.,u=.03;
      for(int i=0;i<26;i++){float d=map(p+l*u);a=min(a,.5+6.*d/u*.5);u+=clamp(d,.02,.12);if(u>1.7)break;}
      shade=(1.-(.35+.65*clamp(a*1.2-.2,0.,1.)))*smoothstep(.02,.22,-F.y);}
    vec4 res4=vec4(0,0,0,shade*.8);
    if(hit||near<px){
      vec3 p=ro+F*s;if(!hit)p=ro+F*min(s,4.);
      vec3 n=nor(p),v=-F,rf=reflect(F,n);
      float side=smoothstep(.35,.65,abs(n.x)/(abs(n.x)+abs(n.z)+.3*abs(n.y)+1e-4));
      vec3 base=mix(ink,lin(accent),side);
      vec3 kl=normalize(r*-.5+up*.75+v*.6);
      float df=max(dot(n,kl),0.),sp=pow(max(dot(rf,kl),0.),38.),fr=pow(1.-max(dot(n,v),0.),4.);
      float soft=smoothstep(.25,.95,rf.y*.6+dot(rf,r)*.4);
      vec3 c=base*(.55+.6*df)+vec3(1,.97,.92)*(sp*.28+soft*.012+fr*.10);
      if(!hit)c=base;
      float al=hit?1.:1.-smoothstep(0.,px,near);res4=mix(res4,vec4(srgb(c),1.),al);}
    o=res4;}`

const METAL = `uniform sampler2D N,U,NH,UH;uniform vec4 b;uniform float vh,grow,flow,gap,push;uniform vec2 m;
  float smin(float a,float c,float k){float h=max(k-abs(a-c),0.)/k;return min(a,c)-h*h*k*.25;}
  vec2 warp(vec2 p){float w=.010+.03*(1.-flow)*grow;
    p+=w*vec2(sin(p.y*5.+t*1.7)+sin(p.y*11.-t*2.3)*.4,sin(p.x*4.5-t*1.4)+sin(p.x*9.+t*2.)*.4);
    vec2 d=p-m;float r=length(d)+1e-4;p-=d/r*push*.16*exp(-r*r*7.);p+=d/r*push*.02*sin(r*26.-t*9.)*exp(-r*3.);return p;}
  vec2 parts(vec2 p){p=warp(p);vec2 c=clamp((vec2(p.x,-p.y)-b.xy)/(b.zw-b.xy),0.,1.);
    float e=length(vec2(p.x,-p.y)-clamp(vec2(p.x,-p.y),b.xy,b.zw));
    float n=texture(N,c).r+e,u=texture(U,c).r+e;
    float front=abs(p.x-gap-.25*p.y)-flow*3.1+.12*sin(p.y*9.+t*2.);
    n=-smin(-n,-front*.5,.05);
    u=mix(length((p-vec2(gap-.05,-.35))*vec2(1.,1.))-.34*smoothstep(0.,.35,grow),u,smoothstep(.25,1.,grow));
    return vec2(n,u);}
  float body(vec2 p){vec2 d=parts(p);return smin(d.x,d.y,.07);}
  float hgt(vec2 p){p=warp(p);vec2 c=clamp((vec2(p.x,-p.y)-b.xy)/(b.zw-b.xy),0.,1.);
    float front=abs(p.x-gap-.25*p.y)-flow*3.1+.12*sin(p.y*9.+t*2.);
    float n=texture(NH,c).r*smoothstep(0.,-.12,front),u=texture(UH,c).r*smoothstep(.55,1.,grow);
    float drop=max(.1156-dot(p-vec2(gap-.05,-.35),p-vec2(gap-.05,-.35)),0.)*.5*(1.-smoothstep(.55,1.,grow))*step(.001,grow);
    return sqrt(max(n+u+drop,0.)+.00002);}
  vec3 env(vec3 d){float y=d.y*.5+.5,x=d.x;float w=y+.08*sin(x*4.+t*.35)+.05*sin(x*9.-t*.5);
    float a=smoothstep(.60,.63,w)*smoothstep(.76,.68,w),c=smoothstep(.90,.95,w),e=smoothstep(.20,.17,w)*smoothstep(.08,.12,w);
    return PAPER*PAPER*(a*1.15+c*.75)+lin(accent)*(e*1.3+.35*smoothstep(.45,.2,w))+vec3(.006);}
  vec3 metal(vec2 p){vec2 e=vec2(.006,0);
    vec3 n=normalize(vec3(-(hgt(p+e.xy)-hgt(p-e.xy)),-(hgt(p+e.yx)-hgt(p-e.yx)),2.*e.x*.95));
    vec3 r=reflect(vec3(0,0,-1),n),c=env(r);vec2 q=parts(p);float who=smoothstep(-.03,.03,q.x-q.y);   // 1 = علی
    float lit=dot(n,normalize(vec3(-.35,.75,.55)));
    vec3 pearl=lin(accent)*(.55+.75*max(lit,0.))+.22*env(r.yxz);
    c=mix(c,pearl,who);
    return c+vec3(1)*pow(max(dot(r,normalize(vec3(-.45,.65,.6))),0.),70.)*1.1;}
  void main(){vec2 p=(uv-.5)*vec2(res.x/res.y,1.)*vh;float px=vh/res.y;
    float sh=body(p+vec2(-.05,.09));vec4 res4=vec4(0,0,0,.34*(1.-smoothstep(-.06,.16,sh)));
    float d=body(p);
    if(d<px){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(metal(p+px*(vec2(i&1,i>>1)-.5)*.5),1.);
      res4=mix(res4,vec4(srgb(c*.25),1.),1.-smoothstep(-px,px,d));}
    o=res4;}`

type Uniform = number | number[] | { tex: WebGLTexture }

export function createSignature(canvas: HTMLCanvasElement, kind: SignatureKind, still: boolean): Signature | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: still })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, HEAD + (kind === 'metal' ? METAL : SOLID)],
  ] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s))
      return null
    }
    gl.attachShader(program, s)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const field = (f: Field) => {
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, f.w, f.h, 0, gl.RED, gl.FLOAT, f.r)
    return { tex }
  }
  const spots: Record<string, WebGLUniformLocation | null> = {}
  const draw = (u: Record<string, Uniform>) => {
    let unit = 0
    for (const [key, v] of Object.entries(u)) {
      const at = key in spots ? spots[key] : (spots[key] = gl.getUniformLocation(program, key))
      if (typeof v === 'number') gl.uniform1f(at, v)
      else if (Array.isArray(v)) {
        if (v.length === 2) gl.uniform2fv(at, v)
        else if (v.length === 3) gl.uniform3fv(at, v)
        else gl.uniform4fv(at, v)
      } else {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, v.tex)
        gl.uniform1i(at, unit++)
      }
    }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  // The shape data for the chosen signature
  let shapes: Record<string, Uniform>
  if (kind === 'metal') {
    const b = grow([0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(hand.b[i], tall.b[i])), 0.3)
    const n = sdf(hand, b, 1000)
    const u = sdf(tall, b, 1000)
    shapes = { N: field(n), U: field(u), NH: field(inflate(n)), UH: field(inflate(u)), b, gap }
  } else {
    const bE = grow(name.b, 0.12)
    const bU = grow(ali.b, 0.12)
    shapes = { E: field(sdf(name, bE, 1500)), U: field(sdf(ali, bU, 420)), bE, bU }
  }

  let ink = [0.004, 0.004, 0.004]
  let accent = [0.784, 0.137, 0.118]
  let visible = true
  let dirty = true
  let raf = 0
  let last = performance.now()
  let age = 0
  let born = 0
  // It rests a little turned, so the red side shows that there is a second name.
  const REST = 0.15
  let lean = 0
  let aim = 0
  let turn = 0
  let speed = 0
  let grabbed = false
  let from = 0
  let pointer = [9, 9]
  let push = 0
  let over = false

  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    over = x > 0 && x < 1 && y > 0 && y < 1
    pointer = [x - 0.5, 0.5 - y]
    if (grabbed) {
      speed = (e.clientX - from) / r.width
      turn += speed * 3.2
      from = e.clientX
    } else if (e.pointerType === 'mouse') aim = Math.max(-0.5, Math.min(0.5, x - 0.5)) * 0.24
    dirty = true
  }
  const down = (e: PointerEvent) => {
    grabbed = true
    from = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  const up = () => {
    grabbed = false
    dirty = true
  }
  window.addEventListener('pointermove', move, { passive: true })
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const dpr = Math.min(devicePixelRatio || 1, 1.75)
    const w = Math.round(canvas.clientWidth * dpr)
    const h = Math.round(canvas.clientHeight * dpr)
    if (!w || !h || !visible) return
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      dirty = true
    }
    // Real time, not counted frames: a slow phone still ends on the English name on time.
    if (!born) born = now
    age = still ? 60 : (now - born) / 1000
    const asp = w / h
    const intro = age < 5
    if (kind === 'metal') {
      push += ((over && !still ? 1 : 0) - push) * 0.08
      const vh = Math.max(3.65, 4.15 / asp)
      if (still && !dirty) return
      draw({ ...shapes, accent, res: [w, h], t: still ? 0 : age, vh, grow: ease((age + 0.4) / 2), flow: ease((age - 1.2) / 3), m: [pointer[0] * asp * vh, pointer[1] * vh], push })
    } else {
      // First علی, then the object turns and it is Ali Mohsin.
      if (!grabbed && turn) {
        // Let go: it settles on the nearer name, and later turns back to the front.
        const goal = Math.abs(turn) > 0.7 ? Math.sign(turn) * (Math.PI / 2) - REST : 0
        turn += (goal - turn) * Math.min(1, dt * 4)
        if (Math.abs(goal - turn) < 0.002) turn = goal
        else dirty = true
      }
      lean += (aim - lean) * Math.min(1, dt * 5)
      if (Math.abs(aim - lean) > 0.0008) dirty = true
      if (!intro && !dirty) return
      const start = 1 - ease((age - 0.9) / 2.4)
      const th = start * (Math.PI / 2 - REST) + REST + turn + lean
      const side = Math.sin(th) ** 2
      const ph = 0.3 * Math.abs(Math.sin(2 * th))
      const front = Math.max(6.0 / asp, 1.7)
      draw({ ...shapes, accent, res: [w, h], t: 0, th, ph, ink, vh: front * (1 - side) + Math.max(1.6, 1.1 / asp) * side + 0.3 * Math.abs(Math.sin(2 * th)) })
    }
    dirty = false
  }
  raf = requestAnimationFrame(frame)
  const watch = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    dirty = true
  })
  watch.observe(canvas)

  return {
    setColors(tone) {
      ink = hex(tone.ink).map((v) => v ** 2.2)
      accent = hex(tone.accent)
      dirty = true
    },
    destroy() {
      cancelAnimationFrame(raf)
      watch.disconnect()
      window.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    },
  }
}
