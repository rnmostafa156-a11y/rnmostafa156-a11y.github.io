/* gate63-kb-sheet.js — يخلّي شاشة قسم «اليوزرات» تمشي مع كيبورد الموبايل
   المشكلة اللي بيحلها:
   #unSheet معمول بـposition:fixed;inset:0، والقياس ده على الـlayout viewport.
   لما الكيبورد يفتح، اللي بيصغر على الموبايل هو الـvisual viewport بس (أندرويد كروم
   و iOS)، فالشيت بيفضل بطوله الكامل، والخانة اللي بتتكتب فيها بتقع ورا الكيبورد،
   والمتصفح يحاول يزوّم الشاشة كلها لفوق عشان تبان → «الشاشة بتطلع من الكيبورد لوحدها».
   اللي بيعمله:
   • لما المساحة الظاهرة تصغر (الكيبورد فتح) → ارتفاع الشيت = المساحة الظاهرة بالظبط.
   • الخانة اللي واخدة الفوكس تتزوّم جوه الشيت لو طلعت بره المساحة الظاهرة.
   • الكيبورد يقفل → الشيت يرجع زي ما كان بالحرف (مفيش أي ستايل بيفضل ثابت).
   آمن: مفيش أي تغيير في الشكل ولا في أي قسم تاني، ولو المتصفح مش بيدعم
   visualViewport بيسكت خالص. للرجوع: امسح سطر
   <script src="gate63-kb-sheet.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__kbSheet) return;
  window.__kbSheet = 1;

  var SHEETS = ['#unSheet'];     /* أي شيت تاني بنفس المشكلة: ضيف الـid هنا */

  function openSheet() {
    for (var i = 0; i < SHEETS.length; i++) {
      var e = document.querySelector(SHEETS[i]);
      if (e && getComputedStyle(e).display !== 'none') return e;
    }
    return null;
  }

  function fit() {
    var s = openSheet();
    if (!s) return;
    var vv = window.visualViewport;
    var h = vv ? Math.round(vv.height) : window.innerHeight;
    var top = vv ? Math.round(vv.offsetTop) : 0;
    var shrunk = (h < window.innerHeight - 60) || top > 0;

    if (shrunk) {
      if (s.style.height !== h + 'px') s.style.height = h + 'px';
      if (s.style.top !== top + 'px') s.style.top = top + 'px';
      if (s.style.bottom !== 'auto') s.style.bottom = 'auto';
      s.setAttribute('data-kb', '1');
    } else if (s.getAttribute('data-kb')) {
      s.removeAttribute('data-kb');
      s.style.height = ''; s.style.top = ''; s.style.bottom = '';
    }

    var a = document.activeElement;
    if (!a || !s.contains(a) || !a.getBoundingClientRect) return;
    var r = a.getBoundingClientRect();
    if (r.bottom > top + h - 10 || r.top < top + 10) {
      try { a.scrollIntoView({ block: 'center' }); }
      catch (e) { try { a.scrollIntoView(); } catch (e2) {} }
    }
  }

  var t = null;
  function soon() { if (t) clearTimeout(t); t = setTimeout(fit, 90); }

  window.addEventListener('resize', soon);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', soon);
    window.visualViewport.addEventListener('scroll', soon);
  }
  document.addEventListener('focusin', function () { setTimeout(fit, 260); }, true);
  document.addEventListener('focusout', soon, true);
  setInterval(fit, 1500);      /* احتياطي لو الأحداث مشتغلتش على متصفح قديم */

  window.__kbFit = fit;
})();
