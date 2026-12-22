/* gate52-admin-polish.js — تلات تحسينات في لوحة الأدمن (١٧ ديسمبر ٢٠٢٦)
   (أ) قايمة الحسابات: الأحدث ظهورًا فوق (وبعده الأحدث إنشاءً).
   (ب) زرار 📋 نسخ جنب كل كود بيظهر (كودات المشتركين + كودات الأجهزة + الكود الجديد).
   (ج) كارت «نتائج تنافس» بقى له قسمه (تاب 🔥 تنافس) مش عايم على كل الأقسام.
   القواعد: كله جوه الحزمة الموجودة (مفيش ملف ولا طلب جديد)، والشغل ما يبدأش
   غير لما لوحة الأدمن تتفتح — الطالب العادي مش بيتنفذ عنده أي حاجة.
   للرجوع: امسح البلوك ده من آخر ttt-bundle-c.js وأعد بناء الحزمة. */
(function () {
  'use strict';
  if (window.__g52) return;
  window.__g52 = 1;

  var started = false;

  /* ============ (أ) الحسابات: الأحدث ظهورًا فوق ============ */
  function ts(v) { var t = v ? Date.parse(v) : 0; return isNaN(t) ? 0 : t; }

  function sortRows(a) {
    try {
      a.sort(function (x, y) {
        var sx = ts(x.seen), sy = ts(y.seen);
        if (sx !== sy) return sy - sx;              /* الأحدث ظهورًا الأول */
        var cx = ts(x.created), cy = ts(y.created);
        if (cx !== cy) return cy - cx;              /* اللي لسه ما ظهرش: الأحدث إنشاءً الأول */
        return String(x.nick || '').localeCompare(String(y.nick || ''));
      });
    } catch (e) {}
    return a;
  }

  function hookRpc() {
    if (window.__g52rpc || typeof sb === 'undefined' || !sb || typeof sb.rpc !== 'function') return;
    window.__g52rpc = 1;
    var orig = sb.rpc.bind(sb);
    sb.rpc = function (name, args) {
      var p = orig(name, args);
      if (name !== 'admin_acct_list' || !p || typeof p.then !== 'function') return p;
      return p.then(function (r) {
        if (r && Array.isArray(r.data)) sortRows(r.data);
        else if (r && r.data && Array.isArray(r.data.rows)) sortRows(r.data.rows);
        return r;
      });
    };
  }

  /* ============ (ب) زرار نسخ جنب الكود ============ */
  function clean(t) { return String(t || '').replace(/[^A-Za-z0-9]/g, ''); }

  function copied(btn) {
    if (!btn) return;
    var o = btn.getAttribute('data-o') || btn.textContent;
    btn.setAttribute('data-o', o);
    btn.textContent = '✅';
    setTimeout(function () { btn.textContent = o; }, 1100);
  }

  function fbCopy(txt, btn) {
    try {
      var t = document.createElement('textarea');
      t.value = txt;
      t.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0';
      document.body.appendChild(t);
      t.select(); t.setSelectionRange(0, txt.length);
      document.execCommand('copy');
      t.parentNode.removeChild(t);
      copied(btn);
    } catch (e) {}
  }

  function doCopy(txt, btn) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { copied(btn); }, function () { fbCopy(txt, btn); });
        return;
      }
    } catch (e) {}
    fbCopy(txt, btn);
  }

  function mkBtn(txt) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'g52cp';
    b.textContent = '📋';
    b.title = 'نسخ الكود';
    b.onclick = function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      doCopy(txt, b);
    };
    return b;
  }

  /* الكود يتلف ويتحط جنبه الزرار، من غير ما نغيّر أي حاجة تانية في الصف */
  function attach(el, txt, wide) {
    if (!el || el.__g52 || !txt) return;
    el.__g52 = 1;
    var b = mkBtn(txt);
    var w = document.createElement('span');
    w.className = 'g52w' + (wide ? ' wide' : '');
    if (el.parentNode) el.parentNode.insertBefore(w, el);
    w.appendChild(el);
    w.appendChild(b);
  }

  function addCopy() {
    var i, el;
    /* كودات المشتركين في قسم «الاشتراك والرموز» (gate18) */
    var subs = document.querySelectorAll('#g18subs .g18cd');
    for (i = 0; i < subs.length; i++) attach(subs[i], clean(subs[i].textContent), false);
    /* كودات الأجهزة في #lockCard */
    var cds = document.querySelectorAll('#lockCard .lkIt .cd');
    for (i = 0; i < cds.length; i++) attach(cds[i], clean(cds[i].textContent), true);
    /* الكود الجديد اللي بيطلع بعد التوليد */
    var nw = document.querySelectorAll('#lockCard .lkNew b');
    for (i = 0; i < nw.length; i++) {
      el = nw[i];
      if (el.__g52) continue;
      el.__g52 = 1;
      el.parentNode.insertBefore(mkBtn(clean(el.textContent)), el.nextSibling);
    }
  }

  /* ============ (ج) كارت «نتائج تنافس» في قسمه ============ */
  function placeTan() {
    var c = document.getElementById('tanAdmCard');
    if (c && c.getAttribute('data-grp') !== 'tan') c.setAttribute('data-grp', 'tan');
  }

  function tabClick(e) {
    var b = e && e.target && e.target.closest ? e.target.closest('#adminTabs button[data-t="tan"],#admDr [data-t="tan"]') : null;
    if (!b) return;
    var s = document.getElementById('adminScreen');
    if (s) s.setAttribute('data-tab', 'tan');
    var t = document.getElementById('adminTabs');
    if (t) [].forEach.call(t.children, function (x) { x.classList.toggle('on', x.getAttribute('data-t') === 'tan'); });
  }

  function css() {
    if (document.getElementById('g52css')) return;
    var s = document.createElement('style');
    s.id = 'g52css';
    s.textContent = [
      '.g52w{display:flex;align-items:center;gap:6px;min-width:0}',
      '.g52w.wide{flex:1}',
      '.g52w .g52cp{flex:0 0 auto;margin:0;padding:2px 7px;border:1px solid rgba(196,181,253,.3);',
      'border-radius:9px;background:rgba(255,255,255,.1);color:#fff;font-size:.8rem;line-height:1.5;cursor:pointer}',
      '.g52w .g52cp:active{background:rgba(255,255,255,.25)}',
      '#lockCard .lkNew .g52cp{margin:0 3px;vertical-align:middle}',
      /* كارت نتائج تنافس: بيبان في تاب تنافس بس */
      '#adminScreen[data-tab]:not([data-tab="tan"])>#tanAdmCard{display:none!important}',
      '#adminScreen[data-tab="tan"]>.card[data-grp]:not([data-grp="tan"]){display:none!important}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  /* ============ التشغيل: أول ما لوحة الأدمن تتفتح بس ============ */
  function boot() {
    var s = document.getElementById('adminScreen');
    if (!s || s.classList.contains('hidden')) return false;
    css();
    if (!started) {
      started = true;
      hookRpc();
      document.addEventListener('click', tabClick, true);
    }
    addCopy();
    placeTan();
    return true;
  }

  setInterval(boot, 1200);
  boot();
  window.__g52 = { sort: sortRows, boot: boot };
})();
