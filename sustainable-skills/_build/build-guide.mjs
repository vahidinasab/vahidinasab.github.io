// Builds the user guide page (guide.html) from the user guide PDF.
// Each slide becomes a picture in assets/guide/slides/, and its words go into the page for screen readers.
// The page has a Back button and a Download PDF button, so it works inside the installed app on a phone,
// where a PDF opened on its own has no way back.
// Needs poppler (pdftoppm, pdftotext) and ImageMagick (convert). On a Mac: brew install poppler imagemagick
// Run from the sustainable-skills folder: node _build/build-guide.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PDF = 'assets/guide/clean-energy-skills-user-guide.pdf', OUT = 'assets/guide/slides';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pages = Number((execFileSync('pdfinfo', [PDF]).toString().match(/Pages:\s+(\d+)/) || [])[1]);
const DOC_TITLE = ((execFileSync('pdfinfo', [PDF]).toString().match(/Title:\s+(.+)/) || [])[1] || '').trim();
const mb = (readFileSync(PDF).length / 1048576).toFixed(1);

// Pictures: 1600 pixels wide, sharp on a phone and small enough to load quickly
const tmp = mkdtempSync(join(tmpdir(), 'guide-'));
execFileSync('pdftoppm', ['-png', '-scale-to-x', '1600', '-scale-to-y', '-1', PDF, join(tmp, 's')]);
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const pngs = readdirSync(tmp).filter((f) => f.endsWith('.png')).sort();
const sizes = pngs.map((f, i) => {
  const name = 'slide-' + String(i + 1).padStart(2, '0') + '.webp';
  execFileSync('convert', [join(tmp, f), '-quality', '80', join(OUT, name)]);
  const [w, h] = execFileSync('identify', ['-format', '%w %h', join(OUT, name)]).toString().split(' ').map(Number);
  return { name, w, h };
});
rmSync(tmp, { recursive: true, force: true });

// Words on each slide, without the footer (the name, the date and the page number)
function words(n) {
  const raw = execFileSync('pdftotext', ['-f', String(n), '-l', String(n), PDF, '-']).toString();
  return raw.split(/\n\s*\n/).map((b) => b.split('\n').map((l) => l.replace(/^\s*\/\s*/, '').trim())
    .filter((l) => l && l !== 'Clean Energy Skills' && !/^\d+$/.test(l) && !/^\d{1,2} [A-Z][a-z]+ \d{4}$/.test(l)).join(' '))
    .filter(Boolean);
}

const slides = sizes.map((s, i) => {
  const w = words(i + 1), raw = execFileSync('pdftotext', ['-f', String(i + 1), '-l', String(i + 1), PDF, '-']).toString();
  // The first slide's title runs over several lines, so it comes from the PDF's own title
  const first = (raw.split('\n').map((l) => l.replace(/^\s*\/\s*/, '').trim()).find(Boolean)) || 'Slide ' + (i + 1);
  const title = i === 0 && DOC_TITLE ? DOC_TITLE : first;
  if (w.length && w[0].indexOf(title) === 0) { w[0] = w[0].slice(title.length).trim(); if (!w[0]) w.shift(); }
  w.unshift('');
  return '<section class="sl" aria-labelledby="t' + (i + 1) + '">\n' +
    '  <h2 class="vh" id="t' + (i + 1) + '">Slide ' + (i + 1) + ' of ' + pages + ': ' + esc(title) + '</h2>\n' +
    '  <img src="' + OUT + '/' + s.name + '" width="' + s.w + '" height="' + s.h + '" alt="Picture of slide ' + (i + 1) + ': ' + esc(title) + '"' + (i ? ' loading="lazy"' : '') + ' decoding="async">\n' +
    '  <div class="vh">' + w.slice(1).map((p) => '<p>' + esc(p) + '</p>').join('') + '</div>\n</section>';
}).join('\n');

const head = readFileSync('slides.html', 'utf8').split('<style>')[0]
  .replace(/<!--[^>]*-->/, '<!-- Clean Energy Skills: user guide. © 2026 Vahid Vahidinasab. Made by _build/build-guide.mjs: edit that, not this file. -->')
  .replace(/Classroom slides \| /g, 'User guide | ')
  .replace(/Seven classroom slides for Clean Energy Skills\. Use the arrow keys to move between slides\./g, 'A short guide to Clean Energy Skills for pupils, families and teachers.')
  .replace(/slides\.html/g, 'guide.html');
if (!/User guide \| /.test(head) || /slides\.html/.test(head)) throw new Error('The page head from slides.html has changed: check build-guide.mjs');

const html = head + `<meta name="theme-color" content="#032A3B">
<style>
@font-face{font-family:"Archivo";font-weight:800;font-display:swap;src:url(fonts/archivo-latin-800-normal.woff2) format("woff2")}
@font-face{font-family:"IBM Plex Sans";font-weight:400;font-display:swap;src:url(fonts/ibm-plex-sans-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:"IBM Plex Sans";font-weight:700;font-display:swap;src:url(fonts/ibm-plex-sans-latin-700-normal.woff2) format("woff2")}
*,*::before,*::after{box-sizing:border-box}
html{scroll-padding-top:72px}
body{margin:0;background:#02202D;color:#EDF0F5;font-family:"IBM Plex Sans","Segoe UI",Arial,sans-serif;font-size:16px;line-height:1.5}
.vh{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:10px max(14px,env(safe-area-inset-right)) 10px max(14px,env(safe-area-inset-left));padding-top:max(10px,env(safe-area-inset-top));background:#032A3B;border-bottom:1px solid #1C4657}
.bar h1{flex:1;margin:0;font-family:"Archivo","Arial Narrow",Arial,sans-serif;font-weight:800;font-size:19px;letter-spacing:-.01em;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar a{min-height:44px;padding:8px 14px;border-radius:10px;border:1.5px solid #1C4657;color:#EDF0F5;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.bar a:hover{border-color:#EDF0F5}
.bar a.dl{background:#D71A20;border-color:#D71A20;color:#FFFFFF}
.bar a.dl:hover{background:#B5151A;border-color:#B5151A}
.bar :focus-visible{outline:2.5px solid #FFFFFF;outline-offset:2px}
.bar svg{width:18px;height:18px;flex:none}
main{max-width:1100px;margin:0 auto;padding:16px max(12px,env(safe-area-inset-right)) 8px max(12px,env(safe-area-inset-left));display:grid;gap:14px}
.sl img{display:block;width:100%;height:auto;border-radius:10px;background:#FFFFFF}
footer{max-width:1100px;margin:0 auto;padding:10px 16px max(28px,env(safe-area-inset-bottom));color:#B9C3CC;font-size:14px;text-align:center}
footer a{color:#FFFFFF}
@media (max-width:420px){.bar h1{font-size:17px}.bar a{padding:8px 11px}.bar .wide{display:none}}
@media print{.bar,footer{display:none}body{background:#FFFFFF}main{padding:0;gap:0}.sl{break-inside:avoid;break-after:page}.sl img{border-radius:0}}
</style>
</head>
<body>
<header class="bar">
  <a href="./" id="back"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Back<span class="vh"> to Clean Energy Skills</span></a>
  <h1>User guide</h1>
  <a class="dl" href="${PDF}" download><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg><span>PDF</span><span class="vh">: download the user guide, ${mb} MB</span></a>
</header>
<main>
${slides}
</main>
<footer>
  <p>${pages} slides. <a href="${PDF}" download>Download the PDF</a> (${mb} MB) to keep, print or share.</p>
  <p>© 2026 Professor Vahid Vahidinasab. All rights reserved. Free for pupils, families and teachers to use, print and share for education, but not for any commercial use.</p>
</footer>
<script>
// Back returns to the screen you came from in the tool. Opened from a link elsewhere, it opens the tool.
document.getElementById('back').addEventListener('click', function (e) {
  var r = document.referrer, home = location.href.replace(/guide\\.html.*$/, '');
  if (r && r.indexOf(home) === 0 && history.length > 1) { e.preventDefault(); history.back(); }
});
</script>
</body>
</html>
`;
writeFileSync('guide.html', html);
console.log('Wrote guide.html with ' + pages + ' slides, and the pictures in ' + OUT + '/.');
