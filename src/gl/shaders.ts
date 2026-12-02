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
uniform vec2 dyeTexel;
uniform vec2 resolution;   // device px
uniform float pixelRatio;
uniform float scroll;      // css px
uniform vec3 paper;
uniform vec3 ink;
uniform float dark;
uniform float strength;
uniform float time;
out vec4 outColor;
${NOISE}
void main() {
  // Fibres belong to the page, so they scroll with it.
  vec2 css = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / pixelRatio;
  vec2 page = vec2(css.x, css.y + scroll);
  float fibre = texture(uFiber, page / 420.0).r;
  float mottle = fbm(page / 380.0);

  float dye = texture(uDye, vUv).r;
  float dl = texture(uDye, vUv - vec2(dyeTexel.x, 0.0)).r;
  float dr = texture(uDye, vUv + vec2(dyeTexel.x, 0.0)).r;
  float dt = texture(uDye, vUv + vec2(0.0, dyeTexel.y)).r;
  float db = texture(uDye, vUv - vec2(0.0, dyeTexel.y)).r;
  // Ink pools at the edge of each ring, like sumi on water.
  float edge = length(vec2(dr - dl, dt - db));

  float amount = dye * (0.8 + 0.4 * fibre) + edge * 0.9;
  float inkAlpha = clamp(amount * strength, 0.0, 0.9);

  vec3 base = paper;
  // Light paper: fibres are a little darker. Dark paper: a little lighter.
  base += mix(-0.045, 0.03, dark) * fibre;
  base += mix(-0.018, 0.012, dark) * (mottle - 0.5);
  vec3 color = mix(base, ink, inkAlpha);
  // Blue-noise-ish dither so the gradients never band.
  color += (hash(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) / 255.0 * 2.0;
  outColor = vec4(color, 1.0);
}
`

/* ── Planes: images, the cliff drawing, ensō circles ────────── */

export const PLANE_VERT = /* glsl */ `${HEADER}
in vec2 aPos;
uniform vec4 rect;        // css px: left, top, width, height
uniform vec2 viewport;    // css px
out vec2 vUv;             // 0..1, y down (image space)
out vec2 vScreen;         // 0..1, y up (GL space)
void main() {
  vec2 a = aPos * 0.5 + 0.5;
  a.y = 1.0 - a.y;
  vec2 px = rect.xy + a * rect.zw;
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
out vec4 outColor;
${NOISE}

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

  // Photo: printed as an ink wash; colour floods in through rings on hover.
  vec2 scale = aspect > imageAspect ? vec2(1.0, imageAspect / aspect) : vec2(aspect / imageAspect, 1.0);
  vec2 uv = (vUv - 0.5) * scale + 0.5 + flowOffset;
  vec4 tex = texture(uTex, uv);
  float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  float l = smoothstep(0.04, 0.96, lum);
  vec3 wash = mix(toneLow(), toneHigh(), l);
  // Paper shows through a wash.
  wash = mix(wash, toneHigh(), 0.06);

  vec2 q = (vUv - 0.5) * vec2(aspect, 1.0);
  float d = length(q) / length(vec2(aspect, 1.0) * 0.5);
  float n = fbm(vUv * 4.0 + seed);
  float front = reveal * 1.3;
  float shape = d + (n - 0.5) * 0.22;
  float m = smoothstep(front, front - 0.06, shape);
  float rim = smoothstep(0.035, 0.0, abs(shape - front + 0.03)) * (1.0 - smoothstep(0.75, 1.0, reveal));

  float md = length((vUv - mouse) * vec2(aspect, 1.0));
  float reach = hover * (length(vec2(aspect, 1.0)) + 0.2);
  float rings = 0.5 + 0.5 * cos(md * 70.0 - time * 2.4);
  float flood = smoothstep(reach, reach - 0.18, md);
  float colourMask = flood * mix(0.55 + 0.45 * rings, 1.0, smoothstep(0.6, 1.0, hover));

  vec3 color = mix(wash, tex.rgb, colourMask);
  color = mix(color, toneLow(), rim * 0.85);
  outColor = vec4(color, m * tex.a * opacity);
}
`
