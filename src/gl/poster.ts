/**
 * The first screen as a poster: a very large علی in the second colour with
 * "Ali Mohsin" set across it in ink. Where the two names cross, a third
 * colour appears. Both are wet: they soak in on arrival, drift slowly, and
 * bend when the pointer passes. The canvas is clear around the letters.
 */
import { hex } from './engine'
import { grow, sdf, type Signature } from './signature'
import { ali, name, type Shape } from './signatureShapes'

const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D A,N;
uniform vec4 bA,bN;      // boxes of the drawings
uniform vec3 pA,pN;      // where they sit: x, y, pixels per unit
uniform vec2 size,m,v;   // canvas, pointer, pointer push (pixels)
uniform float px,t,inA,inN,reach;
uniform vec3 ink,second,cross_;
out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float field(sampler2D s,vec4 b,vec3 at,vec2 p){
  vec2 q=(p-at.xy)/at.z,c=clamp(q,b.xy,b.zw);
  return (texture(s,(c-b.xy)/(b.zw-b.xy)).r+length(q-c))*at.z;}
// d: distance in pixels. s: 0 dry paper, 1 fully soaked in.
float soak(float d,float s,float thick,vec2 p){
  float wet=1.-s,n=noise(p*.035)+.5*noise(p*.11)-.75;
  float edge=mix(.6*px,9.,wet);
  return smoothstep(edge,-edge,d+wet*thick+wet*n*34.)*smoothstep(0.,.12,s);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y*1.-gl_FragCoord.y)*px;
  vec2 r=p-m;
  float g=exp(-dot(r,r)/(reach*reach));
  vec2 push=v*g;
  vec2 w=vec2(sin(p.y*.0075+t*.5),cos(p.x*.006+t*.42));
  float a=field(A,bA,pA,p-push*1.5-w*3.2);
  float b=field(N,bN,pN,p-push*.75-w.yx*.5);
  float x=(p.x-pN.x)/((bN.z-bN.x)*pN.z)-bN.x/(bN.z-bN.x);
  float ca=soak(a,inA,reach*.32,p);
  float cb=soak(b,clamp(inN*1.7-x*.7,0.,1.),reach*.12,p+400.);
  o=vec4(second*ca*(1.-cb)+ink*cb*(1.-ca)+cross_*ca*cb,ca+cb-ca*cb);
}`

const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x))
  return k * k * (3 - 2 * k)
}

/** Puts a drawing on the page: its centre and its width, in CSS pixels. */
const place = (s: Shape, cx: number, cy: number, width: number) => {
  const k = width / (s.b[2] - s.b[0])
  return [cx - ((s.b[0] + s.b[2]) / 2) * k, cy - ((s.b[1] + s.b[3]) / 2) * k, k]
}

export function createPoster(canvas: HTMLCanvasElement, still: boolean): Signature | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: still })
  if (!gl) return null
  const program = gl.createProgram()!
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
    gl.attachShader(program, s)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const at = (key: string) => gl.getUniformLocation(program, key)
  const load = (unit: number, key: string, shape: Shape, width: number) => {
    const box = grow(shape.b, 0.12)
    const f = sdf(shape, box, width)
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, f.w, f.h, 0, gl.RED, gl.FLOAT, f.r)
    gl.uniform1i(at(key), unit)
    gl.uniform4fv(at(`b${key}`), box)
  }
  load(0, 'A', ali, 900)
  load(1, 'N', name, 1800)
  const u = Object.fromEntries(
    ['pA', 'pN', 'size', 'm', 'v', 'px', 't', 'inA', 'inN', 'reach', 'ink', 'second', 'cross_'].map((k) => [k, at(k)]),
  )

  // ?still&at=1.2 shows one moment of the arrival, for checking.
  const moment = Number(new URLSearchParams(window.location.search).get('at')) || 60
  let visible = true
  let dirty = true
  let raf = 0
  let born = 0
  let last = 0
  let pointer: number[] | null = null
  const m = [0, 0]
  const v = [0, 0]

  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    const next = [e.clientX - r.left, e.clientY - r.top]
    if (pointer)
      for (const i of [0, 1]) v[i] = Math.max(-46, Math.min(46, v[i] + (next[i] - pointer[i]) * 0.32))
    pointer = next
    m[0] = next[0]
    m[1] = next[1]
  }
  if (!still) window.addEventListener('pointermove', move, { passive: true })

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h || !visible) return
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
    if (still && !dirty) return
    const age = still ? moment : (now - born) / 1000
    for (const i of [0, 1]) v[i] *= Math.exp(-dt * 3.2)

    const phone = w <= 640
    const ratio = (ali.b[2] - ali.b[0]) / (ali.b[3] - ali.b[1])
    const tall = phone ? Math.min(h * 0.43, (w * 0.8) / ratio) : Math.min(h * 0.8, (w * 0.5) / ratio)
    const cx = w * (phone ? 0.5 : 0.6)
    const cy = h * (phone ? 0.35 : 0.49)
    const wide = phone ? w - 48 : Math.min(w * 0.66, h * 1.3)

    gl.viewport(0, 0, cw, ch)
    gl.uniform3fv(u.pA, place(ali, cx, cy, tall * ratio))
    gl.uniform3fv(u.pN, place(name, cx, cy + tall * 0.02, wide))
    gl.uniform2f(u.size, cw, ch)
    gl.uniform2fv(u.m, m)
    gl.uniform2fv(u.v, v)
    gl.uniform1f(u.px, 1 / dpr)
    gl.uniform1f(u.t, still ? 0 : age)
    gl.uniform1f(u.inA, ease(age / 1.7))
    gl.uniform1f(u.inN, ease((age - 0.7) / 1.8))
    gl.uniform1f(u.reach, Math.min(w, h) * 0.2)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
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
      gl.uniform3fv(u.ink, hex(tone.ink))
      gl.uniform3fv(u.second, hex(tone.second))
      gl.uniform3fv(u.cross_, hex(tone.cross))
      dirty = true
    },
    destroy() {
      cancelAnimationFrame(raf)
      watch.disconnect()
      window.removeEventListener('pointermove', move)
    },
  }
}
