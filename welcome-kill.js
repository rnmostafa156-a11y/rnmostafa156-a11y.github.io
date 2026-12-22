/* welcome-kill.js — بيشيل شاشة الترحيب اللي بتظهر أول ما التطبيق يفتح
   ملف جديد لوحده. مش بيلمس أي ملف قديم.
   لإرجاع شاشة الترحيب: امسح سطر <script src="welcome-kill.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__welcomeKill) return;
  window.__welcomeKill = 1;

  function kill() {
    try {
      var w = document.getElementById('welcomeBox');
      if (w && w.parentNode) w.parentNode.removeChild(w);
    } catch (e) {}
  }

  kill();
  try {
    new MutationObserver(kill).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  var n = 0;
  var t = setInterval(function () {
    kill();
    if (++n > 60) clearInterval(t);
  }, 500);
})();
