// Writes the Energy Street training pack in energy-street/training/ from model.js, assumptions.json and upgrades.js,
// so every figure in it matches the page. Nothing is typed in by hand.
//
//   node _build/build-training.mjs            (run from the sustainable-skills folder)
//
// Run it again after changing assumptions.json or upgrades.js. The tests check the files are up to date.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { prepare, allStates, shown, fmt, STEPS } from '../energy-street/model.js';
import { UPGRADES } from '../energy-street/upgrades.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'energy-street', 'training');
const SITE = 'https://vahidinasab.github.io/sustainable-skills/';
const STREET = SITE + 'energy-street/';
const SOURCES = STREET + 'sources.html';
const JOBS_PLAN = 'https://www.gov.uk/government/publications/clean-energy-jobs-plan';
const JOBS_NEWS = 'https://www.gov.uk/government/news/clean-energy-jobs-boom-to-bring-thousands-of-new-jobs';
const CAREERS_GUIDANCE = 'https://www.gov.uk/government/publications/careers-guidance-provision-for-young-people-in-schools/careers-guidance-and-access-for-education-and-training-providers';

// Everything the pack works out from model.js, assumptions.json, upgrades.js and the jobs and subjects data.
function figures() {
  const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'energy-street', 'assumptions.json'), 'utf8'));
  const p = prepare(A);
  const S = allStates(p);
  const D = shown;
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  for (const f of ['subjects.js', 'jobs.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'), sandbox);
  const DATA = sandbox.window.SLES.data;
  const JOB = Object.fromEntries(DATA.jobs.map((j) => [j.id, j]));
  const SUBJ = Object.fromEntries(DATA.subjects.map((s) => [s.id, s]));
  const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const jobLink = (id) => `[${JOB[id].name}](${SITE}jobs/${slug(JOB[id].name)}.html)`;
  const subjLink = (id) => `[${SUBJ[id].name}](${SITE}subjects/${slug(SUBJ[id].name)}.html)`;
  const subjects = (u) => {
    const by = {};
    u.topics.forEach(([s, t]) => (by[s] = by[s] || []).push(t));
    return Object.entries(by).map(([s, ts]) => `${subjLink(s)} (${ts.join(', ')})`).join('; ');
  };
  const ALL_JOBS = [...new Set(UPGRADES.flatMap((u) => u.jobs))];
  const ALL_SUBJ = [...new Set(UPGRADES.flatMap((u) => u.topics.map((t) => t[0])))];
  const pct = (a, b) => Math.round((1 - b / a) * 100);
  const a0 = D(S[0]), z = D(S[STEPS]);
  const kg = (x) => fmt(x) + ' kg';
  const money = (x) => '£' + fmt(x);
  const checked = new Date(A.about.updated + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return { A, p, S, D, DATA, JOB, SUBJ, slug, jobLink, subjLink, subjects, ALL_JOBS, ALL_SUBJ, pct, a0, z, kg, money, checked };
}

export function trainingFiles() {
  const { A, p, S, D, DATA, JOB, SUBJ, slug, jobLink, subjLink, subjects, ALL_JOBS, ALL_SUBJ, pct, a0, z, kg, money, checked } = figures();
  const head = (title) => `<!-- Written by _build/build-training.mjs from energy-street/model.js and assumptions.json. Change the numbers there, then run it again. -->\n\n# ${title}\n\n`;
  const estimates = `*All figures are estimates for a typical home, worked out by Energy Street from official UK sources and rounded (energy to 100 kWh, money to £10, carbon to 10 kg). Prices were checked on ${checked}. See [where the numbers come from](${SOURCES}).*`;
  const stepTable = () => '| Step | Energy bought (kWh a year) | Bills and fuel (a year) | Carbon (kg CO2e a year) |\n| --- | --- | --- | --- |\n' +
    S.map((s, n) => { const d = D(s); return `| ${n ? n + '. ' + UPGRADES[n - 1].title : 'At the start'} | ${fmt(d.kwh)} | ${money(d.bill)} | ${fmt(d.co2)} |`; }).join('\n') + '\n';
  const Q = UPGRADES.map((u) => u.tryIt(p));

  // Two stretch questions, worked from the same figures.
  const gasPerHeat = p.heatPumpTimes * p.gasCo2, hpPerHeat = p.elecCo2Total;
  const s1cut = (1 - hpPerHeat / gasPerHeat) * 100;
  const cuts = S.slice(1).map((s, i) => [i, D(S[i]).co2 - D(s).co2]);
  const big = cuts.reduce((m, c) => (c[1] > m[1] ? c : m));
  const stretch = [
    {
      q: `For the same amount of heat, Number 12's old boiler burns ${p.heatPumpTimes} kWh of gas, while the heat pump uses 1 kWh of electricity. Each kWh of gas makes ${p.gasCo2} kg of carbon dioxide equivalent (CO2e) and each kWh of electricity makes ${p.elecCo2Total.toFixed(5)} kg. (a) How much carbon does each make for that heat? (b) What is the percentage cut in carbon from switching to the heat pump? Give your answer to the nearest whole number.`,
      a: `(a) Boiler ${gasPerHeat.toFixed(3)} kg, heat pump ${hpPerHeat.toFixed(3)} kg. (b) about ${Math.round(s1cut)}%.`,
      working: `Boiler: ${p.heatPumpTimes} × ${p.gasCo2} = ${gasPerHeat.toFixed(3)} kg. Heat pump: 1 × ${p.elecCo2Total.toFixed(5)} = ${hpPerHeat.toFixed(3)} kg. Cut = (${gasPerHeat.toFixed(3)} − ${hpPerHeat.toFixed(3)}) ÷ ${gasPerHeat.toFixed(3)} × 100 = ${s1cut.toFixed(1)}%, so about ${Math.round(s1cut)}%. Extra: the UK's electricity is getting cleaner each year, so this cut will grow.`
    },
    {
      q: `This table shows Number 12's carbon, in kg CO2e a year, at the start and after each upgrade: ${S.map((s, n) => (n ? n : 'start') + ': ' + fmt(D(s).co2)).join(', ')}. (a) Draw a bar chart of the seven values. (b) Which single upgrade cut the most carbon, and by how much? (c) Energy assessors usually suggest insulation first, even though it is not the biggest cut. Give one reason why.`,
      a: `(b) Upgrade ${big[0] + 1}, ${UPGRADES[big[0]].title.toLowerCase()}, cut ${fmt(big[1])} kg. (c) For example: a well-insulated home needs less heat, so a smaller, cheaper heat pump will do; insulation usually costs much less than a heat pump; it saves energy whatever the home is heated with.`,
      working: `Cuts: ${cuts.map(([i, c]) => `upgrade ${i + 1}: ${fmt(c)} kg`).join(', ')}. The biggest is ${fmt(big[1])} kg.`
    }
  ];

  const files = {};

  // ---------- 1. The case study ----------
  files['case-study.md'] = head('Number 12: a case study') +
`Number 12 is a 1930s semi-detached house in the North West of England. At the start it has a gas boiler, no loft or cavity wall insulation and a petrol car. Over six upgrades it becomes a near net zero home, and ${ALL_JOBS.length} different clean energy jobs help along the way.

You can follow the same story on [Energy Street](${STREET}).

## At the start

- Gas for heating and hot water: ${fmt(S[0].gasKwh)} kWh a year
- Electricity for lights, cooking and appliances: ${fmt(S[0].elecBoughtKwh)} kWh a year
- A petrol car driven ${fmt(p.carMiles)} miles a year, using about ${fmt(S[0].petrolLitres)} litres of petrol

Altogether, home and car, Number 12 buys about **${fmt(a0.kwh)} kWh** of energy, spends about **${money(a0.bill)}** on bills and fuel, and makes about **${kg(a0.co2)}** of carbon dioxide equivalent (CO2e) a year.

` + UPGRADES.map((u, i) => {
    const b = D(S[i]), c = D(S[i + 1]);
    const change = (x, y, f) => (x === y ? 'no change' : `${f(x)} to ${f(y)}`);
    return `## ${i + 1}. ${u.title}

${u.what}

**Who does the work:** ${u.jobs.map(jobLink).join(', ')}.

**GCSE subjects they use:** ${subjects(u)}.

| | Before | After |
| --- | --- | --- |
| Energy bought | ${fmt(b.kwh)} kWh | ${fmt(c.kwh)} kWh |
| Bills and fuel | ${money(b.bill)} | ${money(c.bill)} |
| Carbon | ${kg(b.co2)} | ${kg(c.co2)} |

${b.kwh === c.kwh && b.bill === c.bill && b.co2 === c.co2 ? 'What changes: none of the figures yet. The assessment is the plan for everything that follows.' : `What changes: energy ${change(b.kwh, c.kwh, (x) => fmt(x) + ' kWh')}, bills ${change(b.bill, c.bill, money)}, carbon ${change(b.co2, c.co2, kg)}.`}

*How we worked it out:* ${u.how}
`;
  }).join('\n') + `
## The whole story

${stepTable()}
By the end, Number 12 buys **${pct(a0.kwh, z.kwh)}% less energy**, spends about **${money(a0.bill - z.bill)} a year less** on bills and fuel, and makes **${pct(a0.co2, z.co2)}% less carbon**. The carbon that is left comes from the electricity it still buys, and it falls further as the UK's electricity gets cleaner.

**The jobs that helped:** ${ALL_JOBS.map(jobLink).join(', ')}.

**The GCSE subjects they used:** ${ALL_SUBJ.map(subjLink).join(', ')}.

## What the figures leave out

- The cost of buying and fitting each upgrade, and grants other than the Boiler Upgrade Scheme (£7,500 towards a heat pump).
- Payments for solar power sent to the grid, and any saving from the car powering the home.
- Special heat pump tariffs, which can make a heat pump cheaper to run.

${estimates}
`;

  // ---------- 2. The teacher guide ----------
  files['teacher-guide.md'] = head('Energy Street: a 20-minute classroom activity') +
`A free activity for Years 7 to 11 that uses [Energy Street](${STREET}) to show how GCSE maths, science and other subjects are used in real clean energy jobs. It follows the same shape as the [Clean Energy Skills 20-minute activity](${SITE}teachers.html), and it works well before or after it.

## Learning outcomes

By the end, pupils can:

- name at least three clean energy jobs that help a home cut its energy use and carbon;
- explain in their own words what one upgrade does, such as insulation or a heat pump;
- use a GCSE maths or science skill (percentages, rates, efficiency) on a real energy figure;
- link one topic from a GCSE subject they study to one of those jobs.

## Before the lesson

- Open Energy Street on a school device to check it loads on your network. If it does not, ask your IT team to allow vahidinasab.github.io.
- Pupils need a phone, tablet, Chromebook or computer, one each or one between two. No login, app or email address is needed, and nothing is saved or sent.
- If a device cannot show the 3D street, Energy Street shows the same six upgrades as a list. Pupils can also press **List** at any time.
- Print the [worksheet](worksheet.md) for each pupil, and keep the [answers](answers.md) to hand.
- Read the [case study](case-study.md) for the full Number 12 story and figures.

## The 20 minutes

| Time | What happens |
| --- | --- |
| 5 minutes | **Starter.** Show Energy Street on the board. Number 12 has a gas boiler, no insulation and a petrol car. Ask: where does this house waste energy? Who could fix it? Add upgrade 1, the home energy assessment, together and read the card. |
| 10 minutes | **Upgrade Number 12.** In pairs, pupils add upgrades 2 to 6 in order. For each one they read who does the work and which GCSE subjects they use, and watch the dashboard. They answer at least two "Try it" questions on the worksheet. Quicker pairs try a stretch question. |
| 5 minutes | **Share.** Show the end screen: "${STEPS} upgrades, ${ALL_JOBS.length} jobs, ${ALL_SUBJ.length} GCSE subjects". Use one or two of the discussion questions below. Finish with **Build my roadmap**, so pupils can find jobs that match their own subjects. |

## Discussion questions

- Which upgrade surprised you most? Why?
- The electric car made the biggest single cut in carbon. Why might an energy assessor still suggest insulation first?
- Which of your own GCSE subjects turned up most often? Which job would use it?
- Number 12 still makes some carbon at the end. Where does it come from, and how could it fall further?
- The figures are "estimates for a typical home". Why might a real house be different?

## Key figures (for the teacher)

${stepTable()}
Over the six upgrades, energy bought falls by ${pct(a0.kwh, z.kwh)}%, bills and fuel by ${pct(a0.bill, z.bill)}% and carbon by ${pct(a0.co2, z.co2)}%.

${estimates}

## Adapting it

- **Years 7 and 8:** do the starter and the first three upgrades together on the board, and focus on what each job does.
- **Year 9:** link it to options. Ask which subjects turned up in the most upgrades.
- **Years 10 and 11:** use the stretch questions, and ask pupils to look up one job's ways in on its job page.
- **Maths lessons:** the "Try it" questions practise percentages, percentage change, rates and unit pricing with real figures.
- **Science lessons:** use the heat pump and solar cards for energy transfers, efficiency and the National Grid.
- **Geography lessons:** compare the solar figure for Manchester with a sunnier place, and talk about energy resources.

## How it supports careers education

**Gatsby Benchmark 4, linking curriculum learning to careers.** The Department for Education's [statutory careers guidance](${CAREERS_GUIDANCE}) says: "For schools: every year, in every subject, every pupil should have opportunities to learn how the knowledge and skills developed in that subject helps people to gain entry to, and be more effective workers within, a wide range of careers." In Energy Street, each upgrade names the GCSE topics the workers use, and each "Try it" question uses that GCSE skill on the job's own figures.

It also supports **Benchmark 2, learning from career and labour market information**: each job links to its Clean Energy Skills page, with pay and ways in from the official careers website for England.

It is a guide, not personal careers advice. It works best as a way into conversations with your careers adviser.

## Privacy

Energy Street has no accounts, cookies or visit counter, and nothing pupils do is saved or sent anywhere. When the page is closed or refreshed, Number 12 starts again.
`;

  // ---------- 3. The worksheet ----------
  const space = '\n\nYour answer: ______________________________________________\n\n______________________________________________________________\n';
  files['worksheet.md'] = head('Energy Street worksheet') +
`Open [Energy Street](${STREET}) and add the six upgrades to Number 12, one at a time. Each card has a "Try it" question. Write your answers here and show your working.

` + UPGRADES.map((u, i) => `## ${i + 1}. ${u.title}

${Q[i].q}${space}
The job that does this work: ______________________________`).join('\n\n') + `

## Stretch questions

### Stretch 1: the heat pump and carbon

${stretch[0].q}${space}
### Stretch 2: which upgrade cut the most carbon?

${stretch[1].q}${space}
## My next step

One job from Energy Street I would like to know more about: ______________________________

One GCSE subject it uses that I study: ______________________________

${estimates}
`;

  // ---------- 4. The answers ----------
  files['answers.md'] = head('Energy Street worksheet: answers') +
`Answers and working for the [worksheet](worksheet.md). Accept answers that use correct working with small rounding differences.

` + UPGRADES.map((u, i) => `## ${i + 1}. ${u.title}

**Question:** ${Q[i].q}

**Answer:** ${Q[i].a}

**Working:** ${Q[i].working}

**Job:** ${u.jobs.map((j) => JOB[j].name).join(', ')}.`).join('\n\n') + `

## Stretch 1: the heat pump and carbon

**Answer:** ${stretch[0].a}

**Working:** ${stretch[0].working}

## Stretch 2: which upgrade cut the most carbon?

**Answer:** ${stretch[1].a}

**Working:** ${stretch[1].working} Bar charts should have a labelled axis for carbon (kg CO2e a year), seven bars and a sensible scale.

${estimates}
`;

  // ---------- 5. The slides outline ----------
  const walk = (from, to) => UPGRADES.slice(from, to).map((u, k) => {
    const i = from + k, b = D(S[i]), c = D(S[i + 1]);
    const nums = b.co2 === c.co2 && b.bill === c.bill ? 'No change in the figures yet: this is the plan.' : `Carbon ${fmt(b.co2)} to ${fmt(c.co2)} kg, bills ${money(b.bill)} to ${money(c.bill)}.`;
    return `  - ${i + 1}. ${u.title}: ${u.jobs.map((j) => JOB[j].name).join(', ')}. ${nums}`;
  }).join('\n');
  files['slides-outline.md'] = head('Energy Street: a 10-slide outline for training teachers and careers advisers') +
`A 20 to 30 minute session for teachers, careers leaders and careers advisers. Each slide has what goes on screen and what to say.

## Slide 1. Clean energy jobs start in GCSE lessons

- On screen: Energy Street on the board, with Number 12 outlined in red. The Clean Energy Skills and University of Salford names.
- Say: today we look at a free tool that shows pupils where their GCSE subjects lead, using one house and six upgrades.

## Slide 2. The jobs are coming

- On screen: "around 440,000 clean energy jobs in 2023, around 860,000 by 2030".
- Source: Department for Energy Security and Net Zero, [Clean Energy Jobs Plan](${JOBS_PLAN}), 19 October 2025, and the [government's announcement](${JOBS_NEWS}).
- Say: the plan expects the clean energy workforce to nearly double by 2030. Its priority jobs include plumbers and heating installers, and electricians and electrical engineers.

## Slide 3. The gap

- On screen: a GCSE topic (for example "Insulation" or "Percentages and growth") on one side and a job (for example cavity insulation installer) on the other, with a question mark between them.
- Say: pupils study the knowledge these jobs need, but rarely see the link. Many have never heard of a domestic energy assessor or a heat pump engineer.

## Slide 4. The tool

- On screen: the Clean Energy Skills home page: 9 GCSE subjects, 19 clean energy jobs, free, no sign-up.
- Say: pupils answer four quick questions and get a roadmap of jobs that match their subjects, with pay and ways in from the official careers website for England. Energy Street is a new way in.

## Slide 5. Meet Number 12

- On screen: Number 12 at the start: a 1930s semi with a gas boiler, no insulation and a petrol car. ${fmt(a0.kwh)} kWh, ${money(a0.bill)} and ${kg(a0.co2)} of carbon a year.
- Say: every number comes from official UK sources (Ofgem, DESNZ, the Energy Saving Trust, PVGIS) and is shown on the "Where the numbers come from" page.

## Slide 6. The walk-through: upgrades 1 to 3

- On screen: the dashboard after each upgrade.
${walk(0, 3)}
- Say: click each number on the house to open its card: what it does, what changes, the jobs, the GCSE subjects and a "Try it" question.

## Slide 7. The walk-through: upgrades 4 to 6

- On screen: the end screen: "${STEPS} upgrades, ${ALL_JOBS.length} jobs, ${ALL_SUBJ.length} GCSE subjects".
${walk(3, 6)}
- Say: by the end, carbon is down ${pct(a0.co2, z.co2)}% and bills and fuel are about ${money(a0.bill - z.bill)} a year lower.

## Slide 8. In the classroom

- On screen: the 20-minute plan: 5 minutes starter, 10 minutes upgrading Number 12 in pairs, 5 minutes sharing and Build my roadmap.
- Say: the teacher guide, worksheet and answers are free. It works on Chromebooks, and devices without 3D get the same content as a list.

## Slide 9. Careers education: Gatsby Benchmark 4

- On screen: "every year, in every subject, every pupil should have opportunities to learn how the knowledge and skills developed in that subject helps people to gain entry to, and be more effective workers within, a wide range of careers."
- Source: Department for Education, [Careers guidance and access for education and training providers](${CAREERS_GUIDANCE}).
- Say: each "Try it" question is a real GCSE maths or science skill used in a real job, which is Benchmark 4 in action in a maths or science lesson.

## Slide 10. Trust, privacy and next steps

- On screen: no accounts, no cookies, nothing saved or sent. Every figure has a source and a date. Links to [Energy Street](${STREET}), [the teacher guide](teacher-guide.md) and [Clean Energy Skills](${SITE}).
- Say: try it with one class this term, and tell us how it went.

${estimates}
`;
  for (const [name, text] of Object.entries(files)) {
    if (text.includes(String.fromCharCode(8212))) throw new Error('Long dash in ' + name);   // house style: none anywhere
  }
  return files;
}

// The same pack as one page on the site, energy-street/training/index.html, in the site's own style.
// The Markdown files stay for anyone who wants to copy or edit them; teachers use this page.
const PARTS = [
  ['teacher-guide.md', 'teacher-guide', 'Teacher guide', 'the 20-minute classroom activity, with learning outcomes, timings and discussion questions.'],
  ['worksheet.md', 'worksheet', 'Pupil worksheet', 'the six "Try it" questions and two stretch questions, to print for each pupil.'],
  ['answers.md', 'answers', 'Answers', 'full working for every worksheet question.'],
  ['case-study.md', 'case-study', 'Case study', 'the Number 12 story, step by step, with the figures and jobs at each upgrade.'],
  ['slides-outline.md', 'slides-outline', 'Training slides outline', 'what goes on each of the ten training slides and what to say, to read or print.'],
];
const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function href(url) {
  const md = url.match(/^([a-z-]+)\.md$/);
  if (md) return { url: '#' + md[1] };
  if (url.startsWith(SITE)) {
    const rest = url.slice(SITE.length);
    return { url: rest.startsWith('energy-street/') ? '../' + rest.slice('energy-street/'.length) : '../../' + rest };
  }
  return { url, external: true };
}

// Bold, italics and links, the only inline Markdown the pack uses. Text is escaped first.
function inline(text) {
  let out = escH(text);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    const h = href(u.replace(/&amp;/g, '&'));
    return `<a href="${escH(h.url)}"${h.external ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  out = out.replace(/(^|[\s(])\*([^*\s][^*]*[^*\s])\*(?=[\s.,;:)]|$)/g, '$1<i>$2</i>');
  out = out.replace(/_{6,}/g, '<span class="es-blank"></span>');
  return out;
}

// A small Markdown converter for the parts of Markdown the pack uses: headings, paragraphs, lists (one level of
// nesting) and tables. Heading levels move down one, so each part's title is an h2 on the page.
function mdToHtml(md, part) {
  const lines = md.replace(/^<!--[\s\S]*?-->\s*/, '').split('\n');
  const out = [];
  let tables = 0;
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = line.match(/^(#{1,3}) (.+)$/);
    if (h) {
      const level = h[1].length + 1;
      out.push(level === 2 ? `<h2 id="${part.id}">${inline(h[2])}</h2>` : `<h${level}>${inline(h[2])}</h${level}>`);
      i++; continue;
    }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\|\s*|\s*\|$/g, '').split(/\s*\|\s*/);
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      tables++;
      out.push(`<div class="es-scroll" role="region" aria-label="${escH(part.title)}: table ${tables}" tabindex="0">
<table class="es-src es-pack-table">
<thead><tr>${head.map((c) => `<th scope="col">${c ? inline(c) : '<span class="vh">What</span>'}</th>`).join('')}</tr></thead>
<tbody>
${body.map((r) => `<tr>${r.map((c, n) => (n === 0 ? `<th scope="row">${inline(c)}</th>` : `<td>${inline(c)}</td>`)).join('')}</tr>`).join('\n')}
</tbody>
</table>
</div>`);
      continue;
    }
    if (line.startsWith('- ')) {
      const items = [];
      while (i < lines.length && /^( {2})?- /.test(lines[i])) {
        const sub = lines[i].startsWith('  ');
        const text = inline(lines[i].replace(/^ *- /, ''));
        if (sub && items.length) items[items.length - 1].sub.push(text); else items.push({ text, sub: [] });
        i++;
      }
      out.push(`<ul class="short">\n${items.map((it) => `<li>${it.text}${it.sub.length ? `<ul>${it.sub.map((t) => `<li>${t}</li>`).join('')}</ul>` : ''}</li>`).join('\n')}\n</ul>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3} |\||- )/.test(lines[i])) para.push(lines[i++]);
    const text = para.join(' ');
    out.push(/^_+$/.test(text) ? '<p class="es-blank-line" aria-hidden="true"></p>' : `<p>${inline(text)}</p>`);
  }
  return out.join('\n');
}

export function trainingPage(files = trainingFiles()) {
  const index = fs.readFileSync(path.join(ROOT, 'energy-street', 'index.html'), 'utf8');
  const ICON = (index.match(/<link rel="icon" href="[^"]+">/) || [''])[0];
  const THEME = (index.match(/<script>try\{var t=localStorage[^<]+<\/script>/) || [''])[0];
  const FOOT = index.slice(index.indexOf('<footer class="foot">'), index.indexOf('</footer>') + '</footer>'.length)
    .replace(/href="\.\.\//g, 'href="../../');
  if (!ICON || !THEME || !FOOT.includes('foot-in')) throw new Error('Could not read the page frame from energy-street/index.html');
  const parts = PARTS.map(([file, id, title, what]) => ({ file, id, title, what }));
  const contents = parts.map((p) => `    <li><a href="#${p.id}">${escH(p.title)}</a>: ${escH(p.what)}</li>`).join('\n');
  const deckItem = `    <li><a href="slides.html"><b>Training slides</b></a>: ten slides to present to teachers and careers advisers, with speaker notes. They run in any browser: use the arrow keys, F for full screen and N for the notes.</li>`;
  const sections = parts.map((p) => `  <section class="es-pack-part" aria-labelledby="${p.id}">
${mdToHtml(files[p.file], p)}
  </section>`).join('\n\n');
  const title = 'Energy Street training pack | Clean Energy Skills';
  const desc = 'A free 20-minute classroom activity for Energy Street, with a pupil worksheet and answers, the Number 12 case study and ten training slides with speaker notes.';
  const html = `<!doctype html>
<!-- Clean Energy Skills. © 2026 Vahid Vahidinasab. Written by _build/build-training.mjs from energy-street/model.js, assumptions.json and upgrades.js: change those, not this file. -->
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-mxCi+vPYiUK10f50D/roLGoh85u7qJYsAqAk9/JiP4Q='; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'">
<title>${escH(title)}</title>
<meta name="description" content="${escH(desc)}">
<link rel="canonical" href="${STREET}training/">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#032A3B" media="(prefers-color-scheme: dark)">
${THEME}
${ICON}
<link rel="stylesheet" href="../../assets/pages.css">
<link rel="stylesheet" href="../street.css">
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="bar">
  <div class="wrap bar-in">
    <a class="brand" href="../../"><img src="../../assets/logo.svg" width="28" height="28" alt="">Clean Energy Skills</a>
    <a class="btn" href="../">Open Energy Street</a>
  </div>
</header>

<main id="main" class="wrap page es-sources es-pack">
  <p class="crumbs"><a href="../../">Clean Energy Skills</a> / <a href="../../teachers.html">For teachers</a> / Energy Street training pack</p>
  <h1>Energy Street training pack</h1>
  <p class="lead">Everything you need to use <a href="../">Energy Street</a> with a class, or to show it to other teachers and careers advisers. Pupils take one house, Number 12, from gas heating to near net zero, and meet the clean energy jobs and GCSE subjects behind each upgrade.</p>
  <div class="note">
    <p>Every figure here is worked out by Energy Street itself, from official UK sources, so it always matches the page. They are estimates for a typical home. See <a href="../sources.html">where the numbers come from</a>.</p>
    <p>Each part starts on a new page when you print, so you can print just the pages you need, such as the worksheet.</p>
  </div>
  <h2 id="contents-h" class="es-pack-contents-h">In this pack</h2>
  <ul class="short" aria-labelledby="contents-h">
${deckItem}
${contents}
  </ul>

${sections}
</main>

${FOOT}
</body>
</html>
`;
  if (html.includes(String.fromCharCode(8212))) throw new Error('Long dash in the training page');   // house style: none anywhere
  return html;
}

// ---------- The training slides (energy-street/training/slides.html) ----------
// Ten designed slides for training teachers and careers advisers, in the same style as the classroom slides
// (slides.html), with what to say from slides-outline.md as speaker notes. The figures come from figures().
function qrSvg(text) {
  const box = { };
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'vendor', 'qrcode-generator-1.4.4.js'), 'utf8') + '\nthis.qrcode = qrcode;', box);
  const q = box.qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount(), quiet = 4, size = n + 2 * quiet;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  return `<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="QR code for Energy Street"><rect width="${size}" height="${size}" fill="#FFFFFF"/><path d="${d}" fill="#032A3B"/></svg>`;
}

const sha = (text) => "'sha256-" + crypto.createHash('sha256').update(text, 'utf8').digest('base64') + "'";

export function trainingSlides(files = trainingFiles()) {
  const F = figures();
  const { p, S, D, DATA, JOB, SUBJ, ALL_JOBS, ALL_SUBJ, pct, a0, z, money, checked } = F;
  const e = escH;

  // What to say, taken from the outline so there is one copy of it.
  const outline = files['slides-outline.md'];
  const notes = [...outline.matchAll(/^## Slide (\d+)\. (.+)$([\s\S]*?)(?=^## |\n\*All figures)/gm)].map((m) => ({
    n: +m[1], title: m[2], say: (m[3].match(/^- Say: (.+)$/m) || [])[1] || ''
  }));
  if (notes.length !== 10 || notes.some((x, k) => x.n !== k + 1 || !x.say)) throw new Error('Could not read the ten slides from slides-outline.md');
  const plain = (t) => e(t.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'));

  // Slide 3: three GCSE topics and the jobs that use them, from the upgrades.
  const pair = (up, subj, topic) => {
    const u = UPGRADES[up];
    const t = DATA.topics.find((x) => x.s === subj && x.t === topic);
    const job = t && u.topics.some(([s2, t2]) => s2 === subj && t2 === topic) && u.jobs.find((j) => t.jobs.includes(j));
    if (!job) throw new Error(`No job in upgrade ${up + 1} uses ${subj}: ${topic}`);
    return { subj: SUBJ[subj].name, topic, job: JOB[job].name };
  };
  const pairs = [pair(1, 'science', 'Insulation'), pair(0, 'maths', 'Percentages and growth'), pair(5, 'computing', 'Networks')];

  const card = (i) => {
    const u = UPGRADES[i], b = D(S[i]), c = D(S[i + 1]);
    const same = b.co2 === c.co2 && b.bill === c.bill;
    return `<li class="up"><span class="num">${i + 1}</span><h3>${e(u.title)}</h3><p class="who">${u.jobs.map((j) => e(JOB[j].name)).join(', ')}</p>` +
      (same ? '<p class="chg">The plan for everything that follows</p>'
        : `<p class="chg"><span>Carbon</span> ${fmt(b.co2)} <i aria-hidden="true">&#8594;</i><span class="vh"> to </span> <b>${fmt(c.co2)} kg</b></p><p class="chg"><span>Bills</span> ${money(b.bill)} <i aria-hidden="true">&#8594;</i><span class="vh"> to </span> <b>${money(c.bill)}</b></p>`) + '</li>';
  };

  // The carbon chart on slide 7: one bar per step, heights set in the style sheet.
  const co2 = S.map((s) => D(s).co2), top = Math.max(...co2);
  const barCss = co2.map((v, k) => `.bars .b${k}{height:${(v / top * 100).toFixed(1)}%}`).join('');
  const bars = co2.map((v, k) => `<li><span class="bar b${k}${k === STEPS ? ' last' : ''}"><b>${fmt(v)}</b></span><span class="lab">${k ? k : 'Start'}</span></li>`).join('');

  const foot = (n) => `<div class="s-foot" aria-hidden="true"><img src="../../assets/logo.svg" alt=""><span>Energy Street training</span><i></i><b>${n}</b></div>`;
  const slide = (n, cls, body) => `  <section class="slide${cls ? ' ' + cls : ''}" aria-label="Slide ${n} of 10: ${e(notes[n - 1].title)}"${n > 1 ? ' hidden' : ''}>
${body}
${n > 1 ? '    ' + foot(n) + '\n' : ''}    <aside class="say" aria-label="Speaker notes"><b>Say:</b> ${plain(notes[n - 1].say)}</aside>
  </section>`;

  const slides = [
    slide(1, 'title', `    <img class="s-logo" src="../../assets/logo.svg" alt="Clean Energy Skills">
    <p class="kicker">Energy Street: training for teachers and careers advisers</p>
    <h2 class="t1">Clean energy jobs start in GCSE lessons</h2>
    <p>One house, ${STEPS} upgrades, ${ALL_JOBS.length} jobs and ${ALL_SUBJ.length} GCSE subjects.</p>
    <p class="src s-copy">© 2026 Professor Vahid Vahidinasab, University of Salford. All rights reserved. Free to use and share for education, but not for any commercial use.</p>`),
    slide(2, '', `    <p class="kicker">The jobs are coming</p>
    <div class="grow"><div><p class="big muted-big">440,000</p><p class="yr">in 2023</p></div><p class="arrow" aria-hidden="true">&#8594;</p><div><p class="big">860,000</p><p class="yr">by 2030</p></div></div>
    <h2>clean energy jobs in the UK: the workforce is expected to nearly double</h2>
    <p class="src">Source: Department for Energy Security and Net Zero, Clean Energy Jobs Plan, 19 October 2025</p>`),
    slide(3, '', `    <p class="kicker">The gap</p>
    <h2>Pupils learn the skills, but rarely see the jobs</h2>
    <ul class="gap">
${pairs.map((x) => `      <li><span class="chip"><small>${e(x.subj)}</small>${e(x.topic)}</span><span class="q" aria-hidden="true">?</span><span class="vh"> is used by a </span><span class="chip job"><small>Clean energy job</small>${e(x.job)}</span></li>`).join('\n')}
    </ul>
    <p class="note">Many pupils have never heard of a domestic energy assessor or a heat pump engineer.</p>`),
    slide(4, '', `    <p class="kicker">The tool</p>
    <div class="two">
      <div class="scene"><img class="scene-photo" src="../../images/energy-street-800.jpg" width="800" height="450" alt="Energy Street: a 3D street with Number 12 opened up like a dolls' house"></div>
      <ul class="ticks">
        <li><b>${DATA.subjects.length} GCSE subjects</b> and <b>${DATA.jobs.length} clean energy jobs</b></li>
        <li>Four quick questions give each pupil a roadmap of matching jobs</li>
        <li>Pay and ways in from the official careers website for England</li>
        <li><b>Energy Street:</b> upgrade one house and meet the jobs behind it</li>
        <li>Free, no sign-up, nothing saved or sent</li>
      </ul>
    </div>`),
    slide(5, '', `    <p class="kicker">Meet Number 12</p>
    <div class="two">
      <div class="scene"><img class="scene-photo" src="../../images/energy-street-start-1280.jpg" width="1280" height="720" alt="Number 12 opened up at the start: a gas boiler, no insulation and a petrol car on the drive, with heat escaping through the roof and walls"></div>
      <div class="stack">
        <h2>A 1930s semi with a gas boiler, no insulation and a petrol car</h2>
        <dl class="stats">
          <div><dt>Energy bought</dt><dd>${fmt(a0.kwh)} <small>kWh</small></dd></div>
          <div><dt>Bills and fuel</dt><dd>${money(a0.bill)}</dd></div>
          <div><dt>Carbon</dt><dd>${fmt(a0.co2)} <small>kg</small></dd></div>
        </dl>
        <p class="src">A year, home and car together. Estimates for a typical home, from Ofgem, DESNZ, the Energy Saving Trust and PVGIS.</p>
      </div>
    </div>`),
    slide(6, '', `    <p class="kicker">The walk-through: upgrades 1 to 3</p>
    <h2 class="vh">Upgrades 1 to 3, and who does the work</h2>
    <ol class="ups">${[0, 1, 2].map(card).join('')}</ol>`),
    slide(7, '', `    <p class="kicker">The walk-through: upgrades 4 to 6</p>
    <h2 class="vh">Upgrades 4 to 6, and the carbon at each step</h2>
    <div class="two even">
      <ol class="ups col">${[3, 4, 5].map(card).join('')}</ol>
      <figure class="chart">
        <figcaption><b>Carbon a year (kg)</b>, at the start and after each upgrade</figcaption>
        <ol class="bars" aria-label="Carbon a year in kg: ${co2.map((v, k) => (k ? 'after upgrade ' + k : 'at the start') + ' ' + fmt(v)).join(', ')}">${bars}</ol>
        <p class="result"><b>${pct(a0.co2, z.co2)}% less carbon</b> and about <b>${money(a0.bill - z.bill)} a year</b> less on bills and fuel</p>
      </figure>
    </div>`),
    slide(8, '', `    <p class="kicker">In the classroom</p>
    <h2>A 20-minute activity</h2>
    <ol class="time">
      <li class="t5"><b>5 min</b><span>Starter</span><small>Number 12 on the board: where does it waste energy?</small></li>
      <li class="t10"><b>10 min</b><span>Upgrade Number 12</span><small>In pairs, upgrades 2 to 6 and two "Try it" questions</small></li>
      <li class="t5"><b>5 min</b><span>Share</span><small>The end screen, then Build my roadmap</small></li>
    </ol>
    <ul class="ticks small-ticks">
      <li>Teacher guide, worksheet and answers: free in the training pack</li>
      <li>Works on Chromebooks; without 3D, the same content as a list</li>
    </ul>`),
    slide(9, '', `    <p class="kicker">Careers education: Gatsby Benchmark 4</p>
    <blockquote class="quote"><p>"Every year, in every subject, every pupil should have opportunities to learn how the knowledge and skills developed in that subject helps people to gain entry to, and be more effective workers within, a wide range of careers."</p></blockquote>
    <p class="src">Source: Department for Education, Careers guidance and access for education and training providers</p>
    <p>Each "Try it" question is a real GCSE maths or science skill, used on a real job's figures.</p>`),
    slide(10, '', `    <p class="kicker">Trust, privacy and next steps</p>
    <div class="qr-row">
      ${qrSvg(STREET)}
      <div class="stack">
        <h2>Try it with one class this term</h2>
        <p class="url">vahidinasab.github.io/sustainable-skills/energy-street</p>
        <ul class="ticks">
          <li>No accounts, no cookies, nothing saved or sent</li>
          <li>Every figure has a source and a date</li>
          <li>The training pack: teacher guide, worksheet, answers and case study</li>
        </ul>
      </div>
    </div>`)
  ];

  // The classroom slides' look, read from slides.html so the two decks stay the same.
  const deck = fs.readFileSync(path.join(ROOT, 'slides.html'), 'utf8');
  const baseCss = (deck.match(/<style>([\s\S]*?)<\/style>/) || [])[1];
  const baseJs = (deck.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/) || [])[1];
  if (!baseCss || !baseJs || !baseJs.includes("getElementById('full')")) throw new Error('Could not read the slide style from slides.html');
  const css = baseCss.replace(/url\(fonts\//g, 'url(../../fonts/') + `
/* Energy Street training slides */
.slide h2.t1{font-size:2.7em}
.slide.title h2.t1{color:#FFFFFF}
.vh{position:absolute !important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.slide h3{margin:0;color:var(--ink);font-size:.95em;line-height:1.15}
.two.even{grid-template-columns:1fr 1fr}
.stack{display:grid;gap:.7em;align-content:center}
.stack h2{font-size:1.45em}
.grow{display:flex;align-items:center;gap:1em}
.grow .big{font-size:3.8em}
.muted-big{color:var(--muted)}
.yr{font-weight:700;color:var(--muted);font-size:.8em}
.arrow{font-size:2.6em;color:var(--accent);font-weight:700}
.gap{list-style:none;padding:0;display:grid;gap:.6em}
.gap li{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:.8em}
.chip{display:grid;padding:.45em .8em;border-radius:.4em;background:var(--tint);color:var(--ink);font-weight:700;font-size:.9em;line-height:1.2}
.chip small{font-size:.65em;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.chip.job{background:var(--ink);color:#FFFFFF}
.chip.job small{color:#D8D2C4}
.q{display:grid;place-items:center;width:1.6em;height:1.6em;border-radius:50%;background:var(--accent);color:#FFFFFF;font-weight:800;font-family:"Archivo",Arial,sans-serif}
.note{font-size:.8em;color:var(--muted)}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:.5em;margin:0}
.stats div{background:var(--tint);border-radius:.4em;padding:.5em .6em;border-top:.18em solid var(--accent)}
.stats dt{font-size:.6em;font-weight:700;color:var(--muted)}
.stats dd{margin:0;font-family:"Archivo",Arial,sans-serif;font-weight:800;font-size:1.25em;color:var(--ink);white-space:nowrap}
.stats small{font-size:.55em}
.ups{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:3%}
.ups.col{grid-template-columns:1fr;gap:.45em}
.up{position:relative;background:var(--tint);border-radius:.45em;padding:.8em .9em .8em 2.9em;display:grid;gap:.25em;align-content:start;border-left:.2em solid var(--accent)}
.ups.col .up{padding:.4em .6em .4em 2.5em;gap:.1em}
.up .num{position:absolute;left:.7em;top:.7em;display:grid;place-items:center;width:1.6em;height:1.6em;border-radius:50%;background:var(--ink);color:#FFFFFF;font-weight:800;font-size:.9em}
.ups.col .num{top:.45em;left:.5em;font-size:.75em}
.ups.col h3{font-size:.75em}
.who{font-size:.68em;color:var(--text)}
.ups.col .who{font-size:.55em}
.chg{font-size:.7em;color:var(--muted)}
.ups.col .chg{font-size:.55em;display:inline}
.chg span:first-child{display:inline-block;min-width:3.6em;font-weight:700}
.chg i{font-style:normal;color:var(--accent);font-weight:700}
.chg b{color:var(--ink)}
.chart{margin:0;display:grid;gap:.5em;align-content:center}
.chart figcaption{font-size:.6em;color:var(--muted)}
.chart figcaption b{color:var(--ink)}
.bars{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(${co2.length},1fr);gap:.35em;height:7.5em;align-items:end}
.bars li{display:grid;grid-template-rows:1fr auto;height:100%;align-items:end;text-align:center}
.bar{display:flex;align-items:flex-start;justify-content:center;background:var(--muted);border-radius:.2em .2em 0 0;min-height:1.4em}
.bar.last{background:var(--accent)}
.bar b{font-size:.45em;color:#FFFFFF;padding-top:.3em}
.lab{font-size:.5em;font-weight:700;color:var(--muted);padding-top:.3em}
${barCss}
.result{font-size:.72em;color:var(--text)}
.result b{color:var(--ink)}
.time{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:5fr 10fr 5fr;gap:.4em}
.time li{display:grid;gap:.2em;padding:.7em .8em;border-radius:.4em;background:var(--tint);color:var(--ink);align-content:start}
.time li.t10{background:var(--ink);color:#FFFFFF}
.time b{font-family:"Archivo",Arial,sans-serif;font-size:1.3em}
.time span{font-weight:700}
.time small{font-size:.62em;line-height:1.3}
.small-ticks{font-size:.78em}
.quote{margin:0;padding:.2em 0 .2em 1em;border-left:.25em solid var(--accent)}
.quote p{font-size:1.05em;line-height:1.35;color:var(--ink);font-weight:700}
.qr{width:10em;height:10em}
.say{display:none}
.notes-on .say{display:block;position:absolute;left:0;right:0;bottom:0;padding:.6em 5.2%;background:#FFF8D6;color:#1D3542;font-size:.55em;line-height:1.35;border-top:2px solid #E2C74A;z-index:2}
@media screen and (max-width:640px) and (orientation:portrait){
  .two,.two.even,.ups,.stats,.time,.qr-row{grid-template-columns:1fr}
  .slide{padding-bottom:4em}
  .grow{flex-wrap:wrap;gap:.2em .6em}
  .grow .big{font-size:2.4em}
  .arrow{font-size:1.8em}
  .gap li{grid-template-columns:1fr}
  .gap .q{justify-self:center}
  .notes-on .say{position:static}
}
@media print{.say{display:none !important}}
`;
  const notesJs = `
(function () {
  'use strict';
  var b = document.getElementById('notes');
  function set(on) { document.body.classList.toggle('notes-on', on); b.setAttribute('aria-pressed', String(on)); }
  b.addEventListener('click', function () { set(!document.body.classList.contains('notes-on')); });
  document.addEventListener('keydown', function (e) { if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'n' || e.key === 'N')) b.click(); });
})();
`;
  const title = 'Energy Street training slides | Clean Energy Skills';
  const desc = 'Ten slides for training teachers and careers advisers to use Energy Street, with speaker notes. Use the arrow keys to move between slides.';
  const csp = `default-src 'self'; script-src 'self' ${sha(baseJs)} ${sha(notesJs)}; style-src 'self' ${sha(css)}; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`;
  const index = fs.readFileSync(path.join(ROOT, 'energy-street', 'index.html'), 'utf8');
  const ICON = (index.match(/<link rel="icon" href="[^"]+">/) || [''])[0];
  const html = `<!doctype html>
<!-- Energy Street training slides. © 2026 Vahid Vahidinasab. Written by _build/build-training.mjs from energy-street/model.js, assumptions.json, upgrades.js and slides-outline.md: change those, not this file. -->
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${STREET}training/slides.html">
${ICON}
<style>${css}</style>
</head>
<body>
<main class="stage" id="stage" aria-live="polite" tabindex="0" aria-label="Current slide. On a phone, scroll to read it all.">
<h1 class="vh">Energy Street training slides</h1>
${slides.join('\n\n')}
</main>

<nav class="controls" aria-label="Slide controls">
  <button type="button" id="prev">Previous</button>
  <span class="count" id="count">1 / 10</span>
  <button type="button" id="next">Next</button>
  <button type="button" id="full">Full screen</button>
  <button type="button" id="notes" aria-pressed="false">Speaker notes</button>
  <a href="./">Training pack</a>
</nav>

<script>${baseJs}</script>
<script>${notesJs}</script>
</body>
</html>
`;
  if (html.includes(String.fromCharCode(8212))) throw new Error('Long dash in the training slides');   // house style: none anywhere
  return html;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.mkdirSync(OUT, { recursive: true });
  const files = trainingFiles();
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), text);
  fs.writeFileSync(path.join(OUT, 'index.html'), trainingPage(files));
  fs.writeFileSync(path.join(OUT, 'slides.html'), trainingSlides(files));
  console.log('Wrote energy-street/training/: ' + Object.keys(files).join(', ') + ', index.html, slides.html');
}
