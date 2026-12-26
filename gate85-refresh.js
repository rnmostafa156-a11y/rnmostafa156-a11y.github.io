/* gate85-refresh.js — بند «تحديث» في قائمة المزيد
   إيه: زرار يدوي للطالب يمسح كاش المحتوى (الأسئلة والملازم) وينزّل آخر نسخة فورًا.
   بيمسح مفاتيح الكاش بس — الاسم والتوكن والنتايج والإجابات مفيش أي لمس لها.
   ملف جديد مستقل. الرجوع: امسح سطر <script src="gate85-refresh.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate85) return;
    window.__gate85 = 1;

    /* مفاتيح الكاش: فهرس/بنك الأسئلة وقايمة الملازم وطبقات الكاش */
    var CACHE = /content_quiz_v1|content_files_v1|^g\d{2}\||^g\d{2}ver$|^g\d{2}mig$|^ttt_g64_|^ttt_bank_ver$|^g75p\||^g75idx|^g75ver/;
    /* حماية: أي مفتاح تبع الحساب أو البيانات ممنوع يتلمس */
    var KEEP = /ttt_nick|ttt_dev|ttt_best|ttt_qod|ttt_timer|ttt_tracked|ttt_chat_seen|ttt_epoch|pass|token|nick/i;


    function clearLayers() {
      ['__g75clearIndex', '__gate57', '__gate55', '__g74clear'].forEach(function (n) {
        try {
          var o = window[n];
          if (typeof o === 'function') o();
          else if (o && typeof o.clear === 'function') o.clear();
        } catch (e) {}
      });
    }

    function clearContent() {
      clearLayers();
      var n = 0;
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (!k) continue;
          if (KEEP.test(k)) continue;
          if (CACHE.test(k)) { localStorage.removeItem(k); n++; }
        }
      } catch (e) {}
      try {
        if (window.caches && caches.keys) caches.keys().then(function (ks) {
          ks.forEach(function (x) { if (x.indexOf('ttt-') === 0) { try { caches.delete(x); } catch (e) {} } });
        });
      } catch (e) {}
      try { sessionStorage.removeItem('ttt_live_reload'); } catch (e) {}
      return n;
    }

    function makeItem() {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'g85Item';
      b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/></svg>';
      var sp = document.createElement('span');
      sp.textContent = 'تحديث';
      b.appendChild(sp);
      var sm = document.createElement('small');
      sm.textContent = 'نزّل آخر نسخة';
      b.appendChild(sm);
      try {
        b.style.setProperty('display', 'flex', 'important');
        b.style.setProperty('align-items', 'center', 'important');
        b.style.setProperty('gap', '12px', 'important');
        b.style.setProperty('width', '100%', 'important');
      } catch (e) {}
      b.onclick = function () {
        b.disabled = true;
        sp.textContent = 'بنزّل آخر نسخة…';
        clearContent();
        try { location.reload(); } catch (e) {}
      };
      return b;
    }

    function inject() {
      var list = document.getElementById('xML');
      if (!list) return;
      var ex = document.getElementById('g85Item');
      if (ex) {
        try { ex.style.setProperty('display', 'flex', 'important'); } catch (e) {}
        if (ex !== list.firstElementChild) { try { list.insertBefore(ex, list.firstChild); } catch (e) {} }
        return;
      }
      list.insertBefore(makeItem(), list.firstChild);
    }

    /* القائمة بتتبني من جديد كل مرة تتفتح — بنحقن بعد كل فتحة */
    try {
      document.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest('#xMP') || (t.getAttribute && t.getAttribute('aria-label') === 'المزيد')) {
          [60, 350, 800, 1500, 2500].forEach(function (d) { setTimeout(inject, d); });
        }
      }, true);
    } catch (e) {}
    setTimeout(inject, 2500);
  } catch (e) {}
})();
