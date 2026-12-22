/* net-guard.js — حماية التطبيق من التعليق (شاشة فاضية) لو السيرفر بطيء أو واقع
   ملف جديد مستقل، مفيش تعديل في أي ملف موجود.
   اللي بيعمله:
   1) أي طلب للسيرفر ليه مهلة 30 ثانية. لو عدت، الطلب يتلغي بدل ما يفضل معلق للأبد.
   2) طلبات القراءة (GET) بس بتتعاد مرة واحدة تلقائي بعد فشل شبكة سريع.
      طلبات الكتابة (إجابة سؤال، دخول معسكر) مش بتتعاد أبداً عشان مفيش حاجة تتسجل مرتين.
   3) لو الشاشة فضلت فاضية 12 ثانية (مفيش أي زرار ولا شاشة ظاهرة)، بيظهر كارت
      «النت مش راضي يوصل» فيه زرار «جرّب تاني» بيعيد تشغيل التطبيق من غير تحديث الصفحة،
      وزرار «تحديث الصفحة». الكارت بيختفي لوحده أول ما أي حاجة تظهر.
   السطر اللي يتضاف في index.html: بعد سطر مكتبة supabase مباشرة (قبل app1.js).
   الرجوع: امسح السطر ده من index.html. مفيش أي أثر تاني.
*/
(function () {
  try {
    if (window.__netGuard) return;
    window.__netGuard = 1;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var TIMEOUT_MS = 30000;   /* مهلة الطلب */
    var RETRIES = 1;          /* إعادة محاولة للقراءة بس */
    var CARD_AFTER = 12000;   /* بعد كام ملي ثانية نطلّع الكارت لو الشاشة فاضية */
    var RETRY_DELAY = 1500;
    var RETRY_BUDGET = 12;    /* أقصى عدد إعادات لكل فتحة للتطبيق، عشان وقت العطل منضاعفش الحمل على السيرفر */
    var retriesLeft = RETRY_BUDGET;

    var origFetch = window.fetch;
    if (!origFetch) return;

    /* المهلة على طلبات البيانات بس (rest). رفع الملفات (storage) بيفضل زي ما هو
       عشان ملف كبير على نت بطيء ما يتقطعش في النص. */
    function isServer(url) {
      var u = String(url || '');
      return u.indexOf(HOST) !== -1 && u.indexOf('/rest/v1/') !== -1;
    }

    function attempt(input, init, left, isRead) {
      var ctrl = null, timer = null, timedOut = false;
      try { ctrl = new AbortController(); } catch (e) { ctrl = null; }

      var opts = {};
      if (init) { for (var k in init) { if (Object.prototype.hasOwnProperty.call(init, k)) opts[k] = init[k]; } }

      /* نحترم أي إلغاء جاي من التطبيق نفسه */
      var external = init && init.signal;
      if (ctrl) {
        if (external && external.aborted) { try { ctrl.abort(); } catch (e) {} }
        else if (external && external.addEventListener) {
          external.addEventListener('abort', function () { try { ctrl.abort(); } catch (e) {} });
        }
        opts.signal = ctrl.signal;
        timer = setTimeout(function () { timedOut = true; try { ctrl.abort(); } catch (e) {} }, TIMEOUT_MS);
      }

      return origFetch.call(window, input, opts).then(function (r) {
        if (timer) clearTimeout(timer);
        return r;
      }, function (err) {
        if (timer) clearTimeout(timer);
        /* إعادة محاولة: قراءة بس، وفشل شبكة مش مهلة، ومفيش إلغاء من التطبيق */
        var abortedByApp = !!(external && external.aborted);
        if (left > 0 && isRead && !timedOut && !abortedByApp && retriesLeft > 0) {
          retriesLeft--;
          return new Promise(function (res) { setTimeout(res, RETRY_DELAY); })
            .then(function () { return attempt(input, init, left - 1, isRead); });
        }
        throw err;
      });
    }

    window.fetch = function (input, init) {
      var url = (typeof input === 'string') ? input : ((input && input.url) || '');
      if (!isServer(url)) return origFetch.call(window, input, init);
      var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var isRead = (method === 'GET' || method === 'HEAD');
      return attempt(input, init, isRead ? RETRIES : 0, isRead);
    };

    /* ---------- كارت «النت مش راضي يوصل» ---------- */
    var card = null, watcher = null, ticking = null;

    /* الشاشة بتعتبر شغالة لو أي شاشة من شاشات التطبيق ظاهرة، أو فيه محتوى حقيقي في الصفحة.
       شريط التنقل السفلي لوحده مش كفاية: ده بالظبط شكل «الشاشة الفاضية». */
    function appVisible() {
      try {
        var ids = ['nameScreen', 'loginScreen', 'campScreen', 'emptyScreen', 'honorScreen',
                   'quizScreen', 'adminScreen', 'subjList', 'quizSubjects', 'quizPlay'];
        for (var i = 0; i < ids.length; i++) {
          var el = document.getElementById(ids[i]);
          if (el && !el.classList.contains('hidden') && el.getClientRects().length > 0) return true;
        }
        /* أي كارت محتوى ظاهر = التطبيق شغال (معظم الشاشات بتستخدم .card) */
        var cards = document.querySelectorAll('.card, .sec, .tabs');
        for (var c = 0; c < cards.length; c++) {
          if (cards[c].getClientRects().length > 0) return true;
        }
        var scr = document.querySelectorAll('[id$="Screen"]');
        for (var k = 0; k < scr.length; k++) {
          if (!scr[k].classList.contains('hidden') && scr[k].getClientRects().length > 0) return true;
        }
        /* أي طبقة/نافذة مفتوحة فوق الشاشة بتتحسب برضه */
        var extra = ['xChat', 'lockSheet', 'acctOv', 'plModal', 'g31Wrap', 'nameBox'];
        for (var m = 0; m < extra.length; m++) {
          var ov = document.getElementById(extra[m]);
          if (ov && !ov.classList.contains('hidden') && ov.getClientRects().length > 0) return true;
        }
        return false;
      } catch (e) { return true; }
    }

    function build() {
      var box = document.createElement('div');
      box.id = 'netGuardCard';
      box.setAttribute('dir', 'rtl');
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;' +
        'justify-content:center;background:#0f172a;padding:18px;text-align:center;' +
        'font-family:system-ui,sans-serif;color:#f1f5f9';
      var inner = document.createElement('div');
      inner.style.cssText = 'max-width:380px;width:100%';
      var ic = document.createElement('div');
      ic.style.cssText = 'font-size:2.2rem';
      ic.textContent = '📶';
      var t = document.createElement('div');
      t.style.cssText = 'font-size:1.15rem;font-weight:800;color:#fbbf24;margin:10px 0 6px';
      t.textContent = 'النت مش راضي يوصل';
      var d = document.createElement('div');
      d.style.cssText = 'color:#cbd5e1;font-size:.95rem;line-height:1.8';
      d.textContent = 'في بطء في السيرفر دلوقتي. جرّب تاني كمان شوية، ومفيش حاجة اتلخبطت في حسابك.';
      var b1 = document.createElement('button');
      b1.type = 'button';
      b1.style.cssText = 'width:100%;margin-top:16px;padding:14px;border:0;border-radius:12px;' +
        'background:#22c55e;color:#052e16;font-size:1.05rem;font-weight:800;cursor:pointer';
      b1.textContent = 'جرّب تاني';
      b1.onclick = retry;
      var b2 = document.createElement('button');
      b2.type = 'button';
      b2.style.cssText = 'width:100%;margin-top:8px;padding:12px;border:0;border-radius:12px;' +
        'background:#334155;color:#f1f5f9;font-size:.95rem;font-weight:700;cursor:pointer';
      b2.textContent = 'تحديث الصفحة';
      b2.onclick = function () { try { location.reload(); } catch (e) {} };
      inner.appendChild(ic); inner.appendChild(t); inner.appendChild(d);
      inner.appendChild(b1); inner.appendChild(b2);
      box.appendChild(inner);
      return box;
    }

    function show() {
      try {
        if (card && card.isConnected) return;
        card = build();
        (document.body || document.documentElement).appendChild(card);
        if (!ticking) {
          ticking = setInterval(function () {
            try { if (!card || !card.isConnected) { clearInterval(ticking); ticking = null; return; }
                  if (appVisible()) hide(); } catch (e) {}
          }, 1500);
        }
      } catch (e) {}
    }

    function hide() {
      try { if (card && card.isConnected) card.remove(); } catch (e) {}
      card = null;
      if (ticking) { clearInterval(ticking); ticking = null; }
    }

    function check() {
      try {
        if (document.hidden) { schedule(); return; }
        if (card && card.isConnected) { if (appVisible()) hide(); return; }
        if (!appVisible()) show();
      } catch (e) {}
    }

    function schedule(ms) {
      if (watcher) clearTimeout(watcher);
      watcher = setTimeout(function () { watcher = null; check(); }, ms || CARD_AFTER);
    }

    function retry() {
      hide();
      try { if (typeof window.boot === 'function') window.boot(); } catch (e) {}
      try { if (typeof window.showMain === 'function') window.showMain(); } catch (e) {}
      try { document.dispatchEvent(new Event('visibilitychange')); } catch (e) {}
      try { window.dispatchEvent(new Event('online')); } catch (e) {}
      schedule(CARD_AFTER);
    }

    window.__netGuardDbg = function () {
      try { return { hidden: !!document.hidden, visible: appVisible(), card: !!(card && card.isConnected), guard: true }; }
      catch (e) { return { err: String(e && e.message) }; }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { schedule(CARD_AFTER); });
    } else {
      schedule(CARD_AFTER);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) schedule(3000);
    });
  } catch (e) { /* أي خطأ: التطبيق بيفضل زي ما هو */ }
})();
