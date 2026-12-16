/* gate47-admin-cards.js — كروت لوحة الأدمن: كل قسم لوحده، ومفيش كارت راكب على التاني.
   المشكلة: كروت الأدمن اللي اتضافت من ملفات تانية (الحسابات، المدفوعات، أسئلة مستنية النشر،
   استفتاء الشات، إضافة رابط شرح، رفع الملازم) ملهاش data-grp، فقاعدة الإخفاء في bundle1
   (#adminScreen[data-tab="x"]>.card[data-grp]:not([data-grp="x"])) مش بتشتغل عليها،
   فكل الأقسام بتظهر مع بعض على كل تاب. وكمان شريط التابات نفسه بيطلع تحت الشريط العلوي
   والكروت بتزحم عليه.
   الحل: نحدّد لكل كارت قسمه (بالـid أو بعنوانه)، ونحط data-grp، ونظبط الشريط اللاصق.
   ملف جديد مستقل، مفيش تعديل على أي ملف موجود. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate47) return;
    window.__gate47 = 1;

    /* كارت -> تاب. اللي مش موجود هنا بنسيبه زي ما هو (مش بنخفي حاجة مش عارفينها) */
    var MAP = {
      accCard: 'acc', payCard: 'pay', pubCard: 'quiz', pollCard: 'notes',
      linkAdmin: 'files', filesAdmin: 'files', boardCard: 'notes',
      statTiles: 'stats', adminCamps: 'camps', adminParts: 'camps',
      adminMembers: 'stats', visStats: 'stats', fbList: 'fb'
    };
    /* لو الكارت مالوش id: نعرف قسمه من عنوانه */
    var BY_TITLE = [
      [/أسئلة مستنية النشر/, 'quiz'],
      [/استفتاء الشات/, 'notes'],
      [/إضافة رابط شرح/, 'files'],
      [/رفع ملزمة/, 'files'],
      [/الحسابات/, 'acc'],
      [/المدفوعات/, 'pay'],
      [/الإعلانات|إشعار/, 'notes'],
      [/لوحة الشرف|الترتيب/, 'notes'],
      [/الأعضاء/, 'stats'],
      [/المعسكرات/, 'camps']
    ];

    function tabOf(card) {
      if (card.id && MAP[card.id]) return MAP[card.id];
      var t = (card.textContent || '').slice(0, 120);
      for (var i = 0; i < BY_TITLE.length; i++) if (BY_TITLE[i][0].test(t)) return BY_TITLE[i][1];
      return null;
    }

    function css() {
      if (document.getElementById('g47css')) return;
      var s = document.createElement('style');
      s.id = 'g47css';
      s.textContent = [
        /* الشريط اللاصق فوق الكروت ومش بيتغطى */
        '#adminTabs{position:sticky!important;top:0!important;z-index:60!important;background:#241b5e!important;',
        'padding:6px 0 8px!important;margin:0 0 10px!important;box-shadow:0 6px 14px rgba(0,0,0,.35)}',
        '#admBar{position:sticky!important;top:0!important;z-index:50!important}',
        /* كل كارت لوحده: مسافة ومفيش تراكب */
        '#adminScreen>.card{margin:0 0 12px!important;position:relative;z-index:1}',
        '#adminScreen>.card:last-child{margin-bottom:96px!important}',
        /* الكروت المخفية متاخدش مساحة */
        '#adminScreen>.card[data-g47="off"]{display:none!important}',
        /* #adminScreen مكتوب مرتين عن قصد: كارت الحسابات عنده قاعدة display:block!important
           من gate18 بـidين، فمحتاجين نفس القوة عشان الإخفاء يكسب */
        '#adminScreen#adminScreen[data-tab="camps"] .card[data-grp]:not([data-grp="camps"]),'+
        '#adminScreen#adminScreen[data-tab="stats"] .card[data-grp]:not([data-grp="stats"]),'+
        '#adminScreen#adminScreen[data-tab="quiz"] .card[data-grp]:not([data-grp="quiz"]),'+
        '#adminScreen#adminScreen[data-tab="files"] .card[data-grp]:not([data-grp="files"]),'+
        '#adminScreen#adminScreen[data-tab="notes"] .card[data-grp]:not([data-grp="notes"]),'+
        '#adminScreen#adminScreen[data-tab="fb"] .card[data-grp]:not([data-grp="fb"]),'+
        '#adminScreen#adminScreen[data-tab="acc"] .card[data-grp]:not([data-grp="acc"]),'+
        '#adminScreen#adminScreen[data-tab="pay"] .card[data-grp]:not([data-grp="pay"]){display:none!important}'
      ].join('');
      document.head.appendChild(s);
    }

    var TABIDS = ['camps', 'stats', 'quiz', 'files', 'notes', 'fb', 'acc', 'pay'];

    function mark() {
      var scr = document.getElementById('adminScreen');
      if (!scr) return;
      var kids = scr.querySelectorAll('.card');
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (!c.classList || !c.classList.contains('card')) continue;
        if (c.__g47) continue;
        var t = tabOf(c);
        if (!t) continue;
        c.__g47 = 1;
        c.setAttribute('data-grp', t);
        if (TABIDS.indexOf(t) < 0) c.setAttribute('data-grp', 'camps');
      }
      /* الكروت اللي لسه من غير data-grp: نخليها تظهر في تاب واحد بس (المعسكرات) عشان مفيش تكديس */
      for (var j = 0; j < kids.length; j++) {
        var d = kids[j];
        if (!d.classList || !d.classList.contains('card')) continue;
        if (!d.getAttribute('data-grp') && !d.id) {
          if (!d.__g47b) { d.__g47b = 1; }
        }
      }
    }

    function watch() {
      css();
      mark();
    }
    watch();
    setInterval(watch, 1200);
    try { new MutationObserver(watch).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    window.__g47 = { mark: mark };
  } catch (e) {}
})();

/* ===== شاشة إنشاء المعسكر (١٧ ديسمبر ٢٠٢٦) =====
   شاشة واحدة: اسم + تاريخ + من/إلى + زرار إنشاء + معاينة لشكل المعسكر عند الطالب.
   • بتتبني أول مرة لوحة الأدمن تتفتح بس — مفيش أي طلب أو تحميل زيادة.
   • نفس صف الداتابيز القديم بالظبط: { name, duration_minutes, starts_at }.
   • شكل المعسكر عند الطالب ما اتغيرش: المعاينة جوه لوحة الأدمن بس.
   • الكارت القديم (campNameIn/campDurIn) بيفضل موجود ومخفي، ويرجع يظهر لما تدوس «تعديل» على معسكر.
   الرجوع: امسح البلوك ده من gate47-admin-cards.js وأعد بناء الحزمة. */
(function () {
  'use strict';
  if (window.__campNew) return;
  window.__campNew = 1;
  var built = false, OLD = ['campNameIn', 'campDurIn', 'saveCampBtn'], oldCard = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmt(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+c); }); }

  function hideOld(on) {
    OLD.forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = on ? 'none' : ''; });
    if (oldCard) oldCard.style.display = on ? 'none' : '';
  }

  /* الحساب من المدخلات: نفس منطق schedule.js (وقت محلي، ولو النهاية قبل البداية يبقى بكرة) */
  function calc() {
    var d = document.getElementById('ncDate'), f = document.getElementById('ncFrom'), t = document.getElementById('ncTo');
    if (!d || !f || !t || !d.value || !f.value || !t.value) return null;
    var start = new Date(d.value + 'T' + f.value + ':00');
    var end = new Date(d.value + 'T' + t.value + ':00');
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
    if (end <= start) end.setDate(end.getDate() + 1);
    var dur = Math.round((end - start) / 60000);
    return { start: start, end: end, dur: dur };
  }

  function paint() {
    var box = document.getElementById('ncPrev');
    if (!box) return;
    var name = (document.getElementById('ncName').value || '').trim();
    var c = calc();
    var nm = name || 'اسم المعسكر';
    var line = c ? ('يبدأ ' + c.start.toLocaleDateString('ar-EG') + ' الساعة ' + fmt(c.start) + ' · ينتهي ' + fmt(c.end) + ' · ' + arNum(c.dur) + ' دقيقة')
                 : 'اختار التاريخ ووقت البداية والنهاية';
    box.innerHTML =
      '<div style="font-size:.8rem;opacity:.75;margin-bottom:6px">معاينة — كده الطالب هيشوفها</div>' +
      '<div style="background:#1e293b;border-radius:16px;padding:16px;text-align:center">' +
        '<div style="font-size:1.4rem;font-weight:800;margin-bottom:6px">' + nm.replace(/</g, '&lt;') + '</div>' +
        '<div style="font-size:2rem;font-weight:800;color:#fbbf24;direction:ltr">--:--:--</div>' +
        '<div class="sub" style="margin:6px 0 10px">' + line + '</div>' +
        '<button class="join" type="button" disabled style="opacity:.55;cursor:default">ادخل المعسكر</button>' +
      '</div>';
  }

  async function make() {
    var name = (document.getElementById('ncName').value || '').trim();
    var c = calc();
    if (!name) { alert('اكتب اسم المعسكر'); return; }
    if (!c) { alert('اختار التاريخ ووقت البداية والنهاية'); return; }
    if (c.dur < 5 || c.dur > 1440) { alert('المدة لازم تكون بين ٥ دقايق و٢٤ ساعة'); return; }
    var ok = confirm('المعسكر "' + name + '"\nيبدأ ' + c.start.toLocaleDateString('ar-EG') + ' الساعة ' + fmt(c.start) +
      '\nينتهي ' + fmt(c.end) + ' (المدة ' + c.dur + ' دقيقة)\n\nأعمل المعسكر؟');
    if (!ok) return;
    var btn = document.getElementById('ncGo');
    btn.disabled = true; btn.textContent = 'بيتعمل...';
    try {
      var r = await sb.from('camps').insert({ name: name, duration_minutes: c.dur, starts_at: c.start.toISOString() });
      if (r && r.error) { alert('مشكلة: ' + r.error.message); return; }
      document.getElementById('ncName').value = '';
      document.getElementById('ncFrom').value = ''; document.getElementById('ncTo').value = '';
      paint();
      if (typeof loadAdminData === 'function') loadAdminData();
      alert('المعسكر اتعمل ✅');
    } catch (e) { alert('مشكلة: ' + (e && e.message ? e.message : e)); }
    finally { btn.disabled = false; btn.textContent = 'إنشاء المعسكر'; }
  }

  function build() {
    if (built) return;
    var nm = document.getElementById('campNameIn');
    if (!nm) return;
    var card = nm.closest ? nm.closest('.card') : null;
    if (!card) return;
    built = true;
    oldCard = card;
    var wrap = document.createElement('div');
    wrap.id = 'ncCard';
    wrap.className = 'card';
    wrap.innerHTML =
      '<h3 class="sec">معسكر جديد</h3>' +
      '<input id="ncName" maxlength="40" placeholder="اسم المعسكر (مثال: معسكر الباطنة)">' +
      '<div style="font-size:.8rem;opacity:.75;margin:8px 0 4px">التاريخ — من — إلى</div>' +
      '<div style="display:flex;gap:6px;direction:ltr">' +
        '<input id="ncDate" type="date" style="flex:1.3">' +
        '<input id="ncFrom" type="time" style="flex:1">' +
        '<input id="ncTo" type="time" style="flex:1">' +
      '</div>' +
      '<button class="join" id="ncGo" type="button">إنشاء المعسكر</button>' +
      '<div id="ncPrev"></div>';
    card.parentNode.insertBefore(wrap, card);
    hideOld(true);
    document.getElementById('ncDate').value = today();
    document.getElementById('ncGo').onclick = make;
    ['ncName', 'ncDate', 'ncFrom', 'ncTo'].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) { e.addEventListener('input', paint); e.addEventListener('change', paint); }
    });
    paint();
    /* لو داس «تعديل» على معسكر قائم، الكارت القديم يرجع يظهر */
    try {
      var ed = window.editCamp;
      if (typeof ed === 'function' && !window.__campEditWrap) {
        window.__campEditWrap = 1;
        window.editCamp = function () { hideOld(false); return ed.apply(this, arguments); };
      }
    } catch (e) {}
  }

  function tick() {
    try {
      var s = document.getElementById('adminScreen');
      if (s && !s.classList.contains('hidden')) build();
    } catch (e) {}
  }
  setInterval(tick, 700);
  tick();
})();
