/* gate73-fast.js — «استجابة نص ثانية»: منع تكرار الطلبات + كاش محلي + تحميل مسبق
   إيه:
   1) دمج الطلبات المتطابقة اللي بتتبعت في نفس اللحظة (in-flight) — الطلب الواحد بيخرج مرة واحدة.
   2) كاش محلي (localStorage) للمحتوى اللي مش بيتغير كتير:
      content_quiz_v1 و content_files_v1 و free_catalog_v1 لمدة 45 دقيقة،
      و lock_config لمدة 5 دقايق. أي رد مش ناجح مش بيتخزن.
   3) تحميل مسبق في وقت الفراغ لنفس المحتوى اللي اتطلب قبل كده (بنفس بيانات الجهاز).
   مفيش أي تغيير في الشكل أو السلوك. أي خطأ = الطلب بيمشي زي ما هو.
   الرجوع: امسح سطر <script src="gate73-fast.js?v=1"></script> من index.html.
   قياس: window.__perf73 بيرجّع {hits, misses, dedup, bytesSaved}. */
(function () {
  'use strict';
  try {
    if (window.__gate73) return;
    window.__gate73 = 1;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var inner = window.fetch;
    if (typeof inner !== 'function') return;

    var TTL = {
      content_quiz_v1: 45 * 60 * 1000,
      content_files_v1: 45 * 60 * 1000,
      free_catalog_v1: 45 * 60 * 1000,
      lock_config: 5 * 60 * 1000
    };
    var PREFETCH = ['content_files_v1', 'free_catalog_v1'];

    var inflight = {};      /* key → promise */
    var mem = {};           /* key → {t, body} */
    var stats = { hits: 0, misses: 0, dedup: 0, bytesSaved: 0 };

    function rpcOf(url) {
      var m = /\/rest\/v1\/rpc\/([A-Za-z0-9_]+)/.exec(url || '');
      return m ? m[1] : null;
    }
    function reqOf(input, init) {
      var url = '', method = 'GET', body = null;
      try {
        if (typeof input === 'string') url = input;
        else if (input && input.url) url = input.url;
        else url = String(input);
        method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (init && typeof init.body === 'string') body = init.body;
        else if (input && typeof input.body === 'string') body = input.body;
      } catch (e) { return null; }
      return { url: url, method: method, body: body };
    }
    function keyOf(r) { return r.method + '|' + r.url + '|' + (r.body || ''); }
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

    function cached(key, ttl) {
      var rec = mem[key];
      if (rec && (Date.now() - rec.t) < ttl) return rec;
      var raw = lsGet('g73|' + key);
      if (!raw) return null;
      try {
        var o = JSON.parse(raw);
        if (!o || !o.t || (Date.now() - o.t) >= ttl) return null;
        mem[key] = o;
        return o;
      } catch (e) { return null; }
    }

    /* الرد ممكن يكون Response حقيقي أو كائن شبهه من gate64 — نجيب نصه بأي طريقة متاحة */
    function bodyOf(r) {
      try {
        if (r && typeof r.clone === 'function') {
          var c = r.clone();
          if (c && typeof c.text === 'function') return c.text();
        }
      } catch (e) {}
      try { if (r && typeof r.text === 'function') return r.text(); } catch (e) {}
      return null;
    }

    function mkResp(body) {
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: { get: function (k) { return String(k).toLowerCase() === 'content-type' ? 'application/json; charset=utf-8' : null; } },
        url: '',
        json: function () { return Promise.resolve(JSON.parse(body)); },
        text: function () { return Promise.resolve(body); },
        clone: function () { return mkResp(body); }
      };
    }

    function rememberParams(name, body) {
      if (!body) return;
      try { lsSet('g73p|' + name, body); } catch (e) {}
    }

    window.fetch = function (input, init) {
      var req = reqOf(input, init);
      if (!req || req.url.indexOf(HOST) < 0) return inner.apply(this, arguments);

      var name = rpcOf(req.url);
      var key = keyOf(req);
      var ttl = name && TTL[name];

      /* ١) رد محفوظ؟ */
      if (ttl) {
        var hit = cached(key, ttl);
        if (hit) {
          stats.hits++;
          stats.bytesSaved += hit.body ? hit.body.length : 0;
          return Promise.resolve(mkResp(hit.body));
        }
      }

      /* ٢) نفس الطلب خارج دلوقتي؟ نرجّع نفس الـpromise */
      if (inflight[key]) {
        stats.dedup++;
        return inflight[key].then(function (r) {
          try { return r.clone ? r.clone() : r; } catch (e) { return r; }
        });
      }

      /* ٣) الطلب الأصلي + تخزين لو ناجح ومحتوى */
      if (name) rememberParams(name, req.body);
      stats.misses++;
      var p = inner.apply(this, arguments).then(function (r) {
        try {
          if (ttl && r && r.ok && r.status === 200) {
            var bp = bodyOf(r);
            if (bp && bp.then) bp.then(function (txt) {
              if (!txt || txt.length < 2) return;
              if (txt.indexOf('"locked"') >= 0 && txt.length < 40) return; /* رد مقفول: متتخزنش */
              var rec = { t: Date.now(), body: txt };
              mem[key] = rec;
              lsSet('g73|' + key, JSON.stringify(rec));
            }, function () {});
          }
        } catch (e) {}
        return r;
      }, function (e) {
        throw e;
      });
      inflight[key] = p;
      p.then(function () { delete inflight[key]; }, function () { delete inflight[key]; });
      return p;
    };

    /* ٤) تحميل مسبق في وقت الفراغ */
    function prefetch() {
      try {
        PREFETCH.forEach(function (name) {
          var body = lsGet('g73p|' + name);
          if (!body) return;
          var url = 'https://' + HOST + '/rest/v1/rpc/' + name;
          var key = 'POST|' + url + '|' + body;
          if (cached(key, TTL[name])) return;
          if (inflight[key]) return;
          var p = inner.call(window, url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: body
          }).then(function (r) {
            try {
              var bp2 = bodyOf(r);
              if (r && r.ok && bp2 && bp2.then) bp2.then(function (txt) {
                if (!txt || txt.length < 2) return;
                if (txt.indexOf('"locked"') >= 0 && txt.length < 40) return;
                var rec = { t: Date.now(), body: txt };
                mem[key] = rec; lsSet('g73|' + key, JSON.stringify(rec));
              }, function () {});
            } catch (e) {}
            return r;
          }, function () {});
          inflight[key] = p;
          p.then(function () { delete inflight[key]; }, function () { delete inflight[key]; });
        });
      } catch (e) {}
    }
    function idle() {
      try {
        if (window.requestIdleCallback) requestIdleCallback(prefetch, { timeout: 4000 });
        else setTimeout(prefetch, 2500);
      } catch (e) { setTimeout(prefetch, 2500); }
    }
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle);

    window.__perf73 = function () { return { hits: stats.hits, misses: stats.misses, dedup: stats.dedup, bytesSaved: stats.bytesSaved }; };
    window.__perf73clear = function () {
      mem = {};
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (k.indexOf('g73|') === 0) localStorage.removeItem(k);
        }
      } catch (e) {}
    };
  } catch (e) {}
})();
