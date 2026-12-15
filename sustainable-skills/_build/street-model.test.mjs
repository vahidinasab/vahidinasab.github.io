// Tests for Energy Street's numbers. No browser needed:  node --test sustainable-skills/_build/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as M from '../energy-street/model.js';
import { UPGRADES } from '../energy-street/upgrades.js';

const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const A = JSON.parse(readFileSync(here('../energy-street/assumptions.json'), 'utf8'));
const p = M.prepare(A);
const S = M.allStates(p);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} is not within ${tol} of ${b}`);

// The site's own jobs and subjects, loaded the way the browser loads them.
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['../data/subjects.js', '../data/jobs.js']) vm.runInContext(readFileSync(here(f), 'utf8'), ctx);
const D = ctx.window.SLES.data;

test('every assumption has a value, a unit, a kind and a source', () => {
  const groups = new Set(A.groups.map((g) => g.id));
  for (const [k, v] of Object.entries(A.values)) {
    assert.equal(typeof v.value, 'number', k);
    assert.ok(v.label && v.unit && v.source && v.accessed, k);
    assert.ok(['official', 'worked', 'illustrative'].includes(v.kind), k);
    assert.ok(groups.has(v.group), k);
    if (v.kind !== 'illustrative') assert.match(v.url, /^https:\/\//, k);
    if (v.published) assert.match(v.published, /^\d{4}-\d{2}-\d{2}$/, k);
  }
});

test('the worked values come out as the sources say', () => {
  near(p.elecCo2Total, 0.14395, 1e-9, 'carbon per kWh bought');
  near(p.evKwhPerMile, 0.330, 0.001, 'electric car kWh per mile');
  near(p.petrolLitresPerMile * 1, 0.1253, 0.0001, 'petrol litres per mile');
  near(p.loftSavingKwh + p.cavitySavingKwh, 6000, 0.5, 'insulation saving');
  near(p.solarMadeKwh, 3987.36, 0.01, 'solar made');
  near(p.solarUsedKwh / p.solarMadeKwh, 0.254, 0.001, 'share of solar used at home');
  for (const w of M.WORKED) assert.ok(Number.isFinite(p[w.key]), w.key);
});

test('the start: Number 12 with gas heating and a petrol car', () => {
  const s = S[0];
  assert.equal(s.gasKwh, 14000);
  assert.equal(s.elecBoughtKwh, 2500);
  near(s.bill.gas, (14000 * 10.96 + 365 * 29.65) / 100, 0.001, 'gas bill');
  near(s.bill.elec, (2500 * 32.69 + 365 * 54.77) / 100, 0.001, 'electricity bill');
  near(s.co2.petrol, 6200 * 0.25993, 0.001, 'petrol car carbon matches the DESNZ car factor');
  assert.deepEqual(M.shown(s), { kwh: 23800, bill: 3850, co2: 4520 });
});

test('each step changes only what it should', () => {
  assert.deepEqual(S[1], Object.assign({}, S[0], { n: 1 }), 'the assessment changes no numbers');
  near(S[2].gasKwh, 8000, 0.5, 'gas after insulation');
  assert.equal(S[3].gasKwh, 0);
  assert.equal(S[3].bill.gas, 0, 'no gas standing charge once the gas is capped off');
  near(S[3].heatPumpKwh, 8000 / 3, 0.5, 'heat pump electricity');
  near(S[4].elecBoughtKwh, S[3].elecBoughtKwh - p.solarUsedKwh, 1e-6, 'solar used at home');
  assert.equal(S[5].petrolLitres, 0);
  near(S[5].carElecKwh, 6200 * p.evKwhPerMile, 1e-6, 'electric car');
  assert.ok(S[6].batteryOutKwh > 0 && S[6].batteryInKwh <= S[5].exportKwh, 'the battery only stores spare solar');
  near(S[6].batteryOutKwh, 5 * 150 * 0.85, 1e-6, 'battery out');
});

test('energy bought, the bill and carbon never go up, and fall by the end', () => {
  for (let n = 1; n < S.length; n++) {
    assert.ok(S[n].kwh <= S[n - 1].kwh + 1e-9, `energy at step ${n}`);
    assert.ok(S[n].bill.total <= S[n - 1].bill.total + 1e-9, `bill at step ${n}`);
    assert.ok(S[n].co2.total <= S[n - 1].co2.total + 1e-9, `carbon at step ${n}`);
  }
  const cut = 1 - S[6].co2.total / S[0].co2.total;
  assert.ok(cut > 0.8 && cut < 0.9, `carbon cut ${cut}`);
  assert.deepEqual(M.shown(S[6]), { kwh: 5400, bill: 1700, co2: 780 });
});

test('the display rounds to 100 kWh, £10 and 10 kg', () => {
  for (const s of S) {
    const d = M.shown(s);
    assert.equal(d.kwh % 100, 0);
    assert.equal(d.bill % 10, 0);
    assert.equal(d.co2 % 10, 0);
  }
  assert.equal(M.fmt(14000), '14,000');
  assert.equal(M.fmt(0.33, 2), '0.33');
});

test('the six upgrades use real jobs and real GCSE topics', () => {
  assert.equal(UPGRADES.length, M.STEPS);
  assert.deepEqual(UPGRADES.map((u) => u.id), ['assess', 'insulate', 'heatpump', 'solar', 'ev', 'smart']);
  const jobs = new Set(D.jobs.map((j) => j.id));
  const topics = new Set(D.topics.map((t) => t.s + '|' + t.t));
  for (const u of UPGRADES) {
    assert.ok(u.jobs.length, u.id);
    for (const j of u.jobs) assert.ok(jobs.has(j), `${u.id}: no job ${j}`);
    for (const [s, t] of u.topics) assert.ok(topics.has(s + '|' + t), `${u.id}: no topic ${s} ${t}`);
  }
  assert.deepEqual(UPGRADES[0].jobs, ['assessor']);
  assert.deepEqual(UPGRADES[2].jobs, ['heatpump', 'plumber', 'electrician']);
  assert.deepEqual(UPGRADES[5].jobs, ['smartmeter', 'data', 'grid']);
});

test('the try it answers are right', () => {
  const q = UPGRADES.map((u) => u.tryIt(p));
  assert.equal(q[0].a, '85%');
  assert.equal(q[1].a, '43%');
  assert.equal(q[2].a, 'about 2,670 kWh');
  assert.equal(q[3].a, '3,987 kWh');
  assert.equal(q[4].a, '2,046 kWh, about £669');
  assert.equal(q[5].a, '4.25 kWh a day, 637.5 kWh a year');
  for (const x of q) assert.ok(x.q && x.a && x.working);
});

test('the words follow the house style', () => {
  const text = JSON.stringify(A) + JSON.stringify(UPGRADES.map((u) => [u.title, u.what, u.how, u.tryIt(p)]));
  assert.doesNotMatch(text, /\u2014/, 'no em dashes');
  for (const u of UPGRADES) assert.equal(u.what.split(/(?<=[.!?])\s+/).length, 2, `${u.id}: two sentences`);
});

test('the training pack matches the model (run node _build/build-training.mjs after a change)', async () => {
  const { trainingFiles } = await import('./build-training.mjs');
  const files = trainingFiles();
  assert.deepEqual(Object.keys(files).sort(), ['answers.md', 'case-study.md', 'slides-outline.md', 'teacher-guide.md', 'worksheet.md']);
  for (const [name, text] of Object.entries(files)) {
    assert.equal(readFileSync(here('../energy-street/training/' + name), 'utf8'), text, name + ' is out of date');
    assert.doesNotMatch(text, /\u2014/, name + ': no em dashes');
  }
  const { trainingPage } = await import('./build-training.mjs');
  const page = trainingPage(files);
  assert.equal(readFileSync(here('../energy-street/training/index.html'), 'utf8'), page, 'training/index.html is out of date');
  assert.doesNotMatch(page, /\u2014/, 'training page: no em dashes');
  assert.doesNotMatch(page.replace(/<!--[\s\S]*?-->/g, ''), /\*\*|\]\(|\.md"|_{3}|^#/m, 'training page: no Markdown left over');
  for (const id of ['teacher-guide', 'worksheet', 'answers', 'case-study', 'slides-outline']) assert.match(page, new RegExp(`<h2 id="${id}">`), id + ' section');
  const { trainingSlides } = await import('./build-training.mjs');
  const deck = trainingSlides(files);
  assert.equal(readFileSync(here('../energy-street/training/slides.html'), 'utf8'), deck, 'training/slides.html is out of date');
  assert.equal((deck.match(/<section class="slide/g) || []).length, 10, 'ten training slides');
  assert.equal((deck.match(/<aside class="say"/g) || []).length, 10, 'speaker notes on every slide');
  assert.doesNotMatch(deck, /\u2014/, 'training slides: no em dashes');
  assert.match(page, /href="slides.html"/, 'the pack links the slides');
  assert.match(files['answers.md'], /about 74%/);
  assert.match(files['answers.md'], /Upgrade 5, electric car and a two-way charger, cut 1,320 kg/);
  assert.match(files['slides-outline.md'], /860,000/);
  assert.equal((files['slides-outline.md'].match(/^## Slide \d+\./gm) || []).length, 10);
  assert.match(files['teacher-guide.md'], /Benchmark 4/);
});
