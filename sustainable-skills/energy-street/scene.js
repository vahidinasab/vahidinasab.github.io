// Energy Street's 3D street, with Number 12 as a cutaway house.
// Number 12 opens like a dolls' house: the front wall slides down and the roof lifts, so pupils can see the rooms,
// the loft, the boiler, the pipes and the wiring. Coloured arrows show where gas, heat and electricity flow, and a list
// under the street says in words what each one is.
import {
  THREE, H12, FRONT, B, createWorld, buildStreet, buildUpgrades, showUpgrades, defaultAnchors, defaultViews,
  halfHipRoof, hipRoof, worldUV, mk, M, pop, UPGRADE_PARTS, makeFlows, FLOW
} from './kit.js';

const LIFT = 3.2, SINK = 6.2;

export function makeScene(box, overlay, opts) {
  const world = createWorld(box, overlay, opts);
  const { scene, camera, reduced } = world;
  const parts = buildStreet(world, { skip12: true });
  const up = buildUpgrades(world);

  let n = 0, open = 1, flowsOn = true;

  // ---------- Number 12's own shell: walls you can see into ----------
  const shell = (geo, material, x, y, z, parent = scene) => mk(geo, material, x, y, z, parent);
  const inside = (geo, colour, x, y, z, parent = scene) => mk(geo, M.col(colour), x, y, z, parent, false);
  const PLASTER = '#EFE7DA', WOOD = '#B98A5A', WHITE = '#F4F2EC';
  // Side wall (x = -6) and back wall (z = -3.5): brick and render outside, a cavity, then plaster inside.
  shell(worldUV(B(0.12, 2.6, 7), 0.9, 0.6), M.brick('#9C4E3A'), -5.94, 1.3, 0);
  shell(worldUV(B(0.12, 2.6, 7), 1, 1), M.render(), -5.94, 3.9, 0);
  shell(B(0.1, 5.2, 7), M.col(PLASTER), -5.73, 2.6, 0);
  shell(worldUV(B(6, 2.6, 0.12), 0.9, 0.6), M.brick('#9C4E3A'), -3, 1.3, -3.44);
  shell(worldUV(B(6, 2.6, 0.12), 1, 1), M.render(), -3, 3.9, -3.44);
  shell(B(5.8, 5.2, 0.1), M.col(PLASTER), -2.9, 2.6, -3.23);
  shell(B(0.06, 5.2, 7), M.col(PLASTER), -0.03, 2.6, 0);
  // The cavity: an empty gap at first, filled with insulation in upgrade 2.
  const cavity = new THREE.Group();
  mk(B(0.1, 5.2, 7), M.col('#F2C744'), -5.83, 2.6, 0, cavity, false);
  mk(B(5.9, 5.2, 0.1), M.col('#F2C744'), -2.95, 2.6, -3.33, cavity, false);
  scene.add(cavity);
  // Windows in the back wall, seen from inside.
  [[1.5], [3.9]].forEach(([y]) => { inside(B(1.4, 1.0, 0.03), '#BFD9EA', -4, y, -3.17); inside(B(1.55, 0.08, 0.1), WHITE, -4, y - 0.55, -3.14); });
  // The gable end of the loft, against Number 14.
  const tri = new THREE.Shape([new THREE.Vector2(-4.1, 0), new THREE.Vector2(4.1, 0), new THREE.Vector2(0, 3.1)]);
  const gable = new THREE.Mesh(new THREE.ShapeGeometry(tri), M.col('#B8A38C'));
  gable.rotation.y = Math.PI / 2; gable.position.set(-0.05, 5.2, 0); gable.material.side = THREE.DoubleSide;
  scene.add(gable);

  // ---------- Floors, rooms and furniture ----------
  inside(B(5.6, 0.1, 6.7), WOOD, -2.9, 0.05, 0.15);                         // ground floor
  inside(B(4.2, 0.15, 6.45), '#9DB0A0', -3.6, 2.575, 0.025);                // first floor, with a gap for the stairs
  inside(B(1.4, 0.15, 2.8), '#9DB0A0', -0.8, 2.575, -1.8);
  inside(B(5.6, 0.12, 6.45), '#D8CCB8', -2.9, 5.14, 0.025);                 // the loft floor
  for (let x = -5.4; x < -0.2; x += 0.9) inside(B(0.08, 0.12, 6.4), '#C29A6B', x, 5.26, 0.025);  // joists
  inside(B(5.6, 0.04, 6.45), '#D9CBA0', -2.9, 5.22, 0.025);                 // the thin old insulation
  // The hall wall. The rooms are open from front to back, so the kitchen and the back bedroom show.
  [[2.48, 1.55], [-0.25, 1.9], [-2.7, 1.0]].forEach(([z, d]) => inside(B(0.1, 2.5, d), PLASTER, -2.4, 1.3, z));
  // The stairs, rising towards the back.
  for (let k = 0; k < 12; k++) { const h = 0.21 * (k + 1); inside(B(1.35, h, 0.26), k % 2 ? '#8A6A4A' : '#7D5F42', -0.83, 0.1 + h / 2, 2.6 - k * 0.26); }
  // Living room: sofa, rug, television and a radiator under the bay window.
  inside(B(2.0, 0.45, 0.8), '#3F6B8C', -4.1, 0.32, 0.6);
  inside(B(2.0, 0.55, 0.2), '#3F6B8C', -4.1, 0.65, 0.25);
  inside(B(2.2, 0.02, 1.5), '#C98A1B', -4.1, 0.11, 1.9);
  inside(B(0.4, 0.5, 1.2), '#5A4632', -5.4, 0.35, 2.0);
  inside(B(0.06, 0.6, 1.0), '#1F2326', -5.4, 0.95, 2.0);
  const radiator = (x, y, z, along = 'x') => inside(along === 'x' ? B(1.0, 0.55, 0.08) : B(0.08, 0.55, 1.0), WHITE, x, y, z);
  radiator(-4.0, 0.55, 3.15);
  // Kitchen: worktop, fridge, table, radiator and the gas boiler.
  inside(B(2.35, 0.9, 0.6), '#E8E3D8', -4.47, 0.55, -2.85);
  inside(B(2.4, 0.05, 0.64), '#5A5F66', -4.47, 1.02, -2.85);
  inside(B(0.65, 1.7, 0.6), '#DDE3E6', -2.95, 0.95, -2.85);
  inside(B(1.0, 0.05, 0.8), '#A0784F', -4.0, 0.78, -1.2);
  inside(B(0.1, 0.68, 0.1), '#A0784F', -4.0, 0.44, -1.2);
  radiator(-5.62, 0.55, -0.6, 'z');
  const boiler = new THREE.Group();
  mk(B(0.35, 0.72, 0.5), M.col(WHITE), 0, 0, 0, boiler, false);
  mk(B(0.02, 0.12, 0.2), M.col('#4F8BD6', { emissive: '#4F8BD6', emissiveIntensity: 0.7 }), 0.18, -0.2, 0, boiler, false);
  boiler.position.set(-5.5, 1.7, -1.5);
  scene.add(boiler);
  up.flue.position.set(H12 - 3.2, 1.7, -1.5);
  // Hall: the fuse box and electricity meter, and the gas meter.
  inside(B(0.1, 0.42, 0.55), WHITE, -0.12, 1.95, 3.0);
  inside(B(0.1, 0.32, 0.3), '#D8D2C2', -0.12, 1.4, 3.0);
  const gasMeter = inside(B(0.1, 0.42, 0.35), '#E6D9A8', -2.32, 0.45, 3.0);
  // Upstairs: two bedrooms, a bathroom and, after upgrade 3, a hot water tank.
  inside(B(0.1, 2.45, 3.2), PLASTER, -2.4, 3.875, -1.6);
  inside(B(0.1, 2.45, 2.0), PLASTER, -2.4, 3.875, 2.25);
  inside(B(2.0, 0.45, 1.5), '#E9A23B', -4.6, 2.88, 1.8);
  inside(B(0.35, 0.12, 1.2), WHITE, -5.45, 3.17, 1.8);
  inside(B(1.0, 1.9, 0.6), '#8A6A4A', -2.95, 3.6, 0.4);
  radiator(-4.0, 3.15, 3.15);
  inside(B(2.0, 0.45, 1.4), '#4FA3A5', -4.4, 2.88, -1.0);
  inside(B(0.35, 0.12, 1.1), WHITE, -5.45, 3.17, -1.0);
  radiator(-3.6, 3.15, -3.12);
  inside(B(0.75, 0.5, 1.7), WHITE, -0.55, 2.9, -2.2);
  inside(B(0.06, 0.7, 0.5), '#C9CED3', -2.33, 3.4, -1.0);
  const tank = new THREE.Group();
  mk(new THREE.CylinderGeometry(0.32, 0.32, 1.4, 16), M.col('#DCE3E8'), 0, 0, 0, tank, false);
  [-0.45, 0.45].forEach((y) => mk(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 16), M.col('#B87333'), 0, y, 0, tank, false));
  tank.position.set(-5.25, 3.4, -2.75);
  scene.add(tank);
  inside(B(0.6, 0.4, 0.5), '#C8A878', -1.4, 5.55, -2.0);                    // boxes in the loft
  inside(B(0.5, 0.3, 0.4), '#B89868', -1.9, 5.5, -1.3);
  // Insulation sits on the loft floor in this design.
  up.insulation.position.set(-2.9, 5.42, 0.025);
  up.insulation.scale.set(5.6 / 6.05, 1, 6.45 / 7.05);

  // ---------- The front of the house, which slides down ----------
  const front = new THREE.Group();
  scene.add(front);
  const bx = H12 - 0.9;
  mk(worldUV(B(6, 2.6, 0.25), 0.9, 0.6), M.brick('#9C4E3A'), H12, 1.3, FRONT - 0.125, front);
  mk(worldUV(B(6, 2.6, 0.25), 1, 1), M.render(), H12, 3.9, FRONT - 0.125, front);
  mk(worldUV(B(2.6, 2.6, 1), 0.9, 0.6), M.brick('#9C4E3A'), bx, 1.3, FRONT + 0.5, front);
  mk(worldUV(B(2.6, 2.4, 1), 1, 1), M.render(), bx, 3.8, FRONT + 0.5, front);
  mk(hipRoof(3.0, 1.4, 0.6), M.tiles(), bx, 5.0, FRONT + 0.55, front);
  mk(B(2.2, 1.45, 0.06), M.glass(), bx, 1.4, FRONT + 1.02, front, false);
  mk(B(2.2, 1.25, 0.06), M.glass(), bx, 3.85, FRONT + 1.02, front, false);
  mk(B(2.5, 0.1, 0.22), M.col('#F1EEE6'), bx, 0.62, FRONT + 1.08, front);
  const dx = H12 + 1.7;
  mk(B(1.25, 2.35, 0.06), M.col('#F1EEE6'), dx, 1.17, FRONT + 0.03, front, false);
  mk(B(1.0, 2.1, 0.1), M.col('#D71A20'), dx, 1.05, FRONT + 0.06, front, false);
  mk(B(1.6, 0.12, 0.8), M.col('#6E3F31'), dx, 2.5, FRONT + 0.4, front);
  mk(B(1.1, 1.1, 0.06), M.glass(), H12 + 1.6, 3.85, FRONT + 0.02, front, false);
  mk(worldUV(B(1.2, 0.05, 4.3), 2.4), M.paving(), dx, 0.09, FRONT + 2.2, scene, false);
  // The smart meter sits on the front wall, so it moves with it.
  scene.remove(up.meter); front.add(up.meter);

  // ---------- The roof, which lifts ----------
  const lid = new THREE.Group();
  scene.add(lid);
  // The pair's long fascia and gutter now cover only Number 14; Number 12 gets its own, on the roof.
  const pair = parts.pairs[1];
  [pair.children[0], pair.children[1]].forEach((m) => { m.scale.x = 0.5; m.position.x += 3.325; });
  mk(B(6.65, 0.28, 0.12), M.col('#F1EEE6'), H12 - 0.325, 5.12, 4.12, lid);
  mk(B(6.65, 0.16, 0.16), M.col('#3E4A54'), H12 - 0.325, 5.0, 4.22, lid);
  const roof = mk(halfHipRoof(13.2, 8.2, 3.1, -1), M.tiles(), 0, 5.2, 0, lid);
  roof.material = roof.material.clone();
  roof.material.side = THREE.DoubleSide;
  scene.remove(up.solar); lid.add(up.solar);

  // ---------- Where the buttons sit and where the camera goes ----------
  world.anchors = defaultAnchors();
  world.anchors[1].at.set(H12 + 1.6, 5.9, 1.8);
  world.anchors[0].at.set(H12 + 0.6, 2.7, FRONT + 3.1);     // over the assessor's board in the front garden, clear of the hall
  const solarY = world.anchors[3].at.y;
  world.views = defaultViews();
  world.views[0] = [new THREE.Vector3(H12 + 6.5, 7.5, 22), new THREE.Vector3(H12 - 0.4, 4.2, 0.5)];
  world.views[1] = [new THREE.Vector3(H12 + 4, 11.5, 13), new THREE.Vector3(H12 - 0.5, 5.4, 0)];
  world.views[2] = [new THREE.Vector3(-15, 6.5, 10), new THREE.Vector3(H12 - 3, 1.8, -0.5)];
  world.views[3] = [new THREE.Vector3(H12 + 7, 16, 17), new THREE.Vector3(-1.9, 7.4, 1.8)];
  world.home = [new THREE.Vector3(H12 + 5.5, 8, 22.5), new THREE.Vector3(H12 - 1.2, 4.6, 0.5)];

  // ---------- Labels inside the house ----------
  const tags = [
    ['Boiler', [-5.5, 2.1, -1.5], () => n < 3],
    ['Hot water tank', [-5.25, 4.3, -2.75], () => n >= 3],
    ['Fuse box', [-0.15, 2.35, 3.0], () => true],
    ['Loft', [-5.0, 5.75, 1.6], () => true]
  ].map(([text, at, when]) => {
    const el = document.createElement('span');
    el.className = 'es-tag';
    el.textContent = text;
    el.setAttribute('aria-hidden', 'true');
    overlay.prepend(el);
    return { el, at: new THREE.Vector3(...at), when };
  });
  const v = new THREE.Vector3(), dir = new THREE.Vector3();
  world.afterRender.push(() => {
    const w = box.clientWidth, h = box.clientHeight;
    for (const t of tags) {
      if (t.flow) t.flow.curve.getPointAt(t.u, t.at);
      v.copy(t.at).project(camera);
      dir.copy(camera.position).sub(t.at).normalize();
      const off = open < 0.95 || !t.when() || v.z > 1 || dir.z < 0.55 || camera.position.distanceTo(t.at) > 42;
      t.el.hidden = off;
      if (off) continue;
      // Keep each label inside the street, so none is cut off at the edge.
      const half = (t.el.offsetWidth || 0) / 2 + 4;
      const x = Math.min(w - half, Math.max(half, (v.x + 1) / 2 * w));
      t.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round((1 - v.y) / 2 * h) + 'px) translate(-50%, -50%)';
    }
  });

  // ---------- Energy flows ----------
  // Each flow is a coloured track with arrows on it. Some have a short label in the street, and the list under the
  // street says in words what every flow that is showing means.
  const flows = makeFlows(world, () => flowsOn);
  const FUSE = [-0.15, 1.9, 3.0];
  const lift = () => open * LIFT;
  const label = (flow, text, u) => {
    const el = document.createElement('span');
    el.className = 'es-tag es-ft';
    el.style.borderLeftColor = el.style.borderRightColor = flow.arrows.material.color.getStyle();
    el.textContent = text;
    el.setAttribute('aria-hidden', 'true');
    overlay.prepend(el);
    tags.push({ el, at: new THREE.Vector3(), flow, u, when: () => flowsOn && flow.when() });
  };
  const gasIn = flows.add([[-2.3, 0.45, 3.0], [-2.45, 0.16, 2.4], [-2.6, 0.16, -1.6], [-5.3, 0.16, -1.6], [-5.5, 1.4, -1.5]], FLOW.gas, () => n < 3);
  label(gasIn, 'Gas in', 0);
  const heatLoop = (s) => [s, [-5.55, 0.55, -0.6], [-4.0, 0.3, 3.1], [-4.6, 1.6, 3.1], [-4.0, 3.15, 3.1], [-3.6, 3.15, -3.05], s];
  const boilerHeat = flows.add(heatLoop([-5.5, 1.5, -1.5]), FLOW.heat, () => n < 3);
  label(boilerHeat, 'Heat to the radiators', 0.6);
  const tankHeat = flows.add(heatLoop([-5.25, 2.9, -2.75]), FLOW.heat, () => n >= 3);
  label(tankHeat, 'Heat to the radiators', 0.6);
  const toPump = flows.add([FUSE, [-0.3, 0.16, 2.6], [-2.6, 0.16, 0.6], [-5.6, 0.16, -1.2], [-6.45, 0.7, -1.2]], FLOW.elec, () => n >= 3);
  label(toPump, 'Electricity to the heat pump', 0.12);
  flows.add([[-6.3, 0.75, -1.4], [-5.85, 1.2, -2.6], [-5.6, 2.5, -2.8], [-5.25, 3.0, -2.75]], FLOW.heat, () => n >= 3);
  const solar = flows.add(() => [[-1.9, 6.9 + lift(), 2.4], [-1.4, 5.6, 2.6], [-0.2, 4.5, 3.0], FUSE], FLOW.elec, () => n >= 4);
  label(solar, 'Solar power', 0.15);
  const toCar = flows.add([FUSE, [-0.4, 0.2, 3.2], [-5.5, 0.16, 2.9], [-6.05, 1.2, 2.6], [-7.0, 0.4, 2.9], [-7.6, 0.9, 3.4]], FLOW.elec, () => n >= 5);
  label(toCar, 'Charging the car', 0.9);
  const battery = flows.add([[-12, 0.4, 7.6], [-8, 0.12, 7.9], [-1.4, 0.12, 7.9], [-1.3, 0.16, 4.2], [-0.3, 0.3, 3.2], FUSE], FLOW.stored, () => n >= 6);
  label(battery, 'From the street battery', 0.3);
  // Heat escaping through the roof, walls and windows. Insulation stops most of it.
  const roofLoss = flows.add(() => [[-3.5, 5.4, -1], [-3.4, 7.5 + lift() * 0.5, -0.6], [-3.2, 11 + lift(), 0]], FLOW.loss, () => n < 2, { speed: 0.9 });
  label(roofLoss, 'Heat lost through the roof', 0.5);
  flows.add(() => [[-1.8, 5.4, 1], [-1.8, 7.8 + lift() * 0.5, 1.4], [-1.6, 11.5 + lift(), 2]], FLOW.loss, () => n < 2, { speed: 0.9 });
  flows.add([[-5.2, 1.6, -2.4], [-6.3, 1.7, -2.4], [-8.4, 2.4, -2.4]], FLOW.loss, () => n < 2, { speed: 0.9 });
  flows.add([[-4.6, 3.7, 2.9], [-5.2, 4.3, 4.6], [-6.2, 5.6, 5.6]], FLOW.loss, () => true, { speed: 0.8, count: 3 });

  // What the arrows show, in words, under the street. Only the flows that are showing are listed.
  const SAY = [
    [FLOW.gas, () => n < 3 && 'Gas comes in from the street to the boiler, which burns it to make heat.'],
    [FLOW.heat, () => (n < 3 ? 'Hot water carries the heat from the boiler to the radiators, then back to be heated again.'
      : 'The heat pump takes heat from the outside air and puts it into the hot water tank. Hot water carries it to the radiators.')],
    [FLOW.elec, () => n >= 3 && 'Electricity from the fuse box runs the heat pump outside.'],
    [FLOW.elec, () => n >= 4 && 'The solar panels make electricity, which goes to the fuse box and is used in the home.'],
    [FLOW.elec, () => n >= 5 && 'Electricity charges the car on the drive. A two-way charger can also send it back to the home.'],
    [FLOW.stored, () => n >= 6 && 'The street battery stores spare solar power and sends it back to the homes in the evening.'],
    [FLOW.loss, () => (n < 2 ? 'Heat escapes through the roof, walls and windows. Insulation, upgrade 2, stops most of it.'
      : 'Some heat still escapes through the windows, but the roof and walls now keep it in.')]
  ];
  const explain = document.createElement('div');
  explain.className = 'es-flows';
  explain.innerHTML = '<p class="es-flows-h"><b>What the arrows show</b> <span>They point the way the energy moves.</span></p><ul></ul>';
  box.after(explain);
  function sayFlows() {
    explain.hidden = !flowsOn;
    explain.querySelector('ul').replaceChildren(...SAY.map(([c, text]) => [c, text()]).filter(([, t]) => t).map(([c, t]) => {
      const li = document.createElement('li'), mark = document.createElement('i');
      mark.className = 'es-arrow';
      mark.setAttribute('aria-hidden', 'true');
      mark.style.color = c;
      li.append(mark, t);
      return li;
    }));
  }

  // ---------- Opening and closing the house ----------
  function placeOpen() {
    front.position.y = -SINK * open;
    lid.position.y = LIFT * open;
    flows.rebuild();
    world.anchors[3].at.y = solarY + LIFT * open;
    world.label12At.y = 10 + 3.2 * open;
  }
  function setOpen(on) {
    const to = on ? 1 : 0;
    if (reduced) { open = to; placeOpen(); flows.wake(); world.draw(); return; }
    const from = open;
    let k = 0;
    world.animate((dt) => {
      k = Math.min(1, k + dt / 0.9);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      open = from + (to - from) * e;
      placeOpen();
      if (k >= 1) flows.wake();
      return k < 1;
    });
  }
  placeOpen();

  function paint() {
    showUpgrades(up, n);
    up.heat.visible = false;
    cavity.visible = n >= 2;
    boiler.visible = gasMeter.visible = n < 3;
    tank.visible = n >= 3;
    sayFlows();
  }
  paint();

  return {
    show(count, justAdded) {
      n = count;
      paint();
      if (justAdded >= 0) {
        pop(world, [up.sign, up.insulation, tank, up.solar, up.ev, up.battery][justAdded] || up[UPGRADE_PARTS[justAdded]]);
        if (justAdded === 2) pop(world, up.heatpump);
        if (justAdded === 4) pop(world, up.charger);
      }
      flows.wake();
      world.draw();
    },
    focus: (i) => world.focus(i),
    label: world.label,
    hint: 'Drag to turn the street, and pinch or scroll to zoom. The front of Number 12 is open so you can see inside.',
    toggles: [
      { label: 'Open the house', on: true, set: (on) => setOpen(on), say: (on) => on ? 'Number 12 is open. You can see the rooms, the loft and the pipes.' : 'Number 12 is closed.' },
      { label: 'Energy flows', on: true, set: (on) => { flowsOn = on; paint(); flows.place(0); flows.wake(); world.draw(); }, say: (on) => on ? 'Energy flows on. Coloured arrows show where energy moves, and the list under the street says what each one is.' : 'Energy flows off.' }
    ]
  };
}
