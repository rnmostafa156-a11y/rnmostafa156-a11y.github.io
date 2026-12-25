/* gate57-quiz-subject.js — تحميل الأسئلة بالمادة بدل ما البنك كله ينزل كل مرة.
   ليه: كل فتحة لشاشة الأسئلة كانت بتنزّل البنك كله (١٠١٧ كيلو / ١٦٨٦ سؤال) — ده أكبر بند في
   استهلاك البيانات. الدالة content_quiz_v1 بقت بتقبل p_subject (مادة واحدة) وp_light (فهرس خفيف).
   إيه:
   • __quizLight()  → فهرس خفيف (id + مادة + درس + أيقونة) ≈ ٢٠٩ كيلو بدل ١٠١٧ كيلو.
   • __quizHydrate(مادة) → أسئلة المادة كاملة لما الطالب يفتحها (~٥٠–١١٦ كيلو للمادة).
   • أي قراءة لـquiz_questions بتطلب حقول الفهرس بس (id / subject / lesson / icon) بتتحوّل للفهرس الخفيف
     كمان، عشان الملفات التانية (quiz-best, student-stats) ما تسحبش البنك كله من غير داعي.
   أي فشل أو محتوى مقفول → بيرجع للطريقة القديمة بالكامل (fallback)، ومفيش أي تغيير في الكتابة
   (insert/update/delete) — دي بتعدّي زي ما هي.
   ملف جديد مستقل. الرجوع: امسح سطر السكربت بتاعه من index.html + رجّع سطر app2.js زي ما كان. */
(function () {
  'use strict';
  if (window.__gate57) return;
  window.__gate57 = 1;

  function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

  /* نفس بصمة الجهاز اللي gate2 بيبعتها، عشان فحص القفل يعدّي */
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
  function baseArgs() {
    return { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() };
  }
  function args(extra) {
    var a = baseArgs();
    for (var k in extra) if (extra.hasOwnProperty(k)) a[k] = extra[k];
    return a;
  }

  /* v2 (٢٥ ديسمبر): النداء بقى بـ fetch مباشر بدل sb.rpc — عشان طبقة gate55
     بتحتفظ برد content_quiz_v1 في الذاكرة ١٠ دقايق، وده كان بيخلي الطالب اللي
     فاتح التطبيق ما يشوفش درس جديد غير بعد ١٠ دقايق. أي فشل = بنرجع لـ sb.rpc زي الأول. */
  var ANON = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
  var RPC_URL = 'https://efqvrnbetfctayswjgvq.supabase.co/rest/v1/rpc/content_quiz_v1';

  function rawCall(extra) {
    try {
      if (typeof fetch !== 'function') return Promise.resolve(undefined);
      return fetch(RPC_URL, {
        method: 'POST',
        headers: { 'apikey': ANON, 'Authorization': 'Bearer ' + ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify(args(extra))
      }).then(function (r) { return r && r.ok ? r.json() : undefined; }, function () { return undefined; });
    } catch (e) { return Promise.resolve(undefined); }
  }

  function call(extra) {
    return rawCall(extra).then(function (d) {
      if (d !== undefined) {
        if (!d || d.locked) return null;
        var q0 = d.questions;
        return (q0 && q0.length) ? q0 : null;
      }
      try {
        if (typeof sb === 'undefined' || !sb || !sb.rpc) return Promise.resolve(null);
        return Promise.resolve(sb.rpc('content_quiz_v1', args(extra))).then(function (r) {
          if (!r || r.error || !r.data || r.data.locked) return null;
          var q = r.data.questions;
          return (q && q.length) ? q : null;
        }, function () { return null; });
      } catch (e) { return Promise.resolve(null); }
    });
  }

  var cache = {};

  window.__quizLight = function () {
    return call({ p_light: true }).then(function (rows) { return rows ? { data: rows } : null; });
  };

  window.__quizHydrate = function (subject) {
    if (!subject) return Promise.resolve(null);
    if (cache[subject]) return Promise.resolve(cache[subject]);
    return call({ p_subject: subject, p_light: false }).then(function (rows) {
      if (!rows) return null;
      cache[subject] = rows;
      return rows;
    });
  };

  /* ---------- قراءات الفهرس الخفيفة ---------- */
  var LIGHT_FIELDS = /^(id|subject|lesson|icon)(\s*,\s*(id|subject|lesson|icon))*$/i;

  function isLightSelect(list) {
    if (!list || !list.length) return false;
    var s = String(list[0] == null ? '' : list[0]).replace(/\s+/g, '');
    if (s === '*' || s === '' || s.indexOf('*') > -1) return false;
    return LIGHT_FIELDS.test(s);
  }

  function pick(rows, fields) {
    var f = fields.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    return rows.map(function (r) {
      var o = {};
      f.forEach(function (k) { o[k] = r[k]; });
      return o;
    });
  }

  function wrapFrom() {
    try {
      if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return false;
      if (sb.__gate57w) return true;
      var orig = sb.from.bind(sb);

      sb.from = function (table) {
        var real = orig(table);
        if (table !== 'quiz_questions' || !real) return real;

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
        ['insert', 'update', 'upsert', 'delete'].forEach(function (k) {
          if (typeof real[k] === 'function') api[k] = real[k].bind(real);
        });

        function run() {
          var sel = null, subj = null;
          ops.forEach(function (o) {
            if (o[0] === 'select') sel = o[1];
            if (o[0] === 'eq' && o[1] === 'subject') subj = o[2];
          });
          if (!sel || !isLightSelect(sel)) return real;
          return call({ p_light: true, p_subject: subj || null }).then(function (rows) {
            if (!rows) return real;
            var out = pick(rows, String(sel[0]));
            var lim = null;
            ops.forEach(function (o) { if (o[0] === 'limit') lim = o[1]; });
            if (lim != null) out = out.slice(0, lim);
            return { data: out, error: null };
          }, function () { return real; });
        }

        return api;
      };
      sb.__gate57w = 1;
      return true;
    } catch (e) { return false; }
  }

  var tries = 0;
  var iv = setInterval(function () {
    try { if (wrapFrom()) { clearInterval(iv); return; } } catch (e) {}
    if (++tries > 600) clearInterval(iv);
  }, 100);
  try { if (wrapFrom()) clearInterval(iv); } catch (e) {}

  window.__gate57 = { clear: function () { cache = {}; } };
})();
