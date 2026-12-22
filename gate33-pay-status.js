/* gate33-pay-status.js
   قسم «المدفوعات» جوه لوحة الأدمن (قائمة المزيد).
   بيعرض بس الحسابات اللي فعّلت كود اشتراك شغّال (مصدر الحقيقة: lock_admin_list، نفس اللي لوحة الرموز بتقراه)،
   مع علامة ✅ مدفوع / ⏳ لسه، وملخص فوق، وتاريخ آخر دفعة.
   المفتاح = اليوزر الفريد (u:<user>)، ولو الحساب من غير يوزر مفتاحه n:<الاسم الظاهر>.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم.
   الإلغاء = امسح سطر <script src="gate33-pay-status.js"> من index.html.
   محتاج جدول ودالتين في الداتابيز (gate33-pay-status.sql). */
(function () {
  'use strict';
  try {
    if (window.__gate33) return;
    window.__gate33 = 1;

    var PAID = '✅ مدفوع';
    var DUE  = '⏳ لسه';
    var TAB_TXT = '💰 المدفوعات';
    var BADGE_CSS = 'flex:none;width:auto;margin:0 0 0 6px;padding:3px 9px;font-size:.72rem;' +
                    'align-self:center;cursor:pointer;border:none;font-family:inherit;line-height:1.6';

    var map = {};          // handle -> {paid, paid_at}
    var subs = null;       // [{nick, status, expires_at}] من lock_admin_list
    var accounts = null;   // [{nick, user}] من admin_acct_list (للعرض واليوزر)
    var loaded = false, loading = false, subsLoaded = false, accLoaded = false, note = '';

    function $(id) { return document.getElementById(id); }
    function txt(el) { return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    function client() {
      try { if (typeof sb !== 'undefined' && sb) return sb; } catch (e) {}
      try { return window.sb || null; } catch (e) { return null; }
    }
    function callRpc(n, a) {
      var c = client();
      if (!c) return Promise.resolve({ data: null, error: { message: 'no client' } });
      return Promise.resolve(c.rpc(n, a || {})).then(function (r) { return r || {}; }, function (e) { return { error: e }; });
    }
    function arDate(t) {
      if (!t) return '';
      try { return new Date(t).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }
    function handleOf(nick, user) {
      var u = user ? String(user).trim().toLowerCase() : '';
      if (u) return 'u:' + u;
      var n = nick ? String(nick).trim() : '';
      return n ? 'n:' + n : '';
    }
    function accountFor(nick) {
      if (!accounts) return null;
      for (var i = 0; i < accounts.length; i++) if (accounts[i] && accounts[i].nick === nick) return accounts[i];
      return null;
    }
    /* الأسماء اللي عندها اشتراك شغّال، من نفس مصدر لوحة الرموز */
    function activeNicks() {
      if (!subs) return [];
      var seen = {}, out = [];
      subs.forEach(function (s) {
        if (!s || s.status !== 'active' || !s.nick) return;
        if (seen[s.nick]) return;
        seen[s.nick] = 1;
        out.push({ nick: s.nick, expires_at: s.expires_at || null });
      });
      return out;
    }

    function loadSubs(cb) {
      return callRpc('lock_admin_list').then(function (r) {
        var d = r && r.data;
        if (!Array.isArray(d)) { note = 'مش قادر أقرأ قايمة الاشتراكات.'; subsLoaded = false; renderPay(); return; }
        subs = d; subsLoaded = true; note = '';
        renderPay();
        if (cb) cb();
      }, function () { note = 'مش قادر أقرأ قايمة الاشتراكات.'; renderPay(); });
    }
    function loadAccounts(cb) {
      if (accLoaded) { if (cb) cb(); return; }
      return callRpc('admin_acct_list').then(function (r) {
        var d = r && r.data;
        if (!Array.isArray(d)) { accLoaded = false; if (cb) cb(); return; }
        accounts = d; accLoaded = true;
        renderPay();
        if (cb) cb();
      }, function () { accLoaded = false; if (cb) cb(); });
    }
    function load(force) {
      if (loading) return Promise.resolve();
      if (loaded && !force) return Promise.resolve();
      loading = true;
      return callRpc('pay_list').then(function (r) {
        loading = false;
        var d = r && r.data;
        if (!d || d.denied) { renderPay(); return; }
        map = {};
        (Array.isArray(d) ? d : []).forEach(function (x) {
          if (x && x.handle) map[String(x.handle).toLowerCase()] = { paid: !!x.paid, paid_at: x.paid_at || null };
        });
        loaded = true;
        renderPay();
      }, function () { loading = false; renderPay(); });
    }

    function toggle(handle, nick, btn) {
      var now = !(map[handle] && map[handle].paid);
      if (btn) btn.disabled = true;
      return callRpc('pay_set', { p_handle: handle, p_paid: now, p_nick: nick }).then(function (r) {
        if (btn) btn.disabled = false;
        var d = r && r.data;
        if (!d || d.denied || d.r !== 'ok') return;
        map[handle] = { paid: now, paid_at: d.paid_at || (now ? new Date().toISOString() : null) };
        renderPay();
      }, function () { if (btn) btn.disabled = false; });
    }

    function summaryText() {
      var list = activeNicks();
      var paid = 0, last = null;
      list.forEach(function (x) {
        var a = accountFor(x.nick);
        var st = map[handleOf(x.nick, a && a.user)];
        if (st && st.paid) { paid++; if (st.paid_at && (!last || st.paid_at > last)) last = st.paid_at; }
      });
      return 'مدفوع: ' + paid + ' — لسه: ' + (list.length - paid) + (last ? ' — آخر دفعة: ' + arDate(last) : '');
    }

    /* ---------- القسم ---------- */
    function addCss() {
      if ($('g33Style')) return;
      var st = document.createElement('style');
      st.id = 'g33Style';
      st.textContent = [
        '#adminScreen[data-tab="pay"] > .card:not(#payCard){display:none!important}',
        '#payCard .it{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;',
        'background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.22);margin-bottom:8px;color:#f5f3ff}',
        '#payCard .it .av{flex:0 0 auto;width:38px;height:38px;border-radius:12px;',
        'background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;display:flex;align-items:center;',
        'justify-content:center;font-weight:800;font-size:1rem}',
        '#payCard .it .nm{flex:1 1 auto;min-width:0}',
        '#payCard .it .nm b{display:block;font-size:.95rem;line-height:1.5}',
        '#payCard .it .nm small{display:block;font-size:.74rem;color:#c4b5fd;line-height:1.6}'
      ].join('');
      document.head.appendChild(st);
    }

    function ensureCard() {
      var scr = $('adminScreen'); if (!scr) return null;
      var card = $('payCard');
      if (card) return card;
      card = document.createElement('div');
      card.className = 'card';
      card.id = 'payCard';
      card.setAttribute('data-grp', 'pay');
      card.innerHTML = '<h3 class="sec">💰 المدفوعات</h3>' +
        '<div class="sub" id="paySum" style="margin:0 2px 10px;font-size:.85rem;color:#fde68a"></div>' +
        '<div id="payList"></div>';
      var first = scr.querySelector('.card');
      if (first && first.parentNode) first.parentNode.insertBefore(card, first);
      else scr.appendChild(card);
      return card;
    }

    function renderPay() {
      addCss();
      var card = ensureCard(); if (!card) return;
      var sum = $('paySum');
      var list = activeNicks();
      if (sum) {
        var s = subsLoaded ? summaryText() : (note || 'بحمّل...');
        if (txt(sum) !== s) sum.textContent = s;
      }
      var L = $('payList'); if (!L) return;
      if (!subsLoaded) { L.textContent = ''; L.removeAttribute('data-sig'); return; }
      var sig = list.map(function (x) {
        var a = accountFor(x.nick);
        var st = map[handleOf(x.nick, a && a.user)];
        return x.nick + (a && a.user ? '@' + a.user : '') + (st && st.paid ? '1' : '0');
      }).join('|');
      if (L.getAttribute('data-sig') === sig) return;
      L.setAttribute('data-sig', sig);
      L.textContent = '';
      if (!list.length) {
        var empty = document.createElement('div');
        empty.className = 'sub';
        empty.setAttribute('style', 'text-align:center;padding:12px;color:#c4b5fd');
        empty.textContent = 'مفيش اشتراكات شغّالة دلوقتي.';
        L.appendChild(empty);
        return;
      }
      list.forEach(function (x) {
        var a = accountFor(x.nick);
        var handle = handleOf(x.nick, a && a.user);
        if (!handle) return;
        var st = map[handle] || { paid: false };
        var it = document.createElement('div');
        it.className = 'it';
        it.setAttribute('data-g33row', handle);
        var av = document.createElement('div'); av.className = 'av'; av.textContent = (x.nick || '?').trim().charAt(0);
        var nm = document.createElement('div'); nm.className = 'nm';
        var b = document.createElement('b'); b.textContent = x.nick;
        var u = document.createElement('small'); u.className = 'u'; u.textContent = (a && a.user) ? '@' + a.user : '—';
        nm.appendChild(b); nm.appendChild(document.createTextNode(' ')); nm.appendChild(u);
        if (st.paid && st.paid_at) {
          var d = document.createElement('small');
          d.setAttribute('style', 'display:block;margin-top:2px;color:#a7f3d0');
          d.textContent = 'آخر دفعة: ' + arDate(st.paid_at);
          nm.appendChild(d);
        }
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'accTag ' + (st.paid ? 'ok' : 'no');
        btn.setAttribute('style', BADGE_CSS);
        btn.title = 'دوس لتبديل حالة الدفع';
        btn.textContent = st.paid ? PAID : DUE;
        btn.onclick = function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } toggle(handle, x.nick, btn); };
        it.appendChild(av); it.appendChild(nm); it.appendChild(btn);
        L.appendChild(it);
      });
    }

    /* ---------- التنقل ---------- */
    function openPay() {
      ensureCard();
      var scr = $('adminScreen');
      if (scr) {
        scr.setAttribute('data-tab', 'pay');
        var tabs = $('adminTabs');
        if (tabs) [].forEach.call(tabs.children, function (x) { x.classList.toggle('on', x.getAttribute('data-t') === 'pay'); });
        try { window.scrollTo(0, 0); } catch (e) {}
      }
      renderPay();
      loadAccounts();
      loadSubs();
      load(false);
    }

    function ensureNav() {
      var tabs = $('adminTabs');
      if (tabs && !tabs.querySelector('button[data-t="pay"]')) {
        var b = document.createElement('button');
        b.setAttribute('data-t', 'pay');
        b.textContent = TAB_TXT;
        b.onclick = function () { openPay(); };
        tabs.appendChild(b);
      }
      var ls = document.querySelector('#admDr .ls');
      if (ls && !ls.querySelector('[data-t="pay"]')) {
        var gh = document.createElement('div'); gh.className = 'grp'; gh.textContent = 'الفلوس';
        var it = document.createElement('button');
        it.type = 'button'; it.className = 'it'; it.setAttribute('data-t', 'pay');
        var ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = '💰';
        var lb = document.createElement('span'); lb.className = 'lb'; lb.textContent = 'المدفوعات';
        it.appendChild(ic); it.appendChild(lb);
        it.onclick = function () {
          openPay();
          var bk = $('admBk'); if (bk && bk.onclick) bk.onclick({ target: bk });
        };
        var kids = [].slice.call(ls.children);
        var at = -1, inGroup = false;
        for (var i = 0; i < kids.length; i++) {
          if (kids[i].classList.contains('grp')) {
            if (inGroup) { at = i; break; }
            inGroup = (txt(kids[i]) === 'الطلاب');
          }
          if (inGroup) at = i + 1;
        }
        if (at >= 0 && at <= kids.length) {
          var ref = kids[at] || null;
          ls.insertBefore(gh, ref);
          ls.insertBefore(it, ref);
        } else {
          ls.appendChild(gh); ls.appendChild(it);
        }
      }
    }

    /* ---------- التشغيل ---------- */
    var t = null;
    function schedule() { clearTimeout(t); t = setTimeout(function () { try { ensureNav(); } catch (e) {} }, 150); }
    try {
      new MutationObserver(function () { if ($('adminScreen')) schedule(); })
        .observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}

    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var scr = $('adminScreen');
      if (scr && !scr.classList.contains('hidden')) {
        ensureNav();
        if (scr.getAttribute('data-tab') === 'pay' && !subsLoaded) { loadSubs(); load(false); }
      }
      if (tries > 60) clearInterval(iv);
    }, 500);
  } catch (e) { /* أي خطأ: منعملش حاجة، اللوحة بتفضل زي ما هي */ }
})();
