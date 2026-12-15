// Writes the Energy Street training pack in energy-street/training/ from model.js, assumptions.json and upgrades.js,
// so every figure in it matches the page. Nothing is typed in by hand.
//
//   node _build/build-training.mjs            (run from the sustainable-skills folder)
//
// Run it again after changing assumptions.json or upgrades.js. The tests check the files are up to date.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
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

export function trainingFiles() {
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
  ['slides-outline.md', 'slides-outline', 'Training slides outline', 'ten slides for training teachers and careers advisers, with what to say.'],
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
  const sections = parts.map((p) => `  <section class="es-pack-part" aria-labelledby="${p.id}">
${mdToHtml(files[p.file], p)}
  </section>`).join('\n\n');
  const title = 'Energy Street training pack | Clean Energy Skills';
  const desc = 'A free 20-minute classroom activity for Energy Street, with a pupil worksheet and answers, the Number 12 case study and a training slides outline.';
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

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.mkdirSync(OUT, { recursive: true });
  const files = trainingFiles();
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), text);
  fs.writeFileSync(path.join(OUT, 'index.html'), trainingPage(files));
  console.log('Wrote energy-street/training/: ' + Object.keys(files).join(', ') + ', index.html');
}
