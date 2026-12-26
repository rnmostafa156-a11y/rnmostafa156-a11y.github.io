/* gate81-quiz-fresh.js — بنك الأسئلة بيظهر جديد بدل ما الكاش يخبّيه
   المشكلة (٢٥ ديسمبر): درس جديد اتنشر، والطالب مش شايف كارت الدرس خالص.
   السبب: gate74 بيخزّن فهرس الأسئلة ١٢ ساعة على الجهاز، ونسخة الكاش بتتغيّر
   بس لما قايمة الملازم المجانية تتغيّر (free_catalog_v1) — وأسئلة جديدة مش بتغيّرها.
   فالفهرس القديم يقعد ١٢ ساعة، والدرس الجديد ما يبانش.
   إيه اللي بيعمله الملف ده (ملف جديد مستقل، مش بيعدّل أي ملف قديم):
   • لو إشعار التطبيق (app_notice.ver) اتغيّر، بيمسح كاش بنك الأسئلة كله على الجهاز
     عشان أول فتحة بعد أي نشر تجيب الفهرس الجديد فورًا. (بيقرا رد الإشعار اللي التطبيق
     بينزّله أصلاً — مفيش أي طلب زيادة.)
   • وأي كاش بنك أسئلة عدّى عليه ساعة بيتمسح لوحده (أمان لو محدش غيّر الإشعار).
   • أي خطأ = مفيش أي حاجة بتحصل، والطلب بيمشي عادي.
   الرجوع: امسح سطر <script src="gate81-quiz-fresh.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate81) return;
    window.__gate81 = 1;
    var inner = window.fetch;
    if (typeof inner !== 'function') return;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var VERKEY = 'ttt_bank_ver';       /* آخر نسخة إشعار شافها الجهاز */
    var MAXAGE = 60 * 60 * 1000;       /* ساعة واحدة بالكتير للفهرس */

    function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    function isQuizKey(k) { var x = String(k || ''); return x.indexOf('content_quiz_v1') > -1 || x.indexOf('g75idx') > -1 || x.indexOf('g75ver') > -1; }


    function clearLayers() {
      ['__g75clearIndex', '__gate57', '__gate55', '__g74clear'].forEach(function (n) {
        try {
          var o = window[n];
          if (typeof o === 'function') o();
          else if (o && typeof o.clear === 'function') o.clear();
        } catch (e) {}
      });
    }

    function purgeAll() {
      clearLayers();
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (isQuizKey(k)) localStorage.removeItem(k);
        }
      } catch (e) {}
    }

    /* أي كاش بنك أسئلة قديم (أكتر من ساعة) بيتمسح قبل ما الطلب يتبعت */
    function purgeStale() {
      var now = Date.now(), killed = 0;
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (!isQuizKey(k)) continue;
          var raw = ls(k);
          if (!raw) continue;
          var t = 0;
          try { var rec = JSON.parse(raw); t = (rec && rec.t) || 0; } catch (e) { t = 0; }
          if (!t || (now - t) > MAXAGE) { localStorage.removeItem(k); killed++; }
        }
      } catch (e) {}
      return killed;
    }

    function applyNotice(v) {
      if (!v) return;
      var old = ls(VERKEY);
      /* أول مرة الملف ده يشتغل على الجهاز: نمسح الفهرس القديم مرة واحدة (ترحيل)،
         وبعد كده أي تغيير في الإشعار بيمسحه تاني. */
      if (old === null || old !== v) purgeAll();
      lsSet(VERKEY, String(v));
    }

    /* فحص الإشعار بنفسنا (طلب صغير جدًا: ver بس) قبل أي طلب لبنك الأسئلة —
       عشان منعتمدش على إن رد الإشعار يعدّي من هنا في الوقت المناسب. */
    var synced = null;
    function syncNotice() {
      if (synced) return synced;
      synced = (function () {
        try {
          if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return Promise.resolve(null);
          return Promise.resolve(sb.from('app_notice').select('ver').eq('id', 1).limit(1))
            .then(function (r) {
              var d = r && r.data;
              var row = d && d[0];
              if (row && row.ver) applyNotice(row.ver);
              return row ? row.ver : null;
            }, function () { return null; });
        } catch (e) { return Promise.resolve(null); }
      })();
      return synced;
    }

    window.fetch = function (input, init) {
      var self = this, args = arguments, url = '';
      try { url = (typeof input === 'string') ? input : (input && input.url) || ''; } catch (e) {}
      if (url.indexOf(HOST) < 0) return inner.apply(self, args);

      if (url.indexOf('/rest/v1/app_notice') > -1) {
        return inner.apply(self, args).then(function (r) {
          try {
            r.clone().json().then(function (d) {
              var row = Array.isArray(d) ? d[0] : d;
              if (row && row.ver) applyNotice(row.ver);
            }, function () {});
          } catch (e) {}
          return r;
        });
      }

      if (/\/rpc\/(content_quiz_v1|content_files_v1)/.test(url)) {
        purgeStale();
        return syncNotice().then(function () { return inner.apply(self, args); },
                                function () { return inner.apply(self, args); });
      }
      return inner.apply(self, args);
    };

    window.__g81 = function () {
      return { ver: ls(VERKEY), maxAge: MAXAGE };
    };
  } catch (e) {}
})();
