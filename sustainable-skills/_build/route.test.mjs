// Tests for "Your route" (js/core.js): the stops from a pupil's year to a job, and the short plan.
// They run in Node with no browser:  node --test _build/route.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load-tool.mjs';

const answers = y => JSON.stringify({ y, interests: ['make', 'tech'], sci: 'combined', subjects: ['dt', 'computing'], style: 'hands', s3: true });
const KEY = 'gcse-clean-energy-roadmap-v1', AREA = 'gcse-clean-energy-roadmap-area';
const DEC_2026 = new Date(2026, 11, 24);

test('every way in of every job starts at 16 or at 18', () => {
  const { C, D } = load();
  for (const j of D.jobs) for (const r of j.routes) assert.ok([16, 18].includes(C.routeAge(r)), `${j.id}: ${r.k}: ${r.v}`);
});

test('level 2 and 3 apprenticeships, T Levels, college and A levels start at 16; the rest at 18', () => {
  const { C } = load();
  const age = (k, v) => C.routeAge({ k, v });
  assert.equal(age('Apprenticeship', 'Domestic Electrician (level 3)'), 16);
  assert.equal(age('Apprenticeship', 'Dual Fuel Smart Meter Installer (level 2)'), 16);
  assert.equal(age('Apprenticeship', 'Electrical Power Networks Engineer (level 4)'), 18);
  assert.equal(age('Apprenticeship', 'Data Engineer (level 5)'), 18);
  assert.equal(age('T Level', 'Building Services Engineering for Construction'), 16);
  assert.equal(age('College', 'Engineering or electrical engineering courses'), 16);
  assert.equal(age('Entry', 'Usually 2 or 3 A levels, including maths and a science'), 16);
  assert.equal(age('Degree apprenticeship', 'Data Scientist (level 6)'), 18);
  assert.equal(age('Degree', 'Energy engineering'), 18);
  assert.equal(age('Qualification', 'Level 3 Certificate in Domestic Energy Assessment'), 18);
});

test('a Year 10 pupil in December 2026 gets the right dates', () => {
  const { C } = load({ [KEY]: answers(10), [AREA]: 'gm' });
  const rt = C.routeFor('electrician', DEC_2026), when = Object.fromEntries(rt.stops.map(s => [s.id, s.when]));
  assert.deepEqual(Array.from(rt.stops, s => s.id), ['now', 'apply', 'start', 'up', 'job']);
  assert.equal(when.apply, 'Autumn 2027 to spring 2028');
  assert.equal(when.start, 'September 2028');
  assert.equal(when.up, 'From 2030');
});

test('Years 7 to 9 also get an options stop, and Year 11 is told that applying is now', () => {
  for (const [y, spring] of [[7, 'Spring 2029'], [8, 'Spring 2028'], [9, 'Spring 2027']]) {
    const { C } = load({ [KEY]: answers(y) });
    const rt = C.routeFor('solar', DEC_2026), opt = rt.stops.find(s => s.id === 'options');
    assert.ok(opt, 'Year ' + y); assert.equal(opt.when, spring);
  }
  const { C } = load({ [KEY]: answers(11) });
  const ap = C.routeFor('solar', DEC_2026).stops.find(s => s.id === 'apply');
  assert.equal(ap.when, 'Autumn 2026 to spring 2027'); assert.match(ap.lead, /^This is happening now/);
});

test('the dates agree with the timeline screen', () => {
  const { C } = load({ [KEY]: answers(9) });
  const t = C.timelineItems(), rt = C.routeFor('heatpump'), when = Object.fromEntries(rt.stops.map(s => [s.id, s.when]));
  assert.ok(t.some(i => i.date === when.apply && /Apply/.test(i.title)));
  assert.ok(t.some(i => i.date === when.start));
  assert.ok(t.some(i => i.date === when.options));
});

test('every job has a full route in every area, with no way in lost or shown twice', () => {
  for (const area of ['', 'gm', 'eng', 'sco', 'wal', 'ni']) {
    const { C, D } = load({ [KEY]: answers(10), ...(area ? { [AREA]: area } : {}) });
    for (const j of D.jobs) {
      const rt = C.routeFor(j.id, DEC_2026), start = rt.stops.find(s => s.id === 'start'), up = rt.stops.find(s => s.id === 'up');
      assert.equal(start.routes.length + up.routes.length, j.routes.length, j.id);
      assert.ok(start.lead && up.lead, j.id);
      assert.equal(rt.stops.at(-1).pay, j.pay);
      if (area) {
        assert.ok(rt.vacancy, `${j.id} in ${area}: a link to apprenticeship vacancies`);
        assert.ok(rt.hasLocal);
        // Each local link is shown at one stop only, and the vacancy search is kept apart.
        const shown = rt.stops.flatMap(s => s.links), all = D.pathways[j.id].entries.filter(e => e.areas.includes(area));
        assert.equal(shown.length, all.length - 1, `${j.id} in ${area}`);
        assert.equal(new Set(shown).size, shown.length);
      } else { assert.equal(rt.vacancy, null); assert.equal(rt.stops.flatMap(s => s.links).length, 0); }
      assert.equal(rt.ads.url, area === 'ni' ? D.route.ads.ni.url : D.route.ads.gb.url);
    }
  }
});

test('apprentice pay shows only where a route from 16 is an apprenticeship', () => {
  const { C, D } = load({ [KEY]: answers(10) });
  const wage = id => C.routeFor(id).stops.find(s => s.id === 'start').wage;
  assert.equal(wage('electrician'), D.route.wage);
  assert.equal(wage('renew'), null);      // A levels, then a degree
  assert.equal(wage('assessor'), null);   // no route straight from school
});

test('Scotland and Northern Ireland get no dates and no English year names', () => {
  for (const a of ['sco', 'ni']) for (const y of [7, 9, 10, 11]) {
    const { C } = load({ [KEY]: answers(y), [AREA]: a });
    for (const id of ['electrician', 'data']) {
      const rt = C.routeFor(id, DEC_2026), text = JSON.stringify(rt.stops.map(s => [s.when, s.title, s.lead]));
      assert.equal(rt.dated, false); assert.equal(rt.own, true); assert.equal(rt.exam, null);
      assert.ok(!/20\d\d/.test(JSON.stringify(rt.stops.map(s => [s.when, s.title]))), `${a} Year ${y}: a date is shown`);
      assert.ok(!/Year \d|sixth form|V Levels|This is happening now/.test(text), `${a} Year ${y} ${id}: ${text}`);
      assert.deepEqual(Array.from(rt.stops, s => s.when), y <= 9 ? ['Now', 'Next', 'In your exam year', 'At 16', 'At 18', 'The job'] : ['Now', 'In your exam year', 'At 16', 'At 18', 'The job']);
    }
  }
  for (const a of ['gm', 'eng', 'wal', null]) {
    const { C } = load(a ? { [KEY]: answers(10), [AREA]: a } : { [KEY]: answers(10) });
    const rt = C.routeFor('electrician', DEC_2026);
    assert.equal(rt.dated, true); assert.equal(rt.stops.find(s => s.id === 'start').when, 'September 2028');
  }
});

test('the route to take home has every way in, the exam dates, and nothing that is still a test version', () => {
  const { C, D } = load({ [KEY]: answers(9), [AREA]: 'gm' });
  for (const j of D.jobs) {
    const h = C.routeHome(j.id, DEC_2026), text = JSON.stringify(h);
    for (const r of j.routes) assert.ok(h.stops.some(s => s.ways.some(w => w.k === r.k && w.v === r.v)), `${j.id}: ${r.k}, ${r.v} is missing`);
    for (const e of D.pathways[j.id].entries) assert.ok(!text.includes(e.url), `${j.id}: ${e.url} is a local link`);
    assert.deepEqual(Array.from(h.stops, s => s.id), ['now', 'options', 'courses', 'apply', 'exams', 'start', 'up', 'job']);
    assert.equal(h.stops[4].when, 'May to June 2029');
  }
});

test('the route to take home is for the job picked, else the best fit, and is in the email and the copied text', () => {
  const { C } = load({ [KEY]: answers(10), [AREA]: 'gm' });
  const top = Array.from(C.get().top, r => r.job);
  assert.equal(C.routePick(), top[0].id);
  C.pickRoute(top[2].id); assert.equal(C.routePick(), top[2].id);
  C.pickRoute('no-such-job'); assert.equal(C.routePick(), top[2].id);
  const name = C.routeHome(top[2].id).name;
  for (const t of [C.emailBody(), C.roadmapText()]) { assert.ok(t.includes('My ' + name)); assert.ok(t.includes('Next steps')); assert.ok(/GCSE exams/.test(t)); }
});

test('nothing taken home shows dates for Scotland and Northern Ireland', () => {
  for (const a of ['sco', 'ni']) for (const y of [8, 11]) {
    const { C, D } = load({ [KEY]: answers(y), [AREA]: a });
    for (const s of C.routeHome('electrician', DEC_2026).stops) assert.ok(!/20\d\d/.test(s.when + s.what), `${a} Year ${y}: ${s.when}`);
    for (const t of [C.emailBody(), C.roadmapText()]) assert.ok(!/(Spring|Autumn|September|June|From) 20\d\d: /.test(t), `${a} Year ${y}`);
  }
});

test('the timeline shows no dates or year names for Scotland and Northern Ireland, and still does elsewhere', () => {
  for (const y of [7, 8, 9, 10, 11]) {
    for (const a of ['sco', 'ni']) {
      const { C } = load({ [KEY]: answers(y), [AREA]: a }), items = C.timelineItems(DEC_2026);
      for (const t of items.filter(t => t.cls !== 'ctx')) assert.ok(!/20\d\d|Year \d|GCSE|T Level|sixth form/.test(t.date + t.title + t.detail), `${a} Year ${y}: ${t.date}, ${t.title}`);
      assert.equal(items.length, y <= 9 ? 6 : 5);
      assert.ok(C.noDatesNote().includes(a === 'sco' ? 'Scotland' : 'Northern Ireland'));
    }
    for (const a of ['', 'gm', 'eng', 'wal']) {
      const { C } = load({ [KEY]: answers(y), [AREA]: a });
      assert.ok(C.timelineItems(DEC_2026).some(t => t.title === 'GCSE exams' && t.date === 'May to June ' + (2027 + 11 - y)));
      assert.equal(C.noDatesNote(), '');
    }
  }
});

test('every link says what it is: a search, a PDF or a page, never just a resource', () => {
  const { D } = load(), TYPES = ['course', 'apprenticeship', 'contact route', 'search tool', 'information page', 'PDF report'];
  for (const j of D.jobs) for (const e of D.pathways[j.id].entries) {
    assert.ok(TYPES.includes(e.type), `${j.id}: ${e.title} is "${e.type}"`);
    assert.equal(e.type === 'search tool', /^Search apprenticeship/.test(e.title), `${j.id}: ${e.title}`);
    if (e.type === 'information page') assert.ok(!/\.pdf($|[?#])/i.test(e.url), `${j.id}: ${e.title} is a PDF`);
    if (e.type === 'PDF report') assert.ok(/\.pdf($|[?#])/i.test(e.url), `${j.id}: ${e.title} is not a PDF`);
  }
});

test('every job has a pathway, so every route has local links', () => {
  const { D } = load();
  for (const j of D.jobs) assert.ok(D.pathways[j.id], j.id);
});

test('with no year chosen the stops have no dates', () => {
  const { C } = load({ [KEY]: JSON.stringify({ interests: ['make'] }) });   // some answers, but no year yet
  const rt = C.routeFor('plumber');
  assert.equal(rt.year, null);
  assert.deepEqual(Array.from(rt.stops, s => s.when), ['First', 'In Year 11', 'At 16', 'At 18', 'The job']);
  assert.equal(C.routeFor('no-such-job'), null);
});

test('the plan is short, and its ticks are saved on the device and cleared by Start again', () => {
  const { C, store } = load({ [KEY]: answers(10), [AREA]: 'gm' });
  const items = C.planFor('electrician');
  assert.ok(items.length >= 4 && items.length <= 6);
  assert.equal(new Set(items.map(i => i.id)).size, items.length);
  C.planTick('electrician', 'profile', true); C.planTick('electrician', 'home', true); C.planTick('electrician', 'home', false);
  assert.deepEqual({ ...C.planDone('electrician') }, { profile: 1 });
  assert.equal(store['gcse-clean-energy-roadmap-plan'], '{"electrician":{"profile":1}}');
  assert.deepEqual({ ...load(store).C.planDone('electrician') }, { profile: 1 });
  C.reset();
  assert.equal(store['gcse-clean-energy-roadmap-plan'], undefined);
  assert.deepEqual({ ...C.planDone('electrician') }, {});
});
