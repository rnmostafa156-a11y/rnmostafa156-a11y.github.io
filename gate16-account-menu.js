/* gate16-account-menu.js — «الاشتراك والرموز» و«الأجهزة والحسابات» يبقوا أقسام في قائمة ⋯
   بتاعة لوحة الأدمن، وتأكيد قبل أي عملية خطيرة.
   ليه: الكروت دي كانت بتتزق جوه اللوحة مع باقي الأقسام، والأزرار الخطيرة (تصفير الأجهزة،
   إلغاء رمز، إيقاف طالب، قفل المجاني كله) كانت بتنفذ من أول دوسة.
   إيه: الكروت بتتخفي من اللوحة، وبيتضاف عنصرين في دراور ⋯ («الاشتراك والرموز» و«الأجهزة والحسابات»)،
   ولما تدوس على واحد الكروت بتفتح على الشاشة كلها بزرار «رجوع». وأي عملية خطيرة بتعدي على
   رسالة تأكيد فيها زرارين: تأكيد / إلغاء.
   ملف جديد، مفيش أي تعديل على أي ملف موجود. للأدمن بس: لو الكروت مش موجودة (طالب عادي) الملف مبيعملش حاجة.
   الرجوع: امسح سطر <script src="gate16-account-menu.js?v=1"></script> من index.html */
(function () {
  if (window.__gate16) return;
  window.__gate16 = 1;

  var SECTIONS = [
    { key: 'lock', label: 'الاشتراك والرموز', icon: '🔐', cards: ['lockCard'], after: 'acc' },
    { key: 'acc',  label: 'الأجهزة والحسابات', icon: '📱', cards: ['accCard', 'devCard'], after: 'acc' }
  ];
  var SHEET = 'g16sheet', CF = 'g16cf', OPEN = 'g16on';
  var moved = [];            // [{el, parent, next}]

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function css() {
    if ($('g16Style')) return;
    var s = el('style');
    s.id = 'g16Style';
    s.textContent = [
      /* الكروت التلاتة مخفية من اللوحة */
      '#adminScreen #lockCard,#adminScreen #accCard,#adminScreen #devCard{display:none!important}',
      /* شاشة القسم */
      '#' + SHEET + '{display:none;position:fixed;inset:0;z-index:130;background:#1b1245!important;',
      'overflow-y:auto;padding:14px 14px calc(24px + env(safe-area-inset-bottom));',
      'backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
      '#' + SHEET + '.' + OPEN + '{display:block}',
      '#' + SHEET + ' .g16back{position:sticky;top:0;z-index:2;display:block;width:100%;padding:11px;',
      'margin:0 0 10px;border:0;border-radius:13px;background:rgba(148,163,184,.22);color:#f1f5f9;',
      'font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + SHEET + '>.card{margin-bottom:14px}',
      /* رسالة التأكيد */
      '#' + CF + '{display:none;position:fixed;inset:0;z-index:150;background:rgba(5,3,20,.72);',
      'align-items:center;justify-content:center;padding:18px}',
      '#' + CF + '.' + OPEN + '{display:flex}',
      '#' + CF + ' .bx{width:100%;max-width:340px;background:#241b5e;border:1px solid rgba(196,181,253,.35);',
      'border-radius:18px;padding:16px;color:#f5f3ff;direction:rtl;font-family:inherit}',
      '#' + CF + ' .tt{font-weight:800;font-size:1.02rem;margin-bottom:8px;color:#fde68a}',
      '#' + CF + ' .ms{font-size:.9rem;line-height:1.7;margin-bottom:14px}',
      '#' + CF + ' .row{display:flex;gap:8px}',
      '#' + CF + ' button{flex:1;margin:0;padding:12px;border:0;border-radius:13px;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + CF + ' .ok{background:#ef4444;color:#fff}',
      '#' + CF + ' .no{background:rgba(148,163,184,.24);color:#f1f5f9}',
      /* عناصر القائمة */
      '#admDr .it.g16new .ic{background:rgba(124,58,237,.22)}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function anyCard() { return !!( $('lockCard') || $('accCard') || $('devCard') ); }

  /* ---------- شاشة القسم ---------- */
  function sheet() {
    var sh = $(SHEET);
    if (sh) return sh;
    sh = el('div'); sh.id = SHEET;
    var back = el('button', 'g16back', '⬅️ رجوع للوحة');
    back.type = 'button';
    back.onclick = closeSheet;
    sh.appendChild(back);
    document.body.appendChild(sh);
    return sh;
  }
  function openSheet(key) {
    var sec = null;
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === key) sec = SECTIONS[i];
    if (!sec) return;
    var sh = sheet();
    moved = [];
    sec.cards.forEach(function (id) {
      var c = $(id);
      if (!c) return;
      moved.push({ el: c, parent: c.parentNode, next: c.nextSibling });
      sh.appendChild(c);
      c.style.display = '';
    });
    sh.classList.add(OPEN);
    document.documentElement.style.overflow = 'hidden';
    sh.scrollTop = 0;
  }
  function closeSheet() {
    var sh = $(SHEET);
    if (!sh) return;
    moved.forEach(function (m) {
      try {
        if (m.next && m.next.parentNode === m.parent) m.parent.insertBefore(m.el, m.next);
        else m.parent.appendChild(m.el);
      } catch (e) {}
      m.el.style.display = '';
    });
    moved = [];
    sh.classList.remove(OPEN);
    document.documentElement.style.overflow = '';
  }

  /* ---------- رسالة التأكيد ---------- */
  function ask(title, msg, onYes) {
    var box = $(CF);
    if (!box) {
      box = el('div'); box.id = CF;
      box.addEventListener('click', function (e) { if (e.target === box) closeCf(); });
      document.body.appendChild(box);
    }
    box.textContent = '';
    var bx = el('div', 'bx');
    bx.appendChild(el('div', 'tt', title));
    bx.appendChild(el('div', 'ms', msg));
    var row = el('div', 'row');
    var no = el('button', 'no', 'إلغاء');
    no.type = 'button'; no.onclick = closeCf;
    var ok = el('button', 'ok', 'تأكيد');
    ok.type = 'button';
    ok.onclick = function () { closeCf(); try { onYes(); } catch (e) {} };
    row.appendChild(ok); row.appendChild(no);
    bx.appendChild(row);
    box.appendChild(bx);
    box.classList.add(OPEN);
  }
  function closeCf() { var b = $(CF); if (b) b.classList.remove(OPEN); }

  /* ---------- اعتراض الأزرار الخطيرة ---------- */
  var DANGER = [
    { re: /صفّر الأجهزة/, t: 'تصفير أجهزة الاشتراك', m: 'ده هيقفل المحتوى على كل أجهزة صاحب الرمز لحد ما يفعّل من جديد. متأكد؟' },
    { re: /إلغاء الرمز/,   t: 'إلغاء الرمز',            m: 'الرمز هيتلغي نهائي ومش هينفع يتفعّل تاني. متأكد؟' },
    { re: /إيقاف الطالب/,  t: 'إيقاف الطالب',           m: 'حساب الطالب هيتوقف. متأكد؟' },
    { re: /اقفل المجاني كله/, t: 'قفل كل المجاني',      m: 'كل الدروس والملفات المجانية هتتقفل لكل المواد. متأكد؟' }
  ];
  document.addEventListener('click', function (e) {
    try {
      var t = e.target;
      var b = (t && t.closest) ? t.closest('button') : null;
      if (!b) return;
      if (window.__g16pass === b) { window.__g16pass = null; return; }
      var txt = (b.textContent || '').trim();
      if (!txt) return;
      for (var i = 0; i < DANGER.length; i++) {
        if (DANGER[i].re.test(txt)) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          (function (btn, d) {
            ask(d.t, d.m, function () { window.__g16pass = btn; btn.click(); });
          })(b, DANGER[i]);
          return;
        }
      }
    } catch (err) {}
  }, true);

  /* ---------- عناصر القائمة ---------- */
  function addItems() {
    var list = document.querySelector('#admDr .ls');
    if (!list || !anyCard()) return false;
    var done = true;
    SECTIONS.forEach(function (sec) {
      var id = 'g16item-' + sec.key;
      if ($(id)) return;
      var anchor = list.querySelector('.it[data-t="' + sec.after + '"]');
      if (!anchor) { done = false; return; }
      var it = el('button', 'it g16new');
      it.type = 'button'; it.id = id;
      it.appendChild(el('span', 'ic', sec.icon));
      it.appendChild(el('span', 'lb', sec.label));
      it.onclick = function () {
        var dr = $('admDr'); if (dr) dr.classList.remove('on');
        var bk = $('admBk'); if (bk) bk.classList.remove('on');
        openSheet(sec.key);
      };
      list.insertBefore(it, anchor.nextSibling);
      done = false;
    });
    return done;
  }

  function boot() {
    css();
    var tries = 0;
    var iv = setInterval(function () {
      if (addItems() || ++tries > 400) clearInterval(iv);
    }, 250);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { closeCf(); closeSheet(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
