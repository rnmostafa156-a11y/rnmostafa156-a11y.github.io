/* welcome-kill2.js — بيخفي شاشة الترحيب بدل ما يشيلها من الـDOM.
   النسخة القديمة (welcome-kill.js) كانت بتحذف #welcomeBox، فـ document.getElementById('logoW')
   في السطر 288 من index.html كان بيرجع null ويطلع TypeError بيوقف باقي السطر.
   لإرجاع شاشة الترحيب: امسح سطر <script src="welcome-kill2.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__welcomeKill2) return;
  window.__welcomeKill2 = 1;

  var CSS = '#welcomeBox{display:none!important}';

  function inject() {
    try {
      if (document.getElementById('__wk2css')) return;
      var s = document.createElement('style');
      s.id = '__wk2css';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
  }

  function hide() {
    try {
      var w = document.getElementById('welcomeBox');
      if (w) w.style.display = 'none';
    } catch (e) {}
  }

  inject();
  hide();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { inject(); hide(); });
  }
  try {
    new MutationObserver(function () { inject(); hide(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  var n = 0;
  var t = setInterval(function () { inject(); hide(); if (++n > 40) clearInterval(t); }, 250);
})();
