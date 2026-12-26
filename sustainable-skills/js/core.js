/* The parts of the tool that do not touch the page: saved answers, job matching, key dates, the words for
   email and copy, share links and the anonymous counter. This code is carried over unchanged from the
   version it replaces, so a roadmap comes out the same. The screens are in app.js; the PDF is in pdf.js. */
(function (S) {
  'use strict';
  var D = S.data;
  var CONFIG = D.config, QR_HEX = D.qr, INTERESTS = D.interests, SUBJECTS = D.subjects, SEPARATE_SRC = D.separateSrc, TOPICS = D.topics,
    JOBS = D.jobs, ROLES = D.roles, WORDS = D.words, PARTS = D.parts, NEAR = D.near, NEAR_NAMES = D.nearNames, ADVICE = D.advice,
    STYLES = D.styles, STYLE_BONUS = D.styleBonus, STYLE_PHRASE = D.stylePhrase, NEXT = D.next, SOURCES = D.sources, STORIES = D.stories || [];
  var EXAMPLE_WHO = D.exampleWho;
  var AREA_KEY = 'gcse-clean-energy-roadmap-area';
  var area = (function () { try { var a = window.localStorage.getItem(AREA_KEY); return NEAR[a] ? a : ''; } catch (e) { return ''; } })();


  function routeText(j) { return j.routes.map(function (r) { return r.k + ': ' + r.v; }).join(' | '); }
  function wordsIn(text) { return WORDS.filter(function (w) { return w.m.test(text); }); }
  function wordsHtml(list) { return list.map(function (w) { return '<div><dt>' + esc(w.t) + '</dt><dd>' + esc(w.d) + '</dd></div>'; }).join(''); }
  function wordsBox(list) { return list.length ? '<details class="words"><summary>What do these words mean?</summary><dl>' + wordsHtml(list) + '</dl></details>' : ''; }
  // The words used in the current roadmap: its four jobs' routes and its timeline.
  function roadmapWords() {
    var text = currentTop.map(function (r) { return routeText(r.job); }).join(' | ') + ' | ' + timelineItems().map(function (it) { return it.title + ' ' + it.detail; }).join(' ');
    return wordsIn(text);
  }

  var SUBJ = {}; SUBJECTS.forEach(function (s) { SUBJ[s.id] = s; });
  var JOB = {}; JOBS.forEach(function (j) { JOB[j.id] = j; });
  var INT = {}; INTERESTS.forEach(function (i) { INT[i.id] = i; });
  var PART = {}; PARTS.forEach(function (p) { PART[p.id] = p; });

  var MAX_INTERESTS = 3;
  var KEY = 'gcse-clean-energy-roadmap-v1';
  var PDFLIB_URL = 'vendor/pdf-lib-1.17.1.min.js';   // pdf-lib 1.17.1 (MIT licence), served from this site
  var PROFILE_URL = 'https://www.salford.ac.uk/our-staff/vahid-vahidinasab';
  // Adding ?sample-stories to the address shows how a story looks, with a clear sample label. It never shows otherwise.
  var SAMPLE_STORIES = /[?&]sample-stories\b/.test(location.search) ? [
    { job: 'heatpump', quote: 'I liked science but wanted to work with my hands. Now I fit heat pumps and spend one day a week at college.', name: 'Sample name', detail: 'Apprentice heat pump engineer, age 19' },
    { job: 'solar', quote: 'Every roof is different, so no two days are the same. I like seeing a family\u2019s first sunny-day reading.', name: 'Sample name', detail: 'Solar panel installer, age 23' },
    { job: 'electronics', quote: 'I design the circuit boards inside car chargers. Maths and physics at school were the start.', name: 'Sample name', detail: 'Electronics engineer, age 27' }
  ] : [];
  function storyHtml(jobId) {
    var s = STORIES.filter(function (x) { return x.job === jobId; })[0], sample = false;
    if (!s) { s = SAMPLE_STORIES.filter(function (x) { return x.job === jobId; })[0]; sample = !!s; }
    if (!s) return '';
    return '<figure class="story">' + (sample ? '<span class="story-sample">Sample layout, not a real person</span>' : '') + '<blockquote>\u201C' + esc(s.quote) + '\u201D</blockquote><figcaption>' + esc(s.name) + ', ' + esc(s.detail) + '</figcaption></figure>';
  }


  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '£' + n.toLocaleString('en-GB'); }
  // File names of the job and subject pages; the same rule as slug() in _build/build-pages.mjs.
  function slug(name) { return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function joinList(arr) { if (arr.length <= 1) return arr.join(''); return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1]; }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function reducedMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function shortUrl(u) { return String(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); }
  function paperUrl() { return CONFIG.paperDoi ? 'https://doi.org/' + CONFIG.paperDoi.replace(/^https?:\/\/(dx\.)?doi\.org\//, '') : ''; }

  // ---------- State ----------
  function cleanState(s) {
    var out = { y: null, interests: [], sci: 'combined', subjects: [], style: null, s3: false };
    if (s && typeof s === 'object') {
      if ([7, 8, 9, 10, 11].indexOf(s.y) !== -1) out.y = s.y;
      if (Array.isArray(s.interests)) out.interests = s.interests.filter(function (i) { return !!INT[i]; }).slice(0, MAX_INTERESTS);
      if (s.sci === 'separate' || s.sci === 'unsure') out.sci = s.sci;   // 'unsure' is the "Not sure yet" answer: the roadmap then uses the topics every science course shares
      if (Array.isArray(s.subjects)) out.subjects = s.subjects.filter(function (i) { return SUBJ[i] && !SUBJ[i].core; });
      if (STYLE_BONUS[s.style]) out.style = s.style;
      out.s3 = !!s.s3 || out.subjects.length > 0 || out.sci !== 'combined';
    }
    return out;
  }
  function hasAnswers(s) { return !!(s.y || s.interests.length || s.subjects.length || s.style || s.sci !== 'combined' || s.s3); }
  function answeredCount(s) { return (s.y ? 1 : 0) + (s.interests.length ? 1 : 0) + (s.s3 ? 1 : 0) + (s.style ? 1 : 0); }
  function loadMine() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && saved.touched === false) return cleanState({});
        return cleanState(saved);
      }
    } catch (e) { /* storage unavailable: start blank */ }
    return cleanState({});
  }
  var saveBroken = false;
  function saveMine() {
    try { window.localStorage.setItem(KEY, JSON.stringify(mine)); saveBroken = false; } catch (e) { saveBroken = true; /* not saved, page still works, and the status line says so */ }
  }

  // The form always holds the pupil's own answers ("mine"); the roadmap shows the example or theirs, and says which.
  var EXAMPLE = cleanState(D.example);
  var mine = loadMine();
  // A link can reopen a roadmap. The answers travel after the # in the address, which browsers never send to a server.
  function encodeState(s) {
    return [s.y || 0, s.interests.join('-') || 0, s.s3 ? (s.sci === 'separate' ? 's' : s.sci === 'unsure' ? 'u' : 'c') : 'n', s.subjects.join('-') || 0, s.style || 0].join('.');
  }
  function decodeState(code) {
    var p = String(code).split('.');
    if (p.length !== 5) return null;
    var st = cleanState({ y: Number(p[0]), interests: p[1] === '0' ? [] : p[1].split('-'), sci: p[2] === 's' ? 'separate' : p[2] === 'u' ? 'unsure' : 'combined', subjects: p[3] === '0' ? [] : p[3].split('-'), style: p[4], s3: p[2] !== 'n' });
    return hasAnswers(st) && encodeState(st) === code ? st : null;   // anything that is not a real set of answers is ignored
  }
  var SHARED_KEY = 'gcse-clean-energy-roadmap-shared';
  function sharedFromAddress(useKept) {
    var m = /(?:^#|&)r=([a-z0-9.\-]+)/.exec(location.hash), code = m ? m[1] : null;
    // Kept for this visit only, so a reload does not lose a roadmap someone sent. Cleared when the person leaves it.
    try { if (code) window.sessionStorage.setItem(SHARED_KEY, code); else if (useKept) code = window.sessionStorage.getItem(SHARED_KEY); } catch (e) { /* the address alone still works */ }
    var st = code ? decodeState(code) : null;
    return st && encodeState(st) !== encodeState(mine) ? st : null;   // a link to your own roadmap just opens yours
  }
  function roadmapLink(s) { return CONFIG.toolUrl + '?src=share#r=' + encodeState(s); }
  function clearAddress() {
    if (!/(?:^#|&)r=/.test(location.hash)) return;
    try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* the address stays; nothing else changes */ }
  }
  // The roadmap shows the example, a roadmap someone shared ("shared"), or the pupil's own ("mine"), and says which.
  var shared = sharedFromAddress(true);
  var view = shared ? 'shared' : hasAnswers(mine) ? 'mine' : 'example';
  var state = view === 'shared' ? shared : view === 'example' ? EXAMPLE : mine;
  var currentTop = [];

  // ---------- Derived data ----------
  function chosenSubjects() {
    return SUBJECTS.filter(function (s) { return s.core || state.subjects.indexOf(s.id) !== -1; }).map(function (s) { return s.id; });
  }
  function activeTopics() {
    var chosen = chosenSubjects();
    return TOPICS.filter(function (t) { return chosen.indexOf(t.s) !== -1 && (!t.triple || state.sci === 'separate'); });
  }
  function subjLabel(id) {
    if (id === 'science') return state.sci === 'separate' ? 'Separate sciences' : state.s3 && state.sci === 'combined' ? 'Combined science' : 'Science';   // the course is named only once the pupil has chosen it
    return SUBJ[id].name;
  }
  function rankJobs() {
    var topics = activeTopics();
    return JOBS.map(function (j, i) {
      var im = j.interests.filter(function (x) { return state.interests.indexOf(x) !== -1; });
      var links = topics.filter(function (t) { return t.jobs.indexOf(j.id) !== -1; });
      var per = {};
      links.forEach(function (t) { per[t.s] = (per[t.s] || 0) + 1; });
      var sw = 0;
      Object.keys(per).forEach(function (s) { sw += Math.min(per[s], 2) * (SUBJ[s].core ? 0.5 : 1.5); });
      var st = state.style ? STYLE_BONUS[state.style][j.style] : 0;
      return { job: j, im: im, links: links, score: im.length * 3 + sw + st - i * 0.01 };
    }).sort(function (a, b) { return b.score - a.score; });
  }
  // The top jobs, making sure every interest the pupil picked shows up in at least one of them.
  function pickTop(ranked, n) {
    var top = ranked.slice(0, n);
    function fits(r, id) { return r.job.interests.indexOf(id) !== -1; }
    state.interests.forEach(function (id) {
      if (top.some(function (r) { return fits(r, id); })) return;
      var cand = ranked.filter(function (r) { return top.indexOf(r) === -1 && fits(r, id); })[0];
      if (!cand) return;
      // Swap out the lowest-ranked job whose interests the others still cover.
      for (var i = top.length - 1; i >= 0; i--) {
        var others = top.filter(function (r, k) { return k !== i; }).concat([cand]);
        var keepsAll = state.interests.every(function (x) { return !fits(top[i], x) || others.some(function (r) { return fits(r, x); }); });
        if (keepsAll) { top[i] = cand; return; }
      }
    });
    return top.sort(function (a, b) { return b.score - a.score; });
  }
  function jobTopics(r) {
    return r.links.slice().sort(function (a, b) { return (SUBJ[a.s].core ? 1 : 0) - (SUBJ[b.s].core ? 1 : 0); }).slice(0, 4);
  }
  function topicSubject(t) { return t.s === 'science' && t.triple ? 'Separate ' + t.triple : SUBJ[t.s].short; }
  function topicGroups(r) {
    var groups = [];
    jobTopics(r).forEach(function (t) {
      var k = topicSubject(t), g = groups.filter(function (x) { return x.k === k; })[0];
      if (g) g.t.push(t.t); else groups.push({ k: k, t: [t.t] });
    });
    return groups;
  }
  function edges() {
    var topics = activeTopics();
    var out = [];
    chosenSubjects().forEach(function (s) {
      currentTop.forEach(function (r) {
        var n = topics.filter(function (t) { return t.s === s && t.jobs.indexOf(r.job.id) !== -1; }).length;
        if (n) out.push({ s: s, j: r.job.id, n: n });
      });
    });
    return out;
  }
  // School years and exams are different in Scotland and Northern Ireland, so no screen, PDF or email gives dates there.
  function ownYears() { return area === 'sco' || area === 'ni'; }
  function noDatesNote() { return ownYears() ? 'Dates are not shown for ' + (area === 'sco' ? 'Scotland' : 'Northern Ireland') + ', because school years and exams are different there. Ask your school for your own dates.' : ''; }
  function by2030(now) { return now.getFullYear() < 2031 ? [{ key: 2030.5, cls: 'ctx', date: 'By 2030', title: 'Clean energy jobs expected to double', detail: 'The government expects the sector to employ 860,000 people.' }] : []; }
  var AT_18 = 'A job, a higher or degree apprenticeship, a higher technical qualification or a degree. Many sustainable energy jobs start with an apprenticeship.';
  function timelineItems(when) {
    var y = state.y;
    if (!y) return [];
    var now = when || new Date();
    if (ownYears()) return [{ cls: 'now', date: 'Now', title: 'Find out about the jobs', detail: 'Read what each job involves, and ask your school about meeting people who do it.' }]
      .concat(y <= 9 ? [{ date: 'Next', title: 'Choose your subjects', detail: 'Ask your school when you choose, and which subjects can include an energy project.' }] : [])
      .concat([{ date: 'In your exam year', title: 'Apply for your next step', detail: 'Apply to colleges and apprenticeships. Ask your school when the deadlines are.' },
        { date: 'At 16', title: 'Your next step at 16', detail: 'An apprenticeship, a college course, or more study at school. Ask your careers adviser which fits.' },
        { date: 'At 18', title: 'Your next step at 18', detail: AT_18 }], by2030(now));
    var a = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
    var exam = a + (11 - y) + 1;
    var nowKey = now.getFullYear() + now.getMonth() / 12;
    var items = [];
    var nowText = {
      7: 'A good time to explore. Solar panels, heat pumps, home batteries and chargers are appearing on more homes, and each one needs people to install it and keep it running.',
      8: 'A good time to explore subjects and clubs before you choose your options.',
      9: 'Options year. The subjects you pick now shape what you can study at 16.',
      10: 'You are in the first year of your GCSE courses.',
      11: 'Your GCSE year, and the time to apply for what comes next.'
    };
    items.push({ key: nowKey, cls: 'now', date: 'Now', title: 'Year ' + y, detail: nowText[y] });
    if (y <= 9) {
      var oy = a + (9 - y) + 1;
      items.push({ key: oy + 0.15, date: 'Spring ' + oy, title: 'Choose your GCSE options', detail: 'Most schools do this in Year 9, and a few in Year 8. Ask which subjects can include an energy project.' });
      var ty = a + (10 - y);
      var tNote = 'Your two-year GCSE courses begin.';
      if (ty >= 2029) tNote = 'New technical routes from age 14 are planned from September 2028, and vocational GCSEs in some subjects from as early as September 2029. You could be among the first to take one.';
      else if (ty === 2028) tNote = 'New technical routes from age 14 are planned to start in September 2028, with more links to employers and work experience.';
      items.push({ key: ty + 0.7, id: 'courses', date: 'September ' + ty, title: 'Start your GCSE courses', detail: tNote });
    }
    items.push({ key: exam - 1 + 0.8, date: 'Autumn ' + (exam - 1) + ' to spring ' + exam, title: 'Apply for your next step', detail: (y === 11 ? 'This is happening now. ' : '') + 'Apply to colleges, sixth forms and apprenticeships. Most deadlines fall during Year 11.' });
    items.push({ key: exam + 0.45, id: 'exams', date: 'May to June ' + exam, title: 'GCSE exams', detail: 'Results day is in August. Aim for at least a grade 4 in English and maths, because most T Levels and advanced apprenticeships ask for it.' });
    items.push({ key: exam + 0.7, date: 'September ' + exam, title: 'Your next step at 16', detail: post16Detail(exam) });
    items.push({ key: exam + 2.6, date: String(exam + 2), title: 'Your next step at 18', detail: AT_18 });
    items = items.concat(by2030(now));
    items.sort(function (p, q) { return p.key - q.key; });
    return items;
  }
  function post16Detail(exam) {
    var tlevel = null;
    for (var i = 0; i < currentTop.length && !tlevel; i++) {
      currentTop[i].job.routes.forEach(function (r) { if (!tlevel && r.k === 'T Level') tlevel = r.v.split(',')[0].split(' (')[0]; });
    }
    var text;
    if (state.style === 'hands') text = 'An apprenticeship, or a T Level' + (tlevel ? ' such as ' + tlevel : '') + '.';
    else if (state.style === 'class') text = 'A levels, for example maths and a science, or a mix of A levels and V Levels.';
    else text = 'A T Level, V Levels, A levels or an apprenticeship.';
    if (exam >= 2027 && state.style !== 'class') text += ' V Levels are new from September 2027 and can be mixed with A levels.';
    return text + ' You must stay in education or training until you are 18.';
  }

  function summaryText() {
    var parts = [];
    parts.push(state.y ? 'Year ' + state.y : 'Year not chosen yet');
    if (state.interests.length) parts.push('enjoys ' + joinList(state.interests.map(function (i) { return INT[i].short; })));
    if (!state.s3) parts.push('GCSE subjects not chosen yet');
    else parts.push((state.sci === 'unsure' ? 'not sure of the science course yet · takes ' : 'takes ') + joinList(chosenSubjects().map(function (id) { return id === 'dt' ? 'D&T' : lower(subjLabel(id)); })));
    if (state.style) parts.push(STYLE_PHRASE[state.style]);
    return parts.join(' · ');
  }

  var ADVISORY = 'Use this roadmap to explore, then talk to your school or college careers adviser before you choose. Information checked ' + D.checked + '. Official careers information for England: https://nationalcareers.service.gov.uk/';
  function plain(html) { return String(html).replace(/<[^>]+>/g, ''); }
  function anchorsIn(html) {
    var out = [], re = /<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g, m;
    while ((m = re.exec(html))) out.push([m[2], m[1]]);
    return out;
  }
  function payText(j) { return money(j.pay[0]) + ' to ' + money(j.pay[1]) + ' a year (starting pay to experienced)'; }

  function roadmapText() {
    var lines = ['My clean energy skills roadmap', summaryText(), '', 'Made with Clean Energy Skills: ' + CONFIG.toolUrl, ''];
    lines.push('Jobs that fit');
    currentTop.forEach(function (r, i) {
      var j = r.job;
      lines.push((i + 1) + '. ' + j.name + ': ' + payText(j));
      var tg = topicGroups(r);
      if (tg.length) lines.push('   GCSE topics: ' + tg.map(function (g) { return g.k + ': ' + g.t.join(' · '); }).join('; '));
      lines.push('   Ways in: ' + j.routes.map(function (x) { return x.k + ': ' + x.v; }).join('; '));
      lines.push('   More: ' + j.url);
    });
    var home = routeHome(routePick());
    lines.push('', 'My ' + home.name);
    home.stops.forEach(function (s) {
      lines.push('- ' + s.when + ': ' + s.what);
      if (s.more) lines.push('   ' + s.more);
      s.ways.forEach(function (w) { lines.push('   ' + w.k + ': ' + w.v); });
      if (s.wage) lines.push('   ' + wageText(s.wage));
    });
    lines.push('   The full route, with local courses and who to ask: ' + home.url);
    if (state.y) {
      lines.push('', 'Next steps');
      NEXT[state.y].forEach(function (t) { lines.push('- ' + plain(t)); });
    }
    lines.push('', ADVISORY);
    if (paperUrl()) lines.push('', 'The research behind this tool: ' + paperUrl());
    lines.push('', 'From Clean Energy Skills by Professor Vahid Vahidinasab, University of Salford. Information checked October 2026.');
    return lines.join('\n');
  }
  function emailBody() {
    var head = ['My clean energy skills roadmap', summaryText()];
    var jobsTop = 'Jobs that fit me (a year, starting pay to experienced):', jobsLinked = [jobsTop], jobsPlain = [jobsTop];
    currentTop.forEach(function (r, i) {
      var line = (i + 1) + '. ' + r.job.name + ', ' + money(r.job.pay[0]) + ' to ' + money(r.job.pay[1]);
      jobsPlain.push(line);
      jobsLinked.push(line, '   ' + r.job.url);
    });
    var next = state.y ? ['Next steps:'].concat(NEXT[state.y].map(function (t) { return '- ' + plain(t); })) : [];
    var home = routeHome(routePick()), route = ['My ' + home.name + ':'].concat(home.stops.slice(state.y ? 1 : 0, -1).map(function (s) { return '- ' + s.when + ': ' + s.what; }));
    var tail = [['Build or update this roadmap online: ' + roadmapLink(state)], [ADVISORY]];
    // The fullest version that fits: next steps say what to do now, so the route starts at its second stop, and a long
    // email loses its last next step first.
    var options = [[head, jobsLinked, route, next]];
    for (var n = next.length; n > 1; n--) options.push([head, jobsPlain, route, next.slice(0, n)]);
    options.push([head, jobsPlain, route], [head, jobsPlain]);
    for (var i = 0; i < options.length; i++) {
      var body = options[i].concat(tail).filter(function (b) { return b.length; }).map(function (b) { return b.join('\n'); }).join('\n\n');
      if (longestLink(body) <= EMAIL_MAX || i === options.length - 1) return body;
    }
  }
  // Each way to send opens a new email with the subject and message filled in.
  // Links stay under 2,000 characters: Windows does not pass longer email links to the email app.
  var EMAIL_SUBJECT = 'My clean energy skills roadmap';
  var EMAIL_MAX = 2000;
  function q(s) { return encodeURIComponent(s); }
  var SENDERS = {
    gmail: { name: 'Gmail', link: function (b) { return 'https://mail.google.com/mail/?view=cm&fs=1&su=' + q(EMAIL_SUBJECT) + '&body=' + q(b); } },
    outlook: { name: 'Outlook', link: function (b) { return 'https://outlook.live.com/mail/0/deeplink/compose?subject=' + q(EMAIL_SUBJECT) + '&body=' + q(b); } },
    school: { name: 'Outlook', link: function (b) { return 'https://outlook.office.com/mail/deeplink/compose?subject=' + q(EMAIL_SUBJECT) + '&body=' + q(b); } },
    app: { name: 'your email app', link: function (b) { return 'mailto:?subject=' + q(EMAIL_SUBJECT) + '&body=' + q(b.replace(/\n/g, '\r\n')); } }
  };
  function longestLink(body) {
    return Math.max.apply(null, Object.keys(SENDERS).map(function (k) { return SENDERS[k].link(body).length; }));
  }
  function qrRows() {
    // One string of 0s and 1s per row. Each hex digit is four modules; the code is as wide as it is tall.
    var rows = QR_HEX.split(','), n = rows.length;
    return rows.map(function (h) {
      var bits = '';
      for (var i = 0; i < h.length; i++) { var b = parseInt(h.charAt(i), 16).toString(2); while (b.length < 4) b = '0' + b; bits += b; }
      return bits.slice(bits.length - n);
    });
  }

  // ---------- The anonymous counter ----------
  var LIVE = (function () { try { var u = new URL(CONFIG.toolUrl); return location.hostname === u.hostname && location.pathname.indexOf(u.pathname) === 0; } catch (e) { return false; } })();
  var stats = { on: !!CONFIG.statsUrl, sent: {} };
  function statsBase() { return CONFIG.statsUrl.replace(/\/+$/, ''); }
  function track(event, src) {
    if (!stats.on || !LIVE || stats.sent[event]) return;
    stats.sent[event] = true;
    var url = statsBase() + '/hit', body = JSON.stringify(src ? { event: event, src: src } : { event: event });
    try { if (navigator.sendBeacon && navigator.sendBeacon(url, body)) return; } catch (e) { /* fall through */ }
    try { fetch(url, { method: 'POST', body: body, mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(function () {}); } catch (e) { /* counting is optional */ }
  }
  // Where a visit came from. A link can end ?src=newsletter (utm_source works too); only that short label is
  // counted, as a second message, so the visit count itself is unchanged. Letters, numbers and hyphens, 32 at most.
  function visitSource() {
    var m = /[?&](?:src|utm_source)=([^&#]*)/.exec(location.search), v = '';
    if (!m) return '';
    try { v = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return ''; }
    return v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
  }

  // ---------- Your route: from the pupil's year to the job, with dates ----------
  // When a way in usually starts. Level 2 and 3 apprenticeships, T Levels, college courses and A levels start at 16.
  // Higher and degree apprenticeships, degrees and routes that need work experience come at 18 or later.
  function routeAge(r) {
    var lv = /\(level (\d)\)/.exec(r.v);
    if (r.k === 'Apprenticeship') return lv && Number(lv[1]) >= 4 ? 18 : 16;
    if (r.k === 'T Level' || r.k === 'College' || r.k === 'Entry') return 16;
    return 18;
  }
  // The school year that started last September, and the summer of this pupil's GCSE exams.
  function schoolYears(y, when) {
    var d = when || new Date(), a = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
    return { start: a, exam: y ? a + (11 - y) + 1 : null };
  }
  var VACANCY = /^Search apprenticeship/;
  // The stops on the way to one job. With no year chosen the stops have no dates; with no area, no local links.
  // The dates and year names follow schools in England and Wales, so Scotland and Northern Ireland get none (own: true).
  function routeFor(id, when) {
    var j = JOB[id];
    if (!j) return null;
    var own = ownYears(), y = state.y, d = !!y && !own, sy = schoolYears(y, when), exam = d ? sy.exam : null, R = D.route || {};
    var pw = D.pathways && D.pathways[id];
    var local = pw && area ? pw.entries.filter(function (e) { return e.areas.indexOf(area) !== -1; }) : [];
    var links = function (steps) { return local.filter(function (e) { return steps.indexOf(e.step) !== -1 && !VACANCY.test(e.title); }); };
    var vac = local.filter(function (e) { return VACANCY.test(e.title); })[0] || null;
    var from16 = j.routes.filter(function (r) { return routeAge(r) === 16; }), from18 = j.routes.filter(function (r) { return routeAge(r) === 18; });
    var optional = [], seen = {};
    TOPICS.forEach(function (t) { if (t.jobs.indexOf(id) !== -1 && !SUBJ[t.s].core && !seen[t.s]) { seen[t.s] = 1; optional.push(SUBJ[t.s].name); } });
    var entry = (D.entry && D.entry[id] && D.entry[id].routes) || [];
    var stops = [];
    stops.push({ id: 'now', short: 'Find out about the job', when: y ? 'Now' : 'First', title: d ? 'Year ' + y + ': find out about the job' : 'Find out about the job',
      lead: 'Read what the job involves, and ask your school about meeting people who do it.', links: links([1, 2]) });
    if (y && y <= 9) stops.push({ id: 'options', short: 'Choose your GCSE options', when: d ? 'Spring ' + (sy.start + (9 - y) + 1) : 'Next', title: 'Choose your GCSE options',
      lead: optional.length ? 'This job uses topics from ' + joinList(optional) + ', as well as maths and science. Ask if your school offers ' + (optional.length === 1 ? 'it' : 'them') + '.' : 'This job mostly uses maths and science, which everyone takes.', links: [] });
    stops.push({ id: 'apply', short: 'Get your grades and apply', when: d ? 'Autumn ' + (exam - 1) + ' to spring ' + exam : own ? 'In your exam year' : 'In Year 11', title: own ? 'Get your grades and apply' : 'Year 11: get your grades and apply',
      lead: own ? 'Apply to colleges and apprenticeships. Ask your school when the deadlines are.' : (y === 11 ? 'This is happening now. ' : '') + 'Apply to colleges, sixth forms and apprenticeships. Most deadlines fall during Year 11.', entry: entry, links: links([3]) });
    stops.push({ id: 'start', short: from16.length ? 'Start training' : 'Stay in education or training', when: d ? 'September ' + exam : 'At 16', title: from16.length ? 'Start training at 16' : 'Your next step at 16', routes: from16,
      lead: from16.length ? 'These ways into the job start at 16.' : own ? 'The ways into this job start at 18. Look at what the ways in below ask for, then ask your careers adviser what to study from 16 to 18.' : 'The ways into this job start at 18. From 16 to 18 you stay in education or training: A levels, a T Level, V Levels or an apprenticeship. Look at what the ways in below ask for, then ask your careers adviser which fits.',
      wage: from16.some(function (r) { return r.k === 'Apprenticeship'; }) && R.wage ? R.wage : null, links: links([4]), vacancy: vac });
    stops.push({ id: 'up', short: from18.length ? (from16.length ? 'Move up' : 'Start training for the job') : 'Work, or keep training', when: d ? 'From ' + (exam + 2) : 'At 18', title: from18.length ? (from16.length ? 'Move up at 18' : 'Start training for the job at 18') : 'Your next step at 18', routes: from18,
      lead: from18.length ? 'These ways in usually come after A levels, a T Level or a level 3 apprenticeship.' : 'A job, a higher or degree apprenticeship, a higher technical qualification or a degree.', links: [] });
    stops.push({ id: 'job', short: j.name, when: 'The job', title: j.name, lead: j.what, pay: j.pay, links: [] });
    return { job: j, year: y, dated: d, own: own, area: area, exam: exam, stops: stops, vacancy: vac, ads: R.ads ? R.ads[area === 'ni' ? 'ni' : 'gb'] : null, hasLocal: local.length > 0, test: !!(pw && D.pathwayTest && !pathwayCheck(id, area)), checked: pathwayCheck(id, area) };
  }
  // The route to take home (PDF, email and copied text): one job, picked on the roadmap or opened last, else the best fit.
  // It holds the stops, the dates and the official ways in. Local courses and contacts stay on the route screen, beside
  // the note that says whether they have been checked.
  var routeJob = '';
  function pickRoute(id) { if (JOB[id]) routeJob = id; }
  function routePick() { return currentTop.some(function (r) { return r.job.id === routeJob; }) ? routeJob : currentTop[0].job.id; }
  function aAn(name) { return (/^[aeiou]/i.test(name) ? 'an ' : 'a ') + (/^[A-Z][a-z]/.test(name) ? lower(name) : name); }
  function routeHome(id, when) {
    var rt = routeFor(id, when);
    if (!rt) return null;
    var stops = rt.stops.map(function (s) {
      if (s.id === 'job') return { id: s.id, when: s.when, what: s.title + ', ' + payText(rt.job), more: '', ways: [] };
      return { id: s.id, when: s.when, what: s.short, more: s.routes && s.routes.length ? '' : s.lead, ways: (s.routes || []).map(function (r) { return { k: r.k, v: r.v }; }), wage: s.wage || null };
    });
    // Two dates that only the timeline has. The route stands in for the timeline on paper, so they go in too.
    if (rt.dated) timelineItems(when).forEach(function (it) {
      if (it.id !== 'courses' && it.id !== 'exams') return;
      var before = it.id === 'courses' ? 'apply' : 'start', at = stops.map(function (s) { return s.id; }).indexOf(before);
      stops.splice(at, 0, { id: it.id, when: it.date, what: it.title, more: it.id === 'exams' ? it.detail : '', ways: [] });
    });
    return { id: id, name: 'route to becoming ' + aAn(rt.job.name), url: CONFIG.toolUrl + '#/route/' + id, stops: stops };
  }
  function wageText(w) { return 'Apprentices are paid while they train. At 16 to 18 the legal minimum is £' + w.rate.toFixed(2) + ' an hour (£' + w.next.toFixed(2) + ' from ' + w.nextFrom + ').'; }
  // A careers adviser's check of one job's pathway in one area (D.pathwaySignoff in data/pathways.js), or null.
  // With no area chosen, a pathway counts as checked only when every area it has links for has been checked.
  var PW_AREAS = ['gm', 'eng', 'sco', 'wal', 'ni'], PW_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function pathwayCheck(id, a) {
    var pw = D.pathways && D.pathways[id], S = (D.pathwaySignoff && D.pathwaySignoff[id]) || {};
    if (!pw) return null;
    if (a) return S[a] || null;
    var has = PW_AREAS.filter(function (x) { return pw.entries.some(function (e) { return e.areas.indexOf(x) !== -1; }); });
    if (!has.length || has.some(function (x) { return !S[x]; })) return null;
    return has.map(function (x) { return S[x]; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; })[0];   // the oldest check
  }
  function checkedWords(c) {
    var m = /^(\d{4})-(\d{2})/.exec(c.date || '');
    return 'Checked by ' + (c.by || 'a careers adviser') + (c.org ? ' at ' + c.org : '') + (m ? ' in ' + PW_MONTHS[+m[2] - 1] + ' ' + m[1] : '') + '.';
  }
  // What to say above a pathway: { ok: words } once it is checked, { test: the test note } until then, or null.
  function pathwayNote(id, a) {
    var c = pathwayCheck(id, a);
    if (c) return { ok: checkedWords(c) };
    return D.pathways && D.pathways[id] && D.pathwayTest ? { test: D.pathwayTest } : null;
  }
  // A short plan for this term: things a pupil can do now for one job. Ticks are saved on this device only.
  function planFor(id) {
    var rt = routeFor(id);
    if (!rt) return [];
    var j = rt.job, first = j.routes[0], items = [];
    items.push({ id: 'profile', text: 'Read the official job profile for ' + lower(j.name), url: j.url });
    if (state.y) items.push({ id: 'year', html: NEXT[state.y][0] });
    if (TOPICS.some(function (t) { return t.jobs.indexOf(id) !== -1; })) items.push({ id: 'topic', text: 'Spot one GCSE topic this job uses in a lesson this term', href: '#/job/' + id });
    if (rt.vacancy) items.push({ id: 'vacancy', text: 'Look at apprenticeship vacancies to see what employers ask for', url: rt.vacancy.url });
    if (first) items.push({ id: 'adviser', text: 'Ask your school careers adviser about this way in: ' + first.k + ', ' + first.v });
    items.push({ id: 'home', text: 'Show this route to someone at home' });
    return items;
  }
  var PLAN_KEY = 'gcse-clean-energy-roadmap-plan';
  var plan = (function () { try { var p = JSON.parse(window.localStorage.getItem(PLAN_KEY) || '{}'); return p && typeof p === 'object' ? p : {}; } catch (e) { return {}; } })();
  function planDone(id) { return plan[id] || {}; }
  function planTick(id, item, on) {
    if (!JOB[id]) return;
    if (!plan[id]) plan[id] = {};
    if (on) plan[id][item] = 1; else delete plan[id][item];
    try { window.localStorage.setItem(PLAN_KEY, JSON.stringify(plan)); } catch (e) { /* not saved, still shown */ }
  }
  function planClear() { plan = {}; try { window.localStorage.removeItem(PLAN_KEY); } catch (e) { /* nothing was saved */ } }

  // ---------- What the screens and the PDF use ----------
  function compute() { currentTop = pickTop(rankJobs(), 4); return currentTop; }
  function setView(v) {
    if (v !== 'shared') { clearAddress(); try { window.sessionStorage.removeItem(SHARED_KEY); } catch (e) { /* nothing was kept */ } }
    view = v === 'shared' && !shared ? 'example' : v;
    state = view === 'shared' ? shared : view === 'example' ? EXAMPLE : mine;
    compute();
  }
  compute();
  S.core = {
    SUBJ: SUBJ, JOB: JOB, INT: INT, PART: PART, MAX_INTERESTS: MAX_INTERESTS, PDFLIB_URL: PDFLIB_URL, PROFILE_URL: PROFILE_URL, EXAMPLE_WHO: EXAMPLE_WHO,
    ADVISORY: ADVISORY, EMAIL_SUBJECT: EMAIL_SUBJECT, SENDERS: SENDERS, LIVE: LIVE,
    esc: esc, money: money, slug: slug, joinList: joinList, lower: lower, reducedMotion: reducedMotion, shortUrl: shortUrl, paperUrl: paperUrl,
    hasAnswers: hasAnswers, answeredCount: answeredCount, encodeState: encodeState, roadmapLink: roadmapLink,
    chosenSubjects: chosenSubjects, activeTopics: activeTopics, subjLabel: subjLabel, rankJobs: rankJobs, jobTopics: jobTopics, topicSubject: topicSubject,
    topicGroups: topicGroups, edges: edges, timelineItems: timelineItems, noDatesNote: noDatesNote, summaryText: summaryText, routeText: routeText, wordsIn: wordsIn,
    roadmapWords: roadmapWords, storyHtml: storyHtml, cleanState: cleanState, roadmapText: roadmapText, emailBody: emailBody, payText: payText, plain: plain, anchorsIn: anchorsIn, qrRows: qrRows,
    routeAge: routeAge, routeFor: routeFor, routeHome: routeHome, routePick: routePick, pickRoute: pickRoute, wageText: wageText, aAn: aAn, pathwayCheck: pathwayCheck, pathwayNote: pathwayNote, planFor: planFor, planDone: planDone, planTick: planTick,
    track: track, visitSource: visitSource, statsOn: function () { return stats.on; }, statsUrl: function () { return statsBase() + '/stats'; },
    // The current roadmap: whose it is ("mine", "example" or "shared"), the answers behind it and its four jobs.
    get: function () { return { mine: mine, state: state, view: view, top: currentTop, area: area, shared: shared }; },
    setView: setView,
    answer: function (patch) { Object.keys(patch).forEach(function (k) { mine[k] = patch[k]; }); saveMine(); setView('mine'); },
    reset: function () { mine = cleanState({}); saveMine(); setView('mine'); area = ''; planClear(); try { window.localStorage.removeItem(AREA_KEY); } catch (e) { /* nothing was saved */ } },   // Start again clears the answers, the area and the plan ticks, as the privacy page says
    useShared: function () { if (!shared) return; mine = cleanState(JSON.parse(JSON.stringify(shared))); saveMine(); setView('mine'); },
    saveFailed: function () { return saveBroken; },
    readShared: function () { var st = sharedFromAddress(); if (st) { shared = st; setView('shared'); } return !!st; },
    setArea: function (a) { area = NEAR[a] ? a : ''; try { if (area) window.localStorage.setItem(AREA_KEY, area); else window.localStorage.removeItem(AREA_KEY); } catch (e) { /* not saved, still shown */ } }
  };
})(window.SLES);
