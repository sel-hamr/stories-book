// The liquid change between two photos: the old photo melts into a sheet of liquid that runs off the
// card, its front edge wavy and shedding drops, and uncovers the new photo settling underneath.

export const LIQUID_VERTEX = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const LIQUID_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;

uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform float uFromAspect;
uniform float uToAspect;
uniform float uAspect;
uniform float uProgress;
uniform float uDir;
uniform float uSeed;
uniform float uFade;

in vec2 vUv;
out vec4 outColor;

const float PI = 3.14159265;
// How runny the liquid is: scales the waves of its front edge and the ripples of the old photo.
const float RUNNY = 1.65;
const int DROPS = 14;

float hash11(float n) {
  n = fract(n * 0.1031);
  n *= n + 33.33;
  n *= n + n;
  return fract(n);
}

float hash21(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float bottom = mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x);
  float top = mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x);
  return mix(bottom, top, u.y);
}

// A random number in [0, 1) for one property (salt) of one drop, new for every change.
float dropRandom(float drop, float salt) {
  return hash11(drop * 7.13 + salt * 61.7 + uSeed * 3.71);
}

// object-fit: cover of an image of the given aspect, zoomed about the centre.
vec2 cover(vec2 uv, float image, float zoom) {
  vec2 scale = uAspect > image ? vec2(1.0, image / uAspect) : vec2(uAspect / image, 1.0);
  return (uv - 0.5) * scale / zoom + 0.5;
}

// Height of the liquid's front edge at x, in card heights from the centre. It crosses the whole
// card, and its waves swell in the middle of the change and calm down at both ends. A card
// narrower than it is tall still gets as many waves across as a square one.
float front(float x, float p) {
  float travel = mix(-0.78, 0.78, p);
  x /= min(uAspect, 1.0);
  float wave = sin(x * 4.1 + uSeed)
    + 0.55 * sin(x * 9.3 - uSeed * 1.3 + p * 4.0)
    + 0.3 * sin(x * 16.7 + uSeed * 2.9);
  return travel - 0.15 * RUNNY * sin(PI * p) * (0.55 + 0.45 * wave);
}

// Smooth union, so drops leaving the edge stay joined to it by a neck of liquid.
float smoothUnion(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  float p = uProgress;
  // Card space, in card heights. Going back flips it, so the liquid always runs along +y.
  vec2 pos = vec2((vUv.x - 0.5) * uAspect, (vUv.y - 0.5) * uDir);

  // Signed distance to the liquid, which carries the old photo: negative inside.
  float body = front(pos.x, p) - pos.y;

  // Drops leave the edge at their own moment, trail behind it and shrink away.
  for (int i = 0; i < DROPS; i++) {
    float f = float(i);
    float born = 0.1 + 0.45 * dropRandom(f, 1.0);
    float life = min(0.15 + 0.2 * dropRandom(f, 2.0), 0.8 - born);
    float t = (p - born) / life;
    if (t <= 0.0 || t >= 1.0) continue;
    float x = (dropRandom(f, 3.0) - 0.5) * 0.95 * uAspect;
    float start = front(x, born) - 0.02;
    float trail = 0.15 + 0.35 * dropRandom(f, 4.0);
    vec2 centre = vec2(x + (dropRandom(f, 5.0) - 0.5) * 0.08 * t, mix(start, front(x, p), trail));
    float radius = (0.018 + 0.032 * dropRandom(f, 6.0)) * sqrt(1.0 - t) * smoothstep(0.0, 0.12, t);
    body = smoothUnion(body, length(pos - centre) - radius, 0.03);
  }

  float edge = max(fwidth(body), 1e-4);
  float liquid = uFade > 0.5 ? 1.0 - p : 1.0 - smoothstep(-edge, edge, body);
  // Reduced motion: a plain crossfade, nothing ripples, moves or zooms.
  float still = 1.0 - uFade;
  float shade = still * step(0.001, p);

  // Old photo: ripples like liquid (noise warped by noise, stretched along the run), is pulled
  // along and swells a little. Darker just inside the edge, like a thick body of liquid.
  float melt = still * RUNNY * smoothstep(0.0, 0.25, p);
  vec2 cell = vec2(vUv.x * uAspect, vUv.y) * vec2(22.0, 9.0);
  vec2 flow = vec2(0.0, 3.0 * p);
  vec2 warp = vec2(valueNoise(cell + flow), valueNoise(cell.yx * 1.3 - flow + 4.7));
  vec2 ripple = vec2(
    valueNoise(cell * 1.8 + warp * 2.8 + 1.3),
    valueNoise(cell * 1.8 + warp * 2.8 + 7.9)
  ) - 0.5;
  vec2 fromUv = vUv + ripple * vec2(0.035, 0.05) * melt - vec2(0.0, 0.1 * p * p * uDir * still);
  vec3 from = texture(uFrom, cover(fromUv, uFromAspect, 1.0 + 0.04 * p * still)).rgb;
  from *= 1.0 - 0.25 * shade * (1.0 - smoothstep(0.0, 0.025, -body));

  // New photo: settles from a small zoom, in the shadow of the liquid just past its edge.
  vec3 to = texture(uTo, cover(vUv, uToAspect, 1.0 + 0.08 * (1.0 - p) * still)).rgb;
  to *= 1.0 - 0.35 * shade * (1.0 - p) * (1.0 - smoothstep(0.0, 0.06, body));

  outColor = vec4(toSrgb(mix(to, from, liquid)), 1.0);
}
`;
