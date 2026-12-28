import * as GLSL from './shaders'
import { makeFibreCanvas } from './paper'

/**
 * The ink engine: one fixed WebGL2 canvas behind the page.
 *
 * - Paper: fibres and grain that scroll with the page.
 * - Water: a stable-fluids simulation the pointer stirs. Ink is dropped on it
 *   suminagashi-style (concentric rings that push each other outwards): on
 *   load in front of the man on the cliff, where the visitor taps, and now
 *   and then on its own.
 * - Planes: images, the cliff drawing and ensō circles, drawn where their
 *   DOM placeholders are (see InkImage). Images arrive through an ink-bleed
 *   edge and stay as an ink wash until hovered, when colour floods in
 *   through rings.
 *
 * Everything degrades: no float render targets → rings without currents;
 * no WebGL2 → the DOM images and CSS paper stay visible.
 */

/** Calm page (2026-12-11): no leaves, no ink rings unless touched. */
const SHOW_LEAVES = false
const NO_AUTO_INK = true

export type PlaneKind = 'photo' | 'ink' | 'enso' | 'title' | 'field'

export interface PlaneOptions {
  kind: PlaneKind
  src?: string
  seed?: number
  opacity?: number
  /** Seconds for the arrival. */
  duration?: number
  /** Seconds to wait after first coming into view. */
  delay?: number
  /** Arrive at once, without waiting to be scrolled into view (the hero). */
  immediate?: boolean
  /** Photos: 'wash' prints them in ink until hover; 'color' keeps people natural. */
  tone?: 'wash' | 'color'
  /** A paper border around the picture, as a share of the short side (prints). */
  mat?: number
  /** Keep the pixel effects off the middle (photos of people). Default: on for tone 'color'. */
  gentle?: boolean
}

interface Leaf {
  x: number
  y: number
  depth: number
  vx: number
  vy: number
  angle: number
  spin: number
  turn: number
  turnSpeed: number
  size: number
  kind: 0 | 1
  phase: number
  seed: number
  alpha: number
  /** Fades the leaf while it passes behind text. */
  clear: number
  /** Seconds since it settled on the water, or -1 while it is falling. */
  settled: number
}

type RGB = [number, number, number]
export type ThemeName = 'light' | 'dark'

export const hex = (value: string): RGB => {
  const n = parseInt(value.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export const PALETTE: Record<ThemeName, { paper: RGB; ink: RGB; second: RGB; accent: RGB; dark: number }> = {
  light: { paper: hex('#f3f0e6'), ink: hex('#0b0b0a'), second: hex('#f2b340'), accent: hex('#2a5fd0'), dark: 0 },
  dark: { paper: hex('#0f0f0e'), ink: hex('#e8e3d5'), second: hex('#f2b340'), accent: hex('#8fb2ff'), dark: 1 },
}

/** The colour fields (Partner, Book a call): navy in both themes. */
export const FIELD: RGB = hex('#13244b')

interface Target {
  tex: WebGLTexture
  fb: WebGLFramebuffer
  w: number
  h: number
}

interface Double {
  read: Target
  write: Target
  swap(): void
}

interface Plane {
  el: HTMLElement
  opts: Required<Omit<PlaneOptions, 'src' | 'gentle'>> & { src?: string; gentle?: boolean }
  tex: WebGLTexture | null
  imageAspect: number
  ready: boolean
  started: boolean
  wait: number
  progress: number
  hover: number
  hoverTarget: number
  mouse: [number, number]
  /** Loose pixels: x, y, vx, vy, u, v, life, maxLife, size per particle. */
  dust: Float32Array
  dustCount: number
  dustCarry: number
  /** A playing video whose frames are this plane's texture. */
  video: HTMLVideoElement | null
  cleanup: () => void
}

const DUST_STRIDE = 9
const DUST_MAX = 160

interface DropRun {
  x: number
  y: number
  count: number
  done: number
  next: number
  interval: number
  radius: number
  ink: number
}

class Program {
  readonly program: WebGLProgram
  private readonly locations = new Map<string, WebGLUniformLocation | null>()
  private readonly gl: WebGL2RenderingContext

  constructor(gl: WebGL2RenderingContext, vertex: string, fragment: string, attributes: Record<string, number> = {}) {
    this.gl = gl
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) ?? 'shader compile failed')
      }
      return shader
    }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment))
    gl.bindAttribLocation(program, 0, 'aPos')
    for (const [name, location] of Object.entries(attributes)) gl.bindAttribLocation(program, location, name)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'program link failed')
    }
    this.program = program
  }

  use() {
    this.gl.useProgram(this.program)
    return this
  }

  private loc(name: string) {
    if (!this.locations.has(name)) this.locations.set(name, this.gl.getUniformLocation(this.program, name))
    return this.locations.get(name)!
  }

  f(name: string, ...v: number[]) {
    const l = this.loc(name)
    if (v.length === 1) this.gl.uniform1f(l, v[0])
    else if (v.length === 2) this.gl.uniform2f(l, v[0], v[1])
    else if (v.length === 3) this.gl.uniform3f(l, v[0], v[1], v[2])
    else this.gl.uniform4f(l, v[0], v[1], v[2], v[3])
    return this
  }

  i(name: string, v: number) {
    this.gl.uniform1i(this.loc(name), v)
    return this
  }
}

const rand = Math.random
const STILL = typeof location !== 'undefined' && new URLSearchParams(location.search).has('still')

export class InkEngine {
  private readonly gl: WebGL2RenderingContext
  private readonly floatTargets: boolean
  private readonly programs: Record<string, Program>
  private readonly fibre: WebGLTexture
  private readonly blank: WebGLTexture
  private velocity!: Double
  private dye!: Double
  private pressure!: Double
  private divergence!: Target
  private curl!: Target
  private simAspect = 0

  private dpr = 1
  private cssW = 1
  private cssH = 1
  private time = 0
  private theme = PALETTE.light
  private readonly planes = new Set<Plane>()
  private readonly runs: DropRun[] = []
  private readonly leaves: Leaf[] = []
  private pointer = { x: -9999, y: -9999, vx: 0, vy: 0 }
  private splats: { x: number; y: number; dx: number; dy: number; r?: number }[] = []
  private readonly swirls: { x: number; y: number; r: number; s: number; t0: number; dur: number; dir: number }[] = []
  private lastPointer: { x: number; y: number } | null = null
  private nextAmbient = 6
  private nextCurrent = 0
  private lost = false
  private readonly reduced: boolean
  private readonly coarse: boolean
  private readonly detach: () => void
  private readonly canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('WebGL2 unavailable')
    this.gl = gl
    this.floatTargets = !!gl.getExtension('EXT_color_buffer_float')
    gl.getExtension('OES_texture_float_linear')

    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.coarse = matchMedia('(pointer: coarse)').matches

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    this.programs = {
      splat: new Program(gl, GLSL.SIM_VERT, GLSL.SPLAT),
      advect: new Program(gl, GLSL.SIM_VERT, GLSL.ADVECT),
      divergence: new Program(gl, GLSL.SIM_VERT, GLSL.DIVERGENCE),
      curl: new Program(gl, GLSL.SIM_VERT, GLSL.CURL),
      vorticity: new Program(gl, GLSL.SIM_VERT, GLSL.VORTICITY),
      pressure: new Program(gl, GLSL.SIM_VERT, GLSL.PRESSURE),
      gradient: new Program(gl, GLSL.SIM_VERT, GLSL.GRADIENT),
      scale: new Program(gl, GLSL.SIM_VERT, GLSL.SCALE),
      drop: new Program(gl, GLSL.SIM_VERT, GLSL.DROP),
      paper: new Program(gl, GLSL.SCREEN_VERT, GLSL.PAPER),
      plane: new Program(gl, GLSL.PLANE_VERT, GLSL.PLANE),
      leaf: new Program(gl, GLSL.LEAF_VERT, GLSL.LEAF),
      dust: this.dustProgram(gl),
    }

    this.blank = this.texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST)
    gl.bindTexture(gl.TEXTURE_2D, this.blank)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))

    this.fibre = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.fibre)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeFibreCanvas())
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)

    this.resize()

    const onResize = () => this.resize()
    const onMove = (e: PointerEvent) => this.onPointerMove(e)
    const onDown = (e: PointerEvent) => this.onPointerDown(e)
    const onLeave = () => (this.lastPointer = null)
    const onLost = (e: Event) => {
      e.preventDefault()
      this.lost = true
      document.documentElement.classList.remove('gl')
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('webglcontextlost', onLost)
    this.detach = () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
    }
  }

  private dustVao!: WebGLVertexArrayObject
  private dustBuffer!: WebGLBuffer
  private dustUpload = new Float32Array(DUST_MAX * 6)
  private windX = 30

  private dustProgram(gl: WebGL2RenderingContext) {
    const prog = new Program(gl, GLSL.DUST_VERT, GLSL.DUST, { aUv: 1, aMeta: 2 })
    this.dustVao = gl.createVertexArray()!
    this.dustBuffer = gl.createBuffer()!
    gl.bindVertexArray(this.dustVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dustBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, this.dustUpload.byteLength, gl.DYNAMIC_DRAW)
    const stride = 6 * 4
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8)
    gl.enableVertexAttribArray(2)
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 16)
    gl.bindVertexArray(null)
    return prog
  }

  get ok() {
    return !this.lost
  }

  /* ── Setup ─────────────────────────────────────────────────── */

  private texture(w: number, h: number, internal: number, format: number, type: number, filter: number) {
    const gl = this.gl
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null)
    return tex
  }

  private target(w: number, h: number, linear = true): Target {
    const gl = this.gl
    const filter = linear ? gl.LINEAR : gl.NEAREST
    const tex = this.floatTargets
      ? this.texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, filter)
      : this.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, filter)
    const fb = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    return { tex, fb, w, h }
  }

  private double(w: number, h: number, previous?: Double): Double {
    const pair = { read: this.target(w, h), write: this.target(w, h) }
    if (previous) this.blit(previous.read, pair.read)
    return {
      get read() {
        return pair.read
      },
      get write() {
        return pair.write
      },
      swap() {
        const t = pair.read
        pair.read = pair.write
        pair.write = t
      },
    }
  }

  private release(t?: Target) {
    if (!t) return
    this.gl.deleteTexture(t.tex)
    this.gl.deleteFramebuffer(t.fb)
  }

  /** Copy one target into another of a different size. */
  private blit(from: Target, to: Target) {
    const p = this.programs.scale.use()
    this.bind(0, from.tex)
    p.i('uTexture', 0).f('value', 1).f('texelSize', 1 / to.w, 1 / to.h)
    this.draw(to)
  }

  private resize() {
    const gl = this.gl
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    // A hidden or collapsed window can report 0 × 0 for a moment.
    this.cssW = Math.max(1, window.innerWidth)
    this.cssH = Math.max(1, window.innerHeight)
    this.canvas.width = Math.round(this.cssW * this.dpr)
    this.canvas.height = Math.round(this.cssH * this.dpr)

    const aspect = this.cssW / this.cssH
    // Mobile URL bars change the height constantly; only rebuild the water
    // when the shape really changed.
    if (this.velocity && Math.abs(aspect - this.simAspect) / this.simAspect < 0.12) return
    this.simAspect = aspect

    const simH = 128
    const simW = Math.max(32, Math.round(simH * aspect))
    const dyeH = this.coarse ? 560 : 820
    const dyeW = Math.min(2048, Math.max(64, Math.round(dyeH * aspect)))

    const old = { v: this.velocity, d: this.dye, p: this.pressure }
    this.velocity = this.double(simW, simH, old.v)
    this.dye = this.double(dyeW, dyeH, old.d)
    this.pressure = this.double(simW, simH)
    this.release(this.divergence)
    this.release(this.curl)
    this.divergence = this.target(simW, simH, false)
    this.curl = this.target(simW, simH, false)
    for (const d of [old.v, old.d, old.p]) {
      if (!d) continue
      this.release(d.read)
      this.release(d.write)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  private bind(unit: number, tex: WebGLTexture) {
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
  }

  private draw(to: Target | null) {
    const gl = this.gl
    if (to) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb)
      gl.viewport(0, 0, to.w, to.h)
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  /* ── Input ─────────────────────────────────────────────────── */

  private onPointerMove(e: PointerEvent) {
    const p = { x: e.clientX, y: e.clientY }
    if (this.lastPointer) {
      this.pointer.vx = (p.x - this.lastPointer.x) * 60
      this.pointer.vy = (p.y - this.lastPointer.y) * 60
    }
    this.pointer.x = p.x
    this.pointer.y = p.y
    if (this.lastPointer && (e.pointerType === 'mouse' || e.pressure > 0 || this.coarse)) {
      const dx = p.x - this.lastPointer.x
      const dy = p.y - this.lastPointer.y
      if (Math.abs(dx) + Math.abs(dy) > 0.5) this.splats.push({ x: p.x, y: p.y, dx, dy })
    }
    this.lastPointer = p
  }

  private onPointerDown(e: PointerEvent) {
    this.lastPointer = { x: e.clientX, y: e.clientY }
    const target = e.target as Element | null
    if (target?.closest('a, button, input, textarea, select, video, dialog, label, [data-no-ink]')) return
    if (window.getSelection()?.toString()) return
    this.drop(e.clientX, e.clientY, { count: 8, radius: 0.026, ink: 0.85 })
  }

  /**
   * A small whirlpool at a point (css px): for `duration` seconds a ring of
   * tangential pushes turns the water around it, so ink rings dropped there
   * twist into a spiral (suminagashi stirred with a brush tip). dir 1 is
   * clockwise on screen, -1 the other way.
   */
  swirl(x: number, y: number, o: { radius?: number; strength?: number; duration?: number; dir?: number } = {}) {
    if (!this.floatTargets || this.reduced) return
    if (this.swirls.length > 5) this.swirls.shift()
    this.swirls.push({ x, y, r: o.radius ?? 26, s: o.strength ?? 6, t0: this.time, dur: o.duration ?? 1.5, dir: o.dir ?? 1 })
  }

  private runSwirls() {
    for (let i = this.swirls.length - 1; i >= 0; i--) {
      const w = this.swirls[i]
      const age = this.time - w.t0
      if (age > w.dur) {
        this.swirls.splice(i, 1)
        continue
      }
      const k = Math.sin((Math.PI * age) / w.dur) * w.s * w.dir // swells, then lets go
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2 + age * 2.2 * w.dir
        const c = Math.cos(a)
        const sn = Math.sin(a)
        // Screen y points down, so (-sin, cos) turns clockwise on screen.
        this.splats.push({ x: w.x + c * w.r, y: w.y + sn * w.r, dx: -sn * k, dy: c * k, r: 0.0011 })
      }
    }
  }

  /** Drop a run of ink and clear water at a point (css px). */
  drop(x: number, y: number, o: { count?: number; radius?: number; ink?: number; interval?: number } = {}) {
    if (this.runs.length > 6) this.runs.shift()
    this.runs.push({
      x: x / this.cssW,
      y: 1 - y / this.cssH,
      count: o.count ?? 8,
      done: 0,
      next: this.time,
      interval: o.interval ?? 0.075,
      radius: o.radius ?? 0.025,
      ink: o.ink ?? 0.8,
    })
  }

  setTheme(name: ThemeName) {
    this.theme = PALETTE[name]
  }

  /* ── Planes ────────────────────────────────────────────────── */

  register(el: HTMLElement, options: PlaneOptions): () => void {
    const plane: Plane = {
      el,
      opts: {
        seed: rand(),
        opacity: 1,
        duration: options.kind === 'enso' ? 2.2 : 1.6,
        tone: 'wash',
        mat: 0,
        delay: 0,
        immediate: false,
        ...options,
      },
      tex: null,
      imageAspect: 1,
      ready: options.kind === 'enso' || options.kind === 'field',
      started: false,
      wait: 0,
      // ?still in the URL shows everything at once (screenshots, slow machines).
      progress: this.reduced || STILL ? 1 : 0,
      hover: 0,
      hoverTarget: 0,
      mouse: [0.5, 0.5],
      dust: new Float32Array(DUST_MAX * DUST_STRIDE),
      dustCount: 0,
      dustCarry: 0,
      video: null,
      cleanup: () => {},
    }

    if (el instanceof HTMLVideoElement) {
      // Video: the texture is refreshed from the playing element every frame.
      const gl = this.gl
      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))
      plane.tex = tex
      plane.video = el
      const onReady = () => {
        if (!el.videoWidth) return
        plane.imageAspect = el.videoWidth / el.videoHeight
        plane.ready = true
      }
      if (el.readyState >= 2) onReady()
      else el.addEventListener('loadeddata', onReady, { once: true })
    } else if (options.src) {
      const image = new Image()
      image.decoding = 'async'
      image.src = options.src
      image
        .decode()
        .then(() => {
          if (!this.planes.has(plane)) return
          const gl = this.gl
          const tex = gl.createTexture()!
          gl.bindTexture(gl.TEXTURE_2D, tex)
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
          gl.generateMipmap(gl.TEXTURE_2D)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          plane.tex = tex
          plane.imageAspect = image.naturalWidth / image.naturalHeight
          plane.ready = true
        })
        .catch(() => {
          // Leave the DOM image visible for this one.
          el.classList.add('gl-fallback')
        })
    }

    if (options.kind === 'photo' || options.kind === 'field') {
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        plane.mouse = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
      }
      const enter = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        move(e)
        plane.hoverTarget = 1
      }
      const leave = () => (plane.hoverTarget = 0)
      const hoverRoot = (el.closest('[data-ink-hover]') as HTMLElement | null) ?? el
      hoverRoot.addEventListener('pointerenter', enter)
      hoverRoot.addEventListener('pointermove', move)
      hoverRoot.addEventListener('pointerleave', leave)
      plane.cleanup = () => {
        hoverRoot.removeEventListener('pointerenter', enter)
        hoverRoot.removeEventListener('pointermove', move)
        hoverRoot.removeEventListener('pointerleave', leave)
      }
    }

    this.planes.add(plane)
    return () => {
      plane.cleanup()
      if (plane.tex) this.gl.deleteTexture(plane.tex)
      this.planes.delete(plane)
    }
  }

  /* ── Frame ─────────────────────────────────────────────────── */

  frame(dt: number, scrollY: number, scrollVelocity: number) {
    if (this.lost) return
    const gl = this.gl
    dt = Math.min(dt, 1 / 30)
    this.time += dt
    gl.disable(gl.BLEND)

    const flowY = this.reduced ? 0 : Math.max(-2, Math.min(2, (scrollVelocity / this.cssH) * 0.45))
    if (!this.reduced) {
      this.runSwirls()
      this.applySplats()
      this.runDrops()
      this.ambient()
      this.step(dt, flowY)
    } else {
      this.splats = []
      this.runDrops()
    }

    this.renderPaper(scrollY)
    // Leaves drift between the paper and the images, never over a face.
    // Falling leaves are off (Ali, 2026-12-11: "too much going on").
    if (SHOW_LEAVES && !this.reduced) {
      this.updateLeaves(dt, scrollVelocity)
      this.renderLeaves()
    }
    this.renderPlanes(dt, scrollVelocity)
  }

  private applySplats() {
    if (!this.floatTargets) {
      this.splats = []
      return
    }
    const p = this.programs.splat.use()
    for (const s of this.splats.splice(0, 32)) {
      const force = 3200
      p.f('texelSize', 1 / this.velocity.read.w, 1 / this.velocity.read.h)
      this.bind(0, this.velocity.read.tex)
      p.i('uTarget', 0)
        .f('aspect', this.cssW / this.cssH)
        .f('point', s.x / this.cssW, 1 - s.y / this.cssH)
        .f('color', (s.dx / this.cssW) * force, (-s.dy / this.cssH) * force, 0)
        .f('radius', s.r ?? (this.coarse ? 0.0035 : 0.0022))
      this.draw(this.velocity.write)
      this.velocity.swap()
    }
    this.splats = []
  }

  private runDrops() {
    const p = this.programs.drop.use()
    const aspect = this.cssW / this.cssH
    for (const run of this.runs) {
      while (run.done < run.count && this.time >= run.next) {
        const ink = run.done % 2 === 0 ? run.ink * (0.78 + 0.22 * rand()) : 0
        const radius = run.radius * (0.8 + 0.4 * rand())
        this.bind(0, this.dye.read.tex)
        p.i('uDye', 0)
          .f('texelSize', 1 / this.dye.read.w, 1 / this.dye.read.h)
          .f('center', run.x + (rand() - 0.5) * 0.002, run.y + (rand() - 0.5) * 0.002)
          .f('radius', radius)
          .f('aspect', aspect)
          .f('value', ink)
          .f('soft', 1.4 / this.dye.read.h)
        this.draw(this.dye.write)
        this.dye.swap()
        run.done++
        run.next += run.interval * (0.8 + 0.4 * rand())
      }
    }
    for (let i = this.runs.length - 1; i >= 0; i--) if (this.runs[i].done >= this.runs[i].count) this.runs.splice(i, 1)
  }

  /** Areas where text sits; automatic drops stay out of them. */
  private textAreas: DOMRect[] = []

  setQuietAreas(rects: DOMRect[]) {
    this.textAreas = rects
  }

  private ambient() {
    // A slow, wandering current so the rings drift and marble on their own.
    if (this.floatTargets && this.time >= this.nextCurrent) {
      this.nextCurrent = this.time + 0.35
      const t = this.time * 0.07
      const x = this.cssW * (0.5 + 0.42 * Math.sin(t * 1.3 + 1.7))
      const y = this.cssH * (0.5 + 0.4 * Math.cos(t * 0.9))
      const angle = t * 2.1 + Math.sin(t * 3.7) * 1.5
      this.splats.push({ x, y, dx: Math.cos(angle) * 2.2, dy: Math.sin(angle) * 2.2 })
    }

    // No ink rings on their own (Ali, 2026-12-11: "too much going on"). Rings
    // come only from a touch.
    if (NO_AUTO_INK || this.time < this.nextAmbient) return
    this.nextAmbient = this.time + 9 + rand() * 7
    if (document.hidden) return
    // Pick a spot clear of the text, if there is one.
    let x = 0
    let y = 0
    for (let tries = 0; tries < 12; tries++) {
      x = this.cssW * (0.06 + rand() * 0.88)
      y = this.cssH * (0.1 + rand() * 0.8)
      const pad = 70
      const clear = !this.textAreas.some(
        (r) => x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad,
      )
      if (clear) break
      if (tries === 11) return
    }
    this.drop(x, y, {
      count: 5 + Math.floor(rand() * 4),
      radius: 0.014 + rand() * 0.01,
      ink: 0.55 + rand() * 0.25,
      interval: 0.11,
    })
  }

  private step(dt: number, flowY: number) {
    const gl = this.gl
    const P = this.programs
    const vel = this.velocity
    const simTexel: [number, number] = [1 / vel.read.w, 1 / vel.read.h]

    if (this.floatTargets) {
      P.curl.use().f('texelSize', ...simTexel)
      this.bind(0, vel.read.tex)
      P.curl.i('uVelocity', 0)
      this.draw(this.curl)

      P.vorticity.use().f('texelSize', ...simTexel)
      this.bind(0, vel.read.tex)
      this.bind(1, this.curl.tex)
      P.vorticity.i('uVelocity', 0).i('uCurl', 1).f('curl', 14).f('dt', dt)
      this.draw(vel.write)
      vel.swap()

      P.divergence.use().f('texelSize', ...simTexel)
      this.bind(0, vel.read.tex)
      P.divergence.i('uVelocity', 0)
      this.draw(this.divergence)

      P.scale.use().f('texelSize', ...simTexel)
      this.bind(0, this.pressure.read.tex)
      P.scale.i('uTexture', 0).f('value', 0.8)
      this.draw(this.pressure.write)
      this.pressure.swap()

      P.pressure.use().f('texelSize', ...simTexel)
      this.bind(1, this.divergence.tex)
      P.pressure.i('uDivergence', 1).i('uPressure', 0)
      for (let i = 0; i < 20; i++) {
        this.bind(0, this.pressure.read.tex)
        this.draw(this.pressure.write)
        this.pressure.swap()
      }

      P.gradient.use().f('texelSize', ...simTexel)
      this.bind(0, this.pressure.read.tex)
      this.bind(1, vel.read.tex)
      P.gradient.i('uPressure', 0).i('uVelocity', 1)
      this.draw(vel.write)
      vel.swap()

      P.advect.use().f('texelSize', ...simTexel)
      this.bind(0, vel.read.tex)
      P.advect
        .i('uVelocity', 0)
        .i('uSource', 0)
        .f('velTexel', ...simTexel)
        .f('flow', 0, 0)
        .f('dt', dt)
        .f('dissipation', 0.9)
      this.draw(vel.write)
      vel.swap()
    }

    // Ink: carried by the water, and drifting with the page as it scrolls.
    P.advect.use().f('texelSize', 1 / this.dye.read.w, 1 / this.dye.read.h)
    this.bind(0, this.floatTargets ? vel.read.tex : this.blank)
    this.bind(1, this.dye.read.tex)
    P.advect
      .i('uVelocity', 0)
      .i('uSource', 1)
      .f('velTexel', ...simTexel)
      .f('flow', 0, flowY)
      .f('dt', dt)
      .f('dissipation', 0.014)
    this.draw(this.dye.write)
    this.dye.swap()
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  private renderPaper(scrollY: number) {
    const t = this.theme
    const p = this.programs.paper.use()
    this.bind(0, this.dye.read.tex)
    this.bind(1, this.fibre)
    this.bind(2, this.floatTargets ? this.velocity.read.tex : this.blank)
    p.i('uDye', 0)
      .i('uFiber', 1)
      .i('uVelocity', 2)
      .f('resolution', this.canvas.width, this.canvas.height)
      .f('pixelRatio', this.dpr)
      .f('scroll', scrollY)
      .f('paper', ...t.paper)
      .f('ink', ...t.ink)
      .f('dark', t.dark)
      .f('second', ...t.second)
      .f('time', this.time)
    this.draw(null)
  }

  private renderPlanes(dt: number, scrollVelocity = 0) {
    const gl = this.gl
    const t = this.theme
    const p = this.programs.plane.use()
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    p.f('viewport', this.cssW, this.cssH)
      .f('paper', ...t.paper)
      .f('ink', ...t.ink)
      .f('second', ...t.second)
      .f('accent', ...t.accent)
      .f('field', ...FIELD)
      .f('dark', t.dark)
      .f('time', this.time)
      .i('uTex', 0)
      .i('uVelocity', 1)
    this.bind(1, this.floatTargets ? this.velocity.read.tex : this.blank)

    const ease = 1 - Math.exp(-dt * 3.2)
    // Prints can stack: draw in the order their element asks for (data-z).
    const ordered = [...this.planes].sort((a, b) => (Number(a.el.dataset.z) || 0) - (Number(b.el.dataset.z) || 0))
    for (const plane of ordered) {
      const r = plane.el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) continue
      const visible = r.bottom > -40 && r.top < this.cssH + 40
      if (!plane.ready) continue

      // Arrival starts once the plane is well into view.
      if (!plane.started && (plane.opts.immediate || (r.top < this.cssH * 0.88 && r.bottom > this.cssH * 0.08))) {
        plane.started = true
        plane.wait = plane.opts.delay
      }
      if (plane.started && plane.progress < 1) {
        if (plane.wait > 0) plane.wait -= dt
        else plane.progress = Math.min(1, plane.progress + dt / plane.opts.duration)
      }

      if (this.coarse && plane.opts.kind === 'photo') {
        // No hover on touch: colour comes in at mid-screen and the pixel lens wanders.
        const centre = (r.top + r.bottom) / 2
        plane.hoverTarget = Math.abs(centre - this.cssH / 2) < this.cssH * 0.22 ? 0.75 : 0
        const w = this.time * 0.35 + plane.opts.seed * 6
        plane.mouse = [0.5 + 0.32 * Math.sin(w), 0.5 + 0.3 * Math.cos(w * 0.8)]
      }
      plane.hover += (plane.hoverTarget - plane.hover) * ease

      if (!visible) continue
      const k = plane.progress
      const eased = plane.opts.kind === 'enso' ? 1 - Math.pow(1 - k, 2.2) : 1 - Math.pow(1 - k, 3)
      this.bind(0, plane.tex ?? this.blank)
      const video = plane.video
      if (video && video.readyState >= 2 && !video.paused) {
        const gl2 = this.gl
        gl2.pixelStorei(gl2.UNPACK_FLIP_Y_WEBGL, false)
        gl2.pixelStorei(gl2.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
        gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.RGBA, gl2.RGBA, gl2.UNSIGNED_BYTE, video)
      }
      // A slanted or scaled print reports its own angle and scale; its
      // untransformed size comes from the layout box.
      const angle = Number(plane.el.dataset.rot) || 0
      const scaled = plane.el.dataset.scale !== undefined
      const k2 = Number(plane.el.dataset.scale) || 1
      const w = scaled || angle ? plane.el.offsetWidth * k2 : r.width
      const h = scaled || angle ? plane.el.offsetHeight * k2 : r.height
      p.f('rect', r.left + r.width / 2, r.top + r.height / 2, w, h)
        .f('angle', angle)
        .f('mat', plane.opts.mat)
        .f('gentle', (plane.opts.gentle ?? plane.opts.tone === 'color') ? 1 : 0)
        .i('mode', plane.opts.kind === 'photo' ? 0 : plane.opts.kind === 'ink' ? 1 : plane.opts.kind === 'title' ? 3 : plane.opts.kind === 'field' ? 4 : 2)
        .f('aspect', w / h)
        .f('imageAspect', plane.imageAspect)
        .f('reveal', eased)
        .f('hover', plane.hover)
        .f('mouse', plane.mouse[0], plane.mouse[1])
        .f('seed', plane.opts.seed)
        .f('opacity', plane.opts.opacity)
        .f('wash', plane.opts.tone === 'color' ? 0 : 1)
        .f('rectSize', w, h)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (plane.opts.kind === 'photo' && plane.tex && !this.reduced) {
        this.stepDust(plane, r, dt, scrollVelocity)
        if (plane.dustCount > 0) {
          this.drawDust(plane)
          p.use()
        }
      }
    }
    gl.disable(gl.BLEND)
  }

  /** Pixels come loose from the edges, and fly off where the pointer passes. */
  private stepDust(plane: Plane, r: DOMRect, dt: number, scrollVelocity: number) {
    const d = plane.dust
    const S = DUST_STRIDE
    const scale: [number, number] =
      r.width / r.height > plane.imageAspect
        ? [1, plane.imageAspect / (r.width / r.height)]
        : [r.width / r.height / plane.imageAspect, 1]
    const texUv = (u: number, v: number): [number, number] => [(u - 0.5) * scale[0] + 0.5, (v - 0.5) * scale[1] + 0.5]

    const emit = (u: number, v: number, vx: number, vy: number, size: number, life: number) => {
      if (plane.dustCount >= DUST_MAX) return
      const i = plane.dustCount++ * S
      const [tu, tv] = texUv(u, v)
      d[i] = r.left + u * r.width
      d[i + 1] = r.top + v * r.height
      d[i + 2] = vx
      d[i + 3] = vy
      d[i + 4] = tu
      d[i + 5] = tv
      d[i + 6] = life
      d[i + 7] = life
      d[i + 8] = size
    }

    if (plane.progress > 0.85) {
      const rate = (this.coarse ? 2 : 4) + plane.hover * (this.coarse ? 12 : 45)
      plane.dustCarry += rate * dt
      while (plane.dustCarry >= 1) {
        plane.dustCarry -= 1
        if (plane.hover > 0.15 && rand() < plane.hover * 0.85) {
          // Around the pointer: pixels blown off the picture.
          const a = rand() * Math.PI * 2
          const rr = rand() * 0.1
          const u = Math.min(0.99, Math.max(0.01, plane.mouse[0] + Math.cos(a) * rr * (r.height / r.width)))
          const v = Math.min(0.99, Math.max(0.01, plane.mouse[1] + Math.sin(a) * rr))
          const speed = 30 + rand() * 70
          emit(u, v, Math.cos(a) * speed + this.pointer.vx * 0.08, Math.sin(a) * speed + this.pointer.vy * 0.08, 2.5 + rand() * 4, 1.4 + rand() * 1.6)
        } else {
          // Off an edge, carried by the wind.
          const side = Math.floor(rand() * 4)
          const t = rand()
          const u = side === 0 ? 0.005 : side === 1 ? 0.995 : t
          const v = side === 2 ? 0.005 : side === 3 ? 0.995 : t
          const nx = side === 0 ? -1 : side === 1 ? 1 : 0
          const ny = side === 2 ? -1 : side === 3 ? 1 : 0
          const speed = 8 + rand() * 22
          emit(u, v, nx * speed, ny * speed, 1.5 + rand() * 2.5, 2 + rand() * 2.5)
        }
      }
    }

    // Move, age and compact.
    let n = 0
    for (let k = 0; k < plane.dustCount; k++) {
      const i = k * S
      d[i + 6] -= dt
      if (d[i + 6] <= 0) continue
      d[i + 2] += (this.windX * 0.8 - d[i + 2]) * 0.9 * dt + Math.sin(this.time * 2 + k) * 10 * dt
      d[i + 3] += (6 - d[i + 3]) * 0.8 * dt
      d[i] += d[i + 2] * dt
      d[i + 1] += d[i + 3] * dt - scrollVelocity * dt
      if (n !== k) d.copyWithin(n * S, i, i + S)
      n++
    }
    plane.dustCount = n
  }

  private drawDust(plane: Plane) {
    const gl = this.gl
    const d = plane.dust
    const up = this.dustUpload
    for (let k = 0; k < plane.dustCount; k++) {
      const i = k * DUST_STRIDE
      const o = k * 6
      const life = d[i + 6] / d[i + 7]
      up[o] = d[i]
      up[o + 1] = d[i + 1]
      up[o + 2] = d[i + 4]
      up[o + 3] = d[i + 5]
      up[o + 4] = Math.min(1, life * 1.6) * 0.9
      up[o + 5] = d[i + 8]
    }
    const t = this.theme
    this.programs.dust
      .use()
      .f('viewport', this.cssW, this.cssH)
      .f('pixelRatio', this.dpr)
      .f('wash', plane.opts.tone === 'color' ? 0 : 1)
      .f('hover', plane.hover)
      .f('paper', ...t.paper)
      .f('ink', ...t.ink)
      .f('dark', t.dark)
      .i('uTex', 0)
    gl.bindVertexArray(this.dustVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dustBuffer)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, up, 0, plane.dustCount * 6)
    gl.drawArrays(gl.POINTS, 0, plane.dustCount)
    gl.bindVertexArray(null)
  }

  /* ── Leaves ────────────────────────────────────────────────── */

  private spawnLeaf(initial = false): Leaf {
    const depth = 0.55 + rand() * 0.65
    const kind: 0 | 1 = rand() < 0.82 ? 0 : 1
    return {
      // New leaves ride in from the upper left, the way the wind blows past the cliff.
      x: initial ? rand() * this.cssW : rand() < 0.6 ? -60 - rand() * 120 : rand() * this.cssW * 0.75,
      y: initial ? rand() * this.cssH : rand() < 0.6 ? rand() * this.cssH * 0.55 : -60 - rand() * 80,
      depth,
      vx: 20 + rand() * 30,
      vy: 10 + rand() * 20,
      angle: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 1.4,
      turn: rand() * Math.PI * 2,
      turnSpeed: 1.2 + rand() * 2.2,
      size: (kind === 0 ? 7 + rand() * 4 : 15 + rand() * 5) * (0.75 + depth * 0.5) * (this.coarse ? 0.85 : 1),
      kind,
      phase: rand() * 100,
      seed: rand(),
      alpha: initial ? 1 : 0,
      clear: 1,
      settled: -1,
    }
  }

  private updateLeaves(dt: number, scrollVelocity: number) {
    const target = this.coarse ? 6 : 11
    while (this.leaves.length < target) this.leaves.push(this.spawnLeaf(this.time < 0.5))
    const t = this.time
    // A slow wind with gusts.
    const gust = 0.6 + 0.4 * Math.sin(t * 0.23) + 0.35 * Math.max(0, Math.sin(t * 0.61 + 1.3)) ** 3
    this.windX = 34 * gust
    const pv = Math.hypot(this.pointer.vx, this.pointer.vy)
    this.pointer.vx *= Math.exp(-dt * 6)
    this.pointer.vy *= Math.exp(-dt * 6)

    for (let i = 0; i < this.leaves.length; i++) {
      const L = this.leaves[i]
      if (L.settled >= 0) {
        // On the water: still, rings spreading under it, then gone.
        L.settled += dt
        L.x += L.vx * dt
        L.y += L.vy * dt - scrollVelocity * 0.45 * dt
        L.vx *= Math.exp(-dt * 2.5)
        L.vy *= Math.exp(-dt * 2.5)
        L.turn += (Math.PI / 2 - (L.turn % Math.PI)) * dt
        L.alpha = Math.max(0, 1 - Math.max(0, L.settled - 1.6) / 1.6)
        if (L.alpha <= 0) this.leaves[i] = this.spawnLeaf()
        continue
      }
      const flutter = Math.sin(t * 1.6 + L.phase) * 26 + Math.sin(t * 0.7 + L.phase * 2) * 12
      const ax = (34 * gust - L.vx) * 0.9 + flutter * 0.6
      const ay = (18 + 16 * L.depth - L.vy) * 0.9 + Math.cos(t * 2.1 + L.phase) * 14
      L.vx += ax * dt
      L.vy += ay * dt
      // The pointer pushes leaves it passes close to.
      const dx = L.x - this.pointer.x
      const dy = L.y - this.pointer.y
      const dist = Math.hypot(dx, dy)
      if (dist < 150 && pv > 30) {
        const k = (1 - dist / 150) * dt * 3.2
        L.vx += this.pointer.vx * k * 0.5 + (dx / (dist + 1)) * pv * k * 0.25
        L.vy += this.pointer.vy * k * 0.5 + (dy / (dist + 1)) * pv * k * 0.25
        L.spin += (rand() - 0.5) * k * 6
      }
      L.x += L.vx * L.depth * dt
      // Leaves are in the air, nearer than the page: they move a little as it scrolls.
      L.y += L.vy * L.depth * dt - scrollVelocity * (0.12 + 0.2 * L.depth) * dt
      L.angle += L.spin * dt + Math.sin(t + L.phase) * 0.4 * dt
      L.turn += L.turnSpeed * dt
      L.alpha = Math.min(1, L.alpha + dt * 0.8)
      const behindText = this.textAreas.some((r) => L.x > r.left - 24 && L.x < r.right + 24 && L.y > r.top - 24 && L.y < r.bottom + 24)
      L.clear += ((behindText ? 0.08 : 1) - L.clear) * (1 - Math.exp(-dt * 5))

      // Now and then a leaf comes down on the water, away from text.
      if (L.y > this.cssH * 0.2 && rand() < dt * 0.035) {
        const clear = !this.textAreas.some((r) => L.x > r.left - 40 && L.x < r.right + 40 && L.y > r.top - 40 && L.y < r.bottom + 40)
        if (clear) {
          L.settled = 0
          L.spin = 0
          this.drop(L.x, L.y, { count: 4, radius: 0.008 + L.depth * 0.004, ink: 0.42, interval: 0.16 })
        }
      }
      if (L.x > this.cssW + 80 || L.y > this.cssH + 80 || L.y < -220) this.leaves[i] = this.spawnLeaf()
    }
  }

  private renderLeaves() {
    const gl = this.gl
    const p = this.programs.leaf.use()
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    p.f('viewport', this.cssW, this.cssH).f('ink', ...this.theme.ink)
    for (const L of this.leaves) {
      const flip = Math.cos(L.turn)
      p.f('center', L.x, L.y)
        .f('size', L.size)
        .f('angle', L.angle)
        .f('flip', flip)
        .f('stretch', L.kind === 0 ? 3.1 : 1)
        .i('kind', L.kind)
        .f('seed', L.seed)
        .f('alpha', L.alpha * L.clear * (0.2 + 0.42 * L.depth) * (this.theme.dark ? 0.85 : 1))
        .f('shade', 0.72 + 0.28 * Math.abs(flip))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    gl.disable(gl.BLEND)
  }

  destroy() {
    this.detach()
    for (const plane of this.planes) plane.cleanup()
    this.planes.clear()
    // The context is kept: React StrictMode remounts on the same canvas in dev.
  }
}

export function createInkEngine(canvas: HTMLCanvasElement): InkEngine | null {
  try {
    return new InkEngine(canvas)
  } catch (error) {
    console.warn('[ink] WebGL disabled:', error)
    return null
  }
}
