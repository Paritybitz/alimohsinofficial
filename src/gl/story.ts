/**
 * How Ali works, told by one pile of cubes (Ali, 2026-12-28: "a webgl use of
 * creating a workflow that seems super intuitive from the client's
 * perspective, not technical"). The same cubes are a small shop, then the
 * messages that eat the owner's time, then a full week plan, then the shop
 * with its lights on. The scroll moves the story; nothing moves by itself.
 */
import { hex } from './engine'

const VERT = `#version 300 es
layout(location=0) in vec3 corner;layout(location=1) in vec3 normal;
layout(location=2) in vec4 a;layout(location=3) in vec4 b;layout(location=4) in vec2 r;
uniform float m,ca,cb,yaw,pitch,zoom,shade;uniform vec2 off,size;uniform vec3 pal[5];
out vec3 col;out vec2 uv;out float alpha;
vec3 pick(float w){return pal[int(floor(w))];}
void main(){
  // each cube leaves a little after the one before it
  float k=clamp(m*1.7-r.x*.7,0.,1.);k=k*k*(3.-2.*k);
  float up=sin(k*3.14159);
  vec3 p=mix(a.xyz,b.xyz,k);
  p+=vec3(sin(r.y*40.)*2.2,1.6+3.*r.y,cos(r.x*31.)*2.2)*up;
  float s=mix(ca*fract(a.w),cb*fract(b.w),k)*(1.-.35*up)*1.04;
  float t=up*(r.y-.5)*5.;
  mat3 turn=mat3(cos(t),sin(t),0.,-sin(t),cos(t),0.,0.,0.,1.);
  vec3 q=p+turn*corner*s,n=turn*normal;
  if(shade>.5)q=vec3(q.x+(q.y+7.2)*.3,-7.2,q.z-(q.y+7.2)*.18);
  float cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
  q=vec3(cy*q.x+sy*q.z,q.y,-sy*q.x+cy*q.z);
  q=vec3(q.x,cp*q.y-sp*q.z,sp*q.y+cp*q.z);
  float d=46.-q.z;
  vec2 xy=q.xy*zoom/d;
  gl_Position=vec4((xy*vec2(size.y/size.x,1.)+off)*d,(d-30.)/40.*d,d);
  vec3 c=mix(pick(a.w),pick(b.w),step(.5,k));
  float light=n.y>.5?1.06:abs(n.x)>.5?.66:n.y<-.5?.5:.88;
  col=shade>.5?vec3(0.):c*mix(light,.9,up*.6);
  uv=corner.xy*normal.z+corner.xz*normal.y+corner.zy*normal.x;alpha=1.;
  if(s<.02)gl_Position=vec4(9,9,9,1);
}`
const FRAG = `#version 300 es
precision highp float;in vec3 col;in vec2 uv;in float alpha;uniform float shade;uniform vec3 ground;out vec4 o;
void main(){if(shade>.5){o=vec4(ground,1.);return;}
vec2 e=abs(uv)*2.;float edge=smoothstep(.84,.98,max(e.x,e.y));o=vec4(col*(1.-.1*edge),1.);}`

const CREAM = 0
const BLUE = 1
const GOLD = 2
const NAVY = 3
const PALE = 4

type Cube = [x: number, y: number, z: number, color: number]
interface Shape {
  cubes: Cube[]
  /** Size of one cube in the scene. */
  cell: number
}

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

/** A small shop on its own block of pavement. `lit`: the lights are on, with a tick over the roof. */
function shop(lit: boolean): Shape {
  const c: Cube[] = []
  for (let x = -12; x <= 12; x++) for (let z = -8; z <= 11; z++) c.push([x, -1, z, NAVY])
  for (let y = 0; y <= 13; y++)
    for (let x = -9; x <= 9; x++)
      for (let z = -6; z <= 6; z++) {
        if (Math.abs(x) !== 9 && Math.abs(z) !== 6) continue
        let k = CREAM
        const glass = lit ? GOLD : PALE
        if (z === 6 && x >= 3 && x <= 6 && y <= 5) k = x === 6 && y === 3 ? GOLD : BLUE
        else if (z === 6 && x >= -7 && x <= 0 && y >= 2 && y <= 5) k = x === -4 || x === -3 ? CREAM : glass
        else if (Math.abs(x) === 9 && z >= -3 && z <= 3 && y >= 3 && y <= 6) k = z === 0 ? CREAM : glass
        if (y >= 13) k = BLUE
        c.push([x, y, z, k])
      }
  for (let x = -8; x <= 8; x++) for (let z = -5; z <= 5; z++) c.push([x, 12, z, NAVY])
  // the awning
  for (let x = -9; x <= 9; x++)
    for (const [y, z] of [
      [10, 7],
      [9, 8],
      [9, 9],
      [8, 9],
    ])
      c.push([x, y, z, Math.floor((x + 9) / 2) % 2 ? CREAM : GOLD])
  // a small tree
  for (let y = 0; y < 3; y++) c.push([-11, y, 9, CREAM])
  for (let x = -12; x <= -10; x++) for (let z = 8; z <= 10; z++) for (let y = 3; y <= 5; y++) c.push([x, y, z, BLUE])
  if (lit)
    for (const [x, y] of [[-4, 19], [-3, 18], [-2, 17], [-1, 18], [0, 19], [1, 20], [2, 21], [3, 22]])
      for (const dy of [0, 1]) for (const z of [0, 1]) c.push([x, y + dy, z, GOLD])
  return { cubes: c.map(([x, y, z, k]) => [x, y - (lit ? 9 : 6.5), z, k]), cell: lit ? 0.62 : 0.7 }
}

/** The phone, and the messages that pile up around it. */
function messages(): Shape {
  const c: Cube[] = []
  for (let x = -5; x <= 5; x++)
    for (let y = -10; y <= 10; y++) {
      if (Math.abs(x) === 5 && Math.abs(y) === 10) continue
      const edge = Math.abs(x) === 5 || Math.abs(y) >= 9
      c.push([x, y, 0, edge ? CREAM : NAVY])
      c.push([x, y, -1, CREAM])
    }
  const bubble = (bx: number, by: number, z: number, color: number, tail: 1 | -1) => {
    const dots = color === GOLD ? NAVY : BLUE
    for (let x = 0; x < 11; x++)
      for (let y = 0; y < 6; y++) {
        if ((x === 0 || x === 10) && (y === 0 || y === 5)) continue
        c.push([bx + x, by + y, z, y === 3 && x % 3 === 2 ? dots : color])
        c.push([bx + x, by + y, z - 1, color])
      }
    const tx = tail > 0 ? bx + 8 : bx + 2
    c.push([tx, by - 1, z, color], [tx + tail, by - 1, z, color], [tx + tail, by - 2, z, color])
  }
  bubble(-17, 4, 3, GOLD, 1)
  bubble(7, 6, 3, CREAM, -1)
  bubble(-18, -7, 4, CREAM, 1)
  bubble(6, -3, 5, PALE, -1)
  bubble(8, -12, 3, CREAM, -1)
  // the speaker and the button, so it reads as a phone
  for (const x of [-1, 0, 1]) c.push([x, 9, 1, BLUE])
  c.push([0, -9, 1, BLUE])
  return { cubes: c, cell: 0.58 }
}

/** The week, planned. The one gap is filled. */
function week(): Shape {
  const c: Cube[] = []
  for (let x = -15; x <= 15; x++) for (let y = -10; y <= 10; y++) c.push([x, y, 0, y >= 8 ? BLUE : NAVY])
  for (let d = 0; d < 7; d++)
    for (let r = 0; r < 4; r++) {
      const gap = d === 2 && r === 2
      for (let x = 0; x < 3; x++)
        for (let y = 0; y < 3; y++) {
          c.push([-13 + d * 4 + x, 4 - r * 4 + y, 1, gap ? GOLD : (d * 3 + r * 5) % 4 === 0 ? PALE : CREAM])
          if (gap) c.push([-13 + d * 4 + x, 4 - r * 4 + y, 2, GOLD], [-13 + d * 4 + x, 4 - r * 4 + y, 3, GOLD])
        }
    }
  for (const x of [-9, 9]) for (const y of [9, 10, 11, 12]) c.push([x, y, 1, CREAM])
  return { cubes: c, cell: 0.64 }
}

export interface Story {
  setColors(ground: string): void
  destroy(): void
}

export function createStory(canvas: HTMLCanvasElement, still: boolean): Story | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })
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
  const at = (k: string) => gl.getUniformLocation(p, k)
  const u = Object.fromEntries(
    ['m', 'ca', 'cb', 'yaw', 'pitch', 'zoom', 'shade', 'off', 'size', 'pal', 'ground'].map((k) => [k, at(k)]),
  )

  // One cube: 6 faces, 2 triangles each.
  const cube: number[] = []
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1]) {
      const n = [0, 0, 0]
      n[axis] = side
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        const v = [0, 0, 0]
        v[axis] = side / 2
        v[(axis + 1) % 3] = i / 2
        v[(axis + 2) % 3] = j / 2
        cube.push(...v, ...n)
      }
    }
  const buffer = (data: number[]) => {
    const b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    return b
  }
  buffer(cube)
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12)
  }

  const shapes = [shop(false), messages(), week(), shop(true)]
  const count = Math.max(...shapes.map((s) => s.cubes.length))
  const packed = shapes.map((s) => {
    // Left cubes stay left, so the pile pours over instead of exploding.
    const sorted = s.cubes.map((c, i) => ({ c, o: c[0] * s.cell + hash(i) * 5 })).sort((a, b) => a.o - b.o)
    const data: number[] = []
    for (let i = 0; i < count; i++) {
      const j = Math.floor((i * sorted.length) / count)
      // Fewer cubes than places: the extra ones hide inside their neighbour.
      const twin = i > 0 && Math.floor(((i - 1) * sorted.length) / count) === j
      const [x, y, z, k] = sorted[j].c
      data.push(x * s.cell, y * s.cell, z * s.cell, k + (twin ? 0 : 0.99))
    }
    return data
  })
  // Before the shop: loose pixels, like the last ones of his name.
  const loose = packed[0].map((v, i) => {
    const c = Math.floor(i / 4)
    if (i % 4 === 3) return Math.floor(v) + (hash(c + 5) > 0.88 ? 0.6 : 0)
    return (hash(c + (i % 4) * 991) - 0.5) * [64, 44, 34][i % 4]
  })
  const buffers = [loose, ...packed].map(buffer)
  const cells = [0.8, ...shapes.map((s) => s.cell)]
  buffer(Array.from({ length: count * 2 }, (_, i) => hash(i * 3 + 1)))
  gl.enableVertexAttribArray(4)
  gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 8, 0)
  for (const i of [2, 3, 4]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribDivisor(i, 1)
  }

  const aim = [0, 0]
  const cam = [0, 0]
  let raf = 0
  let last = 0
  let dirty = true
  let seen = -1
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    aim[0] = e.clientX / window.innerWidth - 0.5
    aim[1] = e.clientY / window.innerHeight - 0.5
  }
  if (!still) window.addEventListener('pointermove', move, { passive: true })

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const top = canvas.getBoundingClientRect().top
    if (!w || !h || top > h || top < -h) return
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
    // Site.tsx writes the place in the story: -1 to 0 on the way in, then 0 to 3.
    let go = Number(canvas.closest<HTMLElement>('.story')?.dataset.go) || 0
    if (still) go = Math.max(0, Math.round(go))
    for (const i of [0, 1]) cam[i] += (aim[i] - cam[i]) * (1 - Math.exp(-dt * 4))
    if (!dirty && go === seen && Math.abs(aim[0] - cam[0]) + Math.abs(aim[1] - cam[1]) < 0.001) return
    seen = go
    dirty = false

    const step = Math.min(3, Math.floor(go + 1))
    const part = go + 1 - step
    // A pause on each picture, then the change.
    const m = step === 0 ? Math.min(1, Math.max(0, (part - 0.3) / 0.62)) : Math.min(1, Math.max(0, (part - 0.3) / 0.45))
    for (const [slot, i] of [
      [2, step],
      [3, step + 1],
    ]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i])
      gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 16, 0)
    }
    const phone = w <= 768
    // The shop is seen from its corner, the messages and the week more from the front.
    const turns = [-1, -0.62, -0.3, 0.34, -0.5]
    const tips = [0.5, 0.42, 0.12, 0.2, 0.34]
    const ease = m * m * (3 - 2 * m)
    const mix = (t: number[]) => t[step] + (t[step + 1] - t[step]) * ease
    gl.viewport(0, 0, cw, ch)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.uniform1f(u.m, m)
    gl.uniform1f(u.ca, cells[step])
    gl.uniform1f(u.cb, cells[step + 1])
    gl.uniform1f(u.yaw, mix(turns) + (part - 0.5) * 0.16 + cam[0] * 0.5)
    gl.uniform1f(u.pitch, mix(tips) + cam[1] * 0.25)
    gl.uniform1f(u.zoom, phone ? Math.min(3.1, (w / h) * 3.6) : Math.min(3.35, (w / h) * 2.1))
    gl.uniform2f(u.off, phone ? 0 : 0.42, phone ? 0.24 : 0.05)
    gl.uniform2f(u.size, w, h)
    for (const shade of step === 0 && m < 0.9 ? [0] : [1, 0]) {
      gl.uniform1f(u.shade, shade)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count)
    }
  }
  raf = requestAnimationFrame(frame)

  return {
    setColors(ground) {
      const g = hex(ground)
      gl.uniform3fv(u.pal, ['#f3f0e6', '#4f7fe0', '#f2b13e', '#2b4684', '#a9c4fb'].flatMap((c) => [...hex(c)]))
      gl.uniform3fv(u.ground, g.map((v) => v * 0.72))
      dirty = true
    },
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
    },
  }
}
