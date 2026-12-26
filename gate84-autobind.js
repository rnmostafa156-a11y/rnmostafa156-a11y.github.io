/* gate84-autobind.js — الجهاز الجديد يتسجّل لوحده والطالب يدخل من غير رمز
   الفكرة: bind_device بقى بيسجّل الجهاز تلقائيًا لو الاشتراك فعّال (سيرفر).
   هنا: لو شاشة «الجهاز ده مش مفعّل» ظهرت، بننده bind_device وبعدها reload مرة واحدة بس.
   مفيش أي كتابة في الداتابيز من هنا. الرجوع: امسح سطر الملف ده من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate84) return;
    window.__gate84 = 1;
    var FLAG = 'ttt_g84';
    function nick() { try { return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; } }
    function tok() { try { return localStorage.getItem('ttt_dev') || ''; } catch (e) { return ''; } }
    function seen() { try { return sessionStorage.getItem(FLAG) === '1'; } catch (e) { return true; } }
    function mark() { try { sessionStorage.setItem(FLAG, '1'); } catch (e) {} }
    function modal() {
      try { return document.body ? (document.body.innerText || '').indexOf('الجهاز ده مش مفعّل') > -1 : false; } catch (e) { return false; }
    }
    function go() {
      try {
        var n = nick(), t = tok();
        if (!n || !t || t.length < 16) return;
        if (!modal() || seen()) return;
        mark();
        if (!window.sb || typeof window.sb.rpc !== 'function') return;
        window.sb.rpc('bind_device', { nick: n, tok: t }).then(function (r) {
          if (r && r.data === 'ok') { setTimeout(function () { try { location.reload(); } catch (e) {} }, 700); }
        }, function () {});
      } catch (e) {}
    }
    setTimeout(go, 6000);
    try { document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(go, 1500); }); } catch (e) {}
  } catch (e) {}
})();
