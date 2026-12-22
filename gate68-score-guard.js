/* gate68-score-guard.js — درجة الطالب مبتنزلش:
   أي كتابة بتحوّل سؤال محلول صح (correct أو first_correct = true) إلى غلط بتتوقف.
   الجديد يتكتب عادي، والحل الغلط على سؤال لسه متجاوبش يتسجل عادي.
   ليه: «حماية الدرجة» اللي في quiz-best.js مش شغالة أصلاً، لأن gate3 (في ttt-bundle-c)
   بيلف sb.from بعدها وبيمسك كل كتابة quiz_answers بنفسه، فالحماية بتتخطى.
   ده ملف جديد بيتحمّل بعد كل الحزم، فبيلف sb.from من برّه ويشوف كل كتابة الأول.
   ملف جديد مستقل، مش بيعدّل أي ملف قديم. أي فشل أو شك = الكتابة بتعدّي زي ما هي.
   الرجوع: امسح سطر <script src="gate68-score-guard.js?v=1"></script> من index.html.
*/
(function () {
  'use strict';
  try {
    if (window.__gate68) return;
    if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return;
    window.__gate68 = 1;

    var orig = sb.from.bind(sb);

    function myNick() {
      try { if (typeof nick !== 'undefined' && nick) return nick; } catch (e) {}
      try { return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; }
    }

    /* نرجّع العلامة المحلية زي ما كانت، عشان الشاشة تفضل بتقول عليه صح */
    function keepLocal(qid) {
      try { if (typeof quizMine !== 'undefined' && quizMine) quizMine[qid] = true; } catch (e) {}
      try {
        var ex = document.getElementById('quizExp');
        if (ex && ex.textContent && ex.textContent.indexOf('محسوب ليك صح من قبل') < 0) {
          ex.textContent = ex.textContent + ' — السؤال ده محسوب ليك صح من قبل، فدرجتك محفوظة.';
        }
      } catch (e) {}
    }

    function guardWrite(rows, forward) {
      try {
        if (Array.isArray(rows) && rows.length > 1) return forward(rows);   /* كتابة جماعية: ما نتدخّلش */
        var r = Array.isArray(rows) ? rows[0] : rows;
        if (!r || r.qid === undefined || r.qid === null) return forward(rows);
        if (r.correct !== false) return forward(rows);                      /* مش إجابة غلط: تعدّي */
        var n = r.nickname || myNick();
        if (!n) return forward(rows);
        var check;
        try {
          check = orig('quiz_answers').select('qid,correct,first_correct').eq('nickname', n).eq('qid', r.qid).limit(1);
        } catch (e) { return forward(rows); }
        return Promise.resolve(check).then(function (res) {
          var d = (res && res.data) || [], ex = null, i;
          for (i = 0; i < d.length; i++) { if (d[i] && d[i].qid === r.qid) { ex = d[i]; break; } }
          if (ex && (ex.correct === true || ex.first_correct === true)) {
            keepLocal(r.qid);
            return { data: null, error: null, kept: true };
          }
          return forward(rows);
        }, function () { return forward(rows); });
      } catch (e) {
        return forward(rows);
      }
    }

    sb.from = function (table) {
      var b = orig(table);
      if (table !== 'quiz_answers' || !b) return b;
      var api;
      try {
        api = new Proxy(b, {
          get: function (t, prop) {
            if (prop === 'upsert') return function (rows, opts) {
              return guardWrite(rows, function (x) { return t.upsert(x, opts); });
            };
            if (prop === 'insert') return function (rows, opts) {
              return guardWrite(rows, function (x) { return t.insert(x, opts); });
            };
            var v = t[prop];
            return (typeof v === 'function') ? v.bind(t) : v;
          }
        });
      } catch (e) {
        api = {
          select: function () { return b.select.apply(b, arguments); },
          upsert: function (rows, opts) { return guardWrite(rows, function (x) { return b.upsert(x, opts); }); },
          insert: function (rows, opts) { return guardWrite(rows, function (x) { return b.insert(x, opts); }); },
          update: function () { return b.update.apply(b, arguments); },
          'delete': function () { return b['delete'].apply(b, arguments); }
        };
      }
      return api;
    };
  } catch (e) { /* أي خطأ: نسيب التطبيق زي ما هو */ }
})();
