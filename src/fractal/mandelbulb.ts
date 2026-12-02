// THE MANDELBULB: her fractal, ray-marched on the phone's GPU. Crimson in the hollows, green up the walls, cream on
// the florets. One shader, shared by the app (expo-gl) and any plain WebGL page.

export const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uYaw;
uniform float uPitch;
uniform float uPower;
uniform float uIter;
uniform float uZoom;
uniform vec3 uBg;

float map(vec3 p, out vec4 trap) {
  vec3 w = p;
  float m = dot(w, w);
  trap = vec4(abs(w), m);
  float dz = 1.0;
  for (int i = 0; i < 10; i++) {
    if (float(i) >= uIter) break;
    float r = sqrt(m);
    float b = uPower * acos(clamp(w.y / max(r, 1e-6), -1.0, 1.0));
    float a = uPower * atan(w.x, w.z);
    float rp = pow(r, uPower - 1.0);
    dz = uPower * rp * dz + 1.0;
    w = p + rp * r * vec3(sin(b) * sin(a), cos(b), sin(b) * cos(a));
    trap = min(trap, vec4(abs(w), m));
    m = dot(w, w);
    if (m > 256.0) break;
  }
  return 0.25 * log(m) * sqrt(m) / dz;
}

vec2 sphere(vec3 ro, vec3 rd, float r) {
  float b = dot(ro, rd);
  float c = dot(ro, ro) - r * r;
  float h = b * b - c;
  if (h < 0.0) return vec2(-1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

float march(vec3 ro, vec3 rd, out vec4 trap, out float steps, float px) {
  steps = 0.0;
  vec2 bs = sphere(ro, rd, 1.25);
  if (bs.y < 0.0) return -1.0;
  float t = max(bs.x, 0.0);
  float hit = -1.0;
  for (int i = 0; i < 120; i++) {
    vec3 p = ro + rd * t;
    float h = map(p, trap);
    if (h < px * t) { hit = t; break; }
    t += h;
    steps += 1.0;
    if (t > bs.y) break;
  }
  return hit;
}

vec3 normalAt(vec3 p, float t, float px) {
  vec4 tmp;
  vec2 e = vec2(1.0, -1.0) * 0.5773 * px * t;
  return normalize(e.xyy * map(p + e.xyy, tmp) + e.yyx * map(p + e.yyx, tmp) +
                   e.yxy * map(p + e.yxy, tmp) + e.xxx * map(p + e.xxx, tmp));
}

float shadow(vec3 ro, vec3 rd) {
  vec4 tmp;
  float res = 1.0;
  float t = 0.01;
  for (int i = 0; i < 24; i++) {
    float h = map(ro + rd * t, tmp);
    res = min(res, 10.0 * h / t);
    t += clamp(h, 0.01, 0.2);
    if (res < 0.02 || t > 1.6) break;
  }
  return clamp(res, 0.0, 1.0);
}

void main() {
  vec2 frag = vUv * uRes;
  vec2 q = (2.0 * frag - uRes) / min(uRes.x, uRes.y);
  float cy = cos(uYaw), sy = sin(uYaw), cp = cos(uPitch), sp = sin(uPitch);
  vec3 ro = uZoom * vec3(sy * cp, sp, cy * cp);
  vec3 ta = vec3(0.0);
  vec3 cw = normalize(ta - ro);
  vec3 cu = normalize(cross(cw, vec3(0.0, 1.0, 0.0)));
  vec3 cv = cross(cu, cw);
  vec3 rd = normalize(q.x * cu + q.y * cv + 1.9 * cw);
  float px = 1.6 / (min(uRes.x, uRes.y) * 1.9);

  // the stage: a soft pool of light behind her fractal
  float vig = 1.0 - 0.55 * dot(q, q) * 0.5;
  vec3 col = uBg * clamp(vig, 0.0, 1.2);

  vec4 trap;
  float steps;
  float t = march(ro, rd, trap, steps, px);
  if (t > 0.0) {
    vec3 p = ro + rd * t;
    vec3 n = normalAt(p, t, px);
    float occ = clamp(1.0 - steps / 70.0, 0.0, 1.0);
    occ = 0.38 + 0.62 * occ;

    // her palette, picked in screen colour and taken to linear light
    vec3 crimson = pow(vec3(0.76, 0.13, 0.25), vec3(2.2));
    vec3 garnet = pow(vec3(0.45, 0.05, 0.12), vec3(2.2));
    vec3 green = pow(vec3(0.33, 0.68, 0.44), vec3(2.2));
    vec3 pine = pow(vec3(0.13, 0.42, 0.27), vec3(2.2));
    vec3 cream = pow(vec3(0.93, 0.89, 0.83), vec3(2.2));
    vec3 blush = pow(vec3(0.91, 0.76, 0.73), vec3(2.2));
    float ring = clamp((trap.x + trap.z) * 0.85, 0.0, 1.0);
    float band = clamp(trap.y * 1.7, 0.0, 1.0);
    // height over the surface: the hollows sit low, the florets ride high
    float h = (length(p) - 0.7) / 0.45 + (ring - 0.5) * 0.10 + (band - 0.5) * 0.06;
    vec3 rose = pow(vec3(0.90, 0.47, 0.55), vec3(2.2));
    vec3 mint = pow(vec3(0.58, 0.84, 0.66), vec3(2.2));
    vec3 alb = mix(garnet, crimson, smoothstep(0.18, 0.40, h));
    alb = mix(alb, rose, smoothstep(0.55, 0.95, ring) * 0.45);           // the pink sheen along the swirls
    alb = mix(alb, pine, smoothstep(0.46, 0.54, h));
    alb = mix(alb, green, smoothstep(0.54, 0.66, h));
    alb = mix(alb, mint, smoothstep(0.60, 0.74, h) * smoothstep(0.35, 0.85, band) * 0.6);
    alb = mix(alb, blush, smoothstep(0.70, 0.80, h) * 0.75);
    alb = mix(alb, cream, smoothstep(0.78, 0.92, h));

    vec3 key = normalize(vec3(-0.55, 0.75, 0.55));
    vec3 fillL = normalize(vec3(0.7, -0.15, -0.5));
    float dif = clamp(dot(n, key), 0.0, 1.0);
    float sha = dif > 0.001 ? shadow(p + n * 0.002, key) : 0.0;
    float fil = clamp(dot(n, fillL), 0.0, 1.0);
    float amb = 0.55 + 0.45 * n.y;
    float fre = pow(clamp(1.0 + dot(n, rd), 0.0, 1.0), 2.5);
    float spe = pow(clamp(dot(reflect(rd, n), key), 0.0, 1.0), 24.0) * dif * sha;

    vec3 lin = vec3(1.25, 1.18, 1.10) * dif * sha
             + vec3(0.30, 0.42, 0.46) * fil * occ
             + vec3(0.40, 0.36, 0.38) * amb * occ
             + vec3(0.60, 0.55, 0.65) * fre * occ;
    col = alb * lin * occ + vec3(1.0, 0.95, 0.9) * spe * 0.45;
    col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
  }
  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`;
