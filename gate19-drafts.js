/* gate19-drafts.js — قسم «المسودات» في لوحة الأدمن.
   ليه: الأدمن بيجهّز الملازم والأسئلة على السيستم، والطلبة مش شايفينها، لحد ما يدوس «نشر».
   إيه: بند «المسودات» في قائمة ⋯ بيفتح شاشة لوحدها بزرار «رجوع للوحة» (نفس نمط gate16/gate18).
   جواها المواد ← دروسها وملفاتها، وكل عنصر جنبه زر نشر، وزرار «نشر الكل»، وتأكيد قبل أي نشر.
   النشر بينادي دالة drafts_publish على السيرفر (بتنقل الصف للجداول الحقيقية في معاملة واحدة،
   فإشعارات المحتوى بتطلع لوحدها)، و«رجوع» بينادي drafts_unpublish.
   ملف جديد، مفيش أي تعديل على أي ملف موجود.
   الرجوع: امسح سطر <script src="gate19-drafts.js?v=1"></script> من index.html */
(function () {
  if (window.__gate19) return;
  window.__gate19 = 1;

  var SCR = 'g19scr', ON = 'g19on', CF = 'g19cf';
  var files = [], qs = [], view = 'draft', busy = false, loaded = false, lastLoad = 0;

  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function say(t, bad) { var m = $('g19msg'); if (!m) return; m.textContent = t || ''; m.style.color = bad ? '#fca5a5' : '#86efac'; }
  function fmtSize(n) { n = Number(n) || 0; if (!n) return ''; if (n > 1048576) return (Math.round(n / 104857.6) / 10) + ' MB'; return Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function isAdmin() { return !!(($('lockCard') || $('accCard') || $('devCard')) && $('adminScreen')); }

  function css() {
    if ($('g19Style')) return;
    var s = el('style'); s.id = 'g19Style';
    s.textContent = [
      '#' + SCR + '{display:none;position:fixed;inset:0;z-index:140;background:#1b1245;',
      'overflow-y:auto;padding:14px 14px calc(26px + env(safe-area-inset-bottom));',
      'direction:rtl;font-family:inherit;color:#f5f3ff}',
      '#' + SCR + '.' + ON + '{display:block}',
      '#' + SCR + ' .g19back{position:sticky;top:0;z-index:3;display:block;width:100%;padding:11px;margin:0 0 10px;',
      'border:0;border-radius:13px;background:rgba(148,163,184,.22);color:#f1f5f9;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + SCR + ' .g19hd{font-size:1.1rem;font-weight:800;color:#fde68a;margin:2px 0 10px}',
      '#' + SCR + ' .g19cnt{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}',
      '#' + SCR + ' .g19cnt>div{background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.22);',
      'border-radius:14px;padding:9px 6px;text-align:center;color:#c4b5fd;font-size:.76rem}',
      '#' + SCR + ' .g19cnt b{display:block;font-size:1.3rem;color:#fde68a}',
      '#' + SCR + ' .g19tabs{display:flex;gap:8px;margin-bottom:10px}',
      '#' + SCR + ' .g19tabs button{flex:1;margin:0;padding:10px;border:0;border-radius:12px;font-family:inherit;',
      'font-size:.86rem;font-weight:800;cursor:pointer;background:rgba(148,163,184,.2);color:#e2e8f0}',
      '#' + SCR + ' .g19tabs button.on{background:rgba(124,58,237,.55);color:#fff}',
      '#' + SCR + ' .g19sub{margin:14px 0 6px;display:flex;align-items:center;justify-content:space-between;gap:8px;',
      'font-weight:800;color:#fbbf24;font-size:.98rem;flex-wrap:wrap}',
      '#' + SCR + ' .g19row{background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.2);',
      'border-radius:14px;padding:10px 12px;margin-bottom:8px}',
      '#' + SCR + ' .g19nm{font-size:.94rem;line-height:1.5;word-break:break-word;margin-bottom:6px}',
      '#' + SCR + ' .g19nm small{display:block;opacity:.75;font-size:.78rem;margin-top:3px}',
      '#' + SCR + ' .g19ops{display:flex;gap:8px;flex-wrap:wrap}',
      '#' + SCR + ' .g19ops button{width:auto;margin:0;padding:8px 14px;border:0;border-radius:11px;',
      'font-family:inherit;font-size:.84rem;font-weight:800;cursor:pointer;background:rgba(16,185,129,.85);color:#fff}',
      '#' + SCR + ' .g19ops .gh{background:rgba(148,163,184,.24);color:#f1f5f9}',
      '#' + SCR + ' .g19ops .rv{background:rgba(239,68,68,.8);color:#fff}',
      '#' + SCR + ' .g19pv{margin-top:8px;padding:8px 10px;border-radius:11px;background:rgba(255,255,255,.07);',
      'font-size:.84rem;line-height:1.6;max-height:250px;overflow:auto}',
      '#' + SCR + ' .g19pv .ok{color:#86efac}',
      '#' + SCR + ' .g19msg{margin:10px 0;font-size:.88rem;min-height:1.2em}',
      '#' + SCR + ' .g19empty{color:#c4b5fd;font-size:.9rem;padding:10px 2px;line-height:1.7}',
      '#' + SCR + ' .g19all{display:block;width:100%;margin:12px 0 0;padding:12px;border:0;border-radius:13px;',
      'background:rgba(16,185,129,.9);color:#fff;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + SCR + ' .g19all[disabled]{opacity:.45}',
      '#' + CF + '{display:none;position:fixed;inset:0;z-index:160;background:rgba(5,3,20,.74);',
      'align-items:center;justify-content:center;padding:18px}',
      '#' + CF + '.' + ON + '{display:flex}',
      '#' + CF + ' .bx{width:100%;max-width:340px;background:#241b5e;border:1px solid rgba(196,181,253,.35);',
      'border-radius:18px;padding:16px;color:#f5f3ff;direction:rtl;font-family:inherit}',
      '#' + CF + ' .tt{font-weight:800;font-size:1.02rem;margin-bottom:8px;color:#fde68a}',
      '#' + CF + ' .ms{font-size:.9rem;line-height:1.7;margin-bottom:14px;white-space:pre-wrap}',
      '#' + CF + ' .rw{display:flex;gap:8px}',
      '#' + CF + ' button{flex:1;margin:0;padding:12px;border:0;border-radius:13px;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + CF + ' .ok{background:#10b981;color:#fff}',
      '#' + CF + ' .no{background:rgba(148,163,184,.24);color:#f1f5f9}',
      '#admDr .it.g19new .ic{background:rgba(16,185,129,.22)}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------- الشاشة ---------- */
  function screen() {
    var s = $(SCR);
    if (s) return s;
    s = el('div'); s.id = SCR;
    var back = el('button', 'g19back', '⬅️ رجوع للوحة');
    back.type = 'button'; back.onclick = close;
    s.appendChild(back);
    s.appendChild(el('div', 'g19hd', 'المسودات'));
    var cnt = el('div', 'g19cnt'); cnt.id = 'g19cnt'; s.appendChild(cnt);
    var tabs = el('div', 'g19tabs'); tabs.id = 'g19tabs'; s.appendChild(tabs);
    var body = el('div'); body.id = 'g19body'; s.appendChild(body);
    var msg = el('div', 'g19msg'); msg.id = 'g19msg'; s.appendChild(msg);
    var all = el('button', 'g19all', 'نشر الكل'); all.id = 'g19all'; all.type = 'button';
    all.onclick = function () { publishAll(); };
    s.appendChild(all);
    document.body.appendChild(s);
    return s;
  }
  function open() {
    var s = screen();
    s.classList.add(ON);
    document.documentElement.style.overflow = 'hidden';
    s.scrollTop = 0;
    say('');
    paint();
    if (!loaded || Date.now() - lastLoad > 20000) load();
  }
  function close() {
    var s = $(SCR);
    if (s) s.classList.remove(ON);
    document.documentElement.style.overflow = '';
  }

  /* ---------- تأكيد ---------- */
  function ask(title, msg, okTxt, onYes) {
    var box = $(CF);
    if (!box) {
      box = el('div'); box.id = CF;
      box.addEventListener('click', function (e) { if (e.target === box) hideCf(); });
      document.body.appendChild(box);
    }
    box.textContent = '';
    var bx = el('div', 'bx');
    bx.appendChild(el('div', 'tt', title));
    bx.appendChild(el('div', 'ms', msg));
    var rw = el('div', 'rw');
    var no = el('button', 'no', 'إلغاء'); no.type = 'button'; no.onclick = hideCf;
    var ok = el('button', 'ok', okTxt || 'تأكيد'); ok.type = 'button';
    ok.onclick = function () { hideCf(); try { onYes(); } catch (e) {} };
    rw.appendChild(ok); rw.appendChild(no); bx.appendChild(rw);
    box.appendChild(bx); box.classList.add(ON);
  }
  function hideCf() { var b = $(CF); if (b) b.classList.remove(ON); }

  /* ---------- بيانات ---------- */
  function load(cb) {
    if (typeof sb === 'undefined' || !sb) { say('مش قادر أوصل للسيرفر.', true); return; }
    var p1 = sb.from('drafts_lectures').select('id,subject,title,size,status').in('status', ['draft', 'published']).order('subject', { ascending: true }).range(0, 999);
    var p2 = sb.from('drafts_questions').select('id,subject,lesson,status').in('status', ['draft', 'published']).range(0, 4999);
    Promise.all([Promise.resolve(p1), Promise.resolve(p2)]).then(function (r) {
      var e1 = r[0] && r[0].error, e2 = r[1] && r[1].error;
      if (e1 || e2) { say('مش قادر أقرأ المسودات: ' + ((e1 || e2).message || ''), true); return; }
      files = (r[0] && r[0].data) || [];
      qs = (r[1] && r[1].data) || [];
      loaded = true; lastLoad = Date.now();
      paint();
      if (cb) cb();
    }, function () { say('مش قادر أقرأ المسودات. جرّب تحديث.', true); });
  }

  function counts() {
    var c = { df: 0, dq: 0, pf: 0, pq: 0 };
    files.forEach(function (f) { if (f.status === 'draft') c.df++; else if (f.status === 'published') c.pf++; });
    qs.forEach(function (q) { if (q.status === 'draft') c.dq++; else if (q.status === 'published') c.pq++; });
    return c;
  }

  /* تجميع: مادة -> {files:[], lessons:{lesson:[ids]}} */
  function group(list, key) {
    var subs = {}, order = [];
    list.forEach(function (r) {
      var s = String(r.subject || 'عام');
      if (!subs[s]) { subs[s] = { files: [], lessons: {}, order: [] }; order.push(s); }
      if (key === 'file') subs[s].files.push(r);
      else {
        var l = String(r.lesson || 'عام');
        if (!subs[s].lessons[l]) { subs[s].lessons[l] = []; subs[s].order.push(l); }
        subs[s].lessons[l].push(r);
      }
    });
    return { subs: subs, order: order };
  }
  function draftIdsOf(subj, g) {
    var out = { f: [], q: [] }, g2 = g.subs[subj];
    if (!g2) return out;
    g2.files.forEach(function (f) { out.f.push(f.id); });
    g2.order.forEach(function (l) { g2.lessons[l].forEach(function (r) { out.q.push(r.id); }); });
    return out;
  }
  function mergeIds(a, b) { return { f: a.f.concat(b.f), q: a.q.concat(b.q) }; }
  function idCount(x) { return x.f.length + x.q.length; }

  /* ---------- الرسم ---------- */
  function paint() {
    var s = $(SCR);
    if (!s) return;
    var c = counts();
    var cnt = $('g19cnt');
    if (cnt) {
      cnt.textContent = '';
      [['مسودات ملفات', c.df], ['مسودات أسئلة', c.dq], ['ملفات اتنشرت', c.pf], ['أسئلة اتنشرت', c.pq]].forEach(function (x) {
        var d = el('div'); d.appendChild(el('b', null, String(x[1]))); d.appendChild(document.createTextNode(x[0])); cnt.appendChild(d);
      });
    }
    var tabs = $('g19tabs');
    if (tabs) {
      tabs.textContent = '';
      [['draft', 'مسودات (' + (c.df + c.dq) + ')'], ['published', 'اتنشر (' + (c.pf + c.pq) + ')']].forEach(function (x) {
        var b = el('button', view === x[0] ? 'on' : '', x[1]); b.type = 'button';
        b.onclick = function () { view = x[0]; paint(); };
        tabs.appendChild(b);
      });
    }
    var body = $('g19body');
    if (!body) return;
    body.textContent = '';
    var want = view;
    var fl = files.filter(function (f) { return f.status === want; });
    var ql = qs.filter(function (q) { return q.status === want; });
    if (!fl.length && !ql.length) {
      body.appendChild(el('div', 'g19empty', want === 'draft'
        ? 'مفيش مسودات لسه. أي ملزمة أو أسئلة بتتحط هنا بتفضل مخفية عن الطلبة لحد ما تدوس نشر.'
        : 'مفيش حاجة اتنشرت من المسودات لسه.'));
      var ab = $('g19all'); if (ab) ab.style.display = 'none';
      return;
    }
    var gf = group(fl, 'file'), gq = group(ql, 'q');
    var subs = {};
    gf.order.forEach(function (x) { subs[x] = 1; });
    gq.order.forEach(function (x) { subs[x] = 1; });
    var names = Object.keys(subs).sort(function (a, b) { return a.localeCompare(b, 'ar'); });

    names.forEach(function (nm) {
      var head = el('div', 'g19sub');
      head.appendChild(el('span', null, nm));
      if (want === 'draft') {
        var ids = mergeIds(draftIdsOf(nm, gf), draftIdsOf(nm, gq));
        if (idCount(ids)) {
          var b = el('button', 'gh', 'نشر المادة (' + idCount(ids) + ')');
          b.type = 'button'; b.style.cssText = 'width:auto;margin:0;padding:7px 12px;border:0;border-radius:11px;background:rgba(148,163,184,.24);color:#f1f5f9;font-family:inherit;font-size:.8rem;font-weight:800;cursor:pointer';
          b.onclick = function () { askPublish(nm, ids); };
          head.appendChild(b);
        }
      }
      body.appendChild(head);

      var g2 = gf.subs[nm];
      if (g2) g2.files.forEach(function (f) {
        var row = el('div', 'g19row');
        var nmEl = el('div', 'g19nm', String(f.title || ''));
        var sz = fmtSize(f.size);
        nmEl.appendChild(el('small', null, 'ملزمة' + (sz ? ' · ' + sz + ' · PDF' : '')));
        row.appendChild(nmEl);
        var ops = el('div', 'g19ops');
        if (want === 'draft') {
          var pb = el('button', null, 'نشر'); pb.type = 'button';
          pb.onclick = function () { askPublish(String(f.title || ''), { f: [f.id], q: [] }); };
          ops.appendChild(pb);
        } else {
          var rb = el('button', 'rv', '↩️ رجوع عن النشر'); rb.type = 'button';
          rb.onclick = function () { askUnpublish(String(f.title || ''), { f: [f.id], q: [] }); };
          ops.appendChild(rb);
        }
        row.appendChild(ops);
        body.appendChild(row);
      });

      var g3 = gq.subs[nm];
      if (g3) g3.order.forEach(function (l) {
        var list = g3.lessons[l];
        var row = el('div', 'g19row');
        var nmEl = el('div', 'g19nm', 'درس: ' + l);
        nmEl.appendChild(el('small', null, list.length + ' سؤال'));
        row.appendChild(nmEl);
        var ops = el('div', 'g19ops');
        if (want === 'draft') {
          var pv = el('button', 'gh', 'عرض'); pv.type = 'button';
          var box = el('div');
          pv.onclick = function () { preview(box, nm, l); };
          ops.appendChild(pv);
          var pb2 = el('button', null, 'نشر'); pb2.type = 'button';
          pb2.onclick = function () {
            askPublish(nm + ' — ' + l, { f: [], q: list.map(function (r) { return r.id; }) });
          };
          ops.appendChild(pb2);
          row.appendChild(ops);
          row.appendChild(box);
        } else {
          var rb2 = el('button', 'rv', '↩️ رجوع عن النشر'); rb2.type = 'button';
          rb2.onclick = function () {
            askUnpublish(nm + ' — ' + l, { f: [], q: list.map(function (r) { return r.id; }) });
          };
          ops.appendChild(rb2);
          row.appendChild(ops);
        }
        body.appendChild(row);
      });
    });

    var ab = $('g19all');
    if (ab) {
      var allIds = { f: [], q: [] };
      if (want === 'draft') names.forEach(function (nm) { allIds = mergeIds(allIds, mergeIds(draftIdsOf(nm, gf), draftIdsOf(nm, gq))); });
      ab.style.display = (want === 'draft' && idCount(allIds)) ? 'block' : 'none';
      ab.textContent = 'نشر الكل (' + idCount(allIds) + ')';
      ab.disabled = !!busy;
    }
  }

  function preview(box, subj, lesson) {
    if (box.firstChild) { box.textContent = ''; return; }
    box.appendChild(el('div', null, 'بحمّل...'));
    sb.from('drafts_questions').select('question,options,answer').eq('subject', subj).eq('lesson', lesson).eq('status', 'draft').order('created_at', { ascending: true }).range(0, 60).then(function (r) {
      box.textContent = '';
      var p = el('div', 'g19pv');
      var d = (r && r.data) || [];
      if (!d.length) { p.appendChild(el('div', null, 'مفيش أسئلة.')); box.appendChild(p); return; }
      d.forEach(function (q, i) {
        var w = el('div');
        w.appendChild(el('b', null, (i + 1) + '. ' + String(q.question || '(فاضي)')));
        (Array.isArray(q.options) ? q.options : []).forEach(function (o, k) {
          w.appendChild(el('div', k === q.answer ? 'ok' : '', (k === q.answer ? '✓ ' : '• ') + String(o)));
        });
        p.appendChild(w);
      });
      box.appendChild(p);
    }, function () { box.textContent = ''; box.appendChild(el('div', null, 'مش قادر أجيب الأسئلة.')); });
  }

  /* ---------- النشر ---------- */
  function askPublish(label, ids) {
    var n = idCount(ids);
    if (busy || !n) return;
    var msg = 'هتنشر ' + n + ' عنصر (' + label + ') للطلبة دلوقتي.\nهيظهر في التطبيق فورًا، وهيتبعت إشعار للطلبة.\nمتأكد؟';
    ask('تأكيد النشر', msg, 'انشر', function () { run(ids, 'publish'); });
  }
  function askUnpublish(label, ids) {
    var n = idCount(ids);
    if (busy || !n) return;
    ask('رجوع عن النشر', 'هتشيل ' + n + ' عنصر (' + label + ') من قدام الطلبة ويرجع مسودة.\nمفيش إشعار بيتبعت في الحالة دي.', 'رجوع', function () {
      run(ids, 'unpublish');
    });
  }
  function publishAll() {
    if (busy) return;
    var gf = group(files.filter(function (f) { return f.status === 'draft'; }), 'file');
    var gq = group(qs.filter(function (q) { return q.status === 'draft'; }), 'q');
    var ids = { f: [], q: [] };
    Object.keys(gf.subs).forEach(function (k) { ids = mergeIds(ids, draftIdsOf(k, gf)); });
    Object.keys(gq.subs).forEach(function (k) { ids = mergeIds(ids, draftIdsOf(k, gq)); });
    if (!idCount(ids)) return;
    ask('تأكيد نشر الكل', 'هتنشر ' + idCount(ids) + ' عنصر (كل المسودات) للطلبة دلوقتي.\nهيظهر في التطبيق فورًا، وهيتبعت إشعارات للطلبة.\nمتأكد؟', 'انشر الكل', function () {
      run(ids, 'publish');
    });
  }

  /* على دفعات: 10 عناصر في كل نداء، واحد ورا التاني، عشان الشاشة ما تتعلّقش لو العدد كبير */
  function run(ids, mode) {
    if (busy) return;
    var jobs = [];
    if (ids.f.length) jobs.push({ kind: 'file', list: ids.f });
    if (ids.q.length) jobs.push({ kind: 'question', list: ids.q });
    var total = ids.f.length + ids.q.length;
    if (!jobs.length) return;
    busy = true;
    var done = 0, failed = null, CH = 10;
    var ab = $('g19all'); if (ab) ab.disabled = true;
    say(mode === 'publish' ? 'بنشر...' : 'برجّع...');
    var j = 0, i = 0;
    var step = function () {
      if (j >= jobs.length) return finish();
      var job = jobs[j];
      if (i >= job.list.length) { j++; i = 0; return step(); }
      var chunk = job.list.slice(i, i + CH);
      var call = mode === 'publish'
        ? sb.rpc('drafts_publish', { p_kind: job.kind, p_ids: chunk })
        : sb.rpc('drafts_unpublish', { p_kind: job.kind, p_ids: chunk });
      Promise.resolve(call).then(function (r) {
        if (r && r.error) { failed = r.error.message || 'خطأ'; return finish(); }
        var d = r && r.data;
        done += (d && (d.published || d.unpublished)) || 0;
        i += CH;
        say((mode === 'publish' ? 'بنشر... ' : 'برجّع... ') + Math.min(done, total) + ' / ' + total);
        step();
      }, function (e) { failed = (e && e.message) || 'خطأ في الاتصال'; finish(); });
    };
    function finish() {
      busy = false;
      if (failed) { say('❌ وقفت: ' + failed + ' (اتعمل ' + done + ' من ' + total + '، والباقي زي ما هو)', true); load(); return; }
      say(mode === 'publish' ? ('✅ اتنشر ' + done + ' عنصر.') : ('↩️ رجع مسودة ' + done + ' عنصر.'), false);
      load();
    }
    step();
  }

  /* ---------- بند القائمة ---------- */
  function addItem() {
    var list = document.querySelector('#admDr .ls');
    if (!list || !isAdmin()) return false;
    if ($('g19item')) return true;
    var it = el('button', 'it g19new');
    it.type = 'button'; it.id = 'g19item';
    it.appendChild(el('span', 'ic', '🗂️'));
    it.appendChild(el('span', 'lb', 'المسودات'));
    it.onclick = function () {
      var dr = $('admDr'); if (dr) dr.classList.remove('on');
      var bk = $('admBk'); if (bk) bk.classList.remove('on');
      open();
    };
    var anchor = $('g16item-acc');
    if (anchor && anchor.parentNode === list) list.insertBefore(it, anchor.nextSibling);
    else list.appendChild(it);
    return true;
  }

  function boot() {
    css();
    var tries = 0;
    var iv = setInterval(function () {
      if (addItem() || ++tries > 400) clearInterval(iv);
    }, 250);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { hideCf(); close(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__g19 = { open: open, load: load, counts: counts };
})();
