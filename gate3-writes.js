/* gate3-writes.js — Phase 2: the app's writes go through server functions (new file, no core edits)
   What it does:
     - members:    registration -> member_touch ; the old study-time update is skipped because
                   camp_leave now adds the minutes and the streak on the server.
     - quiz_answers: answer -> answer_submit ; the server reads the right answer and decides.
     - participants: join -> camp_join, heartbeat -> camp_heartbeat, leave -> camp_leave.
   Reads are untouched. Admin (logged in) always writes directly, exactly as before.
   Safety: if a call fails it returns an error object, same shape the app already handles.
   Undo: delete the <script src="gate3-writes.js?v=1"> line from index.html. */
(function () {
  try {
    if (window.__gate3 || typeof sb === 'undefined' || !sb || !sb.from) return;
    window.__gate3 = 1;
    var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
    var TABLES = { members: 1, quiz_answers: 1, participants: 1 };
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
    function devFp() {
      var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
        screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
        navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function call(name, extra) {
      var a = { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() };
      if (extra) for (var k in extra) a[k] = extra[k];
      return Promise.resolve(sb.rpc(name, a)).then(function (r) {
        if (!r || r.error) return { data: null, error: { message: 'اتصال', code: 'net' } };
        var d = r.data || {};
        if (d.r === 'device') return { data: null, error: { message: 'الجهاز ده مش مربوط بالاسم ده. كلّم الدعم.', code: 'device' } };
        if (d.r === 'bad_dev') return { data: null, error: { message: 'افتح التطبيق من متصفح عادي وجرّب تاني.', code: 'bad_dev' } };
        if (d.r === 'bad_nick') return { data: null, error: { message: 'اكتب اسمك الأول.', code: 'bad_nick' } };
        if (d.r === 'blocked') return { data: null, error: { message: 'الحساب موقوف. كلّم الدعم.', code: 'blocked' } };
        if (d.r === 'dup') return { data: null, error: { message: 'أنت داخل بالفعل.', code: '23505' } };
        return { data: d, error: null };
      }, function () { return { data: null, error: { message: 'اتصال', code: 'net' } }; });
    }

    try {
      sb.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user;
        isAdmin = !!(u && u.email === ADMIN_EMAIL);
      }, function () {});
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
        isAdmin = !!(s && s.user && s.user.email === ADMIN_EMAIL);
      });
    } catch (e) {}

    /* remember which option the student picked, so the server can judge it */
    try {
      var origPick = window.pickAns;
      if (typeof origPick === 'function') {
        window.pickAns = function (i, btn) {
          window.__gate3Pick = { pick: i, at: Date.now() };
          return origPick.apply(this, arguments);
        };
      }
    } catch (e) {}

    function one(v) { return Array.isArray(v) ? (v[0] || {}) : (v || {}); }

    function chain(table) {
      var ops = [], mode = null, payload = null;
      var api = {
        insert: function (v) { mode = 'insert'; payload = v; return api; },
        update: function (v) { mode = 'update'; payload = v; return api; },
        upsert: function (v) { mode = 'upsert'; payload = v; return api; },
        delete: function () { mode = 'delete'; return api; },
        select: function () { return api; },
        eq: function (c, v) { ops.push([c, v]); return api; },
        is: function (c, v) { ops.push([c, v]); return api; },
        in: function (c, v) { ops.push([c, v]); return api; },
        order: function () { return api; },
        limit: function () { return api; },
        range: function () { return api; },
        then: function (res, rej) { return run().then(res, rej); },
        catch: function (f) { return run().catch(f); }
      };
      function f(key) { for (var i = 0; i < ops.length; i++) if (ops[i][0] === key) return ops[i][1]; return null; }

      function run() {
        var p = one(payload);
        if (table === 'members') {
          if (mode === 'upsert' || mode === 'insert') return call('member_touch');
          if (mode === 'update') return Promise.resolve({ data: null, error: null }); // study time is added by camp_leave
        }
        if (table === 'quiz_answers' && (mode === 'upsert' || mode === 'insert')) {
          var gp = window.__gate3Pick;
          var pick = (gp && Date.now() - gp.at < 15000 && typeof gp.pick === 'number') ? gp.pick : null;
          if (pick === null) return Promise.resolve({ data: null, error: null });
          return call('answer_submit', { p_qid: p.qid, p_pick: pick });
        }
        if (table === 'participants') {
          if (mode === 'insert') return call('camp_join', { p_camp_id: p.camp_id });
          if (mode === 'update') {
            if (p && p.left_at) {
              return call('camp_leave', { p_left_at: p.left_at, p_id: f('id'), p_camp_id: f('camp_id') });
            }
            return call('camp_heartbeat', { p_camp_id: f('camp_id') });
          }
        }
        return Promise.resolve({ data: null, error: null });
      }
      return api;
    }

    sb.from = function (table) {
      if (!TABLES[table] || isAdmin) return orig(table);
      return chain(table);
    };
  } catch (e) {}
})();
