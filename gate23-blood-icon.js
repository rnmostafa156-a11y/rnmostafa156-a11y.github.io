/* gate23-blood-icon.js — أيقونات مادة «تمريض بالغين عملي» في تبويب الأسئلة
   ليه: أيقونة المادة بتتقرا من quiz_questions.icon، بس في كذا مكان التطبيق بيحوّل
   الإيموجي لـSVG من خريطة فيها 26 إيموجي بس، وأي إيموجي برّاها بيطلع ⭐.
   وأيقونة الدرس 📄 مكتوبة في الكود، مش من الداتابيز.
   اللي بيعمله: بيثبّت 🩸 على كارت المادة، و🩸 على درس نقل الدم، و🫁 على درس جهاز التنفس، و🫀 على درس القلب والأوعية، و🍽️ على درس الجهاز الهضمي، و💉 على درس الغدد الصماء، و🎗️ على درس الأورام.
   الدرس المقفول بيتساب 🔒. مفيش أي طلب سيرفر ولا كتابة.
   الرجوع: امسح سطر gate23 من index.html. */
(function () {
  try {
    if (window.__gate23) return;
    window.__gate23 = 1;
    var DROP = 'M12 3.3c3.4 4.2 6 7.5 6 10.7a6 6 0 0 1-12 0c0-3.2 2.6-6.5 6-10.7z';
    var SUBJ = 'تمريض بالغين عملي';
    var SUBJ_ICON = '🩸';
    var LESSONS = [['نقل الدم', '🩸'], ['جهاز التنفس', '🫁'], ['القلب والأوعية', '🫀'], ['الجهاز الهضمي', '🍽️'], ['الغدد الصماء', '💉'], ['الأورام', '🎗️']];
    function patchPath(svg) {
      var p = svg.querySelector('path');
      if (!p || p.getAttribute('d') === DROP) return;
      p.setAttribute('d', DROP);
      svg.style.color = '#e11d48';
    }
    function setIcon(el, emoji) {
      if (!el) return;
      var svg = el.querySelector('svg.ic');
      if (svg && emoji === SUBJ_ICON) { patchPath(svg); return; }
      var t = String(el.textContent || '').trim();
      if (t.indexOf(emoji) === 0) return;
      var m = t.match(/^([^\p{L}\p{N}\s]*)\s*([\s\S]*)$/u);
      var rest = m ? m[2] : t;
      el.textContent = emoji + (rest ? ' ' + rest : '');
    }
    function iconFor(text) {
      if (text.indexOf(SUBJ) > -1) return SUBJ_ICON;
      for (var i = 0; i < LESSONS.length; i++) if (text.indexOf(LESSONS[i][0]) > -1) return LESSONS[i][1];
      return '';
    }
    function run() {
      try {
        var i, cards = document.querySelectorAll('#subjList .subj, #lessList .subj, #fcQuiz .subj');
        for (i = 0; i < cards.length; i++) {
          var b = cards[i];
          var nm = b.querySelector('.qg-nm, .lg-nm, .t');
          var txt = String(nm ? nm.textContent : b.textContent || '');
          var em = iconFor(txt);
          if (!em) continue;
          if (String(b.textContent).indexOf('مقفول') > -1) continue;
          setIcon(b.querySelector('.qg-ic, .lg-ic, .t'), em);
        }
        var heads = document.querySelectorAll('#lessSubjTitle, #quizSubjTitle, #fcQuiz h3.sec');
        for (i = 0; i < heads.length; i++) {
          var em2 = iconFor(String(heads[i].textContent || ''));
          if (em2) setIcon(heads[i], em2);
        }
      } catch (e) {}
    }
    setInterval(run, 500);
    run();
  } catch (e) {}
})();
