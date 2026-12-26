/* ttt-bundle-b.js — مجمّع ١٧ ديسمبر ٢٠٢٦ من الملفات دي بنفس ترتيب التحميل الأصلي:
   schedule.js, presence.js, gate24-icons.js, bundle1.js, bundle2.js, bundle3.js, features.js, more2.js,
   emoji.js, quiznav.js, onesignal.js, quizfix.js, ttt-a.js, account-entry.js, ttt-pack.js, lessons-grid.js,
   hide-admin-link.js, admin-publish.js, poll.js, ttt-b.js, chat-files.js, honorboard-v2.js, honor-always.js,
   gate14-honor-order.js, numbers-view.js, quiz-best.js, timer-holo.js
   لصق بترتيب بس، مفيش أي تغيير في منطق الكود. الرجوع: شيل سطر ttt-bundle-b.js من index.html ورجّع سطور الملفات الأصلية. */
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
;
(function(){
function campEndMs(){ return new Date(camp.starts_at).getTime() + camp.duration_minutes * 60000; }
try {
const _rl = refreshList;
refreshList = async function(){
try {
if(!camp) return;
const { data } = await sb.from('participants').select('id, nickname, joined_at, last_seen')
.eq('camp_id', camp.id).is('left_at', null).order('joined_at');
const list = $('plist');
list.innerHTML = '';
myJoinedAt = null;
(data || []).forEach(p => {
if(p.nickname === nick) myJoinedAt = new Date(p.joined_at).getTime();
const li = document.createElement('li');
const t = new Date(p.joined_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
li.innerHTML = '<span>' + esc(p.nickname) + '</span><span class="in">دخل ' + t + '</span>';
list.appendChild(li);
});
$('pcount').textContent = (data || []).length;
renderAdminParts(data || []);
} catch(e) { return _rl.apply(this, arguments); }
};
} catch(e) {}
try {
const _cs = closeStaleMine;
closeStaleMine = async function(){
try {
const { data: mine } = await sb.from('participants').select('*')
.eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null);
let open = false;
const end = campEndMs();
for(const row of (mine || [])){
if(Date.now() >= end){
const mins = Math.max(0, Math.round((end - Math.max(new Date(row.joined_at).getTime(), new Date(camp.starts_at).getTime())) / 60000));
await sb.from('participants').update({ left_at: new Date(end).toISOString() }).eq('id', row.id);
if(mins >= 1) await addStats(mins);
} else open = true;
}
return open;
} catch(e) { return _cs.apply(this, arguments); }
};
} catch(e) {}
try {
const _lc = leaveCamp;
leaveCamp = async function(){
try {
const { data: mine } = await sb.from('participants').select('*')
.eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null).limit(1);
if(mine && mine.length > 0){
const row = mine[0];
const to = Math.min(Date.now(), campEndMs());
const from = Math.max(new Date(row.joined_at).getTime(), new Date(camp.starts_at).getTime());
const mins = Math.max(1, Math.round((to - from) / 60000));
await sb.from('participants').update({ left_at: new Date(to).toISOString() }).eq('id', row.id);
await addStats(mins);
}
setJoined(false);
releaseScreen();
} catch(e) { return _lc.apply(this, arguments); }
};
} catch(e) {}
try {
const _lm = liveMine;
liveMine = function(){
try {
const el = $('myStreak');
if(!el) return;
const to = camp ? Math.min(Date.now(), campEndMs()) : Date.now();
const cur = myJoinedAt ? Math.max(0, Math.floor((to - myJoinedAt) / 60000)) : 0;
el.textContent = '🔥 ستريك ' + myStreakN + ' يوم · مجموعك ' + (myBase + cur) + ' دقيقة' + (myJoinedAt ? ' (الجلسة دلوقتي ' + cur + ' د)' : '');
} catch(e) { return _lm.apply(this, arguments); }
};
} catch(e) {}
try {
const _rb = refreshBoard;
refreshBoard = async function(){
try {
const [a, b] = await Promise.all([
sb.from('member_minutes').select('nickname, minutes').limit(2000),
sb.from('members').select('nickname, current_streak').limit(2000)
]);
if(a.error || !a.data) return _rb.apply(this, arguments);
const st = {}; (b.data || []).forEach(m => { st[m.nickname] = m.current_streak; });
const rows = a.data.slice().sort((x, y) => y.minutes - x.minutes).slice(0, 20);
const bx = $('board'); bx.innerHTML = '';
rows.forEach((m, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
d.innerHTML = '<span class="' + (i < 3 ? 'gold' : '') + '">' + medal + esc(m.nickname) + '</span>' +
'<span>' + m.minutes + ' دقيقة · 🔥' + (st[m.nickname] || 0) + '</span>';
bx.appendChild(d);
});
} catch(e) { return _rb.apply(this, arguments); }
};
} catch(e) {}
try {
const _lh = loadHonor;
loadHonor = async function(){
try {
const [r1, r2] = await Promise.all([
sb.from('quiz_answers').select('nickname, correct').limit(20000),
sb.from('member_minutes').select('nickname, minutes').limit(2000)
]);
if(r2.error || !r2.data) return _lh.apply(this, arguments);
const pts = {};
const get = k => pts[k] || (pts[k] = { ok: 0, min: 0 });
(r1.data || []).forEach(a => { if(a.correct) get(a.nickname).ok++; });
r2.data.forEach(m => { get(m.nickname).min = m.minutes || 0; });
const rows = Object.keys(pts).map(k => ({ n: k, ok: pts[k].ok, min: pts[k].min, p: pts[k].ok * 2 + Math.floor(pts[k].min / 10) }))
.filter(r => r.p > 0).sort((a, b) => b.p - a.p || b.ok - a.ok).slice(0, 50);
const box = $('honorList');
box.innerHTML = '';
if(!rows.length){ box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; return; }
rows.forEach((r, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
const l = document.createElement('span'); l.className = i < 3 ? 'gold' : '';
l.textContent = medal + r.n + (r.n === nick ? ' (أنت)' : '');
const v = document.createElement('span'); v.className = 'gold';
v.textContent = r.p + ' نقطة';
v.title = r.ok + ' إجابة صح · ' + r.min + ' دقيقة';
d.appendChild(l); d.appendChild(v); box.appendChild(d);
});
} catch(e) { return _lh.apply(this, arguments); }
};
} catch(e) {}
try {
setInterval(() => {
try {
if(!$('honorScreen').classList.contains('hidden')) loadHonor();
if(camp && !$('campScreen').classList.contains('hidden')){ refreshBoard(); refreshList(); }
} catch(e) {}
}, 60000);
} catch(e) {}
})();
(function(){
try { heartbeat = async function(){}; } catch(e) {}
try {
const prevList = refreshList;
let lastRun = 0, timer = null;
let seq = 0;
async function doList(){
lastRun = Date.now();
const my = ++seq;
try {
if(!camp) return;
const adm = (typeof isAdmin !== 'undefined') && isAdmin;
let q = sb.from('participants').select('id, nickname, joined_at', { count: 'exact' })
.eq('camp_id', camp.id).is('left_at', null).order('joined_at', { ascending: adm });
if(!adm) q = q.limit(50);
const r = await q;
if(my !== seq) return;
if(r.error) return prevList.apply(this, arguments);
const rows = r.data || [];
const total = adm ? rows.length : (typeof r.count === 'number' ? r.count : rows.length);
const list = $('plist');
list.innerHTML = '';
rows.forEach(p => {
if(p.nickname === nick) myJoinedAt = new Date(p.joined_at).getTime();
const li = document.createElement('li');
const t = new Date(p.joined_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
li.innerHTML = '<span>' + esc(p.nickname) + '</span><span class="in">دخل ' + t + '</span>';
list.appendChild(li);
});
if(total > rows.length){
const li = document.createElement('li');
li.innerHTML = '<span>و ' + (total - rows.length) + ' كمان ✨</span>';
list.appendChild(li);
}
$('pcount').textContent = total;
if(adm) renderAdminParts(rows);
if(!rows.some(p => p.nickname === nick) && typeof joined !== 'undefined' && joined){
const m = await sb.from('participants').select('joined_at').eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null).limit(1);
if(m.data && m.data[0]) myJoinedAt = new Date(m.data[0].joined_at).getTime();
}
} catch(e) { try { return prevList.apply(this, arguments); } catch(e2) {} }
}
refreshList = function(){
const now = Date.now();
if(window.__tttForce || now - lastRun > 45000){ window.__tttForce = false; return doList(); }
if(!timer){ timer = setTimeout(() => { timer = null; doList(); }, Math.max(1000, 45000 - (now - lastRun)) + Math.random() * 15000); }
return Promise.resolve();
};
const _jc = joinCamp;
joinCamp = async function(){ window.__tttForce = true; const r = await _jc.apply(this, arguments); window.__tttForce = true; try { refreshList(); } catch(e) {} return r; };
const _lc = leaveCamp;
leaveCamp = async function(){ window.__tttForce = true; const r = await _lc.apply(this, arguments); window.__tttForce = true; try { refreshList(); } catch(e) {} return r; };
} catch(e) {}
try {
const prevQ = loadQuizBoard;
loadQuizBoard = async function(){
try {
const r = await sb.from('quiz_board').select('nickname, ok, n').order('ok', { ascending: false }).order('n', { ascending: true }).limit(20);
if(r.error || !r.data) return prevQ.apply(this, arguments);
const box = document.getElementById('quizBoard'); if(!box) return;
box.innerHTML = '';
r.data.forEach((x, i) => {
const d = document.createElement('div'); d.className = 'row';
const l = document.createElement('span'); l.textContent = (i + 1) + '. ' + x.nickname + (x.nickname === nick ? ' (أنت)' : '');
const v = document.createElement('span'); v.className = 'gold'; v.textContent = x.ok + ' / ' + x.n;
d.appendChild(l); d.appendChild(v); box.appendChild(d);
});
} catch(e) { try { return prevQ.apply(this, arguments); } catch(e2) {} }
};
const prevB = refreshBoard;
refreshBoard = async function(){
try {
const a = await sb.from('member_minutes').select('nickname, minutes').order('minutes', { ascending: false }).limit(20);
if(a.error || !a.data) return prevB.apply(this, arguments);
const names = a.data.map(x => x.nickname);
const b = names.length ? await sb.from('members').select('nickname, current_streak').in('nickname', names) : { data: [] };
const st = {}; ((b && b.data) || []).forEach(m => { st[m.nickname] = m.current_streak; });
const bx = $('board'); bx.innerHTML = '';
a.data.forEach((m, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
d.innerHTML = '<span class="' + (i < 3 ? 'gold' : '') + '">' + medal + esc(m.nickname) + '</span>' +
'<span>' + m.minutes + ' دقيقة · 🔥' + (st[m.nickname] || 0) + '</span>';
bx.appendChild(d);
});
} catch(e) { try { return prevB.apply(this, arguments); } catch(e2) {} }
};
const prevH = loadHonor;
let hLast = 0, hTimer = null;
async function doHonor(){
hLast = Date.now();
try {
const r = await sb.from('honor_board').select('nickname, ok, minutes, points').gt('points', 0).order('points', { ascending: false }).order('ok', { ascending: false }).limit(50);
if(r.error || !r.data) return prevH.apply(this, arguments);
const box = $('honorList'); box.innerHTML = '';
if(!r.data.length){ box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; return; }
r.data.forEach((x, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
const l = document.createElement('span'); l.className = i < 3 ? 'gold' : '';
l.textContent = medal + x.nickname + (x.nickname === nick ? ' (أنت)' : '');
const v = document.createElement('span'); v.className = 'gold';
v.textContent = x.points + ' نقطة';
v.title = x.ok + ' إجابة صح · ' + x.minutes + ' دقيقة';
d.appendChild(l); d.appendChild(v); box.appendChild(d);
});
} catch(e) { try { return prevH.apply(this, arguments); } catch(e2) {} }
}
loadHonor = function(){
const now = Date.now();
if(now - hLast > 10000){ return doHonor(); }
if(!hTimer){ hTimer = setTimeout(() => { hTimer = null; doHonor(); }, 10000 - (now - hLast) + Math.random() * 3000); }
return Promise.resolve();
};
} catch(e) {}
try {
setInterval(async () => {
try {
const ch = (sb.getChannels && sb.getChannels()) || [];
if(ch.some(c => c.state === 'joined')) return;
if(!nick || (typeof isAdmin !== 'undefined' && isAdmin)) return;
if(document.hidden) return;
const c = window.__pickCamp ? await window.__pickCamp() : null;
if(c && (!camp || String(c.id) !== String(camp.id) || c.starts_at !== camp.starts_at || c.duration_minutes !== camp.duration_minutes)) showMain();
} catch(e) {}
}, 60000 + Math.floor(Math.random() * 15000));
} catch(e) {}
})();
try {
(function(){
const SEP = '\n\n===\n\n';
let last = null;
const parse = b => String(b || '').split('===').map(x => x.trim()).filter(Boolean);
const brand = document.getElementById('brandTitle');
const box = document.createElement('div');
box.id = 'boardBox';
box.style.cssText = 'display:none;width:100%;max-width:480px;margin:6px auto 10px;background:rgba(30,41,59,.9);border:1px solid #fbbf24;border-radius:14px;padding:10px 12px;font-size:.85rem;line-height:1.7;text-align:right';
const h = document.createElement('div');
h.textContent = '🔔 الإشعارات';
h.style.cssText = 'font-weight:700;color:#fbbf24;margin-bottom:4px';
const t = document.createElement('div');
t.style.cssText = 'max-height:14em;overflow:auto';
box.appendChild(h); box.appendChild(t);
if(brand && brand.parentNode) brand.parentNode.insertBefore(box, brand.nextSibling); else document.body.appendChild(box);
let adminRender = null;
function show(txt){
last = txt;
const items = parse(txt);
t.textContent = '';
items.forEach((x, i) => {
const d = document.createElement('div');
d.style.cssText = 'white-space:pre-wrap;word-break:break-word;background:rgba(15,23,42,.7);border-radius:10px;padding:7px 10px;' + (i ? 'margin-top:6px' : '');
d.textContent = x;
t.appendChild(d);
});
box.style.display = items.length ? '' : 'none';
if(adminRender) adminRender(items);
}
async function load(){
try {
const r = await sb.from('app_board').select('body').eq('id', 1).limit(1);
if(r && !r.error && r.data && r.data[0]) { const b = String(r.data[0].body || ''); if(b !== last) show(b); }
} catch(e) {}
}
load(); setInterval(() => { if(!document.hidden) load(); }, 60000);
document.addEventListener('visibilitychange', () => { if(!document.hidden) load(); });
const as = document.getElementById('adminScreen');
if(as){
const c = document.createElement('div'); c.className = 'card'; c.id = 'boardCard';
const hh = document.createElement('h3'); hh.className = 'sec'; hh.textContent = '🔔 صندوق الإشعارات (ثابت للكل)';
const list = document.createElement('div'); list.id = 'boardList'; list.style.marginBottom = '8px';
const ta = document.createElement('textarea'); ta.id = 'boardIn'; ta.rows = 3; ta.maxLength = 400; ta.placeholder = 'اكتب إشعار جديد (كل إشعار بيظهر في كارت لوحده)';
ta.style.cssText = 'width:100%;padding:8px;border-radius:10px;font-size:.9rem';
const sv = document.createElement('button'); sv.textContent = 'أضف الإشعار'; sv.style.marginTop = '6px';
const st = document.createElement('div'); st.style.cssText = 'font-size:.8rem;margin-top:4px';
async function save(items){
const body = items.join(SEP);
const r = await sb.from('app_board').upsert({ id: 1, body: body, updated_at: new Date().toISOString() });
if(r && r.error) { st.textContent = 'ما اتحفظش: ' + r.error.message; return false; }
show(body); return true;
}
adminRender = function(items){
list.textContent = '';
if(!items.length){ list.textContent = 'مفيش إشعارات دلوقتي'; list.style.opacity = '.7'; return; }
list.style.opacity = '';
items.forEach((x, i) => {
const d = document.createElement('div');
d.style.cssText = 'display:flex;gap:8px;align-items:flex-start;border-top:1px solid rgba(255,255,255,.12);padding:6px 0;text-align:right';
const tx = document.createElement('div'); tx.style.cssText = 'flex:1;white-space:pre-wrap;word-break:break-word;font-size:.85rem'; tx.textContent = x;
const del = document.createElement('button'); del.textContent = 'مسح'; del.style.cssText = 'width:auto;padding:4px 12px;font-size:.8rem;margin:0';
del.onclick = async () => { try { del.disabled = true; const n = parse(last); n.splice(i, 1); st.textContent = '...'; if(await save(n)) st.textContent = 'اتمسح ✅'; } catch(e) { st.textContent = 'ما اتمسحش'; } del.disabled = false; };
d.appendChild(tx); d.appendChild(del); list.appendChild(d);
});
};
sv.onclick = async () => {
try {
const v = ta.value.replace(/===/g, '= = =').trim();
if(!v){ st.textContent = 'اكتب الإشعار الأول'; return; }
const n = parse(last);
if(n.length >= 8){ st.textContent = 'أقصى 8 إشعارات، امسح واحد الأول'; return; }
sv.disabled = true; st.textContent = '...';
n.push(v);
if(await save(n)){ st.textContent = 'اتنشر ✅'; ta.value = ''; }
} catch(e) { st.textContent = 'ما اتحفظش'; }
sv.disabled = false;
};
c.appendChild(hh); c.appendChild(list); c.appendChild(ta); c.appendChild(sv); c.appendChild(st);
as.insertBefore(c, as.firstChild);
adminRender(parse(last));
}
})();
} catch(e) {}
try {
(function(){
const $$ = id => document.getElementById(id);
function dev(){ try { return localStorage.getItem('ttt_dev') || ''; } catch(e) { return ''; } }
const nav = $$('bottomNav');
if(nav && !$$('navFb')){
const b = document.createElement('button');
b.id = 'navFb'; b.textContent = '💬 رأيك';
b.style.cssText = 'padding:8px 2px;font-size:.74rem;flex:1 1 0;min-width:0;white-space:nowrap;line-height:1.3';
b.onclick = () => window.showFb();
nav.appendChild(b);
}
if(!$$('fbScreen')){
const s = document.createElement('div');
s.id = 'fbScreen'; s.className = 'hidden'; s.style.cssText = 'width:100%;max-width:480px;padding-bottom:90px';
const c = document.createElement('div'); c.className = 'card'; c.style.textAlign = 'center';
const h = document.createElement('h2'); h.style.margin = '6px 0'; h.textContent = '💬 رأيك يهمنا';
const p = document.createElement('div'); p.style.cssText = 'opacity:.8;font-size:.9rem;margin-bottom:8px';
p.textContent = 'اكتب اقتراح أو مشكلة قابلتك في التطبيق (500 حرف بالكتير). رأيك هيظهر لباقي الطلاب باسمك، فخليه محترم 🤍';
const ta = document.createElement('textarea'); ta.id = 'fbIn'; ta.rows = 5; ta.maxLength = 500;
ta.style.cssText = 'width:100%;padding:8px;border-radius:10px;font-size:.95rem';
const cnt = document.createElement('div'); cnt.style.cssText = 'font-size:.75rem;opacity:.6;text-align:left';
cnt.textContent = '0 / 500';
ta.oninput = () => { cnt.textContent = ta.value.length + ' / 500'; };
const sv = document.createElement('button'); sv.textContent = 'إرسال'; sv.id = 'fbSend';
const st = document.createElement('div'); st.id = 'fbSt'; st.style.cssText = 'margin-top:8px;font-size:.9rem';
sv.onclick = async () => {
try {
const v = ta.value.trim();
if(v.length < 3){ st.textContent = 'اكتب كلمتين على الأقل'; return; }
sv.disabled = true; st.textContent = '...';
const r = await sb.from('app_feedback').insert({ nickname: (typeof nick !== 'undefined' ? nick : '') || '', body: v.slice(0, 500), dev: dev() });
if(r && r.error){
const m = String(r.error.message || '');
st.textContent = m.indexOf('rate_') !== -1 ? 'بعتّ كتير في وقت قصير، جرّب بعد شوية ⏳' : 'ما اتبعتش، جرّب تاني';
} else { st.textContent = 'وصلت وبقت ظاهرة للكل، شكرًا ليك 🤍'; ta.value = ''; cnt.textContent = '0 / 500'; try { window.__fbWallLoad(); } catch(e) {} }
} catch(e) { st.textContent = 'ما اتبعتش، جرّب تاني'; }
sv.disabled = false;
};
c.appendChild(h); c.appendChild(p); c.appendChild(ta); c.appendChild(cnt); c.appendChild(sv); c.appendChild(st);
s.appendChild(c);
const wc = document.createElement('div'); wc.className = 'card'; wc.style.textAlign = 'right';
const wh = document.createElement('h3'); wh.className = 'sec'; wh.textContent = '🗣️ آراء الطلاب';
const wl = document.createElement('div'); wl.id = 'fbWall';
wc.appendChild(wh); wc.appendChild(wl); s.appendChild(wc);
window.__fbWallLoad = async function(){
try {
let r = await sb.from('app_feedback').select('id,nickname,body,created_at,reply').order('created_at', { ascending: false }).limit(50);
if(r && r.error) r = await sb.from('app_feedback').select('id,nickname,body,created_at').order('created_at', { ascending: false }).limit(50);
if(!r || r.error || !r.data){ if(!wl.childNodes.length) wl.textContent = 'مش قادر أحمّل الآراء دلوقتي'; return; }
wl.textContent = '';
if(!r.data.length){ wl.textContent = 'لسه مفيش آراء، كن أول واحد 🤍'; return; }
r.data.forEach(f => {
const d = document.createElement('div');
d.style.cssText = 'border-top:1px solid rgba(255,255,255,.12);padding:8px 0';
const a = document.createElement('div'); a.style.cssText = 'font-size:.75rem;opacity:.7';
let when = ''; try { when = new Date(f.created_at).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch(e) {}
a.textContent = (f.nickname || 'طالب') + ' · ' + when;
const t = document.createElement('div'); t.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin-top:2px'; t.textContent = f.body;
d.appendChild(a); d.appendChild(t);
if(f.reply){ const rp = document.createElement('div'); rp.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin:6px 0 0;padding:6px 10px;border-right:3px solid #fbbf24;background:rgba(251,191,36,.08);border-radius:6px;font-size:.9rem'; rp.textContent = '↩️ رد الأدمن: ' + f.reply; d.appendChild(rp); }
wl.appendChild(d);
});
} catch(e) {}
};
setInterval(() => { try { if(!document.hidden && !s.classList.contains('hidden')) window.__fbWallLoad(); } catch(e) {} }, 60000);
document.body.insertBefore(s, nav);
}
const _ha = hideAll;
hideAll = function(){
const r = _ha.apply(this, arguments);
try { const s = $$('fbScreen'); if(s) s.classList.add('hidden'); const n = $$('navFb'); if(n) n.classList.remove('on'); } catch(e) {}
return r;
};
window.showFb = function(){
try {
if(typeof nick === 'undefined' || !nick){ showMain(); return; }
hideAll();
$$('fbScreen').classList.remove('hidden');
$$('navFb').classList.add('on');
try { window.__fbWallLoad(); } catch(e) {}
$$('navHome').classList.remove('on');
} catch(e) {}
};
const as = $$('adminScreen');
if(as){
const c = document.createElement('div'); c.className = 'card';
const hh = document.createElement('h3'); hh.className = 'sec'; hh.textContent = '💬 آراء الطلاب';
const rf = document.createElement('button'); rf.textContent = 'تحديث';
const list = document.createElement('div'); list.id = 'fbList'; list.style.marginTop = '8px';
async function loadFb(){
try {
list.textContent = '...';
let r = await sb.from('app_feedback').select('id,nickname,body,created_at,reply').order('created_at', { ascending: false }).limit(100);
if(r && r.error) r = await sb.from('app_feedback').select('id,nickname,body,created_at').order('created_at', { ascending: false }).limit(100);
list.textContent = '';
if(!r || r.error){ list.textContent = 'ما قدرتش أجيبها'; return; }
if(!r.data.length){ list.textContent = 'مفيش آراء لسه'; return; }
r.data.forEach(f => {
const d = document.createElement('div');
d.style.cssText = 'border-top:1px solid rgba(255,255,255,.12);padding:8px 0;text-align:right';
const a = document.createElement('div'); a.style.cssText = 'font-size:.75rem;opacity:.7';
let when = ''; try { when = new Date(f.created_at).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch(e) {}
a.textContent = (f.nickname || 'بدون اسم') + ' · ' + when;
const t = document.createElement('div'); t.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin:3px 0'; t.textContent = f.body;
const x = document.createElement('button'); x.textContent = 'حذف'; x.style.cssText = 'width:auto;padding:4px 12px;font-size:.8rem;margin:0';
x.onclick = async () => { try { const q = await sb.from('app_feedback').delete().eq('id', f.id); if(!q.error) d.remove(); } catch(e) {} };
const rv = document.createElement('div'); rv.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin:4px 0;font-size:.85rem;color:#fbbf24'; rv.textContent = f.reply ? ('↩️ ' + f.reply) : '';
const rb = document.createElement('button'); rb.textContent = f.reply ? 'عدّل الرد' : 'رد'; rb.style.cssText = 'width:auto;padding:4px 12px;font-size:.8rem;margin:0 0 0 6px';
rb.onclick = async () => { try { const v0 = prompt('اكتب الرد (500 حرف بالكتير، سيبه فاضي لمسح الرد):', f.reply || ''); if(v0 === null) return; const v = v0.trim().slice(0, 500); const q = await sb.from('app_feedback').update({ reply: v || null, reply_at: v ? new Date().toISOString() : null }).eq('id', f.id); if(q.error){ alert('الرد ما اتحفظش. اتأكد إنك شغلت خطوة الـSQL الأول.'); return; } f.reply = v; rv.textContent = v ? ('↩️ ' + v) : ''; rb.textContent = v ? 'عدّل الرد' : 'رد'; } catch(e) { alert('الرد ما اتحفظش'); } };
d.appendChild(a); d.appendChild(t); d.appendChild(rv); d.appendChild(rb); d.appendChild(x); list.appendChild(d);
});
} catch(e) {}
}
rf.onclick = loadFb;
c.appendChild(hh); c.appendChild(rf); c.appendChild(list);
as.insertBefore(c, as.firstChild);
try { const _sa = showAdmin; showAdmin = function(){ const r = _sa.apply(this, arguments); loadFb(); return r; }; } catch(e) {}
}
})();
} catch(e) {}
try {
(function(){
const $$ = id => document.getElementById(id);
const endOf = c => new Date(c.starts_at).getTime() + c.duration_minutes * 60000;
let upcoming = [], todayN = 0;
async function pick(){
const r = await sb.from('camps').select('*').order('starts_at', { ascending: false }).limit(30);
if(!r || r.error || !r.data) return undefined;
const t0 = new Date(); t0.setHours(0, 0, 0, 0); const t1 = t0.getTime() + 86400000;
todayN = r.data.filter(c => { const s = new Date(c.starts_at).getTime(); return s >= t0.getTime() && s < t1; }).length;
upcoming = r.data.filter(c => endOf(c) > Date.now()).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
return upcoming[0] || null;
}
window.__pickCamp = pick;
function tm(d){ try { return d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }); } catch(e) { return ''; } }
function dayLbl(d){
const t = new Date(); t.setHours(0, 0, 0, 0);
const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t) / 86400000);
if(diff === 0) return ''; if(diff === 1) return 'بكرة '; try { return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' '; } catch(e) { return ''; }
}
function card(id){
let c = $$(id);
if(!c){ c = document.createElement('div'); c.id = id; c.className = 'card'; c.style.cssText = 'text-align:right;font-size:.9rem'; }
return c;
}
function render(){
try {
const list = upcoming;
['todayCardA', 'todayCardB'].forEach(id => {
const c = card(id);
const host = id === 'todayCardA' ? $$('campScreen') : $$('emptyScreen');
if(!host) return;
if(!c.parentNode){ if(id === 'todayCardA') host.insertBefore(c, $$('motivation')); else host.appendChild(c); }
c.textContent = '';
if(list.length < (id === 'todayCardA' ? 2 : 1)){ c.style.display = 'none'; return; }
c.style.display = '';
const h = document.createElement('div'); h.style.cssText = 'font-weight:700;color:#fbbf24;margin-bottom:6px'; h.textContent = todayN >= 1 ? ('🗓️ النهارده فيه ' + (todayN === 1 ? 'معسكر واحد' : todayN === 2 ? 'معسكرين' : todayN + (todayN <= 10 ? ' معسكرات' : ' معسكر'))) : '🗓️ جدول المعسكرات';
c.appendChild(h);
list.slice(0, 8).forEach(x => {
const s = new Date(x.starts_at), live = s <= new Date();
const d = document.createElement('div'); d.style.cssText = 'padding:4px 0;border-top:1px solid rgba(255,255,255,.1)';
d.textContent = (live ? '🟢 ' : '⏳ ') + dayLbl(s) + tm(s) + ' · ' + x.name + ' (' + x.duration_minutes + ' د)' + (live ? ' · شغال دلوقتي' : '');
c.appendChild(d);
});
});
} catch(e) {}
}
boot = async function(){
window.__tttForce = true;
let c;
for(let i = 0; i < 3; i++){ try { const x = await pick(); if(x !== undefined){ c = x; break; } } catch(e) {} await new Promise(r => setTimeout(r, 700 * (i + 1))); }
if(c === undefined){
if(camp && Date.now() < endOf(camp)){ $$('campScreen').classList.remove('hidden'); try { tick(); } catch(e) {} return; }
$$('emptyScreen').classList.remove('hidden');
setTimeout(() => { try { if(!$$('emptyScreen').classList.contains('hidden') && $$('campScreen').classList.contains('hidden')) showMain(); } catch(e) {} }, 8000);
return;
}
if(!c){ render(); $$('emptyScreen').classList.remove('hidden'); try { checkLatestAnnouncement(); } catch(e) {} return; }
camp = c;
campEnd = new Date(endOf(c));
$$('campScreen').classList.remove('hidden');
$$('campName').textContent = camp.name;
try { tick(); } catch(e) {}
try { render(); } catch(e) {}
try { const stillOpen = await closeStaleMine(); setJoined(!!stillOpen); } catch(e) {}
try { heartbeat(); } catch(e) {}
try { await refreshList(); } catch(e) {}
try { await refreshBoard(); } catch(e) {}
try { await refreshStreak(); } catch(e) {}
try { checkLatestAnnouncement(); } catch(e) {}
[4000, 10000].forEach(ms => setTimeout(() => { try { window.__tttForce = true; refreshList(); } catch(e) {} }, ms));
};
async function fixLoad(){
try {
if(!nick) return;
if(!$$('adminScreen').classList.contains('hidden') || !$$('loginScreen').classList.contains('hidden') || !$$('nameScreen').classList.contains('hidden')) return;
if($$('campScreen').classList.contains('hidden') && $$('emptyScreen').classList.contains('hidden')) return;
const c = await pick();
if(c && (!camp || String(c.id) !== String(camp.id))) showMain();
} catch(e) {}
}
[1000, 2500, 4000, 6000, 9000, 13000, 20000, 30000, 45000].forEach(ms => setTimeout(fixLoad, ms));
setInterval(() => {
try {
if(!nick || !camp) return;
if(typeof isAdmin !== 'undefined' && isAdmin) return;
if(!$$('adminScreen').classList.contains('hidden') || !$$('loginScreen').classList.contains('hidden')) return;
if(Date.now() > endOf(camp) + 3000 && !$$('campScreen').classList.contains('hidden')) showMain();
} catch(e) {}
}, 10000);
const as = $$('adminScreen');
if(as){
const c = document.createElement('div'); c.className = 'card';
const hh = document.createElement('h3'); hh.className = 'sec'; hh.textContent = '🗓️ جدولة عدة معسكرات';
const ex = document.createElement('div'); ex.style.cssText = 'font-size:.8rem;opacity:.8;margin:4px 0';
ex.textContent = 'كل سطر معسكر: الساعة (24 ساعة) ثم المدة بالدقايق ثم الاسم. مثال:\n17:30 90 الأول\n19:30 90 التاني';
ex.style.whiteSpace = 'pre-wrap';
const dt = document.createElement('input'); dt.type = 'date'; dt.id = 'multiDate'; dt.style.marginBottom = '6px';
const ta = document.createElement('textarea'); ta.id = 'multiIn'; ta.rows = 6; ta.style.cssText = 'width:100%;padding:8px;border-radius:10px;font-size:.9rem;direction:ltr;text-align:left';
const bt = document.createElement('button'); bt.textContent = 'جدولة الكل'; bt.style.marginTop = '6px';
const st = document.createElement('div'); st.style.cssText = 'font-size:.85rem;margin-top:4px;white-space:pre-wrap';
function two(n){ return (n < 10 ? '0' : '') + n; }
try { const n = new Date(); dt.value = n.getFullYear() + '-' + two(n.getMonth() + 1) + '-' + two(n.getDate()); } catch(e) {}
bt.onclick = async () => {
try {
st.textContent = '';
const ar = '٠١٢٣٤٥٦٧٨٩';
const txt = ta.value.replace(/[٠-٩]/g, d => String(ar.indexOf(d)));
const dp = (dt.value || '').split('-').map(Number);
if(dp.length !== 3 || !dp[0]){ st.textContent = 'اختار اليوم'; return; }
const rows = [], bad = [];
txt.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
const m = l.match(/^(\d{1,2})[:.](\d{2})\s+(\d{1,4})\s+(.+)$/);
if(!m){ bad.push(l); return; }
const h = +m[1], mi = +m[2], du = +m[3], nm = m[4].trim().slice(0, 80);
if(h > 23 || mi > 59 || du < 5 || du > 720){ bad.push(l); return; }
rows.push({ name: nm, duration_minutes: du, starts_at: new Date(dp[0], dp[1] - 1, dp[2], h, mi, 0, 0) });
});
if(bad.length){ st.textContent = 'سطور مش مفهومة (اكتبها: 17:30 90 الاسم):\n' + bad.join('\n'); return; }
if(!rows.length){ st.textContent = 'اكتب معسكر واحد على الأقل'; return; }
if(rows.length > 12){ st.textContent = 'أقصى 12 معسكر مرة واحدة'; return; }
rows.sort((a, b) => a.starts_at - b.starts_at);
const past = rows.filter(r => r.starts_at.getTime() + r.duration_minutes * 60000 < Date.now());
if(past.length){ st.textContent = 'فيه معسكرات وقتها فات بالفعل:\n' + past.map(r => r.name).join('\n'); return; }
let ov = '';
for(let i = 1; i < rows.length; i++) if(rows[i].starts_at < rows[i - 1].starts_at.getTime() + rows[i - 1].duration_minutes * 60000) ov = '\n⚠️ فيه معسكرات متداخلة في الوقت';
const sum = rows.map(r => tm(r.starts_at) + ' · ' + r.name + ' (' + r.duration_minutes + ' د)').join('\n');
if(!confirm('هتتجدول ' + rows.length + ' معسكر:\n' + sum + ov + '\n\nتأكيد؟')) return;
bt.disabled = true;
const r = await sb.from('camps').insert(rows.map(x => ({ name: x.name, duration_minutes: x.duration_minutes, starts_at: x.starts_at.toISOString() })));
if(r && r.error) st.textContent = 'مشكلة: ' + r.error.message;
else { st.textContent = 'اتجدولوا ✅'; ta.value = ''; try { loadAdminData(); } catch(e) {} }
} catch(e) { st.textContent = 'مشكلة، جرّب تاني'; }
bt.disabled = false;
};
c.appendChild(hh); c.appendChild(ex); c.appendChild(dt); c.appendChild(ta); c.appendChild(bt); c.appendChild(st);
as.insertBefore(c, as.firstChild);
}
})();
} catch(e) {}
try {
(function(){
const ADMIN = 'mostfayasserali@gmail.com';
const $$ = id => document.getElementById(id);
(async () => {
try {
const r = await sb.auth.getSession();
const em = r && r.data && r.data.session && r.data.session.user && r.data.session.user.email;
if(em !== ADMIN) await sb.removeAllChannels();
} catch(e) { try { await sb.removeAllChannels(); } catch(e2) {} }
})();
const jit = (a, b) => a + Math.floor(Math.random() * b);
(function annLoop(){
setTimeout(() => {
try { if(!document.hidden && nick && !(typeof isAdmin !== 'undefined' && isAdmin)) checkLatestAnnouncement(); } catch(e) {}
annLoop();
}, jit(30000, 12000));
})();
(function honorLoop(){
setTimeout(() => {
try { const h = $$('honorScreen'); if(!document.hidden && h && !h.classList.contains('hidden')) loadHonor(); } catch(e) {}
honorLoop();
}, jit(28000, 8000));
})();
setInterval(() => {
try {
if(typeof isAdmin !== 'undefined' && isAdmin && !document.hidden && !$$('adminScreen').classList.contains('hidden')) loadAdminData();
} catch(e) {}
}, 45000);
})();
} catch(e) {}
try {
(function(){
const $$ = id => document.getElementById(id);
const as = $$('adminScreen');
if(!as) return;
const cardOf = id => { const e = $$(id); return e ? e.closest('.card') : null; };
try {
const order = ['campNameIn', 'multiIn', 'boardIn', 'annIn', 'fbList', 'fFile', 'keyStatus', 'adminCamps', 'adminParts', 'adminMembers'];
const doOrder = () => {
const ref = Array.prototype.find.call(as.children, x => x.tagName === 'BUTTON');
order.forEach(id => { const c = cardOf(id); if(c && c.nextSibling !== (ref || null)) as.insertBefore(c, ref || null); });
const v = Array.prototype.find.call(as.querySelectorAll('.card'), x => (x.textContent || '').indexOf('اللي دخلوا التطبيق') !== -1 && x.querySelector('h3'));
if(v && v.nextSibling !== (ref || null)) as.insertBefore(v, ref || null);
};
doOrder();
try { const _sa2 = showAdmin; showAdmin = function(){ const r = _sa2.apply(this, arguments); setTimeout(doOrder, 1200); setTimeout(doOrder, 3500); return r; }; } catch(e) {}
['fbList', 'adminMembers', 'adminParts', 'adminCamps'].forEach((id, k) => {
const c = cardOf(id); if(!c) return;
const hd = c.querySelector('h3.sec'); if(!hd) return;
const kids = Array.prototype.filter.call(c.children, x => x !== hd);
const wrap = document.createElement('div'); kids.forEach(x => wrap.appendChild(x)); c.appendChild(wrap);
const hide = id === 'adminMembers' || id === 'adminCamps' ? true : false;
wrap.style.display = hide ? 'none' : '';
hd.style.cursor = 'pointer';
const base = hd.textContent;
hd.textContent = (hide ? '▸ ' : '▾ ') + base;
hd.onclick = () => { const o = wrap.style.display === 'none'; wrap.style.display = o ? '' : 'none'; hd.textContent = (o ? '▾ ' : '▸ ') + base; };
});
} catch(e) {}
try {
const qc = cardOf('keyStatus'); if(!qc) return;
const byClick = s => Array.prototype.find.call(qc.querySelectorAll('button'), b => (b.getAttribute('onclick') || '').indexOf(s) !== -1);
const need = ['keyStatus','keyIn','qSubject','qSubjList','iconPick','qIcon','qLesson','qLessList','qMode','qCountBox','qMixBox','qInstr','srcText','srcFile','srcInfo','genState','genList','genActions','qStatus','qStats'];
if(need.some(i => !$$(i))) return;
const b = { saveKey: byClick('saveKey'), testKey: byClick('testKey'), reset: byClick('qResetInstr'), make: byClick('makeQuestions'), ren: byClick('renameSubject'), setIc: byClick('setSubjectIcon'), dl: byClick('deleteLesson'), ds: byClick('deleteSubject'), clr: byClick('clearQuiz') };
if(Object.keys(b).some(k => !b[k])) return;
const title = qc.querySelector('h3.sec');
const resH = Array.prototype.find.call(qc.querySelectorAll('h3.sec'), x => x !== title);
const mk = (txt, open) => { const d = document.createElement('details'); if(open) d.open = true; d.style.cssText = 'margin-top:10px;border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:6px 10px'; const s = document.createElement('summary'); s.textContent = txt; s.style.cssText = 'cursor:pointer;font-weight:700;padding:6px 0'; d.appendChild(s); return d; };
const lab = txt => { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = 'margin-top:12px;font-weight:700;color:#fbbf24;text-align:right'; return d; };
const frag = document.createDocumentFragment();
const d1 = mk('🔑 مفتاح Gemini');
[$$('keyStatus'), $$('keyIn'), b.saveKey, b.testKey].forEach(x => d1.appendChild(x));
frag.appendChild(d1);
frag.appendChild(lab('1) المادة والدرس ونوع الأسئلة'));
[$$('qSubject'), $$('qSubjList'), $$('qLesson'), $$('qLessList'), $$('qMode'), $$('qCountBox'), $$('qMixBox')].forEach(x => frag.appendChild(x));
const d2 = mk('⚙️ إضافات (أيقونة المادة وتعليمات)');
[$$('iconPick'), $$('qIcon'), $$('qInstr'), b.reset].forEach(x => d2.appendChild(x));
frag.appendChild(d2);
frag.appendChild(lab('2) المادة العلمية وإنشاء الأسئلة'));
[$$('srcText'), $$('srcFile'), $$('srcInfo'), b.make, $$('genState'), $$('genList'), $$('genActions'), $$('qStatus')].forEach(x => frag.appendChild(x));
const d3 = mk('📊 نتايج الأسئلة وإدارة المواد');
if(resH) d3.appendChild(resH);
d3.appendChild($$('qStats'));
[b.ren, b.setIc, b.dl, b.ds, b.clr].forEach(x => d3.appendChild(x));
frag.appendChild(d3);
qc.appendChild(frag);
} catch(e) {}
})();
} catch(e) {}
try {
const _rs = renderSubjects;
let phSeq = 0, phCache = null, phAt = 0;
async function applyPh(force){
const my = ++phSeq;
try {
const box = document.getElementById('subjList');
if(!box) return;
let rows;
if(!force && phCache && Date.now() - phAt < 20000) rows = phCache;
else {
const q = await sb.from('quiz_subjects').select('name,icon').order('created_at', { ascending: true }).limit(100);
rows = (q && !q.error && q.data) ? q.data : [];
phCache = rows; phAt = Date.now();
}
if(my !== phSeq) return;
const adm = (typeof isAdmin !== 'undefined') && isAdmin;
box.querySelectorAll('.phSubj').forEach(e => e.remove());
const have = {};
((typeof quizAll !== 'undefined' && quizAll) || []).forEach(x => { have[x.subject || 'عام'] = 1; });
const ph = rows.filter(x => x && x.name && !have[x.name]);
const real = box.querySelectorAll('button.subj').length;
if(!real) box.textContent = '';
ph.forEach(x => {
const b = document.createElement('button'); b.className = 'subj phSubj'; b.style.opacity = '.7';
const t = document.createElement('div'); t.className = 't'; t.textContent = (x.icon || '📘') + ' ' + x.name;
const m = document.createElement('div'); m.className = 'm'; m.textContent = adm ? 'قريبًا ⏳ (دوس عشان تمسح المادة)' : 'قريبًا ⏳ الأسئلة جاية';
b.appendChild(t); b.appendChild(m);
b.onclick = async () => {
if(!adm){ m.textContent = 'الأسئلة جاية قريب إن شاء الله 🤍'; return; }
try { if(!confirm('تمسح المادة "' + x.name + '" من القايمة؟')) return; const d = await sb.from('quiz_subjects').delete().eq('name', x.name); if(d.error){ alert('ما اتمسحتش'); return; } applyPh(true); } catch(e) {}
};
box.appendChild(b);
});
if(!box.children.length){
box.textContent = '';
const d = document.createElement('div'); d.className = 'phSubj'; d.style.cssText = 'text-align:center;padding:18px 8px;line-height:2';
const e = document.createElement('div'); e.style.fontSize = '3rem'; e.textContent = '📚';
const t = document.createElement('div'); t.style.cssText = 'font-weight:800;font-size:1.2rem;color:#fbbf24'; t.textContent = 'الأسئلة جاية قريب ⏳';
const m = document.createElement('div'); m.style.cssText = 'opacity:.85'; m.textContent = 'بنجهّز لكم أسئلة المواد، وهتظهر هنا أول ما تتنشر إن شاء الله 🤍';
d.appendChild(e); d.appendChild(t); d.appendChild(m); box.appendChild(d);
}
let ab = document.getElementById('phAdd');
if(!ab){
ab = document.createElement('button'); ab.id = 'phAdd'; ab.textContent = '➕ إضافة مادة'; ab.className = 'ghost';
ab.onclick = async () => {
try {
const n = (prompt('اسم المادة:') || '').trim().slice(0, 40); if(!n) return;
const ic = (prompt('أيقونة المادة (إيموجي) أو سيبها فاضية:') || '').trim().slice(0, 4);
const q = await sb.from('quiz_subjects').insert({ name: n, icon: ic });
if(q && q.error){ alert(q.error.code === '23505' ? 'المادة دي موجودة' : 'ما اتحفظتش. اتأكد إنك شغلت خطوة الـSQL الأول.'); return; }
applyPh(true);
} catch(e) { alert('ما اتحفظتش'); }
};
box.parentNode.insertBefore(ab, box);
}
ab.style.display = adm ? '' : 'none';
} catch(e) {}
}
renderSubjects = function(){
const r = _rs.apply(this, arguments);
try { applyPh(false); } catch(e) {}
return r;
};
} catch(e) {}
;
/* gate24-icons.js — أيقونات المواد والدروس تظهر زي ما هي، ومفيش ⭐ في أي مكان
   ليه: bundle1.js بيحوّل أي إيموجي لرسم SVG من خريطة فيها 26 إيموجي بس،
   وأي إيموجي برّاها بيطلع ⭐. فكانت أيقونات المواد (🥗 📗 🔬 🏥 🤝 🩸) والدروس
   (🫁 🫀 🍽️ 💉 🎗️) بتطلع نجمة في رأس شاشة السؤال، وبعض العناصر التانية.
   اللي بيعمله: بيخلّي التحويل يحصل للإيموجي الـ26 المدعومة بس، وأي إيموجي تاني
   بيفضل زي ما هو (إيموجي عادي). وكمان بيثبّت أيقونة المادة في رأس الشاشة.
   مفيش أي طلب سيرفر ولا كتابة في الداتابيز.
   مهم: الملف لازم يتحمّل قبل bundle1.js في index.html.
   الرجوع: امسح سطر gate24 من index.html — التطبيق يرجع زي ما كان. */
(function () {
  try {
    if (window.__gate24) return;
    window.__gate24 = 1;

    /* الإيموجي اللي التطبيق عنده رسم ليها (نفس خريطة bundle1) */
    var MAPPED = '🏕⛺📚🏆📄💬💪🗓🔔📢🔥⏳⏰🟢🥇🥈🥉👁⬇⬅⚙✏✅⭐📊🎯';
    var PICTO = /\p{Extended_Pictographic}/gu;
    var HAS_PICTO = /\p{Extended_Pictographic}/u;

    /* هل النص فيه إيموجي مش من المدعومين؟ لو أيوه منسيبش المحوّل يلمسه،
       عشان مايتحوّلش لنجمة. */
    function hasUnmapped(t) {
      if (!HAS_PICTO.test(t)) return false;
      var found = t.match(PICTO);
      if (!found) return false;
      for (var i = 0; i < found.length; i++) {
        if (MAPPED.indexOf(found[i]) < 0) return true;
      }
      return false;
    }

    /* نلفّ createTreeWalker اللي bundle1 بيستخدمه في المرور على النصوص */
    var orig = document.createTreeWalker;
    if (orig) {
      document.createTreeWalker = function (root, show, filter, expand) {
        var w = orig.call(document, root, show, filter, expand);
        if (!(show & NodeFilter.SHOW_TEXT) || !w || !w.nextNode) return w;
        var nx = w.nextNode.bind(w);
        w.nextNode = function () {
          var n;
          while ((n = nx())) {
            try {
              if (!hasUnmapped(String(n.nodeValue || ''))) return n;
            } catch (e) { return n; }
          }
          return null;
        };
        return w;
      };
    }

    /* أيقونة كل مادة — نفس اللي ظاهرة على كارت المادة */
    var SUBJ = [
      ['تمريض بالغين عملي', '🩸'],
      ['مشاكل مجتمعية', '🤝'],
      ['باثولوجي', '🔬'],
      ['English', '📗'],
      ['التغذية', '🥗'],
      ['التواصل', '💬'],
      ['تكنولوجيا المعلومات', '🏥']
    ];
    function iconFor(t) {
      for (var i = 0; i < SUBJ.length; i++) {
        if (t.indexOf(SUBJ[i][0]) > -1) return SUBJ[i][1];
      }
      return '';
    }
    function fixHead(el) {
      if (!el) return;
      var t = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      var em = iconFor(t);
      if (!em) return;
      if (t.indexOf(em) === 0) return;
      el.textContent = em + ' ' + t;
    }
    function run() {
      try {
        var hs = document.querySelectorAll('#quizSubjTitle, #lessSubjTitle, #fcQuiz h3.sec');
        for (var i = 0; i < hs.length; i++) fixHead(hs[i]);
      } catch (e) {}
    }
    setInterval(run, 600);
    run();
  } catch (e) {}
})();
;
(function(){try{let u=function(e){var n=g[e]||g["⭐"],t=document.createElementNS("http://www.w3.org/2000/svg","svg");t.setAttribute("class","ic"),t.setAttribute("viewBox","0 0 24 24"),t.setAttribute("fill","none"),t.setAttribute("stroke","currentColor"),t.setAttribute("stroke-width","1.9"),t.setAttribute("stroke-linecap","round"),t.setAttribute("stroke-linejoin","round"),t.setAttribute("aria-hidden","true");var r=document.createElementNS("http://www.w3.org/2000/svg","path");return r.setAttribute("d",n),t.appendChild(r),h[e]&&(t.style.color=h[e]),t},M=function(e,n){var t=e.nodeValue;if(l.lastIndex=0,!!l.test(t)&&(l.lastIndex=0,!(n&&!/^\s*[🥇🥈🥉]/u.test(t)))){var r=document.createElement("span");r.className="icw";for(var o=0,a;(a=l.exec(t))&&!(!(n&&!/[🥇🥈🥉]/u.test(a[1]))&&(a.index>o&&r.appendChild(document.createTextNode(t.slice(o,a.index))),r.appendChild(u(a[1])),o=a.index+a[0].length,n)););o<t.length&&r.appendChild(document.createTextNode(t.slice(o))),e.parentNode.replaceChild(r,e)}},w=function(){for(var e=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n=[],t;t=e.nextNode();){var r=t.parentNode;!r||T.test(r.nodeName)||(l.lastIndex=0,l.test(t.nodeValue)&&n.push(t))}n.forEach(function(o){var a=o.parentNode;if(a){var d=a.closest?a.closest(S):null;M(o,!!d)}})},y=function(){var e=document.getElementById("honorList");if(e){var n=e.querySelectorAll(":scope>.row"),t=document.getElementById("honorPodium");if(n.length<3){e.classList.remove("hasPodium"),t&&t.remove();return}for(var r=[],o=0;o<3;o++){var a=n[o].children;r.push([(a[0].getAttribute("data-nm")||a[0].textContent||"").replace(/^\s*(\p{Extended_Pictographic}\uFE0F?|\d+\.)\s*/u,""),a[1]?a[1].textContent:""])}var d=JSON.stringify(r);t&&t.dataset.sig===d&&e.classList.contains("hasPodium")||(t||(t=document.createElement("div"),t.id="honorPodium",t.className="podium",e.parentNode.insertBefore(t,e)),t.dataset.sig=d,t.textContent="",[1,0,2].forEach(function(s){var p=document.createElement("div");p.className="pc p"+(s+1),p.appendChild(u(["🥇","🥈","🥉"][s]));var i=document.createElement("b");i.textContent=r[s][0];var c=document.createElement("small");c.textContent=r[s][1],p.appendChild(i),p.appendChild(c),t.appendChild(p)}),e.classList.add("hasPodium"))}},E=function(e){return e<60?e+" د":e%60?Math.floor(e/60)+" س "+e%60+" د":e/60+" س"},z=function(){try{var e=document.getElementById("campScreen"),n=document.getElementById("emptyScreen"),t=e&&!e.classList.contains("hidden")||n&&!n.classList.contains("hidden"),r=document.getElementById("prevCamps");if(!t){r&&(r.style.display="none");return}if(!r){r=document.createElement("div"),r.id="prevCamps",r.className="card",r.style.cssText="width:100%;max-width:480px",r.innerHTML='<h3 class="sec">معسكرات سابقة</h3><div id="prevList"></div>';var o=n||e;o.parentNode.insertBefore(r,(e&&!e.classList.contains("hidden")?e:n).nextSibling)}if(r.style.display="",typeof sb>"u"||m||Date.now()-v<6e4)return;m=!0,v=Date.now(),sb.from("camps").select("name,starts_at,duration_minutes").order("starts_at",{ascending:!1}).limit(30).then(function(a){m=!1;var d=document.getElementById("prevList");if(!(!d||!a||a.error||!a.data)){var s=Date.now(),p=a.data.filter(function(i){return new Date(i.starts_at).getTime()+(i.duration_minutes||0)*6e4<s}).slice(0,5);if(d.textContent="",!p.length){r.style.display="none";return}p.forEach(function(i){var c=document.createElement("div");c.className="pr";var k=document.createElement("span");k.textContent=i.name;var C=document.createElement("span"),_=new Date(i.starts_at),N="";try{N=_.toLocaleDateString("ar-EG",{day:"numeric",month:"short"})}catch{}C.textContent=N+" · "+E(i.duration_minutes||0),c.appendChild(k),c.appendChild(C),d.appendChild(c)})}},function(){m=!1})}catch{m=!1}},x=function(){try{w()}catch{}try{y()}catch{}try{z()}catch{}};var I=u,A=M,P=w,B=y,j=E,H=z,D=x;if(window.__tttTheme)return;window.__tttTheme=1;var L=[":root{--bg1:#1e1b4b;--bg2:#312e81;--pur:#7c3aed;--pur2:#6d28d9;--lav:#c4b5fd;--card:rgba(255,255,255,.08);--line:rgba(196,181,253,.22);--gold:#fbbf24}","body{background:radial-gradient(120% 60% at 50% 0,#4c1d95 0,#312e81 38%,#1e1b4b 75%,#14123a 100%) fixed!important;color:#f5f3ff;padding-bottom:96px!important}",".sub{color:#c4b5fd!important}","h1.brand{color:#fde68a!important;text-shadow:0 2px 16px rgba(251,191,36,.35)}",".card{background:var(--card)!important;border:1px solid var(--line);border-radius:22px!important;box-shadow:0 8px 28px rgba(10,8,40,.35)}","input,textarea{background:rgba(15,12,60,.55)!important;border:1px solid var(--line)!important;color:#f5f3ff!important;border-radius:14px!important}","button{transition:transform .12s}button:active{transform:scale(.97)}",".join{background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;color:#fff!important;border-radius:16px!important;padding:16px!important;box-shadow:0 8px 22px rgba(109,40,217,.5)}",".leave{background:linear-gradient(135deg,#f43f5e,#be123c)!important;color:#fff!important;border-radius:16px!important;padding:16px!important}",".ghost{background:rgba(255,255,255,.12)!important;color:#ede9fe!important;border-radius:14px!important}",".amber{background:linear-gradient(180deg,#fcd34d,#f59e0b)!important;color:#2e1065!important;border-radius:14px!important}","#campName{font-weight:800;font-size:1.35rem}","#countdown{font-size:3.2rem!important;color:#fde68a!important;background:rgba(15,12,60,.45);border:1px solid var(--line);border-radius:20px;padding:6px 0;margin:10px 0;font-variant-numeric:tabular-nums}","#campState{color:#c4b5fd!important}",".streak{color:#fdba74!important}","#motivation{background:linear-gradient(135deg,rgba(139,92,246,.35),rgba(56,189,248,.18))!important}","#motivation .phrase{color:#f5f3ff!important;font-weight:600}","#motivation #motEmoji{display:inline-flex;width:54px;height:54px;border-radius:50%;align-items:center;justify-content:center;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fde68a;font-size:26px;box-shadow:0 6px 18px rgba(109,40,217,.5)}","#motEmoji .ic{width:26px;height:26px;margin:0}",".tabs{background:rgba(255,255,255,.08);padding:4px;border-radius:16px}",".tabs button{background:transparent!important;color:#c4b5fd!important;border-radius:12px!important}",".tabs button.active{background:#fff!important;color:#5b21b6!important;box-shadow:0 2px 8px rgba(0,0,0,.25)}","h3.sec,.gold{color:#fde68a!important}",".plist li,.campItem{background:rgba(255,255,255,.07)!important;border:1px solid var(--line);border-radius:14px!important}",".plist li .in{color:#86efac!important}",".row{border-bottom:1px solid var(--line)!important}","#boardBox{background:rgba(255,255,255,.08)!important;border:1px solid var(--line)!important;border-radius:18px!important;color:#f5f3ff}","#boardBox>div:first-child{color:#fde68a!important}",".icw{display:contents}.ic{width:1.15em;height:1.15em;vertical-align:-.2em;margin-inline:.2em}","#bottomNav{background:rgba(30,27,75,.96)!important;border-top:1px solid var(--line)!important;border-radius:22px 22px 0 0;box-shadow:0 -8px 26px rgba(10,8,40,.5);gap:0!important;padding:8px 8px calc(8px + env(safe-area-inset-bottom))!important}","#bottomNav button{background:transparent!important;color:#a78bfa!important;display:flex!important;flex-direction:column;align-items:center;gap:3px;font-size:.68rem!important;padding:6px 2px!important;position:relative;border-radius:14px!important}","#bottomNav button .ic{width:23px;height:23px;margin:0}","#bottomNav button.on{color:#fff!important;background:rgba(124,58,237,.35)!important}",'#bottomNav button.on::before{content:"";position:absolute;top:-8px;width:26px;height:4px;border-radius:4px;background:#fbbf24}',"#honorScreen,#filesScreen,#fbScreen{width:100%;max-width:480px}","#fbScreen button{background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;color:#fff!important;border-radius:14px!important}","#honorScreen .podium{display:flex;align-items:flex-end;justify-content:center;gap:8px;margin:4px 0 12px}",".podium .pc{flex:1;text-align:center;border-radius:16px 16px 6px 6px;padding:10px 4px;background:rgba(255,255,255,.1);border:1px solid var(--line);min-width:0}",".podium .pc b{display:block;font-size:.85rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",".podium .pc small{color:#c4b5fd;font-size:.72rem}",".podium .pc .ic{width:30px;height:30px;margin:0 0 4px}",".podium .p1{padding-top:22px;background:linear-gradient(180deg,rgba(251,191,36,.28),rgba(255,255,255,.08));border-color:rgba(251,191,36,.6)}",".podium .p2{padding-top:14px}.podium .p3{padding-top:8px}",".podium .p1 .ic{color:#fbbf24}.podium .p2 .ic{color:#e5e7eb}.podium .p3 .ic{color:#f59e0b;filter:saturate(.8)}","#honorList.hasPodium>.row:nth-child(-n+3){display:none}","#prevCamps .pr{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;margin-bottom:8px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid var(--line)}","#prevCamps .pr span:last-child{color:#c4b5fd;font-size:.85rem}"].join(`
`),b=document.createElement("style");b.id="ttt-theme-css",b.textContent=L,document.head.appendChild(b);var g={"🏕":"M3 20 12 4l9 16M9 20l3-6 3 6M2 20h20","⛺":"M3 20 12 4l9 16M9 20l3-6 3 6M2 20h20","📚":"M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M9 8h6","🏆":"M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 14v4M8 21h8","📄":"M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6","💬":"M4 5h16v11H9l-5 4z","💪":"M13 2 4 14h7l-1 8 9-12h-7z","🗓":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","🔔":"M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4","📢":"M4 10v4h3l7 4V6L7 10zM17 9a4 4 0 0 1 0 6","🔥":"M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z","⏳":"M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18","⏰":"M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18","🟢":"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z","🥇":"M12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM9 3l3 6 3-6","🥈":"M12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM9 3l3 6 3-6","🥉":"M12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM9 3l3 6 3-6","👁":"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z","⬇":"M12 4v11M7 11l5 5 5-5M5 20h14","⬅":"M20 12H5M11 6l-6 6 6 6","⚙":"M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2","✏":"M4 20h4L19 9l-4-4L4 16zM13 7l4 4","✅":"M5 13l4 4L19 7","⭐":"M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z","📊":"M5 20V10M12 20V4M19 20v-7","🎯":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"},h={"🥇":"#fbbf24","🥈":"#e5e7eb","🥉":"#f59e0b"},l=/(\p{Extended_Pictographic})\uFE0F?/gu,S="#plist,#board,#honorList,#quizBoard,#subjList,#lessList,#quizQ,#quizOpts,#quizExp,#campName,.nm,#boardBox>div:not(:first-child),#annOverlay .txt,#welcomeBox,#fbWall,#fbList,#adminCamps,#adminParts,#adminMembers,#xChat",T=/^(SCRIPT|STYLE|TEXTAREA|OPTION|INPUT)$/,v=0,m=!1,f=0;x(),new MutationObserver(function(){f||(f=1,Promise.resolve().then(function(){f=0,x()}))}).observe(document.body,{childList:!0,characterData:!0,subtree:!0,attributes:!0,attributeFilter:["class"]})}catch{}})();
;
(function(){try{let p=function(e){T=e,s&&s.setAttribute("data-tab",e);var t=c("adminTabs");t&&[].forEach.call(t.children,function(n){n.classList.toggle("on",n.getAttribute("data-t")===e)}),e==="stats"&&z()},k=function(){if(!(!s||c("adminTabs"))){var e=document.createElement("div");e.id="adminTabs",S.forEach(function(a){var i=document.createElement("button");i.setAttribute("data-t",a[0]),i.textContent=a[1]+" "+a[2],i.onclick=function(){p(a[0]);try{window.scrollTo(0,0)}catch{}},e.appendChild(i)}),s.insertBefore(e,s.firstChild);var t=document.createElement("div");t.className="card",t.id="statTiles",t.setAttribute("data-grp","stats");var n=document.createElement("h3");n.className="sec",n.textContent="📊 أرقام سريعة";var r=document.createElement("div");r.className="grid",r.id="tileGrid",t.appendChild(n),t.appendChild(r),s.insertBefore(t,e.nextSibling),p(T)}},A=function(e){if(e.id==="statTiles")return"stats";for(var t in m)for(var n=0;n<m[t].length;n++)if(e.id===m[t][n]||e.querySelector("#"+m[t][n]))return t;var r=e.textContent||"";return r.indexOf("اللي دخلوا التطبيق")!==-1?"stats":null},N=function(){s&&[].forEach.call(s.children,function(e){if(!(!e.classList||!e.classList.contains("card"))){var t=A(e);t&&e.getAttribute("data-grp")!==t&&e.setAttribute("data-grp",t)}})},z=function(){try{let a=function(){var i=document.querySelectorAll("#adminParts li").length;e.textContent="";var d=[["الموجودين دلوقتي",i]].concat(t.map(function(o){return[o[0],n[o[1]]]}));d.forEach(function(o){var l=document.createElement("div");l.className="tile";var f=document.createElement("b");f.textContent=o[1]===void 0||o[1]===null?"—":o[1];var h=document.createElement("span");h.textContent=o[0],l.appendChild(f),l.appendChild(h),e.appendChild(l)})};var r=a,e=c("tileGrid");if(!e||typeof sb>"u"||Date.now()-L<2e4)return;L=Date.now();var t=[["الأعضاء","members"],["الإجابات","quiz_answers"],["المعسكرات","camps"],["الآراء","app_feedback"],["الملازم","lecture_files"]],n={};a(),t.forEach(function(i){try{var d=sb.from(i[1]).select("*",{count:"exact",head:!0});Promise.resolve(d).then(function(o){o&&typeof o.count=="number"&&(n[i[1]]=o.count,a())},function(){})}catch{}})}catch{}},C=function(){var e=c("fbList");if(e){var t=c("fbFilter");t||(t=document.createElement("div"),t.id="fbFilter",[["all","الكل"],["no","بدون رد"],["yes","مردود عليه"]].forEach(function(n){var r=document.createElement("button");r.setAttribute("data-f",n[0]),r.textContent=n[1],r.onclick=function(){u=n[0],C()},t.appendChild(r)}),e.parentNode.insertBefore(t,e)),[].forEach.call(t.children,function(n){var r=n.getAttribute("data-f")===u;n.classList.contains("on")!==r&&n.classList.toggle("on",r)}),[].forEach.call(e.children,function(n){if(n.tagName==="DIV"){var r=n.children[2],a=!!(r&&(r.textContent||"").trim()),i=u==="all"||(u==="yes"?a:!a),d=i?"":"none";n.style.display!==d&&(n.style.display=d)}})}},w=function(e){var t=e.firstElementChild,n=t&&t.textContent||"",r=n.split(" · ")[0].trim(),a=r?Array.from(r)[0]:"•";e.getAttribute("data-i")!==a&&e.setAttribute("data-i",a)},b=function(e,t,n){if(e){for(var r=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),a,i=[];a=r.nextNode();)t.test(a.nodeValue)&&i.push(a);i.forEach(function(d){var o=d.nodeValue.replace(t,n);o!==d.nodeValue&&(d.nodeValue=o)})}},F=function(){var e=c("fbWall");if(e){var t=0;[].forEach.call(e.children,function(l){if(l.tagName==="DIV"){t++,w(l);var f=l.children[2];if(f&&!f.classList.contains("cmr")&&f.classList.add("cmr"),f)for(var h=document.createTreeWalker(f,NodeFilter.SHOW_TEXT),v;v=h.nextNode();)/رد الأدمن:/.test(v.nodeValue)&&(v.nodeValue=v.nodeValue.replace(/^\s*(\u21A9\uFE0F?)?\s*رد الأدمن:\s*/,""))}});var n=e.parentNode,r=n&&n.querySelector("h3");b(r,/(آراء الطلاب|التعليقات)( \(\d+\))?/,"التعليقات"+(t?" ("+t+")":""))}var a=c("fbScreen");if(a){b(a.querySelector("h2"),/رأيك يهمنا/,"اكتب تعليقك");var i=c("fbIn");i&&(i.rows!==3&&(i.rows=3),i.placeholder||(i.placeholder="اكتب تعليقك هنا..."));var d=c("fbSend");d&&d.textContent.trim()==="إرسال"&&(d.textContent="انشر التعليق")}b(c("navFb"),/رأيك/,"التعليقات");var o=c("fbList");o&&[].forEach.call(o.children,function(l){l.tagName==="DIV"&&w(l)})},I=function(){var e=c("adminCamps");e&&[].forEach.call(e.querySelectorAll(".campItem"),function(t){var n=t.querySelector(".nm");if(n){var r=n.textContent.indexOf("⚫")>-1;if(r&&!t.classList.contains("ended")){t.classList.add("ended"),[].forEach.call(t.querySelectorAll(".ops button.ghost"),function(d){d.style.display="none"});var a=t.querySelector(".ops button.leave");if(a&&a.textContent.indexOf("مسح")>-1&&a.textContent!=="امسح"&&(a.textContent="امسح"),!t.querySelector(".endTag")){var i=document.createElement("div");i.className="endTag",i.textContent="المعسكر خلص، مينفعش يتعدّل",n.parentNode.insertBefore(i,t.querySelector(".ops"))}}}})},q=function(){var e=c("adminMembers");if(e){[].forEach.call(e.querySelectorAll(".row button"),function(o){var l=o.textContent.trim();l==="فك الربط"?(o.textContent="📱 إلغاء ربط الجهاز",o.title="لو العضو غيّر موبايله",o.classList.add("mUnbind")):l==="حذف"&&(o.textContent="🗑 مسح العضو",o.title="بيشيله نهائيًا",o.classList.add("mDel"))});var t=e.parentNode;if(t&&!c("memHelp")){var n=document.createElement("div");n.id="memHelp",n.innerHTML="<div>📱 <b>إلغاء ربط الجهاز</b>: استخدمه لو العضو غيّر موبايله وعايز يدخل بنفس اسمه.</div><div>🗑 <b>مسح العضو</b>: بيشيله نهائيًا من الترتيب والمعسكر (مفيش رجوع).</div>";var r=document.createElement("input");r.id="memSearch",r.placeholder="دوّر على اسم عضو...",r.oninput=function(){var o=r.value.trim().toLowerCase();[].forEach.call(e.querySelectorAll(".row"),function(l){var f=l.firstElementChild?l.firstElementChild.textContent.toLowerCase():"";l.style.display=!o||f.indexOf(o)>-1?"":"none"})},t.insertBefore(n,e),t.insertBefore(r,e)}var a=e.querySelectorAll(".row"),i=c("memCount");t&&!i&&(i=document.createElement("div"),i.id="memCount",t.insertBefore(i,e));var d="عدد الأعضاء: "+a.length;i&&i.textContent!==d&&(i.textContent=d)}},D=function(){var e=c("board");e&&[].forEach.call(e.children,function(t,n){if(!(n!==3&&n!==4)){var r=t.firstElementChild;if(r){var a=r.textContent.match(/^\s*[45]\.\s*(.*)$/);a&&(r.textContent=(n===3?"🏅 ":"🎖️ ")+a[1],r.classList.add("gold"))}}})},E=function(){try{k()}catch{}try{N()}catch{}try{F()}catch{}try{C()}catch{}try{I()}catch{}try{q()}catch{}try{D()}catch{}};var M=p,V=k,W=A,_=N,B=z,H=C,O=w,P=b,j=F,U=I,X=q,J=D,K=E;if(window.__tttAdmin)return;window.__tttAdmin=1;var c=function(e){return document.getElementById(e)},S=[["camps","🏕","المعسكرات"],["stats","📊","الإحصائيات"],["quiz","📚","الأسئلة"],["files","📄","الملازم"],["notes","🔔","الإشعارات"],["fb","💬","الآراء"]],m={camps:["campNameIn","multiIn","adminCamps","adminParts"],stats:["visStats","adminMembers","statTiles"],quiz:["keyStatus","keyIn","qSubject"],files:["fFile","fTitle"],notes:["boardIn","annIn"],fb:["fbList"]},x=[];S.forEach(function(e){x.push('#adminScreen[data-tab="'+e[0]+'"]>.card[data-grp]:not([data-grp="'+e[0]+'"]){display:none!important}')}),x.push("#adminTabs{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 6px;margin:0 0 6px;position:sticky;top:0;z-index:30;background:#241b5e}","#adminTabs button{flex:1 1 30%;justify-content:center;width:auto;margin:0;padding:9px 14px;font-size:.85rem;border-radius:14px;background:rgba(255,255,255,.1);color:#c4b5fd;display:flex;align-items:center;gap:6px;white-space:nowrap}","#adminTabs button.on{background:#fff;color:#5b21b6}","#statTiles .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}","#statTiles .tile{border-radius:16px;padding:14px 8px;text-align:center;background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.22)}","#statTiles .tile b{display:block;font-size:1.7rem;color:#fde68a;font-variant-numeric:tabular-nums}","#statTiles .tile span{font-size:.8rem;color:#c4b5fd}","#adminMembers .row{flex-wrap:wrap;gap:6px;padding:10px 12px;margin-bottom:8px;border:1px solid rgba(196,181,253,.22);border-radius:14px;background:rgba(255,255,255,.06)}","#adminMembers .row>span:first-child{font-weight:800;flex:1 1 55%}","#adminMembers .row>span:nth-child(2){font-size:.8rem;color:#c4b5fd}","#adminMembers .row button{flex:1 1 44%;margin:0!important;width:auto;padding:8px 6px;font-size:.78rem;border-radius:10px}","#adminMembers .row button.mUnbind{background:rgba(124,58,237,.4);color:#fff}","#memHelp{font-size:.76rem;color:#c4b5fd;line-height:1.6;margin:4px 0 8px}#memHelp b{color:#fde68a}","#memSearch{width:100%;padding:9px 12px;border-radius:12px;border:1px solid rgba(196,181,253,.3);background:#1e1b4b;color:#fff;margin-bottom:8px;text-align:right;font-size:.9rem}","#memCount{font-size:.85rem;color:#fde68a;margin-bottom:6px}","body:has(#adminScreen:not(.hidden)){height:100dvh!important;min-height:0!important;overflow:hidden!important}","body:has(#adminScreen:not(.hidden))>*{flex-shrink:0}","#adminScreen:not(.hidden){flex:1 1 0!important;min-height:0;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;padding-bottom:84px}","#adminScreen:not(.hidden)>*{flex:none}","#adminMembers,#adminCamps,#adminParts,#fbList{max-height:46dvh;overflow-y:auto;overscroll-behavior:contain}","#adminCamps .campItem.ended .nm{opacity:.75}","#adminCamps .endTag{font-size:.78rem;color:#c4b5fd;margin:2px 0 6px}","#fbFilter{display:flex;gap:6px;margin:8px 0}","#fbFilter button{margin:0;padding:7px 12px;font-size:.8rem;width:auto;border-radius:12px;background:rgba(255,255,255,.1);color:#c4b5fd}","#fbFilter button.on{background:#fff;color:#5b21b6}","#fbList>div,#fbWall>div{position:relative;margin-top:10px;padding:12px 56px 12px 12px!important;border:1px solid rgba(196,181,253,.22)!important;border-radius:16px;background:rgba(255,255,255,.06)}","#fbList>div::before,#fbWall>div::before{content:attr(data-i);position:absolute;right:12px;top:12px;width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800}","#fbWall>div>div:first-child,#fbList>div>div:first-child{font-weight:700;opacity:.85!important;color:#ddd6fe}","#fbWall .cmr{border-right:3px solid #fbbf24!important;background:rgba(251,191,36,.1)!important;border-radius:10px!important}",'#fbWall .cmr::before{content:"رد الإدارة";display:block;font-weight:800;color:#fde68a;font-size:.72rem;margin-bottom:2px}');var g=document.createElement("style");g.id="ttt-admin-css",g.textContent=x.join(`
`),document.head.appendChild(g);var s=c("adminScreen"),T="camps",u="all",L=0,y=0;E(),new MutationObserver(function(){y||(y=1,Promise.resolve().then(function(){y=0,E()}))}).observe(document.body,{childList:!0,characterData:!0,subtree:!0})}catch{}})();
;
(function(){try{let r=function(){var t=document.getElementById("boardBox");if(!t||t.__fit)return;t.__fit=1,t.addEventListener("click",function(){t.classList.toggle("open")});var n=t.lastChild,i=t.firstChild;function e(){var a=n.children.length,o=i.querySelector("b");a>1?(o||(o=document.createElement("b"),i.appendChild(o)),o.textContent=a):o&&o.remove()}e(),new MutationObserver(e).observe(n,{childList:!0})},d=function(){var t=document.getElementById("campScreen"),n=document.getElementById("prevCamps"),i=document.getElementById("paneCamp"),e=document.getElementById("emptyScreen");if(!(!n||!t||!i)){var a=!t.classList.contains("hidden");a&&n.parentNode!==i?(n.style.maxWidth="none",n.style.background="none",n.style.padding="8px 0 0",i.appendChild(n)):!a&&n.parentNode===i&&e&&(e.parentNode.insertBefore(n,e.nextSibling),n.style.maxWidth="480px")}};var c=r,h=d,m=["@media (max-width:600px){","body{padding:8px 12px 84px!important}","#logoImg{width:54px!important;height:54px!important;margin:0!important}","h1.brand{font-size:1.7rem!important;margin:0!important;line-height:1.3!important}","body>div>.sub,body>.sub{display:none!important}","#boardBox{margin:4px auto 6px!important;padding:6px 10px!important;border-radius:12px!important;font-size:.8rem!important;line-height:1.5!important;cursor:pointer;position:relative}","#boardBox>div:first-child{margin:0 0 2px!important;font-size:.78rem}","#boardBox>div:first-child b{background:#fbbf24;color:#1e1b4b;border-radius:9px;padding:0 7px;margin-right:6px;font-size:.72rem}",'#boardBox>div:first-child::after{content:"▾";float:left;color:#fbbf24}','#boardBox.open>div:first-child::after{content:"▴"}',"#boardBox>div:last-child{max-height:none!important;overflow:hidden!important}","#boardBox:not(.open)>div:last-child>div{white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;background:none!important;padding:0!important;margin:0!important}","#boardBox:not(.open)>div:last-child>div:not(:first-child){display:none}","#boardBox.open>div:last-child{max-height:38vh!important;overflow:auto!important}","#campScreen{display:flex;flex-direction:column}","#campScreen>.card:first-child{order:1;padding:10px 14px!important;margin-bottom:8px!important}","#todayCardA{order:2;padding:8px 12px!important;margin-bottom:8px!important;font-size:.76rem}","#todayCardA>div:first-child{margin-bottom:2px!important;font-size:.85rem}","#todayCardA>div{padding-top:3px!important;padding-bottom:3px!important}","#motivation{display:flex!important;align-items:center;justify-content:center;gap:10px;padding:6px 12px!important;margin-bottom:8px!important}","#motivation .emoji,#motivation .ic,#motivation>div:first-child{transform:scale(.6);margin:-8px -4px!important}","#motivation .phrase{margin:0!important;font-size:.85rem!important}","#motivation,#campScreen>.tabs,#paneCamp,#paneTop{order:5}","#campScreen>.card:first-child h2{font-size:1rem!important;margin:0!important}","#countdown{font-size:2.3rem!important;line-height:1.15!important}","#campState{margin:0 0 4px!important;font-size:.8rem}","#campScreen .join,#campScreen .leave{padding:9px!important;margin-top:4px!important;font-size:1rem!important}","#myStreak{margin-top:4px!important;font-size:.76rem!important}","body:has(#honorScreen:not(.hidden)),body:has(#fbScreen:not(.hidden)){height:100dvh!important;min-height:0!important;overflow:hidden!important}","body:has(#honorScreen:not(.hidden))>*,body:has(#fbScreen:not(.hidden))>*{flex-shrink:0}","#honorScreen:not(.hidden),#fbScreen:not(.hidden){flex:1 1 0!important;min-height:0;display:flex!important;flex-direction:column;padding-bottom:0!important}","#honorScreen:not(.hidden)>.card,#fbScreen:not(.hidden)>.card{margin-bottom:8px!important;padding:10px 14px!important;flex:none}","#honorScreen:not(.hidden)>.card:first-child>div:first-child{font-size:1.6rem!important}","#honorScreen:not(.hidden)>.card:first-child h2{margin:2px 0!important;font-size:1.1rem}","#honorScreen:not(.hidden)>.card:first-child>div:last-child{font-size:.75rem!important;line-height:1.5!important}","#honorScreen:not(.hidden)>.card:last-child,#fbScreen:not(.hidden)>.card:last-child{flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden;margin-bottom:0!important}","#honorScreen .podium{flex:none}","#honorList,#fbWall,#fbScreen>.card:last-child>div:last-child{flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}","#fbScreen:not(.hidden)>.card:first-child p,#fbScreen:not(.hidden)>.card:first-child>div:nth-child(2){display:none}","body:has(#campScreen:not(.hidden)),body:has(#quizScreen:not(.hidden)){height:100dvh!important;min-height:0!important;overflow:hidden!important}","body:has(#campScreen:not(.hidden))>*,body:has(#quizScreen:not(.hidden))>*{flex-shrink:0}","#campScreen:not(.hidden),#quizScreen:not(.hidden){flex:1 1 0!important;min-height:0;display:flex!important;flex-direction:column;padding-bottom:0!important}","#campScreen:not(.hidden)>*{flex:none}","#campScreen:not(.hidden)>#paneCamp,#campScreen:not(.hidden)>#paneTop{flex:1 1 0;min-height:0;overflow-y:auto;margin-bottom:0!important;overscroll-behavior:contain;padding:10px 14px!important}","#campScreen #paneCamp>h3,#campScreen #paneTop>h3{margin-bottom:6px!important;font-size:.95rem}","#campScreen>.tabs{margin-bottom:8px!important}","#campScreen>.tabs button{padding:9px!important;font-size:.95rem!important;margin-top:0!important}","#quizScreen:not(.hidden)>div:not(.hidden){flex:1 1 0;min-height:0;display:flex;flex-direction:column}","#quizScreen .card{padding:10px 14px!important;margin-bottom:8px!important}","#quizSubjects:not(.hidden)>.card{flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden}","#quizSubjects>.card:last-child{margin-bottom:0!important;flex:1 1 0}","#quizSubjects>.card:first-child{flex:2 1 0}","}","@media (max-width:600px) and (max-height:860px){#motivation{display:none!important}}","@media (max-width:600px) and (max-height:760px){#logoImg{width:40px!important;height:40px!important}h1.brand{font-size:1.3rem!important}#campScreen>.card:first-child{padding:8px 12px!important}#countdown{font-size:2rem!important}}","@media (max-width:600px){","#subjList,#quizBoard,#lessList{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain}","#quizLessons:not(.hidden)>.card,#quizPlay:not(.hidden)>.card{flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden}","#quizPlay:not(.hidden)>.card{overflow-y:auto;display:block}","#quizLessons>button,#quizPlay>button{flex:none;margin-top:0!important}","#quizScreen .subj{padding:10px 14px!important;margin-top:6px!important}","}"].join(`
`),p=document.createElement("style");p.textContent=m,document.head.appendChild(p);try{d(),new MutationObserver(function(){try{d()}catch{}}).observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class"]})}catch{}r(),setTimeout(r,800),setTimeout(r,2500)}catch{}})();
;
(function(){try{let d=function(){var e=document.createElementNS(m,"svg");e.setAttribute("viewBox","0 0 24 24"),e.setAttribute("fill","none"),e.setAttribute("stroke","currentColor"),e.setAttribute("stroke-width","1.8"),e.setAttribute("stroke-linecap","round"),e.setAttribute("stroke-linejoin","round");var n=document.createElementNS(m,"path");return n.setAttribute("d","M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 21h15M9 7h6M9 11h6"),e.appendChild(n),e},h=function(e){e=String(e||"").replace(/^[^\p{L}\p{N}]+/u,"").trim();var n=e.match(/^(.+?)\s*[-\u2013\u2014:|]\s*(.+)$/);return n?[n[1].trim(),n[2].trim()]:[e,e]},b=function(){var e=document.getElementById("filesScreen"),n=document.getElementById("filesList");if(!(!e||!n)){var g=[].filter.call(n.children,function(t){return t.classList&&t.classList.contains("row")&&t.firstChild}),s=n.parentNode,i=document.getElementById("filesTiles");if(!g.length){e.classList.remove("tiled"),i&&i.remove();return}var l={},c=[];g.forEach(function(t){var r=h(t.firstChild.textContent);l[r[0]]||(l[r[0]]=[],c.push(r[0])),l[r[0]].push([t,r[1]])});var v=JSON.stringify(c.map(function(t){return[t,l[t].length]}));if(!(i&&p===v)){p=v,i||(i=document.createElement("div"),i.id="filesTiles",s.insertBefore(i,n)),i.textContent="";var o=document.getElementById("filesBack");if(!o){o=document.createElement("button"),o.id="filesBack",o.textContent="‹ رجوع للمواد",o.onclick=function(){e.classList.remove("insubj")},s.insertBefore(o,i);var x=document.createElement("div");x.id="filesSubj",s.insertBefore(x,i);var S=document.createElement("div");S.id="filesSub",s.insertBefore(S,i)}c.forEach(function(t){var r=document.createElement("button");r.className="tl",r.appendChild(d());var w=document.createElement("span");w.textContent=t,r.appendChild(w),r.onclick=function(){var y=document.getElementById("filesSub");y.textContent="",document.getElementById("filesSubj").textContent=t,l[t].forEach(function(C){var f=C[0].cloneNode(!0);f.firstChild&&(f.firstChild.textContent=C[1]),y.appendChild(f)}),e.classList.add("insubj")},i.appendChild(r)}),e.classList.add("tiled")}}},a=function(){try{b()}catch{}};var k=d,B=h,j=b,L=a,E=["#filesTiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}","#filesTiles .tl{aspect-ratio:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:8px;border-radius:18px;background:linear-gradient(160deg,rgba(124,58,237,.45),rgba(49,46,129,.75));border:1px solid rgba(167,139,250,.4);color:#f5f3ff;font-weight:700;font-size:.82rem;line-height:1.35;text-align:center;cursor:pointer;margin:0;width:auto;overflow:hidden;word-break:break-word}","#filesTiles .tl svg{width:34px;height:34px;flex:none;color:#fbbf24}","#filesTiles .tl span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}","#filesBack{display:flex;align-items:center;gap:6px;width:auto;margin:0 0 8px;padding:8px 14px;font-size:.9rem;background:rgba(124,58,237,.35);color:#fff;border-radius:12px;border:none}","#filesSubj{font-weight:800;color:#fbbf24;margin:0 0 6px}","#filesScreen.tiled #filesList{display:none!important}","#filesScreen.tiled.insubj #filesTiles{display:none}","#filesScreen:not(.insubj) #filesBack,#filesScreen:not(.insubj) #filesSubj,#filesScreen:not(.insubj) #filesSub{display:none}","@media (max-width:600px){","body:has(#filesScreen:not(.hidden)){height:100dvh!important;min-height:0!important;overflow:hidden!important}","body:has(#filesScreen:not(.hidden))>*{flex-shrink:0}","#filesScreen:not(.hidden){flex:1 1 0!important;min-height:0;display:flex!important;flex-direction:column;padding-bottom:0!important}","#filesScreen:not(.hidden)>.card{margin-bottom:8px!important;padding:10px 14px!important;flex:none}","#filesScreen:not(.hidden)>.card:first-child>div:first-child{font-size:1.6rem!important}","#filesScreen:not(.hidden)>.card:first-child h2{margin:2px 0!important;font-size:1.1rem}","#filesScreen:not(.hidden)>.card:first-child>div:last-child{font-size:.75rem!important}","#filesScreen:not(.hidden)>.card:last-child{flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden;margin-bottom:0!important}","#filesScreen #filesTiles,#filesScreen #filesSub,#filesScreen #filesList{overflow-y:auto;min-height:0;overscroll-behavior:contain}","#filesScreen #filesTiles,#filesScreen #filesSub{flex:1 1 0;align-content:start}","}"].join(`
`),u=document.createElement("style");u.textContent=E,document.head.appendChild(u);var m="http://www.w3.org/2000/svg",p="";new MutationObserver(function(){a()}).observe(document.body,{childList:!0,subtree:!0}),a()}catch{}})();
;
(function(){try{let m=function(i){return String(i||"").replace(/\s*[-\u2013\u2014:|]\s*/g," ").trim()},y=function(i){if(f){i();return}if(h)return;h=!0;var a={},u=[];function r(e){e=m(e),e&&!a[e]&&(a[e]=1,u.push(e))}Promise.resolve().then(function(){return sb.from("quiz_subjects").select("name")}).then(function(e){(e&&e.data||[]).forEach(function(t){r(t.name)})}).catch(function(){}).then(function(){return sb.from("lecture_files").select("title").limit(300)}).then(function(e){(e&&e.data||[]).forEach(function(t){var p=String(t.title||"").match(/^(.+?)\s*[-\u2013\u2014:|]\s*.+$/);p&&r(p[1])})}).catch(function(){}).then(function(){f=u,h=!1,i()})},n=function(i,a,u){var r=document.createElement(i);return a&&(r.id=a),u&&(r.textContent=u),r},v=function(){var i=document.getElementById("filesAdmin");if(!(!i||document.getElementById("upSteps"))){var a=document.getElementById("fTitle"),u=document.getElementById("fFile"),r=document.getElementById("fUp");!a||!u||!r||y(function(){if(!document.getElementById("upSteps")){var e=n("div","upSteps");e.appendChild(n("label",0,"1) اختار المادة"));var t=n("select","upSubj"),p=n("option",0,"-- اختار --");p.value="",t.appendChild(p),f.forEach(function(o){var d=n("option",0,o);d.value=o,t.appendChild(d)});var b=n("option",0,"+ مادة جديدة");b.value="__new",t.appendChild(b),e.appendChild(t);var l=n("input","upNew");l.placeholder="اكتب اسم المادة الجديدة",l.maxLength=30,l.style.display="none",e.appendChild(l),t.onchange=function(){l.style.display=t.value==="__new"?"":"none"},e.appendChild(n("label",0,"2) اسم الملزمة"));var c=n("input","upName");c.placeholder="مثال: محاضرة 3",c.maxLength=50,e.appendChild(c),e.appendChild(n("label",0,"3) اختار الملف")),a.parentNode.insertBefore(e,a),e.appendChild(u),u.style.marginTop="0",e.appendChild(n("label",0,"4) ارفع")),e.appendChild(r);var C=i.querySelector("h3");C&&(C.textContent="📄 رفع ملزمة (PDF)"),r.addEventListener("click",function(){var o=t.value==="__new"?m(l.value):t.value,d=c.value.trim();a.value=o&&d?o+" - "+d:"";var w=document.getElementById("fMsg");(!o||!d)&&setTimeout(function(){w&&(w.textContent=o?"اكتب اسم الملزمة":"اختار المادة الأول")},0)},!0);var s=document.getElementById("fMsg");s&&new MutationObserver(function(){/\u062a\u0645/.test(s.textContent)&&s.textContent.indexOf("✅")>-1&&(c.value="",t.value="",l.value="",l.style.display="none",f=null)}).observe(s,{childList:!0,characterData:!0,subtree:!0})}})}};var E=m,_=y,B=n,S=v;if(window.__tttUp)return;window.__tttUp=1;var x="#upSteps label{display:block;font-weight:800;color:#fde68a;font-size:.85rem;margin:12px 0 4px}#upSubj,#upNew,#upName{width:100%;padding:12px;border-radius:12px;border:1px solid rgba(196,181,253,.4);background:#1e1b4b;color:#fff;font-size:1rem;text-align:right}#upNew{margin-top:6px}#filesAdmin #fTitle{display:none!important}",g=document.createElement("style");g.textContent=x,document.head.appendChild(g);var f=null,h=!1;new MutationObserver(function(){try{v()}catch{}}).observe(document.body,{childList:!0,subtree:!0}),v()}catch{}})();
;
(function(){try{let v=function(t){return String(t||"").replace(/[٠-٩]/g,function(e){return I.indexOf(e)}).replace(/٫|,|،/g,".")},m=function(t){var e=v(t).trim(),n=e.match(/^(\d+(?:\.\d+)?)\s*(\D*)$/);if(!n)return null;var i=parseFloat(n[1]),r=n[2]||"";if(!(i>0))return null;var a;return/د|m/i.test(r)?a=i:/س|h/i.test(r)?a=i*60:a=i<=24?i*60:i,a=Math.round(a),a},l=function(t){t=+t;var e=Math.floor(t/60),n=t%60;function i(r){return r===1?"ساعة":r===2?"ساعتين":r>=3&&r<=10?r+" ساعات":r+" ساعة"}return n===0?i(e):n===30?e===0?"نص ساعة":i(e)+" ونص":e?i(e)+" و"+n+" د":n+" دقيقة"},w=function(t){var e=String(t).trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(ص|م|a\.?m\.?|p\.?m\.?)\s+(.+)$/i);if(!e)return t;var n=+e[1],i=e[2]?+e[2]:0,r=/^(م|p)/i.test(e[3]);return n<1||n>12||i>59?t:(n===12?n=r?12:0:r&&(n+=12),(n<10?"0":"")+n+":"+(i<10?"0":"")+i+" "+e[4])},C=function(){var t=document.getElementById("multiIn");if(!(!t||t.__h)){var e=t.parentNode&&[].filter.call(t.parentNode.querySelectorAll("button"),function(i){return i.textContent.indexOf("جدولة الكل")>-1})[0];if(e){t.__h=1;var n=t.parentNode.querySelector("div");n&&(n.textContent.indexOf("بالدقايق")>-1||n.textContent.indexOf("بالساعات")>-1)&&n.textContent.indexOf("ص أو م")<0&&(n.textContent=`كل سطر معسكر: الساعة ثم ص أو م، ثم المدة بالساعات، ثم الاسم. مثال:
5:30 م 1.5 الأول
7:30 م 2 التاني
1:00 ص 2 التالت
(ممكن 17:30 بنظام 24 ساعة، وممكن 90د لو بالدقايق)`),e.addEventListener("click",function(){var i=t.value;t.value=v(i).split(`
`).map(function(r){r=w(r);var a=r.trim().match(/^(\d{1,2}[:.]\d{2})\s+(\d+(?:\.\d+)?\s*[^\s\d]{0,3})\s+(.+)$/);if(!a)return r;var o=m(a[2]);return o?a[1]+" "+o+" "+a[3]:r}).join(`
`),setTimeout(function(){t.value&&(t.value=i)},0)},!0)}}},b=function(){[].forEach.call(document.querySelectorAll("#adminCamps .campItem .meta"),function(t){var e=t.textContent,n=e.replace(/^(\d+) دقيقة/,function(i,r){return l(r)});n!==e&&(t.textContent=n)}),[].forEach.call(document.querySelectorAll("#todayCardA>div,#todayCardB>div"),function(t){if(!t.children.length){var e=t.textContent,n=e.replace(/\((\d+) د\)/,function(i,r){return"("+l(r)+")"});n!==e&&(t.textContent=n)}})},E=function(){var t=document.getElementById("campStartIn");if(!t||t.__p)return;t.__p=1;var e=document.createElement("div");e.id="startPick",e.style.cssText="display:flex;gap:6px;margin-top:4px;direction:rtl";function n(d,c){var f=document.createElement("select");return f.id=d,f.style.cssText="flex:1;padding:12px 6px;border-radius:12px;border:1px solid rgba(196,181,253,.4);background:#1e1b4b;color:#fff;font-size:1rem",c.forEach(function(_){var x=document.createElement("option");x.value=_[0],x.textContent=_[1],f.appendChild(x)}),f}for(var i=[["","الساعة"]],r=1;r<=12;r++)i.push([String(r),String(r)]);var a=[["00","00"],["05","05"],["10","10"],["15","15"],["20","20"],["25","25"],["30","30"],["35","35"],["40","40"],["45","45"],["50","50"],["55","55"]],o=n("spH",i),p=n("spM",a),s=n("spP",[["ص","ص"],["م","م"]]);function O(){var d="";if(o.value){var c=+o.value,f=s.value==="م";c===12?c=f?12:0:f&&(c+=12),d=(c<10?"0":"")+c+":"+p.value}t.value=d,t.dispatchEvent(new Event("input",{bubbles:!0}))}[o,p,s].forEach(function(d){d.onchange=O}),e.appendChild(o),e.appendChild(p),e.appendChild(s),t.parentNode.insertBefore(e,t),t.style.display="none";var S=document.getElementById("saveCampBtn");S&&S.addEventListener("click",function(){setTimeout(function(){t.value||(o.value="",p.value="00",s.value="ص")},1500)})},y=function(){try{C()}catch{}try{E()}catch{}try{b()}catch{}};var D=v,L=m,M=l,H=w,N=C,P=b,$=E,j=y;if(window.__tttHrs)return;window.__tttHrs=1;var I="٠١٢٣٤٥٦٧٨٩",u=document.getElementById("campDurIn");u&&(u.type="text",u.setAttribute("inputmode","decimal"),u.removeAttribute("min"),u.removeAttribute("max"),u.placeholder="المدة بالساعات (مثال: 3 أو 1.5)");var g=document.getElementById("saveCampBtn");if(g&&u&&g.addEventListener("click",function(){var t=u.value;if(t){var e=m(t);u.value=e&&e>=5&&e<=1440?String(e):"",setTimeout(function(){u.value&&(u.value=t)},0)}},!0),typeof window.editCamp=="function"){var B=window.editCamp;window.editCamp=function(t,e,n){var i=B.apply(this,arguments);try{var r=document.getElementById("campDurIn");r&&n&&(r.value=String(Math.round(n/60*100)/100))}catch{}return i}}var T=window.confirm;window.confirm=function(t){try{t=String(t).replace(/\((\d+) د\)/g,function(e,n){return"("+l(n)+")"})}catch{}return T.call(window,t)};try{var A=Date.prototype.toLocaleTimeString;Date.prototype.toLocaleTimeString=function(t,e){try{(!e||e.hour12===void 0)&&(e=Object.assign({},e||{},{hour12:!0}))}catch{}return A.call(this,t,e)}}catch{}var h=0;new MutationObserver(function(){h||(h=1,Promise.resolve().then(function(){h=0,y()}))}).observe(document.body,{childList:!0,subtree:!0,characterData:!0}),y(),window.__tttHrsTest={toMin:m,fmt:l}}catch{}})();
;
(function(){try{let x=function(t){document.documentElement.classList.toggle("xl",!!t),w("ttt_light",t?"1":"0");var o=document.querySelector("meta[name=theme-color]");o&&(o.content=t?"#ede9fe":"#1e1b4b")},u=function(t){return'<svg viewBox="0 0 24 24">'+_[t]+"</svg>"},b=function(t,o){var e=document.createElement("button");return e.type="button",e.id=t,e.setAttribute("aria-label",o),s.appendChild(e),e},f=function(){y.innerHTML=u(document.documentElement.classList.contains("xl")?"moon":"sun"),k.innerHTML=u(l?"mute":"bell"),M.innerHTML=u("share")},m=function(t){var o=document.getElementById("xToast");o&&o.remove();var e=document.createElement("div");e.id="xToast",e.textContent=t,document.body.appendChild(e),setTimeout(function(){e.remove()},2200)},d=function(){try{if(!i){var t=window.AudioContext||window.webkitAudioContext;t&&(i=new t)}i&&i.state==="suspended"&&i.resume()}catch{}return i},p=function(t){if(!l){var o=d();if(o)try{var e=o.currentTime;t.forEach(function(a,n){var r=o.createOscillator(),c=o.createGain();r.type="sine",r.frequency.value=a,c.gain.setValueAtTime(0,e+n*.22),c.gain.linearRampToValueAtTime(.25,e+n*.22+.03),c.gain.linearRampToValueAtTime(0,e+n*.22+.2),r.connect(c),c.connect(o.destination),r.start(e+n*.22),r.stop(e+n*.22+.22)})}catch{}}};var B=x,E=u,C=b,L=f,A=m,z=d,H=p;if(window.__tttX)return;window.__tttX=1;var g=window.localStorage,v=function(t){try{return g.getItem(t)}catch{return null}},w=function(t,o){try{g.setItem(t,o)}catch{}},T=document.createElement("style");T.textContent=["#xBar{position:fixed;top:8px;right:8px;z-index:60;display:flex;gap:5px;direction:ltr}","#xBar button{width:34px;height:34px;margin:0!important;padding:0!important;border-radius:50%!important;border:1px solid rgba(196,181,253,.4)!important;background:rgba(30,27,75,.85)!important;color:#fde68a!important;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(10,8,40,.35)}","#xBar svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}","#xToast{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);background:#312e81;color:#fff;padding:10px 16px;border-radius:14px;z-index:99;font-size:.95rem;border:1px solid rgba(196,181,253,.4);max-width:86vw;text-align:center}","html.xl body{background:linear-gradient(180deg,#f5f3ff,#ede9fe 60%,#e0e7ff) fixed!important;color:#1e1b4b!important}","html.xl .sub,html.xl .meta,html.xl small,html.xl label{color:#5b21b6!important}","html.xl h1.brand{color:#6d28d9!important;text-shadow:none!important}","html.xl h1,html.xl h2,html.xl h3,html.xl h3.sec,html.xl p,html.xl div,html.xl span,html.xl li{color:inherit}","html.xl .card{background:#fff!important;border:1px solid #ddd6fe!important;box-shadow:0 6px 20px rgba(76,29,149,.12)!important;color:#1e1b4b!important}","html.xl .card *{text-shadow:none}","html.xl input,html.xl textarea,html.xl select{background:#faf5ff!important;border:1px solid #c4b5fd!important;color:#1e1b4b!important}","html.xl ::placeholder{color:#7c6fb0!important}","html.xl #countdown{background:#f5f3ff!important;color:#6d28d9!important;border-color:#ddd6fe!important}","html.xl .ghost{background:#ede9fe!important;color:#4c1d95!important}","html.xl #bottomNav{background:rgba(255,255,255,.96)!important;border-top:1px solid #ddd6fe!important}","html.xl #bottomNav button{background:#f3e8ff!important;color:#5b21b6!important}","html.xl #bottomNav button.on{background:#7c3aed!important;color:#fff!important}","html.xl #xBar button{background:#fff!important;color:#6d28d9!important;border-color:#c4b5fd!important}","html.xl #boardBox{background:#fff!important;border-color:#c4b5fd!important}","html.xl #boardBox div{color:#1e1b4b!important}",'html.xl #boardBox div[style*="font-weight:700"]{color:#b45309!important}',"html.xl #boardBox div div{background:#f5f3ff!important}","html.xl .gold,html.xl h3.sec,html.xl .card h3,html.xl .card h2{color:#b45309!important}","html.xl .tabs{background:#ede9fe!important}","html.xl .tabs button{color:#5b21b6!important}","html.xl .tabs button.active{background:#7c3aed!important;color:#fff!important}","html.xl #adminTabs{background:#f5f3ff!important}","html.xl .row{border-color:#ddd6fe!important}","html.xl .row span,html.xl .row div{color:#1e1b4b!important}","html.xl .row .gold{color:#b45309!important}","html.xl #bottomNav button{opacity:1!important}","html.xl #campState,html.xl #statTiles .tile span,html.xl #adminMembers .row>span:nth-child(2),html.xl #memHelp,html.xl #adminCamps .endTag,html.xl .podium .pc small,html.xl #prevCamps .pr span:last-child{color:#5b21b6!important}","html.xl #memHelp b{color:#b45309!important}","html.xl #fbFilter button{background:#ede9fe!important;color:#4c1d95!important}","html.xl #fbList *{color:#1e1b4b}",'html.xl #fbList [style*="opacity"],html.xl #fbList small{color:#5b21b6!important}',"html.xl #adminTabs button{background:#ede9fe!important;color:#4c1d95!important}","html.xl #adminTabs button.on,html.xl #adminTabs .on{background:#7c3aed!important;color:#fff!important}"].join(`
`),document.head.appendChild(T),x(v("ttt_light")==="1");var l=v("ttt_mute")==="1",_={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',bell:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',mute:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'},s=document.createElement("div");s.id="xBar";var y=b("xTheme","الوضع"),k=b("xSound","الصوت"),M=b("xShare","مشاركة التطبيق"),i=null;y.onclick=function(){x(!document.documentElement.classList.contains("xl")),f()},k.onclick=function(){l=!l,w("ttt_mute",l?"1":"0"),f(),l?m("الصوت اتقفل"):(d(),p([660,880]),m("الصوت شغال"))},M.onclick=function(){var t=location.href.split("#")[0].split("?")[0],o="تعالوا نذاكر مع بعض في معسكرات Together To The Top";navigator.share?navigator.share({title:"Together To The Top",text:o,url:t}).catch(function(){}):navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t).then(function(){m("اتنسخ اللينك، ابعته لصحابك")},function(){m(t)}):m(t)},document.addEventListener("click",function(){d()},{once:!0,capture:!0}),document.addEventListener("touchstart",function(){d()},{once:!0,capture:!0}),f(),document.body.appendChild(s);var h={};setInterval(function(){try{var t=typeof camp<"u"?camp:null;if(!t||!t.starts_at)return;var o=new Date(t.starts_at).getTime(),e=o+t.duration_minutes*6e4,a=Date.now(),n="s"+t.id+"_"+o,r="e"+t.id+"_"+e;a>=o&&a-o<8e3&&!h[n]&&(h[n]=1,p([523,659,784])),a>=e&&a-e<8e3&&!h[r]&&(h[r]=1,p([784,659,523]))}catch{}},1e3),window.__tttBeep=p}catch{}})();
;
;
(function(){try{let d=function(){var t=document.getElementById("countdown");if(!(!t||document.getElementById("xRing"))){var n=document.createElement("div");n.id="xRing";var e=64,a=2*Math.PI*e;n.innerHTML='<svg viewBox="0 0 150 150"><circle class="bg" cx="75" cy="75" r="'+e+'" fill="none" stroke-width="9"/><circle class="fg" cx="75" cy="75" r="'+e+'" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="'+a+'" stroke-dashoffset="'+a+'"/></svg>',t.parentNode.insertBefore(n,t),n.appendChild(t),n.__C=a}},f=function(){var t=document.getElementById("xRing");if(t){var n=t.querySelector(".fg"),e=t.__C,a=0;try{var i=typeof camp<"u"?camp:null;if(i&&i.starts_at){var o=new Date(i.starts_at).getTime(),u=i.duration_minutes*6e4,c=Date.now();a=c<o?0:Math.min(1,(c-o)/u),c<o&&(a=1-Math.min(1,(o-c)/36e5))}}catch{}n.setAttribute("stroke-dashoffset",String(e*(1-a)))}},x=function(){for(var t=document.querySelectorAll("#paneTop *,#honorScreen *,#filesScreen *,#fbScreen *,#fbList *,#adminScreen *,#paneCamp *"),n=0;n<t.length;n++){var e=t[n];if(!(e.children.length||e.__xe)){var a=(e.textContent||"").trim();if(!(a.length>60||!a)){for(var i=0;i<m.length;i++)if(a.indexOf(m[i][0])===0){e.__xe=1;var o=document.createElement("div");o.className="xEmpty",o.innerHTML='<svg viewBox="0 0 84 84">'+m[i][1]+"</svg>",e.parentNode.insertBefore(o,e);break}}}}};var y=d,b=f,v=x;if(window.__tttP)return;window.__tttP=1;var p=document.createElement("link");p.rel="stylesheet",p.href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap",document.head.appendChild(p);var h=document.createElement("style");h.textContent=['body *:not(h1.brand):not(.brand):not(svg):not(svg *){font-family:"Tajawal",system-ui,sans-serif}',"@keyframes xin{from{opacity:.25;transform:translateY(10px)}to{opacity:1;transform:none}}",'#campScreen:not(.hidden),#quizScreen:not(.hidden),#honorScreen:not(.hidden),#paneCamp:not(.hidden),#paneTop:not(.hidden),#filesScreen:not(.hidden),#fbScreen:not(.hidden),#adminScreen:not([style*="none"]){animation:xin .28s ease-out}',"#xSplash{position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(120% 60% at 50% 0,#4c1d95 0,#312e81 45%,#14123a 100%);transition:opacity .5s}","#xSplash.off{opacity:0;pointer-events:none}","#xSplash img{width:104px;height:104px;border-radius:26px;border:2px solid #fbbf24;box-shadow:0 10px 34px rgba(251,191,36,.35);animation:xpop .7s ease-out}",'#xSplash b{font-family:"Great Vibes",cursive!important;font-size:2.2rem;color:#fde68a;font-weight:400}',"@keyframes xpop{from{transform:scale(.7)}to{transform:scale(1)}}","#xRing{position:relative;width:96px;height:96px;margin:2px auto}","#xRing svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}","#xRing .bg{stroke:rgba(196,181,253,.25)}#xRing .fg{stroke:#fbbf24;transition:stroke-dashoffset .9s linear}","#xRing #countdown{position:absolute!important;inset:0;display:flex;align-items:center;justify-content:center;font-size:1.05rem!important;background:none!important;border:0!important;margin:0!important;padding:0!important}","html.xl #xRing .bg{stroke:#ddd6fe}html.xl #xRing .fg{stroke:#7c3aed}",".xEmpty{display:block;text-align:center;margin:6px auto 2px}",".xEmpty svg{width:84px;height:84px;display:block;margin:0 auto}","@media(max-height:760px){#logoImg{width:38px!important;height:38px!important}h1.brand{font-size:1.6rem!important;margin:0!important}#campScreen .card{padding:8px 12px!important}#campName{font-size:1.05rem!important;margin:0!important}#campState{display:none!important}#joinBtn,#leaveBtn{padding:8px!important;margin-top:4px!important}#myStreak{font-size:.75rem!important;margin-top:4px!important}#campScreen .card+.card{padding:6px 12px!important}#campScreen .card+.card *{font-size:.82rem!important;line-height:1.35!important;margin-top:0!important}#xSplash b{font-size:2.2rem}#xRing{width:80px;height:80px}#xRing #countdown{font-size:.95rem!important}}"].join(`
`),document.head.appendChild(h);var s=document.getElementById("logoImg"),r=document.createElement("div");if(r.id="xSplash",s&&s.src){var l=document.createElement("img");l.alt="",l.src=s.src,r.appendChild(l)}var g=document.createElement("b");g.textContent="Together To The Top",r.appendChild(g),document.body.appendChild(r),setTimeout(function(){r.classList.add("off")},1100),setTimeout(function(){r.remove()},1800);var m=[["لسه مفيش نقاط",'<circle cx="42" cy="42" r="30" fill="#7c3aed" opacity=".25"/><path d="M26 56h32M30 56V38l12-12 12 12v18" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="42" cy="22" r="4" fill="#fbbf24"/>'],["مفيش ملازم",'<rect x="22" y="14" width="40" height="54" rx="7" fill="#7c3aed" opacity=".3"/><path d="M30 28h24M30 38h24M30 48h14" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>'],["لسه مفيش آراء",'<path d="M16 22a8 8 0 0 1 8-8h36a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H38l-12 12V54h-2a8 8 0 0 1-8-8z" fill="#7c3aed" opacity=".3"/><path d="M42 44s-10-6-10-13a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13z" fill="#fbbf24"/>'],["مفيش آراء",'<path d="M16 22a8 8 0 0 1 8-8h36a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H38l-12 12V54h-2a8 8 0 0 1-8-8z" fill="#7c3aed" opacity=".3"/><path d="M42 44s-10-6-10-13a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13z" fill="#fbbf24"/>'],["مفيش إشعارات",'<path d="M42 16a14 14 0 0 0-14 14c0 14-6 18-6 18h40s-6-4-6-18a14 14 0 0 0-14-14z" fill="#7c3aed" opacity=".3"/><path d="M36 56a6 6 0 0 0 12 0" stroke="#fbbf24" stroke-width="4" fill="none" stroke-linecap="round"/>']];setInterval(function(){try{d(),f(),x()}catch{}},1e3),setTimeout(function(){try{d(),f()}catch{}},300)}catch{}})();
;
(function(){try{let a=function(t){for(var e=5381,r=0;r<t.length;r++)e=(e<<5)+e+t.charCodeAt(r)|0;return String(e)},c=function(){try{return JSON.parse(localStorage.getItem("ttt_read")||"[]")}catch{return[]}},g=function(t){try{localStorage.setItem("ttt_read",JSON.stringify(t.slice(-200)))}catch{}},x=function(){var t=[],e=document.getElementById("boardBox");return!e||!e.children[1]||[].forEach.call(e.children[1].children,function(r){var o=(r.textContent||"").trim();o&&t.push(o)}),t},f=function(){var t=document.getElementById("xBarL");return t||(t=document.createElement("div"),t.id="xBarL",document.body.appendChild(t)),n.parentNode||t.insertBefore(n,t.firstChild),!!n.parentNode},l=function(){var t=c(),e=0;x().forEach(function(o){t.indexOf(a(o))<0&&e++});var r=document.getElementById("xBadge");r&&(function(){var bv=e>9?"9+":String(e);if(r.textContent!==bv)r.textContent=bv;var bd=e?"flex":"none";if(r.style.display!==bd)r.style.display=bd})()},m=function(){var t=x(),e=c(),r=document.getElementById("xNL");if(r.textContent="",!t.length){var o=document.createElement("div");o.className="em",o.textContent="مفيش إشعارات دلوقتي",r.appendChild(o)}t.forEach(function(d){var s=document.createElement("div");s.className="it"+(e.indexOf(a(d))<0?" nw":""),s.textContent=d,r.appendChild(s)}),i.classList.add("on"),t.forEach(function(d){e.indexOf(a(d))<0&&e.push(a(d))}),g(e),l()},p=function(){i.classList.remove("on")};var b=a,v=c,N=g,y=x,k=f,w=l,B=m,E=p;if(window.__tttN)return;window.__tttN=1;var u=document.createElement("style");u.textContent=["#boardBox{display:none!important}","#xBarL{position:fixed;top:8px;right:8px;z-index:60;display:flex;gap:5px;direction:ltr}","#xBarL button{width:34px;height:34px;margin:0!important;padding:0!important;border-radius:50%!important;border:1px solid rgba(196,181,253,.4)!important;background:rgba(30,27,75,.85)!important;color:#fde68a!important;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(10,8,40,.35)}","#xBarL svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}","html.xl #xBarL button{background:#fff!important;color:#6d28d9!important;border-color:#c4b5fd!important}html.xg #xBarL button{background:rgba(0,0,0,.7)!important;color:#f5d77a!important;border-color:rgba(212,175,55,.5)!important}html.xg.xl #xBarL button{background:#fff!important;color:#a16207!important;border-color:#e0cc85!important}","#xNB{position:relative}","#xBadge{position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;border-radius:9px;background:#f43f5e;color:#fff;font-size:.68rem;font-weight:800;display:none;align-items:center;justify-content:center;padding:0 4px;border:1.5px solid #fff;line-height:1}","#xNP{position:fixed;inset:0;z-index:90;display:none;background:rgba(5,4,25,.6);align-items:flex-end;justify-content:center}","#xNP.on{display:flex}","#xNP .sh{width:100%;max-width:480px;max-height:72dvh;display:flex;flex-direction:column;background:#241b5e;border:1px solid rgba(196,181,253,.35);border-radius:22px 22px 0 0;padding:12px 14px calc(14px + env(safe-area-inset-bottom));color:#f5f3ff;direction:rtl}","#xNP .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:800;font-size:1.05rem;color:#fde68a}","#xNP .hd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.1rem;margin:0;padding:0}","#xNP .ls{overflow:auto;flex:1;display:flex;flex-direction:column;gap:8px}","#xNP .it{background:rgba(255,255,255,.08);border-radius:14px;padding:10px 12px;white-space:pre-wrap;word-break:break-word;line-height:1.7;font-size:.95rem;border:1px solid transparent}","#xNP .it.nw{border-color:#fbbf24}",'#xNP .it.nw::before{content:"جديد";display:inline-block;background:#fbbf24;color:#2e1065;font-size:.7rem;font-weight:800;border-radius:8px;padding:1px 7px;margin-left:6px}',"#xNP .em{text-align:center;padding:26px 0;color:#c4b5fd}","html.xl #xNP .sh{background:#fff;color:#1e1b4b;border-color:#ddd6fe}html.xl #xNP .hd{color:#6d28d9}html.xl #xNP .it{background:#f5f3ff}html.xl #xNP .hd button{background:#ede9fe}","html.xg #xNP .sh{background:#14110a;color:#f7f1df;border-color:rgba(212,175,55,.45)}html.xg #xNP .hd{color:#f5d77a}html.xg #xNP .it.nw{border-color:#d4af37}html.xg #xNP .it.nw::before{background:#d4af37;color:#1a1405}","html.xg.xl #xNP .sh{background:#fffdf5;color:#1c1a14;border-color:#e6d7a3}html.xg.xl #xNP .hd{color:#a16207}html.xg.xl #xNP .it{background:#fbf5df}"].join(`
`),document.head.appendChild(u);var h=document.getElementById("xBar"),n=document.createElement("button");n.type="button",n.id="xNB",n.setAttribute("aria-label","الإشعارات"),n.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg><span id="xBadge"></span>';var i=document.createElement("div");i.id="xNP",i.innerHTML='<div class="sh"><div class="hd"><span>🔔 الإشعارات</span><button type="button" id="xNC" aria-label="إغلاق">✕</button></div><div class="ls" id="xNL"></div></div>',document.body.appendChild(i),n.onclick=m,document.getElementById("xNC").onclick=p,i.addEventListener("click",function(t){t.target===i&&p()}),setInterval(function(){try{f(),l()}catch{}},1e3),setTimeout(function(){try{f(),l()}catch{}},400)}catch{}})();
;
(function(){try{let m=function(){var t=document.getElementById("xBarL");t||(t=document.createElement("div"),t.id="xBarL",document.body.appendChild(t)),d.parentNode||t.appendChild(d)},u=function(){l.classList.remove("on")},r=function(t){try{return Number(t).toLocaleString("ar-EG")}catch{return String(t)}},g=function(t){return'<div class="nmr"><b>'+String(t).replace(/[<>&]/g,"")+'</b><button type="button" id="xPN"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>غيّر اسمي</button></div>'},P=function(){var t=document.getElementById("xPN");t&&(t.onclick=function(){u();var e=document.getElementById("editNameBtn");e&&e.click()})},a=function(t,e,i){return'<div class="tl'+(i?" wd":"")+'"><b>'+t+"</b><span>"+e+"</span></div>"},v=function(t){t=t||0;var e=Math.floor(t/60),i=t%60;return e?r(e)+"س "+r(i)+"د":r(t)+" د"};var B=m,E=u,L=r,z=g,C=P,H=a,I=v;if(window.__tttPg)return;window.__tttPg=1;var p=document.createElement("style");p.textContent=["#editNameBtn{display:none!important}","#xPP .nmr{display:flex;align-items:center;justify-content:space-between;gap:10px;background:rgba(255,255,255,.08);border-radius:16px;padding:8px 12px;margin-bottom:8px}","#xPP .nmr b{font-size:1.05rem;color:#fde68a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}","#xPP .nmr button{display:flex;align-items:center;gap:6px;width:auto;margin:0;padding:8px 12px;border:0;border-radius:12px;background:#fbbf24;color:#2e1065;font-weight:800;font-size:.85rem}","#xPP .nmr svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}","html.xl #xPP .nmr{background:#f5f3ff}html.xl #xPP .nmr b{color:#6d28d9}","html.xg #xPP .nmr b{color:#f5d77a}html.xg #xPP .nmr button{background:linear-gradient(135deg,#f5d77a,#c99a1c);color:#1a1405}html.xg #xPP .nmr{background:rgba(255,255,255,.06)}","html.xg.xl #xPP .nmr{background:#fbf5df}html.xg.xl #xPP .nmr b{color:#a16207}","#xPP{position:fixed;inset:0;z-index:90;display:none;background:rgba(5,4,25,.6);align-items:flex-end;justify-content:center}","#xPP.on{display:flex}","#xPP .sh{width:100%;max-width:480px;max-height:78dvh;display:flex;flex-direction:column;background:#241b5e;border:1px solid rgba(196,181,253,.35);border-radius:22px 22px 0 0;padding:12px 14px calc(14px + env(safe-area-inset-bottom));color:#f5f3ff;direction:rtl}","#xPP .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:800;font-size:1.05rem;color:#fde68a}","#xPP .hd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.1rem;margin:0;padding:0}","#xPP .bd{overflow:auto;flex:1}","#xPP .gr{display:grid;grid-template-columns:1fr 1fr;gap:8px}","#xPP .tl{background:rgba(255,255,255,.08);border-radius:16px;padding:12px 8px;text-align:center}","#xPP .tl b{display:block;font-size:1.5rem;color:#fde68a;font-variant-numeric:tabular-nums;line-height:1.3}","#xPP .tl span{font-size:.8rem;color:#c4b5fd}","#xPP .tl.wd{grid-column:1/3}","#xPP .nt{text-align:center;color:#c4b5fd;font-size:.8rem;margin-top:10px}","#xPP .em{text-align:center;padding:26px 0;color:#c4b5fd}","html.xl #xPP .sh{background:#fff;color:#1e1b4b;border-color:#ddd6fe}html.xl #xPP .hd{color:#6d28d9}html.xl #xPP .tl{background:#f5f3ff}html.xl #xPP .tl b{color:#6d28d9}html.xl #xPP .tl span,html.xl #xPP .nt{color:#5b21b6}html.xl #xPP .hd button{background:#ede9fe}","html.xg #xPP .sh{background:#14110a;color:#f7f1df;border-color:rgba(212,175,55,.45)}html.xg #xPP .hd,html.xg #xPP .tl b{color:#f5d77a}html.xg #xPP .tl{background:rgba(255,255,255,.06)}html.xg #xPP .tl span,html.xg #xPP .nt{color:#cdbf8f}","html.xg.xl #xPP .sh{background:#fffdf5;color:#1c1a14;border-color:#e6d7a3}html.xg.xl #xPP .hd,html.xg.xl #xPP .tl b{color:#a16207}html.xg.xl #xPP .tl{background:#fbf5df}html.xg.xl #xPP .tl span,html.xg.xl #xPP .nt{color:#7a6a2c}"].join(`
`),document.head.appendChild(p);var d=document.createElement("button");d.type="button",d.id="xPB",d.setAttribute("aria-label","تقدمي"),d.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';var l=document.createElement("div");l.id="xPP",l.innerHTML='<div class="sh"><div class="hd"><span>📈 تقدّمي</span><button type="button" id="xPC" aria-label="إغلاق">✕</button></div><div class="bd" id="xPBd"></div></div>',document.body.appendChild(l);async function w(){var t=document.getElementById("xPBd");l.classList.add("on");var e="";try{e=typeof nick<"u"&&nick?nick:localStorage.getItem("ttt_nick")||""}catch{}if(!e){t.innerHTML='<div class="em">سجّل اسمك الأول عشان تتابع تقدمك</div>';return}t.innerHTML=g(e)+'<div class="em">جاري التحميل...</div>',P();try{let s=function(n){return c[n]||(c[n]={ok:0,n:0,min:0})};var T=s,i=await Promise.all([sb.from("members").select("nickname,total_minutes,current_streak,best_streak,last_study_date").limit(2e3),sb.from("quiz_answers").select("nickname,correct").limit(2e4)]);if(i[0].error||i[1].error)throw 1;var c={};(i[1].data||[]).forEach(function(n){var f=s(n.nickname);f.n++,n.correct&&f.ok++});var x=null;(i[0].data||[]).forEach(function(n){s(n.nickname).min=n.total_minutes||0,n.nickname===e&&(x=n)});var k=Object.keys(c).map(function(n){return{n,ok:c[n].ok,p:c[n].ok*2+Math.floor(c[n].min/10)}}).filter(function(n){return n.p>0}).sort(function(n,f){return f.p-n.p||f.ok-n.ok}),o=c[e]||{ok:0,n:0,min:0},M=o.ok*2+Math.floor(o.min/10),b=-1;k.forEach(function(n,f){n.n===e&&(b=f)});var _=o.n?Math.round(o.ok*100/o.n):0,h='<div class="gr">'+a(v(o.min),"وقت المذاكرة",1)+a(r(x&&x.current_streak||0)+" يوم","الستريك الحالي")+a(r(x&&x.best_streak||0)+" يوم","أطول ستريك")+a(b>=0?"#"+r(b+1):"—","ترتيبك (من "+r(k.length)+")")+a(r(M),"نقاطك")+a(r(o.n),"إجاباتك")+a(r(o.ok)+(o.n?" ("+r(_)+"٪)":""),"الصح")+"</div>",y=x&&x.last_study_date;y&&(h+='<div class="nt">آخر مذاكرة: '+String(y).slice(0,10)+"</div>"),h+='<div class="nt">النقاط = ٢ لكل إجابة صح + ١ لكل ١٠ دقايق. الأرقام بتاعتك إنت بس.</div>',t.innerHTML=g(e)+h,P()}catch{t.innerHTML=g(e)+'<div class="em">مقدرتش أحمّل أرقامك دلوقتي، جرّب تاني</div>',P()}}d.onclick=w,document.getElementById("xPC").onclick=u,l.addEventListener("click",function(t){t.target===l&&u()}),setInterval(function(){try{m()}catch{}},1e3),setTimeout(function(){try{m()}catch{}},400)}catch{}})();
;
(function(){try{let r=function(l,a,e){var t=document.createElement(l);return a&&(t.id=a),e&&(t.textContent=e),t},v=function(l){return String(l||"").replace(/\s*[-\u2013\u2014:|]\s*/g," ").trim()},x=function(){var l=document.getElementById("filesAdmin"),a=document.getElementById("upSubj");if(!(!l||!a||document.getElementById("linkAdmin"))){var e=r("div","linkAdmin");e.className="card",e.appendChild(r("h3",0,"إضافة رابط شرح (فيديو)")),e.firstChild.className="sec",e.appendChild(r("label",0,"1) اختار المادة"));var t=r("select","lkSubj");[].forEach.call(a.options,function(d){var f=r("option",0,d.textContent);f.value=d.value,t.appendChild(f)}),e.appendChild(t);var i=r("input","lkNew");i.placeholder="اكتب اسم المادة الجديدة",i.maxLength=30,i.style.display="none",e.appendChild(i),t.onchange=function(){i.style.display=t.value==="__new"?"":"none"},e.appendChild(r("label",0,"2) عنوان الشرح"));var n=r("input","lkName");n.placeholder="مثال: شرح الجهاز الهضمي",n.maxLength=60,e.appendChild(n),e.appendChild(r("label",0,"3) الصق الرابط (لازم يبدأ بـ https)"));var c=r("input","lkUrl");c.placeholder="https://youtu.be/...",c.type="url",e.appendChild(c);var s=r("button","lkSave","حفظ الرابط");s.className="amber",e.appendChild(s);var o=r("div","lkMsg");e.appendChild(o),s.onclick=async function(){try{var d=t.value==="__new"?v(i.value):t.value,f=n.value.trim(),A=c.value.trim();if(!d||d==="__new"){o.textContent="اختار المادة";return}if(!f){o.textContent="اكتب عنوان الشرح";return}if(!k.test(A)){o.textContent="الرابط لازم يبدأ بـ https://";return}o.textContent="بحفظ...";var p=await sb.from("lecture_files").insert({title:d+" - "+f,path:"link:"+A,size:null});if(p&&p.error){o.textContent="ما اتحفظش: "+p.error.message;return}o.textContent="تم ✅ الرابط ظهر للطلاب جوه المادة",n.value="",c.value=""}catch{o.textContent="حصلت مشكلة، جرّب تاني"}},l.parentNode.insertBefore(e,l.nextSibling)}},b=function(){var l=Date.now();m||l-g<4e3||(m=!0,g=l,Promise.resolve(sb.from("lecture_files").select("title,path").limit(300)).then(function(a){var e={};(a&&a.data||[]).forEach(function(t){var i=String(t.path||"");if(i.indexOf("link:")===0){var n=i.slice(5);k.test(n)&&(e[t.title]=n)}}),u=e,m=!1}).catch(function(){m=!1}))},C=function(){var l=document.getElementById("filesList");l&&l.children.length&&(b(),[].forEach.call(l.children,function(e){if(!(!e.classList||!e.classList.contains("row")||e.__lk||!e.firstChild)){var t=String(e.firstChild.textContent||"").replace(/^[^\p{L}\p{N}]+/u,"").trim(),i=u[t];if(i){e.__lk=1;var n=e.querySelectorAll("a");n[0]&&(n[0].textContent="شاهد الشرح",n[0].href=i,n[0].target="_blank",n[0].rel="noopener noreferrer",n[0].className="xlk"),n[1]&&n[1].remove(),e.firstChild.textContent=t}}}));var a=document.getElementById("fAdminList");a&&[].forEach.call(a.children,function(e){if(!(e.__lk||!e.firstChild)){var t=String(e.firstChild.textContent||"");for(var i in u)if(t.indexOf(i)===0){e.__lk=1,e.firstChild.textContent=i+" (رابط)";break}}})};var _=r,w=v,y=x,E=b,S=C;if(window.__tttLk)return;window.__tttLk=1;var h=document.createElement("style");h.textContent=["#linkAdmin label{display:block;font-weight:800;color:#fde68a;font-size:.85rem;margin:12px 0 4px}","#linkAdmin select,#linkAdmin input{width:100%;padding:12px;border-radius:12px;border:1px solid rgba(196,181,253,.4);background:#1e1b4b;color:#fff;font-size:1rem;text-align:right;margin:0}","#linkAdmin #lkUrl{direction:ltr;text-align:left}","#linkAdmin #lkNew{margin-top:6px}","#linkAdmin button#lkSave{margin-top:12px;width:100%}","#linkAdmin #lkMsg{margin-top:8px;font-size:.9rem}","html.xl #linkAdmin label{color:#b45309}html.xl #linkAdmin select,html.xl #linkAdmin input{background:#faf5ff;color:#1e1b4b;border-color:#c4b5fd}","html.xg #linkAdmin label{color:#f5d77a}html.xg #linkAdmin select,html.xg #linkAdmin input{background:rgba(0,0,0,.45);color:#f7f1df;border-color:rgba(212,175,55,.35)}","html.xg.xl #linkAdmin label{color:#a16207}html.xg.xl #linkAdmin select,html.xg.xl #linkAdmin input{background:#fffaf0;color:#1c1a14;border-color:#e0cc85}","#filesScreen a.xlk{background:linear-gradient(135deg,#f43f5e,#be123c)!important;color:#fff!important}"].join(`
`),document.head.appendChild(h);var k=/^https:\/\/[^\s<>"']+$/i,u={},g=0,m=!1;setInterval(function(){try{x(),C()}catch{}},1200)}catch{}})();
;
(function(){try{let g=function(t){return'<svg viewBox="0 0 24 24">'+w[t]+"</svg>"},f=function(){d.classList.remove("on")},s=function(t){var e=document.getElementById(t);e&&e.click()},h=function(){var t=document.documentElement.classList.contains("xl"),e=!1;try{e=localStorage.getItem("ttt_mute")==="1"}catch{}var c=[["prog","تقدّمي","",function(){f(),s("xPB")}],["share","شارك التطبيق مع صحابك","",function(){s("xShare")}],["theme","الوضع",t?"فاتح":"غامق",function(){s("xTheme"),setTimeout(h,50)}],["sound","الصوت",e?"مقفول":"شغّال",function(){s("xSound"),setTimeout(h,50)}]],m=document.getElementById("xML");m.textContent="",c.forEach(function(o){var a=document.createElement("button");a.type="button",a.innerHTML=g(o[0]);var p=document.createElement("span");if(p.textContent=o[1],a.appendChild(p),o[2]){var u=document.createElement("small");u.textContent=o[2],a.appendChild(u)}a.onclick=o[3],m.appendChild(a)})},L=function(t){try{return Number(t).toLocaleString("ar-EG",{maximumFractionDigits:1})}catch{return String(t)}},U=function(){h(),d.classList.add("on")},v=function(){var t=document.getElementById("xBarL");t||(t=document.createElement("div"),t.id="xBarL",document.body.appendChild(t)),i.parentNode||t.appendChild(i)},M=function(){var t=document.getElementById("bottomNav");if(!(!t||document.getElementById("navMore"))){var e=document.createElement("button");e.id="navMore",e.type="button",e.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+w.more+"</svg>",e.appendChild(document.createTextNode("المزيد")),e.onclick=U,t.appendChild(e)}};var j=g,S=f,G=s,F=h,A=L,V=U,R=v,q=M;if(window.__tttMore)return;window.__tttMore=1;var C=document.createElement("style");C.textContent=["#todayCardA,#prevCamps,#xBar,#xPB,#bottomNav #navFb,#navFb{display:none!important}","#bottomNav #navMore{flex:1 1 0;max-width:220px;margin-top:0!important;min-width:0}","#xMP{position:fixed;inset:0;z-index:90;display:none;background:rgba(5,4,25,.6);align-items:flex-end;justify-content:center}","#xMP.on{display:flex}","#xMP .sh{width:100%;max-width:480px;max-height:78dvh;display:flex;flex-direction:column;background:#241b5e;border:1px solid rgba(196,181,253,.35);border-radius:22px 22px 0 0;padding:12px 14px calc(14px + env(safe-area-inset-bottom));color:#f5f3ff;direction:rtl}","#xMP .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:800;font-size:1.05rem;color:#fde68a}","#xMP .hd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.1rem;margin:0;padding:0}","#xMP .ls{overflow:auto;display:flex;flex-direction:column;gap:8px}","#xMP .ls button{display:flex;align-items:center;gap:12px;width:100%;margin:0;padding:13px 14px;border:0;border-radius:16px;background:rgba(255,255,255,.08);color:inherit;font-size:1rem;font-weight:700;text-align:right}","#xMP .ls button svg{width:22px;height:22px;flex:none;fill:none;stroke:#fbbf24;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}","#xMP .ls button small{margin-right:auto;font-size:.8rem;font-weight:500;color:#c4b5fd}","html.xl #xMP .sh{background:#fff;color:#1e1b4b;border-color:#ddd6fe}html.xl #xMP .hd{color:#6d28d9}html.xl #xMP .ls button{background:#f5f3ff}html.xl #xMP .ls button svg{stroke:#7c3aed}html.xl #xMP .ls button small{color:#5b21b6}html.xl #xMP .hd button{background:#ede9fe}","html.xg #xMP .sh{background:#14110a;color:#f7f1df;border-color:rgba(212,175,55,.45)}html.xg #xMP .hd{color:#f5d77a}html.xg #xMP .ls button{background:rgba(255,255,255,.06)}html.xg #xMP .ls button svg{stroke:#d4af37}html.xg #xMP .ls button small{color:#cdbf8f}","html.xg.xl #xMP .sh{background:#fffdf5;color:#1c1a14;border-color:#e6d7a3}html.xg.xl #xMP .hd{color:#a16207}html.xg.xl #xMP .ls button{background:#fbf5df}html.xg.xl #xMP .ls button svg{stroke:#a16207}html.xg.xl #xMP .ls button small{color:#7a6a2c}"].join(`
`),document.head.appendChild(C);var w={share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',theme:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',sound:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',prog:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',more:'<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>'},d=document.createElement("div");d.id="xMP",d.innerHTML='<div class="sh"><div class="hd"><span>المزيد</span><button type="button" id="xMC" aria-label="إغلاق">✕</button></div><div class="ls" id="xML"></div></div>',document.body.appendChild(d);var r=document.createElement("div");r.id="xUP",r.innerHTML='<div class="sh"><div class="hd"><span>المعسكرات</span><button type="button" id="xUC" aria-label="إغلاق">✕</button></div><div class="ls" id="xUL"></div></div>',document.body.appendChild(r);var E=document.createElement("style");E.textContent=["#xUP{position:fixed;inset:0;z-index:90;display:none;background:rgba(5,4,25,.6);align-items:flex-end;justify-content:center}","#xUP.on{display:flex}","#xUP .sh{width:100%;max-width:480px;max-height:78dvh;display:flex;flex-direction:column;background:#241b5e;border:1px solid rgba(196,181,253,.35);border-radius:22px 22px 0 0;padding:12px 14px calc(14px + env(safe-area-inset-bottom));color:#f5f3ff;direction:rtl}","#xUP .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:800;font-size:1.05rem;color:#fde68a}","#xUP .hd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.1rem;margin:0;padding:0}","#xUP .ls{overflow:auto;display:flex;flex-direction:column;gap:8px}","#xUP .it{background:rgba(255,255,255,.08);border-radius:16px;padding:11px 14px}","#xUP .it b{display:block;font-size:1rem}","#xUP .it span{font-size:.85rem;color:#c4b5fd}","#xUP .it.lv{border:1px solid #4ade80}","#xUP .it.ed{opacity:.7}","#xUP .it b em{font-style:normal;font-size:.72rem;font-weight:800;background:rgba(255,255,255,.15);border-radius:8px;padding:1px 8px;margin-right:8px;color:#fca5a5}","#xUP .em{text-align:center;padding:26px 0;color:#c4b5fd}","html.xl #xUP .sh{background:#fff;color:#1e1b4b;border-color:#ddd6fe}html.xl #xUP .hd{color:#6d28d9}html.xl #xUP .it{background:#f5f3ff}html.xl #xUP .it span,html.xl #xUP .em{color:#5b21b6}html.xl #xUP .hd button{background:#ede9fe}","html.xg #xUP .sh{background:#14110a;color:#f7f1df;border-color:rgba(212,175,55,.45)}html.xg #xUP .hd{color:#f5d77a}html.xg #xUP .it{background:rgba(255,255,255,.06)}html.xg #xUP .it span,html.xg #xUP .em{color:#cdbf8f}","html.xg.xl #xUP .sh{background:#fffdf5;color:#1c1a14;border-color:#e6d7a3}html.xg.xl #xUP .hd{color:#a16207}html.xg.xl #xUP .it{background:#fbf5df}html.xg.xl #xUP .it span,html.xg.xl #xUP .em{color:#7a6a2c}"].join(`
`),document.head.appendChild(E);async function I(){var t=document.getElementById("xUL");r.classList.add("on"),t.innerHTML='<div class="em">جاري التحميل...</div>';try{var e=await sb.from("camps").select("*").order("starts_at",{ascending:!1}).limit(60);if(e.error)throw 1;var c=Date.now(),m=e.data||[],o=function(n){return new Date(n.starts_at).getTime()+n.duration_minutes*6e4},a=m.filter(function(n){return o(n)>c}).sort(function(n,l){return new Date(n.starts_at)-new Date(l.starts_at)}),p=m.filter(function(n){return o(n)<=c}).sort(function(n,l){return new Date(l.starts_at)-new Date(n.starts_at)}),u=a.concat(p);if(t.textContent="",!u.length){var y=document.createElement("div");y.className="em",y.textContent="مفيش معسكرات لسه",t.appendChild(y);return}u.forEach(function(n){var l=new Date(n.starts_at),P=o(n)<=c,T=!P&&l.getTime()<=c,b=document.createElement("div");b.className="it"+(T?" lv":"")+(P?" ed":"");var k=document.createElement("b");if(k.textContent=n.name+(T?" · شغّال دلوقتي":""),P){var B=document.createElement("em");B.textContent="منتهي",k.appendChild(B)}var x=document.createElement("span"),_="";try{_=l.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"})}catch{}var z="";try{z=l.toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit",hour12:!0})}catch{}x.appendChild(document.createTextNode(_+" · الساعة "));var N=document.createElement("bdi");N.textContent=z,x.appendChild(N),x.appendChild(document.createTextNode(" · المدة "));var H=document.createElement("bdi");H.textContent=L(n.duration_minutes/60),x.appendChild(H),x.appendChild(document.createTextNode(" ساعة")),b.appendChild(k),b.appendChild(x),t.appendChild(b)})}catch{t.innerHTML='<div class="em">مقدرتش أحمّل المعسكرات، جرّب تاني</div>'}}document.getElementById("xUC").onclick=function(){r.classList.remove("on")},r.addEventListener("click",function(t){t.target===r&&r.classList.remove("on")});var i=document.createElement("button");i.type="button",i.id="xHG",i.setAttribute("aria-label","المعسكرات"),i.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 3h12M6 21h12M7 3c0 5 3 6.5 5 9-2 2.5-5 4-5 9M17 3c0 5-3 6.5-5 9 2 2.5 5 4 5 9"/></svg>',i.onclick=I,setInterval(function(){try{v()}catch{}},1e3),setTimeout(function(){try{v()}catch{}},500),document.getElementById("xMC").onclick=f,d.addEventListener("click",function(t){t.target===d&&f()}),setInterval(function(){try{M()}catch{}},800),setTimeout(function(){try{M()}catch{}},300)}catch{}})();
;
(function(){try{let o=function(e,t,a){var i=document.createElement(e);return t&&(i.className=t),a!=null&&(i.textContent=a),i},h=function(){var e="";try{e=localStorage.getItem("ttt_nick")||""}catch{}return k?"الأدمن":e},J=function(){try{return localStorage.getItem("ttt_dev")||""}catch{return""}},K=function(e){e=String(e==null?"":e);for(var t=0,a=0;a<e.length;a++)t=t*31+e.charCodeAt(a)|0;return G[Math.abs(t)%G.length]},O=function(e){try{return new Date(e).toLocaleTimeString("ar-EG",{hour:"numeric",minute:"2-digit"})}catch{return""}},m=function(e){B.textContent=e,B.style.display="block",setTimeout(function(){B.style.display="none"},2200)},q=function(){try{var e=window.visualViewport;if(!e||!b)return;d.style.height=e.height+"px",d.style.top=e.offsetTop+"px"}catch{}},v=function(e){var t=l.scrollHeight-l.scrollTop-l.clientHeight<140;l.textContent="",_.length||l.appendChild(o("div","em","لسه مفيش رسايل.. ابدأ الكلام 👋")),_.forEach(function(a){var i=!!I&&a.nickname===I&&!!a.is_admin===k,n=o("div","m "+(i?"me":"ot"));n.dataset.id=a.id;var r=o("div","b");if(a.is_admin){var p=o("div","nm");p.appendChild(o("span","ad","الأدمن")),r.appendChild(p)}else if(!i){var _nm=(a.nickname&&String(a.nickname).trim())||"عضو";var s=o("div","nm",_nm);s.style.color=K(_nm),r.appendChild(s)}if(a.reply_to&&y[a.reply_to]){var N=y[a.reply_to],E=o("div","q");E.appendChild(o("b",0,N.nickname)),E.appendChild(document.createTextNode(String(N.body).slice(0,70))),E.onclick=function(w){w.stopPropagation(),F(N.id)},r.appendChild(E)}else if(a.reply_to){var ne=o("div","q","رسالة اتمسحت");r.appendChild(ne)}r.appendChild(document.createTextNode(a.body)),n.appendChild(r),n.appendChild(o("div","tm",O(a.created_at)));var D=C[a.id];if(D){var $=o("div","rx");Object.keys(D).forEach(function(w){var ee=D[w],V=o("button",ee.mine?"mine":"",w+" "+ee.n);V.type="button",V.onclick=function(ie){ie.stopPropagation(),W(a.id,w)},$.appendChild(V)}),n.appendChild($)}r.onclick=function(){P(a)},l.appendChild(n)}),(e||t)&&(l.scrollTop=l.scrollHeight)},F=function(e){var t=l.querySelector('[data-id="'+e+'"]');t&&(t.scrollIntoView({block:"center"}),t.classList.add("fl"),setTimeout(function(){t.classList.remove("fl")},1200))},P=function(e){re=e,f.textContent="";var t=o("div","er");ae.forEach(function(p){var s=o("button",0,p);s.type="button",s.onclick=function(){f.classList.remove("on"),W(e.id,p)},t.appendChild(s)}),f.appendChild(t);var a=o("div","ac"),i=o("button",0,"↩ رد");if(i.type="button",i.onclick=function(){Q(e),f.classList.remove("on")},a.appendChild(i),k){var n=o("button",0,"🗑 مسح الرسالة");n.type="button",n.onclick=function(){f.classList.remove("on"),oe(e)},a.appendChild(n)}var r=o("button",0,"إغلاق");r.type="button",r.onclick=function(){f.classList.remove("on")},a.appendChild(r),f.appendChild(a),f.classList.add("on")},Q=function(e){L=e,S.querySelector("span").textContent="رد على "+e.nickname+": "+String(e.body).slice(0,50),S.classList.add("on"),g.focus()},T=function(){var e=h(),t=!1;_.forEach(function(a){a.created_at>u&&!(a.nickname===e&&e)&&(t=!0)}),M.style.display=t&&!b?"block":"none"},Y=function(){b=!0,R().then(function(){d.classList.add("on"),q(),f.classList.remove("on"),x().then(function(){v(!0),l.scrollTop=l.scrollHeight,M.style.display="none"})})},Z=function(){b=!1,d.classList.remove("on"),d.style.height="",d.style.top="",T()},H=function(){var e=document.getElementById("xBarL");if(e||(e=document.createElement("div"),e.id="xBarL",document.body.appendChild(e)),!c.parentNode){var t=document.getElementById("xNB");e.insertBefore(c,t?t.nextSibling:e.firstChild)}};var ce=o,fe=h,se=J,xe=K,pe=O,ue=m,be=q,ge=v,he=F,me=P,ve=Q,Ce=T,ye=Y,ke=Z,we=H;if(window.__tttChat)return;window.__tttChat=1;var te="mostfayasserali@gmail.com",ae=["👍","❤️","😂","😮","🙏"],X=document.createElement("style");X.textContent=["#xCB{position:relative;display:none}#xCB.ok{display:flex}","#xCD{position:absolute;top:1px;right:1px;width:11px;height:11px;border-radius:50%;background:#f43f5e;border:2px solid #fff;display:none}","#xChat{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:95;display:none;flex-direction:column;background:linear-gradient(180deg,#1e1b4b,#14123a);color:#f5f3ff;direction:rtl}","#xChat.on{display:flex}","#xChat .hd{display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(255,255,255,.06);border-bottom:1px solid rgba(196,181,253,.25);font-weight:800;color:#fde68a;flex:none}","#xChat .hd button{width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.2rem;margin:0;padding:0}","#xCM{flex:1 1 0;min-height:0;overflow-y:auto;padding:10px 10px 6px;display:flex;flex-direction:column;gap:6px;overscroll-behavior:contain}","#xCM .em{margin:auto;text-align:center;color:#c4b5fd;padding:20px}","#xCM .m{max-width:82%;display:flex;flex-direction:column;align-items:flex-start}","#xCM .m.me{align-self:flex-start}#xCM .m.ot{align-self:flex-end;align-items:flex-end}","#xCM .b{background:rgba(255,255,255,.1);border-radius:16px 16px 16px 4px;padding:7px 11px;line-height:1.55;word-break:break-word;white-space:pre-wrap;font-size:.95rem;position:relative}","#xCM .me .b{background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;border-radius:16px 16px 4px 16px}","#xCM .ot .b{border-radius:16px 16px 4px 16px}","#xCM .nm{font-size:.75rem;font-weight:800;margin-bottom:2px}","#xCM .ad{background:#fbbf24;color:#2e1065;border-radius:7px;padding:1px 8px;font-size:.7rem}","#xCM .tm{font-size:.65rem;opacity:.6;margin-top:2px}","#xCM .q{border-right:3px solid #fbbf24;background:rgba(0,0,0,.2);border-radius:8px;padding:3px 8px;margin-bottom:4px;font-size:.8rem;opacity:.9}","#xCM .q b{display:block;font-size:.72rem;color:#fde68a}","#xCM .rx{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}","#xCM .rx button{border:1px solid rgba(196,181,253,.35);background:rgba(255,255,255,.08);color:inherit;border-radius:12px;padding:1px 7px;font-size:.8rem;margin:0}","#xCM .rx button.mine{border-color:#fbbf24;background:rgba(251,191,36,.18)}","#xCM .m.fl .b{outline:2px solid #fbbf24}","#xCA{position:absolute;left:10px;right:10px;bottom:70px;background:#312e81;border:1px solid rgba(196,181,253,.4);border-radius:18px;padding:8px;display:none;z-index:3;box-shadow:0 10px 30px rgba(0,0,0,.5)}","#xCA.on{display:block}","#xCA .er{display:flex;justify-content:space-around;margin-bottom:6px}","#xCA .er button{font-size:1.6rem;background:none;border:0;margin:0;padding:4px 6px}","#xCA .ac button{display:block;width:100%;text-align:right;background:rgba(255,255,255,.08);color:inherit;border:0;border-radius:12px;padding:10px 12px;margin:4px 0 0;font-weight:700;font-size:.95rem}","#xCRp{display:none;flex:none;margin:0 10px;padding:6px 10px;background:rgba(0,0,0,.25);border-right:3px solid #fbbf24;border-radius:10px;font-size:.8rem;align-items:center;gap:8px}","#xCRp.on{display:flex}#xCRp span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}","#xCRp button{background:none;border:0;color:inherit;font-size:1.1rem;margin:0;padding:0 4px}","#xCI{flex:none;display:flex;gap:8px;align-items:flex-end;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:rgba(255,255,255,.05);border-top:1px solid rgba(196,181,253,.25)}","#xCI textarea{flex:1;min-height:42px;max-height:110px;resize:none;border-radius:20px;padding:10px 14px;margin:0;font-size:1rem;border:1px solid rgba(196,181,253,.3);background:rgba(15,12,60,.6);color:#f5f3ff;line-height:1.4}","#xCI button{width:44px;height:44px;border-radius:50%;border:0;margin:0;padding:0;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;display:flex;align-items:center;justify-content:center;flex:none}","#xCI button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transform:scaleX(-1)}","#xCT{position:absolute;left:50%;top:60px;transform:translateX(-50%);background:#312e81;padding:8px 14px;border-radius:12px;font-size:.85rem;display:none;z-index:4}","html.xl #xChat{background:#f5f3ff;color:#1e1b4b}html.xl #xChat .hd{background:#fff;color:#6d28d9;border-color:#ddd6fe}html.xl #xChat .hd button{background:#ede9fe}","html.xl #xCM .b{background:#fff;border:1px solid #ddd6fe}html.xl #xCM .me .b{background:linear-gradient(135deg,#8b5cf6,#6d28d9);border:0}","html.xl #xCM .q{background:#f5f3ff}html.xl #xCM .q b{color:#b45309}html.xl #xCM .rx button{background:#fff;color:#1e1b4b}html.xl #xCM .em{color:#5b21b6}","html.xl #xCI{background:#fff;border-color:#ddd6fe}html.xl #xCI textarea{background:#faf5ff;color:#1e1b4b;border-color:#c4b5fd}html.xl #xCRp{background:#ede9fe}","html.xl #xCA{background:#fff;border-color:#ddd6fe}html.xl #xCA .ac button{background:#f5f3ff}","html.xg #xChat{background:linear-gradient(180deg,#14110a,#0a0a0a)}html.xg #xChat .hd{color:#f5d77a;border-color:rgba(212,175,55,.3)}","html.xg #xCM .me .b{background:linear-gradient(135deg,#f5d77a,#c99a1c);color:#1a1405}html.xg #xCM .q{border-color:#d4af37}html.xg #xCM .rx button.mine{border-color:#d4af37}","html.xg #xCI button{background:linear-gradient(135deg,#f5d77a,#c99a1c);color:#1a1405}html.xg #xCRp{border-color:#d4af37}html.xg #xCI textarea{border-color:rgba(212,175,55,.35)}html.xg #xCA{background:#1d1808;border-color:rgba(212,175,55,.45)}","html.xg.xl #xChat{background:#fffdf5;color:#1c1a14}html.xg.xl #xChat .hd{background:#fff;color:#a16207;border-color:#e6d7a3}html.xg.xl #xCM .b{background:#fff;border-color:#e6d7a3}html.xg.xl #xCM .me .b{background:linear-gradient(135deg,#f5d77a,#c99a1c);color:#1a1405}html.xg.xl #xCI,html.xg.xl #xCA{background:#fff;border-color:#e6d7a3}html.xg.xl #xCI textarea{background:#fffaf0;color:#1c1a14;border-color:#e0cc85}html.xg.xl #xCRp{background:#fbf5df}"].join(`
`),document.head.appendChild(X);var _=[],C={},y={},k=!1,I="",L=null,re=null,u=localStorage.getItem("ttt_chat_seen")||"",de=!1,j=!1,b=!1,A="",G=["#fca5a5","#fdba74","#fde68a","#86efac","#67e8f9","#a5b4fc","#f0abfc","#fda4af"],le=null,c=o("button"),M=o("span");c.id="xCB",c.type="button",c.setAttribute("aria-label","الشات"),M.id="xCD",c.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M21 12a8 8 0 0 1-11.7 7L3 21l2-5.3A8 8 0 1 1 21 12z"/></svg>',c.appendChild(M);var d=o("div");d.id="xChat",d.innerHTML='<div class="hd"><button type="button" id="xCX" aria-label="رجوع">›</button><span>💬 شات الطلاب</span></div><div id="xCM"></div><div id="xCT"></div><div id="xCA"></div><div id="xCRp"><span></span><button type="button" id="xCRx">✕</button></div><div id="xCI"><textarea id="xCTx" rows="1" maxlength="500" placeholder="اكتب رسالة..."></textarea><button type="button" id="xCS" aria-label="إرسال"><svg viewBox="0 0 24 24"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></div>',document.body.appendChild(d);var l=d.querySelector("#xCM"),f=d.querySelector("#xCA"),g=d.querySelector("#xCTx"),S=d.querySelector("#xCRp"),B=d.querySelector("#xCT");try{window.visualViewport.addEventListener("resize",q),window.visualViewport.addEventListener("scroll",q)}catch{}d.querySelector("#xCRx").onclick=function(){L=null,S.classList.remove("on")},l.addEventListener("click",function(e){e.target===l&&f.classList.remove("on")});async function x(){try{var e=await Promise.all([sb.from("chat_messages").select("*").order("created_at",{ascending:!1}).limit(200),sb.from("chat_reactions").select("*").order("created_at",{ascending:!1}).limit(3e3)]);if(e[0].error){j=!1,c.classList.remove("ok");return}j=!0,c.classList.add("ok");var t=(e[0].data||[]).slice().reverse();y={},t.forEach(function(r){y[r.id]=r});var a={};(e[1].data||[]).forEach(function(r){if(y[r.msg_id]){var p=a[r.msg_id]||(a[r.msg_id]={}),s=p[r.emoji]||(p[r.emoji]={n:0,mine:!1});s.n++,r.nickname===h()&&(s.mine=!0)}});var i=t.map(function(r){return r.id}).join(",")+"|"+JSON.stringify(a);_=t,C=a;var n=t.length?t[t.length-1].created_at:"";!u&&n&&(u=n,localStorage.setItem("ttt_chat_seen",u)),b&&(n&&(u=n,localStorage.setItem("ttt_chat_seen",u)),i!==A&&v(!1)),A=i,T()}catch{}}async function U(){var e=g.value.trim();if(e){var t=h();if(!t){m("سجّل اسمك الأول من الصفحة الرئيسية");return}g.value="";var a=L;L=null,S.classList.remove("on");try{var i={nickname:t,dev:J(),body:e};a&&(i.reply_to=a.id);var n=await sb.from("chat_messages").insert(i);if(n&&n.error){g.value=e,m(/rate/.test(n.error.message||"")?"براحة شوية، استنى دقيقة":"مقدرتش أبعت، جرّب تاني");return}await x(),v(!0),l.scrollTop=l.scrollHeight}catch{g.value=e,m("مقدرتش أبعت، جرّب تاني")}}}async function W(e,t){var a=h();if(!a){m("سجّل اسمك الأول");return}try{var i=C[e]&&C[e][t]&&C[e][t].mine;i?await sb.from("chat_reactions").delete().eq("msg_id",e).eq("nickname",a).eq("emoji",t):await sb.from("chat_reactions").insert({msg_id:e,nickname:a,emoji:t}),await x(),v(!1)}catch{}}async function oe(e){try{if(!confirm("تمسح الرسالة دي؟"))return;var t=await sb.from("chat_messages").delete().eq("id",e.id);t&&t.error&&m("مقدرتش أمسح"),await x(),v(!1)}catch{}}async function R(){try{var e=await sb.auth.getSession();k=!!(e&&e.data&&e.data.session&&e.data.session.user&&e.data.session.user.email===te)}catch{k=!1}I=h()}c.onclick=Y,d.querySelector("#xCX").onclick=Z,d.querySelector("#xCS").onclick=U,g.addEventListener("keydown",function(e){e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&(e.preventDefault(),U())});var z=0;setInterval(function(){try{H(),z++,(b?z%4===0:z%20===0||!j&&z%10===0)&&R().then(x)}catch{}},1e3),setTimeout(function(){try{H(),R().then(x)}catch{}},900);try{sb.channel&&sb.channel("xchat").on("postgres_changes",{event:"*",schema:"public",table:"chat_messages"},function(){x()}).on("postgres_changes",{event:"*",schema:"public",table:"chat_reactions"},function(){x()}).subscribe()}catch{}}catch{}})();
;
;
(function(){try{let i=function(r,o,t){var n=document.createElementNS(y,r);for(var a in o)n.setAttribute(a,o[a]);return t&&t.appendChild(n),n},b=function(){if(!document.getElementById("ttt-cd")){var r=i("svg",{id:"ttt-cd","aria-hidden":"true",width:"0",height:"0"}),o=i("defs",{},r),t={G:["#fff7ae","#facc15","#ca8a04"],S:["#ffffff","#d6e6f7","#8097b3"],B:["#e8a77c","#b4552b","#6b2a12"],F:["#bae6fd","#38bdf8","#0369a1"],V:["#ddd6fe","#a78bfa","#6d28d9"]};for(var n in t){var a=i("linearGradient",{id:"tc"+n,x1:"0",y1:"0",x2:"1",y2:"1"},o);i("stop",{offset:"0","stop-color":t[n][0]},a),i("stop",{offset:".55","stop-color":t[n][1]},a),i("stop",{offset:"1","stop-color":t[n][2]},a)}document.body.appendChild(r)}},v=function(r,o){var t=document.createElement("span");t.className="cupb r"+r;var n="url(#tc"+h[r]+")",a=r===1?46:38,c=i("svg",{viewBox:"0 0 32 34",width:a,height:Math.round(a*34/32),"aria-hidden":"true"});i("path",{d:"M8 6H4.5v3a5 5 0 0 0 4.5 5M24 6h3.5v3a5 5 0 0 1-4.5 5",fill:"none",stroke:n,"stroke-width":"2.2","stroke-linecap":"round"},c),i("path",{d:"M7 3h18v9a9 9 0 0 1-18 0z",fill:n,stroke:"rgba(0,0,0,.25)","stroke-width":".8"},c),i("rect",{x:"13.5",y:"20",width:"5",height:"6",fill:n},c),i("rect",{x:"9",y:"26",width:"14",height:"4.5",rx:"1.8",fill:n,stroke:"rgba(0,0,0,.25)","stroke-width":".8"},c),i("path",{class:"sh",d:"M10.5 6v6a5.5 5.5 0 0 0 2.2 4.3",fill:"none",stroke:"#fff","stroke-width":"1.8","stroke-linecap":"round"},c);var e=i("text",{x:"16",y:"13.2","text-anchor":"middle","font-size":"9.5","font-weight":"800",fill:"rgba(30,20,60,.85)","font-family":"inherit"},c);return e.textContent=String(r),r===1&&i("path",{class:"sp",d:"M26 1.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z",fill:"#fff"},c),t.appendChild(c),t},u=function(r,o){var t=document.createElement("span");if(r>3)return t.className="cupb n",t.textContent=String(r),t;if(o&&S)return v(r,o);t.className="cupb r"+r;var n="url(#tc"+h[r]+")",a=o?r===1?48:40:k[r],c=C[r],e=i("svg",{viewBox:"0 0 32 36",width:a,height:Math.round(a*36/32),"aria-hidden":"true"});i("path",{d:"M8.5 1h7l3.5 11-6.5 2.5z",fill:c[0]},e),i("path",{d:"M23.5 1h-7l-3.5 11 6.5 2.5z",fill:c[1]},e),i("path",{d:"M12 1h2.5l3 9-2 .8z",fill:"rgba(255,255,255,.22)"},e),i("circle",{cx:"16",cy:"23",r:"11",fill:n,stroke:"rgba(0,0,0,.28)","stroke-width":".9"},e),i("circle",{cx:"16",cy:"23",r:"8",fill:"none",stroke:"rgba(255,255,255,.55)","stroke-width":"1.1"},e),i("circle",{cx:"16",cy:"23",r:"8",fill:"rgba(0,0,0,.08)"},e),i("path",{class:"sh",d:"M9.2 20.5a8 8 0 0 1 5-5",fill:"none",stroke:"#fff","stroke-width":"1.8","stroke-linecap":"round"},e);var s=i("text",{x:"16",y:"27","text-anchor":"middle","font-size":"11","font-weight":"800",fill:"rgba(30,20,60,.88)","font-family":"inherit"},e);return s.textContent=String(r),r===1&&i("path",{class:"sp",d:"M27 8.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z",fill:"#fff"},e),t.appendChild(e),t},m=function(r){var o=[],t=null,n=0;return r.forEach(function(a,c){var e=a.children[1]?a.children[1].textContent.split("·")[0].trim():"";c>0&&e===t||(n=c+1),o.push(n),t=e}),o},p=function(r){var o=document.getElementById(r);if(!o)return null;var t=[].slice.call(o.querySelectorAll(":scope>.row"));if(!t.length)return null;var n=m(t);return t.forEach(function(a,c){var e=a.children[0];if(e){var s=e.getAttribute("data-nm")||e.textContent.replace(M,""),x=n[c]+"|"+s;e.getAttribute("data-cup")===x&&e.firstChild&&e.firstChild.className&&String(e.firstChild.className).indexOf("cupb")===0||(e.textContent="",e.appendChild(u(n[c],!1)),e.appendChild(document.createTextNode(s)),e.setAttribute("data-cup",x),e.setAttribute("data-nm",s))}}),n},g=function(r){var o=document.getElementById("honorPodium");!o||!r||[].forEach.call(o.querySelectorAll(".pc"),function(t){var n=/p([123])/.exec(t.className);if(n){var a=r[+n[1]-1];if(a&&!(t.getAttribute("data-cup")===String(a)&&t.querySelector(".cupb"))){var c=t.querySelector(".ic,.cupb"),e=u(a,!0);c?t.replaceChild(e,c):t.insertBefore(e,t.firstChild),t.setAttribute("data-cup",String(a))}}})},l=function(){try{b();var r=p("honorList");p("board"),g(r)}catch{}};var E=i,z=b,A=v,B=u,N=m,_=p,F=g,G=l;if(window.__tttCups)return;window.__tttCups=1;var y="http://www.w3.org/2000/svg",w=["#ttt-cd{position:absolute;width:0;height:0;overflow:hidden}",".cupb{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;margin-inline-end:8px;flex:none}",".cupb svg{display:block;overflow:visible}",".cupb.n{width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.1);color:#c4b5fd;font-size:.72rem;font-weight:700}",".cupb .sh{opacity:.55}",".cupb.r1 .sh{animation:cupSh 2.8s ease-in-out infinite}",".cupb.r1 .sp{transform-box:fill-box;transform-origin:center;animation:cupSp 2.8s ease-in-out infinite}",".cupb.r2 .sh{animation:cupSh 4s ease-in-out 1s infinite}","@keyframes cupSh{0%,100%{opacity:.3}50%{opacity:.95}}","@keyframes cupSp{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}","@media (prefers-reduced-motion:reduce){.cupb .sh,.cupb .sp{animation:none!important}.cupb .sp{opacity:1!important}}",".podium .pc .cupb{margin:0 0 4px}"].join(`
`),d=document.createElement("style");d.id="ttt-cups-css",d.textContent=w,document.head.appendChild(d);var h={1:"G",2:"S",3:"B"},C={1:["#dc2626","#991b1b"],2:["#2563eb","#1e40af"],3:["#16a34a","#166534"]},k={1:36,2:32,3:32},S=1,M=/^\s*(\p{Extended_Pictographic}\uFE0F?|\d+\.)\s*/u,f=0;new MutationObserver(function(){f||(f=1,Promise.resolve().then(function(){f=0,l()}))}).observe(document.body,{childList:!0,subtree:!0}),l(),setTimeout(l,400),setTimeout(l,1500)}catch{}})();
;
;
(function(){try{let L=function(t){try{return localStorage.getItem(t)}catch{return null}},m=function(t,e){try{localStorage.setItem(t,e)}catch{}},h=function(t,e){try{var n=JSON.parse(L(t));return n??e}catch{return e}},C=function(){var t=new Date;return t.getFullYear()+"-"+("0"+(t.getMonth()+1)).slice(-2)+"-"+("0"+t.getDate()).slice(-2)},U=function(t){try{return Number(t).toLocaleString("ar-EG")}catch{return String(t)}},_=function(t,e){var n=i.createElement("div");return n.id=t,n.className="xF",n.innerHTML='<div class="sh"><div class="hd"><span></span><button type="button" aria-label="إغلاق">✕</button></div><div class="bd"></div></div>',n.querySelector(".hd span").textContent=e,i.body.appendChild(n),n.querySelector(".hd button").onclick=function(){n.classList.remove("on")},n.addEventListener("click",function(r){r.target===n&&n.classList.remove("on")}),n},b=function(){m("ttt_timer",JSON.stringify(a))},v=function(){return a.acc+(a.start?Math.floor((Date.now()-a.start)/1e3):0)},N=function(){return h("ttt_study_days",{})},I=function(t){if(!(t<60)){var e=N(),n=C();e[n]=(e[n]||0)+Math.floor(t/60),m("ttt_study_days",JSON.stringify(e))}},z=function(t){var e=Math.floor(t/60),n=t%60;return("0"+e).slice(-2)+":"+("0"+n).slice(-2)},j=function(){for(var t=N(),e=t[C()]||0,n=0,r=new Date,l=0;l<7;l++){var c=new Date(r.getFullYear(),r.getMonth(),r.getDate()-l),d=c.getFullYear()+"-"+("0"+(c.getMonth()+1)).slice(-2)+"-"+("0"+c.getDate()).slice(-2);n+=t[d]||0}for(var s=0,u=0;u<400;u++){var o=new Date(r.getFullYear(),r.getMonth(),r.getDate()-u),f=o.getFullYear()+"-"+("0"+(o.getMonth()+1)).slice(-2)+"-"+("0"+o.getDate()).slice(-2);if((t[f]||0)>0)s++;else{if(u>0)break;continue}}return{t:e,w:n,s}},B=function(){M.textContent="";var t=i.createElement("div");t.className="row2",[[25,"٢٥ د"],[45,"٤٥ د"],[60,"٦٠ د"],[0,"حر"]].forEach(function(d){var s=i.createElement("button");s.type="button",s.textContent=d[1],a.target===d[0]&&(s.className="on"),s.onclick=function(){a.start||a.acc||(a.target=d[0],b(),B())},t.appendChild(s)}),M.appendChild(t);var e=i.createElement("div");e.className="ring",e.innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="7"/><circle id="xTR" cx="50" cy="50" r="44" fill="none" stroke="#fbbf24" stroke-width="7" stroke-linecap="round" stroke-dasharray="276.46" stroke-dashoffset="276.46"/></svg><div class="tx"><div class="tm" id="xTT">00:00</div><div class="lb" id="xTL"></div></div>',M.appendChild(e);var n=i.createElement("div");n.className="row2";var r=i.createElement("button");r.type="button",r.className="go",r.id="xTG";var l=i.createElement("button");l.type="button",l.id="xTS",l.textContent="إنهاء وحفظ",r.onclick=function(){a.start?(a.acc=v(),a.start=0):(a.start=Date.now(),k=!1),b(),y()},l.onclick=function(){var d=v();d<60&&d>0&&!confirm("أقل من دقيقة، مش هتتحفظ. تمام؟")||(I(d),a.acc=0,a.start=0,k=!1,b(),y(),E())},n.appendChild(r),n.appendChild(l),M.appendChild(n);var c=i.createElement("div");c.className="st",c.id="xTSt",M.appendChild(c),y(),E()},E=function(){var t=i.getElementById("xTSt");if(t){var e=j();t.innerHTML="",[["النهارده",e.t+" د"],["آخر ٧ أيام",e.w+" د"],["أيام ورا بعض",e.s]].forEach(function(n){var r=i.createElement("div");r.innerHTML="<b></b><span></span>",r.firstChild.textContent=n[1],r.lastChild.textContent=n[0],t.appendChild(r)})}},y=function(){var t=v(),e=a.target*60,n=i.getElementById("xTT");if(n){var r=e?Math.max(0,e-t):t;n.textContent=z(r);var l=i.getElementById("xTR"),c=e?Math.min(1,t/e):t%3600/3600;if(l.setAttribute("stroke-dashoffset",String(276.46*(1-c))),i.getElementById("xTL").textContent=e?a.start?"بتذاكر...":a.acc?"واقف":"جاهز":a.start?"وقت حر":a.acc?"واقف":"وقت حر",i.getElementById("xTG").textContent=a.start?"وقّف":a.acc?"كمّل":"ابدأ",e&&t>=e&&!k){k=!0,a.acc=e,a.start=0,b(),I(e),a.acc=0,b();try{window.__tttBeep&&window.__tttBeep([660,880,1100])}catch{}i.getElementById("xTL").textContent="خلصت وتحفظت ✅",n.textContent="00:00",E();var d=i.getElementById("xTG");d&&(d.textContent="ابدأ")}}},A=function(t){for(var e=5381,n=0;n<t.length;n++)e=(e<<5)+e+t.charCodeAt(n)|0;return Math.abs(e)},H=function(t){return'<svg viewBox="0 0 24 24">'+t+"</svg>"},G=function(){var t=a.start?z(a.target?Math.max(0,a.target*60-v()):v()):"",e=h("ttt_qod",{}),n=e.date===C()&&e.pick!=null?"اتحل ✅":"";return[t,n]},T=function(){var t=i.getElementById("xFT"),e=i.getElementById("xFQ"),n=G();if(t){var r=t.querySelector("small");r&&(r.textContent=n[0])}if(e){var l=e.querySelector("small");l&&(l.textContent=n[1])}},O=function(){var t=i.getElementById("xML");if(!t||i.getElementById("xFT"))return;function e(c,d,s,u){var o=i.createElement("button");o.type="button",o.id=c,o.innerHTML=d;var f=i.createElement("span");f.textContent=s,o.appendChild(f);var x=i.createElement("small");return o.appendChild(x),o.onclick=u,o}var n=e("xFT",Q,"مؤقّت المذاكرة",function(){var c=i.getElementById("xMP");c&&c.classList.remove("on"),B(),F.classList.add("on")}),r=e("xFQ",K,"سؤال اليوم",function(){var c=i.getElementById("xMP");c&&c.classList.remove("on"),Y.classList.add("on"),V()}),l=t.children[1]||null;t.insertBefore(n,l),t.insertBefore(r,l),T()},q=function(){var t=i.getElementById("xML");!t||t.__f||(t.__f=1,new MutationObserver(function(){try{O()}catch{}}).observe(t,{childList:!0}),O())};var X=L,Z=m,$=h,S=C,D=U,tt=_,et=b,nt=v,rt=N,it=I,at=z,ot=j,lt=B,ct=E,dt=y,st=A,ft=H,xt=G,ut=T,gt=O,pt=q;if(window.__tttFeat)return;window.__tttFeat=1;var i=document,R=[".xF{position:fixed;inset:0;z-index:95;display:none;background:rgba(5,4,25,.6);align-items:flex-end;justify-content:center}",".xF.on{display:flex}",".xF .sh{width:100%;max-width:480px;max-height:86dvh;display:flex;flex-direction:column;background:#241b5e;border:1px solid rgba(196,181,253,.35);border-radius:22px 22px 0 0;padding:12px 14px calc(16px + env(safe-area-inset-bottom));color:#f5f3ff;direction:rtl;overflow:auto}",".xF .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-weight:800;font-size:1.05rem;color:#fde68a}",".xF .hd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.1rem;margin:0;padding:0}",".xF .em{color:#c4b5fd;text-align:center;padding:14px 0;font-size:.9rem}",".xF .row2{display:flex;gap:8px;margin:8px 0}",".xF .row2 button{flex:1;margin:0;padding:11px 6px;border:0;border-radius:14px;background:rgba(255,255,255,.09);color:inherit;font-size:.95rem;font-weight:700}",".xF .row2 button.on{background:#fbbf24;color:#1e1b4b}","#xTM .ring{position:relative;width:200px;height:200px;margin:6px auto 4px}","#xTM .ring svg{width:100%;height:100%;transform:rotate(-90deg)}","#xTM .ring .tx{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;direction:ltr}","#xTM .ring .tm{font-size:2.5rem;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.1}","#xTM .ring .lb{font-size:.8rem;color:#c4b5fd;margin-top:2px;direction:rtl}","#xTM .go{background:linear-gradient(135deg,#f59e0b,#fbbf24)!important;color:#1e1b4b!important;font-size:1.05rem!important}","#xTM .st{display:flex;justify-content:space-around;margin-top:10px;background:rgba(255,255,255,.07);border-radius:14px;padding:10px 6px;text-align:center;font-size:.8rem;color:#c4b5fd}","#xTM .st b{display:block;font-size:1.15rem;color:#fde68a}","#xQD .q{font-weight:700;font-size:1.02rem;line-height:1.7;margin:4px 0 10px;direction:ltr;text-align:left;unicode-bidi:plain-text}","#xQD .meta{font-size:.78rem;color:#c4b5fd;margin-bottom:6px}","#xQD .op{display:block;width:100%;margin:0 0 8px;padding:12px 14px;border:0;border-radius:14px;background:rgba(255,255,255,.09);color:inherit;font-size:.98rem;text-align:left;direction:ltr}","#xQD .op.ok{background:#22c55e;color:#052e16}#xQD .op.no{background:#ef4444;color:#fff}","#xQD .res{margin-top:6px;font-weight:700;text-align:center}","#xQD .ex{margin-top:6px;font-size:.88rem;color:#ddd6fe;text-align:center}","html.xl .xF .sh{background:#fff;color:#1e1b4b;border-color:#ddd6fe}html.xl .xF .hd{color:#6d28d9}html.xl .xF .row2 button,html.xl .xF .op{background:#f5f3ff}html.xl .xF .em,html.xl .xF .meta,html.xl #xTM .ring .lb,html.xl #xTM .st{color:#5b21b6}html.xl .xF .hd button{background:#ede9fe}html.xl #xTM .st{background:#f5f3ff}html.xl #xTM .st b{color:#6d28d9}html.xl .xF .row2 button.on{background:#7c3aed;color:#fff}html.xl #xQD .ex{color:#5b21b6}","html.xg .xF .sh{background:#14110a;color:#f7f1df;border-color:rgba(212,175,55,.45)}html.xg .xF .hd{color:#f5d77a}html.xg .xF .row2 button.on{background:#d4af37;color:#1c1a14}html.xg #xTM .st b{color:#f5d77a}"].join(`
`),J=i.createElement("style");J.textContent=R,i.head.appendChild(J);var F=_("xTM","مؤقّت المذاكرة"),M=F.querySelector(".bd"),a=h("ttt_timer",{target:25,acc:0,start:0}),W=null,k=!1;setInterval(function(){try{a.start&&y()}catch{}},1e3),i.addEventListener("visibilitychange",function(){try{!i.hidden&&F.classList.contains("on")&&y()}catch{}});var Y=_("xQD","سؤال اليوم"),g=Y.querySelector(".bd"),p=null;async function V(){g.innerHTML='<div class="em">جاري التحميل...</div>';try{let u=function(o){d.forEach(function(w,P){w.disabled=!0,P===r.answer?w.classList.add("ok"):P===o&&w.classList.add("no")});var f=i.createElement("div");if(f.className="res",f.textContent=o===r.answer?"✅ صح! تعالى بكرة لسؤال جديد":"❌ غلط. الإجابة الصح باللون الأخضر",g.appendChild(f),r.explanation){var x=i.createElement("div");x.className="ex",x.textContent=r.explanation,g.appendChild(x)}};var s=u,t=C(),e=h("ttt_qod",{});if(!p){var n=await sb.from("quiz_questions").select("id,question,options,answer,explanation,subject,lesson").eq("published",!0).order("id",{ascending:!0}).limit(1e3);if(n.error||!n.data)throw 1;p=n.data.filter(function(o){return Array.isArray(o.options)&&o.options.length>=2&&o.answer>=0&&o.answer<o.options.length})}if(!p.length){g.innerHTML='<div class="em">مفيش أسئلة لسه</div>';return}var r=null;e.date===t&&e.qid&&(r=p.filter(function(o){return o.id===e.qid})[0]),r||(r=p[A("qod"+t)%p.length],e={date:t,qid:r.id,pick:null},m("ttt_qod",JSON.stringify(e))),g.textContent="";var l=i.createElement("div");l.className="meta",l.textContent=(r.subject||"")+(r.lesson&&r.lesson!=="عام"?" · "+r.lesson:""),g.appendChild(l);var c=i.createElement("div");c.className="q",c.textContent=r.question,g.appendChild(c);var d=[];r.options.forEach(function(o,f){var x=i.createElement("button");x.type="button",x.className="op",x.textContent=String(o),x.onclick=function(){if(e.pick==null){e.pick=f,m("ttt_qod",JSON.stringify(e));var w=h("ttt_qod_hist",{});w[t]=f===r.answer?1:0,m("ttt_qod_hist",JSON.stringify(w)),u(f),T()}},d.push(x),g.appendChild(x)}),e.pick!=null&&u(e.pick)}catch{g.innerHTML='<div class="em">مقدرتش أحمّل السؤال، جرّب تاني</div>'}}var Q=H('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'),K=H('<path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/><circle cx="12" cy="12" r="9"/>');setInterval(function(){try{q(),T()}catch{}},1e3)}catch{}})();
;
(function(){try{let h=function(){try{return localStorage.getItem("ttt_dev")||""}catch{return""}},k=function(){try{return typeof nick<"u"&&nick?nick:""}catch{return""}},b=function(e,n){var t=a.createElement("div");return t.id=e,t.className="xG",t.innerHTML='<div class="sh"><div class="hd"><span></span><button type="button" aria-label="إغلاق">✕</button></div><div class="bd"></div></div>',t.querySelector(".hd span").textContent=n,a.body.appendChild(t),t.querySelector(".hd button").onclick=function(){t.classList.remove("on")},t.addEventListener("click",function(i){i.target===t&&t.classList.remove("on")}),t},r=function(e,n,t){var i=a.createElement(e);return n&&(i.className=n),t!=null&&(i.textContent=t),i},m=function(e){return'<svg viewBox="0 0 24 24">'+e+"</svg>"},v=function(){var e=a.getElementById("xMP");e&&e.classList.remove("on")},g=function(){var e=a.getElementById("xML");if(!e||a.getElementById("xFC"))return;function n(l,s,x,f){var o=a.createElement("button");o.type="button",o.id=l,o.innerHTML=s;var u=a.createElement("span");return u.textContent=x,o.appendChild(u),o.onclick=f,o}var t=n("xFC",z,"التعليقات",function(){v();try{window.showFb()}catch{}}),i=n("xFP",E,"ملفي (نبذة عني)",function(){v(),M()}),p=e.children[1]||null;e.insertBefore(t,p),e.insertBefore(i,p)},L=function(){var e=a.getElementById("xML");!e||e.__g||(e.__g=1,new MutationObserver(function(){try{g()}catch{}}).observe(e,{childList:!0}),g())};var q=h,S=k,F=b,O=r,j=m,H=v,N=g,T=L;if(window.__tttM2)return;window.__tttM2=1;var a=document,_=[".xG{position:fixed;inset:0;z-index:96;display:none;background:rgba(5,4,25,.6);align-items:flex-end;justify-content:center}",".xG.on{display:flex}",".xG .sh{width:100%;max-width:480px;max-height:86dvh;overflow:auto;background:#241b5e;border:1px solid rgba(196,181,253,.35);border-radius:22px 22px 0 0;padding:12px 14px calc(16px + env(safe-area-inset-bottom));color:#f5f3ff;direction:rtl}",".xG .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-weight:800;font-size:1.05rem;color:#fde68a}",".xG .hd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.1rem;margin:0;padding:0}",".xG .nm{text-align:center;font-weight:800;font-size:1.15rem;margin:4px 0 8px}",".xG .bio{background:rgba(255,255,255,.08);border-radius:14px;padding:12px;line-height:1.8;text-align:center;min-height:44px;white-space:pre-wrap;word-break:break-word}",".xG .em{color:#c4b5fd;text-align:center;padding:10px 0;font-size:.9rem}",".xG textarea{width:100%;box-sizing:border-box;min-height:96px;border-radius:14px;border:1px solid rgba(196,181,253,.35);background:rgba(255,255,255,.08);color:inherit;padding:10px;font:inherit;resize:none;direction:rtl}",".xG .ct{font-size:.78rem;color:#c4b5fd;text-align:left;direction:ltr;margin:2px 0 8px}",".xG .sv{width:100%;margin:0;padding:12px;border:0;border-radius:14px;background:linear-gradient(135deg,#f59e0b,#fbbf24);color:#1e1b4b;font-weight:800;font-size:1rem}",".xG .sv:disabled{opacity:.6}",".xG .ms{text-align:center;margin-top:8px;font-size:.88rem;min-height:1.2em}","html.xl .xG .sh{background:#fff;color:#1e1b4b;border-color:#ddd6fe}html.xl .xG .hd{color:#6d28d9}html.xl .xG .bio,html.xl .xG textarea{background:#f5f3ff}html.xl .xG .hd button{background:#ede9fe}html.xl .xG .em,html.xl .xG .ct{color:#5b21b6}","html.xg .xG .sh{background:#14110a;color:#f7f1df;border-color:rgba(212,175,55,.45)}html.xg .xG .hd{color:#f5d77a}","#plist li>span:first-child{cursor:pointer;text-decoration:underline dotted;text-underline-offset:4px}"].join(`
`),y=a.createElement("style");y.textContent=_,a.head.appendChild(y);async function G(e){var n=await sb.from("student_profiles").select("bio").eq("nickname",e).limit(1);return n.error?null:n.data&&n.data[0]&&n.data[0].bio||""}var C=b("xPM","ملفي"),d=C.querySelector(".bd");async function M(){C.classList.add("on"),d.textContent="";var e=k();if(!e){d.appendChild(r("div","em","ادخل باسمك الأول"));return}d.appendChild(r("div","nm",e)),d.appendChild(r("div","em","جاري التحميل..."));var n=null;try{n=await G(e)}catch{}if(d.textContent="",d.appendChild(r("div","nm",e)),n===null){d.appendChild(r("div","em","النبذة لسه متفعّلتش"));return}var t=r("textarea");t.maxLength=160,t.placeholder="اكتب نبذة عنك (لحد 160 حرف)",t.value=n;var i=r("div","ct");function p(){i.textContent=t.value.length+" / 160"}p(),t.oninput=p;var l=r("button","sv","حفظ");l.type="button";var s=r("div","ms");l.onclick=async function(){l.disabled=!0,s.textContent="";try{var x=h();if(x.length<16){s.textContent="افتح التطبيق من نفس الجهاز وجرّب تاني",l.disabled=!1;return}try{await sb.rpc("bind_device",{nick:e,tok:x})}catch{}var f=await sb.rpc("save_student_profile",{p_nickname:e,p_bio:t.value,p_tok:x}),o=f&&f.data;s.textContent=f&&f.error?"مقدرتش أحفظ، جرّب تاني":o==="ok"?"اتحفظت ✅":o==="denied"?"الاسم ده مربوط بجهاز تاني":o==="missing"?"ابدأ مذاكرة الأول وبعدين احفظ":"مقدرتش أحفظ، جرّب تاني"}catch{s.textContent="مقدرتش أحفظ، جرّب تاني"}l.disabled=!1},d.appendChild(t),d.appendChild(i),d.appendChild(l),d.appendChild(s)}var w=b("xVM","نبذة"),c=w.querySelector(".bd");async function I(e){w.classList.add("on"),c.textContent="",c.appendChild(r("div","nm",e)),c.appendChild(r("div","em","جاري التحميل..."));var n=null;try{n=await G(e)}catch{}c.textContent="",c.appendChild(r("div","nm",e)),n===null?c.appendChild(r("div","em","النبذة لسه متفعّلتش")):n?c.appendChild(r("div","bio",n)):c.appendChild(r("div","em","مكتبش نبذة لسه"))}a.addEventListener("click",function(e){try{var n=e.target;if(!n||!n.closest)return;var t=n.closest("#plist li>span:first-child");if(!t)return;var i=(t.textContent||"").trim();if(!i||i.indexOf("كمان")>-1&&i.indexOf("و ")===0)return;I(i)}catch{}});var z=m('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),E=m('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>');setInterval(function(){try{L()}catch{}},1e3)}catch{}})();
;
(function(){try{let e=function(){try{m.forEach(function(r){var a=t.querySelector(r);a&&!a.classList.contains("nm")&&a.classList.add("nm")});var n=t.getElementById("qIcon");n&&n.maxLength<16&&(n.maxLength=16)}catch{}};var c=e;if(window.__tttEmoji)return;window.__tttEmoji=1;var t=document,i='"Tajawal",system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif',o=t.createElement("style");o.id="ttt-emoji-font",o.textContent="body *:not(h1.brand):not(.brand):not(svg):not(svg *){font-family:"+i+"}input,textarea,button,select,option{font-family:"+i+"}",t.head.appendChild(o);var m=["#xNL","#xNP","#xNC","#xQD","#xVM","#xPM"];e(),new MutationObserver(e).observe(t.documentElement,{childList:!0,subtree:!0})}catch{}})();
;
(function(){try{let n=function(e){return a.getElementById(e)},x=function(){return quizList[quizIdx]},y=function(){try{var e=x();if(!e||c[e.id])return;var t=d[e.id];quizAnswered&&t!==void 0&&(c[e.id]={pick:t,ok:t===e.answer})}catch{}},m=function(){for(var e=[],t=0;t<quizList.length;t++)c[quizList[t].id]||e.push(t);return e},f=function(e){y(),quizIdx=e,s=!1,renderQuiz()},p=function(){var e=n("quizPlay");if(e){var t=n("xQS");if(!t){t=a.createElement("div"),t.id="xQS";var i=n("quizQ");i.parentNode.insertBefore(t,i)}t.textContent="",quizList.forEach(function(r,l){var u=a.createElement("i");u.textContent=String(l+1);var o=c[r.id];l===quizIdx&&quizIdx<quizList.length&&quizAnswered&&d[r.id]!==void 0&&!o&&(o={ok:d[r.id]===r.answer}),o?u.className=o.ok?"ok":"no":(l<quizIdx||quizIdx>=quizList.length)&&(u.className="sk"),l===quizIdx&&(u.className+=" cur"),u.onclick=function(){f(l)},t.appendChild(u)});var i=t.querySelector(".cur");if(i&&i.scrollIntoView)try{t.scrollLeft=i.offsetLeft-t.clientWidth/2}catch{}}},z=function(){var e=n("xQN");if(!e){e=a.createElement("div"),e.id="xQN";var t=a.createElement("button");t.type="button",t.className="ghost",t.id="xQP",t.textContent="السابق";var i=a.createElement("button");i.type="button",i.className="ghost",i.id="xQK",i.textContent="تخطّي",t.onclick=function(){quizIdx>0&&f(quizIdx-1)},i.onclick=function(){quizIdx<quizList.length&&f(quizIdx+1)},e.appendChild(t),e.appendChild(i),n("quizNext").parentNode.appendChild(e)}var r=x();n("xQP").disabled=quizIdx<=0;var l=!r||quizAnswered;n("xQK").style.display=r&&!l?"":"none",n("xQN").style.display=r?"flex":"none"};var b=n,k=x,w=y,N=m,L=f,C=p,I=z;if(window.__tttQN||(window.__tttQN=1,typeof renderQuiz!="function"||typeof nextQ!="function"||typeof startLesson!="function"))return;var a=document,c={},d={},s=!1,g=a.createElement("style");g.textContent="#xQN{display:flex;gap:8px;margin-top:10px}#xQN button{flex:1;margin:0;padding:10px 6px;font-size:.95rem}#xQN button:disabled{opacity:.4}#xQS{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:4px 2px 8px;margin-bottom:6px;direction:rtl;-webkit-overflow-scrolling:touch;scrollbar-width:none}#xQS::-webkit-scrollbar{display:none}#xQS i{flex:none;min-width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:.8rem;font-weight:700;background:rgba(255,255,255,.1);color:#c4b5fd;border:1px solid transparent}#xQS i.ok{background:#16a34a;color:#fff}#xQS i.no{background:#dc2626;color:#fff}#xQS i.sk{border-color:#fbbf24;color:#fde68a}#xQS i.cur{outline:2px solid #fbbf24;outline-offset:1px}html.xl #xQS i{background:#ede9fe;color:#5b21b6}html.xl #xQS i.ok{background:#16a34a;color:#fff}html.xl #xQS i.no{background:#dc2626;color:#fff}html.xl #xQS i.sk{color:#92400e;border-color:#f59e0b}",a.head.appendChild(g);var q=renderQuiz;renderQuiz=function(){try{if(quizIdx>=quizList.length&&!s){var e=m();if(e.length){n("quizScore").textContent=subjScore(),n("quizOpts").innerHTML="",n("quizExp").textContent="",n("quizNext").classList.add("hidden"),quizAnswered=!1,n("quizQ").textContent="وصلت لآخر الأسئلة. فاضل "+e.length+" سؤال متخطّي.";var t=a.createElement("button");t.className="amber",t.textContent="حلّ المتخطّي",t.onclick=function(){f(e[0])};var i=a.createElement("button");i.className="ghost",i.textContent="إنهاء من غير حلّهم",i.onclick=function(){s=!0,renderQuiz()},n("quizOpts").appendChild(t),n("quizOpts").appendChild(i),p(),z();return}}}catch{}q.apply(this,arguments);try{var r=x();if(r){var l=n("quizOpts").querySelectorAll("button");l.forEach(function(o,h){o.addEventListener("click",function(){!quizAnswered&&!c[r.id]&&(d[r.id]=h)})});var u=c[r.id];u&&(quizAnswered=!0,l.forEach(function(o,h){o.disabled=!0,o.onclick=null,h===r.answer?(o.style.background="#22c55e",o.style.color="#052e16"):h===u.pick&&(o.style.background="#ef4444",o.style.color="#fff")}),n("quizExp").textContent=(u.ok?"✅ صح. ":"❌ غلط. ")+(r.explanation||""),n("quizNext").classList.remove("hidden"))}p(),z()}catch{}};var Q=nextQ;nextQ=function(){return y(),Q.apply(this,arguments)};var v=startLesson;startLesson=function(){return c={},d={},s=!1,v.apply(this,arguments)},setInterval(function(){try{n("quizPlay")&&!n("quizPlay").classList.contains("hidden")&&quizIdx<quizList.length&&(p(),z())}catch{}},700)}catch{}})();
;
// إشعارات خارج التطبيق (OneSignal). لو الـApp ID لسه مش متحط الملف مبيعملش حاجة.
(function(){
try{
var APP_ID='d4900855-0b92-449c-af43-2822d39dd9a0';
if(!APP_ID||APP_ID.indexOf('PUT_')===0||window.__tttOS)return;window.__tttOS=1;
var D=document,OS=null,ready=false;
var isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
window.OneSignalDeferred=window.OneSignalDeferred||[];
OneSignalDeferred.push(function(O){
try{Promise.resolve(O.init({appId:APP_ID,notifyButton:{enable:false},serviceWorkerPath:'OneSignalSDKWorker.js'})).then(function(){OS=O;ready=true;paint();
try{O.Notifications.addEventListener('permissionChange',paint)}catch(e){}}).catch(function(){})}catch(e){}});
var sdkLoaded=false;
function loadSdk(){if(sdkLoaded)return;sdkLoaded=true;try{var s=D.createElement('script');s.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';s.defer=true;D.head.appendChild(s)}catch(e){}}
/* المكتبة بتتحمّل بس لو الإشعارات مفعّلة فعلًا (أو لما الطالب يدوس «فعّل الإشعارات»). */
try{if(('Notification' in window)&&Notification.permission==='granted')setTimeout(loadSdk,2500);}catch(e){}
function state(){
if(!('Notification' in window))return isIOS&&!standalone?'ios':'no';
if(Notification.permission==='denied')return 'denied';
if(Notification.permission==='granted')return 'on';
return isIOS&&!standalone?'ios':'off'}
function label(){var s=state();return s==='on'?'الإشعارات شغّالة ✓':s==='denied'?'الإشعارات مقفولة (من إعدادات المتصفح)':s==='ios'?'فعّل الإشعارات (ضيف التطبيق للشاشة الرئيسية)':s==='no'?'الإشعارات مش مدعومة هنا':'فعّل الإشعارات'}
function paint(){try{var b=D.getElementById('xOS');if(b){var sp=b.querySelector('span');if(sp)sp.textContent=label()}}catch(e){}}
function tap(){
var s=state();
if(s==='ios'){alert('على الآيفون: افتح الموقع في Safari، اضغط زر المشاركة، اختار "إضافة إلى الشاشة الرئيسية"، افتح التطبيق من الأيقونة، وبعدين اضغط فعّل الإشعارات.');return}
if(s==='denied'){alert('الإشعارات مقفولة. افتح إعدادات المتصفح أو التطبيق وسمح بالإشعارات للموقع.');return}
if(s==='on'||s==='no'){paint();return}
loadSdk();var n=0;var iv=setInterval(function(){n++;
if(ready&&OS){clearInterval(iv);try{OS.Notifications.requestPermission().then(paint).catch(paint)}catch(e){}return}
if(n>20){clearInterval(iv);alert('استنى ثواني وجرّب تاني.')}},300);}
function add(){var L=D.getElementById('xML');if(!L||D.getElementById('xOS'))return;
var b=D.createElement('button');b.type='button';b.id='xOS';
b.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>';
var s=D.createElement('span');s.textContent=label();b.appendChild(s);b.onclick=tap;
var ref=D.getElementById('xFP');L.insertBefore(b,ref?ref.nextSibling:(L.children[1]||null))}
function watch(){var L=D.getElementById('xML');if(!L||L.__os)return;L.__os=1;new MutationObserver(function(){try{add()}catch(e){}}).observe(L,{childList:true});add()}
setInterval(function(){try{watch()}catch(e){}},1000);
}catch(e){}
})();
;
// إصلاح الأسئلة: لون الإجابة (أخضر للصح، أحمر للغلط) + علامة ✕ جنب الغلط و✓ جنب الصح + لو مفيش تفسير للسؤال يتكتب نص الإجابة الصح.
(function(){try{
if(window.__tttQF)return;window.__tttQF=1;
var D=document,s=D.createElement('style');
s.textContent='#quizOpts button[style*="34, 197, 94"],#quizOpts button[style*="239, 68, 68"]{display:flex!important;align-items:center;justify-content:space-between;gap:10px}'+
'#quizOpts button[style*="34, 197, 94"]{background:#22c55e!important;color:#052e16!important}'+
'#quizOpts button[style*="239, 68, 68"]{background:#ef4444!important;color:#fff!important}'+
'#quizOpts button[style*="34, 197, 94"]::after{content:"\\2713";font-weight:900;font-size:1.2em;flex:none}'+
'#quizOpts button[style*="239, 68, 68"]::after{content:"\\2715";font-weight:900;font-size:1.2em;flex:none}'+
'#quizExp{white-space:pre-line}';
D.head.appendChild(s);
var busy=false;
function fix(){
if(busy)return;var e=D.getElementById('quizExp');if(!e)return;
var t=(e.textContent||'').trim();
if(t!=='✅ صح.'&&t!=='❌ غلط.')return;
try{var q=quizList[quizIdx];if(!q||!Array.isArray(q.options))return;var a=q.options[q.answer];if(a==null)return;
busy=true;e.textContent=t+'\nالإجابة الصح: '+a;
}catch(x){}
setTimeout(function(){busy=false},0)}
function watch(){var e=D.getElementById('quizExp');if(!e||e.__qf)return;e.__qf=1;new MutationObserver(fix).observe(e,{childList:true,characterData:true,subtree:true})}
setInterval(function(){try{watch()}catch(e){}},1000);watch();
}catch(e){}})();
;
/* ttt-a.js — الجزء الأول: الحسابات (تسجيل الدخول والباسورد) + لوحة أدمن الحسابات
   ملف واحد مجمّع من ملفين مختبرين، كل جزء محمي لوحده: لو جزء حصله خطأ التاني يكمل عادي. */
/* account.js: يوزر وكلمة سر للطلاب (ملف جديد، مفيش تعديل في الملفات القديمة)
   الرجوع: امسح سطر <script src="account.js..."> من index.html */
(function(){
try{
  if(window.__tttAcct) return; window.__tttAcct = 1;
  var LS = localStorage;
  function $(id){ return document.getElementById(id); }
  function devTok(){
    var k = LS.getItem('ttt_dev');
    if(!k || k.length < 16){
      var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      k = Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join('');
      LS.setItem('ttt_dev', k);
    }
    return k;
  }
  var MSG = {
    bad_nick: 'الاسم لازم يكون من 2 لـ 30 حرف',
    bad_user: 'اليوزر: حروف إنجليزي وأرقام و _ و . بس، من 3 لـ 20',
    bad_pass: 'كلمة السر لازم 6 حروف أو أرقام على الأقل',
    user_taken: 'اليوزر ده مستخدم، جرّب غيره',
    nick_has_account: 'الاسم ده له حساب بالفعل، سجّل دخول',
    taken: 'الاسم ده مستخدم من جهاز تاني. لو ده اسمك سجّل دخول، ولو معندكش حساب كلّم مصطفى',
    limit: 'جهازك حجز أسماء كتير، كلّم مصطفى',
    blocked: 'الحساب ده موقوف دلوقتي، كلّم مصطفى',
    denied: 'الجهاز ده مش مربوط بالاسم ده، سجّل دخول',
    has_account: 'الاسم ده له حساب بالفعل',
    bad: 'اليوزر أو كلمة السر غلط',
    err: 'حصلت مشكلة في الاتصال، جرّب تاني'
  };
  var css = [
    '.acb{text-align:right}',
    '.acb .tabs2{display:flex;gap:6px;margin-bottom:12px;background:rgba(255,255,255,.07);border-radius:14px;padding:4px}',
    '.acb .tabs2 button{flex:1;margin:0;padding:10px 4px;font-size:1rem;border-radius:11px;background:transparent;color:#c4b5fd;box-shadow:none}',
    '.acb .tabs2 button.on{background:#fff;color:#3b1d8f}',
    '.acb label{display:block;font-size:.85rem;color:#c4b5fd;margin:8px 4px 4px}',
    '.acb input{margin:0;text-align:right;padding:12px;font-size:1rem}',
    '.acb input.ltr{direction:ltr;text-align:left}',
    '.acb .pw{position:relative}',
    '.acb .pw button{position:absolute;left:6px;top:50%;transform:translateY(-50%);width:auto;margin:0;padding:6px 10px;font-size:.8rem;background:rgba(255,255,255,.12);color:#e9e5ff;border-radius:9px}',
    '.acb .pw input{padding-left:64px}',
    '.acb .hint{font-size:.78rem;color:#a99bd8;margin:4px 4px 0}',
    '.acb .err{color:#fca5a5;font-size:.9rem;text-align:center;min-height:20px;margin-top:8px}',
    '.acb .go{margin-top:10px}',
    '#acctOv{position:fixed;inset:0;z-index:99990;background:rgba(8,4,28,.72);display:flex;align-items:center;justify-content:center;padding:14px}',
    '#acctOv .bx{width:100%;max-width:420px;max-height:92vh;overflow:auto;background:linear-gradient(#2c1a78,#1a0f4a);border:1px solid rgba(255,255,255,.18);border-radius:20px;padding:18px}',
    '#acctOv h3{color:#fbbf24;margin-bottom:6px;text-align:center}',
    '#acctOv p{font-size:.92rem;color:#ddd6fe;text-align:center;margin-bottom:6px}',
    '#acctBlk{position:fixed;inset:0;z-index:99999;background:#150d38;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center}',
    '#acctBlk .bx{max-width:360px}#acctBlk h2{color:#fca5a5;margin-bottom:10px}#acctBlk p{color:#ddd6fe;margin-bottom:8px}'
  ].join('\n');
  function addCss(){ if($('acctCss')) return; var st = document.createElement('style'); st.id = 'acctCss'; st.textContent = css; document.head.appendChild(st); }

  function pwField(id, label, auto){
    return '<label>' + label + '</label><div class="pw"><input id="' + id + '" type="password" maxlength="64" autocomplete="' + auto + '" autocapitalize="none"><button type="button" data-eye="' + id + '">إظهار</button></div>';
  }
  function wireEyes(root){
    [].forEach.call(root.querySelectorAll('[data-eye]'), function(b){
      b.onclick = function(){ var i = $(b.getAttribute('data-eye')); var s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? 'إخفاء' : 'إظهار'; };
    });
  }
  function rpc(n, a){ return sb.rpc(n, a).then(function(r){ return r; }, function(e){ return { error: e }; }); }
  function val(id){ var e = $(id); return e ? e.value : ''; }
  function setErr(msg){ var e = $('acErr'); if(e) e.textContent = msg || ''; }

  // ===== شاشة الاسم: حساب جديد / تسجيل دخول =====
  var tab = 'new';
  function render(){
    var box = $('acctBox'); if(!box) return;
    var h = '<div class="tabs2"><button type="button" data-t="new" class="' + (tab === 'new' ? 'on' : '') + '">حساب جديد</button><button type="button" data-t="in" class="' + (tab === 'in' ? 'on' : '') + '">تسجيل دخول</button></div>';
    if(tab === 'new'){
      h += '<label>اسمك اللي هيظهر لزمايلك</label><input id="acNick" maxlength="20" placeholder="مثال: أحمد" autocomplete="nickname">'
        + '<label>اليوزر (إنجليزي)</label><input id="acUser" class="ltr" maxlength="20" placeholder="ahmed_1" autocapitalize="none" autocorrect="off" autocomplete="username">'
        + '<div class="hint">حروف إنجليزي وأرقام و _ و . بس (3 لـ 20)</div>'
        + pwField('acPass', 'كلمة السر', 'new-password')
        + pwField('acPass2', 'اكتب كلمة السر تاني', 'new-password')
        + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">يلا بينا</button>';
    } else {
      h += '<label>اليوزر</label><input id="acUser" class="ltr" maxlength="20" placeholder="ahmed_1" autocapitalize="none" autocorrect="off" autocomplete="username">'
        + pwField('acPass', 'كلمة السر', 'current-password')
        + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">دخول</button>'
        + '<div class="hint" style="text-align:center;margin-top:8px">نسيت كلمة السر؟ كلّم مصطفى وهيديك واحدة مؤقتة</div>';
    }
    box.innerHTML = h;
    [].forEach.call(box.querySelectorAll('.tabs2 button'), function(b){ b.onclick = function(){ tab = b.getAttribute('data-t'); render(); }; });
    wireEyes(box);
    $('acGo').onclick = tab === 'new' ? doSignup : doLogin;
    var last = tab === 'new' ? 'acPass2' : 'acPass';
    $(last).onkeydown = function(e){ if(e.key === 'Enter') $('acGo').click(); };
  }
  var busy = false;
  async function doSignup(){
    if(busy) return;
    var nk = val('acNick').trim(), u = val('acUser').trim().toLowerCase(), p = val('acPass'), p2 = val('acPass2');
    if(nk.length < 2) return setErr(MSG.bad_nick);
    if(!/^[a-z0-9_.]{3,20}$/.test(u)) return setErr(MSG.bad_user);
    if(p.length < 6) return setErr(MSG.bad_pass);
    if(p !== p2) return setErr('كلمتين السر مش زي بعض');
    busy = true; setErr(''); $('acGo').disabled = true;
    var r = await rpc('acct_signup', { nick: nk, uname: u, pass: p, tok: devTok() });
    busy = false; $('acGo').disabled = false;
    if(r.error || typeof r.data !== 'string') return setErr(MSG.err);
    if(r.data !== 'ok') return setErr(MSG[r.data] || MSG.err);
    LS.setItem('ttt_acct', u); LS.setItem('ttt_epoch', '0'); LS.setItem('ttt_acct_done', '1');
    $('nickInput').value = nk;
    window.saveNick();
  }
  async function doLogin(){
    if(busy) return;
    var u = val('acUser').trim().toLowerCase(), p = val('acPass');
    if(!u || !p) return setErr('اكتب اليوزر وكلمة السر');
    busy = true; setErr(''); $('acGo').disabled = true;
    var r = await rpc('acct_login', { uname: u, pass: p, tok: devTok() });
    busy = false; $('acGo').disabled = false;
    var d = r && r.data;
    if(r.error || !d || typeof d !== 'object') return setErr(MSG.err);
    if(d.r === 'ok'){
      LS.setItem('ttt_nick', d.nick); LS.setItem('ttt_bound', d.nick); LS.setItem('ttt_acct', d.user); LS.setItem('ttt_epoch', String(d.epoch || 0)); LS.setItem('ttt_acct_done', '1');
      location.reload(); return;
    }
    if(d.r === 'locked') return setErr('محاولات غلط كتير، استنى ' + (d.wait_min || 10) + ' دقيقة وجرّب');
    if(d.r === 'must_change') return mustChange(u, p);
    setErr(MSG[d.r] || MSG.err);
  }
  function mustChange(u, oldp){
    var box = $('acctBox');
    box.innerHTML = '<p style="text-align:center;margin-bottom:6px">كلمة السر دي مؤقتة، اختار كلمة سر جديدة</p>'
      + pwField('acN1', 'كلمة السر الجديدة', 'new-password') + pwField('acN2', 'اكتبها تاني', 'new-password')
      + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">احفظ وادخل</button>';
    wireEyes(box);
    $('acGo').onclick = async function(){
      var a = val('acN1'), b = val('acN2');
      if(a.length < 6) return setErr(MSG.bad_pass);
      if(a !== b) return setErr('كلمتين السر مش زي بعض');
      $('acGo').disabled = true;
      var r = await rpc('acct_change_pass', { uname: u, old_pass: oldp, new_pass: a });
      $('acGo').disabled = false;
      if(r.error || r.data !== 'ok') return setErr(MSG[r.data] || MSG.err);
      tab = 'in'; render(); $('acUser').value = u; $('acPass').value = a; $('acGo').click();
    };
  }
  function installEntry(){
    var ns = $('nameScreen'); if(!ns || $('acctBox')) return;
    [].forEach.call(ns.children, function(c){ c.style.display = 'none'; });
    var box = document.createElement('div'); box.id = 'acctBox'; box.className = 'acb'; ns.appendChild(box);
    render();
  }

  // ===== كارت للطالب القديم: اختار يوزر وكلمة سر =====
  function closeOv(){ var o = $('acctOv'); if(o) o.remove(); }
  function openSetCard(){
    if($('acctOv')) return;
    var o = document.createElement('div'); o.id = 'acctOv';
    o.innerHTML = '<div class="bx acb" id="acctBox2"><h3>أمّن حسابك</h3><p>اختار يوزر وكلمة سر، وكده تقدر تدخل من أي موبايل وبياناتك ترجعلك.</p>'
      + '<label>اليوزر (إنجليزي)</label><input id="acUser" class="ltr" maxlength="20" placeholder="ahmed_1" autocapitalize="none" autocorrect="off" autocomplete="username">'
      + '<div class="hint">حروف إنجليزي وأرقام و _ و . بس (3 لـ 20)</div>'
      + pwField('acPass', 'كلمة السر (6 على الأقل)', 'new-password') + pwField('acPass2', 'اكتبها تاني', 'new-password')
      + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">احفظ</button>'
      + '<button class="ghost" id="acLater" type="button" style="margin-top:8px">بعدين</button></div>';
    document.body.appendChild(o);
    wireEyes(o);
    $('acLater').onclick = function(){ LS.setItem('ttt_acct_snz', String(Date.now() + 2 * 86400000)); closeOv(); };
    $('acGo').onclick = async function(){
      var u = val('acUser').trim().toLowerCase(), p = val('acPass'), p2 = val('acPass2');
      if(!/^[a-z0-9_.]{3,20}$/.test(u)) return setErr(MSG.bad_user);
      if(p.length < 6) return setErr(MSG.bad_pass);
      if(p !== p2) return setErr('كلمتين السر مش زي بعض');
      $('acGo').disabled = true;
      var r = await rpc('acct_set', { nick: LS.getItem('ttt_nick') || '', uname: u, pass: p, tok: devTok() });
      $('acGo').disabled = false;
      if(r.error || typeof r.data !== 'string') return setErr(MSG.err);
      if(r.data !== 'ok') return setErr(MSG[r.data] || MSG.err);
      LS.setItem('ttt_acct', u); LS.setItem('ttt_epoch', '0'); LS.setItem('ttt_acct_done', '1');
      o.querySelector('.bx').innerHTML = '<h3>تم ✅</h3><p>اليوزر بتاعك: <b dir="ltr">' + u + '</b><br>احفظه وكلمة السر كويس.</p><button class="join go" type="button" id="acOk">تمام</button>';
      $('acOk').onclick = closeOv;
    };
  }
  window.tttAcct = { open: openSetCard };

  // ===== الموقوف + الخروج الإجباري + آخر ظهور =====
  var blockedNow = false;
  function showBlocked(d){
    blockedNow = true;
    var o = $('acctBlk');
    var until = d.until ? ('لحد ' + new Date(d.until).toLocaleString('ar-EG')) : 'لحد ما مصطفى يفتحه';
    var html = '<div class="bx"><h2>الحساب موقوف</h2><p>' + until + '</p>' + (d.reason ? '<p>' + String(d.reason).replace(/[<>&]/g, '') + '</p>' : '') + '<button class="join" type="button" id="acRe">تحديث</button></div>';
    if(!o){ o = document.createElement('div'); o.id = 'acctBlk'; document.body.appendChild(o); }
    o.innerHTML = html;
    $('acRe').onclick = function(){ checkStatus(); };
  }
  function hideBlocked(){ blockedNow = false; var o = $('acctBlk'); if(o) o.remove(); }
  function clearLocal(){
    ['ttt_nick','ttt_bound','ttt_tracked','ttt_acct','ttt_epoch'].forEach(function(k){ LS.removeItem(k); });
  }
  var checking = false, cardShown = false;
  async function checkStatus(){
    if(checking) return; var n = LS.getItem('ttt_nick'); if(!n) return;
    checking = true;
    try{
      var r = await rpc('acct_status', { nick: n, tok: devTok() });
      var d = r && r.data; if(r.error || !d || !d.bound) return;
      if(d.blocked) showBlocked(d); else if(blockedNow) hideBlocked();
      if(d.has){
        var le = LS.getItem('ttt_epoch');
        if(le !== null && String(d.epoch) !== le){ clearLocal(); location.reload(); return; }
        if(le === null){ LS.setItem('ttt_epoch', String(d.epoch)); LS.setItem('ttt_acct', d.user || ''); }
      } else if(!cardShown && !d.blocked){
        var snz = parseInt(LS.getItem('ttt_acct_snz') || '0', 10);
        if(Date.now() > snz && $('nameScreen') && $('nameScreen').classList.contains('hidden')){ cardShown = true; openSetCard(); }
      }
    } catch(e) {} finally { checking = false; }
  }
  // منع الدخول/الإجابة وهو موقوف (واجهة بس، السيرفر بيمنع كمان)
  try{
    var _jc = window.joinCamp;
    if(typeof _jc === 'function') window.joinCamp = joinCamp = async function(){ if(blockedNow) return; return _jc.apply(this, arguments); };
  }catch(e){}
  try{
    var _pa = window.pickAns;
    if(typeof _pa === 'function') window.pickAns = pickAns = async function(){ if(blockedNow) return; return _pa.apply(this, arguments); };
  }catch(e){}

  // ===== التشغيل: بس لو دوال السيرفر موجودة (لو الـSQL لسه ما اتنفذش، التطبيق يفضل زي ما هو) =====
  async function start(){
    var p = await rpc('acct_check_username', { u: 'abc' });
    if(p.error || typeof p.data !== 'string') return;   // الدوال مش موجودة: مفيش أي تغيير
    window.__tttAcctOn = 1; addCss();
    // الشاشة الأولى
    var tryInstall = function(){ var ns = $('nameScreen'); if(ns && !ns.classList.contains('hidden')) installEntry(); };
    tryInstall();
    new MutationObserver(tryInstall).observe($('nameScreen'), { attributes: true, attributeFilter: ['class'] });
    setTimeout(checkStatus, 4000);
    setInterval(function(){ if(!document.hidden) checkStatus(); }, 90000);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(checkStatus, 500); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}catch(e){}
})();


/* ============================================================
   الجزء ٢ من الملف: لوحة أدمن الحسابات
   ============================================================ */

/* admin-accounts.js: تبويب "الحسابات" في لوحة الأدمن (ملف جديد، مفيش تعديل في اللوحة القديمة)
   الرجوع: امسح سطر <script src="admin-accounts.js..."> من index.html */
(function(){
try{
  if(window.__tttAdmAcc) return; window.__tttAdmAcc = 1;
  function $(id){ return document.getElementById(id); }
  function h(tag, props, kids){
    var e = document.createElement(tag);
    if(props) for(var k in props){
      if(k === 'cls') e.className = props[k];
      else if(k === 'text') e.textContent = props[k];
      else if(k.slice(0, 2) === 'on') e[k] = props[k];
      else e.setAttribute(k, props[k]);
    }
    (kids || []).forEach(function(c){ if(c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var css = [
    '#adminScreen[data-tab="acc"]>.card[data-grp]:not([data-grp="acc"]){display:none!important}',
    '#adminScreen[data-tab="acc"]>.card:not([data-grp]),#adminScreen[data-tab="acc"]>button{display:none!important}',
    '#accCard{padding:12px!important}',
    '#accCard .cnt{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}',
    '#accCard .cnt div{background:rgba(255,255,255,.08);border-radius:12px;padding:8px 2px;text-align:center;font-size:.72rem;color:#c4b5fd}',
    '#accCard .cnt b{display:block;font-size:1.25rem;color:#fff}',
    '#accCard input.s{margin:0 0 8px;padding:10px;font-size:.95rem;text-align:right}',
    '#accCard .chips{display:flex;gap:6px;overflow-x:auto;margin-bottom:8px;padding-bottom:2px}',
    'button.accb{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:auto;margin:0;padding:9px 14px;font-size:.84rem;font-weight:700;line-height:1.2;border-radius:13px;white-space:nowrap;color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);cursor:pointer;transition:transform .12s ease,box-shadow .2s ease,background .2s ease,filter .2s ease;-webkit-tap-highlight-color:transparent;box-shadow:0 2px 6px rgba(0,0,0,.18)}',
    '.accb svg{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.accb:active{transform:scale(.95);filter:brightness(.92)}',
    '@media (hover:hover){.accb:hover{transform:translateY(-1px);filter:brightness(1.12);box-shadow:0 6px 14px rgba(0,0,0,.28)}}',
    'button.accb.pri{background:linear-gradient(180deg,#fcd34d,#f59e0b);color:#2a1773;border-color:transparent}',
    'button.accb.ok{background:rgba(34,197,94,.2);border-color:rgba(34,197,94,.5);color:#bbf7d0}',
    'button.accb.dng{background:rgba(239,68,68,.18);border-color:rgba(239,68,68,.5);color:#fecaca}',
    'button.accb.dng.solid{background:linear-gradient(180deg,#f87171,#dc2626);color:#fff;border-color:transparent}',
    '.accb:disabled{opacity:.5}',
    '#accCard .chips .accb{padding:7px 13px;box-shadow:none;border-radius:20px}',
    '#accCard .chips .accb.on{background:#fff;color:#3b1d8f;border-color:#fff}',
    '#accCard .bar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
    '#accCard .grp{display:flex;gap:8px;flex-wrap:wrap;padding:10px;border-radius:15px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)}',
    '#accCard .grp .accb{flex:1 1 140px}',
    '#accCard .grp.danger{border-color:rgba(239,68,68,.35);background:rgba(239,68,68,.07)}',
    '#accDlg{position:fixed;inset:0;z-index:99995;background:rgba(8,4,28,.7);display:flex;align-items:center;justify-content:center;padding:18px;animation:accFade .15s ease}',
    '#accDlg .bx{width:100%;max-width:340px;background:linear-gradient(#2c1a78,#1a0f4a);border:1px solid rgba(255,255,255,.2);border-radius:20px;padding:18px;text-align:center;animation:accPop .18s ease}',
    '#accDlg .ic{width:46px;height:46px;border-radius:50%;margin:0 auto 10px;display:flex;align-items:center;justify-content:center;background:rgba(251,191,36,.18);color:#fbbf24}',
    '#accDlg .ic.dng{background:rgba(239,68,68,.2);color:#fca5a5}#accDlg .ic svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '#accDlg p{font-size:.95rem;color:#f1f0ff;margin-bottom:14px;line-height:1.7}',
    '#accDlg .row2{display:flex;gap:8px}#accDlg .row2 .accb{flex:1}',
    '@keyframes accFade{from{opacity:0}to{opacity:1}}@keyframes accPop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}',
    '#accList{max-height:44vh;overflow:auto;-webkit-overflow-scrolling:touch}',
    '#accList .it{display:flex;align-items:center;gap:8px;padding:8px;margin-bottom:6px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}',
    '#accList .it input{width:20px;height:20px;margin:0;flex:none}',
    '#accList .av{width:34px;height:34px;flex:none;border-radius:50%;background:linear-gradient(135deg,#8b6df0,#4a2aa8);display:flex;align-items:center;justify-content:center;font-weight:800}',
    '#accList .nm{flex:1;min-width:0;cursor:pointer}#accList .nm b{display:block;font-size:.92rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#accList .nm small{color:#b9acea;font-size:.74rem}#accList .nm small.u{direction:ltr;display:inline-block}',
    '.accTag{font-size:.7rem;padding:2px 8px;border-radius:9px;font-weight:700;white-space:nowrap}',
    '.accTag.ok{background:rgba(34,197,94,.2);color:#86efac}.accTag.no{background:rgba(148,163,184,.22);color:#cbd5e1}.accTag.bl{background:rgba(239,68,68,.22);color:#fca5a5}.accTag.lk{background:rgba(251,191,36,.2);color:#fde68a}',
    '#accProf .top{display:flex;align-items:center;gap:10px;margin-bottom:10px}',
    '#accProf .av2{width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#8b6df0,#4a2aa8);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.3rem;flex:none}',
    '#accProf .top h3{margin:0;font-size:1.1rem}#accProf .top .u{direction:ltr;display:inline-block;color:#c4b5fd;font-size:.85rem}',
    '#accProf .grid2{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}',
    '#accProf .grid2 div{background:rgba(255,255,255,.08);border-radius:11px;padding:7px 2px;text-align:center;font-size:.68rem;color:#c4b5fd}',
    '#accProf .grid2 b{display:block;font-size:1.05rem;color:#fff}',
    '#accProf .sec2{font-size:.8rem;color:#fbbf24;font-weight:800;margin:12px 2px 6px}',

    '#accProf .sub2{display:flex;align-items:center;gap:8px;font-size:.78rem;margin-bottom:5px;color:#ddd6fe}',
    '#accProf .sub2 .bar2{flex:1;height:7px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden}#accProf .sub2 .bar2 i{display:block;height:100%;background:#fbbf24}',
    '#accProf .info{font-size:.8rem;color:#ddd6fe;line-height:1.9}',
    '#accProf select,#accProf input.s{margin:0;padding:9px;font-size:.85rem;width:auto;flex:1;min-width:0;border-radius:12px}',
    '#accTemp{margin-top:8px;padding:10px;border-radius:12px;background:rgba(251,191,36,.14);border:1px dashed #fbbf24;text-align:center;font-size:.85rem}',
    '#accTemp b{display:block;direction:ltr;font-size:1.5rem;letter-spacing:2px;color:#fff;margin:4px 0}'
  ].join('\n');

  var IC = {
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    out: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    ok: '<path d="M5 13l4 4L19 7"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    ref: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
    list: '<path d="M4 6l2 2 3-3M4 14l2 2 3-3M13 7h7M13 15h7"/>',
    back: '<path d="M9 5l7 7-7 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    all: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>'
  };
  function svg(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }
  // زر عصري: نص + أيقونة + نوع (pri / ok / dng / solid)
  function btn(text, icon, kind, fn){
    var b = h('button', { type: 'button', cls: 'accb' + (kind ? ' ' + kind : '') });
    b.innerHTML = (icon ? svg(icon) : '') + '<span></span>'; b.lastChild.textContent = text;
    if(fn) b.onclick = fn;
    return b;
  }
  // نافذة تأكيد (بدل confirm العادي)
  function ask(msg, okText, danger){
    return new Promise(function(res){
      var o = h('div', { id: 'accDlg' });
      var ic = h('div', { cls: 'ic' + (danger ? ' dng' : '') }); ic.innerHTML = svg(danger ? 'warn' : 'ok');
      var yes = btn(okText || 'تمام', danger ? 'trash' : 'ok', danger ? 'dng solid' : 'pri', function(){ o.remove(); res(true); });
      var no = btn('إلغاء', 'x', '', function(){ o.remove(); res(false); });
      o.appendChild(h('div', { cls: 'bx' }, [ic, h('p', { text: msg }), h('div', { cls: 'row2' }, [no, yes])]));
      o.onclick = function(e){ if(e.target === o){ o.remove(); res(false); } };
      document.body.appendChild(o);
    });
  }
  function askIn(msg, def, okText, ltr){
    return new Promise(function(res){
      var o = h('div', { id: 'accDlg' });
      var inp = h('input', { cls: 's', value: def || '' }); inp.style.cssText = 'margin:0 0 12px;text-align:' + (ltr ? 'left;direction:ltr' : 'right');
      var yes = btn(okText || 'تمام', 'ok', 'pri', function(){ o.remove(); res(inp.value); });
      var no = btn('إلغاء', 'x', '', function(){ o.remove(); res(null); });
      o.appendChild(h('div', { cls: 'bx' }, [h('p', { text: msg }), inp, h('div', { cls: 'row2' }, [no, yes])]));
      o.onclick = function(e){ if(e.target === o){ o.remove(); res(null); } };
      inp.onkeydown = function(e){ if(e.key === 'Enter') yes.click(); };
      document.body.appendChild(o); setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 50);
    });
  }
  var rows = [], filt = 'all', q = '', sel = {}, selMode = false, loaded = false, loading = false;
  var KEY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-inline-start:4px"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/></svg>';

  function ago(t){
    if(!t) return 'لسه ما ظهرش';
    var m = Math.floor((Date.now() - new Date(t).getTime()) / 60000);
    if(m < 2) return 'دلوقتي';
    if(m < 60) return 'من ' + m + ' د';
    if(m < 1440) return 'من ' + Math.floor(m / 60) + ' س';
    return 'من ' + Math.floor(m / 1440) + ' يوم';
  }
  function dt(t){ return t ? new Date(t).toLocaleDateString('ar-EG') : '—'; }
  function online(r){ return r.seen && (Date.now() - new Date(r.seen).getTime()) < 5 * 60000; }
  function tagFor(r){
    if(r.blocked) return h('span', { cls: 'accTag bl', text: 'موقوف' });
    if(r.locked) return h('span', { cls: 'accTag lk', text: 'مقفول مؤقتاً' });
    if(r.user) return h('span', { cls: 'accTag ok', text: 'له حساب' });
    return h('span', { cls: 'accTag no', text: 'من غير حساب' });
  }
  async function call(n, a){
    var r = await sb.rpc(n, a || {});
    if(r.error) throw new Error(r.error.message || 'error');
    return r.data;
  }
  function note(msg){
    try{
      var t = $('accToast'); if(t) t.remove();
      t = h('div', { id: 'accToast', text: msg });
      t.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:99996;max-width:86vw;background:#fff;color:#2a1773;padding:11px 18px;border-radius:14px;font-weight:700;font-size:.9rem;box-shadow:0 8px 24px rgba(0,0,0,.4);animation:accPop .18s ease';
      document.body.appendChild(t); setTimeout(function(){ if(t.parentNode) t.remove(); }, 2800);
    }catch(e){ alert(msg); }
  }

  // ===== الصفحة الرئيسية للقسم =====
  function build(){
    var s = $('adminScreen'); if(!s || $('accCard')) return;
    var st = h('style'); st.textContent = css; document.head.appendChild(st);
    var card = h('div', { cls: 'card', id: 'accCard', 'data-grp': 'acc' });
    card.appendChild(h('h3', { cls: 'sec', text: 'الحسابات' }));
    card.appendChild(h('div', { id: 'accMain' }));
    card.appendChild(h('div', { id: 'accProf', style: 'display:none' }));
    var tabs = $('adminTabs');
    s.insertBefore(card, tabs ? tabs.nextSibling : s.firstChild);
  }
  function addTab(){
    var tabs = $('adminTabs'); if(!tabs || tabs.querySelector('[data-t="acc"]')) return;
    var b = h('button', { 'data-t': 'acc' });
    b.innerHTML = KEY + ' الحسابات';
    b.onclick = function(){
      $('adminScreen').setAttribute('data-tab', 'acc');
      [].forEach.call(tabs.children, function(x){ x.classList.toggle('on', x === b); });
      open();
    };
    tabs.appendChild(b);
  }
  async function open(){
    build();
    if(loading) return; loading = true;
    try{
      var d = await call('admin_acct_list');
      if(d && d.denied){ $('accMain').textContent = 'الصفحة دي للأدمن بس'; return; }
      rows = d || []; loaded = true; showList();
    } catch(e){
      $('accMain').textContent = 'مش قادر أحمّل الحسابات. اتأكد إنك نفّذت ملف الـSQL رقم 32 وإنك داخل بحساب الأدمن.';
    } finally { loading = false; }
  }
  function counts(){
    var c = { all: rows.length, acc: 0, no: 0, bl: 0, on: 0 };
    rows.forEach(function(r){ if(r.user) c.acc++; else c.no++; if(r.blocked) c.bl++; if(online(r)) c.on++; });
    return c;
  }
  function visible(){
    return rows.filter(function(r){
      if(filt === 'acc' && !r.user) return false;
      if(filt === 'no' && r.user) return false;
      if(filt === 'bl' && !r.blocked) return false;
      if(filt === 'on' && !online(r)) return false;
      if(q){ var t = (r.nick + ' ' + (r.user || '')).toLowerCase(); if(t.indexOf(q) < 0) return false; }
      return true;
    });
  }
  function showList(){
    $('accProf').style.display = 'none'; var m = $('accMain'); m.style.display = ''; m.textContent = '';
    var c = counts();
    m.appendChild(h('div', { cls: 'cnt' }, [
      h('div', null, [h('b', { text: String(c.all) }), 'الكل']),
      h('div', null, [h('b', { text: String(c.acc) }), 'له حساب']),
      h('div', null, [h('b', { text: String(c.no) }), 'من غير']),
      h('div', null, [h('b', { text: String(c.on) }), 'أونلاين'])
    ]));
    var inp = h('input', { cls: 's', placeholder: 'ابحث بالاسم أو اليوزر', value: q });
    inp.oninput = function(){ q = inp.value.trim().toLowerCase(); drawList(); };
    m.appendChild(inp);
    var chips = h('div', { cls: 'chips' });
    [['all', 'الكل'], ['acc', 'له حساب'], ['no', 'من غير حساب'], ['bl', 'موقوف'], ['on', 'أونلاين']].forEach(function(f){
      var b = btn(f[1], null, filt === f[0] ? 'on' : '');
      b.onclick = function(){ filt = f[0]; [].forEach.call(chips.children, function(x){ x.classList.remove('on'); }); b.classList.add('on'); drawList(); };
      chips.appendChild(b);
    });
    m.appendChild(chips);
    var bar = h('div', { cls: 'bar', id: 'accBar' });
    m.appendChild(bar);
    m.appendChild(h('div', { id: 'accList' }));
    drawBar(); drawList();
  }
  function selected(){ return Object.keys(sel).filter(function(k){ return sel[k]; }); }
  function drawBar(){
    var bar = $('accBar'); if(!bar) return; bar.textContent = '';
    var mk = function(t, ic, cls, fn){ bar.appendChild(btn(t, ic, cls, fn)); };
    if(!selMode){
      mk('تحديد', 'list', '', function(){ selMode = true; sel = {}; drawBar(); drawList(); });
      mk('تصدير CSV', 'dl', '', exportCsv);
      mk('تحديث', 'ref', '', function(){ open(); });
    } else {
      mk('الكل', 'all', '', function(){ visible().forEach(function(r){ sel[r.nick] = true; }); drawBar(); drawList(); });
      mk('إلغاء', 'x', '', function(){ selMode = false; sel = {}; drawBar(); drawList(); });
      var n = selected().length;
      bar.appendChild(h('span', { text: n + ' متحدد', style: 'align-self:center;font-size:.8rem;color:#fde68a' }));
      mk('إيقاف', 'ban', 'dng', function(){ bulk('block'); });
      mk('فتح الإيقاف', 'ok', 'ok', function(){ bulk('unblock'); });
      mk('خروج إجباري', 'out', '', function(){ bulk('logout'); });
      mk('فك الربط', 'link', '', function(){ bulk('unbind'); });
      mk('فتح القفل', 'unlock', '', function(){ bulk('unlock'); });
    }
  }
  function drawList(){
    var L = $('accList'); if(!L) return; L.textContent = '';
    var v = visible();
    if(!v.length){ L.appendChild(h('div', { cls: 'sub', text: 'مفيش نتايج', style: 'text-align:center;padding:10px' })); return; }
    v.forEach(function(r){
      var it = h('div', { cls: 'it' });
      if(selMode){
        var cb = h('input', { type: 'checkbox' }); cb.checked = !!sel[r.nick];
        cb.onchange = function(){ sel[r.nick] = cb.checked; drawBar(); };
        it.appendChild(cb);
      }
      it.appendChild(h('div', { cls: 'av', text: (r.nick || '?').trim().charAt(0) }));
      var nm = h('div', { cls: 'nm' }, [
        h('b', { text: r.nick }),
        h('small', { cls: 'u', text: r.user ? '@' + r.user : '—' }), ' ',
        h('small', { text: '· ' + (online(r) ? 'أونلاين' : ago(r.seen)) })
      ]);
      nm.onclick = function(){ if(selMode){ sel[r.nick] = !sel[r.nick]; drawBar(); drawList(); } else openProfile(r.nick); };
      it.appendChild(nm); it.appendChild(tagFor(r));
      L.appendChild(it);
    });
  }
  async function bulk(act){
    var ns = selected(); if(!ns.length) return note('حدد طلاب الأول');
    var hours = null, why = null;
    var names = { block: 'إيقاف', unblock: 'فتح الإيقاف عن', logout: 'خروج إجباري لـ', unbind: 'فك ربط', unlock: 'فتح قفل' };
    if(act === 'block'){
      var hh = await askIn('مدة الإيقاف بالساعات (سيبها فاضية = لحد ما تفتحه):', '24', 'كمّل', true); if(hh === null) return;
      hours = parseInt(hh, 10); if(!(hours > 0)) hours = null;
      why = (await askIn('السبب (بيظهر للطالب، اختياري):', '', 'تمام')) || null;
    }
    if(!(await ask(names[act] + ' ' + ns.length + ' طالب؟', 'تأكيد', act === 'block'))) return;
    try{
      var n = await call('admin_acct_bulk', { act: act, nicks: ns, hours: hours, why: why });
      note(n < 0 ? 'مش مسموح' : 'تم ✅ (' + n + ')');
      selMode = false; sel = {}; await open();
    } catch(e){ note('حصلت مشكلة: ' + e.message); }
  }
  function exportCsv(){
    var v = visible();
    var esc = function(x){ x = x == null ? '' : String(x); return '"' + x.replace(/"/g, '""') + '"'; };
    var lines = [['الاسم', 'اليوزر', 'الحالة', 'تاريخ الإنشاء', 'آخر ظهور', 'الإجابات', 'الدقائق'].map(esc).join(',')];
    v.forEach(function(r){
      lines.push([r.nick, r.user || '', r.blocked ? 'موقوف' : (r.user ? 'له حساب' : 'من غير حساب'), r.created || '', r.seen || '', r.answers || 0, r.minutes == null ? '' : r.minutes].map(esc).join(','));
    });
    var csv = '\ufeff' + lines.join('\n');
    try{
      var a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'accounts.csv' });
      document.body.appendChild(a); a.click(); a.remove();
    } catch(e){}
    try{ if(navigator.clipboard) navigator.clipboard.writeText(csv).then(function(){ note('اتحمّل ملف accounts.csv واتنسخت القايمة كمان ✅'); }, function(){}); }catch(e){}
  }

  // ===== ملف الطالب =====
  async function openProfile(nick){
    var P = $('accProf'); $('accMain').style.display = 'none'; P.style.display = ''; P.textContent = 'بحمّل...';
    try{
      var d = await call('admin_acct_profile', { n: nick });
      if(!d || d.denied || !d.exists){ P.textContent = 'مش لاقي الطالب'; return; }
      drawProfile(d);
    } catch(e){ P.textContent = 'حصلت مشكلة: ' + e.message; }
  }
  function drawProfile(d){
    var P = $('accProf'); P.textContent = '';
    var back = btn('رجوع للقايمة', 'back', '', function(){ open(); }); back.style.marginBottom = '10px';
    P.appendChild(back);
    var tags = h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:4px' }, [tagFor(d)]);
    if(d.must_change) tags.appendChild(h('span', { cls: 'accTag lk', text: 'لسه هيغيّر الباسورد المؤقت' }));
    tags.appendChild(h('span', { cls: 'accTag ' + (d.bound ? 'ok' : 'no'), text: d.bound ? 'مربوط بجهاز' : 'غير مربوط' }));
    P.appendChild(h('div', { cls: 'top' }, [
      h('div', { cls: 'av2', text: d.nick.trim().charAt(0) }),
      h('div', null, [h('h3', { text: d.nick }), h('span', { cls: 'u', text: d.user ? '@' + d.user : 'من غير يوزر' }), tags])
    ]));
    if(d.blocked) P.appendChild(h('div', { cls: 'info', style: 'color:#fca5a5', text: 'موقوف ' + (d.b_until ? 'لحد ' + new Date(d.b_until).toLocaleString('ar-EG') : 'لحد ما تفتحه') + (d.b_reason ? ' | ' + d.b_reason : '') }));
    var pct = d.answers ? Math.round(100 * d.correct / d.answers) : 0;
    var cell = function(v, l){ return h('div', null, [h('b', { text: v == null ? '—' : String(v) }), l]); };
    P.appendChild(h('div', { cls: 'grid2' }, [
      cell(d.points, 'نقاط'), cell(d.minutes, 'دقايق مذاكرة'), cell(d.camps, 'معسكرات'),
      cell(d.streak, 'ستريك حالي'), cell(d.best, 'أحسن ستريك'), cell(d.answers, 'إجابات'),
      cell(d.correct, 'صح'), cell(d.answers ? pct + '%' : '—', 'نسبة الصح'), cell(online(d) ? 'دلوقتي' : ago(d.seen), 'آخر ظهور')
    ]));
    P.appendChild(h('div', { cls: 'info', text: 'تاريخ الحساب: ' + dt(d.created) + ' | آخر دخول بالباسورد: ' + dt(d.login) + ' | آخر مذاكرة: ' + (d.last_study || '—') }));
    if(d.subjects && d.subjects.length){
      P.appendChild(h('div', { cls: 'sec2', text: 'الأسئلة حسب المادة' }));
      d.subjects.slice(0, 8).forEach(function(s){
        var p = s.n ? Math.round(100 * s.ok / s.n) : 0;
        P.appendChild(h('div', { cls: 'sub2' }, [h('span', { text: s.s + ' (' + s.ok + '/' + s.n + ')', style: 'min-width:120px' }), h('div', { cls: 'bar2' }, [h('i', { style: 'width:' + p + '%' })]), h('span', { text: p + '%' })]));
      });
    }
    var act = function(title, btns, dng){ P.appendChild(h('div', { cls: 'sec2', text: title })); var r = h('div', { cls: 'grp' + (dng ? ' danger' : '') }); btns.forEach(function(b){ r.appendChild(b); }); P.appendChild(r); };
    var B = function(t, fn, kind, icon){ return btn(t, icon, kind, fn); };
    var done = function(msg){ if(msg) note(msg); return openProfile(d.nick); };
    var fail = function(e){ note('حصلت مشكلة: ' + (e && e.message ? e.message : e)); };
    var simple = function(actName, okMsg){ return async function(){ try{ await call('admin_acct_bulk', { act: actName, nicks: [d.nick] }); done(okMsg || 'تم ✅'); }catch(e){ fail(e); } }; };
    act('الاسم واليوزر', [
      B('تغيير الاسم الظاهر', async function(){
        var nn = ((await askIn('الاسم الظاهر الجديد (البيانات بتتنقل معاه):', d.nick, 'غيّر')) || '').trim(); if(!nn || nn === d.nick) return;
        try{ var r = await call('admin_acct_rename', { old_nick: d.nick, new_nick: nn });
          if(r === 'ok'){ rows = []; d.nick = nn; return done('تم تغيير الاسم ✅'); }
          note(r === 'exists' ? 'الاسم ده مستخدم' : r === 'bad' ? 'الاسم لازم من 2 لـ 30 حرف' : 'ما اتغيّرش: ' + r);
        } catch(e){ fail(e); }
      }, '', 'edit'),
      d.user ? B('تغيير اليوزر', async function(){
        var u = ((await askIn('اليوزر الجديد (إنجليزي، 3 لـ 20):', d.user, 'غيّر', true)) || '').trim().toLowerCase(); if(!u || u === d.user) return;
        try{ var r = await call('admin_acct_set_username', { n: d.nick, u: u });
          if(r === 'ok') return done('تم ✅'); note(r === 'user_taken' ? 'اليوزر ده مستخدم' : r === 'bad_user' ? 'اليوزر: حروف إنجليزي وأرقام و _ و . بس' : 'ما اتغيّرش: ' + r);
        } catch(e){ fail(e); }
      }, '', 'user') : null
    ].filter(Boolean));
    if(d.user){
      act('كلمة السر', [
        B('باسورد مؤقت جديد', async function(){
          if(!(await ask('تعمل باسورد مؤقت لـ "' + d.nick + '"؟ الباسورد القديم هيبطل.', 'اعمله', true))) return;
          try{ var r = await call('admin_acct_reset', { n: d.nick });
            if(r && r.indexOf('ok:') === 0){
              var t = r.slice(3), box = $('accTemp') || h('div', { id: 'accTemp' });
              box.textContent = ''; box.appendChild(h('span', { text: 'الباسورد المؤقت (بيظهر مرة واحدة، ابعته للطالب):' })); box.appendChild(h('b', { text: t }));
              var cp = btn('نسخ', 'copy', 'pri', function(){ try{ navigator.clipboard.writeText(t); cp.lastChild.textContent = 'اتنسخ'; }catch(e){} }); cp.style.margin = '0 auto';
              box.appendChild(cp); P.insertBefore(box, P.children[2]);
            } else note('ما اتعملش: ' + r);
          } catch(e){ fail(e); }
        }, 'pri', 'key'),
        d.locked ? B('فتح القفل', simple('unlock'), 'ok', 'unlock') : null
      ].filter(Boolean));
    }
    act('الجهاز', [
      B('فك الربط (لو غيّر موبايله)', async function(){ if(!(await ask('تفك ربط "' + d.nick + '" بجهازه؟', 'فك الربط', false))) return; simple('unbind')(); }, '', 'link'),
      d.user ? B('خروج إجباري من كل الأجهزة', async function(){ if(!(await ask('تطلّع "' + d.nick + '" من جهازه؟ هيدخل تاني بالباسورد.', 'اطلّعه', true))) return; simple('logout')(); }, '', 'out') : null
    ].filter(Boolean));
    if(d.blocked){
      act('الإيقاف', [B('فتح الإيقاف', simple('unblock'), 'ok', 'ok')]);
    } else {
      P.appendChild(h('div', { cls: 'sec2', text: 'إيقاف الطالب' }));
      var sel2 = h('select'); [['1', 'ساعة'], ['24', 'يوم'], ['168', 'أسبوع'], ['0', 'لحد ما أفتحه']].forEach(function(o){ sel2.appendChild(h('option', { value: o[0], text: o[1] })); });
      sel2.value = '24';
      var why = h('input', { cls: 's', placeholder: 'السبب (بيظهر له)' });
      var bb = btn('إيقاف', 'ban', 'dng', async function(){
        if(!(await ask('توقف "' + d.nick + '"؟ مش هيقدر يجاوب ولا يبعت ولا يدخل معسكر.', 'أوقفه', true))) return;
        try{ await call('admin_acct_bulk', { act: 'block', nicks: [d.nick], hours: parseInt(sel2.value, 10) || null, why: why.value || null }); done('تم الإيقاف ✅'); } catch(e){ fail(e); }
      });
      sel2.style.flex = '1 1 90px'; why.style.flex = '2 1 140px'; bb.style.flex = '1 1 100%'; P.appendChild(h('div', { cls: 'grp', style: 'align-items:center' }, [sel2, why, bb]));
    }
    var danger = [];
    if(d.user) danger.push(B('حذف الحساب بس', async function(){ if(!(await ask('تمسح يوزر وباسورد "' + d.nick + '" بس؟ بياناته وتقدمه بيفضلوا.', 'امسح الحساب', true))) return; try{ await call('admin_acct_delete', { n: d.nick }); done('تم ✅'); }catch(e){ fail(e); } }, 'dng', 'trash'));
    danger.push(B('حذف الطالب نهائياً', async function(){
      if(!(await ask('تحذف "' + d.nick + '" نهائياً بكل بياناته؟ مفيش رجوع.', 'احذف نهائياً', true))) return;
      try{ var r = await call('admin_remove_member', { nick_to_remove: d.nick }); if(r === 'ok'){ note('اتحذف'); open(); } else note('ما اتحذفش: ' + r); } catch(e){ fail(e); }
    }, 'dng solid', 'trash'));
    act('خطر', danger, true);
  }

  // التشغيل: التبويب يتضاف أول ما شريط الأدمن يظهر
  function tick(){ try{ if($('adminTabs')){ build(); addTab(); } }catch(e){} }
  new MutationObserver(tick).observe(document.body, { childList: true, subtree: true });
  tick();
}catch(e){}
})();
;
/* account-entry.js: زر دائم «أنشئ يوزر وكلمة سر» فوق شاشة المعسكر لأي طالب لسه ماعملش حساب.
   بيشتغل بس لو نظام الحسابات شغال (account.js + الـSQL). مفيش تعديل في أي ملف قديم.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function(){
try{
  if(window.__tttAcctEntry) return; window.__tttAcctEntry = 1;
  var LS = localStorage;
  function $(id){ return document.getElementById(id); }
  var CSS = '#acctEntry{width:100%;margin:0 0 10px;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;border:2px solid #fbbf24;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:right;font-family:inherit;box-shadow:0 4px 14px rgba(124,58,237,.35);box-sizing:border-box}'
    + '#acctEntry .ic{font-size:22px;flex:none}'
    + '#acctEntry .tx{flex:1}'
    + '#acctEntry .t1{font-weight:800;font-size:15px}'
    + '#acctEntry .t2{font-size:12px;opacity:.92;margin-top:2px}'
    + '#acctEntry:active{transform:scale(.98)}';
  function addCss(){ var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  function devTok(){
    var k = LS.getItem('ttt_dev');
    if(!k || k.length < 16){
      var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      k = Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join('');
      LS.setItem('ttt_dev', k);
    }
    return k;
  }
  function makeBtn(){
    var b = document.createElement('button'); b.id = 'acctEntry'; b.type = 'button';
    b.innerHTML = '<span class="ic">&#128272;</span><span class="tx"><div class="t1">أنشئ يوزر وكلمة سر</div><div class="t2">أمّن حسابك عشان تدخل من أي موبايل وبياناتك ترجعلك</div></span>';
    b.onclick = function(){ if(window.tttAcct && window.tttAcct.open) window.tttAcct.open(); };
    return b;
  }
  var bound = false, hasAcct = false;
  function place(){
    var cs = $('campScreen'); if(!cs) return;
    var show = !!(bound && !hasAcct && LS.getItem('ttt_nick'));
    var b = $('acctEntry');
    if(show && !b){ b = makeBtn(); cs.insertBefore(b, cs.firstChild); }
    else if(!show && b){ b.remove(); }
  }
  async function refresh(){
    var n = LS.getItem('ttt_nick');
    if(!n){ bound = false; hasAcct = false; place(); return; }
    try{
      var r = await sb.rpc('acct_status', { nick: n, tok: devTok() });
      var d = r && r.data;
      if(r.error || !d) return;
      bound = !!d.bound; hasAcct = !!d.has;
      place();
    }catch(e){}
  }
  var tries = 0;
  function start(){
    if(!window.__tttAcctOn){ if(++tries < 20) setTimeout(start, 1000); return; } // نظام الحسابات مش شغال: الزر مش هيظهر ومفيش أي تغيير
    addCss();
    refresh();
    setInterval(refresh, 60000);
    var hadOv = false;
    new MutationObserver(function(){
      var o = !!$('acctOv');
      if(hadOv && !o){ hadOv = false; setTimeout(refresh, 800); } // اتقفل الكارت: حدّث الحالة (لو عمل حساب الزر يختفي)
      else hadOv = o;
    }).observe(document.body, { childList: true });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}catch(e){}
})();
;
/* ttt-pack.js — حزمة واحدة فيها كل الإضافات الجديدة (ملف واحد + سطر واحد في index.html)
   لتشغيل/إيقاف أي جزء: غيّر 1 إلى 0 قدامه في السطر اللي تحت ده بس، واحفظ الملف.
   1 = شغال، 0 = مقفول. مفيش أي حاجة تانية محتاجة تعديل.
   الرجوع الكامل: امسح سطر السكريبت بتاع الملف ده من index.html */
window.TTT_PACK = { grid:1, nav:1, badge:1, acct:1, ticker:1 };

/* ===== شبكة المواد في شاشة الأسئلة (quiz-grid.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.grid){
/* quiz-grid.js — شبكة مواد الأسئلة زي شاشة الملازم (ملف جديد مستقل، لا يعدّل أي ملف موجود)
   بيحوّل قائمة المواد في شاشة الأسئلة من كروت عريضة لمربعات (تايلز) بنفس شكل الملازم:
   أيقونة كبيرة + اسم المادة + سطر تقدّم صغير + شريط تقدّم رفيع تحت.
   لا يمس عرض الأسئلة نفسه ولا الدروس ولا أي شاشة تانية، والضغط على المادة يفتح دروسها زي الأول. */
(function () {
  try {
    if (window.__quizGridLoaded) return;
    window.__quizGridLoaded = true;

    var css = [
      /* الشبكة نفسها: 3 أعمدة زي الملازم بالظبط */
      '#subjList{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:10px;align-content:start}',
      /* التايل: نفس تدرّج وحواف مربعات الملازم */
      '#subjList .subj.qg{aspect-ratio:1/1;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:8px!important;border-radius:18px;background:linear-gradient(160deg,rgba(124,58,237,.45),rgba(49,46,129,.75));border:1px solid rgba(167,139,250,.4);color:#f5f3ff;font-weight:700;font-size:.82rem;line-height:1.35;text-align:center;cursor:pointer;margin:0!important;width:auto;overflow:hidden;position:relative;word-break:break-word}',
      /* الأيقونة كبيرة فوق */
      '#subjList .subj.qg .qg-ic{font-size:1.9rem;line-height:1.1;flex:none}',
      /* اسم المادة: سطرين كحد أقصى */
      '#subjList .subj.qg .qg-nm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:.8rem;font-weight:800;color:#f5f3ff}',
      /* سطر التقدم المختصر */
      '#subjList .subj.qg .qg-st{font-size:.68rem;font-weight:600;color:#e9d5ff;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      /* شريط التقدم: شريط رفيع دهبي في أسفل التايل */
      '#subjList .subj.qg .bar{position:absolute;left:0;right:0;bottom:0;top:auto;width:auto;height:5px;margin:0;background:rgba(255,255,255,.15);border-radius:0}',
      '#subjList .subj.qg .bar i{display:block;height:100%;background:#fbbf24;border-radius:0}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'quizGridCss';
    st.textContent = css;
    document.head.appendChild(st);

    /* تقسيم "🩺 اسم المادة" لأيقونة + اسم */
    function splitIcon(raw) {
      var m = String(raw || '').trim().match(/^([^\p{L}\p{N}\s]+)\s*([\s\S]*)$/u);
      if (m && m[1]) return [m[1], m[2] || ''];
      return ['📘', String(raw || '').trim()];
    }
    /* اختصار سطر "171 سؤال · خلصت 40 · صح 30 · فاضل 131" إلى "40/171" مع الحفاظ على الدقة */
    function shortStats(txt) {
      var s = String(txt || '').trim();
      if (!s) return '';
      var tot = s.match(/(\d+)\s*سؤال/);
      var dn = s.match(/خلصت\s*(\d+)/);
      if (tot && dn) return (s.indexOf('✅') > -1) ? '✅ خلصتها كلها' : ('خلصت ' + dn[1] + ' من ' + tot[1]);
      return s; /* لو الصيغة اتغيرت يومًا، نعرض النص الأصلي زي ما هو */
    }

    function tile(b) {
      if (!b || b.__qg) return;
      b.__qg = 1;
      var t = b.querySelector('.t');
      var m = b.querySelector('.m');
      var bar = b.querySelector('.bar');
      var parts = splitIcon(t ? t.textContent : '');
      var stats = m ? shortStats(m.textContent) : '';
      b.textContent = '';
      var ic = document.createElement('div'); ic.className = 'qg-ic'; ic.textContent = parts[0];
      var nm = document.createElement('div'); nm.className = 'qg-nm'; nm.textContent = parts[1];
      b.appendChild(ic); b.appendChild(nm);
      if (stats) { var s = document.createElement('div'); s.className = 'qg-st'; s.textContent = stats; b.appendChild(s); }
      if (bar) b.appendChild(bar);
      b.classList.add('qg');
    }

    function scan() {
      try {
        var l = document.getElementById('subjList');
        if (!l) return;
        var bs = l.querySelectorAll('.subj');
        for (var i = 0; i < bs.length; i++) tile(bs[i]);
      } catch (e) {}
    }
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== المزيد لأعلى الشمال + تبويب الشات تحت + دخول الأدمن (nav-more-chat.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.nav){
/* nav-more-chat.js — المزيد لأعلى الشمال كنقط، تبويب الشات تحت، دخول الأدمن في قائمة المزيد
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - زر «المزيد» بيتشال من الشريط السفلي (يفضل موجود مخفي عشان قائمته تشتغل).
   - زر نقط (⋮) أعلى شمال الشاشة بنفس شكل أيقونات الجرس، بيفتح قائمة المزيد.
   - تبويب «الشات» في الشريط السفلي مكان المزيد، بنفس مقاس وترتيب باقي التبويبات بالظبط.
   - أيقونة الشات اللي فوق (جنب الجرس) بتختفي، والشات يبقى من التبويب اللي تحت بس.
   - نقطة الرسائل الجديدة اللي كانت على أيقونة الشات فوق بتتنقل على تبويب الشات تحت.
   - عنصر «دخول الأدمن» آخر قائمة المزيد، بيفتح شاشة دخول الأدمن.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__navMoreChat) return;
    window.__navMoreChat = 1;

    var st = document.createElement('style');
    st.id = 'navMoreChatCss';
    st.textContent = [
      /* إخفاء زر المزيد من الشريط السفلي، وإخفاء أيقونة الشات اللي فوق */
      '#bottomNav #navMore{display:none!important}',
      '#xCB{display:none!important}',
      /* زر النقط أعلى الشمال بنفس شكل أيقونات الشريط العلوي */
      '#xMoreDot{position:fixed;top:8px;left:8px;z-index:60;width:34px;height:34px;margin:0;padding:0;border-radius:50%;border:1px solid rgba(196,181,253,.4);background:rgba(30,27,75,.85);color:#fde68a;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(10,8,40,.35);cursor:pointer}',
      '#xMoreDot svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
      'html.xl #xMoreDot{background:#fff;color:#6d28d9;border-color:#c4b5fd}',
      'html.xg #xMoreDot{background:rgba(0,0,0,.7);color:#f5d77a;border-color:rgba(212,175,55,.5)}',
      'html.xg.xl #xMoreDot{background:#fff;color:#a16207;border-color:#e0cc85}',
      /* نقطة الرسائل الجديدة على تبويب الشات */
      '#navChat{position:relative}',
      '#navChatDot{position:absolute;top:2px;right:8px;width:11px;height:11px;border-radius:50%;background:#f43f5e;border:2px solid #fff;display:none}'
    ].join('\n');
    document.head.appendChild(st);

    var DOTS = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
    var CHAT_IC = '<span class="icw"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.7 7L3 21l2-5.3A8 8 0 1 1 21 12z"/></svg> الشات</span>';

    /* نفس تنسيق باقي تبويبات الشريط السفلي بالظبط */
    function tabStyle(el) {
      el.style.padding = '8px 2px';
      el.style.fontSize = '0.74rem';
      el.style.flex = '1 1 0px';
      el.style.minWidth = '0px';
      el.style.whiteSpace = 'nowrap';
      el.style.lineHeight = '1.3';
    }

    /* نقل نقطة الرسائل الجديدة من أيقونة الشات المخفية لتبويب الشات */
    function syncDot() {
      try {
        var src = document.getElementById('xCD');
        var dot = document.getElementById('navChatDot');
        if (!dot) return;
        var on = false;
        try { on = src && getComputedStyle(src).display !== 'none' && src.style.display === 'block'; } catch (e) {}
        dot.style.display = on ? 'block' : 'none';
      } catch (e) {}
    }

    function install() {
      try {
        var nav = document.getElementById('bottomNav');
        var more = document.getElementById('navMore');

        /* ١) زر النقط أعلى الشمال — بيفتح قائمة المزيد الأصلية */
        if (more && !document.getElementById('xMoreDot')) {
          var d = document.createElement('button');
          d.id = 'xMoreDot';
          d.type = 'button';
          d.setAttribute('aria-label', 'المزيد');
          d.innerHTML = DOTS;
          d.onclick = function () { try { more.click(); } catch (e) {} };
          document.body.appendChild(d);
        }

        /* ٢) تبويب الشات في الشريط السفلي مكان المزيد */
        if (nav && !document.getElementById('navChat')) {
          var b = document.createElement('button');
          b.id = 'navChat';
          b.type = 'button';
          tabStyle(b);
          b.innerHTML = CHAT_IC + '<span id="navChatDot"></span>';
          b.onclick = function () {
            try {
              var cb = document.getElementById('xCB');
              if (cb) cb.click();
            } catch (e) {}
          };
          nav.appendChild(b);
          syncDot();
        }

        /* ٣) عنصر «دخول الأدمن» في آخر قائمة المزيد (القائمة بتتبني من جديد كل ما تتفتح) */
        var xml = document.getElementById('xML');
        if (xml && !document.getElementById('xMAdmin')) {
          var a = document.createElement('button');
          a.id = 'xMAdmin';
          a.type = 'button';
          a.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
          var sp = document.createElement('span');
          sp.textContent = 'دخول الأدمن';
          a.appendChild(sp);
          a.onclick = function () {
            try { var xc = document.getElementById('xMC'); if (xc) xc.click(); } catch (e) {}
            try { showLogin(); } catch (e) {}
          };
          xml.appendChild(a);
        }
      } catch (e) {}
    }

    install();
    new MutationObserver(install).observe(document.body, { childList: true, subtree: true });

    /* متابعة نقطة الرسائل الجديدة */
    function watchDot() {
      try {
        var src = document.getElementById('xCD');
        if (src && !src.__navWatched) {
          src.__navWatched = 1;
          new MutationObserver(syncDot).observe(src, { attributes: true, attributeFilter: ['style'] });
        }
      } catch (e) {}
      syncDot();
    }
    watchDot();
    setInterval(watchDot, 5000);
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== الرقم الأحمر على أيقونة المعسكرات (camps-badge.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.badge){
/* camps-badge.js — رقم أحمر على أيقونة الساعة الرملية بعدد المعسكرات المتجدولة
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - بيقرأ المعسكرات من نفس الجدول اللي التطبيق بيقرأ منه (camps).
   - الرقم = عدد المعسكرات اللي لسه ما بدأتش (وقت بدايتها بعد دلوقتي).
   - المعسكر اللي شغال دلوقتي مش بيتحسب، والمعسكر اللي خلص مش بيتحسب.
   - لو مفيش ولا معسكر متجدول، الرقم بيختفي.
   - بيحدّث نفسه كل دقيقة، وكل ما ترجع للتطبيق.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__campsBadge) return;
    window.__campsBadge = 1;

    var st = document.createElement('style');
    st.id = 'campsBadgeCss';
    st.textContent = [
      '#xHG{position:relative}',
      '#xHGb{position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;border-radius:9px;background:#f43f5e;color:#fff;font-size:.68rem;font-weight:800;display:none;align-items:center;justify-content:center;padding:0 4px;border:1.5px solid #fff;line-height:1;z-index:2}'
    ].join('\n');
    document.head.appendChild(st);

    function ensureBadge() {
      var hg = document.getElementById('xHG');
      if (!hg) return null;
      var b = document.getElementById('xHGb');
      if (!b) {
        b = document.createElement('span');
        b.id = 'xHGb';
        hg.appendChild(b);
      }
      return b;
    }

    function paint(n) {
      var b = ensureBadge();
      if (!b) return;
      if (n > 0) {
        b.textContent = n > 99 ? '99+' : String(n);
        b.style.display = 'flex';
      } else {
        b.textContent = '';
        b.style.display = 'none';
      }
    }

    async function load() {
      try {
        if (document.hidden) return;
        if (typeof sb === 'undefined' || !sb) return;
        var r = await sb.from('camps').select('id,starts_at,duration_minutes').order('starts_at', { ascending: true }).limit(60);
        if (!r || r.error) return;
        var now = Date.now(), n = 0;
        (r.data || []).forEach(function (c) {
          var s = new Date(c.starts_at).getTime();
          if (s > now) n++;
        });
        paint(n);
      } catch (e) {}
    }

    function install() {
      var hg = document.getElementById('xHG');
      if (!hg) return;
      var existed = !!document.getElementById('xHGb');
      ensureBadge();
      if (!existed) load();
    }

    install();
    new MutationObserver(install).observe(document.body, { childList: true, subtree: true });
    setInterval(load, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== بانر أنشئ يوزر وكلمة سر يفضل ظاهر (acct-entry-keep.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.acct){
/* acct-entry-keep.js — يخلّي بانر «أنشئ يوزر وكلمة سر» ظاهر دايمًا لحد ما الطالب يعمل حساب
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - بيستخدم نفس شكل وزر account-entry.js الموجود (نفس #acctEntry)، مش بيعمل بانر تاني.
   - بيحاول يشوف حالة الحساب بسرعة أول ما التطبيق يفتح (بعد ثانية ونص، وبعدها كذا محاولة)،
     فالبانر بيظهر في أول ثواني بدل ما يستنى دقيقة.
   - أول ما يتأكد إن الطالب ماعملش حساب، البانر بيفضل ظاهر ولو الحالة اتلخبطت بعد كده
     أو النت فصل، ومش بيتشال غير لما يعمل الحساب فعلاً.
   - بيظهر في شاشة المعسكر وفي شاشة «مفيش معسكر دلوقتي» (الشاشة اللي بعد ما المعسكر يخلص).
   - لو حد شاله من الصفحة، بيرجع تاني لوحده.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__acctEntryKeep) return;
    window.__acctEntryKeep = 1;

    var LS = localStorage;
    var known = false;   /* عرفنا حالة الطالب؟ */
    var noAcct = false;  /* متأكدين إنه لسه ماعملش حساب؟ */
    var pollTimer = null;

    function $(id) { return document.getElementById(id); }

    var st = document.createElement('style');
    st.id = 'acctEntryKeepCss';
    st.textContent = '#acctEntry{width:100%;margin:0 0 10px;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;border:2px solid #fbbf24;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:right;font-family:inherit;box-shadow:0 4px 14px rgba(124,58,237,.35);box-sizing:border-box}'
      + '#acctEntry .ic{font-size:22px;flex:none}'
      + '#acctEntry .tx{flex:1}'
      + '#acctEntry .t1{font-weight:800;font-size:15px}'
      + '#acctEntry .t2{font-size:12px;opacity:.92;margin-top:2px}'
      + '#acctEntry:active{transform:scale(.98)}';
    document.head.appendChild(st);

    function devTok() {
      var k = LS.getItem('ttt_dev');
      if (!k || k.length < 16) {
        var a = new Uint8Array(16);
        (window.crypto || window.msCrypto).getRandomValues(a);
        k = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
        LS.setItem('ttt_dev', k);
      }
      return k;
    }

    function makeBtn() {
      var b = document.createElement('button');
      b.id = 'acctEntry';
      b.type = 'button';
      b.innerHTML = '<span class="ic">&#128272;</span><span class="tx"><div class="t1">أنشئ يوزر وكلمة سر</div><div class="t2">أمّن حسابك عشان تدخل من أي موبايل وبياناتك ترجعلك</div></span>';
      b.onclick = function () {
        try { if (window.tttAcct && window.tttAcct.open) window.tttAcct.open(); } catch (e) {}
      };
      return b;
    }

    /* الشاشة اللي الطالب واقف عليها دلوقتي */
    function host() {
      var cs = $('campScreen'), es = $('emptyScreen');
      if (cs && !cs.classList.contains('hidden')) return cs;
      if (es && !es.classList.contains('hidden')) return es;
      return null;
    }

    function place() {
      try {
        var n = LS.getItem('ttt_nick');
        var b = $('acctEntry');
        var show = !!(n && known && noAcct);
        if (!show) { if (b && b.parentNode) b.parentNode.removeChild(b); return; }
        var h = host();
        if (!h) return; /* مش على شاشة المعسكر/الفراغ دلوقتي، سيبها زي ما هي */
        if (!b) b = makeBtn();
        if (b.parentNode !== h) h.insertBefore(b, h.firstChild);
      } catch (e) {}
    }

    async function refresh() {
      try {
        var n = LS.getItem('ttt_nick');
        if (!n) { known = false; noAcct = false; place(); return; }
        if (typeof sb === 'undefined' || !sb) return;
        var r = await sb.rpc('acct_status', { nick: n, tok: devTok() });
        var d = r && r.data;
        if (!d) return;
        if (d.has === true) { noAcct = false; known = true; }
        else if (d.has === false && d.bound === true) { noAcct = true; known = true; }
        /* غير كده (bound:false أو رد ناقص): نسيب الحالة اللي عرفناها زي ما هي */
        place();
      } catch (e) {}
    }

    function start() {
      if (!document.body) { setTimeout(start, 300); return; }
      /* محاولات سريعة أول ما يفتح، بعدين كل 45 ثانية */
      [1200, 2500, 4000, 6000, 9000, 13000, 18000, 25000, 35000].forEach(function (ms) {
        setTimeout(refresh, ms);
      });
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(refresh, 45000);

      /* لو حد شال البانر من الصفحة يرجّعه فورًا */
      new MutationObserver(function () {
        if (known && noAcct && !$('acctEntry')) place();
      }).observe(document.body, { childList: true, subtree: true });

      /* لو اتقفل كارت «أمّن حسابك» نعيد الفحص */
      var hadOv = false;
      new MutationObserver(function () {
        var o = !!$('acctOv');
        if (hadOv && !o) { hadOv = false; setTimeout(refresh, 700); }
        else hadOv = o;
      }).observe(document.body, { childList: true });

      /* البانر يفضل مكانه لو الطالب رجع للتطبيق أو غيّر الشاشة */
      setInterval(place, 2000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { refresh(); place(); }
      });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== شريط العبارات التحفيزية المتحرك (mot-ticker.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.ticker){
/* mot-ticker.js — شريط العبارات التحفيزية في شاشة المعسكر: بيتحرك باستمرار زي شريط إخباري
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - نفس العبارات ونفس التبديل كل 20 ثانية اللي التطبيق بيعمله، مفيش أي تغيير في المنطق.
   - العبارة بتتحرك من أول لآخر الشريط بسلاسة وبتلف تاني من غير ما تقف ولا تعمل فراغ.
   - الشريط بيتكرر بعدد كافي على حسب طول العبارة، فمفيش أي لحظة يبقى فيها فراغ.
   - الحواف بتتلاشى بنعومة، وبين كل تكرار نجمة ذهبية صغيرة.
   - النص واضح ومقروء (ذهبي فاتح على البطاقة البنفسجية).
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__motTicker) return;
    window.__motTicker = 1;

    var st = document.createElement('style');
    st.id = 'motTickerCss';
    st.textContent = [
      /* النص الأصلي بيتخبى (بس بيفضل موجود عشان تبديل العبارات يشتغل عادي) */
      '#motPhrase{display:none!important}',
      /* شكل الشريط: أيقونة صغيرة ثابتة على اليمين + شريط متحرك بياخد باقي العرض */
      '#motivation{display:flex!important;align-items:center!important;gap:8px!important;padding:7px 10px!important;overflow:hidden!important;box-shadow:inset 0 0 0 1px rgba(251,191,36,.22),0 4px 14px rgba(10,8,40,.25)!important}',
      '#motEmoji{flex:0 0 auto!important;transform:none!important;margin:0!important;width:30px!important;height:30px!important;font-size:16px!important;box-shadow:none!important}',
      '#motEmoji .ic{width:16px!important;height:16px!important}',
      '#motTick{flex:1 1 auto;min-width:0;overflow:hidden;direction:ltr;position:relative;padding:0;',
      '-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 6%,#000 94%,transparent 100%);',
      'mask-image:linear-gradient(90deg,transparent 0,#000 6%,#000 94%,transparent 100%)}',
      '#motTick .mtRow{display:inline-flex;flex-wrap:nowrap;will-change:transform}',
      '#motTick .mtSeg{direction:rtl;unicode-bidi:isolate;white-space:nowrap;font-size:.98rem;font-weight:800;color:#fde68a;letter-spacing:0;padding:0 18px;text-shadow:0 1px 10px rgba(251,191,36,.28)}',
      '#motTick .mtSeg::after{content:" ✦ ";color:#fbbf24;font-weight:400;opacity:.75}',
      '@keyframes mtMove{from{transform:translateX(0)}to{transform:translateX(var(--mtEnd,0px))}}',
      '@media (prefers-reduced-motion:reduce){#motTick .mtRow{animation:none!important;justify-content:center}}'
    ].join('');
    document.head.appendChild(st);

    var box = null, row = null;

    function ensure() {
      var card = document.getElementById('motivation');
      var phrase = document.getElementById('motPhrase');
      if (!card || !phrase) return false;
      if (!document.getElementById('motTick')) {
        box = document.createElement('div');
        box.id = 'motTick';
        row = document.createElement('div');
        row.className = 'mtRow';
        box.appendChild(row);
        card.appendChild(box);
      } else {
        box = document.getElementById('motTick');
        row = box.querySelector('.mtRow');
      }
      return true;
    }

    function build() {
      try {
        if (!ensure()) return;
        var phrase = document.getElementById('motPhrase');
        var text = (phrase.textContent || '').trim();
        if (!text) return;
        row.textContent = '';
        row.style.animation = 'none';
        row.style.setProperty('--mtEnd', '0px');

        var seg = document.createElement('span');
        seg.className = 'mtSeg';
        seg.textContent = text;
        row.appendChild(seg);

        /* نجيب عرض القطعة وعرض الشريط، ونكرر بعدد يمنع أي فراغ */
        var segW = seg.getBoundingClientRect().width || 0;
        var boxW = box.clientWidth || 0;
        var n = 2;
        if (segW > 0) n = Math.max(2, Math.ceil(boxW / segW) + 1);
        for (var i = 1; i < n; i++) row.appendChild(seg.cloneNode(true));

        var speed = 58; /* بيكسل في الثانية */
        var dur = Math.max(6, (segW * n) / speed);
        row.style.setProperty('--mtEnd', (-segW) + 'px');
        void row.offsetWidth;
        row.style.animation = 'mtMove ' + dur.toFixed(2) + 's linear infinite';
      } catch (e) {}
    }

    var last = '';
    function watch() {
      try {
        var phrase = document.getElementById('motPhrase');
        if (!phrase) return;
        var t = (phrase.textContent || '').trim();
        if (t !== last) { last = t; build(); }
        else if (!document.getElementById('motTick')) build();
      } catch (e) {}
    }

    function start() {
      if (!document.body) { setTimeout(start, 300); return; }
      watch();
      new MutationObserver(watch).observe(document.body, { childList: true, subtree: true, characterData: true });
      setInterval(watch, 3000);
      window.addEventListener('resize', build);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) {}
})();

} }catch(e){} })();
;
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
;
/* hide-admin-link.js — يخفي زر «دخول الأدمن ⚙️» اللي بيظهر تحت في شاشة المعسكر
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - الزر الأصلي (#adminLink) بيتخبى نهائي، فمش بيظهر تحت في الشاشة ولا بعد ما تدخل بحساب الأدمن.
   - مدخل الأدمن بيفضل موجود في قائمة «المزيد» (النقط اللي فوق شمال) زي ما هو.
   - شاشة الدخول نفسها شغالة عادي، مفيش أي تغيير في تسجيل الدخول.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__hideAdminLink) return;
    window.__hideAdminLink = 1;
    var st = document.createElement('style');
    st.id = 'hideAdminLinkCss';
    st.textContent = '#adminLink,.adminLink{display:none!important}';
    document.head.appendChild(st);
  } catch (e) {}
})();
;
/* admin-publish.js — قسم «أسئلة مستنية النشر» في لوحة الأدمن (ملف جديد مستقل، لا يعدّل أي ملف موجود)
   الأسئلة اللي بتتدخل published=false بتفضل مخفية عن الطلبة لحد ما تنشرها من هنا.
   الخيارات: معاينة الأسئلة، بحث، تحديد أكتر من محاضرة، نشر محاضرة/مادة/المحدد/الكل، تراجع عن آخر نشر،
   حذف محاضرة مخفية، فحص جودة تلقائي، وسجل بآخر العمليات. أي نشر أو حذف بيطلب تأكيد في نافذة واضحة.
   الكتابة محمية من السيرفر (إيميل الأدمن بس)، والقسم بيظهر في شاشة الأدمن بس.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__adminPublishLoaded) return;
    window.__adminPublishLoaded = true;

    var css = '#pubCard .pb-top{display:flex;gap:6px;margin-bottom:8px}#pubCard .pb-top input{flex:1;margin:0}' +
      '#pubCard .pb-sub{font-weight:800;color:#fbbf24;margin:12px 0 4px;display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}' +
      '#pubCard .pb-row{padding:8px 0;border-top:1px solid rgba(255,255,255,.1)}' +
      '#pubCard .pb-line{display:flex;align-items:center;gap:8px}' +
      '#pubCard .pb-line input[type=checkbox]{width:22px;height:22px;margin:0;flex:none}' +
      '#pubCard .pb-nm{flex:1;font-size:.95rem;line-height:1.4;word-break:break-word}' +
      '#pubCard .pb-nm small{display:block;opacity:.75;font-size:.8rem}' +
      '#pubCard .pb-warn{color:#fcd34d}' +
      '#pubCard .pb-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}' +
      '#pubCard .pb-b{width:auto!important;margin:0!important;padding:8px 12px!important;font-size:.88rem!important;border-radius:10px!important;flex:none}' +
      '#pubCard .pb-del{background:#7f1d1d!important;color:#fff!important}' +
      '#pubCard .pb-prev{margin-top:6px;padding:8px;border-radius:10px;background:rgba(255,255,255,.07);font-size:.85rem;line-height:1.5;max-height:260px;overflow:auto}' +
      '#pubCard .pb-prev div{padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.12)}' +
      '#pubCard .pb-prev .ok{color:#86efac}' +
      '#pubCard .pb-msg{margin-top:8px;font-size:.9rem;min-height:1.2em}' +
      '#pubCard .pb-log{margin-top:10px;font-size:.78rem;opacity:.7;line-height:1.6}' +
      '#pubCard .pb-bar{margin-top:10px;display:flex;gap:6px;flex-wrap:wrap}' +
      '#pbModal{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px}' +
      '#pbModal .pb-box{background:#1e1b4b;color:#f5f3ff;border:1px solid rgba(167,139,250,.5);border-radius:16px;padding:16px;max-width:420px;width:100%;max-height:85vh;overflow:auto;text-align:right}' +
      '#pbModal .pb-t{font-weight:800;font-size:1.05rem;margin-bottom:8px}' +
      '#pbModal .pb-d{font-size:.92rem;line-height:1.6;white-space:pre-wrap}' +
      '#pbModal input{margin-top:10px}' +
      '#pbModal .pb-bt{display:flex;gap:8px;margin-top:12px}#pbModal .pb-bt button{flex:1;margin:0}';
    var st = document.createElement('style');
    st.id = 'adminPublishCss';
    st.textContent = css;
    document.head.appendChild(st);

    var busy = false, selected = {}, lastUndo = null, rowsCache = [], filterText = '', canWrite = null;
    var LOGK = 'ttt_pub_log';

    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function btn(txt, cls, fn) { var b = el('button', 'pb-b ' + (cls || ''), txt); b.type = 'button'; b.onclick = fn; return b; }
    function say(t, bad) { var m = document.getElementById('pubMsg'); if (!m) return; m.textContent = t || ''; m.style.color = bad ? '#fca5a5' : '#86efac'; }

    /* نافذة تأكيد: وعد 'اكتب كلمة' اختياري للعمليات الخطيرة */
    function ask(title, desc, okTxt, needWord, danger) {
      return new Promise(function (res) {
        var old = document.getElementById('pbModal'); if (old) old.remove();
        var m = el('div'); m.id = 'pbModal';
        var b = el('div', 'pb-box');
        b.appendChild(el('div', 'pb-t', title));
        b.appendChild(el('div', 'pb-d', desc));
        var inp = null;
        if (needWord) { inp = el('input'); inp.placeholder = 'اكتب: ' + needWord; inp.autocomplete = 'off'; b.appendChild(inp); }
        var bt = el('div', 'pb-bt');
        var ok = el('button', danger ? 'pb-del' : '', okTxt); ok.type = 'button';
        var no = el('button', 'ghost', 'إلغاء'); no.type = 'button';
        function close(v) { m.remove(); res(v); }
        no.onclick = function () { close(false); };
        ok.onclick = function () {
          if (needWord && (!inp || inp.value.trim() !== needWord)) { inp && (inp.style.outline = '2px solid #f87171'); return; }
          close(true);
        };
        bt.appendChild(ok); bt.appendChild(no); b.appendChild(bt); m.appendChild(b);
        m.addEventListener('click', function (e) { if (e.target === m) close(false); });
        document.body.appendChild(m);
      });
    }

    function logOp(t) {
      try {
        var a = JSON.parse(localStorage.getItem(LOGK) || '[]');
        var d = new Date();
        a.unshift(d.toLocaleDateString('ar-EG') + ' ' + d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' — ' + t);
        localStorage.setItem(LOGK, JSON.stringify(a.slice(0, 15)));
      } catch (e) {}
    }
    function readLog() { try { return JSON.parse(localStorage.getItem(LOGK) || '[]'); } catch (e) { return []; } }

    function ensureCard() {
      var scr = document.getElementById('adminScreen');
      if (!scr) return null;
      var c = document.getElementById('pubCard');
      if (c) return c;
      c = el('div', 'card'); c.id = 'pubCard';
      c.appendChild(el('h3', 'sec', 'أسئلة مستنية النشر'));
      var body = el('div'); body.id = 'pubBody'; c.appendChild(body);
      var msg = el('div', 'pb-msg'); msg.id = 'pubMsg'; c.appendChild(msg);
      var camps = document.getElementById('adminCamps');
      var anchor = camps ? camps.closest('.card') : null;
      if (anchor && anchor.parentNode === scr) scr.insertBefore(c, anchor); else scr.appendChild(c);
      return c;
    }

    async function fetchHidden() {
      var all = [], from = 0, step = 1000;
      for (var i = 0; i < 20; i++) {
        var r = await sb.from('quiz_questions').select('id,subject,lesson,question,options,answer').eq('published', false).order('id', { ascending: true }).range(from, from + step - 1);
        if (r.error) throw r.error;
        var d = r.data || [];
        all = all.concat(d);
        if (d.length < step) break;
        from += step;
      }
      return all;
    }

    /* فحص جودة: سؤال فاضي، اختيارات أقل من 2، إجابة برا الاختيارات، سؤال مكرر جوه نفس المحاضرة */
    function problems(list) {
      var seen = {}, bad = 0, dup = 0;
      list.forEach(function (q) {
        var o = q.options, p = false;
        if (!q.question || !String(q.question).trim()) p = true;
        if (!Array.isArray(o) || o.length < 2) p = true;
        else if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= o.length) p = true;
        if (p) bad++;
        var k = String(q.question || '').trim();
        if (k) { if (seen[k]) dup++; seen[k] = 1; }
      });
      return { bad: bad, dup: dup };
    }

    function group(rows) {
      var subs = {};
      rows.forEach(function (q) {
        var s = q.subject || 'عام', l = q.lesson || 'عام';
        var S = subs[s] || (subs[s] = { name: s, qs: [], lessons: {} });
        var L = S.lessons[l] || (S.lessons[l] = { key: s + '||' + l, name: l, qs: [] });
        S.qs.push(q); L.qs.push(q);
      });
      return subs;
    }
    function idsOf(qs) { return qs.map(function (q) { return q.id; }); }

    async function chunked(op, ids) {
      var done = 0;
      for (var i = 0; i < ids.length; i += 150) {
        var r = await op(ids.slice(i, i + 150));
        if (r.error) throw r.error;
        done += (r.data || []).length;
      }
      return done;
    }

    async function publish(qs, label) {
      if (busy || !qs.length) return;
      var ids = idsOf(qs), pr = problems(qs);
      var desc = 'هتنشر ' + ids.length + ' سؤال (' + label + ') للطلبة دلوقتي.\nوهيوصل إشعار للطلبة.';
      if (pr.bad) desc += '\n⚠️ فيه ' + pr.bad + ' سؤال شكله فيه مشكلة (اختيارات ناقصة أو إجابة غلط). راجعهم بالمعاينة الأول.';
      if (pr.dup) desc += '\n⚠️ فيه ' + pr.dup + ' سؤال مكرر.';
      var big = ids.length >= 200;
      if (!(await ask('تأكيد النشر', desc, 'انشر', big || pr.bad ? 'نشر' : null, false))) return;
      busy = true; say('بنشر...');
      try {
        var n = await chunked(function (p) { return sb.from('quiz_questions').update({ published: true }).in('id', p).eq('published', false).select('id'); }, ids);
        if (n === ids.length) { say('✅ اتنشر ' + n + ' سؤال (' + label + ')'); lastUndo = { ids: ids, label: label }; logOp('نشر ' + n + ' — ' + label); }
        else { say('⚠️ اتنشر ' + n + ' من ' + ids.length + ' بس. اتأكد إنك داخل بحساب الأدمن.', true); logOp('نشر جزئي ' + n + '/' + ids.length + ' — ' + label); }
      } catch (e) { say('❌ حصل خطأ: ' + (e && e.message ? e.message : e), true); }
      busy = false; selected = {}; render();
    }

    async function undoLast() {
      if (busy || !lastUndo) return;
      if (!(await ask('تراجع عن آخر نشر', 'هيرجّع ' + lastUndo.ids.length + ' سؤال (' + lastUndo.label + ') مخفيين تاني عن الطلبة.\nلو نشرتهم تاني هيوصل إشعار تاني.', 'ارجّعهم مخفيين', null, false))) return;
      busy = true; say('برجّع...');
      try {
        var ids = lastUndo.ids;
        var n = await chunked(function (p) { return sb.from('quiz_questions').update({ published: false }).in('id', p).eq('published', true).select('id'); }, ids);
        say('↩️ اتخبّى ' + n + ' سؤال تاني (' + lastUndo.label + ')', n !== ids.length);
        logOp('تراجع ' + n + ' — ' + lastUndo.label); lastUndo = null;
      } catch (e) { say('❌ حصل خطأ: ' + (e && e.message ? e.message : e), true); }
      busy = false; render();
    }

    async function removeHidden(qs, label) {
      if (busy || !qs.length) return;
      var ids = idsOf(qs);
      if (!(await ask('تأكيد الحذف', 'هتحذف ' + ids.length + ' سؤال مخفي (' + label + ') نهائي.\nمش هيتسترجعوا. (الأسئلة المنشورة مش بتتمس).', 'احذف', 'حذف', true))) return;
      busy = true; say('بحذف...');
      try {
        var n = await chunked(function (p) { return sb.from('quiz_questions').delete().in('id', p).eq('published', false).select('id'); }, ids);
        say(n === ids.length ? '🗑️ اتحذف ' + n + ' سؤال مخفي (' + label + ')' : '⚠️ اتحذف ' + n + ' من ' + ids.length + ' بس.', n !== ids.length);
        logOp('حذف ' + n + ' — ' + label);
      } catch (e) { say('❌ حصل خطأ: ' + (e && e.message ? e.message : e), true); }
      busy = false; selected = {}; render();
    }

    function preview(box, qs) {
      if (box.firstChild) { box.textContent = ''; return; }
      var p = el('div', 'pb-prev');
      qs.slice(0, 60).forEach(function (q, i) {
        var d = el('div');
        d.appendChild(el('b', '', (i + 1) + '. ' + (q.question || '(فاضي)')));
        (Array.isArray(q.options) ? q.options : []).forEach(function (o, k) {
          d.appendChild(el('div', k === q.answer ? 'ok' : '', (k === q.answer ? '✓ ' : '• ') + String(o)));
        });
        p.appendChild(d);
      });
      if (qs.length > 60) p.appendChild(el('div', '', '... وباقي ' + (qs.length - 60) + ' سؤال'));
      box.appendChild(p);
    }

    function matches(S, L) {
      if (!filterText) return true;
      var t = filterText.toLowerCase();
      return (S.name + ' ' + L.name).toLowerCase().indexOf(t) > -1;
    }

    async function render() {
      var c = ensureCard();
      if (!c) return;
      var body = document.getElementById('pubBody');
      try {
        if (canWrite === null) {
          try { var s = await sb.auth.getSession(); canWrite = !!(s && s.data && s.data.session); } catch (e) { canWrite = false; }
        }
        rowsCache = await fetchHidden();
        body.textContent = '';
        var top = el('div', 'pb-top');
        var f = el('input'); f.placeholder = 'بحث باسم المادة أو المحاضرة'; f.value = filterText;
        f.oninput = function () { filterText = f.value.trim(); renderList(); };
        top.appendChild(f); top.appendChild(btn('تحديث', 'ghost', render)); body.appendChild(top);
        if (!canWrite) body.appendChild(el('div', 'pb-warn', '⚠️ مش شايف جلسة أدمن. أزرار النشر والحذف مش هتشتغل لحد ما تدخل بحساب الأدمن.'));
        var list = el('div'); list.id = 'pubList'; body.appendChild(list);
        var lg = el('div', 'pb-log'); lg.id = 'pubLog'; body.appendChild(lg);
        renderList();
      } catch (e) { body.textContent = 'مقدرتش أحمّل القائمة: ' + (e && e.message ? e.message : e); }
    }

    function renderList() {
      var list = document.getElementById('pubList'); if (!list) return;
      list.textContent = '';
      var rows = rowsCache;
      if (!rows.length) list.appendChild(el('div', '', 'مفيش أسئلة مستنية النشر.'));
      var subs = group(rows), shown = 0, selQs = [];
      Object.keys(subs).sort(function (a, b) { return a.localeCompare(b, 'ar'); }).forEach(function (sk) {
        var S = subs[sk], ls = Object.keys(S.lessons).sort(function (a, b) { return a.localeCompare(b, 'ar', { numeric: true }); }).filter(function (k) { return matches(S, S.lessons[k]); });
        if (!ls.length) return;
        var head = el('div', 'pb-sub');
        head.appendChild(el('span', '', S.name + ' (' + S.qs.length + ')'));
        head.appendChild(btn('نشر المادة', '', function () { publish(S.qs, 'مادة ' + S.name); }));
        list.appendChild(head);
        ls.forEach(function (lk) {
          var L = S.lessons[lk]; shown++;
          var row = el('div', 'pb-row'), line = el('div', 'pb-line');
          var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!selected[L.key];
          cb.onchange = function () { if (cb.checked) selected[L.key] = L.qs; else delete selected[L.key]; updBar(); };
          if (selected[L.key]) selected[L.key] = L.qs;
          var nm = el('div', 'pb-nm', L.name), pr = problems(L.qs);
          nm.appendChild(el('small', '', L.qs.length + ' سؤال'));
          if (pr.bad || pr.dup) nm.appendChild(el('small', 'pb-warn', '⚠️ ' + (pr.bad ? pr.bad + ' فيهم مشكلة ' : '') + (pr.dup ? pr.dup + ' مكرر' : '')));
          line.appendChild(cb); line.appendChild(nm); row.appendChild(line);
          var pv = el('div'), acts = el('div', 'pb-acts');
          acts.appendChild(btn('معاينة', 'ghost', function () { preview(pv, L.qs); }));
          acts.appendChild(btn('نشر', '', function () { publish(L.qs, S.name + ' - ' + L.name); }));
          acts.appendChild(btn('حذف', 'pb-del', function () { removeHidden(L.qs, S.name + ' - ' + L.name); }));
          row.appendChild(acts); row.appendChild(pv); list.appendChild(row);
        });
      });
      if (rows.length && !shown) list.appendChild(el('div', '', 'مفيش نتيجة للبحث.'));
      var bar = el('div', 'pb-bar'); bar.id = 'pubBar'; list.appendChild(bar);
      updBar();
      var lg = document.getElementById('pubLog');
      if (lg) { lg.textContent = ''; var lo = readLog(); if (lo.length) { lg.appendChild(el('div', '', 'آخر العمليات:')); lo.slice(0, 6).forEach(function (x) { lg.appendChild(el('div', '', x)); }); } }
    }

    function updBar() {
      var bar = document.getElementById('pubBar'); if (!bar) return;
      bar.textContent = '';
      var keys = Object.keys(selected), qs = [];
      keys.forEach(function (k) { qs = qs.concat(selected[k]); });
      if (keys.length) bar.appendChild(btn('نشر المحدد (' + keys.length + ' محاضرة · ' + qs.length + ' سؤال)', '', function () { publish(qs, keys.length + ' محاضرة محددة'); }));
      if (rowsCache.length) bar.appendChild(btn('نشر الكل (' + rowsCache.length + ')', '', function () { publish(rowsCache, 'الكل'); }));
      if (lastUndo) bar.appendChild(btn('↩️ تراجع عن آخر نشر', 'ghost', undoLast));
    }

    var wasShown = false;
    function watch() {
      try {
        var scr = document.getElementById('adminScreen'); if (!scr) return;
        var shown = !scr.classList.contains('hidden');
        if (shown && !wasShown) { canWrite = null; ensureCard(); render(); }
        wasShown = shown;
      } catch (e) {}
    }
    watch();
    var scr0 = document.getElementById('adminScreen');
    if (scr0) new MutationObserver(watch).observe(scr0, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
})();
;
/* poll.js — استفتاء الشات (ملف جديد مستقل، لا يعدّل أي ملف موجود)
   محتاج ملف SQL رقم 35 يتشغل مرة واحدة (جدولين polls و poll_votes). لو لسه ما اتشغلش الملف بيسكت وما بيظهرش حاجة.
   الطالب: كارت الاستفتاء بيظهر في أعلى الشات، صوت واحد لكل طالب، وبعد التصويت بيشوف النسب.
   الأدمن: قسم «استفتاء الشات» في لوحة الأدمن: نشر استفتاء جديد، متابعة النتيجة، إقفال، حذف (كله بتأكيد).
   استفتاء واحد مفتوح في الوقت الواحد، ومفيش إشعار تلقائي.
   الرجوع: امسح سطر السكريبت من index.html (والجدولين اختياري بسطرين آخر ملف الـSQL). */
(function () {
  try {
    if (window.__pollLoaded) return;
    window.__pollLoaded = true;

    var css = '#xPoll{flex:none;margin:8px 10px 0;padding:10px 12px;border-radius:14px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.45);font-size:.9rem;line-height:1.5;max-height:42vh;overflow:auto;display:none}' +
      '#xPoll.on{display:block}#xPoll .pq{font-weight:800;margin-bottom:6px}' +
      '#xPoll .po{display:block;width:100%;margin:5px 0 0;padding:9px 10px;text-align:right;border-radius:10px;border:1px solid rgba(167,139,250,.5);background:rgba(124,58,237,.18);color:inherit;font-size:.9rem;font-weight:700}' +
      '#xPoll .pr{position:relative;margin-top:5px;border-radius:10px;overflow:hidden;background:rgba(255,255,255,.1);padding:7px 10px;display:flex;justify-content:space-between;gap:8px}' +
      '#xPoll .pr i{position:absolute;inset:0 auto 0 0;background:rgba(251,191,36,.35);z-index:0}' +
      '#xPoll .pr span{position:relative;z-index:1;font-weight:700}' +
      '#xPoll .pr.me{outline:2px solid #fbbf24}' +
      '#xPoll .pm{font-size:.76rem;opacity:.75;margin-top:6px}' +
      '#pollCard .pl-in{margin-top:8px}#pollCard .pl-row{display:flex;gap:6px;align-items:center;margin-top:6px}#pollCard .pl-row input{margin:0;flex:1}' +
      '#pollCard .pl-b{width:auto!important;margin:8px 6px 0 0!important;padding:8px 14px!important;font-size:.9rem!important;border-radius:10px!important}' +
      '#pollCard .pl-del{background:#7f1d1d!important;color:#fff!important}' +
      '#pollCard .pl-res{margin-top:8px;font-size:.9rem;line-height:1.7}' +
      '#pollCard .pl-msg{margin-top:8px;font-size:.9rem;min-height:1.2em}' +
      '#pollCard .pl-hist{margin-top:12px;font-size:.82rem;opacity:.8;line-height:1.7}' +
      '#plModal{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px}' +
      '#plModal .pl-box{background:#1e1b4b;color:#f5f3ff;border:1px solid rgba(167,139,250,.5);border-radius:16px;padding:16px;max-width:420px;width:100%;max-height:85vh;overflow:auto;text-align:right}' +
      '#plModal .pl-t{font-weight:800;font-size:1.05rem;margin-bottom:8px}#plModal .pl-d{font-size:.92rem;line-height:1.6;white-space:pre-wrap}' +
      '#plModal input{margin-top:10px}#plModal .pl-bt{display:flex;gap:8px;margin-top:12px}#plModal .pl-bt button{flex:1;margin:0}';
    var st = document.createElement('style');
    st.id = 'pollCss';
    st.textContent = css;
    document.head.appendChild(st);

    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function myNick() { try { if (typeof nick !== 'undefined' && nick) return nick; return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; } }
    function hasSb() { return typeof sb !== 'undefined' && sb && sb.from; }
    function expired(p) { return p.closes_at && new Date(p.closes_at).getTime() <= Date.now(); }
    function isOpen(p) { return p && p.status === 'open' && !expired(p); }

    async function getVotes(pid) {
      var all = [], from = 0;
      for (var i = 0; i < 20; i++) {
        var r = await sb.from('poll_votes').select('nickname,opt').eq('poll_id', pid).order('nickname', { ascending: true }).range(from, from + 999);
        if (r.error) throw r.error;
        var d = r.data || []; all = all.concat(d);
        if (d.length < 1000) break; from += 1000;
      }
      var counts = [], mine = null, me = myNick();
      all.forEach(function (v) { counts[v.opt] = (counts[v.opt] || 0) + 1; if (v.nickname === me) mine = v.opt; });
      return { counts: counts, total: all.length, mine: mine };
    }
    async function getLatest() {
      var r = await sb.from('polls').select('id,question,options,status,closes_at,created_at').order('created_at', { ascending: false }).limit(1);
      if (r.error) throw r.error;
      return (r.data && r.data[0]) || null;
    }

    function resultsInto(box, p, v) {
      (p.options || []).forEach(function (o, i) {
        var n = v.counts[i] || 0, pct = v.total ? Math.round(n * 100 / v.total) : 0;
        var row = el('div', 'pr' + (v.mine === i ? ' me' : ''));
        var bar = el('i'); bar.style.width = pct + '%'; row.appendChild(bar);
        row.appendChild(el('span', '', (v.mine === i ? '✓ ' : '') + String(o)));
        row.appendChild(el('span', '', pct + '% (' + n + ')'));
        box.appendChild(row);
      });
    }

    /* ===== كارت الطالب في الشات ===== */
    var card = null, lastSig = '';
    function ensureCard() {
      var chat = document.getElementById('xChat'); if (!chat) return null;
      var hd = chat.querySelector('.hd'); if (!hd) return null;
      if (!card || !card.isConnected) { card = el('div'); card.id = 'xPoll'; }
      var after = document.getElementById('xPin') || hd;
      if (card.previousSibling !== after) after.parentNode.insertBefore(card, after.nextSibling);
      return card;
    }
    async function refreshStudent() {
      try {
        if (!hasSb()) return;
        var c = ensureCard(); if (!c) return;
        var p = await getLatest();
        if (!p || (p.status !== 'open' && Date.now() - new Date(p.created_at).getTime() > 3 * 86400000)) { c.classList.remove('on'); lastSig = ''; return; }
        var v = await getVotes(p.id);
        var open = isOpen(p), voted = v.mine !== null;
        var sig = p.id + '|' + open + '|' + voted + '|' + JSON.stringify(v.counts) + '|' + v.total;
        if (sig === lastSig && c.classList.contains('on')) return;
        lastSig = sig; c.textContent = '';
        c.appendChild(el('div', 'pq', '📊 ' + p.question));
        if (open && !voted && myNick()) {
          (p.options || []).forEach(function (o, i) {
            var b = el('button', 'po', String(o)); b.type = 'button';
            b.onclick = function () { vote(p, i, c); };
            c.appendChild(b);
          });
        } else {
          resultsInto(c, p, v);
          c.appendChild(el('div', 'pm', v.total + ' صوت' + (open ? '' : ' · الاستفتاء انتهى') + (open && !voted ? ' · سجّل اسمك الأول عشان تصوّت' : '')));
        }
        c.classList.add('on');
      } catch (e) { try { if (card) card.classList.remove('on'); } catch (x) {} }
    }
    var voting = false;
    async function vote(p, i, c) {
      if (voting) return; voting = true;
      try {
        c.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        var r = await sb.from('poll_votes').insert({ poll_id: p.id, nickname: myNick(), opt: i });
        if (r && r.error && r.error.code !== '23505') { c.appendChild(el('div', 'pm', 'مقدرتش أسجّل صوتك، جرّب تاني.')); lastSig = ''; }
      } catch (e) {}
      voting = false; lastSig = ''; refreshStudent();
    }
    var chatWasOpen = false, tick = 0;
    setInterval(function () {
      try {
        var chat = document.getElementById('xChat');
        var open = !!(chat && chat.classList.contains('on'));
        tick++;
        if (open && (!chatWasOpen || tick % 8 === 0)) refreshStudent();
        chatWasOpen = open;
      } catch (e) {}
    }, 2000);

    /* ===== نافذة تأكيد ===== */
    function ask(title, desc, okTxt, needWord, danger) {
      return new Promise(function (res) {
        var old = document.getElementById('plModal'); if (old) old.remove();
        var m = el('div'); m.id = 'plModal';
        var b = el('div', 'pl-box'); b.appendChild(el('div', 'pl-t', title)); b.appendChild(el('div', 'pl-d', desc));
        var inp = null;
        if (needWord) { inp = el('input'); inp.placeholder = 'اكتب: ' + needWord; inp.autocomplete = 'off'; b.appendChild(inp); }
        var bt = el('div', 'pl-bt');
        var ok = el('button', danger ? 'pl-del' : '', okTxt); ok.type = 'button';
        var no = el('button', 'ghost', 'إلغاء'); no.type = 'button';
        function close(v) { m.remove(); res(v); }
        no.onclick = function () { close(false); };
        ok.onclick = function () { if (needWord && (!inp || inp.value.trim() !== needWord)) { if (inp) inp.style.outline = '2px solid #f87171'; return; } close(true); };
        bt.appendChild(ok); bt.appendChild(no); b.appendChild(bt); m.appendChild(b);
        m.addEventListener('click', function (e) { if (e.target === m) close(false); });
        document.body.appendChild(m);
      });
    }

    /* ===== قسم الأدمن ===== */
    var busy = false, optCount = 2;
    function msg(t, bad) { var m = document.getElementById('plMsg'); if (m) { m.textContent = t || ''; m.style.color = bad ? '#fca5a5' : '#86efac'; } }
    function ensureAdminCard() {
      var scr = document.getElementById('adminScreen'); if (!scr) return null;
      var c = document.getElementById('pollCard'); if (c) return c;
      c = el('div', 'card'); c.id = 'pollCard';
      c.appendChild(el('h3', 'sec', 'استفتاء الشات'));
      var body = el('div'); body.id = 'plBody'; c.appendChild(body);
      var m = el('div', 'pl-msg'); m.id = 'plMsg'; c.appendChild(m);
      var camps = document.getElementById('adminCamps');
      var anchor = camps ? camps.closest('.card') : null;
      if (anchor && anchor.parentNode === scr) scr.insertBefore(c, anchor); else scr.appendChild(c);
      return c;
    }
    function abtn(txt, cls, fn) { var b = el('button', 'pl-b ' + (cls || ''), txt); b.type = 'button'; b.onclick = fn; return b; }

    async function renderAdmin() {
      var c = ensureAdminCard(); if (!c) return;
      var body = document.getElementById('plBody'); body.textContent = '';
      try {
        var r = await sb.from('polls').select('id,question,options,status,closes_at,created_at').order('created_at', { ascending: false }).limit(6);
        if (r.error) { body.textContent = 'جدول الاستفتاء لسه مش متعمل. شغّل ملف SQL رقم 35 الأول.'; return; }
        var list = r.data || [], cur = list[0] && isOpen(list[0]) ? list[0] : null;
        if (list[0] && list[0].status === 'open' && !cur) cur = list[0]; // منتهي بالوقت لكن لسه مش مقفول
        if (cur) {
          var v = await getVotes(cur.id);
          body.appendChild(el('div', '', '📊 ' + cur.question));
          var res = el('div', 'pl-res'); (cur.options || []).forEach(function (o, i) { var n = v.counts[i] || 0; res.appendChild(el('div', '', String(o) + ' — ' + n + ' (' + (v.total ? Math.round(n * 100 / v.total) : 0) + '%)')); });
          res.appendChild(el('div', '', 'إجمالي الأصوات: ' + v.total + (expired(cur) ? ' · انتهى وقته' : '')));
          body.appendChild(res);
          body.appendChild(abtn('تحديث', 'ghost', renderAdmin));
          body.appendChild(abtn('إقفال الاستفتاء', '', function () { closePoll(cur); }));
          body.appendChild(abtn('حذف', 'pl-del', function () { delPoll(cur); }));
        } else {
          body.appendChild(el('div', '', 'مفيش استفتاء مفتوح دلوقتي.'));
          var q = el('input', 'pl-in'); q.id = 'plQ'; q.maxLength = 200; q.placeholder = 'سؤال الاستفتاء'; body.appendChild(q);
          var opts = el('div'); opts.id = 'plOpts'; body.appendChild(opts);
          for (var i = 0; i < Math.max(2, optCount); i++) addOpt(opts, i);
          body.appendChild(abtn('+ خيار', 'ghost', function () { if (optCount < 6) { optCount++; addOpt(document.getElementById('plOpts'), optCount - 1); } }));
          var sel = el('select', 'pl-in'); sel.id = 'plDur';
          [['', 'من غير مدة (أقفله أنا)'], ['1', 'ساعة'], ['6', '6 ساعات'], ['24', '24 ساعة'], ['72', '3 أيام']].forEach(function (x) { var o = el('option', '', x[1]); o.value = x[0]; sel.appendChild(o); });
          body.appendChild(sel);
          body.appendChild(abtn('نشر الاستفتاء', '', createPoll));
        }
        var old = list.filter(function (p) { return !cur || p.id !== cur.id; });
        if (old.length) {
          var h = el('div', 'pl-hist'); h.appendChild(el('div', '', 'آخر استفتاءات:'));
          for (var k = 0; k < old.length; k++) { var vv = await getVotes(old[k].id); var row = el('div', '', '• ' + old[k].question + ' (' + vv.total + ' صوت)'); h.appendChild(row); }
          body.appendChild(h);
        }
      } catch (e) { body.textContent = 'مقدرتش أحمّل الاستفتاء: ' + (e && e.message ? e.message : e); }
    }
    function addOpt(box, i) { var w = el('div', 'pl-row'); var inp = el('input'); inp.className = 'plOpt'; inp.maxLength = 80; inp.placeholder = 'خيار ' + (i + 1); w.appendChild(inp); box.appendChild(w); }

    async function createPoll() {
      if (busy) return;
      var q = (document.getElementById('plQ').value || '').trim();
      var o = [].slice.call(document.querySelectorAll('#plOpts .plOpt')).map(function (x) { return x.value.trim(); }).filter(Boolean);
      if (q.length < 3) { msg('اكتب سؤال الاستفتاء (3 حروف على الأقل).', true); return; }
      if (o.length < 2) { msg('لازم خيارين على الأقل.', true); return; }
      if (new Set(o).size !== o.length) { msg('فيه خيارات مكررة.', true); return; }
      var h = document.getElementById('plDur').value;
      var desc = 'هتنشر الاستفتاء ده للطلبة في الشات:\n\n' + q + '\n' + o.map(function (x, i) { return (i + 1) + ') ' + x; }).join('\n') + '\n\nالمدة: ' + (h ? h + ' ساعة' : 'لحد ما تقفله') + '\n(مفيش إشعار تلقائي)';
      if (!(await ask('تأكيد نشر الاستفتاء', desc, 'انشر', null, false))) return;
      busy = true; msg('بنشر...');
      try {
        var row = { question: q, options: o }; if (h) row.closes_at = new Date(Date.now() + Number(h) * 3600000).toISOString();
        var r = await sb.from('polls').insert(row);
        if (r.error) msg(r.error.code === '23505' ? 'فيه استفتاء مفتوح بالفعل. اقفله الأول.' : '❌ ' + r.error.message, true);
        else msg('✅ الاستفتاء اتنشر. الطلبة هيشوفوه في الشات.');
      } catch (e) { msg('❌ حصل خطأ: ' + (e && e.message ? e.message : e), true); }
      busy = false; renderAdmin();
    }
    async function closePoll(p) {
      if (busy) return;
      if (!(await ask('إقفال الاستفتاء', 'هيقفل التصويت. الطلبة هيشوفوا النتيجة النهائية بس.\n\n' + p.question, 'اقفله', null, false))) return;
      busy = true; msg('بقفل...');
      try { var r = await sb.from('polls').update({ status: 'closed' }).eq('id', p.id).select('id'); msg(r.error ? '❌ ' + r.error.message : ((r.data || []).length ? '🔒 اتقفل.' : '⚠️ ما اتقفلش. اتأكد إنك داخل بحساب الأدمن.'), !!r.error || !(r.data || []).length); }
      catch (e) { msg('❌ حصل خطأ.', true); }
      busy = false; renderAdmin();
    }
    async function delPoll(p) {
      if (busy) return;
      if (!(await ask('حذف الاستفتاء', 'هيتحذف الاستفتاء وكل الأصوات نهائي. مش هيتسترجعوا.\n\n' + p.question, 'احذف', 'حذف', true))) return;
      busy = true; msg('بحذف...');
      try { var r = await sb.from('polls').delete().eq('id', p.id).select('id'); msg(r.error ? '❌ ' + r.error.message : ((r.data || []).length ? '🗑️ اتحذف.' : '⚠️ ما اتحذفش. اتأكد إنك داخل بحساب الأدمن.'), !!r.error || !(r.data || []).length); }
      catch (e) { msg('❌ حصل خطأ.', true); }
      busy = false; renderAdmin();
    }

    var wasShown = false;
    function watch() {
      try {
        var scr = document.getElementById('adminScreen'); if (!scr) return;
        var shown = !scr.classList.contains('hidden');
        if (shown && !wasShown && hasSb()) { ensureAdminCard(); renderAdmin(); }
        wasShown = shown;
      } catch (e) {}
    }
    watch();
    var s0 = document.getElementById('adminScreen');
    if (s0) new MutationObserver(watch).observe(s0, { attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
})();
;
/* ttt-b.js — الجزء التاني: القايمة الجانبية للأدمن + الاحتفال والمستويات + إضافات الشات + شكل الشات
   ملف واحد مجمّع من ٤ ملفات مختبرة، كل جزء محمي لوحده: لو جزء حصله خطأ الباقي يكمل عادي. */
/* admin-drawer.js: قائمة جانبية (دراور) للوحة الأدمن بدل بلوك التبويبات
   ملف جديد تماماً، مفيش أي تعديل في ملفات اللوحة القديمة.
   - بيخفي #adminTabs ويحط مكانه شريط صغير فيه زرار ☰ واسم القسم الحالي.
   - الدراور مخفي افتراضياً، بيفتح من اليمين بضغطة، وبيتقفل بالضغط على الخلفية أو ✕.
   - كل عنصر في الدراور بينفذ نفس ضغطة زرار التبويب الأصلي، فمفيش منطق مكرر.
   - شارات العدد (الحسابات / الآراء) بتتحمل مرة كل دقيقة، ولو فشلت بتتخفي بهدوء.
   التراجع = امسح سطر الـscript من الاندكس. */
(function(){
  'use strict';
  try{
    if(window.__tttAdminDrawer) return;
    window.__tttAdminDrawer = 1;

    var css = [
      /* اخفاء بلوك التبويبات القديم */
      '#adminTabs{display:none!important}',
      /* الشريط الصغير فوق اللوحة */
      '#admBar{display:flex;align-items:center;gap:10px;padding:6px 2px 10px;margin:0 0 4px;position:sticky;top:0;z-index:30}',
      '#admBar .mb{flex:0 0 auto;width:44px;height:40px;border-radius:14px;border:1px solid rgba(196,181,253,.22);',
      'background:rgba(255,255,255,.08);color:#e9d5ff;display:flex;align-items:center;justify-content:center;cursor:pointer;',
      'transition:transform .12s ease,background .18s ease;margin:0;padding:0}',
      '#admBar .mb:active{transform:scale(.92)}',
      '#admBar .mb svg{width:20px;height:20px}',
      '#admBar .cur{flex:1 1 auto;font-weight:800;font-size:1rem;color:#f5f3ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      'html.xl #admBar .mb{background:#ede9fe;color:#4c1d95;border-color:rgba(124,58,237,.18)}',
      'html.xl #admBar .cur{color:#3b0764}',
      /* الخلفية الداكنة */
      '#admBk{position:fixed;inset:0;z-index:95;background:rgba(5,3,20,.6);opacity:0;pointer-events:none;transition:opacity .22s ease}',
      '#admBk.on{opacity:1;pointer-events:auto}',
      /* الدراور نفسه */
      '#admDr{position:fixed;top:0;bottom:0;right:0;z-index:96;width:min(84vw,340px);max-width:100%;',
      'background:linear-gradient(180deg,#221657,#150e35);border-inline-start:1px solid rgba(196,181,253,.18);',
      'box-shadow:-12px 0 40px rgba(0,0,0,.45);transform:translateX(105%);transition:transform .26s cubic-bezier(.22,.9,.3,1);',
      'display:flex;flex-direction:column}',
      '#admDr.on{transform:none}',
      '#admDr .hd{display:flex;align-items:center;gap:10px;padding:18px 18px 14px;border-bottom:1px solid rgba(196,181,253,.14)}',
      '#admDr .hd .tt{flex:1 1 auto}',
      '#admDr .hd .tt b{display:block;font-size:1.02rem;color:#f5f3ff}',
      '#admDr .hd .tt span{font-size:.78rem;color:#c4b5fd}',
      '#admDr .hd .av{flex:0 0 auto;width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#f59e0b,#fbbf24);',
      'color:#3b0764;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:1.1rem}',
      '#admDr .hd .x{flex:0 0 auto;width:36px;height:36px;border-radius:12px;border:0;background:rgba(255,255,255,.08);color:#e9d5ff;',
      'font-size:1rem;cursor:pointer;margin:0;padding:0}',
      /* القايمة بتتسكرول جوه الدراور بس */
      '#admDr .ls{flex:1 1 auto;overflow-y:auto;padding:10px 14px 18px;-webkit-overflow-scrolling:touch}',
      '#admDr .grp{margin:12px 6px 4px;font-size:.75rem;font-weight:700;color:#a78bfa;letter-spacing:.2px}',
      '#admDr .it{display:flex;align-items:center;gap:12px;width:100%;text-align:start;margin:0 0 6px;padding:12px 14px;',
      'border-radius:16px;border:1px solid transparent;background:transparent;color:#ede9fe;font-size:.95rem;font-weight:700;cursor:pointer;',
      'transition:background .16s ease,transform .12s ease,border-color .16s ease}',
      '#admDr .it:active{transform:scale(.97)}',
      '#admDr .it .ic{flex:0 0 auto;width:34px;height:34px;border-radius:11px;background:rgba(255,255,255,.08);',
      'display:flex;align-items:center;justify-content:center;font-size:1.05rem}',
      '#admDr .it .lb{flex:1 1 auto}',
      '#admDr .it .bdg{flex:0 0 auto;min-width:22px;height:22px;padding:0 7px;border-radius:999px;background:#7c3aed;color:#fff;',
      'font-size:.72rem;font-weight:800;display:flex;align-items:center;justify-content:center}',
      '#admDr .it .bdg.warn{background:#dc2626}',
      '#admDr .it.on{background:linear-gradient(135deg,#8b5cf6,#7c3aed);color:#fff;box-shadow:0 4px 14px rgba(124,58,237,.4)}',
      '#admDr .it.on .ic{background:rgba(255,255,255,.18)}',
      '#admDr .it.on .bdg{background:rgba(255,255,255,.25)}',
      'html.xl #admDr{background:linear-gradient(180deg,#f5f3ff,#ede9fe)}',
      'html.xl #admDr .hd{border-color:rgba(124,58,237,.15)}',
      'html.xl #admDr .hd .tt b{color:#3b0764}',
      'html.xl #admDr .hd .tt span{color:#7c3aed}',
      'html.xl #admDr .hd .x{background:#e0d7fd;color:#4c1d95}',
      'html.xl #admDr .it{color:#3b0764}',
      'html.xl #admDr .it .ic{background:#e0d7fd}',
      'html.xl #admDr .it.on{color:#fff}',
      '@media (prefers-reduced-motion:reduce){#admDr,#admBk{transition:none!important}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ttt-admin-drawer-css';
    st.textContent = css;
    document.head.appendChild(st);

    /* ترتيب وتجميع التبويبات في الدراور */
    var GROUPS = [
      ['الإحصاء', ['stats']],
      ['المحتوى', ['camps','quiz','files']],
      ['الطلاب', ['acc']],
      ['التواصل', ['notes','fb']]
    ];
    var FALLBACK_ICONS = {stats:'📊', camps:'🏕', quiz:'📚', files:'📄', notes:'🔔', fb:'💬', acc:'🔑'};
    var TITLES = {stats:'الإحصائيات', camps:'المعسكرات', quiz:'الأسئلة', files:'الملازم', notes:'الإشعارات', fb:'الآراء', acc:'الحسابات'};

    var built = false, bar = null, bk = null, dr = null, cur = null;
    var badgeCache = {t:0, acc:null, fb:null};

    function $(id){ return document.getElementById(id); }

    /* بنقرأ الاسم والأيقونة من زرار التبويب الأصلي عشان نفضل متزامنين معاه */
    function labelOf(t){
      var b = document.querySelector('#adminTabs button[data-t="'+t+'"]');
      var txt = b ? (b.textContent||'').trim() : '';
      txt = txt || TITLES[t] || t;
      return txt;
    }
    function iconOf(t){
      var b = document.querySelector('#adminTabs button[data-t="'+t+'"]');
      var txt = b ? (b.textContent||'').trim() : '';
      var first = txt.split(/\s+/)[0];
      /* لو أول جزء مش عربي يبقى ده الإيموجي */
      if(first && !/[\u0600-\u06FF]/.test(first)) return first;
      return FALLBACK_ICONS[t] || '•';
    }

    function currentTab(){
      var s = $('adminScreen');
      return s ? (s.getAttribute('data-tab')||'camps') : 'camps';
    }

    function refreshBar(){
      try{
        var t = currentTab();
        if(cur) cur.textContent = labelOf(t);
        if(dr){
          var its = dr.querySelectorAll('.it');
          for(var i=0;i<its.length;i++) its[i].classList.toggle('on', its[i].getAttribute('data-t')===t);
        }
      }catch(e){}
    }

    function open(){ try{ refreshBadges(); bk.classList.add('on'); dr.classList.add('on'); refreshBar(); }catch(e){} }
    function close(){ try{ bk.classList.remove('on'); dr.classList.remove('on'); }catch(e){} }

    function setBadge(t, val, warn){
      try{
        var el = dr && dr.querySelector('.it[data-t="'+t+'"] .bdg');
        if(!el) return;
        if(val===null || val===undefined){ el.style.display='none'; return; }
        el.style.display='flex';
        el.textContent = String(val);
        el.classList.toggle('warn', !!warn);
      }catch(e){}
    }

    function refreshBadges(){
      try{
        var now = Date.now();
        if(now - badgeCache.t < 60000){ setBadge('acc', badgeCache.acc, false); setBadge('fb', badgeCache.fb, badgeCache.fb>0); return; }
        badgeCache.t = now;
        if(typeof sb === 'undefined' || !sb) return;
        /* عدد الحسابات: بس لو نظام الحسابات متسطب */
        try{
          Promise.resolve(sb.rpc('admin_acct_list')).then(function(r){
            try{
              if(r && !r.error && r.data && typeof r.data.length === 'number'){
                badgeCache.acc = r.data.length; setBadge('acc', badgeCache.acc, false);
              }
            }catch(e){}
          }, function(){});
        }catch(e){}
        /* عدد الآراء */
        try{
          Promise.resolve(sb.from('app_feedback').select('*', {count:'exact', head:true})).then(function(r){
            try{
              if(r && !r.error && typeof r.count === 'number'){
                badgeCache.fb = r.count; setBadge('fb', badgeCache.fb, badgeCache.fb>0);
              }
            }catch(e){}
          }, function(){});
        }catch(e){}
      }catch(e){}
    }

    function build(){
      try{
        var tabs = $('adminTabs'), scr = $('adminScreen');
        if(!tabs || !scr || built) return;
        built = true;

        /* الشريط الصغير مكان التبويبات */
        bar = document.createElement('div');
        bar.id = 'admBar';
        var mb = document.createElement('button');
        mb.type = 'button'; mb.className = 'mb'; mb.setAttribute('aria-label','القائمة');
        mb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>';
        mb.onclick = open;
        cur = document.createElement('div'); cur.className = 'cur';
        bar.appendChild(mb); bar.appendChild(cur);
        tabs.parentNode.insertBefore(bar, tabs);

        /* الخلفية */
        bk = document.createElement('div');
        bk.id = 'admBk';
        bk.onclick = close;
        document.body.appendChild(bk);

        /* الدراور */
        dr = document.createElement('div');
        dr.id = 'admDr';
        var hd = document.createElement('div'); hd.className = 'hd';
        hd.innerHTML = '<div class="tt"><b>Together To The Top</b><span>لوحة الأدمن</span></div>' +
          '<button type="button" class="x" aria-label="إغلاق">✕</button>' +
          '<div class="av">T</div>';
        hd.querySelector('.x').onclick = close;
        dr.appendChild(hd);

        var ls = document.createElement('div'); ls.className = 'ls';
        GROUPS.forEach(function(g){
          var present = g[1].filter(function(t){ return document.querySelector('#adminTabs button[data-t="'+t+'"]'); });
          if(!present.length) return;
          var gh = document.createElement('div'); gh.className = 'grp'; gh.textContent = g[0];
          ls.appendChild(gh);
          present.forEach(function(t){
            var it = document.createElement('button');
            it.type = 'button'; it.className = 'it'; it.setAttribute('data-t', t);
            var ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = iconOf(t);
            var lb = document.createElement('span'); lb.className = 'lb'; lb.textContent = labelOf(t);
            var bd = document.createElement('span'); bd.className = 'bdg'; bd.style.display = 'none';
            it.appendChild(ic); it.appendChild(lb);
            if(t==='acc' || t==='fb') it.appendChild(bd);
            it.onclick = function(){
              try{
                var orig = document.querySelector('#adminTabs button[data-t="'+t+'"]');
                if(orig) orig.click();
              }catch(e){}
              close();
            };
            ls.appendChild(it);
          });
        });
        dr.appendChild(ls);
        document.body.appendChild(dr);

        /* تزامن اسم القسم الحالي مع data-tab */
        try{
          new MutationObserver(refreshBar).observe(scr, {attributes:true, attributeFilter:['data-tab']});
        }catch(e){}

        /* زرار Esc يقفل */
        document.addEventListener('keydown', function(ev){
          try{ if(ev.key === 'Escape') close(); }catch(e){}
        });

        refreshBar();
      }catch(e){}
    }

    /* الدراور بيتبني أول ما اللوحة والتبويبات يظهروا */
    var tries = 0;
    var iv = setInterval(function(){
      try{
        tries++;
        if($('adminTabs')){ build(); clearInterval(iv); }
        else if(tries > 120){ clearInterval(iv); }
      }catch(e){}
    }, 250);
  }catch(e){}
})();


/* ============================================================
   الجزء ٢ من الملف: الاحتفال والمستويات
   ============================================================ */

/* celebrate.js: احتفال صغير عند كل إجابة صح + نظام مستويات بالنقاط مع بوب-أب "مستوى جديد"
   ملف جديد تماماً، مفيش أي تعديل في ملفات الأسئلة أو الكويز.
   - بيراقب #quizExp من بره: لما النص يبقى "✅ صح" بيعمل احتفال خفيف (قصاصات ملونة، أقل من ثانية).
   - النقاط بنفس معادلة لوحة الشرف: ٢ لكل إجابة صح + ١ لكل ١٠ دقايق مذاكرة.
   - أول مرة يحسب النقاط بيسجل المستوى الحالي كأساس من غير بوب-أب، وبعدها أي صعود بيظهر بوب-أب.
   - مفيش صوت في النسخة دي.
   - لو حصل أي خطأ بيسكت من غير ما يأثر على الكويز.
   التراجع = امسح سطر الـscript من الاندكس. */
(function(){
  'use strict';
  try{
    if(window.__tttCelebrate) return;
    window.__tttCelebrate = 1;

    /* المستويات: [النقاط المطلوبة, الاسم, الأيقونة] */
    var LV = [
      [0,    'بداية جديدة', '🌱'],
      [50,   'نشيط',        '⭐'],
      [150,  'مجتهد',       '📚'],
      [300,  'مثابر',       '🔥'],
      [600,  'متفوق',       '🚀'],
      [1000, 'بطل',         '🏆'],
      [2000, 'أسطورة',      '👑']
    ];

    var css = [
      '.celbit{position:fixed;z-index:80;pointer-events:none;border-radius:3px;opacity:1;',
      'animation:celFly var(--d,900ms) cubic-bezier(.15,.7,.4,1) forwards}',
      '@keyframes celFly{0%{transform:translate(0,0) rotate(0);opacity:1}',
      '70%{opacity:1}100%{transform:translate(var(--tx),var(--ty)) rotate(var(--rz));opacity:0}}',
      /* شرارة نصية في النص */
      '.celspark{position:fixed;z-index:80;pointer-events:none;font-size:22px;',
      'animation:celUp 900ms ease-out forwards}',
      '@keyframes celUp{0%{transform:translateY(0) scale(.6);opacity:0}25%{opacity:1}',
      '100%{transform:translateY(-70px) scale(1.25);opacity:0}}',
      /* شريحة المستوى جنب السكور */
      '#lvlChip{display:inline-flex;align-items:center;gap:6px;margin:6px auto 0;padding:5px 14px;',
      'border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.22);',
      'font-size:.8rem;font-weight:700;color:#e9d5ff;width:fit-content}',
      'html.xl #lvlChip{background:#ede9fe;color:#4c1d95;border-color:rgba(124,58,237,.2)}',
      /* بوب-أب المستوى الجديد: بينزل من فوق وبيختفي لوحده */
      '#lvlPop{position:fixed;top:14px;left:0;right:0;z-index:85;display:flex;justify-content:center;',
      'pointer-events:none;padding:0 16px}',
      '#lvlPop .card{pointer-events:auto;display:flex;align-items:center;gap:12px;max-width:360px;width:100%;',
      'background:linear-gradient(135deg,#7c3aed,#5b21b6);color:#fff;border-radius:20px;padding:12px 16px;',
      'box-shadow:0 10px 30px rgba(124,58,237,.5);border:1px solid rgba(255,255,255,.25);',
      'animation:lvlIn .35s cubic-bezier(.2,.9,.3,1.2)}',
      '#lvlPop .card .ic{font-size:2rem;flex:0 0 auto}',
      '#lvlPop .card .tx{flex:1 1 auto;text-align:start}',
      '#lvlPop .card .tx b{display:block;font-size:.95rem}',
      '#lvlPop .card .tx span{font-size:.78rem;opacity:.9}',
      '#lvlPop .card .x{flex:0 0 auto;background:rgba(255,255,255,.18);border:0;color:#fff;width:28px;height:28px;',
      'border-radius:10px;cursor:pointer;margin:0;padding:0;font-size:.85rem}',
      '#lvlPop.bye .card{animation:lvlOut .3s ease forwards}',
      '@keyframes lvlIn{from{transform:translateY(-80px);opacity:0}to{transform:none;opacity:1}}',
      '@keyframes lvlOut{to{transform:translateY(-80px);opacity:0}}',
      '@media (prefers-reduced-motion:reduce){.celbit,.celspark,#lvlPop .card{animation-duration:.01ms!important}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ttt-celebrate-css';
    st.textContent = css;
    document.head.appendChild(st);

    var COLORS = ['#fbbf24','#a78bfa','#f472b6','#34d399','#60a5fa','#f87171'];
    var SPARKS = ['✨','🎉','💜','⭐'];

    function $(id){ return document.getElementById(id); }
    function myNick(){
      try{
        if(typeof nick !== 'undefined' && nick) return nick;
        return localStorage.getItem('ttt_nick') || '';
      }catch(e){ return ''; }
    }
    function lvlOf(pts){
      var i = 0;
      for(var k = 0; k < LV.length; k++) if(pts >= LV[k][0]) i = k;
      return i;
    }

    /* ---------- الاحتفال الصغير ---------- */
    function burst(anchor){
      try{
        var r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
        var cx = r ? (r.left + r.width/2) : window.innerWidth/2;
        var cy = r ? Math.max(60, r.top) : 120;
        var box = document.createElement('div');
        document.body.appendChild(box);
        for(var i = 0; i < 12; i++){
          var p = document.createElement('span');
          p.className = 'celbit';
          var sz = 5 + Math.random()*6;
          p.style.width = sz + 'px'; p.style.height = sz + 'px';
          p.style.left = cx + 'px'; p.style.top = cy + 'px';
          p.style.background = COLORS[i % COLORS.length];
          p.style.setProperty('--tx', (Math.random()*220-110) + 'px');
          p.style.setProperty('--ty', (Math.random()*160+40) + 'px');
          p.style.setProperty('--rz', (Math.random()*540-270) + 'deg');
          p.style.setProperty('--d', (700 + Math.random()*400) + 'ms');
          box.appendChild(p);
        }
        var sp = document.createElement('span');
        sp.className = 'celspark';
        sp.textContent = SPARKS[Math.floor(Math.random()*SPARKS.length)];
        sp.style.left = (cx - 11) + 'px'; sp.style.top = (cy - 10) + 'px';
        box.appendChild(sp);
        setTimeout(function(){ try{ box.remove(); }catch(e){} }, 1300);
      }catch(e){}
    }

    /* ---------- شريحة المستوى ---------- */
    var chip = null;
    function ensureChip(){
      try{
        if(chip && chip.isConnected) return;
        var sc = $('quizScore');
        if(!sc) return;
        chip = document.createElement('div');
        chip.id = 'lvlChip';
        chip.style.display = 'none';
        sc.parentNode.insertBefore(chip, sc.nextSibling);
      }catch(e){}
    }
    function updateChip(){
      try{
        ensureChip();
        if(!chip) return;
        if(myPts === null || !myNick()){ chip.style.display = 'none'; return; }
        var li = lvlOf(myPts), L = LV[li], next = LV[li+1];
        chip.style.display = 'inline-flex';
        chip.textContent = L[2] + ' المستوى: ' + L[1] + ' · ' + myPts + ' نقطة' +
          (next ? ' · اللي بعده عند ' + next[0] : '');
      }catch(e){}
    }

    /* ---------- بوب-أب المستوى الجديد ---------- */
    var popTimer = null;
    function showPop(li){
      try{
        var old = $('lvlPop'); if(old) old.remove();
        var L = LV[li], next = LV[li+1];
        var pop = document.createElement('div');
        pop.id = 'lvlPop';
        var c = document.createElement('div'); c.className = 'card';
        var ic = document.createElement('div'); ic.className = 'ic'; ic.textContent = L[2];
        var tx = document.createElement('div'); tx.className = 'tx';
        var b = document.createElement('b'); b.textContent = '🎉 مبروك! وصلت مستوى ' + L[1];
        var s = document.createElement('span');
        s.textContent = 'نقاطك ' + myPts + (next ? ' · فاضل ' + (next[0]-myPts) + ' لمستوى ' + next[1] : ' · ده أعلى مستوى!');
        tx.appendChild(b); tx.appendChild(s);
        var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕';
        x.onclick = function(){ hidePop(); };
        c.appendChild(ic); c.appendChild(tx); c.appendChild(x);
        pop.appendChild(c);
        document.body.appendChild(pop);
        burst(c);
        clearTimeout(popTimer);
        popTimer = setTimeout(hidePop, 4500);
      }catch(e){}
    }
    function hidePop(){
      try{
        var pop = $('lvlPop'); if(!pop) return;
        pop.classList.add('bye');
        setTimeout(function(){ try{ pop.remove(); }catch(e){} }, 320);
      }catch(e){}
    }

    /* ---------- حساب النقاط ---------- */
    var myPts = null;
    function storeKey(){ return 'ttt_lvl_' + myNick(); }
    function setPts(pts, isBaseline){
      try{
        myPts = pts;
        updateChip();
        var k = storeKey(), raw = null;
        try{ raw = localStorage.getItem(k); }catch(e){}
        var li = lvlOf(pts);
        if(raw === null){
          /* أول مرة: سجّل الأساس من غير بوب-أب */
          try{ localStorage.setItem(k, String(li)); }catch(e){}
          return;
        }
        var stored = parseInt(raw, 10);
        if(isNaN(stored)) stored = li;
        if(li > stored){
          try{ localStorage.setItem(k, String(li)); }catch(e){}
          showPop(li);
        }
      }catch(e){}
    }

    var fetching = false;
    function fetchPts(){
      try{
        var n = myNick();
        if(!n || fetching) return;
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        fetching = true;
        Promise.resolve(sb.from('quiz_answers').select('correct').eq('nickname', n).limit(20000)).then(function(a){
          try{
            var ok = 0;
            ((a && a.data) || []).forEach(function(r){ if(r.correct) ok++; });
            Promise.resolve(sb.from('members').select('total_minutes').eq('nickname', n).limit(1)).then(function(m){
              fetching = false;
              try{
                var min = (m && m.data && m.data[0] && m.data[0].total_minutes) || 0;
                setPts(2*ok + Math.floor(min/10), true);
              }catch(e){}
            }, function(){ fetching = false; });
          }catch(e){ fetching = false; }
        }, function(){ fetching = false; });
      }catch(e){ fetching = false; }
    }

    /* ---------- رصد الإجابة الصح من بره ---------- */
    var lastSeen = '';
    function checkExp(){
      try{
        var e = $('quizExp'); if(!e) return;
        var qs = $('quizScreen');
        if(!qs || qs.classList.contains('hidden')) return;
        var t = (e.textContent || '').trim();
        if(t.indexOf('✅ صح') !== 0) return;
        if(t === lastSeen) return;
        lastSeen = t;
        burst(e);
        if(myPts !== null) setPts(myPts + 2, false);
      }catch(e){}
    }
    function watchExp(){
      try{
        var e = $('quizExp'); if(!e || e.__cel) return;
        e.__cel = 1;
        new MutationObserver(checkExp).observe(e, {childList:true, characterData:true, subtree:true});
      }catch(e){}
    }

    /* لما شاشة الكويز تتفتح أول مرة: جهّز الشريحة وهات النقاط */
    var loadedOnce = false;
    function watchQuiz(){
      try{
        var qs = $('quizScreen'); if(!qs || qs.__celW) return;
        qs.__celW = 1;
        new MutationObserver(function(){
          try{
            if(!qs.classList.contains('hidden')){
              ensureChip(); updateChip();
              if(!loadedOnce){ loadedOnce = true; fetchPts(); }
            }
          }catch(e){}
        }).observe(qs, {attributes:true, attributeFilter:['class']});
      }catch(e){}
    }

    var iv = setInterval(function(){
      try{
        watchExp(); watchQuiz();
        if($('quizExp') && $('quizScreen')) clearInterval(iv);
      }catch(e){}
    }, 700);
  }catch(e){}
})();


/* ============================================================
   الجزء ٣ من الملف: إضافات الشات (تثبيت + منشن + متصلين)
   ============================================================ */

/* chat-plus.js: إضافات الشات — تثبيت رسالة للأدمن + تعليم المنشن + عداد المتصلين
   ملف جديد تماماً، مفيش أي تعديل في كود الشات القديم.
   - التثبيت: زرار "📌 تثبيت" بيتحقق إن الشيت بتاع الأدمن (فيه زرار مسح) قبل ما يظهر.
     محتاج ملف SQL رقم 33 يتنفذ الأول؛ لو مش متنفذ الزرار بيفشل بهدوء ومفيش حاجة بتكسر.
   - المنشن: أي رسالة فيها @اسمي بتتعلم بإطار ذهبي. شغل كله في المتصفح.
   - المتصلين: عداد 🟢 في هيدر الشات بيشتغل بس والشات مفتوح (presence خفيف، مفيش "بيكتب").
   - لو حصل أي خطأ بيسكت من غير ما يأثر على الشات.
   التراجع = امسح سطر الـscript من الاندكس (+ سطور التراجع في ملف الـSQL لو حبيت). */
(function(){
  'use strict';
  try{
    if(window.__tttChatPlus) return;
    window.__tttChatPlus = 1;

    var css = [
      /* شريط الرسالة المثبتة */
      '#xPin{display:none;align-items:center;gap:8px;padding:8px 12px;flex:none;cursor:pointer;',
      'background:rgba(251,191,36,.12);border-bottom:1px solid rgba(251,191,36,.3);',
      'color:#fde68a;font-size:.82rem;line-height:1.5}',
      '#xPin.on{display:flex}',
      '#xPin .pi{flex:0 0 auto}',
      '#xPin .pt{flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#xPin .pt b{color:#fbbf24}',
      /* تعليم رسالة فيها منشن ليا */
      '#xCM .m.ment .b{box-shadow:0 0 0 2px #fbbf24 inset, 0 2px 12px rgba(251,191,36,.25)!important;',
      'background:rgba(251,191,36,.14)!important}',
      /* عداد المتصلين */
      '#xOnl{display:none;align-items:center;gap:5px;margin-inline-start:auto;',
      'font-size:.75rem;font-weight:700;color:#86efac;background:rgba(52,211,153,.12);',
      'border:1px solid rgba(52,211,153,.3);border-radius:999px;padding:3px 10px}',
      '#xOnl.on{display:inline-flex}',
      '#xOnl .dot{width:7px;height:7px;border-radius:50%;background:#34d399}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'ttt-chat-plus-css';
    st.textContent = css;
    document.head.appendChild(st);

    function $(id){ return document.getElementById(id); }
    function myNick(){
      try{
        if(typeof nick !== 'undefined' && nick) return nick;
        return localStorage.getItem('ttt_nick') || '';
      }catch(e){ return ''; }
    }
    function esc(s){ return String(s).replace(/[<>&"]/g, function(c){ return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]; }); }

    /* ================= تثبيت رسالة ================= */
    var pinBox = null, pinnedId = null, lastTapId = null, pinPoll = null;

    function ensurePinBox(){
      try{
        if(pinBox && pinBox.isConnected) return;
        var chat = $('xChat'); if(!chat) return;
        var hd = chat.querySelector('.hd'); if(!hd) return;
        pinBox = document.createElement('div');
        pinBox.id = 'xPin';
        pinBox.innerHTML = '<span class="pi">📌</span><span class="pt"></span>';
        pinBox.onclick = function(){
          try{
            if(pinnedId === null) return;
            var t = $('xCM') && $('xCM').querySelector('[data-id="'+pinnedId+'"]');
            if(t){ t.scrollIntoView({block:'center'}); t.classList.add('fl'); setTimeout(function(){ try{t.classList.remove('fl');}catch(e){} }, 1200); }
          }catch(e){}
        };
        hd.parentNode.insertBefore(pinBox, hd.nextSibling);
      }catch(e){}
    }

    function renderPin(row){
      try{
        ensurePinBox(); if(!pinBox) return;
        if(!row){ pinnedId = null; pinBox.classList.remove('on'); return; }
        pinnedId = row.id;
        pinBox.querySelector('.pt').innerHTML = '<b>' + esc(row.nickname||'') + ':</b> ' + esc(String(row.body||'').slice(0,90));
        pinBox.classList.add('on');
      }catch(e){}
    }

    function fetchPin(){
      try{
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        Promise.resolve(sb.from('chat_messages').select('id,nickname,body,pinned').eq('pinned', true).order('created_at', {ascending:false}).limit(1)).then(function(r){
          try{
            if(r && r.error){ renderPin(null); return; }
            var rows = (r && r.data) || [];
            var row = null;
            for(var i=0;i<rows.length;i++){ if(rows[i] && rows[i].pinned){ row = rows[i]; break; } }
            renderPin(row);
          }catch(e){}
        }, function(){});
      }catch(e){}
    }

    function doPin(id, on){
      try{
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        var done = function(){ setTimeout(fetchPin, 400); };
        if(on){
          Promise.resolve(sb.from('chat_messages').update({pinned:false}).eq('pinned', true)).then(function(){
            try{
              Promise.resolve(sb.from('chat_messages').update({pinned:true}).eq('id', id)).then(done, done);
            }catch(e){}
          }, done);
        }else{
          Promise.resolve(sb.from('chat_messages').update({pinned:false}).eq('id', id)).then(done, done);
        }
      }catch(e){}
    }

    /* زرار التثبيت جوه شيت الأكشنز: بيظهر بس لو الشيت فيه زرار مسح (يعني أدمن) */
    var pinBtn = null;
    function watchSheet(){
      try{
        var f = $('xCA'); if(!f || f.__cp) return;
        f.__cp = 1;
        new MutationObserver(function(){
          try{
            if(!f.classList.contains('on')) return;
            setTimeout(function(){ try{ injectPinBtn(f); }catch(e){} }, 60);
          }catch(e){}
        }).observe(f, {attributes:true, attributeFilter:['class']});
      }catch(e){}
    }
    function injectPinBtn(f){
      try{
        if(pinBtn && pinBtn.isConnected){ pinBtn.remove(); pinBtn = null; }
        var ac = f.querySelector('.ac'); if(!ac) return;
        var isAdmin = false;
        var bs = ac.querySelectorAll('button');
        for(var i=0;i<bs.length;i++){ if((bs[i].textContent||'').indexOf('مسح') !== -1){ isAdmin = true; break; } }
        if(!isAdmin || lastTapId === null) return;
        pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.textContent = (String(lastTapId) === String(pinnedId)) ? '📌 فك التثبيت' : '📌 تثبيت الرسالة';
        pinBtn.onclick = function(){
          try{
            var on = !((String(lastTapId) === String(pinnedId)));
            var id = lastTapId;
            f.classList.remove('on');
            doPin(id, on);
          }catch(e){}
        };
        ac.appendChild(pinBtn);
      }catch(e){}
    }

    /* بنفتكر آخر رسالة اتضغط عليها */
    function watchTaps(){
      try{
        var cm = $('xCM'); if(!cm || cm.__cp) return;
        cm.__cp = 1;
        cm.addEventListener('click', function(ev){
          try{
            var m = ev.target && ev.target.closest ? ev.target.closest('.m') : null;
            if(m && m.dataset && m.dataset.id) lastTapId = m.dataset.id;
          }catch(e){}
        }, true);
      }catch(e){}
    }

    /* ================= تعليم المنشن ================= */
    function scanMentions(){
      try{
        var cm = $('xCM'); if(!cm) return;
        var n = myNick(); if(!n) return;
        var tag = '@' + n;
        var ms = cm.querySelectorAll('.m');
        for(var i=0;i<ms.length;i++){
          var b = ms[i].querySelector('.b');
          if(!b) continue;
          var has = (b.textContent||'').indexOf(tag) !== -1;
          ms[i].classList.toggle('ment', has);
        }
      }catch(e){}
    }
    function watchMentions(){
      try{
        var cm = $('xCM'); if(!cm || cm.__cpM) return;
        cm.__cpM = 1;
        new MutationObserver(function(){
          try{ scanMentions(); }catch(e){}
        }).observe(cm, {childList:true});
      }catch(e){}
    }

    /* ================= عداد المتصلين ================= */
    var ch = null, onlSpan = null;
    function ensureOnl(){
      try{
        if(onlSpan && onlSpan.isConnected) return;
        var hd = $('xChat') && $('xChat').querySelector('.hd'); if(!hd) return;
        onlSpan = document.createElement('span');
        onlSpan.id = 'xOnl';
        onlSpan.innerHTML = '<span class="dot"></span><span class="n">1</span>';
        hd.appendChild(onlSpan);
      }catch(e){}
    }
    function setOnline(n){
      try{
        ensureOnl(); if(!onlSpan) return;
        if(n > 0){ onlSpan.querySelector('.n').textContent = String(n); onlSpan.classList.add('on'); }
        else onlSpan.classList.remove('on');
      }catch(e){}
    }
    function joinPresence(){
      try{
        if(ch) return;
        if(typeof sb === 'undefined' || !sb || !sb.channel) return;
        var key = myNick() || ('زائر-' + Math.random().toString(36).slice(2,8));
        ch = sb.channel('ttt-online-v1', {config:{presence:{key:key}}});
        ch.on('presence', {event:'sync'}, function(){
          try{
            var stt = ch.presenceState();
            setOnline(Object.keys(stt||{}).length);
          }catch(e){}
        });
        ch.subscribe(function(status){
          try{ if(status === 'SUBSCRIBED') ch.track({at: Date.now()}); }catch(e){}
        });
      }catch(e){ ch = null; }
    }
    function leavePresence(){
      try{
        if(ch){
          try{ ch.untrack(); }catch(e){}
          try{ sb.removeChannel(ch); }catch(e){}
          ch = null;
        }
        setOnline(0);
      }catch(e){}
    }

    /* ================= مراقبة فتح/قفل الشات ================= */
    function watchChat(){
      try{
        var chat = $('xChat'); if(!chat || chat.__cp) return;
        chat.__cp = 1;
        new MutationObserver(function(){
          try{
            var open = chat.classList.contains('on');
            if(open){
              ensurePinBox(); fetchPin();
              watchTaps(); watchSheet(); watchMentions(); scanMentions();
              joinPresence();
              clearInterval(pinPoll);
              pinPoll = setInterval(function(){ try{ fetchPin(); }catch(e){} }, 12000);
            }else{
              leavePresence();
              clearInterval(pinPoll); pinPoll = null;
            }
          }catch(e){}
        }).observe(chat, {attributes:true, attributeFilter:['class']});
      }catch(e){}
    }

    var iv = setInterval(function(){
      try{
        if($('xChat')){ watchChat(); ensureOnl(); clearInterval(iv); }
      }catch(e){}
    }, 500);
  }catch(e){}
})();


/* ============================================================
   الجزء ٤ من الملف: شكل الشات العصري
   ============================================================ */

/* chat-style.js: شكل عصري للشات — فقاعات أنعم، صور رمزية بحروف الأسماء، فواصل الأيام،
   حركة دخول للرسايل الجديدة، وشريط كتابة أشيك.
   ملف جديد تماماً، مفيش أي تعديل في كود الشات القديم، ومبيأثرش على الرد/الريأكشن/التثبيت/المنشن.
   شغال بتقنية "بعد كل رندر بظبط الشكل" لأن الشات بيعيد بناء رسايله من الأول كل تحديث.
   التراجع = امسح سطر الـscript من الاندكس. */
(function(){
  'use strict';
  try{
    if(window.__tttChatStyle) return;
    window.__tttChatStyle = 1;

    var css = [
      '#xChat{background:linear-gradient(180deg,#191244,#0e0b2e)!important}',
      '#xChat .hd{background:rgba(20,15,55,.75)!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);',
      'border-bottom:1px solid rgba(196,181,253,.18)!important}',
      '#xCM{scrollbar-width:thin;scrollbar-color:rgba(167,139,250,.35) transparent}',
      '#xCM::-webkit-scrollbar{width:5px}',
      '#xCM::-webkit-scrollbar-thumb{background:rgba(167,139,250,.35);border-radius:99px}',
      '#xCM .b{border-radius:20px 20px 20px 6px!important;padding:9px 14px!important;',
      'box-shadow:0 2px 8px rgba(0,0,0,.22);transition:transform .12s ease}',
      '#xCM .m.me .b{background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;',
      'border-radius:20px 20px 6px 20px!important;box-shadow:0 3px 12px rgba(124,58,237,.35)}',
      '#xCM .m.ot .b{background:rgba(255,255,255,.09)!important;border:1px solid rgba(196,181,253,.14)!important;',
      'border-radius:20px 20px 20px 6px!important}',
      '#xCM .nm{letter-spacing:.1px}',
      '#xCM .q{border-right:3px solid #fbbf24!important;border-radius:10px!important;background:rgba(0,0,0,.28)!important}',
      '#xCM .rx{display:flex!important;flex:none!important;gap:4px!important;justify-content:flex-start;margin-top:4px}',
      '#xCM .m.ot .rx{flex-basis:100%;margin-inline-start:38px}',
      '#xCM .m.me .rx{justify-content:flex-end}',
      '#xCM .rx button{flex:none!important;width:auto!important;border-radius:999px!important;background:rgba(255,255,255,.1)!important;',
      'border:1px solid rgba(196,181,253,.18)!important;font-size:.8rem!important;padding:2px 9px!important}',
      '#xCM .rx button.mine{background:rgba(124,58,237,.4)!important;border-color:rgba(167,139,250,.5)!important}',
      '#xCM .m.nw{animation:csIn .28s cubic-bezier(.2,.8,.3,1.1)}',
      '@keyframes csIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}',
      '#xCM .m{position:relative}',
      '.csav{width:30px;height:30px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;',
      'font-size:.8rem;font-weight:900;color:#fff;margin-inline-end:6px;margin-top:auto;margin-bottom:2px;',
      'box-shadow:0 2px 6px rgba(0,0,0,.3)}',
      '#xCM .m.ot{flex-direction:row!important;flex-wrap:wrap;align-items:flex-end}',
      '#xCM .m.ot .b{max-width:calc(100% - 38px)}',
      '#xCM .m.ot .tm{flex-basis:100%}',
      '.csds{align-self:center;margin:10px 0 4px;padding:4px 14px;border-radius:999px;',
      'background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.18);',
      'font-size:.72rem;font-weight:700;color:#c4b5fd}',
      '#xCI{background:rgba(20,15,55,.75)!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);',
      'border-top:1px solid rgba(196,181,253,.18)!important;padding:10px 12px calc(10px + env(safe-area-inset-bottom))!important}',
      '#xCI textarea{border-radius:24px!important;background:rgba(255,255,255,.07)!important;',
      'border:1px solid rgba(196,181,253,.22)!important;transition:border-color .18s ease,box-shadow .18s ease}',
      '#xCI textarea:focus{outline:none;border-color:rgba(167,139,250,.6)!important;box-shadow:0 0 0 3px rgba(124,58,237,.18)}',
      '#xCI button{background:linear-gradient(135deg,#a78bfa,#7c3aed)!important;box-shadow:0 4px 12px rgba(124,58,237,.4);',
      'transition:transform .12s ease}',
      '#xCI button:active{transform:scale(.9)}',
      '#xCRp{border-radius:14px 14px 0 0!important;background:rgba(124,58,237,.18)!important}',
      '@media (prefers-reduced-motion:reduce){#xCM .m.nw{animation:none!important}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ttt-chat-style-css';
    st.textContent = css;
    document.head.appendChild(st);

    function $(id){ return document.getElementById(id); }

    var PAL = ['#7c3aed','#db2777','#0891b2','#059669','#d97706','#dc2626','#4f46e5','#0d9488'];
    function colorOf(name){
      var h = 0;
      for(var i=0;i<name.length;i++) h = (h*31 + name.charCodeAt(i)) >>> 0;
      return PAL[h % PAL.length];
    }

    var dates = {}, fetched = false, fetching = false;
    function fetchDates(){
      try{
        if(fetching) return;
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        fetching = true;
        Promise.resolve(sb.from('chat_messages').select('id,created_at').order('created_at', {ascending:false}).limit(200)).then(function(r){
          fetching = false; fetched = true;
          try{
            ((r && r.data) || []).forEach(function(row){ if(row && row.id != null) dates[String(row.id)] = row.created_at; });
            restyle();
          }catch(e){}
        }, function(){ fetching = false; });
      }catch(e){ fetching = false; }
    }

    function dayLabel(iso){
      try{
        var d = new Date(iso);
        if(isNaN(d)) return '';
        var today = new Date(); today.setHours(0,0,0,0);
        var day = new Date(d); day.setHours(0,0,0,0);
        var diff = Math.round((today - day) / 86400000);
        if(diff === 0) return 'النهارده';
        if(diff === 1) return 'إمبارح';
        return d.toLocaleDateString('ar-EG', {weekday:'long', day:'numeric', month:'long'});
      }catch(e){ return ''; }
    }

    var seen = {}, firstPass = true, busy = false, pendingFetch = null, lastSig = '';

    function restyle(){
      if(busy) return;
      try{
        var cm = $('xCM'); if(!cm) return;
        busy = true;
        var ms = cm.querySelectorAll('.m');
        var unknown = false, i, m, id;

        /* 1) صور رمزية + تتبع الجديد (مش بتعمل تغييرات لو كل حاجة متعملة) */
        for(i=0;i<ms.length;i++){
          m = ms[i]; id = m.dataset ? m.dataset.id : null;
          if(id !== null && id !== undefined && !seen[id]){
            seen[id] = 1;
            if(!firstPass) m.classList.add('nw');
            if(!dates[id]) unknown = true;
          }
          if(m.classList.contains('ot') && !m.querySelector('.csav')){
            var nm = m.querySelector('.nm');
            var name = nm ? (nm.textContent||'').trim() : '';
            if(name && name !== 'الأدمن'){
              var av = document.createElement('span');
              av.className = 'csav';
              av.textContent = name.charAt(0);
              av.style.background = colorOf(name);
              m.insertBefore(av, m.firstChild);
            }
          }
        }
        firstPass = false;

        /* 2) فواصل الأيام: نحسب البصمة المطلوبة، ولو زي الموجود منغيرش حاجة */
        var want = [], lastDay = null;
        for(i=0;i<ms.length;i++){
          m = ms[i]; id = m.dataset ? m.dataset.id : null;
          if(id === null || id === undefined) continue;
          var lbl = dates[id] ? dayLabel(dates[id]) : (fetched ? 'النهارده' : '');
          if(lbl && lbl !== lastDay){ lastDay = lbl; want.push(id + '|' + lbl); }
        }
        var have = [];
        var olds = cm.querySelectorAll('.csds');
        for(i=0;i<olds.length;i++){
          var nx = olds[i].nextElementSibling;
          have.push((nx && nx.dataset ? nx.dataset.id : '?') + '|' + olds[i].textContent);
        }
        var wantSig = want.join('\n'), haveSig = have.join('\n');
        if(wantSig !== haveSig){
          for(i=0;i<olds.length;i++) olds[i].remove();
          lastDay = null;
          var wi = 0;
          for(i=0;i<ms.length;i++){
            m = ms[i]; id = m.dataset ? m.dataset.id : null;
            if(id === null || id === undefined) continue;
            var l2 = dates[id] ? dayLabel(dates[id]) : (fetched ? 'النهارده' : '');
            if(l2 && l2 !== lastDay){
              lastDay = l2;
              var ds = document.createElement('div');
              ds.className = 'csds';
              ds.textContent = l2;
              m.parentNode.insertBefore(ds, m);
              wi++;
            }
          }
        }
        lastSig = wantSig;

        busy = false;

        if(unknown && fetched){
          clearTimeout(pendingFetch);
          pendingFetch = setTimeout(function(){ try{ fetchDates(); }catch(e){} }, 1500);
        }else if(!fetched){
          fetchDates();
        }
      }catch(e){ busy = false; }
    }
    function watch(){
      try{
        var cm = $('xCM'); if(!cm || cm.__cs) return false;
        cm.__cs = 1;
        new MutationObserver(function(){
          try{ restyle(); }catch(e){}
        }).observe(cm, {childList:true});
        restyle();
        return true;
      }catch(e){ return false; }
    }

    var iv = setInterval(function(){
      try{
        if(watch()) clearInterval(iv);
      }catch(e){}
    }, 500);
  }catch(e){}
})();
;
/* chat-files.js — رفع صور و PDF في شات الطلاب (زي واتساب)
   ملف جديد لوحده. مش بيلمس أي ملف قديم.
   إلغاء كل حاجة: امسح سطر <script src="chat-files.js"></script> من index.html.

   طريقة الشغل بدون أي تعديل في قاعدة البيانات:
   - الصورة/الـPDF بيترفع على Storage bucket اسمه "chat".
   - الرسالة بتتخزن في chat_messages.body بشكل:  [[IMG]]https://...  أو  [[PDF]]https://...|اسم الملف
   - الملف ده بيحوّل الرسالة لعنصر صورة أو كارت PDF وقت العرض. */
(function () {
  'use strict';
  if (window.__chatFiles) return;
  window.__chatFiles = 1;

  var BUCKET = 'chat';
  var MAX_IMG_BYTES = 12 * 1024 * 1024;   /* قبل الضغط */
  var MAX_PDF_BYTES = 15 * 1024 * 1024;
  var INLINE_MAX = 900 * 1024;            /* لو التخزين مرفوض: أقصى حجم يتحط جوه الرسالة */
  var TARGET_IMG_BYTES = 170 * 1024;      /* بعد الضغط */
  var MAX_DIM = 1600;

  function $(id) { return document.getElementById(id); }
  function myNick() {
    try {
      if (typeof nick !== 'undefined' && nick) return nick;
      return localStorage.getItem('ttt_nick') || '';
    } catch (e) { return ''; }
  }
  function esc(s) {
    return String(s).replace(/[<>&"]/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
    });
  }
  function fmtSize(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return Math.round(b / 1024) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.id = 'cfToast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('on'); }, 10);
    setTimeout(function () {
      t.classList.remove('on');
      setTimeout(function () { try { t.remove(); } catch (e) {} }, 300);
    }, 2600);
  }

  /* ---------- CSS ---------- */
  function addCss() {
    if (document.getElementById('cf-css')) return;
    var css = [
      '#cfBtn{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;',
      'border:1px solid rgba(56,189,248,.45);background:rgba(56,189,248,.12);color:#7dd3fc;font-size:1.05rem;cursor:pointer;padding:0}',
      '#cfBtn:active{transform:scale(.94)}',
      '#cfBtn.busy{opacity:.5;pointer-events:none}',
      '#cfToast{position:fixed;left:50%;bottom:96px;transform:translate(-50%,10px);z-index:99999;max-width:88vw;',
      'background:#0b1220;color:#e2e8f0;border:1px solid rgba(56,189,248,.4);border-radius:12px;padding:9px 14px;',
      'font-size:.85rem;font-weight:700;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;text-align:center}',
      '#cfToast.on{opacity:1;transform:translate(-50%,0)}',
      '.cfImg{display:block;max-width:100%;max-height:300px;width:auto;min-width:120px;object-fit:cover;border-radius:12px;margin-top:2px;cursor:pointer;background:#0b1220}',
      '.cfImgLoad{width:100%;height:140px;border-radius:12px;background:linear-gradient(90deg,#1e293b,#334155,#1e293b);',
      'background-size:200% 100%;animation:cfSh 1.2s linear infinite}',
      '@keyframes cfSh{0%{background-position:0 0}100%{background-position:-200% 0}}',
      '.cfPdf{display:flex;align-items:center;gap:9px;margin-top:2px;padding:10px 12px;border-radius:12px;',
      'background:rgba(239,68,68,.12);border:1px solid rgba(248,113,113,.4);text-decoration:none;color:inherit}',
      '.cfPdf .ic{flex:0 0 auto;width:34px;height:34px;border-radius:9px;background:#ef4444;color:#fff;font-size:.72rem;',
      'font-weight:800;display:flex;align-items:center;justify-content:center}',
      '.cfPdf .tx{min-width:0;display:flex;flex-direction:column;line-height:1.35}',
      '.cfPdf .cfn{font-size:.83rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:52vw}',
      '.cfPdf .cfs{font-size:.7rem;opacity:.7}',
      '.cfView{position:fixed;inset:0;z-index:99998;background:rgba(2,6,23,.94);display:flex;align-items:center;',
      'justify-content:center;padding:12px;flex-direction:column;gap:10px}',
      '.cfView img{max-width:100%;max-height:82vh;border-radius:10px;object-fit:contain}',
      '.cfView .x{align-self:flex-end;background:#1e293b;color:#e2e8f0;border:1px solid rgba(148,163,184,.4);',
      'border-radius:10px;padding:7px 14px;font-weight:800;font-size:.85rem}'
    ].join('');
    var st = document.createElement('style');
    st.id = 'cf-css';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- ضغط الصور قبل الرفع ---------- */
  function compress(file) {
    return new Promise(function (resolve) {
      try {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () {
          var w = img.naturalWidth, h = img.naturalHeight;
          var scale = Math.min(1, MAX_DIM / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
          URL.revokeObjectURL(url);
          var q = 0.82, tries = 0;
          function attempt() {
            cv.toBlob(function (blob) {
              if (!blob) { resolve(file); return; }
              if (blob.size > TARGET_IMG_BYTES && tries < 5 && q > 0.4) {
                q -= 0.12; tries++; attempt(); return;
              }
              resolve(blob);
            }, 'image/jpeg', q);
          }
          attempt();
        };
        img.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
        img.src = url;
      } catch (e) { resolve(file); }
    });
  }

  /* ---------- الرفع ---------- */
  function safeName(name) {
    return String(name || 'file').replace(/[^\w.\-\u0600-\u06FF]+/g, '_').slice(-60);
  }

  function upload(file) {
    return new Promise(function (resolve, reject) {
      try {
        if (typeof sb === 'undefined' || !sb || !sb.storage) { reject(new Error('sb')); return; }
        var isPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
        var ext = isPdf ? 'pdf' : 'jpg';
        var path = 'u/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
        var opts = { contentType: isPdf ? 'application/pdf' : 'image/jpeg', upsert: false };
        Promise.resolve(sb.storage.from(BUCKET).upload(path, file, opts)).then(function (r) {
          if (r && r.error) { reject(r.error); return; }
          var pub = sb.storage.from(BUCKET).getPublicUrl(path);
          var url = pub && pub.data && pub.data.publicUrl;
          if (!url) { reject(new Error('url')); return; }
          resolve({ url: url, isPdf: isPdf });
        }, reject);
      } catch (e) { reject(e); }
    });
  }

  function toDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      try {
        var r = new FileReader();
        r.onload = function () { resolve(String(r.result || '')); };
        r.onerror = function () { reject(new Error('read')); };
        r.readAsDataURL(blob);
      } catch (e) { reject(e); }
    });
  }

  /* بيحاول Storage الأول؛ لو الصلاحيات رفضت بيرجع يحط الملف جوه الرسالة نفسها */
  function uploadSmart(blob, isPdf, name) {
    return upload(blob).then(function (res) {
      return { src: res.url, mode: 'storage', isPdf: res.isPdf };
    }).catch(function (err) {
      var msg = String((err && (err.message || err.error_description || err.statusCode)) || '');
      var blocked = /row-level security|AccessDenied|403|401|bucket|not found/i.test(msg);
      if (!blocked) throw err;
      if (blob.size > INLINE_MAX) {
        var e2 = new Error('toobig'); e2.inline = true; throw e2;
      }
      return toDataUrl(blob).then(function (d) {
        return { src: d, mode: 'inline', isPdf: isPdf };
      });
    });
  }

  function sendRow(body) {
    return new Promise(function (resolve, reject) {
      try {
        var nk = myNick();
        if (!nk) { reject(new Error('nonick')); return; }
        var row = { nickname: nk, body: body };
        try { if (typeof J === 'function') row.dev = J(); } catch (e) {}
        Promise.resolve(sb.from('chat_messages').insert(row)).then(function (r) {
          if (r && r.error) { reject(r.error); return; }
          resolve(true);
        }, reject);
      } catch (e) { reject(e); }
    });
  }

  function handleFile(file) {
    var btn = $('cfBtn');
    if (!file) return;
    var isPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
    var isImg = /^image\//.test(file.type);
    if (!isPdf && !isImg) { toast('صور و PDF بس'); return; }
    if (!myNick()) { toast('سجّل اسمك الأول من الصفحة الرئيسية'); return; }
    if (isPdf && file.size > MAX_PDF_BYTES) { toast('الـPDF كبير.. أقصى حد 15 ميجا'); return; }
    if (isImg && file.size > MAX_IMG_BYTES) { toast('الصورة كبيرة.. أقصى حد 12 ميجا'); return; }

    if (btn) btn.classList.add('busy');
    toast(isPdf ? 'بيرفع الـPDF…' : 'بيضغط الصورة ويرفعها…');

    var prep = isPdf ? Promise.resolve(file) : compress(file);
    prep.then(function (blob) {
      if (!blob) { toast('مقدرتش أقرا الصورة'); if (btn) btn.classList.remove('busy'); return; }
      return uploadSmart(blob, isPdf, file.name).then(function (res) {
        var body = res.isPdf
          ? '[[PDF]]' + res.src + '|' + safeName(file.name) + '|' + fmtSize(blob.size)
          : '[[IMG]]' + res.src;
        return sendRow(body).then(function () {
          toast(res.mode === 'storage' ? 'اتبعت ✓' : 'اتبعت ✓ (وضع النسخة الاحتياطية)');
        });
      });
    }).catch(function (err) {
      var msg = String((err && (err.message || err.error_description)) || '');
      if (err && err.message === 'nonick') toast('سجّل اسمك الأول');
      else if (err && err.message === 'toobig') toast('الملف كبير على الوضع الحالي — أقصى حد 900 كيلو');
      else if (/bucket|not found/i.test(msg)) toast('مشكلة في الإعداد (bucket) — كلّم الأدمن');
      else toast('مقدرتش أرفع.. جرّب تاني');
    }).then(function () {
      if (btn) btn.classList.remove('busy');
      try { if (typeof window.__cfRefresh === 'function') window.__cfRefresh(); } catch (e) {}
    });
  }

  /* ---------- عرض المرفقات جوه الرسايل ---------- */
  var MARK = /^\[\[(IMG|PDF)\]\]((?:https?:\/\/|data:)[^\s|]+)(?:\|([^|]*)\|([^|]*))?$/;

  function paint(bubble) {
    try {
      if (!bubble || bubble.__cf) return;
      var tn = null, kids = bubble.childNodes;
      for (var i = kids.length - 1; i >= 0; i--) {
        if (kids[i].nodeType === 3 && kids[i].nodeValue && kids[i].nodeValue.indexOf('[[') > -1) { tn = kids[i]; break; }
      }
      if (!tn) return;
      var m = String(tn.nodeValue).trim().match(MARK);
      if (!m) return;
      bubble.__cf = 1;
      var kind = m[1], url = m[2], name = m[3] || '', size = m[4] || '';
      var el;
      if (kind === 'IMG') {
        el = document.createElement('img');
        el.className = 'cfImg';
        el.loading = 'lazy';
        el.decoding = 'async';
        el.src = url;
        el.alt = 'صورة';
        el.onclick = function (e) { e.stopPropagation(); view(url); };
      } else {
        el = document.createElement('a');
        el.className = 'cfPdf';
        el.href = url;
        el.target = '_blank';
        el.rel = 'noopener';
        el.onclick = function (e) { e.stopPropagation(); };
        el.innerHTML = '<span class="ic">PDF</span><span class="tx"><span class="cfn">' +
          esc(name || 'ملف PDF') + '</span><span class="cfs">' + esc(size || 'افتح الملف') + '</span></span>';
      }
      tn.parentNode.replaceChild(el, tn);
    } catch (e) {}
  }

  function sweep() {
    var box = $('xCM');
    if (!box) return;
    var bs = box.querySelectorAll('.b');
    for (var i = 0; i < bs.length; i++) paint(bs[i]);
    /* معاينة صورة في التثبيت والرد */
    var pin = $('xPin');
    if (pin && pin.textContent.indexOf('[[') > -1) {
      var pt = pin.querySelector('.pt');
      if (pt) pt.textContent = pt.textContent.replace(/\[\[(IMG|PDF)\]\][^\s|]*(\|[^|]*\|[^|]*)?/g, function (_, k) {
        return k === 'IMG' ? '📷 صورة' : '📄 PDF';
      });
    }
  }

  function view(url) {
    var d = document.createElement('div');
    d.className = 'cfView';
    d.innerHTML = '<button class="x" type="button">إغلاق ✕</button>';
    var img = document.createElement('img');
    img.src = url;
    d.appendChild(img);
    d.querySelector('.x').onclick = function () { d.remove(); };
    d.onclick = function (e) { if (e.target === d) d.remove(); };
    document.body.appendChild(d);
  }

  /* ---------- زرار الرفع ---------- */
  function build() {
    var bar = $('xCI');
    if (!bar) return false;
    if ($('cfBtn')) return true;
    addCss();
    var b = document.createElement('button');
    b.id = 'cfBtn';
    b.type = 'button';
    b.setAttribute('aria-label', 'رفع صورة أو PDF');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:19px;height:19px"><path d="M21.4 11.05l-9.19 9.19a5.5 5.5 0 0 1-7.78-7.78l9.19-9.19a3.67 3.67 0 1 1 5.19 5.19l-9.2 9.19a1.83 1.83 0 0 1-2.59-2.59l8.49-8.48"/></svg>';
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.id = 'cfInput';
    inp.accept = 'image/*,application/pdf';
    inp.style.display = 'none';
    b.onclick = function (e) { e.stopPropagation(); inp.click(); };
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      inp.value = '';
      if (f) handleFile(f);
    };
    var ta = $('xCTx');
    if (ta && ta.parentNode === bar) bar.insertBefore(b, ta);
    else bar.insertBefore(b, bar.firstChild);
    bar.appendChild(inp);
    /* لصق صورة من الكليبورد */
    try {
      if (ta && !ta.__cfPaste) {
        ta.__cfPaste = 1;
        ta.addEventListener('paste', function (ev) {
          try {
            var dt = ev.clipboardData;
            if (!dt || !dt.items) return;
            for (var i = 0; i < dt.items.length; i++) {
              var it = dt.items[i];
              if (it.kind === 'file') {
                var f = it.getAsFile();
                if (f) { ev.preventDefault(); handleFile(f); return; }
              }
            }
          } catch (e) {}
        });
      }
    } catch (e) {}

    /* سحب وإفلات على الشات */
    try {
      var chat = $('xChat');
      if (chat && !chat.__cfDrop) {
        chat.__cfDrop = 1;
        chat.addEventListener('dragover', function (ev) { ev.preventDefault(); });
        chat.addEventListener('drop', function (ev) {
          try {
            if (!ev.dataTransfer || !ev.dataTransfer.files || !ev.dataTransfer.files.length) return;
            ev.preventDefault();
            handleFile(ev.dataTransfer.files[0]);
          } catch (e) {}
        });
      }
    } catch (e) {}

    var box = $('xCM');
    if (box && !box.__cfObs) {
      box.__cfObs = 1;
      try {
        new MutationObserver(function () { sweep(); }).observe(box, { childList: true, subtree: true });
      } catch (e) {}
    }
    sweep();
    return true;
  }

  if (!build()) {
    var tries = 0;
    var w = setInterval(function () { if (build() || ++tries > 60) clearInterval(w); }, 400);
  }
  try {
    new MutationObserver(function () { build(); }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
})();

/* ================== المينشنز + ترتيب الشات ================== */
(function () {
  'use strict';
  if (window.__chatMentions) return;
  window.__chatMentions = 1;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[<>&"]/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
    });
  }
  function myNick() {
    try {
      if (typeof nick !== 'undefined' && nick) return nick;
      return localStorage.getItem('ttt_nick') || '';
    } catch (e) { return ''; }
  }

  function addCss() {
    if (document.getElementById('cfm-css')) return;
    var css = [
      /* لوحة المينشن */
      '#cfmBox{position:absolute;left:8px;right:8px;bottom:56px;max-height:190px;overflow-y:auto;z-index:50;',
      'background:#0b1220;border:1px solid rgba(56,189,248,.4);border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.5);display:none}',
      '#cfmBox.on{display:block}',
      '#cfmBox .hd2{font-size:.7rem;font-weight:800;color:#7dd3fc;padding:7px 12px 4px}',
      '#cfmBox button{display:block;width:100%;text-align:right;background:none;border:0;color:#e2e8f0;',
      'padding:9px 12px;font:inherit;font-size:.86rem;font-weight:700;cursor:pointer}',
      '#cfmBox button.act{background:rgba(56,189,248,.18)}',
      '#cfmBox .av{display:inline-flex;width:22px;height:22px;border-radius:50%;background:rgba(56,189,248,.25);',
      'color:#7dd3fc;font-size:.68rem;align-items:center;justify-content:center;margin-inline-end:7px;font-weight:800}',
      /* تمييز المينشن جوه الرسالة */
      '.cfmM{color:#7dd3fc;font-weight:800;background:rgba(56,189,248,.14);border-radius:6px;padding:0 3px}',
      '.m.me .cfmM{color:#e0f2fe;background:rgba(255,255,255,.18)}',
      /* التطبيق نفسه بيعمل فواصل أيام وتجميع للمرسلين — مش بنكررهم */
    ].join('');
    var st = document.createElement('style');
    st.id = 'cfm-css';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- قائمة الأسماء ---------- */
  var names = [], lastFetch = 0;

  function harvest() {
    var box = $('xCM');
    if (box) {
      var ns = box.querySelectorAll('.nm');
      for (var i = 0; i < ns.length; i++) {
        var t = (ns[i].textContent || '').trim();
        if (t && t !== 'الأدمن' && names.indexOf(t) < 0) names.push(t);
      }
    }
    var me = myNick();
    if (me && names.indexOf(me) < 0) names.push(me);
  }

  function fetchNames() {
    try {
      if (typeof sb === 'undefined' || !sb || !sb.from) return;
      if (Date.now() - lastFetch < 60000) return;
      lastFetch = Date.now();
      Promise.resolve(sb.from('chat_messages').select('nickname').order('created_at', { ascending: false }).limit(500)).then(function (r) {
        if (r && r.data) {
          r.data.forEach(function (x) {
            var n = (x && x.nickname || '').trim();
            if (n && names.indexOf(n) < 0) names.push(n);
          });
        }
      }, function () {});
    } catch (e) {}
  }

  /* ---------- لوحة الاقتراحات ---------- */
  var box = null, items = [], act = 0, query = '', startPos = -1;

  function ensureBox() {
    var chat = $('xChat');
    if (!chat) return null;
    if (box && box.isConnected) return box;
    box = document.createElement('div');
    box.id = 'cfmBox';
    chat.appendChild(box);
    return box;
  }

  function close() {
    if (box) box.classList.remove('on');
    items = []; query = ''; startPos = -1;
  }

  function draw() {
    var b = ensureBox();
    if (!b) return;
    if (!items.length) { close(); return; }
    var html = '<div class="hd2">اختار حد تذكره</div>';
    items.forEach(function (n, i) {
      html += '<button type="button" data-i="' + i + '" class="' + (i === act ? 'act' : '') + '">' +
        '<span class="av">' + esc(n.slice(0, 1)) + '</span>' + esc(n) + '</button>';
    });
    b.innerHTML = html;
    b.classList.add('on');
    var btns = b.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].onmousedown = function (e) {
        e.preventDefault();
        pick(+this.getAttribute('data-i'));
      };
    }
  }

  function open(ta, q, pos) {
    harvest();
    fetchNames();
    query = q;
    startPos = pos;
    var ql = q.toLowerCase();
    items = names.filter(function (n) {
      return !ql || n.toLowerCase().indexOf(ql) > -1;
    }).slice(0, 8);
    act = 0;
    draw();
  }

  function pick(i) {
    var ta = $('xCTx');
    if (!ta || !items[i] || startPos < 0) return;
    var val = ta.value;
    var before = val.slice(0, startPos);
    var after = val.slice(ta.selectionStart);
    var insert = '@' + items[i] + ' ';
    ta.value = before + insert + after;
    var p = (before + insert).length;
    try { ta.setSelectionRange(p, p); } catch (e) {}
    close();
    ta.focus();
    try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  }

  function onInput(e) {
    var ta = e.target;
    if (!ta || ta.id !== 'xCTx') return;
    var val = ta.value || '';
    var pos = ta.selectionStart || 0;
    var upto = val.slice(0, pos);
    var m = upto.match(/(^|[\s\u00a0])@([^\s@]{0,20})$/);
    if (!m) { close(); return; }
    open(ta, m[2] || '', pos - (m[2] || '').length - 1);
  }

  function onKey(e) {
    if (!box || !box.classList.contains('on')) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); act = (act + 1) % items.length; draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); act = (act - 1 + items.length) % items.length; draw(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(act); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  }

  /* ---------- تمييز المينشن + الترتيب ---------- */
  function highlight(bubble) {
    try {
      if (!bubble || bubble.__cfh) return;
      var kids = bubble.childNodes;
      for (var i = 0; i < kids.length; i++) {
        var n = kids[i];
        if (n.nodeType !== 3 || !n.nodeValue || n.nodeValue.indexOf('@') < 0) continue;
        var parts = n.nodeValue.split(/(@[\u0600-\u06FF\w.]{2,30})/g);
        if (parts.length < 3) continue;
        bubble.__cfh = 1;
        var frag = document.createDocumentFragment();
        parts.forEach(function (p) {
          if (/^@[\u0600-\u06FF\w.]{2,30}$/.test(p)) {
            var sp = document.createElement('span');
            sp.className = 'cfmM';
            sp.textContent = p;
            frag.appendChild(sp);
          } else if (p) frag.appendChild(document.createTextNode(p));
        });
        bubble.replaceChild(frag, n);
        return;
      }
    } catch (e) {}
  }

  function organize() {
    var boxEl = $('xCM');
    if (!boxEl) return;
    /* نضّف أي فواصل قديمة اتحطت بنسخة سابقة (التطبيق عنده فواصله) */
    var old = boxEl.querySelectorAll('.cfmDay');
    for (var k = 0; k < old.length; k++) { try { old[k].remove(); } catch (e) {} }
    var bs = boxEl.querySelectorAll('.b');
    for (var i = 0; i < bs.length; i++) highlight(bs[i]);
  }

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(function () {
      pending = false;
      try { organize(); } catch (e) {}
    }, 120);
  }

  function start() {
    var ta = $('xCTx');
    var boxEl = $('xCM');
    if (!ta || !boxEl) return false;
    addCss();
    if (!ta.__cfm) {
      ta.__cfm = 1;
      ta.addEventListener('input', onInput, true);
      ta.addEventListener('keydown', onKey, true);
      ta.addEventListener('blur', function () { setTimeout(close, 150); });
    }
    if (!boxEl.__cfmObs) {
      boxEl.__cfmObs = 1;
      try { new MutationObserver(schedule).observe(boxEl, { childList: true, subtree: true }); } catch (e) {}
    }
    schedule();
    return true;
  }

  if (!start()) {
    var n = 0;
    var w = setInterval(function () { if (start() || ++n > 60) clearInterval(w); }, 400);
  }
  try { new MutationObserver(function () { start(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
})();
;
/* honorboard-v2.js — نسخة تحسينات لوحة الشرف + شاشة الأسئلة
   الملف ده ملف جديد لوحده. مفيش أي تعديل في app1.js / app2.js / schedule.js.
   اللي بيعمله:
   1) يشيل كارت «ترتيب الأسئلة» من شاشة الأسئلة، والمواد تاخد المساحة كلها.
   2) يشيل سطر شرح النقاط اللي فوق لوحة الشرف.
   3) لوحة الشرف تعرض كل اللي جاوب سؤال واحد على الأقل (بدون سقف 50).
   4) الشاشة نفسها ثابتة، والقائمة بس هي اللي بتتحرك جوه كارت الترتيب.
   5) يغيّر اسم زرار «ملازم» في الشريط السفلي لـ «PDF» من غير لمس الملفات الأساسية.
   لإلغاء كل حاجة: امسح سطر <script src="honorboard-v2.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__honorV2) return;
  window.__honorV2 = 1;

  /* ---------- 1) تنسيقات ---------- */
  try {
    var css = [
      /* شاشة الأسئلة: كارت المواد ياخد المساحة اللي كان فيها ترتيب الأسئلة */
      '#quizSubjects > .card:first-child{flex:1 1 auto!important;min-height:0}',
      '#quizSubjects > .card:first-child #subjList{flex:1 1 auto!important;min-height:0;overflow-y:auto;overscroll-behavior:contain}',

      /* شاشة الشرف: الصفحة نفسها ثابتة، القائمة بس بتتحرك */
      'body:has(#honorScreen:not(.hidden)){height:100dvh!important;min-height:0!important;overflow:hidden!important}',
      'body:has(#honorScreen:not(.hidden)) > *{flex-shrink:0}',
      '#honorScreen:not(.hidden){flex:1 1 0!important;min-height:0;display:flex!important;flex-direction:column;padding-bottom:0!important}',
      '#honorScreen:not(.hidden) > .card{margin-bottom:8px!important;flex:none}',
      '#honorScreen:not(.hidden) > .card:last-child{flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden;margin-bottom:0!important}',
      '#honorList{flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'honor-v2-css';
    st.textContent = css;
    document.head.appendChild(st);
  } catch (e) {}

  /* ---------- 2) إزالة كارت «ترتيب الأسئلة» ---------- */
  function killQuizBoard() {
    try {
      var b = document.getElementById('quizBoard');
      if (!b) return;
      var card = b.closest ? b.closest('.card') : null;
      var target = card || b.parentNode;
      if (target && target.parentNode) target.parentNode.removeChild(target);
    } catch (e) {}
  }
  killQuizBoard();
  try {
    new MutationObserver(killQuizBoard).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  /* ---------- 3) إزالة سطر شرح النقاط من لوحة الشرف ---------- */
  function killExplain() {
    try {
      var s = document.getElementById('honorScreen');
      if (!s) return;
      var all = s.querySelectorAll('div');
      for (var i = 0; i < all.length; i++) {
        var d = all[i];
        var t = d.textContent || '';
        var isCard = (d.className || '').toString().indexOf('card') !== -1;
        if (!isCard && t.indexOf('كل إجابة صح') !== -1 && t.length < 220 && d.children.length <= 4) {
          d.style.display = 'none';
        }
      }
    } catch (e) {}
  }
  killExplain();
  try {
    new MutationObserver(killExplain).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  /* ---------- 4) لوحة الشرف بدون سقف ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  async function fullHonor() {
    var box = document.getElementById('honorList');
    if (!box) return;
    /* نفس مصدر اللوحة الأصلية بالحرف (view honor_board) — بس بدون سقف 50 */
    var r = await sb.from('honor_board')
      .select('nickname, ok, minutes, points')
      .gt('points', 0)
      .order('points', { ascending: false })
      .order('ok', { ascending: false });
    if (r.error || !r.data) return;
    var rows = r.data;
    box.innerHTML = '';
    if (!rows.length) {
      box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪';
      return;
    }
    var me = (typeof nick !== 'undefined' && nick) ? nick : '';
    var frag = document.createDocumentFragment();
    rows.forEach(function (x, i) {
      var d = document.createElement('div');
      d.className = 'row';
      var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
      var l = document.createElement('span');
      l.className = i < 3 ? 'gold' : '';
      l.textContent = medal + x.nickname + (x.nickname === me ? ' (أنت)' : '');
      var v = document.createElement('span');
      v.className = 'gold';
      v.textContent = x.points + ' نقطة';
      v.title = x.ok + ' إجابة صح · ' + x.minutes + ' دقيقة';
      d.appendChild(l);
      d.appendChild(v);
      frag.appendChild(d);
    });
    box.appendChild(frag);
  }

  var busy = false;
  try {
    loadHonor = function () {
      if (busy) return Promise.resolve();
      busy = true;
      return fullHonor()
        .catch(function () {})
        .then(function () { busy = false; });
    };
  } catch (e) {}


  /* ---------- 5) تغيير اسم «ملازم» في الشريط السفلي لـ «PDF» من غير لمس الملفات الأساسية ---------- */
  function renameFilesTab() {
    try {
      var nav = document.getElementById('bottomNav');
      if (!nav) return;
      var btns = nav.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var t = (b.textContent || '').replace(/\s+/g, '');
        if (t.indexOf('ملازم') !== -1) {
          var kids = b.querySelectorAll('*');
          var done = false;
          for (var k = 0; k < kids.length; k++) {
            if ((kids[k].textContent || '').indexOf('ملازم') !== -1 && kids[k].children.length === 0) {
              kids[k].textContent = kids[k].textContent.replace('ملازم', 'PDF');
              done = true;
            }
          }
          if (!done) b.textContent = b.textContent.replace('ملازم', 'PDF');
          if (!b.querySelector('svg')) {
            var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'ic');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('fill', 'none');
            svg.setAttribute('stroke', 'currentColor');
            svg.setAttribute('stroke-width', '1.9');
            svg.setAttribute('stroke-linecap', 'round');
            svg.setAttribute('stroke-linejoin', 'round');
            svg.setAttribute('aria-hidden', 'true');
            svg.style.width = '23px';
            svg.style.height = '23px';
            svg.style.margin = '0';
            var pth = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            pth.setAttribute('d', 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M9 8h6');
            svg.appendChild(pth);
            b.insertBefore(svg, b.firstChild);
          }
        }
      }
    } catch (e) {}
  }
  renameFilesTab();
  try {
    new MutationObserver(renameFilesTab).observe(document.body, { childList: true, subtree: true, characterData: true });
  } catch (e) {}

  /* تحديث هادي كل 45 ثانية وأنا واقف على شاشة الشرف بس */
  setInterval(function () {
    try {
      var s = document.getElementById('honorScreen');
      if (s && !s.classList.contains('hidden')) loadHonor();
    } catch (e) {}
  }, 45000);
})();
;
/* honor-always.js — ترتيب «أعلى المذاكرين» يظهر دايمًا في تاب المعسكرات حتى لو مفيش معسكر شغال.
   نفس شكل قائمة المعسكر بالحرف: ميداليات لأول ٣، الاسم، الدقايق، وشعلة الستريك.
   نفس مصدر بيانات المعسكر: member_minutes (nickname, minutes) + members.current_streak.
   ملف جديد مستقل، مش بيعدّل أي ملف موجود.
   لإلغاء: امسح سطر <script src="honor-always.js?v=4"></script> من index.html */
(function () {
  'use strict';
  if (window.__honorAlways) return;
  window.__honorAlways = 1;

  var D = document;
  var PAGE = 1000;

  /* ---------- تنسيقات ---------- */
  try {
    var css = [
      '#honorAlwaysCard{width:100%;max-width:480px;margin:8px auto 0;padding:12px 14px;display:none}',
      '#honorAlwaysCard.on{display:block}',
      '#honorAlwaysCard h3{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.98rem;margin:0 0 8px}',
      '#honorAlwaysCard h3 small{color:#c4b5fd;font-weight:600;font-size:.76rem}',
      '#honorAlwaysList{max-height:52dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;min-height:0}',
      '#honorAlwaysList .row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 2px;font-size:.92rem}',
      '#honorAlwaysList .row span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#honorAlwaysList .row span:last-child{flex:none;font-variant-numeric:tabular-nums;white-space:nowrap}',
      '#honorAlwaysMsg{opacity:.85;font-size:.9rem;text-align:center;padding:10px 0}'
    ].join('\n');
    var st = D.createElement('style');
    st.id = 'honor-always-css';
    st.textContent = css;
    D.head.appendChild(st);
  } catch (e) {}

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- الكارت ---------- */
  function card() {
    var c = D.getElementById('honorAlwaysCard');
    if (c) return c;
    c = D.createElement('div');
    c.id = 'honorAlwaysCard';
    c.className = 'card';
    c.innerHTML = '<h3><span>أعلى المذاكرين</span><small id="honorAlwaysCount"></small></h3>' +
      '<div id="honorAlwaysList"><div id="honorAlwaysMsg">بحمّل...</div></div>';
    return c;
  }

  function place() {
    var empty = D.getElementById('emptyScreen');
    if (!empty || !empty.parentNode) return null;
    var c = card();
    if (c.parentNode !== empty.parentNode) {
      var after = D.getElementById('prevCamps') || empty;
      after.parentNode.insertBefore(c, after.nextSibling);
    }
    return c;
  }

  function sizeList() {
    var c = D.getElementById('honorAlwaysCard');
    var l = D.getElementById('honorAlwaysList');
    if (!c || !l) return;
    var nav = D.getElementById('bottomNav');
    var navH = nav ? Math.round(nav.getBoundingClientRect().height) : 84;
    var top = Math.round(c.getBoundingClientRect().top + (window.pageYOffset || 0));
    var vh = window.innerHeight || D.documentElement.clientHeight || 640;
    var h = Math.round(vh - top - navH - 14);
    if (!(h > 160)) h = Math.max(160, Math.round(vh * 0.4));
    l.style.maxHeight = h + 'px';
  }

  /* ---------- البيانات: نفس مصدر المعسكر ---------- */
  var rows = null, fetchedAt = 0, busy = false, TTL = 120000, empty = false;

  function client() {
    var c = null;
    try { if (typeof sb !== 'undefined' && sb) c = sb; } catch (e) {}
    if (!c) c = window.sb || null;
    return c;
  }

  function fetchAll(table, cols) {
    var c = client();
    if (!c || !c.from) return Promise.reject(new Error('no client'));
    var out = [], start = 0;
    function step() {
      return Promise.resolve(c.from(table).select(cols).range(start, start + PAGE - 1)).then(function (r) {
        if (r && r.error) throw r.error;
        var d = (r && r.data) || [];
        out = out.concat(d);
        if (d.length < PAGE || start > 200000) return out;
        start += PAGE;
        return step();
      });
    }
    return step();
  }

  function render() {
    var list = D.getElementById('honorAlwaysList');
    if (!list || !rows) return;
    if (list.__ra === fetchedAt && list.childElementCount) return;
    list.__ra = fetchedAt;
    rows.sort(function (a, b) { return b.minutes - a.minutes; });
    var cnt = D.getElementById('honorAlwaysCount');
    if (cnt) cnt.textContent = '(' + rows.length + ' عضو)';
    list.innerHTML = '';
    if (!rows.length) {
      /* مفيش أي دقايق متسجلة لحد دلوقتي → نخفي الكارت بدل ما يبان فاضي */
      empty = true;
      var card = D.getElementById('honorAlwaysCard');
      if (card) card.classList.remove('on');
      return;
    }
    empty = false;
    var mine = '';
    try { mine = (typeof nick !== 'undefined' && nick) ? nick : (localStorage.getItem('ttt_nick') || ''); } catch (e) {}
    var i = 0;
    (function chunk() {
      var frag = D.createDocumentFragment();
      for (var k = 0; k < 25 && i < rows.length; k++, i++) {
        var x = rows[i];
        var d = D.createElement('div');
        d.className = 'row';
        var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
        d.innerHTML = '<span class="' + (i < 3 ? 'gold' : '') + '">' + medal + esc(x.nickname) +
          (x.nickname === mine ? ' (أنت)' : '') + '</span>' +
          '<span>' + x.minutes + ' دقيقة · 🔥' + (x.streak || 0) + '</span>';
        frag.appendChild(d);
      }
      list.appendChild(frag);
      if (i < rows.length) setTimeout(chunk, 0);
    })();
  }

  function fail() {
    var list = D.getElementById('honorAlwaysList');
    if (list && (!rows || !rows.length)) {
      list.innerHTML = '<div id="honorAlwaysMsg">مش قادر أحمّل الترتيب دلوقتي.. جرّب تحديث الصفحة</div>';
    }
  }

  function load(force) {
    if (busy) return;
    if (!force && rows && Date.now() - fetchedAt < TTL) { render(); return; }
    if (!client()) { fail(); return; }
    busy = true;
    Promise.all([
      fetchAll('member_minutes', 'nickname,minutes'),
      fetchAll('members', 'nickname,current_streak').catch(function () { return []; })
    ]).then(function (r) {
      busy = false;
      var st = {};
      (r[1] || []).forEach(function (m) { st[m.nickname] = m.current_streak || 0; });
      var built = (r[0] || [])
        .filter(function (m) { return (m.minutes || 0) > 0; })
        .map(function (m) { return { nickname: m.nickname, minutes: m.minutes, streak: st[m.nickname] || 0 }; });
      rows = built; fetchedAt = Date.now(); render();
    }).catch(function () { busy = false; fail(); });
  }

  /* ---------- الظهور ---------- */
  var t = 0;
  function sync() {
    var empty = D.getElementById('emptyScreen');
    var camp = D.getElementById('campScreen');
    if (!empty) return;
    var show = !empty.classList.contains('hidden') && (!camp || camp.classList.contains('hidden'));
    var c = show ? place() : D.getElementById('honorAlwaysCard');
    if (!c) return;
    c.classList.toggle('on', !!show && !empty);
    if (show) { load(false); sizeList(); }
  }
  function later() {
    if (t) return;
    t = setTimeout(function () { t = 0; try { sync(); } catch (e) {} }, 120);
  }

  sync();
  try {
    new MutationObserver(later).observe(D.body, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style']
    });
  } catch (e) {}
  try {
    window.addEventListener('resize', sizeList);
    window.addEventListener('orientationchange', function () { setTimeout(sizeList, 250); });
  } catch (e) {}

  setInterval(function () {
    var c = D.getElementById('honorAlwaysCard');
    if (c && c.classList.contains('on')) load(false);
  }, 60000);
})();
;
/* gate14-honor-order.js — تصليحات شكل لوحة الشرف
   1) ترتيب منصة التتويج صح في العربي (RTL): التاني شمال، الأول نص، التالت يمين.
   2) منع قطع كلمة «نقطة» في آخر كل صف (سكرول القائمة كان بيتغطى على النص).
   الملف ده ملف جديد لوحده. مفيش أي تعديل في bundle1.js ولا أي ملف قديم.
   لإلغاء: امسح سطر <script src="gate14-honor-order.js..."> من index.html — التطبيق يرجع زي ما كان. */
(function () {
  'use strict';
  if (window.__honorOrder) return;
  window.__honorOrder = 1;

  /* ---------- تنسيقات ---------- */
  try {
    var st = document.createElement('style');
    st.id = 'honor-order-css';
    st.textContent = [
      '#honorList{overflow-x:hidden!important;padding-left:18px!important;box-sizing:border-box!important}',
      '#honorList .row{padding-right:4px!important}'
    ].join('\n');
    document.head.appendChild(st);
  } catch (e) {}

  /* ---------- ترتيب المنصة ----------
     في العربي أول عنصر في الـDOM بيظهر على اليمين.
     عايزين: يمين = التالت، نص = الأول، شمال = التاني → الترتيب في الـDOM: p3, p1, p2 */
  function fix() {
    try {
      var p = document.getElementById('honorPodium');
      if (!p) return;
      var a = p.querySelector('.pc.p1'), b = p.querySelector('.pc.p2'), c = p.querySelector('.pc.p3');
      if (!a || !b || !c) return;
      if (p.children[0] === c && p.children[1] === a && p.children[2] === b) return;
      p.appendChild(c);
      p.appendChild(a);
      p.appendChild(b);
    } catch (e) {}
  }

  fix();
  setInterval(fix, 900);
})();
;
/* numbers-view.js — نفس أرقام التطبيق، بس من غير ما نسحب الجدول كله
   المشكلة: quiz-fix-numbers.js بيقرا كل صفوف quiz_answers (٢٠ ألف صف وزيادة) في كل فتحة للتطبيق،
   ٢١ طلب ورا بعض، وكمان بيرسم لوحة الشرف وكارت الترتيب وشاشة «تقدّمي» من الأرقام دي.
   الحل: نفس الأرقام بتيجي جاهزة من view على السيرفر (honor_board و quiz_board) بطلب واحد صغير.
   اتأكدت إن الأرقام مطابقة ١٠٠٪ للطريقة القديمة على كل الأعضاء الحاليين (١٢١ عضو، صفر فرق).
   ملف جديد مستقل، مفيش تعديل في أي ملف موجود.
   السطر اللي يتضاف في index.html: قبل سطر quiz-fix-numbers.js مباشرة.
   الرجوع: امسح السطر ده. quiz-fix-numbers.js هيرجع يشتغل زي الأول بالظبط.
*/
(function () {
  'use strict';
  try {
    /* 1) نوقف الملف القديم عن سحب الجدول كله (هو نفسه بيقف لو اللافتة دي موجودة) */
    window.__quizFixNumbers = 1;
    if (window.__numbersView) return;
    window.__numbersView = 1;

    var CACHE_KEY = 'ttt_viewnums_v1';
    var CACHE_MS = 3 * 60 * 1000;
    var TTL = 45000;              /* أقصى عمر للبيانات قبل ما نعيد الطلب */
    var MAP = null;               /* {nick: {ok, n, minutes, points}} */
    var fetchedAt = 0, busy = false;

    function client() {
      var c = null;
      try { if (typeof sb !== 'undefined' && sb) c = sb; } catch (e) {}
      if (!c) c = window.sb || null;
      return c;
    }
    function me() {
      try { return (typeof nick !== 'undefined' && nick) ? nick : (localStorage.getItem('ttt_nick') || ''); } catch (e) { return ''; }
    }
    function iso(n) { return '\u2066' + n + '\u2069'; }

    /* ---------- الكاش ---------- */
    function readCache() {
      try {
        var raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        var o = JSON.parse(raw);
        if (!o || !o.at || (Date.now() - o.at) > CACHE_MS || !o.map) return null;
        return o.map;
      } catch (e) { return null; }
    }
    function writeCache(map) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), map: map })); } catch (e) {}
    }

    /* ---------- الجلب: طلبين صغيرين بس ---------- */
    function load() {
      var c = client();
      if (!c || !c.from) return Promise.resolve();
      if (busy) return Promise.resolve();
      busy = true;
      return Promise.all([
        Promise.resolve(c.from('honor_board').select('nickname,ok,minutes,points').limit(1000)),
        Promise.resolve(c.from('quiz_board').select('nickname,ok,n').limit(1000))
      ]).then(function (r) {
        busy = false;
        var h = (r[0] && !r[0].error && r[0].data) || null;
        var b = (r[1] && !r[1].error && r[1].data) || [];
        if (!h || !h.length) return;                  /* فشل؟ نسيب اللي عندنا زي ما هو */
        var map = {};
        h.forEach(function (x) {
          map[x.nickname] = { ok: x.ok || 0, n: 0, minutes: x.minutes || 0, points: x.points || 0 };
        });
        b.forEach(function (x) {
          var o = map[x.nickname] || (map[x.nickname] = { ok: x.ok || 0, n: 0, minutes: 0, points: 2 * (x.ok || 0) });
          o.ok = x.ok || 0;
          o.n = x.n || 0;
        });
        MAP = map; fetchedAt = Date.now(); writeCache(map); apply();
      }).catch(function () { busy = false; });
    }

    /* ---------- لوحة الشرف ---------- */
    function honorRows() {
      var rows = [];
      Object.keys(MAP || {}).forEach(function (k) {
        var o = MAP[k];
        if (!o.points || o.points <= 0) return;
        rows.push({ nick: k, ok: o.ok, n: o.n, minutes: o.minutes, points: o.points });
      });
      rows.sort(function (a, b) { return b.points - a.points || b.ok - a.ok; });
      return rows;
    }
    function renderHonor() {
      var box = document.getElementById('honorList');
      if (!box || !MAP) return;
      var rows = honorRows(), mine = me();
      if (!rows.length) { box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; box.setAttribute('data-nums', '1'); return; }
      var frag = document.createDocumentFragment();
      rows.forEach(function (x, i) {
        var d = document.createElement('div');
        d.className = 'row';
        var nm = document.createElement('span');
        if (i < 3) nm.className = 'gold';
        nm.setAttribute('data-nm', x.nick);
        var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
        nm.textContent = medal + x.nick + (x.nick === mine ? ' (أنت)' : '');
        var v = document.createElement('span');
        v.className = 'gold';
        v.textContent = x.points + ' نقطة';
        v.title = x.ok + ' إجابة صح · ' + x.minutes + ' دقيقة';
        d.appendChild(nm); d.appendChild(v);
        frag.appendChild(d);
      });
      box.innerHTML = '';
      box.appendChild(frag);
      box.setAttribute('data-nums', '1');
    }

    /* ---------- كارت «ترتيب الأسئلة» ---------- */
    function renderRank() {
      var list = document.getElementById('quizRankList');
      if (!list || !MAP) return;
      var rows = Object.keys(MAP).filter(function (k) { return MAP[k].n > 0; })
        .map(function (k) { return { nick: k, ok: MAP[k].ok, n: MAP[k].n }; })
        .sort(function (a, b) { return b.ok - a.ok || a.n - b.n; });
      if (!rows.length) return;
      var mine = me();
      var head = document.querySelector('#quizRankCard h3');
      if (head) head.innerHTML = '🏆 ترتيب الأسئلة <small>(' + rows.length + ' عضو)</small>';
      var frag = document.createDocumentFragment();
      rows.forEach(function (x, i) {
        var d = document.createElement('div');
        d.className = 'row';
        var nm = document.createElement('span');
        if (i < 3) nm.className = 'gold';
        var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
        nm.textContent = medal + x.nick + (x.nick === mine ? ' (أنت)' : '');
        var v = document.createElement('span');
        v.className = 'gold';
        v.textContent = iso(x.ok + ' / ' + x.n);
        d.appendChild(nm); d.appendChild(v);
        frag.appendChild(d);
      });
      list.innerHTML = '';
      list.appendChild(frag);
      list.setAttribute('data-nums', '1');
    }

    /* ---------- شاشة «تقدّمي» ---------- */
    function renderProgress() {
      var box = document.getElementById('xPBd');
      if (!box || !MAP) return;
      var mine = me(), m = MAP[mine];
      if (!m) return;
      var order = Object.keys(MAP).filter(function (k) { return MAP[k].points > 0; })
        .sort(function (a, b) { return MAP[b].points - MAP[a].points || MAP[b].ok - MAP[a].ok; });
      var pos = order.indexOf(mine);
      var pct = m.n ? Math.round(m.ok * 100 / m.n) : 0;
      var tiles = box.querySelectorAll('div');
      [].forEach.call(tiles, function (tile) {
        var b = tile.querySelector('b'), s = tile.querySelector('span');
        if (!b || !s) return;
        var label = (s.textContent || '').trim();
        function set(el, val) { if ((el.textContent || '') !== val) el.textContent = val; }
        if (label.indexOf('نقاطك') > -1) set(b, String(m.points));
        else if (label.indexOf('إجاباتك') > -1) set(b, String(m.n));
        else if (label.indexOf('الصح') > -1) set(b, m.ok + (m.n ? ' (' + pct + '٪)' : ''));
        else if (label.indexOf('ترتيبك') > -1) {
          set(b, (pos >= 0 ? '#' + (pos + 1) : '—'));
          set(s, 'ترتيبك (من ' + order.length + ')');
        }
      });
    }

    function apply() {
      if (!MAP) return;
      try { renderHonor(); } catch (e) {}
      try { renderRank(); } catch (e) {}
      try { renderQuizBoard(); } catch (e) {}
      try { renderProgress(); } catch (e) {}
    }

    /* ---------- الرد على التطبيق ---------- */
    try {
      window.loadHonor = function () {
        var stale = (Date.now() - fetchedAt) > TTL;
        if (MAP) {
          try { renderHonor(); } catch (e) {}
          if (stale) load();
          return Promise.resolve();
        }
        return load().then(function () { try { renderHonor(); } catch (e) {} });
      };
    } catch (e) {}

    /* نفس كارت «أفضل ١٠» اللي في شاشة الأسئلة، من غير سحب ١٠٠٠ صف بعد كل إجابة */
    function renderQuizBoard() {
      var box = document.getElementById('quizBoard');
      if (!box || !MAP) return;
      var rows = Object.keys(MAP).filter(function (k) { return MAP[k].n > 0; })
        .map(function (k) { return { nick: k, ok: MAP[k].ok, t: MAP[k].n }; })
        .sort(function (a, b) { return b.ok - a.ok || a.t - b.t; })
        .slice(0, 10);
      box.innerHTML = '';
      rows.forEach(function (r, i) {
        var d = document.createElement('div'); d.className = 'row';
        var l = document.createElement('span'); l.textContent = (i + 1) + '. ' + r.nick;
        var v = document.createElement('span'); v.className = 'gold'; v.textContent = r.ok + ' / ' + r.t;
        d.appendChild(l); d.appendChild(v); box.appendChild(d);
      });
    }

    var BOARD_TTL = 10000;   /* بعد كل إجابة بنحدّث أرقام الكارت لو عدّى ١٠ ثواني، عشان الطالب يشوف نتيجته بسرعة */
    try {
      window.loadQuizBoard = function () {
        var stale = (Date.now() - fetchedAt) > BOARD_TTL;
        if (MAP) {
          try { renderQuizBoard(); } catch (e) {}
          try { renderRank(); } catch (e) {}
          if (stale) load();
          return Promise.resolve();
        }
        return load().then(function () {
          try { renderQuizBoard(); } catch (e) {}
          try { renderRank(); } catch (e) {}
        });
      };
    } catch (e) {}

    /* ---------- إعادة الرسم لما الشاشات تظهر ---------- */
    var t = 0;
    function later() {
      if (t) return;
      t = setTimeout(function () {
        t = 0;
        if (!MAP) return;
        var hl = document.getElementById('honorList');
        if (hl && hl.getAttribute('data-nums') !== '1') { try { renderHonor(); } catch (e) {} }
        var rl = document.getElementById('quizRankList');
        if (rl && rl.getAttribute('data-nums') !== '1') { try { renderRank(); } catch (e) {} }
        var pb = document.getElementById('xPBd');
        if (pb) { try { renderProgress(); } catch (e) {} }
      }, 150);
    }
    try {
      new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
    setInterval(later, 2000);

    /* لو فيه كاش قديم نرسمه فوراً، وفي نفس الوقت بنجيب الجديد */
    var cached = readCache();
    if (cached) { MAP = cached; fetchedAt = Date.now() - TTL; apply(); }
    load();
  } catch (e) { /* أي خطأ: نسيب التطبيق زي ما هو */ }
})();
;
/* quiz-best.js — ميزة التحسين والأخذ بأفضل درجة (ملف جديد مستقل، مش بيعدّل أي ملف موجود).
   بيعمل ٣ حاجات:
   1) ما يخليش درجة العضو تنزل: لو سؤال متسجل صح، إجابة غلط في إعادة الحل مش بتمسحها.
   2) بيوريه «أفضل نتيجة ليك» (كل سؤال اتحل صح مرة يبقى محسوب).
   3) بيضيف زر «🎯 حسّن درجتك» جوه كل درس: يعيد الأسئلة اللي جاوبها غلط بس.
   لو أي حاجة فشلت بيسيب التطبيق زي ما هو. لإلغاء: امسح سطر <script src="quiz-best.js"></script> من index.html */
(function () {
  'use strict';
  if (window.__quizBest) return;
  window.__quizBest = 1;

  var bestCache = { at: 0, nick: '', text: '', ok: 0, n: 0, total: 0 };

  function client() {
    var c = null;
    try { if (typeof sb !== 'undefined' && sb) c = sb; } catch (e) {}
    if (!c) c = window.sb || null;
    return c;
  }
  function $(id) { return document.getElementById(id); }
  function myNick() {
    try { if (typeof nick !== 'undefined' && nick) return nick; } catch (e) {}
    try { return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; }
  }
  function shown(el) { return el && !el.classList.contains('hidden'); }

  /* ---------- 1) حماية الدرجة: عمر ما بنكتب correct=false على سؤال متسجل صح ---------- */
  function installGuard() {
    var c = client();
    if (!c || typeof c.from !== 'function' || c.__bestGuard) return;
    var orig = c.from.bind(c);
    c.from = function (table) {
      var q = orig(table);
      if (table !== 'quiz_answers' || !q || typeof q.upsert !== 'function') return q;
      var up = q.upsert.bind(q);
      q.upsert = function (rows, opts) {
        var r = Array.isArray(rows) ? rows[0] : rows;
        if (!r || r.correct !== false || !r.qid || !r.nickname) return up(rows, opts);
        return Promise.resolve(orig('quiz_answers').select('qid,correct').eq('nickname', r.nickname).eq('qid', r.qid).limit(1))
          .then(function (res) {
            var ex = res && res.data && res.data[0];
            if (ex && ex.correct === true) {   /* بنسيب أحسن درجة */
              try {
                if (typeof quizMine !== 'undefined' && quizMine) quizMine[r.qid] = true;
                var sc = document.getElementById('quizScore');
                if (sc && typeof subjScore === 'function') sc.textContent = subjScore();
                var exEl = document.getElementById('quizExp');
                if (exEl) exEl.textContent = (exEl.textContent || '') + ' — السؤال ده محسوب ليك صح من قبل، فدرجتك الأحسن محفوظة.';
              } catch (e) {}
              return { data: null, error: null, kept: true };
            }
            return up(rows, opts);
          }, function () { return up(rows, opts); });
      };
      return q;
    };
    c.__bestGuard = 1;
  }

  /* ---------- 2) أفضل نتيجة من الداتا (مش من الموبايل) ---------- */
  function fetchBest() {
    var c = client(), n = myNick();
    if (!c || !n) return Promise.reject(new Error('no nick'));
    return Promise.all([
      Promise.resolve(c.from('quiz_answers').select('qid,correct,first_correct').eq('nickname', n).limit(5000)),
      Promise.resolve(c.from('quiz_questions').select('id').eq('published', true).limit(3000))
    ]).then(function (r) {
      var rows = (r[0] && r[0].data) || [], qs = (r[1] && r[1].data) || [];
      var seen = {}, okq = {}, ok = 0, n2 = 0;
      rows.forEach(function (a) {
        if (!a.qid) return;
        if (!seen[a.qid]) { seen[a.qid] = 1; n2++; }
        if ((a.correct || a.first_correct) && !okq[a.qid]) { okq[a.qid] = 1; ok++; }
      });
      return { ok: ok, n: n2, total: qs.length, okq: okq };
    });
  }

  function bestLine() {
    if (!bestCache.text) return '';
    var pct = bestCache.n ? Math.round(bestCache.ok * 100 / bestCache.n) : 0;
    return '🏆 أفضل نتيجة ليك: ' + bestCache.ok + ' صح من ' + bestCache.n + ' (' + pct + '٪)' +
      (bestCache.total ? ' · من إجمالي ' + bestCache.total + ' سؤال' : '');
  }

  function paintOverall() {
    var box = $('quizOverall');
    if (!box || !shown($('quizScreen'))) return;
    var n = myNick();
    if (!n) return;
    var fresh = (bestCache.nick === n) && (Date.now() - bestCache.at) < 30000;
    if (!fresh) {
      fetchBest().then(function (b) {
        bestCache = { at: Date.now(), nick: n, ok: b.ok, n: b.n, total: b.total, okq: b.okq, text: '1' };
        paintOverall();
      }).catch(function () {});
      return;
    }
    var el = document.getElementById('qbBestLine');
    if (!el) {
      el = document.createElement('div');
      el.id = 'qbBestLine';
      el.style.cssText = 'margin-top:6px;font-size:.88rem;color:#fde68a;font-weight:700;line-height:1.6';
      box.parentNode.insertBefore(el, box.nextSibling);
    }
    var t = bestLine();
    if (el.textContent !== t) el.textContent = t;
  }

  /* ---------- 3) زر «حسّن درجتك» جوه كل درس ---------- */
  function lessonNames() {
    var les = {};
    try {
      (quizAll || []).forEach(function (q) {
        if ((q.subject || 'عام') !== quizSubject) return;
        var k = q.lesson || 'عام';
        var o = les[k] || (les[k] = 1);
        les[k] = o;
      });
    } catch (e) { return []; }
    return Object.keys(les).sort(function (x, y) { return x.localeCompare(y, 'ar', { numeric: true }); });
  }

  function startImprove(lesson) {
    try {
      var scope = (quizAll || []).filter(function (q) {
        return (q.subject || 'عام') === quizSubject && (lesson === null || (q.lesson || 'عام') === lesson);
      });
      var wrong = scope.filter(function (q) { return (q.id in quizMine) && !quizMine[q.id]; });
      if (!wrong.length) {
        var sc = $('quizScore');
        if (sc) sc.textContent = 'مفيش أسئلة غلط في الدرس ده 🎉 جرّب «إعادة الحل من الأول» لو عايز تحسّن.';
        return;
      }
      quizRetry = true; quizLessonKey = lesson; sessOk = 0; sessN = 0;
      quizList = wrong.slice(); quizIdx = 0;
      $('quizLessons').classList.add('hidden');
      $('quizPlay').classList.remove('hidden');
      $('quizSubjTitle').textContent = '🎯 تحسين: ' + wrong.length + ' سؤال غلط';
      renderQuiz();
    } catch (e) {}
  }

  function addImproveButtons() {
    var list = $('lessList');
    if (!list || !shown($('quizLessons'))) return;
    var names = lessonNames();
    var off = (names.length > 1) ? 1 : 0;
    var wraps = [].slice.call(list.children);
    wraps.forEach(function (w, i) {
      if (!w || !w.querySelector || w.querySelector('.qbImprove')) return;
      var key = (i === 0 && off) ? null : names[i - off];
      if (key === undefined) return;
      var b = document.createElement('button');
      b.className = 'ghost mini qbImprove';
      b.style.cssText = 'width:100%;margin-top:6px;padding:8px';
      b.textContent = '🎯 حسّن درجتك (الغلط بس)';
      b.onclick = function () { startImprove(key); };
      w.appendChild(b);
    });
  }

  /* ---------- 4) آخر المحاولة: جنب نتيجتك، أحسن نتيجة ---------- */
  function endOfRound() {
    var q = $('quizQ');
    if (!q || !shown($('quizPlay'))) return false;
    var t = q.textContent || '';
    if (!t.trim()) return false;
    if (t.indexOf('خلصت') > -1 || t.indexOf('وصلت لآخر الأسئلة') > -1) return true;
    return t.charAt(0) !== '(';
  }

  function paintFinish() {
    var play = $('quizPlay');
    if (!play) return;
    var el = document.getElementById('qbFinish');
    if (!endOfRound()) { if (el) el.remove(); return; }
    var bestPct = null;
    try {
      var sub = (typeof quizSubject !== 'undefined') ? quizSubject : '';
      var les = (typeof quizLessonKey !== 'undefined') ? quizLessonKey : null;
      bestPct = localStorage.getItem('ttt_best_' + sub + '|' + (les === null ? '*' : les));
    } catch (e) {}
    var txt = (bestPct != null ? '🏆 أحسن نتيجة محفوظة للدرس ده: ' + bestPct + '٪\n' : '') +
      (bestLine() || '') + '\nدرجتك مبتنزلش أبدًا: كل سؤال حلته صح مرة يبقى محسوب.';
    if (el && el.textContent === txt) return;
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'qbFinish';
    el.style.cssText = 'margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.45);font-size:.86rem;line-height:1.7;color:#fde68a;text-align:center;white-space:pre-line';
    el.textContent = txt;
    play.appendChild(el);
  }

  function tick() {
    try { installGuard(); } catch (e) {}
    try { paintOverall(); } catch (e) {}
    try { addImproveButtons(); } catch (e) {}
    try { paintFinish(); } catch (e) {}
  }

  tick();
  setInterval(tick, 1200);
})();
;
/* timer-holo.js — شكل الهولوجرام لعداد المعسكر + نكات بتتبدل كل 3 ثواني
   ملف جديد لوحده. مفيش أي تعديل في app1.js / app2.js / schedule.js / index.html (غير سطر واحد).
   اللي بيعمله:
   1) يحوّل عداد المعسكر (#countdown) لصندوق هولوجرام (خطوط مسح + شريط ضوء).
   2) يحط تحته نكتة واحدة بس، بتفضل 3 ثواني وبعدها تتغيّر لواحدة تانية من بنك 120 نكتة.
   لإلغاء كل حاجة: امسح سطر <script src="timer-holo.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__timerHolo) return;
  window.__timerHolo = 1;

  /* ---------- بنك النكات ---------- */
  var PHRASES = [
    'كل دقيقة مذاكرة بتقربك من القمة',
    'اللي بيذاكر دلوقتي بيرتاح بكرة',
    'القمة مستنياك.. كمّل',
    'ركّز دلوقتي.. المستقبل بيتعمل هنا',
    'سهر الليلة.. راحة سنين',
    'هدفك قريب.. متسيبش التركيز',
    'تعبك النهارده فخرك بكرة',
    'مش فاضل كتير.. اصبر شوية',
    'انت أقرب مما انت فاكر',
    'اللي بيبدأ تعبان بيوصل مبسوط',
    'النص هو اللي بيفرق.. كمّل والباقي أقصر',
    'التعب ده استثمار',
    'اختم صح.. لو هتتعب اتعب لحد الآخر',
    'مذاكرة ساعة أحسن من ندم سنة',
    'انت مش لوحدك.. كلنا هنا بنذاكر',
    'المستشفى مستنية دكتور شاطر.. يلا',
    'المرضى بيعتمدوا عليك بعد سنين',
    'حلمك مش بعيد.. هو على بعد صفحة',
    'كل صفحة بتقراها بتشيل خوفك',
    'اللي بيستحمل بيوصل',
    'متقارنش نفسك بحد.. قارن نفسك بأمس',
    'قوم دلوقتي.. مش بكرة',
    'خد نفس عميق.. وارجع كمّل',
    'التعب بيمشي.. اللي بتتعلمه بيفضل',
    'المذاكرة الصغيرة كل يوم بتفرق',
    'سيب الموبايل دقيقتين واقرا',
    'انت بتستثمر في نفسك مش بتتعذب',
    'الشهادة مش بتيجي بالتمني',
    'حط هدفك قدامك وامشي ناحيته',
    'لسه في وقت تعمل حاجة تفتخر بيها',
    'متسيبش المكتب دلوقتي.. لسه بدري على الراحة',
    'احنا بنكسب بالصبر مش بالسرعة',
    'اللي فات مات.. اللي جاي في إيدك',
    'ذاكر كأنك بتحكي لحد بتحبه',
    'خلي كل صفحة خطوة',
    'الفهم أحسن من الحفظ.. افهم وارتاح',
    'لو تعبت.. ارتاح ٥ دقايق وارجع',
    'المذاكرة مع الصحاب أحلى',
    'متخافش من السؤال الصعب.. هاته',
    'الامتحان مش وحش.. انت جاهز',
    'يوم صعب مش نهاية.. كمّل',
    'انت بتتحسن ومش حاسس',
    'خد الأمور خطوة خطوة',
    'اللي بيذاكر بذكاء بيوصل أسرع',
    'حدد أول حاجة هتعملها حالًا',
    'اكتب اللي فهمته بكلامك.. هيثبت',
    'حل أسئلة كتير.. دي أسرع طريقة',
    'المراجعة الصغيرة بتفرق جدًا',
    'متذاكرش وانت تعبان جدًا.. نوم ساعة وارجع',
    'شرب مية.. واقف.. وارجع كمّل',
    'خليك فاكر ليه بتبدأ',
    'مفيش حد بيوصل لوحده',
    'اطلب مساعدة لو محتاج.. ده مش ضعف',
    'كل مرة ترجع للمذاكرة انت أقوى',
    'انت مش متأخر.. انت في الطريق',
    'خلي هدفك النهارده حاجة واحدة صغيرة',
    'خلص الحاجة الصغيرة وافتخر بيها',
    'الدكتور الشاطر بدأ من هنا',
    'مش كل يوم هيبقى سهل.. بس كمّل',
    'اللي بيحب اللي بيعمله بيبدع',
    'خلي الشغل النهارده أحسن من امبارح',
    'الصفحة اللي هتقراها دلوقتي ممكن تغير حاجة',
    'لو الملل دخل.. غيّر المادة وارجع',
    'ذاكر بصوت عالي.. هتفتكر أكتر',
    'اشرح لحد.. هتفهم أكتر',
    'لخص بكلامك.. ده اللي بيثبت',
    'متجمعش كل حاجة لآخر يوم',
    'خد وقتك في الفهم مش في الزنقة',
    'التوفيق من ربنا.. والسعي منك',
    'ادعي وابدأ.. الاتنين مع بعض',
    'الدنيا بتكافئ اللي بيكمل',
    'كل تعب ليه مقابل',
    'اللي زرعته هتحصده',
    'المجهود مش بيروح هدر',
    'افتخر إنك لسه بتحاول',
    'مفيش حاجة اسمها متأخر',
    'خلي كل ١٠ دقايق مذاكرة عادة',
    'الروتين بيكسب مش الحماس',
    'أهم حاجة تبدأ',
    'انت بتعمل حاجة كتير مش بيعملوها',
    'اللي بيتعب النهارده بيرتاح بكرة',
    'خليك مستمر.. ده اللي بيفرق',
    'افصل الموبايل وذاكر ٢٥ دقيقة',
    'بعد ٢٥ دقيقة استرح ٥',
    'التركيز بيتعب.. بس بيترجع',
    'الحفظ بالتكرار',
    'الفهم بالأسئلة',
    'الراحة جزء من المذاكرة',
    'نوم كويس = ذاكرة أحسن',
    'قلل السوشيال.. هتكسب وقت',
    'خطة بسيطة أحسن من خطة مثالية',
    'اكتب اللي هتعمله بكرة',
    'ابدأ بالأصعب وانت فايق',
    'سيب الأسهل لآخر اليوم',
    'خليك واثق.. انت اتعلمت حاجات كتير',
    'كل خطوة صغيرة بتتحسب',
    'متستسلمش في النص',
    'النص هو أصعب حتة.. وانت فيها',
    'خلاص فاضل حتة صغيرة',
    'كمّل عشان نفسك',
    'عشان اللي واقفين معاك',
    'عشان اللي بيدعيلك',
    'عشان البطاقة اللي هتفرح بيها',
    'انت قادر.. جرب تاني',
    'المرة اللي جاية هتبقى أحسن',
    'خلي تعبك يستاهل',
    'النجاح مش صدفة',
    'الالتزام بيغلب الموهبة',
    'اللي بيحاول بيوصل',
    'لسه في وقت تفرح',
    'بكرة هتشكر نفسك',
    'ساعة مذاكرة النهارده = ثقة بكرة',
    'الخوف بيقل لما تفهم',
    'اللي بتفهمه مش هيتنسي',
    'خلي هدفك النجاح مش الكمال',
    'كلنا بنغلط.. المهم نكمل',
    'افتكر ليه بدأت',
    'انت أحسن من امبارح',
    'كمّل.. القمة قريبة'
  ];

  /* ---------- تنسيقات ---------- */
  function addCss() {
    if (document.getElementById('holo-css')) return;
    var css = [
      '#holoWrap{position:relative;margin:8px auto 6px;padding:16px 12px 12px;border-radius:18px;overflow:hidden;isolation:isolate;',
      'background:linear-gradient(160deg,#05091a 0%,#0d1733 52%,#05091a 100%)!important;',
      'border:1px solid rgba(125,211,252,.55)!important;',
      'box-shadow:0 0 26px rgba(56,189,248,.45),inset 0 0 44px rgba(56,189,248,.14)!important}',
      '#holoWrap #countdown{margin:0!important;background:transparent!important;border:0!important;',
      'color:#ffffff!important;text-shadow:0 0 8px rgba(125,211,252,.95),0 0 22px rgba(56,189,248,.8),0 2px 5px rgba(0,0,0,.95)!important}',
      '#holoScan{position:absolute;inset:0;pointer-events:none;',
      'background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 4px)}',
      '#holoSweep{position:absolute;left:0;right:0;height:38%;pointer-events:none;',
      'background:linear-gradient(180deg,transparent,rgba(125,211,252,.28),transparent);animation:holoSweep 3.2s linear infinite}',
      '@keyframes holoSweep{0%{top:-40%}100%{top:105%}}',
      '#holoPhrase{position:relative;margin-top:8px;min-height:1.7em;font-size:.95rem;font-weight:800;color:#ffffff;',
      'text-shadow:0 0 10px rgba(125,211,252,.85),0 2px 5px rgba(0,0,0,.95);line-height:1.7;',
      'transition:opacity .35s ease,transform .35s ease;opacity:1;transform:translateY(0)}',
      '#holoPhrase.out{opacity:0;transform:translateY(4px)}',
      '#holoWrap{display:flex!important;flex-direction:column!important;align-items:center!important;height:auto!important;min-height:0!important;overflow:hidden!important}',
      '#holoWrap > *:not(#holoScan):not(#holoSweep):not(#holoPhrase){position:static!important;display:block!important;',
      'width:100%!important;max-width:100%!important;height:auto!important;background:none!important;border:0!important;',
      'box-shadow:none!important;padding:0!important;margin:0!important}',
      '#holoWrap #countdown{display:block!important;position:static!important;height:auto!important;line-height:1.15!important;',
      'margin:0!important;padding:0!important;text-align:center!important}',
      '#holoPhrase{display:block!important;position:static!important;width:100%!important;margin:12px 0 2px!important;clear:both!important}',
      '#xRing,#holoWrap #xRing{position:static!important;display:block!important;width:100%!important;max-width:100%!important;height:auto!important;',
      'background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important;overflow:visible!important}',
      '#xRing svg,#xRing .bg,#xRing .fg{display:none!important}',
      '#holoWrap #countdown{font-size:2.6rem!important;font-weight:800!important;letter-spacing:.04em!important}',
      '#motivation,#motTick{display:none!important}',
      '@media (prefers-reduced-motion:reduce){#holoSweep{animation:none;opacity:.25}}'
    ].join('');
    var st = document.createElement('style');
    st.id = 'holo-css';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- بناء الصندوق حوالين العداد ---------- */
  var phraseEl = null, idx = Math.floor(Math.random() * PHRASES.length), timer = null;

  function build() {
    var cd = document.getElementById('countdown');
    if (!cd || !cd.parentNode) return false;
    if (document.getElementById('holoWrap')) return true;
    addCss();
    var wrap = document.createElement('div');
    wrap.id = 'holoWrap';
    var scan = document.createElement('div'); scan.id = 'holoScan';
    var sweep = document.createElement('div'); sweep.id = 'holoSweep';
    phraseEl = document.createElement('div');
    phraseEl.id = 'holoPhrase';
    phraseEl.textContent = PHRASES[idx];
    phraseEl.style.opacity = '1';
    cd.parentNode.insertBefore(wrap, cd);
    wrap.appendChild(sweep);
    wrap.appendChild(scan);
    wrap.appendChild(cd);
    wrap.appendChild(phraseEl);
    startRotation();
    return true;
  }

  function swap() {
    if (!phraseEl) return;
    idx = (idx + 1) % PHRASES.length;
    phraseEl.textContent = PHRASES[idx];
    phraseEl.style.opacity = '1';
    phraseEl.style.transform = 'translateY(0)';
  }

  function startRotation() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      try {
        var s = document.getElementById('campScreen');
        if (s && s.classList.contains('hidden')) return;
        swap();
      } catch (e) {}
    }, 3000);
  }

  if (!build()) {
    var tries = 0;
    var wait = setInterval(function () {
      if (build() || ++tries > 40) clearInterval(wait);
    }, 250);
  }
  try {
    new MutationObserver(function () { build(); }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
})();
;
