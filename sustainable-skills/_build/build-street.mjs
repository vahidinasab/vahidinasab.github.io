// Writes energy-street/sources.html, "Where the numbers come from", from energy-street/assumptions.json and model.js.
//
//   node _build/build-street.mjs            (run from the sustainable-skills folder)
//
// Run it again after changing assumptions.json, so the page shows the same numbers as Energy Street.
// It needs Node 18 or later and nothing else. GitHub Pages does not publish this folder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepare, allStates, shown, fmt, WORKED, STEPS } from '../energy-street/model.js';
import { UPGRADES } from '../energy-street/upgrades.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'energy-street');
const A = JSON.parse(fs.readFileSync(path.join(DIR, 'assumptions.json'), 'utf8'));
const p = prepare(A);
const S = allStates(p);
const index = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const ICON = (index.match(/<link rel="icon" href="[^"]+">/) || [''])[0];
const THEME = (index.match(/<script>try\{var t=localStorage[^<]+<\/script>/) || [''])[0];
const FOOT = index.slice(index.indexOf('<footer class="foot">'), index.indexOf('</footer>') + '</footer>'.length);
if (!ICON || !THEME || !FOOT.includes('foot-in')) throw new Error('Could not read the page frame from energy-street/index.html');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const date = (d) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const KIND = { official: 'Official source', worked: 'Worked out', illustrative: 'Example value' };
const num = (v) => (Number.isInteger(v) ? fmt(v) : String(v));

function group(g) {
  const rows = Object.entries(A.values).filter(([, v]) => v.group === g.id).map(([k, v]) => `
      <tr id="${k}">
        <th scope="row">${esc(v.label)}<span class="es-kind es-kind-${v.kind}">${KIND[v.kind]}</span></th>
        <td class="es-num">${num(v.value)} <span class="muted">${esc(v.unit)}</span></td>
        <td>${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.source)}</a>` : esc(v.source)}${v.published ? `<br><span class="small muted">Published or updated ${date(v.published)}.</span>` : ''}${v.note ? `<br><span class="small">${esc(v.note)}</span>` : ''}</td>
      </tr>`).join('');
  return `
  <h2 id="g-${g.id}">${esc(g.title)}</h2>
  <div class="es-scroll" role="region" aria-labelledby="g-${g.id}" tabindex="0">
    <table class="es-src">
      <thead><tr><th scope="col">What</th><th scope="col">Value</th><th scope="col">Where it comes from</th></tr></thead>
      <tbody>${rows}
      </tbody>
    </table>
  </div>`;
}

const worked = WORKED.map((w) => `
      <tr><th scope="row">${esc(w.label)}</th><td class="es-num">${fmt(p[w.key], w.dp)} <span class="muted">${esc(w.unit)}</span></td><td>${esc(w.sum)}</td></tr>`).join('');

const steps = S.map((s, n) => {
  const d = shown(s);
  const name = n === 0 ? 'At the start: gas boiler and petrol car' : `${n}. ${UPGRADES[n - 1].title}`;
  return `
      <tr><th scope="row">${esc(name)}</th><td class="es-num">${fmt(d.kwh)}</td><td class="es-num">£${fmt(d.bill)}</td><td class="es-num">${fmt(d.co2)}</td></tr>`;
}).join('');

const title = 'Where the numbers come from | Energy Street | Clean Energy Skills';
const desc = 'Every assumption behind Energy Street, with its source and date: Ofgem, DESNZ, the Energy Saving Trust, PVGIS and the Department for Transport.';
const html = `<!doctype html>
<!-- Clean Energy Skills. © 2026 Vahid Vahidinasab. Written by _build/build-street.mjs from energy-street/assumptions.json: change the numbers there, not this file. -->
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-mxCi+vPYiUK10f50D/roLGoh85u7qJYsAqAk9/JiP4Q='; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="https://vahidinasab.github.io/sustainable-skills/energy-street/sources.html">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#032A3B" media="(prefers-color-scheme: dark)">
${THEME}
${ICON}
<link rel="stylesheet" href="../assets/pages.css">
<link rel="stylesheet" href="street.css">
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="bar">
  <div class="wrap bar-in">
    <a class="brand" href="../"><img src="../assets/logo.svg" width="28" height="28" alt="">Clean Energy Skills</a>
    <a class="btn" href="./">Back to Energy Street</a>
  </div>
</header>

<main id="main" class="wrap page es-sources">
  <p class="crumbs"><a href="../">Clean Energy Skills</a> / <a href="./">Energy Street</a> / Where the numbers come from</p>
  <h1>Where the numbers come from</h1>
  <p class="lead">Energy Street follows one house, Number 12, through six upgrades. Every number it shows is worked out from the figures on this page, and each figure says where it comes from.</p>
  <div class="note">
    <p><b>These are estimates for a typical home, not a quote for a real house.</b> Real savings depend on the house, the weather, how people live and the prices they pay. Results are rounded: energy to the nearest 100 kWh, money to the nearest £10 and carbon to the nearest 10 kg.</p>
    <p>Energy prices change every three months. These figures were last checked on ${date(A.about.updated)}.</p>
  </div>

  <h2 id="steps-h">Number 12, step by step</h2>
  <p>Energy bought and bills cover the home and the car together, for a year. Carbon is in kilograms of carbon dioxide equivalent (kg CO<sub>2</sub>e).</p>
  <div class="es-scroll" role="region" aria-labelledby="steps-h" tabindex="0">
    <table class="es-src">
      <thead><tr><th scope="col">Step</th><th scope="col">Energy bought (kWh)</th><th scope="col">Bills and fuel</th><th scope="col">Carbon (kg CO<sub>2</sub>e)</th></tr></thead>
      <tbody>${steps}
      </tbody>
    </table>
  </div>
  <p>Over the ${STEPS} upgrades, Number 12's carbon falls by ${Math.round((1 - S[STEPS].co2.total / S[0].co2.total) * 100)}%. The rest comes from the electricity it still buys, and falls as the UK's electricity gets cleaner.</p>
${A.groups.map(group).join('\n')}

  <h2 id="worked-h">Worked out from the figures above</h2>
  <div class="es-scroll" role="region" aria-labelledby="worked-h" tabindex="0">
    <table class="es-src">
      <thead><tr><th scope="col">What</th><th scope="col">Value</th><th scope="col">How</th></tr></thead>
      <tbody>${worked}
      </tbody>
    </table>
  </div>

  <h2>What we leave out</h2>
  <ul class="short">
    <li>The cost of buying and fitting each upgrade, and grants other than the Boiler Upgrade Scheme.</li>
    <li>Payments for solar power sent to the grid, because export rates vary a lot from one supplier to another.</li>
    <li>Any saving from the car powering the home (vehicle-to-home), because there is no official UK figure yet.</li>
    <li>Special heat pump tariffs, which can make a heat pump cheaper to run than the figures here.</li>
  </ul>

  <h2>How it is worked out</h2>
  <p>The sums are in <a href="model.js">model.js</a> and the figures in <a href="assumptions.json">assumptions.json</a>. Both are plain files that anyone can read and check, and the sums are tested every time they change. Nothing you do on Energy Street is saved or sent anywhere.</p>
</main>

${FOOT}
</body>
</html>
`;
if (html.includes(String.fromCharCode(8212))) throw new Error('Long dash in sources.html');   // house style: none anywhere
fs.writeFileSync(path.join(DIR, 'sources.html'), html);
console.log('Wrote energy-street/sources.html');
