/* ttt-admin-noscroll.js — إصلاح حركة شاشة «المشتركين» في لوحة الأدمن + زر «تجديد».
   ليه: الشاشة بتتعاد بناؤها كل ١٥ ثانية (gate18 وlock-admin2 بيمسحوا الپانل ويعيدوا بناءه)،
   وزرار النسخ (gate52) بيتضاف بعد كل إعادة بناء وبيغيّر ارتفاع كل كارت، فالقايمة كانت
   بتقفز لفوق ~167 بكسل وترجع تاني كل ١٥ ثانية.
   إيه: (1) زرار النسخ بقى بنفس ارتفاع سطر الكود (مش بيغيّر طول الكارت)،
        (2) طبقة بتثبّت مكان الكارت اللي قدام عينك لو حصل أي إعادة بناء،
        (3) زر «تجديد» جنب كل مشترك + تأكيد + تحديث الكارت في مكانه.
   ملف جديد لوحده. الرجوع: امسح سطر السكربت بتاعه من index.html. */
(function () {
  'use strict';
  if (window.__tttStill) return;
  window.__tttStill = 1;

  var SHEET = 'g16sheet', DAYS = 15;

  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  /* ================= 1) CSS ================= */
  function css() {
    if ($('tttStillCss')) return;
    var s = document.createElement('style');
    s.id = 'tttStillCss';
    s.textContent = [
      /* زرار النسخ: نفس ارتفاع سطر الكود، مش بيطوّل الكارت */
      '#g16sheet .g52w{display:inline-flex;align-items:center;gap:6px;min-width:0}',
      '#g16sheet .g52w.wide{flex:1;min-width:0}',
      '#g16sheet .g52w .g52cp{font-size:.75rem;line-height:1;padding:3px 8px;border:0;height:auto;',
      'margin:0;flex:none;align-self:center;background:rgba(255,255,255,.14);border-radius:8px}',
      /* زر التجديد */
      '#g16sheet .tttRen{flex:0 0 auto!important;width:auto!important;margin:0!important;',
      'padding:9px 13px!important;border:0;border-radius:11px;background:rgba(251,191,36,.9);',
      'color:#0f172a;font-family:inherit;font-size:.82rem;font-weight:800;cursor:pointer;line-height:1.2}',
      '#g16sheet .tttRen[disabled]{opacity:.55;cursor:default}',
      /* رسالة التأكيد */
      '#tttRenBox{position:fixed;inset:0;z-index:160;background:rgba(5,3,20,.72);display:flex;',
      'align-items:center;justify-content:center;padding:18px;direction:rtl;font-family:inherit}',
      '#tttRenBox .bx{width:100%;max-width:340px;background:#241b5e;border:1px solid rgba(196,181,253,.35);',
      'border-radius:18px;padding:16px;color:#f5f3ff}',
      '#tttRenBox .tt{font-weight:800;font-size:1.02rem;margin-bottom:10px;color:#fde68a}',
      '#tttRenBox .ms{font-size:.9rem;line-height:1.8;margin-bottom:14px}',
      '#tttRenBox .ms b{color:#fde68a}',
      '#tttRenBox .row{display:flex;gap:8px}',
      '#tttRenBox button{flex:1;margin:0;padding:12px;border:0;border-radius:13px;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#tttRenBox .ok{background:#22c55e;color:#052e16}',
      '#tttRenBox .no{background:rgba(148,163,184,.24);color:#f1f5f9}',
      /* تأكيد قصير */
      '#tttToast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:170;max-width:86vw;',
      'background:#fff;color:#0f172a;padding:11px 18px;border-radius:14px;font-weight:700;',
      'font-family:inherit;font-size:.92rem;text-align:center;line-height:1.6}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  /* ================= 2) تثبيت مكان القايمة ================= */
  var key = null, off = 0, fixing = false, pend = false;

  function sheet() { return $(SHEET); }
  function rowsIn(sc) { return all('#g18subs .g18row, #lockList .lkIt', sc); }
  function codeOf(el) { var c = el.querySelector('.g18cd,.cd'); return c ? (c.textContent || '').trim() : ''; }

  function snap() {
    var sc = sheet();
    if (!sc || !sc.classList.contains('g16on')) { key = null; return; }
    var top = sc.getBoundingClientRect().top, rs = rowsIn(sc);
    key = null;
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i].getBoundingClientRect();
      if (r.bottom > top + 2) { key = codeOf(rs[i]); off = r.top - top; return; }
    }
  }

  function fix() {
    if (fixing || !key) return;
    var sc = sheet(); if (!sc) return;
    var rs = rowsIn(sc), top = sc.getBoundingClientRect().top;
    for (var i = 0; i < rs.length; i++) {
      if (codeOf(rs[i]) === key) {
        var d = (rs[i].getBoundingClientRect().top - top) - off;
        if (Math.abs(d) >= 2) { fixing = true; sc.scrollTop = sc.scrollTop + d; fixing = false; }
        return;
      }
    }
  }

  function schedule() {
    if (pend) return;
    pend = true;
    (window.requestAnimationFrame || setTimeout)(function () { pend = false; fix(); });
  }

  var bodyObs = false;
  function watch() {
    var sc = sheet();
    if (!sc) {
      /* الشيت بيتعمل أول ما الأدمن يفتح قسم منه — بنستنى ظهوره من غير أي لفّ دوري */
      if (!bodyObs && document.body) {
        bodyObs = true;
        new MutationObserver(function () { tick(); }).observe(document.body, { childList: true });
      }
      return;
    }
    if (sc.__tttObs) return;
    sc.__tttObs = new MutationObserver(function () { if (!fixing) schedule(); });
    sc.__tttObs.observe(sc, { childList: true, subtree: true });
    sc.addEventListener('scroll', function () { if (!fixing) snap(); }, { passive: true });
    snap();
  }

  /* ================= 3) زر التجديد ================= */
  function clean(t) { return String(t || '').replace(/[^A-Za-z0-9]/g, ''); }

  function info(el) {
    var codeEl = el.querySelector('.g18cd,.cd');
    var nickEl = el.querySelector('.g18meta b, .meta b');
    var tag = el.querySelector('.g18tag, .lkTag');
    var daysEl = null;
    all('.g18meta span, .meta span', el).forEach(function (s) {
      if (!daysEl && /فاضل/.test(s.textContent || '')) daysEl = s;
    });
    return {
      code: codeEl ? (codeEl.textContent || '').trim() : '',
      nick: nickEl ? (nickEl.textContent || '').trim() : '',
      days: daysEl ? (parseInt((daysEl.textContent || '').replace(/[^0-9]/g, ''), 10) || 0) : 0,
      daysEl: daysEl,
      tag: tag,
      active: !!(tag && /\bact\b/.test(tag.className))
    };
  }

  function opsOf(el) {
    var ops = el.querySelector('.g18ops, .ops');
    if (!ops) {
      ops = document.createElement('div');
      ops.className = el.classList.contains('lkIt') ? 'ops' : 'g18ops';
      el.appendChild(ops);
    }
    return ops;
  }

  function toast(msg) {
    var t = $('tttToast'); if (t) t.remove();
    t = document.createElement('div'); t.id = 'tttToast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 2600);
  }

  function ask(title, lines, onYes) {
    var old = $('tttRenBox'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'tttRenBox';
    var bx = document.createElement('div'); bx.className = 'bx';
    var tt = document.createElement('div'); tt.className = 'tt'; tt.textContent = title;
    var ms = document.createElement('div'); ms.className = 'ms';
    lines.forEach(function (parts) {
      var line = document.createElement('div');
      parts.forEach(function (p) {
        if (typeof p === 'string') line.appendChild(document.createTextNode(p));
        else { var b = document.createElement('b'); b.textContent = p.b; line.appendChild(b); }
      });
      ms.appendChild(line);
    });
    var row = document.createElement('div'); row.className = 'row';
    var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ok'; ok.textContent = 'تأكيد';
    var no = document.createElement('button'); no.type = 'button'; no.className = 'no'; no.textContent = 'إلغاء';
    no.onclick = function () { box.remove(); };
    ok.onclick = function () { box.remove(); try { onYes(); } catch (e) {} };
    box.addEventListener('click', function (e) { if (e.target === box) box.remove(); });
    row.appendChild(ok); row.appendChild(no);
    bx.appendChild(tt); bx.appendChild(ms); bx.appendChild(row);
    box.appendChild(bx); document.body.appendChild(box);
    try { ok.focus(); } catch (e) {}
  }

  function applyLocal(row, i, days, serverDays) {
    var total = (typeof serverDays === 'number' && serverDays >= 0) ? serverDays : (i.active ? (i.days + days) : days);
    if (i.active) {
      if (i.daysEl) i.daysEl.textContent = 'فاضل ' + total + ' يوم';
    } else {
      var meta = row.querySelector('.g18meta, .meta');
      if (meta && !i.daysEl) {
        var sp = document.createElement('span');
        sp.textContent = 'فاضل ' + total + ' يوم';
        meta.appendChild(sp);
        i.daysEl = sp;
      }
      if (i.tag) {
        i.tag.className = String(i.tag.className).replace(/\b(exp|free|rev)\b/g, ' ').replace(/\s+/g, ' ').trim() + ' act';
        i.tag.textContent = 'شغال';
      }
      i.active = true;
    }
  }

  function renew(i, row, btn) {
    if (btn.__busy) return;
    var nick = i.nick, days = DAYS;
    var lines = [['هيتجدد ', { b: String(days) + ' يوم' }, '.']];
    if (i.active) {
      lines.push(['الاشتراك لسه شغال وفاضل ', { b: String(i.days) + ' يوم' },
        ' — الـ', String(days), ' يوم بتتضاف بعد آخر يوم، فيبقى فاضل ', { b: String(i.days + days) + ' يوم' }, '.']);
    } else {
      lines.push(['الاشتراك منتهي — الـ', String(days), ' يوم هتبدأ ', { b: 'من النهاردة' }, '.']);
    }
    lines.push(['متأكد؟']);
    ask('تجديد اشتراك ' + nick, lines, function () {
      btn.__busy = 1; btn.disabled = true;
      var old = btn.textContent; btn.textContent = '⏳';
      var p;
      try { p = Promise.resolve(sb.rpc('lock_admin_extend', { p_days: days, p_nick: nick })); }
      catch (e) { p = Promise.reject(e); }
      p.then(function (r) {
        var d = r && r.data;
        if (d && d.denied) { toast('مرفوض: لازم تكون داخل بحساب الأدمن.'); return; }
        if (r && r.error) { toast('مقدرتش أجدد. جرّب تاني.'); return; }
        var sd = (d && typeof d.days_left === 'number') ? d.days_left : null;
        applyLocal(row, i, days, sd);
        toast('تم تجديد اشتراك ' + nick + ' (' + days + ' يوم)');
      }, function () { toast('مقدرتش أجدد. جرّب تاني.'); })
      .then(function () {
        setTimeout(function () { btn.__busy = 0; btn.disabled = false; btn.textContent = old; }, 1500);
      });
    });
  }

  function addButtons() {
    css();
    all('#g18subs .g18row, #lockList .lkIt').forEach(function (row) {
      if (row.__tttRen) return;
      var i = info(row);
      if (!i.nick) return;                 /* رمز لسه ما اتفعّلش: مفيش اشتراك يتجدد */
      row.__tttRen = 1;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tttRen'; b.textContent = 'تجديد';
      b.setAttribute('title', 'تجديد الاشتراك ' + DAYS + ' يوم');
      b.onclick = function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
        renew(i, row, b);
      };
      opsOf(row).appendChild(b);
    });
  }

  /* ================= التشغيل ================= */
  function tick() {
    try {
      var adm = $('adminScreen');
      if (!adm || adm.classList.contains('hidden')) return;   /* الطالب: مفيش أي شغل */
      css(); watch(); addButtons();
    } catch (e) {}
  }
  setInterval(tick, 500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  else tick();
  window.__tttStillApi = { fix: fix, snap: snap, info: info, days: DAYS };
})();
