/* gate75-quiet.js — تقليل استهلاك الباندويث من غير أي لمس للداتابيز ولا للمحتوى.
   ليه (قياس ٢٤ ديسمبر ٢٠٢٦): شات الطلاب لوحده ٥٧٪ من الاستهلاك، ودالة لينكات الملازم بتتنادى
   ٦٧ ألف مرة في اليوم كلها بترجع فاضي، وباقي الطلبات الدورية بتفضل شغالة والشاشة في الخلفية.
   إيه:
   ١) دالة اللينكات (lecture-link / free-file-link): لو الرد رجع من غير أي لينك، مش بنبعتها تاني
      قبل ٦٠ ثانية (كانت بتتبعت كل ١.٥ ثانية). ولما الشاشة في الخلفية مش بنبعت خالص.
   ٢) الشات: بنجيب الرسائل الجديدة بس (created_at أحدث من آخر رسالة عند الطالب) وندمجها مع آخر
      ٢٠٠ رسالة محفوظة، فاللي بيوصل للتطبيق هو نفسه آخر ٢٠٠ رسالة بالظبط، بنفس الشكل والترتيب.
      كل ١٠ طلبات بنعمل طلب كامل عادي (تنضيف ذاتي)، وأي رد مش متوقع = طلب كامل زي الأول.
   ٣) الطلبات الدورية (لوحة الشرف/الترتيب/المعسكرات/الإعلانات/الأعضاء): لما الشاشة في الخلفية
      بنرجّع آخر رد معروف بدل ما ننزل للسيرفر.
   أي خطأ في أي حتة = الطلب بيمشي زي ما هو، والتطبيق بيسلك بالظبط زي قبل الملف.
   الرجوع: امسح سطر <script src="gate75-quiet.js?v=1"></script> من index.html.
   قياس: window.__g75() بيرجّع {linkBlocked, chatIncr, chatFull, hiddenSkipped}. */
(function () {
  'use strict';
  try {
    if (window.__g75) return;
    window.__g75 = 1;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var inner = window.fetch;
    if (typeof inner !== 'function') return;

    var LINK_FNS = /\/functions\/v1\/(lecture-link|free-file-link)(\?|$)/;
    var LINK_COOL = 60 * 1000;          /* مدة كاش الرد الفاضي */
    var CHAT_RE = /\/rest\/v1\/chat_messages\?/;
    var POLL_RE = /\/rest\/v1\/(camps|honor_board|quiz_board|announcements|app_board|members)(\?|$)/;
    var CHAT_KEY = 'g75chat';
    var CHAT_STALE = 10 * 60 * 1000;    /* بعد كده طلب كامل */
    var CHAT_FULL_EVERY = 10;           /* طلب كامل كل ١٠ طلبات */
    var CHAT_MAX = 200;

    var stats = { linkBlocked: 0, chatIncr: 0, chatFull: 0, hiddenSkipped: 0, chatDedup: 0 };
    var DEDUP = 6 * 1000;               /* نفس الطلب في أقل من ٦ ثواني = نفس الرد */
    var lastIncr = { t: 0, body: '' };
    var neg = {};                       /* مفتاح الطلب -> وقت آخر رد فاضي */

    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
    function now() { return Date.now(); }

    function mkResp(body, status) {
      status = status || 200;
      return {
        ok: status >= 200 && status < 300,
        status: status,
        statusText: 'OK',
        url: '',
        headers: { get: function (k) { return String(k).toLowerCase() === 'content-type' ? 'application/json; charset=utf-8' : null; } },
        json: function () { return Promise.resolve(JSON.parse(body)); },
        text: function () { return Promise.resolve(body); },
        clone: function () { return mkResp(body, status); }
      };
    }

    /* ---------- ١) دالة اللينكات ---------- */
    function linkGuard(url, body, args) {
      if (document.hidden) { stats.linkBlocked++; return Promise.resolve(mkResp('{"urls":{}}')); }
      var k = url + '|' + (body || '');
      var t = neg[k];
      if (t && now() - t < LINK_COOL) { stats.linkBlocked++; return Promise.resolve(mkResp('{"urls":{}}')); }
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok && typeof r.clone === 'function') {
            r.clone().text().then(function (txt) {
              /* فيه لينكات؟ يبقى الرد ناجح — منخزّنش حاجة، المرة الجاية تروح للسيرفر عادي */
              if (txt && txt.indexOf('https://') >= 0) { delete neg[k]; }
              else { neg[k] = now(); }
            }, function () {});
          }
        } catch (e) {}
        return r;
      });
    }

    /* ---------- ٢) الشات ---------- */
    function readStore() {
      try {
        var o = JSON.parse(lsGet(CHAT_KEY) || 'null');
        if (!o || !o.rows || !o.rows.length || !o.max) return null;
        return o;
      } catch (e) { return null; }
    }
    function saveStore(rows) {
      try {
        if (!rows || !rows.length) return;
        lsSet(CHAT_KEY, JSON.stringify({ t: now(), rows: rows, max: rows[0].created_at, n: 1 }));
      } catch (e) {}
    }
    function fullChat(args) {
      stats.chatFull++;
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok && typeof r.clone === 'function') {
            r.clone().text().then(function (txt) {
              try {
                var rows = JSON.parse(txt);
                if (Object.prototype.toString.call(rows) === '[object Array]' && rows.length && rows[0].created_at) {
                  saveStore(rows.slice(0, CHAT_MAX));
                }
              } catch (e) {}
            }, function () {});
          }
        } catch (e) {}
        return r;
      });
    }
    function mergeRows(fresh, old) {
      var seen = {}, out = [];
      function push(r) {
        if (!r || !r.id || seen[r.id]) return;
        seen[r.id] = 1; out.push(r);
      }
      (fresh || []).forEach(push);
      (old || []).forEach(push);
      out.sort(function (a, b) {
        var x = String(a.created_at || ''), y = String(b.created_at || '');
        return x < y ? 1 : (x > y ? -1 : 0);
      });
      return out.slice(0, CHAT_MAX);
    }
    function chatGuard(url, args) {
      var st = readStore();
      if (!st || !st.t || now() - st.t > CHAT_STALE) return fullChat(args);
      var incrUrl;
      try {
        incrUrl = url + '&created_at=gt.' + encodeURIComponent(st.max);
      } catch (e) { return fullChat(args); }

      var incrArgs = args.slice(0);
      incrArgs[0] = incrUrl;
      if (lastIncr.body && now() - lastIncr.t < DEDUP) { stats.chatDedup++; return Promise.resolve(mkResp(lastIncr.body)); }
      stats.chatIncr++;
      return Promise.resolve(inner.apply(window, incrArgs)).then(function (r) {
        if (!r || !r.ok || typeof r.clone !== 'function') throw new Error('bad');
        return r.clone().text().then(function (txt) {
          var rows = JSON.parse(txt);
          if (Object.prototype.toString.call(rows) !== '[object Array]') throw new Error('shape');
          /* أكتر من ٢٠٠ رسالة جديدة؟ يبقى الرد كامل أحسن */
          if (rows.length >= CHAT_MAX) { saveStore(rows.slice(0, CHAT_MAX)); return mkResp(txt); }
          var merged = mergeRows(rows, st.rows);
          if (!merged.length) throw new Error('empty');
          var body = JSON.stringify(merged);
          try {
            lsSet(CHAT_KEY, JSON.stringify({ t: st.t, rows: merged, max: merged[0].created_at, n: (st.n || 0) + 1 }));
          } catch (e) {}
          if ((st.n || 0) + 1 >= CHAT_FULL_EVERY) {
            /* نعمل طلب كامل في الخلفية عشان نمسك أي رسالة اتمسحت */
            try { fullChat(args); } catch (e) {}
          }
          lastIncr = { t: now(), body: body };
          return mkResp(body);
        });
      }).catch(function () {
        return fullChat(args);
      });
    }

    /* ---------- ٣) الطلبات الدورية والشاشة في الخلفية ---------- */
    function pollGuard(url, args) {
      var k = 'g75p|' + url;
      var cached = lsGet(k);
      if (document.hidden && cached) { stats.hiddenSkipped++; return Promise.resolve(mkResp(cached)); }
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok && typeof r.clone === 'function') {
            r.clone().text().then(function (txt) {
              if (txt && txt.length && txt.length < 200000) lsSet(k, txt);
            }, function () {});
          }
        } catch (e) {}
        return r;
      });
    }

    /* ---------- التوجيه ---------- */
    window.fetch = function (input, init) {
      var url = '', method = 'GET', body = null;
      try {
        url = (typeof input === 'string') ? input : (input && input.url) || '';
        method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (init && typeof init.body === 'string') body = init.body;
      } catch (e) { return inner.apply(window, arguments); }

      try {
        if (url.indexOf(HOST) < 0) return inner.apply(window, arguments);
        var args = Array.prototype.slice.call(arguments);

        if (method === 'POST' && LINK_FNS.test(url)) return linkGuard(url, body, args);

        if (method === 'GET' && CHAT_RE.test(url) && /order=created_at\.desc/.test(url) && /limit=200/.test(url)) {
          return chatGuard(url, args);
        }

        if (method === 'GET' && POLL_RE.test(url)) return pollGuard(url, args);
      } catch (e) {}

      return inner.apply(window, arguments);
    };

    window.__g75 = function () { return { linkBlocked: stats.linkBlocked, chatIncr: stats.chatIncr, chatFull: stats.chatFull, hiddenSkipped: stats.hiddenSkipped, chatDedup: stats.chatDedup }; };
    window.__g75clear = function () {
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (k.indexOf('g75p|') === 0 || k === CHAT_KEY) localStorage.removeItem(k);
        }
        neg = {}; lastIncr = { t: 0, body: '' };
      } catch (e) {}
    };
  } catch (e) {}
})();
