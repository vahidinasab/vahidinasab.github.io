// Energy Street prototype 3: explore on foot.
// Pupils walk a character along the street, meet the worker for each upgrade and talk to them to open the card.
// Keys or an on-screen joystick move the character; the numbered buttons still jump straight to each worker.
import {
  THREE, H12, FRONT, PAIRS, createWorld, buildStreet, buildUpgrades, showUpgrades, UPGRADE_PARTS,
  person, pop, mk, B, M
} from './kit.js';

const ROLES = ['energy assessor', 'insulation installer', 'heat pump engineer', 'solar panel installer', 'electric vehicle technician', 'smart energy team'];
const LOOKS = [
  { vest: '#F2C744', top: '#2F4E6E', hat: null },
  { vest: '#F2C744', top: '#5A4632' },
  { vest: '#F28C28', top: '#1F3E5A' },
  { vest: '#F2C744', top: '#333B44' },
  { vest: '#7FD3A0', top: '#1E3B2E', hat: null },
  { vest: '#F2C744', top: '#3B2A55' }
];
// Where each worker stands, and where the player stands to talk to them.
const SPOTS = [[-1.3, 5.6], [-5.1, 5.6], [-6.95, -0.3], [-3.4, 5.9], [-8.0, 7.2], [-10.3, 7.9]];
const STAND = [[-1.3, 7.4], [-5.1, 7.6], [-6.9, 1.6], [-3.4, 7.6], [-8.0, 9.4], [-10.3, 9.6]];
const R = 0.3, SPEED = 4.2, TURN = 2.6, TALK = 2.8;

export function makeScene(box, overlay, opts) {
  const world = createWorld(box, overlay, Object.assign({}, opts, {
    keysHelp: ' Use the arrow keys or W, A, S and D to walk, and Enter to talk to the worker next to you. The numbered buttons take you straight to each worker.'
  }));
  const { scene, camera, controls } = world;
  buildStreet(world);
  const up = buildUpgrades(world);
  world.views = [];

  let n = 0;

  // ---------- What the character cannot walk through ----------
  const solids = [];
  const box2 = (x0, x1, z0, z1) => solids.push({ x0, x1, z0, z1 });
  PAIRS.forEach((px) => {
    box2(px - 6.05, px + 6.05, -3.55, 3.55);
    [-1, 1].forEach((side) => { const bx = px + side * 3.9; box2(bx - 1.3, bx + 1.3, 3.5, 4.55); });
  });
  // Garden walls (with gates) and hedges, as the street builds them.
  PAIRS.forEach((px, pair) => [-1, 1].forEach((side, i) => {
    const k = pair * 2 + i, cx = px + side * 3, gate = cx - side * 1.7;
    if (k % 3 === 1) box2(cx + side * 0.2 - 2.8, cx + side * 0.2 + 2.8, 6.3, 6.9);
    else { box2(cx - 2.9, gate - 0.7, 6.55, 6.85); box2(gate + 0.7, cx + 2.9, 6.55, 6.85); }
  }));
  [[-34, 5], [-29, 21], [-10, 21], [9, 21], [27, 21], [36, 4], [-42, 20], [44, 22]].forEach(([x, z]) => box2(x - 0.5, x + 0.5, z - 0.5, z + 0.5));
  [-28, -4, 20].forEach((x) => box2(x - 0.2, x + 0.2, 8.5, 8.9));
  [8, 24, -8].forEach((x) => box2(x - 0.9, x + 0.9, 2.1, 6.3));       // cars on the drives
  box2(-13.3, -10.7, 6.95, 8.25);                                     // the street battery
  box2(-6.7, -6.2, -1.8, -0.6);                                       // the heat pump
  const blocked = (x, z) => x < -46 || x > 46 || z < -8 || z > 18.6 || solids.some((s) => x > s.x0 - R && x < s.x1 + R && z > s.z0 - R && z < s.z1 + R);

  // ---------- The workers ----------
  const workers = SPOTS.map(([x, z], i) => {
    const w = person(LOOKS[i]);
    w.position.set(x, 0, z);
    const [sx, sz] = STAND[i];
    w.rotation.y = Math.atan2(sx - x, sz - z);
    scene.add(w);
    box2(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
    return { w };
  });
  // The numbered buttons float over the workers' heads.
  world.anchors = SPOTS.map(([x, z]) => ({ at: new THREE.Vector3(x, 2.75, z) }));

  // ---------- The player ----------
  const me = person({ vest: '#D71A20', top: '#032A3B', legs: '#1F2A36', hat: null, skin: '#B07A52' });
  mk(B(0.42, 0.5, 0.2), M.col('#2F6F8F'), 0, 1.3, -0.24, me);         // a school bag
  me.position.set(4, 0, 7.6);
  let heading = -Math.PI / 2;                                         // facing along -x, towards Number 12
  me.rotation.y = heading;
  scene.add(me);
  const ring = mk(new THREE.RingGeometry(0.42, 0.55, 24), new THREE.MeshBasicMaterial({ color: '#D71A20' }), 0, 0.17, 0, me, false);
  ring.rotation.x = -Math.PI / 2;

  // The camera follows behind the player. Dragging still turns it, and + and - change how far back it sits.
  let back = 8.5, high = 5.2;
  const want = new THREE.Vector3(), aim = new THREE.Vector3();
  function followPoint(out) {
    out.set(me.position.x - Math.sin(heading) * back, high, me.position.z - Math.cos(heading) * back);
    return out;
  }
  function follow(dt) {
    followPoint(want);
    aim.set(me.position.x, 1.4, me.position.z);
    const k = dt ? 1 - Math.exp(-dt * 4) : 1;
    camera.position.lerp(want, k);
    controls.target.lerp(aim, k);
    controls.update();
  }

  // ---------- Moving ----------
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  let moving = null, phase = 0, near = -1;
  function step(dt) {
    let fwd = 0, turn = 0;
    if (keys.has('ArrowUp') || keys.has('w')) fwd += 1;
    if (keys.has('ArrowDown') || keys.has('s')) fwd -= 1;
    if (keys.has('ArrowLeft') || keys.has('a')) turn += 1;
    if (keys.has('ArrowRight') || keys.has('d')) turn -= 1;
    fwd += -stick.y; turn += -stick.x;
    fwd = Math.max(-1, Math.min(1, fwd)); turn = Math.max(-1, Math.min(1, turn));
    heading += turn * TURN * dt;
    const sx = Math.sin(heading) * fwd * SPEED * dt, sz = Math.cos(heading) * fwd * SPEED * dt;
    const p = me.position;
    if (!blocked(p.x + sx, p.z)) p.x += sx;
    if (!blocked(p.x, p.z + sz)) p.z += sz;
    me.rotation.y = heading;
    phase += Math.abs(fwd) * dt * 9;
    me.userData.walk(phase, Math.abs(fwd) > 0.05 ? 1 : 0);
    follow(dt);
    checkNear();
    return fwd !== 0 || turn !== 0;
  }
  function go() {
    if (moving) return;
    moving = world.animate((dt) => {
      if (step(dt)) return true;
      me.userData.walk(0, 0);
      moving = null;
      return false;
    });
  }

  // ---------- Talking ----------
  const prompt = document.createElement('div');
  prompt.className = 'es-talk';
  prompt.hidden = true;
  const say = document.createElement('span');
  const talkBtn = document.createElement('button');
  talkBtn.type = 'button';
  talkBtn.className = 'btn';
  talkBtn.textContent = 'Talk';
  prompt.append(say, talkBtn);
  box.appendChild(prompt);
  const live = document.createElement('p');
  live.className = 'vh';
  live.setAttribute('aria-live', 'polite');
  box.appendChild(live);
  function checkNear() {
    let best = -1, bd = TALK;
    workers.forEach(({ w }, i) => { const d = Math.hypot(w.position.x - me.position.x, w.position.z - me.position.z); if (d < bd) { bd = d; best = i; } });
    if (best === near) return;
    near = best;
    prompt.hidden = near < 0;
    if (near >= 0) {
      say.textContent = `You are next to the ${ROLES[near]}.`;
      talkBtn.setAttribute('aria-label', `Talk to the ${ROLES[near]} about upgrade ${near + 1}`);
      live.textContent = `You are next to the ${ROLES[near]}. Press Enter to talk.`;
    }
  }
  const talk = () => { if (near >= 0) opts.onSelect(near); };
  talkBtn.addEventListener('click', talk);

  // ---------- Keys ----------
  const MOVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'];
  world.keyHandler = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (MOVE_KEYS.includes(k)) { e.preventDefault(); keys.add(k); go(); return; }
    if ((k === 'Enter' || k === 'e' || k === ' ') && near >= 0) { e.preventDefault(); talk(); return; }
    if (k === '+' || k === '=' || k === '-') { e.preventDefault(); back = Math.max(4, Math.min(20, back * (k === '-' ? 1.15 : 0.87))); high = 2.2 + back * 0.35; follow(0); world.draw(); }
  };
  world.canvas.addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  world.canvas.addEventListener('blur', () => keys.clear());

  // ---------- The joystick, for touch screens ----------
  const pad = document.createElement('div');
  pad.className = 'es-stick';
  pad.setAttribute('aria-hidden', 'true');
  const knob = document.createElement('i');
  pad.appendChild(knob);
  box.appendChild(pad);
  box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') pad.classList.add('is-on'); });
  let padId = null;
  const padMove = (e) => {
    const r = pad.getBoundingClientRect(), half = r.width / 2;
    let x = (e.clientX - r.left - half) / half, y = (e.clientY - r.top - half) / half;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = y;
    knob.style.transform = `translate(${x * half * 0.55}px, ${y * half * 0.55}px)`;
    go();
  };
  pad.addEventListener('pointerdown', (e) => { padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (err) { /* not a real pointer */ } padMove(e); e.preventDefault(); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) padMove(e); });
  const padEnd = (e) => { if (e.pointerId !== padId) return; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  pad.addEventListener('pointerup', padEnd);
  pad.addEventListener('pointercancel', padEnd);

  // ---------- The mission line and the map ----------
  const mission = document.createElement('p');
  mission.className = 'es-mission';
  mission.setAttribute('aria-hidden', 'true');
  box.appendChild(mission);
  const map = document.createElement('canvas');
  map.className = 'es-map';
  map.width = 280; map.height = 150;
  map.setAttribute('aria-hidden', 'true');
  box.appendChild(map);
  let mapOn = true;
  const mx = (x) => (x + 30) / 60 * 280, mz = (z) => (z + 7) / 32 * 150;
  function drawMap() {
    map.hidden = !mapOn;
    if (!mapOn) return;
    const g = map.getContext('2d');
    g.fillStyle = '#7FA66A'; g.fillRect(0, 0, 280, 150);
    g.fillStyle = '#5E6870'; g.fillRect(0, mz(8.5), 280, mz(16.5) - mz(8.5));
    g.fillStyle = '#CFC6B4'; g.fillRect(0, mz(6.3), 280, mz(8.9) - mz(6.3));
    PAIRS.forEach((px) => [-1, 1].forEach((side) => {
      g.fillStyle = px + side * 3 === H12 ? '#D71A20' : '#8E4A36';
      g.fillRect(mx(px + side * 3 - 2.9), mz(-3.5), mx(5.8) - mx(0), mz(3.5) - mz(-3.5));
    }));
    workers.forEach(({ w }, i) => {
      g.beginPath(); g.arc(mx(w.position.x), mz(w.position.z), i === n ? 6 : 4.5, 0, Math.PI * 2);
      g.fillStyle = i < n ? '#1F7A4A' : i === n ? '#F2C744' : '#FFFFFF'; g.fill();
      g.lineWidth = 1.5; g.strokeStyle = '#032A3B'; g.stroke();
    });
    const px = mx(me.position.x), pz = mz(me.position.z);
    g.save(); g.translate(px, pz); g.rotate(-heading);
    g.beginPath(); g.moveTo(0, 8); g.lineTo(5.5, -5); g.lineTo(-5.5, -5); g.closePath();
    g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#D71A20'; g.stroke();
    g.restore();
  }
  world.afterRender.push(drawMap);
  function paintMission() {
    mission.textContent = n < 6 ? `Next: find the ${ROLES[n]} (number ${n + 1})` : 'All six upgrades done. Explore the street!';
  }

  // ---------- Jumping to a worker, and the view of the whole street ----------
  world.focus = (i, now) => {
    if (i >= 0) {
      const [sx, sz] = STAND[i], [wx, wz] = SPOTS[i];
      me.position.set(sx, 0, sz);
      heading = Math.atan2(wx - sx, wz - sz);
      me.rotation.y = heading;
      me.userData.walk(0, 0);
      checkNear();
    }
    followPoint(want);
    world.moveTo(want.clone(), new THREE.Vector3(me.position.x, 1.4, me.position.z), now);
  };
  world.home = [new THREE.Vector3(), new THREE.Vector3()];

  function paint() { showUpgrades(up, n); paintMission(); }
  paint();
  checkNear();

  return {
    show(count, justAdded) {
      n = count;
      paint();
      if (justAdded >= 0) pop(world, up[UPGRADE_PARTS[justAdded]]);
      world.draw();
    },
    focus: (i) => world.focus(i),
    label: world.label,
    hint: 'Click the street, then walk with the arrow keys or W, A, S and D, or use the joystick on a touch screen. Walk up to a worker and press Enter or Talk. Drag to look around.',
    toggles: [
      { label: 'Map', on: true, set: (on) => { mapOn = on; drawMap(); }, say: (on) => on ? 'Map on.' : 'Map off.' }
    ]
  };
}
