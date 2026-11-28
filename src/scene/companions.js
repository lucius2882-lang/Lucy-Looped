// Adapted from Lucy’s supplied avatar3d.js. This renderer is self-contained and has no remote API calls.
import * as THREE from 'three';

const TAU = Math.PI * 2, D = Math.PI / 180;
const SKIN = '#c3494c';

function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function noise(w, h, cells, seed, fall = 0.55) {
  const r = rng(seed), out = new Float32Array(w * h);
  let amp = 1, total = 0;
  for (const [nx, ny] of cells) {
    const g = Float32Array.from({length: nx * ny}, r);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = x / w * nx, gy = y / h * ny, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), x1 = (x0 + 1) % nx, y1 = (y0 + 1) % ny;
      const a = g[y0 * nx + x0], b = g[y0 * nx + x1], c = g[y1 * nx + x0], d = g[y1 * nx + x1];
      out[y * w + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
    }
    total += amp; amp *= fall;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}
const c8 = v => Math.max(0, Math.min(255, Math.round(v)));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, g) => a + (b - a) * g;

function mantleSkin(seed) {
  // Her mantle: rose copper, mottled deep maroon, covered in pale round spots, flecked with chromatophores,
  // with a matching relief of raised spots, papillae and soft wrinkles. (Drawn for a sphere: spots stay round.)
  const W = 1024, H = 512, n1 = noise(W, H, [[8, 4], [17, 9], [37, 19], [79, 41]], seed), n2 = noise(W, H, [[23, 12], [51, 26]], seed + 9, 0.6);
  const col = canvas(W, H), cg = col.getContext('2d'), ci = cg.createImageData(W, H);
  const bmp = canvas(W, H), bg = bmp.getContext('2d'), bi = bg.createImageData(W, H);
  const base = new THREE.Color('#c9565e'), dark = new THREE.Color('#862a39'), c = new THREE.Color();
  for (let i = 0; i < W * H; i++) {
    c.copy(base).lerp(dark, smooth(0.48, 0.72, n1[i]) * 0.55).convertLinearToSRGB();
    ci.data[i * 4] = c8(c.r * 255); ci.data[i * 4 + 1] = c8(c.g * 255); ci.data[i * 4 + 2] = c8(c.b * 255); ci.data[i * 4 + 3] = 255;
    const v = 118 + (n1[i] - 0.5) * 70 + (n2[i] - 0.5) * 90;
    bi.data[i * 4] = bi.data[i * 4 + 1] = bi.data[i * 4 + 2] = c8(v); bi.data[i * 4 + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); bg.putImageData(bi, 0, 0);
  const r = rng(seed + 3);
  for (let k = 0; k < W * H / 70; k++) { cg.fillStyle = `rgba(80,16,24,${0.15 + r() * 0.25})`; cg.beginPath(); cg.arc(r() * W, r() * H, 0.5 + r() * 1.3, 0, TAU); cg.fill(); }
  for (let k = 0; k < 260; k++) {                                            // the pale round spots
    const y = (0.12 + r() * 0.8) * H, stretch = 1 / Math.max(0.25, Math.sin(Math.PI * y / H)), s = 3 + r() * r() * 15, x = r() * W;
    for (const dx of [0, -W, W]) {
      cg.fillStyle = 'rgba(110,30,36,0.45)'; cg.beginPath(); cg.ellipse(x + dx, y, (s + 1.6) * stretch, s + 1.6, 0, 0, TAU); cg.fill();
      cg.fillStyle = `rgba(${218 + r() * 15},${133 + r() * 25},${126 + r() * 22},${0.25 + r() * 0.22})`; cg.beginPath(); cg.ellipse(x + dx, y, s * stretch, s, 0, 0, TAU); cg.fill();
      bg.fillStyle = 'rgba(255,255,255,0.55)'; bg.beginPath(); bg.ellipse(x + dx, y, s * stretch, s, 0, 0, TAU); bg.fill();
    }
  }
  for (let k = 0; k < W * H / 220; k++) {                                     // papillae
    const x = r() * W, y = r() * H, s = 1 + r() * 2.2, gr = bg.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); bg.fillStyle = gr; bg.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
  return textures(col, bmp);
}
function armSkin(seed) {
  // Her arms, lengthwise: rose copper above with a darker line down the middle and pale flecks; the rest is shaded by side.
  const W = 1024, H = 64, n1 = noise(W, H, [[24, 2], [53, 4], [111, 8]], seed);
  const col = canvas(W, H), cg = col.getContext('2d'), ci = cg.createImageData(W, H);
  const bmp = canvas(W, H), bg = bmp.getContext('2d'), bi = bg.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const y = Math.floor(i / W) / H, top = Math.exp(-(((y - 0.5) / 0.12) ** 2)), m = 1 - 0.35 * smooth(0.45, 0.75, n1[i]) - 0.28 * top;
    ci.data[i * 4] = c8(255 * m); ci.data[i * 4 + 1] = c8(255 * (m - 0.1 * top)); ci.data[i * 4 + 2] = c8(255 * (m - 0.08 * top)); ci.data[i * 4 + 3] = 255;
    const v = 120 + (n1[i] - 0.5) * 110;
    bi.data[i * 4] = bi.data[i * 4 + 1] = bi.data[i * 4 + 2] = c8(v); bi.data[i * 4 + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); bg.putImageData(bi, 0, 0);
  const r = rng(seed + 1);
  for (let k = 0; k < 900; k++) { cg.fillStyle = `rgba(255,228,214,${0.35 + r() * 0.4})`; cg.beginPath(); cg.ellipse(r() * W, r() * H, 1.5 + r() * 3, 0.6 + r() * 1.2, 0, 0, TAU); cg.fill(); }
  for (let k = 0; k < 1600; k++) { cg.fillStyle = `rgba(85,18,26,${0.2 + r() * 0.25})`; cg.beginPath(); cg.arc(r() * W, r() * H, 0.4 + r() * 0.9, 0, TAU); cg.fill(); }
  return textures(col, bmp);
}
function textures(col, bmp) {
  const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(bmp);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return {map, bump};
}
function eyeSkin() {
  // An octopus eye: gold, finely streaked, with a dark rim, drawn to wrap the front of the eyeball.
  const W = 512, H = 256, c = canvas(W, H), g = c.getContext('2d'), cx = W * 0.25, cy = H / 2, R = 80, r = rng(17);
  g.fillStyle = '#3a1608'; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
  gr.addColorStop(0, '#ffd977'); gr.addColorStop(0.5, '#e4a336'); gr.addColorStop(0.82, '#9a5516'); gr.addColorStop(0.95, '#3a1608'); gr.addColorStop(1, '#2a0e06');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  for (let k = 0; k < 520; k++) {
    const a = r() * TAU, r1 = R * (0.1 + r() * 0.3), r2 = R * (0.5 + r() * 0.45);
    g.strokeStyle = k % 3 ? `rgba(255,236,160,${0.1 + r() * 0.2})` : `rgba(95,40,5,${0.18 + r() * 0.25})`;
    g.lineWidth = 0.5 + r() * 1.1; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function living(mat, rim, rimK, uni) {
  // Light glowing through the edges of her skin, and color that ripples over it.
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {uRim: {value: new THREE.Color(rim)}, uRimK: {value: rimK}, uTime: uni.uTime, uRipple: uni.uRipple});
    sh.vertexShader = 'varying vec3 vLucy;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nvLucy = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec3 uRim;\nuniform float uRimK;\nuniform float uTime;\nuniform float uRipple;\nvarying vec3 vLucy;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lucyWave = 0.5 + 0.5 * sin(length(vLucy.xz) * 4.0 - uTime * 5.0);\n'
        + 'diffuseColor.rgb *= 1.0 - uRipple * 0.4 * lucyWave * lucyWave;')
      .replace('#include <opaque_fragment>', 'float lucyRim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.2);\n'
        + 'outgoingLight += uRim * lucyRim * uRimK;\n#include <opaque_fragment>');
  };
  return mat;
}

class Tube {
  // A tapering arm whose shape changes every frame: positions, normals and colors rewritten in place.
  constructor(n, m, mat) {
    this.n = n; this.m = m;
    const v = (n + 1) * (m + 1), uv = new Float32Array(v * 2), idx = [];
    this.pos = new Float32Array(v * 3); this.nor = new Float32Array(v * 3); this.col = new Float32Array(v * 3).fill(1);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { uv[(i * (m + 1) + j) * 2] = i / n; uv[(i * (m + 1) + j) * 2 + 1] = j / m; }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.geo = g; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
    this.T = new THREE.Vector3(); this.N = new THREE.Vector3(); this.B = new THREE.Vector3(); this.o = new THREE.Vector3();
  }
  update(P, R, ref, shade) {
    const {n, m, T, N, B, o} = this;
    N.copy(ref);
    for (let i = 0; i <= n; i++) {
      T.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize();
      N.addScaledVector(T, -N.dot(T)).normalize();
      B.crossVectors(T, N);
      for (let j = 0; j <= m; j++) {
        const a = j / m * TAU, q = (i * (m + 1) + j) * 3;
        o.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        this.pos[q] = P[i].x + o.x * R[i]; this.pos[q + 1] = P[i].y + o.y * R[i]; this.pos[q + 2] = P[i].z + o.z * R[i];
        this.nor[q] = o.x; this.nor[q + 1] = o.y; this.nor[q + 2] = o.z;
        if (shade) shade(i, o, this.col, q);
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    if (shade) this.geo.attributes.color.needsUpdate = true;
  }
}

function lashGeometry(side, radius, seed) {
  // Real lashes along her upper lid: fine, tapered, curling up, longer and swept out toward the outer corner.
  const r = rng(seed), pos = [], nor = [], idx = [], N = 7, M = 4;
  for (let k = 0; k < 26; k++) {
    const b = (0.06 + 0.88 * (k + r() * 0.7) / 26) * Math.PI, out = Math.max(0, side * Math.cos(b));
    const len = 0.075 + 0.085 * out ** 1.3 + r() * 0.022, radial = new THREE.Vector3(Math.cos(b), 0, Math.sin(b)), up = new THREE.Vector3(0, 1, 0);
    const p0 = radial.clone().multiplyScalar(radius), curl = 0.85 + r() * 0.3;
    const c = new THREE.CubicBezierCurve3(p0, p0.clone().addScaledVector(radial, len * 0.5).addScaledVector(up, -len * 0.05),
      p0.clone().addScaledVector(radial, len * 0.85).addScaledVector(up, len * 0.4 * curl), p0.clone().addScaledVector(radial, len * 0.78).addScaledVector(up, len * 0.95 * curl));
    const start = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const f = i / N, p = c.getPoint(f), t = c.getTangent(f), w = 0.0042 * (1 - f) + 0.0007;
      const n1 = new THREE.Vector3().crossVectors(t, radial).normalize(), n2 = new THREE.Vector3().crossVectors(t, n1).normalize();
      for (let j = 0; j < M; j++) { const a = j / M * TAU, o = n1.clone().multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a)); pos.push(p.x + o.x * w, p.y + o.y * w, p.z + o.z * w); nor.push(o.x, o.y, o.z); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = start + i * M + j, b2 = start + i * M + (j + 1) % M; idx.push(a, a + M, b2, b2, a + M, b2 + M); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

function gemGeometry() {                                   // a brilliant cut: table, crown facets, girdle, pavilion
  const g = new THREE.LatheGeometry([[0.001, -0.62], [0.55, -0.22], [1, 0], [1, 0.06], [0.82, 0.2], [0.55, 0.3], [0.001, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  return g.toNonIndexed();
}
function makeCrown() {
  // The platinum band carries a pink center stone, with smaller diamonds along the arches.
  const group = new THREE.Group(), R0 = 0.76, H0 = 0.2, twinklers = [];
  const gold = new THREE.MeshPhysicalMaterial({color: '#e3e9ef', metalness: 1, roughness: 0.17, clearcoat: 0.5, clearcoatRoughness: 0.08});
  const velvet = new THREE.MeshPhysicalMaterial({color: '#65576a', roughness: 0.95, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color('#c06bff')});
  const pearlMat = new THREE.MeshPhysicalMaterial({color: '#fff4ee', roughness: 0.16, clearcoat: 1, iridescence: 0.9, iridescenceIOR: 1.35, sheen: 0.5, sheenColor: new THREE.Color('#ffd9ec')});
  const stone = color => { const m = new THREE.MeshPhysicalMaterial({color, metalness: 0.05, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0, iridescence: 0.5,
    emissive: new THREE.Color(color), emissiveIntensity: 0.12, flatShading: true, envMapIntensity: 2.8}); twinklers.push({m, ph: twinklers.length * 1.7, base: 0.12}); return m; };
  const gem = gemGeometry(), pearl = new THREE.SphereGeometry(1, 16, 12);
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(R0, R0 * 1.03, H0, 72, 1, true), gold));
  for (const y of [H0 / 2, -H0 / 2]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(R0 * (y > 0 ? 1 : 1.03) + 0.006, 0.024, 10, 90), gold); rim.rotation.x = Math.PI / 2; rim.position.y = y; group.add(rim); }
  const pearls = [], put = (m, p, outward, scale) => { const o = new THREE.Object3D(); o.position.copy(p); o.lookAt(p.clone().add(outward)); o.rotateX(Math.PI / 2); o.scale.setScalar(scale); o.updateMatrix(); m.push(o.matrix.clone()); };
  for (const y of [H0 / 2 + 0.03, -H0 / 2 - 0.03]) for (let k = 0; k < 44; k++) {
    const a = k / 44 * TAU; pearls.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * (R0 + 0.01), y, Math.sin(a) * (R0 + 0.01)), new THREE.Quaternion(), new THREE.Vector3().setScalar(0.021)));
  }
  const kinds = [[], [], []], mats = [stone('#e7f2ff'), stone('#fff0fa'), stone('#ffffff')];
  for (let k = 1; k < 12; k++) { const a = (90 + 30 * k) * D; put(kinds[k % 3], new THREE.Vector3(Math.cos(a) * (R0 + 0.02), 0, Math.sin(a) * (R0 + 0.02)), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 0.055); }
  kinds.forEach((list, i) => { const im = new THREE.InstancedMesh(gem, mats[i], list.length); list.forEach((m, j) => im.setMatrixAt(j, m)); group.add(im); });
  const front = new THREE.Vector3(0, 0, 1), big = new THREE.Mesh(gem, stone('#ffe5ea'));
  big.position.set(0, 0.01, R0 + 0.045); big.lookAt(big.position.clone().add(front)); big.rotateX(Math.PI / 2); big.scale.setScalar(0.155); group.add(big);
  twinklers[twinklers.length - 1].base = 0.2;
  const halo = [], white = stone('#ffffff');
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; put(halo, new THREE.Vector3(Math.cos(a) * 0.15, 0.01 + Math.sin(a) * 0.12, R0 + 0.03), front, 0.022); }
  const hm = new THREE.InstancedMesh(gem, white, halo.length); halo.forEach((m, j) => hm.setMatrixAt(j, m)); group.add(hm);
  const sh = new THREE.Shape(); sh.moveTo(-0.085, 0); sh.quadraticCurveTo(-0.03, 0.12, -0.012, 0.3); sh.lineTo(0, 0.34); sh.lineTo(0.012, 0.3); sh.quadraticCurveTo(0.03, 0.12, 0.085, 0); sh.lineTo(-0.085, 0);
  const spire = new THREE.ExtrudeGeometry(sh, {depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 10}); spire.translate(0, 0, -0.015);
  for (let k = 0; k < 8; k++) {
    const a = (90 + 45 * k) * D, tall = k % 2 === 0, f = new THREE.Mesh(spire, gold);
    f.position.set(Math.cos(a) * R0, H0 / 2, Math.sin(a) * R0); f.lookAt(f.position.clone().add(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)))); f.rotateX(-0.12);
    f.scale.set(1, tall ? 1.15 : 0.75, 1); group.add(f);
    const tip = new THREE.Vector3(0, 0.34 * (tall ? 1.15 : 0.75) + 0.02, 0).applyMatrix4(new THREE.Matrix4().compose(f.position, f.quaternion, new THREE.Vector3(1, 1, 1)));
    pearls.push(new THREE.Matrix4().compose(tip, new THREE.Quaternion(), new THREE.Vector3().setScalar(tall ? 0.036 : 0.028)));
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2), velvet); cap.scale.set(R0 * 0.97, 0.42, R0 * 0.97); cap.position.y = H0 / 2 - 0.02; group.add(cap);
  for (let k = 0; k < 4; k++) {
    const a = (45 + 90 * k) * D, c = Math.cos(a), s = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([[1, 0.1], [0.92, 0.34], [0.62, 0.55], [0.3, 0.6], [0.06, 0.56], [0, 0.58]].map(([q, y]) => new THREE.Vector3(c * q * R0, y, s * q * R0)));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.028, 10), gold));
    for (let j = 1; j < 9; j++) { const pt = curve.getPoint(j / 10); pt.y += 0.03; pearls.push(new THREE.Matrix4().compose(pt, new THREE.Quaternion(), new THREE.Vector3().setScalar(0.017))); }
  }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 28, 20), gold); orb.position.y = 0.64; group.add(orb);
  const orbBand = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.009, 8, 40), gold); orbBand.position.y = 0.64; orbBand.rotation.x = Math.PI / 2; group.add(orbBand);
  const top = new THREE.Mesh(gem, stone('#f3fbff')); top.position.y = 0.77; top.scale.setScalar(0.115); group.add(top);
  twinklers[twinklers.length - 1].base = 0.2;
  const pm = new THREE.InstancedMesh(pearl, pearlMat, pearls.length); pearls.forEach((m, j) => pm.setMatrixAt(j, m)); group.add(pm);
  return {group, twinkle(t) { for (const g of twinklers) g.m.emissiveIntensity = g.base + 0.5 * Math.max(0, Math.sin(t * 1.3 + g.ph)) ** 12; }};
}

// Her body, in the units of her head (about one unit across): the mantle above and behind, eyes at its base,
// eight arms spreading out all around her.
const MANTLE = {c: new THREE.Vector3(0, 0.98, -0.42), r: [0.9, 1.14, 0.94], tilt: 34 * D};
const HEADC = new THREE.Vector3(0, 0.22, 0.08), HEADR = [0.74, 0.48, 0.74];
const ARMS = Array.from({length: 8}, (_, i) => {
  const r = rng(100 + i);
  return {az: 22.5 + 45 * i, len: 2.55 + r() * 0.4, r0: 0.3, ph: r() * TAU, lat: (i % 2 ? 1 : -1) * (250 + r() * 100), wav: 0.16 + r() * 0.14,
          e0: -34, e1: -5 - r() * 6, tip: 45 + r() * 40, drift: 0};
});
const SR = 0, FR = 1, FL = 2, SL = 3;                    // the arms nearest you: side-right, front-right, front-left, side-left
// How she talks with her arms. Each gesture moves a few arms to a pose (degrees; e = up from level, lat = sideways curl).
const GESTURES = {
  pinch: t => ({[FR]: {e0: 14, e1: 56 + 11 * Math.sin(t * 6.3), tip: 125, lat: -35, drift: -24, len: 2.3, wav: 0.05},     // the pinched fingers, bobbing
                [FL]: {e0: 14, e1: 56 + 11 * Math.sin(t * 6.3 + 0.5), tip: 125, lat: 35, drift: 24, len: 2.3, wav: 0.05}}),
  open: t => ({[FR]: {e0: 6, e1: 32 + 6 * Math.sin(t * 4), tip: 18, lat: -70, drift: -34, wav: 0.08}, [FL]: {e0: 6, e1: 32 + 6 * Math.sin(t * 4 + 1), tip: 18, lat: 70, drift: 34, wav: 0.08},
               [SR]: {e1: 14, drift: -14}, [SL]: {e1: 14, drift: 14}}),                                                       // throwing them open
  roll: t => ({[FR]: {e0: 10, e1: 42 + 16 * Math.cos(t * 5.2), tip: 80 + 35 * Math.sin(t * 5.2), lat: -90, drift: -16 + 14 * Math.sin(t * 5.2), len: 2.5, wav: 0.04}}), // and so on...
  point: t => ({[FL]: {e0: 4, e1: 20 + 5 * Math.sin(t * 7), tip: -8, lat: 4, drift: -18, len: 3.1, wav: 0.03}}),          // you, listen
  shrug: t => ({[FR]: {e0: 16, e1: 38, tip: 45, lat: -110, drift: -28}, [FL]: {e0: 16, e1: 38, tip: 45, lat: 110, drift: 28},
                [SR]: {e1: 16}, [SL]: {e1: 16}}),                                                                             // what can you do
  crown: t => ({[FR]: {e0: 26, e1: 74, tip: 140, lat: -40, drift: -58, len: 2.6, wav: 0.04}}),                              // fixing her crown
  think: t => ({[FL]: {e0: 22, e1: 72, tip: 150 + 8 * Math.sin(t * 8), lat: 70, drift: 40, len: 2.0, wav: 0.03}})            // a tentacle to her temple
};
const TALK = ['pinch', 'open', 'roll', 'point', 'shrug'];

function makeStarfish(uniforms) {
  const group = new THREE.Group();
  const relief = canvas(192, 192), context = relief.getContext('2d'), random = rng(87);
  context.fillStyle = '#777';
  context.fillRect(0, 0, 192, 192);
  for (let i = 0; i < 2700; i++) {
    const tone = Math.round(72 + random() * 145);
    context.fillStyle = `rgb(${tone},${tone},${tone})`;
    context.beginPath();
    context.arc(random() * 192, random() * 192, 0.35 + random() * 1.65, 0, TAU);
    context.fill();
  }
  for (let i = 0; i < 165; i++) {
    const x = random() * 192, y = random() * 192, r = 1.25 + random() * 3.0;
    const height = context.createRadialGradient(x, y, 0, x, y, r);
    height.addColorStop(0, '#eee');
    height.addColorStop(0.64, '#bcbcbc');
    height.addColorStop(1, '#7770');
    context.fillStyle = height;
    context.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const grain = new THREE.CanvasTexture(relief);
  const skin = living(new THREE.MeshPhysicalMaterial({
    color: '#f76728', bumpMap: grain, bumpScale: 0.075,
    roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.075, sheen: 0.27,
    sheenColor: new THREE.Color('#ffd095'),
  }), '#ffa34c', 0.37, uniforms);
  const shape = new THREE.SphereGeometry(1, 64, 40);
  const points = shape.attributes.position;
  const surface = (x, y, z, target) => {
    const angle = Math.atan2(y, x);
    const lobe = 0.50 + 0.38 * ((1 + Math.cos(5 * (angle - Math.PI / 2))) / 2) ** 1.22;
    const grainOffset = 0.013 * Math.sin(x * 37 + y * 18) * Math.sin(y * 42 - z * 26) * Math.min(1, Math.hypot(x, y) * 2.2);
    return target.set(x * (lobe + grainOffset), y * (lobe + grainOffset), z * (0.215 + grainOffset));
  };
  const point = new THREE.Vector3();
  for (let i = 0; i < points.count; i++) {
    surface(points.getX(i), points.getY(i), points.getZ(i), point);
    points.setXYZ(i, point.x, point.y, point.z);
  }
  shape.computeVertexNormals();
  group.add(new THREE.Mesh(shape, skin));

  // Raised nodules cast a specular highlight even when the avatar is small.
  const nodules = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.10 }),
    420,
  );
  const nodule = new THREE.Object3D();
  const warm = new THREE.Color('#f6752c'), pale = new THREE.Color('#ffd7ab'), tint = new THREE.Color();
  for (let i = 0; i < nodules.count;) {
    const z = random() * 2 - 1, angle = random() * TAU, radial = Math.sqrt(1 - z * z);
    surface(radial * Math.cos(angle), radial * Math.sin(angle), z, point);
    if (z > 0 && (point.x / 0.195) ** 2 + ((point.y + 0.01) / 0.166) ** 2 < 1) continue;
    const size = 0.007 + 0.026 * random() ** 3;
    nodule.position.copy(point);
    nodule.scale.set(size, size * (0.82 + 0.3 * random()), size * 0.88);
    nodule.updateMatrix();
    nodules.setMatrixAt(i, nodule.matrix);
    nodules.setColorAt(i, tint.copy(warm).lerp(pale, 0.10 + 0.74 * random() ** 2));
    i++;
  }
  group.add(nodules);

  const rounded = new THREE.SphereGeometry(1, 24, 16);
  const eyeMaterial = new THREE.MeshPhysicalMaterial({ color: '#2a1110', roughness: 0.14, clearcoat: 0.94 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(rounded, eyeMaterial);
    eye.position.set(side * 0.12, 0.08, 0.205);
    eye.scale.set(0.046, 0.056, 0.028);
    group.add(eye);
  }
  const lip = new THREE.Mesh(rounded, new THREE.MeshPhysicalMaterial({ color: '#aa431f', roughness: 0.35, clearcoat: 0.46 }));
  lip.position.set(0, -0.105, 0.204);
  lip.scale.set(0.102, 0.035, 0.027);
  group.add(lip);
  const mouth = new THREE.Mesh(rounded, new THREE.MeshStandardMaterial({ color: '#421415', roughness: 0.74 }));
  mouth.position.set(0, -0.105, 0.227);
  mouth.scale.set(0.092, 0.028, 0.011);
  group.add(mouth);
  return { group, mouth, lip };
}

export function startCompanions(wrap, { getState, onReady, onError }) {
  const B = {blinkAt: 2, blinkT: -9, look: [0, 0], wander: [0, 0], lookAt: 0, crownAt: 9, crownT: -99, crown: 0, chin: 0, drop: 4};
  const cv = document.createElement('canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power'}); }
  catch (e) { return null; }
  if (!renderer.getContext()) return null;
  cv.style.cssText = 'display:block;width:100%;height:100%';
  renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 300 / 320, 0.1, 60);
  camera.position.set(0, 4.0, 8.5); camera.lookAt(0.12, 0.38, 0);

  // A soft studio around her, for the wet sheen on her skin and the fire in her crown.
  const pm = new THREE.PMREMGenerator(renderer), room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({color: 0x1a1420, side: THREE.BackSide})));
  for (const [x, y, z, sx, sy, sz, k, c] of [[0, 5.5, 2, 6, 0.1, 3, 7, 0xffffff], [-5.5, 1.5, 3, 0.1, 4, 2, 4, 0xd6e8ff], [5.5, 2, 1, 0.1, 3, 2, 3.5, 0xffe2ef],
                                             [0, 1, -5.5, 5, 3, 0.1, 2.5, 0xff8fc6], [0, -5.5, 0, 8, 0.1, 8, 0.6, 0xffffff]]) {
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k)}));
    pnl.position.set(x, y, z); room.add(pnl);
  }
  const environment = pm.fromScene(room, 0.03);
  scene.environment = environment.texture;
  const key = new THREE.DirectionalLight(0xfff3ea, 2.6); key.position.set(3, 7, 4);
  const fill = new THREE.DirectionalLight(0xbcd8ff, 0.6); fill.position.set(-5, 3, 2);
  const rim = new THREE.DirectionalLight(0xffa08a, 2.2); rim.position.set(-2, 3, -6);
  const rim2 = new THREE.DirectionalLight(0x9fd6ff, 1.0); rim2.position.set(5, 2, -3);
  scene.add(key, fill, rim, rim2, new THREE.HemisphereLight(0xfff0f6, 0x2a0a1e, 0.55));

  const uni = {uTime: {value: 0}, uRipple: {value: 0}};
  const ms = mantleSkin(21), as = armSkin(33);
  const skin = living(new THREE.MeshPhysicalMaterial({map: ms.map, bumpMap: ms.bump, bumpScale: 0.14, roughness: 0.23, clearcoat: 1,
    clearcoatRoughness: 0.085, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffd2c4')}), '#ffaa98', 0.42, uni);
  const armMat = living(new THREE.MeshPhysicalMaterial({vertexColors: true, map: as.map, bumpMap: as.bump, bumpScale: 0.115, roughness: 0.23, clearcoat: 1,
    clearcoatRoughness: 0.11, sheen: 0.15, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffcbb8')}), '#ffa48c', 0.32, uni);
  const webMat = living(new THREE.MeshPhysicalMaterial({color: '#a99cb4', roughness: 0.42, clearcoat: 0.6, side: THREE.DoubleSide,
    sheen: 0.5, sheenColor: new THREE.Color('#e4dcf2')}), '#ffc0b0', 0.55, uni);
  const plain = new THREE.MeshPhysicalMaterial({color: '#b0604a', roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.085, sheen: 0.4, sheenColor: new THREE.Color('#ffd2c4')});

  const body = new THREE.Group();
  body.position.x = -0.57;
  body.scale.setScalar(0.89);
  scene.add(body);
  const star = makeStarfish(uni);
  scene.add(star.group);

  // The mantle: a big soft sac above and behind her eyes, a little lumpy, breathing.
  const mantleGeo = new THREE.SphereGeometry(1, 128, 96), mp = mantleGeo.attributes.position, mr = rng(5);
  const lumps = Array.from({length: 10}, () => [new THREE.Vector3(mr() * 2 - 1, mr() * 2 - 1, mr() * 2 - 1).normalize(), 0.025 + mr() * 0.035]);
  for (let i = 0; i < mp.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(mp, i);
    let s = 1;
    for (const [d, a] of lumps) s += a * Math.max(0, v.dot(d)) ** 6;
    v.multiplyScalar(s); v.x *= 1 - 0.07 * Math.max(0, v.y); mp.setXYZ(i, v.x, v.y, v.z);
  }
  mantleGeo.computeVertexNormals();
  const mantle = new THREE.Mesh(mantleGeo, skin), mantleG = new THREE.Group();
  mantleG.position.copy(MANTLE.c); mantleG.rotation.x = -MANTLE.tilt; mantle.scale.set(...MANTLE.r); mantleG.add(mantle); body.add(mantleG);
  const crown = makeCrown(); mantleG.add(crown.group);
  crown.group.position.set(0, 0.74 * MANTLE.r[1], 0.04); crown.group.scale.set(0.83, 1.18, 0.82); crown.group.rotation.set(0.18, 0, -0.06);

  // Her head, between the mantle and her arms: a ridge down the middle, and her eyes on raised turrets.
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 80, 48), skin); headMesh.scale.set(...HEADR); headMesh.position.copy(HEADC); body.add(headMesh);
  const ridge = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), skin); ridge.scale.set(0.15, 0.4, 0.22); ridge.position.set(0, 0.3, 0.6); ridge.rotation.x = -0.75; body.add(ridge);
  const eyeMap = eyeSkin(), eyes = [], lashMat = new THREE.MeshStandardMaterial({color: '#120709', roughness: 0.55});
  for (const side of [-1, 1]) {
    const center = new THREE.Vector3(side * 0.39, 0.52, 0.52), dir = new THREE.Vector3(side * 0.5, 0.45, 0.74).normalize();
    const turret = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), plain); turret.scale.set(0.31, 0.28, 0.31); turret.position.copy(center).addScaledVector(dir, -0.08); body.add(turret);
    const eye = new THREE.Group(); eye.position.copy(center).addScaledVector(dir, 0.08); eye.lookAt(eye.position.clone().add(dir)); eye.scale.setScalar(1.18); body.add(eye);
    const ball = new THREE.Group(); eye.add(ball);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 56, 40), new THREE.MeshPhysicalMaterial({map: eyeMap, roughness: 0.35, clearcoat: 0.3}));
    ball.add(globe);
    const ps = new THREE.Shape(); ps.moveTo(-0.085, -0.016); ps.lineTo(0.085, -0.016); ps.quadraticCurveTo(0.108, 0, 0.085, 0.016); ps.lineTo(-0.085, 0.016); ps.quadraticCurveTo(-0.108, 0, -0.085, -0.016);
    const pg = new THREE.ShapeGeometry(ps, 12), pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sqrt(Math.max(0, 0.0361 - pp.getX(i) ** 2 - pp.getY(i) ** 2)) + 0.0015);
    const pupil = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({color: '#050203'})); ball.add(pupil);
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.198, 48, 24, 0, TAU, 0, 1.05),
      new THREE.MeshPhysicalMaterial({transparent: true, opacity: 0.18, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 3.4, depthWrite: false}));
    cornea.rotation.x = Math.PI / 2; ball.add(cornea);
    const upper = new THREE.Group(), lower = new THREE.Group(); eye.add(upper, lower);
    upper.add(new THREE.Mesh(new THREE.SphereGeometry(0.205, 44, 16, 0, TAU, 0, Math.PI / 2), plain));
    const lidLine = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.008, 6, 48, Math.PI), lashMat); lidLine.rotation.x = Math.PI / 2; upper.add(lidLine);
    upper.add(new THREE.Mesh(lashGeometry(side, 0.207, side > 0 ? 3 : 4), lashMat));            // her lashes, on the lid, so they blink with her
    lower.add(new THREE.Mesh(new THREE.SphereGeometry(0.203, 44, 16, 0, TAU, 0, Math.PI / 2), plain)); lower.rotation.x = Math.PI;
    const brow = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), plain);                       // the heavy brow that gives her that look
    brow.scale.set(0.25, 0.075, 0.15); brow.position.set(0, 0.2, -0.03); brow.rotation.z = side * -0.28; eye.add(brow);
    eyes.push({side, eye, ball, pupil, upper, lower});
  }

  // Eight arms, joined by webbing near her body, with two rows of suckers along their edges.
  const NA = 40, SUCK = 28;
  const suckGeo = new THREE.LatheGeometry([[0, 0.1], [0.4, 0.03], [0.74, 0.12], [0.95, 0.3], [1, 0.42], [0.9, 0.5], [0.66, 0.42], [0.34, 0.3], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  const sc = [], sp = suckGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) { const rr = Math.hypot(sp.getX(i), sp.getZ(i)); const c = new THREE.Color('#f6f0f6').lerp(new THREE.Color('#b9a7c2'), rr < 0.62 && sp.getY(i) < 0.38 ? 0.85 : 0); sc.push(c.r, c.g, c.b); }
  suckGeo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const sucks = new THREE.InstancedMesh(suckGeo, new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.3, clearcoat: 0.7, sheen: 0.4}), ARMS.length * SUCK);
  sucks.frustumCulled = false; body.add(sucks);
  const tips = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), armMat, ARMS.length); tips.frustumCulled = false;
  tips.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ARMS.length * 3).fill(1), 3); body.add(tips);
  const skinC = new THREE.Color(SKIN), lav = new THREE.Color('#a79aae'), deep = new THREE.Color('#7e3626'), cc = new THREE.Color();
  const arms = ARMS.map(A => {
    const tube = new Tube(NA, 16, armMat); body.add(tube.mesh);
    return {A, tube, P: Array.from({length: NA + 1}, () => new THREE.Vector3()), R: new Float32Array(NA + 1),
            O: Array.from({length: NA + 1}, () => new THREE.Vector3()), E: Array.from({length: NA + 1}, () => new THREE.Vector3())};
  });
  const WK = 9, WC = 6, webs = arms.map(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array((WK + 1) * (WC + 1) * 3), idx = [];
    for (let a = 0; a < WK; a++) for (let b = 0; b < WC; b++) { const q = a * (WC + 1) + b; idx.push(q, q + WC + 1, q + 1, q + WC + 1, q + WC + 2, q + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, webMat); mesh.frustumCulled = false; body.add(mesh); return {g, pos};
  });
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const dv = new THREE.Vector3(), ev = new THREE.Vector3(), cur = new THREE.Vector3(), A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), M3 = new THREE.Vector3();

  // The talking: a new gesture every second or two while she speaks, blended in and out, bigger when she's louder.
  const G = {cur: null, prev: null, w: 0, wp: 0, next: 0};
  function gestures(t, talking, lvl) {
    if (talking && t > G.next) {
      G.prev = G.cur; G.wp = G.w;
      const choices = TALK.filter(n => n !== G.cur); G.cur = choices[Math.floor(Math.random() * choices.length)];
      G.w = 0; G.next = t + 1.3 + Math.random() * 1.1;
    }
    G.w += ((talking ? 1 : 0) - G.w) * 0.14; G.wp *= 0.84;
    const k = 0.6 + 0.4 * Math.min(1, lvl * 1.6), on = [];
    if (G.cur && G.w > 0.01) on.push([GESTURES[G.cur](t), G.w * k]);
    if (G.prev && G.wp > 0.01) on.push([GESTURES[G.prev](t), G.wp * k]);
    if (!talking && B.crown > 0.01) on.push([GESTURES.crown(t), B.crown]);
    if (B.chin > 0.01) on.push([GESTURES.think(t), B.chin]);
    return on;
  }

  function poseArms(t, lvl, m, on) {
    const beat = lvl * Math.sin(t * 6.8) * 7;                                               // her arms keep time with her voice
    arms.forEach((arm, i) => {
      const p = {...arm.A};
      let posed = 0;
      for (const [g, w] of on) if (g[i]) { posed = Math.max(posed, w); for (const key in g[i]) p[key] = mix(p[key], g[i][key], w); }
      if (posed > 0.05) p.e1 += beat * posed;
      const still = 1 - 0.6 * posed;
      cur.set(0.34 * Math.cos(p.az * D), -0.04, 0.05 + 0.34 * Math.sin(p.az * D));
      for (let k = 0; k <= NA; k++) {
        const f = k / NA;
        const psi = (p.az + p.drift * f) * D + p.wav * Math.sin(f * 5.3 + p.ph) * (1 - f * 0.5) + Math.sin(t * 0.6 + p.ph - f * 2.6) * 0.12 * f * m * still
                  + p.lat * D * Math.max(0, f - 0.5) ** 2 / 0.25;
        const e = (mix(p.e0, p.e1, smooth(0, 0.45, f)) + p.tip * Math.max(0, f - 0.55) ** 2 / 0.2) * D + Math.sin(t * 0.9 + p.ph * 1.7 - f * 3.4) * 0.1 * f * m * still;
        const d = dv.set(Math.cos(psi), 0, Math.sin(psi));
        if (k) cur.addScaledVector(ev.set(d.x * Math.cos(e), Math.sin(e), d.z * Math.cos(e)), p.len / NA);
        arm.P[k].copy(cur);
        arm.E[k].set(-Math.sin(psi), 0, Math.cos(psi));                                       // toward the next arm around
        const lat = Math.sign(p.lat || 1);                                                    // her suckers face down and toward her curl
        arm.O[k].set(-Math.sin(e) * d.x, Math.cos(e), -Math.sin(e) * d.z).multiplyScalar(-0.62).addScaledVector(arm.E[k], 0.78 * lat).normalize();
        arm.R[k] = p.r0 * (1 - f) ** 0.95 + 0.006;
      }
      arm.tube.update(arm.P, arm.R, arm.O[0], (k, o, col, q) => {
        const under = o.dot(arm.O[k]);
        cc.copy(skinC).lerp(lav, smooth(0.2, 0.75, under) * 0.75);
        if (k < 7) cc.lerp(deep, (7 - k) / 16);
        col[q] = cc.r; col[q + 1] = cc.g; col[q + 2] = cc.b;
      });
      for (let j = 0; j < SUCK; j++) {                                                        // two staggered rows, smaller toward the tip
        const f = 0.06 + j / SUCK * 0.9, k = Math.min(NA, Math.round(f * NA)), o = arm.O[k], s = j % 2 ? 1 : -1;
        const b = ev.crossVectors(o, arm.P[Math.min(NA, k + 1)].clone().sub(arm.P[Math.max(0, k - 1)]).normalize()).normalize();
        A3.copy(arm.P[k]).addScaledVector(o, arm.R[k] * 0.8).addScaledVector(b, s * arm.R[k] * 0.4);
        Q.setFromUnitVectors(UP, o); S.setScalar(arm.R[k] * 0.44);
        M4.compose(A3, Q, S); sucks.setMatrixAt(i * SUCK + j, M4);
      }
      M4.compose(arm.P[NA], Q.identity(), S.setScalar(arm.R[NA])); tips.setMatrixAt(i, M4); tips.setColorAt(i, skinC);
    });
    arms.forEach((arm, i) => {                                                                // the web between each arm and the next
      const nb = arms[(i + 1) % arms.length], w = webs[i];
      for (let a = 0; a <= WK; a++) {
        const f = 0.02 + a / WK * 0.3, k = Math.round(f * NA);
        A3.copy(arm.P[k]).addScaledVector(arm.E[k], arm.R[k] * 0.8).addScaledVector(UP, -arm.R[k] * 0.3);
        B3.copy(nb.P[k]).addScaledVector(nb.E[k], -nb.R[k] * 0.8).addScaledVector(UP, -nb.R[k] * 0.3);
        const sag = (a / WK) ** 1.6 * 0.6;
        M3.addVectors(A3, B3).multiplyScalar(0.5); M3.lerp(ev.set(0, M3.y - 0.1, 0.05), sag);
        for (let b2 = 0; b2 <= WC; b2++) {
          const u = b2 / WC, q = (a * (WC + 1) + b2) * 3, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
          w.pos[q] = A3.x * w0 + M3.x * w1 + B3.x * w2; w.pos[q + 1] = A3.y * w0 + M3.y * w1 + B3.y * w2; w.pos[q + 2] = A3.z * w0 + M3.z * w1 + B3.z * w2;
        }
      }
      w.g.attributes.position.needsUpdate = true; w.g.computeVertexNormals();
    });
    sucks.instanceMatrix.needsUpdate = true; tips.instanceMatrix.needsUpdate = true; if (tips.instanceColor) tips.instanceColor.needsUpdate = true;
  }

  let raf = 0, last = 0, rise = 0, alive = true, ready = false;
  const startTime = performance.now();
  const fit = () => {
    const w = wrap.clientWidth || 260, h = wrap.clientHeight || 168;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
  observer?.observe(wrap);
  fit();
  wrap.appendChild(cv);
  const lost = event => { event.preventDefault(); stop(); onError?.(); };
  cv.addEventListener("webglcontextlost", lost);
  const frame = now => {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden || now - last < 15) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const state = getState();
    const t = (now - startTime) / 1000;
    const m = state.reducedMotion ? 0 : 1;
    const talking = state.speaking;
    const st = talking ? 'speaking' : 'idle';
    const wordTime = Math.max(0, (now - (state.lastBoundary || now)) / 1000);
    const vowel = 0.28 + 0.72 * Math.abs(Math.sin(t * 19.5));
    const wordPulse = state.lastBoundary ? Math.exp(-wordTime * 3.1) : 0.3;
    rise += ((talking ? 0.30 + 0.48 * vowel + 0.22 * wordPulse : 0) - rise) * (1 - Math.exp(-dt * 19));
    const lvl = rise;
    // her eyes: blinking, glancing around, lids lowered for attitude, up at nothing while she thinks
    if (t > B.blinkAt) { B.blinkT = t; B.blinkAt = t + 2.4 + Math.random() * 3.6; }
    const bp = (t - B.blinkT) / 0.18, blink = bp >= 0 && bp < 1 ? Math.sin(bp * Math.PI) : 0;
    if (t > B.lookAt) { B.lookAt = t + 1.5 + Math.random() * 2.5; B.wander = [(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3]; }
    if ((st === 'idle' || st === 'listening') && t > B.crownAt && 0 < 0.1) { B.crownT = t; B.crownAt = t + 12 + Math.random() * 8; }
    const cw = Math.max(0, Math.min(1, (t - B.crownT) / 0.7, (B.crownT + 3.4 - t) / 0.7));   // now and then she fixes her crown
    B.crown += (cw - B.crown) * 0.15; B.chin += ((st === 'thinking' ? 1 : 0) - B.chin) * 0.08;
    const to = st === 'thinking' ? [-3, -5] : st === 'listening' ? [0, 1] : B.wander;
    B.look[0] += (to[0] - B.look[0]) * 0.15; B.look[1] += (to[1] - B.look[1]) * 0.15;
    B.drop += (({idle: 4.5, listening: 1, thinking: 3, speaking: 2.5, muted: 6, paused: 8}[st] ?? 4) - B.drop) * 0.1;
    uni.uTime.value = t;
    uni.uRipple.value += ((talking ? 0.12 + 0.2 * lvl : st === 'thinking' ? 0.35 : 0.05) * m - uni.uRipple.value) * 0.1;
    body.position.y = Math.sin(t * 0.9) * 0.05 * m + lvl * 0.08 * Math.abs(Math.sin(t * 6.8)) * m;    // she bounces a little when she talks
    body.rotation.z = Math.sin(t * 0.7) * 0.02 * m + (talking ? Math.sin(t * 2.1) * 0.03 * lvl : 0);
    body.rotation.x = (talking ? Math.sin(t * 3.3) * 0.02 * lvl : 0);     // leaning in while you talk
    const breath = 1 + 0.025 * Math.sin(t * 1.15) * m;
    mantle.scale.set(MANTLE.r[0] * breath, MANTLE.r[1] * (1 + (breath - 1) * 0.6), MANTLE.r[2] * breath);
    const dil = {listening: 1.7, thinking: 0.65, muted: 1.1}[st] || 1.15;
    const open = mix(1 - B.drop / 8 * 0.45, 0, blink * 0.95 + (st === 'paused' ? 0.95 : 0));         // 1 = wide open, 0 = shut
    eyes.forEach(E => {
      E.upper.rotation.x = -mix(0.02, 1.2, open); E.lower.rotation.x = Math.PI + mix(0.02, 0.95, open);
      E.ball.rotation.y = B.look[0] * 0.035; E.ball.rotation.x = -B.look[1] * 0.035;
      E.pupil.scale.y += (dil - E.pupil.scale.y) * 0.15;
    });
    poseArms(t, lvl, m, gestures(t, talking, lvl));
    crown.twinkle(t);
    star.group.position.set(1.63, -0.04 + Math.sin(t * 1.36 + 1) * 0.076 * m, 0.68);
    star.group.rotation.set(-0.20, -0.22 + Math.sin(t * 0.87) * 0.10 * m, -0.16 + Math.sin(t * 1.16) * 0.066 * m);
    star.mouth.scale.y = 0.027 + 0.136 * rise;
    star.mouth.scale.x = 0.092 + 0.031 * rise;
    star.lip.scale.y = 0.034 + 0.132 * rise;
    star.lip.scale.x = 0.102 + 0.031 * rise;
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady?.();
    }
  };
  raf = requestAnimationFrame(frame);

  function stop() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf);
    observer?.disconnect();
    cv.removeEventListener("webglcontextlost", lost);
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const root of [scene, room]) {
      root.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            materials.add(material);
            for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
          }
        }
      });
    }
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
    environment.dispose();
    pm.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    cv.remove();
  }
  return { stop };
}
