import {
  Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Scene, SRGBColorSpace,
  TextureLoader, WebGLRenderer,
} from 'three';

// Normalized anchors follow the curls in the original crown-and-starfish artwork.
const arms = [
  { x: .09, y: .43, rx: .15, ry: .14, dx: .013, dy: .023, phase: 0.3 },
  { x: .08, y: .66, rx: .16, ry: .15, dx: .017, dy: .019, phase: 2.1 },
  { x: .27, y: .86, rx: .17, ry: .18, dx: .021, dy: .021, phase: 1.1 },
  { x: .43, y: .72, rx: .13, ry: .13, dx: .012, dy: .010, phase: 3.0 },
  { x: .65, y: .84, rx: .17, ry: .15, dx: .020, dy: .020, phase: 4.1 },
  { x: .91, y: .77, rx: .13, ry: .16, dx: .015, dy: .020, phase: 2.8 },
  { x: .90, y: .37, rx: .16, ry: .14, dx: .015, dy: .023, phase: 4.8 },
  { x: .27, y: .56, rx: .14, ry: .09, dx: .009, dy: .013, phase: 5.6 },
];

function falloff(x, y, spot) {
  const distance = ((x - spot.x) / spot.rx) ** 2 + ((y - spot.y) / spot.ry) ** 2;
  return Math.max(0, 1 - distance) ** 2;
}

export function startCompanions(host, { image, getState, onReady, onError }) {
  if (!host || !image) return null;
  const canvas = document.createElement('canvas');
  canvas.dataset.scene = 'characters';
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 3;
  const geometry = new PlaneGeometry(2, 2, 48, 44);
  const positions = geometry.attributes.position;
  const rest = positions.array.slice();
  const mouth = { x: .724, y: .548, rx: .060, ry: .060 };
  const star = { x: .74, y: .54, rx: .20, ry: .22 };
  const vertices = Array.from({ length: positions.count }, (_, index) => {
    const x = (rest[index * 3] + 1) / 2;
    const y = (1 - rest[index * 3 + 1]) / 2;
    const protectStar = Math.min(1, falloff(x, y, star) * 3);
    return {
      arms: arms.map(arm => {
        const weight = falloff(x, y, arm) * (1 - protectStar);
        const reach = Math.hypot(x - .47, y - .49);
        return { weight, reach, localX: x - arm.x, localY: y - arm.y };
      }),
      lip: (y - mouth.y) * falloff(x, y, mouth) * 2,
    };
  });

  let alive = true;
  let frame = 0;
  let last = 0;
  let amplitude = 0;
  let modelReady = false;
  let painted = false;
  let dirty = true;
  const started = performance.now();
  const material = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const model = new Mesh(geometry, material);
  scene.add(model);
  const texture = new TextureLoader().load(image, result => {
    if (!alive) return;
    result.colorSpace = SRGBColorSpace;
    material.map = result;
    material.needsUpdate = true;
    modelReady = true;
    fit();
  }, undefined, fail);
  const observer = new ResizeObserver(fit);

  function fit() {
    if (!alive) return;
    const width = host.clientWidth || 260;
    const height = host.clientHeight || 210;
    const aspect = width / height;
    const artworkAspect = texture.image?.width / texture.image?.height || 480 / 439;
    renderer.setSize(width, height, false);
    camera.left = -aspect;
    camera.right = aspect;
    camera.updateProjectionMatrix();
    const scale = Math.min(aspect * .89 / artworkAspect, .90);
    model.scale.set(scale * artworkAspect, scale, 1);
    dirty = true;
  }

  function animate(now) {
    if (!alive) return;
    frame = requestAnimationFrame(animate);
    if (document.hidden || !modelReady || now - last < 24) return;
    const { speaking, reducedMotion, lastBoundary } = getState();
    if (reducedMotion && !speaking && amplitude < .002 && !dirty) return;
    last = now;
    dirty = false;
    const time = (now - started) / 1000;
    const motion = reducedMotion ? 0 : 1;
    const elapsed = Math.max(0, now - (lastBoundary || now)) / 1000;
    const beat = speaking ? .23 + .55 * Math.abs(Math.sin(time * 15)) + .22 * Math.exp(-elapsed * 8) : 0;
    amplitude += (beat - amplitude) * .38;
    const curls = arms.map(arm => {
      const phase = time * 1.72 + arm.phase;
      return {
        side: Math.sin(phase) * arm.dx * 3.8 * motion,
        lift: Math.cos(phase * .91) * arm.dy * 4.6 * motion,
        bend: Math.sin(phase + .68) * .74 * motion,
      };
    });

    vertices.forEach((vertex, index) => {
      let x = rest[index * 3];
      let y = rest[index * 3 + 1] - vertex.lip * amplitude * 1.8;
      vertex.arms.forEach(({ weight, reach, localX, localY }, arm) => {
        if (!weight) return;
        const { side, lift, bend } = curls[arm];
        const distal = .55 + reach * 1.42;
        x += (side * distal - localY * bend) * weight;
        y += (lift * distal - localX * bend) * weight;
      });
      positions.setXY(index, x, y);
    });
    positions.needsUpdate = true;
    model.position.y = .025 * Math.sin(time * 1.32) * motion;
    model.rotation.z = .045 * Math.sin(time * .93) * motion;
    renderer.render(scene, camera);
    if (!painted) {
      painted = true;
      onReady?.();
    }
  }

  function fail(event) {
    event?.preventDefault?.();
    stop();
    onError?.();
  }

  function stop() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    canvas.removeEventListener('webglcontextlost', fail);
    geometry.dispose();
    material.dispose();
    texture.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  host.appendChild(canvas);
  observer.observe(host);
  canvas.addEventListener('webglcontextlost', fail);
  fit();
  frame = requestAnimationFrame(animate);
  return { stop };
}
