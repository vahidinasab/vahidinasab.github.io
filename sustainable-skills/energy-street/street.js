// Energy Street: the page. Number 12, six upgrades, a running dashboard and an end screen.
// The 3D street (scene.js and three.js) loads only on devices that can show WebGL; everything on it is also in the list.
// Nothing is saved or sent anywhere: no cookies, no storage, no analytics, no visit counter.
import { prepare, allStates, shown, fmt, STEPS } from './model.js';
import { UPGRADES } from './upgrades.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const D = window.SLES.data;
const JOB = Object.fromEntries(D.jobs.map((j) => [j.id, j]));
const SUBJECT = Object.fromEntries(D.subjects.map((s) => [s.id, s]));
const ALL_JOBS = [...new Set(UPGRADES.flatMap((u) => u.jobs))];
const ALL_SUBJECTS = [...new Set(UPGRADES.flatMap((u) => u.topics.map((t) => t[0])))];

let p, S;               // the prepared assumptions, and Number 12 after 0 to 6 upgrades
let done = 0;           // how many upgrades have been added
let sel = 0;            // which upgrade the card shows
let view = 'street';    // 'street' or 'list'
let scene = null;       // the 3D street, once loaded
let added = -1;         // the upgrade that has just been added, so the street can show it arriving
// Prototype designs, picked with ?design=living, cutaway or explore. Without one, the approved street is used.
const DESIGNS = { living: ['./designs/living.js', 'Living street'], cutaway: ['./designs/cutaway.js', 'Cutaway house'], explore: ['./designs/explore.js', 'Explore on foot'] };
const DESIGN = DESIGNS[new URLSearchParams(location.search).get('design') || document.documentElement.dataset.design || ''] || null;

const pct = (a, b) => Math.round((1 - b / a) * 100);
const jobsSoFar = () => new Set(UPGRADES.slice(0, done).flatMap((u) => u.jobs));

// ---------- One upgrade, as a card ----------
function rows(i) {
  const a = shown(S[i]), b = shown(S[i + 1]);
  const row = (label, x, y, unit, money) => {
    const f = (v) => (money ? '£' + fmt(v) : fmt(v)) + (unit ? ' ' + unit : '');
    const same = x === y;
    return `<tr><th scope="row">${label}</th><td>${f(x)}</td><td>${f(y)}${same ? ' <span class="es-same">no change</span>' : ''}</td></tr>`;
  };
  return `<table class="es-diff">
    <caption>What changes for Number 12 in a year</caption>
    <thead><tr><th scope="col"><span class="vh">Measure</span></th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
    <tbody>${row('Energy bought', a.kwh, b.kwh, 'kWh')}${row('Bills and fuel', a.bill, b.bill, '', true)}${row('Carbon', a.co2, b.co2, 'kg CO<sub>2</sub>e')}</tbody>
  </table>`;
}

function subjects(u) {
  const by = {};
  u.topics.forEach(([s, t]) => (by[s] = by[s] || []).push(t));
  return Object.entries(by).map(([s, ts]) => {
    const name = SUBJECT[s].name;
    return `<li><a href="../subjects/${slug(name)}.html">${esc(name)}</a><span>${ts.map(esc).join(', ')}</span></li>`;
  }).join('');
}

function card(i, h) {
  const u = UPGRADES[i], q = u.tryIt(p);
  const status = i < done ? 'done' : i === done ? 'next' : 'locked';
  const chip = { done: 'Added', next: 'Next upgrade', locked: 'Not yet' }[status];
  let act;
  if (status === 'next') act = `<button class="btn" type="button" data-add="${i}">Add this upgrade</button>`;
  else if (status === 'done') act = '<p class="es-ok">Added to Number 12.</p>' +
    (view === 'street' && done < STEPS ? `<button class="btn" type="button" data-go="${done}">Go to upgrade ${done + 1}</button>` : '');
  else act = `<p class="es-lock">Add upgrade ${done + 1}, ${esc(UPGRADES[done].title.toLowerCase())}, first.</p>${view === 'street' ? `<button class="btn btn-ghost" type="button" data-go="${done}">Go to upgrade ${done + 1}</button>` : ''}`;
  const H = 'h' + h, H2 = 'h' + (h + 1);
  return `<p class="es-up-n">Upgrade ${i + 1} of ${STEPS} <span class="es-chip es-chip-${status}">${chip}</span></p>
    <${H} class="es-up-t" id="up-${u.id}-${view}">${esc(u.title)}</${H}>
    <p>${esc(u.what)}</p>
    ${rows(i)}
    <p class="small muted">${esc(u.how)}</p>
    <${H2}>The jobs that do this work</${H2}>
    <ul class="tags">${u.jobs.map((j) => `<li><a class="tag" href="../jobs/${slug(JOB[j].name)}.html">${esc(JOB[j].name)}</a></li>`).join('')}</ul>
    <${H2}>GCSE subjects they use</${H2}>
    <ul class="es-subj">${subjects(u)}</ul>
    <div class="es-try">
      <${H2}>Try it</${H2}>
      <p>${esc(q.q)}</p>
      <details><summary>Show the answer</summary><p><b>${esc(q.a)}</b></p><p class="small">${esc(q.working)}</p></details>
    </div>
    <div class="es-act">${act}</div>`;
}

// ---------- Drawing the page ----------
function dashboard() {
  const a = shown(S[0]), now = shown(S[done]);
  const set = (k, v, money) => {
    $('d-' + k).textContent = (money ? '£' : '') + fmt(now[k]);
    $('w-' + k).textContent = done ? `down ${pct(a[k], now[k])}% from ${money ? '£' : ''}${fmt(a[k])}` : 'at the start';
  };
  set('kwh'); set('bill', 0, true); set('co2');
  $('d-jobs').textContent = jobsSoFar().size;
  $('d-jobs-of').textContent = `of ${ALL_JOBS.length}`;
  $('d-steps').textContent = `${done} of ${STEPS} upgrades added`;
  $('d-bar').style.width = (done / STEPS * 100) + '%';
}

function pins() {
  document.querySelectorAll('[data-pin]').forEach((el) => {
    const i = +el.dataset.pin;
    const status = i < done ? 'done' : i === done ? 'next' : 'locked';
    el.className = 'es-pin is-' + status + (i === sel ? ' is-sel' : '');
    el.setAttribute('aria-label', `Upgrade ${i + 1}: ${UPGRADES[i].title}, ${{ done: 'added', next: 'next', locked: 'not yet' }[status]}`);
    el.setAttribute('aria-pressed', String(i === sel));
  });
}

function draw() {
  dashboard();
  pins();
  if (view === 'street') $('card').innerHTML = card(sel, 3);
  else $('steps').innerHTML = UPGRADES.map((u, i) => `<li class="es-up card" aria-labelledby="up-${u.id}-list">${card(i, 3)}</li>`).join('');
  end();
  if (scene) {
    scene.show(done, added);
    scene.label(streetLabel());
  }
  added = -1;
}

function streetLabel() {
  const added = UPGRADES.slice(0, done).map((u) => u.title.toLowerCase());
  return 'A 3D street of six semi-detached houses. Number 12, with a red door, is outlined in red. Numbered buttons mark its six upgrades. ' +
    (added.length ? 'Added so far: ' + added.join(', ') + '.' : 'It still has a gas boiler and a petrol car.');
}

function end() {
  const box = $('end');
  if (done < STEPS) { box.hidden = true; return; }
  const a = shown(S[0]), z = shown(S[STEPS]);
  $('end-h').textContent = `${STEPS} upgrades, ${ALL_JOBS.length} jobs, ${ALL_SUBJECTS.length} GCSE subjects`;
  $('end-sum').textContent = `Number 12 now buys ${pct(a.kwh, z.kwh)}% less energy, spends £${fmt(a.bill - z.bill)} a year less on bills and fuel, and makes ${pct(a.co2, z.co2)}% less carbon. What is left falls further as the UK's electricity gets cleaner.`;
  $('end-jobs').innerHTML = ALL_JOBS.map((j) => `<li><a class="tag" href="../jobs/${slug(JOB[j].name)}.html">${esc(JOB[j].name)}</a></li>`).join('');
  $('end-subj').innerHTML = ALL_SUBJECTS.map((s) => `<li><a class="tag" href="../subjects/${slug(SUBJECT[s].name)}.html">${esc(SUBJECT[s].name)}</a></li>`).join('');
  box.hidden = false;
}

// ---------- Actions ----------
function select(i, fromPin) {
  sel = i;
  draw();
  if (scene) scene.focus(i);
  if (!fromPin) return;
  // On a phone the card sits under the street: bring it into view.
  if (matchMedia('(max-width: 899px)').matches) $('card').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function add(i) {
  if (i !== done) return;
  done++;
  added = i;
  const s = shown(S[done]);
  $('d-live').textContent = `${UPGRADES[i].title} added. Number 12 now buys ${fmt(s.kwh)} kWh of energy, spends £${fmt(s.bill)} on bills and fuel, and makes ${fmt(s.co2)} kg of carbon a year.`;
  draw();
  if (done === STEPS) {
    const box = $('end');
    box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    box.focus({ preventScroll: true });
    if (scene) scene.focus(-1);
    return;
  }
  // Keep keyboard focus on the card, on its next button.
  const holder = view === 'street' ? $('card') : $('steps').children[i];
  const next = holder && holder.querySelector('[data-go], [data-add]');
  if (next) next.focus();
}

function reset() {
  done = 0;
  sel = 0;
  $('d-live').textContent = 'Number 12 is back to the start: gas heating and a petrol car.';
  draw();
  if (scene) scene.focus(-1);
  $('main-h').scrollIntoView({ block: 'start' });
}

function setView(v) {
  view = v;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  $('left').hidden = $('card').hidden = v !== 'street';
  $('list').hidden = v !== 'list';
  $('app').classList.toggle('is-list', v === 'list');
  $('whole').hidden = v !== 'street';
  $('extras').hidden = v !== 'street' || !(scene && scene.toggles && scene.toggles.length);
  draw();
}

// ---------- Start ----------
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

async function start() {
  const res = await fetch('assumptions.json');
  p = prepare(await res.json());
  S = allStates(p);

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-add], [data-go], [data-pin], [data-view], [data-reset], #whole');
    if (!t) return;
    if (t.dataset.add) add(+t.dataset.add);
    else if (t.dataset.go) select(+t.dataset.go, true);
    else if (t.dataset.pin) select(+t.dataset.pin, true);
    else if (t.dataset.view) setView(t.dataset.view);
    else if ('reset' in t.dataset) reset();
    else if (t.id === 'whole' && scene) scene.focus(-1);
  });
  // A pin that is round the back or off the edge can still be reached with the Tab key: turn to it.
  $('overlay').addEventListener('focusin', (e) => {
    const t = e.target.closest('[data-pin]');
    if (t && scene && (t.classList.contains('is-off') || t.classList.contains('is-behind'))) scene.focus(+t.dataset.pin);
  });

  $('app').hidden = false;
  $('loading').hidden = true;

  if (hasWebGL()) {
    try {
      const { makeScene } = await import(DESIGN ? DESIGN[0] : './scene.js');
      scene = makeScene($('scene'), $('overlay'), { label: streetLabel(), onSelect: (i) => select(i, false) });
      if (DESIGN) $('eyebrow').textContent = 'Prototype: ' + DESIGN[1];
      if (scene.hint) $('hint').textContent = scene.hint;
      if (scene.toggles && scene.toggles.length) {
        const box = $('extras');
        box.innerHTML = scene.toggles.map((t, k) => `<button type="button" class="btn btn-ghost" data-toggle="${k}" aria-pressed="${!!t.on}">${esc(t.label)}</button>`).join('');
        box.hidden = false;
        box.addEventListener('click', (e) => {
          const b = e.target.closest('[data-toggle]');
          if (!b) return;
          const t = scene.toggles[+b.dataset.toggle], on = b.getAttribute('aria-pressed') !== 'true';
          b.setAttribute('aria-pressed', String(on));
          t.set(on);
          if (t.say) $('d-live').textContent = t.say(on);
        });
      }
    } catch (e) {
      console.error(e);
      scene = null;
    }
  }
  if (!scene) {
    $('switch').hidden = true;
    $('scene-msg').hidden = false;
    $('scene-msg').textContent = 'This device or browser cannot show the 3D street, so here is everything on it as a list.';
    setView('list');
    return;
  }
  setView('street');
}

start().catch(() => {
  $('loading').textContent = 'Energy Street could not load. Please refresh the page to try again.';
});
