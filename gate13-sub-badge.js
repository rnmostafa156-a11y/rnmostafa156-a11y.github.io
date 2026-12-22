/* gate13-sub-badge.js — شارة صغيرة للمشترك بس: «مشترك ✅ فاضل ١٤ يوم»
   بترجع: امسح سطر <script src="gate13-sub-badge.js..."> من index.html — التطبيق يرجع زي ما كان.
   مفيش أي كتابة في الداتابيز: بتقرأ حالة الاشتراك من lock_status وخلاص. */
(function(){
  try{
    if(window.__tttSubBadge) return; window.__tttSubBadge = 1;
    var LS = window.localStorage;
    function $(id){ return document.getElementById(id); }

    function devTok(){
      var k = LS.getItem('ttt_dev');
      if(!k || k.length < 16) return '';
      return k;
    }
    function hash16(s){
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      for(var i = 0; i < s.length; i++){
        var c = s.charCodeAt(i);
        h1 = Math.imul((h1 ^ c) >>> 0, 0x01000193) >>> 0;
        h2 = Math.imul((h2 + c * (i + 7)) >>> 0, 0x85ebca6b) >>> 0;
      }
      function hex(x){ return ('00000000' + x.toString(16)).slice(-8); }
      return hex(h1) + hex(h2);
    }
    function devFp(){
      var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
               screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
               navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function arNum(n){
      var d = '٠١٢٣٤٥٦٧٨٩', s = String(n), o = '';
      for(var i = 0; i < s.length; i++){ var c = s.charAt(i); o += (c >= '0' && c <= '9') ? d.charAt(+c) : c; }
      return o;
    }
    function css(){
      if($('subBadgeCss')) return;
      var st = document.createElement('style'); st.id = 'subBadgeCss';
      st.textContent = '#subBadge{position:fixed;top:42px;left:10px;z-index:9990;'
        + 'display:inline-flex;align-items:center;gap:5px;padding:2px 10px;border-radius:999px;'
        + 'background:rgba(15,23,42,.82);border:1px solid rgba(251,191,36,.55);color:#fbbf24;'
        + 'font:800 .62rem/1.6 system-ui,sans-serif;direction:rtl;white-space:nowrap;'
        + 'pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.35)}'
        + '#subBadge b{color:#f8fafc;font-weight:800}';
      (document.head || document.documentElement).appendChild(st);
    }
    var shownDays = null, known = false, tries = 0, lastTry = 0;
    function hide(){ shownDays = null; var b = $('subBadge'); if(b) b.remove(); }
    function chatVisible(){
      var e = document.elementFromPoint(150, 25);
      var h = e && e.closest ? e.closest('.hd') : null;
      return !!(h && /شات/.test(h.textContent || ''));
    }
    function place(){
      var b = $('subBadge');
      if(!b) return;
      if(chatVisible()){ b.style.top = '12px'; b.style.left = '56px'; }
      else { b.style.top = '42px'; b.style.left = '10px'; }
    }
    function show(days){
      shownDays = days;
      css();
      var b = $('subBadge');
      if(!b){ b = document.createElement('div'); b.id = 'subBadge'; document.body.appendChild(b); }
      b.innerHTML = '<span>مشترك ✅</span><b>فاضل ' + arNum(days) + ' يوم</b>';
      place();
    }

    function check(){
      var nick = (LS.getItem('ttt_nick') || '').trim();
      if(!nick){ hide(); return; }
      var p;
      try{ p = Promise.resolve(sb.rpc('lock_status', { p_nick: nick, p_tok: devTok(), p_fp: devFp() })); }
      catch(e){ return; }                                   // مفيش اتصال بالداتابيز: منعملش حاجة
      p.then(function(r){
        var d = r && r.data;
        known = true;
        if(!d || d.locked !== false || !d.expires_at || d.mode === 'admin' || d.mode === 'off'){ hide(); return; }
        var days = Math.max(0, Math.ceil((new Date(d.expires_at).getTime() - Date.now()) / 86400000));
        show(days);
      }, function(){ /* الشبكة وقعت: نسيب الحالة زي ما هي */ });
    }

    function boot(){
      check();
      document.addEventListener('click', function(){ setTimeout(place, 250); }, true);
      setInterval(function(){
        if(document.hidden) return;
        if(!known && tries < 25 && Date.now() - lastTry > 3000){ tries++; lastTry = Date.now(); check(); return; }
        if(shownDays != null && !$('subBadge')) show(shownDays); else place();
      }, 1000);
      window.addEventListener('resize', function(){ setTimeout(place, 200); });
      setInterval(function(){ if(!document.hidden) check(); }, 5 * 60 * 1000);
      document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(check, 600); });
    }
    window.__tttSubBadgeCheck = check;
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }catch(e){}
})();
