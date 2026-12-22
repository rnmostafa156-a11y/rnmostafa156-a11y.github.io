/* gate69-lock-all.js — قفل باقي التطبيق على غير المشترك.
   مقفول لغير المشترك: الشرف، التعليقات، الشات، زر «تقدّمي»،
   وأي محتوى مجاني (أزرار #xFQ/#xFT، شاشة النماذج #freeOv، ومشغّل النماذج __FC_PLAY).
   مفتوح بس: الدخول بالاسم، المعسكر، شاشة الاشتراك وتفعيل الكود، تبويب المساعدة، والإعلانات.
   إزاي: بدون إدخال عناصر جوه كروت التطبيق (CSS + اعتراض الدوسة + لف دالة التشغيل):
     ١) علامة 🔒 على أزرار التابات المقفولة (::after — CSS بس).
     ٢) أي دوسة على تاب مقفول أو زر مجاني أو «تقدّمي» بتفتح شيت الاشتراك الموجود (__lockOpen).
     ٣) __FC_PLAY (اللي بيفتح النماذج المجانية والأسئلة المجانية) بيتحوّل لشيت الاشتراك.
     ٤) لو شاشة النماذج (#freeOv) فتحت بأي طريق، بتتقفل ويتفتح الشيت.
     ٥) مفيش أي إخفاء لشاشات ولا لمس للـDOM غير في الحالة دي.
   المشترك والأدمن: الملف بيسكت خالص (locked=false → مفيش أي تغيير).
   ملاحظة: navFiles وnavQuiz مش هنا — gate48/gate65 قافلينهم خلاص، وgate8 بيمسك
   دوسة navFiles الأول (stopImmediatePropagation) فمفيش فايدة نعترضها.
   ملف جديد مستقل، مفيش أي تعديل على أي ملف قديم، ومفيش أي كتابة في الداتابيز.
   الرجوع: امسح سطر <script src="gate69-lock-all.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate69) return;
    if (typeof document === 'undefined') return;
    window.__gate69 = 1;

    var NAV = ['navHonor', 'navFb', 'navChat'];   /* تابات (المعسكر مفتوح للكل) */
    var EXTRA = ['xPB', 'xFQ', 'xFT'];                        /* أزرار جوه الشاشات */

    function $(id) { return document.getElementById(id); }
    function isLocked() {
      try {
        if (typeof window.__lockDbg === 'function') {
          var d = window.__lockDbg();
          if (d && typeof d.locked === 'boolean') return !!d.locked;
        }
      } catch (e) {}
      return false;
    }
    function openSheet() {
      try {
        if (typeof window.__lockOpen === 'function') { window.__lockOpen(); return true; }
      } catch (e) {}
      return false;
    }

    function css() {
      if ($('g69css')) return;
      var s = document.createElement('style');
      s.id = 'g69css';
      s.textContent = [
        'html.g69lock #navHonor,html.g69lock #navFb,html.g69lock #navChat{position:relative}',
        'html.g69lock #navHonor::after,html.g69lock #navFb::after,html.g69lock #navChat::after{',
        'content:"🔒";position:absolute;top:-4px;left:50%;transform:translateX(-50%);',
        'font-size:9px;line-height:1;pointer-events:none;opacity:.95}',
        'html.g69lock #navHelp{outline:2px solid rgba(251,191,36,.55);border-radius:12px}',
        /* المعسكر مفتوح: نشيل علامة القفل اللي gate48 بيحطها على كل .card */
        'html.g69lock #campScreen::after,html.g69lock #emptyScreen::after,html.g69lock #campScreen .card::after,html.g69lock #emptyScreen .card::after{content:none!important}'
      ].join('');
      document.head.appendChild(s);
    }

    function hit(el, target) {
      try { return !!(el && target && (el === target || el.contains(target))); } catch (e) { return false; }
    }

    function block(ev) {
      try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
      try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e) {}
      openSheet();
    }

    /* اعتراض الدوسة قبل ما التطبيق يشوفها */
    function onClick(ev) {
      if (!isLocked()) return;
      var t = ev.target, i;
      for (i = 0; i < NAV.length; i++) if (hit($(NAV[i]), t)) { block(ev); return; }
      for (i = 0; i < EXTRA.length; i++) if (hit($(EXTRA[i]), t)) { block(ev); return; }
    }

    /* منع فتح النماذج المجانية/الأسئلة المجانية */
    function wrapPlay() {
      try {
        var play = window.__FC_PLAY;
        if (typeof play !== 'function' || play.__g69) return;
        var w = function () {
          if (isLocked()) { openSheet(); return; }
          return play.apply(this, arguments);
        };
        w.__g69 = 1;
        window.__FC_PLAY = w;
      } catch (e) {}
    }

    var last = null;
    function sync() {
      var locked = isLocked();
      if (locked !== last) {
        last = locked;
        try { css(); document.documentElement.classList.toggle('g69lock', locked); } catch (e) {}
      }
      if (!locked) return;
      try { wrapPlay(); } catch (e) {}
      /* شاشة النماذج لو فتحت بأي طريق */
      try {
        var ov = $('freeOv');
        if (ov && ov.parentNode) { ov.parentNode.removeChild(ov); openSheet(); }
      } catch (e) {}
    }

    try { document.addEventListener('click', onClick, true); } catch (e) {}
    setTimeout(sync, 1000);
    setInterval(sync, 1500);

    window.__g69 = { locked: isLocked, open: openSheet, sync: sync };
  } catch (e) {}
})();
