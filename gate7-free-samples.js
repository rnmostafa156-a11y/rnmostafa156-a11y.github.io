/* gate7-free-samples.js — free samples for non-subscribers + the admin control for them.
   New file, no core edits. Undo: delete the <script src="gate7-free-samples.js?v=1"> line.
   What it does:
     1. Asks the server (free_samples_v1) what a non-subscriber may open: one lesson and one
        file per subject. The server reads the flags live, so switching one off closes it on
        the next read. A subscriber gets {subscribed:true} and sees nothing from this file.
     2. Shows a small "جرّب مجانًا" pill while the content is locked, and adds a block inside
        the existing paywall sheet with the free lesson and the free file.
     3. The free file opens through the free-file-link function, which signs only the file
        that is marked free at that moment.
     4. Adds an admin card in the admin screen: pick the free lesson and the free file for
        every subject, or close them. Admin only, and the server refuses everyone else. */
(function () {
  if (window.__gate7) return;
  window.__gate7 = 1;

  var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
  var FN = 'https://efqvrnbetfctayswjgvq.supabase.co/functions/v1/free-file-link';
  var ANON = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
  var samples = null;
  var fileLink = null;
  var fileLinkBusy = false;
  var adminCard = null;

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

  function css() {
    if (document.getElementById('free7Style')) return;
    var s = document.createElement('style');
    s.id = 'free7Style';
    s.textContent =
      '#freePill{position:fixed;left:14px;bottom:86px;z-index:9998;background:#7c3aed;color:#fff;width:auto;' +
        'max-width:max-content;' +
        'border:0;border-radius:999px;padding:10px 16px;font-size:.9rem;font-weight:700;' +
        'box-shadow:0 6px 18px rgba(0,0,0,.35);font-family:inherit}' +
      '#freeBlock{border:1px dashed rgba(251,191,36,.55);border-radius:14px;padding:10px 12px;' +
        'margin:10px 0 4px;background:rgba(251,191,36,.08)}' +
      '#freeBlock .ft{font-weight:800;color:#fbbf24;font-size:.95rem;margin-bottom:6px}' +
      '#freeBlock .fr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0}' +
      '#freeBlock .fn{font-size:.86rem;line-height:1.35;min-width:0;word-break:break-word}' +
      '#freeBlock .fs{font-size:.72rem;opacity:.75;display:block;margin-top:2px}' +
      '#freeBlock button,#freeBlock a{width:auto;flex:0 0 auto;background:#fbbf24;color:#1e293b;' +
        'border:0;border-radius:10px;padding:7px 12px;font-size:.82rem;font-weight:700;' +
        'font-family:inherit;text-decoration:none;cursor:pointer}' +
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
      '#freeOv .sub{font-size:.8rem;opacity:.75}';
    document.head.appendChild(s);
  }

  function loadSamples() {
    return rpc('free_samples_v1', { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() })
      .then(function (d) {
        if (!d || d.subscribed) { samples = null; removePill(); return; }
        samples = d;
        if (d.files && d.files.length) prefetchFile(d.files[0]);
        pill();
        fillSheet();
      });
  }

  function removePill() { var p = document.getElementById('freePill'); if (p) p.remove(); }
  function pill() {
    if (!samples || document.getElementById('freePill')) return;
    css();
    var b = el('button', null, '🎁 جرّب مجانًا');
    b.id = 'freePill';
    b.type = 'button';
    b.onclick = function () { openLesson(0); };
    document.body.appendChild(b);
  }
  function fillSheet() {
    var sheet = document.getElementById('lockSheet');
    if (!sheet || !samples || document.getElementById('freeBlock')) return;
    var inner = sheet.querySelector('.sh') || sheet;
    var box = el('div');
    box.id = 'freeBlock';
    box.appendChild(el('div', 'ft', '🎁 عينة مجانية قبل الاشتراك'));

    (samples.lessons || []).slice(0, 1).forEach(function (l, i) {
      var row = el('div', 'fr');
      var n = el('div', 'fn', l.subject + ': ' + l.lesson);
      n.appendChild(el('span', 'fs', (l.questions || []).length + ' سؤال'));
      row.appendChild(n);
      var b = el('button', null, 'افتح');
      b.type = 'button';
      b.onclick = function () { openLesson(i); };
      row.appendChild(b);
      box.appendChild(row);
    });

    (samples.files || []).slice(0, 1).forEach(function (f) {
      var row = el('div', 'fr');
      var n = el('div', 'fn', f.title);
      n.appendChild(el('span', 'fs', fmtSize(f.size) + ' · PDF'));
      row.appendChild(n);
      var a = el('a', null, 'افتح');
      a.href = '#';
      a.onclick = function (ev) { ev.preventDefault(); openFile(f); };
      row.appendChild(a);
      box.appendChild(row);
    });

    var label = inner.querySelector('label');
    if (label) inner.insertBefore(box, label); else inner.appendChild(box);
  }
  function watchSheet() {
    try {
      new MutationObserver(function () { if (samples) fillSheet(); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }

  function prefetchFile(f) {
    if (!f || fileLinkBusy) return;
    if (fileLink && Date.now() - fileLink.at < 4 * 60 * 1000) return;
    fileLinkBusy = true;
    fetch(FN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify({ path: f.path, ttl: 600 })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.url) fileLink = { url: d.url, at: Date.now() }; })
      .catch(function () {})
      .then(function () { fileLinkBusy = false; });
  }
  function openFile(f) {
    if (fileLink && Date.now() - fileLink.at < 4 * 60 * 1000) { window.open(fileLink.url, '_blank'); return; }
    fetch(FN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify({ path: f.path, ttl: 600 })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (d && d.url) { fileLink = { url: d.url, at: Date.now() }; window.open(d.url, '_blank'); }
      else alert('الملف ده مقفول دلوقتي.');
    }).catch(function () { alert('مش قادر أفتح الملف. جرّب تاني.'); });
  }

  function openLesson(idx) {
    var l = samples && samples.lessons && samples.lessons[idx];
    if (!l) return;
    var qs = l.questions || [];
    var at = 0, right = 0;
    css();
    var ov = document.getElementById('freeOv');
    if (!ov) { ov = el('div'); ov.id = 'freeOv'; document.body.appendChild(ov); }
    document.documentElement.style.overflow = 'hidden';

    function draw() {
      ov.textContent = '';
      var head = el('div', 'ovh');
      var hb = el('b', null, l.subject + ' · ' + l.lesson);
      hb.dir = 'auto';
      head.appendChild(hb);
      var x = el('button', 'ovx', '✕');
      x.type = 'button';
      x.onclick = close;
      head.appendChild(x);
      ov.appendChild(head);
      ov.appendChild(el('div', 'sub', 'عينة مجانية — ' + qs.length + ' سؤال'));

      if (at >= qs.length) {
        ov.appendChild(el('div', 'q', 'خلصت العينة: ' + right + ' من ' + qs.length + ' صح.'));
        var b = el('button', 'nx', 'اقفل');
        b.type = 'button';
        b.onclick = close;
        ov.appendChild(b);
        ov.appendChild(el('div', 'sub', 'الاشتراك يفتح باقي الدروس والملفات كلها.'));
        return;
      }
      var q = qs[at];
      ov.appendChild(el('div', 'sub', 'سؤال ' + (at + 1) + ' من ' + qs.length));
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
          if (q.explanation) ov.appendChild(el('div', 'sub', q.explanation));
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

  function start() {
    loadSamples();
    watchSheet();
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
