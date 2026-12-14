// Energy Street: test scene. One low-poly house on the ground, soft light and orbit controls.
// It draws only when something changes (a drag, a zoom or a resize), so it stays light on school laptops.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const box = document.getElementById('scene');
const say = document.getElementById('scene-msg');

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

if (!hasWebGL()) {
  box.hidden = true;
  say.hidden = false;
  say.textContent = 'This device or browser cannot show the 3D street, because WebGL is switched off or not available. Everything on it will also be shown as a list.';
} else {
  start();
}

function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'A 3D picture of a 1930s semi-detached house with a red front door. Drag to turn it, pinch or scroll to zoom.');
  box.appendChild(canvas);

  const scene = new THREE.Scene();
  const dark = () => document.documentElement.getAttribute('data-theme') === 'dark' ||
    (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
  scene.background = new THREE.Color(dark() ? '#0A3547' : '#D9E8F2');

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(11, 7, 14);

  // Soft light: sky and ground fill, and one low sun.
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a9a7b', 2.2));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.6);
  sun.position.set(8, 12, 6);
  scene.add(sun);

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const add = (geo, color, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };

  // Ground, lawn and path.
  add(new THREE.BoxGeometry(30, 0.2, 30), '#7FA06A', 0, -0.1, 0);
  add(new THREE.BoxGeometry(1.4, 0.05, 5), '#C9C2B4', 0.8, 0.03, 5.2);

  // The house: a 1930s semi, with rendered walls, a hipped roof, a chimney and a bay window.
  add(new THREE.BoxGeometry(6, 5, 6), '#EDE3D1', 0, 2.5, 0);
  const roof = add(new THREE.ConeGeometry(4.9, 2.8, 4, 1), '#7A4E3A', 0, 6.4, 0, Math.PI / 4);
  roof.scale.set(1, 1, 1);
  add(new THREE.BoxGeometry(0.9, 2, 0.9), '#9A5B45', -2, 7.2, -1.6);
  add(new THREE.BoxGeometry(2.4, 2.2, 0.9), '#EDE3D1', -1.4, 1.1, 3.45);
  add(new THREE.BoxGeometry(2.0, 1.4, 0.05), '#5B7C99', -1.4, 1.2, 3.92);
  add(new THREE.BoxGeometry(1, 2.1, 0.1), '#D71A20', 1.4, 1.05, 3.02);
  add(new THREE.BoxGeometry(1.6, 1.1, 0.05), '#5B7C99', -1.4, 3.6, 3.02);
  add(new THREE.BoxGeometry(1.2, 1.1, 0.05), '#5B7C99', 1.6, 3.6, 3.02);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 2.5, 0);
  controls.minDistance = 8;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI / 2.1;   // never below the ground
  controls.update();

  const draw = () => renderer.render(scene, camera);
  controls.addEventListener('change', draw);

  let first = true;
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    if (first && w < h) {   // a tall phone screen: step back so the whole house fits
      camera.position.sub(controls.target).multiplyScalar(1.5).add(controls.target);
      controls.update();
    }
    first = false;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(fit).observe(box);
  fit();
}
