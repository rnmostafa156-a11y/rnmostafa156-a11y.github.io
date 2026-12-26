/* gate84-autobind.js — الجهاز الجديد يتسجّل لوحده والطالب يدخل من غير رمز
   السيرفر (bind_device) بقى بيسجّل الجهاز تلقائيًا لو الاشتراك فعّال.
   هنا: لو شاشة «الجهاز ده مش مفعّل» ظهرت، بننده bind_device مباشرة وبعدها reload مرة واحدة بس.
   مفيش أي كتابة غير نداء bind_device اللي التطبيق بينده أصلًا. الرجوع: امسح سطر الملف ده من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate84) return;
    window.__gate84 = 1;
    var URL = 'https://efqvrnbetfctayswjgvq.supabase.co/rest/v1/rpc/bind_device';
    var KEY = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
    var FLAG = 'ttt_g84';
    function g(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function done() { try { return sessionStorage.getItem(FLAG) === '1'; } catch (e) { return true; } }
    function modal() { try { return (document.body.innerText || '').indexOf('الجهاز ده مش مفعّل') > -1; } catch (e) { return false; } }
    function go() {
      try {
        var n = g('ttt_nick'), t = g('ttt_dev');
        if (!n || !t || t.length < 16 || !modal() || done()) return;
        fetch(URL, {
          method: 'POST',
          headers: { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ nick: n, tok: t })
        }).then(function (r) { return r.json(); }).then(function (d) {
          if (d === 'ok') {
            try { sessionStorage.setItem(FLAG, '1'); } catch (e) {}
            try {
              var kill = [];
              for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i) || '';
                if (k.indexOf('lock_status') > -1 || k === 'ttt_lock_state') kill.push(k);
              }
              for (var j = 0; j < kill.length; j++) localStorage.removeItem(kill[j]);
            } catch (e) {}
            setTimeout(function () { try { location.reload(); } catch (e) {} }, 600);
          }
        }).catch(function () {});
      } catch (e) {}
    }
    setTimeout(go, 5000);
    try { document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(go, 1500); }); } catch (e) {}
  } catch (e) {}
})();
