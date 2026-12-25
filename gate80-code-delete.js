/* gate80-code-delete.js — زر «🗑 امسح الرمز نهائي» في لوحة الأدمن (ملف جديد مستقل)
   إيه: بضيف زرار في كل صف رمز — في «الاشتراك والرموز» (الرموز اللي لسه ما اتفاعلتش)
        وفي قايمة «المشتركين» (الاشتراكات الشغالة) — وبيمسح الرمز من السستم خالص (مش إلغاء، مسح).
        المسح بينادي دالة السيرفر lock_admin_delete_code، وبعدها الجهاز اللي فعّل الرمز
        بيبقى مقفول لأن lock_status مش بيلاقي أي رمز شغال للحساب ده.
        قبل المسح بيطلع تأكيد واضح فيه الرمز نفسه، ومفيش مسح من غير ما تأكده.
   مين: الأدمن بس — الدالة نفسها بترفض أي حد تاني (بتتأكد من إيميل الأدمن جوه الداتابيز)،
        والزرار مش بيظهر أصلاً بره لوحة الأدمن.
   ليه مفيش أي لمس: مش بيعدّل أي ملف قديم ومش بيعمل أي طلب للداتابيز غير لما تدوس المسح.
   الرجوع: امسح سطر <script src="gate80-code-delete.js?v=1"></script> من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate80) return;
    window.__gate80 = 1;

    var FN = 'lock_admin_delete_code';

    /* ===== CSS محصور في صفوف الأدمن بس (مفيش أي لمس لأي ملف تاني) =====
       الهدف: مفيش أي زرار يتقص أو يتداخل. الأزرار الصغيرة تلتف على سطرين على الموبايل،
       وسطر واحد على الشاشة الكبيرة، وزرار المسح سطر لوحده بعرض الكارت. */
    function css() {
      if (document.getElementById('g80Css')) return;
      var st = document.createElement('style');
      st.id = 'g80Css';
      st.textContent = [
        /* محصور في صفوف «المشتركين» بس. !important عشان نضمن إننا نكسب أي ستايل قديم
           محمّل بعدنا (ttt-admin-noscroll بيفرض flex على .tttOps) */
        '#g18subs .g18row .g18ops,#g18subs .g18row .tttOps{display:grid !important;',
        'grid-template-columns:repeat(2,minmax(0,1fr)) !important;grid-auto-rows:auto !important;',
        'gap:8px !important;margin:8px 0 0 !important;flex-wrap:wrap !important;align-items:stretch !important}',
        '#g18subs .g18row .g18ops>button,#g18subs .g18row .tttOps>button{width:100% !important;',
        'min-width:0 !important;max-width:100% !important;flex:0 0 auto !important;',
        'margin:0 !important;padding:9px 8px !important;border:0 !important;border-radius:11px !important;',
        'font-family:inherit !important;font-size:.82rem !important;font-weight:800 !important;',
        'cursor:pointer !important;line-height:1.35 !important;white-space:normal !important;',
        'word-break:break-word !important;box-sizing:border-box !important;overflow:visible !important;',
        'text-align:center !important;height:auto !important;min-height:0 !important}',
        /* لو الأزرار عددها فردي، آخر زرار ياخد السطر كله بدل ما يبان مقصوص */
        '#g18subs .g18row .g18ops>button:last-child:nth-child(odd),',
        '#g18subs .g18row .tttOps>button:last-child:nth-child(odd){grid-column:1 / -1 !important}',
        '#g18subs .g18row,#lockList .lkIt{overflow:visible !important;box-sizing:border-box}',
        '#g18subs .g80del,#lockList .g80del{display:block !important;width:100% !important;max-width:100% !important;',
        'box-sizing:border-box !important;margin:10px 0 0 !important;padding:9px 12px !important;',
        'border:1px solid rgba(248,113,113,.65) !important;border-radius:11px !important;',
        'background:rgba(127,29,29,.45) !important;color:#fecaca !important;font-family:inherit !important;',
        'font-size:.82rem !important;font-weight:800 !important;line-height:1.35 !important;',
        'white-space:normal !important;cursor:pointer !important;text-align:center !important}'
      ].join('');
      (document.head || document.documentElement).appendChild(st);
    }
    var busy = false, decorating = false, iv = null, tries = 0;

    function $(id) { return document.getElementById(id); }
    function client() {
      try { if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') return sb; } catch (e) {}
      try { if (window.sb && typeof window.sb.rpc === 'function') return window.sb; } catch (e) {}
      return null;
    }
    function norm(c) { return String(c || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase(); }
    function fmt(c) {
      c = norm(c);
      if (c.length !== 10) return String(c || '');
      return c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8, 10);
    }

    function toast(msg) {
      var t = $('g80Toast');
      if (t) t.remove();
      t = document.createElement('div');
      t.id = 'g80Toast';
      t.textContent = msg;
      t.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:99997;' +
        'max-width:86vw;background:#fff;color:#0f172a;padding:11px 18px;border-radius:14px;' +
        'font-weight:700;font-size:.9rem;box-shadow:0 8px 24px rgba(0,0,0,.45);text-align:center;direction:rtl';
      document.body.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.remove(); }, 3000);
    }

    /* ===== نافذة التأكيد ===== */
    function confirmDelete(code, nick, onOk) {
      var old = $('g80Modal');
      if (old) old.remove();

      var wrap = document.createElement('div');
      wrap.id = 'g80Modal';
      wrap.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,.78);z-index:99998;' +
        'display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl';

      var box = document.createElement('div');
      box.style.cssText = 'width:100%;max-width:420px;background:#1e1b4b;color:#f5f3ff;border:1px solid rgba(248,113,113,.55);' +
        'border-radius:18px;padding:18px;box-shadow:0 18px 50px rgba(0,0,0,.55)';

      var h = document.createElement('div');
      h.textContent = '🗑 مسح الرمز نهائي';
      h.style.cssText = 'font-size:1.1rem;font-weight:800;color:#fca5a5;margin-bottom:10px';
      box.appendChild(h);

      var cd = document.createElement('div');
      cd.textContent = fmt(code);
      cd.style.cssText = 'font-size:1.25rem;font-weight:800;letter-spacing:1px;direction:ltr;text-align:center;' +
        'background:rgba(255,255,255,.08);border-radius:12px;padding:10px;margin-bottom:10px';
      box.appendChild(cd);

      var d = document.createElement('div');
      d.style.cssText = 'font-size:.92rem;line-height:1.7;color:#e2e8f0';
      d.textContent = nick
        ? 'الرمز ده شغال على حساب «' + nick + '». لو مسحته، اشتراكه هيتقفل على الأجهزة اللي عليه ومش هيرجع تاني، والرمز مش هيتفعّل تاني أبدًا.'
        : 'الرمز ده لسه ما اتفاعلش. لو مسحته هيتشال من السستم خالص ومش هينفع يتفعّل ولا يتوزّع تاني.';
      box.appendChild(d);

      var note = document.createElement('div');
      note.textContent = 'مفيش رجوع بعد المسح.';
      note.style.cssText = 'margin-top:8px;font-size:.86rem;font-weight:800;color:#fcd34d';
      box.appendChild(note);

      var bt = document.createElement('div');
      bt.style.cssText = 'display:flex;gap:8px;margin-top:14px';

      var no = document.createElement('button');
      no.type = 'button';
      no.textContent = 'إلغاء';
      no.style.cssText = 'flex:1;margin:0;padding:12px;border:0;border-radius:13px;background:rgba(148,163,184,.28);' +
        'color:#f1f5f9;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer';
      no.onclick = function () { wrap.remove(); };

      var ok = document.createElement('button');
      ok.type = 'button';
      ok.textContent = 'امسح نهائي';
      ok.style.cssText = 'flex:1;margin:0;padding:12px;border:0;border-radius:13px;background:#dc2626;' +
        'color:#fff;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer';
      ok.onclick = function () { wrap.remove(); onOk(); };

      bt.appendChild(ok);
      bt.appendChild(no);
      box.appendChild(bt);
      wrap.appendChild(box);
      wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.remove(); });
      document.body.appendChild(wrap);
    }

    /* ===== المسح ===== */
    function refreshList() {
      try {
        var card = $('lockCard');
        if (!card) return;
        var b = [].slice.call(card.querySelectorAll('button')).filter(function (x) {
          return /تحديث/.test(x.textContent || '');
        })[0];
        if (b) b.click();
      } catch (e) {}
    }

    function doDelete(code) {
      var c = client();
      if (!c) { toast('مفيش اتصال. جرّب تاني.'); return; }
      if (busy) return;
      busy = true;
      toast('بمسح...');
      Promise.resolve(c.rpc(FN, { p_code: norm(code) })).then(function (r) {
        busy = false;
        var d = r && r.data;
        if (d && d.denied) { toast('مقدرتش — اتأكد إنك داخل بحساب الأدمن'); return; }
        if (d && d.r === 'notfound') { toast('الرمز مش موجود خلاص'); refreshList(); return; }
        if (d && d.r === 'ok') { toast('اتمسح نهائي ✅'); refreshList(); return; }
        toast('مقدرتش أمسح. جرّب تاني');
      }, function () {
        busy = false;
        toast('مشكلة اتصال. جرّب تاني');
      });
    }

    /* ===== الزرار في كل صف: «الاشتراك والرموز» + «المشتركين» ===== */
    function decorate() {
      if (decorating) return;
      decorating = true;
      try { css(); } catch (e) {}
      try {
        var rows = [].slice.call(document.querySelectorAll('#lockList .lkIt, #g18subs .g18row'));
        for (var i = 0; i < rows.length; i++) {
          var row = rows[i];
          if (row.querySelector('.g80del')) continue;
          var cdEl = row.querySelector('.cd, .g18cd');
          var code = cdEl ? cdEl.textContent : '';
          if (!norm(code)) continue;

          var nb = row.querySelector('.meta b, .g18meta b');
          var nick = nb ? String(nb.textContent || '').trim() : '';

          /* زرار لوحده تحت الصف، شكل مختلف عن «إلغاء الرمز»، عشان مفيش دوسة بالغلط */
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'g80del';
          b.textContent = '🗑 امسح الرمز نهائي';
          b.style.cssText = '';
          (function (cd, nk) {
            b.onclick = function () { confirmDelete(cd, nk, function () { doDelete(cd); }); };
          })(code, nick);
          row.appendChild(b);
        }
      } finally {
        setTimeout(function () { decorating = false; }, 0);
      }
    }

    /* ===== إعادة الرسم بتمسح الأزرار، فبنرجع نحطها كل شوية (فاضي تمامًا لو مفيش جديد) ===== */
    setInterval(function () { try { decorate(); } catch (e) {} }, 1200);
    setTimeout(function () { try { decorate(); } catch (e) {} }, 400);

    /* لو لوحة الأدمن اتقفلت واتفتحت تاني، نرجع نمسك القايمة الجديدة */
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('#adminTabs button')) {
        setTimeout(function () { try { decorate(); } catch (e2) {} }, 600);
      }
    }, true);
  } catch (e) {}
})();
