/* gate23-blood-icon.js — أيقونة 🩸 لمادة «تمريض بالغين عملي» في تبويب الأسئلة
   ليه: أيقونة المادة بتتقرا من quiz_questions.icon، بس في كذا مكان الأيقونة
   بتتحوّل لـSVG من خريطة إيموجي محدودة في bundle1.js وأي إيموجي برّاها بيطلع ⭐.
   وكارت الدرس أيقونته 📄 ثابتة في الكود، مش من الداتابيز.
   اللي بيعمله: بيلاقي كارت المادة وكارت الدرس بتاع المادة دي وبيثبّت الأيقونة 🩸
   (ولو التطبيق حوّلها لـSVG، بيبدّل شكل المسار لقطرة دم بنفس ستايل باقي الأيقونات).
   الدرس المقفول بيتساب 🔒. مفيش أي طلب سيرفر ولا كتابة.
   الرجوع: امسح سطر gate23 من index.html. */
(function () {
  try {
    if (window.__gate23) return;
    window.__gate23 = 1;
    var DROP = 'M12 3.3c3.4 4.2 6 7.5 6 10.7a6 6 0 0 1-12 0c0-3.2 2.6-6.5 6-10.7z';
    var SUBJ = 'تمريض بالغين عملي';
    var LESS = 'نقل الدم';

    function patchPath(svg) {
      var p = svg.querySelector('path');
      if (!p || p.getAttribute('d') === DROP) return;
      p.setAttribute('d', DROP);
      svg.style.color = '#e11d48';
    }
    function setEmoji(el) {
      if (!el) return;
      var svg = el.querySelector('svg.ic');
      if (svg) { patchPath(svg); return; }
      var t = String(el.textContent || '').trim();
      if (t === '🩸') return;
      var m = t.match(/^([^\p{L}\p{N}\s]*)\s*([\s\S]*)$/u);
      var rest = m ? m[2] : t;
      el.textContent = '🩸' + (rest ? ' ' + rest : '');
    }
    function run() {
      try {
        var i, cards = document.querySelectorAll('#subjList .subj, #lessList .subj, #fcQuiz .subj');
        for (i = 0; i < cards.length; i++) {
          var b = cards[i];
          var nm = b.querySelector('.qg-nm, .lg-nm, .t');
          var txt = String(nm ? nm.textContent : b.textContent || '');
          if (txt.indexOf(SUBJ) === -1 && txt.indexOf(LESS) === -1) continue;
          if (String(b.textContent).indexOf('مقفول') > -1) continue;
          setEmoji(b.querySelector('.qg-ic, .lg-ic, .t'));
        }
        var heads = document.querySelectorAll('#lessSubjTitle, #quizSubjTitle, #fcQuiz h3.sec');
        for (i = 0; i < heads.length; i++) {
          if (String(heads[i].textContent).indexOf(SUBJ) > -1) setEmoji(heads[i]);
        }
      } catch (e) {}
    }
    setInterval(run, 500);
    run();
  } catch (e) {}
})();
