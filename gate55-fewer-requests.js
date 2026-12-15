/* gate55-fewer-requests.js — نفس الشاشات، طلبات أقل للداتابيز.
   ليه: من قياسات الداتابيز (٢٤ ساعة)، أكتر تلات نداءات بتاكل وقت:
   content_quiz_v1 (٨٦٤٦ نداء × ٢٦١ مللي = ~٣٧ دقيقة CPU)، lock_status (٥٦٦٢ × ٦١ مللي)،
   acct_status (١٢٨٤٩ × ٣٧ مللي). والنداءات دي بتتكرر كل ما الطالب يفتح شاشة أو كل دقيقة.
   إيه: كاش صغير في المتصفح — نفس النداء بنفس المدخلات بيرجع من الذاكرة بدل ما ينزل للداتابيز:
   • محتوى الأسئلة: دقيقتين (وبس لما المحتوى مفتوح، مش مقفول).
   • حالة القفل: ٤٥ ثانية.
   • حالة الحساب: ١٠٠ ثانية (نبضة الحضور بدل كل دقيقة).
   وأي عملية تغيير (تفعيل كود، دخول، إنشاء حساب، ربط جهاز) بتفضّي الكاش فورًا، فاللي بيشوفه الطالب بعدها جديد.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم. الرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  if (window.__gate55) return;
  window.__gate55 = 1;

  var TTL = {
    content_quiz_v1: 600000,   /* محتوى الأسئلة: ١٠ دقايق (توفير في استهلاك البيانات) */
    content_files_v1: 600000,  /* محتوى الملازم: ١٠ دقايق */
    lock_status: 45000,        /* حالة القفل: ٤٥ ثانية */
    acct_status: 100000        /* نبضة الحساب: ١٠٠ ثانية بدل ٦٠ */
  };

  /* أي نداء من دول بيفضّي الكاش: بعديه لازم نشوف الداتا الجديدة */
  var FLUSH = {
    acct_signup: 1, acct_set: 1, acct_change_pass: 1, acct_login: 1,
    lock_activate: 1, bind_device: 1, lock_admin_revoke: 1, lock_admin_new: 1
  };

  var store = {};

  function keyOf(name, args) {
    try { return name + '|' + JSON.stringify(args || {}); } catch (e) { return name + '|'; }
  }

  function thenable(p) {
    return {
      then: function (a, b) { return p.then(a, b); },
      catch: function (b) { return p.catch(b); },
      finally: function (f) { return p.finally(f); }
    };
  }

  function ok(name, data) {
    if (!data || typeof data !== 'object') return false;
    if (name === 'content_quiz_v1' || name === 'content_files_v1') return data.locked === false;
    return true;
  }

  function wrap(c) {
    if (!c || typeof c.rpc !== 'function') return false;
    if (c.__gate55) return true;
    var orig = c.rpc.bind(c);

    c.rpc = function (name, args) {
      try {
        if (FLUSH[name]) store = {};
        var ttl = TTL[name];
        if (!ttl) return orig(name, args);

        var k = keyOf(name, args);
        var hit = store[name];
        if (hit && hit.k === k && (Date.now() - hit.t) < ttl) {
          return thenable(Promise.resolve({ data: hit.v, error: null }));
        }

        var p = Promise.resolve(orig(name, args)).then(function (r) {
          if (r && !r.error && ok(name, r.data)) store[name] = { k: k, t: Date.now(), v: r.data };
          return r;
        }, function (e) { throw e; });
        return thenable(p);
      } catch (e) {
        return orig(name, args);
      }
    };
    c.__gate55 = 1;
    return true;
  }

  function client() {
    try { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; } catch (e) {}
    try { if (window.sb && window.sb.rpc) return window.sb; } catch (e) {}
    return null;
  }

  var tries = 0;
  var iv = setInterval(function () {
    try { if (wrap(client())) { clearInterval(iv); return; } } catch (e) {}
    if (++tries > 600) clearInterval(iv);
  }, 100);
  try { if (wrap(client())) clearInterval(iv); } catch (e) {}

  window.__gate55 = {
    clear: function () { store = {}; },
    stats: function () {
      var o = {};
      for (var k in store) if (store.hasOwnProperty(k)) o[k] = { age_ms: Date.now() - store[k].t, ttl: TTL[k] };
      return o;
    }
  };
})();
