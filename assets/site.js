(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  document.getElementById('yr').textContent = new Date().getFullYear();

  /* ---------- mobile menu ---------- */
  var nav = document.querySelector('.nav');
  var toggle = nav && nav.querySelector('.nav-toggle');
  function setMenu(open){
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if(toggle){
    toggle.addEventListener('click', function(){ setMenu(!nav.classList.contains('open')); });
    nav.querySelectorAll('.nav-links a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && nav.classList.contains('open')){ setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', function(e){
      if(nav.classList.contains('open') && !nav.contains(e.target)) setMenu(false);
    });
    var wide = window.matchMedia('(min-width: 981px)');
    if(wide.addEventListener) wide.addEventListener('change', function(m){ if(m.matches) setMenu(false); });
  }

  /* ---------- highlight the nav link for the section in view ---------- */
  if(nav && hasIO){
    var links = {};
    nav.querySelectorAll('.nav-links a[href^="#"]').forEach(function(a){ links[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        var a = links[e.target.id];
        if(!a) return;
        if(e.isIntersecting){
          Object.keys(links).forEach(function(k){ links[k].classList.remove('is-active'); });
          a.classList.add('is-active');
        } else {
          a.classList.remove('is-active');
        }
      });
    }, {rootMargin:'-40% 0px -55% 0px'});
    Object.keys(links).forEach(function(id){ var s = document.getElementById(id); if(s) spy.observe(s); });
  }

  /* ---------- hero network field: scattered nodes with near-neighbour links and the VV circuit
     beside the photo. Drawn to fit the banner, animated once on load (not with reduced motion). ---------- */
  (function(){
    var hero = document.querySelector('.hero'), bg = hero && hero.querySelector('.hero-bg');
    var frame = hero && hero.querySelector('.photo-frame');
    if(!bg || !frame || !document.createElementNS) return;
    var NS = 'http://www.w3.org/2000/svg';
    function el(tag, attrs, parent){
      var e = document.createElementNS(NS, tag);
      for(var k in attrs) e.setAttribute(k, attrs[k]);
      parent.appendChild(e); return e;
    }
    var lastW = 0, firstRun = true;
    function build(){
      var hr = hero.getBoundingClientRect(), W = Math.round(hr.width), H = Math.round(hr.height);
      if(!W || !H) return;
      lastW = W;
      var fr = frame.getBoundingClientRect();
      var fx = fr.left - hr.left, fy = fr.top - hr.top, fw = fr.width, fh = fr.height;
      var wide = window.matchMedia('(min-width: 1025px)').matches;
      // the VV circuit (brand geometry, 90 x 44 units) sits in clear space beside the photo
      var vw, cx, cy;
      if(wide){
        var above = fy - 20, below = H - (fy + fh);
        vw = Math.min(fw * 0.8, Math.max(above, 90) * 1.5);
        cx = fx + fw / 2;
        cy = above >= 110 ? fy - above / 2 - 4 : fy + fh + 64;
      } else {
        var room = W - (fx + fw) - 20;
        vw = Math.max(96, Math.min(room * 0.82, fh * 1.25, 240));
        cx = fx + fw + room / 2 + 4;
        cy = fy + fh / 2;
      }
      var u = vw / 90;
      var vv = [[-45,-22],[-22.5,22],[0,-22],[22.5,22],[45,-22]].map(function(p){ return [cx + p[0]*u, cy + p[1]*u]; });
      var keep = {x0: cx - 60*u, x1: cx + 60*u, y0: cy - 36*u, y1: cy + 36*u};
      // nodes stay off the lines of text so no node sits on a letter
      var textBoxes = [];
      hero.querySelectorAll('.hero-copy > *, .stats-note').forEach(function(t){
        var rg = document.createRange(); rg.selectNodeContents(t);
        [].forEach.call(rg.getClientRects(), function(r){
          textBoxes.push({x0:r.left - hr.left - 10, x1:r.right - hr.left + 10, y0:r.top - hr.top - 10, y1:r.bottom - hr.top + 10});
        });
      });
      function onText(x, y){ return textBoxes.some(function(b){ return x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1; }); }
      // scattered nodes on a jittered grid, seeded so the field is the same on every visit
      var seed = 11; function rnd(){ seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      var cell = wide ? 118 : 86, nodes = [];
      for(var gy = -0.5; gy * cell < H + cell; gy++){
        for(var gx = -0.5; gx * cell < W + cell; gx++){
          if(rnd() < 0.22) continue;
          var x = (gx + 0.15 + rnd() * 0.7) * cell, y = (gy + 0.15 + rnd() * 0.7) * cell;
          if(x > keep.x0 && x < keep.x1 && y > keep.y0 && y < keep.y1) continue;
          if(x > fx - 8 && x < fx + fw + 8 && y > fy - 8 && y < fy + fh + 8) continue;
          if(onText(x, y)) continue;
          nodes.push([x, y]);
        }
      }
      function dist(a, b){ return Math.hypot(a[0] - b[0], a[1] - b[1]); }
      function delay(p){ return (0.9 + Math.min(dist(p, [cx, cy]) / Math.max(W, H), 1) * 1.4).toFixed(2) + 's'; }
      var links = {}, list = [];
      nodes.forEach(function(a, i){
        var near = nodes.map(function(b, j){ return [dist(a, b), j]; }).filter(function(d){ return d[1] !== i; })
          .sort(function(p, q){ return p[0] - q[0]; }).slice(0, 2);
        near.forEach(function(d){
          if(d[0] > cell * 1.9) return;
          var key = Math.min(i, d[1]) + '-' + Math.max(i, d[1]);
          if(!links[key]){ links[key] = 1; list.push([a, nodes[d[1]]]); }
        });
      });
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'hero-net' + (firstRun ? ' intro' : ''));
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('focusable', 'false');
      var sw = Math.max(1, u * 0.6);
      list.forEach(function(l){
        var near = dist(l[0], [cx, cy]) < dist(l[1], [cx, cy]) ? l : [l[1], l[0]];
        var e = el('line', {'class':'fl', x1:near[0][0].toFixed(1), y1:near[0][1].toFixed(1), x2:near[1][0].toFixed(1), y2:near[1][1].toFixed(1), pathLength:1, 'stroke-width':sw.toFixed(2)}, svg);
        e.style.setProperty('--d', delay(near[0]));
      });
      // feeders from the circuit's outer nodes into the field
      [vv[0], vv[4]].forEach(function(end){
        var best = null;
        nodes.forEach(function(n){ if((n[0] - cx) * (end[0] - cx) > 0 && (!best || dist(n, end) < dist(best, end))) best = n; });
        if(best){
          var f = el('line', {'class':'vv-f', x1:end[0].toFixed(1), y1:end[1].toFixed(1), x2:best[0].toFixed(1), y2:best[1].toFixed(1), pathLength:1, 'stroke-width':(u * 0.8).toFixed(2)}, svg);
          f.style.setProperty('--d', '.8s');
        }
      });
      nodes.forEach(function(n){
        var c = el('circle', {'class':'fn', cx:n[0].toFixed(1), cy:n[1].toFixed(1), r:Math.max(3, u * 1.8).toFixed(2), 'stroke-width':sw.toFixed(2)}, svg);
        c.style.setProperty('--d', delay(n));
      });
      el('polyline', {'class':'vv-l', points:vv.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '), pathLength:1, 'stroke-width':(u * 2.2).toFixed(2)}, svg);
      var order = [0, 1, 3, 4];
      order.forEach(function(i, k){
        var c = el('circle', {'class':'vv-n', cx:vv[i][0].toFixed(1), cy:vv[i][1].toFixed(1), r:(u * 4.2).toFixed(2), 'stroke-width':(u * 2).toFixed(2)}, svg);
        c.style.setProperty('--d', (0.15 + [0, 1, 3, 4][k] * 0.16).toFixed(2) + 's');
      });
      el('circle', {'class':'vv-ring', cx:vv[2][0].toFixed(1), cy:vv[2][1].toFixed(1), r:(u * 6).toFixed(2), 'stroke-width':(u * 0.8).toFixed(2)}, svg);
      var g = el('circle', {'class':'vv-n vv-g', cx:vv[2][0].toFixed(1), cy:vv[2][1].toFixed(1), r:(u * 6).toFixed(2)}, svg);
      g.style.setProperty('--d', '.47s');
      while(bg.firstChild) bg.removeChild(bg.firstChild);
      bg.appendChild(svg);
      firstRun = false;
    }
    build();
    var img = frame.querySelector('img');
    if(img && !img.complete) img.addEventListener('load', function(){ if(firstRun) build(); });
    var t = null;
    window.addEventListener('resize', function(){
      clearTimeout(t);
      t = setTimeout(function(){ if(Math.round(hero.getBoundingClientRect().width) !== lastW) build(); }, 200);
    });
    // fonts can change the banner's height after first paint; redraw quietly if they do
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){
      var h = Math.round(hero.getBoundingClientRect().height), svg = bg.firstChild;
      if(svg && svg.viewBox && Math.abs(svg.viewBox.baseVal.height - h) > 4){
        var anim = svg.classList.contains('intro'); firstRun = anim; build();
      }
    });
  })();

  /* ---------- animated counters (the HTML holds the real figures; we count up to them) ---------- */
  function fmt(n){ return n.toLocaleString('en-GB'); }
  var counters = [].slice.call(document.querySelectorAll('#stats .num[data-target]'));
  function animateCounter(el){
    var target = parseFloat(el.getAttribute('data-target'));
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var dur = 1500, start = performance.now();
    function frame(now){
      var p = Math.min((now-start)/dur, 1);
      var eased = 1 - Math.pow(1-p, 3);
      el.textContent = prefix + fmt(Math.round(target * eased)) + suffix;
      if(p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  var statsBox = document.getElementById('stats');
  if(statsBox && hasIO && !reduce){
    counters.forEach(function(el){
      el.textContent = (el.getAttribute('data-prefix') || '') + '0' + (el.getAttribute('data-suffix') || '');
    });
    var statObs = new IntersectionObserver(function(entries){
      if(entries.some(function(e){ return e.isIntersecting; })){
        statObs.disconnect();
        counters.forEach(animateCounter);
      }
    }, {threshold:.4});
    statObs.observe(statsBox);
  }

  /* ---------- scroll reveal ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.reveal'));
  function revealAll(){ reveals.forEach(function(el){ el.classList.add('in'); }); }
  if(hasIO){
    var revObs = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add('in'); revObs.unobserve(e.target); }
      });
    }, {threshold:.12, rootMargin:'0px 0px -40px 0px'});
    reveals.forEach(function(el){ revObs.observe(el); });
  } else {
    revealAll();
  }
  // printing or saving as PDF should always include every section
  window.addEventListener('beforeprint', function(){
    revealAll();
    document.querySelectorAll('img[loading="lazy"]').forEach(function(img){ img.loading = 'eager'; });
    counters.forEach(function(el){
      el.textContent = (el.getAttribute('data-prefix') || '') + fmt(parseFloat(el.getAttribute('data-target'))) + (el.getAttribute('data-suffix') || '');
    });
  });

  /* ---------- card hover glow follows cursor ---------- */
  document.querySelectorAll('.card').forEach(function(card){
    card.addEventListener('pointermove', function(ev){
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
    });
  });

  /* ---------- hero market/frequency trace ---------- */
  var W = 1200, H = 320, pts = 46, base = H*0.60, amp = H*0.30;
  var ys = [];
  // deterministic-ish jagged curve resembling a settlement-period price / load trace
  var seed = 7;
  function rnd(){ seed = (seed*9301+49297) % 233280; return seed/233280; }
  var trend = 0;
  for(var i=0;i<=pts;i++){
    trend += (rnd()-0.5)*0.5;
    trend = Math.max(-1, Math.min(1, trend));
    var spike = rnd() > 0.86 ? (rnd()-0.5)*1.4 : 0;
    var wave = Math.sin(i/3.1)*0.35 + Math.sin(i/1.3)*0.18;
    var v = base - (trend*0.55 + wave*0.5 + spike) * amp * 0.5;
    ys.push(Math.max(H*0.12, Math.min(H*0.9, v)));
  }
  function xAt(i){ return (i/pts)*W; }
  var d = 'M ' + xAt(0).toFixed(1) + ' ' + ys[0].toFixed(1);
  for(var j=1;j<ys.length;j++){ d += ' L ' + xAt(j).toFixed(1) + ' ' + ys[j].toFixed(1); }
  var path = document.getElementById('tracePath');
  var fillPath = document.getElementById('traceFillPath');
  var dot = document.getElementById('traceDot');
  if(path){
    path.setAttribute('d', d);
    fillPath.setAttribute('d', d + ' L ' + W + ' ' + H + ' L 0 ' + H + ' Z');
    if(!reduce){
      var len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      path.animate(
        [{strokeDashoffset:len},{strokeDashoffset:0}],
        {duration:2200, easing:'cubic-bezier(.16,1,.3,1)', fill:'forwards'}
      );
      // travelling readout dot; it only runs while the hero is on screen
      var t0 = null, travel = 5200, rafId = null, heroVisible = true, dotReady = false;
      function moveDot(ts){
        if(t0===null) t0 = ts;
        var p = ((ts - t0) % travel) / travel;
        var pt = path.getPointAtLength(p * len);
        dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
        dot.style.opacity = 1;
        rafId = requestAnimationFrame(moveDot);
      }
      function startDot(){ if(dotReady && heroVisible && rafId === null) rafId = requestAnimationFrame(moveDot); }
      function stopDot(){ if(rafId !== null){ cancelAnimationFrame(rafId); rafId = null; } }
      setTimeout(function(){ dotReady = true; startDot(); }, 2000);
      var hero = document.querySelector('.hero');
      if(hero && hasIO){
        new IntersectionObserver(function(entries){
          heroVisible = entries[entries.length-1].isIntersecting;
          if(heroVisible) startDot(); else stopDot();
        }).observe(hero);
      }
    }
  }
  /* ---------- carousels (Selected publications / Books) ---------- */
  document.querySelectorAll('.carousel').forEach(function(car){
    var track=car.querySelector('.carousel-track');
    var prev=car.querySelector('.cbtn.prev'), next=car.querySelector('.cbtn.next');
    var fill=car.querySelector('.carousel-prog span');
    function step(){var c=track.querySelector('.artcard');return c?c.getBoundingClientRect().width+16:280;}
    function update(){
      var max=track.scrollWidth-track.clientWidth;
      var ratio=max>0?track.scrollLeft/max:0;
      var vis=track.scrollWidth>0?(track.clientWidth/track.scrollWidth):1;
      var w=Math.max(14,Math.min(100,vis*100));
      if(fill){fill.style.width=w+'%';fill.style.marginLeft=(ratio*(100-w))+'%';}
      if(prev)prev.disabled=track.scrollLeft<=2;
      if(next)next.disabled=track.scrollLeft>=max-2;
    }
    if(prev)prev.addEventListener('click',function(){track.scrollBy({left:-step(),behavior:'smooth'});});
    if(next)next.addEventListener('click',function(){track.scrollBy({left:step(),behavior:'smooth'});});
    /* the navy highlight moves with the scroll: first card at the start, last card at the end;
       pointing at or tabbing to a paper highlights that paper */
    var papers=[].slice.call(track.querySelectorAll('.artcard:not(.bookcard)'));
    var held=null;
    function setActive(card){ papers.forEach(function(c){ c.classList.toggle('is-active', c===card); }); }
    function follow(){
      if(held||papers.length<2) return;
      var max=track.scrollWidth-track.clientWidth;
      var ratio=max>0?track.scrollLeft/max:0;
      setActive(papers[Math.round(ratio*(papers.length-1))]);
    }
    if(papers.length>1){
      papers.forEach(function(c){
        c.addEventListener('pointerenter',function(e){ if(e.pointerType==='mouse'){ held=c; setActive(c); } });
        c.addEventListener('focus',function(){ held=c; setActive(c); });
      });
      track.addEventListener('pointerleave',function(e){ if(e.pointerType==='mouse'){ held=null; follow(); } });
      track.addEventListener('focusout',function(e){ if(!track.contains(e.relatedTarget)){ held=null; follow(); } });
      track.addEventListener('scroll',function(){ if(held && held.matches(':hover')) return; held=null; follow(); },{passive:true});
    }
    track.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',function(){ update(); follow(); });
    update(); follow();
  });

  /* ---------- career: every role that runs to the present gets the active marker ---------- */
  document.querySelectorAll('.tl-item').forEach(function(it){
    var w = it.querySelector('.tl-when');
    if(w && /present/i.test(w.textContent)) it.classList.add('now');
  });

  /* ---------- news: filter by source ---------- */
  var nf = document.getElementById('news-filters'), room = document.getElementById('newsroom');
  if(nf && room){
    var nItems = [].slice.call(room.querySelectorAll('.news-item'));
    var nLead = room.querySelector('.news-lead'), nFeed = room.querySelector('.news-feed');
    nf.addEventListener('click', function(e){
      var b = e.target.closest('.nchip'); if(!b) return;
      var src = b.getAttribute('data-src');
      nf.querySelectorAll('.nchip').forEach(function(x){ x.classList.remove('active'); x.setAttribute('aria-pressed','false'); });
      b.classList.add('active'); b.setAttribute('aria-pressed','true');
      nItems.forEach(function(it){ it.hidden = !(src === 'all' || it.getAttribute('data-src') === src); });
      var feedShown = nItems.some(function(it){ return it !== nLead && !it.hidden; });
      nFeed.hidden = !feedShown;
      room.classList.toggle('no-lead', nLead.hidden);
      room.classList.toggle('no-feed', !feedShown);
    });
  }

})();
