// ====== جدولة المعسكر: وقت بداية + قفل الدخول قبل البداية + تنبيه قبل 30 دقيقة ======
// كل حاجة هنا داخل try/catch: لو فشلت، التطبيق يشتغل زي ما هو.
(function(){
  function fmtT(d){ return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); }
  function banner(txt, ms){
    try {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;max-width:440px;margin:0 auto;z-index:75;background:#1e293b;border:2px solid #fbbf24;border-radius:16px;padding:14px 16px;text-align:center;color:#f1f5f9;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:1.05rem;line-height:1.8';
      d.textContent = txt;
      d.onclick = () => d.remove();
      document.body.appendChild(d);
      setTimeout(() => { try { d.remove(); } catch(e) {} }, ms || 15000);
    } catch(e) {}
  }
  function beep(){
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      const ctx = new AC(), o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.15;
      o.connect(g); g.connect(ctx.destination);
      o.start(); setTimeout(() => { try { o.stop(); ctx.close(); } catch(e) {} }, 500);
    } catch(e) {}
    try { if(navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch(e) {}
  }

  // إشعار التحديث (مرة واحدة لكل جهاز) بنسخته الخاصة، من غير تكرار مع إشعار app2.js
  try {
    const SV = 'sched1';
    if(localStorage.getItem('ttt_sched_ver') !== SV){
      localStorage.setItem('ttt_sched_ver', SV);
      const already = (document.body.textContent || '').indexOf('تم عمل تحديث جديد') !== -1;
      if(!already && localStorage.getItem('ttt_nick')){
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;max-width:440px;margin:0 auto;z-index:70;background:#1e293b;border:2px solid #fbbf24;border-radius:16px;padding:14px 16px;text-align:center;color:#f1f5f9;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:1rem;line-height:1.8';
        d.textContent = '✨ تم عمل تحديث جديد للتطبيق ✨ (دوس للإغلاق)';
        d.onclick = () => d.remove();
        document.body.appendChild(d);
        setTimeout(() => { try { d.remove(); } catch(e) {} }, 9000);
      }
    }
  } catch(e) {}

  // 1) خانة وقت البداية في فورم الأدمن + حفظ starts_at
  try {
    const dur = document.getElementById('campDurIn');
    if(dur && !document.getElementById('campStartIn')){
      const w = document.createElement('div');
      w.style.cssText = 'margin-top:8px;text-align:right;font-size:.9rem;opacity:.9';
      w.innerHTML = 'وقت البداية (سيبه فاضي = يبدأ دلوقتي)';
      const t = document.createElement('input');
      t.type = 'time'; t.id = 'campStartIn'; t.style.marginTop = '4px';
      w.appendChild(t);
      dur.insertAdjacentElement('afterend', w);
      t.addEventListener('input', () => { try { if(!document.getElementById('editCampId').value) document.getElementById('saveCampBtn').textContent = t.value ? 'احفظ المعسكر في وقته' : 'ابدأ المعسكر دلوقتي'; } catch(e) {} });
    }
  } catch(e) {}
  try {
    const _save = saveCamp;
    saveCamp = async function(){
      try {
        const tIn = document.getElementById('campStartIn');
        const tv = tIn ? tIn.value : '';
        const editId = document.getElementById('editCampId').value;
        if(tv && editId){ alert('التعديل بيغيّر الاسم والمدة بس. وقت البداية بيتحدد لما تعمل معسكر جديد.'); tIn.value = ''; return _save.apply(this, arguments); }
        if(!tv || editId) return _save.apply(this, arguments);
        const name = document.getElementById('campNameIn').value.trim();
        const dur = parseInt(document.getElementById('campDurIn').value, 10);
        if(!name || !dur){ alert('اكتب اسم المعسكر والمدة'); return; }
        const parts = tv.split(':');
        const now = new Date();
        const start = new Date(); start.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), 0, 0);
        let when = 'النهاردة';
        if(start - now <= -60000){ start.setDate(start.getDate() + 1); when = 'بكرة'; }
        else if(start - now < 0){ start.setTime(now.getTime()); }
        const end = new Date(start.getTime() + dur * 60000);
        const ok = confirm('المعسكر "' + name + '" هيبدأ ' + when + ' الساعة ' + fmtT(start) + ' ويخلص الساعة ' + fmtT(end) + (end.getDate() !== start.getDate() ? ' (بعد نص الليل)' : '') + '.\nتمام؟');
        if(!ok) return;
        const { error } = await sb.from('camps').insert({ name: name, duration_minutes: dur, starts_at: start.toISOString() });
        if(error){ alert('مشكلة: ' + error.message); return; }
        document.getElementById('campNameIn').value = ''; document.getElementById('campDurIn').value = '';
        document.getElementById('editCampId').value = ''; tIn.value = '';
        document.getElementById('saveCampBtn').textContent = 'ابدأ المعسكر دلوقتي';
        loadAdminData();
      } catch(e) {
        try { return _save.apply(this, arguments); } catch(e2) {}
      }
    };
  } catch(e) {}

  // 2) قفل زرار الدخول قبل وقت البداية
  try {
    const _join = joinCamp;
    joinCamp = async function(){
      try {
        if(camp && new Date() < new Date(camp.starts_at)){
          banner('المعسكر لسه ما بدأش ⏳ هتقدر تدخل الساعة ' + fmtT(new Date(camp.starts_at)), 5000);
          return;
        }
      } catch(e) {}
      return _join.apply(this, arguments);
    };
  } catch(e) {}
  try {
    const _tick = tick;
    tick = function(){
      const r = _tick.apply(this, arguments);
      try {
        const b = document.getElementById('joinBtn');
        if(b && camp){
          const pre = new Date() < new Date(camp.starts_at);
          if(b.dataset.orig === undefined) b.dataset.orig = b.textContent;
          if(pre && !joined){ b.disabled = true; b.style.opacity = '.5'; b.textContent = 'لسه ما بدأش ⏳'; }
          else if(b.disabled){ b.disabled = false; b.style.opacity = ''; b.textContent = b.dataset.orig; }
        }
      } catch(e) {}
      return r;
    };
  } catch(e) {}

  // 3) تنبيه جوه التطبيق (لو مفتوح): قبل البداية بـ 30 دقيقة وعند البداية
  function checkReminder(){
    try {
      if(!camp || !nick) return;
      const start = new Date(camp.starts_at).getTime(), now = Date.now();
      const left = start - now;
      const k30 = 'ttt_rem30_' + camp.id, kgo = 'ttt_remgo_' + camp.id;
      if(left > 0 && left <= 30 * 60000 && !localStorage.getItem(k30)){
        localStorage.setItem(k30, '1');
        banner('⏰ المعسكر "' + camp.name + '" يبدأ بعد ' + Math.max(1, Math.round(left / 60000)) + ' دقيقة (الساعة ' + fmtT(new Date(start)) + '). جهّز نفسك! (دوس للإغلاق)', 20000);
        beep();
      } else if(left <= 0 && left > -3 * 60000 && !localStorage.getItem(kgo)){
        localStorage.setItem(kgo, '1');
        banner('🔥 المعسكر "' + camp.name + '" بدأ! ادخل دلوقتي (دوس للإغلاق)', 20000);
        beep();
      }
    } catch(e) {}
  }
  try { setInterval(checkReminder, 15000); setTimeout(checkReminder, 4000); } catch(e) {}
})();
