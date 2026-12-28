/**
 * The first screen (Ali, 2026-12-28: "a completely different design", core =
 * AI, content, tech). One of his own reels, in 3D: every frame is a cloud of
 * data points with real depth. The points write علی, then become Ali. A
 * playhead renders the points into the video; the pointer moves it and turns
 * the view. The floor is his voice in the same seconds (48 bands, one row for
 * each frame). The name stands behind him, with his head between the words.
 * Data: public/videos/ali-depth.mp4 (left picture, right depth) and
 * images/brand/voice.png, both made on the Mac from the published reel.
 */
import { hex } from './engine'
import { grow, sdf, type Signature } from './signature'
import { ali, name } from './signatureShapes'

/** Where "Ali" ends and "Mohsin" starts in the outline of the name. */
const ENDS = [-1.3, -1.16]
const POINTS = [300, 376]
const MESH = [140, 175]
const FLOOR = [460, 48]

const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;
uniform vec2 size,org,turn,ptr;uniform float H,t,px,head,build,fall,dpr;
uniform vec3 field,cream,second,blue;uniform sampler2D V;
const float D=2.7;const vec3 PIV=vec3(0,.5,.12);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`
const PLACE = `
vec4 place(vec3 p){
  p-=PIV;float c=cos(turn.x),s=sin(turn.x);p.xz=vec2(c*p.x+s*p.z,c*p.z-s*p.x);
  c=cos(turn.y);s=sin(turn.y);p.yz=vec2(c*p.y-s*p.z,c*p.z+s*p.y);
  float w=max(1.-p.z/D,.05);vec2 o=vec2(org.x,org.y+PIV.y*H)/size*2.-1.;
  return vec4(o*w+p.xy*H*2./size,w-.5,w);}
float deep(vec2 uv){uv.x=clamp(uv.x,.006,.994);return texture(V,vec2(.5+uv.x*.5,1.-uv.y)).r;}
vec3 pic(vec2 uv){return texture(V,vec2(uv.x*.5,1.-uv.y)).rgb;}
vec3 body(vec2 uv,float d){return vec3((uv.x-.5)*.8,uv.y,(d-.45)*.62);}
`
const PROGRAMS = {
  // The name: two words, clean solid letters, behind him.
  name: [
    `layout(location=0) in vec2 a;uniform sampler2D N;uniform vec4 bN,cut;uniform vec3 at;out vec2 q;
    void main(){q=mix(cut.xy,cut.zw,a);vec2 s=(q-(cut.xy+cut.zw)*.5)*vec2(1,-1)*at.z;
      vec3 p=vec3((at.xy+s-org)/H,-.3);p.xy=(p.xy-PIV.xy)*(1.-(-.3-PIV.z)/D)+PIV.xy;gl_Position=place(p);}`,
    `uniform sampler2D N;uniform vec4 bN;uniform float show;in vec2 q;out vec4 o;
    void main(){float d=texture(N,(q-bN.xy)/(bN.zw-bN.xy)).r,e=fwidth(d)*.7+1e-5,a=1.-smoothstep(-e,e,d);
      float w=smoothstep(0.,.25,show*1.5-(q.x-bN.x)/(bN.z-bN.x)-.1*hash(floor(gl_FragCoord.xy/(3.*dpr))));
      a*=w;if(a<.004)discard;o=vec4(cream*a,a);}`,
  ],
  // His body as a surface: hides what is behind, and shows the video where the playhead has been.
  mesh: [
    `layout(location=0) in vec2 a;out vec2 uv;out float far;
    void main(){uv=a;float d=deep(a);far=d;gl_Position=place(body(a,max(d,.3))-vec3(0,0,.012));}`,
    `in vec2 uv;in float far;out vec4 o;
    void main(){float d=deep(uv);if(d<.32||build<.02)discard;
      vec2 cell=floor(gl_FragCoord.xy/(3.*dpr));float n=hash(cell);
      if(n>smoothstep(.02,.17,uv.y)*1.1||n>build*1.2-.1)discard;
      float x=gl_FragCoord.x/dpr,on=1.-smoothstep(-10.,2.,x-head);
      vec3 c=pic(uv);float l=dot(c,vec3(.3,.59,.11));vec2 k=vec2(.009,0);
      float in2=min(min(deep(uv+k),deep(uv-k)),min(deep(uv+k.yx),deep(uv-k.yx)));
      c*=mix(.12,1.,smoothstep(.2,.42,in2));l=dot(c,vec3(.3,.59,.11));
      vec2 e=vec2(.012,0);float gx=deep(uv+e)-deep(uv-e),gy=deep(uv+e.yx)-deep(uv-e.yx);
      float rim=smoothstep(.10,.5,abs(gx)+abs(gy)*.6);
      vec3 film=c*1.04+field*.55*(1.-l)+blue*rim*.1*(1.-l);
      vec3 raw=field*.62+blue*l*.07;
      o=vec4(mix(raw,film,on),1);}`,
  ],
  // The data points.
  dots: [
    `layout(location=0) in vec3 b;uniform vec3 mark;uniform float still;out vec4 col;out float soft;
    void main(){
      ivec2 g=ivec2(${POINTS[0]},${POINTS[1]});vec2 id=vec2(gl_VertexID%g.x,gl_VertexID/g.x);
      float r1=hash(id),r2=hash(id+17.3),r3=hash(id+41.7);
      vec2 uv=(id+.5+vec2(mod(id.y,2.)*.5-.25,0))/vec2(g);
      float d=deep(uv);vec3 c=pic(uv);float l=dot(c,vec3(.3,.59,.11)),in1=step(.16,d);
      vec3 P=body(uv,d);
      // right of the playhead the frame is still data: further away, looser
      vec4 s=place(P);float x=(s.x/s.w*.5+.5)*size.x,ahead=(x-head)/H;
      float loose=smoothstep(.12,.75,ahead)*(.5+.5*r1)+.02;
      vec3 fly=vec3(sin(t*.7+r1*40.+P.y*5.),cos(t*.6+r2*40.),sin(t*.5+r3*40.));
      P+=fly*loose*vec3(.05,.035,.13)+vec3(loose*r2*r2*.42,(r3-.4)*loose*.08,loose*r1*.12);
      float edge=exp(-abs(ahead)*26.);P.z+=edge*.05*r2;
      // علی, and the noise before it
      vec3 A=vec3((mark.xy+b.xy*vec2(1,-1)*mark.z-org)/H,.18+b.z*.1+sin(t*.9+b.x*6.)*.02);
      A+=fly*.006;
      float an=r1*6.283+t*.12,ra=.35+1.5*sqrt(r2);
      vec3 N=vec3(cos(an)*ra*1.3,.5+(r3-.5)*1.5,sin(an)*ra*.8-.1);
      float k1=smoothstep(0.,1.,clamp(fall*1.7-r3*.7,0.,1.)),k2=smoothstep(0.,1.,clamp(build*1.7-r2*.7,0.,1.));
      vec3 W=mix(mix(N,A,k1),P,k2);
      W+=fly*.22*(k1*(1.-k1)+k2*(1.-k2))*2.;
      gl_Position=place(W);
      vec2 sp=(gl_Position.xy/gl_Position.w*.5+.5)*size,dv=sp-ptr;float pr=exp(-dot(dv,dv)/5200.)*k2*step(0.,ahead);
      gl_Position.xy+=normalize(dv+.01)*pr*(14.+22.*r1)*2./size*gl_Position.w;
      float seen=in1*mix(smoothstep(-.012,.012,ahead),1.,1.-k2)*smoothstep(.0,.12,uv.y+r1*.06);
      vec3 skin=mix(blue,second,smoothstep(.12,.42,l));skin=mix(skin,cream,smoothstep(.55,.9,l)*.9);
      float glow=mix(.72,1.,smoothstep(.02,.35,l))+edge*.6;
      vec3 ca=mix(second,cream,step(.93,r3)*.8),cn=mix(blue,second,step(.7,r1));
      col=vec4(mix(mix(cn,ca,k1),skin,k2),1);
      float sz=mix(mix(1.4,1.7,k1),(1.2+1.15*sqrt(l)+edge*1.2)*(.8+.4*r1),k2);
      float al=mix(mix(.55,.95,k1),glow,k2)*mix(1.,seen,k2);
      sz*=H/760.*1.06/gl_Position.w;col.a=clamp(al,0.,1.);soft=1./max(sz*dpr,1.);
      gl_PointSize=max(sz*dpr*1.25,1.);if(al<.01)gl_Position=vec4(9,9,9,1);}`,
    `in vec4 col;in float soft;out vec4 o;
    void main(){float r=length(gl_PointCoord-.5)*2.,a=(1.-smoothstep(1.-soft*1.4,1.,r))*col.a;if(a<.02)discard;o=vec4(col.rgb*a,a);}`,
  ],
  // The floor: his voice, one row for each frame, flowing back.
  floor: [
    `uniform sampler2D S;uniform float voice,rows;out vec4 col;
    void main(){
      ivec2 g=ivec2(${FLOOR[0]},${FLOOR[1]});float i=float(gl_VertexID%g.x),j=float(gl_VertexID/g.x)+fract(t*7.);
      float u=i/float(g.x-1)*2.-1.,k=j/float(g.y);
      float z=1.05-6.2*k*k*.8-2.2*k,x=u*(2.1+2.6*k);
      float f=abs(x)*13.;float v=0.;for(int n=-2;n<3;n++)v+=texture(S,vec2((f+.5+float(n)*.8)/48.,(voice-j)/rows)).r*(n==0?.3:n*n==1?.22:.13);
      float w=smoothstep(.18,.75,abs(x))*(1.-smoothstep(3.4,4.8,abs(x)));
      float y=-.01+v*v*(.12+.5*w)*(1.-.4*k)*(.35+.65*fall);
      gl_Position=place(vec3(x,y,z));
      float h=pow(v,1.4)*(.35+.65*w);
      col=vec4(mix(mix(blue*.8,blue,h),second,smoothstep(.22,.6,h)),(.55+.45*h)*smoothstep(1.,.55,k)*smoothstep(0.,.06,k)*fall);
      gl_PointSize=max((1.2+1.3*h)*H/760.*1.6/gl_Position.w*dpr,1.);}`,
    `in vec4 col;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.,a=(1.-smoothstep(.6,1.,r))*col.a;if(a<.02)discard;o=vec4(col.rgb*a,a);}`,
  ],
  // The playhead: a thin sheet of light.
  bar: [
    `layout(location=0) in vec2 a;out vec2 q;void main(){q=vec2((a.x-.5)*44.,a.y*size.y);gl_Position=vec4((vec2(head,0)+q)/size*2.-1.,-1,1);}`,
    `uniform float lit;uniform vec2 span;in vec2 q;out vec4 o;void main(){
      float x=abs(q.x),y=q.y,in1=smoothstep(span.x,span.x+90.,y)*step(y,span.y);
      float l=(1.-smoothstep(.6,1.3,x))*in1,g=exp(-x*.22)*.16*in1;
      float ty=span.y-y,tr=step(0.,ty)*(1.-smoothstep(6.,7.,x+max(ty-7.,0.)))*step(ty,14.);
      float a=max(max(l,tr),g)*lit;o=vec4(second*a,a);}`,
  ],
} as const

const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x))
  return k * k * (3 - 2 * k)
}

export function createReel(canvas: HTMLCanvasElement, still: boolean): Signature | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' })
  if (!gl) return null

  type Kind = keyof typeof PROGRAMS
  const programs = {} as Record<Kind, { p: WebGLProgram; at: (k: string) => WebGLUniformLocation | null }>
  for (const kind of Object.keys(PROGRAMS) as Kind[]) {
    const p = gl.createProgram()!
    const [vert, frag] = PROGRAMS[kind]
    for (const [type, src] of [
      [gl.VERTEX_SHADER, HEAD + PLACE + vert],
      [gl.FRAGMENT_SHADER, HEAD + PLACE + frag],
    ] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(kind, gl.getShaderInfoLog(s))
        return null
      }
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(kind, gl.getProgramInfoLog(p))
      return null
    }
    const seen = new Map<string, WebGLUniformLocation | null>()
    programs[kind] = {
      p,
      at: (k) => {
        if (!seen.has(k)) seen.set(k, gl.getUniformLocation(p, k))
        return seen.get(k)!
      },
    }
  }

  const texture = (unit: number, wrap: number = gl.CLAMP_TO_EDGE) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  }
  texture(0)
  texture(1)
  gl.getExtension('OES_texture_float_linear')
  const box = grow(name.b, 0.06)
  const letters = sdf(name, box, 2000)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, letters.w, letters.h, 0, gl.RED, gl.FLOAT, letters.r)
  texture(2, gl.REPEAT)

  // Meshes: a square, his body, and one place inside علی for each point.
  const buffer = (data: Float32Array, n: number) => {
    const v = gl.createVertexArray()
    gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0)
    return v
  }
  const square = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)
  const [mw, mh] = MESH
  const grid = new Float32Array((mw + 1) * (mh + 1) * 2)
  for (let y = 0, k = 0; y <= mh; y++) for (let x = 0; x <= mw; x++) grid.set([x / mw, y / mh], k++ * 2)
  const body = buffer(grid, 2)
  const faces = new Uint32Array(mw * mh * 6)
  for (let y = 0, k = 0; y < mh; y++)
    for (let x = 0; x < mw; x++, k += 6) {
      const a = y * (mw + 1) + x
      faces.set([a, a + 1, a + mw + 1, a + 1, a + mw + 2, a + mw + 1], k)
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW)

  const count = POINTS[0] * POINTS[1]
  const shape = sdf(ali, ali.b, 460)
  const inside: number[] = []
  shape.r.forEach((d, k) => d < 0 && inside.push(k))
  const places = new Float32Array(count * 3)
  for (let k = 0; k < count; k++) {
    const c = inside[Math.floor(((k * 0.754877666) % 1) * inside.length)]
    const cell = (ali.b[2] - ali.b[0]) / shape.w
    places[k * 3] = ali.b[0] + ((c % shape.w) + Math.random()) * cell
    places[k * 3 + 1] = ali.b[1] + (Math.floor(c / shape.w) + Math.random()) * cell
    places[k * 3 + 2] = (Math.random() - 0.5) * Math.min(1, -shape.r[c] * 30)
  }
  const cloud = buffer(places, 3)
  const none = gl.createVertexArray()

  let dirty = true
  let rows = 154
  const image = (unit: number, src: string, done?: (i: HTMLImageElement) => void) => {
    const i = new Image()
    i.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i)
      done?.(i)
      dirty = true
    }
    i.src = src
  }
  let ready = false
  // One frame first: it is also what a phone in low power mode shows.
  image(0, '/images/brand/ali-depth.jpg', () => (ready = true))
  image(2, '/images/brand/voice.png', (i) => (rows = i.naturalHeight))
  const video = document.createElement('video')
  let shown = -1
  if (!still) {
    video.muted = video.loop = video.playsInline = true
    video.preload = 'auto'
    video.src = '/videos/ali-depth.mp4'
  }

  const query = new URLSearchParams(window.location.search)
  const moment = Number(query.get('at')) || 60
  const colors: Record<string, number[]> = {}
  const aim = [0, 0]
  const cam = [0, 0]
  const ptr = [-999, -999]
  let raf = 0
  let born = 0
  let last = 0
  let detail = 1
  let slow = 0
  let scrub = -1
  let scrubbed = -1e9
  let head = -40
  // The clock of the story: noise, علی, Ali. It runs again after a while.
  let story = 0

  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    if (y > r.height) return
    if (e.pointerType === 'mouse') {
      aim[0] = (x / r.width - 0.5) * 2
      aim[1] = (y / r.height - 0.5) * 2
      ptr[0] = x
      ptr[1] = r.height - y
    }
    if (y > 80 && (e.pointerType === 'mouse' || Math.abs(x - head) < 90)) {
      scrub = x
      scrubbed = performance.now()
    }
  }
  if (!still) {
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
  }

  const LAP = 26
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const top = canvas.getBoundingClientRect().top
    if (!w || !h || top < -h) {
      if (!video.paused) video.pause()
      return
    }
    if (!ready) return
    if (!still && video.paused) video.play().catch(() => {})
    if (!born) born = last = now
    if (!dirty && now - last < 12) return
    const lag = now - last
    const dt = Math.min(0.05, lag / 1000)
    last = now
    if (!still && now - born > 2500) {
      slow = slow * 0.95 + Math.min(lag, 60) * 0.05
      if (slow > 24 && detail > 0.55) {
        detail = Math.max(0.55, detail - 0.15)
        slow = 16
      }
    }
    const phone = w <= 640
    const dpr = Math.min(devicePixelRatio || 1, phone ? 2 : 1.75) * detail
    const cw = Math.round(w * dpr)
    const ch = Math.round(h * dpr)
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
      dirty = true
    }
    if (still && !dirty) return
    if (!still && video.readyState >= 2 && video.currentTime !== shown) {
      shown = video.currentTime
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
    }
    const age = still ? moment : (now - born) / 1000
    story = still ? moment : story + dt
    const held = scrub >= 0 && now - scrubbed < 3000
    // Do not take him away while somebody plays with the picture.
    if (!still && held && story > LAP - 1) story = Math.min(story, LAP - 1)
    if (!still && story > LAP + 5.4) story = 5.4
    const fall = ease((story - 0.2) / 1.7)
    const again = still ? 0 : ease((story - LAP) / 1.5) * (1 - ease((story - LAP - 3.2) / 1.7))
    const build = ease((story - 2.7) / 1.7) * (1 - again)

    const gone = still ? 0 : Math.min(1, Math.max(0, -top / h))
    for (const i of [0, 1]) cam[i] += (aim[i] - cam[i]) * (1 - Math.exp(-dt * 3))
    const sway = still ? 0 : Math.sin(age * 0.35) * (phone ? 0.1 : 0.07)
    const turn = [-(cam[0] * 0.24 + sway) + (still ? 0.05 : 0), cam[1] * 0.07 + 0.05 + gone * 0.25]

    // Layout. His head stands between the two words.
    const [nx0, , nx1] = name.b
    const wA = ENDS[0] - nx0
    const wM = nx1 - ENDS[1]
    let H: number, cx: number, foot: number
    let a: number[], m: number[]
    if (phone) {
      H = Math.min(h * 0.58, w * 1.36)
      cx = w * 0.5
      foot = h * 0.125
      const s = (w - 60) / wM
      a = [30 + (wA * s) / 2, h - 96 - s * 0.5, s]
      m = [w / 2, a[1] - s * 1.04, s]
    } else {
      H = Math.min(h * 0.86, w * 0.62)
      foot = h * 0.035
      const side = Math.max(28, w * 0.045)
      const hole = H * 0.27
      const s = Math.min((w - side * 2 - hole) / (wA + wM), h * 0.42)
      const left = (w - (s * (wA + wM) + hole)) / 2
      const y = foot + H * 0.735
      cx = left + s * wA + hole * 0.5
      a = [left + (s * wA) / 2, y, s]
      m = [left + s * wA + hole + (s * wM) / 2, y, s]
    }
    const rest = cx + H * (phone ? 0.03 : 0.035) + (still ? 0 : Math.sin(age * 0.45) * H * 0.05)
    const swept = ease((story - 4.3) / 2)
    const free = held && swept > 0.98 && again === 0
    const want = free ? scrub : (-40 + (rest + 40) * swept) * (1 - again) - gone * w * 0.8
    if (still) head = want
    else head += (want - head) * (1 - Math.exp(-dt * (free ? 10 : 3.4)))

    const voice = still ? 60 : video.readyState >= 2 && !video.paused ? video.currentTime * 30 : age * 30
    const ratio = (ali.b[2] - ali.b[0]) / (ali.b[3] - ali.b[1])
    const tall = phone ? Math.min(h * 0.4, (w * 0.8) / ratio) : h * 0.62
    const mark = [phone ? w / 2 : w * 0.5, h * (phone ? 0.42 : 0.47), tall]

    gl.viewport(0, 0, cw, ch)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    const use = (kind: Kind) => {
      const { p, at } = programs[kind]
      gl.useProgram(p)
      gl.uniform2f(at('size'), w, h)
      gl.uniform2f(at('org'), cx, foot)
      gl.uniform2f(at('turn'), turn[0], turn[1])
      gl.uniform2f(at('ptr'), ptr[0], ptr[1])
      for (const [k, v] of Object.entries({ H, t: age, px: 1 / dpr, head, build, fall, dpr })) gl.uniform1f(at(k), v)
      for (const [k, v] of Object.entries(colors)) gl.uniform3fv(at(k), v)
      gl.uniform1i(at('V'), 0)
      return at
    }

    let at = use('name')
    gl.depthMask(false)
    gl.bindVertexArray(square)
    gl.uniform1i(at('N'), 1)
    gl.uniform4fv(at('bN'), box)
    gl.uniform1f(at('show'), ease((story - 2.4) / 2.4) * (1 - again * 0.999))
    for (const [p, x0, x1] of [
      [a, nx0, ENDS[0]],
      [m, ENDS[1], nx1],
    ] as const) {
      gl.uniform4f(at('cut'), x0 - 0.05, box[1], x1 + 0.05, box[3])
      gl.uniform3f(at('at'), p[0], p[1], p[2])
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    at = use('mesh')
    gl.depthMask(true)
    gl.bindVertexArray(body)
    gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_INT, 0)

    gl.depthMask(false)
    at = use('floor')
    gl.bindVertexArray(none)
    gl.uniform1i(at('S'), 2)
    gl.uniform1f(at('voice'), voice)
    gl.uniform1f(at('rows'), rows)
    gl.drawArrays(gl.POINTS, 0, FLOOR[0] * FLOOR[1])

    at = use('dots')
    gl.bindVertexArray(cloud)
    gl.uniform3fv(at('mark'), mark)
    gl.drawArrays(gl.POINTS, 0, count)

    at = use('bar')
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(square)
    gl.uniform1f(at('lit'), swept * (1 - again))
    gl.uniform2f(at('span'), foot, foot + H * (phone ? 0.99 : 1.0))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    dirty = false
  }
  raf = requestAnimationFrame(frame)

  return {
    setColors(tone) {
      const night = hex(tone.paper)[0] < 0.5
      colors.field = hex(night ? tone.paper : tone.ink)
      colors.cream = hex(night ? tone.ink : tone.paper)
      colors.second = hex(tone.second)
      colors.blue = hex('#6f9bf0')
      dirty = true
    },
    destroy() {
      cancelAnimationFrame(raf)
      video.pause()
      video.removeAttribute('src')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
    },
  }
}
