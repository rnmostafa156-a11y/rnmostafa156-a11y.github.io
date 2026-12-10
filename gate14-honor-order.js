/* gate14-honor-order.js — ترتيب منصة التتويج في لوحة الشرف صح في العربي (RTL)
   اللي بيعمله: بيخلي التاني على الشمال، الأول في النص، والتالت على اليمين.
   الملف ده ملف جديد لوحده. مفيش أي تعديل في bundle1.js ولا أي ملف قديم.
   لإلغاء: امسح سطر <script src="gate14-honor-order.js..."> من index.html — التطبيق يرجع زي ما كان. */
(function () {
  'use strict';
  if (window.__honorOrder) return;
  window.__honorOrder = 1;

  /* في العربي أول عنصر في الـDOM بيظهر على اليمين.
     عايزين: يمين = التالت، نص = الأول، شمال = التاني → الترتيب في الـDOM: p3, p1, p2 */
  function fix() {
    try {
      var p = document.getElementById('honorPodium');
      if (!p) return;
      var a = p.querySelector('.pc.p1'), b = p.querySelector('.pc.p2'), c = p.querySelector('.pc.p3');
      if (!a || !b || !c) return;
      if (p.children[0] === c && p.children[1] === a && p.children[2] === b) return;
      p.appendChild(c);
      p.appendChild(a);
      p.appendChild(b);
    } catch (e) {}
  }

  fix();
  setInterval(fix, 900);
})();
