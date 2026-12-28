/**
 * The first screen (Ali, 2026-12-28: "i like the pixilation, perhaps do it to
 * my name", "too much going on", "parallax scrolling"). Only his name, built
 * from square pixels. Every block of pixels sits at its own depth, so the
 * scroll flies through the name, past علی, into the page.
 */
import { hex } from './engine'
import type { Signature } from './signature'
import { ali, name, type Shape } from './signatureShapes'

/** Where "Ali" ends and "Mohsin" starts in the outline of the name. */
const ENDS = [-1.3, -1.16]
/** How far the camera travels, in screens of depth. The name is at 1, علی at 2.7. */
const TRIP = 3.4

const VERT = `#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec4 b;
uniform vec2 size,ptr,cam;uniform float go,t,born,dpr;
uniform vec3 cream,second,blue;out vec4 col;
void main(){
  float which=b.x,cell=b.y,r1=b.z,r2=b.w;
  // a: place on the screen, how much of the cell is letter, depth of its block
  float base=which<.5?1.:2.7,deep=a.w;
  float z=base+deep*(which<.5?.5:.35)*smoothstep(0.,.5,go)-go;
  float s=(which<.5?1.:1.)/max(z,.02);
  vec2 mid=size*vec2(.5,.5),p=(a.xy-mid)*s+mid;
  p+=cam*(deep*9.+(which<.5?0.:26.))*s;
  // arrival: blocks drop into place, from coarse to fine
  float k=clamp(born*1.25-r2*.55-(a.x/size.x)*.5,0.,1.);k=1.-pow(1.-k,3.);
  // the pointer lifts the pixels near it
  vec2 d=p-ptr;float near=exp(-dot(d,d)/9000.)*(which<.5?1.:.4)*(1.-smoothstep(.0,.5,go));
  p+=normalize(d+.01)*near*(6.+30.*r1*r1);
  float px=cell*s*mix(.86,1.,step(.98,k))*sqrt(clamp(a.z*1.15,0.,1.));
  px*=mix(2.6*r1+.4,1.,k)*(1.-near*.35*r1);
  float al=k;
  if(which>.5)al*=smoothstep(.55,1.25,go);
  al*=1.-smoothstep(5.,13.,s);
  vec3 c=which>.5?second:cream;
  float hot=near*step(.45,r1);
  c=mix(c,second,which<.5?hot:0.);
  // The end of the name still shows what it is made of.
  if(which<.5){float x=a.x/size.x;float raw=smoothstep(.52,1.,x+(r2-.5)*.22)*.55;c=mix(c,r1>.5?second:blue,step(1.-raw,fract(r1*7.31)));px*=1.-.5*raw*r1;}
  if(which<.5){float loose=smoothstep(.15,1.2,go);c=mix(c,r1>.86?second:r1<.1?blue:c,loose);}
  col=vec4(c,al);
  gl_PointSize=max(px*dpr,.5);
  gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0,1);
  if(al<.01||z<.03)gl_Position=vec4(9,9,9,1);
}`
const FRAG = `#version 300 es
precision highp float;in vec4 col;out vec4 o;void main(){o=vec4(col.rgb*col.a,col.a);}`

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

export function createPixels(canvas: HTMLCanvasElement, still: boolean): Signature | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const p = gl.createProgram()!
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s))
      return null
    }
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
  gl.useProgram(p)
  const spots = new Map<string, WebGLUniformLocation | null>()
  const at = (k: string) => {
    if (!spots.has(k)) spots.set(k, gl.getUniformLocation(p, k))
    return spots.get(k)!
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16)
  }

  let count = 0
  const build = (w: number, h: number) => {
    const phone = w <= 640
    const data: number[] = []
    /** One word: outline part x0..x1, its left edge, middle line and scale on the screen. */
    const word = (shape: Shape, x0: number, x1: number, left: number, mid: number, scale: number, cell: number, which: number) => {
      const over = 4
      const cols = Math.ceil(((x1 - x0) * scale) / cell)
      const rows = Math.ceil(((shape.b[3] - shape.b[1]) * scale) / cell)
      const c = document.createElement('canvas')
      c.width = cols * over
      c.height = rows * over
      const g = c.getContext('2d', { willReadFrequently: true })!
      const k = (scale / cell) * over
      g.setTransform(k, 0, 0, k, -x0 * k, -shape.b[1] * k)
      g.fill(new Path2D(shape.d), 'evenodd')
      const px = g.getImageData(0, 0, c.width, c.height).data
      const top = mid - ((shape.b[3] - shape.b[1]) * scale) / 2
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          let sum = 0
          for (let j = 0; j < over; j++) for (let i = 0; i < over; i++) sum += px[((y * over + j) * c.width + x * over + i) * 4 + 3]
          const full = sum / (255 * over * over)
          if (full < 0.16) continue
          const sx = left + (x + 0.5) * cell
          const sy = top + (y + 0.5) * cell
          // Blocks of pixels share a depth; a few pixels go their own way.
          const block = cell * 7
          const bx = Math.floor(sx / block)
          const by = Math.floor(sy / block)
          const deep = hash(bx, by + which * 50) * 0.8 + hash(x + 3, y + 9) * 0.2
          data.push(sx, sy, full, deep, which, cell, hash(x, y), hash(bx + 7, by + 3))
        }
    }
    const [n0, , n1] = name.b
    if (phone) {
      const s = (w - 44) / (n1 - ENDS[1])
      const cell = 3
      word(name, n0, ENDS[0], 22, h * 0.36 - s * 0.53, s, cell, 0)
      word(name, ENDS[1], n1, 22, h * 0.36 + s * 0.53, s, cell, 0)
    } else {
      const s = Math.min((w * 0.88) / (n1 - n0), h * 0.4)
      word(name, n0, n1, (w - (n1 - n0) * s) / 2, h * 0.43, s, Math.max(3, Math.round(s / 46)), 0)
    }
    const tall = Math.min(h * 0.7, w * 1.15)
    const wide = tall * (ali.b[2] - ali.b[0])
    word(ali, ali.b[0], ali.b[2], (w - wide) / 2, h * 0.5, tall, phone ? 4 : 6, 1)
    count = data.length / 8
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
  }

  const query = new URLSearchParams(window.location.search)
  const moment = Number(query.get('at')) || 60
  const colors: Record<string, number[]> = {}
  const aim = [0, 0]
  const cam = [0, 0]
  const ptr = [-9999, -9999]
  let raf = 0
  let born = 0
  let last = 0
  let dirty = true
  let shape = ''
  let seen = -1
  // The age of the last picture: the arrival must be drawn to its end, also after a stall.
  let drawn = 0

  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const r = canvas.getBoundingClientRect()
    ptr[0] = e.clientX - r.left
    ptr[1] = e.clientY - r.top
    aim[0] = (ptr[0] / r.width - 0.5) * -2
    aim[1] = (ptr[1] / r.height - 0.5) * -2
    dirty = true
  }
  if (!still) window.addEventListener('pointermove', move, { passive: true })

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const top = canvas.getBoundingClientRect().top
    if (!w || !h || top < -h) return
    if (!born) born = last = now
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const cw = Math.round(w * dpr)
    const ch = Math.round(h * dpr)
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
      dirty = true
    }
    if (shape !== `${w}x${h}`) {
      shape = `${w}x${h}`
      build(w, h)
      dirty = true
    }
    // Site.tsx writes how far the first screen has scrolled, 0 to 1.
    const go = Number(canvas.closest<HTMLElement>('.hero')?.dataset.go) || 0
    const age = still ? moment : (now - born) / 1000
    for (const i of [0, 1]) cam[i] += (aim[i] - cam[i]) * (1 - Math.exp(-dt * 4))
    const settling = Math.abs(aim[0] - cam[0]) + Math.abs(aim[1] - cam[1]) > 0.002
    // It rests when nothing moves.
    if (!dirty && !settling && go === seen && drawn > 2.4) return
    seen = go
    drawn = age
    dirty = false
    gl.viewport(0, 0, cw, ch)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.uniform2f(at('size'), w, h)
    gl.uniform2f(at('ptr'), ptr[0], ptr[1])
    gl.uniform2f(at('cam'), cam[0], cam[1])
    gl.uniform1f(at('go'), go * TRIP)
    gl.uniform1f(at('born'), age)
    gl.uniform1f(at('dpr'), dpr)
    for (const [k, v] of Object.entries(colors)) gl.uniform3fv(at(k), v)
    gl.drawArrays(gl.POINTS, 0, count)
  }
  raf = requestAnimationFrame(frame)

  return {
    setColors(tone) {
      const night = hex(tone.paper)[0] < 0.5
      colors.cream = hex(night ? tone.ink : tone.paper)
      colors.second = hex(tone.second)
      colors.blue = hex('#6f9bf0')
      dirty = true
    },
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
    },
  }
}
