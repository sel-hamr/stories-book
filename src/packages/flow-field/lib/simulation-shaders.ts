export const QUAD_VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

/** Rotation of the velocity field, used to keep small swirls alive. */
export const CURL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uFlow;
uniform vec2 uTexel;
void main() {
  float l = texture(uFlow, vUv - vec2(uTexel.x, 0.0)).y;
  float r = texture(uFlow, vUv + vec2(uTexel.x, 0.0)).y;
  float b = texture(uFlow, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture(uFlow, vUv + vec2(0.0, uTexel.y)).x;
  outColor = vec4(0.5 * ((r - l) - (t - b)), 0.0, 0.0, 1.0);
}`;

/** Advects velocity (xy) and image displacement (zw), then adds the pointer's push. */
export const FLOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uFlow;
uniform sampler2D uCurl;
uniform vec2 uTexel;
uniform vec2 uSize;
uniform float uDt;
uniform float uDecay;
uniform float uRelax;
uniform float uVorticity;
uniform vec2 uPointer;
uniform vec2 uPointerVelocity;
uniform float uPointerStrength;
uniform float uRadius;
uniform float uMaxSpeed;
uniform float uMaxShift;
void main() {
  vec2 v0 = texture(uFlow, vUv).xy;
  vec2 back = vUv - v0 * uDt / uSize;
  vec4 s = texture(uFlow, back);
  vec4 n = texture(uFlow, back + vec2(uTexel.x, 0.0))
    + texture(uFlow, back - vec2(uTexel.x, 0.0))
    + texture(uFlow, back + vec2(0.0, uTexel.y))
    + texture(uFlow, back - vec2(0.0, uTexel.y));
  s = mix(s, n * 0.25, vec4(0.2, 0.2, 0.32, 0.32));
  vec2 v = s.xy;
  vec2 shift = s.zw;
  float cl = texture(uCurl, vUv - vec2(uTexel.x, 0.0)).x;
  float cr = texture(uCurl, vUv + vec2(uTexel.x, 0.0)).x;
  float cb = texture(uCurl, vUv - vec2(0.0, uTexel.y)).x;
  float ct = texture(uCurl, vUv + vec2(0.0, uTexel.y)).x;
  float c = texture(uCurl, vUv).x;
  vec2 grad = vec2(abs(cr) - abs(cl), abs(ct) - abs(cb));
  grad /= length(grad) + 1e-4;
  v += vec2(grad.y, -grad.x) * c * uVorticity * uDt;
  v *= uDecay;
  vec2 d = vUv * uSize - uPointer;
  float g = exp(-dot(d, d) / (uRadius * uRadius)) * uPointerStrength;
  v += (uPointerVelocity - v) * g;
  float speed = length(v);
  if (speed > uMaxSpeed) v *= uMaxSpeed / speed;
  shift = (shift + v * uDt * 0.4) * uRelax;
  float reach = length(shift);
  if (reach > uMaxShift) shift *= uMaxShift / reach;
  outColor = vec4(v, shift);
}`;
