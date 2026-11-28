// ====== الحضور بالثقة: الوقت بيتحسب من وقت الدخول لحد الخروج أو نهاية المعسكر ======
// مش بيعتمد على إن التطبيق يفضل مفتوح. الدقايق الجارية بتتحسب في الداتابيز (member_minutes).
// كل حاجة في try/catch: لو حصل خطأ، بتشتغل الدوال الأصلية.
(function(){
  function campEndMs(){ return new Date(camp.starts_at).getTime() + camp.duration_minutes * 60000; }

  // 1) قايمة الموجودين: كل اللي دخلوا ولسه ما خرجوش (من غير قطع بعد 4 دقايق)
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

  // 2) عند فتح التطبيق: ما نقفلش الجلسة بسبب غياب النبضة. نقفلها بس لو المعسكر خلص (لحد وقت النهاية).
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

  // 3) زرار الخروج: الدقايق لحد الخروج، بحد أقصى نهاية المعسكر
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

  // 4) العداد على شاشتي: الجلسة الجارية بحد أقصى نهاية المعسكر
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

  // 5) لوحة المعسكر + لوحة الشرف: الدقايق من member_minutes (فيها الجلسات الجارية). لو الـ view مش موجود يرجع للأصل.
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

  // 6) تحديث دوري كل دقيقة (الدقايق بتزيد من غير ما أي صف يتغير)
  try {
    setInterval(() => {
      try {
        if(!$('honorScreen').classList.contains('hidden')) loadHonor();
        if(camp && !$('campScreen').classList.contains('hidden')){ refreshBoard(); refreshList(); }
      } catch(e) {}
    }, 60000);
  } catch(e) {}
})();
