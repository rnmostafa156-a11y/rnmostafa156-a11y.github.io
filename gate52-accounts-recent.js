/* gate52-accounts-recent.js — تبويب «الحسابات»: اللي دخل أحدث يظهر فوق.
   ليه: القايمة كانت طالعة بترتيب قاعدة البيانات (مش الأحدث)، فالأدمن بيدوّر على اللي دخل دلوقتي.
   إيه: بنلفّ نداء admin_acct_list ونرتّب الرد بالأحدث ظهورًا (آخر نشاط seen) قبل ما الشاشة ترسمه.
   مفيش أي تغيير في الداتا نفسها ولا في أي ملف قديم، والترتيب بيتطبق على العرض بس.
   الرجوع: امسح سطر <script src="gate52-accounts-recent.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__gate52) return;
  window.__gate52 = 1;

  function ms(v) {
    if (!v) return 0;
    var t = Date.parse(v);
    return isNaN(t) ? 0 : t;
  }

  function sortRows(data) {
    if (!Array.isArray(data)) return data;
    try {
      data.sort(function (a, b) { return ms(b && b.seen) - ms(a && a.seen); });
    } catch (e) {}
    return data;
  }

  function wrap(c) {
    if (!c || typeof c.rpc !== 'function' || c.__gate52) return !!(c && c.__gate52);
    var orig = c.rpc.bind(c);
    c.rpc = function (name, args) {
      var out = orig(name, args);
      if (name !== 'admin_acct_list') return out;
      try {
        if (out && typeof out.then === 'function') {
          return out.then(function (r) {
            if (r && r.data) sortRows(r.data);
            return r;
          });
        }
      } catch (e) {}
      return out;
    };
    c.__gate52 = 1;
    return true;
  }

  function client() {
    try { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; } catch (e) {}
    try { if (window.sb && window.sb.rpc) return window.sb; } catch (e) {}
    return null;
  }

  var tries = 0;
  var iv = setInterval(function () {
    try { if (wrap(client())) { clearInterval(iv); return; } } catch (e) {}
    if (++tries > 600) clearInterval(iv);
  }, 100);
  try { if (wrap(client())) clearInterval(iv); } catch (e) {}

  window.__gate52 = { sort: sortRows };
})();
