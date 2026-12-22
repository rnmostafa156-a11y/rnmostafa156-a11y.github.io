/* quiz-best.js — ميزة التحسين والأخذ بأفضل درجة (ملف جديد مستقل، مش بيعدّل أي ملف موجود).
   بيعمل ٣ حاجات:
   1) ما يخليش درجة العضو تنزل: لو سؤال متسجل صح، إجابة غلط في إعادة الحل مش بتمسحها.
   2) بيوريه «أفضل نتيجة ليك» (كل سؤال اتحل صح مرة يبقى محسوب).
   3) بيضيف زر «🎯 حسّن درجتك» جوه كل درس: يعيد الأسئلة اللي جاوبها غلط بس.
   لو أي حاجة فشلت بيسيب التطبيق زي ما هو. لإلغاء: امسح سطر <script src="quiz-best.js"></script> من index.html */
(function () {
  'use strict';
  if (window.__quizBest) return;
  window.__quizBest = 1;

  var bestCache = { at: 0, nick: '', text: '', ok: 0, n: 0, total: 0 };

  function client() {
    var c = null;
    try { if (typeof sb !== 'undefined' && sb) c = sb; } catch (e) {}
    if (!c) c = window.sb || null;
    return c;
  }
  function $(id) { return document.getElementById(id); }
  function myNick() {
    try { if (typeof nick !== 'undefined' && nick) return nick; } catch (e) {}
    try { return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; }
  }
  function shown(el) { return el && !el.classList.contains('hidden'); }

  /* ---------- 1) حماية الدرجة: عمر ما بنكتب correct=false على سؤال متسجل صح ---------- */
  function installGuard() {
    var c = client();
    if (!c || typeof c.from !== 'function' || c.__bestGuard) return;
    var orig = c.from.bind(c);
    c.from = function (table) {
      var q = orig(table);
      if (table !== 'quiz_answers' || !q || typeof q.upsert !== 'function') return q;
      var up = q.upsert.bind(q);
      q.upsert = function (rows, opts) {
        var r = Array.isArray(rows) ? rows[0] : rows;
        if (!r || r.correct !== false || !r.qid || !r.nickname) return up(rows, opts);
        return Promise.resolve(orig('quiz_answers').select('qid,correct').eq('nickname', r.nickname).eq('qid', r.qid).limit(1))
          .then(function (res) {
            var ex = res && res.data && res.data[0];
            if (ex && ex.correct === true) {   /* بنسيب أحسن درجة */
              try {
                if (typeof quizMine !== 'undefined' && quizMine) quizMine[r.qid] = true;
                var sc = document.getElementById('quizScore');
                if (sc && typeof subjScore === 'function') sc.textContent = subjScore();
                var exEl = document.getElementById('quizExp');
                if (exEl) exEl.textContent = (exEl.textContent || '') + ' — السؤال ده محسوب ليك صح من قبل، فدرجتك الأحسن محفوظة.';
              } catch (e) {}
              return { data: null, error: null, kept: true };
            }
            return up(rows, opts);
          }, function () { return up(rows, opts); });
      };
      return q;
    };
    c.__bestGuard = 1;
  }

  /* ---------- 2) أفضل نتيجة من الداتا (مش من الموبايل) ---------- */
  function fetchBest() {
    var c = client(), n = myNick();
    if (!c || !n) return Promise.reject(new Error('no nick'));
    return Promise.all([
      Promise.resolve(c.from('quiz_answers').select('qid,correct,first_correct').eq('nickname', n).limit(5000)),
      Promise.resolve(c.from('quiz_questions').select('id').eq('published', true).limit(3000))
    ]).then(function (r) {
      var rows = (r[0] && r[0].data) || [], qs = (r[1] && r[1].data) || [];
      var seen = {}, okq = {}, ok = 0, n2 = 0;
      rows.forEach(function (a) {
        if (!a.qid) return;
        if (!seen[a.qid]) { seen[a.qid] = 1; n2++; }
        if ((a.correct || a.first_correct) && !okq[a.qid]) { okq[a.qid] = 1; ok++; }
      });
      return { ok: ok, n: n2, total: qs.length, okq: okq };
    });
  }

  function bestLine() {
    if (!bestCache.text) return '';
    var pct = bestCache.n ? Math.round(bestCache.ok * 100 / bestCache.n) : 0;
    return '🏆 أفضل نتيجة ليك: ' + bestCache.ok + ' صح من ' + bestCache.n + ' (' + pct + '٪)' +
      (bestCache.total ? ' · من إجمالي ' + bestCache.total + ' سؤال' : '');
  }

  function paintOverall() {
    var box = $('quizOverall');
    if (!box || !shown($('quizScreen'))) return;
    var n = myNick();
    if (!n) return;
    var fresh = (bestCache.nick === n) && (Date.now() - bestCache.at) < 30000;
    if (!fresh) {
      fetchBest().then(function (b) {
        bestCache = { at: Date.now(), nick: n, ok: b.ok, n: b.n, total: b.total, okq: b.okq, text: '1' };
        paintOverall();
      }).catch(function () {});
      return;
    }
    var el = document.getElementById('qbBestLine');
    if (!el) {
      el = document.createElement('div');
      el.id = 'qbBestLine';
      el.style.cssText = 'margin-top:6px;font-size:.88rem;color:#fde68a;font-weight:700;line-height:1.6';
      box.parentNode.insertBefore(el, box.nextSibling);
    }
    var t = bestLine();
    if (el.textContent !== t) el.textContent = t;
  }

  /* ---------- 3) زر «حسّن درجتك» جوه كل درس ---------- */
  function lessonNames() {
    var les = {};
    try {
      (quizAll || []).forEach(function (q) {
        if ((q.subject || 'عام') !== quizSubject) return;
        var k = q.lesson || 'عام';
        var o = les[k] || (les[k] = 1);
        les[k] = o;
      });
    } catch (e) { return []; }
    return Object.keys(les).sort(function (x, y) { return x.localeCompare(y, 'ar', { numeric: true }); });
  }

  function startImprove(lesson) {
    try {
      var scope = (quizAll || []).filter(function (q) {
        return (q.subject || 'عام') === quizSubject && (lesson === null || (q.lesson || 'عام') === lesson);
      });
      var wrong = scope.filter(function (q) { return (q.id in quizMine) && !quizMine[q.id]; });
      if (!wrong.length) {
        var sc = $('quizScore');
        if (sc) sc.textContent = 'مفيش أسئلة غلط في الدرس ده 🎉 جرّب «إعادة الحل من الأول» لو عايز تحسّن.';
        return;
      }
      quizRetry = true; quizLessonKey = lesson; sessOk = 0; sessN = 0;
      quizList = wrong.slice(); quizIdx = 0;
      $('quizLessons').classList.add('hidden');
      $('quizPlay').classList.remove('hidden');
      $('quizSubjTitle').textContent = '🎯 تحسين: ' + wrong.length + ' سؤال غلط';
      renderQuiz();
    } catch (e) {}
  }

  function addImproveButtons() {
    var list = $('lessList');
    if (!list || !shown($('quizLessons'))) return;
    var names = lessonNames();
    var off = (names.length > 1) ? 1 : 0;
    var wraps = [].slice.call(list.children);
    wraps.forEach(function (w, i) {
      if (!w || !w.querySelector || w.querySelector('.qbImprove')) return;
      var key = (i === 0 && off) ? null : names[i - off];
      if (key === undefined) return;
      var b = document.createElement('button');
      b.className = 'ghost mini qbImprove';
      b.style.cssText = 'width:100%;margin-top:6px;padding:8px';
      b.textContent = '🎯 حسّن درجتك (الغلط بس)';
      b.onclick = function () { startImprove(key); };
      w.appendChild(b);
    });
  }

  /* ---------- 4) آخر المحاولة: جنب نتيجتك، أحسن نتيجة ---------- */
  function endOfRound() {
    var q = $('quizQ');
    if (!q || !shown($('quizPlay'))) return false;
    var t = q.textContent || '';
    if (!t.trim()) return false;
    if (t.indexOf('خلصت') > -1 || t.indexOf('وصلت لآخر الأسئلة') > -1) return true;
    return t.charAt(0) !== '(';
  }

  function paintFinish() {
    var play = $('quizPlay');
    if (!play) return;
    var el = document.getElementById('qbFinish');
    if (!endOfRound()) { if (el) el.remove(); return; }
    var bestPct = null;
    try {
      var sub = (typeof quizSubject !== 'undefined') ? quizSubject : '';
      var les = (typeof quizLessonKey !== 'undefined') ? quizLessonKey : null;
      bestPct = localStorage.getItem('ttt_best_' + sub + '|' + (les === null ? '*' : les));
    } catch (e) {}
    var txt = (bestPct != null ? '🏆 أحسن نتيجة محفوظة للدرس ده: ' + bestPct + '٪\n' : '') +
      (bestLine() || '') + '\nدرجتك مبتنزلش أبدًا: كل سؤال حلته صح مرة يبقى محسوب.';
    if (el && el.textContent === txt) return;
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'qbFinish';
    el.style.cssText = 'margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.45);font-size:.86rem;line-height:1.7;color:#fde68a;text-align:center;white-space:pre-line';
    el.textContent = txt;
    play.appendChild(el);
  }

  function tick() {
    try { installGuard(); } catch (e) {}
    try { paintOverall(); } catch (e) {}
    try { addImproveButtons(); } catch (e) {}
    try { paintFinish(); } catch (e) {}
  }

  tick();
  setInterval(tick, 1200);
})();
