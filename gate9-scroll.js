/* gate9-scroll.js — the content box scrolls inside itself; the header and the bottom bar stay put.
   Why: the non-subscriber's questions tab is drawn by gate8 inside #quizScreen. The app's own CSS makes
   that box flex, and gate8's catalog is taller than the screen (a subject with 11 lessons is 1117px on a
   390x844 phone), so the list could not be reached at all — the page itself is locked at 100dvh with
   overflow hidden. This file only gives that box its own scrollbar. Nothing about the look changes.
   New file, no edits to any app file.
   Undo: delete <script src="gate9-scroll.js?v=1"></script> from index.html */
(function () {
  if (window.__gate9) return;
  window.__gate9 = 1;
  var css = [
    /* the catalog scrolls in its own box */
    '#quizScreen>#fcQuiz.on{display:flex;flex-direction:column;flex:1 1 0;min-height:0;',
    'overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-bottom:10px}',
    '#quizScreen>#fcQuiz.on>.card{flex:0 0 auto}',
    /* the same for the files tab and the study/chat lists if their own box ever overflows */
    '#filesScreen>div:not(.hidden),#chatScreen>div:not(.hidden),#campScreen>div:not(.hidden){min-height:0}'
  ].join('');
  function add() {
    if (document.getElementById('gate9-scroll')) return;
    var s = document.createElement('style');
    s.id = 'gate9-scroll';
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  add();
  setTimeout(add, 500);
})();
