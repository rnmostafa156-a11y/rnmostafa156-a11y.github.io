/* lessons-grid.js — شبكة الدروس جوه المادة زي شبكة المواد (ملف جديد مستقل، لا يعدّل أي ملف موجود)
   بيحوّل قائمة الدروس من سطور طويلة لمربعات (تايلز) عمودين:
   أيقونة + اسم الدرس + سطر التقدم + شريط التقدم + زر «إعادة الحل من الأول» تحت، كل ده جوه المربع.
   مربع «كل الدروس» بيفضل عريض على السطر كله.
   لا يمس فتح الدرس ولا إعادة الحل ولا أي شاشة تانية.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__lessGridLoaded) return;
    window.__lessGridLoaded = true;

    var css = [
      '#lessList{display:grid!important;grid-template-columns:repeat(2,1fr)!important;gap:10px;align-content:start}',
      '#lessList>div{margin:0!important}',
      '#lessList>div.lg{display:block;border-radius:18px;background:linear-gradient(160deg,rgba(124,58,237,.45),rgba(49,46,129,.75));border:1px solid rgba(167,139,250,.4);padding:12px 8px 10px;position:relative}',
      '#lessList>div.lg.all{grid-column:1/-1;background:linear-gradient(160deg,rgba(251,191,36,.2),rgba(49,46,129,.85));border-color:rgba(251,191,36,.5)}',
      '#lessList .subj.lg-b{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:5px;background:none!important;border:0!important;padding:0!important;margin:0!important;width:100%;text-align:center;cursor:pointer}',
      '#lessList .lg-ic{font-size:1.8rem;line-height:1.1;flex:none}',
      '#lessList .lg-ic .icw{display:inline-flex}',
      '#lessList .lg-ic .icw svg,#lessList .lg-ic>svg{width:30px;height:30px}',
      '#lessList .lg-nm{font-size:.8rem;font-weight:800;color:#f5f3ff;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}',
      '#lessList .lg-st{font-size:.66rem;font-weight:600;color:#e9d5ff;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '#lessList .subj.lg-b .bar{width:100%;height:5px;margin:3px 0 0;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden;flex:none}',
      '#lessList .subj.lg-b .bar i{display:block;height:100%;background:#fbbf24;border-radius:99px}',
      '#lessList>div.lg>button.ghost.mini{display:block!important;margin:8px 0 0!important;padding:7px 4px!important;font-size:.68rem!important;border-radius:10px!important;background:rgba(255,255,255,.09)!important;color:#e9d5ff!important;width:100%!important}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'lessGridCss';
    st.textContent = css;
    document.head.appendChild(st);

    function splitIcon(raw) {
      var m = String(raw || '').trim().match(/^([^\p{L}\p{N}\s]+)\s*([\s\S]*)$/u);
      if (m && m[1]) return [m[1], m[2] || ''];
      return ['📄', String(raw || '').trim()];
    }

    function tile(w) {
      if (!w || w.__lg) return;
      var b = w.querySelector('button.subj');
      if (!b) return;
      w.__lg = 1;
      w.classList.add('lg');
      var t = b.querySelector('.t');
      var m = b.querySelector('.m');
      var bar = b.querySelector('.bar');
      var icw = t ? t.querySelector('.icw') : null;
      var parts = splitIcon(t ? t.textContent : '');
      var name = parts[1];
      if (name.indexOf('كل الدروس') > -1) w.classList.add('all');
      var stats = m ? m.textContent.trim() : '';
      b.textContent = '';
      b.classList.add('lg-b');
      var ic = document.createElement('div');
      ic.className = 'lg-ic';
      if (icw) { ic.appendChild(icw.cloneNode(true)); }
      else { ic.textContent = parts[0]; }
      var nm = document.createElement('div');
      nm.className = 'lg-nm';
      nm.textContent = name;
      b.appendChild(ic);
      b.appendChild(nm);
      if (stats) {
        var s = document.createElement('div');
        s.className = 'lg-st';
        s.textContent = stats;
        b.appendChild(s);
      }
      if (bar) b.appendChild(bar);
    }

    function scan() {
      try {
        var l = document.getElementById('lessList');
        if (!l) return;
        var ws = l.children;
        for (var i = 0; i < ws.length; i++) tile(ws[i]);
      } catch (e) {}
    }
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
})();
