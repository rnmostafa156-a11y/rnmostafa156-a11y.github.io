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

  // إشعار التحديث: النسخة والنص بييجوا من الداتابيز (جدول app_notice). لو الجلب فشل، بيستخدم النص الافتراضي.
  // لإشعار جديد: update app_notice set ver = 'n4', body = 'النص' where id = 1;
  try {
    const DEF = { ver: 'n4', body: 'تم إصلاح الخلل اللي كان في حساب الوقت ✅\nوقتكم بيتحسب صح، وتقدروا تقفلوا الشاشة وتسيبوا التطبيق شغال في الخلفية، أو تفضلوا جوه التطبيق، كلاهما تمام.\n\n📄 تم إضافة ركن الملخصات: ملفات PDF للمحاضرات تقدر تفتحها وتحمّلها (تبويب ملازم).' };
    const getNotice = () => new Promise(res => {
      let done = false;
      const fin = v => { if(!done){ done = true; res(v); } };
      setTimeout(() => fin(DEF), 5000);
      try {
        sb.from('app_notice').select('ver, body').eq('id', 1).limit(1).then(r => {
          const row = r && !r.error && r.data && r.data[0];
          fin(row && row.ver && row.body ? { ver: String(row.ver), body: String(row.body) } : DEF);
        }, () => fin(DEF));
      } catch(e) { fin(DEF); }
    });
    getNotice().then(n => {
      try {
        if(localStorage.getItem('ttt_notice_ver') === n.ver) return;
        localStorage.setItem('ttt_notice_ver', n.ver);
        const already = (document.body.textContent || '').indexOf('تم عمل تحديث جديد') !== -1;
        if(already || !localStorage.getItem('ttt_nick')) return;
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;max-width:440px;margin:0 auto;z-index:70;background:#1e293b;border:2px solid #fbbf24;border-radius:16px;padding:14px 16px;text-align:center;color:#f1f5f9;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:1rem;line-height:1.8;white-space:pre-line';
        d.textContent = n.body + '\n(دوس للإغلاق)';
        d.onclick = () => d.remove();
        document.body.appendChild(d);
        setTimeout(() => { try { d.remove(); } catch(e) {} }, 9000);
      } catch(e) {}
    }).catch(() => {});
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

// ====== تبويب الملازم (PDF): الطلاب يشوفوا القايمة ويفتحوها، والأدمن يرفع ======
// ملف جديد ومنفصل. كل حاجة في try/catch: لو فشل، بيختفي التبويب بس والتطبيق يكمل عادي.
(function(){
  const BUCKET = 'lectures';
  function mb(n){ return n ? (n / 1048576).toFixed(1) + ' MB' : ''; }
  function fdate(s){ try { return new Date(s).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }); } catch(e) { return ''; } }
  function dlUrl(f){ try { return sb.storage.from(BUCKET).getPublicUrl(f.path, { download: (f.title || 'file').replace(/[\\/:*?"<>|]/g, ' ') + '.pdf' }).data.publicUrl; } catch(e) { return pubUrl(f.path); } }
  function pubUrl(path){ return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; }

  // التبويب والشاشة
  try {
    const nav = document.getElementById('bottomNav');
    if(nav && !document.getElementById('navFiles')){
      const b = document.createElement('button');
      b.id = 'navFiles'; b.textContent = '📄 ملازم';
      b.onclick = () => showFiles();
      nav.appendChild(b);
      nav.style.gap = '4px';
      nav.querySelectorAll('button').forEach(x => { x.style.padding = '8px 2px'; x.style.fontSize = '.74rem'; x.style.flex = '1 1 0'; x.style.minWidth = '0'; x.style.whiteSpace = 'nowrap'; x.style.lineHeight = '1.3'; });
    }
    if(!document.getElementById('filesScreen')){
      const s = document.createElement('div');
      s.id = 'filesScreen'; s.className = 'hidden';
      s.style.cssText = 'width:100%;max-width:480px;padding-bottom:90px';
      s.innerHTML = '<div class="card" style="text-align:center"><div style="font-size:2.2rem">📄</div><h2 style="margin:6px 0">الملازم والملخصات</h2><div style="opacity:.8;font-size:.9rem">دوس على أي ملف عشان تفتحه أو تنزله</div></div><div class="card"><div id="filesList">بحمّل...</div></div>';
      document.body.insertBefore(s, document.getElementById('bottomNav'));
    }
  } catch(e) {}

  // اخفاء الشاشة عند التنقل بين التبويبات
  try {
    const _ha = hideAll;
    hideAll = function(){
      const r = _ha.apply(this, arguments);
      try {
        const s = document.getElementById('filesScreen'); if(s) s.classList.add('hidden');
        const n = document.getElementById('navFiles'); if(n) n.classList.remove('on');
      } catch(e) {}
      return r;
    };
  } catch(e) {}

  window.showFiles = async function(){
    try {
      if(!nick){ showMain(); return; }
      hideAll();
      document.getElementById('filesScreen').classList.remove('hidden');
      document.getElementById('navFiles').classList.add('on');
      document.getElementById('navHome').classList.remove('on');
      await loadFiles();
    } catch(e) {}
  };

  async function loadFiles(){
    try {
      const box = document.getElementById('filesList');
      const { data, error } = await sb.from('lecture_files').select('*').order('created_at', { ascending: false }).limit(300);
      if(error){ box.textContent = 'مفيش ملازم لسه.'; return; }
      box.innerHTML = '';
      if(!data || !data.length){ box.textContent = 'مفيش ملازم لسه.. استنوا الملخصات قريب 📚'; return; }
      data.forEach(f => {
        const d = document.createElement('div'); d.className = 'row'; d.style.cssText = 'padding:10px 0;display:block';
        const t = document.createElement('div'); t.textContent = '📄 ' + f.title; t.style.fontWeight = '700';
        const m = document.createElement('div'); m.style.cssText = 'font-size:.8rem;opacity:.75;margin:3px 0 8px';
        m.textContent = [mb(f.size), fdate(f.created_at)].filter(Boolean).join(' · ');
        const bx = document.createElement('div'); bx.style.cssText = 'display:flex;gap:8px';
        const o = document.createElement('a'); o.textContent = '👁 فتح'; o.href = pubUrl(f.path); o.target = '_blank'; o.rel = 'noopener';
        const dl = document.createElement('a'); dl.textContent = '⬇ تحميل'; dl.href = dlUrl(f); dl.rel = 'noopener';
        [o, dl].forEach(x => { x.style.cssText = 'flex:1;text-align:center;padding:9px;border-radius:10px;background:#fbbf24;color:#1a1a1a;font-weight:700;text-decoration:none'; bx.appendChild(x); });
        d.appendChild(t); d.appendChild(m); d.appendChild(bx); box.appendChild(d);
      });
    } catch(e) {}
  }

  // كارت الأدمن: رفع ملف + حذف
  async function adminFiles(){
    try {
      const scr = document.getElementById('adminScreen');
      if(!scr) return;
      let c = document.getElementById('filesAdmin');
      if(!c){
        c = document.createElement('div');
        c.className = 'card'; c.id = 'filesAdmin';
        c.innerHTML = '<h3 class="sec">📄 رفع ملزمة (PDF)</h3>' +
          '<input id="fTitle" maxlength="80" placeholder="اسم الملزمة (مثال: ملخص الباطنة - محاضرة 3)">' +
          '<input id="fFile" type="file" accept="application/pdf,.pdf" style="margin-top:8px">' +
          '<button class="join" id="fUp">ارفع الملزمة</button><div id="fMsg" class="sub" style="margin-top:6px"></div><div id="fAdminList" style="margin-top:10px"></div>';
        scr.insertBefore(c, scr.children[1] || null);
        document.getElementById('fUp').onclick = uploadFile;
      }
      await adminList();
    } catch(e) {}
  }
  async function adminList(){
    try {
      const box = document.getElementById('fAdminList');
      const { data } = await sb.from('lecture_files').select('*').order('created_at', { ascending: false }).limit(300);
      box.innerHTML = '';
      (data || []).forEach(f => {
        const d = document.createElement('div'); d.className = 'row';
        const l = document.createElement('span'); l.textContent = f.title + ' (' + mb(f.size) + ')';
        const x = document.createElement('button'); x.className = 'leave mini'; x.textContent = 'حذف';
        x.onclick = () => delFile(f);
        d.appendChild(l); d.appendChild(x); box.appendChild(d);
      });
    } catch(e) {}
  }
  async function uploadFile(){
    const msg = document.getElementById('fMsg');
    try {
      const title = document.getElementById('fTitle').value.trim();
      const file = document.getElementById('fFile').files[0];
      if(!title || !file){ msg.textContent = 'اكتب الاسم واختار الملف'; return; }
      if(file.size > 50 * 1048576){ msg.textContent = 'الملف أكبر من 50 ميجا (الحد المجاني)'; return; }
      msg.textContent = 'برفع... استنى لحد ما تظهر "تم"';
      const path = Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.pdf';
      const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: 'application/pdf', upsert: false });
      if(up.error){ msg.textContent = 'فشل الرفع: ' + up.error.message; return; }
      const ins = await sb.from('lecture_files').insert({ title: title, path: path, size: file.size });
      if(ins.error){ msg.textContent = 'اترفع بس ما اتسجلش: ' + ins.error.message; return; }
      msg.textContent = 'تم ✅ الملزمة ظهرت للطلاب';
      document.getElementById('fTitle').value = ''; document.getElementById('fFile').value = '';
      adminList();
    } catch(e) { try { msg.textContent = 'حصلت مشكلة، جرّب تاني'; } catch(e2) {} }
  }
  async function delFile(f){
    try {
      if(!confirm('تحذف "' + f.title + '"؟')) return;
      await sb.storage.from(BUCKET).remove([f.path]);
      await sb.from('lecture_files').delete().eq('id', f.id);
      adminList();
    } catch(e) {}
  }
  try {
    const _sa = showAdmin;
    showAdmin = function(){
      const r = _sa.apply(this, arguments);
      try { adminFiles(); } catch(e) {}
      return r;
    };
  } catch(e) {}
})();

// ====== إضافات: تعديل الاسم + حذف شخص + ترتيب الأسئلة 20 ======
(function(){
  // 1) ترتيب الأسئلة يعرض 20 بدل 10
  try {
    loadQuizBoard = async function(){
      try {
        const { data } = await sb.from('quiz_answers').select('nickname, correct').limit(10000);
        const agg = {};
        (data || []).forEach(a => { const o = agg[a.nickname] || (agg[a.nickname] = { ok: 0, n: 0 }); o.n++; if(a.correct) o.ok++; });
        const rows = Object.keys(agg).map(k => ({ n: k, ok: agg[k].ok, t: agg[k].n })).sort((a, b) => b.ok - a.ok || a.t - b.t).slice(0, 20);
        const box = document.getElementById('quizBoard');
        if(!box) return;
        box.innerHTML = '';
        rows.forEach((r, i) => {
          const d = document.createElement('div'); d.className = 'row';
          const l = document.createElement('span'); l.textContent = (i + 1) + '. ' + r.n + (r.n === nick ? ' (أنت)' : '');
          const v = document.createElement('span'); v.className = 'gold'; v.textContent = r.ok + ' / ' + r.t;
          d.appendChild(l); d.appendChild(v); box.appendChild(d);
        });
      } catch(e) {}
    };
  } catch(e) {}

  // 2) زرار تعديل الاسم للطالب
  try {
    if(!document.getElementById('editNameBtn')){
      const b = document.createElement('button');
      b.id = 'editNameBtn'; b.textContent = '✏️ اسمي';
      b.style.cssText = 'position:fixed;top:8px;left:8px;width:auto;margin:0;z-index:50;padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(15,23,42,.8);color:#fff;font-size:.8rem;cursor:pointer';
      b.onclick = renameMe;
      document.body.appendChild(b);
      const sync = () => { b.style.display = (typeof nick !== 'undefined' && nick) ? '' : 'none'; };
      sync(); setInterval(sync, 1500);
    }
  } catch(e) {}
  function devTok(){
    let k = localStorage.getItem('ttt_dev');
    if(!k || k.length < 16){
      const a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      k = Array.prototype.map.call(a, x => ('0' + x.toString(16)).slice(-2)).join('');
      localStorage.setItem('ttt_dev', k);
    }
    return k;
  }
  let verified = false;
  async function bindMe(){
    try {
      if(typeof nick === 'undefined' || !nick) return 'none';
      if(verified === nick) return 'ok';
      const r = await sb.rpc('bind_device', { nick: nick, tok: devTok() });
      if(r && r.data === 'ok'){ verified = nick; localStorage.setItem('ttt_bound', nick); return 'ok'; }
      if(r && r.data === 'taken') return 'taken';
      if(r && r.data === 'limit') return 'limit';
      return 'err';
    } catch(e) { return 'err'; }
  }
  function kickOut(){
    try {
      alert('الاسم ده مستخدم من جهاز تاني، اختار اسم تاني');
      localStorage.removeItem('ttt_nick'); localStorage.removeItem('ttt_bound'); localStorage.removeItem('ttt_tracked');
      location.reload();
    } catch(e) {}
  }
  async function gate(){
    try { const r = await bindMe(); if(r === 'taken'){ kickOut(); return false; } } catch(e) {}
    return true;
  }
  try { setTimeout(async () => { if(await bindMe() === 'taken') kickOut(); }, 3000); setInterval(async () => { if(verified !== nick && await bindMe() === 'taken') kickOut(); }, 45000); } catch(e) {}
  // بوابة الاسم عند الدخول لأول مرة
  try {
    const _sn = saveNick;
    saveNick = async function(){
      try {
        const v = (document.getElementById('nickInput').value || '').trim();
        if(!v) return;
        const r = await sb.rpc('bind_device', { nick: v, tok: devTok() });
        if(r && r.data === 'taken'){ alert('الاسم ده مستخدم، اختار اسم تاني'); return; }
        if(r && r.data === 'limit'){ alert('جهازك حجز أسماء كتير، كلّم مصطفى'); return; }
        if(r && r.data === 'ok') localStorage.setItem('ttt_bound', v);
      } catch(e) {}
      return _sn.apply(this, arguments);
    };
  } catch(e) {}
  // بوابة الدخول للمعسكر والإجابات
  try {
    const _jc = joinCamp;
    joinCamp = async function(){ if(!(await gate())) return; return _jc.apply(this, arguments); };
  } catch(e) {}
  try {
    const _pa = pickAns;
    pickAns = async function(){ if(!(await gate())) return; return _pa.apply(this, arguments); };
  } catch(e) {}
  async function renameMe(){
    try {
      if(await bindMe() === 'taken'){ kickOut(); return; }
      const nu = (prompt('اكتب اسمك الجديد (إحصائياتك هتفضل زي ما هي):', nick) || '').trim();
      if(!nu || nu === nick) return;
      if(nu.length < 2 || nu.length > 30){ alert('الاسم لازم يكون من 2 لـ 30 حرف'); return; }
      const r = await sb.rpc('rename_member', { old_nick: nick, new_nick: nu, tok: devTok() });
      if(r.error){ alert('مش قادر أغيّر الاسم دلوقتي، جرّب بعدين'); return; }
      if(r.data === 'exists'){ alert('الاسم ده مستخدم، اختار اسم تاني'); return; }
      if(r.data === 'denied'){ alert('الاسم ده مربوط بجهاز تاني، مينفعش تغيّره من هنا'); return; }
      if(r.data === 'unbound' || r.data === 'missing'){ alert('لسه بربط جهازك.. ادخل المعسكر وجرّب كمان دقيقة'); return; }
      if(r.data !== 'ok'){ alert('مش قادر أغيّر الاسم دلوقتي'); return; }
      localStorage.setItem('ttt_nick', nu); localStorage.setItem('ttt_tracked', nu); localStorage.setItem('ttt_bound', nu);
      alert('تم تغيير اسمك ✅');
      location.reload();
    } catch(e) { try { alert('حصلت مشكلة، جرّب تاني'); } catch(e2) {} }
  }

  // 3) الأدمن: حذف شخص من الترتيب (والمعسكر) بالكامل
  try {
    const _lad = loadAdminData;
    loadAdminData = async function(){
      const r = await _lad.apply(this, arguments);
      try {
        document.querySelectorAll('#adminMembers .row').forEach(row => {
          if(row.getAttribute('data-del')) return;
          row.setAttribute('data-del', '1');
          const nm = row.firstElementChild ? row.firstElementChild.textContent : '';
          const x = document.createElement('button');
          x.className = 'leave mini'; x.textContent = 'حذف';
          x.style.marginInlineStart = '8px';
          x.onclick = async () => {
            try {
              if(!confirm('تحذف "' + nm + '" نهائياً من الترتيب والمعسكر؟ (مفيش رجوع)')) return;
              const d = await sb.rpc('admin_remove_member', { nick_to_remove: nm });
              if(d.error || d.data !== 'ok'){ alert('ما اتحذفش: ' + (d.error ? d.error.message : String(d.data))); return; }
              row.remove();
            } catch(e) { alert('حصلت مشكلة'); }
          };
          const u = document.createElement('button');
          u.className = 'ghost mini'; u.textContent = 'فك الربط'; u.style.marginInlineStart = '6px';
          u.onclick = async () => {
            try {
              if(!confirm('تفك ربط "' + nm + '" بجهازه؟ (يستخدمها لو غيّر موبايله)')) return;
              const d = await sb.rpc('admin_unbind_member', { nick_to_unbind: nm });
              alert(d.data === 'ok' ? 'تم فك الربط ✅' : 'ما اتفكش');
            } catch(e) { alert('حصلت مشكلة'); }
          };
          row.appendChild(u);
          row.appendChild(x);
        });
      } catch(e) {}
      return r;
    };
  } catch(e) {}
})();

// ====== رسائل تحفيزية أكتر + حركة خفيفة للإيموجي ======
(function(){

  try {
    const rel = [["📖", "«وَقُل رَّبِّ زِدْنِي عِلْمًا» (طه: 114)"], ["📖", "«يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ» (المجادلة: 11)"], ["📖", "«هَلْ يَسْتَوِي الَّذِينَ يَعْلَمُونَ وَالَّذِينَ لَا يَعْلَمُونَ» (الزمر: 9)"], ["📖", "«إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ» (فاطر: 28)"], ["📖", "«اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ» (العلق: 1)"], ["📖", "«وَفَوْقَ كُلِّ ذِي عِلْمٍ عَلِيمٌ» (يوسف: 76)"], ["📖", "«وَعَلَّمَكَ مَا لَمْ تَكُن تَعْلَمُ» (النساء: 113)"], ["📖", "«فَاسْأَلُوا أَهْلَ الذِّكْرِ إِن كُنتُمْ لَا تَعْلَمُونَ» (النحل: 43)"], ["📖", "«إِنَّ مَعَ الْعُسْرِ يُسْرًا» (الشرح: 6)"], ["📖", "«وَأَن لَّيْسَ لِلْإِنسَانِ إِلَّا مَا سَعَىٰ» (النجم: 39)"], ["📖", "«إِنَّا لَا نُضِيعُ أَجْرَ مَنْ أَحْسَنَ عَمَلًا» (الكهف: 30)"], ["📖", "«وَقُلِ اعْمَلُوا فَسَيَرَى اللَّهُ عَمَلَكُمْ وَرَسُولُهُ وَالْمُؤْمِنُونَ» (التوبة: 105)"], ["📖", "«فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى اللَّهِ» (آل عمران: 159)"], ["📖", "«رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي» (طه: 25-26)"], ["📖", "«وَمَن يُؤْتَ الْحِكْمَةَ فَقَدْ أُوتِيَ خَيْرًا كَثِيرًا» (البقرة: 269)"], ["📖", "«وَاتَّقُوا اللَّهَ وَيُعَلِّمُكُمُ اللَّهُ» (البقرة: 282)"], ["📖", "«لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا» (البقرة: 286)"], ["📖", "«وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ» (آل عمران: 139)"], ["📖", "«وَاصْبِرْ فَإِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ الْمُحْسِنِينَ» (هود: 115)"], ["📖", "«وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ» (هود: 88)"], ["📖", "«قُلْ هَلْ يَسْتَوِي الْأَعْمَىٰ وَالْبَصِيرُ» (الرعد: 16)"], ["📖", "«وَمَا يَعْقِلُهَا إِلَّا الْعَالِمُونَ» (العنكبوت: 43)"], ["📖", "«وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا» (العنكبوت: 69)"], ["📖", "«وَمَن جَاهَدَ فَإِنَّمَا يُجَاهِدُ لِنَفْسِهِ» (العنكبوت: 6)"], ["📖", "«عَلَّمَ الْإِنسَانَ مَا لَمْ يَعْلَمْ» (العلق: 5)"], ["📖", "«فَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ» (الزلزلة: 7)"], ["🌙", "«مَن سلك طريقًا يلتمس فيه علمًا سهّل الله له به طريقًا إلى الجنة» (رواه مسلم)"], ["🌙", "«خيركم من تعلّم القرآن وعلّمه» (رواه البخاري)"], ["🌙", "«من يُرِد الله به خيرًا يُفقّهه في الدين» (متفق عليه)"], ["🌙", "«إذا مات ابن آدم انقطع عمله إلا من ثلاث: صدقة جارية، أو علم يُنتفع به، أو ولد صالح يدعو له» (رواه مسلم)"], ["🌙", "«المؤمن القوي خير وأحب إلى الله من المؤمن الضعيف، وفي كل خير» (رواه مسلم)"], ["🌙", "«احرص على ما ينفعك، واستعن بالله ولا تعجز» (رواه مسلم)"], ["🌙", "«بلّغوا عني ولو آية» (رواه البخاري)"], ["🌙", "«أحب الأعمال إلى الله أدومها وإن قلّ» (متفق عليه)"], ["🌙", "«نضّر الله امرأً سمع منا شيئًا فبلّغه كما سمعه» (رواه الترمذي)"], ["🌙", "«إنما الأعمال بالنيات» (متفق عليه)"], ["🌙", "«من دلّ على خير فله مثل أجر فاعله» (رواه مسلم)"], ["🌙", "«من دعا إلى هدًى كان له من الأجر مثل أجور من تبعه» (رواه مسلم)"], ["🌙", "«يسّروا ولا تعسّروا، وبشّروا ولا تنفّروا» (متفق عليه)"], ["🌙", "«لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه» (متفق عليه)"], ["🌙", "«إن الله كتب الإحسان على كل شيء» (رواه مسلم)"], ["🌙", "«من حسن إسلام المرء تركه ما لا يعنيه» (رواه الترمذي)"], ["🌙", "«اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبّلًا» (رواه ابن ماجه)"], ["💡", "العلم نور"], ["🌱", "من جدّ وجد، ومن زرع حصد"], ["📖", "العلم في الصغر كالنقش على الحجر"], ["🌍", "بالعلم ترتقي الأمم"], ["🎓", "اتعلّم النهاردة.. عشان تفيد بكرة"], ["🏛️", "العلم يرفع بيوتًا لا عماد لها، والجهل يهدم بيوت العز والكرم"], ["🕯️", "العلم نور والجهل ظلام"], ["🌙", "من طلب العلا سهر الليالي"], ["⏳", "الوقت كالسيف، إن لم تقطعه قطعك"], ["🗝️", "الصبر مفتاح الفرج"], ["👣", "رحلة الألف ميل تبدأ بخطوة"], ["🌾", "اللي بيزرع بيحصد"], ["📜", "«وما نيل المطالب بالتمني، ولكن تؤخذ الدنيا غِلابا» (أحمد شوقي)"], ["💰", "«الاستثمار في المعرفة يحقق أفضل الفوائد» (بنجامين فرانكلين)"], ["🌐", "«التعليم أقوى سلاح تقدر تستخدمه لتغيير العالم» (نيلسون مانديلا)"]];
    rel.forEach(m => { if(typeof MOTIVATION !== 'undefined') MOTIVATION.push(m); });
  } catch(e) {}
  try {
    const more = [
      ['🚀','انت أقرب للنجاح من امبارح.. كمّل'],
      ['💎','التعب النهاردة، لقب دكتور بكرة'],
      ['🌟','مفيش حد بيوصل القمة وهو مرتاح'],
      ['🧠','مخك أقوى مما تتخيل.. ادّيله فرصة'],
      ['⏳','ساعة تركيز تغلب يوم تشتيت'],
      ['🦾','انت قدها.. وعلى قدها كمان'],
      ['🌅','بعد الليل الطويل، فجر النجاح'],
      ['📖','صفحة كمان.. وبعدين ريّح'],
      ['🎓','كل معلومة النهاردة هتنقذ مريض بكرة'],
      ['🔥','متبصش على الطريق الطويل، بص على الخطوة اللي قدامك'],
      ['🤝','مع بعض نوصل.. ولا حد هيسيب التاني'],
      ['🏔️','القمم مبتتاخدش بالسهل، بس بتتاخد'],
      ['⚡','ركّز 25 دقيقة بس.. وانت هتتفاجئ'],
      ['💚','فخورين بيك إنك لسه هنا'],
      ['🌈','بعد المذاكرة، الفرحة أحلى'],
      ['🥇','الأول مش الأذكى.. هو الأكتر إصراراً'],
      ['🕊️','اهدى وخد نفس.. انت بتعمل كويس'],
      ['🛠️','النجاح عادة بتتبني كل يوم شوية'],
      ['😎','متقارنش نفسك بحد.. قارن نفسك بامبارح'],
      ['🎯','ركز في الهدف.. والباقي هيتظبط'],
      ['🌱','كل يوم مذاكرة بتزرع، وبكرة هتحصد'],
      ['🦁','كن أسد.. الخوف مفيهوش مكان هنا'],
      ['📈','شوية شوية، بس كل يوم'],
      ['💡','الفهم أهم من الحفظ.. افهم وانت هتفتكر'],
      ['🏅','اللي بيكمل مش بيندم'],
      ['🔔','تذكير لطيف: انت بتبني مستقبلك دلوقتي'],
      ['🍀','الحظ بيحب اللي بيذاكر'],
      ['🌠','أحلامك تستاهل تعبك'],
      ['🧗','تسلق خطوة خطوة.. والقمة قربت'],
      ['❤️','أهلك مستنيين يفرحوا بيك.. كمّل عشانهم'],
      ['⭐','انت نجم.. بس لسه بتلمع'],
      ['🕐','الوقت بيعدي سواء ذاكرت أو لأ.. اختار صح'],
      ['🥳','كل سؤال بتحله، انتصار صغير'],
      ['🧘','ريّح دماغك دقيقتين.. وارجع أقوى'],
      ['🎉','يلا يا بطل.. إنجاز جديد النهاردة']
    ];
    more.forEach(m => { if(typeof MOTIVATION !== 'undefined' && MOTIVATION.indexOf(m) < 0) MOTIVATION.push(m); });
    // خلط الترتيب عشان ما يتكررش بنفس الترتيب كل مرة
    for(let i = MOTIVATION.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = MOTIVATION[i]; MOTIVATION[i] = MOTIVATION[j]; MOTIVATION[j] = t; }
    if(typeof motIndex !== 'undefined'){ motIndex = 0; }
  } catch(e) {}

  try {
    const st = document.createElement('style');
    st.textContent =
      '@keyframes tttFloat{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(4deg)}}' +
      '@keyframes tttPop{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.25);opacity:1}100%{transform:scale(1)}}' +
      '@keyframes tttGlow{0%,100%{text-shadow:0 0 0 rgba(251,191,36,0)}50%{text-shadow:0 0 18px rgba(251,191,36,.7)}}' +
      '#motEmoji{display:inline-block;animation:tttFloat 3s ease-in-out infinite,tttGlow 3s ease-in-out infinite}' +
      '#motEmoji.pop{animation:tttPop .6s ease-out,tttFloat 3s ease-in-out .6s infinite}' +
      '#motPhrase{transition:opacity .4s}' +
      '@media (prefers-reduced-motion:reduce){#motEmoji,#motEmoji.pop{animation:none}}';
    document.head.appendChild(st);
    const em = document.getElementById('motEmoji');
    if(em && window.MutationObserver){
      new MutationObserver(() => { em.classList.remove('pop'); void em.offsetWidth; em.classList.add('pop'); }).observe(em, { childList: true, characterData: true, subtree: true });
    }
  } catch(e) {}
})();

// ====== تصغير الأحجام لشكل أنضف على الموبايل ======
(function(){
  try {
    const st = document.createElement('style');
    st.textContent =
      'body{padding:10px 12px 84px}' +
      'h1.brand{font-size:2.4rem;margin:2px 0 0}' +
      '.sub{font-size:.85rem;margin-bottom:10px}' +
      '#logoImg{width:52px!important;height:52px!important;border-radius:14px!important}' +
      '.card{padding:14px;border-radius:16px;margin-bottom:10px}' +
      '.card h2{font-size:1.15rem}.card h3{font-size:1rem}' +
      'button{padding:9px;font-size:.88rem;border-radius:10px;margin-top:8px}' +
      'input,textarea{padding:10px;font-size:.95rem;border-radius:10px}' +
      '#countdown{font-size:3rem}' +
      '#motivation{padding:12px}#motivation .emoji{font-size:1.6rem}#motivation .phrase{font-size:.88rem;margin-top:6px;line-height:1.6}' +
      '.row{padding:8px 2px;font-size:.9rem}' +
      '.plist li{padding:8px 10px;margin-bottom:6px;font-size:.92rem}' +
      '.streak{font-size:.9rem}' +
      '.tabs{gap:6px;margin-bottom:10px}' +
      '.subj{padding:12px}.subj .t{font-size:1.05rem}.subj .m{font-size:.8rem}' +
      '.mini{padding:6px 10px;font-size:.8rem}' +
      '#bottomNav{padding:8px 10px calc(8px + env(safe-area-inset-bottom))}' +
      '#annOverlay .txt{font-size:1rem;line-height:1.8}#annOverlay .ttl{font-size:1.1rem}#annOverlay .box{padding:20px}';
    document.head.appendChild(st);
  } catch(e) {}
})();
