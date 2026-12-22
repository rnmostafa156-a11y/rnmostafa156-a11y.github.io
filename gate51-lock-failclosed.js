/* gate51-lock-failclosed.js — القفل يبقى «مقفول» لما السؤال يفشل، والمشترك ميتقفلش عليه.
   المشكلة: lock-gate.js بيعتبر الجهاز «مش مقفول» لو نداء lock_status رجع خطأ (سطر 286)
   أو رجع من غير حقل locked (سطر 288) — يعني أي طالب جديد بيدخل ببلاش لو النداء اتلخبط.
   الحل هنا (ملف جديد، مفيش أي تعديل في lock-gate.js):
   - بنسأل نفس الدالة بنفس الاسم والجهاز.
   - رد صريح locked:true → بنفتح شيت الاشتراك.
   - رد صريح locked:false → بنحفظ «مشترك» على الجهاز، ومفيش أي قفل.
   - خطأ أو رد ناقص مرتين ورا بعض → بنعتبره مقفول (fail closed)، إلا لو آخر رد سليم
     على الجهاز ده كان «مشترك» فنسيبه يشتغل عشان النت بيقطع.
   للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate51) return;
    window.__gate51 = 1;

    var KEY = 'ttt_lock_state';        /* '0' = مشترك (آخر رد سليم)، '1' = مقفول */
    var fails = 0, busy = false, stop = false, MAXFAIL = 2;

    function hash16(s) {
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        h1 ^= c; h1 = (h1 * 16777619) >>> 0;
        h2 = (h2 + c) >>> 0;
      }
      return (h1.toString(16) + h2.toString(16)).slice(0, 16);
    }
    function devFp() {
      var s = [navigator.userAgent || '', navigator.language || '',
               (screen.width || 0) + 'x' + (screen.height || 0), screen.colorDepth || 0,
               new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
               navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function devTok() {
      var k = null;
      try { k = localStorage.getItem('ttt_dev'); } catch (e) {}
      if (!k || k.length < 16) {
        try {
          var a = new Uint8Array(16); window.crypto.getRandomValues(a);
          k = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
          localStorage.setItem('ttt_dev', k);
        } catch (e) { k = '0123456789abcdef0123456789abcdef'; }
      }
      return k;
    }
    function lastKnown() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function remember(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    function client() {                       /* التطبيق بيعرّف sb كمتغير عام مش على window */
      try { if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') return sb; } catch (e) {}
      try { if (window.sb && typeof window.sb.rpc === 'function') return window.sb; } catch (e) {}
      return null;
    }
    function dbg() { try { return (window.__lockDbg && window.__lockDbg()) || null; } catch (e) { return null; } }
    function openGate() {
      try {
        if (typeof window.__lockOpen === 'function') window.__lockOpen();
      } catch (e) {}
    }

    function check() {
      if (busy || stop) return;
      var d = dbg();
      if (!d || d.admin) return;                    /* القفل مش شغال أو ده أدمن: منلمسش */
      if (d.locked) { fails = 0; remember('1'); stop = true; return; }   /* التطبيق قافل: تمام */
      var nick = '';
      try { nick = localStorage.getItem('ttt_nick') || ''; } catch (e) {}
      if (!nick) return;                            /* لسه مكتبش اسمه: شاشة الاسم هي اللي بتقفل */
      var c = client();
      if (!c) return;                              /* لسه مفيش اتصال: نستنى الدورة الجاية */
      busy = true;
      var done = function () { busy = false; };
      try {
        Promise.resolve(c.rpc('lock_status', { p_nick: nick, p_tok: devTok(), p_fp: devFp() }))
          .then(function (r) {
            var x = r && r.data;
            if (r && r.error) { bad(); done(); return; }
            if (!x || typeof x.locked === 'undefined') { bad(); done(); return; }
            fails = 0;
            if (x.locked === true) { remember('1'); openGate(); stop = true; }
            else { remember('0'); stop = true; }     /* مشترك: منقفلش عليه */
            done();
          }, function () { bad(); done(); });
      } catch (e) { bad(); done(); }
    }
    function bad() {
      fails++;
      if (fails < MAXFAIL) return;
      if (lastKnown() === '0') return;               /* آخر رد سليم: مشترك → نسيبه يشتغل */
      openGate();                                    /* مقفول أو مش معروف: نقفل */
      stop = true;
    }

    setTimeout(check, 3500);
    setInterval(check, 3000);
    window.__g51 = { check: check, last: lastKnown, fails: function () { return fails; } };
  } catch (e) {}
})();
