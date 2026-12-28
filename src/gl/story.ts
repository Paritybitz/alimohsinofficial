/**
 * How Ali works, told by one pile of cubes: a small business, the busywork
 * that rains on it, one friendly machine that clears it, and the business
 * grown into a skyline. For any business, not one use case (Ali, 2026-12-28:
 * "think more impactful and broader"). The scroll moves the story; nothing
 * moves by itself.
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

/** The small business: walls, a door, windows, an awning. y = 0 is the pavement. */
function shop(lit: boolean): Cube[] {
  const c: Cube[] = []
  const glass = lit ? GOLD : PALE
  for (let y = 0; y <= 13; y++)
    for (let x = -9; x <= 9; x++)
      for (let z = -6; z <= 6; z++) {
        if (Math.abs(x) !== 9 && Math.abs(z) !== 6) continue
        let k = CREAM
        if (z === 6 && x >= 3 && x <= 6 && y <= 5) k = x === 6 && y === 3 ? GOLD : BLUE
        else if (z === 6 && x >= -7 && x <= 0 && y >= 2 && y <= 5) k = x === -4 || x === -3 ? CREAM : glass
        else if (Math.abs(x) === 9 && z >= -3 && z <= 3 && y >= 3 && y <= 6) k = z === 0 ? CREAM : glass
        if (y >= 13) k = BLUE
        c.push([x, y, z, k])
      }
  for (let x = -8; x <= 8; x++) for (let z = -5; z <= 5; z++) c.push([x, 12, z, NAVY])
  for (let x = -9; x <= 9; x++)
    for (const [y, z] of [
      [10, 7],
      [9, 8],
      [9, 9],
      [8, 9],
    ])
      c.push([x, y, z, Math.floor((x + 9) / 2) % 2 ? CREAM : GOLD])
  return c
}

const slab = (x0: number, x1: number, z0: number, z1: number): Cube[] => {
  const c: Cube[] = []
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) c.push([x, -1, z, NAVY])
  return c
}

const tree = (x0: number, z0: number): Cube[] => {
  const c: Cube[] = []
  for (let y = 0; y < 3; y++) c.push([x0, y, z0, CREAM])
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) for (let y = 3; y <= 5; y++) c.push([x0 + x, y, z0 + z, BLUE])
  return c
}

const move = (c: Cube[], dx: number, dy: number, dz: number): Cube[] => c.map(([x, y, z, k]) => [x + dx, y + dy, z + dz, k])

/** Flat pictures of work, two cubes thick. One letter = one cube, top row first. */
const INKS: Record<string, number> = { c: CREAM, b: BLUE, g: GOLD, n: NAVY, p: PALE }
const picture = (rows: string[]): Cube[] => {
  const c: Cube[] = []
  rows.forEach((row, r) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return
      const y = rows.length - 1 - r
      c.push([x, y, 0, INKS[ch]], [x, y, -1, ch === 'n' || ch === 'b' ? CREAM : INKS[ch]])
    }),
  )
  return c
}
const MAIL = picture(['bcccccccccccb', 'cbcccccccccbc', 'ccbcccccccbcc', 'cccbcccccbccc', 'ccccbcccbcccc', 'cccccbbbccccc', 'ccccccccccccc', 'ccccccccccccc', 'ccccccccccccc'])
const BILL = picture(['ccccccccc', 'cbbbbcccc', 'ccccccccc', 'cppppcppc', 'ccccccccc', 'cppppcppc', 'ccccccccc', 'cppppcppc', 'ccccccccc', 'cccccgggc', 'cccccgggc', 'ccccccccc'])
const CALL = picture(['.ggggggggg.', 'ggggggggggg', 'ggnnggggggg', 'ggnnngggggg', 'ggnnggggggg', 'gggnngggggg', 'ggggnnggngg', 'gggggnnnnng', 'ggggggnnngg', 'ggggggggggg', '.ggggggggg.'])
const CHAT = picture(['.ppppppppp.', 'ppppppppppp', 'ppnppnppnpp', 'ppppppppppp', 'ppppppppppp', '.ppppppppp.', '..pp.......', '..p........'])
const DATE = picture(['..c.....c..', 'bbcbbbbbcbb', 'bbbbbbbbbbb', 'ccccccccccc', 'cppcppcppcc', 'cppcppcppcc', 'ccccccccccc', 'cppcggcppcc', 'cppcggcppcc', 'ccccccccccc'])
const DONE = picture(['ggggggggg', 'ggggggggg', 'gggggggng', 'ggggggnng', 'gnggggngg', 'gnnggnngg', 'ggnnnnggg', 'gggnngggg', 'ggggggggg'])

function start(): Shape {
  return { cubes: move([...slab(-12, 12, -8, 11), ...shop(false), ...tree(-11, 9)], 0, -6.5, 0), cell: 0.7 }
}

/** The same business, small now, under everything that lands on it. */
function storm(): Shape {
  const c = [...move([...slab(-12, 12, -8, 11), ...shop(false), ...tree(-11, 9)], 0, -17, 0)]
  const rain: [Cube[], number, number, number][] = [
    [MAIL, -23, 11, 2],
    [CALL, -8, 11, 5],
    [BILL, 6, 11, 0],
    [CHAT, 16, 8, 4],
    [DATE, -19, -2, 6],
    [BILL, -25, -16, 3],
    [MAIL, 1, 1, 9],
    [CHAT, -10, 0, 3],
    [DATE, 15, -4, 7],
    [CALL, 16, -16, 5],
  ]
  for (const [icon, x, y, z] of rain) c.push(...move(icon, x, y, z))
  return { cubes: c, cell: 0.42 }
}

/** One friendly machine: the mess goes in on the left, done comes out on the right. */
function machine(): Shape {
  const c: Cube[] = []
  // the belt
  for (let x = -25; x <= 25; x++)
    for (let z = -4; z <= 5; z++) c.push([x, -11, z, z === 5 || z === -4 ? CREAM : (x + 50) % 4 < 2 ? NAVY : BLUE])
  for (const x of [-22, 0, 22]) for (const z of [-3, 4]) for (let y = -16; y <= -12; y++) c.push([x, y, z, CREAM])
  // the machine, with a face
  for (let x = -8; x <= 8; x++)
    for (let y = -10; y <= 11; y++)
      for (let z = -6; z <= 7; z++) {
        if (Math.abs(x) !== 8 && y !== 11 && z !== -6 && z !== 7) continue
        if ((Math.abs(x) === 8 ? 1 : 0) + (y === 11 ? 1 : 0) + (z === 7 || z === -6 ? 1 : 0) > 2) continue
        const mouth = Math.abs(x) === 8 && y <= 1 && z >= -4 && z <= 5
        if (mouth) {
          c.push([x - Math.sign(x), y, z, NAVY])
          continue
        }
        let k = y >= 10 || y <= -9 ? BLUE : CREAM
        if (z === 7) {
          if (Math.abs(x) <= 6 && y >= -2 && y <= 8) k = NAVY
          if ((Math.abs(x) === 3 || Math.abs(x) === 4) && y >= 3 && y <= 6) k = GOLD
          if ((Math.abs(x) === 3 && y === 1) || (Math.abs(x) <= 2 && y === 0)) k = GOLD
          if (y === -6 && [-4, -1, 2].includes(x)) k = x === 2 ? GOLD : BLUE
          if (y === -6 && [-3, 0, 3].includes(x)) k = x === 3 ? GOLD : BLUE
        }
        c.push([x, y, z, k])
      }
  for (let y = 12; y <= 15; y++) c.push([0, y, 0, CREAM])
  for (const x of [-1, 0, 1]) for (const y of [16, 17, 18]) for (const z of [-1, 0, 1]) c.push([x, y, z, GOLD])
  // in: a mess
  c.push(...move(MAIL, -25, -10, 4), ...move(BILL, -20, -4, 0), ...move(CHAT, -26, 1, 2), ...move(DATE, -21, 9, 3))
  // out: done, in a row
  c.push(...move(DONE, 10, -10, 1), ...move(DONE, 20, -10, 1), ...move(DONE, 15, -1, 1))
  return { cubes: c, cell: 0.4 }
}

/** One building of the skyline: walls and lit windows only. */
const tower = (w: number, h: number, d: number, wall: number, glass: number): Cube[] => {
  const c: Cube[] = []
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++)
      for (let z = 0; z < d; z++) {
        const side = x === 0 || x === w - 1
        const face = z === 0 || z === d - 1
        const roof = y === h - 1
        if (!side && !face && !roof) continue
        const along = face ? x : z
        const pane = !roof && !(side && face) && y % 4 > 1 && y > 2 && along % 3 !== 0
        c.push([x, y, z, roof ? BLUE : pane ? (hash(Math.floor(along / 3) * 7 + Math.floor(y / 4) * 13 + w * 3 + (face ? 0 : 5)) > 0.2 ? glass : PALE) : wall])
      }
  return c
}

/** The same business, lit, with everything it grew into behind it. */
function skyline(): Shape {
  const c = [
    ...slab(-24, 24, -12, 13),
    ...move(shop(true), -13, 0, 3),
    ...move(tower(13, 20, 11, CREAM, GOLD), -3, 0, -5),
    ...move(tower(13, 33, 13, CREAM, GOLD), 11, 0, -9),
    ...move(tower(11, 25, 7, NAVY, GOLD), -17, 0, -12),
    ...tree(-23, 10),
    ...tree(3, 10),
    ...tree(21, 10),
  ]
  // the flag on the highest roof
  for (let y = 33; y <= 41; y++) c.push([17, y, -3, CREAM])
  for (let x = 18; x <= 23; x++) for (let y = 37; y <= 41; y++) if (x < 23 || y !== 39) c.push([x, y, -3, GOLD])
  return { cubes: move(c, 0, -18, 0), cell: 0.42 }
}

export interface Story {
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

  const shapes = [start(), storm(), machine(), skyline()]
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

  // The shadow on navy, and on white from the third picture on.
  const GROUNDS = ['#0e1a36', '#dfe4ee'].map(hex)
  let day = 0
  gl.uniform3fv(u.ground, GROUNDS[0])
  gl.uniform3fv(u.pal, ['#f3f0e6', '#4f7fe0', '#f2b13e', '#2b4684', '#a9c4fb'].flatMap((c) => [...hex(c)]))

  const aim = [0, 0]
  const cam = [0, 0]
  let raf = 0
  let last = 0
  let dirty = true
  let seen = -1
  const point = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    aim[0] = e.clientX / window.innerWidth - 0.5
    aim[1] = e.clientY / window.innerHeight - 0.5
  }
  if (!still) window.addEventListener('pointermove', point, { passive: true })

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
    const place = canvas.closest<HTMLElement>('.story')?.dataset
    let go = Number(place?.go) || 0
    const want = Number(place?.step) >= 2 ? 1 : 0
    if (day !== want) {
      // As long as the background takes in globals.css.
      day = still ? want : want ? Math.min(1, day + dt / 0.5) : Math.max(0, day - dt / 0.5)
      gl.uniform3fv(u.ground, GROUNDS[0].map((v, i) => v + (GROUNDS[1][i] - v) * day))
      dirty = true
    }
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
    // The buildings are seen from their corner, the storm and the machine more from the front.
    const turns = [-1, -0.62, -0.28, -0.3, -0.55]
    const tips = [0.5, 0.42, 0.14, 0.2, 0.3]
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
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', point)
    },
  }
}
