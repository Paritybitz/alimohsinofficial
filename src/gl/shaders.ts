/**
 * GLSL for the ink engine (src/gl/engine.ts). WebGL2 / GLSL ES 3.00.
 *
 * Two layers share one canvas:
 *  1. "Water": a small stable-fluids simulation (velocity, pressure) that
 *     carries a dye field. Ink is added with the suminagashi drop operator:
 *     every drop pushes the existing ink outwards (area-preserving), so a
 *     run of alternating ink / clear drops makes concentric marbling rings.
 *  2. "Paper": the page itself (fibres + grain), with every image, the cliff
 *     drawing and the ensō circles drawn as planes that follow DOM elements.
 */

const HEADER = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
`

const NOISE = /* glsl */ `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}
`

const GRADE = /* glsl */ `
// The brand grade (Ali, 2026-12-03): photos sit on ink-and-paper without
// looking filtered. A little less colour, warm paper in the highlights,
// a warm ink in the shadows, a soft film curve.
vec3 brandGrade(vec3 c) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 0.84);
  c = mix(c, smoothstep(0.0, 1.0, c), 0.18);
  vec3 shadowInk = vec3(0.075, 0.068, 0.06);
  vec3 highPaper = vec3(0.985, 0.962, 0.915);
  // Black becomes warm ink, white becomes warm paper.
  c = mix(shadowInk, highPaper, c);
  return c;
}
`

/* ── Simulation ─────────────────────────────────────────────── */

export const SIM_VERT = /* glsl */ `${HEADER}
in vec2 aPos;
uniform vec2 texelSize;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

export const SPLAT = /* glsl */ `${HEADER}
in vec2 vUv;
uniform sampler2D uTarget;
uniform float aspect;
uniform vec3 color;
uniform vec2 point;
uniform float radius;
out vec4 outColor;
void main() {
  vec2 p = vUv - point;
  p.x *= aspect;
  vec3 splat = exp(-dot(p, p) / radius) * color;
  outColor = vec4(texture(uTarget, vUv).xyz + splat, 1.0);
}
`

export const ADVECT = /* glsl */ `${HEADER}
in vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 velTexel;
uniform vec2 flow;
uniform float dt;
uniform float dissipation;
out vec4 outColor;
void main() {
  vec2 coord = vUv - dt * (texture(uVelocity, vUv).xy * velTexel + flow);
  vec4 result = texture(uSource, coord);
  // Water flowing in from outside the screen is clean.
  if (coord.x < 0.0 || coord.x > 1.0 || coord.y < 0.0 || coord.y > 1.0) result = vec4(0.0);
  outColor = result / (1.0 + dissipation * dt);
}
`

export const DIVERGENCE = /* glsl */ `${HEADER}
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uVelocity;
out vec4 outColor;
void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}
`

export const CURL = /* glsl */ `${HEADER}
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uVelocity;
out vec4 outColor;
void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  outColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}
`

export const VORTICITY = /* glsl */ `${HEADER}
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
out vec4 outColor;
void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 velocity = texture(uVelocity, vUv).xy + force * dt;
  outColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
}
`

export const PRESSURE = /* glsl */ `${HEADER}
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
out vec4 outColor;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float divergence = texture(uDivergence, vUv).x;
  outColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
}
`

export const GRADIENT = /* glsl */ `${HEADER}
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
out vec4 outColor;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 velocity = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  outColor = vec4(velocity, 0.0, 1.0);
}
`

export const SCALE = /* glsl */ `${HEADER}
in vec2 vUv;
uniform sampler2D uTexture;
uniform float value;
out vec4 outColor;
void main() {
  outColor = value * texture(uTexture, vUv);
}
`

/**
 * The suminagashi drop. A drop of radius r at c moves every point p outside
 * it to c + (p - c) * sqrt(1 + r² / |p - c|²). We render the new field, so
 * each pixel looks up where its ink came from (the inverse map).
 */
export const DROP = /* glsl */ `${HEADER}
in vec2 vUv;
uniform sampler2D uDye;
uniform vec2 center;
uniform float radius;
uniform float aspect;
uniform float value;
uniform float soft;
out vec4 outColor;
void main() {
  vec2 d = vUv - center;
  d.x *= aspect;
  float L = length(d);
  float before = value;
  if (L > radius) {
    float s = sqrt(max(0.0, 1.0 - (radius * radius) / (L * L)));
    vec2 q = d * s;
    q.x /= aspect;
    before = texture(uDye, center + q).r;
  }
  float edge = smoothstep(radius - soft, radius + soft, L);
  outColor = vec4(mix(value, before, edge), 0.0, 0.0, 1.0);
}
`

/* ── Paper (the screen pass) ────────────────────────────────── */

export const SCREEN_VERT = /* glsl */ `${HEADER}
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

export const PAPER = /* glsl */ `${HEADER}
in vec2 vUv;
uniform sampler2D uDye;
uniform sampler2D uFiber;
uniform vec2 resolution;   // device px
uniform float pixelRatio;
uniform float scroll;      // css px
uniform vec3 paper;
uniform vec3 ink;
uniform float dark;
uniform sampler2D uVelocity;
uniform vec3 second;
uniform float time;
out vec4 outColor;
${NOISE}
void main() {
  // Fibres belong to the page, so they scroll with it.
  vec2 css = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / pixelRatio;
  vec2 page = vec2(css.x, css.y + scroll);
  float fibre = texture(uFiber, page / 420.0).r;
  float mottle = fbm(page / 380.0);

  // The page is made of the same data points as the first screen
  // (2026-12-28). They scroll with the page; a slow landscape passes under
  // them, and what the pointer stirs makes them swell.
  float cell = 14.0;
  vec2 m = (floor(page / cell) + 0.5) * cell;
  vec2 mUv = vec2(m.x, resolution.y / pixelRatio - (m.y - scroll)) * pixelRatio / resolution;
  vec2 flow = texture(uVelocity, mUv).xy * vec2(1.0, -1.0);
  float push = clamp(length(flow) * 0.0022, 0.0, 1.0);
  float dye = texture(uDye, mUv).r;
  float land = fbm(m / 520.0 + vec2(time * 0.012, 0.0));
  float ridge = smoothstep(0.42, 0.72, land);
  vec2 off = page - m - flow / max(length(flow), 1.0) * push * 4.0;
  float size = 0.7 + 0.75 * ridge + 2.6 * push + 3.0 * dye;
  float point = smoothstep(size + 0.6, size - 0.6, length(off));
  float seen = mix(0.13, 0.17, dark) * (0.45 + 0.9 * ridge) + 0.4 * push + 0.5 * dye;

  vec3 base = paper;
  base += mix(-0.012, 0.01, dark) * (mottle - 0.5) + mix(-0.012, 0.008, dark) * fibre;
  vec3 color = mix(base, mix(ink, second, clamp(push * 1.6 + dye, 0.0, 1.0)), clamp(point * seen, 0.0, 0.85));
  // Blue-noise-ish dither so the gradients never band.
  color += (hash(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) / 255.0 * 2.0;
  outColor = vec4(color, 1.0);
}
`

/* ── Planes: images, the cliff drawing, ensō circles ────────── */

export const PLANE_VERT = /* glsl */ `${HEADER}
in vec2 aPos;
uniform vec4 rect;        // css px: centre x, centre y, width, height
uniform float angle;      // radians, for prints that sit at a slant
uniform vec2 viewport;    // css px
out vec2 vUv;             // 0..1, y down (image space)
out vec2 vScreen;         // 0..1, y up (GL space)
void main() {
  vec2 a = aPos * 0.5 + 0.5;
  a.y = 1.0 - a.y;
  vec2 local = (a - 0.5) * rect.zw;
  float c = cos(angle);
  float s = sin(angle);
  vec2 px = rect.xy + vec2(c * local.x - s * local.y, s * local.x + c * local.y);
  vUv = a;
  vScreen = vec2(px.x / viewport.x, 1.0 - px.y / viewport.y);
  gl_Position = vec4(px.x / viewport.x * 2.0 - 1.0, 1.0 - px.y / viewport.y * 2.0, 0.0, 1.0);
}
`

export const PLANE = /* glsl */ `${HEADER}
in vec2 vUv;
in vec2 vScreen;
uniform sampler2D uTex;
uniform sampler2D uVelocity;
uniform int mode;          // 0 photo, 1 ink drawing (alpha), 2 ensō
uniform float aspect;      // plane width / height
uniform float imageAspect;
uniform float reveal;      // 0..1 arrival
uniform float hover;       // 0..1
uniform vec2 mouse;        // plane uv
uniform float seed;
uniform float time;
uniform float opacity;
uniform vec3 paper;
uniform vec3 ink;
uniform float dark;
uniform float wash;         // 1 = ink-wash print, 0 = natural colour
uniform vec2 rectSize;      // css px
uniform float mat;          // paper border, as a share of the short side (0 = none)
uniform vec3 second;
uniform vec3 accent;
uniform vec3 field;
uniform float gentle;       // 1 for photos of people: pixels stay off the middle (faces)
out vec4 outColor;
${NOISE}
${GRADE}

vec3 toneLow() { return dark > 0.5 ? paper : ink; }
vec3 toneHigh() { return dark > 0.5 ? ink : paper; }

void main() {
  // Water under the glass bends what is drawn on it, a little.
  vec2 flowOffset = texture(uVelocity, vScreen).xy * vec2(1.0, -1.0) * 0.00004;

  if (mode == 1) {
    // Ink drawing: soaks upward into the paper from its base.
    vec2 uv = vUv + flowOffset * 0.6;
    float a = texture(uTex, uv).a;
    float n = fbm(vUv * vec2(3.0, 7.0) + seed);
    float front = reveal * 1.35;
    float rise = (1.0 - vUv.y) + (n - 0.5) * 0.3;
    float m = smoothstep(front, front - 0.12, rise);
    // Pale ink on night paper is brighter than black on white: soften it.
    outColor = vec4(ink, a * m * opacity * mix(1.0, 0.86, dark));
    return;
  }

  if (mode == 4) {
    // A colour field with a sound wave in perspective, all points. The
    // playhead follows the pointer; what it has passed is lit.
    vec2 px = vUv * rectSize;
    float n0 = noise(px * 0.9) - 0.5;
    vec3 c = field + n0 * 0.02;
    float head = mix(0.62 + 0.06 * sin(time * 0.25 + seed), mouse.x, hover) * reveal;
    float lit = 0.0;
    float tall = min(rectSize.y * 0.56, 340.0);
    for (int i = 0; i < 20; i++) {
      float k = float(i) / 19.0;                    // 0 far, 1 near
      float persp = mix(0.42, 1.0, k);
      float gapX = 13.0 * persp;
      float cx = rectSize.x * 0.62;
      float col = floor((px.x - cx) / gapX);
      float x = (col + 0.5) * gapX;
      float world = (col + 0.5) * 13.0;
      float env = exp(-pow((x + cx - rectSize.x * 0.72) / (rectSize.x * 0.3), 2.0));
      float wave = noise(vec2(world * 0.011 + time * 0.16, k * 5.0 + seed)) * 0.7 + noise(vec2(world * 0.045 - time * 0.35, k * 9.0)) * 0.3;
      float beat = 0.75 + 0.25 * sin(time * 0.9 + k * 4.0);
      float y = rectSize.y - tall * mix(0.62, -0.02, pow(k, 1.25)) - max(wave - 0.22, 0.0) * env * tall * 0.85 * persp * beat;
      float size = mix(0.8, 2.1, k) * (0.75 + 0.6 * wave);
      float dotA = smoothstep(size + 0.6, size - 0.6, length(vec2(px.x - cx - x, px.y - y)));
      float a = dotA * mix(0.22, 0.85, k) * mix(0.35, 1.0, env);
      lit = max(lit, a);
    }
    float done = step(px.x / rectSize.x, head);
    vec3 tint = mix(mix(field, vec3(0.62, 0.72, 0.95), 0.75), second, done);
    c = mix(c, tint, lit * mix(0.75, 1.0, done) * reveal);
    float line = smoothstep(1.4, 0.6, abs(px.x - head * rectSize.x)) * smoothstep(rectSize.y - tall * 0.95, rectSize.y - tall * 0.6, px.y);
    c = mix(c, second, line * 0.9 * reveal);
    outColor = vec4(c, opacity);
    return;
  }

  if (mode == 3) {
    // A title: points first, then letters, as the playhead passes.
    vec2 px = vUv * rectSize;
    float front = reveal * 1.04;
    float cell = 4.0;
    vec2 id = floor(px / cell);
    vec2 mid = (id + 0.5) * cell;
    float ahead = clamp((vUv.x - front) / 0.6, 0.0, 1.0);
    float letter = texture(uTex, vUv).a;
    float data = texture(uTex, mid / rectSize).a;
    float n = hash(id + floor(time * 4.0));
    float point = smoothstep(0.52, 0.34, length(px - mid) / cell) * step(0.35, data) * step(ahead * 0.75, n);
    float a = mix(letter, point, step(front, vUv.x));
    float line = smoothstep(1.4, 0.6, abs(px.x - front * rectSize.x)) * step(0.001, reveal) * (1.0 - smoothstep(0.985, 1.0, reveal));
    outColor = vec4(mix(ink, accent, line), max(a, line) * opacity);
    return;
  }

  if (mode == 2) {
    // Ensō: one brush stroke drawn round, thick at the start, dry at the end.
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    p.y = -p.y;
    float r = 0.34;
    float ang = atan(p.y, p.x);
    float start = seed * 6.2831;
    float a = fract((start - ang) / 6.2831);       // 0..1 along the stroke, clockwise
    float len = 0.9 + 0.05 * fract(seed * 7.3);
    float drawn = reveal * len;
    float wobble = 0.012 * sin(a * 9.0 + seed * 20.0) + 0.008 * (noise(vec2(a * 18.0, seed * 9.0)) - 0.5);
    float dist = length(p) - r - wobble;
    float press = mix(0.082, 0.022, smoothstep(0.0, len, a)) * (0.85 + 0.3 * noise(vec2(a * 12.0, seed)));
    float body = smoothstep(press, press * 0.6, abs(dist + press * 0.15));
    float streak = noise(vec2(dist * 140.0, a * 3.0 + seed * 5.0));
    float dryness = smoothstep(0.35, 1.0, a / len);
    float dry = mix(1.0, smoothstep(0.2, 0.55, streak), dryness);
    float tip = smoothstep(drawn, drawn - 0.015, a);
    float headBlob = smoothstep(0.06, 0.0, a) * 0.25;
    float alpha = clamp(body * dry * tip + headBlob * body, 0.0, 1.0);
    outColor = vec4(ink, alpha * opacity * 0.92);
    return;
  }

  // Photo. A print can have a paper border; the picture sits inside it, whole.
  vec2 matUv = vec2(mat * min(rectSize.x, rectSize.y)) / rectSize;
  vec2 pUv = (vUv - matUv) / (1.0 - 2.0 * matUv);
  float onMat = mat > 0.0 ? 1.0 - step(0.0, pUv.x) * step(0.0, pUv.y) * step(pUv.x, 1.0) * step(pUv.y, 1.0) : 0.0;
  float innerAspect = (rectSize.x * (1.0 - 2.0 * matUv.x)) / (rectSize.y * (1.0 - 2.0 * matUv.y));

  // A ripple runs out from the pointer like a touch on water.
  vec2 rel = (vUv - mouse) * vec2(aspect, 1.0);
  float md = length(rel);
  float lens = hover * exp(-md * 3.2);
  vec2 ripple = (rel / max(md, 0.001)) * sin(md * 46.0 - time * 5.5) * 0.0065 * lens;
  ripple.x /= aspect;

  // The picture is generated in front of you: a playhead crosses it, ahead of
  // it lie data points, coarse and noisy, behind it the finished frame.
  float unit = min(rectSize.x, rectSize.y) < 220.0 ? 2.5 : 4.0;
  vec2 px = vUv * rectSize;
  vec2 big = floor(px / (unit * 4.0));
  float front = reveal * 1.02;
  float ahead = clamp(((big.x + 0.5) * unit * 4.0 / rectSize.x - front) / 0.5, 0.0, 1.0);
  float raw = step(front, vUv.x);
  // The edge of a finished picture falls apart into the same points.
  float fw = max(min(rectSize.x, rectSize.y) * 0.15, 16.0);
  vec2 half_ = min(px, rectSize - px);
  // Near the pointer it shows what it is made of. Faces stay whole.
  float near = hover * smoothstep(0.34, 0.05, md);
  float rim2 = smoothstep(0.28, 0.48, max(abs(pUv.x - 0.5), abs(pUv.y - 0.5)));
  near *= mix(1.0, 0.45 * rim2, gentle);
  float lv = ahead * 2.4 + (hash(big + seed) - 0.5) * 1.1;
  float cell = raw > 0.5 ? (lv > 1.75 ? unit * 4.0 : lv > 0.8 ? unit * 2.0 : unit) : unit;
  vec2 id = floor(px / cell);
  vec2 mid = (id + 0.5) * cell;
  float rimMid = min(min(mid.x, rectSize.x - mid.x), min(mid.y, rectSize.y - mid.y)) / fw;
  float solid = clamp(rimMid + (hash(id + seed * 9.0) - 0.5) * 0.35, 0.0, 1.0);
  float asPoints = max(raw, max(step(solid, 0.999), step(0.12, near)));
  float rad = mix(0.0, 0.74, pow(solid, 0.8)) * mix(1.0, 0.62, near);
  if (raw > 0.5) rad = min(rad, 0.2 + 0.28 * hash(id + floor(time * 3.0 + hash(id) * 5.0)));
  float point = smoothstep(rad + 0.09, rad - 0.09, length(px - mid) / cell);
  vec2 sampleUv = asPoints > 0.5 ? mix(pUv, (mid / rectSize - matUv) / (1.0 - 2.0 * matUv), 1.0) : pUv;
  vec2 scale = innerAspect > imageAspect ? vec2(1.0, imageAspect / innerAspect) : vec2(innerAspect / imageAspect, 1.0);
  vec2 uv = (sampleUv - 0.5) * scale + 0.5 + flowOffset + ripple * scale * (1.0 - asPoints);
  vec4 tex = texture(uTex, uv);
  vec3 graded = brandGrade(tex.rgb);
  float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  float l = smoothstep(0.04, 0.96, lum);
  vec3 inkWash = mix(toneLow(), toneHigh(), l);
  inkWash = mix(inkWash, toneHigh(), 0.06);
  // People stay in natural colour, only a breath of paper over them.
  vec3 natural = graded;
  vec3 base = mix(natural, inkWash, wash);

  float reach = hover * (length(vec2(aspect, 1.0)) + 0.2);
  float rings = 0.5 + 0.5 * cos(md * 70.0 - time * 2.4);
  float flood = smoothstep(reach, reach - 0.18, md);
  float colourMask = flood * mix(0.55 + 0.45 * rings, 1.0, smoothstep(0.6, 1.0, hover));

  vec3 color = mix(base, graded, colourMask * wash);
  // The crest of the ripple catches a little light.
  color += lens * 0.05 * sin(md * 46.0 - time * 5.5);
  // The paper border: warm, matte, a hair darker toward its outer edge.
  vec2 edge = min(vUv, 1.0 - vUv) * rectSize;
  float lip = smoothstep(0.0, 3.0, min(edge.x, edge.y));
  vec3 matPaper = mix(vec3(0.985, 0.975, 0.95), vec3(0.86, 0.84, 0.8), dark) * (0.94 + 0.06 * lip);
  color = mix(color, matPaper, onMat);
  float alpha = mix(1.0, point, asPoints) * tex.a * opacity;
  if (raw > 0.5) {
    float n = hash(id * 1.3 + floor(time * 3.0));
    color = mix(color, mix(ink, second, step(0.9, n)), step(1.0 - 0.4 * ahead, hash(id + 4.0)) * 0.8);
  }
  // The playhead itself, while it works.
  float line = smoothstep(1.4, 0.6, abs(px.x - front * rectSize.x)) * step(0.001, reveal) * (1.0 - smoothstep(0.985, 1.0, reveal));
  outColor = vec4(mix(color, accent, line), max(alpha, line));
}
`

/* ── Leaves: bamboo and ginkgo, brushed in ink, drifting on the wind ── */

export const LEAF_VERT = /* glsl */ `${HEADER}
in vec2 aPos;
uniform vec2 center;     // css px
uniform float size;      // css px
uniform float angle;
uniform float flip;      // -1..1, the leaf turning over
uniform float stretch;   // length / width of the quad
uniform vec2 viewport;
out vec2 vLocal;
void main() {
  vLocal = aPos;
  vec2 p = aPos * vec2(stretch, 1.0) * size * 0.5;
  p.y *= max(abs(flip), 0.12) * sign(flip + 0.0001);
  float c = cos(angle);
  float s = sin(angle);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  vec2 px = center + p;
  gl_Position = vec4(px.x / viewport.x * 2.0 - 1.0, 1.0 - px.y / viewport.y * 2.0, 0.0, 1.0);
}
`

export const LEAF = /* glsl */ `${HEADER}
in vec2 vLocal;
uniform int kind;        // 0 bamboo, 1 ginkgo
uniform float seed;
uniform float alpha;
uniform float shade;     // 0.6..1: how much light the turned leaf catches
uniform vec3 ink;
out vec4 outColor;
${NOISE}
void main() {
  vec2 p = vLocal;
  float a = 0.0;
  if (kind == 0) {
    // Bamboo leaf: one stroke, pressed at the base, lifted to a sharp tip.
    float t = p.x * 0.5 + 0.5;
    float w = 0.92 * sin(3.14159 * pow(clamp(t, 0.0, 1.0), 0.62));
    w *= 0.9 + 0.18 * noise(vec2(t * 6.0, seed * 13.0));
    float edge = abs(p.y) - w;
    a = smoothstep(0.06, -0.04, edge);
    // Dry brush: streaks along the stroke, more of them toward the tip.
    float streak = noise(vec2(t * 3.0 + seed, p.y * 9.0 + seed * 7.0));
    a *= mix(1.0, smoothstep(0.18, 0.5, streak), smoothstep(0.45, 1.0, t) * 0.7);
    // Ink pools at the base, the tip is a lifted, paler stroke.
    a *= 0.5 + 0.5 * smoothstep(1.0, 0.05, t);
    // Hairline stem.
    a = max(a, smoothstep(0.05, 0.0, abs(p.y)) * step(p.x, -0.86) * step(-1.0, p.x) * 0.8);
  } else {
    // Ginkgo: a fan from the stem, split in the middle, veined.
    vec2 q = vec2(p.x, p.y + 0.62);
    float r = length(q);
    float th = atan(q.x, q.y);
    float notch = 0.16 * exp(-pow(th / 0.09, 2.0));
    float rim = 0.95 - notch + 0.035 * sin(th * 23.0 + seed * 9.0);
    float fan = smoothstep(0.02, -0.02, r - rim) * smoothstep(1.02, 0.86, abs(th));
    float base = smoothstep(0.18, 0.34, r);
    float veins = 0.82 + 0.18 * smoothstep(0.35, 0.65, abs(fract(th * 9.0 + seed) - 0.5) * 2.0);
    a = fan * mix(0.6, 1.0, base) * veins;
    // Stem.
    a = max(a, smoothstep(0.045, 0.0, abs(p.x)) * step(-1.0, p.y) * step(p.y, -0.55));
  }
  outColor = vec4(ink, a * alpha * shade);
}
`

/* ── Pixel dust: pixels that come loose from an image and drift away ── */

export const DUST_VERT = /* glsl */ `${HEADER}
in vec2 aPos;    // css px
in vec2 aUv;     // where in the image it came from
in vec2 aMeta;   // alpha, size (css px)
uniform vec2 viewport;
uniform float pixelRatio;
out vec2 vUv;
out float vAlpha;
void main() {
  vUv = aUv;
  vAlpha = aMeta.x;
  gl_PointSize = aMeta.y * pixelRatio;
  gl_Position = vec4(aPos.x / viewport.x * 2.0 - 1.0, 1.0 - aPos.y / viewport.y * 2.0, 0.0, 1.0);
}
`

export const DUST = /* glsl */ `${HEADER}
in vec2 vUv;
in float vAlpha;
uniform sampler2D uTex;
uniform float wash;
uniform float hover;
uniform vec3 paper;
uniform vec3 ink;
uniform float dark;
out vec4 outColor;
${GRADE}
void main() {
  vec4 tex = texture(uTex, vUv);
  float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  vec3 lo = dark > 0.5 ? paper : ink;
  vec3 hi = dark > 0.5 ? ink : paper;
  vec3 inkTone = mix(lo, hi, smoothstep(0.04, 0.96, lum));
  vec3 color = mix(brandGrade(tex.rgb), inkTone, wash * (1.0 - hover));
  // round, like every other point on the page
  float r = length(gl_PointCoord - 0.5);
  outColor = vec4(color, vAlpha * tex.a * smoothstep(0.5, 0.38, r));
}
`
