/* gate71-contact-note.js — سطر صغير «والاتصال في الضرورة القصوى» تحت رقم الواتس في كارت التواصل (تاب المساعدة).
   إيه: بيحقن CSS بس (::after) على أول صف في كارت gate45 (#g45Card) — من غير أي عنصر جديد جوه الكارت
        ومن غير أي لمس لكارت gate45 نفسه أو أي ملف قديم. مفيش قراءة ولا كتابة في Supabase.
   الرجوع: امسح سطر <script src="gate71-contact-note.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate71) return;
    window.__gate71 = 1;
    var ID = 'g71Style';
    function css() {
      if (document.getElementById(ID)) return;
      var s = document.createElement('style');
      s.id = ID;
      s.textContent = [
        /* أول صف في كارت التواصل = صف الواتس/الرقم */
        '#g45Card .g45row:nth-of-type(1) .g45txt:after{',
        'content:"والاتصال في الضرورة القصوى";display:block;margin-top:3px;',
        'font-size:.72rem;font-weight:700;line-height:1.6;color:#c4b5fd;opacity:.95}',
        'html.xl #g45Card .g45row:nth-of-type(1) .g45txt:after{color:#5b21b6!important}',
        '@media (max-width:400px){#g45Card .g45row:nth-of-type(1) .g45txt:after{font-size:.7rem}}'
      ].join('');
      document.head.appendChild(s);
    }
    css();
    setInterval(css, 1500);
  } catch (e) {}
})();
