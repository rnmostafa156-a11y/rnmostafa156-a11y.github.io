/* gate8-play.js — the free lesson opens in the app's own player, not a look-alike.
   Why: a subscriber solves a lesson in the app's own screen (#quizPlay, drawn by startLesson/renderQuiz/
   pickAns in app2.js). The free lesson used to open in a separate overlay, so the card, the counter,
   صح/غلط, الشرح, the ending and the best-score line all looked different.
   How: this file only fills the app's own data (quizAll + the lesson's questions) and then calls the
   app's own startLesson. Everything the student sees is drawn by the app itself, so it matches a
   subscriber's screen by construction.
   New file, no edits to any app file.
   Undo: delete <script src="gate8-play.js?v=1"></script> from index.html (gate8 falls back to its own overlay). */
(function () {
  if (window.__FC_PLAY) return;

  var FREE = null;          // {subject, lesson, rows} while the free lesson is open
  var armed = false;

  function $(id) { return document.getElementById(id); }
  function mkId(subject, lesson, i) { return 'fc:' + subject + '|' + lesson + '|' + i; }

  // the app shows a lesson's questions oldest first; free_samples_v1 sends them in another order,
  // so line them up here (ties keep their order) and the counter and the order match a subscriber's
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

  function origStart() {
    var f = window.__FC_ORIG_START || window.startLesson;
    return f;
  }

  function start(retry) {
    if (!FREE) return;
    var rows = FREE.rows;
    var all = rows.slice();
    var subj = null;
    ((FREE.catalog && FREE.catalog.subjects) || []).forEach(function (s) { if (s.subject === FREE.subject) subj = s; });
    if (subj) {
      (subj.lessons || []).forEach(function (L) {
        if (L.lesson === FREE.lesson) return;
        for (var i = 0; i < (L.n || 0); i++) {
          all.push({ id: mkId(FREE.subject, L.lesson, i), subject: FREE.subject, lesson: L.lesson, icon: subj.icon || '📘' });
        }
      });
    }
    quizAll = all;                     // the whole subject, so the app's own score line counts right
    if (!quizMine) quizMine = {};
    quizSubject = FREE.subject;
    origStart()(FREE.lesson, !!retry); // the app's own player does the rest
  }

  function backToCatalog() {
    FREE = null;
    var play = $('quizPlay'); if (play) play.classList.add('hidden');
    var les = $('quizLessons'); if (les) les.classList.add('hidden');
  }

  window.__FC_PLAY = function (subject, lesson, qs, catalog) {
    if (!qs || !qs.length) return;
    armNoSave();
    var rows = byCreated(qs).map(function (q, i) {
      return { id: q.id || mkId(subject, lesson, i), subject: q.subject || subject, lesson: q.lesson || lesson,
               question: q.question, options: q.options, answer: q.answer, explanation: q.explanation,
               icon: q.icon, created_at: q.created_at };
    });
    FREE = { subject: subject, lesson: lesson, rows: rows, catalog: catalog };
    start(false);
  };

  // the ending's «🔁 أعيد الحل من الأول» calls the app's startLesson; send it back here
  // while the free lesson is the one open
  function hookStart() {
    if (typeof window.startLesson !== 'function' || window.startLesson.__fcHooked) return true;
    window.__FC_ORIG_START = window.startLesson;
    var wrapped = function (lesson, retry) {
      if (FREE && quizSubject === FREE.subject && (lesson === FREE.lesson || lesson === null)) return start(retry);
      return window.__FC_ORIG_START.apply(this, arguments);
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
