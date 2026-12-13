/* gate43-admin-timeout.js — شاشة «الحسابات» في لوحة الأدمن ما تفضلش فاضية للأبد.
   ملف جديد مستقل، مش بيعدّل أي ملف موجود.
   اللي بيعمله:
   ١) أي نداء أدمن (admin_* أو lock_admin_list) ليه مهلة ٢٠ ثانية. لو السيرفر ما ردّش،
      النداء يفشل بوضوح بدل ما يفضل معلّق، والشاشة تعرض رسالة الخطأ بتاعتها بدل الفراغ.
   ٢) لو تاب «الحسابات» اتفتح وفضل فاضي أكتر من ١٢ ثانية، بيظهر تنبيه مكان الفراغ
      فيه زرارين: «جرّب تاني» و«تحديث الصفحة».
   لإلغاء كل ده: امسح سطر <script src="gate43-admin-timeout.js?v=1"></script> من index.html
*/
(function () {
  'use strict';
  if (window.__gate43) return;
  window.__gate43 = 1;

  var RPC_TIMEOUT = 20000;   /* مهلة نداءات الأدمن */
  var BLANK_AFTER = 12000;   /* بعد كام ملي ثانية نعتبر الشاشة فاضية */

  function client() {
    try { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; } catch (e) {}
    try { if (window.sb && window.sb.rpc) return window.sb; } catch (e) {}
    return null;
  }

  function thenable(p) {
    return {
      then: function (a, b) { return p.then(a, b); },
      catch: function (b) { return p.catch(b); },
      finally: function (f) { return p.finally(f); }
    };
  }

  function isAdminCall(name) {
    return /^admin_/.test(name) || name === 'lock_admin_list';
  }

  function withTimeout(p, ms, name) {
    var done = false;
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('timeout: ' + name));
      }, ms);
      Promise.resolve(p).then(function (v) {
        if (done) return;
        done = true; clearTimeout(t); resolve(v);
      }, function (e) {
        if (done) return;
        done = true; clearTimeout(t); reject(e);
      });
    });
  }

  function wrap(c) {
    if (!c) return false;
    var orig = c.rpc;
    if (typeof orig !== 'function') return false;
    if (c.__gate43wrapped && c.__gate43fn === orig) return true;   /* ملف تاني غيّر النداء؟ نلفّه تاني */
    var bound = orig.bind(c);
    var w = function (name, args) {
      var p;
      try { p = bound(name, args); } catch (e) { return thenable(Promise.reject(e)); }
      if (!isAdminCall(name)) return p;
      return thenable(withTimeout(p, RPC_TIMEOUT, name));
    };
    c.rpc = w;
    c.__gate43fn = w;
    c.__gate43wrapped = 1;
    return true;
  }

  /* ---------- تنبيه مكان الفراغ ---------- */
  var shownAt = 0;

  function btn(text, bg, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'margin:6px 6px 0 0;padding:9px 14px;border:0;border-radius:11px;font-family:inherit;' +
      'font-size:.85rem;font-weight:800;cursor:pointer;background:' + bg + ';color:#0f172a';
    b.onclick = onClick;
    return b;
  }

  function notice() {
    var m = document.getElementById('accMain');
    if (!m) return;
    if (document.getElementById('g43note')) return;
    var box = document.createElement('div');
    box.id = 'g43note';
    box.style.cssText = 'margin:10px 0;padding:12px 14px;border-radius:14px;background:rgba(251,191,36,.16);' +
      'border:1px solid rgba(251,191,36,.45);color:#fde68a;font-size:.9rem;line-height:1.7;text-align:right';
    box.appendChild(document.createTextNode('الحسابات مش بترد. جرّب تاني، ولو فضلت فاضية اعمل تحديث للصفحة.'));
    box.appendChild(document.createElement('br'));
    box.appendChild(btn('جرّب تاني', '#fbbf24', function () {
      var b = document.querySelector('#adminTabs button[data-t="acc"]');
      if (b) b.click();
      else if (window.location) window.location.reload();
    }));
    box.appendChild(btn('تحديث الصفحة', '#94a3b8', function () { window.location.reload(); }));
    m.appendChild(box);
    shownAt = Date.now();
  }

  function accTabOpen() {
    try {
      var s = document.getElementById('adminScreen');
      if (!s || s.classList.contains('hidden')) return false;
      return s.getAttribute('data-tab') === 'acc';
    } catch (e) { return false; }
  }

  function blank() {
    var m = document.getElementById('accMain');
    if (!m) return false;
    if (m.getClientRects().length === 0) return false;
    var txt = (m.textContent || '').trim();
    if (txt !== '') return false;
    var list = document.getElementById('accList');
    if (list && list.childElementCount) return false;
    return true;
  }

  function tick() {
    try {
      if (document.hidden) return;
      if (document.getElementById('g43note')) return;
      if (!accTabOpen()) return;
      if (!blank()) return;
      var m = document.getElementById('accMain');
      if (!m) return;
      if (!m.__g43since) m.__g43since = Date.now();
      if (Date.now() - m.__g43since > BLANK_AFTER) notice();
    } catch (e) {}
  }

  /* صفّر العدّاد أول ما الشاشة تعرض أي حاجة */
  function hook() {
    try {
      var m = document.getElementById('accMain');
      if (m && window.MutationObserver) {
        new MutationObserver(function () {
          try {
            if ((m.textContent || '').trim() !== '') m.__g43since = 0;
          } catch (e) {}
        }).observe(m, { childList: true, characterData: true, subtree: true });
      }
    } catch (e) {}
    setInterval(tick, 1000);
  }

  var tries = 0;
  var iv = setInterval(function () {
    try {
      if (wrap(client())) { clearInterval(iv); return; }
      if (++tries > 1200) clearInterval(iv);
    } catch (e) {}
  }, 100);
  try { if (wrap(client())) clearInterval(iv); } catch (e) {}

  /* لو أي ملف تاني استبدل النداء بعدنا، نرجّع اللفّة كل شوية */
  setInterval(function () { try { wrap(client()); } catch (e) {} }, 2000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})();
