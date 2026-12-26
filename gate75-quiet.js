/* gate75-quiet.js — تقليل استهلاك الباندويث من غير أي لمس للداتابيز ولا للمحتوى.
   ليه (قياس ٢٤ ديسمبر ٢٠٢٦): كل الاستهلاك من PostgREST. الترتيب: بنك الأسئلة، إجابات الطالب،
   الطلبات الدورية، الشات، ودالة لينكات الملازم اللي كانت بتتبعت كل ١.٥ ثانية وترجع فاضي.
   إيه:
   ١) دالة اللينكات (lecture-link / free-file-link): الرد الفاضي بيتكاش ٦٠ ثانية، ومفيش نداء
      والشاشة في الخلفية.
   ٢) الشات: بنجيب الرسائل الجديدة بس (created_at أحدث من آخر رسالة) وندمجها مع آخر ٢٠٠،
      فالتطبيق بيشوف نفس آخر ٢٠٠ رسالة بالظبط. طلب كامل كل ١٠ طلبات، وأي رد مش متوقع = كامل.
      ونفس الطلب في أقل من ٦ ثواني = نفس الرد.
   ٣) إجابات الطالب (qa_mine_v1): كاش ٥ دقايق، ويتفضّى فورًا مع أي إجابة أو تسليم جديد.
   ٤) الإيموجي (chat_reactions): كاش ٦٠ ثانية.
   ٥) الطلبات الدورية: لوحة الشرف/الترتيب/الإعلانات/الأعضاء/المعسكرات كل ٥ دقايق، وبتقف خالص
      لما الشاشة في الخلفية. شاشة المعسكر المفتوحة بتفضل كل دقيقة زي ما هي.
   ٦) فهرس الأسئلة (content_quiz_v1 بالفهرس الخفيف): كاش ٢٤ ساعة، وبيتبطل لو كتالوج المجاني اتغير.
   ٧) التفعيل/الدخول (lock_activate / acct_*) بيفضّي كاش الرد الفاضي بتاع دالة اللينكات،
      فالمشترك اللي لسه اتفعّل ملفاته بتفتح على طول من غير استنى دقيقة.
   أي خطأ في أي حتة = الطلب بيمشي زي ما هو، والتطبيق بيسلك بالظبط زي قبل الملف.
   الرجوع: امسح سطر <script src="gate75-quiet.js"></script> من index.html.
   قياس: window.__g75() بيرجّع عدادات كل بند. */
(function () {
  'use strict';
  try {
    if (window.__g75) return;
    window.__g75 = 1;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var inner = window.fetch;
    if (typeof inner !== 'function') return;

    var LINK_FNS = /\/functions\/v1\/(lecture-link|free-file-link)(\?|$)/;
    var CHAT_RE = /\/rest\/v1\/chat_messages\?/;
    var POLL_RE = /\/rest\/v1\/(camps|honor_board|quiz_board|announcements|app_board|members)(\?|$)/;
    var RPC_RE = /\/rest\/v1\/rpc\/([a-z0-9_]+)/i;

    var LINK_COOL = 60 * 1000;
    var CHAT_STALE = 10 * 60 * 1000;
    var CHAT_FULL_EVERY = 10;
    var CHAT_MAX = 200;
    var DEDUP = 6 * 1000;
    var MINE_TTL = 5 * 60 * 1000;       /* إجابات الطالب */
    var REACT_TTL = 60 * 1000;          /* الإيموجي */
    var QUIZ_INDEX_TTL = 30 * 60 * 1000;   /* فهرس الأسئلة: ٣٠ دقيقة + بيتجدد مع quiz_stamp */
    var MIN = 60 * 1000;

    var POLL_TTL = {
      honor_board: 5 * MIN,
      quiz_board: 5 * MIN,
      announcements: 5 * MIN,
      app_board: 5 * MIN,
      members: 5 * MIN,
      camps: 5 * MIN
    };

    var CHAT_KEY = 'g75chat';
    var stats = { linkBlocked: 0, chatIncr: 0, chatFull: 0, hiddenSkipped: 0, chatDedup: 0,
                  mineHits: 0, reactHits: 0, pollHits: 0, indexHits: 0, flushes: 0 };
    var lastIncr = { t: 0, body: '' };
    var neg = {};
    var mine = {};        /* body -> {t, body} */
    var react = {};       /* url  -> {t, body} */
    var index = { t: 0, body: '', ver: '' };

    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
    function now() { return Date.now(); }
    function hash(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return String(h); }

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

    function bodyOf(r) {
      try {
        if (r && typeof r.clone === 'function') {
          var c = r.clone();
          if (c && typeof c.text === 'function') return c.text();
        }
      } catch (e) {}
      return null;
    }

    /* ---------- ١) دالة اللينكات ---------- */
    function linkGuard(url, body, args) {
      if (document.hidden) { stats.linkBlocked++; return Promise.resolve(mkResp('{"urls":{}}')); }
      var k = url + '|' + (body || '');
      var t = neg[k];
      if (t && now() - t < LINK_COOL) { stats.linkBlocked++; return Promise.resolve(mkResp('{"urls":{}}')); }
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok) {
            var p = bodyOf(r);
            if (p && p.then) p.then(function (txt) {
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
          if (r && r.ok) {
            var p = bodyOf(r);
            if (p && p.then) p.then(function (txt) {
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
      if (lastIncr.body && now() - lastIncr.t < DEDUP) { stats.chatDedup++; return Promise.resolve(mkResp(lastIncr.body)); }
      var incrUrl = url + '&created_at=gt.' + encodeURIComponent(st.max);
      var incrArgs = args.slice(0);
      incrArgs[0] = incrUrl;
      stats.chatIncr++;
      return Promise.resolve(inner.apply(window, incrArgs)).then(function (r) {
        if (!r || !r.ok) throw new Error('bad');
        return r.clone().text().then(function (txt) {
          var rows = JSON.parse(txt);
          if (Object.prototype.toString.call(rows) !== '[object Array]') throw new Error('shape');
          if (rows.length >= CHAT_MAX) { saveStore(rows.slice(0, CHAT_MAX)); return mkResp(txt); }
          var merged = mergeRows(rows, st.rows);
          if (!merged.length) throw new Error('empty');
          var body = JSON.stringify(merged);
          try { lsSet(CHAT_KEY, JSON.stringify({ t: st.t, rows: merged, max: merged[0].created_at, n: (st.n || 0) + 1 })); } catch (e) {}
          if ((st.n || 0) + 1 >= CHAT_FULL_EVERY) { try { fullChat(args); } catch (e) {} }
          lastIncr = { t: now(), body: body };
          return mkResp(body);
        });
      }).catch(function () { return fullChat(args); });
    }

    /* ---------- ٥) الطلبات الدورية ---------- */
    function pollName(url) {
      var m = /\/rest\/v1\/([a-z_]+)(\?|$)/i.exec(url);
      return m ? m[1] : '';
    }
    function campScreenOpen() {
      try {
        var el = document.getElementById('campScreen');
        if (!el) return false;
        return el.className.indexOf('hidden') < 0;
      } catch (e) { return false; }
    }
    function pollGuard(url, args) {
      var name = pollName(url);
      var ttl = POLL_TTL[name] || 0;
      var k = 'g75p|' + url;
      var rec = null;
      try { rec = JSON.parse(lsGet(k) || 'null'); } catch (e) { rec = null; }
      var fresh = rec && rec.b && (now() - rec.t < ttl);
      if (name === 'camps' && campScreenOpen()) fresh = false;   /* شاشة المعسكر المفتوحة تفضل طازة */
      if (document.hidden && rec && rec.b) { stats.hiddenSkipped++; return Promise.resolve(mkResp(rec.b)); }
      if (fresh) { stats.pollHits++; return Promise.resolve(mkResp(rec.b)); }
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok) {
            var p = bodyOf(r);
            if (p && p.then) p.then(function (txt) {
              if (txt && txt.length && txt.length < 200000) lsSet(k, JSON.stringify({ t: now(), b: txt }));
            }, function () {});
          }
        } catch (e) {}
        return r;
      });
    }

    /* ---------- ٣) إجابات الطالب ---------- */
    function flushMine() { mine = {}; stats.flushes++; }
    function mineGuard(url, body, args) {
      var k = body || '';
      var rec = mine[k];
      if (rec && now() - rec.t < MINE_TTL) { stats.mineHits++; return Promise.resolve(mkResp(rec.b)); }
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok) {
            var p = bodyOf(r);
            if (p && p.then) p.then(function (txt) {
              if (txt && txt.length > 1 && txt.length < 400000) mine[k] = { t: now(), b: txt };
            }, function () {});
          }
        } catch (e) {}
        return r;
      });
    }

    /* ---------- ٤) الإيموجي ---------- */
    function reactGuard(url, args) {
      var rec = react[url];
      if (rec && now() - rec.t < REACT_TTL) { stats.reactHits++; return Promise.resolve(mkResp(rec.b)); }
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok) {
            var p = bodyOf(r);
            if (p && p.then) p.then(function (txt) {
              if (txt && txt.length > 1 && txt.length < 200000) react[url] = { t: now(), b: txt };
            }, function () {});
          }
        } catch (e) {}
        return r;
      });
    }

    /* ---------- ٦) فهرس الأسئلة ---------- */
    function stampNow() { try { return lsGet('g90|stamp') || ''; } catch (e) { return ''; } }
    function indexGuard(url, body, args) {
      var rec = index;
      var curVer = lsGet('g75ver') || '';
      var curStamp = stampNow();
      if (rec.body && rec.t && (now() - rec.t < QUIZ_INDEX_TTL) && (!curVer || !rec.ver || rec.ver === curVer) && (!curStamp || !rec.stamp || rec.stamp === curStamp)) {
        stats.indexHits++;
        return Promise.resolve(mkResp(rec.body));
      }
      return Promise.resolve(inner.apply(window, args)).then(function (r) {
        try {
          if (r && r.ok) {
            var p = bodyOf(r);
            if (p && p.then) p.then(function (txt) {
              /* الفهرس الكامل الخفيف بس هو اللي بيتخزّن — أي طلب بمادة ميعمّرش المفتاح العام */
              var hasSubject = body && /"p_subject"\s*:\s*(?!null)/.test(body);
              if (txt && txt.length > 2 && txt.indexOf('"locked":true') < 0 && !hasSubject) {
                index = { t: now(), body: txt, ver: curVer, stamp: curStamp };
                lsSet('g75idx', JSON.stringify(index));
              }
            }, function () {});
          }
        } catch (e) {}
        return r;
      });
    }
    try {
      var saved = JSON.parse(lsGet('g75idx') || 'null');
      if (saved && saved.body && saved.t) index = saved;
    } catch (e) {}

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

        /* أي كتابة على الإجابات أو تفعيل/دخول = تفضية كاش إجابات الطالب */
        if (method !== 'GET' && (url.indexOf('/rest/v1/quiz_answers') >= 0 || url.indexOf('answer_submit') >= 0 ||
            url.indexOf('tanafus_submit') >= 0 || url.indexOf('lock_activate') >= 0 || url.indexOf('acct_') >= 0)) {
          flushMine();
          neg = {};   /* كاش الرد الفاضي من دالة اللينكات يتفضّى مع التفعيل/الدخول: المشترك الجديد يفتح ملفاته على طول */
          return inner.apply(window, arguments);
        }

        if (method === 'GET' && CHAT_RE.test(url) && /order=created_at\.desc/.test(url) && /limit=200/.test(url)) {
          return chatGuard(url, args);
        }

        if (method === 'GET' && url.indexOf('/rest/v1/chat_reactions') >= 0) return reactGuard(url, args);

        if (method === 'GET' && POLL_RE.test(url)) return pollGuard(url, args);

        if (method === 'POST') {
          var m = RPC_RE.exec(url);
          var name = m ? m[1] : '';
          if (name === 'qa_mine_v1') return mineGuard(url, body, args);
          if (name === 'content_quiz_v1') {
            /* الفهرس الخفيف بس؛ تحميل مادة كاملة بيمشي عادي */
            if (body && /"p_light"\s*:\s*true/.test(body)) return indexGuard(url, body, args);
            return inner.apply(window, arguments);
          }
          if (name === 'free_catalog_v1') {
            return Promise.resolve(inner.apply(window, args)).then(function (r) {
              try {
                if (r && r.ok) {
                  var p = bodyOf(r);
                  if (p && p.then) p.then(function (txt) {
                    if (txt && txt.length > 2) {
                      var v = hash(txt);
                      var old = lsGet('g75ver') || '';
                      lsSet('g75ver', v);
                      if (old && old !== v) { index = { t: 0, body: '', ver: '' }; lsSet('g75idx', JSON.stringify(index)); }
                    }
                  }, function () {});
                }
              } catch (e) {}
              return r;
            });
          }
        }
      } catch (e) {}

      return inner.apply(window, arguments);
    };

    window.__g75 = function () {
      return { linkBlocked: stats.linkBlocked, chatIncr: stats.chatIncr, chatFull: stats.chatFull,
               hiddenSkipped: stats.hiddenSkipped, chatDedup: stats.chatDedup, mineHits: stats.mineHits,
               reactHits: stats.reactHits, pollHits: stats.pollHits, indexHits: stats.indexHits, flushes: stats.flushes };
    };
    window.__g75clearIndex = function () {
      try { index = { t: 0, body: '', ver: '', stamp: '' }; lsSet('g75idx', JSON.stringify(index)); return 1; } catch (e) { return 0; }
    };
    window.__g75clear = function () {
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (k.indexOf('g75') === 0) localStorage.removeItem(k);
        }
        neg = {}; mine = {}; react = {}; index = { t: 0, body: '', ver: '' };
        lastIncr = { t: 0, body: '' };
      } catch (e) {}
    };
  } catch (e) {}
})();
