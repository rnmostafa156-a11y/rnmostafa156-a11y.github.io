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
