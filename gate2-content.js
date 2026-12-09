/* gate2-content.js — server-gated content for the study app (Phase 1)
   What it does: sends the questions and the lecture-files list through a server function
   that checks the subscription first, instead of reading the tables directly.
   Safety: if the server function is missing or fails, it falls back to the old direct read,
   so the app keeps working exactly as before. Admin (logged in) always reads the tables directly.
   Undo: delete the <script src="gate2-content.js?v=1"> line from index.html. */
(function () {
  try {
    if (window.__gate2 || typeof sb === 'undefined' || !sb || !sb.from) return;
    window.__gate2 = 1;
    var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
    var RPC = { quiz_questions: 'content_quiz_v1', lecture_files: 'content_files_v1' };
    var KEY = { quiz_questions: 'questions', lecture_files: 'files' };
    var orig = sb.from.bind(sb);
    var isAdmin = false;

    function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function hash16(s) {
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        h1 = Math.imul((h1 ^ c) >>> 0, 0x01000193) >>> 0;
        h2 = Math.imul((h2 + c * (i + 7)) >>> 0, 0x85ebca6b) >>> 0;
      }
      function hex(x) { return ('00000000' + x.toString(16)).slice(-8); }
      return hex(h1) + hex(h2);
    }
    function devTok() { return LS('ttt_dev'); }
    function devFp() {
      var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
        screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
        navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function checkAdmin() {
      try {
        sb.auth.getSession().then(function (r) {
          var u = r && r.data && r.data.session && r.data.session.user;
          isAdmin = !!(u && u.email === ADMIN_EMAIL);
        }, function () {});
        if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
          isAdmin = !!(s && s.user && s.user.email === ADMIN_EMAIL);
        });
      } catch (e) {}
    }
    checkAdmin();

    function applyOps(rows, ops) {
      var out = rows.slice();
      ops.forEach(function (o) {
        if (o[0] === 'eq') out = out.filter(function (r) { return r[o[1]] === o[2]; });
        else if (o[0] === 'in') out = out.filter(function (r) { return o[2].indexOf(r[o[1]]) > -1; });
      });
      var ord = null;
      ops.forEach(function (o) { if (o[0] === 'order') ord = o; });
      if (ord) {
        var col = ord[1], asc = !(ord[2] && ord[2].ascending === false);
        out.sort(function (a, b) {
          var x = a[col], y = b[col];
          if (x === y) return 0;
          if (x == null) return 1;
          if (y == null) return -1;
          return (x > y ? 1 : -1) * (asc ? 1 : -1);
        });
      }
      var lim = null, rng = null;
      ops.forEach(function (o) { if (o[0] === 'limit') lim = o[1]; if (o[0] === 'range') rng = [o[1], o[2]]; });
      if (rng) out = out.slice(rng[0], rng[1] + 1);
      if (lim != null) out = out.slice(0, lim);
      return out;
    }

    function direct(table, ops) {
      var b = orig(table);
      var q = null;
      ops.forEach(function (o) {
        if (o[0] === 'select') { q = b.select.apply(b, o[1]); return; }
        if (!q) return;
        if (o[0] === 'eq') q = q.eq(o[1], o[2]);
        else if (o[0] === 'in') q = q.in(o[1], o[2]);
        else if (o[0] === 'order') q = q.order(o[1], o[2]);
        else if (o[0] === 'limit') q = q.limit(o[1]);
        else if (o[0] === 'range') q = q.range(o[1], o[2]);
      });
      return Promise.resolve(q || b);
    }

    function chain(table) {
      var ops = [];
      var api = {
        select: function () { ops.push(['select', Array.prototype.slice.call(arguments)]); return api; },
        eq: function (c, v) { ops.push(['eq', c, v]); return api; },
        in: function (c, v) { ops.push(['in', c, v]); return api; },
        order: function (c, o) { ops.push(['order', c, o]); return api; },
        limit: function (n) { ops.push(['limit', n]); return api; },
        range: function (a, b) { ops.push(['range', a, b]); return api; },
        then: function (res, rej) { return run().then(res, rej); },
        catch: function (f) { return run().catch(f); }
      };
      function run() {
        if (isAdmin) return direct(table, ops);
        var args = { p_nick: LS('ttt_nick'), p_tok: devTok(), p_fp: devFp() };
        return Promise.resolve(sb.rpc(RPC[table], args)).then(function (r) {
          if (!r || r.error || !r.data) return direct(table, ops);
          var payload = r.data;
          if (payload.locked) return { data: [], error: null, locked: true };
          var rows = payload[KEY[table]] || [];
          return { data: applyOps(rows, ops), error: null };
        }, function () { return direct(table, ops); });
      }
      return api;
    }

    sb.from = function (table) {
      if (!RPC[table]) return orig(table);
      var writer = orig(table);
      var api = chain(table);
      api.insert = writer.insert.bind(writer);
      api.update = writer.update.bind(writer);
      api.upsert = writer.upsert.bind(writer);
      api.delete = writer.delete.bind(writer);
      return api;
    };
  } catch (e) {}
})();
