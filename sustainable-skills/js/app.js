/* The screens. Each screen is a function in V that returns its title and its HTML, built from the data files.
   core.js holds the answers and the matching; this file only shows them and listens for taps.
   Addresses look like #/roadmap or #/job/solar, so the tool keeps one public address. */
(function (S) {
  'use strict';
  var D = S.data, C = S.core, esc = C.esc, money = C.money;
  // The version of these files. Change it, and the sles-build line in index.html, whenever data/ or js/ changes (see js/fresh.js).
  S.build = '2026-12-24';
  var TOOL = 'Clean Energy Skills';
  var HOME_TITLE = document.title;
  var view = document.getElementById('view'), welcome = document.getElementById('welcome');
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function ic(name) { return '<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>'; }
  var ui = { part: null, moving: !C.reducedMotion(), email: false, card: 0, last: 'welcome', focus: null, q: '', rich: false, ans: null };
  var route = { name: 'welcome', arg: '', arg2: '' };
  var QUESTIONS = [
    { title: 'Which year are you in?' },
    { title: 'What do you enjoy?' },
    { title: 'Which GCSE subjects are you taking, or thinking about?' },
    { title: 'How do you like to learn?' }
  ];

  // ---------- Small pieces used by several screens ----------
  function now() { return C.get(); }
  function demo() { return now().view !== 'mine'; }
  function pay(j) { return money(j.pay[0]) + ' to ' + money(j.pay[1]); }
  function roleTags(j) { return (j.roles || []).map(function (r) { return '<span class="tag tag-role">' + esc(D.roles[r]) + '</span>'; }).join(''); }
  function whyTags(r) { return r.im.map(function (id) { return '<span class="tag">' + esc(C.INT[id].label) + '</span>'; }).join(''); }
  // A job can be opened by its id (#/job/heatpump) or by the name used for its own page (#/job/heat-pump-engineer).
  function ranked(id) { return C.rankJobs().filter(function (r) { return r.job.id === id || C.slug(r.job.name) === id; })[0]; }
  function partsOf(id) { return D.parts.filter(function (p) { return p.who.some(function (w) { return w[1].indexOf(id) !== -1; }); }); }
  function firstUnanswered() { var m = now().mine, done = [!!m.y, m.interests.length > 0, m.s3, !!m.style], i = done.indexOf(false); return i === -1 ? 0 : i; }
  function wordsHtml(list) { return '<dl class="words">' + list.map(function (w) { return '<div><dt>' + esc(w.t) + '</dt><dd>' + esc(w.d) + '</dd></div>'; }).join('') + '</dl>'; }
  function row(icon, title, sub, href) {
    return '<a class="row" href="' + href + '"><span class="row-ic">' + ic(icon) + '</span><span class="row-t"><b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</span>' + ic('next') + '</a>';
  }
  var GUIDE = '<p class="guide"><strong>Use this to explore, then talk to your careers adviser before you choose.</strong> Courses, grades and pay can change, and this roadmap does not know your own situation. Pay and job facts checked ' + esc(D.checked) + '. <a href="#/advice">Where to get advice</a></p>';
  // The same picture file is used on every screen, so it is fetched once: the small file on phones, and on
  // tablets and laptops the file that suits the screen (the large one on sharp screens).
  var PIC_SIZES = '(max-width: 899px) 100vw, 620px';
  function picture() {
    var n = isDark() ? '-night' : '';   // a day and a night version of each file
    return '<picture><source media="(max-width: 599px)" srcset="images/home-scene' + n + '-800.jpg"><img src="images/home-scene' + n + '-800.jpg" srcset="images/home-scene' + n + '-800.jpg 800w, images/home-scene' + n + '-1344.jpg 1344w" sizes="' + PIC_SIZES + '" width="1344" height="756" alt="" decoding="async"></picture>';
  }
  // The home picture. lit: part ids to pick out. still: dots are not buttons. moving: add the moving layer.
  function scene(o) {
    o = o || {};
    var dots = D.parts.map(function (p) {
      var lit = o.lit && o.lit.indexOf(p.id) !== -1, at = ' data-x="' + p.at[0] + '" data-y="' + p.at[1] + '"';
      if (o.still) return '<span class="dot' + (lit ? ' is-lit' : '') + '"' + at + '></span>';
      // o.quiet: the same parts are listed as buttons next to the picture, so the dots stay for pointer and touch only
      return '<button type="button" class="dot' + (lit ? ' is-lit' : '') + '"' + at + ' data-part="' + p.id + '" aria-pressed="' + (ui.part === p.id) + '" aria-label="' + esc(p.name) + '"' + (o.quiet ? ' tabindex="-1" aria-hidden="true"' : '') + '></button>';
    }).join('');
    return '<div class="scene' + (o.lit ? ' has-lit' : '') + '"' + (o.still ? ' role="img" aria-label="' + esc(o.label || 'The home picture') + '"' : '') + '>' +
      picture() +
      (o.moving ? '<div class="moving" id="moving" aria-hidden="true"></div>' : '') + dots +
      (o.moving ? '<button type="button" class="pause" data-act="pause">' + ic(ui.moving ? 'pause' : 'play') + '<span>' + (ui.moving ? 'Pause' : 'Play') + '</span><span class="vh"> the moving picture</span></button>' : '') + '</div>';
  }
  function placeDots(root) {
    $all('.dot[data-x]', root).forEach(function (d) { d.style.left = d.getAttribute('data-x') + '%'; d.style.top = d.getAttribute('data-y') + '%'; });
    // The dots (and the picture itself) appear when the picture has arrived, never on an empty box.
    $all('.scene:not(.is-ready)', root).forEach(function (s) {
      var img = s.querySelector('img'), ready = function () { s.classList.add('is-ready'); };
      if (!img) return;
      if (img.complete && img.naturalWidth) ready(); else { img.addEventListener('load', ready); img.addEventListener('error', function () { s.classList.add('is-missing'); }); }
    });
  }

  // ---------- Light or dark ----------
  // The page follows the device unless the person picks light or dark. The choice is kept on this device only
  // (the one-line script at the top of index.html applies it before the page is drawn).
  var THEME_KEY = 'gcse-clean-energy-roadmap-theme', THEME_NAMES = { system: 'Same as this device', light: 'Light', dark: 'Dark' };
  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function themeChoice() { var c = document.documentElement.getAttribute('data-theme'); return c === 'light' || c === 'dark' ? c : 'system'; }
  function isDark() { var c = themeChoice(); return c === 'system' ? !!(mqDark && mqDark.matches) : c === 'dark'; }
  // The button in the top bar always switches what is on screen, light to dark or dark to light, and its icon shows
  // what it will switch to. "Same as this device" is chosen under More, Appearance.
  function showTheme() {
    var c = themeChoice(), dark = isDark(), use = document.getElementById('bar-theme-ic'), lab = document.getElementById('bar-theme-t');
    if (use) use.setAttribute('href', dark ? '#i-sun' : '#i-moon');
    if (lab) lab.textContent = dark ? 'Switch to light mode' : 'Switch to dark mode';
    $all('meta[name="theme-color"]').forEach(function (m) { var dark = c === 'system' ? /dark/.test(m.getAttribute('media') || '') : c === 'dark'; m.setAttribute('content', dark ? '#032A3B' : '#FFFFFF'); });
    $all('input[name="theme"]').forEach(function (r) { r.checked = r.value === c; });
  }
  function setTheme(c) {
    if (c === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', c);
    try { if (c === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, c); } catch (e) { /* it still applies until the page is closed */ }
    showTheme();
    if ($all('.scene', view).length) render(true);   // the home picture has a day and a night version
    announce('Appearance: ' + THEME_NAMES[c].toLowerCase() + '.');
  }
  if (mqDark) { var onScheme = function () { showTheme(); if (themeChoice() === 'system' && $all('.scene', view).length) render(true); }; if (mqDark.addEventListener) mqDark.addEventListener('change', onScheme); else if (mqDark.addListener) mqDark.addListener(onScheme); }

  // ---------- Search or ask ----------
  // One box. Typing shows the pages that match; pressing Ask (or Enter) adds a short written answer above them.
  // Answers come from js/ask.js, which reads only this guide's data on the device. The last question and answer are
  // kept in memory while the page is open, and are never saved or sent. Every piece of text is escaped before it is shown.
  function chatLink(l) { return '<a class="tag tag-link" href="' + esc(l.href) + '"' + (l.ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(l.label) + (l.ext ? '<span class="vh"> (opens in a new tab)</span>' : '') + '</a>'; }
  function chatChips(list) { return list && list.length ? '<div class="chat-chips">' + list.map(function (c) { return '<button type="button" class="chip" data-askq="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : ''; }
  function botHtml(a, tag) {
    return '<div class="msg bot"><img class="msg-av" src="assets/logo.svg" width="32" height="32" alt=""><div class="msg-b">' +
      '<span class="vh">Answer: </span>' + (tag ? '<p class="msg-tag">' + esc(tag) + '</p>' : '') +
      a.blocks.map(function (b) {
        if (b.t === 'list') return '<ul>' + b.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
        return '<p' + (b.t === 'note' ? ' class="msg-note"' : '') + '>' + esc(b.text) + '</p>';
      }).join('') +
      (a.links && a.links.length ? '<div class="tags msg-links">' + a.links.map(chatLink).join('') + '</div>' : '') + chatChips(a.chips) + '</div></div>';
  }
  function answerHtml() {
    if (!ui.ans) return '<div class="ask-try"><p class="small muted">Or try one of these:</p>' + chatChips(S.ask.examples) + '<p class="small muted">New here? <a href="#/intro">Watch the 1-minute intro</a> or <a href="guide.html">read the user guide</a>.</p></div>';
    return '<div class="chat"><div class="msg me"><p><span class="vh">You asked: </span>' + esc(ui.ans.q) + '</p></div>' + botHtml(ui.ans.a) + '</div>';
  }
  function showResults() {
    var out = searchHtml(ui.q), o = document.getElementById('search-out'), n = document.getElementById('search-n');
    if (o) o.innerHTML = out.html;
    if (n) n.textContent = out.n > 0 ? out.n + (out.n === 1 ? ' matching page' : ' matching pages') : '';
  }
  function showAnswer(scroll) {
    var box = document.getElementById('ask-out');
    if (!box) return;
    box.innerHTML = answerHtml();
    var clear = document.getElementById('ask-clear'); if (clear) clear.hidden = !ui.ans;
    if (scroll && ui.ans && box.scrollIntoView) box.scrollIntoView({ block: 'nearest', behavior: C.reducedMotion() ? 'auto' : 'smooth' });
  }
  function ask(question) {
    question = String(question || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!question) return;
    ui.q = question;
    ui.ans = { q: question, a: S.ask.answer(question) };
    var box = document.getElementById('search-q'); if (box && box.value !== question) box.value = question;
    showResults();
    showAnswer(true);
  }

  // ---------- Search ----------
  // Looks through the jobs, GCSE topics and subjects, the parts of the home, the words explained and the screens.
  var searchItems = null, GROUPS = ['Jobs', 'GCSE topics', 'GCSE subjects', 'The home', 'Words explained', 'Screens'];
  function searchIndex() {
    if (searchItems) return searchItems;
    var items = [], add = function (g, title, body, o) { o = o || {}; items.push({ g: g, t: title, sub: o.sub || '', href: o.href || '', jobs: o.jobs || null, k: (title + ' ' + (body || '') + ' ' + (o.sub || '')).toLowerCase() }); };
    D.jobs.forEach(function (j) { add('Jobs', j.name, [j.what, j.day, (j.skills || []).join(' '), j.alt, j.routes.map(function (r) { return r.k + ' ' + r.v; }).join(' '), D.entry && D.entry[j.id] ? 'gcses grades entry requirements ' + D.entry[j.id].routes.map(function (r) { return r.items.join(' '); }).join(' ') : ''].join(' '), { href: '#/job/' + j.id, sub: pay(j) + ' a year' }); });
    D.topics.forEach(function (x) { add('GCSE topics', x.t, [x.q, C.SUBJ[x.s].name].join(' '), { sub: C.SUBJ[x.s].name + ': ' + x.use, jobs: x.jobs }); });
    D.subjects.forEach(function (s) { var n = D.topics.filter(function (x) { return x.s === s.id; }).length; add('GCSE subjects', s.name, s.short, { href: 'subjects/' + C.slug(s.name) + '.html', sub: n + (n === 1 ? ' topic' : ' topics') + ' that clean energy jobs use' }); });
    D.parts.forEach(function (x) { add('The home', x.name, x.what + ' ' + (x.short || ''), { href: '#/home/' + x.id, sub: 'A part of the home picture' }); });
    D.words.forEach(function (w) { add('Words explained', w.t, '', { sub: w.d }); });
    [['Your timeline', 'key dates options deadlines when', '#/dates', 'Key dates for your year group'], ['What to do next', 'steps parents carers', '#/next', 'Steps for this school year'], ['Near you', 'local area colleges greater manchester scotland wales northern ireland england', '#/near', 'Courses and help where you live'],
      ['Good to know', 'education until 18 new courses v levels vocational', '#/gtk', 'Staying in education until 18, and new courses'], ['Official careers advice', 'careers adviser help advice', '#/advice', 'Free services in each UK nation'], ['Teacher mode', 'classroom activity lesson slides worksheet poster teachers', '#/teacher', 'Run the 20-minute activity'], ['Watch the 1-minute intro', 'video intro introduction film watch', '#/intro', 'A short video about the tool, with captions'], ['User guide', 'guide user manual pdf download overview help how to use instructions', 'guide.html', 'A short guide to the tool'],
      ['For families', 'parents carers pay ways in', '#/families', 'Pay, ways in and what to ask the school'], ['A page for families', 'parents carers options year 9 print share pay ways in', 'families/', 'Pay and ways in for every job, to read or print'], ['All the jobs', 'jobs list pay compare', '#/jobs', 'Every job, with pay'], ['Share this tool', 'qr code link', '#/share', 'QR code and link'], ['About this guide and sources', 'sources research article', '#/about', ''],
      ['Privacy', 'privacy data cookies', 'privacy.html', ''], ['Accessibility statement', 'accessibility', 'accessibility.html', '']].forEach(function (s) { add('Screens', s[0], s[1], { href: s[2], sub: s[3] }); });
    return (searchItems = items);
  }
  function marked(text, words) {
    // The text is escaped piece by piece, so nothing from the search box is ever written into the page as HTML.
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'ig');
    return String(text).split(re).map(function (part, i) { return i % 2 ? '<mark>' + esc(part) + '</mark>' : esc(part); }).join('');
  }
  // Small words that say nothing about what someone is looking for, so a typed question still finds pages.
  var SKIP = ' a an and are about be can could do does for from get go how i in is it me my of on or s should so the to what whats when where which who why will with would you your am im ';
  function searchHtml(q) {
    var typed = String(q || '').trim(), all = typed.toLowerCase().replace(/[^a-z0-9\u00a3]+/g, ' ').split(' ').filter(Boolean);
    var words = all.filter(function (w) { return SKIP.indexOf(' ' + w + ' ') === -1; }), some = false;
    if (!words.length) words = all;
    if (typed.length < 2 || !words.length) return { n: -1, html: '<p class="muted">Type two or more letters to find pages. Try solar, maths or apprenticeship.</p>' };
    var hits = searchIndex().filter(function (it) { return words.every(function (w) { return it.k.indexOf(w) !== -1; }); });
    if (!hits.length && words.length > 1) {
      // No page has every word: show the pages with the most of them (words of three or more letters).
      var scored = searchIndex().map(function (it) { return { it: it, n: words.filter(function (w) { return w.length > 2 && it.k.indexOf(w) !== -1; }).length }; }).filter(function (x) { return x.n; });
      var top = scored.reduce(function (m, x) { return Math.max(m, x.n); }, 0);
      hits = scored.filter(function (x) { return x.n === top; }).map(function (x) { return x.it; }); some = hits.length > 0;
    }
    if (!hits.length) {
      if (ui.ans && ui.ans.q === typed) return { n: 0, html: '' };   // the written answer above is enough
      return { n: 0, html: '<div class="note"><p><strong>No pages found for \u201c' + esc(typed) + '\u201d.</strong> Try a shorter word, press Ask for a written answer, or look through <a href="#/jobs">all the jobs</a>.</p></div>' };
    }
    var rank = function (it) { var tl = it.t.toLowerCase(); return tl.indexOf(words[0]) === 0 ? 0 : words.every(function (w) { return tl.indexOf(w) !== -1; }) ? 1 : 2; };
    var shown = words.filter(function (w) { return w.length > 1; });
    if (!shown.length) shown = words;
    var html = (some ? '<p class="muted small">No page has all of your words. These have the most of them.</p>' : '') + GROUPS.map(function (g) {
      var list = hits.filter(function (it) { return it.g === g; }).sort(function (a, b) { return rank(a) - rank(b); }), more = Math.max(0, list.length - 8);
      if (!list.length) return '';
      return '<section class="s-group"><h2>' + g + ' <span class="count">' + list.length + '</span></h2><div class="rows">' + list.slice(0, 8).map(function (it) {
        var body = '<span class="row-t"><b>' + marked(it.t, shown) + '</b>' + (it.sub ? '<span>' + marked(it.sub, shown) + '</span>' : '') + '</span>';
        if (it.href) return '<a class="row" href="' + it.href + '">' + body + ic('next') + '</a>';
        return '<div class="row s-note">' + body + (it.jobs ? '<div class="tags">' + it.jobs.map(function (id) { return '<a class="tag tag-link" href="#/job/' + id + '">' + esc(C.JOB[id].name) + '</a>'; }).join('') + '</div>' : '') + '</div>';
      }).join('') + '</div>' + (more ? '<p class="muted small">And ' + more + ' more. Keep typing to narrow it down.</p>' : '') + '</section>';
    }).join('');
    return { n: hits.length, html: html };
  }
  // The article this tool grew out of (title and address are in data/guide.js).
  function articleCard() {
    var c = D.config;
    if (!c.articleUrl || !c.articleTitle) return '';
    return '<a class="art" href="' + esc(c.articleUrl) + '" target="_blank" rel="noopener">' + ic('news') + '<span class="art-k">The article behind this tool</span><b>' + esc(c.articleTitle) + '</b><span class="art-go">Read it in The Conversation<span class="vh"> (opens in a new tab)</span></span></a>';
  }

  // ---------- Subjects joined to jobs by lines ----------
  // Each line means the job uses at least one topic from that subject. Tapping a subject or a job traces its lines.
  function dotMap() {
    var item = function (type, id, label) { return '<li><button type="button" class="dm-item" data-dm="' + type + '" data-id="' + id + '" aria-pressed="false"><span class="dm-dot" aria-hidden="true"></span><span class="dm-label">' + esc(label) + '</span></button></li>'; };
    return '<div class="dotmap" id="dotmap"><svg class="dm-lines" id="dm-lines" aria-hidden="true" focusable="false"></svg>' +
      '<ul class="dm-col dm-left" aria-label="Subjects">' + C.chosenSubjects().map(function (s) { return item('subject', s, C.subjLabel(s)); }).join('') + '</ul>' +
      '<ul class="dm-col dm-right" aria-label="Jobs that fit">' + now().top.map(function (r) { return item('job', r.job.id, r.job.name); }).join('') + '</ul></div>';
  }
  function mapLinks(f) {
    return C.edges().filter(function (e) { return f.type === 'job' ? e.j === f.id : e.s === f.id; }).map(function (e) { return f.type === 'job' ? C.subjLabel(e.s) : C.JOB[e.j].name; });
  }
  function drawMap() {
    var map = document.getElementById('dotmap'), svg = document.getElementById('dm-lines');
    if (!map || !svg) return;
    var box = map.getBoundingClientRect(), top = now().top, subs = C.chosenSubjects(), f = ui.focus;
    if (!box.width) return;
    var valid = f && ((f.type === 'job' && top.some(function (r) { return r.job.id === f.id; })) || (f.type === 'subject' && subs.indexOf(f.id) !== -1));
    if (!valid) f = ui.focus = top.length ? { type: 'job', id: top[0].job.id } : null;
    svg.setAttribute('viewBox', '0 0 ' + box.width.toFixed(1) + ' ' + box.height.toFixed(1));
    var pos = {}, items = $all('.dm-item', map);
    items.forEach(function (b) {
      var d = b.querySelector('.dm-dot').getBoundingClientRect();
      pos[b.getAttribute('data-dm') + ':' + b.getAttribute('data-id')] = { l: d.left - box.left, r: d.right - box.left, y: d.top - box.top + d.height / 2 };
    });
    var linked = {}, cold = '', hot = '';
    C.edges().forEach(function (e) {
      var p1 = pos['subject:' + e.s], p2 = pos['job:' + e.j];
      if (!p1 || !p2) return;
      var isHot = !!f && ((f.type === 'job' && f.id === e.j) || (f.type === 'subject' && f.id === e.s));
      if (isHot) { linked['subject:' + e.s] = true; linked['job:' + e.j] = true; }
      var x1 = p1.r + 3, x2 = p2.l - 3, mid = (x1 + x2) / 2, w = (isHot ? 2.75 : 1.25) + (e.n > 1 ? 0.75 : 0);
      var path = '<path' + (isHot ? ' class="hot"' : '') + ' stroke-width="' + w + '" d="M' + x1.toFixed(1) + ' ' + p1.y.toFixed(1) + ' C' + mid.toFixed(1) + ' ' + p1.y.toFixed(1) + ' ' + mid.toFixed(1) + ' ' + p2.y.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + p2.y.toFixed(1) + '"/>';
      if (isHot) hot += path; else cold += path;
    });
    svg.innerHTML = cold + hot;
    items.forEach(function (b) {
      var k = b.getAttribute('data-dm') + ':' + b.getAttribute('data-id'), on = !!f && b.getAttribute('data-dm') === f.type && b.getAttribute('data-id') === f.id;
      b.classList.toggle('is-focus', on); b.classList.toggle('is-dim', !!f && !on && !linked[k]); b.setAttribute('aria-pressed', String(on));
    });
  }

  // ---------- Content blocks ----------
  function jobCard(r, i, n) {
    var j = r.job;
    return '<article class="job-card"><p class="jc-n">' + (i + 1) + ' of ' + n + '</p><div class="tags">' + roleTags(j) + '</div><h3>' + esc(j.name) + '</h3><p class="jc-pay"><b>' + pay(j) + '</b> a year</p><p class="jc-what">' + esc(j.what) + '</p>' +
      (whyTags(r) ? '<div class="tags">' + whyTags(r) + '</div>' : '') + '<a class="btn btn-line" href="#/job/' + j.id + '">See this job<span class="vh">: ' + esc(j.name) + '</span></a></article>';
  }
  // What GCSEs do I need: the entry requirements from the job's official profile (data/entry.js), word for word.
  function entryHtml(j) {
    var e = D.entry && D.entry[j.id];
    if (!e) return '';
    var from = e.profile === j.name ? 'job profile' : 'profile for ' + e.profile.charAt(0).toLowerCase() + e.profile.slice(1);
    var body = e.routes.length ? e.routes.map(function (r) {
      return '<p class="entry-r"><b>' + esc(r.k) + ':</b> ' + esc(r.lead) + '</p>' + (r.items.length ? '<ul class="entry-l">' + r.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' : '');
    }).join('') : '<p>The official job profile does not list entry requirements for this job.</p>';
    var all = e.routes.map(function (r) { return r.items.join(' '); }).join(' ');
    var open = /no specific qualifications/i.test(all), gcse = /GCSE/.test(all), alev = /A levels?/.test(all);
    var top = open ? '<p class="note entry-n"><strong>One way in has no set grades:</strong> a foundation apprenticeship. The other ways in are listed below.</p>' : '';
    var help = (gcse ? '<p class="muted small">“Grades 9 to 4” means a grade 4 or higher. “Or equivalent” means another qualification at the same level.</p>' : '') +
      (alev && !gcse ? '<p class="muted small">This profile lists what you need after your GCSEs. Ask your school or college which GCSE grades their A level courses ask for.</p>' : '') +
      '<p class="muted small">Grades lower than you hoped? These are the usual requirements, not a closed door. If you do not get a grade 4 in English or maths, you keep studying it after 16. Talk to your careers adviser about your own situation.</p>';
    return '<h2 class="label">What GCSEs do I need?</h2>' + top + body + help + '<p class="muted small">From the official ' + esc(from) + ', checked ' + esc(D.entryChecked) + '.</p>';
  }
  // A pathway: a picture of four steps from school into the job, the same for everyone, then courses and contacts
  // for the area the pupil chooses (data/pathways.js). Only some jobs have one.
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function monthYear(iso) { var m = /^(\d{4})-(\d{2})/.exec(iso || ''); return m ? MONTHS[+m[2] - 1] + ' ' + m[1] : ''; }
  // The areas, as on Near you. The choice is saved on this device only (C.setArea).
  var AREAS = [['gm', 'Greater Manchester'], ['eng', 'Somewhere else in England'], ['sco', 'Scotland'], ['wal', 'Wales'], ['ni', 'Northern Ireland']];
  function areaIn(a) { return a === 'eng' ? 'for England' : 'in ' + D.nearNames[a]; }
  function areaChooser(labelId) {
    var a = now().area;
    return '<div class="choices area-choices" role="radiogroup" aria-labelledby="' + labelId + '">' + AREAS.map(function (o) { return '<label class="choice"><input type="radio" name="area" value="' + o[0] + '"' + (a === o[0] ? ' checked' : '') + '><span class="c-body">' + o[1] + '</span></label>'; }).join('') + '</div>' +
      (D.config.locate ? '<p class="loc-row"><button type="button" class="btn btn-line btn-s" data-act="locate">' + ic('pin') + 'Use my location</button><span class="muted small">Your device asks you first. Your location stays on this device and is not saved.</span></p><p class="status" id="loc-status" role="status"></p>' : '');
  }
  function pathwayMap(pw, j) {
    return '<ol class="pw-map">' + pw.steps.map(function (s, i) {
      return '<li class="pw-stop"><span class="pw-dot" aria-hidden="true">' + (i + 1) + '</span><div class="pw-stop-t"><p class="pw-name"><span class="vh">Step ' + (i + 1) + ': </span>' + esc(s.name) + '</p><p>' + esc(s.does) + '</p>' +
        '<p class="pw-get">' + ic('check') + '<span><span class="vh">What you get: </span>' + esc(s.get) + '</span></p></div></li>';
    }).join('') + '</ol><p class="pw-goal" aria-hidden="true">' + ic('jobs') + esc(j.name) + '</p>';
  }
  // A job with no researched pathway still gets the area's own careers and apprenticeship services.
  function thinLocal(j, area) {
    if (!area) return '<p class="pw-empty">Choose where you live to see who can help near you.</p>';
    var list = (D.near[area] || []).filter(function (n) { return /career|apprentice|college/i.test(n.kind); });
    return '<h3 class="pw-local-h">Who to ask ' + esc(areaIn(area)) + '</h3><ul class="pw-list">' + list.map(function (n) {
      return '<li class="pw-item"><a href="' + esc(n.url) + '" target="_blank" rel="noopener"><b>' + esc(n.name) + '</b><span class="vh"> (opens in a new tab)</span></a><p>' + esc(n.what) + '</p></li>';
    }).join('') + '<li class="pw-item"><b>Your school careers adviser</b><p>Ask about ways into work as ' + esc(aAn(j.name)) + ' near you, and which local colleges and employers to look at.</p></li></ul>' +
      '<p class="small muted">These are general services, not checked for this job. This job does not have a full local pathway in this guide yet.</p>';
  }
  function aAn(name) { return (/^[aeiou]/i.test(name) ? 'an ' : 'a ') + (/^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name); }
  function pathwayLocal(j, area, print) {
    var pw = D.pathways && D.pathways[j.id];
    if (!pw) return print ? '' : thinLocal(j, area);
    if (!area) return print ? '' : '<p class="pw-empty">Choose where you live to see courses and who to ask for each step.</p>';
    var list = pw.entries.filter(function (e) { return e.areas.indexOf(area) !== -1; }), name = D.nearNames[area];
    var near = print ? 'Near you, in the tool,' : '<a href="#/near">Near you</a>';
    if (!list.length) return '<h3 class="pw-local-h">Courses and who to ask ' + esc(areaIn(area)) + '</h3><p>This guide does not have courses ' + esc(areaIn(area)) + ' yet. Your school careers adviser can help with each step, and ' + near + ' lists careers services ' + esc(areaIn(area)) + '.</p>';
    var newest = list.map(function (e) { return e.checked; }).sort().pop();
    var ext = function (url, text) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + text + '<span class="vh"> (opens in a new tab)</span></a>'; };
    var steps = pw.steps.map(function (s, i) {
      var items = list.filter(function (e) { return e.step === i + 1; }).map(function (e) {
        return '<li class="pw-item">' + ext(e.url, '<b>' + esc(e.title) + '</b>') + '<p>' + esc(e.desc) + '</p>' +
          '<p class="pw-meta"><span class="tag">' + esc(e.area) + '</span><span class="tag tag-type">' + esc(e.type.charAt(0).toUpperCase() + e.type.slice(1)) + '</span></p>' +
          '<p class="small muted">Source: ' + e.source.map(function (x) { return ext(x.url, esc(x.label)); }).join('; ') + '</p></li>';
      }).join('');
      return '<li class="pw-step"><h4><span class="pw-n" aria-hidden="true">' + (i + 1) + '</span><span class="vh">Step ' + (i + 1) + ': </span>' + esc(s.name) + '</h4>' +
        (items ? '<ul class="pw-list">' + items + '</ul>' : '<p class="pw-list pw-none">Your school careers leader can help with this step.</p>') + '</li>';
    }).join('');
    return '<h3 class="pw-local-h">Courses and who to ask ' + esc(areaIn(area)) + '</h3><p class="small muted">Local links checked ' + esc(monthYear(newest)) + '. Each link goes to the organisation’s own page.' +
      (pw.notes && pw.notes[area] ? ' ' + esc(pw.notes[area]).replace('Near you', near) : '') + '</p><ol class="pw-steps">' + steps + '</ol>';
  }
  // Above a pathway: the test note until a careers adviser has checked it for this area, then who checked it and when.
  function pathwayNote(id, a) {
    var n = C.pathwayNote(id, a);
    if (!n) return '';
    return n.ok ? '<p class="pw-ok">' + ic('check') + '<span>' + esc(n.ok) + '</span></p>' :
      '<div class="pw-test" role="note">' + ic('info') + '<p><strong>' + esc(n.test.lead) + '</strong> ' + esc(n.test.text) + '</p></div>';
  }
  function pathwayHtml(j, print) {
    var pw = D.pathways && D.pathways[j.id];
    if (!pw) return print ? '' : '<section class="pathway" aria-labelledby="pw-h"><h2 id="pw-h">Help near you</h2><div class="pw-where"><h3 id="pw-where-h">Where do you live?</h3><p class="small muted">Choose your area to see who can help. It is saved on this device only.</p>' + areaChooser('pw-where-h') + '</div><div class="pw-local" id="pw-local" data-job="' + j.id + '">' + thinLocal(j, now().area) + '</div></section>';
    return '<section class="pathway" aria-labelledby="pw-h"><h2 id="pw-h">Your pathway into this job</h2>' +
      '<div class="pw-note"' + (print ? '' : ' id="pw-note"') + '>' + pathwayNote(j.id, now().area) + '</div><p class="small muted">' + pw.steps.length + ' steps from school into the job, and what each one gets you.</p>' + pathwayMap(pw, j) +
      (print ? '' : '<div class="pw-where"><h3 id="pw-where-h">Where do you live?</h3><p class="small muted">Choose your area to see courses and who to ask for each step. It is saved on this device only.</p>' + areaChooser('pw-where-h') + '</div>') +
      '<div class="pw-local" id="pw-local" data-job="' + j.id + '">' + pathwayLocal(j, now().area, print) + '</div>' +
      (print ? '' : '<p class="small muted">For help choosing, talk to your school careers leader.</p>') + '</section>';
  }
  // ---------- Your route: dated stops from the pupil's year to one job (C.routeFor in core.js) ----------
  function out(url, html) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + html + '<span class="vh"> (opens in a new tab)</span></a>'; }
  function wayList(routes) { return '<ul class="rt-ways">' + routes.map(function (x) { return '<li><span class="tag tag-type">' + esc(x.k) + '</span><span>' + esc(x.v) + '</span></li>'; }).join('') + '</ul>'; }
  function routeLinks(s, rt, open) {
    if (!s.links.length) return '';
    var n = s.links.length;
    return '<details class="rt-more"' + (open ? ' open' : '') + '><summary>' + n + (n === 1 ? ' link ' : ' links ') + esc(areaIn(rt.area)) + '</summary><ul class="rt-links">' + s.links.map(function (e) {
      return '<li>' + out(e.url, '<b>' + esc(e.title) + '</b>') + '<p>' + esc(e.desc) + '</p><p class="pw-meta"><span class="tag">' + esc(e.area) + '</span><span class="tag tag-type">' + esc(e.type.charAt(0).toUpperCase() + e.type.slice(1)) + '</span></p></li>';
    }).join('') + '</ul></details>';
  }
  function routeStop(s, rt) {
    var here = s.id === 'now' || (s.id === 'apply' && rt.dated && rt.year === 11), h = '';
    if (s.id === 'job') h = '<p class="rt-pay"><b>' + pay(rt.job) + '</b> a year</p><p class="small muted">From starting pay to experienced.</p><p>' + esc(s.lead) + '</p>';
    else h = '<p>' + esc(s.lead) + '</p>';
    if (s.entry && s.entry.length) h += '<div class="rt-need"><p class="label">What you usually need</p>' + s.entry.map(function (r) {
      return '<p><b>' + esc(r.k) + ':</b> ' + esc(r.lead) + '</p>' + (r.items.length ? '<ul>' + r.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' : '');
    }).join('') + '<p class="small muted">From the official job profile, checked ' + esc(D.entryChecked) + '. “Grades 9 to 4” means a grade 4 or higher.</p></div>';
    if (s.routes && s.routes.length) h += wayList(s.routes);
    if (s.wage) h += '<p class="rt-wage">' + ic('check') + '<span><b>Apprentices are paid while they train.</b> At 16 to 18 the legal minimum is ' + wage(s.wage.rate) + ' an hour (' + wage(s.wage.next) + ' from ' + esc(s.wage.nextFrom) + '). Employers can pay more. Source: ' + out(s.wage.url, esc(s.wage.label)) + '.</span></p>';
    h += routeLinks(s, rt, here);
    return '<li class="rt-stop' + (here ? ' is-now' : '') + (s.id === 'job' ? ' is-goal' : '') + '"><span class="rt-dot" aria-hidden="true">' + (s.id === 'job' ? ic('jobs') : '') + '</span><div class="rt-body"><p class="rt-when">' + esc(s.when) + '</p><h2>' + esc(s.title) + '</h2>' + h + '</div></li>';
  }
  function wage(n) { return '£' + n.toFixed(2); }
  // Live openings: real apprenticeship vacancies and job adverts, on the official services.
  function openings(rt) {
    var j = rt.job, v = rt.vacancy, a = rt.ads;
    return '<section class="rt-open" aria-labelledby="rt-open-h"><h2 id="rt-open-h">See what is out there now</h2><p>Real adverts show what employers ask for and what they pay. ' + (rt.own ? 'Most people apply in their exam year, but looking now tells you what to aim for.' : rt.year === 11 ? 'Year 11 is the year to apply for apprenticeships that start after your GCSEs.' : 'Most people apply in Year 11, but looking now tells you what to aim for.') + '</p><div class="near-list">' +
      (v ? '<a class="near-card" href="' + esc(v.url) + '" target="_blank" rel="noopener"><span class="kicker">Apprenticeships</span><b>' + esc(v.title) + '<span class="vh"> (opens in a new tab)</span></b><span>' + esc(v.desc) + '</span></a>'
         : '<div class="near-card is-off"><span class="kicker">Apprenticeships</span><b>Choose where you live</b><span>Pick your area above to get the official apprenticeship search for your part of the UK.</span></div>') +
      (a ? '<a class="near-card" href="' + esc(a.url) + '" target="_blank" rel="noopener"><span class="kicker">Jobs</span><b>' + esc(a.name) + '<span class="vh"> (opens in a new tab)</span></b><span>' + esc(a.what) + ' Search for “' + esc(C.lower(j.name)) + '” to see adverts near you.</span></a>' : '') +
      '</div></section>';
  }
  function planHtml(id) {
    var items = C.planFor(id), done = C.planDone(id), n = items.filter(function (i) { return done[i.id]; }).length;
    return '<section class="rt-plan" aria-labelledby="rt-plan-h"><h2 id="rt-plan-h">Your plan for this term</h2><p class="small muted">Tick each one when you have done it. Your ticks are saved on this device only.</p><ul class="plan">' + items.map(function (i) {
      var t = i.html || esc(i.text), link = i.url ? out(i.url, 'Open') : i.href ? '<a href="' + i.href + '">Open</a>' : '';
      return '<li><label class="plan-i"><input type="checkbox" name="plan" value="' + i.id + '" data-job="' + id + '"' + (done[i.id] ? ' checked' : '') + '><span>' + t + '</span></label>' + (link ? '<span class="plan-go">' + link + '</span>' : '') + '</li>';
    }).join('') + '</ul><p class="plan-n" id="plan-n" role="status">' + planCount(n, items.length) + '</p></section>';
  }
  function planCount(n, of) { return n === of ? 'All ' + of + ' done. Take this page to your careers adviser.' : n + ' of ' + of + ' done.'; }
  // The route's job chooser: the four jobs on the roadmap, and the job being shown if it is another one.
  function routeJobs(id, act) {
    var list = now().top.map(function (r) { return r.job; });
    if (list.every(function (j) { return j.id !== id; }) && C.JOB[id]) list = [C.JOB[id]].concat(list);
    return '<div class="chips rt-jobs" role="group" aria-label="Choose a job">' + list.map(function (j) {
      return act ? '<button type="button" class="chip" data-act="routejob" data-arg="' + j.id + '" aria-pressed="' + (j.id === id) + '">' + esc(j.name) + '</button>'
        : '<a class="chip" href="#/route/' + j.id + '"' + (j.id === id ? ' aria-current="true"' : '') + '>' + esc(j.name) + '</a>';
    }).join('') + '</div>';
  }
  // The small route on the roadmap: one line per stop, for one of the four jobs.
  function routeStrip() {
    var top = now().top, id = top.some(function (r) { return r.job.id === ui.routeJob; }) ? ui.routeJob : top[0].job.id, rt = C.routeFor(id);
    return '<section class="rt-card" aria-labelledby="rt-card-h"><h2 id="rt-card-h">' + (demo() ? 'This pupil’s route to a job' : 'Your route to a job') + '</h2><p class="muted small">' + (rt.dated ? 'The steps from Year ' + rt.year + ' to the job, with ' + (demo() ? 'the' : 'your') + ' dates.' : rt.own ? 'The steps to the job. Ask your school for your own dates.' : 'Choose your year group in question 1 to see your dates.') + ' Pick a job to see its route.</p>' + routeJobs(id, true) +
      '<ol class="rt-mini">' + rt.stops.map(function (s) {
        return '<li class="' + (s.id === 'now' || (s.id === 'apply' && rt.dated && rt.year === 11) ? 'is-now' : '') + (s.id === 'job' ? ' is-goal' : '') + '"><span class="rt-when">' + esc(s.when) + '</span><span class="rt-what">' + esc(s.short) + (s.id === 'job' ? '<span class="rt-sub">' + pay(rt.job) + ' a year</span>' : '') + '</span></li>';
      }).join('') + '</ol><a class="btn" href="#/route/' + id + '">See the full route<span class="vh"> to ' + esc(rt.job.name) + '</span></a></section>';
  }
  // Job pathways for the chosen area, on Near you: a short list of links, A to Z
  function nearPaths() {
    var a = now().area;
    if (!a || !D.pathways) return '';
    var jobs = Object.keys(D.pathways).filter(function (id) { return C.JOB[id] && D.pathways[id].entries.some(function (e) { return e.areas.indexOf(a) !== -1; }); })
      .map(function (id) { return C.JOB[id]; }).sort(function (x, y) { return x.name < y.name ? -1 : 1; });
    if (!jobs.length) return '';
    var t = D.pathwayTest, open = jobs.filter(function (j) { return !C.pathwayCheck(j.id, a); });
    return '<h2 class="label">Job pathways ' + esc(areaIn(a)) + '</h2><p class="small muted">' + (jobs.length === 1 ? 'This job has' : 'Each of these ' + jobs.length + ' jobs has') +
      ' four steps from school into the job, with courses and who to ask ' + esc(areaIn(a)) + '.' + (t && open.length ? ' ' + esc(open.length === jobs.length ? t.near : t.nearSome) : '') +
      (open.length < jobs.length ? ' A tick means a careers adviser has checked the pathway ' + esc(areaIn(a)) + '.' : '') + '</p><ul class="near-paths">' + jobs.map(function (j) {
      var ok = C.pathwayCheck(j.id, a);
      return '<li><a href="#/job/' + j.id + '"><span>' + esc(j.name) + (ok ? '<span class="near-ok">' + ic('check') + '<span class="vh">, checked by a careers adviser</span></span>' : '') + '</span>' + ic('next') + '</a></li>';
    }).join('') + '</ul>';
  }
  // After the area changes: tick it everywhere, and redraw what depends on it
  function areaChanged() {
    var a = now().area;
    $all('input[name="area"]').forEach(function (i) { i.checked = i.value === a; });
    var nl = document.getElementById('near-list'); if (nl) nl.innerHTML = nearList();
    var np = document.getElementById('near-paths'); if (np) np.innerHTML = nearPaths();
    var pl = document.getElementById('pw-local'); if (pl && C.JOB[pl.getAttribute('data-job')]) pl.innerHTML = pathwayLocal(C.JOB[pl.getAttribute('data-job')], a);
    var pn = document.getElementById('pw-note'); if (pn && pl) pn.innerHTML = pathwayNote(pl.getAttribute('data-job'), a);
  }
  // Use my location: the device's location picks the nearest town in data/places.js (loaded only now) and so an area.
  // The location is used here and then thrown away: it is never saved or sent anywhere. Only the area is saved.
  function areaAt(lat, lon) {
    var best = null, bd = Infinity, k = Math.cos(lat * Math.PI / 180);
    D.places.forEach(function (p) { var dy = (p[0] - lat) * 111.2, dx = (p[1] - lon) * 111.2 * k, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = p; } });
    return best && best[2] !== 'out' && Math.sqrt(bd) <= 50 ? best[2] : '';
  }
  function loadPlaces(done) {
    if (D.places) return done(true);
    var sc = document.createElement('script');
    sc.src = 'data/places.js'; sc.onload = function () { done(!!D.places); }; sc.onerror = function () { done(false); };
    document.head.appendChild(sc);
  }
  function jobBody(r) {
    var j = r.job, why = whyTags(r), words = C.wordsIn(C.routeText(j));
    var tl = C.jobTopics(r).map(function (t) { return '<li><b>' + esc(C.topicSubject(t)) + '</b> ' + esc(t.t) + '</li>'; }).join('');
    var where = [];
    D.parts.forEach(function (p) { p.who.forEach(function (w) { if (w[1].indexOf(j.id) === -1) return; var k = (D.partDoes && D.partDoes[w[0]]) || w[0], g = where.filter(function (x) { return x.k === k; })[0]; if (!g) where.push(g = { k: k, v: [] }); g.v.push(p.name); }); });
    var full = !!(D.pathways && D.pathways[j.id]);   // a full pathway leads the page; the short "Help near you" box comes after the job itself
    return '<p class="lead-s">' + esc(j.what) + '</p><p class="rt-cta"><a class="btn" href="#/route/' + j.id + '">' + ic('route') + (demo() ? 'See the route into this job' : 'See your route into this job') + '</a></p>' + (full ? pathwayHtml(j) : '') + '<div class="job-cols' + (where.length ? '' : ' no-aside') + '"><div class="job-a flow">' +
      (why ? '<h2 class="label">Why it fits</h2><div class="tags">' + why + '</div>' : '') +
      (j.day ? '<h2 class="label">A day might include</h2><p>' + esc(j.day.charAt(0).toUpperCase() + j.day.slice(1)) + '</p>' : '') +
      (j.skills ? '<h2 class="label">Skills you use</h2><div class="tags">' + j.skills.map(function (s) { return '<span class="tag tag-skill">' + esc(s) + '</span>'; }).join('') + '</div>' : '') +
      C.storyHtml(j.id) + (full ? '' : pathwayHtml(j)) + '</div>' +
      (where.length ? '<div class="job-b flow"><h2 class="label">Around the home</h2>' + scene({ lit: partsOf(j.id).map(function (p) { return p.id; }), still: true, small: true, label: 'The home picture, with dots showing where this job works' }) + '<ul class="plain where">' + where.map(function (g) { return '<li><b>' + esc(g.k) + ':</b> ' + esc(g.v.join(', ')) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="job-c flow">' + (tl ? '<h2 class="label">GCSE topics it uses</h2><ul class="plain">' + tl + '</ul>' : '') +
      '<h2 class="label">Ways in</h2><ul class="plain">' + j.routes.map(function (x) { return '<li><b>' + esc(x.k) + ':</b> ' + esc(x.v) + '</li>'; }).join('') + '</ul>' +
      (words.length ? '<details class="fold"><summary>What do these words mean?</summary>' + wordsHtml(words) + '</details>' : '') +
      entryHtml(j) +
      '<p class="links"><a href="' + j.url + '" target="_blank" rel="noopener">Full job profile<span class="vh"> for ' + esc(j.name) + '</span></a>' + (j.alt ? ' <span class="muted small">' + esc(j.alt) + '</span>' : '') + '<a href="jobs/' + C.slug(j.name) + '.html">This job on its own page</a></p></div></div>';
  }
  function datesList() {
    var items = C.timelineItems();
    if (!items.length) return '<p class="muted">Choose your year group in question 1 to see your dates.</p>';
    return '<ol class="dates">' + items.map(function (it) { return '<li class="' + (it.cls || '') + '"><span class="d-when">' + esc(it.date) + '</span><span class="d-what">' + esc(it.title) + '</span><span class="d-more">' + esc(it.detail) + '</span></li>'; }).join('') + '</ol>';
  }
  function nextList() {
    var st = now().state, list = st.y ? D.next[st.y] : ['Choose your year group in question 1 to see steps for this year.'];
    return '<ul class="ticks">' + list.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
  }
  function parentsList() { return '<ul class="ticks">' + D.parents.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; }
  function topicsBlock() {
    var st = now().state, subs = C.chosenSubjects();
    var order = subs.filter(function (s) { return !C.SUBJ[s].core; }).concat(subs.filter(function (s) { return C.SUBJ[s].core; }));
    return order.map(function (s, i) {
      var list = D.topics.filter(function (t) { return t.s === s && (!t.triple || st.sci === 'separate'); });
      if (!list.length) return '';
      var src = '<a href="' + C.SUBJ[s].src + '" target="_blank" rel="noopener">' + esc(C.SUBJ[s].srcLabel) + '</a>';
      if (s === 'science' && st.sci === 'separate') src += ' and <a href="' + D.separateSrc.url + '" target="_blank" rel="noopener">' + esc(D.separateSrc.label) + '</a>';
      return '<details class="subj"' + (i === 0 ? ' open' : '') + '><summary><h2>' + esc(C.subjLabel(s)) + '</h2><span class="count">' + list.length + ' topics</span></summary><ul class="topics">' + list.map(function (t) {
        return '<li><h3>' + esc(t.t) + (t.triple ? ' <span class="badge">Separate ' + t.triple + ' only</span>' : '') + '</h3><p>' + esc(t.use) + '</p><p class="quote"><span class="ql">What the course says (official wording)</span>' + t.q.map(function (q) { return '<span class="q">“' + esc(q) + '”</span>'; }).join('') + '</p>' +
          (t.note ? '<p class="muted small">' + esc(t.note) + '</p>' : '') + '<p class="used"><span class="ql">Used by</span>' + t.jobs.filter(function (id) { return C.JOB[id]; }).map(function (id) { return '<a class="tag tag-link" href="#/job/' + id + '">' + esc(C.JOB[id].name) + '</a>'; }).join('') + '</p></li>';
      }).join('') + '</ul><p class="src">Source: ' + src + ' (Department for Education)</p><p class="src"><a href="subjects/' + C.slug(C.SUBJ[s].name) + '.html">' + esc(C.SUBJ[s].name) + ' on its own page</a></p></details>';
    }).join('');
  }
  function nearList() {
    var list = D.near[now().area] || [];
    return list.map(function (n) { return '<a class="near-card" href="' + n.url + '" target="_blank" rel="noopener"><span class="kicker">' + esc(n.kind) + '</span><b>' + esc(n.name) + '</b><span>' + esc(n.what) + '</span></a>'; }).join('');
  }
  function adviceCards() {
    return '<div class="near-list">' + D.advice.map(function (a) { return '<a class="near-card" href="' + a.url + '" target="_blank" rel="noopener"><span class="kicker">' + esc(a.kind === 'route' ? 'Also useful in England' : a.where) + '</span><b>' + esc(a.name) + '</b><span>' + esc(a.what) + '</span></a>'; }).join('') + '</div>';
  }
  function familyBlock() {
    return '<div class="note"><p><strong>In short.</strong> This is a free guide from the University of Salford. It links GCSE subjects to ' + D.jobs.length + ' clean energy jobs, with the pay and the ways in for each. There is no sign-up, and your child\'s answers stay on their device.</p><p><strong>What to do.</strong> Read the four jobs below together, then use the questions under "What to ask the school". Most pupils choose their GCSE options in Year 9. The dates and courses here are for schools in England.</p></div>' +
      '<h2>' + (demo() ? 'This pupil\'s four jobs' : 'Your child\'s four jobs') + '</h2><div class="fam-jobs">' + now().top.map(function (r) {
      var j = r.job;
      return '<article class="fam-job"><h3>' + esc(j.name) + '</h3><p class="fam-pay"><b>' + pay(j) + '</b> a year</p><p class="label">Ways in</p><ul class="plain">' + j.routes.map(function (x) { return '<li><b>' + esc(x.k) + ':</b> ' + esc(x.v) + '</li>'; }).join('') + '</ul><a class="link" href="#/job/' + j.id + '">More about this job<span class="vh">: ' + esc(j.name) + '</span></a></article>';
    }).join('') + '</div><p class="muted small">Pay is for a year, from starting pay to experienced. It is the typical yearly pay on each job\'s official profile.</p>' +
      '<h2>What to ask the school</h2>' + parentsList() +
      '<h2>Key dates</h2>' + datesList() +
      '<h2>Free official advice</h2><p>' + esc(D.adviceIntro) + '</p>' + adviceCards() +
      '<div class="rows">' + row('book', 'Words explained', 'Apprenticeship, T Level and more', '#/words') + row('info', 'Good to know', 'Staying in education until 18, and new courses', '#/gtk') + row('family', 'A page for families', 'Pay and ways in for every job, to read or print', 'families/') + '</div>';
  }
  // The QR code is one picture (assets/qr.svg), written by _build/build-pages.mjs from D.qr with the logo at its centre.
  function qrSvg() { return '<img class="qr" src="assets/qr.svg" width="245" height="245" alt="QR code that opens the ' + TOOL + '">'; }
  function partPanel() {
    var p = C.PART[ui.part];
    if (!p) return '<p class="muted">Tap a dot or a button to see where it turns up in your lessons, and who installs it.</p>';
    var roles = p.who.filter(function (r) { return r[1].some(function (id) { return C.JOB[id]; }); });
    return '<h2>' + esc(p.name) + '</h2><p>' + esc(p.what) + '</p><h3 class="label">Where it turns up at GCSE</h3><ul class="plain">' + p.links.map(function (l) { return '<li><b>' + esc(C.SUBJ[l[0]].name) + ':</b> ' + esc(l[1]) + '</li>'; }).join('') + '</ul>' +
      roles.map(function (r) { return '<h3 class="label">' + esc(r[0]) + '</h3><div class="tags">' + r[1].filter(function (id) { return C.JOB[id]; }).map(function (id) { return '<a class="tag tag-link" href="#/job/' + id + '">' + esc(C.JOB[id].name) + '</a>'; }).join('') + '</div>'; }).join('');
  }
  function questionBody(i) {
    var m = now().mine;
    var pill = function (type, name, value, label, checked, off) { return '<label class="choice' + (off ? ' is-off' : '') + '"><input type="' + type + '" name="' + name + '" value="' + value + '"' + (checked ? ' checked' : '') + (off ? ' disabled' : '') + '><span class="c-body">' + label + '</span></label>'; };
    if (i === 0) return '<p class="hint" id="year-hint">School years in England and Wales. In Scotland, S1 is Year 8 here and S4 is Year 11. In Northern Ireland, pick one year lower than yours.</p><div class="choices years" role="radiogroup" aria-label="Year group" aria-describedby="year-hint">' + [7, 8, 9, 10, 11].map(function (y) { return pill('radio', 'year', y, '<span class="vh">Year </span>' + y, m.y === y); }).join('') + '</div>';
    if (i === 1) { var full = m.interests.length >= C.MAX_INTERESTS; return '<p class="hint" id="int-hint">' + (full ? 'You have picked three. Untick one to swap it.' : 'Pick up to three.') + '</p><div class="choices" role="group" aria-labelledby="q-h int-hint">' + D.interests.map(function (x) { var on = m.interests.indexOf(x.id) !== -1; return pill('checkbox', 'interest', x.id, esc(x.label), on, full && !on); }).join('') + '</div>'; }
    if (i === 2) return '<p class="hint" id="sci-hint">' + (m.y && m.y < 9 ? 'Not chosen yet? Pick what you think you might take. You can change it at any time. ' : '') + 'Everyone takes English, maths and science. Which science course?</p><div class="choices two" role="radiogroup" aria-labelledby="sci-hint">' + pill('radio', 'sci', 'combined', '<b>Combined science</b><small>Counts as two GCSEs</small>', m.s3 && m.sci === 'combined') + pill('radio', 'sci', 'separate', '<b>Separate sciences</b><small>Biology, chemistry and physics: three GCSEs</small>', m.sci === 'separate') + pill('radio', 'sci', 'unsure', '<b>Not sure yet</b><small>That is fine</small>', m.sci === 'unsure') + '</div><p class="hint" id="opt-hint">Your options. Tick any you take or might take, or none. Electronics and Engineering are not offered at every school.</p><div class="choices" role="group" aria-labelledby="opt-hint">' + D.subjects.filter(function (s) { return !s.core; }).map(function (s) { return pill('checkbox', 'subject', s.id, esc(s.name), m.subjects.indexOf(s.id) !== -1); }).join('') + '</div>';
    return '<div class="choices" role="radiogroup" aria-labelledby="q-h">' + D.styles.map(function (s) { return pill('radio', 'style', s.id, '<b>' + esc(s.title) + '</b><small>' + esc(s.desc) + '</small>', m.style === s.id); }).join('') + '</div>';
  }
  function saveBox() {
    var canShare = !!navigator.share;
    return '<section class="save" aria-labelledby="save-h"><h2 id="save-h" tabindex="-1">Save or share your roadmap</h2><div class="save-grid">' +
      '<button type="button" class="btn" data-act="pdf" data-mode="summary">' + ic('down') + 'Download PDF (2 pages)</button>' +
      '<button type="button" class="btn btn-line" data-act="email" aria-expanded="' + ui.email + '" aria-controls="email-panel">' + ic('mail') + 'Email it</button>' +
      '<button type="button" class="btn btn-line" data-act="copy">' + ic('copy') + 'Copy text</button>' +
      '<button type="button" class="btn btn-line" data-act="share">' + ic(canShare ? 'share' : 'link') + (canShare ? 'Share a link' : 'Copy a link') + '</button></div>' +
      '<p class="small">Need bigger print? <a href="#/print">Open the large, plain version</a> to print or save as PDF (12 point text, about 9 pages). It also works well with screen readers.</p>' +
      '<p class="small"><button type="button" class="link inline" data-act="myqr" aria-expanded="false" aria-controls="qr-panel">Show a QR code of my roadmap</button>, for someone to scan from this screen.</p><div class="qr-panel" id="qr-panel" hidden></div>' +
      '<p class="muted small" id="share-note">Your answers stay on this device. A shared link shows your four answers to whoever opens it.</p>' +
      '<p class="muted small">For teachers: <button type="button" class="link inline" data-act="pdf" data-mode="full">download the full version</button>, with every GCSE topic and what the course says.</p>' +
      '<p class="status" id="save-status" role="status"></p>' +
      '<div class="email-panel" id="email-panel"' + (ui.email ? '' : ' hidden') + '><p class="label">A designed email, with your four jobs</p><div class="email-preview" id="email-preview" tabindex="0" role="group" aria-label="Preview of the designed email"></div>' +
      '<p id="email-h"><strong>Which email do you use?</strong> Choose one. The designed email is copied for you and a new message opens. Then press and hold in the message, or right-click, and choose Paste.</p>' +
      '<p class="email-note" id="email-note">Your roadmap text goes into a new email in the service you choose, such as Gmail or Outlook. You choose who gets it.</p><div class="send-grid" role="group" aria-labelledby="email-h" aria-describedby="email-note">' +
      [['gmail', 'Gmail'], ['outlook', 'Hotmail or Outlook.com'], ['school', 'School or work Outlook'], ['app', 'Email app']].map(function (x) { return '<a class="btn btn-line btn-s" data-send="' + x[0] + '" href="#" aria-describedby="email-note"' + (x[0] === 'app' ? '' : ' target="_blank" rel="noopener"') + '>' + x[1] + '</a>'; }).join('') + '</div>' +
      '<p class="email-hint" id="email-status" role="status"></p>' +
      '<p class="small"><button type="button" class="link inline" data-act="emailrich">Copy the designed email</button> on its own, to paste anywhere. A web page cannot put a designed email into your message for you, so pasting is the one step left. If copying is not allowed on your device, a plain version opens instead, ready to send. For the full version, attach the PDF.</p>' +
      '<details class="fold"><summary>See the plain message or copy it</summary><label for="email-subject">Subject</label><input class="field" id="email-subject" readonly><label for="email-body">Message</label><textarea class="field" id="email-body" readonly rows="10"></textarea><button type="button" class="btn btn-line btn-s" data-act="emailcopy">Copy message</button></details></div>' +
      '<textarea class="field" id="copy-fallback" readonly hidden rows="6" aria-label="Your roadmap as text"></textarea></section>';
  }
  function sources() {
    return '<ul class="plain src-list">' + D.sources.concat(D.subjects.map(function (s) { return [s.srcLabel, s.src]; })).concat([[D.separateSrc.label, D.separateSrc.url]]).map(function (s) { return '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a></li>'; }).join('') + '<li>Official job profiles at nationalcareers.service.gov.uk, linked from each job</li></ul>';
  }

  // Dates, school years and qualifications here are England's. Said once at the top of the screens that depend on it.
  var ENGLAND_NOTE = '<p class="muted small">These dates and rules are for schools in England. In Scotland, Wales or Northern Ireland they can differ: ask your school, or see <a href="#/near">Near you</a> for your own careers service.</p>';

  // ---------- The screens ----------
  var V = {
    q: function (arg) {
      var n = Math.min(4, Math.max(1, Number(arg) || firstUnanswered() + 1)), q = QUESTIONS[n - 1];
      return { t: 'Question ' + n + ' of 4', cls: 'immersive', html:
        '<header class="q-top"><a class="round" href="' + (n > 1 ? '#/q/' + (n - 1) : '#/') + '">' + ic('back') + '<span class="vh">' + (n > 1 ? 'Back to question ' + (n - 1) : 'Back to the start') + '</span></a><div class="segs" data-n="' + n + '" role="img" aria-label="Question ' + n + ' of 4"><i></i><i></i><i></i><i></i></div><span class="q-n" aria-hidden="true">' + n + ' of 4</span></header>' +
        '<form class="ask" id="quiz" novalidate><h1 id="q-h" tabindex="-1">' + q.title + '</h1>' + questionBody(n - 1) + '<p class="privacy">Your answers stay on this device. This page does not collect them. A shared link shows your four answers to whoever opens it. <a href="privacy.html">Privacy</a></p></form>' +
        '<footer class="q-foot">' + (n < 4 ? '<a class="btn btn-block btn-big" href="#/q/' + (n + 1) + '">Next question</a>' : '<a class="btn btn-block btn-big" href="#/roadmap" data-act="mine">See my roadmap</a>') + '<button type="button" class="ghost" data-act="reset">Start again</button></footer>' };
    },
    roadmap: function (arg, fam) {
      var g = now(), ex = g.view === 'example', sh = g.view === 'shared', has = C.hasAnswers(g.mine), top = g.top;
      fam = fam === true;
      var rest = C.rankJobs().length - top.length, items = C.timelineItems(), nextDate = items[1] || items[0];
      var head = '<p class="kicker">' + (fam ? 'For families' : ex ? 'Example' : sh ? 'Shared with you' : 'Your roadmap') + '</p><h1 tabindex="-1">' + (ex ? (fam ? 'For families: an example roadmap' : 'Example roadmap') : sh ? 'A roadmap shared with you' : 'Your clean energy skills roadmap') + '</h1>';
      if (ex || sh) {
        head += (sh ? '<p class="sum">' + esc(C.summaryText()) + '</p>' : '') + '<div class="note"><p><strong>' + (sh ? 'Someone shared this roadmap with you.' : 'This is an example.') + '</strong> ' + (sh ? 'It was built from their answers, not yours.' : esc(C.EXAMPLE_WHO)) + (has ? ' Your own answers are still saved.' : ' Answer the four questions to see your own.') + '</p><div class="btn-row">' +
          (has ? '<button type="button" class="btn" data-act="mine">Back to my roadmap</button>' : '<a class="btn" href="#/q/1">Start my own roadmap</a>') + (sh ? '<button type="button" class="btn btn-line" data-act="useshared">' + (has ? 'Replace my answers with these' : 'Use these answers as mine') + '</button>' : '') + '</div></div>';
      } else {
        head += '<p class="sum">' + esc(C.summaryText()) + '</p><p class="muted small">' + (has ? 'Built from your answers. It changes as soon as you change an answer.' : 'Answer the four questions and your roadmap will build here as you go.') + '</p><p class="links"><a href="#/q/' + (firstUnanswered() + 1) + '">Change my answers</a>' + (has ? '<a href="#/roadmap" data-act="tosave">Save or share</a>' : '') + '<a href="#/roadmap" data-act="example">See an example</a></p>';
      }
      var seg = '<nav class="seg" aria-label="Who is reading"><a href="#/roadmap"' + (fam ? '' : ' aria-current="page"') + '>For me</a><a href="#/families"' + (fam ? ' aria-current="page"' : '') + '>For families</a></nav>';
      var body = fam ? familyBlock() :
        '<div class="h-row"><h2>' + (ex || sh ? 'Jobs that fit this pupil' : 'Jobs that fit you') + '</h2><div class="car-nav"><button type="button" class="round sm" data-act="card" data-arg="-1" aria-label="Previous job">' + ic('back') + '</button><button type="button" class="round sm" data-act="card" data-arg="1" aria-label="Next job">' + ic('next') + '</button></div></div>' +
        (g.state.interests.length ? '' : '<p class="muted small">Pick what you enjoy in question 2 to rank these for you.</p>') +
        '<div class="carousel" id="carousel" tabindex="0" role="group" aria-label="Four jobs. Swipe, or use the arrow keys.">' + top.map(function (r, i) { return jobCard(r, i, top.length); }).join('') + '</div><div class="dots-n" aria-hidden="true">' + top.map(function (r, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' +
        routeStrip() +
        '<div class="road-grid"><section class="map-card" aria-labelledby="map-h"><h2 id="map-h">How ' + (ex || sh ? 'the' : 'your') + ' subjects connect to jobs</h2><p class="muted small">Each line means the job uses at least one topic from that subject. Tap a subject or a job to trace its lines.</p>' + dotMap() + '<p class="links"><a href="#/links">See these links as a list</a></p></section>' +
        '<div class="rows">' +
        row('jobs', rest + ' more clean energy jobs to explore', 'All ' + C.rankJobs().length + ' jobs, with pay', '#/jobs') +
        row('chat', 'Ask a question', 'About these jobs, the pay and the ways in', '#/search') +
        row('cal', ex || sh ? 'Timeline for this pupil' : 'Your timeline', nextDate ? esc(nextDate.date + ': ' + nextDate.title) : 'Choose your year group to see your dates', '#/dates') +
        row('check', 'What to do next', 'Steps for this school year', '#/next') +
        row('book', 'GCSE topics to look out for', C.chosenSubjects().length + ' subjects', '#/topics') +
        row('pin', 'Near you', g.area ? esc(D.nearNames[g.area]) : 'Choose your area', '#/near') +
        row('info', 'Good to know', 'Staying in education until 18, and new courses', '#/gtk') +
        row('book', 'Words explained', 'What the words in this roadmap mean', '#/words') + '</div></div>' +
        (ex || sh || !has ? '' : saveBox()) + GUIDE;
      return { t: ex ? 'Example roadmap' : sh ? 'A roadmap shared with you' : 'Your roadmap', tab: 'roadmap', html: '<div class="pad">' + head + seg + '</div><div class="pad flow">' + body + '</div>' + (fam ? '' : '<div class="print-only" id="print-all"></div>') };
    },
    families: function () { return V.roadmap('', true); },
    // Print or save as PDF: the whole roadmap as plain headings and lists, in reading order, so it works with screen
    // readers and prints cleanly. The browser's own Save as PDF keeps the headings. The two PDF downloads stay as they are.
    print: function () {
      var g = now(), ex = g.view === 'example', sh = g.view === 'shared';
      var title = ex ? 'Example roadmap' : sh ? 'A roadmap shared with you' : 'My clean energy skills roadmap';
      if (!ex && !sh && !C.hasAnswers(g.mine)) return page('Print or save as PDF', '<p>Answer the four questions first, then come back here to print your roadmap or save it as a PDF.</p><p><a class="btn" href="#/q">Build my roadmap</a></p>');
      var shift = function (h) { return h.replace(/<(\/?)h4\b/g, '<$1h6').replace(/<(\/?)h3\b/g, '<$1h5').replace(/<(\/?)h2\b/g, '<$1h4'); };
      var job = function (r) {
        var j = r.job, topics = C.jobTopics(r);
        return '<section class="pr-job" aria-labelledby="pr-' + j.id + '"><h3 id="pr-' + j.id + '">' + esc(j.name) + '</h3><p><b>' + pay(j) + '</b> a year, from starting pay to experienced</p><p>' + esc(j.what) + '</p>' +
          (j.day ? '<h4>A day might include</h4><p>' + esc(j.day.charAt(0).toUpperCase() + j.day.slice(1)) + '</p>' : '') +
          (j.skills ? '<h4>Skills you use</h4><ul>' + j.skills.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
          (topics.length ? '<h4>GCSE topics it uses</h4><ul>' + topics.map(function (t) { return '<li><b>' + esc(C.topicSubject(t)) + ':</b> ' + esc(t.t) + '</li>'; }).join('') + '</ul>' : '') +
          '<h4>Ways in</h4><ul>' + j.routes.map(function (x) { return '<li><b>' + esc(x.k) + ':</b> ' + esc(x.v) + '</li>'; }).join('') + '</ul>' +
          shift(entryHtml(j)).replace(/ class="label"/g, '') + shift(pathwayHtml(j, true)) +
          '<p><a href="' + j.url + '" target="_blank" rel="noopener">Full job profile for ' + esc(j.name) + '<span class="vh"> (opens in a new tab)</span></a></p></section>';
      };
      var st = g.state, subs = C.chosenSubjects();
      var topics = subs.map(function (sid) {
        var list = D.topics.filter(function (t) { return t.s === sid && (!t.triple || st.sci === 'separate'); });
        return list.length ? '<h3>' + esc(C.subjLabel(sid)) + '</h3><ul>' + list.map(function (t) { return '<li><b>' + esc(t.t) + ':</b> ' + esc(t.use) + '</li>'; }).join('') + '</ul>' : '';
      }).join('');
      var body = '<p>This version of the roadmap is plain headings and lists, in reading order, with larger print (12 point on paper). It works well with screen readers. To keep it, print it, or choose Save as PDF in the print window.</p>' +
        '<p><button type="button" class="btn" data-act="print">' + ic('down') + 'Print or save as PDF</button></p>' +
        '<p class="muted small">' + (ex || sh ? '' : 'Your answers stay on this device. ') + 'A guide, not advice: talk to your careers adviser before you choose. Information checked ' + esc(D.checked) + '.</p>' +
        '<h2>' + (demo() ? 'Jobs that fit this pupil' : 'Jobs that fit you') + '</h2>' + g.top.map(job).join('') +
        '<h2>' + (demo() ? 'Timeline for this pupil' : 'Your timeline') + '</h2>' + datesList() +
        (topics ? '<h2>GCSE topics to look out for</h2><p class="muted small">From the Department for Education\'s subject content for each GCSE in England.</p>' + topics : '') +
        '<h2>What to do next</h2>' + nextList() + '<h2>For parents and carers</h2>' + parentsList() +
        '<h2>Good to know</h2><ul class="ticks">' + D.goodToKnow.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<h2>Words explained</h2>' + wordsHtml(D.words) +
        '<p class="muted small">Made with Clean Energy Skills: ' + esc(C.shortUrl(D.config.toolUrl)) + '</p>';
      var v = page(title, body, '#/roadmap', 'Print or save as PDF');
      v.html = v.html.replace('<div class="pad flow">', '<div class="pad flow print-view">');
      return v;
    },
    job: function (id) {
      var r = ranked(id) || now().top[0], j = r.job;
      var back = ['home', 'jobs', 'topics', 'families', 'search', 'ask'].indexOf(ui.last) !== -1 ? '#/' + ui.last : '#/roadmap';
      return { t: j.name, tab: 'roadmap', back: back, html: '<div class="job-hero"><div class="tags">' + roleTags(j) + '</div><h1 tabindex="-1">' + esc(j.name) + '</h1><p class="jh-pay"><b>' + pay(j) + '</b> a year</p><p class="jh-note">From starting pay to experienced</p></div><div class="pad flow">' + jobBody(r) + '<button type="button" class="btn btn-line" data-act="sharejob" data-arg="' + j.id + '">' + ic(navigator.share ? 'share' : 'link') + (navigator.share ? 'Share this job' : 'Copy a link to this job') + '</button><p class="status" id="job-status" role="status"></p>' + GUIDE + '</div>' };
    },
    route: function (id) {
      var r = ranked(id) || now().top[0], j = r.job, rt = C.routeFor(j.id), start = rt.stops.filter(function (s) { return s.id === 'start'; })[0];
      var back = ui.last === 'job' ? '#/job/' + j.id : '#/roadmap';
      var where = '<div class="pw-where rt-where' + (rt.area ? '' : ' is-first') + '"><h2 id="rt-where-h">Where do you live?</h2><p class="small muted">' + (rt.area ? 'The local links above are ' + esc(areaIn(rt.area)) + '. Change your area to see others.' : 'Choose your area to add courses, contacts and the apprenticeship search for where you live.') + ' It is saved on this device only.</p>' + areaChooser('rt-where-h') + '</div>';
      var sum = (rt.dated ? 'Year ' + rt.year + ' now · ' + (start.routes.length ? 'training could start in ' + start.when : 'next step in ' + start.when) + ' · ' : '') + pay(j) + ' a year in the job';
      return { t: 'Route: ' + j.name, tab: 'roadmap', back: back, html: '<div class="pad flow route"><p class="kicker">' + (demo() ? (now().view === 'example' ? 'Example route' : 'A route shared with you') : 'Your route') + '</p><h1 tabindex="-1">' + (demo() ? 'A route' : 'Your route') + ' to becoming ' + esc(aAn(j.name)) + '</h1>' +
        '<p class="sum">' + esc(sum) + '</p>' + (rt.own ? '<p class="note" id="rt-own">Dates are not shown for ' + (rt.area === 'sco' ? 'Scotland' : 'Northern Ireland') + ', because school years and exams are different there. Ask your school for your own dates.</p>' : rt.year ? '' : '<p class="note">Choose your year group to see your own dates. <a href="#/q/1">Answer question 1</a></p>') +
        routeJobs(j.id) +
        pathwayNote(j.id, rt.area) +
        (rt.area ? '' : where) + '<ol class="rt">' + rt.stops.map(function (s) { return routeStop(s, rt); }).join('') + '</ol>' + (rt.area ? where : '') +
        openings(rt) + (demo() ? '' : planHtml(j.id)) +
        '<div class="btn-row rt-actions"><button type="button" class="btn btn-line" data-act="print">' + ic('down') + 'Print this route</button><a class="btn btn-line" href="#/job/' + j.id + '">More about this job</a></div>' + GUIDE + '</div>' };
    },
    jobs: function () {
      var g = now(), all = C.rankJobs(), top = g.top, mode = ui.jobs || 'fit';
      var kinds = function (j) { var out = []; j.routes.forEach(function (r) { if (out.indexOf(r.k) === -1) out.push(r.k); }); return out; };
      var openTo = function (j) { var e = D.entry && D.entry[j.id]; return !!e && e.routes.some(function (r) { return r.items.some(function (t) { return /no specific qualifications/i.test(t); }); }); };
      var item = function (r) { var j = r.job; return '<a class="row" href="#/job/' + j.id + '"><span class="row-t"><b>' + esc(j.name) + '</b><span>' + pay(j) + '</span><span>Ways in: ' + esc(kinds(j).join(', ')) + '</span></span>' + ic('next') + '</a>'; };
      var MODES = [['fit', 'Best fit'], ['pay', 'Highest pay'], ['app', 'Apprenticeship'], ['open', 'No set grades to start'], ['degree', 'Degree']];
      var chips = '<div class="chat-chips" role="group" aria-label="Sort or filter the jobs">' + MODES.map(function (m) { return '<button type="button" class="chip" data-act="jobsview" data-v="' + m[0] + '" aria-pressed="' + (mode === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div>';
      var byPay = all.slice().sort(function (a, b) { return b.job.pay[1] - a.job.pay[1] || b.job.pay[0] - a.job.pay[0]; }), body, list;
      if (mode === 'fit') {
        body = '<h2>' + (demo() ? 'Jobs that fit this pupil' : 'Jobs that fit you') + '</h2><div class="rows">' + top.map(item).join('') + '</div><h2>More clean energy jobs to explore</h2><div class="rows">' + all.filter(function (r) { return !top.some(function (t) { return t.job.id === r.job.id; }); }).map(item).join('') + '</div>';
      } else {
        list = mode === 'pay' ? byPay : byPay.filter(function (r) { var k = kinds(r.job); return mode === 'app' ? k.indexOf('Apprenticeship') !== -1 : mode === 'open' ? openTo(r.job) : k.indexOf('Degree') !== -1 || k.indexOf('Degree apprenticeship') !== -1; });
        var head = { pay: 'All ' + list.length + ' jobs, highest pay for experienced workers first', app: list.length + ' jobs you can start through an apprenticeship', open: list.length + ' jobs with a way in that has no set grades', degree: list.length + ' jobs where a degree or degree apprenticeship is one way in' }[mode];
        var why = { pay: '', app: 'An apprenticeship is a real job with training. You can start from age 16.', open: 'Each of these lists a foundation apprenticeship, which you can apply for with no set grades. The other ways in may ask for grades.', degree: 'Most of these have other ways in too. Each job page lists them all.' }[mode];
        body = '<h2>' + head + '</h2>' + (why ? '<p class="muted small">' + why + '</p>' : '') + '<div class="rows">' + list.map(item).join('') + '</div>';
      }
      return { t: 'All the jobs', tab: 'roadmap', back: '#/roadmap', html: '<div class="pad flow"><h1 tabindex="-1">All ' + all.length + ' jobs</h1>' + chips + '<div id="jobs-list" class="flow" role="region" aria-live="polite" aria-label="The jobs">' + body + '</div><p class="muted small">Pay is for a year, from starting pay to experienced. Ways in are from each job\'s official profile.</p></div>' };
    },
    home: function (arg) {
      ui.part = C.PART[arg] ? arg : null;
      return { t: 'The home', tab: 'home', cls: 'v-wide', html: '<div class="home-grid"><div class="home-pic">' + scene({ moving: true, quiet: true }) + '</div><div class="pad flow"><h1 tabindex="-1">One home, many GCSE subjects</h1><p class="muted">Tap a part of the home to see where it turns up in your lessons, and who installs it and keeps it running.</p><div class="chips" role="group" aria-label="Parts of the home">' +
        D.parts.map(function (p) { return '<button type="button" class="chip" data-part="' + p.id + '" aria-pressed="' + (ui.part === p.id) + '">' + esc(p.short || p.name) + '</button>'; }).join('') + '</div><div class="part-box" id="part-box" aria-live="polite">' + partPanel() + '</div></div></div>' };
    },
    near: function () {
      return { t: 'Near you', tab: 'near', html: '<div class="pad flow"><h1 tabindex="-1">Near you</h1><p class="muted" id="near-hint">Where do you live? This is saved on this device only, like your answers.</p>' + areaChooser('near-hint') + '<div class="near-list" id="near-list" aria-live="polite">' + nearList() + '</div><div class="flow" id="near-paths" aria-live="polite">' + nearPaths() + '</div></div>' };
    },
    dates: function () { return page(demo() ? 'Timeline for this pupil' : 'Your timeline', ENGLAND_NOTE + datesList()); },
    next: function () { return page('What to do next', nextList() + '<h2>For parents and carers</h2>' + parentsList()); },
    topics: function () { return page('GCSE topics to look out for', '<p class="muted small">From the Department for Education\'s subject content for each GCSE in England. Exam boards add detail, so your course may cover more.</p>' + topicsBlock()); },
    links: function () {
      var edges = C.edges(), subs = C.chosenSubjects();
      return page('How your subjects connect to jobs', '<p class="muted small">Each job listed uses at least one topic from that subject.</p><div class="conn">' + subs.map(function (s) {
        var jobs = edges.filter(function (e) { return e.s === s; });
        return '<div class="conn-row"><h2>' + esc(C.subjLabel(s)) + '</h2>' + (jobs.length ? '<div class="tags">' + jobs.map(function (e) { return '<a class="tag tag-link" href="#/job/' + e.j + '">' + esc(C.JOB[e.j].name) + '</a>'; }).join('') + '</div>' : '<p class="muted small">None of these four jobs.</p>') + '</div>';
      }).join('') + '</div>');
    },
    gtk: function () { return page('Good to know', ENGLAND_NOTE + '<ul class="ticks">' + D.goodToKnow.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'); },
    intro: function () {
      return { t: 'The 1-minute intro', tab: '', back: '#/', html: '<div class="pad flow"><p class="kicker">Clean Energy Skills</p><h1 tabindex="-1">Watch the 1-minute intro</h1>' +
        '<video class="intro-video" controls preload="none" playsinline width="1280" height="720" poster="assets/video/clean-energy-skills-intro-poster.jpg" aria-describedby="intro-desc"><source src="assets/video/clean-energy-skills-intro-web.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="assets/video/clean-energy-skills-intro.en.vtt" default><p>Your browser cannot play this video. <a href="assets/video/clean-energy-skills-intro-web.mp4">Download the video (MP4, 2.5 MB)</a>.</p></video>' +
        '<p class="note" id="intro-fail" role="status" hidden>The video could not load. It may be blocked on this network. The text below says what it shows.</p>' +
        '<p class="small muted" id="intro-desc">A one-minute video with narration and English captions. It opens with the Clean Energy Skills logo and the figure of 860,000 clean energy jobs expected in the UK by 2030. Phone screen recordings then show the four quick questions, a personal roadmap, a job explained, Search or ask, and the home picture. It ends with the free classroom activity and PDFs, and a QR code that opens the tool.</p>' +
        '<div class="stack"><a class="btn btn-block" href="#/q/1">Build my roadmap</a><a class="btn btn-line btn-block" href="#/roadmap" data-act="example">See an example</a></div></div>' };
    },
    words: function () { return page('Words explained', '<p class="muted small">What the words in this roadmap mean.</p>' + wordsHtml(D.words)); },
    advice: function () { return page('Talk your choices through with an adviser', '<p>' + esc(D.adviceIntro) + '</p>' + adviceCards(), '#/more', 'Official careers advice', 'more'); },
    search: function () {
      var out = searchHtml(ui.q);
      return { t: 'Search or ask', tab: '', html: '<div class="pad flow ask-page"><h1 tabindex="-1">Search or ask</h1>' +
        '<form class="ask-form" id="search-form" role="search" aria-label="Search or ask a question"><div class="search-box"><label class="vh" for="search-q">Search the guide, or ask a question</label>' + ic('search') +
        '<input class="field search-q" id="search-q" type="search" maxlength="300" placeholder="Search, or ask a question" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" value="' + esc(ui.q) + '"></div>' +
        '<button class="btn" type="submit">' + ic('send') + '<span>Ask</span></button></form>' +
        '<p class="small muted">Type to find pages, or press Ask for a short answer. Answers come from this guide\u2019s own information, and what you type stays on this device.</p>' +
        '<div class="ask-out" id="ask-out" aria-live="polite">' + answerHtml() + '</div>' +
        '<p class="status" id="search-n" role="status">' + (out.n > 0 ? out.n + (out.n === 1 ? ' matching page' : ' matching pages') : '') + '</p><div class="flow" id="search-out">' + out.html + '</div>' +
        '<p class="small muted">Please do not type your name, school or other personal details. This is a guide, not advice: for help choosing, talk to your careers adviser. <button type="button" class="link inline" id="ask-clear" data-act="askclear"' + (ui.ans ? '' : ' hidden') + '>Clear and start again</button></p></div>' };
    },
    more: function () {
      var c = themeChoice();
      return { t: 'More', tab: 'more', html: '<div class="pad flow"><h1 tabindex="-1">More</h1><div class="rows">' + row('search', 'Search or ask', 'Find pages, or ask about the jobs, pay and ways in', '#/search') +row('board', 'Teacher mode', 'Run the 20-minute activity', '#/teacher') + row('book', 'User guide', 'A short guide to the tool', 'guide.html') + row('family', 'For families', 'Pay, ways in and what to ask the school', '#/families') + row('people', 'Official careers advice', 'Free services in each UK nation', '#/advice') + '</div>' +
        '<div class="rows">' + row('qr', 'Share this tool', 'QR code and link', '#/share') + '<button type="button" class="row" id="install-row" data-act="install"' + (canInstall() ? '' : ' hidden') + '><span class="row-ic">' + ic('down') + '</span><span class="row-t"><b>Add to your home screen</b><span>Opens like an app, and works offline</span></span></button><button type="button" class="row" data-act="reset"><span class="row-ic">' + ic('close') + '</span><span class="row-t"><b>Start again</b><span>Clears your answers from this device</span></span></button></div>' +
        '<p class="status" id="more-status" role="status"></p>' +
        '<h2 id="theme-h">Appearance</h2><div class="choices three" role="radiogroup" aria-labelledby="theme-h">' + ['system', 'light', 'dark'].map(function (v) { return '<label class="choice"><input type="radio" name="theme" value="' + v + '"' + (c === v ? ' checked' : '') + '><span class="c-body">' + ic(v === 'light' ? 'sun' : v === 'dark' ? 'moon' : 'auto') + THEME_NAMES[v] + '</span></label>'; }).join('') + '</div>' +
        '<div class="rows">' + row('info', 'About this guide and sources', '', '#/about') + '<a class="row" href="privacy.html"><span class="row-t"><b>Privacy</b></span>' + ic('next') + '</a><a class="row" href="accessibility.html"><span class="row-t"><b>Accessibility statement</b></span>' + ic('next') + '</a></div></div>' };
    },
    share: function () {
      return page('Share this tool', '<div class="share-box">' + qrSvg() + '<p>Scan to open it on a phone, or show it in class.</p><p class="share-url">' + esc(D.config.toolUrl) + '</p><div class="btn-row">' + (navigator.share ? '<button type="button" class="btn" data-act="sharetool">' + ic('share') + 'Share</button>' : '') + '<button type="button" class="btn btn-line" data-act="copylink">' + ic('copy') + 'Copy link</button><a class="btn btn-line" href="#/qr">' + ic('qr') + 'Show it full screen</a></div><p class="status" id="share-status" role="status"></p></div>', '#/more', '', 'more');
    },
    about: function () {
      var cfg = D.config, fb, research = '';
      if (cfg.feedbackUrl) fb = '<a href="' + esc(cfg.feedbackUrl) + '" target="_blank" rel="noopener">Send feedback</a>';
      else if (cfg.contactEmail) fb = '<a href="mailto:' + esc(cfg.contactEmail) + '?subject=' + encodeURIComponent(TOOL + ': feedback') + '">Send feedback</a>';
      else fb = '<a href="' + C.PROFILE_URL + '" target="_blank" rel="noopener">Contact the author</a>';
      if (cfg.articleUrl) research += '<li><a href="' + esc(cfg.articleUrl) + '" target="_blank" rel="noopener">Read the article in The Conversation</a></li>';
      if (C.paperUrl()) research += '<li><a href="' + C.paperUrl() + '" target="_blank" rel="noopener">Read the paper: doi.org/' + esc(cfg.paperDoi.replace(/^https?:\/\/(dx\.)?doi\.org\//, '')) + '</a></li>';
      return page('About this guide', articleCard() + D.about.map(function (p) { return '<p>' + p.replace('{checked}', esc(D.checked)) + '</p>'; }).join('') +
        (C.statsOn() ? '<p>This page counts visits and how the tool is used, anonymously and without cookies. It keeps only totals, by country, by UK region and by where a link was shared, never your answers.</p>' : '') +
        '<p>Spotted a mistake or have an idea? ' + fb + '</p><p>Teaching with this tool? The <a href="teachers.html">teacher pack</a> has a 20-minute activity, classroom slides, a pupil worksheet and a QR poster.</p>' +
        (research ? '<h2>The research behind it</h2><ul class="plain">' + research + '</ul>' : '') +
        '<h2>The user guide</h2><p><a href="guide.html">Read the user guide</a>: a short guide to the tool for pupils, families and teachers, which you can also download as a PDF.</p>' +
        '<h2>The intro video</h2><p><a href="#/intro">Watch the 1-minute intro</a>. Narration: AI voice. Music: Clipchamp stock library.</p>' +
        '<section class="reach" id="reach" hidden><h2>Reach so far</h2><p class="muted" id="reach-since"></p><p class="reach-n"><b id="st-visit">0</b> <span id="st-visit-label">visits</span></p></section>' +
        '<h2>Sources</h2>' + sources() +
        '<p class="small copyright">© 2026 <a href="' + C.PROFILE_URL + '" target="_blank" rel="noopener">Professor Vahid Vahidinasab</a>. All rights reserved. Pupils, families, teachers and schools may use, print and share this tool, its PDFs and teaching resources for education, but not for any commercial use. Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener">Open Government Licence v3.0</a>.</p><p class="links"><a href="privacy.html">Privacy</a><a href="accessibility.html">Accessibility statement</a><a href="https://vahidinasab.github.io/">vahidinasab.github.io</a></p>', '#/more', '', 'more');
    },
    teacher: function () {
      var t = D.teacher;
      return { t: 'Teacher mode', tab: 'more', back: '#/more', html: '<div class="pad flow"><p class="kicker">For teachers and careers leaders</p><h1 tabindex="-1">Teaching with Clean Energy Skills</h1><p class="lead">' + esc(t.lead) + '</p>' +
        '<section class="card"><h2>A 20-minute activity</h2><p class="small">' + esc(t.outcome) + '</p><ol class="steps">' + t.steps.map(function (s) { return '<li><span class="mins">' + s.mins + ' min</span><b>' + esc(s.title) + '</b></li>'; }).join('') + '</ol><a class="btn btn-block" href="#/run/1">' + ic('play') + 'Start the activity</a></section>' +
        '<div class="tools"><a class="tool" href="#/qr">' + ic('qr') + '<b>Show the QR code</b></a><a class="tool" href="slides.html">' + ic('board') + '<b>Classroom slides</b></a><a class="tool" href="worksheet.html">' + ic('book') + '<b>Pupil worksheet</b></a><a class="tool" href="poster.html">' + ic('qr') + '<b>QR code poster</b></a><a class="tool tool-wide" href="guide.html">' + ic('book') + '<b>User guide</b><span class="small muted">A short guide to the tool</span></a></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-line" data-act="pdf" data-mode="full">' + ic('down') + 'Download the full teacher PDF</button><button type="button" class="btn btn-line" data-act="classlink">' + ic('link') + 'Copy a class link</button></div>' +
        '<p class="small">The full PDF has every GCSE topic and what the course says. The class link opens straight on question 1: <span class="share-url">' + esc(D.config.toolUrl + '#/q/1') + '</span>. <a href="teachers.html">Teacher notes, to read or print</a></p><p class="status" id="save-status" role="status"></p>' +
        '<h2>Before the lesson</h2><ul class="ticks">' + t.before.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><h2>Adapting it</h2><ul class="ticks">' + t.adapt.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' };
    },
    run: function (arg) {
      var steps = D.teacher.steps, n = Math.min(steps.length, Math.max(1, Number(arg) || 1)), s = steps[n - 1];
      return { t: 'Step ' + n + ': ' + s.title, cls: 'immersive board', html:
        '<header class="q-top"><a class="round" href="#/teacher">' + ic('close') + '<span class="vh">Close the activity</span></a><div class="segs" data-n="' + n + '" role="img" aria-label="Step ' + n + ' of ' + steps.length + '">' + steps.map(function () { return '<i></i>'; }).join('') + '</div><span class="q-n" aria-hidden="true">' + n + ' of ' + steps.length + '</span></header>' +
        '<div class="ask"><h1 tabindex="-1" class="mega">' + esc(s.title) + '</h1><button type="button" class="clock" id="clock" data-act="timer" data-secs="' + (s.mins * 60) + '"><span class="t-num" id="t-num">' + s.mins + ':00</span><span class="t-lab" id="t-lab">Start the timer</span></button><p class="big">' + esc(s.text) + '</p>' +
        (n === 1 ? '<a class="btn btn-line-w btn-block" href="#/home">' + ic('bolt') + 'Open the home picture</a>' : '') + (n === 2 ? '<a class="btn btn-line-w btn-block" href="#/qr">' + ic('qr') + 'Show the QR code</a>' : '') + '</div>' +
        '<footer class="q-foot">' + (n < steps.length ? '<a class="btn btn-block btn-big" href="#/run/' + (n + 1) + '">Next step</a>' : '<a class="btn btn-block btn-big" href="#/teacher">Finish</a>') + '</footer>' };
    },
    qr: function () {
      var back = ['run', 'teacher', 'share'].indexOf(ui.last) !== -1 ? '#/' + (ui.last === 'run' ? 'run/2' : ui.last) : '#/more';
      return { t: 'QR code', cls: 'immersive qr-view', html: '<div class="qr-screen"><a class="round qr-close" href="' + back + '">' + ic('close') + '<span class="vh">Close</span></a><h1 tabindex="-1">Scan to build your roadmap</h1>' + qrSvg() + '<p>Four quick questions. About five minutes. Free, with no login.</p><p class="qr-url">' + esc(C.shortUrl(D.config.toolUrl)) + '</p></div>' };
    }
  };
  function page(title, body, back, kicker, tab) {
    return { t: title, tab: tab || 'roadmap', back: back || '#/roadmap', html: '<div class="pad flow">' + (kicker ? '<p class="kicker">' + kicker + '</p>' : '') + '<h1 tabindex="-1">' + title + '</h1>' + body + '</div>' };
  }

  // ---------- Showing a screen ----------
  var LEGACY = { answers: 'q', roadmap: 'roadmap', explore: 'home', advice: 'advice', about: 'about', reach: 'about' };
  function parse() {
    var h = location.hash, m = /^#\/([a-z]+)(?:\/([a-z0-9-]+))?/.exec(h);
    if (/(?:^#|&)r=/.test(h)) return { name: 'roadmap', arg: '' };
    if (m && m[1] === 'ask') return { name: 'search', arg: '' };   // the old Ask screen is now part of Search or ask
    if (m && V[m[1]]) return { name: m[1], arg: m[2] || '' };
    if (LEGACY[h.slice(1)]) return { name: LEGACY[h.slice(1)], arg: '' };
    return { name: 'welcome', arg: '' };
  }
  function announce(msg) { var a = document.getElementById('announce'); a.textContent = ''; setTimeout(function () { a.textContent = msg; }, 60); }
  function toast(msg) { var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 3500); }
  function setStatus(msg, id) { var el = document.getElementById(id || 'save-status'); if (el) el.textContent = msg; else if (msg) toast(msg); }
  function render(keep) {
    var r = parse(), v = null, y = window.pageYOffset;
    if (route.name !== r.name || route.arg !== r.arg) ui.last = route.name;
    stopTimer();
    route = r;
    if (r.name === 'welcome') { welcome.hidden = false; view.hidden = true; view.innerHTML = ''; updateWelcome(); }
    else { v = V[r.name](r.arg); welcome.hidden = true; view.hidden = false; view.className = 'view v-' + r.name + (v.cls ? ' ' + v.cls : ''); view.innerHTML = v.html; }
    var immersive = !!(v && v.cls && v.cls.indexOf('immersive') !== -1);
    document.body.classList.toggle('is-immersive', immersive); document.documentElement.classList.toggle('immersive-on', immersive);
    document.body.classList.toggle('is-board', !!(v && v.cls && v.cls.indexOf('board') !== -1));
    var tab = v ? v.tab : 'welcome', back = v && v.back;
    $all('#nav a').forEach(function (a) { if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.getElementById('bar-back').hidden = !back; if (back) document.getElementById('bar-back').setAttribute('href', back);
    document.getElementById('bar-logo').hidden = !!back;
    document.getElementById('bar-t').textContent = v && back ? v.t : 'Clean Energy Skills';
    document.title = v ? v.t + ' | ' + TOOL : HOME_TITLE;
    placeDots(document);
    if (A[r.name]) A[r.name](r.arg);
    if (keep === true) window.scrollTo(0, y);
    else {
      window.scrollTo(0, 0);
      var h = r.name === 'search' && !ui.ans ? document.getElementById('search-q') : $('h1', v ? view : welcome);   // on Search or ask, the box is ready to type in, unless an answer is showing (a phone keyboard would cover it)
      if (h && started) { try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
    }
    started = true;
  }
  var started = false;
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function updateWelcome() {
    var m = now().mine, has = C.hasAnswers(m), a = document.getElementById('go'), b = document.getElementById('go2');
    a.textContent = has ? 'Continue your roadmap' : 'Build my roadmap';
    a.setAttribute('href', has && C.answeredCount(m) === 4 ? '#/roadmap' : '#/q/' + (firstUnanswered() + 1));
    if (has && C.answeredCount(m) === 4) a.setAttribute('data-act', 'mine'); else a.removeAttribute('data-act');
    b.textContent = 'See an example';
    document.getElementById('welcome-back').hidden = !has || !returning;
  }
  var returning = C.hasAnswers(now().mine);   // true only when answers were already saved before this visit

  // ---------- After a screen is drawn ----------
  var exampleTimer = null, tick = null;
  function stopTimer() { if (tick) { clearInterval(tick); tick = null; } }
  var A = {
    roadmap: function () {
      var c = document.getElementById('carousel');
      if (c) {
        var dots = $all('.dots-n i');
        var sync = function () { var i = Math.round(c.scrollLeft / (c.scrollWidth / dots.length)); dots.forEach(function (d, k) { d.classList.toggle('on', k === i); }); ui.card = i; };
        c.addEventListener('scroll', sync, { passive: true });
        c.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') moveCard(1); if (e.key === 'ArrowLeft') moveCard(-1); });
      }
      if (ui.email) fillEmail();
      drawMap();
      // An example counts as explored when it stays on screen for a few seconds.
      clearTimeout(exampleTimer);
      if (now().view === 'example') exampleTimer = setTimeout(function () { if (route.name === 'roadmap' && now().view === 'example') C.track('example'); }, 4000);
    },
    families: function () { A.roadmap(); },
    home: function () { loadMoving(); },
    // A school filter can block the video file. Say so, as the player itself only sits at 0:00.
    intro: function () {
      var v = $('.intro-video'), src = v && v.querySelector('source'), fail = function () { var n = $('#intro-fail'); if (n) n.hidden = false; };
      if (v) v.addEventListener('error', fail); if (src) src.addEventListener('error', fail);
    },
    search: function () { var q = document.getElementById('search-q'); if (q && q.value) { try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) { /* not every browser allows this on a search box */ } } },
    about: function () { loadStats(); }
  };
  function moveCard(d) { var c = document.getElementById('carousel'); if (c) c.scrollBy({ left: d * (c.scrollWidth / c.children.length), behavior: C.reducedMotion() ? 'auto' : 'smooth' }); }
  // The moving layer of the home picture: fetched once, paused off screen, and never started for reduced motion.
  var movingSvg = null;
  function loadMoving() {
    var box = document.getElementById('moving');
    if (!box) return;
    var put = function () {
      box.innerHTML = movingSvg;
      var svg = box.firstElementChild;
      if (!svg || !svg.pauseAnimations) return;
      if (!ui.moving) svg.pauseAnimations();
      else if (window.IntersectionObserver) new IntersectionObserver(function (en) { if (!ui.moving) return; if (en[0].isIntersecting) svg.unpauseAnimations(); else svg.pauseAnimations(); }).observe(svg);
      box.parentNode.classList.toggle('is-paused', !ui.moving);
    };
    if (movingSvg) return put();
    fetch('images/home-moving.svg').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { movingSvg = t; if (t && document.getElementById('moving')) put(); }, function () { /* the still picture is enough */ });
  }
  function loadStats() {
    if (!C.statsOn() || !window.fetch || !D.config.reachShow) return;
    fetch(C.statsUrl()).then(function (r) { return r.ok ? r.json() : null; }).then(function (s) {
      var box = document.getElementById('reach');
      if (!box || !s || typeof s.visit !== 'number' || s.visit < (D.config.reachShowFrom || 0)) return;
      document.getElementById('st-visit').textContent = Number(s.visit).toLocaleString('en-GB');
      document.getElementById('st-visit-label').textContent = s.visit === 1 ? 'visit' : 'visits';
      if (s.since) { var d = new Date(s.since + 'T12:00:00Z'); document.getElementById('reach-since').textContent = isNaN(d) ? '' : 'Counting since ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
      box.hidden = false;
    }, function () { /* the counter is optional */ });
  }

  // ---------- Save or share: copy, email, link, PDF (the same words and steps as before) ----------
  function copyText(text, ok, fail) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(ok, fail); return; } } catch (e) { /* use the fallback */ }
    fail();
  }
  function copyNow(text) {
    var ta = document.createElement('textarea'), was = document.activeElement, ok = false;
    ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'vh';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    if (was && was.focus) { try { was.focus({ preventScroll: true }); } catch (e) { was.focus(); } }
    return ok;
  }
  // The designed email: a banner, the four jobs, next steps and key dates, and links to the tool, its author and the
  // University. It is written the way email apps expect (tables, and the styles on each element). An email link can
  // only carry plain words, so this version is copied as formatted text and pasted into a new email.
  function emailHtml() {
    var g = now(), st = g.state, base = new URL('.', location.href).href, tool = D.config.toolUrl, UOS = 'https://www.salford.ac.uk/';
    var FONT = 'font-family:Arial,Helvetica,sans-serif;', NAVY = '#032A3B', RED = '#D71A20', TEXT = '#1D3542', MUTED = '#55626E';
    var P = function (html, extra) { return '<p style="margin:0 0 10px;' + FONT + 'font-size:15px;line-height:1.5;color:' + TEXT + ';' + (extra || '') + '">' + html + '</p>'; };
    var H = function (text) { return '<h3 style="margin:18px 0 8px;' + FONT + 'font-size:17px;line-height:1.3;font-weight:bold;letter-spacing:0;color:' + NAVY + '">' + esc(text) + '</h3>'; };
    var A = function (href, text, bold) { return '<a href="' + esc(href) + '" style="color:' + NAVY + ';' + (bold ? 'font-weight:bold;' : '') + 'text-decoration:underline">' + esc(text) + '</a>'; };
    var list = function (items) { return '<ul style="margin:0 0 10px;padding:0 0 0 20px;' + FONT + 'font-size:15px;line-height:1.5;color:' + TEXT + '">' + items.map(function (x) { return '<li style="margin:0 0 4px">' + esc(x) + '</li>'; }).join('') + '</ul>'; };
    var TABLE = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" ';
    var jobs = g.top.map(function (r) {
      var j = r.job, tg = C.topicGroups(r);
      return TABLE + 'width="100%" style="margin:0 0 10px;border:1px solid #D5DDE4;border-left:5px solid ' + RED + ';border-radius:8px"><tr><td style="padding:12px 14px">' +
        '<p style="margin:0 0 2px;' + FONT + 'font-size:17px;line-height:1.3;font-weight:bold;color:' + NAVY + '">' + esc(j.name) + '</p>' +
        P('<b style="color:' + NAVY + '">' + esc(C.payText(j)) + '</b>', 'margin:0 0 6px;font-size:14px;') + P(esc(j.what), 'margin:0 0 6px;font-size:14px;') +
        (tg.length ? P('<b>GCSE topics:</b> ' + esc(tg.map(function (x) { return x.k + ': ' + x.t.join(' \u00b7 '); }).join('; ')), 'margin:0 0 6px;font-size:14px;') : '') +
        P(A(j.url, 'Full job profile', true), 'margin:0;font-size:14px;') + '</td></tr></table>';
    }).join('');
    var next = st.y && D.next[st.y] ? H('Next steps') + list(D.next[st.y].map(C.plain)) : '';
    var dates = C.timelineItems().filter(function (it) { return !it.cls; }).map(function (it) { return it.date + ': ' + it.title; });
    var advice = esc(C.ADVISORY).replace(/https:\/\/[^\s<]+/, function (u) { return A(u, C.shortUrl(u)); });
    return TABLE + 'width="100%" style="background:#EEF1F3"><tr><td align="center" style="padding:16px 8px">' +
      TABLE + 'width="600" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:12px;overflow:hidden">' +
      '<tr><td><a href="' + esc(tool) + '"><img src="' + esc(base) + 'assets/email-banner.png" width="600" alt="Clean Energy Skills, University of Salford. Join the dots from your GCSEs to clean energy jobs." style="display:block;width:100%;max-width:600px;height:auto;border:0"></a></td></tr>' +
      '<tr><td style="padding:22px 24px 10px">' +
      '<h2 style="margin:0 0 8px;' + FONT + 'font-size:24px;line-height:1.2;font-weight:bold;letter-spacing:0;color:' + NAVY + '">' + esc(C.EMAIL_SUBJECT) + '</h2>' + P(esc(C.summaryText())) +
      H('Jobs that fit me') + jobs + next + (dates.length ? H('Key dates') + list(dates) : '') +
      TABLE + 'style="margin:18px 0 14px"><tr><td style="background:' + RED + ';border-radius:8px"><a href="' + esc(C.roadmapLink(st)) + '" style="display:inline-block;padding:13px 22px;' + FONT + 'font-size:16px;font-weight:bold;color:#FFFFFF;text-decoration:none">Build or update this roadmap online</a></td></tr></table>' +
      P(advice, 'font-size:13px;color:' + MUTED + ';') + '</td></tr>' +
      '<tr><td style="padding:16px 24px 20px;background:#F6F3EC;border-top:3px solid ' + RED + '">' + TABLE + 'width="100%"><tr>' +
      '<td width="64" valign="middle"><a href="' + esc(tool) + '"><img src="' + esc(base) + 'assets/icon-192.png" width="56" height="56" alt="Clean Energy Skills" style="display:block;width:56px;height:56px;border:0"></a></td>' +
      '<td valign="middle" style="padding-left:14px">' + P('From ' + A(tool, 'Clean Energy Skills') + ' by ' + A(C.PROFILE_URL, 'Professor Vahid Vahidinasab') + ', ' + A(UOS, 'University of Salford') + '. Information checked ' + esc(D.checked) + '.', 'margin:0;font-size:13px;') + '</td>' +
      '</tr></table></td></tr></table></td></tr></table>';
  }
  // Copies the preview as formatted text in the same tap (this way works without waiting, so a new message can open at once).
  function copyPreview() {
    // Copied from a full-width copy kept off screen, so the email is 600 pixels wide even when made on a phone.
    var node = document.createElement('div');
    node.className = 'email-copy'; node.setAttribute('aria-hidden', 'true'); node.innerHTML = emailHtml();
    document.body.appendChild(node);
    try {
      var sel = window.getSelection(), range = document.createRange();
      range.selectNodeContents(node); sel.removeAllRanges(); sel.addRange(range);
      var done = document.execCommand('copy');
      sel.removeAllRanges();
      return !!done;
    } catch (e) { return false; } finally { document.body.removeChild(node); }
  }
  // Copies formatted text. Where the browser cannot take formatted text directly, the preview itself is selected and copied.
  function copyRich(html, text, node, ok, fail) {
    var bySelection = function () {
      try {
        var sel = window.getSelection(), range = document.createRange();
        range.selectNodeContents(node); sel.removeAllRanges(); sel.addRange(range);
        var done = document.execCommand('copy');
        sel.removeAllRanges();
        if (done) ok(); else fail();
      } catch (e) { fail(); }
    };
    try {
      if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
        navigator.clipboard.write([new window.ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]).then(ok, bySelection);
        return;
      }
    } catch (e) { /* fall through */ }
    bySelection();
  }
  // The send buttons open a new email. Once the designed email has been copied they open it empty, ready for pasting;
  // before that they carry the plain version, as they always have.
  function setSendLinks() {
    var body = ui.rich ? '' : C.emailBody();
    $all('[data-send]').forEach(function (a) { a.setAttribute('href', C.SENDERS[a.getAttribute('data-send')].link(body)); });
  }
  function fillEmail() {
    var body = C.emailBody(), preview = document.getElementById('email-preview');
    document.getElementById('email-subject').value = C.EMAIL_SUBJECT;
    document.getElementById('email-body').value = body;
    if (preview) preview.innerHTML = emailHtml();
    ui.rich = false;
    setSendLinks();
    var tip = document.getElementById('email-status'); if (tip) tip.textContent = '';
    // On phones and tablets the email app is usually the easiest way, so it goes first.
    var grid = $('.send-grid'), app = $('[data-send="app"]');
    if (grid && app && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) grid.insertBefore(app, grid.firstChild);
  }
  function closeEmail() { ui.email = false; var p = document.getElementById('email-panel'), b = $('[data-act="email"]'); if (p) p.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); }
  function showFallback(text, msg) { var ta = document.getElementById('copy-fallback'); if (!ta) { toast(text); return; } ta.value = text; ta.hidden = false; ta.focus(); ta.select(); setStatus(msg); }
  function hideFallback() { var ta = document.getElementById('copy-fallback'); if (ta) ta.hidden = true; }
  function shareLink(data, copied, shown) {
    function copy() { copyText(data.url, function () { copied(); C.track('share'); }, shown); }
    if (navigator.share) navigator.share(data).then(function () { C.track('share'); }, function (err) { if (!err || err.name !== 'AbortError') copy(); });
    else copy();
  }
  var libs = null, pdfBusy = false;
  function loadScript(src) { return new Promise(function (resolve, reject) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = resolve; s.onerror = function () { reject({ code: 'lib' }); }; document.head.appendChild(s); }); }
  function loadPdf() {
    if (!libs) libs = Promise.all([window.PDFLib ? null : loadScript(C.PDFLIB_URL), S.pdf ? null : loadScript('js/pdf.js')]).then(function () { if (!window.PDFLib || !S.pdf) throw { code: 'lib' }; return window.PDFLib; });
    libs.then(null, function () { libs = null; });
    return libs;
  }
  function makePdf(btn) {
    if (pdfBusy) return;
    var mode = btn.getAttribute('data-mode') || 'summary';
    pdfBusy = true; btn.setAttribute('aria-busy', 'true'); hideFallback(); closeEmail();
    setStatus(mode === 'full' ? 'Making the full PDF...' : 'Making your PDF...');
    loadPdf().then(function (L) { return S.pdf.build(L, mode); }).then(function (bytes) {
      var url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), a = document.createElement('a');
      a.href = url; a.download = S.pdf.name(mode); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      setStatus(mode === 'full' ? 'Full PDF saved. Check your downloads.' : 'PDF saved. Check your downloads.');
      C.track('pdf');
    }, function (err) {
      setStatus(err && err.code === 'lib' ? 'The PDF maker did not load. Check your connection and try again, or use Copy text.' : 'Sorry, the PDF could not be made. Use Copy text or Email it instead.');
    }).then(function () { pdfBusy = false; btn.removeAttribute('aria-busy'); });
  }

  // ---------- Installing as an app ----------
  var installEvent = null;
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function canInstall() { return !standalone && (!!installEvent || isIos); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvent = e; var r = document.getElementById('install-row'); if (r) r.hidden = false; });
  window.addEventListener('appinstalled', function () { installEvent = null; var r = document.getElementById('install-row'); if (r) r.hidden = true; });

  // ---------- Taps ----------
  var ACT = {
    askclear: function () { ui.ans = null; ui.q = ''; var q = document.getElementById('search-q'); if (q) q.value = ''; showAnswer(false); showResults(); if (q) q.focus(); announce('Cleared. Type a new search or question.'); },
    theme: function () { var next = isDark() ? 'light' : 'dark'; setTheme(next); toast((next === 'dark' ? 'Dark mode on.' : 'Light mode on.') + ' To match your device again, go to More, Appearance.'); },
    tosave: function () { var h = document.getElementById('save-h'); if (!h) return false; h.scrollIntoView({ block: 'start', behavior: C.reducedMotion() ? 'auto' : 'smooth' }); try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } return true; },
    example: function () { C.setView('example'); C.track('example'); go('#/roadmap'); return true; },
    mine: function () { if (C.hasAnswers(now().mine)) C.setView('mine'); go('#/roadmap'); return true; },
    useshared: function () { C.useShared(); returning = false; announce('These answers are now yours.'); go('#/roadmap'); },
    card: function (b) { moveCard(Number(b.getAttribute('data-arg'))); },
    routejob: function (b) { ui.routeJob = b.getAttribute('data-arg'); render(true); var n = $('.rt-jobs [aria-pressed="true"]', view); if (n) n.focus(); announce('Showing the route to ' + C.JOB[ui.routeJob].name + '.'); },
    reset: function () {
      // Start again sits next to the main button, so check before clearing real answers.
      if (C.hasAnswers(now().mine) && !window.confirm('Clear all your answers and start again?')) return;
      C.reset(); returning = false; ui.email = false; announce('Your answers are cleared.'); if (route.name === 'q') go('#/q/1'); else { toast('Your answers are cleared from this device.'); go('#/'); } updateWelcome(); },
    pause: function (b) {
      ui.moving = !ui.moving;
      var svg = $('#moving svg'); if (svg && svg.pauseAnimations) { if (ui.moving) svg.unpauseAnimations(); else svg.pauseAnimations(); }
      b.parentNode.classList.toggle('is-paused', !ui.moving);
      $('use', b).setAttribute('href', '#i-' + (ui.moving ? 'pause' : 'play')); $('span', b).textContent = ui.moving ? 'Pause' : 'Play';
    },
    jobsview: function (b) { ui.jobs = b.getAttribute('data-v'); render(true); var n = $('[data-act="jobsview"][data-v="' + ui.jobs + '"]'); if (n) n.focus(); },
    pdf: function (b) { makePdf(b); },
    // A QR code of this roadmap's own link, drawn on the device. The library is fetched only now.
    myqr: function (b) {
      var panel = document.getElementById('qr-panel'); if (!panel) return;
      if (!panel.hidden) { panel.hidden = true; b.setAttribute('aria-expanded', 'false'); return; }
      var link = C.roadmapLink(now().state);
      (window.qrcode ? Promise.resolve() : loadScript('vendor/qrcode-generator-1.4.4.js')).then(function () {
        var q = window.qrcode(0, 'M'); q.addData(link); q.make();
        var n = q.getModuleCount(), quiet = 4, d = '';
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + quiet) + ' ' + (r + quiet) + 'h1v1h-1z';
        panel.innerHTML = '<svg class="my-qr" viewBox="0 0 ' + (n + quiet * 2) + ' ' + (n + quiet * 2) + '" role="img" aria-label="QR code that opens this roadmap" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#FFFFFF"/><path fill="#000000" d="' + d + '"/></svg>' +
          '<p class="small">Scan it with a phone camera to open this roadmap. Whoever scans it sees ' + (now().view === 'mine' ? 'your four answers' : 'the four answers') + ', nothing else.</p>';
        panel.hidden = false; b.setAttribute('aria-expanded', 'true'); setStatus('QR code shown.');
      }, function () { setStatus('The QR code could not be made. Check your connection and try again.'); });
    },
    classlink: function () { var u = D.config.toolUrl + '#/q/1'; copyText(u, function () { setStatus('Class link copied. It opens on question 1.'); }, function () { setStatus(u); }); },
    print: function () { $all('details.rt-more', view).forEach(function (d) { d.open = true; }); window.print(); },
    locate: function () {
      var st = document.getElementById('loc-status'), pos = null, ready = false, over = false;
      var say = function (m) { if (st) st.textContent = m; };
      var finish = function () {
        if (over || !pos || !ready) return;
        over = true;
        var a = areaAt(pos.latitude, pos.longitude); pos = null;
        if (!a) { say('Your location looks to be outside the areas this guide covers. Please choose the nearest one.'); return; }
        C.setArea(a); areaChanged();
        say('Your location suggests ' + D.nearNames[a] + ', so it is now chosen. If that is wrong, choose your area.');
      };
      if (!D.config.locate) return;   // switched off in data/guide.js
      if (!navigator.geolocation) { say('This browser cannot share a location. Please choose your area.'); return; }
      say('Asking your device for your location\u2026');
      loadPlaces(function (ok) { if (!ok) { over = true; say('Sorry, that did not work. Please choose your area.'); return; } ready = true; finish(); });
      navigator.geolocation.getCurrentPosition(function (p) { pos = { latitude: p.coords.latitude, longitude: p.coords.longitude }; finish(); },
        function (err) { if (over) return; over = true; say(err && err.code === 1 ? 'Your location was not shared. Please choose your area.' : 'Your device could not find your location. Please choose your area.'); },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    },
    email: function (b) { hideFallback(); setStatus(''); ui.email = !ui.email; document.getElementById('email-panel').hidden = !ui.email; b.setAttribute('aria-expanded', String(ui.email)); if (ui.email) fillEmail(); },
    emailrich: function () {
      copyRich(emailHtml(), C.emailBody(), document.getElementById('email-preview'),
        function () { var tip = document.getElementById('email-status'); if (tip) tip.textContent = 'Designed email copied. Open a new message, press and hold in it, or right-click, and choose Paste.'; C.track('copy'); },
        function () { setStatus('Your browser did not allow copying. Select the preview, copy it, then paste it into a new email.'); });
    },
    emailcopy: function () {
      var text = 'Subject: ' + C.EMAIL_SUBJECT + '\n\n' + document.getElementById('email-body').value;
      copyText(text, function () { setStatus('Message copied. Paste it into a new email.'); C.track('copy'); }, function () { var ta = document.getElementById('email-body'); ta.focus(); ta.select(); setStatus('Select the message text and copy it.'); });
    },
    copy: function () {
      var text = C.roadmapText(); closeEmail();
      // The copied text carries the roadmap's own link, so pasting it into a chat lets a parent open the same roadmap.
      if (now().view === 'mine' && C.hasAnswers(now().mine)) text += '\n\nOpen this roadmap: ' + C.roadmapLink(now().mine) + '\nIt is free and needs no sign-up. The link shows the four answers, nothing else.';
      copyText(text, function () { hideFallback(); setStatus('Copied. Paste it into a message, email or note.'); C.track('copy'); }, function () { showFallback(text, 'Select all the text in the box below and copy it.'); });
    },
    share: function () {
      var link = C.roadmapLink(now().mine); closeEmail(); hideFallback(); setStatus('');
      shareLink({ title: 'My clean energy skills roadmap', text: 'My clean energy skills roadmap, from school. It is free to open and needs no sign-up.', url: link }, function () { setStatus('Link copied. Anyone who opens it sees this roadmap, with your four answers.'); }, function () { showFallback(link, 'Select the link in the box below and copy it.'); });
    },
    sharetool: function () { shareLink({ title: TOOL, text: 'Join the dots from your GCSEs to clean energy jobs', url: D.config.toolUrl + '?src=share' }, function () { setStatus('Link copied.', 'share-status'); }, function () { setStatus(D.config.toolUrl, 'share-status'); }); },
    copylink: function () { copyText(D.config.toolUrl, function () { setStatus('Link copied.', 'share-status'); C.track('share'); }, function () { setStatus(D.config.toolUrl, 'share-status'); }); },
    sharejob: function (b) {
      var j = C.JOB[b.getAttribute('data-arg')], url = D.config.toolUrl + 'jobs/' + C.slug(j.name) + '.html';
      shareLink({ title: j.name, url: url }, function () { setStatus('Link copied.', 'job-status'); }, function () { setStatus(url, 'job-status'); });
    },
    install: function () {
      if (installEvent) { installEvent.prompt(); installEvent = null; }
      else setStatus('On an iPhone or iPad: tap Share in Safari, then Add to Home Screen.', 'more-status');
    },
    timer: function (b) {
      var num = document.getElementById('t-num'), lab = document.getElementById('t-lab');
      if (tick) { stopTimer(); lab.textContent = 'Carry on'; return; }
      lab.textContent = 'Pause';
      tick = setInterval(function () {
        var s = Math.max(0, Number(b.getAttribute('data-secs')) - 1); b.setAttribute('data-secs', s);
        num.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
        if (!s) { stopTimer(); lab.textContent = 'Time is up'; announce('Time is up.'); }
      }, 1000);
    }
  };
  // "Skip to the content" stays on the screen that is showing and moves to its heading (its #app address would otherwise load the welcome screen).
  $('.skip').addEventListener('click', function (e) {
    e.preventDefault();
    var h = $('h1', view.hidden ? welcome : view) || document.getElementById('app');
    try { h.focus({ preventScroll: true }); } catch (err) { h.focus(); }
    h.scrollIntoView();
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act],[data-part],[data-send],[data-dm]') : null;
    if (!t) return;
    if (t.hasAttribute('data-dm')) {
      ui.focus = { type: t.getAttribute('data-dm'), id: t.getAttribute('data-id') };
      drawMap();
      var names = mapLinks(ui.focus), label = t.querySelector('.dm-label').textContent;
      announce(names.length ? label + (ui.focus.type === 'job' ? ' uses topics from ' : ' is used by ') + names.join(', ') + '.' : label + ' has no lines to these ' + (ui.focus.type === 'job' ? 'subjects' : 'four jobs') + '.');
      return;
    }
    if (t.hasAttribute('data-send')) {
      var key = t.getAttribute('data-send'), text = document.getElementById('email-body').value;
      var lead = key === 'app' ? 'Opening your email app. If nothing opens, pick Gmail or Outlook instead.' : 'Opening ' + C.SENDERS[key].name + ' in a new tab.', also = ' Your roadmap is copied too, in case you need to paste it.';
      var tip = document.getElementById('email-status');
      ui.rich = copyPreview();
      setSendLinks();   // the link opens an empty message once the designed email is on the clipboard
      if (ui.rich) { if (tip) tip.textContent = 'Designed email copied. ' + lead + ' Now press and hold in the message, or right-click, and choose Paste.'; setStatus(''); }
      else if (copyNow(text)) setStatus(lead + also); else { setStatus(lead); copyText(text, function () { setStatus(lead + also); }, function () {}); }
      C.track('email');
      return;
    }
    if (t.hasAttribute('data-part')) {
      var id = t.getAttribute('data-part');
      if (route.name !== 'home') { go('#/home/' + id); return; }
      ui.part = ui.part === id ? null : id;
      $all('[data-part]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-part') === ui.part)); });
      document.getElementById('part-box').innerHTML = partPanel();
      try { history.replaceState(null, '', '#/home' + (ui.part ? '/' + ui.part : '')); } catch (err) { /* the address stays as it was */ }
      return;
    }
    var act = ACT[t.getAttribute('data-act')];
    if (act && act(t) === true) e.preventDefault();
  });
  document.addEventListener('change', function (e) {
    var el = e.target, n = el.name;
    if (n === 'area') { C.setArea(el.value); if (route.name === 'route') { render(true); var ar = $('input[name="area"]:checked', view); if (ar) ar.focus(); announce('Showing links ' + areaIn(el.value) + '.'); return; } areaChanged(); if (document.getElementById('pw-local')) announce('Showing courses and who to ask ' + areaIn(el.value) + '.'); return; }
    if (n === 'theme') { setTheme(el.value); return; }
    if (n === 'plan') {
      var job = el.getAttribute('data-job'); C.planTick(job, el.value, el.checked);
      var done = C.planDone(job), all = C.planFor(job), k = all.filter(function (i) { return done[i.id]; }).length, pn = document.getElementById('plan-n');
      if (pn) pn.textContent = planCount(k, all.length);
      return;
    }
    if (['year', 'interest', 'sci', 'subject', 'style'].indexOf(n) === -1) return;
    var checked = function (name) { return $all('input[name="' + name + '"]:checked', view).map(function (x) { return x.value; }); };
    var patch = {};
    if (n === 'year') patch.y = Number(el.value);
    if (n === 'interest') patch.interests = checked('interest').slice(0, C.MAX_INTERESTS);
    if (n === 'sci') { patch.sci = el.value; patch.s3 = true; }
    if (n === 'subject') { patch.subjects = checked('subject'); patch.s3 = true; }
    if (n === 'style') patch.style = el.value;
    C.answer(patch);
    ui.email = false;
    if (n === 'interest') {   // at three, the rest switch off until one is unticked
      var full = now().mine.interests.length >= C.MAX_INTERESTS;
      $all('input[name="interest"]', view).forEach(function (x) { var off = full && !x.checked; x.disabled = off; x.parentNode.classList.toggle('is-off', off); });
      document.getElementById('int-hint').textContent = full ? 'You have picked three. Untick one to swap it.' : 'Pick up to three.';
    }
    var m = now().mine, count = C.answeredCount(m);
    announce(C.saveFailed() ? 'This device cannot keep your answers. Download the PDF before you close the page.' : 'Saved. ' + count + ' of 4 questions answered.');
    if (m.y && count >= 2) C.track('own');
  });
  window.addEventListener('hashchange', function () {
    if (/(?:^#|&)r=/.test(location.hash)) C.readShared();
    render();
  });
  // Printing the roadmap screen prints the whole roadmap, not only what is on screen.
  window.addEventListener('beforeprint', function () {
    var box = document.getElementById('print-all'); if (!box) return;
    box.innerHTML = '<h2>' + (demo() ? 'Jobs that fit this pupil' : 'Jobs that fit you') + '</h2>' + now().top.map(function (r) { return '<article class="print-job"><h3>' + esc(r.job.name) + '</h3><p><b>' + pay(r.job) + '</b> a year, from starting pay to experienced</p>' + jobBody(r) + '</article>'; }).join('') +
      '<h2>' + (demo() ? 'Timeline for this pupil' : 'Your timeline') + '</h2>' + datesList() + '<h2>GCSE topics to look out for</h2>' + topicsBlock() + '<h2>What to do next</h2>' + nextList() + '<h2>For parents and carers</h2>' + parentsList() +
      '<h2>Good to know</h2><ul class="ticks">' + D.goodToKnow.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul><h2>Words explained</h2>' + wordsHtml(D.words);
    $all('details', box).forEach(function (d) { d.open = true; });
  });
  window.addEventListener('afterprint', function () { var box = document.getElementById('print-all'); if (box) box.innerHTML = ''; });

  // Search or ask: the forms, and the example and follow-up buttons
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'home-ask') {
      e.preventDefault();
      var h = document.getElementById('home-q'), text = h.value.trim();
      if (!text) { h.focus(); return; }
      h.value = ''; go('#/search'); ask(text);
      return;
    }
    if (e.target.id !== 'search-form') return;
    e.preventDefault();
    var q = document.getElementById('search-q');
    if (!q.value.trim()) { q.focus(); return; }
    ask(q.value);
    // On a phone, close the keyboard so it does not cover the answer. With a keyboard and mouse, keep typing.
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) q.blur();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-askq]') : null;
    if (!b) return;
    if (route.name !== 'search') go('#/search');
    ask(b.getAttribute('data-askq'));
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'search-q') return;
    ui.q = e.target.value;
    showResults();
  });
  // The lines are drawn to fit the screen, so they are drawn again when it turns or changes size, and when the fonts arrive.
  var mapTimer = null;
  function redrawSoon() { clearTimeout(mapTimer); mapTimer = setTimeout(drawMap, 80); }
  window.addEventListener('resize', redrawSoon);
  window.addEventListener('orientationchange', redrawSoon);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawMap, function () {});

  // ---------- Start ----------
  document.getElementById('w-article').innerHTML = articleCard();
  showTheme();
  render();
  document.documentElement.classList.add('js-ready');   // the start button stops saying "loading" (see index.html)
  if (C.statsOn()) { C.track('visit'); if (C.visitSource()) C.track('source', C.visitSource()); }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* the tool works without it */ });
      // A while after loading, ask the worker to save the PDF maker, teacher pack and job pages for offline use.
      setTimeout(function () { navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage('save-rest'); }).catch(function () {}); }, 12000);
    });
  }
})(window.SLES);
