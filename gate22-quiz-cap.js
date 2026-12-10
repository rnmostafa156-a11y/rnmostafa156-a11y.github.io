/* gate22-quiz-cap.js — يشيل سقف الـ1000 سؤال اللي العميل بيقصّ بيه الأسئلة.
   المشكلة: app2.js بيطلب أقدم 1000 سؤال منشور (order created_at asc + limit 1000)،
   فلما عدد الأسئلة المنشورة يعدّي 1000، الأسئلة الأحدث بتتقص وبتختفي من الوحدات.
   الحل: أي limit كبير (1000 وأكثر) على quiz_questions يتجاهَل فيرجع كل الأسئلة،
   وأي limit صغير (زي 15 في شاشة الأدمن) بيفضل شغال زي ما هو.
   مفيش طلب زيادة ولا كتابة: نفس استدعاء السيرفر بالظبط (بيرجّع كل الأسئلة أصلاً)،
   اللي بيتغيّر بس إن العميل مبقاش بيقصّ اللي وصله.
   الرجوع: امسح سطر <script src="gate22-quiz-cap.js?v=1"></script> من index.html. */
(function () {
  try {
    if (window.__gate22cap) return;
    if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return;
    window.__gate22cap = 1;
    var orig = sb.from.bind(sb);
    sb.from = function (table) {
      var c = orig(table);
      if (String(table) !== 'quiz_questions' || !c || typeof c !== 'object') return c;
      var proxy = null;
      proxy = new Proxy(c, {
        get: function (o, p) {
          if (p === 'limit') return function (n) {
            if (typeof n === 'number' && n < 1000) { try { o.limit(n); } catch (e) {} }
            return proxy;
          };
          var v = o[p];
          if (typeof v !== 'function') return v;
          return function () { var r = v.apply(o, arguments); return r === o ? proxy : r; };
        }
      });
      return proxy;
    };
  } catch (e) {}
})();
