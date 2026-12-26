/* "Ask a question": answers pupils' questions from the guide's own data (data/*.js), on the device.

   Nothing typed here leaves the device, and nothing is saved: the conversation lives only while the page is open.
   Every fact in an answer is copied from the data files, so the assistant cannot make up pay, routes or topics.
   If it cannot find an answer it says so, and points to the screens and to a careers adviser.

   S.ask.answer(question) returns { blocks, links, chips } for js/app.js to show. Text is plain (never HTML):
   app.js escapes it. */
(function (S) {
  'use strict';
  var D = S.data, C = S.core;

  // ---------- Reading the question ----------
  function norm(s) {
    return ' ' + String(s || '').toLowerCase().replace(/[‘’]/g, "'").replace(/d\s*&\s*t|d\s*and\s*t\b|design\s*(and|&)?\s*tech(nology)?/g, ' dt ')
      .replace(/[^a-z0-9£' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }
  function has(q, words) { return words.some(function (w) { return q.indexOf(' ' + w) !== -1; }); }
  var CUE_JOB = ['job', 'jobs', 'engineer', 'installer', 'technician', 'career', 'work as', 'become', 'earn', 'pay', 'paid', 'salary', 'wage'];
  var INTENT = {
    pay: ['pay', 'paid', 'earn', 'salary', 'salaries', 'wage', 'money', 'income', 'how much'],
    route: ['become', 'get into', 'get in', 'how do i', 'how can i', 'ways in', 'way in', 'route', 'qualification', 'train', 'training', 'start as', 'need to do'],
    topics: ['subject', 'subjects', 'gcse', 'gcses', 'topic', 'topics', 'lesson', 'lessons', 'study', 'studied', 'school', 'use'],
    day: ['what do', 'what does', 'day', 'like', 'what is a', "what's a", 'tell me about', 'about', 'skills'],
    fit: ['fit me', 'suit me', 'suits me', 'for me', 'my jobs', 'my roadmap', 'my four', 'best job', 'which job', 'what job', 'right job'],
    next: ['next step', 'next steps', 'what should i do', 'what now', 'what do i do', 'options evening', 'help me choose', 'should i choose', 'should i pick'],
    dates: ['when', 'date', 'dates', 'deadline', 'timeline', 'exams'],
    near: ['near me', 'nearby', 'local', 'my area', 'where i live', 'greater manchester', 'manchester', 'salford', 'scotland', 'wales', 'northern ireland', 'open day'],
    advice: ['careers adviser', 'careers advisor', 'careers advice', 'advice', 'who can help', 'talk to someone', 'official'],
    word: ['what is', "what's", 'what are', 'what does', 'mean', 'meaning', 'explain', 'define'],
    entry: ['gcses do i need', 'gcses do you need', 'gcses i need', 'gcses you need', 'what gcses', 'which gcses', 'how many gcses', 'grades do i need', 'grades do you need', 'what grades', 'entry requirement', 'qualifications do i need', 'qualifications do you need'],
    top: ['higher pay', 'better paid', 'pays more', 'more money', 'highest paid', 'best paid', 'most money', 'pays most', 'pays the most', 'pay most', 'pay the most', 'paid the most', 'earn most', 'earn the most', 'earns the most', 'highest pay', 'highest paying', 'best pay', 'best paying', 'highest salary', 'best salary'],
    nodegree: ['without university', 'without uni', 'without going to uni', 'without a degree', 'without degree', 'no degree', 'no university', 'not go to uni', 'not going to uni', "don't need a degree", 'do not need a degree', "don't need university", 'not need a degree', 'not need university', "don't want to go to uni", 'do not want to go to uni', 'instead of university', 'instead of uni', 'straight from school'],
    degree: ['need a degree', 'needs a degree', 'need university', 'need to go to uni', 'degree jobs', 'jobs with a degree', 'through university', 'with a degree'],
    hello: ['hi', 'hello', 'hey', 'help', 'what can you do', 'how does this work', 'how does it work', 'how does the tool work', 'how does the app work', 'how do i use', 'how can i use', 'how do you use', 'how should i use', 'how to use', 'how do i start', 'get started', 'getting started', 'what is this tool', 'what is this app', 'what does this tool do', 'what does this app do', 'user guide', 'manual', 'instructions'],
    thanks: ['thanks', 'thank you', 'cheers'],
    lowgrades: ['bad grades', 'low grades', 'poor grades', 'fail my', 'fail maths', 'fail english', 'failed my', 'if i fail', 'not good at', 'bad at maths', 'bad at school', 'grade 3', 'grade 2', 'grade 1', 'do not get a 4', "don't get a 4", 'dont get a 4', 'not clever', 'not smart', 'no gcses', 'without gcses'],
    nation: ['national 5', 'nat 5', 'national 4', 'highers', 'ccea', 'wjec', 'welsh', 'cymraeg', 'cymru', 'scottish'],
    workexp: ['work experience', 'placement', 'work shadow', 'try the job', 'volunteer'],
    source: ['where does this come from', 'where do you get', 'where is this from', 'who made', 'who wrote', 'who built', 'is this true', 'is this right', 'can i trust', 'your sources', 'source', 'how do you know', 'up to date']
  };
  // Questions this assistant must not try to answer: a person who may be at risk gets a kind, short answer
  // that points to a trusted adult and Childline, and nothing else.
  var CARE = /\b(kill (my ?self|me)|suicid|self[- ]?harm|hurt(ing)? (my ?self|me)|want to die|abus(e|ed|ing)|bull(y|ied|ying)|unsafe|scared at home|someone is hurting)/;
  var PERSONAL = /[\w.+-]+@[\w-]+\.[\w.]+|(\+44|\b0)\s?\d{3,4}\s?\d{3}\s?\d{3,4}\b|\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i;

  // ---------- Finding what the question is about ----------
  var ROLE_WORD = /\s(engineer|technician|installer|worker|assessor|scientist|practitioner)$/;
  var JOB_NAMES = D.jobs.map(function (j) {
    var n = norm(j.name).trim(), alias = n.replace(ROLE_WORD, '');
    var extra = { evtech: ['ev technician', 'electric car', 'car mechanic', 'motor mechanic'], data: ['data scientist'], sustain: ['sustainability'], grid: ['electricity network', 'power line', 'lineworker'], insulation: ['insulation installer'], refrig: ['air conditioning', 'air con'], plumber: ['plumbing'], electrician: ['electrical installer'] }[j.id] || [];
    return { j: j, full: [n, n + 's'], alias: alias !== n ? [alias].concat(extra) : extra };
  });
  var SUBJ_NAMES = D.subjects.map(function (s) {
    var names = { science: ['science', 'combined science', 'physics', 'chemistry', 'biology'], maths: ['maths', 'math', 'mathematics'], dt: ['dt'], computing: ['computer science', 'computing', 'coding', 'programming'] }[s.id] || [norm(s.name).trim()];
    return { s: s, names: names };
  });
  function findJobs(q, strict) {
    var out = [];
    JOB_NAMES.forEach(function (x) {
      if (x.full.some(function (n) { return q.indexOf(' ' + n + ' ') !== -1; })) out.push({ j: x.j, how: 'full' });
      else if (!strict && x.alias.some(function (n) { return q.indexOf(' ' + n + ' ') !== -1; })) out.push({ j: x.j, how: 'alias' });
    });
    // "building services engineer" also contains "engineer"; keep the longest matches only
    return out.filter(function (a) { return !out.some(function (b) { return b !== a && norm(b.j.name).indexOf(norm(a.j.name).trim()) !== -1 && b.j.name.length > a.j.name.length; }); });
  }
  function stripJobs(q, jobs) { jobs.forEach(function (x) { JOB_NAMES.forEach(function (y) { if (y.j === x.j) y.full.concat(y.alias).forEach(function (n) { q = q.split(' ' + n + ' ').join(' '); }); }); }); return q; }
  function findSubjects(q) { return SUBJ_NAMES.filter(function (x) { return x.names.some(function (n) { return q.indexOf(' ' + n + ' ') !== -1; }); }).map(function (x) { return x.s; }); }
  function findParts(q) {
    return D.parts.filter(function (p) {
      return [p.name, p.short || '', p.id === 'ev' ? 'charger' : '', p.id === 'battery' ? 'battery' : '', p.id === 'grid' ? 'grid' : '', p.id === 'smart' ? 'smart meter' : '', p.id === 'wind' ? 'wind turbine' : '']
        .filter(Boolean).some(function (n) { return q.indexOf(' ' + norm(n).trim() + ' ') !== -1; });
    });
  }
  function findWords(raw, q) { return D.words.filter(function (w) { return q.indexOf(' ' + norm(w.t).trim()) !== -1 || new RegExp(w.m.source, 'i').test(raw); }); }
  // What a pupil likes, in their own words, matched to the eight interests in the first question.
  var LIKES = { make: ['make', 'making', 'fix', 'fixing', 'build', 'building', 'hands on', 'practical', 'tools'], tech: ['computer', 'computers', 'coding', 'code', 'gadget', 'gadgets', 'tech', 'technology', 'electronics', 'programming'],
    sci: ['science', 'experiment', 'experiments', 'how things work'], num: ['maths', 'numbers', 'data', 'statistics'], out: ['outdoors', 'outside', 'active', 'heights', 'travel'], planet: ['nature', 'climate', 'planet', 'environment', 'wildlife'],
    biz: ['business', 'money', 'selling', 'running a business'], people: ['people', 'helping', 'customers', 'talking'] };
  var WANT = ['i like', 'i love', 'i enjoy', 'likes', 'loves', 'enjoys', 'someone who', 'i am good at', "i'm good at", 'good at', 'interested in', 'into', 'work with', 'work outside', 'work outdoors', 'jobs for someone', 'jobs with', 'jobs where', 'i want to'];
  function findLikes(q) { return D.interests.filter(function (i) { return (LIKES[i.id] || []).some(function (w) { return q.indexOf(' ' + w + ' ') !== -1 || q.indexOf(' ' + w + 's ') !== -1; }); }); }
  function art(name) { return (/^[aeiou]/i.test(name) ? 'an ' : 'a ') + name.toLowerCase(); }
  function findYear(q) { var m = / (?:year|yr|y) ?(7|8|9|10|11) /.exec(q); return m ? Number(m[1]) : null; }

  // ---------- Pieces of answers, always copied from the data ----------
  function jobLinks(j) { return [{ href: '#/job/' + j.id, label: 'See ' + j.name }, { href: '#/route/' + j.id, label: 'Your route, with dates' }, { href: j.url, label: 'Official job profile', ext: true }]; }
  var NO_UNI = ['Apprenticeship', 'T Level', 'College', 'Qualification', 'Experience', 'Work'];   // ways in that do not need a university place
  function payLine(j) { return j.name + ': ' + C.payText(j) + '.'; }
  function topicsOfJob(j, subj) { return D.topics.filter(function (t) { return t.jobs.indexOf(j.id) !== -1 && (!subj || t.s === subj.id); }); }
  function topicLine(t) { return C.SUBJ[t.s].name + ': ' + t.t + (t.triple ? ' (separate ' + t.triple + ' only)' : '') + '. ' + t.use; }
  function ranked(id) { return C.rankJobs().filter(function (r) { return r.job.id === id; })[0]; }
  function p(text) { return { t: 'p', text: text }; }
  function list(items) { return { t: 'list', items: items }; }
  function note(text) { return { t: 'note', text: text }; }
  var CHECK = 'Pay and routes are from the official job profiles. Talk to your careers adviser before you choose.';
  // Entry requirements (data/entry.js): copied word for word from each job's official profile.
  function entryBlocks(j, out) {
    var e = D.entry && D.entry[j.id];
    if (!e) return false;
    if (!e.routes.length) { out.blocks.push(p('The official job profile for ' + art(j.name) + ' does not list entry requirements.')); return true; }
    e.routes.forEach(function (r) { out.blocks.push(p(r.k + ': ' + r.lead)); if (r.items.length) out.blocks.push(list(r.items)); });
    return true;
  }
  function entryFrom(j) {
    var e = D.entry && D.entry[j.id];
    return 'From the official ' + (e && e.profile !== j.name ? 'profile for ' + e.profile.toLowerCase() : 'job profile') + ', checked ' + D.entryChecked + '. Talk to your careers adviser before you choose.';
  }

  // ---------- Answering ----------
  function answer(raw) {
    var q = norm(raw), g = C.get(), mine = g.mine, own = C.hasAnswers(mine);
    var out = { blocks: [], links: [], chips: [] };
    if (!q.trim()) { out.blocks.push(p('Type a question, or pick one of the examples.')); return out; }

    if (CARE.test(q)) {
      out.blocks.push(p('I am sorry you are dealing with this. I can only help with questions about jobs and GCSEs, but you do not have to sort this out on your own.'));
      out.blocks.push(p('Please talk to an adult you trust, such as a parent, carer or teacher. You can also contact Childline, free and confidential, at any time.'));
      out.links.push({ href: 'https://www.childline.org.uk/', label: 'Childline', ext: true });
      return out;
    }
    if (PERSONAL.test(raw)) out.blocks.push(note('You do not need to share personal details, such as an email address, phone number or postcode. Nothing you type here is saved or sent.'));

    var jobs = findJobs(q, false), subjQ = stripJobs(q, jobs), subjects = findSubjects(subjQ), parts = findParts(q), words = findWords(raw, q), year = findYear(q) || mine.y || null;
    var I = {}; Object.keys(INTENT).forEach(function (k) { I[k] = has(q, INTENT[k]); });
    // A short name such as "heat pump" can mean the job or the part of the home: it is the job only with a job cue.
    if (jobs.length && jobs.every(function (x) { return x.how === 'alias'; }) && !has(q, CUE_JOB) && !I.route && !I.pay && (parts.length || findSubjects(q).length)) { jobs = []; subjects = findSubjects(q); }
    if (I.pay || I.route || I.topics) I.day = has(q, ['what do they do', 'what does it involve', 'day', 'skills', 'tell me about']);
    var J = jobs.map(function (x) { return x.j; });
    if (I.entry && !subjects.length) I.topics = false;   // "What GCSEs do I need?" asks for entry requirements, not topics

    if (I.thanks && q.split(' ').length < 6) { out.blocks.push(p('You are welcome. Ask another question at any time.')); return out; }

    // Jobs with a way in that does not need university, and jobs that ask for a degree
    // Low grades: the routes with no set grades, and what happens with English and maths
    if (I.lowgrades && !I.entry) {
      var openJobs = D.jobs.filter(function (j) { var e = D.entry && D.entry[j.id]; return e && e.routes.some(function (r) { return r.items.some(function (t) { return /no specific qualifications/i.test(t); }); }); });
      out.blocks.push(p('Lower grades do not close the door. ' + openJobs.length + ' jobs in this guide list a foundation apprenticeship, which you can apply for with no set grades:'));
      out.blocks.push(list(openJobs.map(function (j) { return j.name; })));
      out.blocks.push(p('If you finish Year 11 without at least a grade 4 in English or maths, you keep studying it after 16.'));
      out.blocks.push(note('These are the usual requirements in England. Talk to your careers adviser about your own situation.'));
      out.links = [{ href: '#/jobs', label: 'All the jobs, with their ways in' }, { href: '#/gtk', label: 'Good to know' }];
      return out;
    }
    // Scotland, Wales and Northern Ireland: say what this guide covers, and where to go
    if (I.nation && !J.length) {
      out.blocks.push(p('This guide is built for schools in England. The GCSE topics here come from England\'s courses. Wales and Northern Ireland have their own GCSEs, and Scotland has National qualifications.'));
      out.blocks.push(p('The jobs are the same across the UK. Near you has the careers service for each nation.'));
      out.links = [{ href: '#/near', label: 'Near you' }, { href: '#/advice', label: 'Official careers advice in each nation' }];
      return out;
    }
    // Work experience
    if (I.workexp && !J.length) {
      out.blocks.push(p('Ask your school\'s careers leader which local employers work in clean energy, and whether they offer work experience.'));
      out.links = [{ href: '#/next', label: 'What to do next' }, { href: '#/near', label: 'Near you' }];
      out.blocks.push(note(CHECK));
      return out;
    }
    // Where the facts come from
    if (I.source && !J.length) {
      out.blocks.push(p('Pay, job details and ways in come from each job\'s profile on the official careers website for England. The GCSE topics come from the Department for Education\'s subject content. Each job page links to its official profile.'));
      out.blocks.push(p('The guide was made at the University of Salford. Each screen says when its facts were last checked.'));
      out.links = [{ href: '#/about', label: 'About this guide and sources' }];
      return out;
    }
    if ((I.nodegree || I.degree) && !J.length) {
      var byPay = function (a, b) { return b.pay[1] - a.pay[1]; };
      var noUni = function (j) { return j.routes.filter(function (r) { return NO_UNI.indexOf(r.k) !== -1; })[0]; };
      var open = D.jobs.filter(noUni).sort(byPay), closed = D.jobs.filter(function (j) { return !noUni(j); }).sort(byPay);
      var names = closed.map(function (j) { return j.name; }).join(', ');
      if (I.nodegree) {
        out.blocks.push(p('These jobs have a way in that does not need a university place. Highest pay for experienced workers first:'),
          list(open.slice(0, 5).map(function (j) { var r = noUni(j); return payLine(j) + ' Way in: ' + r.k + ', ' + r.v + '.'; })));
        out.blocks.push(p(open.length + ' of the ' + D.jobs.length + ' jobs in this guide have a way in like this.' + (closed.length ? ' A degree is the only way in listed for: ' + names + '.' : '')));
        out.links = open.slice(0, 2).map(function (j) { return { href: '#/job/' + j.id, label: 'See ' + j.name }; });
      } else {
        var some = D.jobs.filter(function (j) { return noUni(j) && j.routes.some(function (r) { return r.k.indexOf('Degree') === 0; }); }).sort(byPay);
        out.blocks.push(p(closed.length ? 'A degree is the only way in listed for: ' + names + '.' : 'No job in this guide lists a degree as its only way in.'));
        if (some.length) out.blocks.push(p('These jobs list a degree or degree apprenticeship as one way in, with other ways in too:'), list(some.map(payLine)));
        out.blocks.push(p('The other jobs in this guide are usually started through an apprenticeship, a T Level or a college course.'));
        out.links = closed.concat(some).slice(0, 2).map(function (j) { return { href: '#/job/' + j.id, label: 'See ' + j.name }; });
      }
      out.blocks.push(note('Each job page lists all its ways in. Pay depends on where you work and your experience. ' + CHECK));
      out.links.push({ href: '#/jobs', label: 'All the jobs, with pay' });
      return out;
    }

    // Highest pay
    if (I.top && !J.length) {
      var top = D.jobs.slice().sort(function (a, b) { return b.pay[1] - a.pay[1]; }).slice(0, 4);
      out.blocks.push(p('In this guide, these jobs have the highest pay for experienced workers:'), list(top.map(payLine)), note('Pay depends on where you work and your experience. ' + CHECK));
      out.links = top.slice(0, 2).map(function (j) { return { href: '#/job/' + j.id, label: 'See ' + j.name }; }).concat([{ href: '#/jobs', label: 'All the jobs, with pay' }]);
      return out;
    }

    // About one or more jobs
    if (J.length) {
      if (J.length > 1 && I.entry && !I.pay) {
        J.slice(0, 2).forEach(function (x) { out.blocks.push(p(x.name + '.')); entryBlocks(x, out); });
        out.links = J.slice(0, 2).map(function (x) { return { href: '#/job/' + x.id, label: 'See ' + x.name }; });
        out.blocks.push(note('From the official job profiles, checked ' + D.entryChecked + '. Talk to your careers adviser before you choose.'));
        return out;
      }
      if (J.length > 1 && (I.pay || !I.route)) {
        out.blocks.push(p('Here is the typical yearly pay, from starting pay to experienced:'), list(J.map(payLine)));
        out.links = J.slice(0, 3).map(function (j) { return { href: '#/job/' + j.id, label: 'See ' + j.name }; });
        out.blocks.push(note(CHECK));
        return out;
      }
      var j = J[0];
      if (I.pay) out.blocks.push(p(payLine(j) + ' This is the typical yearly pay on the official job profile.'));
      if (I.entry && entryBlocks(j, out) && !I.pay && !I.route) { out.links = jobLinks(j); out.chips = ['How do I become ' + art(j.name) + '?', 'Which GCSE topics does ' + art(j.name) + ' use?']; out.blocks.push(note(entryFrom(j))); return out; }
      if (I.route) {
        out.blocks.push(p('Ways to become ' + art(j.name) + ':'), list(j.routes.map(function (x) { return x.k + ': ' + x.v; })));
      }
      if (I.topics || subjects.length) {
        var ts = topicsOfJob(j, subjects[0]);
        if (ts.length) out.blocks.push(p((subjects[0] ? 'Topics from ' + subjects[0].name + ' that ' : 'GCSE topics that ') + art(j.name) + ' uses:'), list(ts.map(topicLine)));
        else out.blocks.push(p('This guide does not link any ' + (subjects[0] ? subjects[0].name + ' ' : '') + 'topics to ' + j.name.toLowerCase() + '.'));
      }
      if (!out.blocks.filter(function (b) { return b.t !== 'note'; }).length || I.day) {
        out.blocks.push(p(j.name + ': ' + j.what));
        if (j.day) out.blocks.push(p('A day might include ' + j.day));
        if (j.skills) out.blocks.push(p('Skills you use: ' + j.skills.join(', ') + '.'));
        if (!I.pay) out.blocks.push(p('Pay: ' + C.payText(j) + '.'));
      }
      out.links = jobLinks(j);
      // Ways in use words such as apprenticeship and T Level. Their meanings are one tap away, to keep the answer short.
      if (I.route && C.wordsIn(C.routeText(j)).length) out.links.push({ href: '#/words', label: 'What do these words mean?' });
      out.chips = ['How do I become ' + art(j.name) + '?', 'What GCSEs do I need to be ' + art(j.name) + '?', 'Which GCSE topics does ' + art(j.name) + ' use?', 'What does ' + art(j.name) + ' earn?']
        .filter(function (c) { return !(I.entry && /GCSEs do I need/.test(c)) && !(I.route && /become/.test(c)) && !((I.topics || subjects.length) && /topics/.test(c)) && !(I.pay && /earn/.test(c)); }).slice(0, 2);
      out.blocks.push(note(I.entry ? entryFrom(j) : CHECK));
      return out;
    }

    // Meaning of a word (T Level, apprenticeship...)
    // Everyday words such as "clean energy" are explained only when the question asks what they mean.
    if (!I.word) words = words.filter(function (w) { return !w.ask; });
    if (words.length && (I.word || q.split(' ').length <= 5)) {
      out.blocks.push(list(words.slice(0, 3).map(function (w) { return w.t + ': ' + w.d; })));
      out.links = [{ href: '#/words', label: 'All the words explained' }];
      return out;
    }

    // "I like computers": the jobs that match that interest in the first question
    var likes = findLikes(q);
    if (likes.length && has(q, WANT)) {
      var lj = D.jobs.filter(function (jb) { return likes.every(function (i) { return jb.interests.indexOf(i.id) !== -1; }); });
      if (!lj.length) lj = D.jobs.filter(function (jb) { return likes.some(function (i) { return jb.interests.indexOf(i.id) !== -1; }); });
      out.blocks.push(p('Jobs in this guide for people who like ' + likes.map(function (i) { return i.label.toLowerCase(); }).join(' and ') + ':'), list(lj.slice(0, 6).map(payLine)));
      if (lj.length > 6) out.blocks.push(p('And ' + (lj.length - 6) + ' more.'));
      out.links = lj.slice(0, 2).map(function (jb) { return { href: '#/job/' + jb.id, label: 'See ' + jb.name }; }).concat([{ href: '#/q/2', label: own ? 'Change what you enjoy' : 'Answer the four questions' }]);
      out.blocks.push(note('For jobs that fit all your answers, build your roadmap. ' + CHECK));
      return out;
    }

    // A GCSE subject
    if (subjects.length) {
      var s = subjects[0], tps = D.topics.filter(function (t) { return t.s === s.id; }), ids = [];
      tps.forEach(function (t) { t.jobs.forEach(function (id) { if (ids.indexOf(id) === -1) ids.push(id); }); });
      out.blocks.push(p(tps.length + ' topics from ' + s.name + ' are used in clean energy jobs. For example:'), list(tps.slice(0, 4).map(function (t) { return t.t + ': ' + t.use; })));
      out.blocks.push(p('Jobs in this guide that use ' + s.name + ': ' + ids.map(function (id) { return C.JOB[id].name; }).join(', ') + '.'));
      if (s.id === 'electronics' || s.id === 'engineering') out.blocks.push(note('Not every school offers ' + s.name + '. Ask at your school.'));
      out.links = [{ href: 'subjects/' + C.slug(s.name) + '.html', label: s.name + ' and clean energy jobs' }].concat(ids.slice(0, 2).map(function (id) { return { href: '#/job/' + id, label: 'See ' + C.JOB[id].name }; }));
      return out;
    }

    // A part of the home picture
    if (parts.length) {
      var pt = parts[0];
      out.blocks.push(p(pt.name + ': ' + pt.what));
      out.blocks.push(list(pt.who.map(function (w) { return w[0] + ': ' + w[1].map(function (id) { return C.JOB[id].name; }).join(', '); })));
      out.links = [{ href: '#/home/' + pt.id, label: 'See it in The home' }];
      return out;
    }

    // Jobs that fit me
    // "What GCSEs do I need?" without a job: it depends on the job.
    if (I.entry) {
      var ex = own ? g.top.map(function (r) { return r.job; }) : D.jobs.slice(0, 3);
      out.blocks.push(p('It depends on the job, and on the way in: an apprenticeship, a college course or university. Ask about one job, for example:'));
      out.chips = ex.slice(0, 3).map(function (x) { return 'What GCSEs do I need to be ' + art(x.name) + '?'; });
      return out;
    }
    if (I.fit) {
      if (own) {
        out.blocks.push(p('From your answers, these four jobs fit you best:'), list(g.top.map(function (r) { return payLine(r.job); })));
        out.links = [{ href: '#/roadmap', label: 'Open my roadmap' }, { href: '#/q/1', label: 'Change my answers' }];
      } else {
        out.blocks.push(p('Answer four quick questions and I can show the jobs that fit you: your year, what you enjoy, your GCSE subjects and how you like to learn.'));
        out.links = [{ href: '#/q/1', label: 'Answer the four questions' }, { href: '#/roadmap', label: 'See an example' }];
      }
      return out;
    }

    // What to do next, and when
    if (I.next || I.dates) {
      if (!year) {
        out.blocks.push(p('Which year are you in? Tap one, or answer the first question of the roadmap.'));
        out.chips = [7, 8, 9, 10, 11].map(function (y) { return 'What should I do next in Year ' + y + '?'; });
        return out;
      }
      if (I.next && D.next[year]) out.blocks.push(p('Next steps for Year ' + year + ':'), list(D.next[year].map(C.plain)));
      if (I.dates && mine.y === year) out.blocks.push(p(C.noDatesNote() || 'Your key dates:'), list(C.timelineItems().filter(function (t) { return !t.cls; }).map(function (t) { return t.date + ': ' + t.title; })));
      else if (I.dates) out.blocks.push(p('Your key dates depend on your year. Choose Year ' + year + ' in the roadmap to see them.'));
      out.links = [{ href: '#/next', label: 'What to do next' }, { href: '#/dates', label: 'Your timeline' }];
      return out;
    }

    // Near me
    if (I.near) {
      var area = / (greater manchester|manchester|salford) /.test(q) ? 'gm' : / scotland /.test(q) ? 'sco' : / wales /.test(q) ? 'wal' : / northern ireland /.test(q) ? 'ni' : g.area;
      if (!area) {
        out.blocks.push(p('Where do you live? Choose your area in Near you to see local courses, apprenticeships and help.'));
        out.links = [{ href: '#/near', label: 'Near you' }];
        return out;
      }
      out.blocks.push(p('In ' + D.nearNames[area] + ':'), list(D.near[area].slice(0, 4).map(function (x) { return x.name + ': ' + x.what; })));
      out.links = D.near[area].slice(0, 2).map(function (x) { return { href: x.url, label: x.name, ext: true }; }).concat([{ href: '#/near', label: 'Near you' }]);
      return out;
    }

    // Official advice
    if (I.advice) {
      out.blocks.push(p(D.adviceIntro), list(D.advice.filter(function (a) { return !a.kind; }).map(function (a) { return a.where + ': ' + a.name + '. ' + a.what; })));
      out.links = [{ href: '#/advice', label: 'Official careers advice' }];
      return out;
    }

    if (I.hello) {
      out.blocks.push(p('Hello. I can answer questions about the clean energy jobs in this guide: what they involve, the pay, the GCSE topics they use and the ways in. Try one of these:'));
      out.chips = EXAMPLES.slice(1, 5);
      out.links = [{ href: '#/intro', label: 'Watch the 1-minute intro' }, { href: 'guide.html', label: 'User guide' }];
      return out;
    }

    // Not understood: offer the closest things in the guide
    var close = closest(q);
    if (close.length) {
      out.blocks.push(p('I do not have an answer for that yet. The closest thing in this guide:'));
      out.links = close.slice(0, 2);
    } else {
      out.blocks.push(p('Sorry, I can only answer questions about the clean energy jobs in this guide, their pay, the GCSE topics they use and the ways in.'));
      out.chips = EXAMPLES.slice(0, 3);
    }
    out.blocks.push(note('For anything else about your future, your school or college careers adviser is the best person to ask.'));
    return out;
  }

  // The closest jobs, topics and words, by the words they share with the question.
  var STOP = ' a an and are about be can do does for from get how i in is it me my of on or should the to what when where which who why will with you your job jobs work ';
  function closest(q) {
    var terms = q.trim().split(' ').filter(function (w) { return w.length > 2 && STOP.indexOf(' ' + w + ' ') === -1; });
    if (!terms.length) return [];
    var score = function (text) { var t = norm(text); return terms.filter(function (w) { return t.indexOf(' ' + w) !== -1; }).length; };
    var items = [];
    D.jobs.forEach(function (j) { items.push({ s: score(j.name + ' ' + j.what + ' ' + (j.day || '') + ' ' + (j.skills || []).join(' ')) + (score(j.name) * 2), href: '#/job/' + j.id, label: 'See ' + j.name }); });
    D.words.forEach(function (w) { items.push({ s: score(w.t) * 2 + score(w.d), href: '#/words', label: 'Words explained: ' + w.t }); });
    D.parts.forEach(function (pt) { items.push({ s: score(pt.name) * 2 + score(pt.what), href: '#/home/' + pt.id, label: 'The home: ' + pt.name }); });
    return items.filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).map(function (x) { return { href: x.href, label: x.label }; });
  }

  var EXAMPLES = ['How do I use this tool?', 'What does a heat pump engineer earn?', 'Which jobs use maths?', 'What is a T Level?', 'How do I become an electrician?', 'Which jobs fit me?', 'What should I do next?'];

  S.ask = { answer: answer, examples: EXAMPLES };
})(window.SLES);
