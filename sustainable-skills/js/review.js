/* Clean Energy Skills: the pathway review sheet (pathway-review.html). © 2026 Vahid Vahidinasab.
   A careers adviser picks a job and an area, checks each part of the pathway, then copies or prints the review.
   Nothing typed here is saved or sent: it stays in the page until it is copied or printed. No visit is counted. */
(function (S) {
  'use strict';
  var D = S.data;
  var AREAS = [['gm', 'Greater Manchester'], ['eng', 'Somewhere else in England'], ['sco', 'Scotland'], ['wal', 'Wales'], ['ni', 'Northern Ireland']];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var CHOICES = ['Right', 'Needs a change', 'Not sure'];
  var OVERALL = ['Yes', 'Yes, once the changes above are made', 'No'];
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var slug = function (n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };   // as in js/core.js
  var money = function (n) { return '£' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var day = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? +m[3] + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : ''; };
  var ext = function (url, text) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + text + '<span class="vh"> (opens in a new tab)</span></a>'; };
  var jobs = D.jobs.filter(function (j) { return D.pathways && D.pathways[j.id]; }).slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  var kept = {};          // answers typed so far, by job and area, kept only while this page is open
  var now = { job: jobs[0].id, area: 'gm' };
  var areaName = function (a) { return AREAS.filter(function (x) { return x[0] === a; })[0][1]; };
  var jobOf = function (id) { return jobs.filter(function (j) { return j.id === id; })[0]; };
  var key = function () { return now.job + '/' + now.area; };

  // The parts of one pathway to check, in the order a pupil meets them.
  function items(j, a) {
    var pw = D.pathways[j.id], entry = (D.entry && D.entry[j.id] && D.entry[j.id].routes) || [], out = [];
    out.push({ label: 'The job and the pay', html: '<p>' + esc(j.what) + '</p><p><b>' + money(j.pay[0]) + ' to ' + money(j.pay[1]) + '</b> a year, from starting pay to experienced. Source: ' + ext(j.url, 'the official job profile') + '.</p>' });
    out.push({ label: 'The ways in', html: '<ul>' + j.routes.map(function (r) { return '<li><b>' + esc(r.k) + ':</b> ' + esc(r.v) + '</li>'; }).join('') + '</ul>' });
    if (entry.length) out.push({ label: 'What each way in asks for', html: entry.map(function (r) {
      return '<p><b>' + esc(r.k) + '.</b> ' + esc(r.lead) + '</p>' + (r.items.length ? '<ul>' + r.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '');
    }).join('') });
    out.push({ label: 'The four steps', html: '<ol>' + pw.steps.map(function (s) { return '<li><b>' + esc(s.name) + '.</b> ' + esc(s.does) + ' <span class="muted">What it gets you: ' + esc(s.get) + '</span></li>'; }).join('') + '</ol>' });
    pw.entries.filter(function (e) { return e.areas.indexOf(a) !== -1; }).sort(function (x, y) { return x.step - y.step; }).forEach(function (e) {
      out.push({ label: 'Step ' + e.step + ' (' + pw.steps[e.step - 1].name + '): ' + e.title, html: '<p>' + ext(e.url, '<b>' + esc(e.title) + '</b>') + '</p><p>' + esc(e.desc) + '</p>' +
        '<p class="small muted">Shown as: ' + esc(e.area) + ', ' + esc(e.type) + '. Link last checked ' + esc(day(e.checked)) + '. Source: ' + e.source.map(function (x) { return ext(x.url, esc(x.label)); }).join('; ') + '.</p>' });
    });
    return out;
  }

  function draw() {
    var j = jobOf(now.job), a = now.area, list = items(j, a), k = kept[key()] || {};
    var note = D.pathways[j.id].notes && D.pathways[j.id].notes[a];
    var signed = D.pathwaySignoff && D.pathwaySignoff[j.id] && D.pathwaySignoff[j.id][a];
    var h = '<h2 id="rv-title" tabindex="-1">' + esc(j.name) + ', ' + esc(areaName(a)) + '</h2>' +
      '<p class="small muted">' + list.length + ' parts to check. ' + (signed ? 'This pathway was last checked in ' + esc(MONTHS[+signed.date.slice(5, 7) - 1] + ' ' + signed.date.slice(0, 4)) + '. ' : 'This pathway has not been checked yet. ') +
      'See it as pupils do: <a href="./#/route/' + esc(j.id) + '">the route</a> and <a href="jobs/' + esc(slug(j.name)) + '.html">the job page</a>.</p>' +
      (note ? '<p class="small muted">Pupils also see this note: "' + esc(note) + '"</p>' : '');
    h += list.map(function (it, i) {
      return '<fieldset class="rv-item" data-i="' + i + '"><legend>' + (i + 1) + '. ' + esc(it.label) + '</legend><div class="rv-body">' + it.html + '</div>' +
        '<div class="rv-ans">' + CHOICES.map(function (c) { return '<label><input type="radio" name="a' + i + '" value="' + c + '"' + (k['a' + i] === c ? ' checked' : '') + '> ' + c + '</label>'; }).join('') + '</div>' +
        '<label class="rv-lab" for="n' + i + '">What should change? <span class="muted">(if anything)</span></label><textarea id="n' + i + '" rows="2">' + esc(k['n' + i] || '') + '</textarea></fieldset>';
    }).join('');
    h += '<fieldset class="rv-item rv-end"><legend>Anything missing?</legend><label class="rv-lab" for="missing">A course, an employer, a contact or a step that pupils ' + (a === 'eng' ? 'in England' : 'in ' + esc(areaName(a))) + ' should see</label><textarea id="missing" rows="3">' + esc(k.missing || '') + '</textarea></fieldset>' +
      '<fieldset class="rv-item rv-end"><legend>Would you be happy for pupils in your area to use this pathway?</legend><div class="rv-ans">' + OVERALL.map(function (c) { return '<label><input type="radio" name="overall" value="' + c + '"' + (k.overall === c ? ' checked' : '') + '> ' + c + '</label>'; }).join('') + '</div></fieldset>';
    $('rv-form').innerHTML = h;
    $('rv-out').value = ''; $('rv-status').textContent = '';
    count();
  }

  function read() {
    var k = {};
    Array.prototype.forEach.call($('rv-form').querySelectorAll('input[type=radio]:checked'), function (r) { k[r.name] = r.value; });
    Array.prototype.forEach.call($('rv-form').querySelectorAll('textarea'), function (t) { if (t.value.trim()) k[t.id] = t.value.trim(); });
    kept[key()] = k;
    return k;
  }
  function count() {
    var n = $('rv-form').querySelectorAll('.rv-item[data-i]').length, done = $('rv-form').querySelectorAll('.rv-item[data-i] input:checked').length;
    $('rv-count').textContent = done + ' of ' + n + ' parts answered.';
  }

  // The review as plain words, to paste into an email. No names of people: the role and, if agreed, the organisation.
  function words() {
    var j = jobOf(now.job), a = now.area, list = items(j, a), k = read(), d = new Date();
    var role = $('role').value.trim() || 'Careers adviser', org = $('org').value.trim(), name = $('org-ok').checked;
    var L = ['Clean Energy Skills: pathway review', 'Job: ' + j.name, 'Area: ' + areaName(a), 'Date: ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(), 'Checked by: ' + role,
      'Organisation: ' + (org ? org + (name ? ' (may be named on the site)' : ' (please do not name it on the site)') : 'not given'), 'Happy for pupils to use it: ' + (k.overall || 'not answered'), ''];
    list.forEach(function (it, i) { L.push((i + 1) + '. ' + it.label + ': ' + (k['a' + i] || 'not answered') + (k['n' + i] ? '\n   ' + k['n' + i].replace(/\s*\n\s*/g, ' ') : '')); });
    L.push('', 'Missing: ' + (k.missing ? k.missing.replace(/\s*\n\s*/g, ' ') : 'nothing noted'));
    var change = list.filter(function (it, i) { return k['a' + i] === 'Needs a change'; }).length, open = list.filter(function (it, i) { return !k['a' + i]; }).length;
    L.push('', 'Parts that need a change: ' + change + '. Parts not answered: ' + open + '.');
    if (k.overall === 'Yes' && !change && !open) {
      var m = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
      L.push('', 'For the site: in data/pathways.js, D.pathwaySignoff, add', '  ' + (/^[a-z]+$/.test(j.id) ? j.id : "'" + j.id + "'") + ': { ' + a + ": { date: '" + m + "'" + (org && name ? ", org: '" + org.replace(/'/g, '\u2019') + "'" : '') + ' } }');
    }
    return L.join('\n');
  }

  function fill(sel, list, value) { sel.innerHTML = list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function fromHash() {
    var m = /^#\/([a-z-]+)\/([a-z]+)$/.exec(location.hash);
    if (m && jobOf(m[1]) && AREAS.some(function (x) { return x[0] === m[2]; })) { now.job = m[1]; now.area = m[2]; }
  }
  function go(focus) {
    $('job').value = now.job; $('area').value = now.area;
    try { history.replaceState(null, '', '#/' + now.job + '/' + now.area); } catch (e) { /* the page works without it */ }
    draw();
    if (focus) $('rv-title').focus();
  }

  fromHash();
  fill($('job'), jobs.map(function (j) { return [j.id, j.name]; }), now.job);
  fill($('area'), AREAS, now.area);
  $('job').addEventListener('change', function () { read(); now.job = this.value; go(true); });
  $('area').addEventListener('change', function () { read(); now.area = this.value; go(true); });
  window.addEventListener('hashchange', function () { var was = key(); fromHash(); if (key() !== was) go(true); });
  $('rv-form').addEventListener('change', function () { read(); count(); });
  $('rv-form').addEventListener('submit', function (e) { e.preventDefault(); });
  $('make').addEventListener('click', function () {
    var text = words(), out = $('rv-out'), st = $('rv-status');
    out.value = text; out.hidden = false; $('rv-out-lab').hidden = false;
    var done = function (ok) { st.textContent = ok ? 'Copied. Paste it into an email to the person who asked you for this review.' : 'Your review is in the box below. Select it and copy it into an email.'; if (!ok) { out.focus(); out.select(); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });
  $('print').addEventListener('click', function () { $('rv-out').value = words(); $('rv-out').hidden = false; $('rv-out-lab').hidden = false; window.print(); });
  go(false);
})(window.SLES);
