/* gate42-rpc-cache.js — تخفيف بطء شاشة الحسابات في لوحة الأدمن.
   ملف جديد مستقل، مش بيعدّل أي ملف موجود.
   بيعمل ٣ حاجات صغيرة:
   ١) كاش ١٥ ثانية لنداء admin_acct_list بس (أغلى نداء في الشاشة).
   ٢) دمج النداءات المتزامنة المتكررة (نفس النداء شغال؟ ما نعملوش تاني، نستنى نفس النتيجة).
   ٣) سطر «بحمّل...» أول ما تتفتح شاشة الأدمن بدل ما تفضل فاضية.
   أي عملية تغيير (إيقاف/فتح/إلغاء كود/حذف حساب...) بتفضّي الكاش فورًا، فاللي بيشوفه الأدمن بعد أي عملية بيبقى جديد.
   لإلغاء كل ده: امسح سطر <script src="gate42-rpc-cache.js?v=1"></script> من index.html
*/
(function () {
  'use strict';
  if (window.__gate42) return;
  window.__gate42 = 1;

  var TTL = 15000;                 // مدة الكاش بالمللي ثانية
  var CACHED = { admin_acct_list: 1 };
  var MUTATING = {
    admin_acct_bulk: 1, admin_acct_delete: 1, admin_acct_reset: 1, admin_acct_set_username: 1,
    admin_acct_rename: 1, admin_remove_member: 1, admin_unbind_member: 1, admin_device_remove: 1,
    acct_signup: 1, acct_set: 1, acct_change_pass: 1, rename_member: 1,
    lock_admin_new: 1, lock_admin_revoke: 1, lock_admin_extend: 1, lock_admin_reset_devices: 1,
    lock_activate: 1, pay_set: 1
  };

  var cache = {};                  // name -> { t: ms, v: data }
  var inflight = {};               // key  -> promise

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

  function keyOf(name, args) {
    var k = '';
    try { k = JSON.stringify(args || {}); } catch (e) { k = ''; }
    return name + '|' + k;
  }

  function clearCache() { cache = {}; }

  function wrap(c) {
    if (!c) return false;
    if (c.__gate42wrapped) return true;
    var orig = c.rpc;
    if (typeof orig !== 'function') return false;
    var bound = orig.bind(c);

    c.rpc = function (name, args) {
      try {
        if (MUTATING[name]) clearCache();

        if (CACHED[name]) {
          var hit = cache[name];
          if (hit && hit.v && (Date.now() - hit.t) < TTL) {
            return thenable(Promise.resolve({ data: hit.v, error: null }));
          }
        }

        var k = keyOf(name, args);
        if (inflight[k]) return thenable(inflight[k]);

        var p = Promise.resolve(bound(name, args)).then(function (r) {
          delete inflight[k];
          if (CACHED[name] && r && !r.error && r.data) {
            cache[name] = { t: Date.now(), v: r.data };
          }
          return r;
        }, function (e) {
          delete inflight[k];
          throw e;
        });
        inflight[k] = p;
        return thenable(p);
      } catch (e) {
        return thenable(Promise.resolve(bound(name, args)));
      }
    };
    c.__gate42wrapped = 1;
    return true;
  }

  /* سطر «بحمّل...» بدل ما الشاشة تفضل فاضية */
  function placeholder() {
    try {
      var m = document.getElementById('accMain');
      if (!m) return;
      var list = document.getElementById('accList');
      if (list && list.childElementCount) return;
      if ((m.textContent || '').trim() !== '') return;
      m.textContent = 'بحمّل...';
    } catch (e) {}
  }

  var tries = 0;
  var iv = setInterval(function () {
    try {
      if (wrap(client())) { clearInterval(iv); return; }
      if (++tries > 1200) clearInterval(iv);
    } catch (e) {}
  }, 100);

  try { if (wrap(client())) clearInterval(iv); } catch (e) {}

  function hook() {
    try {
      var scr = document.getElementById('adminScreen');
      if (scr && window.MutationObserver) {
        new MutationObserver(function () {
          if (!scr.classList.contains('hidden')) setTimeout(placeholder, 60);
        }).observe(scr, { attributes: true, attributeFilter: ['class'] });
      }
      document.addEventListener('click', function (e) {
        var t = e.target;
        try { if (t && t.closest && t.closest('#adminTabs button')) setTimeout(placeholder, 40); } catch (e2) {}
      }, true);
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})();
