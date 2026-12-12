/* gate38-hide-tanafus.js — «تنافس» اتشال من الواجهة خالص.
   ليه: الامتحان التفاعلي اتلغى، والأسئلة العشرين بقت مجموعة أسئلة عادية في قسم الأسئلة.
   الملف ده بيمنع أي طريق للامتحان: كارت «تنافس» في قسم الأسئلة، والزرار اللي جوه شبكة
   المواد لغير المشتركين، وشاشة الامتحان نفسها.
   مبيعملش أي حاجة في الداتا: نتايج اللي سلّموا وصفوف السؤال في السيرفر زي ما هي.
   للرجوع: امسح سطر <script src="gate38-hide-tanafus.js..."> من index.html — كل حاجة ترجع زي ما كانت. */
(function () {
  if (window.__gate38) return;
  window.__gate38 = 1;

  var CSS = '#tanCard,#tanSubj,#tanWrap{display:none!important}';

  function style() {
    if (document.getElementById('gate38Style')) return;
    var s = document.createElement('style');
    s.id = 'gate38Style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function kill() {
    ['tanCard', 'tanSubj'].forEach(function (id) {
      var e = document.getElementById(id);
      if (e && e.parentNode) e.parentNode.removeChild(e);
    });
  }

  function boot() { style(); kill(); setTimeout(kill, 1200); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
