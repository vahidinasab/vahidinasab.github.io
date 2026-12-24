// Writes the options evening kit from the data files:
//   options-evening.html   the kit page for careers leaders and form tutors
//   options-handout.html   one A4 page for families
//   options-slide.html     one slide for assembly or the hall screen
//
//   node _build/build-options.mjs            (run from the sustainable-skills folder)
//
// Run it again after changing the jobs, subjects or topics, or the apprentice pay in data/guide.js, so the kit
// shows the same figures as the tool. Change OPTIONS_YEAR below once a year, before each options season.
// It needs Node 18 or later and nothing else. GitHub Pages does not publish this folder.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://vahidinasab.github.io/sustainable-skills/';
const SHORT = 'vahidinasab.github.io/sustainable-skills';
export const OPTIONS_YEAR = 2027;   // the spring in which this year's Year 9 pupils choose their options

const require = createRequire(import.meta.url);
function data() {
  const had = globalThis.window;
  globalThis.window = {};
  for (const f of ['subjects', 'jobs', 'entry', 'guide', 'pathways']) {
    const file = path.join(ROOT, 'data', f + '.js');
    delete require.cache[file];
    require(file);
  }
  const D = globalThis.window.SLES.data;
  globalThis.window = had;
  return D;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '£' + n.toFixed(2);
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// What the kit says, worked out from the data so it cannot drift from the tool.
export function facts() {
  const D = data();
  const JOB = Object.fromEntries(D.jobs.map((j) => [j.id, j]));
  const used = {};   // job name -> how many example slots it already has, so the examples vary
  const options = D.subjects.filter((s) => !s.core).map((s) => {
    const ids = [];
    D.topics.forEach((t) => { if (t.s === s.id) t.jobs.forEach((j) => { if (JOB[j] && !ids.includes(j)) ids.push(j); }); });
    return { id: s.id, name: s.name, jobs: ids.map((j) => JOB[j].name) };
  }).filter((o) => o.jobs.length).sort((a, b) => b.jobs.length - a.jobs.length || (a.name < b.name ? -1 : 1));
  options.forEach((o) => {
    o.examples = [];
    for (let k = 0; k < 2 && k < o.jobs.length; k++) {
      const pick = o.jobs.filter((n) => !o.examples.includes(n)).sort((a, b) => (used[a] || 0) - (used[b] || 0))[0];
      o.examples.push(pick); used[pick] = (used[pick] || 0) + 1;
    }
  });
  const core = D.subjects.filter((s) => s.core).map((s) => s.name);
  // True today, and the test fails if it stops being true: no way in asks for a named optional GCSE.
  const asks = Object.values(D.entry).flatMap((e) => e.routes.flatMap((r) => r.items));
  const ALIAS = { dt: ['design and technology', 'design & technology', 'd&t'], computing: ['computer science', 'computing'] };
  const named = options.filter((o) => (ALIAS[o.id] || [o.name.toLowerCase()]).some((n) => asks.some((t) => t.toLowerCase().includes(n))));
  const w = D.route.wage;
  return {
    jobs: D.jobs.length, subjects: D.subjects.length, options, core, noOptionAsked: named.length === 0,
    wage: { now: money(w.rate), next: money(w.next), from: w.nextFrom, label: w.label, url: w.url },
    year: OPTIONS_YEAR, exam: OPTIONS_YEAR + 2,
    questions: [
      'Which of these subjects does the school offer? Electronics and Engineering are not available everywhere.',
      'Which subjects can include an energy project, such as the design project in D&T?',
      'Which local employers work in clean energy, and do they offer work experience?',
      'How will my child hear about apprenticeships, T Levels and colleges, as well as sixth form?',
      'Who is the school’s careers adviser, and how does my child book a talk?'
    ],
    news: 'Choosing GCSE options? Clean Energy Skills is a free guide from the University of Salford that shows where GCSE subjects can lead. ' +
      'Pupils answer four quick questions and see the clean energy jobs that fit them, the GCSE topics those jobs use, the pay, and the ways in from age 16. ' +
      'It takes about five minutes on a phone, tablet or computer. There is no sign-up, and answers stay on your child’s own device. ' +
      'Try it together before options evening: ' + SHORT
  };
}

const sayList = (list) => { const a = list.map((x, k) => (k ? x.toLowerCase() : x)); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
const optionRows = (F, n) => F.options.map((o) => `        <tr><th scope="row">${esc(o.name)}</th><td>${o.jobs.length} of ${F.jobs}</td><td>${esc((n ? o.jobs.slice(0, n) : o.examples).join(', '))}</td></tr>`).join('\n');
const goodToKnow = (F) => [
  `A Year 9 pupil who chooses options in spring ${F.year} takes GCSEs in summer ${F.exam}. They can start college, sixth form or an apprenticeship in September ${F.exam}.`,
  (F.noOptionAsked ? 'On the official job profiles in this guide, no way in asks for a particular optional GCSE. ' : '') + 'Most ways in ask for GCSEs that include English and maths, usually at grade 4 or above.',
  `Apprentices are paid while they train. At 16 to 18 the legal minimum is ${F.wage.now} an hour (${F.wage.next} from ${F.wage.from}), and employers can pay more.`
];

function head({ file, title, desc, robots }) {
  const t = read('teachers.html');
  const icon = (t.match(/<link rel="icon" href="[^"]+">/) || [''])[0];
  if (!icon) throw new Error('Could not read the icon from teachers.html');
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)} | Clean Energy Skills</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${BASE}${file}">${robots ? '\n<meta name="robots" content="' + robots + '">' : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Clean Energy Skills">
<meta property="og:title" content="${esc(title)} | Clean Energy Skills">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${BASE}${file}">
<meta property="og:image" content="${BASE}og-image-2026-12.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_GB">
<meta name="twitter:card" content="summary_large_image">
${icon}`;
}
const NOTE = (what) => `<!-- Clean Energy Skills: ${what}. © 2026 Vahid Vahidinasab. Written by _build/build-options.mjs from the data files: change the data or that script, not this file. -->`;
const RIGHTS = '© 2026 Professor Vahid Vahidinasab. All rights reserved. Free to print and share for education, but not for any commercial use.';

// ---------- The kit page ----------
export function kitPage(F = facts()) {
  const t = read('teachers.html');
  const theme = (t.match(/<script>try\{var t=localStorage[^<]+<\/script>/) || [''])[0];
  const bar = t.slice(t.indexOf('<a class="skip"'), t.indexOf('<main'));
  const foot = t.slice(t.indexOf('<footer class="foot">'), t.indexOf('</footer>') + '</footer>'.length);
  if (!theme || !bar.includes('class="bar"') || !foot.includes('foot-in')) throw new Error('Could not read the page frame from teachers.html');
  return `<!doctype html>
${NOTE('options evening kit')}
<html lang="en-GB">
<head>
${head({ file: 'options-evening.html', title: 'Options evening kit', desc: 'A one-page family handout, a slide for assembly and words for your newsletter, to use at GCSE options evening.' })}
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#032A3B" media="(prefers-color-scheme: dark)">
${theme}
<link rel="stylesheet" href="assets/pages.css">
<style>
.kit-news{white-space:pre-wrap;margin:0;font:inherit;line-height:1.55}
.kit-copy{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.kit-copy .btn{cursor:pointer;font:inherit;font-weight:700}
.kit-scroll{overflow-x:auto}
.kit-scroll:focus-visible{outline:3px solid var(--focus,currentColor);outline-offset:2px}
.kit-scroll table{min-width:30em}
.kit-scroll th[scope=row]{white-space:nowrap}
</style>
</head>
<body>
${bar}<main id="main" class="wrap page">
  <p class="eyebrow">For careers leaders and form tutors</p>
  <h1>Options evening kit</h1>
  <p class="lead">Three ready-made pieces for GCSE options evening and the weeks around it: a one-page handout for families, a slide for assembly or the hall screen, and words for your newsletter.</p>
  <p class="small muted">For the spring ${F.year} options round. Figures come from the same data as the roadmap.</p>

  <section class="card" aria-labelledby="kit-h">
    <h2 id="kit-h" style="margin-top:0;font-size:1.3rem">What is in the kit</h2>
    <ul class="short">
      <li><a href="options-handout.html">Family handout</a>: one A4 page to print. It has five questions to ask at options evening, where each optional subject is used, and a QR code.</li>
      <li><a href="options-slide.html">Assembly slide</a>: one slide that runs in any browser. Press F for full screen, or leave it on the hall screen as families arrive.</li>
      <li><a href="#news-h">Words for your newsletter</a>: a short paragraph to copy into a newsletter, an email or a text to families.</li>
      <li><a href="poster.html">QR code poster</a>: the A4 poster from the teacher pack, for the stall or the corridor.</li>
    </ul>
    <p class="small muted">These resources are free to print and use with your pupils and their families.</p>
  </section>

  <h2>Three ways to use it</h2>
  <table>
    <thead><tr><th scope="col">When</th><th scope="col">What to do</th></tr></thead>
    <tbody>
      <tr><td>The week before</td><td>Put the newsletter words in your message to families, and show the slide in assembly. Pupils who build a roadmap first arrive with better questions.</td></tr>
      <tr><td>On the night</td><td>Leave the slide on the hall screen. Put the poster and a pile of handouts on the careers stall, with a tablet or laptop open on the roadmap.</td></tr>
      <tr><td>The week after</td><td>Run the <a href="teachers.html">20-minute activity</a> in form time or a careers lesson, so every pupil has a roadmap before the options form is due.</td></tr>
    </tbody>
  </table>

  <h2>Five minutes at the stall</h2>
  <ol>
    <li>The pupil scans the QR code, or you hand them the tablet.</li>
    <li>They answer the four questions. It takes about two minutes.</li>
    <li>They open the job at the top of their roadmap and choose "See your route into this job".</li>
    <li>Read the route together. For Years 7 to 9 it has a step for choosing GCSE options, which names the optional subjects that job uses.</li>
    <li>Hand the family the handout, and point to the five questions on it.</li>
  </ol>

  <h2 id="news-h">Words for your newsletter</h2>
  <div class="card">
    <p class="kit-news" id="news">${esc(F.news)}</p>
    <p class="kit-copy"><button type="button" class="btn" id="copy">Copy the words</button><span class="small muted" id="copied" role="status"></span></p>
  </div>

  <h2 id="where-h">Where each optional subject is used</h2>
  <p>Families often ask what a subject is for. This table counts the jobs in the roadmap that use a GCSE topic from each optional subject. ${esc(sayList(F.core))}, which everyone takes, are used in the most jobs.</p>
  <div class="kit-scroll" role="region" aria-labelledby="where-h" tabindex="0">
    <table>
      <thead><tr><th scope="col">Subject</th><th scope="col">Jobs that use it</th><th scope="col">Jobs</th></tr></thead>
      <tbody>
${optionRows(F, 99)}
      </tbody>
    </table>
  </div>
  <p class="small muted">${F.noOptionAsked ? 'On the official job profiles in this guide, no way in asks for a particular optional GCSE. ' : ''}A subject that is missing from a job's list can still help with it.</p>

  <h2>Good to know</h2>
  <ul>
${goodToKnow(F).map((x) => `    <li>${esc(x)}</li>`).join('\n')}
  </ul>
  <p class="small muted">Apprentice pay: <a href="${esc(F.wage.url)}" target="_blank" rel="noopener">${esc(F.wage.label)}</a>. The dates and courses are for schools in England.</p>

  <h2>Privacy</h2>
  <p>Pupils and families do not create accounts or give any personal details. Their answers stay on their own device. Read the <a href="privacy.html">privacy notice</a>.</p>
</main>

${foot}
<script>
(function () {
  var b = document.getElementById('copy'), s = document.getElementById('copied'), n = document.getElementById('news');
  function done(ok) { s.textContent = ok ? 'Copied.' : 'Select the words above and copy them.'; }
  b.addEventListener('click', function () {
    var text = n.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else { try { var r = document.createRange(); r.selectNodeContents(n); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); done(document.execCommand('copy')); } catch (e) { done(false); } }
  });
})();
</script>
</body>
</html>
`;
}

// ---------- The family handout: one A4 page ----------
export function handout(F = facts()) {
  const p = read('poster.html');
  const css = p.slice(p.indexOf('<style>') + 7, p.indexOf('</style>'));
  if (!css.includes('.sheet{') || !css.includes('.scan{')) throw new Error('Could not read the sheet style from poster.html');
  return `<!doctype html>
${NOTE('options evening handout for families')}
<html lang="en-GB">
<head>
${head({ file: 'options-handout.html', title: 'Options evening handout', desc: 'One A4 page for families at GCSE options evening: five questions to ask, where each optional subject is used, and a QR code.' })}
<style>
${css.trim()}
/* The handout: the poster's sheet, with more words and a smaller scan panel. */
.sheet{grid-template-rows:auto auto auto auto auto 1fr auto;gap:5mm;padding:12mm 14mm}
h1{font-size:28pt}
h2{font-size:13.5pt;margin-bottom:2.5mm}
.lead{font-size:11.5pt;line-height:1.4}
.cols{display:grid;grid-template-columns:1fr 1.15fr;gap:8mm;align-items:start}
.ask{padding-left:5.5mm;font-size:10.5pt;line-height:1.38;display:grid;gap:2.2mm}
.ask li::marker{font-weight:700;color:var(--accent-text)}
table{border-collapse:collapse;width:100%;font-size:9.6pt;line-height:1.3}
th,td{text-align:left;vertical-align:top;padding:1.5mm 2mm 1.5mm 0;border-bottom:.3mm solid var(--soft)}
thead th{color:var(--muted);font-size:8.6pt;font-weight:700}
tbody th{color:var(--ink);font-weight:700}
td.n{white-space:nowrap;font-weight:700;color:var(--ink)}
.know{background:#F3F5F8;border-left:1.2mm solid var(--accent);border-radius:0 3mm 3mm 0;padding:4mm 5mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.know ul{padding-left:4.5mm;font-size:10pt;line-height:1.38;display:grid;gap:1.6mm}
.scan{grid-template-columns:36mm 1fr;gap:7mm;padding:6mm 27mm 6mm 6mm}
.scan img{width:36mm;height:36mm}
.scan h2{font-size:17pt;margin-bottom:0}
.scan p{margin-top:2mm;font-size:10.5pt}
.scan .url{font-size:10.5pt}
.small{font-size:8.6pt;line-height:1.35}
.note{font-size:8.6pt;color:var(--muted);margin-top:2mm;line-height:1.35}
@media screen and (max-width:820px){.cols{grid-template-columns:1fr}.sheet{padding:20px}h1{font-size:24pt}.scan{grid-template-columns:1fr}.scan img{width:60%;height:auto}}
</style>
</head>
<body>
<nav class="tools" aria-label="Handout options"><button type="button" id="print">Print this handout</button><a href="options-evening.html">Back to the options evening kit</a></nav>
<main class="sheet">
  <div class="top">
    <p class="kicker">For families choosing GCSE options</p>
  </div>
  <h1>See where GCSE options can lead</h1>
  <p class="lead">Clean Energy Skills is a free guide from the University of Salford. It links ${F.subjects} GCSE subjects to ${F.jobs} clean energy jobs, with the pay and the ways in for each.</p>
  <div class="cols">
    <section aria-labelledby="ask-h">
      <h2 id="ask-h">Five questions to ask at options evening</h2>
      <ol class="ask">
${F.questions.map((q) => `        <li>${esc(q)}</li>`).join('\n')}
      </ol>
    </section>
    <section aria-labelledby="where-h">
      <h2 id="where-h">Where each optional subject is used</h2>
      <table>
        <thead><tr><th scope="col">Subject</th><th scope="col">Jobs</th><th scope="col">Such as</th></tr></thead>
        <tbody>
${optionRows(F).replace(/<td>(\d+ of \d+)<\/td>/g, '<td class="n">$1</td>')}
        </tbody>
      </table>
      <p class="note">The number of the ${F.jobs} jobs in the guide that use a GCSE topic from each subject. ${esc(sayList(F.core))}, which everyone takes, are used in the most jobs.</p>
    </section>
  </div>
  <section class="know" aria-labelledby="know-h">
    <h2 id="know-h">Good to know</h2>
    <ul>
${goodToKnow(F).map((x) => `      <li>${esc(x)}</li>`).join('\n')}
    </ul>
  </section>
  <div class="scan">
    <img id="qr" src="assets/qr.svg" width="196" height="196" alt="QR code that opens Clean Energy Skills">
    <div>
      <h2>Scan to build a roadmap together</h2>
      <p>Four quick questions. About five minutes. Free, with no login.</p>
      <p>Then open "Your route" to see the dates from your child's school year to each job.</p>
      <p class="url">${SHORT}</p>
    </div>
  </div>
  <p class="small made"><img src="assets/logo.svg" alt=""><span>Clean Energy Skills, University of Salford. A guide, not personal careers advice. Dates are for schools in England. Apprentice pay: GOV.UK, National Minimum Wage rates. ${RIGHTS}</span></p>
</main>

<script>
(function () {
  document.getElementById('print').addEventListener('click', function () { window.print(); });
})();
</script>
</body>
</html>
`;
}

// ---------- The assembly slide ----------
export function slide(F = facts()) {
  const s = read('slides.html');
  const css = s.slice(s.indexOf('<style>') + 7, s.indexOf('</style>'));
  if (!css.includes('.slide{') || !css.includes('.qr-row{')) throw new Error('Could not read the slide style from slides.html');
  return `<!doctype html>
${NOTE('options evening slide')}
<html lang="en-GB">
<head>
${head({ file: 'options-slide.html', title: 'Options evening slide', desc: 'One slide for assembly or the hall screen at GCSE options evening, with a QR code that opens Clean Energy Skills.' })}
<style>
${css.trim()}
/* One slide: words on the left, the QR code on the right. */
.opt{grid-template-columns:1.35fr 1fr;gap:5%;align-items:center;align-content:center}
.opt-words{display:grid;gap:.75em}
.opt-words h1{font-size:2.15em}
.opt-words .ticks{font-size:.86em}
.opt-scan{display:grid;justify-items:center;gap:.5em;text-align:center;padding-top:8%}
.opt-scan .qr{width:11.5em;height:11.5em}
.opt-scan b{color:var(--ink);font-size:.95em}
.opt-scan .url{font-size:.7em;word-break:normal;white-space:nowrap}
.opt .s-foot{right:5.2%}
.opt .src{grid-column:1 / -1}
@media screen and (max-width:640px) and (orientation:portrait){.opt{grid-template-columns:1fr;align-content:start;gap:1em;padding-bottom:4.2em}.opt .s-logo{position:static;justify-self:start;height:3.2em}.opt-scan{padding-top:0}.opt-scan .url{white-space:normal;word-break:break-all}}
</style>
</head>
<body>
<main class="stage" id="stage" tabindex="0" aria-label="The slide. On a phone, scroll to read it all.">
  <section class="slide opt" aria-label="Options evening slide">
    <img class="s-logo" src="assets/logo.svg" alt="Clean Energy Skills">
    <div class="opt-words">
      <p class="kicker">GCSE options</p>
      <h1>Choosing your options? See where they lead.</h1>
      <ul class="ticks">
        <li>${F.jobs} clean energy jobs, with the pay and the ways in</li>
        <li>${F.subjects} GCSE subjects, and the topics each job uses</li>
        <li>Four quick questions. About five minutes. No login.</li>
      </ul>
    </div>
    <div class="opt-scan">
      <img class="qr" src="assets/qr.svg" width="196" height="196" alt="QR code that opens Clean Energy Skills">
      <b>Scan to build your roadmap</b>
      <p class="url">${SHORT}</p>
    </div>
    <p class="src">860,000 clean energy jobs are expected in the UK by 2030. Source: UK Government, Clean Energy Jobs Plan.</p>
    <div class="s-foot" aria-hidden="true"><img src="assets/logo.svg" alt=""><span>Clean Energy Skills, University of Salford</span><i></i></div>
  </section>
</main>
<nav class="controls" aria-label="Slide controls">
  <button type="button" id="full">Full screen</button>
  <button type="button" id="print">Print</button>
  <a href="options-evening.html">Options evening kit</a>
</nav>

<script>
(function () {
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); }
  document.getElementById('full').addEventListener('click', full);
  document.getElementById('print').addEventListener('click', function () { window.print(); });
  document.addEventListener('keydown', function (e) { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) full(); });
})();
</script>
</body>
</html>
`;
}

export function kitFiles(F = facts()) {
  return { 'options-evening.html': kitPage(F), 'options-handout.html': handout(F), 'options-slide.html': slide(F) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = kitFiles();
  for (const [name, text] of Object.entries(files)) {
    if (text.includes(String.fromCharCode(8212))) throw new Error('Long dash in ' + name);   // house style: none anywhere
    fs.writeFileSync(path.join(ROOT, name), text);
  }
  console.log('Wrote ' + Object.keys(files).join(', '));
}
