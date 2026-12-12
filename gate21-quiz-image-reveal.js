/* gate21-quiz-image-reveal.js — صورة الشكل تظهر بعد الإجابة، مش وقت الحل.
   ليه: صورة الكتاب فوق السؤال كانت بتدي الإجابة قبل ما الطالب يحل.
   إيه: بيلفّ renderQuiz و pickAns (نفس نمط gate20) وبيتحكم في إظهار صندوق #g20img:
   - سؤال متعلّم إن صورته شرح (kind = 'figq'، أو عمود image_after = true لو موجود) → الصورة مخفية لحد ما يجاوب، وتظهر مع الشرح.
   - أي سؤال تاني (بما فيهم أسئلة الصور اللي الصورة نفسها هي السؤال) → الصورة زي ما هي من الأول.
   - سؤال مالوش صورة → مفيش أي تغيير (gate20 قافل الصندوق).
   بيشتغل كمان مع الرجوع لسؤال قديم من شريط الأرقام (quiznav) ووضع الإعادة (quiz-best) عن طريق مزامنة خفيفة كل نص ثانية.
   ملف جديد، مفيش أي تعديل على أي ملف موجود.
   الرجوع: امسح سطر <script src="gate21-quiz-image-reveal.js?v=1"></script> من index.html */
(function () {
  if (window.__gate21) return;
  window.__gate21 = 1;

  var WRAP = 'g20img';

  function $(id) { return document.getElementById(id); }

  function cur() {
    try {
      if (typeof quizIdx === 'number' && typeof quizList !== 'undefined' && quizList &&
          quizIdx >= 0 && quizIdx < quizList.length) return quizList[quizIdx];
    } catch (e) {}
    return null;
  }

  /* الصورة شرح؟ (تتأخر للإجابة) */
  function isFigure(q) {
    if (!q) return false;
    try {
      if (q.image_after === true || q.image_after === 'true' || q.image_after === 1) return true;
    } catch (e) {}
    var k = String(q.kind || '').trim().toLowerCase();
    return k === 'figq' || k === 'figure' || k === 'after';
  }

  function answered() {
    try { return quizAnswered === true; } catch (e) { return false; }
  }

  function sync() {
    var box = $(WRAP);
    if (!box) return;
    var q = cur();
    if (!q) return;
    if (!String(q.image_url || '').trim()) return;          // مفيش صورة: سيب gate20 يتصرف
    var show = !isFigure(q) || answered();
    var want = show ? 'block' : 'none';
    if (box.style.display !== want) box.style.display = want;
  }

  function wrapRender() {
    if (typeof window.renderQuiz !== 'function') return false;
    if (window.renderQuiz.__g21) return true;
    var orig = window.renderQuiz;
    var fn = function () {
      var r = orig.apply(this, arguments);
      try { sync(); } catch (e) {}
      return r;
    };
    fn.__g21 = 1;
    window.renderQuiz = fn;
    return true;
  }

  function wrapPick() {
    if (typeof window.pickAns !== 'function') return false;
    if (window.pickAns.__g21) return true;
    var orig = window.pickAns;
    var fn = function () {
      var r = orig.apply(this, arguments);
      try { sync(); setTimeout(sync, 0); setTimeout(sync, 250); } catch (e) {}
      return r;
    };
    fn.__g21 = 1;
    window.pickAns = fn;
    return true;
  }

  function boot() {
    var okR = wrapRender(), okP = wrapPick();
    return okR && okP;
  }

  if (!boot()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (boot() || ++tries > 200) clearInterval(iv);
    }, 200);
  }

  /* مزامنة خفيفة: تغطي الرجوع لسؤال متجاوب من شريط الأرقام ووضع الإعادة.
     setInterval مش MutationObserver — عشان مايحصلش لفّ على نفس الشجرة (درس gate11) */
  setInterval(function () {
    try {
      var p = $('quizPlay');
      if (p && !p.classList.contains('hidden')) sync();
    } catch (e) {}
  }, 500);
})();
