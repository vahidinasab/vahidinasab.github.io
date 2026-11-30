(function(){
  document.getElementById('yr').textContent=new Date().getFullYear();
  var q=document.getElementById('q'), note=document.getElementById('note'), empty=document.getElementById('empty');
  var items=[].slice.call(document.querySelectorAll('.pub-item'));
  var years=[].slice.call(document.querySelectorAll('.pubyr'));
  var jumps=[].slice.call(document.querySelectorAll('.yearjump a'));
  var curFilter='all';
  function apply(){
    var term=(q.value||'').trim().toLowerCase();
    var shown=0;
    items.forEach(function(it){
      var ok=(curFilter==='all' || it.getAttribute('data-cat')===curFilter) && (!term || it.getAttribute('data-blob').indexOf(term)>-1);
      it.hidden=!ok;
      if(ok) shown++;
    });
    years.forEach(function(y){
      var n=y.querySelectorAll('.pub-item:not([hidden])').length;
      y.hidden=!n;
      y.querySelector('.pc-count').textContent=n+(n===1?' item':' items');
      jumps.forEach(function(a){ if(a.getAttribute('href')==='#'+y.id) a.classList.toggle('off', !n); });
    });
    empty.style.display=shown?'none':'block';
    note.textContent=(term||curFilter!=='all') ? (shown+' of '+items.length+' shown') : '';
  }
  q.addEventListener('input', apply);
  document.getElementById('filters').addEventListener('click', function(e){
    var b=e.target.closest('.filt'); if(!b) return;
    document.querySelectorAll('.filt').forEach(function(x){x.classList.remove('active');x.setAttribute('aria-pressed','false')});
    b.classList.add('active'); b.setAttribute('aria-pressed','true'); curFilter=b.getAttribute('data-f'); apply();
  });
})();
