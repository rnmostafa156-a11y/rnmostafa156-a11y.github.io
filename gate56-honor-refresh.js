/* gate56-honor-refresh.js — لوحة الشرف تفضل «لحظية» من غير realtime على quiz_answers.
   ليه: قناة live-honor في app1.js بتعمل subscribe على quiz_answers وmembers؛ وإدخال أي إجابة
   في quiz_answers بيكلّف الـrealtime شغل لكل الأجهزة المتصلة (كان ~٤٧ دقيقة CPU في اليوم).
   إيه: بنشيل الاعتماد على الإشعار اللحظي: لوحة الشرف بتحدّث نفسها كل ٦٠ ثانية — وبس وهي مفتوحة —
   وأول ما تتفتح، وكمان أول ما ترجع للتاب من مكان تاني.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم، ومفيش أي حاجة بتتنفذ وهي اللوحة مقفولة.
   الرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  if (window.__gate56) return;
  window.__gate56 = 1;

  var EVERY = 60000;
  var timer = null;
  var last = 0;

  function $(id) { return document.getElementById(id); }

  function open() {
    var s = $('honorScreen');
    return !!(s && !s.classList.contains('hidden'));
  }

  function refresh(force) {
    try {
      if (!open()) return false;
      if (!force && Date.now() - last < 15000) return false;
      if (typeof window.loadHonor !== 'function') return false;
      last = Date.now();
      window.loadHonor();
      return true;
    } catch (e) { return false; }
  }

  function start() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () { refresh(false); }, EVERY);
  }

  /* أول ما الشاشة تتفتح: تحديث بعد لحظة (بعد ما التطبيق يرسم) */
  function watchScreen() {
    var s = $('honorScreen');
    if (!s || !window.MutationObserver) return;
    try {
      new MutationObserver(function () {
        if (!open()) return;
        setTimeout(function () { refresh(true); }, 700);
      }).observe(s, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  }

  /* أول ما يرجع للتاب: لو اللوحة مفتوحة، حدّث (لو عدّى وقت) */
  document.addEventListener('visibilitychange', function () {
    try { if (!document.hidden) refresh(false); } catch (e) {}
  });

  function boot() {
    start();
    watchScreen();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__gate56 = {
    refresh: refresh,
    every: function (ms) { EVERY = ms; start(); },
    isOpen: open
  };
})();
