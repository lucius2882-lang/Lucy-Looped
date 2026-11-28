import { Mesh, PlaneGeometry, Scene, Camera, ShaderMaterial, Vector2, WebGLRenderer } from 'three';

const vertexShader = `
  varying vec2 screenUv;
  void main() {
    screenUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  varying vec2 screenUv;
  uniform float elapsed;
  uniform float aspect;
  uniform vec2 lean;

  float bell(float x, float width) {
    float q = x / width;
    return exp(-q * q);
  }

  float surface(vec2 p) {
    float t = elapsed;
    float left  = p.x + aspect * (0.69 + 0.19 * sin(3.0 * p.y + 1.1 + .12 * sin(t)));
    float right = p.x - aspect * (0.82 - 0.16 * cos(2.7 * p.y + .6 + .09 * cos(t)));
    float lower = p.y + .65 - .36 * p.x + .36 * p.x * p.x
                  + .044 * sin(4.1 * p.x - 1.3 * t);
    float upper = p.y - .71 + .33 * p.x + .17 * p.x * p.x + .028 * sin(t + 4.1 * p.x);
    float rim = .08 * bell(left, .16) + .085 * bell(right, .16);
    float lowerFold = .075 * bell(lower, .19) - .032 * bell(lower - .115, .11);
    float upperFold = (.022 + .060 * smoothstep(-.14, .29, p.x)) * bell(upper, .17);
    return rim + lowerFold + upperFold + .016 * sin(6.0 * p.x - 3.1 * p.y + .5 * sin(t));
  }

  float softbox(vec3 r, vec3 front, vec2 aperture, float bevel) {
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), front));
    vec3 up = cross(front, side);
    float plane = dot(r, front);
    vec2 hit = abs(vec2(dot(r, side), dot(r, up))) / max(.001, plane);
    vec2 edge = 1.0 - smoothstep(aperture - bevel, aperture + bevel, hit);
    return edge.x * edge.y * smoothstep(.05, .2, plane);
  }

  void main() {
    vec2 p = (screenUv - .5) * vec2(2.0 * aspect, 2.0);
    vec2 q = vec2(p.x * min(1.0, .74 / aspect), p.y);
    const float e = .0035;
    vec3 n = normalize(vec3(
      surface(q - vec2(e, 0.0)) - surface(q + vec2(e, 0.0)),
      surface(q - vec2(0.0, e)) - surface(q + vec2(0.0, e)),
      2.0 * e
    ));
    vec3 v = normalize(vec3(-p.x * .34 + lean.x * .05, -p.y * .22 + lean.y * .035, 1.9));
    vec3 r = reflect(-v, n);
    vec3 overhead = normalize(vec3(-.52 + .07 * sin(elapsed), .38 + .05 * cos(elapsed), .75));
    vec3 strip = normalize(vec3(.59, .27 + .06 * sin(elapsed * .85), .66));
    vec3 rim = normalize(vec3(.32, -.67, .47));
    float light = softbox(r, overhead, vec2(.21, .50), .075);
    float edge = softbox(r, strip, vec2(.055, .56), .030);
    float bounce = softbox(r, rim, vec2(.23, .23), .19);
    float haze = pow(max(dot(r, overhead), 0.0), 7.0);
    float fresnel = .72 + .28 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    float vignette = 1.0 - .17 * min(dot(p, p), 1.0);
    vec3 reflected = vec3(.009, .014, .019) + vec3(.17, .205, .24) * haze;
    reflected += light * vec3(1.1, 1.17, 1.23) + edge * vec3(.94, 1.03, 1.08);
    reflected += bounce * vec3(.29, .31, .34);
    vec3 color = 1.0 - exp(-reflected * fresnel * vignette);
    gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)), 1.0);
  }
`;

export function startMetal(host, { getState, onReady, onError }) {
  if (!host) return null;
  const canvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({
    canvas, alpha: false, antialias: false, powerPreference: 'low-power',
  });
  canvas.dataset.scene = 'metal';
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  const uniforms = { elapsed: { value: 0 }, aspect: { value: .5 }, lean: { value: new Vector2() } };
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
  const scene = new Scene();
  const camera = new Camera();
  const plane = new Mesh(geometry, material);
  plane.frustumCulled = false;
  scene.add(plane);

  let frame = 0, last = 0, ready = false, dirty = true, active = true;
  const started = performance.now();
  const target = new Vector2();
  const observer = new ResizeObserver(fit);

  function fit() {
    const width = host.clientWidth || 390;
    const height = host.clientHeight || 844;
    // Reflections are broad, so a lower-resolution buffer keeps room for the foreground scene.
    const density = Math.min(1, 490 / width, 920 / height);
    renderer.setPixelRatio(density);
    renderer.setSize(width, height, false);
    uniforms.aspect.value = Math.max(.32, Math.min(1.35, width / height));
    dirty = true;
  }

  function look(event) {
    target.set((event.clientX / window.innerWidth - .5) * 2, .5 - event.clientY / window.innerHeight);
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (document.hidden || now - last < 39) return;
    const { reducedMotion } = getState();
    if (reducedMotion && !dirty) return;
    last = now;
    dirty = false;
    uniforms.elapsed.value = reducedMotion ? 0 : (now - started) * .00042;
    if (reducedMotion) uniforms.lean.value.set(0, 0);
    else uniforms.lean.value.lerp(target, .072);
    renderer.render(scene, camera);
    if (!ready) { ready = true; onReady?.(); }
  }

  function lost(event) {
    event.preventDefault();
    stop();
    onError?.();
  }

  function stop() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('pointermove', look);
    canvas.removeEventListener('webglcontextlost', lost);
    material.dispose();
    geometry.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  host.appendChild(canvas);
  observer.observe(host);
  window.addEventListener('pointermove', look, { passive: true });
  canvas.addEventListener('webglcontextlost', lost);
  fit();
  frame = requestAnimationFrame(draw);
  return { stop };
}
