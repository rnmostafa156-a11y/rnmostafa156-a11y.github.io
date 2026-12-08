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
