/* gate8-play.js — the free lesson opens in the app's own player, not a look-alike.
   Why: a subscriber solves a lesson in the app's own screen (#quizPlay, drawn by renderQuiz/pickAns
   in app2.js). The free lesson used to open in a separate overlay, so the card, the counter,
   صح/غلط, الشرح, the ending and the best-score line all looked different.
   This file hands the free lesson to that same player: same screen, same buttons, same wording,
   same ending. No edits to any app file.
   Undo: delete <script src="gate8-play.js?v=1"></script> from index.html (gate8 falls back to its own overlay). */
(function () {
  if (window.__FC_PLAY) return;

  var FREE = null;          // {subject, lesson, qs} while the free lesson is open
  var armed = false;

  function $(id) { return document.getElementById(id); }

  function iconOf(subject) {
    try { if (typeof subjIcon === 'function') { var i = subjIcon(subject); if (i) return i; } } catch (e) {}
    return '📘';
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function mkId(subject, lesson, i) { return 'fc:' + subject + '|' + lesson + '|' + i; }

  // one id per question of the subject, so the app's own line «نتيجتك في المادة: x / y»
  // counts exactly the way it counts for a subscriber
  function fillAll(subject, lesson, qs, catalog) {
    var all = [], subj = null;
    ((catalog && catalog.subjects) || []).forEach(function (s) { if (s.subject === subject) subj = s; });
    if (subj) {
      (subj.lessons || []).forEach(function (L) {
        var n = (L.lesson === lesson) ? qs.length : (L.n || 0);
        for (var i = 0; i < n; i++) {
          all.push({ id: mkId(subject, L.lesson, i), subject: subject, lesson: L.lesson, icon: subj.icon || '📘' });
        }
      });
    } else {
      for (var k = 0; k < qs.length; k++) {
        all.push({ id: mkId(subject, lesson, k), subject: subject, lesson: lesson, icon: '📘' });
      }
    }
    quizAll = all;
    if (!quizMine) quizMine = {};
  }

  // a non-subscriber has no row to save an answer to, so the app's save call is a quiet no-op here.
  // (a subscriber never reaches this file: gate8 stops for them before any of this.)
  function armNoSave() {
    if (armed || typeof sb === 'undefined' || !sb || !sb.from) return;
    var real = sb.from.bind(sb);
    sb.from = function (table) {
      var api = real(table);
      if (table === 'quiz_answers' && api && api.upsert) {
        api.upsert = function () { return Promise.resolve({ data: null, error: null }); };
      }
      return api;
    };
    armed = true;
  }

  function go(retry) {
    if (!FREE) return;
    var subject = FREE.subject, lesson = FREE.lesson;
    var scope = FREE.qs.map(function (q, i) {
      return { id: mkId(subject, lesson, i), subject: subject, lesson: lesson,
               question: q.question, options: q.options, answer: q.answer, explanation: q.explanation };
    });
    quizSubject = subject;
    quizLessonKey = lesson;
    quizRetry = !!retry;
    sessOk = 0; sessN = 0;
    quizList = quizRetry ? scope.slice() : scope.filter(function (q) { return !(q.id in quizMine); });
    if (!quizRetry && quizList.length === 0) { quizRetry = true; quizList = scope.slice(); }
    if (quizRetry) shuffle(quizList);
    quizIdx = 0;
    var les = $('quizLessons'); if (les) les.classList.add('hidden');
    var play = $('quizPlay'); if (play) play.classList.remove('hidden');
    var t = $('quizSubjTitle');
    if (t) t.textContent = iconOf(subject) + ' ' + subject + ' › ' + lesson + (quizRetry ? ' 🔁' : '');
    renderQuiz();
  }

  function backToCatalog() {
    FREE = null;
    var play = $('quizPlay'); if (play) play.classList.add('hidden');
    var les = $('quizLessons'); if (les) les.classList.add('hidden');
  }

  // the app shows a lesson's questions oldest first; free_samples_v1 sends them in another order,
  // so line them up here and the counter and the order match a subscriber's exactly
  function byCreated(list) {
    return list.slice().sort(function (a, b) {
      var x = (a && a.created_at) ? String(a.created_at) : '';
      var y = (b && b.created_at) ? String(b.created_at) : '';
      if (x === y) return 0;
      if (!x) return 1;
      if (!y) return -1;
      return x < y ? -1 : 1;
    });
  }

  window.__FC_PLAY = function (subject, lesson, qs, catalog) {
    if (!qs || !qs.length) return;
    armNoSave();
    FREE = { subject: subject, lesson: lesson, qs: byCreated(qs) };
    fillAll(subject, lesson, qs, catalog);
    go(false);
  };

  // the ending's «🔁 أعيد الحل من الأول» calls the app's startLesson; send it back here
  // while the free lesson is the one open
  function hookStart() {
    if (typeof window.startLesson !== 'function' || window.startLesson.__fcHooked) return true;
    var orig = window.startLesson;
    var wrapped = function (lesson, retry) {
      if (FREE && quizSubject === FREE.subject && (lesson === FREE.lesson || lesson === null)) return go(retry);
      return orig.apply(this, arguments);
    };
    wrapped.__fcHooked = 1;
    window.startLesson = wrapped;
    return true;
  }
  // «⬅️ رجوع للدروس» under the player goes back to the catalog, not to the app's own list
  function hookBack() {
    if (typeof window.renderLessons !== 'function' || window.renderLessons.__fcHooked) return true;
    var orig = window.renderLessons;
    var wrapped = function (name) {
      if (FREE && name === FREE.subject) { backToCatalog(); return; }
      return orig.apply(this, arguments);
    };
    wrapped.__fcHooked = 1;
    window.renderLessons = wrapped;
    return true;
  }
  function hookAll() { return hookStart() && hookBack(); }
  if (!hookAll()) {
    var t = setInterval(function () { if (hookAll()) clearInterval(t); }, 40);
    setTimeout(function () { clearInterval(t); }, 15000);
  }
})();
