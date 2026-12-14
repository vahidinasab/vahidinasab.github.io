// Energy Street design kit: the shared pieces the three designs are built from.
// Everything is made in code: shapes, and small textures painted on a canvas when the page opens, so there are no
// model or picture files to download. It draws only while something moves, and turns shadows off on slow devices.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export { THREE };
export const H12 = -3;          // the middle of Number 12, the left half of the middle pair of semis
export const FRONT = 3.5;       // the front wall of each house
export const PAIRS = [-16, 0, 16];

// ---------- Small helpers ----------
let seed = 12;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// Texture coordinates in metres, so a pattern keeps its size on any wall, roof or path.
export function worldUV(geo, su = 1, sv = su) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
    uv[i * 2] = u / su; uv[i * 2 + 1] = v / sv;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// A hipped roof over a w by d rectangle, h high, ridge along x.
export function hipRoof(w, d, h) {
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, r0 = x0 + d / 2, r1 = x1 - d / 2;
  const p = [
    [x0, 0, z1], [x1, 0, z1], [r1, h, 0], [x0, 0, z1], [r1, h, 0], [r0, h, 0],
    [x1, 0, z0], [x0, 0, z0], [r0, h, 0], [x1, 0, z0], [r0, h, 0], [r1, h, 0],
    [x0, 0, z0], [x0, 0, z1], [r0, h, 0],
    [x1, 0, z1], [x1, 0, z0], [r1, h, 0]
  ].flat();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return worldUV(g, 1.4, 1.1);
}

// One half of a hipped roof (side -1 is the left half, 1 the right), for one house of a pair.
export function halfHipRoof(w, d, h, side) {
  const x0 = -w / 2, z0 = -d / 2, z1 = d / 2, r0 = x0 + d / 2;
  let tris = [
    [x0, 0, z1], [0, 0, z1], [0, h, 0], [x0, 0, z1], [0, h, 0], [r0, h, 0],
    [0, 0, z0], [x0, 0, z0], [r0, h, 0], [0, 0, z0], [r0, h, 0], [0, h, 0],
    [x0, 0, z0], [x0, 0, z1], [r0, h, 0]
  ];
  if (side > 0) {
    const t = [];
    for (let i = 0; i < tris.length; i += 3) t.push([-tris[i][0], tris[i][1], tris[i][2]], [-tris[i + 2][0], tris[i + 2][1], tris[i + 2][2]], [-tris[i + 1][0], tris[i + 1][1], tris[i + 1][2]]);
    tris = t;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return worldUV(g, 1.4, 1.1);
}

// ---------- Textures painted in code ----------
function canvasTex(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = quality() === 'high' ? 4 : 1;
  return t;
}
const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, k);
  return '#' + c.getHexString();
};
const speckle = (g, w, h, colours, n, size = 1.5) => {
  for (let i = 0; i < n; i++) { g.fillStyle = colours[(rnd() * colours.length) | 0]; g.fillRect(rnd() * w, rnd() * h, size, size); }
};
const texCache = {};
export const TEX = {
  brick(base = '#A8553D') {
    return texCache['b' + base] || (texCache['b' + base] = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#CFC3B2'; g.fillRect(0, 0, w, h);
      const rows = 8, bw = 32, bh = h / rows;
      for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) {
        g.fillStyle = shade(base, (rnd() - 0.5) * 0.12);
        g.fillRect(c * bw + (r % 2) * 16 + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      }
    }));
  },
  render() {
    return texCache.r || (texCache.r = canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#E9DFCB'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, ['#D9CDB6', '#F3EBDB', '#CFC2AA'], 500);
    }));
  },
  tiles() {
    return texCache.t || (texCache.t = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#7A4535'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) for (let c = -1; c < 9; c++) {
        g.fillStyle = shade('#8A5040', (rnd() - 0.5) * 0.1);
        g.fillRect(c * 16 + (r % 2) * 8 + 1, r * 16 + 1, 14, 12);
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(c * 16 + (r % 2) * 8 + 1, r * 16 + 12, 14, 3);
      }
    }));
  },
  grass() {
    return texCache.g || (texCache.g = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#7DA264'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, ['#6E955A', '#8BB070', '#76A060', '#93B878'], 1600, 2);
    }));
  },
  asphalt() {
    return texCache.a || (texCache.a = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#5D666F'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, ['#545C64', '#68717A', '#4E565E'], 1800);
    }));
  },
  paving() {
    return texCache.p || (texCache.p = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#B9B1A3'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = shade('#CCC4B6', (rnd() - 0.5) * 0.06); g.fillRect(c * 32 + 1, r * 32 + 1, 30, 30); }
    }));
  },
  window() {   // glass with white frames and glazing bars; the same picture lights up at night
    return texCache.w || (texCache.w = canvasTex(64, 64, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#6F8FA8'); grad.addColorStop(1, '#2E4A63');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.fillStyle = '#F4F2EC';
      g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h);
      g.fillRect(w / 2 - 2, 0, 4, h); g.fillRect(0, h * 0.34, w, 3);
    }));
  },
  glow() {     // what a lit window looks like at night
    return texCache.gl || (texCache.gl = canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#FFC978'; g.fillRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#000'; g.fillRect(w / 2 - 2, 0, 4, h); g.fillRect(0, h * 0.34, w, 3);
    }));
  },
  solar() {
    return texCache.s || (texCache.s = canvasTex(64, 96, (g, w, h) => {
      g.fillStyle = '#C9CED3'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1B2E48'; g.fillRect(3, 3, w - 6, h - 6);
      g.strokeStyle = '#5D7896'; g.lineWidth = 1;
      for (let x = 3; x < w - 3; x += 10) { g.beginPath(); g.moveTo(x + 0.5, 3); g.lineTo(x + 0.5, h - 3); g.stroke(); }
      for (let y = 3; y < h - 3; y += 10) { g.beginPath(); g.moveTo(3, y + 0.5); g.lineTo(w - 3, y + 0.5); g.stroke(); }
    }));
  },
  grille() {
    return texCache.gr || (texCache.gr = canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#F3F3F0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3B4650';
      g.beginPath(); g.arc(24, 32, 20, 0, 7); g.fill();
      g.strokeStyle = '#F3F3F0'; g.lineWidth = 2;
      for (let r = 6; r < 20; r += 5) { g.beginPath(); g.arc(24, 32, r, 0, 7); g.stroke(); }
      g.fillStyle = '#C9CED3'; g.fillRect(50, 10, 8, 44);
    }));
  },
  sign() {     // the assessor's board: an energy rating chart
    return texCache.sg || (texCache.sg = canvasTex(128, 96, (g, w, h) => {
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
      ['#1E8A4C', '#5AAE3C', '#A9C93A', '#F2D33A', '#F2A93A', '#EE7A30', '#D7262E'].forEach((c, i) => {
        g.fillStyle = c; g.fillRect(8, 8 + i * 11, 40 + i * 10, 9);
      });
      g.fillStyle = '#032A3B'; g.font = 'bold 13px sans-serif'; g.fillText('ENERGY', 72, 30); g.fillText('RATING', 72, 46);
      g.fillStyle = '#D71A20'; g.fillRect(100, 62, 20, 9);
    }));
  },
  label(text, bg = '#FFFFFF', fg = '#032A3B', w = 256, h = 64) {
    return canvasTex(w, h, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.45)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 2);
    });
  }
};

// ---------- Materials ----------
const matCache = {};
export function mat(key, make) { return matCache[key] || (matCache[key] = make()); }
export const M = {
  col: (c, extra) => mat('c' + c + JSON.stringify(extra || {}), () => new THREE.MeshLambertMaterial(Object.assign({ color: c }, extra))),
  brick: (base) => mat('brick' + base, () => new THREE.MeshLambertMaterial({ map: TEX.brick(base) })),
  render: () => mat('render', () => new THREE.MeshLambertMaterial({ map: TEX.render() })),
  tiles: () => mat('tiles', () => new THREE.MeshLambertMaterial({ map: TEX.tiles() })),
  grass: () => mat('grass', () => new THREE.MeshLambertMaterial({ map: TEX.grass() })),
  asphalt: () => mat('asphalt', () => new THREE.MeshLambertMaterial({ map: TEX.asphalt() })),
  paving: () => mat('paving', () => new THREE.MeshLambertMaterial({ map: TEX.paving() })),
  glass: () => mat('glass', () => new THREE.MeshLambertMaterial({ map: TEX.window(), emissive: '#FFFFFF', emissiveMap: TEX.glow(), emissiveIntensity: 0 }))
};

export function mk(geo, material, x, y, z, parent, shadows = true) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadows;
  if (parent) parent.add(m);
  return m;
}

// ---------- The world: renderer, sky, light, camera and the drawing loop ----------
export function quality() {
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  return mem <= 4 || cores <= 4 || Math.min(screen.width, screen.height) < 600 ? 'low' : 'high';
}

export function createWorld(box, overlay, opts) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = quality();
  const renderer = new THREE.WebGLRenderer({ antialias: q === 'high', powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.5 : 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.tabIndex = 0;
  box.insertBefore(canvas, box.firstChild);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);

  // The sky: a dome that fades from the horizon to the top. Day and night are two sets of colours.
  const skyU = { top: { value: new THREE.Color('#5E9BD1') }, bottom: { value: new THREE.Color('#DCEBF5') } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(-0.02, 0.5, h)), 1.0); }'
  }));
  scene.add(sky);
  scene.fog = new THREE.Fog('#DCEBF5', 70, 190);

  const hemi = new THREE.HemisphereLight('#FFFFFF', '#7C8B6A', 1.6);
  const sun = new THREE.DirectionalLight('#FFF1DA', 2.4);
  sun.position.set(-22, 38, 30);
  sun.target.position.set(-4, 0, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 32, bottom: -32, near: 5, far: 110 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 6;
  controls.maxDistance = 70;
  controls.maxPolarAngle = Math.PI / 2.1;
  controls.enablePan = false;
  controls.enableDamping = false;

  // Drawing: only while something moves. Each moving thing adds a task that runs every frame until it says it is done.
  const tasks = new Set();
  let raf = 0, last = 0, slow = 0, frames = 0;
  const pinsEl = Array.from(overlay.querySelectorAll('[data-pin]'));
  const label12 = overlay.querySelector('[data-label12]');
  const v = new THREE.Vector3(), toCam = new THREE.Vector3();
  const world = {
    THREE, scene, camera, renderer, controls, canvas, box, overlay, sun, hemi, skyU, reduced, quality: q,
    anchors: [], views: [], home: null, label12At: new THREE.Vector3(H12, 10, 0), afterRender: []
  };
  function placePins() {
    const w = box.clientWidth, h = box.clientHeight;
    pinsEl.forEach((el, i) => {
      const a = world.anchors[i];
      if (!a) return;
      v.copy(a.at).project(camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      toCam.copy(camera.position).sub(a.at).normalize();
      el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      el.classList.toggle('is-behind', a.n ? toCam.dot(a.n) < -0.05 : false);
      el.classList.toggle('is-off', v.z > 1 || x < -20 || y < -20 || x > w + 20 || y > h + 20 || !!a.hidden);
    });
    if (label12) {
      v.copy(world.label12At).project(camera);
      label12.style.transform = 'translate(' + Math.round((v.x + 1) / 2 * w) + 'px,' + Math.round((1 - v.y) / 2 * h) + 'px)';
      label12.style.visibility = v.z > 1 ? 'hidden' : '';
    }
  }
  function frame(t) {
    raf = 0;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016;
    last = t;
    for (const f of [...tasks]) if (f(dt, t / 1000) === false) tasks.delete(f);
    renderer.render(scene, camera);
    placePins();
    world.afterRender.forEach((f) => f());
    // A slow device: if moving frames take too long, turn shadows off and draw fewer pixels.
    if (tasks.size && renderer.shadowMap.enabled) {
      frames++; slow += Math.min(dt, 0.05);
      if (frames === 45) {
        if (slow / frames > 0.045) {
          renderer.shadowMap.enabled = false;
          renderer.setPixelRatio(1);
          scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
        }
        frames = 0; slow = 0;
      }
    }
    if (tasks.size) raf = requestAnimationFrame(frame); else last = 0;
  }
  world.draw = () => { if (!raf) raf = requestAnimationFrame(frame); };
  world.animate = (f) => { tasks.add(f); world.draw(); return () => tasks.delete(f); };
  controls.addEventListener('change', world.draw);

  // Moving the camera smoothly (or at once, for people who ask for less motion).
  let tween = null;
  world.moveTo = (pos, target, now) => {
    tween = null;
    if (reduced || now) { camera.position.copy(pos); controls.target.copy(target); controls.update(); world.draw(); return; }
    const p0 = camera.position.clone(), t0 = controls.target.clone(), id = {};
    let k = 0;
    tween = id;
    world.animate((dt) => {
      if (tween !== id) return false;
      k = Math.min(1, k + dt / 0.8);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(p0, pos, e);
      controls.target.lerpVectors(t0, target, e);
      controls.update();
      return k < 1;
    });
  };
  controls.addEventListener('start', () => { tween = null; });
  world.focus = (i, now) => {
    const [pos, target] = i < 0 ? world.home : world.views[i];
    const k = box.clientWidth < box.clientHeight ? (i < 0 ? 0.85 : 1.25) : 1;
    world.moveTo(pos.clone().sub(target).multiplyScalar(k).add(target), target, now);
  };

  // Arrow keys turn the street, and + and - zoom, when the street has keyboard focus.
  const sph = new THREE.Spherical(), off = new THREE.Vector3();
  world.keyTurn = (e) => {
    const turn = { ArrowLeft: [0.12, 0, 1], ArrowRight: [-0.12, 0, 1], ArrowUp: [0, -0.08, 1], ArrowDown: [0, 0.08, 1], '+': [0, 0, 0.88], '=': [0, 0, 0.88], '-': [0, 0, 1.14] }[e.key];
    if (!turn) return false;
    e.preventDefault();
    tween = null;
    off.copy(camera.position).sub(controls.target);
    sph.setFromVector3(off);
    sph.theta += turn[0];
    sph.phi = Math.min(controls.maxPolarAngle, Math.max(0.15, sph.phi + turn[1]));
    sph.radius = Math.min(controls.maxDistance, Math.max(controls.minDistance, sph.radius * turn[2]));
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    controls.update();
    return true;
  };
  world.keyHandler = world.keyTurn;
  canvas.addEventListener('keydown', (e) => world.keyHandler(e));

  world.label = (text) => canvas.setAttribute('aria-label', text + (opts.keysHelp || ' Use the arrow keys to turn it, and + or - to zoom.'));
  world.label(opts.label);

  let first = true;
  world.fit = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (first && world.home) { world.focus(-1, true); first = false; }
    world.draw();
  };
  new ResizeObserver(() => world.fit()).observe(box);
  return world;
}

// ---------- Day and night ----------
export function setTimeOfDay(world, night) {
  const { skyU, sun, hemi, scene } = world;
  skyU.top.value.set(night ? '#0B1B33' : '#5E9BD1');
  skyU.bottom.value.set(night ? '#2C3F5E' : '#DCEBF5');
  scene.fog.color.set(night ? '#22324D' : '#DCEBF5');
  sun.color.set(night ? '#9DB4E0' : '#FFF1DA');
  sun.intensity = night ? 0.45 : 2.4;
  hemi.intensity = night ? 0.55 : 1.6;
  hemi.color.set(night ? '#8EA6D6' : '#FFFFFF');
  M.glass().emissiveIntensity = night ? 1 : 0;
  scene.traverse((o) => { if (o.userData.lamp) o.material.emissiveIntensity = night ? 1.4 : 0; });
  world.draw();
}

// ---------- People, cars and vans ----------
export function person(colours = {}) {
  const c = Object.assign({ vest: '#F2C744', top: '#2F4E6E', skin: '#C58C5C', hat: '#FFFFFF', legs: '#2F3B4A' }, colours);
  const g = new THREE.Group();
  const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.85, 0); mk(B(0.2, 0.82, 0.24), M.col(c.legs), 0, -0.42, 0, p); g.add(p); return p; };
  const arm = (x) => { const p = new THREE.Group(); p.position.set(x, 1.55, 0); mk(B(0.15, 0.7, 0.18), M.col(c.top), 0, -0.33, 0, p); g.add(p); return p; };
  const L = leg(-0.13), R = leg(0.13), AL = arm(-0.36), AR = arm(0.36);
  mk(B(0.56, 0.72, 0.3), M.col(c.top), 0, 1.24, 0, g);
  mk(B(0.58, 0.5, 0.32), M.col(c.vest), 0, 1.3, 0, g);
  mk(new THREE.SphereGeometry(0.19, 10, 8), M.col(c.skin), 0, 1.82, 0, g);
  if (c.hat) {
    mk(new THREE.SphereGeometry(0.21, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.col(c.hat), 0, 1.9, 0, g);
    mk(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 12), M.col(c.hat), 0, 1.9, 0.03, g);
  }
  g.userData.walk = (phase, amount = 1) => {
    const s = Math.sin(phase) * 0.55 * amount;
    L.rotation.x = s; R.rotation.x = -s; AL.rotation.x = -s * 0.8; AR.rotation.x = s * 0.8;
  };
  return g;
}

function profileMesh(points, width, material, bevel = 0.06) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 1 });
  const L = Math.max(...points.map((p) => p[0]));
  geo.translate(-L / 2, 0, -width / 2);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function wheels(g, xs, half) {
  const tyre = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10);
  for (const x of xs) for (const z of [-half, half]) {
    const t = mk(tyre, M.col('#1F2326'), x, 0.36, z, g); t.rotation.x = Math.PI / 2;
    const h = mk(hub, M.col('#B8BEC4'), x, 0.36, z, g, false); h.rotation.x = Math.PI / 2;
  }
}
// A car, 4.2 m long, pointing along +x. Turn the group to point it elsewhere.
export function car(colour) {
  const g = new THREE.Group();
  g.add(profileMesh([[0, 0.32], [4.2, 0.32], [4.2, 0.82], [3.85, 0.98], [3.35, 1.45], [1.8, 1.45], [1.1, 0.98], [0.1, 0.88], [0, 0.6]], 1.7, M.col(colour)));
  g.add(profileMesh([[1.25, 1.0], [1.85, 1.37], [3.3, 1.37], [3.72, 1.0]], 1.78, M.col('#26343F'), 0.02));
  mk(B(0.06, 0.16, 0.4), M.col('#FFF6D8', { emissive: '#FFF6D8', emissiveIntensity: 0.3 }), 0.02, 0.72, 0.55, g, false);
  mk(B(0.06, 0.16, 0.4), M.col('#FFF6D8', { emissive: '#FFF6D8', emissiveIntensity: 0.3 }), 0.02, 0.72, -0.55, g, false);
  mk(B(0.06, 0.14, 0.35), M.col('#B3202A'), 4.19, 0.74, 0.6, g, false);
  mk(B(0.06, 0.14, 0.35), M.col('#B3202A'), 4.19, 0.74, -0.6, g, false);
  wheels(g, [0.85, 3.35], 0.8);
  g.children.forEach((c) => { if (c.geometry.type === 'BoxGeometry' || c.geometry.type === 'CylinderGeometry') c.position.x -= 2.1; });
  return g;
}
// A work van, 5 m long, pointing along +x, with a coloured stripe and a name on the side.
export function van(stripe, name) {
  const g = new THREE.Group();
  g.add(profileMesh([[0, 0.38], [5, 0.38], [5, 2.3], [1.4, 2.3], [0.95, 1.95], [0.5, 1.2], [0, 1.05]], 1.9, M.col('#F6F6F3')));
  g.add(profileMesh([[0.62, 1.25], [1.02, 1.9], [1.5, 1.9], [1.5, 1.25]], 1.98, M.col('#26343F'), 0.02));
  const side = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.75), new THREE.MeshLambertMaterial({ map: TEX.label(name, stripe, '#FFFFFF', 512, 128) }));
  side.position.set(0.85, 1.35, 1.02);
  g.add(side);
  const side2 = side.clone(); side2.position.z = -1.02; side2.rotation.y = Math.PI; g.add(side2);
  wheels(g, [0.95, 4.0], 0.88);
  g.children.forEach((c) => { if (c.geometry.type === 'CylinderGeometry') c.position.x -= 2.5; });
  return g;
}

export function tree(x, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  mk(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 2.4 * s, 7), M.col('#6B4F3A'), 0, 1.2 * s, 0, g);
  const greens = ['#5B8A48', '#4F7D40', '#699A52'];
  [[0, 3.4, 0, 1.7], [0.9, 2.9, 0.3, 1.2], [-0.8, 3.0, -0.4, 1.25], [0.2, 4.2, 0.2, 1.1]].forEach(([a, b, c, r], i) => {
    mk(new THREE.IcosahedronGeometry(r * s, 0), M.col(greens[i % 3], { flatShading: true }), a * s, b * s, c * s, g);
  });
  return g;
}
export function lamp(x, z, facing = -1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  mk(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8), M.col('#4B5660'), 0, 2.6, 0, g);
  mk(B(0.12, 0.12, 1.0), M.col('#4B5660'), 0, 5.15, facing * 0.45, g);
  const head = mk(B(0.5, 0.18, 0.32), new THREE.MeshLambertMaterial({ color: '#E9E3D0', emissive: '#FFD58A', emissiveIntensity: 0 }), 0, 5.05, facing * 0.9, g, false);
  head.userData.lamp = true;
  return g;
}

// ---------- The street ----------
// Builds the six semis, the road, gardens, trees and lamps. Number 12 is built like the others unless the design
// builds its own (skip12). Returns the parts a design needs, and boxes that a walking character cannot pass through.
export function buildStreet(world, o = {}) {
  const { scene } = world;
  const solids = [];
  const flat = (w, d, material, x, y, z, su = 4) => { const g = worldUV(B(w, 0.1, d), su); const m = mk(g, material, x, y, z, scene, false); m.receiveShadow = true; return m; };
  flat(160, 110, M.grass(), 0, -0.05, 0, 6);
  flat(160, 8, M.asphalt(), 0, 0.02, 12.5, 6);
  flat(160, 2.6, M.paving(), 0, 0.07, 7.6, 2.4);
  flat(160, 2.6, M.paving(), 0, 0.07, 17.4, 2.4);
  mk(B(160, 0.16, 0.2), M.col('#A7A094'), 0, 0.08, 8.95, scene, false);
  mk(B(160, 0.16, 0.2), M.col('#A7A094'), 0, 0.08, 16.05, scene, false);
  for (let x = -70; x < 72; x += 6) mk(B(2.6, 0.03, 0.18), M.col('#ECE6D6'), x, 0.08, 12.5, scene, false);

  const WALL_BRICK = ['#A8553D', '#9C4E3A', '#A8553D', '#B0613F', '#9C4E3A', '#A65A44'];
  const DOORS = ['#3F6B57', '#2F4E6E', '#D71A20', '#6B4A3A', '#2F4E6E', '#3F6B57'];
  const parts = { pairs: [] };
  PAIRS.forEach((px, pair) => {
    const g = new THREE.Group();
    g.position.x = px;
    scene.add(g);
    parts.pairs.push(g);
    solids.push({ x0: px - 6.6, x1: px + 6.6, z0: -3.6, z1: FRONT + 1.1 });
    const skip = o.skip12 && pair === 1;
    const tag = (from, house) => { for (let k = from; k < g.children.length; k++) g.children[k].userData.house = house; };
    const from0 = g.children.length;
    mk(B(13.3, 0.28, 0.12), M.col('#F1EEE6'), 0, 5.12, 4.12, g);              // fascia
    mk(B(13.3, 0.16, 0.16), M.col('#3E4A54'), 0, 5.0, 4.22, g);               // gutter
    const stack = new THREE.Group(); stack.position.set(0, 0, -0.8); g.add(stack);
    mk(worldUV(B(1.3, 2.4, 1.0), 0.9, 0.6), M.brick('#9C4E3A'), 0, 7.4, 0, stack);
    mk(B(1.45, 0.15, 1.15), M.col('#C9C2B4'), 0, 8.65, 0, stack);
    [-0.3, 0.3].forEach((x) => mk(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 8), M.col('#B5643F'), x, 8.95, 0, stack));
    tag(from0, 'pair');
    [-1, 1].forEach((side, i) => {
      const n = pair * 2 + i, cx = side * 3;
      if (skip && side === -1) return;
      const from = g.children.length;
      mk(halfHipRoof(13.2, 8.2, 3.1, side), M.tiles(), 0, 5.2, 0, g).userData.roof = true;
      buildHalf(g, cx, side, WALL_BRICK[n], DOORS[n]);
      tag(from, n);
    });
  });
  // Driveways, garden walls and hedges.
  [-24, -8, 8, 24].forEach((x) => flat(3.4, 9.6, M.paving(), x, 0.06, 3.2, 2.4));
  [-16, 0, 16].forEach((px, pair) => [-1, 1].forEach((side, i) => {
    const n = pair * 2 + i, cx = px + side * 3, gate = cx - side * 1.7;
    if (n % 3 === 1) { mk(B(5.6, 0.9, 0.6), M.col('#4E7B3C'), cx + side * 0.2, 0.45, 6.6, scene); }
    else {
      const a = cx - 3 + 0.1, b = cx + 3 - 0.1, g0 = gate - 0.7, g1 = gate + 0.7;
      [[a, g0], [g1, b]].forEach(([u, w]) => { if (w - u > 0.2) mk(worldUV(B(w - u, 0.55, 0.3), 0.9, 0.6), M.brick('#A8553D'), (u + w) / 2, 0.28, 6.7, scene); });
    }
  }));
  // Trees, lamps and a far side of hedges and fields.
  [[-34, 5], [-29, 21], [-10, 21], [9, 21], [27, 21], [36, 4], [-42, 20], [44, 22]].forEach(([x, z], i) => {
    scene.add(tree(x, z, 0.9 + (i % 3) * 0.12));
    solids.push({ x0: x - 0.5, x1: x + 0.5, z0: z - 0.5, z1: z + 0.5 });
  });
  [-28, -4, 20].forEach((x) => { scene.add(lamp(x, 8.7)); solids.push({ x0: x - 0.2, x1: x + 0.2, z0: 8.5, z1: 8.9 }); });
  mk(B(160, 1.1, 0.8), M.col('#4E7B3C'), 0, 0.55, 19.4, scene);
  // Neighbours' cars.
  [[8, '#8C99A6'], [24, '#B9A67A']].forEach(([x, c]) => { const k = car(c); k.rotation.y = -Math.PI / 2; k.position.set(x, 0, 3.8); scene.add(k); solids.push({ x0: x - 1, x1: x + 1, z0: 1.6, z1: 6 }); });
  // Number 12's plot, outlined in red.
  const edge = (w, d, x, z) => mk(B(w, 0.08, d), M.col('#D71A20'), x, 0.12, z, scene, false);
  edge(6.4, 0.16, H12, -3.8); edge(6.4, 0.16, H12, 7.2); edge(0.16, 11, H12 - 3.2, 1.7); edge(0.16, 11, H12 + 3.2, 1.7);
  parts.solids = solids;
  return parts;
}

// One half of a 1930s semi: brick below, render above, a two-storey bay, a porch, windows, a path.
export function buildHalf(g, cx, side, brick, door, o = {}) {
  const refs = {};
  refs.lower = mk(worldUV(B(6, 2.6, 7), 0.9, 0.6), M.brick(brick), cx, 1.3, 0, g);
  refs.upper = mk(worldUV(B(6, 2.6, 7), 1, 1), M.render(), cx, 3.9, 0, g);
  const bx = cx + side * 0.9;
  mk(worldUV(B(2.6, 2.6, 1), 0.9, 0.6), M.brick(brick), bx, 1.3, FRONT + 0.5, g);
  mk(worldUV(B(2.6, 2.4, 1), 1, 1), M.render(), bx, 3.8, FRONT + 0.5, g);
  mk(hipRoof(3.0, 1.4, 0.6), M.tiles(), bx, 5.0, FRONT + 0.55, g);
  const glass = (w, h, x, y, z) => mk(B(w, h, 0.06), M.glass(), x, y, z, g, false);
  glass(2.2, 1.45, bx, 1.4, FRONT + 1.02);
  glass(2.2, 1.25, bx, 3.85, FRONT + 1.02);
  mk(B(2.5, 0.1, 0.22), M.col('#F1EEE6'), bx, 0.62, FRONT + 1.08, g);
  const dx = cx - side * 1.7;
  mk(B(1.25, 2.35, 0.06), M.col('#F1EEE6'), dx, 1.17, FRONT + 0.03, g, false);
  refs.door = mk(B(1.0, 2.1, 0.1), M.col(door), dx, 1.05, FRONT + 0.06, g, false);
  mk(B(1.6, 0.12, 0.8), M.col('#6E3F31'), dx, 2.5, FRONT + 0.4, g);
  glass(1.1, 1.1, cx - side * 1.6, 3.85, FRONT + 0.02);
  mk(worldUV(B(1.2, 0.05, 4.3), 2.4), M.paving(), dx, 0.09, FRONT + 2.2, g, false);
  return refs;
}

// ---------- Number 12's upgrades (shared by the designs) ----------
export function buildUpgrades(world) {
  const { scene } = world;
  const up = {};
  // Before: heat escaping, the boiler flue and the petrol car.
  up.heat = new THREE.Group();
  const wisp = (x, y, z, s, rx = 0, rz = 0) => { const m = mk(new THREE.ConeGeometry(0.35 * s, 1.4 * s, 6), M.col('#F08A3C', { transparent: true, opacity: 0.75 }), x, y, z, up.heat, false); m.rotation.set(rx, 0, rz); return m; };
  wisp(H12 - 1.2, 8.3, 0.5, 1); wisp(H12 + 0.8, 8.6, -0.5, 0.8); wisp(H12 - 3.7, 3.4, 1.2, 0.8, 0, Math.PI / 2); wisp(H12 - 1, 2.8, FRONT + 1.4, 0.7, Math.PI / 2);
  scene.add(up.heat);
  up.flue = new THREE.Group();
  mk(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), M.col('#9AA3AA'), 0, 0, 0, up.flue).rotation.z = Math.PI / 2;
  mk(B(0.25, 0.25, 0.25), M.col('#9AA3AA'), -0.35, 0, 0, up.flue);
  up.flue.position.set(H12 - 3.2, 3.0, -1.5);
  scene.add(up.flue);
  up.petrol = car('#4F6D8F'); up.petrol.rotation.y = -Math.PI / 2; up.petrol.position.set(-8, 0, 4.2); scene.add(up.petrol);

  // 1. The assessor's board.
  up.sign = new THREE.Group();
  mk(B(0.1, 1.3, 0.1), M.col('#6B4F3A'), 0, 0.65, 0, up.sign);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.05), new THREE.MeshLambertMaterial({ map: TEX.sign() }));
  board.position.set(0, 1.55, 0.06); up.sign.add(board);
  mk(B(1.46, 1.11, 0.08), M.col('#F1EEE6'), 0, 1.55, 0, up.sign);
  up.sign.position.set(H12 + 0.6, 0, FRONT + 3.0);
  scene.add(up.sign);
  // 2. Insulation: a thick yellow layer showing under the eaves.
  up.insulation = mk(B(6.05, 0.35, 7.05), M.col('#F2C744'), H12, 5.1, 0, scene, false);
  // 3. The heat pump on the side wall, with its pipes.
  up.heatpump = new THREE.Group();
  const unit = mk(B(1.2, 0.95, 0.45), [M.col('#EDEDEA'), M.col('#EDEDEA'), M.col('#EDEDEA'), M.col('#EDEDEA'), mat('grille', () => new THREE.MeshLambertMaterial({ map: TEX.grille() })), M.col('#EDEDEA')], 0, 0.62, 0, up.heatpump);
  unit.castShadow = true;
  mk(B(1.0, 0.14, 0.4), M.col('#4B5660'), 0, 0.07, 0, up.heatpump);
  mk(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), M.col('#2B2B2B'), 0.45, 0.6, -0.3, up.heatpump).rotation.x = Math.PI / 2;
  up.heatpump.position.set(H12 - 3.45, 0, -1.2);
  up.heatpump.rotation.y = -Math.PI / 2;
  scene.add(up.heatpump);
  // 4. Six solar panels on the front of Number 12's roof.
  up.solar = new THREE.Group();
  const pm = mat('solar', () => new THREE.MeshLambertMaterial({ map: TEX.solar() }));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) mk(B(1.0, 0.06, 1.5), [M.col('#C9CED3'), M.col('#C9CED3'), pm, M.col('#C9CED3'), M.col('#C9CED3'), M.col('#C9CED3')], -1.08 + i * 1.08, 0, j * 1.6, up.solar);
  up.solar.position.set(-1.9, 5.2 + (4.1 - 1.6) * 0.756 + 0.08, 1.6);
  up.solar.rotation.x = Math.atan2(3.1, 4.1);
  scene.add(up.solar);
  // 5. The electric car, its charger and cable.
  up.ev = car('#F4F4F1'); up.ev.rotation.y = -Math.PI / 2; up.ev.position.set(-8, 0, 4.2);
  mk(B(4.0, 0.12, 1.74), M.col('#2E8B57'), 0, 0.62, 0, up.ev, false);
  scene.add(up.ev);
  up.charger = new THREE.Group();
  mk(B(0.2, 0.6, 0.45), M.col('#1F6B3F'), 0, 0, 0, up.charger);
  mk(B(0.04, 0.12, 0.2), M.col('#7FE0A6', { emissive: '#7FE0A6', emissiveIntensity: 0.8 }), -0.12, 0.12, 0, up.charger, false);
  up.charger.position.set(H12 - 3.1, 1.3, 2.6);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(H12 - 3.2, 1.05, 2.6), new THREE.Vector3(-6.8, 0.2, 2.9), new THREE.Vector3(-7.1, 0.8, 2.6)]), 12, 0.04, 5), M.col('#1F2326'));
  up.charger.add(cable); cable.position.set(-(H12 - 3.1), -1.3, -2.6);
  scene.add(up.charger);
  // 6. The smart meter by the door and the street battery on the pavement.
  up.meter = new THREE.Group();
  mk(B(0.55, 0.75, 0.2), M.col('#F1EEE6'), 0, 0, 0, up.meter);
  mk(B(0.36, 0.22, 0.02), M.col('#7FE0A6', { emissive: '#3FAF6F', emissiveIntensity: 0.9 }), 0, 0.12, 0.11, up.meter, false);
  up.meter.position.set(H12 + 2.55, 1.3, FRONT + 0.12);
  scene.add(up.meter);
  up.battery = new THREE.Group();
  mk(B(2.6, 2.0, 1.3), M.col('#2E7D55'), 0, 1.0, 0, up.battery);
  mk(B(2.7, 0.12, 1.4), M.col('#1F5A3D'), 0, 2.06, 0, up.battery);
  for (let i = 0; i < 4; i++) mk(B(0.5, 0.06, 0.02), M.col('#1F5A3D'), -0.8 + i * 0.53, 0.5, 0.66, up.battery, false);
  const strip = mk(B(2.0, 0.14, 0.03), M.col('#BFF0D2', { emissive: '#5FD08F', emissiveIntensity: 0.8 }), 0, 1.6, 0.66, up.battery, false);
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.36), new THREE.MeshLambertMaterial({ map: TEX.label('STREET BATTERY', '#2E7D55', '#FFFFFF', 512, 128) }));
  bl.position.set(0, 1.12, 0.66); up.battery.add(bl);
  up.battery.userData.strip = strip;
  up.battery.position.set(-12, 0, 7.6);
  scene.add(up.battery);
  return up;
}

// Which upgrade objects show after n upgrades.
export function showUpgrades(up, n) {
  up.sign.visible = n >= 1;
  up.heat.visible = n < 2;
  up.insulation.visible = n >= 2;
  up.flue.visible = n < 3;
  up.heatpump.visible = n >= 3;
  up.solar.visible = n >= 4;
  up.petrol.visible = n < 5;
  up.ev.visible = up.charger.visible = n >= 5;
  up.meter.visible = up.battery.visible = n >= 6;
}
export const UPGRADE_PARTS = ['sign', 'insulation', 'heatpump', 'solar', 'ev', 'battery'];

// Where each upgrade's button sits, and the camera views. Designs can change these.
export function defaultAnchors() {
  return [
    { at: [H12 + 1.3, 1.6, FRONT + 0.4], n: [0, 0, 1] },
    { at: [H12 - 2.5, 5.6, 3.6], n: [0, 0.6, 1] },
    { at: [H12 - 3.6, 1.5, -1.2], n: [-1, 0, 0] },
    { at: [-1.9, 7.2, 2.2], n: [0, 0.8, 0.6] },
    { at: [-8, 2.2, 4.4], n: [0, 0.5, 1] },
    { at: [-12, 2.8, 7.6], n: [0, 0.5, 1] }
  ].map((a) => ({ at: new THREE.Vector3(...a.at), n: new THREE.Vector3(...a.n).normalize() }));
}
export function defaultViews() {
  return [
    [[H12 + 8, 6, 18], [H12 + 1, 1.8, FRONT]],
    [[H12 + 6, 12, 18], [H12 - 1.5, 5, 2]],
    [[-13, 10, 13], [H12 - 3.6, 1.2, -1]],
    [[H12 + 8, 15, 19], [-1.9, 6.4, 2.2]],
    [[-1, 6, 17], [-8, 1, 4.2]],
    [[-3, 7, 21], [-11, 1.2, 7.2]]
  ].map(([a, b]) => [new THREE.Vector3(...a), new THREE.Vector3(...b)]);
}
export const defaultHome = () => [new THREE.Vector3(H12 + 19, 16, 35), new THREE.Vector3(H12 - 1, 2.6, 0.5)];

// A pop: an upgrade grows into place.
export function pop(world, obj) {
  if (world.reduced) return;
  const s0 = obj.scale.clone();
  let k = 0;
  obj.scale.setScalar(0.01);
  world.animate((dt) => {
    k = Math.min(1, k + dt / 0.45);
    const e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
    obj.scale.copy(s0).multiplyScalar(Math.max(0.01, e));
    return k < 1;
  });
}

// ---------- Energy flows: coloured dots that move along a path ----------
// Each flow has a path (or a function that returns one, for paths that move), a colour and a test for when it shows.
// The dots move for half a minute after anything happens, then rest, so a laptop is not kept busy.
export const FLOW = { gas: '#4F8BD6', heat: '#FF7A2F', elec: '#FFD23F', stored: '#7FE0A6', loss: '#E0352B' };
export function makeFlows(world, gate = () => true) {
  const { scene, reduced } = world;
  const list = [], m4 = new THREE.Matrix4(), pt = new THREE.Vector3();
  const curveOf = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  function add(points, colour, when, o = {}) {
    const curve = curveOf(typeof points === 'function' ? points() : points);
    const count = o.count || Math.max(4, Math.round(curve.getLength() / 0.9));
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(o.size || 0.13, 8, 6), new THREE.MeshBasicMaterial({ color: colour }), count);
    dots.frustumCulled = false;
    dots.visible = false;
    scene.add(dots);
    list.push({ points, curve, dots, count, when, speed: o.speed || 1.8, t: Math.random() });
  }
  function rebuild() { for (const f of list) if (typeof f.points === 'function') f.curve = curveOf(f.points()); }
  function place(dt) {
    let any = false;
    for (const f of list) {
      const on = gate() && f.when();
      f.dots.visible = on;
      if (!on) continue;
      any = true;
      f.t = (f.t + dt * f.speed / f.curve.getLength()) % 1;
      for (let i = 0; i < f.count; i++) { f.curve.getPointAt((f.t + i / f.count) % 1, pt); m4.makeTranslation(pt.x, pt.y, pt.z); f.dots.setMatrixAt(i, m4); }
      f.dots.instanceMatrix.needsUpdate = true;
    }
    return any;
  }
  let stop = null, idle = 0;
  function wake() {
    idle = 0;
    if (stop || reduced) { place(0.016); world.draw(); return; }
    stop = world.animate((dt) => {
      idle += dt;
      if (!place(dt) || idle > 30) { stop = null; return false; }
      return true;
    });
  }
  ['pointerdown', 'keydown', 'wheel'].forEach((ev) => world.box.addEventListener(ev, wake, { passive: true }));
  return { add, rebuild, place, wake };
}

// A key in the corner of the street: a list of coloured marks and what they mean.
export function makeKey(box, rows) {
  const key = document.createElement('div');
  key.className = 'es-key';
  for (const [c, t] of rows) {
    const row = document.createElement('span'), dot = document.createElement('i');
    dot.className = 'es-dot';
    dot.style.background = c;
    row.append(dot, t);
    key.appendChild(row);
  }
  box.appendChild(key);
  return key;
}
