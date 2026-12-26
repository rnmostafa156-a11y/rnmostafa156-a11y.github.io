/* gate74-bank-cache.js — كاش بنك الأسئلة والملازم على الجهاز (تخفيف استهلاك Supabase)
   v6 (2026-12-25): مدة كاش بنك الأسئلة والملازم بقت ساعتين بدل ١٢ ساعة.
   v5 (2026-12-25): نسخة كاش جديدة (g79) + مسح كاش g78 مرة واحدة — عشان الدرس الجديد
   يظهر من أول فتحة عند الطلبة اللي عندهم الفهرس القديم متخزّن ١٢ ساعة. (نفس فكرة g78)
   أو ملزمة جديدة تظهر من أول فتحة، بدل ما الكاش القديم (١٢ ساعة) يخبّيها.
   ليه: كل قراءة لبنك الأسئلة بترجّع البنك كله (حوالي ٦٤٥ كيلو) والنطبيق بيفلتر بعد كده في المتصفح،
   فكل فتحة للأسئلة بعد ٥ دقايق = تحميل ٦٤٥ كيلو تاني.
   إيه:
   - بيخزّن رد content_quiz_v1 و content_files_v1 و free_samples_v1 على الجهاز ١٢ ساعة.
   - نسخة المحتوى بتتأكد من رد free_catalog_v1 نفسه (مفيش أي طلب زيادة): لو الكتالوج اتغير، الكاش بيتبطل.
   - أي رد مقفول (locked) أو مش 200 مش بيتخزن. أي خطأ = الطلب بيمشي عادي.
   - دمج الطلبات المتطابقة اللي بتحصل في نفس اللحظة.
   الرجوع: امسح سطر <script src="gate74-bank-cache.js?v=5"></script> من index.html.
   قياس: window.__g74() بيرجّع {hits, misses, savedBytes, ver}. */
(function () {
  'use strict';
  try {
    if (window.__gate74) return;
    window.__gate74 = 1;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var inner = window.fetch;
    if (typeof inner !== 'function') return;

    var HOUR = 60 * 60 * 1000;
    var TTL = {
      /* v7 (٢٥ ديسمبر): الفهرس وقايمة الملازم مبقوش متكاشين خالص — بيتجيبوا من
         السيرفر كل مرة عشان أي درس/سؤال/ملزمة جديدة تظهر فورًا. البنك الكامل
         (الأسئلة نفسها بعد ما الطالب يفتح مادة) بيفضل متكاش عادي لأنه كبير. */
      content_quiz_v1: 0,
      content_files_v1: 0,
      free_samples_v1: 15 * 60 * 1000,
      free_catalog_v1: 5 * 60 * 1000,
      /* lock_status بينده كل ١٠ ثواني تقريبًا — ٣٠ ثانية كفاية ومش بيأثر على الأقفال */
      lock_status: 30 * 1000
    };
    var VER_SOURCE = 'free_catalog_v1';
    var PFX = 'g80|';
    var VERKEY = 'g80ver';
    var DEMO = !!window.__G74_DEMO;   /* للتجربة: بيخزّن أي رد 200 حتى لو مقفول */

    /* نسخة الكاش اتغيّرت (g74 → g75): مرة واحدة بس على كل جهاز بنشيل كاش النسخة القديمة،
       وكاش المحتوى في الطبقة التانية (gate64) كمان، عشان أول فتحة بعد التحديث تجيب المحتوى
       الجديد من الداتابيز فورًا بدل ما تستنى ١٢ ساعة. كاش بس — مفيش أي بيانات طالب بتتلمس. */
    (function dropOldVersion() {
      var MIG = 'g80mig';
      if (lsGet(MIG)) return;
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (/^g7[0-9]\|/.test(k) || /^g7[0-9]ver$/.test(k)) { localStorage.removeItem(k); continue; }
          if (k.indexOf('ttt_g64_') === 0 && /content_quiz_v1|content_files_v1|free_catalog_v1|free_samples_v1/.test(k)) {
            localStorage.removeItem(k);
          }
        }
        lsSet(MIG, '1');
      } catch (e) {}
    })();

    var stats = { hits: 0, misses: 0, savedBytes: 0 };
    var inflight = {};

    function rpcOf(url) {
      var m = /\/rest\/v1\/rpc\/([A-Za-z0-9_]+)/.exec(url || '');
      return m ? m[1] : null;
    }
    function keyOf(url, body) { return PFX + url + '|' + (body || ''); }
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
    function hash(s) {
      var h = 5381, i;
      for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
      return String(h);
    }
    function bodyOf(r) {
      try {
        if (r && typeof r.clone === 'function') { var c = r.clone(); if (c && c.text) return c.text(); }
      } catch (e) {}
      try { if (r && typeof r.text === 'function') return r.text(); } catch (e) {}
      return null;
    }
    function mkResp(body) {
      return {
        ok: true, status: 200, statusText: 'OK', url: '',
        headers: { get: function (k) { return String(k).toLowerCase() === 'content-type' ? 'application/json; charset=utf-8' : null; } },
        json: function () { return Promise.resolve(JSON.parse(body)); },
        text: function () { return Promise.resolve(body); },
        clone: function () { return mkResp(body); }
      };
    }
    function isLocked(txt) {
      if (!txt) return true;
      if (txt.length > 60) return false;
      return txt.indexOf('"locked"') >= 0;
    }

    window.fetch = function (input, init) {
      var url = '', body = null, method = 'GET';
      try {
        url = (typeof input === 'string') ? input : (input && input.url) || String(input);
        method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (init && typeof init.body === 'string') body = init.body;
        else if (input && typeof input.body === 'string') body = input.body;
      } catch (e) { return inner.apply(this, arguments); }

      var name = (url.indexOf(HOST) >= 0) ? rpcOf(url) : null;
      if (!name) return inner.apply(this, arguments);

      var ttl = TTL[name];
      var k = keyOf(url, body);

      /* كاش؟ */
      if (ttl) {
        var raw = lsGet(k);
        if (raw) {
          try {
            var rec = JSON.parse(raw);
            var fresh = rec && rec.t && (Date.now() - rec.t) < ttl;
            var verOk = true;
            if (name === 'content_quiz_v1' || name === 'content_files_v1') {
              var cur = lsGet(VERKEY);
              verOk = !rec.ver || !cur || rec.ver === cur;   /* مفيش نسخة معروفة = سيبها */
            }
            if (fresh && verOk && rec.body) {
              stats.hits++;
              stats.savedBytes += rec.body.length;
              return Promise.resolve(mkResp(rec.body));
            }
          } catch (e) {}
        }
      }

      if (inflight[k]) return inflight[k].then(function (r) { try { return r.clone ? r.clone() : r; } catch (e) { return r; } });

      stats.misses++;
      var p = inner.apply(this, arguments).then(function (r) {
        try {
          if (r && r.ok && r.status === 200) {
            var bp = bodyOf(r);
            if (bp && bp.then) bp.then(function (txt) {
              if (!txt || txt.length < 2) return;
              if (!ttl) return;   /* v7: اللي مالوش مدة كاش (الفهرس/الملازم) مايتخزنش خالص */
              if (name === VER_SOURCE) { lsSet(VERKEY, hash(txt)); return; }
              if (name === 'lock_status') { lsSet(k, JSON.stringify({ t: Date.now(), body: txt })); return; }
              if (!DEMO && isLocked(txt)) return;
              var ver = null;
              if (name === 'content_quiz_v1' || name === 'content_files_v1') ver = lsGet(VERKEY);
              lsSet(k, JSON.stringify({ t: Date.now(), ver: ver, body: txt }));
            }, function () {});
          }
        } catch (e) {}
        return r;
      }, function (e) { throw e; });
      inflight[k] = p;
      p.then(function () { delete inflight[k]; }, function () { delete inflight[k]; });
      return p;
    };

    window.__g74 = function () { return { hits: stats.hits, misses: stats.misses, savedBytes: stats.savedBytes, ver: lsGet(VERKEY), demo: DEMO }; };
    window.__g74clear = function () {
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var kk = localStorage.key(i) || '';
          if (kk.indexOf(PFX) === 0 || kk === VERKEY) localStorage.removeItem(kk);
        }
      } catch (e) {}
    };
  } catch (e) {}
})();
