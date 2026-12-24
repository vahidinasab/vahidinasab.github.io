// Tests for the options evening kit (_build/build-options.mjs). They run in Node with no browser:
//   node --test _build/options.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { facts, kitFiles, OPTIONS_YEAR } from './build-options.mjs';
import { load } from './load-tool.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = facts();
const files = kitFiles(F);

test('the three kit pages on disk are what the build script writes now', () => {
  for (const [name, text] of Object.entries(files)) {
    assert.equal(fs.readFileSync(path.join(ROOT, name), 'utf8'), text, `${name} is out of date: run node _build/build-options.mjs`);
  }
});

test('each optional subject is counted from the topics, and science and maths are left to "everyone takes"', () => {
  const { D } = load();
  const real = new Set(D.jobs.map((j) => j.id));
  assert.deepEqual(F.core, ['Science', 'Maths']);
  for (const s of D.subjects.filter((x) => !x.core)) {
    const jobs = new Set();
    D.topics.forEach((t) => { if (t.s === s.id) t.jobs.forEach((j) => { if (real.has(j)) jobs.add(j); }); });
    const row = F.options.find((o) => o.id === s.id);
    assert.ok(row, `${s.name} is missing from the kit`);
    assert.equal(row.jobs.length, jobs.size, s.name);
    assert.equal(row.examples.length, Math.min(2, jobs.size), s.name);
    for (const n of row.examples) assert.ok(row.jobs.includes(n), `${n} is not a job that uses ${s.name}`);
    for (const page of ['options-handout.html', 'options-evening.html']) assert.ok(files[page].includes(`${row.jobs.length} of ${D.jobs.length}`), `${page}: ${s.name}`);
  }
  assert.equal(F.options.length, D.subjects.filter((x) => !x.core).length);
  for (let k = 1; k < F.options.length; k++) assert.ok(F.options[k - 1].jobs.length >= F.options[k].jobs.length, 'most used first');
});

test('the kit only says no way in asks for an optional GCSE while that is true in the entry data', () => {
  const { D } = load();
  const asks = Object.values(D.entry).flatMap((e) => e.routes.flatMap((r) => r.items)).join(' | ').toLowerCase();
  const names = ['geography', 'design and technology', 'd&t', 'computer science', 'computing', 'electronics', 'engineering', 'business', 'economics'];
  const none = !names.some((n) => asks.includes(n));
  assert.equal(F.noOptionAsked, none);
  const says = files['options-handout.html'].includes('no way in asks for a particular optional GCSE');
  assert.equal(says, none);
});

test('the dates match the route a Year 9 pupil sees in the options spring', () => {
  const { C } = load({ 'gcse-clean-energy-roadmap-v1': JSON.stringify({ y: 9, interests: ['make'], sci: 'combined', subjects: ['dt'], style: 'hands', s3: true }) });
  const rt = C.routeFor('electrician', new Date(OPTIONS_YEAR, 1, 1));
  const stop = (id) => rt.stops.find((s) => s.id === id);
  assert.equal(stop('options').when, 'Spring ' + OPTIONS_YEAR);
  assert.equal(stop('start').when, 'September ' + F.exam);
  assert.ok(files['options-handout.html'].includes(`spring ${OPTIONS_YEAR} takes GCSEs in summer ${F.exam}`));
});

test('apprentice pay and the counts come from the data', () => {
  const { D } = load();
  const w = D.route.wage;
  assert.equal(F.wage.now, '£' + w.rate.toFixed(2));
  assert.equal(F.wage.next, '£' + w.next.toFixed(2));
  for (const page of ['options-handout.html', 'options-evening.html']) {
    assert.ok(files[page].includes(`${F.wage.now} an hour (${F.wage.next} from ${w.nextFrom})`), page);
  }
  assert.ok(files['options-handout.html'].includes(`${D.subjects.length} GCSE subjects to ${D.jobs.length} clean energy jobs`));
  assert.ok(files['options-slide.html'].includes(`${D.jobs.length} clean energy jobs`));
  assert.ok(files['options-slide.html'].includes(`${D.subjects.length} GCSE subjects`));
});

test('the kit pages load nothing from another site, and follow the house style', () => {
  for (const [name, text] of Object.entries(files)) {
    const loads = [...text.matchAll(/<(?:script|img|link|source|iframe)\b[^>]*?\s(?:src|href)="([^"]+)"/g)].map((m) => m[1])
      .filter((u) => !/^<link rel="canonical"/.test(u));
    for (const u of loads) {
      if (/^https?:/.test(u)) assert.ok(text.includes(`<link rel="canonical" href="${u}"`), `${name} loads ${u}`);
      else if (!u.startsWith('data:')) assert.ok(fs.existsSync(path.join(ROOT, u.split('#')[0])), `${name}: ${u} does not exist`);
    }
    for (const m of text.matchAll(/<a\b[^>]*?href="([^"#][^"]*)"/g)) {
      if (!/^https?:/.test(m[1])) assert.ok(fs.existsSync(path.join(ROOT, m[1].split('#')[0])), `${name}: link to ${m[1]} does not exist`);
    }
    assert.ok(!text.includes(String.fromCharCode(8212)), `${name} has a long dash`);
    assert.ok(!/\b(leverage|seamless|transformative|scalable|delve)\b/i.test(text), `${name} has a word the house style avoids`);
    assert.ok(/<html lang="en-GB">/.test(text), name);
  }
  assert.equal(F.questions.length, 5);
  assert.ok(F.news.length < 620, 'the newsletter words stay short');
});
