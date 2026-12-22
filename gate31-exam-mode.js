/* gate31-exam-mode.js — «امتحان» جوه تاب الأسئلة.
   إيه:
     • زرار «⏱️ امتحان» صغير تحت «إعادة الحل من الأول» و«حسّن درجتك» في كل درس وفي «كل الدروس».
     • دوسة واحدة عليه تبدأ نفس الدرس في مود الامتحان: عدّاد تنازلي للمدة كلها = عدد الأسئلة × دقيقة
       (الطالب مش بيحددها)، وشريط «سؤال ن من م»، ومفيش أي صح/غلط ولا تفسير أثناء الحل.
     • زرار «تسليم الآن» بيظهر بعد نص الوقت، والتسليم فوري. ولو الوقت خلص بيتسلّم لوحده.
     • شاشة نتيجة في الآخر: صح/غلط/فاضي + الوقت اللي خده + أول سؤال بالإجابة الصح والتفسير.
     • «إعادة الحل من الأول» و«حسّن درجتك» وquiz-best زي ما هما — الامتحان بيكتب الإجابات صف واحد
       صف واحد عشان حماية الدرجة بتاعت التحسين تفضل شغالة على كل سؤال.
   طريقة الشغل: بيلف دوال المحرك الموجودة (renderQuiz / pickAns / nextQ / startLesson) من غير تعديل أي ملف قديم.
   الرجوع: امسح سطر <script src="gate31-exam-mode.js?v=1"></script> من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate31) return;
    window.__gate31 = 1;

    var FAST = !!window.__G31_FAST;          // وضع تجربة بس: ثانية مكان الدقيقة
    var $ = function (id) { return document.getElementById(id); };

    var st = null;            // حالة امتحان شغال
    var wantExam = false;     // الدوسة الجاية على startLesson جاية من زرار «امتحان»
    var orig = {};
    var hooked = false;
    var lastPaint = '';

    function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
    function mmss(sec) {
      sec = Math.max(0, Math.round(sec));
      var m = Math.floor(sec / 60), s = sec % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }
    function shown(el) { return el && !el.classList.contains('hidden'); }

    function css() {
      if ($('g31Style')) return;
      var s = document.createElement('style');
      s.id = 'g31Style';
      s.textContent = [
        '.g31exam{width:100%;margin-top:6px;padding:8px;font-family:inherit;font-size:.76rem;font-weight:700;',
        'border:1px solid rgba(251,191,36,.55);background:rgba(251,191,36,.10);color:#fde68a;border-radius:12px;cursor:pointer}',
        'html.xl .g31exam{background:rgba(251,191,36,.18);color:#7c2d12;border-color:rgba(180,83,9,.45)}',
        '#g31Bar{display:none;align-items:center;justify-content:space-between;gap:8px;background:rgba(15,12,60,.62);',
        'border:1px solid rgba(251,191,36,.38);border-radius:13px;padding:8px 11px;margin:0 0 10px}',
        '#g31Bar.on{display:flex}',
        '#g31Bar .cl{font-family:ui-monospace,Menlo,monospace;font-size:1.05rem;font-weight:800;color:#fbbf24;letter-spacing:1px}',
        '#g31Bar .cl.low{color:#f87171}',
        '#g31Bar .qn{font-size:.76rem;color:#c4b5fd;font-weight:800}',
        '#g31Sub{background:rgba(244,63,94,.18);border:1px solid rgba(244,63,94,.55);color:#fda4af;border-radius:10px;',
        'padding:5px 10px;font-size:.72rem;font-weight:800;font-family:inherit;display:none}',
        '#g31Sub.on{display:inline-block}',
        '#g31Res{position:fixed;inset:0;z-index:99985;background:#150f3d;overflow-y:auto;padding:16px 14px 24px;direction:rtl}',
        '#g31Res .in{max-width:480px;margin:0 auto}',
        '#g31Res h3{font-size:1.1rem;color:#fde68a;text-align:center;margin:4px 0 12px}',
        '#g31Res .st{display:flex;gap:8px;margin-bottom:10px}',
        '#g31Res .st div{flex:1;text-align:center;border-radius:14px;padding:10px 6px;border:1px solid}',
        '#g31Res .st b{display:block;font-size:1.3rem;line-height:1.25}',
        '#g31Res .st span{font-size:.7rem}',
        '#g31Res .ok{background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.45);color:#86efac}',
        '#g31Res .bad{background:rgba(244,63,94,.15);border-color:rgba(244,63,94,.45);color:#fda4af}',
        '#g31Res .skip{background:rgba(148,163,184,.15);border-color:rgba(148,163,184,.4);color:#cbd5e1}',
        '#g31Res .tm{display:flex;justify-content:space-between;background:rgba(15,12,60,.62);border:1px solid rgba(196,181,253,.22);',
        'border-radius:12px;padding:9px 12px;font-size:.8rem;color:#c4b5fd;margin-bottom:12px}',
        '#g31Res .rev{background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.22);border-radius:16px;padding:12px}',
        '#g31Res .qq{font-size:.9rem;line-height:1.85;margin-bottom:9px;unicode-bidi:plaintext}',
        '#g31Res .ans{font-size:.84rem;line-height:1.7;background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.45);',
        'border-radius:12px;padding:8px 10px;color:#bbf7d0;unicode-bidi:plaintext}',
        '#g31Res .ex{margin-top:9px;font-size:.8rem;line-height:1.9;color:#ddd6fe;background:rgba(99,102,241,.16);',
        'border-radius:12px;padding:9px 10px;border:1px solid rgba(129,140,248,.35);unicode-bidi:plaintext}',
        '#g31Res .ex b{color:#fde68a}',
        '#g31Res .row{display:flex;gap:8px;margin-top:12px}',
        '#g31Res .row button{flex:1;padding:13px;border-radius:14px;font-weight:800;font-size:.92rem;border:0;font-family:inherit}',
        '#g31Res .row .a{background:rgba(255,255,255,.1);color:#e2e8f0;border:1px solid rgba(255,255,255,.16)}',
        '#g31Res .row .b{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b}'
      ].join('');
      document.head.appendChild(s);
    }

    /* ---------- زرار «امتحان» تحت كل درس ---------- */
    function subjectLessonNames() {
      try {
        var subj = (typeof quizSubject !== 'undefined') ? quizSubject : '';
        var set = {};
        (typeof quizAll !== 'undefined' && quizAll ? quizAll : []).forEach(function (q) {
          if ((q.subject || 'عام') === subj) set[q.lesson || 'عام'] = 1;
        });
        return Object.keys(set).sort(function (x, y) { return x.localeCompare(y, 'ar', { numeric: true }); });
      } catch (e) { return []; }
    }

    function cardKey(w, names) {
      var txt = String(w.textContent || '');
      if (!txt) return undefined;
      if (txt.indexOf('كل الدروس') > -1) return null;          // كارت «كل الدروس» = كل دروس المادة
      var best = undefined;
      (names || []).forEach(function (n) {
        if (n && txt.indexOf(n) > -1 && (best === undefined || n.length > best.length)) best = n;
      });
      return best;
    }

    function addExamButtons() {
      var list = $('lessList');
      if (!list || !shown($('quizLessons'))) return;
      var names = subjectLessonNames();
      var wraps = [].slice.call(list.children);
      wraps.forEach(function (w) {
        if (!w || !w.querySelector) return;
        if (w.querySelector('.g31exam')) return;
        var key = cardKey(w, names);
        if (key === undefined) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g31exam';
        b.textContent = '⏱️ امتحان';
        b.onclick = function (ev) {
          try { ev.stopPropagation(); } catch (e) {}
          wantExam = true;
          try { startLesson(key, true); } catch (e) { wantExam = false; }
        };
        w.appendChild(b);
      });
    }

    /* ---------- شريط العداد ---------- */
    function ensureBar() {
      var host = $('quizPlay');
      if (!host) return null;
      var bar = $('g31Bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'g31Bar';
        bar.innerHTML = '<div style="display:flex;align-items:center;gap:7px">'
          + '<span style="font-size:13px">⏱️</span><span class="cl" id="g31Clock">00:00</span></div>'
          + '<div style="display:flex;align-items:center;gap:8px">'
          + '<span class="qn" id="g31Qn"></span>'
          + '<button type="button" id="g31Sub">تسليم الآن</button></div>';
        var q = $('quizQ');
        if (q && q.parentNode === host) host.insertBefore(bar, q);
        else host.insertBefore(bar, host.firstChild);
        $('g31Sub').onclick = function () { submit(true); };
      }
      return bar;
    }

    function paintBar() {
      var bar = ensureBar();
      if (!bar) return;
      var on = !!(st && st.running);
      bar.classList.toggle('on', on);
      if (!on) return;
      var left = Math.max(0, st.endsAt - Date.now()) / 1000;
      var sig = mmss(left) + '|' + st.idx + '|' + (left <= st.total / 2);
      if (sig === lastPaint) return;
      lastPaint = sig;
      var cl = $('g31Clock'), qn = $('g31Qn'), sb = $('g31Sub');
      if (cl) { cl.textContent = mmss(left); cl.classList.toggle('low', left <= 10); }
      if (qn) qn.textContent = 'سؤال ' + Math.min(st.idx + 1, st.list.length) + ' من ' + st.list.length;
      if (sb) sb.classList.toggle('on', left <= st.total / 2);
    }

    /* ---------- الامتحان ---------- */
    function startExam() {
      var list = (typeof quizList !== 'undefined' && Array.isArray(quizList)) ? quizList : [];
      if (!list.length) { st = null; return; }
      var total = FAST ? Math.max(4, Math.round(list.length * 0.2)) : list.length * 60;
      st = {
        list: list.slice(), idx: 0, total: total,
        endsAt: Date.now() + total * 1000, startedAt: Date.now(),
        picks: {}, running: true
      };
      lastPaint = '';
      var exp = $('quizExp'); if (exp) exp.textContent = '';
      paintBar();
    }

    function results(o) {
      var used = Math.min(st.total, Math.round((Date.now() - st.startedAt) / 1000));
      var first = st.list[0] || {};
      var opts = Array.isArray(first.options) ? first.options : [];
      var ansTxt = opts[first.answer] != null ? opts[first.answer] : '';
      var old = $('g31Res'); if (old) old.remove();
      var el = document.createElement('div');
      el.id = 'g31Res';
      el.innerHTML = '<div class="in">'
        + '<h3>نتيجة الامتحان</h3>'
        + '<div class="st">'
        + '<div class="ok"><b>' + o.ok + '</b><span>صح</span></div>'
        + '<div class="bad"><b>' + o.bad + '</b><span>غلط</span></div>'
        + '<div class="skip"><b>' + o.skip + '</b><span>فاضي</span></div>'
        + '</div>'
        + '<div class="tm"><span>الوقت اللي خدته</span><span dir="ltr" style="font-family:ui-monospace,monospace;color:#fbbf24;font-weight:800">'
        + mmss(used) + ' / ' + mmss(st.total) + '</span></div>'
        + '<div class="rev"><div class="qq">' + esc(first.question) + '</div>'
        + '<div class="ans">الإجابة الصح: ' + esc(ansTxt) + '</div>'
        + (first.explanation ? '<div class="ex"><b>ليه دي الصح:</b> ' + esc(first.explanation) + '</div>' : '')
        + '</div>'
        + '<div class="row"><button type="button" class="a" id="g31Back">كل الأسئلة</button>'
        + '<button type="button" class="b" id="g31Again">امتحان تاني</button></div>'
        + '</div>';
      document.body.appendChild(el);
      $('g31Back').onclick = function () { el.remove(); };
      $('g31Again').onclick = function () {
        el.remove();
        wantExam = true;
        try { startLesson(quizLessonKey, true); } catch (e) {}
      };
    }

    function submit() {
      if (!st || !st.running) return;
      st.running = false;
      var bar = $('g31Bar'); if (bar) bar.classList.remove('on');
      var ok = 0, bad = 0, skip = 0, rows = [];
      st.list.forEach(function (q, i) {
        var p = st.picks[i];
        if (p === undefined || p === null) { skip++; return; }
        var good = (p === q.answer);
        if (good) ok++; else bad++;
        rows.push({ qid: q.id, nickname: (typeof nick !== 'undefined' ? nick : ''), correct: good });
        try { quizMine[q.id] = good; } catch (e) {}
      });
      try { sessN += (ok + bad); sessOk += ok; } catch (e) {}
      // صف واحد صف واحد: كده حماية الدرجة بتاعت «التحسين» بتشتغل على كل سؤال زي العادي
      window.__g31dbg = { rows: rows.length, nick: (typeof nick !== 'undefined' ? String(nick) : 'undef') };
      rows.forEach(function (r) {
        try {
          Promise.resolve(sb.from('quiz_answers').upsert(r, { onConflict: 'qid,nickname' }))
            .then(function () {}, function (e) { window.__g31dbg.err = String(e); });
        } catch (e) { window.__g31dbg.throw = String(e); }
      });
      if (rows.length) {
        setTimeout(function () { try { if (typeof loadQuizBoard === 'function') loadQuizBoard(); } catch (e) {} }, 600);
      }
      results({ ok: ok, bad: bad, skip: skip });
    }

    function tick() {
      if (!st || !st.running) return;
      if (Date.now() >= st.endsAt) { submit(); return; }
      paintBar();
    }

    /* ---------- لف دوال المحرك ---------- */
    function hook() {
      if (hooked) return true;
      if (typeof renderQuiz !== 'function' || typeof pickAns !== 'function' || typeof startLesson !== 'function') return false;
      orig.renderQuiz = renderQuiz;
      orig.pickAns = pickAns;
      orig.nextQ = (typeof nextQ === 'function') ? nextQ : null;
      orig.startLesson = startLesson;

      window.startLesson = function () {
        var exam = wantExam;
        wantExam = false;
        st = null; lastPaint = '';
        var bar = $('g31Bar'); if (bar) bar.classList.remove('on');
        var r = orig.startLesson.apply(this, arguments);
        if (exam) setTimeout(function () { if (!st) startExam(); }, 40);
        return r;
      };

      window.renderQuiz = function () {
        var r = orig.renderQuiz.apply(this, arguments);
        try {
          if (st && st.running) {
            if (typeof quizIdx !== 'undefined' && quizIdx >= st.list.length) { submit(); return r; }
            var exp = $('quizExp'); if (exp) exp.textContent = '';
            paintBar();
          }
        } catch (e) {}
        return r;
      };

      window.pickAns = function (i, btn) {
        if (!st || !st.running) return orig.pickAns.apply(this, arguments);
        if (typeof quizAnswered !== 'undefined' && quizAnswered) return;
        try { quizAnswered = true; } catch (e) {}
        st.picks[st.idx] = i;
        var btns = $('quizOpts') ? $('quizOpts').querySelectorAll('button') : [];
        [].forEach.call(btns, function (b) { b.style.opacity = '0.6'; });
        if (btn) { btn.style.opacity = '1'; btn.style.outline = '2px solid #818cf8'; }
        var exp = $('quizExp'); if (exp) exp.textContent = '';
        var nx = $('quizNext'); if (nx) nx.classList.remove('hidden');
        paintBar();
      };

      window.nextQ = function () {
        if (st && st.running) {
          st.idx = Math.min(st.idx + 1, st.list.length);
          try { quizIdx = st.idx; } catch (e) {}
          try { renderQuiz(); } catch (e) {}
          if (st.idx >= st.list.length) submit();
          return;
        }
        if (orig.nextQ) return orig.nextQ.apply(this, arguments);
      };

      hooked = true;
      return true;
    }

    var pending = false;
    function schedulePaint() {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; addExamButtons(); }, 200);
    }

    function boot() {
      css();
      if (!hook()) { setTimeout(boot, 250); return; }
      addExamButtons();
      setInterval(tick, 500);
      setInterval(addExamButtons, 1500);
      try {
        new MutationObserver(function () { if ($('lessList')) schedulePaint(); })
          .observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { window.__g31err = String(e && e.message || e); }
})();
