// Energy Street: the 3D street. Loaded only when the device can show WebGL (see street.js).
// Everything is drawn from simple shapes in code: no model files and no pictures, so it stays small.
// It draws only when something changes (a drag, a zoom, a resize or an upgrade), which keeps it light on school laptops.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const H12 = -3;        // Number 12 is the left half of the middle pair of semis, centred here on x
const FRONT = 3.5;     // the front wall of each house, on z

export function makeScene(box, overlay, opts) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  box.insertBefore(canvas, box.firstChild);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
  const hemi = new THREE.HemisphereLight('#ffffff', '#8a9a7b', 2.1);
  const sun = new THREE.DirectionalLight('#fff4e0', 1.7);
  sun.position.set(-10, 18, 14);
  scene.add(hemi, sun);

  const mats = {};
  const mat = (c, extra) => {
    const k = c + (extra ? JSON.stringify(extra) : '');
    return mats[k] || (mats[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, extra)));
  };
  const mesh = (geo, color, x, y, z, parent, extra) => {
    const m = new THREE.Mesh(geo, mat(color, extra));
    m.position.set(x, y, z);
    (parent || scene).add(m);
    return m;
  };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // A hipped roof over a w by d rectangle, h high, with its ridge along x.
  function hipRoof(w, d, h) {
    const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, r0 = x0 + d / 2, r1 = x1 - d / 2;
    const p = [
      [x0, 0, z1], [x1, 0, z1], [r1, h, 0], [x0, 0, z1], [r1, h, 0], [r0, h, 0],   // front
      [x1, 0, z0], [x0, 0, z0], [r0, h, 0], [x1, 0, z0], [r0, h, 0], [r1, h, 0],   // back
      [x0, 0, z0], [x0, 0, z1], [r0, h, 0],                                       // left hip
      [x1, 0, z1], [x1, 0, z0], [r1, h, 0]                                        // right hip
    ].flat();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return g;
  }

  // ---------- The street ----------
  mesh(B(90, 0.2, 60), '#7FA06A', 0, -0.1, 0);                 // ground
  mesh(B(90, 0.06, 8), '#5C6670', 0, 0.02, 12.5);              // road
  mesh(B(90, 0.12, 2.6), '#C9C2B4', 0, 0.06, 7.6);             // pavement
  mesh(B(90, 0.12, 2.6), '#C9C2B4', 0, 0.06, 17.4);            // far pavement
  for (let x = -40; x < 42; x += 6) mesh(B(2.4, 0.07, 0.25), '#E9E4D6', x, 0.06, 12.5);   // road markings

  const NUMBERS = [8, 10, 12, 14, 16, 18];
  const WALLS = ['#E3D6C2', '#D8C7B0', '#EDE3D1', '#D8C7B0', '#E6DCCB', '#DCCDB8'];
  const DOORS = ['#3F6B57', '#2F4E6E', '#D71A20', '#6B4A3A', '#2F4E6E', '#3F6B57'];
  [-16, 0, 16].forEach((px, pair) => {
    const g = new THREE.Group();
    g.position.x = px;
    scene.add(g);
    mesh(hipRoof(13, 8, 3), '#7A4E3A', 0, 5.2, 0, g);
    mesh(B(0.9, 2, 1.2), '#9A5B45', 0, 7.2, -0.8, g);            // shared chimney stack
    [-1, 1].forEach((side, i) => {
      const n = pair * 2 + i, cx = side * 3;
      mesh(B(6, 5.2, 7), WALLS[n], cx, 2.6, 0, g);
      mesh(B(2.6, 2.3, 1), WALLS[n], cx + side * 0.9, 1.15, FRONT + 0.5, g);     // bay window
      mesh(B(2.2, 1.4, 0.06), '#4E6F8C', cx + side * 0.9, 1.25, FRONT + 1.02, g);
      mesh(B(2.9, 0.25, 1.3), '#7A4E3A', cx + side * 0.9, 2.4, FRONT + 0.5, g);
      mesh(B(1, 2.1, 0.08), DOORS[n], cx - side * 1.7, 1.05, FRONT + 0.04, g);
      mesh(B(1.6, 1.1, 0.06), '#4E6F8C', cx + side * 0.9, 3.7, FRONT + 0.03, g);
      mesh(B(1.1, 1.1, 0.06), '#4E6F8C', cx - side * 1.6, 3.7, FRONT + 0.03, g);
      mesh(B(1.2, 0.05, 4), '#BDB6A8', cx - side * 1.7, 0.04, FRONT + 2.1, g);    // front path
    });
  });
  // Driveways beside each pair, and a petrol car on the others' drives.
  [-24, -8, 8, 24].forEach((x) => mesh(B(3.2, 0.05, 9), '#A9A39A', x, 0.04, 3.4));
  function car(color, x, z, parent) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    mesh(B(1.8, 0.7, 4), color, 0, 0.6, 0, g);
    mesh(B(1.6, 0.6, 2.2), color, 0, 1.25, -0.2, g);
    mesh(B(1.62, 0.45, 2.0), '#2B3A46', 0, 1.25, -0.2, g);
    [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]].forEach(([wx, wz]) => {
      const w = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 10), '#222222', wx, 0.36, wz, g);
      w.rotation.z = Math.PI / 2;
    });
    (parent || scene).add(g);
    return g;
  }
  car('#8C99A6', 8, 4, null);
  car('#B9A67A', 24, 4, null);
  // Trees and a street light.
  [[-30, 5], [-12, 20], [12, 20], [32, 5], [30, 21]].forEach(([x, z]) => {
    mesh(new THREE.CylinderGeometry(0.25, 0.3, 2, 6), '#6B4F3A', x, 1, z);
    mesh(new THREE.IcosahedronGeometry(1.8, 0), '#5E8A4E', x, 3.2, z);
  });
  mesh(new THREE.CylinderGeometry(0.1, 0.12, 5, 6), '#55606A', 4, 2.5, 8.6);
  mesh(B(0.8, 0.2, 0.4), '#55606A', 4, 5, 8.4);

  // Number 12 stands out: a red line round its plot.
  const plot = new THREE.Group();
  const edge = (w, d, x, z) => mesh(B(w, 0.08, d), '#D71A20', x, 0.1, z, plot);
  edge(6.4, 0.16, H12, -3.8); edge(6.4, 0.16, H12, 7.3); edge(0.16, 11.1, H12 - 3.2, 1.75); edge(0.16, 11.1, H12 + 3.2, 1.75);
  scene.add(plot);

  // ---------- Number 12's upgrades ----------
  const up = {};
  // Before: heat escaping from the walls and roof, the boiler flue and the petrol car.
  up.heat = new THREE.Group();
  const wisp = (x, y, z, s) => { const m = mesh(new THREE.ConeGeometry(0.35 * s, 1.4 * s, 5), '#F08A3C', x, y, z, up.heat, { transparent: true, opacity: 0.75 }); return m; };
  wisp(H12 - 1.2, 8.1, 0.5, 1); wisp(H12 + 0.8, 8.4, -0.5, 0.8); wisp(H12 - 3.6, 3.4, 1.2, 0.8).rotation.z = Math.PI / 2;
  wisp(H12 - 1, 2.8, FRONT + 1.3, 0.7).rotation.x = Math.PI / 2;
  scene.add(up.heat);
  up.flue = mesh(B(0.3, 0.3, 0.6), '#9AA3AA', H12 - 3.25, 3.0, -1.5);
  up.petrol = car('#4F6D8F', -8, 4.5, null);

  // 1. The assessor's sign in the front garden.
  up.sign = new THREE.Group();
  mesh(B(0.12, 1.2, 0.12), '#6B4F3A', 0, 0.6, 0, up.sign);
  mesh(B(1.3, 0.8, 0.08), '#FFFFFF', 0, 1.4, 0, up.sign);
  mesh(B(0.9, 0.12, 0.09), '#2E8B57', 0, 1.55, 0, up.sign);
  mesh(B(0.6, 0.12, 0.09), '#E3B23C', -0.15, 1.3, 0, up.sign);
  up.sign.position.set(H12 + 0.4, 0, FRONT + 3.2);
  scene.add(up.sign);
  // 2. Insulation: a yellow band of loft insulation under the eaves.
  up.insulation = mesh(B(6.1, 0.35, 7.1), '#F2C744', H12, 5.05, 0);
  // 3. The heat pump on the side wall.
  up.heatpump = new THREE.Group();
  mesh(B(1.1, 0.9, 0.5), '#F2F2F0', 0, 0.55, 0, up.heatpump);
  const fan = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 14), '#33404A', -0.1, 0.55, 0.26, up.heatpump);
  fan.rotation.x = Math.PI / 2;
  up.heatpump.position.set(H12 - 3.6, 0, -1.2);
  up.heatpump.rotation.y = -Math.PI / 2;
  scene.add(up.heatpump);
  // 4. Solar panels on the front slope of Number 12's half of the roof (3 by 2, sitting just above the tiles).
  up.solar = new THREE.Group();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    mesh(B(1.0, 0.06, 1.5), '#1E3550', -1.08 + i * 1.08, 0, j * 1.6, up.solar);
  }
  up.solar.position.set(-1.9, 5.2 + (4 - 1.6) * 0.75 + 0.07, 1.6);   // the slope falls 0.75 for every 1 forward
  up.solar.rotation.x = Math.atan2(3, 4);
  scene.add(up.solar);
  // 5. The electric car and its charger.
  up.ev = car('#F4F4F1', -8, 4.5, null);
  mesh(B(1.7, 0.08, 0.3), '#2E8B57', 0, 0.96, 1.7, up.ev);         // a green stripe: zero tailpipe emissions
  up.charger = mesh(B(0.5, 0.7, 0.2), '#2E8B57', H12 - 3.1, 1.3, 2.6);
  // 6. The smart meter by the door and the shared street battery.
  up.meter = mesh(B(0.6, 0.8, 0.25), '#2E8B57', H12 + 2.6, 1.2, FRONT + 0.15, null, { emissive: '#1F6B3F' });
  up.battery = new THREE.Group();
  mesh(B(2.6, 2.0, 1.4), '#2E8B57', 0, 1.0, 0, up.battery);
  mesh(B(2.0, 0.2, 0.05), '#BFEAD0', 0, 1.6, 0.71, up.battery, { emissive: '#3F8F5F' });
  up.battery.position.set(-12, 0, 8.3);
  scene.add(up.battery);

  // What Number 12 looks like after n upgrades.
  function show(n) {
    up.sign.visible = n >= 1;
    up.heat.visible = n < 2;
    up.insulation.visible = n >= 2;
    up.flue.visible = n < 3;
    up.heatpump.visible = n >= 3;
    up.solar.visible = n >= 4;
    up.petrol.visible = n < 5;
    up.ev.visible = up.charger.visible = n >= 5;
    up.meter.visible = up.battery.visible = n >= 6;
    draw();
  }

  // ---------- Hotspots: real buttons, placed over the picture ----------
  // Each has a point in the street and the direction it faces, so it fades when it is round the back.
  const ANCHORS = [
    { at: [H12 + 1.3, 1.6, FRONT + 0.4], n: [0, 0, 1] },        // 1 assessment: the front door
    { at: [H12 - 2.5, 5.6, 3.4], n: [0, 0.6, 1] },             // 2 insulation: the loft, at the front eaves
    { at: [H12 - 3.6, 1.4, -1.2], n: [-1, 0, 0] },             // 3 heat pump: the side wall
    { at: [-1.9, 7.2, 2.2], n: [0, 0.8, 0.6] },                // 4 solar: the panels on the roof
    { at: [-8, 2.2, 5.5], n: [0, 0.5, 1] },                    // 5 the car on the drive
    { at: [-12, 2.6, 8.3], n: [0, 0.5, 1] }                    // 6 the street battery
  ].map((a) => ({ at: new THREE.Vector3(...a.at), n: new THREE.Vector3(...a.n).normalize() }));
  const pins = Array.from(overlay.querySelectorAll('[data-pin]'));
  const label12 = overlay.querySelector('[data-label12]');
  const v = new THREE.Vector3(), toCam = new THREE.Vector3();
  function placePins() {
    const w = box.clientWidth, h = box.clientHeight;
    pins.forEach((el, i) => {
      const a = ANCHORS[i];
      v.copy(a.at).project(camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      toCam.copy(camera.position).sub(a.at).normalize();
      const off = v.z > 1 || x < -20 || y < -20 || x > w + 20 || y > h + 20;
      el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      el.classList.toggle('is-behind', toCam.dot(a.n) < -0.05);
      el.classList.toggle('is-off', off);
    });
    if (label12) {
      v.set(H12, 9.4, 0).project(camera);
      label12.style.transform = 'translate(' + Math.round((v.x + 1) / 2 * w) + 'px,' + Math.round((1 - v.y) / 2 * h) + 'px)';
    }
  }

  // ---------- Camera, controls and drawing ----------
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 7;
  controls.maxDistance = 60;
  controls.maxPolarAngle = Math.PI / 2.1;
  controls.enablePan = false;

  const HOME = { pos: new THREE.Vector3(H12 + 19, 16, 35), target: new THREE.Vector3(H12 - 1, 2.6, 0.5) };
  // Where the camera stands to look at each upgrade: [camera position, point it looks at].
  const VIEWS = [
    [[H12 + 8, 6, 18], [H12 + 1, 1.8, FRONT]],          // 1 the front door
    [[H12 + 6, 12, 18], [H12 - 1.5, 5, 2]],             // 2 the loft
    [[-13, 10, 13], [H12 - 3.6, 1.2, -1]],              // 3 the heat pump, seen across the drive
    [[H12 + 8, 15, 19], [-1.9, 6.4, 2.2]],              // 4 the solar panels
    [[-1, 6, 17], [-8, 1, 4.5]],                        // 5 the car and charger
    [[-3, 7, 22], [-11, 1.2, 7.5]]                      // 6 the street battery
  ].map(([a, b]) => [new THREE.Vector3(...a), new THREE.Vector3(...b)]);

  let queued = false;
  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; renderer.render(scene, camera); placePins(); });
  }
  controls.addEventListener('change', draw);

  let tween = null;
  function moveTo(pos, target, now) {
    if (reduced || now) { camera.position.copy(pos); controls.target.copy(target); controls.update(); draw(); return; }
    const p0 = camera.position.clone(), t0 = controls.target.clone(), start = performance.now(), ms = 700;
    const id = {};
    tween = id;
    (function step(now) {
      if (tween !== id) return;
      const k = Math.min(1, (now - start) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(p0, pos, e);
      controls.target.lerpVectors(t0, target, e);
      controls.update();
      if (k < 1) requestAnimationFrame(step); else tween = null;
    })(start);
  }
  controls.addEventListener('start', () => { tween = null; });
  // Look at one upgrade, or at the whole street (-1). A tall phone screen stands further back.
  function focus(i, now) {
    const [pos, target] = i < 0 ? [HOME.pos, HOME.target] : VIEWS[i];
    const k = box.clientWidth < box.clientHeight ? (i < 0 ? 0.8 : 1.25) : 1;
    moveTo(pos.clone().sub(target).multiplyScalar(k).add(target), target, now);
  }

  function colours() {
    const t = document.documentElement.getAttribute('data-theme');
    const dark = t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches);
    scene.background = new THREE.Color(dark ? '#16465C' : '#CFE3EF');
    hemi.intensity = dark ? 1.6 : 2.1;
    draw();
  }
  colours();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', colours);

  let first = true;
  function fit() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (first) focus(-1, true);
    first = false;
    draw();
  }
  new ResizeObserver(fit).observe(box);
  fit();
  // Arrow keys turn the street round Number 12 (left and right) and tilt it (up and down); + and - zoom.
  canvas.tabIndex = 0;
  const sph = new THREE.Spherical(), off = new THREE.Vector3();
  canvas.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [0.12, 0, 1], ArrowRight: [-0.12, 0, 1], ArrowUp: [0, -0.08, 1], ArrowDown: [0, 0.08, 1], '+': [0, 0, 0.88], '=': [0, 0, 0.88], '-': [0, 0, 1.14] }[e.key];
    if (!turn) return;
    e.preventDefault();
    tween = null;
    off.copy(camera.position).sub(controls.target);
    sph.setFromVector3(off);
    sph.theta += turn[0];
    sph.phi = Math.min(controls.maxPolarAngle, Math.max(0.15, sph.phi + turn[1]));
    sph.radius = Math.min(controls.maxDistance, Math.max(controls.minDistance, sph.radius * turn[2]));
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    controls.update();
  });

  const label = (text) => canvas.setAttribute('aria-label', text + ' Use the arrow keys to turn it, and + or - to zoom.');
  label(opts.label);

  return { show, focus, draw, label };
}
