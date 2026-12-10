/* gate10-cards.js — the non-subscriber's subjects and lessons look like the app's own tiles.
   Why: gate8 drew them as one wide row after another with a long progress line under each. The app's
   own files tab is a 3-column tile grid (#filesTiles), so the same tiles are used here: same card,
   same colours, same corners, same spacing. A lock replaces the free/open word where it is locked.
   New file, no edits to any app file.
   Undo: delete <script src="gate10-cards.js?v=1"></script> from index.html */
(function () {
  if (window.__gate10) return;
  window.__gate10 = 1;
  var css = [
    '#fcQuiz .fctiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:6px}',
    '#fcQuiz .fctiles>button.subj{margin:0;padding:12px 8px;min-height:96px;display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;text-align:center;gap:2px}',
    '#fcQuiz .fctiles>button.subj .t{font-size:.92rem;line-height:1.35;word-break:break-word}',
    '#fcQuiz .fctiles>button.subj .m{font-size:.7rem;margin-top:4px;opacity:.9}',
    '#fcQuiz .fctiles>button.subj .bar{display:none}',
    '@media (max-width:360px){#fcQuiz .fctiles{grid-template-columns:repeat(2,1fr)}}'
  ].join('');
  function add() {
    if (document.getElementById('gate10-cards')) return;
    var s = document.createElement('style');
    s.id = 'gate10-cards';
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  add();
  setTimeout(add, 600);
})();
