import { Camera, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';

const vertexShader = `
varying vec2 uvAtPixel;
void main() {
  uvAtPixel = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = `
varying vec2 uvAtPixel;
uniform float power;
uniform float phase;
uniform vec2 viewport;
uniform float distanceFromCore;
uniform float bearing;
uniform float focus;
uniform float pitch;

vec3 field(vec3 p) {
  vec3 z = p;
  float dr = 1.0;
  float r = .0;
  float trap = 2.0;
  float radial = 2.0;
  // The Mandelbulb generalizes z^n + c to spherical coordinates.
  for (int i = 0; i < 8; i++) {
    r = max(length(z), .00001);
    if (r > 4.0) break;
    trap = min(trap, abs(z.y) + .34 * abs(z.z));
    radial = min(radial, r);
    float theta = acos(clamp(z.z / r, -1.0, 1.0));
    float phi = atan(z.y, z.x);
    float raised = pow(r, power);
    dr = pow(r, power - 1.0) * power * dr + 1.0;
    theta *= power;
    phi *= power;
    z = raised * vec3(sin(theta) * cos(phi), sin(theta) * sin(phi), cos(theta)) + p;
  }
  return vec3(.5 * log(r) * r / dr, trap, radial);
}

vec3 surfaceNormal(vec3 q, float epsilon) {
  vec2 e = vec2(epsilon, 0.0);
  return normalize(vec3(
    field(q + e.xyy).x - field(q - e.xyy).x,
    field(q + e.yxy).x - field(q - e.yxy).x,
    field(q + e.yyx).x - field(q - e.yyx).x
  ));
}

void main() {
  vec2 xy = (uvAtPixel * 2.0 - 1.0) * viewport;
  vec3 outward = vec3(sin(bearing) * cos(pitch), sin(pitch), cos(bearing) * cos(pitch));
  vec3 camera = outward * distanceFromCore;
  vec3 aim = vec3(.26 * sin(phase + bearing), .17 * cos(phase * .7 + bearing), .0) * focus;
  vec3 forward = normalize(aim - camera);
  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, forward);
  vec3 ray = normalize(forward + .50 * (xy.x * right + xy.y * up));

  float projection = dot(camera, ray);
  float sphere = projection * projection - dot(camera, camera) + 1.49 * 1.49;
  if (sphere < 0.0) discard;
  float t = max(0.0, -projection - sqrt(sphere));
  float end = -projection + sqrt(sphere);
  vec3 sampleAt;
  vec3 f;
  float epsilon;
  bool hit = false;
  for (int step = 0; step < 64; step++) {
    sampleAt = camera + ray * t;
    f = field(sampleAt);
    epsilon = .00085 + t * .00036;
    if (f.x < epsilon) { hit = true; break; }
    t += max(epsilon * .4, f.x * .88);
    if (t > end) break;
  }
  if (!hit) discard;
  vec3 n = surfaceNormal(sampleAt, epsilon * 1.6);
  vec3 key = normalize(-right * .52 + up * .76 - ray * .57);
  vec3 fill = normalize(right * .83 - up * .35 - ray * .32);
  float light = max(dot(n, key), 0.0);
  float bounce = max(dot(n, fill), 0.0);
  float spec = pow(max(dot(n, normalize(key - ray)), 0.0), 30.0);
  float reflection = pow(1.0 - max(dot(n, -ray), 0.0), 2.5);
  float cavity = clamp(.42 + field(sampleAt + n * .027).x * 21.0, .40, 1.0);
  float marbling = .5 + .5 * sin(sampleAt.y * 6.0 + sampleAt.z * 4.0
    + sin(sampleAt.x * 4.3 + phase) * 1.5 + min(f.y, .30) * 2.2);
  float ridge = .5 + .5 * sin(sampleAt.y * 27.0 + sampleAt.z * 18.0 + min(f.y, .25) * 10.0);
  float band = smoothstep(.40, .62, marbling);
  vec3 moss = mix(vec3(.023,.117,.075), vec3(.10,.34,.23), smoothstep(.13,.73,f.z));
  vec3 rose = mix(vec3(.27,.037,.068), vec3(.51,.105,.136), ridge * .65 + .15);
  vec3 pigment = mix(moss, rose, band);
  float seam = (1.0 - smoothstep(.025,.13,abs(marbling-.52))) * (.5 + .5 * ridge);
  pigment = mix(pigment, vec3(.66,.50,.34), seam * .68);
  vec3 shading = pigment * (.25 + 1.04 * light + .34 * bounce) * cavity
                 + spec * vec3(.29,.245,.21) + reflection * vec3(.025,.045,.042);
  gl_FragColor = vec4(pow(clamp(shading, 0.0, 1.0), vec3(.48)), 1.0);
}`;

export function startFractal(host, { getState, onReady, onError }) {
  const canvas = document.createElement('canvas');
  canvas.dataset.scene = 'fractal';
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  const uniforms = {
    power: { value: 8 }, phase: { value: 0 }, viewport: { value: new Vector2(1, 1) },
    distanceFromCore: { value: 3.85 }, bearing: { value: 0 }, pitch: { value: .20 }, focus: { value: 0 },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
  const geometry = new PlaneGeometry(2, 2);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene(), camera = new Camera();
  scene.add(mesh);

  let frame = 0, last = 0, dirty = true, painted = false, alive = true;
  let previousSeed, previousZoom, previousAngle;
  const began = performance.now();
  const observer = new ResizeObserver(fit);
  function fit() {
    const w = host.clientWidth || 340, h = host.clientHeight || 340;
    renderer.setPixelRatio(Math.min(1, 320 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    uniforms.viewport.value.set(Math.max(aspect, 1), Math.max(1 / aspect, 1));
    dirty = true;
  }

  function draw(now) {
    if (!alive) return;
    frame = requestAnimationFrame(draw);
    if (document.hidden || now - last < 55) return;
    const { reducedMotion, seed = .5, zoom = 0, angle = 0 } = getState();
    if (reducedMotion && !dirty && previousSeed === seed && previousZoom === zoom && previousAngle === angle) return;
    previousSeed = seed; previousZoom = zoom; previousAngle = angle;
    const elapsed = (now - began) / 1000;
    const blend = reducedMotion || !painted ? 1 : 1 - Math.exp(-Math.min(now - last, 120) / 175);
    const move = (uniform, value) => { uniform.value += (value - uniform.value) * blend; };
    const closer = Math.min(1.8, zoom);
    uniforms.power.value = 6.8 + seed * 2.5;
    uniforms.phase.value = seed * Math.PI * 2;
    move(uniforms.bearing, .36 + seed * 6.28 + angle + (reducedMotion ? 0 : Math.sin(elapsed * .23) * .35));
    move(uniforms.pitch, .17 + closer * .10);
    move(uniforms.focus, closer * .58);
    move(uniforms.distanceFromCore, 3.38 - closer * .90);
    renderer.render(scene, camera);
    last = now;
    dirty = false;
    if (!painted) { painted = true; onReady?.(); }
  }
  function lost(event) {
    event.preventDefault();
    stop();
    onError?.();
  }
  function stop() {
    if (!alive) return;
    alive = false;
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.removeEventListener('webglcontextlost', lost);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  host.appendChild(canvas);
  observer.observe(host);
  canvas.addEventListener('webglcontextlost', lost);
  fit();
  frame = requestAnimationFrame(draw);
  return { stop };
}
