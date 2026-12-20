/**
 * Draws the image: smeared along the flow, dithered over the mask, fading into its own floor colour.
 * While `uBlend` < 1 the previous image (`uFrom*`) dissolves into the current one through soft noise.
 */
export const DISPLAY_FRAGMENT = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uLight;
uniform sampler2D uDark;
uniform sampler2D uFlow;
uniform vec2 uSize;
uniform vec2 uSimSize;
uniform float uDpr;
uniform vec2 uImageSize;
uniform vec2 uFocus;
uniform float uZoom;
uniform vec2 uParallax;
uniform float uIntro;
uniform float uMix;
uniform float uSwap;
uniform vec3 uTopLight;
uniform vec3 uTopDark;
uniform sampler2D uFloorLight;
uniform sampler2D uFloorDark;
uniform vec2 uFade;
uniform sampler2D uMask;
uniform sampler2D uFromLight;
uniform sampler2D uFromDark;
uniform sampler2D uFromFloorLight;
uniform sampler2D uFromFloorDark;
uniform sampler2D uFromMask;
uniform vec2 uFromImageSize;
uniform vec3 uFromTopLight;
uniform vec3 uFromTopDark;
uniform float uBlend;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerActive;
uniform vec2 uDepth;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float bayer(vec2 c) {
  int x = int(mod(c.x, 4.0));
  int y = int(mod(c.y, 4.0));
  int i = x + y * 4;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return (m[i] + 0.5) / 16.0;
}

float noise(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec2 coverUv(vec2 p, vec2 imageSize) {
  vec2 uv = p / uSize;
  float sa = uSize.x / uSize.y;
  float ia = imageSize.x / imageSize.y;
  vec2 scale = sa > ia ? vec2(1.0, ia / sa) : vec2(sa / ia, 1.0);
  vec2 window = scale / (uZoom * (1.0 + 0.06 * (1.0 - uIntro)));
  vec2 center = vec2(
    window.x <= 1.0 ? clamp(uFocus.x, window.x * 0.5, 1.0 - window.x * 0.5) : 0.5,
    window.y <= 1.0 ? clamp(uFocus.y, window.y * 0.5, 1.0 - window.y * 0.5) : 1.0 - window.y * 0.5
  );
  return center + (uv - 0.5) * window + uParallax * min(window, vec2(1.0));
}

vec3 sampleScene(vec2 p, vec2 imageSize, sampler2D lightImage, sampler2D darkImage, vec3 topLight, vec3 topDark) {
  vec2 uv = coverUv(p, imageSize);
  vec2 safe = clamp(uv, vec2(0.001), vec2(0.999));
  vec3 light = textureLod(lightImage, safe, 0.0).rgb;
  vec3 dark = textureLod(darkImage, safe, 0.0).rgb;
  vec3 color = mix(light, dark, uMix);
  float above = smoothstep(0.03, -0.06, uv.y);
  if (above > 0.0) {
    vec3 top = mix(topLight, topDark, uMix);
    float grain = (hash(floor(p * uDpr) + 0.5) - 0.5) * mix(0.022, 0.012, uMix);
    color = mix(color, top + grain, above);
  }
  return color;
}

/** How much of the current image shows at p: 0 before the change, 1 after, a soft noisy front between. */
float reveal(vec2 p) {
  if (uBlend >= 1.0) return 1.0;
  float n = noise(p * 0.0045) * 0.65 + noise(p * 0.019 + 3.1) * 0.35;
  float front = uBlend * 1.5 - 0.25;
  return smoothstep(n - 0.25, n + 0.25, front);
}

vec3 sampleImage(vec2 p) {
  vec3 color = sampleScene(p, uImageSize, uLight, uDark, uTopLight, uTopDark);
  if (uBlend < 1.0) {
    vec3 from = sampleScene(p, uFromImageSize, uFromLight, uFromDark, uFromTopLight, uFromTopDark);
    color = mix(from, color, reveal(p));
  }
  return color;
}

vec4 fieldAt(vec2 p) {
  vec2 uv = vec2(p.x / uSize.x, 1.0 - p.y / uSize.y);
  vec2 o = 2.5 / uSimSize;
  vec4 f = textureLod(uFlow, uv, 0.0) * 0.2
    + textureLod(uFlow, uv + vec2(o.x, 0.0), 0.0) * 0.1
    + textureLod(uFlow, uv - vec2(o.x, 0.0), 0.0) * 0.1
    + textureLod(uFlow, uv + vec2(0.0, o.y), 0.0) * 0.1
    + textureLod(uFlow, uv - vec2(0.0, o.y), 0.0) * 0.1
    + textureLod(uFlow, uv + o, 0.0) * 0.1
    + textureLod(uFlow, uv - o, 0.0) * 0.1
    + textureLod(uFlow, uv + vec2(o.x, -o.y), 0.0) * 0.1
    + textureLod(uFlow, uv + vec2(-o.x, o.y), 0.0) * 0.1;
  return vec4(f.x, -f.y, f.z, -f.w);
}

vec2 flowAt(vec2 p) {
  vec2 v = textureLod(uFlow, vec2(p.x / uSize.x, 1.0 - p.y / uSize.y), 0.0).xy;
  vec2 d = vec2(v.x, -v.y) * 0.075;
  float l = length(d);
  return l > 240.0 ? d * 240.0 / l : d;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float smear = pow(1.0 - uIntro, 2.3) + uSwap * 0.55;
  vec2 extra = vec2(-uSize.x * 0.2 * smear, 0.0);
  vec4 field = fieldAt(p);
  vec2 shift = field.zw;
  vec2 disp = field.xy * 0.075;
  float len = length(disp);
  if (len > 240.0) disp *= 240.0 / len;
  disp += extra;
  len = length(disp);
  vec2 origin = p - shift;

  vec3 color;
  if (len < 0.4) {
    color = sampleImage(origin);
  } else {
    float streak = smoothstep(8.0, 120.0, len);
    vec2 q = origin - disp * 0.24;
    vec3 acc = vec3(0.0);
    float total = 0.0;
    for (int i = 0; i < 16; i++) {
      float t = float(i) / 15.0;
      float w = (1.0 - t * 0.7) * (0.8 + 0.2 * cos(6.2832 * t * 3.0));
      vec3 s = sampleImage(q);
      float l = dot(s, vec3(0.299, 0.587, 0.114));
      vec3 vivid = clamp(vec3(l) + (s - vec3(l)) * 1.9, 0.0, 1.0) * (1.0 + 0.35 * t);
      s = mix(s, vivid, streak * smoothstep(0.1, 0.9, t));
      acc += s * w;
      total += w;
      q -= (flowAt(q) + extra) / 15.0;
    }
    color = clamp(acc / total, 0.0, 1.0);
    vec2 dir = disp / len;
    float split = min(len * 0.022, 2.2);
    float k = smoothstep(10.0, 70.0, len) * 0.55;
    vec3 base = sampleImage(origin);
    color.r += (sampleImage(origin + dir * split).r - base.r) * k;
    color.b += (sampleImage(origin - dir * split).b - base.b) * k;
    color = clamp(color, 0.0, 1.0);
  }

  float near = 0.0;
  if (uPointerActive > 0.001) {
    vec2 dpt = p - uPointer;
    near = uPointerActive * exp(-dot(dpt, dpt) / 26000.0);
  }
  float cell = 7.0;
  vec2 grid = p + uDepth;
  vec2 cid = floor(grid / cell);
  vec2 f = fract(grid / cell) - 0.5;
  vec2 center = (cid + 0.5) * cell - uDepth;
  float mask = textureLod(uMask, clamp(coverUv(center, uImageSize), 0.0, 1.0), 0.0).r;
  if (uBlend < 1.0) {
    float fromMask = textureLod(uFromMask, clamp(coverUv(center, uFromImageSize), 0.0, 1.0), 0.0).r;
    mask = mix(fromMask, mask, reveal(center));
  }
  if (mask > 0.01) {
    vec2 at = center - shift;
    vec3 src = (sampleImage(at + vec2(-1.75, -1.75)) + sampleImage(at + vec2(1.75, 1.75))) * 0.5;
    float lum = dot(src, vec3(0.299, 0.587, 0.114));
    float chroma = max(max(src.r, src.g), src.b) - min(min(src.r, src.g), src.b);
    float value = mix(
      clamp(chroma * 3.2 + (1.0 - lum) * 0.42 - 0.1, 0.0, 1.0),
      clamp((lum - 0.5) * 1.1 + 0.5, 0.0, 1.0),
      uMix
    );
    float pick = hash(cid * 1.31 + 7.7);
    float level = hash(cid * 2.17 + 14.1);
    float coverage = mix(0.34, 0.8, near);
    float threshold = mix(0.4, 0.18, near);
    float density = clamp(coverage * mix(1.0, 0.25 + value * 1.25, 0.6), 0.0, 1.0);
    float show = smoothstep(pick - 0.14, pick + 0.14, density)
      * smoothstep(threshold, threshold + 0.24, value);
    float b = bayer(cid) * 0.7 + 0.02;
    float ordered = smoothstep(b - 0.14, b + 0.14, value + near * 0.25);
    float alpha = show * ordered * mix(1.0, 0.25 + 0.75 * level, 0.7) * 0.92;
    float wave = 0.5 + 0.5 * sin(uTime * (0.35 + level * 0.55) + pick * 6.2832);
    alpha *= 1.0 - 0.22 * wave;
    alpha *= smoothstep(0.05, 0.6, mask);
    float blur = (1.0 - near * 0.65) * (0.45 + 0.55 * hash(cid * 0.73 + 3.0));
    float edge = max(abs(f.x), abs(f.y));
    float crisp = 1.0 - smoothstep(0.22, 0.4, edge);
    float blob = exp(-dot(f, f) * 7.0) * 0.85;
    float body = mix(crisp, blob, blur);
    float halo = exp(-dot(f, f) * 3.2) * mix(0.25, 0.5, blur) * uMix;
    float peak = max(max(src.r, src.g), max(src.b, 0.08));
    vec3 tint = src / peak;
    vec3 ink = mix(tint * 0.78, mix(mix(tint, vec3(1.0), 0.08), vec3(1.0), 0.5), uMix);
    float under = mask * 0.45 * uMix;
    color = mix(color, color * 0.58, under);
    color = color * (1.0 - alpha * body) + ink * alpha * (body + halo);
  }

  float fade = smoothstep(uFade.x, uFade.y, p.y);
  if (fade > 0.0) {
    float u = clamp(coverUv(p, uImageSize).x, 0.0, 1.0);
    vec3 floorColor = mix(
      textureLod(uFloorLight, vec2(u, 0.5), 0.0).rgb,
      textureLod(uFloorDark, vec2(u, 0.5), 0.0).rgb,
      uMix
    );
    if (uBlend < 1.0) {
      float v = clamp(coverUv(p, uFromImageSize).x, 0.0, 1.0);
      vec3 fromFloor = mix(
        textureLod(uFromFloorLight, vec2(v, 0.5), 0.0).rgb,
        textureLod(uFromFloorDark, vec2(v, 0.5), 0.0).rgb,
        uMix
      );
      floorColor = mix(fromFloor, floorColor, reveal(p));
    }
    color = mix(color, floorColor, fade * fade * (3.0 - 2.0 * fade));
  }

  outColor = vec4(color, 1.0);
}`;
