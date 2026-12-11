/* gate24-icons.js — أيقونات المواد والدروس تظهر زي ما هي، ومفيش ⭐ في أي مكان
   ليه: bundle1.js بيحوّل أي إيموجي لرسم SVG من خريطة فيها 26 إيموجي بس،
   وأي إيموجي برّاها بيطلع ⭐. فكانت أيقونات المواد (🥗 📗 🔬 🏥 🤝 🩸) والدروس
   (🫁 🫀 🍽️ 💉 🎗️) بتطلع نجمة في رأس شاشة السؤال، وبعض العناصر التانية.
   اللي بيعمله: بيخلّي التحويل يحصل للإيموجي الـ26 المدعومة بس، وأي إيموجي تاني
   بيفضل زي ما هو (إيموجي عادي). وكمان بيثبّت أيقونة المادة في رأس الشاشة.
   مفيش أي طلب سيرفر ولا كتابة في الداتابيز.
   مهم: الملف لازم يتحمّل قبل bundle1.js في index.html.
   الرجوع: امسح سطر gate24 من index.html — التطبيق يرجع زي ما كان. */
(function () {
  try {
    if (window.__gate24) return;
    window.__gate24 = 1;

    /* الإيموجي اللي التطبيق عنده رسم ليها (نفس خريطة bundle1) */
    var MAPPED = '🏕⛺📚🏆📄💬💪🗓🔔📢🔥⏳⏰🟢🥇🥈🥉👁⬇⬅⚙✏✅⭐📊🎯';
    var PICTO = /\p{Extended_Pictographic}/gu;
    var HAS_PICTO = /\p{Extended_Pictographic}/u;

    /* هل النص فيه إيموجي مش من المدعومين؟ لو أيوه منسيبش المحوّل يلمسه،
       عشان مايتحوّلش لنجمة. */
    function hasUnmapped(t) {
      if (!HAS_PICTO.test(t)) return false;
      var found = t.match(PICTO);
      if (!found) return false;
      for (var i = 0; i < found.length; i++) {
        if (MAPPED.indexOf(found[i]) < 0) return true;
      }
      return false;
    }

    /* نلفّ createTreeWalker اللي bundle1 بيستخدمه في المرور على النصوص */
    var orig = document.createTreeWalker;
    if (orig) {
      document.createTreeWalker = function (root, show, filter, expand) {
        var w = orig.call(document, root, show, filter, expand);
        if (!(show & NodeFilter.SHOW_TEXT) || !w || !w.nextNode) return w;
        var nx = w.nextNode.bind(w);
        w.nextNode = function () {
          var n;
          while ((n = nx())) {
            try {
              if (!hasUnmapped(String(n.nodeValue || ''))) return n;
            } catch (e) { return n; }
          }
          return null;
        };
        return w;
      };
    }

    /* أيقونة كل مادة — نفس اللي ظاهرة على كارت المادة */
    var SUBJ = [
      ['تمريض بالغين عملي', '🩸'],
      ['مشاكل مجتمعية', '🤝'],
      ['باثولوجي', '🔬'],
      ['English', '📗'],
      ['التغذية', '🥗'],
      ['التواصل', '💬'],
      ['تكنولوجيا المعلومات', '🏥']
    ];
    function iconFor(t) {
      for (var i = 0; i < SUBJ.length; i++) {
        if (t.indexOf(SUBJ[i][0]) > -1) return SUBJ[i][1];
      }
      return '';
    }
    function fixHead(el) {
      if (!el) return;
      var t = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      var em = iconFor(t);
      if (!em) return;
      if (t.indexOf(em) === 0) return;
      el.textContent = em + ' ' + t;
    }
    function run() {
      try {
        var hs = document.querySelectorAll('#quizSubjTitle, #lessSubjTitle, #fcQuiz h3.sec');
        for (var i = 0; i < hs.length; i++) fixHead(hs[i]);
      } catch (e) {}
    }
    setInterval(run, 600);
    run();
  } catch (e) {}
})();
