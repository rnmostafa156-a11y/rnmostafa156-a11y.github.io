/* gate17: بيخلي «المادة» المختارة في كارت رفع الملزمة تتحفظ في العمود subject (من غير لمس أي ملف أساسي) */
(function(){
  var NEW = '__new';
  function sbRef(){ try{ if (typeof sb !== 'undefined' && sb) return sb; }catch(e){} return window.sb || null; }
  function val(selId, newId){
    var s = document.getElementById(selId);
    if (!s) return '';
    var v = String(s.value || '').trim();
    if (v === NEW){
      var n = document.getElementById(newId);
      v = n ? String(n.value || '').trim() : '';
    }
    return v;
  }
  function subjectFor(payload){
    try{
      var p = String((payload && payload.path) || '');
      if (p.indexOf('link:') === 0) return val('lkSubj', 'lkNew');
      return val('upSubj', 'upNew');
    }catch(e){ return ''; }
  }
  function patch(){
    var c = sbRef();
    if (!c || typeof c.from !== 'function' || c.__g17patched) return;
    var of = c.from.bind(c);
    c.from = function(t){
      var q = of(t);
      try{
        if (t === 'lecture_files' && q && typeof q.insert === 'function'){
          var oi = q.insert.bind(q);
          q.insert = function(v){
            try{
              if (v && !Array.isArray(v) && !v.subject){
                var s = subjectFor(v);
                if (s) v.subject = s;
              }
            }catch(e){}
            return oi(v);
          };
        }
      }catch(e){}
      return q;
    };
    c.__g17patched = true;
  }
  setInterval(patch, 700);
  window.__g17 = { patched: function(){ var c = sbRef(); return !!(c && c.__g17patched); } };
})();
