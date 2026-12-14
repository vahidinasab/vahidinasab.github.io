// Energy Street prototype 1: the living street.
// The same street with brick, render and tiles, sunlight and shadows, a day and night switch, a heat camera
// that shows where heat escapes, moving dots that show where energy flows, and a work van for each upgrade.
import {
  THREE, H12, FRONT, createWorld, buildStreet, buildUpgrades, showUpgrades, UPGRADE_PARTS, defaultAnchors, defaultViews,
  defaultHome, setTimeOfDay, person, van, pop, mk, M
} from './kit.js';

const VANS = [
  ['ENERGY ASSESSOR', '#2F4E6E', { vest: '#F2C744', top: '#2F4E6E', hat: null }],
  ['INSULATION', '#C98A1B', { vest: '#F2C744', top: '#5A4632' }],
  ['HEAT PUMPS', '#1F6B9A', { vest: '#F28C28', top: '#1F3E5A' }],
  ['SOLAR', '#D19A12', { vest: '#F2C744', top: '#333B44' }],
  ['EV CHARGING', '#2E8B57', { vest: '#7FD3A0', top: '#1E3B2E', hat: null }],
  ['SMART ENERGY', '#6A3FA0', { vest: '#F2C744', top: '#3B2A55' }]
];
// Where each worker walks to, on the ground.
const GOALS = [[H12 + 1.3, FRONT + 1.4], [H12 + 1.3, FRONT + 1.4], [-6.6, 0.4], [H12 - 1, FRONT + 2.4], [-6.6, 4.2], [-12, 9.3]];

export function makeScene(box, overlay, opts) {
  const world = createWorld(box, overlay, opts);
  const { scene, reduced } = world;
  const parts = buildStreet(world);
  const up = buildUpgrades(world);
  world.anchors = defaultAnchors();
  world.views = defaultViews();
  world.home = defaultHome();

  let n = 0, night = false, heat = false, flowsOn = true;

  // ---------- The heat camera ----------
  // Every surface gets a colour for how warm it is on a cold evening, seen through a thermal camera.
  const RAMP = ['#1B2A80', '#7A2BB0', '#E0352B', '#FF9A1F', '#FFE96A'];
  const ramp = (t) => {
    const k = Math.max(0, Math.min(0.999, t)) * (RAMP.length - 1), i = Math.floor(k);
    return new THREE.Color(RAMP[i]).lerp(new THREE.Color(RAMP[i + 1]), k - i);
  };
  const thermal = {};
  const tmat = (t) => thermal[t] || (thermal[t] = new THREE.MeshBasicMaterial({ color: ramp(t) }));
  function heatOf(o) {
    let h = null, p = o;
    while (p && h === null) { if (p.userData.house !== undefined) h = p.userData.house; p = p.parent; }
    const glass = o.material === M.glass();
    if (h === 2) {            // Number 12
      if (n < 2) return glass ? 0.95 : o.userData.roof ? 0.85 : 0.72;
      return glass ? 0.58 : o.userData.roof ? 0.2 : 0.3;
    }
    if (h !== null) return glass ? 0.95 : o.userData.roof ? 0.85 : h === 'pair' ? 0.5 : 0.72;
    if (o === up.insulation || up.insulation === o) return 0.25;
    let q = o;
    while (q) { if (q === up.heatpump) return 0.45; if (q === up.ev || q === up.petrol) return 0.3; q = q.parent; }
    return 0.06;
  }
  function paintHeat() {
    scene.traverse((o) => {
      if (!o.isMesh || o === sky()) return;
      if (heat) { if (!o.userData.orig) o.userData.orig = o.material; o.material = tmat(Math.round(heatOf(o) * 20) / 20); }
      else if (o.userData.orig) { o.material = o.userData.orig; delete o.userData.orig; }
    });
    up.heat.visible = !heat && n < 2;
    world.skyU.top.value.set(heat ? '#050A1E' : night ? '#0B1B33' : '#5E9BD1');
    world.skyU.bottom.value.set(heat ? '#0B1638' : night ? '#2C3F5E' : '#DCEBF5');
    scene.fog.color.set(heat ? '#0B1638' : night ? '#22324D' : '#DCEBF5');
    key.hidden = !heat;
    world.draw();
  }
  const sky = () => scene.children[0];
  const key = document.createElement('div');
  key.className = 'es-key';
  key.hidden = true;
  key.innerHTML = '<span><i class="es-ramp"></i>cold to hot</span><span>Hot means heat is escaping</span>';
  box.appendChild(key);

  // ---------- Energy flows: dots that move along a path ----------
  const flows = [];
  function flow(points, colour, when) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: colour }), 7);
    dots.frustumCulled = false;
    scene.add(dots);
    flows.push({ curve, dots, when, t: Math.random() });
  }
  const PANEL = [-1.9, 6.9, 2.4], WALL = [H12 + 2, 2.6, FRONT + 0.2], CAR = [-8, 1.4, 3.2], BATT = [-12, 2.2, 7.6], HP = [H12 - 3.6, 1.0, -1.2];
  flow([PANEL, [-1.6, 5.4, 4.3], WALL], '#FFD23F', () => n >= 4 && !night);                         // solar into the house
  flow([HP, [H12 - 3.3, 1.8, 0.2], [H12 - 2.6, 2.2, 1.6]], '#FF7A2F', () => n >= 3);                  // heat from the heat pump
  flow([WALL, [-6, 1.6, 5.6], CAR], '#FFD23F', () => n >= 5 && !night);                             // charging the car
  flow([CAR, [-6, 1.6, 5.6], WALL], '#7FE0A6', () => n >= 5 && night);                              // the car powering the house
  flow([WALL, [-8, 2.0, 7.8], BATT], '#FFD23F', () => n >= 6 && !night);                            // spare solar to the battery
  flow([BATT, [-8, 2.0, 7.8], WALL], '#7FE0A6', () => n >= 6 && night);                             // the battery in the evening
  const m4 = new THREE.Matrix4(), pt = new THREE.Vector3();
  function placeFlows(dt) {
    let any = false;
    for (const f of flows) {
      const on = flowsOn && !heat && f.when();
      f.dots.visible = on;
      if (!on) continue;
      any = true;
      f.t = (f.t + dt * 0.25) % 1;
      for (let i = 0; i < 7; i++) { f.curve.getPointAt((f.t + i / 7) % 1, pt); m4.makeTranslation(pt.x, pt.y, pt.z); f.dots.setMatrixAt(i, m4); }
      f.dots.instanceMatrix.needsUpdate = true;
    }
    return any;
  }
  // The dots move for half a minute after anything happens, then rest, so the laptop is not kept busy.
  let flowStop = null, idle = 0;
  function wakeFlows() {
    idle = 0;
    if (flowStop || reduced) { placeFlows(0.016); world.draw(); return; }
    flowStop = world.animate((dt) => {
      idle += dt;
      const any = placeFlows(dt);
      if (!any || idle > 30) { flowStop = null; return false; }
      return true;
    });
  }
  ['pointerdown', 'keydown', 'wheel'].forEach((ev) => box.addEventListener(ev, wakeFlows, { passive: true }));

  // ---------- A van and a worker for each upgrade ----------
  let job = null;
  function arrive(i) {
    if (job) job.finish();
    if (reduced) { showUpgrades(up, n); paintHeat(); return; }
    showUpgrades(up, n - 1);
    const [name, stripe, colours] = VANS[i];
    const v = van(stripe, name);
    v.position.set(60, 0, 10.9);
    scene.add(v);
    const w = person(colours);
    w.visible = false;
    scene.add(w);
    const stopX = H12 + 3.5, [gx, gz] = GOALS[i];
    const path = [[stopX - 1, 9.6], [gx, 8.4], [gx, gz]];
    let stage = 0, t = 0, seg = 0, done = false;
    const finish = () => {
      if (done) return;
      done = true;
      scene.remove(v, w);
      showUpgrades(up, n);
      paintHeat();
      job = null;
      world.draw();
    };
    job = { finish };
    world.animate((dt) => {
      if (done) return false;
      t += dt;
      if (stage === 0) {                     // drive in and slow down
        const k = Math.min(1, t / 2.2), e = 1 - Math.pow(1 - k, 3);
        v.position.x = 60 + (stopX - 60) * e;
        if (k >= 1) { stage = 1; t = 0; w.visible = true; w.position.set(path[0][0], 0, path[0][1]); }
      } else if (stage === 1 || stage === 3) { // walk to the house, or back
        const pts = stage === 1 ? path : [...path].reverse();
        const a = pts[seg], b = pts[seg + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 0.01;
        const k = Math.min(1, t * 2.4 / len);
        w.position.set(a[0] + dx * k, 0, a[1] + dz * k);
        w.rotation.y = Math.atan2(dx, dz);
        w.userData.walk(t * 9);
        if (k >= 1) { seg++; t = 0; if (seg >= pts.length - 1) { seg = 0; stage++; w.userData.walk(0, 0); } }
      } else if (stage === 2) {               // the work: the upgrade appears
        if (t > 0.6 && !w.userData.popped) {
          w.userData.popped = true;
          showUpgrades(up, n);
          paintHeat();
          pop(world, up[UPGRADE_PARTS[i]]);
          wakeFlows();
        }
        if (t > 1.6) { stage = 3; t = 0; }
      } else if (stage === 4) {               // drive away
        w.visible = false;
        v.position.x -= dt * (6 + t * 16);
        if (v.position.x < -75) { finish(); return false; }
      }
      return true;
    });
  }

  // ---------- What the page asks for ----------
  function show(count, justAdded) {
    n = count;
    if (justAdded >= 0) arrive(justAdded);
    else { if (job) job.finish(); showUpgrades(up, n); paintHeat(); }
    wakeFlows();
  }

  return {
    show,
    focus: (i) => world.focus(i),
    label: world.label,
    hint: 'Drag to turn the street, and pinch or scroll to zoom. Tap a number to see that upgrade, then try Night and Heat camera.',
    toggles: [
      { label: 'Night', on: false, set: (on) => { night = on; setTimeOfDay(world, on); paintHeat(); wakeFlows(); }, say: (on) => on ? 'Night. The windows and street lights are on. After upgrade 5, the car and the street battery power Number 12 in the evening.' : 'Day.' },
      { label: 'Heat camera', on: false, set: (on) => { heat = on; paintHeat(); wakeFlows(); }, say: (on) => on ? 'Heat camera on. Hot colours show heat escaping. Number 12 turns cool once it is insulated.' : 'Heat camera off.' },
      { label: 'Energy flows', on: true, set: (on) => { flowsOn = on; placeFlows(0); wakeFlows(); world.draw(); }, say: (on) => on ? 'Energy flows on. Yellow dots are electricity, orange dots are heat and green dots are stored energy.' : 'Energy flows off.' }
    ]
  };
}
