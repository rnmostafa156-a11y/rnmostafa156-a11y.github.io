/* gate86-autoupdate.js — التطبيق يبصّ على رقم النسخة بنفسه وينزّل الجديد لوحده
   إيه: بيسأل /ver.json (no-store) عند فتح الصفحة، وعند الرجوع للتطبيق، وعند رجوع التركيز للنافذة،
        وكل ٣ دقايق طول ما الصفحة مفتوحة. لو الرقم اتغيّر: يمسح كاش المحتوى ويعمل reload مرة واحدة.
   مفيش أي كتابة في الداتابيز، ومفيش لمس لأي مفتاح تبع الحساب.
   الرجوع: امسح سطر <script src="gate86-autoupdate.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate86) return;
    window.__gate86 = 1;

    var VER_URL = '/ver.json';
    var KEY = 'ttt_live_ver';
    var LAST = 'ttt_live_reload';
    var EVERY = 180000;   /* ٣ دقايق */
    var base = null;

    var CACHE = /content_quiz_v1|content_files_v1|^g\d{2}\||^g\d{2}ver$|^g\d{2}mig$|^ttt_g64_|^ttt_bank_ver$|^g75p\||^g75idx|^g75ver/;
    var KEEP = /ttt_nick|ttt_dev|ttt_best|ttt_qod|ttt_timer|ttt_tracked|ttt_chat_seen|ttt_epoch|pass|token|nick/i;

    function ls(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function lss(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function now() { return Date.now(); }

    function busy() {
      try {
        var a = document.getElementById('quizPlay');
        if (a && !a.classList.contains('hidden')) return true;
        var b = document.getElementById('quizScreen');
        if (b && !b.classList.contains('hidden')) return true;
      } catch (e) {}
      return false;
    }


    function clearLayers() {
      ['__g75clearIndex', '__gate57', '__gate55', '__g74clear'].forEach(function (n) {
        try {
          var o = window[n];
          if (typeof o === 'function') o();
          else if (o && typeof o.clear === 'function') o.clear();
        } catch (e) {}
      });
    }

    function purge() {
      clearLayers();
      var n = 0;
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (!k || KEEP.test(k)) continue;
          if (CACHE.test(k)) { localStorage.removeItem(k); n++; }
        }
      } catch (e) {}
      try {
        if (window.caches && caches.keys) caches.keys().then(function (ks) {
          ks.forEach(function (x) { if (x.indexOf('ttt-') === 0) { try { caches.delete(x); } catch (e) {} } });
        });
      } catch (e) {}
      return n;
    }

    function fetchVer() {
      try {
        return fetch(VER_URL + '?t=' + now(), { cache: 'no-store' })
          .then(function (r) { return r && r.ok ? r.json() : null; })
          .then(function (d) { return (d && d.v) || null; }, function () { return null; });
      } catch (e) { return Promise.resolve(null); }
    }

    function apply(v) {
      if (busy()) return;                       /* مش بنقطع طالب في نص الامتحان */
      var last = Number(ls(LAST) || 0);
      if (now() - last < 20000) return;          /* reload واحد كل ٢٠ ثانية */
      lss(LAST, String(now()));
      lss(KEY, v);
      purge();
      try { location.reload(); } catch (e) {}
    }

    function check() {
      return fetchVer().then(function (v) {
        if (!v) return;
        if (base === null) {
          var stored = ls(KEY);
          if (stored && stored !== v) { apply(v); return; }
          base = v; lss(KEY, v);
          return;
        }
        if (v !== base) apply(v);
      });
    }

    function start() {
      check();
      try {
        document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
        window.addEventListener('pageshow', function (e) { if (e && e.persisted) check(); });
        window.addEventListener('focus', function () { check(); });
        setInterval(function () { if (!document.hidden) check(); }, EVERY);
      } catch (e) {}
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) {}
})();
