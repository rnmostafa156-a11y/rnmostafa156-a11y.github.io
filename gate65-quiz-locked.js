/* gate65-quiz-locked.js — تبويب «الأسئلة» لغير المشترك: كل المواد (٩) وأقسامها ظاهرة ومقفولة + دعوة للاشتراك
   ليه: غير المشترك كان بيدخل تبويب الأسئلة فيلاقي التطبيق فاضي — ٣ مواد مكتوب عليها «قريبًا» — من أصل
   ٩ مواد فيها ١٧٦٦ سؤال، فالتطبيق كان بيبان فاضي لأي حد لسه ما اشتركش.
   إيه:
   1) بيقرا فهرس المواد والدروس وأعداد الأسئلة من free_catalog_v1 (نفس الدالة اللي gate8 بيستخدمها) —
      أسماء وأعداد بس: مفيش نص سؤال، ولا اختيارات، ولا روابط ملفات، ومفيش أي قراءة لجدول الأسئلة.
   2) بيعرض لغير المشترك: كارت دعوة اشتراك فوق، وتحته شبكة كل المواد بعدد الأسئلة والدروس، وكل مادة عليها 🔒.
      الدوس على أي مادة يفتح دروسها (أسماء وأعداد، مقفولة)، والدوس على أي درس يفتح شيت الاشتراك الموجود
      نفسه (lock-gate.js) — مفيش شيت جديد.
   3) لو الدالة فشلت (نت واقف) بيستخدم فهرس محفوظ جوّه الملف، فالشاشة ما تبقاش فاضية أبدًا.
   4) المشترك والأدمن: الملف بيسكت خالص (subscribed:true) — ولا أي تغيير في شاشتهم.
   ملف جديد مستقل، مفيش أي تعديل في أي ملف قديم، ومفيش أي كتابة في الداتابيز.
   الرجوع: امسح سطر <script src="gate65-quiz-locked.js?v=1"></script> من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate65) return;
    window.__gate65 = 1;

    /* فهرس محفوظ (١٨ ديسمبر ٢٠٢٦) — بيستخدم بس لو الدالة فشلت والطالب مش عنده أسئلة */
    /* الكتالوج المحفوظ القديم اتشال (٢٦ ديسمبر): كان بيعرض أرقام قديمة (التغذية ١٠٧ و٤ دروس).
       الحالة اللي كان بيغطيها بقت رسالة واضحة بس، من غير أي قايمة مواد. */
    var FALLBACK = null;

    var cat = null;        /* {subscribed, subjects[], free_lessons} */
    var isSub = null;      /* null = لسه، true = مشترك/أدمن، false = غير مشترك */
    var view = '';         /* '' = المواد، أو اسم المادة */
    var asked = 0, fails = 0;

    function $(id) { return document.getElementById(id); }
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); }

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
    function args() { return { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() }; }

    function dbg() { try { return (window.__lockDbg && window.__lockDbg()) || null; } catch (e) { return null; } }
    function adminOn() {
      try { if (typeof isAdmin !== 'undefined' && isAdmin) return true; } catch (e) {}
      var d = dbg();
      return !!(d && d.admin);
    }
    function lockedNow() { var d = dbg(); return !!(d && d.locked); }
    function price() { var d = dbg(), c = (d && d.cfg) || {}; return { p: c.price_egp || 50, d: c.days || 21 }; }

    /* ---------- الحالة: مشترك ولا لأ ---------- */
    function realSubjects() {
      try { return document.querySelectorAll('#subjList button.subj:not(.phSubj)').length; } catch (e) { return 0; }
    }
    function phCards() {
      var box = $('subjList');
      return !!(box && box.querySelector('.phSubj'));
    }
    function decide() {
      if (adminOn()) { isSub = true; sync(); return; }
      if (cat && cat.subscribed === true) { isSub = true; sync(); return; }
      if (cat && cat.subjects && cat.subjects.length) { isSub = false; sync(); return; }
      if (cat === null) {
        if (realSubjects() > 0) { isSub = true; sync(); return; }        /* عنده أسئلة فعلاً: مشترك */
        /* التطبيق نفسه بيقول مفيش أسئلة (كروت «قريبًا»)، وفهرسنا فشل → الفهرس المحفوظ */
        if (phCards() && (lockedNow() || fails >= 1)) { cat = { subscribed: false, subjects: [], free_lessons: {}, blocked: true }; isSub = false; sync(); }
      }
    }

    /* ---------- قراءة الفهرس من السيرفر ---------- */
    function take(d) {
      if (!d) return;
      if (d.subscribed === true) { cat = { subscribed: true, subjects: [] }; decide(); return; }
      var subs = (d.subjects || []).filter(function (x) { return x && x.subject; });
      if (!subs.length) return;
      cat = { subscribed: false, subjects: subs, free_lessons: d.free_lessons || {} };
      decide();
    }
    function hook() {
      try {
        if (typeof sb === 'undefined' || !sb || typeof sb.rpc !== 'function') return false;
        if (sb.__g65) return true;
        var real = sb.rpc.bind(sb);
        sb.rpc = function (name, a) {
          var p = real(name, a);
          if (name === 'free_catalog_v1') {
            try { Promise.resolve(p).then(function (r) { if (r && r.data) take(r.data); }, function () {}); } catch (e) {}
          }
          if (name === 'lock_activate') {
            /* التفعيل بقى بيحصل من غير إعادة تحميل الصفحة → ننسى حالتنا ونسأل تاني */
            try {
              Promise.resolve(p).then(function (r) {
                var d = r && r.data;
                if (!d || d.r !== 'ok') return;
                cat = null; isSub = null; asked = 0; fails = 0; view = '';
                try { document.documentElement.classList.remove('g65lock'); } catch (e) {}
                try { var w = $('g65q'); if (w && w.parentNode) w.parentNode.removeChild(w); } catch (e) {}
                setTimeout(ask, 1500);
              }, function () {});
            } catch (e) {}
          }
          return p;
        };
        sb.__g65 = 1;
        return true;
      } catch (e) { return false; }
    }
    function ask() {
      if (cat || asked >= 4) return;
      asked++;
      try {
        if (!hook()) { asked--; setTimeout(ask, 1500); return; }
        Promise.resolve(sb.rpc('free_catalog_v1', args())).then(function (r) {
          if (r && r.data) { take(r.data); return; }
          fails++; decide(); setTimeout(ask, fails < 2 ? 1500 : 6000);
        }, function () { fails++; decide(); setTimeout(ask, fails < 2 ? 1500 : 6000); });
      } catch (e) { fails++; decide(); }
    }

    /* ---------- الشاشة ---------- */
    function totals(list) {
      var q = 0, s = 0;
      (list || []).forEach(function (x) { q += (x.total || 0); s++; });
      return { q: q, s: s };
    }
    function freeOf(sub) {
      var f = (cat && cat.free_lessons) || {}, v = f[sub];
      if (!v) return [];
      return Object.prototype.toString.call(v) === '[object Array]' ? v : [v];
    }
    function openSheet() {
      try { if (typeof window.__lockOpen === 'function') { window.__lockOpen(); return; } } catch (e) {}
      try { var nf = $('navFiles'); if (nf && lockedNow()) nf.click(); } catch (e) {}
    }
    function openLesson(sub, lesson, open) {
      if (!open || typeof window.__FC_PLAY !== 'function') { openSheet(); return; }
      try {
        Promise.resolve(sb.rpc('free_samples_v1', args())).then(function (r) {
          var d = r && r.data, hit = null;
          ((d && d.lessons) || []).forEach(function (l) { if (l.subject === sub && l.lesson === lesson) hit = l; });
          if (!hit) { openSheet(); return; }
          window.__FC_PLAY(sub, lesson, hit.questions || [], cat);
        }, function () { openSheet(); });
      } catch (e) { openSheet(); }
    }

    function ctaCard() {
      var c = el('div', 'card g65cta');
      var h = el('h3', 'sec', '🔒 الأسئلة للمشتركين');
      h.style.textAlign = 'center';
      c.appendChild(h);
      var t = totals(cat && cat.subjects), pr = price();
      var line = el('div', 'g65line');
      line.innerHTML = 'كل المواد والدروس هنا مقفولة. اشترك بـ<b>' + ar(pr.p) + ' ج / ' + ar(pr.d) + ' يوم</b> '
        + 'وهتفتح <b>' + ar(t.q) + ' سؤال</b> في <b>' + ar(t.s) + ' مواد</b>.';
      c.appendChild(line);
      var b = el('button', 'amber', 'اشترك الآن');
      b.type = 'button';
      b.onclick = function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } openSheet(); };
      c.appendChild(b);
      c.appendChild(el('div', 'g65hint', 'عندك رمز؟ اكتبه في نفس الشاشة وهيتفتح على طول.'));
      return c;
    }
    function subjectsCard() {
      var card = el('div', 'card');
      var h = el('h3', 'sec', '📚 المواد');
      h.style.textAlign = 'center';
      card.appendChild(h);
      var t = totals(cat.subjects);
      card.appendChild(el('div', 'g65meta', t.s + ' مواد · ' + t.q + ' سؤال — كلها مقفولة'));
      var grid = el('div', 'g65tiles');
      (cat.subjects || []).forEach(function (s) {
        var b = el('button', 'subj g65tile');
        b.type = 'button';
        b.appendChild(el('span', 'g65lk', '🔒'));
        var tt = el('div', 't', (s.icon ? s.icon + ' ' : '') + s.subject);
        tt.dir = 'auto';
        b.appendChild(tt);
        b.appendChild(el('div', 'm', (s.total || 0) + ' سؤال · ' + ((s.lessons || []).length) + ' درس'));
        b.onclick = function (ev) { if (ev) ev.preventDefault(); view = s.subject; paint(); };
        grid.appendChild(b);
      });
      card.appendChild(grid);
      return card;
    }
    function lessonsCard(name) {
      var s = null;
      (cat.subjects || []).forEach(function (x) { if (x.subject === name) s = x; });
      if (!s) s = { subject: name, icon: '', total: 0, lessons: [] };
      var card = el('div', 'card');
      var h = el('h3', 'sec', (s.icon ? s.icon + ' ' : '') + s.subject);
      h.style.textAlign = 'center';
      h.dir = 'auto';
      card.appendChild(h);
      card.appendChild(el('div', 'g65meta', (s.total || 0) + ' سؤال · ' + (s.lessons || []).length + ' درس — كلها مقفولة'));
      var grid = el('div', 'g65tiles');
      var free = freeOf(s.subject);
      (s.lessons || []).slice().sort(function (a, b) {
        return String(a.lesson).localeCompare(String(b.lesson), 'ar', { numeric: true });
      }).forEach(function (l) {
        var open = free.indexOf(l.lesson) > -1;
        var b = el('button', 'subj g65tile' + (open ? ' g65free' : ''));
        b.type = 'button';
        if (!open) b.appendChild(el('span', 'g65lk', '🔒'));
        var tt = el('div', 't', l.lesson);
        tt.dir = 'auto';
        b.appendChild(tt);
        b.appendChild(el('div', 'm', l.n + ' سؤال · ' + (open ? 'مجاني 🎁' : 'مقفول')));
        b.onclick = function (ev) { if (ev) ev.preventDefault(); openLesson(s.subject, l.lesson, open); };
        grid.appendChild(b);
      });
      card.appendChild(grid);
      return card;
    }
    function backBtn() {
      var b = el('button', 'ghost', '⬅️ رجوع للمواد');
      b.type = 'button';
      b.onclick = function (ev) { if (ev) ev.preventDefault(); view = ''; paint(); };
      return b;
    }

    /* التبويب الحالي هو «الأسئلة»؟ (زرار الأسئلة شغال ومفيش زرار تاني شغال) */
    function onQuizTab() {
      var q = $('navQuiz');
      if (!q || !q.classList.contains('on')) return false;
      var nav = $('bottomNav');
      var btns = nav ? nav.querySelectorAll('button') : [];
      for (var i = 0; i < btns.length; i++) {
        if (btns[i] !== q && btns[i].classList.contains('on')) return false;
      }
      return true;
    }
    function paint() {
      if (isSub !== false) return;
      if (cat && cat.blocked) {
        var scrB = $('quizScreen');
        if (!scrB) return;
        var wB = $('g65q');
        if (!wB) {
          wB = el('div'); wB.id = 'g65q';
          if (scrB.parentNode) scrB.parentNode.insertBefore(wB, scrB.nextSibling);
        }
        if (!onQuizTab()) { wB.style.display = 'none'; return; }
        scrB.classList.add('hidden');
        wB.style.display = '';
        if (wB.getAttribute('data-k') === 'blocked') return;
        wB.setAttribute('data-k', 'blocked');
        wB.textContent = '';
        var cardB = el('div'); cardB.className = 'card';
        var msgB = el('div');
        msgB.style.cssText = 'text-align:center;padding:18px 10px;line-height:1.9;font-weight:700';
        msgB.textContent = 'مش قادرين نجيب قايمة المواد دلوقتي. اتأكد من النت واقفل التطبيق وافتحه تاني.';
        cardB.appendChild(msgB);
        wB.appendChild(cardB);
        return;
      }
      if (cat === FALLBACK && realSubjects() > 0) { isSub = true; sync(); return; }
      var scr = $('quizScreen');
      if (!scr) return;
      var play = $('quizPlay');
      var playing = !!(play && !play.classList.contains('hidden'));
      try { document.documentElement.classList.toggle('g65play', playing); } catch (e) {}
      var w = $('g65q');
      if (!w) {
        w = el('div');
        w.id = 'g65q';
        if (scr.parentNode) scr.parentNode.insertBefore(w, scr.nextSibling);
      }
      if (playing) {                       /* درس مجاني شغال: الشاشة الأصلية هي اللي بتعرض */
        scr.classList.remove('hidden');
        w.style.display = 'none';
        return;
      }
      if (!onQuizTab()) { w.style.display = 'none'; return; }
      /* إحنا شايلين التبويب: شاشة الأسئلة الأصلية تفضل مقفولة (وعليها كتالوجنا) */
      scr.classList.add('hidden');
      w.style.display = '';
      var key = (view || '*') + '|' + (cat === FALLBACK ? 'f' : 'c');
      if (w.getAttribute('data-k') === key) return;
      w.setAttribute('data-k', key);
      w.textContent = '';
      if (!view) { w.appendChild(ctaCard()); w.appendChild(subjectsCard()); }
      else { w.appendChild(lessonsCard(view)); w.appendChild(backBtn()); }
    }
    function tick() {
      if (isSub === null) decide();
      paint();
    }
    function sync() {
      try { document.documentElement.classList.toggle('g65lock', isSub === false); } catch (e) {}
      if (isSub !== false) { var w = $('g65q'); if (w && w.parentNode) w.parentNode.removeChild(w); return; }
      paint();
    }

    /* ---------- ستايل ---------- */
    function css() {
      if (document.getElementById('g65css')) return;
      var s = document.createElement('style');
      s.id = 'g65css';
      s.textContent = [
        'html.g65lock #quizScreen{display:none!important}',
        'html.g65lock.g65play #quizScreen{display:block!important}',
        'html.g65lock #fcQuiz{display:none!important}',
        '#g65q{display:none}',
        'html.g65lock #g65q{display:block}',
        '#g65q .g65cta{border:1px solid rgba(251,191,36,.45);background:linear-gradient(160deg,rgba(251,191,36,.13),rgba(30,41,59,.72))}',
        '#g65q .g65cta h3{margin-bottom:8px}',
        '#g65q .g65line{font-size:.93rem;line-height:1.95;color:#e2e8f0;text-align:center}',
        '#g65q .g65line b{color:#fbbf24}',
        '#g65q .g65hint{font-size:.78rem;color:#94a3b8;text-align:center;margin-top:8px;line-height:1.8}',
        '#g65q .g65meta{font-size:.8rem;color:#94a3b8;text-align:center;margin:-2px 0 10px}',
        '#g65q .g65tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}',
        '@media (max-width:360px){#g65q .g65tiles{grid-template-columns:repeat(2,1fr)}}',
        '#g65q button.g65tile{position:relative;margin:0;padding:26px 8px 12px;min-height:100px;display:flex;',
        'flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:2px}',
        '#g65q button.g65tile .t{font-size:.92rem;line-height:1.4;font-weight:800;color:#fbbf24;word-break:break-word}',
        '#g65q button.g65tile .m{font-size:.7rem;margin-top:4px;color:#cbd5e1;opacity:.95}',
        '#g65q .g65lk{position:absolute;top:6px;left:6px;background:linear-gradient(135deg,#fbbf24,#f59e0b);',
        'color:#0f172a;border-radius:999px;padding:0 5px;font-size:.62rem;font-weight:800;line-height:1.6;',
        'box-shadow:0 2px 8px rgba(0,0,0,.35);pointer-events:none}',
        '#g65q button.g65free{border-color:rgba(34,197,94,.55)}',
        '#g65q button.g65free .m{color:#86efac}'
      ].join('');
      (document.head || document.documentElement).appendChild(s);
    }

    /* ---------- ربط الشاشة ---------- */
    function hookFns() {
      try {
        if (typeof window.renderSubjects === 'function' && !window.renderSubjects.__g65) {
          var r = window.renderSubjects;
          var w = function () { var out = r.apply(this, arguments); setTimeout(paint, 60); return out; };
          w.__g65 = 1;
          window.renderSubjects = w;
        }
      } catch (e) {}
      try {
        if (typeof window.showQuiz === 'function' && !window.showQuiz.__g65) {
          var s = window.showQuiz;
          var w2 = function () { view = ''; var out = s.apply(this, arguments);
            if (isSub === false) { try { $('quizScreen').classList.add('hidden'); } catch (e) {} }
            setTimeout(paint, 80); setTimeout(paint, 600); return out; };
          w2.__g65 = 1;
          window.showQuiz = w2;
        }
      } catch (e) {}
    }

    css();
    hookFns();
    var ht = 0;
    (function waitSb() {
      if (hook()) return;
      if (++ht > 60) return;
      setTimeout(waitSb, 250);
    })();
    setTimeout(ask, 4500);
    setTimeout(tick, 900);
    setInterval(tick, 1200);
    setInterval(hookFns, 5000);
    window.__g65 = { state: function () { return { isSub: isSub, cat: cat === FALLBACK ? 'fallback' : (cat ? 'live' : null), view: view, fails: fails }; }, paint: paint };
  } catch (e) {}
})();
