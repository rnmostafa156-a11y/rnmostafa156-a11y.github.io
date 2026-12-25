/* gate18-accounts-split.js — فصل شاشات الأدمن التلاتة من غير لمس أي ملف قديم.
   الحسابات = #accCard زي ما هي (أصحاب اليوزر والباسورد).
   الأجهزة والحسابات = عدادات المشتركين + قايمة المشتركين بالرموز + #devCard.
   الاشتراك والرموز = توليد + إعدادات + تحديث + سطر «رموز متاحة: N» بس.
   الرجوع: امسح سطر <script src="gate18-accounts-split.js?v=1"></script> من index.html */
(function () {
  if (window.__gate18) return;
  window.__gate18 = 1;

  var SHEET = 'g16sheet', OPEN = 'g16on', PANEL = 'g18subs';
  var rows = [], loading = false, loadedOnce = false, lastLoad = 0;

  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function open16() { var s = $(SHEET); return !!(s && s.classList.contains(OPEN)); }

  function css() {
    if ($('g18Style')) return;
    var s = el('style'); s.id = 'g18Style';
    s.textContent = [
      '#adminScreen #accCard{display:block!important}',
      '#g16sheet #accCard{display:none!important}',
      '#lockCard .lkStats{display:none!important}',
      '#lockCard #lockList{display:none!important}',
      '#g18free{margin:8px 0;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.08);',
      'border:1px solid rgba(196,181,253,.22);color:#fde68a;font-size:.88rem;font-weight:800}',
      '#' + PANEL + '{margin:0 0 14px;direction:rtl;font-family:inherit}',
      '#' + PANEL + ' .g18h{display:block;margin:0 0 8px}',
      '#' + PANEL + ' .g18h h3{display:block;margin:0 0 6px;font-size:1rem;line-height:1.6;color:#fde68a}',
      '#' + PANEL + ' .g18h button{margin:0;padding:7px 12px;border:0;border-radius:11px;',
      'background:rgba(148,163,184,.24);color:#f1f5f9;font-family:inherit;font-size:.8rem;font-weight:800;cursor:pointer;width:auto;display:inline-block;margin:0}',
      '#' + PANEL + ' .g18st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}',
      '#' + PANEL + ' .g18st>div{background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.22);',
      'border-radius:14px;padding:10px 6px;text-align:center;color:#c4b5fd;font-size:.76rem}',
      '#' + PANEL + ' .g18st b{display:block;font-size:1.35rem;color:#fde68a}',
      '#' + PANEL + ' .g18row{background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.22);',
      'border-radius:14px;padding:10px 12px;margin-bottom:8px;color:#f5f3ff}',
      '#' + PANEL + ' .g18top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}',
      '#' + PANEL + ' .g18cd{direction:ltr;font-family:ui-monospace,monospace;font-size:.95rem;font-weight:800;color:#fff}',
      '#' + PANEL + ' .g18tag{font-size:.72rem;font-weight:800;padding:3px 9px;border-radius:999px;',
      'background:rgba(148,163,184,.25);color:#e2e8f0}',
      '#' + PANEL + ' .g18tag.act{background:rgba(16,185,129,.25);color:#a7f3d0}',
      '#' + PANEL + ' .g18tag.free{background:rgba(251,191,36,.22);color:#fde68a}',
      '#' + PANEL + ' .g18meta{font-size:.82rem;color:#c4b5fd;display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}',
      '#' + PANEL + ' .g18meta b{color:#fff}',
      '#' + PANEL + ' .g18ops{display:flex;gap:8px}',
      '#' + PANEL + ' .g18ops button{flex:1;margin:0;padding:9px;border:0;border-radius:11px;font-family:inherit;',
      'font-size:.82rem;font-weight:800;cursor:pointer}',
      '#' + PANEL + ' .g18rst{background:rgba(148,163,184,.24);color:#f1f5f9}',
      '#' + PANEL + ' .g18rev{background:rgba(239,68,68,.85);color:#fff}',
      '#' + PANEL + ' .g18empty{color:#c4b5fd;font-size:.88rem;padding:8px 2px}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function tagOf(st) {
    if (st === 'active') return ['act', 'شغال'];
    if (st === 'unused') return ['free', 'متاح'];
    if (st === 'revoked') return ['', 'ملغي'];
    return ['', 'خلص'];
  }
  function counts() {
    var c = { free: 0, act: 0, exp: 0 };
    rows.forEach(function (r) { if (r.status === 'unused') c.free++; else if (r.status === 'active') c.act++; else c.exp++; });
    return c;
  }

  function freeLine() {
    var lc = $('lockCard'); if (!lc) return;
    var box = $('g18free');
    if (!box) {
      box = el('div'); box.id = 'g18free';
      var m = $('lockMain');
      if (m && m.parentNode === lc) lc.insertBefore(box, m); else lc.appendChild(box);
    }
    var c = counts();
    box.textContent = 'رموز متاحة: ' + c.free + (loadedOnce ? '' : ' (بتحدّث...)');
  }

  function panel() {
    var sh = $(SHEET); if (!sh) return null;
    var p = $(PANEL);
    if (!p) { p = el('div'); p.id = PANEL; p.style.display = 'none'; sh.appendChild(p); }
    var dev = $('devCard');
    if (dev && dev.parentNode === sh && p.nextSibling !== dev) sh.insertBefore(p, dev);
    else if (p.parentNode !== sh) sh.appendChild(p);
    return p;
  }

  function rowSig(r) {
    return [r.status, r.nick, r.days_left, r.devices, r.max, r.days].join('|');
  }
  function buildRow(r) {
    var t = tagOf(r.status);
    var row = el('div', 'g18row');
    var top = el('div', 'g18top');
    top.appendChild(el('div', 'g18cd', String(r.code || '')));
    top.appendChild(el('span', 'g18tag ' + t[0], t[1]));
    row.appendChild(top);
    var meta = el('div', 'g18meta');
    if (r.nick) {
      meta.appendChild(el('b', null, String(r.nick)));
      if (r.status === 'active') meta.appendChild(el('span', null, 'فاضل ' + r.days_left + ' يوم'));
    } else {
      meta.appendChild(el('span', null, 'لسه ما اتفاعلش · ' + r.days + ' يوم'));
    }
    meta.appendChild(el('span', null, 'أجهزة ' + (r.devices || 0) + '/' + (r.max || 2)));
    row.appendChild(meta);
    var ops = el('div', 'g18ops');
    if (r.nick && (r.devices || 0) > 0) {
      var b1 = el('button', 'g18rst', '📱 صفّر الأجهزة'); b1.type = 'button';
      b1.onclick = function () { act('lock_admin_reset_devices', { p_nick: r.nick }, 'تصفير أجهزة ' + r.nick + '؟ المحتوى هيقفل على أجهزته لحد ما يفعّل من جديد.'); };
      ops.appendChild(b1);
    }
    if (r.status !== 'revoked') {
      var b2 = el('button', 'g18rev', 'إلغاء الرمز'); b2.type = 'button';
      b2.onclick = function () { act('lock_admin_revoke', { p_code: r.code }, 'إلغاء الرمز ' + r.code + ' نهائيًا؟'); };
      ops.appendChild(b2);
    }
    if (ops.children.length) row.appendChild(ops);
    return row;
  }
  /* بنرسم الكروت مرة واحدة، وبعد كده بنحدّث الكارت اللي اتغير بس —
     مفيش مسح للقايمة كلها، مفيش تغيير ترتيب، ومفيش وميض. */
  function paint() {
    freeLine();
    var p = $(PANEL); if (!p) return;
    var c = counts();
    var h = p.querySelector('.g18h');
    if (!h) {
      h = el('div', 'g18h');
      h.appendChild(el('h3', null, 'المشتركين'));
      var rf = el('button', null, 'تحديث'); rf.type = 'button';
      rf.onclick = function () { load(); };
      h.appendChild(rf);
      p.appendChild(h);
    }
    var st = p.querySelector('.g18st');
    if (!st) {
      st = el('div', 'g18st');
      [['رموز متاحة', c.free], ['اشتراك شغال', c.act], ['خلص/ملغي', c.exp]].forEach(function (x) {
        var d = el('div');
        d.appendChild(el('b', null, String(x[1])));
        d.appendChild(document.createTextNode(x[0]));
        st.appendChild(d);
      });
      p.appendChild(st);
    } else {
      var vals = [c.free, c.act, c.exp];
      [].slice.call(st.children).forEach(function (d, i) {
        var b = d.querySelector('b');
        if (b && typeof vals[i] !== 'undefined' && b.textContent !== String(vals[i])) b.textContent = String(vals[i]);
      });
    }
    if (!rows.length) {
      [].slice.call(p.querySelectorAll('.g18row')).forEach(function (x) { if (x.parentNode) x.parentNode.removeChild(x); });
      if (!p.querySelector('.g18empty')) p.appendChild(el('div', 'g18empty', 'مفيش مشتركين لسه.'));
      return;
    }
    var emp = p.querySelector('.g18empty');
    if (emp && emp.parentNode) emp.parentNode.removeChild(emp);
    var byCode = {};
    [].slice.call(p.querySelectorAll('.g18row')).forEach(function (x) { byCode[x.getAttribute('data-code')] = x; });
    var seen = {};
    rows.forEach(function (r) {
      var code = String(r.code || '');
      seen[code] = 1;
      var sig = rowSig(r);
      var old = byCode[code];
      if (old && old.getAttribute('data-sig') === sig) return;
      var nw = buildRow(r);
      nw.setAttribute('data-code', code);
      nw.setAttribute('data-sig', sig);
      if (old && old.parentNode) old.parentNode.replaceChild(nw, old);
      else p.appendChild(nw);
    });
    Object.keys(byCode).forEach(function (code) {
      if (!seen[code]) { var x = byCode[code]; if (x.parentNode) x.parentNode.removeChild(x); }
    });
  }

  function act(name, args, msg) {
    if (!window.__gate16) { if (!window.confirm(msg)) return; }
    Promise.resolve(sb.rpc(name, args)).then(function (r) {
      var d = r && r.data;
      if (d && d.denied) { window.alert('مرفوض: لازم تكون داخل بحساب الأدمن.'); return; }
      return load();
    }, function () { window.alert('مش قادر أنفذ. جرّب تحديث.'); });
  }

  function load() {
    if (loading || typeof sb === 'undefined' || !sb) return;
    loading = true;
    Promise.resolve(sb.rpc('lock_admin_list', {})).then(function (r) {
      var d = r && r.data;
      rows = (Array.isArray(d) ? d : (d && Array.isArray(d.rows) ? d.rows : [])) || [];
      loadedOnce = true;
      lastLoad = Date.now();
      paint();
    }, function () {}).then(function () { loading = false; });
  }

  function tick() {
    try {
      css();
      var acc = $('accCard'), scr = $('adminScreen'), sh = $(SHEET);
      if (acc && scr && acc.parentNode !== scr && !open16()) scr.appendChild(acc);
      var p = panel();
      if (!p) return;
      var dev = $('devCard');
      var inAcc = !!(open16() && dev && dev.parentNode === sh);
      p.style.display = inAcc ? '' : 'none';
      var lockIn = !!($('lockCard') && $('lockCard').parentNode === sh);
      var inLock = !!(open16() && lockIn);
      if ((inAcc || inLock) && (!loadedOnce || Date.now() - lastLoad > 15000)) load();
      if (inAcc && !p.childNodes.length) paint();
      freeLine();
    } catch (e) {}
  }

  setInterval(tick, 800);
  window.__g18 = { rows: function () { return rows; }, reload: load };
})();
