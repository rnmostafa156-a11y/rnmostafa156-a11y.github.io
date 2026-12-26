/* ttt-admin-noscroll.js — شاشة المشتركين في لوحة الأدمن: مفيش قفز + نسخ/تجديد/تراجع/تعديل أيام.
   ليه القفزة: الشاشة بتتعاد بناؤها كل ١٥ ثانية (gate18 وlock-admin2 بيمسحوا الپانل ويعيدوا بناءه)،
   وزرار النسخ (gate52) بيتحط جنب الكود بعد كل إعادة بناء وبيغيّر ارتفاع الكارت — فالقايمة بتقفز.
   إيه:
   1) زرار النسخ بقى في سطر الأزرار (تحت الكارت) مش جنب الكود، فمفيش أي تغيير في ارتفاع الكارت،
      وبيتحط في نفس لحظة إعادة البناء (قبل ما الشاشة ترسم) — يعني مفيش قفزة أصلاً.
   2) طبقة تثبيت: لو أي حاجة غيّرت الطول، بترجّع المكان اللي قدام عينك زي ما كان (الپانل + الصفحة).
   3) أزرار: نسخ، تجديد، تراجع عن التجديد، تعديل الأيام — كلها بتأكيد.
   ملف جديد لوحده. الرجوع: امسح سطر السكربت بتاعه من index.html. */
(function () {
  'use strict';
  if (window.__tttStill) return;
  window.__tttStill = 1;

  var DAYS = 15;
  var ACTIONS_LOCKED = false;   /* التراجع والتعديل شغالين — set_days + undo_info + restore_expiry */

  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  /* ================= 1) CSS ================= */
  function css() {
    if ($('tttStillCss')) return;
    var s = document.createElement('style');
    s.id = 'tttStillCss';
    s.textContent = [
      /* سطر أزرار الإدارة بتاعنا: تحت الأزرار الأصلية، ارتفاعه ثابت */
      '#g16sheet .tttOps{display:flex;gap:8px;margin-top:7px;flex-wrap:nowrap}',
      '#g16sheet .tttOps button{flex:1 1 0;min-width:0;margin:0;padding:9px 6px;border:0;border-radius:11px;',
      'font-family:inherit;font-size:.8rem;font-weight:800;cursor:pointer;line-height:1.25;white-space:nowrap}',
      '#g16sheet .tttOps .tttCp{background:rgba(148,163,184,.28);color:#f1f5f9}',
      '#g16sheet .tttOps .tttRen{background:rgba(251,191,36,.92);color:#0f172a}',
      '#g16sheet .tttOps .tttUndo{background:rgba(239,68,68,.22);color:#fecaca}',
      '#g16sheet .tttOps .tttSet{background:rgba(99,102,241,.35);color:#e0e7ff}',
      '#g16sheet .tttOps button[disabled]{opacity:.4;cursor:default}',
      /* رسالة التأكيد */
      '#tttRenBox{position:fixed;inset:0;z-index:160;background:rgba(5,3,20,.72);display:flex;',
      'align-items:center;justify-content:center;padding:18px;direction:rtl;font-family:inherit}',
      '#tttRenBox .bx{width:100%;max-width:340px;background:#241b5e;border:1px solid rgba(196,181,253,.35);',
      'border-radius:18px;padding:16px;color:#f5f3ff}',
      '#tttRenBox .tt{font-weight:800;font-size:1.02rem;margin-bottom:10px;color:#fde68a}',
      '#tttRenBox .ms{font-size:.9rem;line-height:1.8;margin-bottom:14px}',
      '#tttRenBox .ms b{color:#fde68a}',
      '#tttRenBox input{width:100%;margin:0 0 14px;padding:12px;border-radius:12px;border:0;',
      'font-family:inherit;font-size:1.05rem;text-align:center;background:#0f172a;color:#fff}',
      '#tttRenBox .row{display:flex;gap:8px}',
      '#tttRenBox button{flex:1;margin:0;padding:12px;border:0;border-radius:13px;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#tttRenBox .ok{background:#22c55e;color:#052e16}',
      '#tttRenBox .no{background:rgba(148,163,184,.24);color:#f1f5f9}',
      /* تأكيد قصير */
      '#tttDiag{position:fixed;left:8px;bottom:8px;z-index:180;max-width:74vw;background:rgba(15,23,42,.94);',
      'color:#fde68a;border:1px solid rgba(251,191,36,.5);border-radius:12px;padding:8px 10px;',
      'font-family:ui-monospace,monospace;font-size:.68rem;line-height:1.5;direction:ltr;text-align:left;white-space:pre-wrap}',
      '#tttToast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:170;max-width:86vw;',
      'background:#fff;color:#0f172a;padding:11px 18px;border-radius:14px;font-weight:700;',
      'font-family:inherit;font-size:.92rem;text-align:center;line-height:1.6}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  /* ================= 2) تثبيت المكان ================= */
  var SCROLL_IDS = ['g16sheet', 'g18subs', 'lockList', 'adminScreen', 'payList'];
  var SEL = '.g18row,.lkIt,.it,.card,.lkHint,.g18st';
  var anchors = {}, fixing = false, pend = false, syncing = false;
  var recent = [], jumps = [];

  function keyOf(el) {
    var c = el.querySelector('.g18cd,.cd,.nm b');
    return (el.className || '') + '|' + (el.getAttribute('data-g33row') || '') + '|' +
      (c ? (c.textContent || '').trim().slice(0, 24) : '');
  }
  function scrollers() {
    var out = [], d = document.scrollingElement;
    if (d && d.scrollHeight > d.clientHeight + 2) out.push(['doc', d]);
    for (var i = 0; i < SCROLL_IDS.length; i++) {
      var el = $(SCROLL_IDS[i]);
      if (el && el.scrollHeight > el.clientHeight + 2) out.push([SCROLL_IDS[i], el]);
    }
    return out;
  }
  function noteMut(target, rem, add) {
    try {
      var id = String(target.id || target.className || target.nodeName || '?').slice(0, 30);
      recent.push([Date.now(), id, rem, add]);
      if (recent.length > 40) recent.shift();
    } catch (e) {}
  }

  var lastDiag = 0;
  function diag(msg) {
    var t = Date.now();
    if (t - lastDiag < 8000) return;
    lastDiag = t;
    jumps.push([t, msg]);
    if (jumps.length > 5) jumps.shift();
    var box = $('tttDiag');
    if (!box) {
      box = document.createElement('div'); box.id = 'tttDiag';
      document.body.appendChild(box);
    }
    var lines = ['JUMP ' + msg];
    recent.slice(-6).forEach(function (r) {
      lines.push('+' + (Date.now() - r[0]) + 'ms ' + r[1] + ' -' + r[2] + ' +' + r[3]);
    });
    box.textContent = lines.join('\n');
    clearTimeout(box.__t);
    box.__t = setTimeout(function () { if (box.parentNode) box.remove(); }, 25000);
  }

  function snapOne(id, el) {
    var top = el.getBoundingClientRect().top, arr = all(SEL, el);
    for (var i = 0; i < arr.length; i++) {
      var r = arr[i].getBoundingClientRect();
      if (r.height > 4 && r.bottom > top + 2) {
        var cls = arr[i].className;
        var same = arr.filter(function (x) { return x.className === cls; });
        anchors[id] = { key: keyOf(arr[i]), cls: cls, idx: same.indexOf(arr[i]), off: r.top - top };
        return;
      }
    }
    anchors[id] = null;
  }
  function fixOne(id, el) {
    var a = anchors[id]; if (!a) return;
    var top = el.getBoundingClientRect().top, arr = all(SEL, el), cand = null, i;
    for (i = 0; i < arr.length; i++) { if (keyOf(arr[i]) === a.key) { cand = arr[i]; break; } }
    if (!cand) {
      var same = arr.filter(function (x) { return x.className === a.cls; });
      cand = same[a.idx] || null;
    }
    if (!cand) return;
    var d = (cand.getBoundingClientRect().top - top) - a.off;
    /* الإصلاح: مفيش صندوق دياج على شاشة الأدمن (كان بيظهر مربع JUMP) */
    if (Math.abs(d) >= 2) { fixing = true; el.scrollTop = el.scrollTop + d; fixing = false; }
  }
  function snapAll() { if (fixing) return; scrollers().forEach(function (p) { snapOne(p[0], p[1]); }); }
  function fixAll() { scrollers().forEach(function (p) { fixOne(p[0], p[1]); }); }
  function schedule() {
    if (pend) return;
    pend = true;
    (window.requestAnimationFrame || setTimeout)(function () { pend = false; fixAll(); });
  }


  /* ================= 3) أدوات ================= */
  function rowInfo(el) {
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

  function toast(msg) {
    var t = $('tttToast'); if (t) t.remove();
    t = document.createElement('div'); t.id = 'tttToast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 2800);
  }

  function ask(title, lines, onYes, opts) {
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
    bx.appendChild(tt); bx.appendChild(ms);
    var inp = null;
    if (opts && opts.input) {
      inp = document.createElement('input');
      inp.type = 'number'; inp.min = '0'; inp.max = '365';
      inp.value = String(opts.input.value || 0);
      bx.appendChild(inp);
    }
    var row = document.createElement('div'); row.className = 'row';
    var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ok'; ok.textContent = 'تأكيد';
    var no = document.createElement('button'); no.type = 'button'; no.className = 'no'; no.textContent = 'إلغاء';
    var cancel = function () { box.remove(); try { if (opts && opts.onCancel) opts.onCancel(); } catch (e) {} };
    no.onclick = cancel;
    ok.onclick = function () { var v = inp ? parseInt(inp.value, 10) : null; box.remove(); try { onYes(v); } catch (e) {} };
    box.addEventListener('click', function (e) { if (e.target === box) cancel(); });
    row.appendChild(ok); row.appendChild(no);
    bx.appendChild(row);
    box.appendChild(bx); document.body.appendChild(box);
    try { (inp || ok).focus(); } catch (e) {}
  }

  function setDaysText(i, total) {
    if (i.daysEl) { i.daysEl.textContent = 'فاضل ' + total + ' يوم'; return; }
    var meta = i.row.querySelector('.g18meta, .meta');
    if (meta) {
      var sp = document.createElement('span');
      sp.textContent = 'فاضل ' + total + ' يوم';
      meta.appendChild(sp);
      i.daysEl = sp;
    }
  }
  function setActive(i) {
    if (i.tag) {
      i.tag.className = String(i.tag.className).replace(/\b(exp|free|rev)\b/g, ' ').replace(/\s+/g, ' ').trim() + ' act';
      i.tag.textContent = 'شغال';
    }
    i.active = true;
  }

  /* ================= 4) العمليات ================= */
  function call(delta, nick) {
    try { return Promise.resolve(sb.rpc('lock_admin_extend', { p_days: delta, p_nick: nick })); }
    catch (e) { return Promise.reject(e); }
  }
  /* تظبيط الأيام بالظبط (بتنقص وبتزوّد) — دالة lock_admin_set_days */
  function callSet(nick, days) {
    try { return Promise.resolve(sb.rpc('lock_admin_set_days', { p_days: days, p_nick: nick })); }
    catch (e) { return Promise.reject(e); }
  }
  /* قراءة آخر تجديد من سجل السيرفر (lock_audit) — شغالة من أي جهاز */
  function callUndoInfo(nick) {
    try { return Promise.resolve(sb.rpc('lock_admin_undo_info', { p_nick: nick })); }
    catch (e) { return Promise.reject(e); }
  }
  /* ترجيع تاريخ الانتهاء بالظبط زي ما كان */
  function callRestore(nick, ts) {
    try { return Promise.resolve(sb.rpc('lock_admin_restore_expiry', { p_nick: nick, p_ts: ts })); }
    catch (e) { return Promise.reject(e); }
  }
  function daysFrom(r) {
    try {
      var d = r && r.data;
      if (d && d.expires_at) {
        var ms = new Date(d.expires_at).getTime() - Date.now();
        return Math.max(0, Math.ceil(ms / 86400000));
      }
      if (d && typeof d.days_left === 'number') return d.days_left;
    } catch (e) {}
    return null;
  }

  function doRenew(i, btn) {
    if (btn.__busy) return;
    var lines = [['هيتجدد ', { b: String(DAYS) + ' يوم' }, '.']];
    if (i.active) lines.push(['الاشتراك شغال وفاضل ', { b: String(i.days) + ' يوم' }, ' — المدة بتتضاف بعد آخر يوم، فيبقى فاضل ', { b: String(i.days + DAYS) + ' يوم' }, '.']);
    else lines.push(['الاشتراك منتهي — الـ', String(DAYS), ' يوم هتبدأ ', { b: 'من النهاردة' }, '.']);
    lines.push(['متأكد؟']);
    ask('تجديد اشتراك ' + i.nick, lines, function () {
      var before = i.active ? i.days : 0;
      busy(btn, true);
      call(DAYS, i.nick).then(function (r) {
        var d = r && r.data;
        if (d && d.denied) { toast('مرفوض: لازم تكون داخل بحساب الأدمن.'); return; }
        if (r && r.error) { toast('مقدرتش أجدد. جرّب تاني.'); return; }
        var sd = (d && typeof d.days_left === 'number') ? d.days_left : (before + DAYS);
        setActive(i); setDaysText(i, sd);
        toast('تم تجديد اشتراك ' + i.nick + ' — فاضل ' + sd + ' يوم');
      }, function () { toast('مقدرتش أجدد. جرّب تاني.'); })
      .then(function () { busy(btn, false); });
    });
  }

  function doUndo(i, btn) {
    if (btn.__busy) return;
    busy(btn, true);
    callUndoInfo(i.nick).then(function (r) {
      var d = r && r.data;
      if (d && d.denied) { toast('مرفوض: لازم تكون داخل بحساب الأدمن.'); return; }
      if (r && r.error) { toast('مقدرتش أقرأ سجل التجديد. جرّب تاني.'); return; }
      if (!d || d.r !== 'ok') {
        toast(d && d.why === 'already_undone' ? 'آخر حاجة اتعملت كانت تراجع — مفيش حاجة تترجع.' : 'مفيش تجديد مسجّل لـ ' + i.nick + '.');
        return;
      }
      var back = d.days_before, now = d.days_now;
      ask('تراجع عن آخر تغيير لـ ' + i.nick, [
        ['هيترجع الاشتراك زي ما كان قبل ', { b: (d.last_action === 'extend' ? 'التجديد' : 'التعديل') }, ' الأخير.'],
        ['فاضل دلوقتي ', { b: String(now) + ' يوم' }, ' — وبعد التراجع يبقى فاضل ', { b: String(back) + ' يوم' }, '.'],
        ['متأكد؟']
      ], function () {
        busy(btn, true);
        callRestore(i.nick, d.prev_expires_at).then(function (r2) {
          var d2 = r2 && r2.data;
          if (d2 && d2.denied) { toast('مرفوض: لازم تكون داخل بحساب الأدمن.'); return; }
          if (r2 && r2.error) { toast('مقدرتش أتراجع. جرّب تاني.'); return; }
          var real = daysFrom(r2);
          setDaysText(i, (real == null ? back : real));
          if (back > 0) setActive(i);
          toast('تم التراجع — فاضل ' + (real == null ? back : real) + ' يوم');
        }, function () { toast('مقدرتش أتراجع. جرّب تاني.'); })
        .then(function () { busy(btn, false); });
      }, { onCancel: function () { busy(btn, false); } });
    }, function () { toast('مقدرتش أقرأ سجل التجديد. جرّب تاني.'); })
    .then(function () { busy(btn, false); });
  }

  function doSet(i, btn) {
    if (btn.__busy) return;
    var cur = i.active ? i.days : 0;
    ask('تعديل أيام ' + i.nick, [
      ['اكتب عدد الأيام المتبقية بالظبط.'],
      ['فاضل دلوقتي ', { b: String(cur) + ' يوم' }, ' — وهيتحسب تاريخ انتهاء جديد من النهاردة.']
    ], function (val) {
      if (isNaN(val) || val < 0) { toast('اكتب رقم أيام صحيح.'); return; }
      if (val === cur) { toast('مفيش تغيير.'); return; }
      busy(btn, true);
      callSet(i.nick, val).then(function (r) {
        var d = r && r.data;
        if (d && d.denied) { toast('مرفوض: لازم تكون داخل بحساب الأدمن.'); return; }
        if (r && r.error) { toast('مقدرتش أعدّل. جرّب تاني.'); return; }
        var real2 = daysFrom(r);
        if (val > 0) setActive(i);
        setDaysText(i, (real2 == null ? val : real2));
        toast('تم التعديل — فاضل ' + (real2 == null ? val : real2) + ' يوم');
      }, function () { toast('مقدرتش أعدّل. جرّب تاني.'); })
      .then(function () { busy(btn, false); });
    }, { input: { value: cur } });
  }

  function busy(btn, on) {
    btn.__busy = on ? 1 : 0;
    btn.disabled = !!on;
  }

  /* ================= 5) تركيب الأزرار (في نفس لحظة إعادة البناء) ================= */
  function mkBtn(cls, text, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    b.onclick = function (ev) { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} fn(b); };
    return b;
  }

  function decorate() {
    css();
    all('#g18subs .g18row, #lockList .lkIt').forEach(function (row) {
      var i = rowInfo(row);
      if (row.__tttDone && row.__tttCode === i.code) {
        return;
      }
      /* زرار نسخ الكود: بنمنع gate52 إنه يحطه جنب الكود (ده اللي كان بيغيّر الطول) */
      var codeEl = row.querySelector('.g18cd,.cd');
      if (codeEl) codeEl.__g52 = 1;
      var ops = row.querySelector('.tttOps');
      if (!ops) {
        ops = document.createElement('div');
        ops.className = 'tttOps';
        row.appendChild(ops);
      }
      ops.textContent = '';
      if (i.code) {
        var code = i.code;
        ops.appendChild(mkBtn('tttCp', 'نسخ', function (b) { copyCode(code, b); }));
      }
      if (i.nick) {
        i.row = row;
        ops.appendChild(mkBtn('tttRen', 'تجديد', function (b) { doRenew(i, b); }));
        var u = mkBtn('tttUndo', 'تراجع', function (b) {
          if (ACTIONS_LOCKED) { toast('قيد التجهيز — مش شغال دلوقتي'); return; }
          doUndo(i, b);
        });
        var st = mkBtn('tttSet', 'تعديل الأيام', function (b) {
          if (ACTIONS_LOCKED) { toast('قيد التجهيز — مش شغال دلوقتي'); return; }
          doSet(i, b);
        });
        if (ACTIONS_LOCKED) { u.style.opacity = '.45'; st.style.opacity = '.45'; }
        ops.appendChild(u);
        ops.appendChild(st);
      }
      row.__tttDone = 1; row.__tttCode = i.code;
    });
  }

  function copyCode(txt, btn) {
    var done = function (ok) {
      btn.textContent = ok ? 'اتنسخ' : 'مقدرتش';
      setTimeout(function () { btn.textContent = 'نسخ'; }, 1400);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(legacy(txt)); });
        return;
      }
    } catch (e) {}
    done(legacy(txt));
  }
  function legacy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, txt.length);
      var ok = document.execCommand('copy');
      ta.remove(); return ok;
    } catch (e) { return false; }
  }

  /* ================= التشغيل ================= */
  var observed = false;
  function boot() {
    var adm = $('adminScreen');
    if (!adm || adm.classList.contains('hidden')) return;      /* الطالب: مفيش أي شغل */
    css();
    if (!observed && document.body) {
      observed = true;
      /* بنركّب الأزرار في نفس اللحظة اللي الپانل بيتعاد بناؤها فيها (قبل الرسم) */
      new MutationObserver(function (muts) {
        try {
          for (var i = 0; i < muts.length && i < 12; i++) {
            if (muts[i].type === 'childList') noteMut(muts[i].target, muts[i].removedNodes.length, muts[i].addedNodes.length);
          }
        } catch (e) {}
        try { decorate(); } catch (e) {}
        if (!fixing) schedule();
      }).observe(document.body, { childList: true, subtree: true });
      document.addEventListener('scroll', function () { if (!fixing) snapAll(); }, true);
    }
    decorate();
    snapAll();
  }
  /* المؤقت كان بيعيد decorate+snap كل ٥٠٠ مللي حتى لو مفيش تغيير = فطّة في لوحة الأدمن.
     بقى بيشتغل بس عند تغيّر حالة الفتح/القفل. التحديث مع كل إعادة بناء بيجي من الـMutationObserver. */
  var __admOpen = null;
  setInterval(function () {
    try {
      var adm = $('adminScreen');
      var open = !!(adm && !adm.classList.contains('hidden'));
      if (open !== __admOpen) { __admOpen = open; boot(); }
    } catch (e) {}
  }, 500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (e) {} });
  else { try { boot(); } catch (e) {} }
  window.__tttStillApi = { decorate: decorate, snap: snapAll, fix: fixAll, days: DAYS };
})();
