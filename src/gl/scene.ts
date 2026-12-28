/**
 * The first screen as a place (Ali, 2026-12-28: "i want a deeper deisng to it
 * ... use webgl"). The man on the cliff watches علی rise like the sun behind
 * "Ali Mohsin", which stands in the water. One shader draws it all, back to
 * front: sky, ink mountains, the lit علی, mist, light shafts that the letters
 * cut into shadows, the water with its reflections, the letters, the cliff.
 * The pointer moves the camera (near things move more) and ripples the water.
 *
 * The picture is being generated (Ali, 2026-12-28: "theme the design more
 * towards my core, which is ai content tech"). A video playhead crosses it:
 * behind it the finished frame, ahead of it the raw data, points that get
 * coarser and noisier the way a model starts from noise. The pointer scrubs.
 */
import { hex } from './engine'
import { grow, sdf, type Signature } from './signature'
import { ali, name, type Shape } from './signatureShapes'

const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D A,N,C;
uniform vec4 bA,bN,cliff;   // drawing boxes; cliff = x, y, w, h
uniform vec3 pA,pN;         // x, y, pixels per unit
uniform vec2 size,cam,lamp; // page in CSS pixels, camera shift, centre of the light
uniform vec3 drops[6];      // ripples: x, y, age
uniform float px,t,hz,base,glow,night,fadeAt,head;
uniform vec3 paper,ink,second,sky,low,deep,accent;
out vec4 o;
vec2 fc; // the pixel, or the middle of its data point
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float field(sampler2D s,vec4 b,vec3 at,vec2 p){
  vec2 q=(p-at.xy)/at.z,c=clamp(q,b.xy,b.zw);
  return (texture(s,(c-b.xy)/(b.zw-b.xy)).r+length(q-c))*at.z;}
float aliD(vec2 p){return field(A,bA,pA,p-cam*.45);}
float nameD(vec2 p){return field(N,bN,pN,p-cam);}

// Light on the air. Night: added, so the blue stays blue. Day: a pale wash.
vec3 lightUp(vec3 c,vec3 l,float k){
  return mix(mix(c,l,k),1.-(1.-c)*(1.-l*k),night);}

// One range of ink mountains: dark along the ridge, lost in mist below.
vec3 range(vec3 c,vec2 p,float k,float amp,float freq,float seed,float dark){
  if(p.y<hz-amp*size.y*1.3)return c;
  float x=(p.x-cam.x*k)/size.y;
  float side=.35+.9*smoothstep(.05,.75,abs(p.x-lamp.x)/size.x*1.5);
  float r=fbm(vec2(x*freq+seed,seed))+.35*fbm(vec2(x*freq*4.+seed,seed*2.))-.32;
  float top=hz-amp*size.y*side*max(r,.02);
  float d=p.y-top,h=max(hz-top,1.);
  float body=smoothstep(-px,px*1.5,d)*(1.-.88*smoothstep(0.,1.,d/h));
  if(body<.004)return c;
  float brush=.75+.5*fbm(vec2(x*18.+d*.01,d*.03+seed));
  return mix(c,mix(sky,ink,mix(1.,.0,night))*mix(1.,.62,night),clamp(body*dark*brush,0.,1.));}

// Everything beyond the water, for the eye and for its reflection.
vec3 beyond(vec2 p){
  float up=clamp((hz-p.y)/hz,0.,1.);
  vec3 c=mix(low,sky,pow(up,.55));
  // slow ink clouds
  vec2 q=vec2((p.x-cam.x*.15)/size.y*1.5+t*.012,p.y/size.y*4.2);
  float cl=fbm(q+fbm(q*1.3+t*.02)*1.4);
  c=mix(c,mix(ink,low*1.25,night),smoothstep(.46,.86,cl)*mix(.16,.42,night)*(.35+.65*up));
  // the warm air around the light
  float r=length((p-lamp)*vec2(.8,1.))/min(size.y,size.x*1.25);
  c=lightUp(c,mix(vec3(1.,.985,.93),second*vec3(1.,.9,.8),night),glow*(mix(.85,.27,night)*exp(-r*r*6.)+mix(.1,.13,night)*exp(-r*2.6)));
  c=range(c,p,.12,.30,1.1,3.7,mix(.26,.55,night));
  c=range(c,p,.22,.20,1.9,8.2,mix(.44,.8,night));
  float d=aliD(p);
  c=lightUp(c,mix(mix(second,vec3(1.),.45),second,night),glow*mix(.5,.5,night)*exp(-max(d,0.)/(size.y*.03)));
  // the light itself: brighter toward its core, slowly moving inside
  float in_=smoothstep(0.,size.y*.03,-d);
  float fire=fbm(vec2(p.x*.012,p.y*.012-t*.12)+fbm(p*.02+t*.05));
  vec3 body=mix(mix(pow(second,vec3(1.9)),second*.95,night),mix(pow(second,vec3(1.3)),mix(second,vec3(1.,.97,.86),.55),night),in_*(.35+.75*fire));
  // its foot sinks into the haze, so the letters in front stay clear
  body=mix(body,c,smoothstep(hz-size.y*.17,hz-size.y*.01,p.y)*mix(.55,.72,night));
  c=mix(c,body,smoothstep(px*.7,-px*.7,d)*step(p.y,hz+2.));
  c=range(c,p,.34,.085,3.1,1.4,mix(.7,.95,night));
  // mist on the horizon
  float m=exp(-max(hz-p.y,0.)/(size.y*.045));
  c=mix(c,mix(low,second,.25*glow),m*(.45+.5*fbm(vec2(p.x*.004-t*.03,p.y*.012))));
  return c;}

vec3 letters(vec3 c,vec2 p,float soft){
  float d=nameD(p),e=max(px*.7,soft);
  float a=smoothstep(e,-e,d);
  if(a<=0.)return c;
  vec2 k=vec2(1.5,0);
  vec2 n=vec2(nameD(p+k.xy)-nameD(p-k.xy),nameD(p+k.yx)-nameD(p-k.yx))/3.;
  vec2 l=normalize(lamp-p+.001);
  float rim=smoothstep(pN.z*.055,0.,-d)*max(dot(n,l),0.);
  float up=clamp((base-p.y)/(size.y*.19),0.,1.);
  vec3 face=mix(ink,mix(ink,paper,.16),1.-up);
  face=mix(face,mix(second,vec3(1.,.95,.8),.35),rim*glow*mix(.6,.8,night));
  return mix(c,face,a);}

vec3 world(vec2 p){
  vec3 c=ink;
  float inside=nameD(p);
  // nothing behind solid letters needs drawing
  if(inside<-2.){}
  else if(p.y<hz)c=beyond(p);
  else{
    // water: a flat plane in perspective
    float dy=p.y-hz,z=1./(dy/size.y+.035);
    vec2 w=vec2((p.x-size.x*.5-cam.x*.6)/size.y*z,z);
    float s1=noise(vec2(w.x*1.3+t*.10,z*2.3+t*.55))-.5,s2=noise(vec2(w.x*3.7-t*.16,z*5.1+t*.9))-.5;
    vec2 bend=vec2(s1*1.1+s2*.7,s1*1.6+s2)*(2.5+dy*.12);
    float ring=0.;
    for(int i=0;i<6;i++){float g=drops[i].z;if(g<0.||g>4.)continue;
      vec2 r=(p-drops[i].xy)*vec2(1.,3.2);float l=length(r),f=l-g*size.y*.13;
      float v=sin(f*.16)*exp(-f*f*.0011)*exp(-g*1.15);ring+=v;bend+=normalize(r+.01)*v*11.;}
    vec2 q=vec2(p.x+bend.x,hz-dy*.92+bend.y);
    vec3 re=beyond(vec2(q.x,min(q.y,hz-1.)));
    float near=smoothstep(0.,size.y*.36,dy);
    c=mix(re,deep,mix(.18,.72,near));
    // broken light on the wave tops
    float col=exp(-pow((p.x-lamp.x)/(size.x*.1+dy*.55),2.));
    float sp=smoothstep(.56,.9,noise(vec2(w.x*6.+t*.2,z*11.+t*1.3)));
    c=mix(c,mix(second,vec3(1.,.96,.84),.3),sp*col*glow*(.75-.45*near));
    c+=(paper-c)*max(ring,0.)*.22;
    c-=c*max(s1+s2*.5,0.)*.10;
    // the letters mirrored about their own foot
    float dn=p.y-base;
    if(dn>-2.)c=mix(c,letters(c,vec2(p.x+bend.x*1.2,base-dn*.95+bend.y*.6),1.5+dn*.05),.62*exp(-max(dn,0.)/(size.y*.13)));
  }
  // light shafts: walk from here to the light; the letters stand in the way
  float ray=0.,j=hash(fc+fract(t)*7.);
  if(inside>-2.)for(int i=0;i<14;i++){
    float k=(float(i)+j)/14.;vec2 q=mix(p,lamp,k*.92);
    ray+=smoothstep(3.,-3.,aliD(q))*step(q.y,hz)*(1.-smoothstep(1.,-1.,nameD(q)))*(.35+.65*k);}
  ray*=glow/14.;
  // a little shade behind the letters lifts them off the light
  c=mix(c,mix(low*1.02,sky,night),.5*exp(-max(nameD(p),0.)/(size.y*.016))*smoothstep(size.y*.03,-size.y*.01,aliD(p))*step(p.y,hz));
  float far=exp(-length(p-lamp)/(min(size.y,size.x*1.25)*.62));
  float out_=smoothstep(-px,size.y*.012,aliD(p));
  c=lightUp(c,mix(vec3(1.,.99,.95),mix(second,vec3(1.,.9,.7),.3),night),clamp(ray*far*mix(1.5,.95,night),0.,.75)*mix(out_,mix(.35,1.,out_),night));
  c=letters(c,p,0.);
  // thin mist drifting past the feet of the letters
  float veil=exp(-pow((p.y-base)/(size.y*.03),2.))*smoothstep(.38,.8,fbm(vec2(p.x*.0045+t*.035,p.y*.02)));
  c=mix(c,mix(low,second,.18*glow),veil*.55);
  // the cliff and the man, nearest to us
  vec2 u=(p-cliff.xy-cam*1.9)/cliff.zw;
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
    float a=texture(C,u).a;
    float lit=max(a-texture(C,u+vec2(.012,-.004)).a,0.);
    vec3 rock=mix(ink,mix(sky,vec3(0.),.45),night);
    rock=mix(rock,second,clamp(lit*1.4,0.,1.)*glow*.75);
    c=mix(c,rock,a);}
  return c;}

void main(){
  vec2 p=vec2(gl_FragCoord.x,-gl_FragCoord.y)*px;p.y+=size.y;
  fc=gl_FragCoord.xy;
  float alpha=1.;vec3 c;
  if(p.x<head){
    c=world(p);
    float g=noise(p*1.1)+noise(p*.45)-1.;
    c+=g*mix(.022,.016,night)+(hash(gl_FragCoord.xy)-.5)*.012;
  }else{
    // raw data: a grid of points, finer near the playhead
    float unit=size.x<640.?4.:6.;
    vec2 big=floor(p/(unit*4.));
    vec2 mid4=(big+.5)*unit*4.;
    float raw=clamp((mid4.x-head)/(size.x*.42),0.,1.);
    float lv=raw*2.4+(hash(big+3.)-.5)*1.1;
    float cell=lv>1.75?unit*4.:lv>.8?unit*2.:unit;
    // names keep their fine points, so they can be read
    if(nameD(mid4)<unit*3.5)cell=unit;
    else if(aliD(mid4)<unit*3.)cell=min(cell,unit*2.);
    vec2 id=floor(p/cell),m=(id+.5)*cell;
    float d=length(p-m)/cell;
    c=paper;alpha=0.;
    if(d<.56){
      fc=m/px;
      vec3 w=world(m);
      // noise comes up where the model has not worked yet, and flickers slowly
      float tick=floor(t*2.5+hash(id)*6.);
      float n=hash(id+tick*1.7);
      // mostly light and dark, now and then a spark; none under the menu or on the names
      float quiet=smoothstep(80.,190.,m.y)*smoothstep(unit*2.,unit*7.,nameD(m));
      float hit=step(1.-.42*raw,hash(id*1.3+tick))*quiet;
      vec3 spark=mix(w,mix(mix(paper,ink,.28),second,step(.93,n)),mix(.55,1.,step(.93,n)));
      w=mix(w,spark,hit);
      float far=length(w-paper);
      float rad=clamp(.13+.55*sqrt(far),.1,mix(.52,.46,raw))*mix(1.,.78+.4*n,raw);
      float letter=smoothstep(cell*.5,-cell*.2,nameD(m));
      rad=min(rad,.47);
      rad=mix(rad,.5,letter);
      alpha=smoothstep(rad+px/cell*.8,rad-px/cell*.8,d);
      c=w;
    }
  }
  // the page shows through between the points; below, everything ends in points
  float below=p.y/size.y;
  float edge=1.-smoothstep(fadeAt,1.,below+(p.x<head?(fbm(vec2(p.x*.006,p.y*.012))-.5)*.16:0.));
  // the menu stays readable over the points
  if(p.x>=head)alpha*=mix(.3,1.,smoothstep(70.,125.,p.y));
  alpha*=edge;
  // the playhead
  float x=abs(p.x-head),line=smoothstep(.75+px,.75-px*.2,x)*smoothstep(96.,97.,p.y)*edge;
  vec2 k=vec2(p.x-head,p.y-88.);
  float knob=smoothstep(px,-px,max(abs(k.x)-6.,max(-k.y-7.,k.y+abs(k.x)*.9-9.)));
  float bloom=exp(-x*.09)*.22*smoothstep(90.,200.,p.y)*edge;
  c=mix(c*alpha,accent,max(line,max(knob,bloom)));
  alpha=max(alpha,max(line,max(knob,bloom)));
  o=vec4(clamp(c,0.,1.),alpha);
}`

type RGB = number[]
const mix = (a: RGB, b: RGB, k: number) => a.map((v, i) => v + (b[i] - v) * k)
const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x))
  return 1 - (1 - k) ** 3
}
const place = (s: Shape, cx: number, cy: number, width: number) => {
  const k = width / (s.b[2] - s.b[0])
  return [cx - ((s.b[0] + s.b[2]) / 2) * k, cy - ((s.b[1] + s.b[3]) / 2) * k, k]
}

export function createScene(canvas: HTMLCanvasElement, still: boolean, cliffSrc: string): Signature | null {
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

  const spots: Record<string, WebGLUniformLocation | null> = {}
  const at = (key: string) => (key in spots ? spots[key] : (spots[key] = gl.getUniformLocation(program, key)))
  const texture = (unit: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  }
  const load = (unit: number, key: string, shape: Shape, width: number) => {
    const box = grow(shape.b, 0.12)
    const f = sdf(shape, box, width)
    texture(unit)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, f.w, f.h, 0, gl.RED, gl.FLOAT, f.r)
    gl.uniform1i(at(key), unit)
    gl.uniform4fv(at(`b${key}`), box)
  }
  load(0, 'A', ali, 900)
  load(1, 'N', name, 1800)
  texture(2)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  gl.uniform1i(at('C'), 2)

  let dirty = true
  const rock = new Image()
  rock.onload = () => {
    gl.activeTexture(gl.TEXTURE2)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, rock)
    dirty = true
  }
  rock.src = cliffSrc

  const moment = Number(new URLSearchParams(window.location.search).get('at')) || 60
  let raf = 0
  let born = 0
  let last = 0
  let detail = 1
  let slow = 0
  const aim = [0, 0]
  const cam = [0, 0]
  const drops = Array.from({ length: 6 }, () => [0, 0, -1])
  let nextDrop = 0
  let lastDrop = [0, 0, 0]
  let water = 0
  // The playhead: where it wants to be, where it is, when the pointer last moved.
  let scrub = -1
  let scrubbed = -1e9
  let head = 0

  const ripple = (x: number, y: number) => {
    drops[nextDrop] = [x, y, performance.now()]
    nextDrop = (nextDrop + 1) % drops.length
  }
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    if (e.pointerType === 'mouse') {
      aim[0] = (0.5 - x / r.width) * 2
      aim[1] = (0.5 - y / r.height) * 2
    }
    const now = performance.now()
    if (y > 80 && y < r.height && (e.pointerType === 'mouse' || Math.abs(x - head) < 90)) {
      scrub = x
      scrubbed = now
    }
    if (y > water && y < r.height && Math.hypot(x - lastDrop[0], y - lastDrop[1]) > 70 && now - lastDrop[2] > 160) {
      ripple(x, y)
      lastDrop = [x, y, now]
    }
  }
  if (!still) {
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    // Off the screen: rest. (An IntersectionObserver can misreport inside another page's frame.)
    const top = canvas.getBoundingClientRect().top
    if (!w || !h || top < -h) return
    if (!born) born = last = now
    // 60 pictures a second are enough; do not heat a 120 Hz laptop.
    if (!dirty && now - last < 12) return
    const gap = now - last
    const dt = Math.min(0.05, gap / 1000)
    last = now
    // Slow machine: draw fewer pixels.
    if (!still && now - born > 2500) {
      slow = slow * 0.95 + Math.min(gap, 60) * 0.05
      if (slow > 24 && detail > 0.5) {
        detail = Math.max(0.5, detail - 0.15)
        slow = 16
      }
    }
    const phone = w <= 640
    const dpr = Math.min(devicePixelRatio || 1, 1.6) * detail
    const cw = Math.round(w * dpr)
    const ch = Math.round(h * dpr)
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
      dirty = true
    }
    if (still && !dirty) return
    const age = still ? moment : (now - born) / 1000
    for (const i of [0, 1]) cam[i] += (aim[i] - cam[i]) * (1 - Math.exp(-dt * 2.6))
    const sway = still ? 0 : Math.sin(age * 0.22) * (phone ? 0.5 : 0.16)
    const reach = Math.min(w, h) * 0.022

    const horizon = h * (phone ? 0.5 : 0.62)
    water = horizon
    const ratio = (ali.b[2] - ali.b[0]) / (ali.b[3] - ali.b[1])
    const tall = phone ? Math.min(h * 0.36, (w * 0.72) / ratio) : Math.min(h * 0.485, (w * 0.4) / ratio)
    const cx = w * (phone ? 0.5 : 0.6)
    // It rises on arrival, and sets as the page scrolls away.
    const gone = still ? 0 : Math.min(1, Math.max(0, -top / h))
    const rise = ease((age - 0.5) / 3.4) * (1 - gone * 0.6)
    const cy = horizon - tall * 0.53 + (1 - rise) * tall * 1.02
    const wide = phone ? w - 44 : Math.min(w * 0.64, h * 1.25)
    const foot = horizon + h * (phone ? 0.015 : 0.035)
    const nameTall = (wide * (name.b[3] - name.b[1])) / (name.b[2] - name.b[0])
    const cliffTall = phone ? Math.min(h * 0.575, w * 1.18) : Math.min(h * 0.69, w * 0.87)

    // It renders the frame once, then waits near the end; the pointer scrubs it.
    // Scrolling away rewinds, so the picture falls back into the page's points.
    const rest = w * (phone ? 0.7 : 0.74) + (still ? 0 : Math.sin(age * 0.3) * w * 0.012)
    const intro = ease((age - 0.35) / 3.2)
    const held = scrub >= 0 && now - scrubbed < 2600 && intro > 0.98
    const want = (held ? Math.min(w * 1.02, Math.max(w * 0.22, scrub)) : rest) * (1 - gone * 1.15)
    if (still) head = rest * intro
    else if (intro < 1) head = Math.max(-20, want * intro)
    else head += (want - head) * (1 - Math.exp(-dt * (held ? 9 : 2.2)))

    gl.viewport(0, 0, cw, ch)
    gl.uniform1f(at('head'), head)
    gl.uniform3fv(at('pA'), place(ali, cx, cy, tall * ratio))
    gl.uniform3fv(at('pN'), place(name, cx, foot - nameTall / 2, wide))
    gl.uniform4f(at('cliff'), -reach * 2, h - cliffTall + reach * 2, (cliffTall * 600) / 1240, cliffTall)
    gl.uniform2f(at('size'), w, h)
    gl.uniform2f(at('cam'), (cam[0] + sway) * reach, cam[1] * reach * 0.45)
    gl.uniform2f(at('lamp'), cx, Math.min(cy, horizon + tall * 0.2))
    gl.uniform3fv(at('drops[0]'), drops.flatMap(([x, y, s]) => [x, y, s < 0 ? -1 : (now - s) / 1000]))
    gl.uniform1f(at('px'), 1 / dpr)
    gl.uniform1f(at('t'), age)
    gl.uniform1f(at('hz'), horizon)
    gl.uniform1f(at('base'), foot)
    gl.uniform1f(at('glow'), 0.12 + 0.88 * rise)
    gl.uniform1f(at('fadeAt'), 0.8)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    dirty = false
  }
  raf = requestAnimationFrame(frame)

  return {
    setColors(tone) {
      const paper = hex(tone.paper)
      const ink = hex(tone.ink)
      const second = hex(tone.second)
      const night = paper[0] < 0.5
      const day = {
        sky: paper,
        low: mix(paper, second, 0.3),
        deep: mix(paper, ink, 0.2),
      }
      const dark = {
        sky: mix(paper, [0, 0, 0.02], 0.25),
        low: mix(paper, [0.36, 0.5, 0.82], 0.36),
        deep: paper,
      }
      const c = night ? dark : day
      for (const [k, v] of Object.entries({ paper, ink, second, accent: hex(tone.accent), ...c })) gl.uniform3fv(at(k), v)
      gl.uniform1f(at('night'), night ? 1 : 0)
      dirty = true
    },
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
    },
  }
}
