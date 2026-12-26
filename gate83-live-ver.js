/* gate83-live-ver.js — التحديث بيوصل للطالب في ثواني بدل ١٠ دقايق
   المشكلة: GitHub Pages بيسمح للمتصفح يستخدم index.html المتخزن ١٠ دقايق،
   فأي نشر ممكن ما يوصلش للطالب غير بعد ١٠ دقايق (أو لما يفتح التطبيق).
   إيه: بنسأل على /ver.json برقم كسر كاش عند فتح الصفحة وعند الرجوع للتطبيق.
   لو الرقم اتغيّر عن اللي الصفحة اتحمّلت بيه → reload مرة واحدة.
   مفيش reload لو الطالب في نص الأسئلة/الامتحان، ومفيش أكتر من reload كل ٢٠ ثانية.
   مفيش أي كتابة في الداتابيز ولا أي حاجة بتتبعت. الرجوع: امسح سطر الملف ده من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate83) return;
    window.__gate83 = 1;

    var VER_URL = '/ver.json';
    var KEY = 'ttt_live_ver';
    var LAST = 'ttt_live_reload';
    var base = null;

    function ls(k, v) {
      try {
        if (v === undefined) return localStorage.getItem(k);
        localStorage.setItem(k, v);
      } catch (e) {}
      return null;
    }
    function now() { return Date.now(); }

    function busy() {
      try {
        var e = document.getElementById('quizPlay');
        if (e && !e.classList.contains('hidden')) return true;
        var d = document.getElementById('quizScreen');
        if (d && !d.classList.contains('hidden')) return true;
      } catch (e) {}
      return false;
    }

    function fetchVer() {
      try {
        return fetch(VER_URL + '?t=' + now(), { cache: 'no-store' })
          .then(function (r) { return r && r.ok ? r.json() : null; })
          .then(function (d) { return (d && d.v) || null; }, function () { return null; });
      } catch (e) { return Promise.resolve(null); }
    }

    function purgeContent() {
      try {
        var kill = [], i, k;
        for (i = 0; i < localStorage.length; i++) {
          k = localStorage.key(i) || '';
          if (!k) continue;
          if (k === 'ttt_bank_ver' || k.indexOf('g80|') === 0 || k.indexOf('g75p|') === 0) kill.push(k);
        }
        for (i = 0; i < kill.length; i++) localStorage.removeItem(kill[i]);
        return kill.length;
      } catch (e) { return 0; }
    }

    function reload(v) {
      if (busy()) return;
      var last = Number(ls(LAST) || 0);
      if (now() - last < 20000) return;
      ls(LAST, String(now()));
      ls(KEY, v);
      purgeContent();
      try { location.reload(); } catch (e) {}
    }

    function check() {
      return fetchVer().then(function (v) {
        if (!v) return;
        if (base === null) {
          var stored = ls(KEY);
          if (stored && stored !== v) { reload(v); return; }
          base = v;
          ls(KEY, v);
          return;
        }
        if (v !== base) reload(v);
      });
    }

    function start() {
      check();
      try {
        document.addEventListener('visibilitychange', function () {
          if (!document.hidden) check();
        });
        window.addEventListener('pageshow', function (e) { if (e && e.persisted) check(); });
      } catch (e) {}
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) {}
})();
