// Tests for pathway sign-off: the record in data/pathways.js, the note above each pathway (js/core.js) and the
// review sheet (pathway-review.html). They run in Node with no browser:  node --test _build/signoff.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from './load-tool.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const AREAS = ['gm', 'eng', 'sco', 'wal', 'ni'];
const KEY = 'gcse-clean-energy-roadmap-v1', AREA = 'gcse-clean-energy-roadmap-area';
const answers = JSON.stringify({ y: 10, interests: ['make', 'tech'], sci: 'combined', subjects: ['dt', 'computing'], style: 'hands', s3: true });

test('every record names a real job and area, a month that has happened, and a role, never a person', () => {
  const { D } = load();
  const now = new Date(), month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  for (const [id, areas] of Object.entries(D.pathwaySignoff)) {
    assert.ok(D.pathways[id], `${id} is not a job with a pathway`);
    for (const [a, c] of Object.entries(areas)) {
      assert.ok(AREAS.includes(a), `${id}: ${a} is not an area`);
      assert.ok(D.pathways[id].entries.some((e) => e.areas.includes(a)), `${id}: there are no links for ${a} to check`);
      assert.match(c.date, /^20\d\d-(0[1-9]|1[0-2])$/, `${id}/${a}: the date is a year and a month`);
      assert.ok(c.date <= month, `${id}/${a}: the check is dated in the future`);
      for (const k of Object.keys(c)) assert.ok(['date', 'by', 'org'].includes(k), `${id}/${a}: ${k} is not a field. No names of people.`);
      if (c.by) assert.match(c.by, /^(a|an|the) [a-z]/, `${id}/${a}: "by" is a role, such as "a careers adviser"`);
    }
  }
});

test('an unchecked pathway carries the test note, in every area and with no area', () => {
  const { C, D } = load();
  D.pathwaySignoff = {};
  for (const j of D.jobs) for (const a of [null, ...AREAS]) {
    assert.equal(C.pathwayCheck(j.id, a), null);
    assert.equal(C.pathwayNote(j.id, a).test, D.pathwayTest, `${j.id}/${a}`);
  }
});

test('a check takes the test note off that job in that area only', () => {
  const { C, D } = load();
  D.pathwaySignoff = { electrician: { gm: { date: '2027-01' } }, solar: { gm: { date: '2027-02', by: 'a careers leader', org: 'Example Careers Service' } } };
  assert.deepEqual({ ...C.pathwayNote('electrician', 'gm') }, { ok: 'Checked by a careers adviser in January 2027.' });
  assert.deepEqual({ ...C.pathwayNote('solar', 'gm') }, { ok: 'Checked by a careers leader at Example Careers Service in February 2027.' });
  assert.ok(C.pathwayNote('electrician', 'sco').test, 'Scotland is still a test version');
  assert.ok(C.pathwayNote('electrician', null).test, 'with no area chosen it is still a test version');
  assert.ok(C.pathwayNote('heatpump', 'gm').test, 'another job is still a test version');
});

test('with no area chosen, a pathway is checked only when every area is, and shows the oldest check', () => {
  const { C, D } = load();
  D.pathwaySignoff = { electrician: { gm: { date: '2027-03' }, eng: { date: '2027-01' }, sco: { date: '2027-02' }, wal: { date: '2027-02' } } };
  assert.ok(C.pathwayNote('electrician', null).test);
  D.pathwaySignoff.electrician.ni = { date: '2027-04' };
  assert.equal(C.pathwayNote('electrician', null).ok, 'Checked by a careers adviser in January 2027.');
});

test('the route follows the same record', () => {
  const { C, D } = load({ [KEY]: answers, [AREA]: 'gm' });
  D.pathwaySignoff = {};
  assert.equal(C.routeFor('electrician').test, true);
  assert.equal(C.routeFor('electrician').checked, null);
  D.pathwaySignoff = { electrician: { gm: { date: '2027-01' } } };
  assert.equal(C.routeFor('electrician').test, false);
  assert.equal(C.routeFor('electrician').checked.date, '2027-01');
  assert.equal(C.routeFor('solar').test, true);
});

test('the review sheet loads only the data, is kept out of search and the sitemap, and counts no visit', () => {
  const page = fs.readFileSync(path.join(ROOT, 'pathway-review.html'), 'utf8');
  const code = fs.readFileSync(path.join(ROOT, 'js/review.js'), 'utf8');
  const scripts = [...page.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ['data/guide.js', 'data/subjects.js', 'data/jobs.js', 'data/entry.js', 'data/pathways.js', 'js/review.js']);
  assert.ok(page.includes('<meta name="robots" content="noindex">'));
  assert.ok(!fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').includes('pathway-review'));
  for (const text of [page, code]) {
    assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage\.setItem|sessionStorage|document\.cookie|workers\.dev/.test(text.replace(/<script>try\{var t=localStorage[^<]+<\/script>/, '')), 'the sheet sends and stores nothing');
    assert.ok(!text.includes(String.fromCharCode(8212)), 'no long dash');
  }
  assert.ok(!/id="name"|your name/i.test(page), 'the sheet asks for a role, not a name');
});
