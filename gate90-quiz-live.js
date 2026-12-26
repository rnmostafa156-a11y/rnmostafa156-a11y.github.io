/* gate90-quiz-live.js — الأسئلة الجديدة توصل للطالب من غير reload
   إيه: بيسأل quiz_stamp() كل ٢٠ ثانية (وكمان عند رجوع التركيز/التنقل). رقم صغير جدًا من غير محتوى.
        لو الرقم اتغير: يمسح كاش بنك الأسئلة (نفس مفاتيح gate74/gate75) عشان أي قراءة جديدة تجيب
        الداتا الجديدة، ويعرض شريط «نزلت أسئلة جديدة» جوه التطبيق.
   مفيش كتابة في الداتابيز، ومفيش لمس لأي مفتاح تابع للحساب.
   الرجوع: امسح سطر <script src="gate90-quiz-live.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__g90) return;
    window.__g90 = 1;

    var KEY = 'g90|stamp';
    // gate91: مدة السؤال بتتحدد حسب حالة الشاشة بدل ٢٠ ثانية ثابتة
    var EVERY_QUIZ = 4000;    // شاشة الأسئلة مفتوحة = الطالب بيحل دلوقتي
    var EVERY_LIST = 9000;    // أي شاشة تانية والمستخدم لسه بيتفاعل
    var EVERY_IDLE = 30000;   // مفيش تفاعل من ٣ دقايق أو التاب مخفي
    var idleAt = Date.now();
    var KEEP = /ttt_nick|ttt_dev|ttt_best|ttt_qod|ttt_timer|ttt_tracked|ttt_chat_seen|pass|token|nick|ttt_epoch/i;
    var CACHE = /content_quiz_v1|content_files_v1|^g\d{2}\||^g\d{2}ver$|^g\d{2}mig$|^ttt_g64_|^ttt_bank_ver$|^g75p\|/;

    function ls(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function lss(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    var URL = 'https://efqvrnbetfctayswjgvq.supabase.co';
    var ANON = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
    function rpc(fn, body) {
      return fetch(URL + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { 'apikey': ANON, 'Authorization': 'Bearer ' + ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
        cache: 'no-store'
      }).then(function (r) { return r.ok ? r.json() : null; }, function () { return null; });
    }

    function purgeBank() {
      var n = 0;
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (!k || KEEP.test(k)) continue;
          if (CACHE.test(k)) { localStorage.removeItem(k); n++; }
        }
      } catch (e) {}
      return n;
    }

    function toast(txt) {
      var d = document.getElementById('g90Toast');
      if (!d) {
        d = document.createElement('div');
        d.id = 'g90Toast';
        d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:120;'
          + 'background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;border:2px solid #fbbf24;'
          + 'border-radius:16px;padding:10px 16px;font-weight:800;font-size:.95rem;box-shadow:0 8px 24px rgba(0,0,0,.4);'
          + 'direction:rtl;font-family:inherit;max-width:88vw;text-align:center';
        document.body.appendChild(d);
      }
      d.textContent = txt;
      d.style.display = 'block';
      clearTimeout(d.__t);
      d.__t = setTimeout(function () { d.style.display = 'none'; }, 7000);
      d.onclick = function () { d.style.display = 'none'; };
    }

    var last = null, busy = false;

    function check() {
      if (busy) return;
      if (document.hidden) return;
      busy = true;
      rpc('quiz_stamp').then(function (d) {
        busy = false;
        if (!d || typeof d.n !== 'number') return;
        var sig = d.n + '|' + d.t;
        if (last === null) {
          var stored = ls(KEY);
          if (stored && stored !== sig) { apply(d); return; }
          last = sig; lss(KEY, sig);
          return;
        }
        if (sig !== last) apply(d);
      }, function () { busy = false; });
    }

    function apply(d) {
      last = d.n + '|' + d.t;
      lss(KEY, last);
      var n = purgeBank();
      try { window.__tttBankVer = 0; } catch (e) {}
      /* نفس الطبقات التانية تتفرّغ عشان الجديد يبان من غير مسح بيانات المتصفح */
      ['__g75clearIndex', '__gate57', '__gate55', '__g74clear'].forEach(function (nm) {
        try {
          var o = window[nm];
          if (typeof o === 'function') o();
          else if (o && typeof o.clear === 'function') o.clear();
        } catch (e) {}
      });
      toast('🔔 نزلت أسئلة جديدة — افتح المادة وهتلاقيها');
      try {
        var q = document.getElementById('quizScreen');
        var pl = document.getElementById('quizPlay');
        var qOn = q && !q.classList.contains('hidden');
        var playing = pl && !pl.classList.contains('hidden');
        /* الطالب واقف على قايمة الأسئلة بس: نعيد رسمها. لو بيسأل أو في امتحان منلمسش */
        if (qOn && !playing && typeof window.showQuiz === 'function') window.showQuiz();
      } catch (e) {}
      window.__g90Purged = n;
    }

    function cadence() {
      try {
        if (document.hidden) return EVERY_IDLE;
        if (Date.now() - idleAt > 180000) return EVERY_IDLE;
        var q = document.getElementById('quizScreen');
        if (q) {
          var st = window.getComputedStyle ? getComputedStyle(q) : null;
          var shown = st ? (st.display !== 'none' && st.visibility !== 'hidden') : !q.classList.contains('hidden');
          if (shown && q.getBoundingClientRect().height > 40) return EVERY_QUIZ;
        }
        return EVERY_LIST;
      } catch (e) { return EVERY_LIST; }
    }
    function tick() { check(); setTimeout(tick, cadence()); }
    function markActive() { idleAt = Date.now(); }
    ['click', 'touchstart', 'keydown', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, markActive, { passive: true, capture: true });
    });
    document.addEventListener('visibilitychange', function () { markActive(); if (!document.hidden) check(); });
    window.addEventListener('focus', function () { markActive(); check(); });
    setTimeout(tick, 2500);
  } catch (e) { window.__g90Err = String(e && e.message || e); }
})();
