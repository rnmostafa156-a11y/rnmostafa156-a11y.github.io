/* gate67-quiz-fix.js — «حلتها واتحسبت، وبعدين رجعت مش محسوبة» — إصلاح تلات حاجات:
   (١) سقف السيرفر: أي طلب بيرجّع ١٠٠٠ صف بالكتير (مقيس: limit=20000 بيرجّع ١٠٠٠).
       شاشة الأسئلة كانت بتقرا إجابات الطالب بطلب واحد limit(5000) → بتشوف ١٠٠٠ بس،
       فأي طالب فوق ١٠٠٠ إجابة (دلوقتي ٥ طلبة) بتظهر له أسئلة محلولة على إنها مش محلولة.
       الحل: بنقرا إجابات الطالب على صفحات ١٠٠٠ صف (cursor على qid) لحد ما تخلص.
   (٢) الشاشة كانت بتحسب «محلول» من correct بس، ولوحة الشرف بتحسب (correct أو first_correct)
       — ١٦١ صف عند ٣٦ طالب كانوا متحسبين في اللوحة وظاهرين مش محلولين في الشاشة.
       الحل: أي صف في القراءة دي بيرجع correct = (correct أو first_correct)، زي اللوحة بالظبط.
   (٣) وضع «امتحان» (gate31) كان بيحفظ الإجابات بـ upsert عادي، وgate3 بيحوّل كل كتابة
       quiz_answers لـ answer_submit بشرط إن __gate3Pick اتسجل من pickAns في آخر ١٥ ثانية —
       والامتحان مش بينده pickAns خالص، فالإجابات كانت بتضيع (أو بتتحكم باختيار قديم).
       الحل: بنمسك دوسة الطالب على الاختيار ونسجّل اختيار كل سؤال، وقبل أي كتابة بنحدّث
       __gate3Pick بالاختيار الصح للسؤال ده.
   ملف جديد مستقل، مش بيعدّل أي ملف قديم. أي فشل = التطبيق بيفضل زي ما هو.
   الرجوع: امسح سطر <script src="gate67-quiz-fix.js?v=1"></script> من index.html.
*/
(function () {
  'use strict';
  try {
    if (window.__gate67) return;
    if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return;
    window.__gate67 = 1;

    var PAGE = 1000;        /* سقف السيرفر الفعلي */
    var MAX_PAGES = 30;     /* ٣٠ ألف إجابة كحد أقصى للطالب الواحد */
    var CACHE_MS = 45000;   /* كاش قصير للإجابات، بيتفضّى مع أي كتابة */

    var orig = sb.from.bind(sb);
    var cache = { nick: '', at: 0, rows: null, busy: null };
    var picks = {};         /* qid → رقم الاختيار اللي الطالب داس عليه */

    function invalidate() { cache.at = 0; cache.rows = null; cache.nick = ''; }

    /* ---------- (١) + (٢) قراءة إجابات طالب واحد على صفحات ---------- */
    function readChain(cols) {
      var ops = [];
      var lim = 0;
      var api = {
        select: function () { return api; },
        eq: function (c, v) { ops.push(['eq', c, v]); return api; },
        in: function (c, v) { ops.push(['in', c, v]); return api; },
        neq: function (c, v) { ops.push(['neq', c, v]); return api; },
        is: function (c, v) { ops.push(['is', c, v]); return api; },
        gt: function (c, v) { ops.push(['gt', c, v]); return api; },
        gte: function (c, v) { ops.push(['gte', c, v]); return api; },
        lt: function (c, v) { ops.push(['lt', c, v]); return api; },
        order: function () { return api; },
        limit: function (n) { lim = Number(n) || 0; return api; },
        then: function (res, rej) { return run().then(res, rej); },
        catch: function (f) { return run().catch(f); }
      };

      function nickOf() {
        for (var i = 0; i < ops.length; i++) {
          if (ops[i][0] === 'eq' && ops[i][1] === 'nickname') return ops[i][2];
        }
        return null;
      }

      function apply(b, skipNickAndCursor) {
        for (var i = 0; i < ops.length; i++) {
          var o = ops[i];
          if (skipNickAndCursor && o[0] === 'eq' && o[1] === 'nickname') continue;
          if (skipNickAndCursor && o[0] === 'gt' && o[1] === 'qid') continue;
          if (typeof b[o[0]] === 'function') b = b[o[0]](o[1], o[2]);
        }
        return b;
      }

      /* الطريقة القديمة بالظبط — بنرجع لها لو أي حاجة فشلت، أو لو مفيش فلتر اسم */
      function plain() {
        try {
          var b = orig('quiz_answers').select(cols);
          b = apply(b, false);
          if (lim) b = b.limit(lim);
          return Promise.resolve(b).then(function (r) { return r; },
            function (e) { return { data: null, error: e }; });
        } catch (e) {
          return Promise.resolve({ data: null, error: e });
        }
      }

      function paged(nick) {
        var now = Date.now();
        if (cache.nick === nick && cache.rows && (now - cache.at) < CACHE_MS) {
          return Promise.resolve({ data: cache.rows.slice(), error: null });
        }
        if (cache.busy && cache.nick === nick) {
          return cache.busy.then(function (rows) { return { data: rows.slice(), error: null }; });
        }
        var acc = [], last = null, guard = 0, seen = {};
        function step() {
          var b = orig('quiz_answers').select('qid,correct,first_correct');
          b = apply(b, true);
          b = b.eq('nickname', nick);
          b = b.order('qid', { ascending: true }).limit(PAGE);
          if (last !== null) b = b.gt('qid', last);
          return Promise.resolve(b).then(function (r) {
            if (r && r.error) throw r.error;
            var d = (r && r.data) || [], fresh = 0, i;
            for (i = 0; i < d.length; i++) {
              var x = d[i];
              if (!x || x.qid === undefined || x.qid === null) continue;
              if (seen[x.qid]) continue;              /* الصفحة دي رجّعت نفس اللي عندنا: وقف */
              seen[x.qid] = 1;
              fresh++;
              /* (٢) نفس حساب اللوحة: صح لو correct أو first_correct */
              acc.push({ qid: x.qid, correct: !!(x.correct || x.first_correct) });
              last = x.qid;
            }
            guard++;
            /* لو مفيش جديد، أو الصفحة أقل من الحد، أو خلصنا: بلاش طلبات زيادة */
            if (!fresh || d.length < PAGE || guard >= MAX_PAGES) return acc;
            return step();
          });
        }
        cache.nick = nick;
        cache.busy = step();
        return cache.busy.then(function (rows) {
          cache.rows = rows; cache.at = Date.now(); cache.busy = null;
          return { data: rows.slice(), error: null };
        }, function (e) {
          cache.busy = null; cache.at = 0; cache.rows = null;
          throw e;
        });
      }

      /* الصفحات والكاش للقراءة اللي بتجيب كل إجابات طالب واحد بس.
         أي فلتر زيادة (زي qid) معناها طلب ضيّق: نرجّع للطريقة القديمة (طلب واحد) — أسرع وأدق. */
      function onlyNickFilters() {
        for (var i = 0; i < ops.length; i++) {
          var o = ops[i];
          if (o[0] === 'eq' && o[1] === 'nickname') continue;
          if (o[0] === 'gt' && o[1] === 'qid') continue;
          return false;
        }
        return true;
      }

      function run() {
        var nick = nickOf();
        if (nick === null || nick === undefined || nick === '') return plain();
        if (!onlyNickFilters()) return plain();
        /* gate66 موجود؟ الطلب الواحد بيرجع كل الإجابات (دالة بتجمّع على السيرفر)،
           فمفيش داعي للصفحات — ولا سقف ١٠٠٠ صف.
           ولو الرد رجع ١٠٠٠ بالظبط (يعني الدالة لسه مش موجودة والسيرفر قصّه)،
           بنجرّب الصفحات وناخد الأكبر. */
        if (window.__gate66) {
          return plain().then(function (r) {
            var got = (r && r.data) || [];
            if (got.length !== PAGE || (lim && lim <= PAGE)) return r;
            return paged(nick).then(function (p) {
              var more = (p && p.data) || [];
              return (more.length > got.length) ? p : r;
            }, function () { return r; });
          });
        }
        return paged(nick).then(function (r) { return r; }, function () { return plain(); });
      }

      return api;
    }

    /* ---------- (٣) اختيار الطالب لكل سؤال، عشان الامتحان يتحفظ صح ---------- */
    function onClick(e) {
      try {
        var box = document.getElementById('quizOpts');
        if (!box || !box.contains(e.target)) return;
        /* أول دوسة بس للسؤال الواحد (زي التطبيق نفسه) */
        var answered = false;
        try { if (typeof quizAnswered !== 'undefined' && quizAnswered) answered = true; } catch (x) {}
        if (answered) return;
        var btns = box.querySelectorAll('button');
        var idx = -1;
        for (var i = 0; i < btns.length; i++) {
          if (btns[i] === e.target || btns[i].contains(e.target)) { idx = i; break; }
        }
        if (idx < 0) return;
        var q = null;
        try {
          if (typeof quizList !== 'undefined' && quizList && typeof quizIdx !== 'undefined') q = quizList[quizIdx];
        } catch (x) {}
        if (!q || q.id === undefined || q.id === null) return;
        picks[q.id] = idx;
        /* للوضع العادي كمان: نفس اللي gate3 بيعمله، بس مضمون قبل الكتابة */
        window.__gate3Pick = { pick: idx, at: Date.now() };
      } catch (x) {}
    }
    try { document.addEventListener('click', onClick, true); } catch (e) {}

    function stamp(rows) {
      try {
        var r = Array.isArray(rows) ? rows[0] : rows;
        if (!r || r.qid === undefined || r.qid === null) return;
        var p = picks[r.qid];
        if (typeof p === 'number') window.__gate3Pick = { pick: p, at: Date.now() };
      } catch (e) {}
    }

    /* ---------- لف sb.from لجدول الإجابات بس ---------- */
    var OVERRIDE = {
      select: function (b, cols) { return readChain(cols); },
      upsert: function (b, rows, opts) { stamp(rows); invalidate(); return b.upsert(rows, opts); },
      insert: function (b, rows, opts) { stamp(rows); invalidate(); return b.insert(rows, opts); },
      update: function (b, v) { invalidate(); return b.update(v); },
      delete: function (b) { invalidate(); return b.delete(); }
    };

    sb.from = function (table) {
      var b = orig(table);
      if (table !== 'quiz_answers' || !b) return b;
      var api;
      try {
        api = new Proxy(b, {
          get: function (t, prop) {
            if (OVERRIDE[prop]) return function () {
              var args = Array.prototype.slice.call(arguments);
              return OVERRIDE[prop].apply(null, [t].concat(args));
            };
            var v = t[prop];
            return (typeof v === 'function') ? v.bind(t) : v;
          }
        });
      } catch (e) {
        api = {
          select: function (b, cols) { return readChain(cols); },
          upsert: function (rows, opts) { stamp(rows); invalidate(); return b.upsert(rows, opts); },
          insert: function (rows, opts) { stamp(rows); invalidate(); return b.insert(rows, opts); },
          update: function (v) { invalidate(); return b.update(v); },
          delete: function () { invalidate(); return b.delete(); }
        };
      }
      return api;
    };
  } catch (e) { /* أي خطأ: نسيب التطبيق زي ما هو */ }
})();

/* ===== g67s: الحفاظ على مكان السكرول في شاشة الأسئلة =====
   المشكلة: التبديل بين «المواد» و«الدروس» و«الأسئلة» بيخفي قايمة طويلة ويظهر قايمة قصيرة،
   فطول الصفحة بيقل فجأة والمتصفح بيرجّع السكرول لأول الصفحة. مفيش أي كود في التطبيق
   بيفتكر المكان، فالمستخدم بيرجع يلاقي نفسه فوق القايمة.
   الحل: بنفتكر مكان السكرول لكل شاشة (مواد/دروس/أسئلة) وبنرجّعه لما نرجع لها.
   مفيش أي لمس للشكل ولا للبيانات — سكرول بس. */
(function () {
  'use strict';
  try {
    if (window.__g67scroll) return;
    window.__g67scroll = 1;
    var KEYS = ['quizSubjects', 'quizLessons', 'quizPlay'];
    var saved = {}, cur = null, lastClick = null;
    function visible() {
      for (var i = 0; i < KEYS.length; i++) {
        var e = document.getElementById(KEYS[i]);
        if (e && !e.classList.contains('hidden')) return KEYS[i];
      }
      return null;
    }
    function maxY() { return Math.max(0, (document.documentElement.scrollHeight || 0) - window.innerHeight); }
    function restore(k) {
      var y = saved.hasOwnProperty(k) ? saved[k] : 0;
      window.scrollTo(0, Math.min(y, maxY()));
      if (y > 0) {
        setTimeout(function () { window.scrollTo(0, Math.min(y, maxY())); }, 60);
        setTimeout(function () { window.scrollTo(0, Math.min(y, maxY())); }, 250);
      }
    }
    function onChange() {
      var v = visible();
      if (v === cur) return;
      if (lastClick && lastClick.k === cur) saved[cur] = lastClick.y;
      else if (cur) saved[cur] = window.scrollY || 0;
      lastClick = null; cur = v;
      if (v) restore(v);
    }
    function start() {
      cur = visible();
      var obs = new MutationObserver(function () { try { onChange(); } catch (e) {} });
      KEYS.forEach(function (id) { var e = document.getElementById(id); if (e) obs.observe(e, { attributes: true, attributeFilter: ['class'] }); });
      document.addEventListener('click', function (e) {
        try {
          if (e.target && e.target.closest && e.target.closest('#quizScreen')) lastClick = { k: cur, y: window.scrollY || 0 };
        } catch (err) {}
      }, true);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  } catch (e) {}
})();

/* ===== g67s2: نفس الحكاية في لوحة الأدمن (المشتركين / الرموز / اليوزرات) =====
   السبب الحقيقي: في لوحة الأدمن body{overflow:hidden} واللي بيسكرول هو #adminScreen نفسه.
   أي كود بيرجّع #adminScreen.scrollTop لصفر (فتح شيت/كارت، أو إعادة بناء الپانل) بيودّي
   المستخدم لأول القايمة. الحل: بنفتكر آخر مكان كويس لكل كونتينر بيسكرول جوه شاشة الأدمن،
   ولو نزل لصفر من غير سكرول من المستخدم بنرجّعه. مفيش أي لمس للبيانات. */

(function () {
  'use strict';
  if (window.__g67admin) return; window.__g67admin = 1;
  var memo = [];
  var userAt = 0, tmr = null;
  ['wheel','touchstart','touchmove'].forEach(function (ev) {
    window.addEventListener(ev, function () { userAt = Date.now(); }, { passive: true, capture: true });
  });
  function scrollers() {
    var out = [], adm = document.getElementById('adminScreen');
    if (!adm) return out;
    out.push(adm);
    var list = adm.querySelectorAll('*');
    for (var i = 0; i < list.length; i++) {
      var el = list[i], st = getComputedStyle(el);
      if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 40) out.push(el);
    }
    return out;
  }
  function get(el) { for (var i = 0; i < memo.length; i++) if (memo[i].el === el) return memo[i]; return null; }
  function remember() {
    var arr = scrollers();
    for (var i = 0; i < arr.length; i++) {
      var el = arr[i], y = el.scrollTop || 0, m = get(el);
      if (!m) { memo.push({ el: el, y: y }); continue; }
      if (y > 60) m.y = y;
    }
  }
  function check() {
    if (Date.now() - userAt < 1200) return;
    var arr = scrollers();
    for (var i = 0; i < arr.length; i++) {
      var el = arr[i], m = get(el);
      if (!m || m.y < 80) continue;
      var max = Math.max(0, el.scrollHeight - el.clientHeight);
      if ((el.scrollTop || 0) < 40 && max >= m.y - 80) el.scrollTop = Math.min(m.y, max);
    }
  }
  function start() {
    var adm = document.getElementById('adminScreen');
    if (!adm) { setTimeout(start, 800); return; }
    remember();
    var obs = new MutationObserver(function () {
      remember();
      clearTimeout(tmr);
      tmr = setTimeout(function () { remember(); check(); }, 140);
    });
    obs.observe(adm, { childList: true, subtree: true });
    adm.addEventListener('scroll', function () {
      var y = adm.scrollTop || 0, m = get(adm);
      if (y > 60) { if (!m) memo.push({ el: adm, y: y }); else m.y = y; return; }
      if (m && m.y > 80 && Date.now() - userAt > 1200) {
        var max = Math.max(0, adm.scrollHeight - adm.clientHeight);
        if (max >= m.y - 80) { adm.scrollTop = Math.min(m.y, max); }
      }
    }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
