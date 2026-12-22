/* gate63-kb-sheet.js — يخلّي الشيتات الطويلة تمشي مع كيبورد الموبايل
   المشكلة اللي بيحلها:
   الشيت معمول بـposition:fixed;inset:0، والقياس ده على الـlayout viewport.
   لما الكيبورد يفتح، اللي بيصغر على الموبايل هو الـvisual viewport بس (أندرويد كروم
   و iOS)، فالشيت بيفضل بطوله الكامل، والخانة اللي بتتكتب فيها بتقع ورا الكيبورد،
   والمتصفح يحاول يزوّم الشاشة كلها لفوق عشان تبان → «الشاشة بتطلع من الكيبورد لوحدها».
   اللي بيعمله:
   • لما المساحة الظاهرة تصغر (الكيبورد فتح) → ارتفاع الشيت = المساحة الظاهرة بالظبط.
   • الخانة اللي واخدة الفوكس تتزوّم جوه الشيت لو طلعت بره المساحة الظاهرة.
   • الكيبورد يقفل → الشيت يرجع زي ما كان بالحرف (مفيش أي ستايل بيفضل ثابت).
   الشيتات المغطاة: #unSheet (قسم اليوزرات) و #lockSheet (شيت تفعيل الاشتراك).
   آمن: مفيش أي تغيير في الشكل ولا في أي قسم تاني، ولو المتصفح مش بيدعم
   visualViewport بيسكت خالص. للرجوع: امسح سطر
   <script src="gate63-kb-sheet.js?v=2"></script> من index.html
   v2 (١٨ ديسمبر ٢٠٢٦): زوّدنا #lockSheet. الشيت ده جواه صندوق .sh عايز
   max-height كمان وقت الكيبورد، عشان الهيدر وزرار الإغلاق ميطيروش لفوق. */
(function () {
  'use strict';
  if (window.__kbSheet) return;
  window.__kbSheet = 1;

  /* أي شيت تاني بنفس المشكلة: ضيف {sel:'#id', inner:'.الصندوق الداخلي أو null'} هنا */
  var SHEETS = [
    { sel: '#unSheet', inner: null },
    { sel: '#lockSheet', inner: '.sh' }
  ];

  var last = null;                /* آخر شيت ظبطناه (عشان نرجّعه لو اتقفل) */

  function cfgFor(el) {
    for (var i = 0; i < SHEETS.length; i++) {
      try { if (el.matches(SHEETS[i].sel)) return SHEETS[i]; } catch (e) {}
    }
    return null;
  }

  function openSheet() {
    for (var i = 0; i < SHEETS.length; i++) {
      var e = document.querySelector(SHEETS[i].sel);
      if (e && getComputedStyle(e).display !== 'none') return e;
    }
    return null;
  }

  function innerOf(s) {
    var c = cfgFor(s);
    if (!c || !c.inner) return null;
    try { return s.querySelector(c.inner); } catch (e) { return null; }
  }

  function shrink(s, h, top) {
    if (s.style.height !== h + 'px') s.style.height = h + 'px';
    if (s.style.top !== top + 'px') s.style.top = top + 'px';
    if (s.style.bottom !== 'auto') s.style.bottom = 'auto';
    s.setAttribute('data-kb', '1');
    var box = innerOf(s);
    if (!box) return;
    /* الصندوق الداخلي (زي #lockSheet .sh) عنده padding، وmax-height بيقيس المحتوى بس،
       فبنطرح الـpadding عشان الصندوق كله (بالهيدر وزرار الإغلاق) يفضل جوه المساحة الظاهرة */
    var cs = getComputedStyle(box);
    var pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var mh = Math.max(120, h - pad) + 'px';
    if (box.style.maxHeight !== mh) box.style.maxHeight = mh;
  }

  function restore(s) {
    if (!s || !s.getAttribute('data-kb')) return;
    s.removeAttribute('data-kb');
    s.style.height = ''; s.style.top = ''; s.style.bottom = '';
    var box = innerOf(s);
    if (box) box.style.maxHeight = '';
  }

  function fit() {
    var s = openSheet();
    if (last && last !== s) { restore(last); last = null; }   /* شيت اتقفل وهو متظبط */
    if (!s) return;

    var vv = window.visualViewport;
    var h = vv ? Math.round(vv.height) : window.innerHeight;
    var top = vv ? Math.round(vv.offsetTop) : 0;
    var shrunk = (h < window.innerHeight - 60) || top > 0;

    if (shrunk) { shrink(s, h, top); last = s; }
    else { restore(s); if (last === s) last = null; }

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
