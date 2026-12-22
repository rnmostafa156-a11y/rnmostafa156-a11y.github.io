/* ttt-bundle-a.js — مجمّع ١٧ ديسمبر ٢٠٢٦ من الملفات دي بنفس ترتيب التحميل الأصلي:
   welcome-kill2.js, gate46-session-keep.js
   لصق بترتيب بس، مفيش أي تغيير في منطق الكود. الرجوع: شيل سطر ttt-bundle-a.js من index.html ورجّع سطور الملفات الأصلية. */
/* welcome-kill2.js — بيخفي شاشة الترحيب بدل ما يشيلها من الـDOM.
   النسخة القديمة (welcome-kill.js) كانت بتحذف #welcomeBox، فـ document.getElementById('logoW')
   في السطر 288 من index.html كان بيرجع null ويطلع TypeError بيوقف باقي السطر.
   لإرجاع شاشة الترحيب: امسح سطر <script src="welcome-kill2.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__welcomeKill2) return;
  window.__welcomeKill2 = 1;

  var CSS = '#welcomeBox{display:none!important}';

  function inject() {
    try {
      if (document.getElementById('__wk2css')) return;
      var s = document.createElement('style');
      s.id = '__wk2css';
      s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
  }

  function hide() {
    try {
      var w = document.getElementById('welcomeBox');
      if (w) w.style.display = 'none';
    } catch (e) {}
  }

  inject();
  hide();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { inject(); hide(); });
  }
  try {
    new MutationObserver(function () { inject(); hide(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  var n = 0;
  var t = setInterval(function () { inject(); hide(); if (++n > 40) clearInterval(t); }, 250);
})();
;
/* gate46-session-keep.js — بيمنع الطرد الغلط لما توكن الجهاز يضيع.
   المشكلة: الجلسة = توكن جهاز (ttt_dev) في localStorage. لو المتصفح مسح localStorage،
   التطبيق بيولّد توكن جديد، والسيرفر (bind_device) بيرجّع 'taken' لأن الاسم مربوط بتوكن تاني
   → التطبيق بيمسح الاسم ويعمل reload، والطالب يحس إنه اطّرد وطلب تسجيل دخول.
   الحل: نسخة احتياطية من التوكن في كوكي + IndexedDB، ولو localStorage ضاع نرجّعه بدل ما نولّد جديد،
   ولو السيرفر قال 'taken' بندرّب التوكنات الاحتياطية قبل ما نسيب التطبيق يطرد.
   وكمان بنفتكر آخر اسم، فلو حصل طرد حقيقي شاشة الاسم بتطلع مليانة بالاسم بدل ما يبدأ من الصفر.
   ملف جديد مستقل، مفيش أي تعديل على أي ملف موجود. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate46) return;
    window.__gate46 = 1;
    var LS = window.localStorage;
    var COOKIE = 'ttt_dev_bk';
    var NICKKEY = 'ttt_keep_nick';
    var DB = 'ttt_keep', STORE = 'kv';
    var minLen = 16;

    function get(k) { try { return LS.getItem(k) || ''; } catch (e) { return ''; } }
    function set(k, v) { try { LS.setItem(k, v); } catch (e) {} }

    /* ---------- كوكي ---------- */
    function cookieGet() {
      try {
        var m = document.cookie.match(new RegExp('(?:^|; )' + COOKIE + '=([^;]*)'));
        return m ? decodeURIComponent(m[1]) : '';
      } catch (e) { return ''; }
    }
    function cookieSet(v) {
      try {
        document.cookie = COOKIE + '=' + encodeURIComponent(v) + '; path=/; max-age=' + (2 * 365 * 24 * 3600) + '; SameSite=Lax';
      } catch (e) {}
    }

    /* ---------- IndexedDB ---------- */
    function idb(cb) {
      try {
        if (!window.indexedDB) return cb(null);
        var r = indexedDB.open(DB, 1);
        r.onupgradeneeded = function () { try { r.result.createObjectStore(STORE); } catch (e) {} };
        r.onsuccess = function () {
          try {
            var tx = r.result.transaction(STORE, 'readwrite');
            cb(tx.objectStore(STORE));
          } catch (e) { cb(null); }
        };
        r.onerror = function () { cb(null); };
      } catch (e) { cb(null); }
    }
    function idbGet(cb) {
      idb(function (st) {
        if (!st) return cb('');
        try {
          var g = st.get('dev');
          g.onsuccess = function () { cb(String(g.result || '')); };
          g.onerror = function () { cb(''); };
        } catch (e) { cb(''); }
      });
    }
    function idbPut(v) {
      idb(function (st) { if (st) { try { st.put(v, 'dev'); } catch (e) {} } });
    }

    /* ---------- التوكن ---------- */
    function mirror(v) {
      if (!v || v.length < minLen) return;
      if (cookieGet() !== v) cookieSet(v);
      idbPut(v);
    }

    /* أول ما الملف يشتغل: لو التوكن ضايع نرجّعه من الكوكي فورًا (قبل أي سكربت تاني يولّد واحد جديد) */
    var cur = get('ttt_dev');
    if (!cur || cur.length < minLen) {
      var c = cookieGet();
      if (c && c.length >= minLen) { set('ttt_dev', c); cur = c; }
    }
    if (cur && cur.length >= minLen) mirror(cur);

    /* وبعدين نشوف IndexedDB كنسخة تانية (أبطأ، بس أوثق لو الكوكي اتمسح) */
    idbGet(function (v) {
      if (!v || v.length < minLen) return;
      var now = get('ttt_dev');
      if (!now || now.length < minLen) { set('ttt_dev', v); mirror(v); }
      else if (now !== v) mirror(now);
    });

    /* ---------- لو السيرفر قال 'taken': نجرّب التوكنات الاحتياطية قبل ما نستسلم ---------- */
    function candidates() {
      var out = [], now = get('ttt_dev');
      var c = cookieGet();
      if (c && c.length >= minLen && c !== now) out.push(c);
      return out;
    }
    function adopt(tok) {
      set('ttt_dev', tok);
      mirror(tok);
    }

    function patchRpc() {
      if (typeof sb === 'undefined' || !sb || typeof sb.rpc !== 'function' || sb.__g46) return false;
      var orig = sb.rpc.bind(sb);
      sb.rpc = function (name, args) {
        var p = orig(name, args);
        if (name !== 'bind_device' || !args || !args.nick) return p;
        return Promise.resolve(p).then(function (r) {
          if (!r || r.data !== 'taken') return r;
          var list = candidates();
          if (!list.length) return r;
          var i = 0;
          function step() {
            if (i >= list.length) return r;
            var tok = list[i++];
            var a2 = { nick: args.nick, tok: tok };
            return Promise.resolve(orig('bind_device', a2)).then(function (r2) {
              if (r2 && r2.data === 'ok') { adopt(tok); return { data: 'ok', error: null }; }
              return step();
            }, function () { return step(); });
          }
          return step();
        });
      };
      sb.__g46 = 1;
      return true;
    }
    if (!patchRpc()) {
      var tries = 0;
      var t = setInterval(function () { if (patchRpc() || ++tries > 40) clearInterval(t); }, 250);
    }

    /* ---------- نفتكر آخر اسم: لو التطبيق مسح الاسم، الشاشة تطلع مليانة بيه ---------- */
    function rememberNick() {
      var n = get('ttt_nick');
      if (n && n.length >= 2 && get(NICKKEY) !== n) set(NICKKEY, n);
    }
    rememberNick();
    setInterval(rememberNick, 3000);

    function offerLogin() {
      var box = document.getElementById('nameScreen');
      if (!box || box.classList.contains('hidden')) return;
      var inp = document.getElementById('nickInput');
      var saved = get(NICKKEY);
      if (!saved) return;
      if (inp && !inp.value) inp.value = saved;
      if (document.getElementById('g46note')) return;
      var d = document.createElement('div');
      d.id = 'g46note';
      d.style.cssText = 'margin:10px 0 0;padding:10px 12px;border-radius:12px;background:rgba(251,191,36,.12);' +
        'border:1px solid rgba(251,191,36,.45);color:#fde68a;font-size:.85rem;line-height:1.8;text-align:center';
      d.textContent = 'اسمك كان «' + saved + '» — سجّل دخول بحسابك عشان ترجع لنفس بياناتك.';
      var target = inp && inp.parentNode ? inp.parentNode : box;
      target.appendChild(d);
    }
    setInterval(offerLogin, 2500);
    try { new MutationObserver(offerLogin).observe(document.body, { childList: true, subtree: true }); } catch (e) {}

    window.__g46 = { dev: function () { return get('ttt_dev'); }, cookie: cookieGet, nick: function () { return get(NICKKEY); } };
  } catch (e) {}
})();
;
