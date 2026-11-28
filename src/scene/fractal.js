import {
  AmbientLight, Color, DirectionalLight, Group, Mesh, MeshPhysicalMaterial, PerspectiveCamera,
  Scene, SphereGeometry, WebGLRenderer,
} from 'three';

const teal = new Color('#247b65');
const jade = new Color('#85c2a2');
const coral = new Color('#de5479');
const wine = new Color('#722335');
const ivory = new Color('#f4d6a6');

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const wave = (x, y, z, frequency) =>
  Math.sin((x + y * .74 + z * .21) * frequency) *
  Math.cos((y - z * .58 + x * .16) * frequency) *
  Math.sin((z - x * .68 + y * .36) * frequency);

function buildFractal(widthSegments = 144, heightSegments = 96) {
  const geometry = new SphereGeometry(1, widthSegments, heightSegments);
  const points = geometry.attributes.position;
  const colors = new Float32Array(points.count * 3);
  const pigment = new Color();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    // Each smaller fold follows the local phase of the broader surface.
    const primary = wave(x, y, z, 4.6);
    const bend = primary * .23;
    const secondary = wave(x + bend, y - bend * .7, z + bend * .6, 10.3);
    const tertiary = wave(x + bend + secondary * .05, y + secondary * .08, z, 25.1);
    const grain = wave(x, y, z, 72.0);
    const crest = .5 + .5 * Math.sin(5.0 * Math.atan2(z, x) + 7.2 * y + primary * 3.5);
    const radius = .87 + .19 * primary + .15 * (crest ** 4) +
      .115 * secondary * (.6 + crest * .4) + .052 * tertiary + .018 * grain;
    points.setXYZ(i, x * radius, y * radius * .98, z * radius);
    const lobe = primary + secondary * .24 + .26 * Math.sin(y * 9.5 + z * 3.5);
    if (lobe < -.09) {
      pigment.copy(wine).lerp(coral, clamp(.73 + lobe * .48 + tertiary * .2, 0, 1));
    } else {
      pigment.copy(teal).lerp(jade, clamp(.27 + crest * .42 + tertiary * .45, 0, 1));
    }
    pigment.lerp(ivory, clamp((crest - .72) * 2.2 + (secondary - .5) * .38, 0, .92));
    pigment.multiplyScalar(.94 + grain * .07);
    colors.set([pigment.r, pigment.g, pigment.b], i * 3);
  }
  geometry.setAttribute('color', points.clone().copyArray(colors));
  geometry.computeVertexNormals();
  return geometry;
}

export function startFractal(host, { getState, onReady, onError }) {
  const canvas = document.createElement('canvas');
  canvas.dataset.scene = 'fractal';
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(1.65, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  const scene = new Scene();
  const camera = new PerspectiveCamera(37, 1, .1, 16);
  camera.position.z = 4.50;
  const geometry = buildFractal();
  const material = new MeshPhysicalMaterial({
    vertexColors: true, roughness: .36, metalness: .12, clearcoat: .55, clearcoatRoughness: .2,
  });
  const mesh = new Mesh(geometry, material);
  const orbit = new Group();
  const fragmentGeometry = buildFractal(30, 22);
  const fragments = Array.from({ length: 4 }, () => {
    const fragment = new Mesh(fragmentGeometry, material);
    fragment.scale.setScalar(.12);
    orbit.add(fragment);
    return fragment;
  });
  scene.add(orbit);
  scene.add(mesh, new AmbientLight('#b7cddd', 1.05));
  for (const [color, intensity, x, y, z] of [
    ['#fff0e1', 3.3, -2, 4, 4],
    ['#81ffdd', 2.1, 3, -.5, -1],
    ['#ff7897', .72, -2, -3, 2],
  ]) {
    const light = new DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }

  let frame = 0, last = 0, dirty = true, ready = false, alive = true, previousZoom;
  const clock = performance.now();
  const observer = new ResizeObserver(fit);
  function fit() {
    const width = host.clientWidth || 132, height = host.clientHeight || 132;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (document.hidden || now - last < 33) return;
    const { reducedMotion, zoom = 0 } = getState();
    if (reducedMotion && !dirty && zoom === previousZoom) return;
    previousZoom = zoom;
    dirty = false;
    last = now;
    const time = reducedMotion ? 0 : (now - clock) / 1000;
    const distance = 4.50 - .64 * clamp(zoom, 0, 1.65);
    camera.position.z = reducedMotion ? distance : camera.position.z + (distance - camera.position.z) * .10;
    mesh.rotation.set(.24 + .09 * Math.sin(time * .25), -.68 + time * .27, -.20);
    orbit.visible = zoom > 0;
    orbit.rotation.set(.27, 0, -.21 + .09 * Math.sin(time * .5));
    fragments.forEach((fragment, index) => {
      const angle = index * Math.PI / 2 + time * (.28 + .023 * index);
      const spread = 1.08 + .26 * Math.sin(Math.min(1, (4.50 - camera.position.z) / .52) * Math.PI / 2);
      fragment.position.set(Math.cos(angle) * spread, .64 * Math.sin(angle), .52 * Math.sin(angle + .6));
      fragment.rotation.set(time * .27, -time * .34, angle);
    });
    renderer.render(scene, camera);
    if (!ready) { ready = true; onReady?.(); }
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
    fragmentGeometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  host.appendChild(canvas);
  observer.observe(host);
  canvas.addEventListener('webglcontextlost', lost);
  fit();
  frame = requestAnimationFrame(animate);
  return { stop };
}
