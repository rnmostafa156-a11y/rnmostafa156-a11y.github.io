/* gate8-catalog.js — the non-subscriber gets the real tabs with locks, not a sample box.
   New file, no core edits.
   Undo: in index.html delete <script src="gate8-catalog.js?v=1"></script>
         and put back <script src="gate7-free-samples.js?v=2"></script>
   What it does:
     1. Asks the server (free_catalog_v1) for the lesson list and the file list.
        A subscriber or the admin gets {subscribed:true} and this file then does nothing at all.
     2. A non-subscriber opens the questions tab and the files tab like a subscriber:
        every subject, every lesson with its question count, every file with its size.
        The one lesson that is free opens and can be solved; the rest carry a lock, and
        tapping a locked one opens the subscription sheet.
     3. The files tab works the same way: the free file opens, the rest are locked.
     4. The words «عينة» and «جرّب مجانًا», the floating button and the sample block inside
        the subscription sheet are gone from the student side.
     5. The admin card is unchanged: it still picks the free lesson and the free file per subject. */
(function () {
  if (window.__gate8) return;
  window.__gate8 = 1;

  var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
  var FN = 'https://efqvrnbetfctayswjgvq.supabase.co/functions/v1/free-file-link';
  var ANON = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
  var MOCK = window.__FC_MOCK || null;          // test copies only

  var catalog = null, samples = null, lockedMode = false;
  var freeLesson = {};        // subject -> first free lesson (kept for the old admin card)
  var qByLesson = {};         // subject|lesson -> questions
  var freeFileRef = {};       // subject -> [lecture_files.id as text] (any number can be open)
  var freeLessonRef = {};     // subject -> [lesson names]
  var pathById = {};          // id -> storage path (free files only)
  var links = {}, inflight = {}, adminCard = null;   // storage path -> { url, at }
  var view = '';              // '' = subject list, otherwise the open subject

  function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function rpc(name, args) {
    return Promise.resolve(sb.rpc(name, args)).then(function (r) {
      if (!r || r.error) return null;
      return r.data;
    }, function () { return null; });
  }
  function hash16(s) {
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 = Math.imul((h1 ^ c) >>> 0, 0x01000193) >>> 0;
      h2 = Math.imul((h2 + c * (i + 7)) >>> 0, 0x85ebca6b) >>> 0;
    }
    function hex(x) { return ('00000000' + x.toString(16)).slice(-8); }
    return hex(h1) + hex(h2);
  }
  function devFp() {
    var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
      screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
      navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
    return hash16(s);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtSize(n) {
    if (!n) return '';
    return n > 1048576 ? (Math.round(n / 104857.6) / 10) + ' ميجا' : Math.round(n / 1024) + ' كيلو';
  }
  function args() {
    return { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() };
  }

  // ===== the two content tabs have to open for a non-subscriber =====
  // Registered while the page is still parsing, so this runs before the lock gate's own
  // click guard: the tab buttons are handled here instead of opening the paywall sheet.
  document.addEventListener('click', function (e) {
    if (!lockedMode) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#lockSheet') || t.closest('#freeOv')) return;
    if (t.closest('#navQuiz')) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      openQuizTab();
      return;
    }
    if (t.closest('#navFiles')) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      openFilesTab();
    }
  }, true);

  function openQuizTab() {
    paintQuiz();
    try {
      if (typeof window.showQuiz === 'function') {
        Promise.resolve(window.showQuiz()).then(paintQuiz, paintQuiz);
      }
    } catch (err) {}
    setTimeout(paintQuiz, 250);
    setTimeout(paintQuiz, 900);
  }
  function openFilesTab() {
    try {
      if (typeof window.showFiles === 'function') {
        Promise.resolve(window.showFiles()).then(paintFiles, paintFiles);
      }
    } catch (err) {}
    setTimeout(paintFiles, 400);
    setTimeout(paintFiles, 1200);
  }

  // ===== the questions tab =====
  function wrapEl() {
    var scr = document.getElementById('quizScreen');
    if (!scr) return null;
    var w = document.getElementById('fcQuiz');
    if (!w) {
      w = el('div');
      w.id = 'fcQuiz';
      scr.insertBefore(w, scr.firstChild);
    }
    return w;
  }
  function paintQuiz() {
    if (!lockedMode || !catalog) return;
    var w = wrapEl();
    if (!w) return;
    var play = document.getElementById('quizPlay');
    var playing = !!(play && !play.classList.contains('hidden'));
    w.className = playing ? '' : 'on';
    w.style.display = playing ? 'none' : '';   // the app's own CSS beats #fcQuiz{display:none}, so hide it inline
    w.textContent = '';
    if (!view) {
      w.appendChild(subjectsCard());
      return;
    }
    w.appendChild(lessonsCard(view));
    var back = el('button', 'ghost', '⬅️ رجوع للمواد');
    back.type = 'button';
    back.onclick = function () { view = ''; paintQuiz(); };
    w.appendChild(back);
  }
  function subjectsCard() {
    var card = el('div', 'card');
    var h = el('h3', 'sec', '📚 المواد');
    h.style.textAlign = 'center';
    card.appendChild(h);
    var box = el('div', 'fctiles');
    card.appendChild(box);
    var subs = (catalog && catalog.subjects) || [];
    if (!subs.length) { box.textContent = 'مفيش دروس لسه.'; return card; }
    subs.forEach(function (s) {
      var b = el('button', 'subj');
      b.type = 'button';
      b.appendChild(el('div', 't', (s.icon || '📘') + ' ' + s.subject));
      b.appendChild(el('div', 'm', s.total + ' سؤال · ' + (s.lessons || []).length + ' درس'));
      var bar = el('div', 'bar');
      var i = document.createElement('i');
      i.style.width = '0%';
      bar.appendChild(i);
      b.appendChild(bar);
      b.onclick = function () { view = s.subject; paintQuiz(); };
      box.appendChild(b);
    });
    return card;
  }
  function lessonsCard(name) {
    var s = null;
    ((catalog && catalog.subjects) || []).forEach(function (x) { if (x.subject === name) s = x; });
    if (!s) s = { subject: name, icon: '', lessons: [] };
    var card = el('div', 'card');
    var h = el('h3', 'sec', (s.icon || '📘') + ' ' + s.subject);
    h.style.textAlign = 'center';
    card.appendChild(h);
    var box = el('div', 'fctiles');
    card.appendChild(box);
    var free = freeLesson[s.subject] || '';
    var openList = freeList(freeLessonRef, s.subject);
    if (!openList.length && free) openList = [free];
    var list = (s.lessons || []).slice().sort(function (a, b) {
      return String(a.lesson).localeCompare(String(b.lesson), 'ar', { numeric: true });
    });
    list.forEach(function (l) {
      var isFree = openList.indexOf(l.lesson) > -1;
      var b = el('button', 'subj');
      b.type = 'button';
      b.appendChild(el('div', 't', (isFree ? '📄 ' : '🔒 ') + l.lesson));
      b.appendChild(el('div', 'm', l.n + ' سؤال · ' + (isFree ? 'مفتوح' : 'مقفول')));
      var bar = el('div', 'bar');
      var i = document.createElement('i');
      i.style.width = '0%';
      bar.appendChild(i);
      b.appendChild(bar);
      b.onclick = isFree
        ? function () { openLesson(s.subject, l.lesson); }
        : openSheet;
      box.appendChild(b);
    });
    return card;
  }

  // ===== the subscription sheet (same sheet the rest of the app uses) =====
  function openSheet() {
    var d = window.__lockDbg ? window.__lockDbg() : null;
    if (!d || !d.locked) return;
    var h = document.getElementById('navHonor');
    if (h) { h.click(); return; }
    var b = document.querySelector('#quizBoard > *');
    if (b) b.click();
  }

  // ===== the free lesson player =====
  function openLesson(subject, lesson) {
    var qs = qByLesson[subject + '|' + lesson] || [];
    if (!qs.length) return;
    // gate8-play.js (if loaded) opens this lesson in the app's own player, exactly like a subscriber's
    if (window.__FC_PLAY) { try { return window.__FC_PLAY(subject, lesson, qs, catalog); } catch (e) {} }
    var at = 0, right = 0;
    var ov = document.getElementById('freeOv');
    if (!ov) { ov = el('div'); ov.id = 'freeOv'; document.body.appendChild(ov); }
    document.documentElement.style.overflow = 'hidden';

    function draw() {
      ov.textContent = '';
      var head = el('div', 'ovh');
      var hb = el('b', null, subject + ' · ' + lesson);
      hb.dir = 'auto';
      head.appendChild(hb);
      var x = el('button', 'ovx', '✕');
      x.type = 'button';
      x.onclick = close;
      head.appendChild(x);
      ov.appendChild(head);

      if (at >= qs.length) {
        ov.appendChild(el('div', 'q', 'خلصت: ' + right + ' من ' + qs.length + ' صح.'));
        var b = el('button', 'nx', 'تمام');
        b.type = 'button';
        b.onclick = close;
        ov.appendChild(b);
        ov.appendChild(el('div', 'fcs', 'الاشتراك يفتح باقي الدروس والملفات كلها.'));
        return;
      }
      var q = qs[at];
      ov.appendChild(el('div', 'fcs', 'سؤال ' + (at + 1) + ' من ' + qs.length));
      var qe = el('div', 'q', q.question || '');
      qe.dir = 'auto';
      ov.appendChild(qe);

      var answered = false;
      (q.options || []).forEach(function (o, i) {
        var b = el('button', 'opt', o);
        b.type = 'button';
        b.dir = 'auto';
        b.onclick = function () {
          if (answered) return;
          answered = true;
          if (Number(q.answer) === i) right++;
          [].forEach.call(ov.querySelectorAll('.opt'), function (x, k) {
            if (k === Number(q.answer)) x.classList.add('ok');
            else if (k === i) x.classList.add('bad');
          });
          if (q.explanation) ov.appendChild(el('div', 'fcs', q.explanation));
          var nx = el('button', 'nx', at + 1 >= qs.length ? 'خلصت' : 'التالي');
          nx.type = 'button';
          nx.onclick = function () { at++; draw(); };
          ov.appendChild(nx);
        };
        ov.appendChild(b);
      });
    }
    function close() { ov.remove(); document.documentElement.style.overflow = ''; }
    draw();
  }

  // ===== the files tab =====
  function freeList(map, subject) {
    var v = map[subject];
    if (!v) return [];
    return Object.prototype.toString.call(v) === '[object Array]' ? v : [v];
  }
  function isFreeFile(f) {
    return freeList(freeFileRef, f.subject).map(String).indexOf(String(f.id)) > -1;
  }
  function paintFiles() {
    if (!lockedMode || !catalog) return;
    var box = document.getElementById('filesList');
    if (!box) return;
    if (box.getAttribute('data-fc') === '1' && box.querySelector('[data-fc]')) return;
    box.textContent = '';
    box.setAttribute('data-fc', '1');
    var files = (catalog && catalog.files) || [];
    if (!files.length) { box.textContent = 'مفيش ملازم لسه.'; return; }
    files.forEach(function (f) {
      var d = el('div', 'row');
      d.setAttribute('data-fc', '1');
      d.style.cssText = 'padding:10px 0;display:block';
      var free = isFreeFile(f);
      var t = el('div', null, (free ? '📄 ' : '🔒 ') + f.title);
      t.style.fontWeight = '700';
      d.appendChild(t);
      var m = el('div', null, [fmtSize(f.size), 'PDF'].filter(Boolean).join(' · '));
      m.style.cssText = 'font-size:.8rem;opacity:.75;margin:3px 0 8px';
      d.appendChild(m);
      var bx = el('div');
      bx.style.cssText = 'display:flex;gap:8px';
      var st = 'flex:1;text-align:center;padding:9px;border-radius:10px;background:#fbbf24;color:#1a1a1a;' +
        'font-weight:700;text-decoration:none';
      if (free) {
        var pth = pathById[String(f.id)] || '';
        ['👁 فتح', '⬇ تحميل'].forEach(function (label) {
          var a = el('a', null, label);
          a.style.cssText = st;
          a.setAttribute('data-fcopen', pth);
          a.target = '_blank';
          a.rel = 'noopener';
          var c = links[pth];
          if (c && Date.now() - c.at < 240000) a.href = c.url;
          else { a.href = '#'; prefetchFile(pth); }
          bx.appendChild(a);
        });
      } else {
        var lk = el('a', null, '🔒 مقفول');
        lk.href = '#';
        lk.style.cssText = st;
        lk.setAttribute('data-fclock', '1');
        bx.appendChild(lk);
      }
      d.appendChild(bx);
      box.appendChild(d);
    });
  }

  document.addEventListener('click', function (e) {
    if (!lockedMode) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var op = t.closest('[data-fcopen]');
    if (op) {
      var href = op.getAttribute('href') || '';
      if (href.indexOf('http') === 0) return;          // the signed link is ready: the browser opens it
      e.preventDefault();
      openFreeFile(op.getAttribute('data-fcopen'));
      return;
    }
    if (t.closest('[data-fclock]')) { e.preventDefault(); openSheet(); }
  }, false);

  function prefetchFile(path) {
    if (!path || inflight[path]) return;
    var c = links[path];
    if (c && Date.now() - c.at < 240000) return;
    inflight[path] = 1;
    fetch(FN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify({ path: path, ttl: 600 })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        inflight[path] = 0;
        if (!d || !d.url) return;
        links[path] = { url: d.url, at: Date.now() };
        [].forEach.call(document.querySelectorAll('[data-fcopen]'), function (a) {
          if (a.getAttribute('data-fcopen') === path) a.href = d.url;
        });
      })
      .catch(function () { inflight[path] = 0; });
  }

  function openFreeFile(path) {
    if (!path) return;
    var c = links[path];
    if (c && Date.now() - c.at < 240000) { window.open(c.url, '_blank'); return; }
    prefetchFile(path);
    var t = 0;
    var iv = setInterval(function () {
      t += 400;
      var n = links[path];
      if (n) { clearInterval(iv); window.open(n.url, '_blank'); return; }
      if (t >= 4000) { clearInterval(iv); alert('مش قادر أفتح الملف. جرّب تاني.'); }
    }, 400);
  }

  // ===== styles =====
  function css() {
    if (document.getElementById('gate8Style')) return;
    var s = document.createElement('style');
    s.id = 'gate8Style';
    s.textContent =
      '#quizSubjects,#quizLessons{display:none!important}' +
      '#navQuiz>.lkB,#navFiles>.lkB{display:none!important}' +
      '#fcQuiz{display:none}#fcQuiz.on{display:block}' +
      '.fclk{display:inline-block;margin-inline-start:6px;font-size:.95em;opacity:.95}' +
      '#freeOv{position:fixed;inset:0;z-index:10000;background:#0f172a;color:#f1f5f9;overflow:auto;' +
        'padding:16px;display:flex;flex-direction:column;gap:12px;font-family:inherit}' +
      '#freeOv .ovh{display:flex;align-items:center;justify-content:space-between;gap:10px}' +
      '#freeOv .ovh b{font-size:1rem;line-height:1.4}' +
      '#freeOv .ovx{width:auto;background:rgba(148,163,184,.2);color:#f1f5f9;border:0;border-radius:10px;' +
        'padding:8px 12px;font-size:.9rem;font-family:inherit;cursor:pointer}' +
      '#freeOv .q{background:rgba(148,163,184,.12);border-radius:14px;padding:14px;font-size:1rem;' +
        'line-height:1.6;text-align:start}' +
      '#freeOv .opt{display:block;width:100%;text-align:start;background:rgba(148,163,184,.16);color:#f1f5f9;' +
        'border:1px solid transparent;border-radius:12px;padding:12px;font-size:.95rem;margin:8px 0;' +
        'font-family:inherit;line-height:1.5;cursor:pointer}' +
      '#freeOv .opt.ok{background:rgba(34,197,94,.25);border-color:#22c55e}' +
      '#freeOv .opt.bad{background:rgba(239,68,68,.25);border-color:#ef4444}' +
      '#freeOv .nx{width:100%;background:#fbbf24;color:#1e293b;border:0;border-radius:12px;padding:12px;' +
        'font-size:1rem;font-weight:800;font-family:inherit;cursor:pointer;margin-top:6px}' +
      '#freeOv .fcs{font-size:.8rem;opacity:.75}';
    document.head.appendChild(s);
  }

  // ===== the admin card (unchanged from gate7) =====
  function adminRow(kind, subject, current, options, labelText) {
    var row = el('div', 'fr7');
    var name = el('div', 'fn7', subject);
    name.appendChild(el('span', 'fs7', 'المجاني دلوقتي: ' + labelText));
    row.appendChild(name);

    var sel = document.createElement('select');
    sel.className = 'sel7';
    options.forEach(function (o) {
      var op = document.createElement('option');
      op.value = o.value;
      op.textContent = o.text;
      if (o.value === current) op.selected = true;
      sel.appendChild(op);
    });
    row.appendChild(sel);

    var save = el('button', 'b7', 'خلّي مجاني');
    save.type = 'button';
    save.onclick = function () {
      save.disabled = true;
      rpc('free_set', { p_kind: kind, p_subject: subject, p_ref: sel.value }).then(function (d) {
        save.disabled = false;
        if (d && d.ok) loadAdmin();
      });
    };
    row.appendChild(save);

    var off = el('button', 'b7 off', 'اقفل');
    off.type = 'button';
    off.onclick = function () {
      off.disabled = true;
      rpc('free_clear', { p_kind: kind, p_subject: subject }).then(function (d) {
        off.disabled = false;
        if (d && d.ok) loadAdmin();
      });
    };
    row.appendChild(off);
    return row;
  }

  function loadAdmin() {
    rpc('free_admin_list').then(function (d) {
      if (!d || d.denied || !adminCard) return;
      var body = adminCard.querySelector('.fbody');
      if (!body) return;
      body.textContent = '';

      body.appendChild(el('div', 'fsec', 'الدرس المجاني لكل مادة'));
      (d.lessons || []).forEach(function (s) {
        var opts = (s.options || []).map(function (l) { return { value: l, text: l }; });
        body.appendChild(adminRow('lesson', s.subject, s.free || '', opts, s.free || 'مفيش'));
      });

      body.appendChild(el('div', 'fsec', 'الملف المجاني لكل مادة'));
      (d.files || []).forEach(function (s) {
        var opts = (s.options || []).map(function (f) {
          return { value: f.id, text: f.title + ' (' + fmtSize(f.size) + ')' };
        });
        var cur = (s.options || []).filter(function (f) { return f.id === s.free; })[0];
        body.appendChild(adminRow('file', s.subject, s.free || '', opts, cur ? cur.title : 'مفيش'));
      });
    });
  }

  function adminCss() {
    if (document.getElementById('free7AdminStyle')) return;
    var s = document.createElement('style');
    s.id = 'free7AdminStyle';
    s.textContent =
      '.fr7{display:flex;align-items:center;gap:6px;flex-wrap:wrap;border-top:1px solid rgba(148,163,184,.2);' +
        'padding:8px 0}' +
      '.fr7 .fn7{flex:1 1 100%;font-size:.9rem;line-height:1.35;word-break:break-word}' +
      '.fr7 .fs7{display:block;font-size:.72rem;opacity:.7;margin-top:2px}' +
      '.fr7 .sel7{flex:1 1 60%;min-width:0;padding:8px;border-radius:10px;font-size:.82rem;' +
        'background:#1e293b;color:#f1f5f9;border:1px solid rgba(148,163,184,.35);font-family:inherit}' +
      '.fr7 .b7{flex:0 0 auto;width:auto!important;background:#22c55e;color:#052e16;border:0;' +
        'border-radius:10px;padding:8px 10px;font-size:.78rem;font-weight:700;font-family:inherit}' +
      '.fr7 .b7.off{background:#7f1d1d;color:#fecaca}' +
      '.fsec{font-weight:800;color:#fbbf24;font-size:.9rem;margin:10px 0 2px}';
    document.head.appendChild(s);
  }

  function buildAdmin() {
    var scr = document.getElementById('adminScreen');
    if (!scr || adminCard) return;
    adminCss();
    adminCard = el('div', 'card');
    adminCard.id = 'freeCard';
    adminCard.appendChild(el('h3', 'sec', 'العينة المجانية'));
    adminCard.appendChild(el('div', 'sub', 'اللي مش مشترك بيشوف درس واحد وملف واحد من كل مادة. غيّرهم من هنا، أو اقفلهم خالص.'));
    var body = el('div', 'fbody');
    adminCard.appendChild(body);
    var anchor = null, kids = scr.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].tagName === 'BUTTON') { anchor = kids[i]; break; }
    if (anchor) scr.insertBefore(adminCard, anchor); else scr.appendChild(adminCard);
    loadAdmin();
  }

  // ===== boot =====
  function buildMaps() {
    var cat = catalog || {}, sam = samples || {};
    freeLesson = {};
    freeFileRef = {};
    pathById = {};
    (cat.subjects || []).forEach(function () {});
    freeLessonRef = {};
    if (cat.free_lessons) for (var k in cat.free_lessons) freeLesson[k] = cat.free_lessons[k];
    if (cat.free_files) for (var k2 in cat.free_files) freeFileRef[k2] = cat.free_files[k2];
    (sam.lessons || []).forEach(function (l) {
      freeLesson[l.subject] = l.lesson;
      if (!freeLessonRef[l.subject]) freeLessonRef[l.subject] = [];
      if (freeLessonRef[l.subject].indexOf(l.lesson) < 0) freeLessonRef[l.subject].push(l.lesson);
      qByLesson[l.subject + '|' + l.lesson] = l.questions || [];
    });
    (sam.files || []).forEach(function (f) {
      if (!freeFileRef[f.subject] || Object.prototype.toString.call(freeFileRef[f.subject]) !== '[object Array]') freeFileRef[f.subject] = [];
      if (freeFileRef[f.subject].map(String).indexOf(String(f.id)) < 0) freeFileRef[f.subject].push(String(f.id));
      if (f.path) pathById[String(f.id)] = f.path;
    });
  }

  function start() {
    var p = MOCK
      ? Promise.resolve(MOCK)
      : Promise.all([
          rpc('free_catalog_v1', args()),
          rpc('free_samples_v1', args())
        ]).then(function (r) { return { catalog: r[0], samples: r[1] }; });

    p.then(function (d) {
      var cat = d && d.catalog;
      if (!cat) return;                       // server unreachable: leave the app exactly as it is
      if (cat.subscribed) return;             // subscriber or admin: nothing at all
      catalog = cat;
      samples = (d && d.samples) || {};
      buildMaps();
      lockedMode = true;
      css();
      paintQuiz();
      paintFiles();
      try {
        var play = document.getElementById('quizPlay');
        if (play) {
          new MutationObserver(function () { paintQuiz(); })
            .observe(play, { attributes: true, attributeFilter: ['class'] });
        }
      } catch (e) {}
    }, function () {});

    try {
      sb.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user;
        if (u && u.email === ADMIN_EMAIL) buildAdmin();
      }, function () {});
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
        if (s && s.user && s.user.email === ADMIN_EMAIL) buildAdmin();
      });
    } catch (e) {}
  }

  var tries = 0;
  (function wait() {
    if (typeof sb !== 'undefined' && sb && sb.rpc) { start(); return; }
    if (++tries > 100) return;
    setTimeout(wait, 200);
  })();
})();
