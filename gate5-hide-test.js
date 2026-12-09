/* gate5-hide-test.js — test accounts (zz- prefix) never show in student lists.
   New file, no core edits. Undo: delete the <script src="gate5-hide-test.js?v=1"> line.
   It wraps the reads of the four tables students see lists from and drops any row whose
   nickname starts with zz- or zz_. The admin (signed in) still sees everything. */
(function () {
  try {
    if (window.__gate5 || typeof sb === 'undefined' || !sb || !sb.from) return;
    window.__gate5 = 1;
    var TABLES = { members: 1, quiz_answers: 1, participants: 1, chat_messages: 1 };
    var orig = sb.from.bind(sb);
    var isAdmin = false;

    try {
      sb.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user;
        isAdmin = !!(u && u.email === 'mostfayasserali@gmail.com');
      }, function () {});
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
        isAdmin = !!(s && s.user && s.user.email === 'mostfayasserali@gmail.com');
      });
    } catch (e) {}

    function isTest(v) {
      return typeof v === 'string' && /^zz[-_]/i.test(v);
    }
    function drop(row) {
      if (!row || typeof row !== 'object') return false;
      return isTest(row.nickname) || isTest(row.from_handle) || isTest(row.name) || isTest(row.nick);
    }
    function clean(res) {
      try {
        if (isAdmin || !res) return res;
        if (Array.isArray(res.data)) {
          var kept = res.data.filter(function (r) { return !drop(r); });
          if (kept.length !== res.data.length) res.data = kept;
        } else if (res.data && drop(res.data)) {
          res.data = null;
        }
      } catch (e) {}
      return res;
    }
    function wrap(b) {
      return new Proxy(b, {
        get: function (t, p) {
          if (p === 'then') return function (ok, bad) { return t.then(function (r) { return ok ? ok(clean(r)) : r; }, bad); };
          if (p === 'catch') return function (f) { return t.catch(f); };
          if (p === 'finally') return function (f) { return t.finally(f); };
          var v = t[p];
          if (typeof v === 'function') return function () { return wrap(v.apply(t, arguments)); };
          return v;
        }
      });
    }

    sb.from = function (table) {
      var b = orig(table);
      if (!TABLES[table] || isAdmin) return b;
      return wrap(b);
    };
  } catch (e) {}
})();
