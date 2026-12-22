/* gate66-privacy.js v3 — قفل جدول إجابات الطلبة (quiz_answers) عن المفتاح العام،
   والتطبيق يقرا اللي محتاجه من دوال محمية بدل ما ينزّل الجدول كله.

   ليه: الجدول فيه ٢٦ ألف صف (اسم الطالب + رقم السؤال + صح/غلط) وكان مقروء
   لأي حد معاه المفتاح العام. الملف ده مش بيغيّر أي شكل أو أي سلوك ظاهر:
   كل شاشة بتطلب نفس الحاجة، وبنجيبها من الدالة المحمية بنفس شكل الرد القديم.

   إزاي: بنلفّ window.fetch. أي قراءة (GET/HEAD) على /rest/v1/quiz_answers
   بتتحوّل لدالة من الداتابيز:
     • قراءة إجابات طالب واحد  (nickname=eq.X)      → qa_mine_v1(p_nick)
     • قراءة كل الإجابات (لوحة الشرف/الترتيب/تقدّمي) → qa_board_v1() (تجميع لكل اسم)
     • قراءة إجابات لأسئلة معينة (لوحة الأدمن)       → qa_by_qid_v1(p_qids) (تجميع لكل سؤال)
   وبنرجّع نفس شكل الصفوف القديمة بالظبط، فأي كود قديم بيكمل زي ما هو.

   أمان الرجوع: لو الدالة مش موجودة (لسه الـSQL ما اتشغّلش) أو رجعت خطأ،
   بنكمّل الطلب الأصلي زي ما هو. يعني تحميل الملف لوحده مش بيغيّر أي حاجة،
   والقفل الفعلي بيحصل بس لما الـSQL بتاع سحب الصلاحية يتشغّل.

   الرجوع: امسح سطر <script src="gate66-privacy.js?v=1"></script> من index.html. مفيش أي أثر تاني. */
(function () {
  'use strict';
  try {
    if (window.__gate66) return;
    window.__gate66 = 1;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var TABLE = 'quiz_answers';
    var R_BOARD = 'qa_board_v1';
    var R_MINE = 'qa_mine_v1';
    var R_QID = 'qa_by_qid_v1';

    var inner = window.fetch;
    if (typeof inner !== 'function') return;

    /* ---------- قراءة الطلب ---------- */
    function parse(input, init) {
      var url = '', method = 'GET', body = null;
      try {
        if (typeof input === 'string') url = input;
        else if (input && typeof input.url === 'string') url = input.url;
        else if (input && typeof input.href === 'string') url = input.href;
        else url = String(input);
      } catch (e) { return null; }
      try { method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase(); } catch (e) { method = 'GET'; }
      try { if (init && typeof init.body === 'string') body = init.body; } catch (e) {}
      return { url: url, method: method, body: body };
    }

    function tableRead(req) {
      if (!req || (req.method !== 'GET' && req.method !== 'HEAD')) return null;
      var u;
      try { u = new URL(req.url); } catch (e) { return null; }
      if (u.host !== HOST) return null;
      var p = u.pathname.replace(/^\/rest\/v1\//, '');
      if (p !== TABLE) return null;
      return u;
    }

    function eqValue(sp, key) {
      var v = sp.get(key);
      if (!v || v.indexOf('eq.') !== 0) return null;
      return v.slice(3);
    }
    function inValues(sp, key) {
      var v = sp.get(key);
      if (!v || v.indexOf('in.(') !== 0) return null;
      var s = v.slice(4);
      var close = s.lastIndexOf(')');
      if (close > -1) s = s.slice(0, close);
      if (!s) return [];
      return s.split(',').map(function (x) {
        x = x.trim();
        if (x.length > 1 && x.charAt(0) === '"' && x.charAt(x.length - 1) === '"') x = x.slice(1, -1);
        return x;
      });
    }

    /* ---------- رد بنفس شكل PostgREST ---------- */
    function mkResp(obj, count) {
      var txt = JSON.stringify(obj);
      var headers = new Headers();
      headers.set('content-type', 'application/json; charset=utf-8');
      if (typeof count === 'number') headers.set('content-range', '0-0/' + count);
      try {
        return new Response(txt, { status: 200, statusText: 'OK', headers: headers });
      } catch (e) {
        return {
          ok: true, status: 200, statusText: 'OK',
          headers: { get: function (k) { return headers.get(k); } },
          url: '',
          json: function () { return Promise.resolve(obj); },
          text: function () { return Promise.resolve(txt); },
          clone: function () { return mkResp(obj, count); }
        };
      }
    }

    /* هيدرز الطلب الأصلي (فيهم apikey و Authorization) لازم تروح مع نداء الدالة،
       وإلا PostgREST بيرفض الطلب بـ401. */
    function headersOf(input, init) {
      var h = {};
      function add(src) {
        if (!src) return;
        try {
          if (typeof src.forEach === 'function' && typeof src.append === 'function') {
            src.forEach(function (v, k) { h[String(k).toLowerCase()] = v; });
            return;
          }
          for (var k in src) {
            if (Object.prototype.hasOwnProperty.call(src, k)) h[String(k).toLowerCase()] = src[k];
          }
        } catch (e) {}
      }
      try { if (input && input.headers) add(input.headers); } catch (e) {}
      try { if (init && init.headers) add(init.headers); } catch (e) {}
      return h;
    }

    function callRpc(name, args, baseHeaders) {
      var url = 'https://' + HOST + '/rest/v1/rpc/' + name;
      var hdr = {};
      for (var hk in baseHeaders) if (Object.prototype.hasOwnProperty.call(baseHeaders, hk)) hdr[hk] = baseHeaders[hk];
      hdr['Content-Type'] = 'application/json';
      var p;
      try {
        p = inner.call(window, url, {
          method: 'POST',
          headers: hdr,
          body: JSON.stringify(args || {})
        });
      } catch (e) { return Promise.reject(e); }
      return Promise.resolve(p).then(function (r) {
        if (!r || !r.ok) throw new Error('rpc ' + name + ' failed');
        return r.json();
      });
    }

    /* ---------- تحويل التجميع لصفوف بشكل الجدول القديم ----------
       القديم: صف لكل إجابة {nickname, correct} أو {qid, correct}.
       الجديد: {nickname, ok, n} — بنفرد ok صفوف صح و(n-ok) صفوف غلط. */
    function expand(agg, key, limit) {
      var out = [];
      var rows = agg || [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i] || {};
        var ok = Number(r.ok) || 0;
        var n = Number(r.n) || 0;
        if (n < ok) n = ok;
        var v = r[key];
        var j;
        for (j = 0; j < ok; j++) out.push(make(v, key, true));
        for (j = 0; j < n - ok; j++) out.push(make(v, key, false));
      }
      if (limit && out.length > limit) out = out.slice(0, limit);
      return out;
    }
    /* نفس الشكل القديم بس موزّع على الأسماء بالعدل:
       القراءة القديمة من الجدول كانت بترجع ١٠٠٠ صف موزّعين على الطلبة،
       فلو فردنا التجميع بالترتيب هنجيب الصفوف من أول اسم واحد بس. */
    function expandSpread(agg, limit) {
      var lists = [], i, j, r, L, ok, n;
      for (i = 0; i < (agg || []).length; i++) {
        r = agg[i] || {};
        ok = Number(r.ok) || 0;
        n = Number(r.n) || 0;
        if (n < ok) n = ok;
        L = [];
        for (j = 0; j < ok; j++) L.push(make(r.nickname, 'nickname', true));
        for (j = 0; j < n - ok; j++) L.push(make(r.nickname, 'nickname', false));
        lists.push(L);
      }
      var out = [], idx = 0, added = true;
      while (added && (!limit || out.length < limit)) {
        added = false;
        for (i = 0; i < lists.length; i++) {
          if (idx < lists[i].length) {
            out.push(lists[i][idx]);
            added = true;
            if (limit && out.length >= limit) break;
          }
        }
        idx++;
      }
      return out;
    }

    function make(v, key, correct) {
      var o = {};
      o[key] = v;
      o.correct = correct;
      return o;
    }

    /* إجابات الطالب: النسخة ٢ من الدالة بترجّع صف واحد فيه خريطة {qid: صح/غلط}،
       والنسخة ١ كانت بترجّع صفوف. بنقبل الشكلين ونحوّلهم لنفس شكل الصفوف القديم. */
    function mineRows(payload, nick) {
      if (!payload) return [];
      var map = null;
      if (Array.isArray(payload)) {
        if (!payload.length) return [];
        var first = payload[0];
        if (first && typeof first === 'object' && !('qid' in first) && !('correct' in first)) map = first;
        else return payload;                       /* شكل النسخة ١: صفوف */
      } else if (typeof payload === 'object') {
        map = payload;                             /* شكل النسخة ٢: خريطة */
      }
      if (!map) return [];
      var out = [];
      for (var k in map) {
        if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
        var v = map[k] === true;
        out.push({ nickname: nick, qid: k, correct: v, first_correct: v });
      }
      return out;
    }

    /* ---------- الطلب ---------- */
    window.fetch = function (input, init) {
      var req = parse(input, init);
      var u = tableRead(req);
      if (!u) return inner.apply(window, arguments);

      var fallback = function () { return inner.call(window, input, init); };
      var H = headersOf(input, init);
      var sp = u.searchParams;
      var nick = eqValue(sp, 'nickname');
      var qids = inValues(sp, 'qid');
      var lim = Number(sp.get('limit')) || 0;
      var head = req.method === 'HEAD';

      /* (١) إجابات طالب واحد */
      if (nick !== null) {
        return callRpc(R_MINE, { p_nick: nick }, H).then(function (payload) {
          var out = mineRows(payload, nick);
          if (!out.length) {
            /* ممكن يكون اسم جديد فعلاً: نفس الرد الفاضي زي الجدول */
            return mkResp([], head ? 0 : undefined);
          }
          if (qids && qids.length) {
            var want = {};
            for (var i = 0; i < qids.length; i++) want[qids[i]] = 1;
            out = out.filter(function (r) { return want[r.qid]; });
          }
          if (lim && out.length > lim) out = out.slice(0, lim);
          if (head) return mkResp([], out.length);
          return mkResp(out);
        }, fallback);
      }

      /* (٢) تجميع لكل سؤال (لوحة الأدمن) */
      if (qids && qids.length) {
        return callRpc(R_QID, { p_qids: qids }, H).then(function (agg) {
          var out = expand(agg, 'qid', lim);
          if (head) return mkResp([], out.length);
          return mkResp(out);
        }, fallback);
      }

      /* (٣) تجميع لكل اسم (لوحة الشرف / ترتيب الأسئلة / تقدّمي) */
      return callRpc(R_BOARD, {}, H).then(function (agg) {
        if (!agg || !agg.length) return mkResp([], head ? 0 : undefined);
        if (head) {
          var total = 0;
          for (var i = 0; i < agg.length; i++) total += Number(agg[i].n) || 0;
          return mkResp([], total);
        }
        /* نفس سقف السيرفر القديم (١٠٠٠ صف) — عشان حجم البيانات والسلوك ما يتغيروش */
        return mkResp(expandSpread(agg, Math.min(lim || 1000, 1000)));
      }, fallback);
    };
  } catch (e) {}
})();
