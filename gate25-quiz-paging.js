/* gate25-quiz-paging.js — يكمّل قراءة الأسئلة لما السيرفر يقطعها عند 1000 صف.
   المشكلة: السيرفر بيرجّع 1000 صف كحد أقصى لأي قراءة عادية. لو دالة content_quiz_v1
   (اللي بترجّع كل الأسئلة مرة واحدة) فشلت أو اتأخرت، الكود بيرجع للقراءة العادية
   فياخد أول 1000 سؤال بس، ووحدات كاملة تطلع ناقصة (مثال: 31 أو 34 سؤال بدل 50).
   الحل: الملف ده بيلفّ قراءة quiz_questions، ولو أول قراءة رجّعت 1000 صف بالظبط
   بيكمّل باقي الصفحات (1000 كل صفحة) ويجمّعهم. مفيش أي كتابة، ومفيش طلب زيادة
   في الحالة العادية (لما الدالة شغالة وبترجّع كل الأسئلة، بيرجع على طول).
   ملف جديد مستقل، مفيش أي تعديل على أي ملف موجود.
   الرجوع: امسح سطر <script src="gate25-quiz-paging.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate25) return;
    if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return;
    window.__gate25 = 1;

    var PAGE = 1000;      /* حجم صفحة السيرفر */
    var MAXP = 20;        /* سقف أمان: 20 صفحة = 20000 سؤال */
    var TABLE = 'quiz_questions';
    var orig = sb.from.bind(sb);

    function build(ops) {
      var b = orig(TABLE), q = null;
      ops.forEach(function (o) {
        if (o[0] === 'select') { q = b.select.apply(b, o[1]); return; }
        if (!q) return;
        if (o[0] === 'eq') q = q.eq(o[1], o[2]);
        else if (o[0] === 'in') q = q.in(o[1], o[2]);
        else if (o[0] === 'is') q = q.is(o[1], o[2]);
        else if (o[0] === 'order') q = q.order(o[1], o[2]);
        else if (o[0] === 'range') q = q.range(o[1], o[2]);
        else if (o[0] === 'limit') {
          /* أي limit كبير (1000 وأكثر) معناه «كل الأسئلة» — منسيبهوش يقصّ */
          if (typeof o[1] === 'number' && o[1] >= PAGE) return;
          q = q.limit(o[1]);
        }
      });
      return q || b;
    }

    function keyOf(r, i) {
      if (r && r.id != null) return 'i' + r.id;
      try { return 'j' + JSON.stringify(r); } catch (e) { return 'x' + i; }
    }

    sb.from = function (table) {
      if (String(table) !== TABLE) return orig(table);

      var ops = [], head = false, single = false;
      var api = {
        select: function () {
          var a = [].slice.call(arguments), o = a[1] || {};
          if (o && (o.head || o.count)) head = true;
          ops.push(['select', a]);
          return api;
        },
        eq: function (c, v) { ops.push(['eq', c, v]); return api; },
        in: function (c, v) { ops.push(['in', c, v]); return api; },
        is: function (c, v) { ops.push(['is', c, v]); return api; },
        order: function (c, o) { ops.push(['order', c, o]); return api; },
        limit: function (n) { ops.push(['limit', n]); return api; },
        range: function (a, b) { ops.push(['range', a, b]); return api; },
        single: function () { single = true; return api; },
        maybeSingle: function () { single = true; return api; },
        then: function (res, rej) { return run().then(res, rej); },
        catch: function (f) { return run().catch(f); }
      };
      ['insert', 'update', 'upsert', 'delete'].forEach(function (m) {
        api[m] = function () { var b = orig(table); return b[m].apply(b, arguments); };
      });

      function run() {
        if (head || single) return Promise.resolve(build(ops));
        return Promise.resolve(build(ops)).then(function (first) {
          if (!first || first.error || !Array.isArray(first.data)) return first;
          if (first.data.length !== PAGE) return first;    /* مش 1000 بالظبط: مفيش قطع، خلاص */

          var seen = {}, out = [];
          first.data.forEach(function (r, i) { var k = keyOf(r, i); if (!seen[k]) { seen[k] = 1; out.push(r); } });

          var from = first.data.length, pages = 0;
          var base = ops.filter(function (o) { return o[0] !== 'limit' && o[0] !== 'range'; });

          function more() {
            if (pages++ >= MAXP) return { data: out, error: null };
            var pageOps = base.concat([['range', from, from + PAGE - 1]]);
            return Promise.resolve(build(pageOps)).then(function (r) {
              if (!r || r.error || !Array.isArray(r.data) || !r.data.length) return { data: out, error: null };
              var added = 0;
              r.data.forEach(function (x, i) {
                var k = keyOf(x, from + i);
                if (!seen[k]) { seen[k] = 1; out.push(x); added++; }
              });
              from += r.data.length;
              if (r.data.length < PAGE || !added) return { data: out, error: null };
              return more();
            }, function () { return { data: out, error: null }; });
          }
          return more();
        });
      }
      return api;
    };
  } catch (e) {}
})();
