/* gate6-admin-devices.js — admin view of the devices linked to each account.
   New file, no core edits. Undo: delete the <script src="gate6-admin-devices.js?v=1"> line.
   What it does:
     1. Sends the current device's screen size + language to device_note once per open.
        The fingerprint saved with a device is a one-way hash, so this is the only way the
        admin can tell two devices of the same model apart.
     2. Builds a card inside the admin screen only when the signed-in email is the admin.
        A normal student never gets the card, and the server refuses both calls anyway.
     3. Each device row has a remove button. Removing a device takes it out of the list the
        content check reads, so that device is locked out; the account keeps working on its
        other device. */
(function () {
  if (window.__gate6) return;
  window.__gate6 = 1;

  var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
  var card = null, listEl = null, statusEl = null;

  function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function rpc(name, args) {
    return Promise.resolve(sb.rpc(name, args)).then(function (r) {
      if (!r || r.error) return null;
      return r.data;
    }, function () { return null; });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- 1. this device tells the server what it looks like ---------- */
  function note() {
    try {
      var nick = LS('ttt_nick'), tok = LS('ttt_dev');
      if (!nick || !tok || tok.length < 16) return;
      rpc('device_note', {
        p_nick: nick,
        p_tok: tok,
        p_screen: (screen.width || 0) + 'x' + (screen.height || 0),
        p_lang: navigator.language || ''
      });
    } catch (e) {}
  }

  /* ---------- 2. labels a human can read ---------- */
  var BROWSERS = [
    [/SamsungBrowser/i, 'Samsung Internet'], [/EdgA|Edg\//i, 'Edge'],
    [/Firefox|FxiOS/i, 'Firefox'], [/OPR|Opera/i, 'Opera'],
    [/CriOS|Chrome/i, 'Chrome'], [/Safari/i, 'Safari']
  ];
  function deviceLabel(d) {
    var ua = d.ua || '', b = '', os = '';
    for (var i = 0; i < BROWSERS.length; i++) if (BROWSERS[i][0].test(ua)) { b = BROWSERS[i][1]; break; }
    if (/Android/i.test(ua)) os = 'أندرويد';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'آيفون';
    else if (/Windows/i.test(ua)) os = 'ويندوز';
    else if (/Mac OS X/i.test(ua)) os = 'ماك';
    var parts = [];
    if (b) parts.push(b);
    if (os) parts.push(os);
    if (!b && !os) parts.push('جهاز غير معروف');
    if (d.screen) parts.push(d.screen);
    if (d.lang) parts.push(d.lang);
    return parts.join(' · ');
  }
  function ago(iso) {
    var t = Date.parse(iso);
    if (!t) return '—';
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'الآن';
    if (m < 60) return 'قبل ' + m + ' دقيقة';
    var h = Math.round(m / 60);
    if (h < 24) return 'قبل ' + h + ' ساعة';
    var d = Math.round(h / 24);
    if (d === 1) return 'امبارح';
    if (d < 30) return 'قبل ' + d + ' يوم';
    var dt = new Date(t);
    return dt.getDate() + '/' + (dt.getMonth() + 1);
  }

  /* ---------- 3. the panel ---------- */
  function style() {
    if (document.getElementById('devStyle')) return;
    var s = document.createElement('style');
    s.id = 'devStyle';
    s.textContent =
      '.dev-acc{border-top:1px solid rgba(148,163,184,.25);padding:10px 0 4px}' +
      '.dev-acc:first-child{border-top:0}' +
      '.dev-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}' +
      '.dev-head b{font-size:1rem}' +
      '.dev-row{display:flex;align-items:center;justify-content:space-between;gap:8px;' +
        'background:rgba(148,163,184,.10);border-radius:12px;padding:8px 10px;margin:6px 0}' +
      '.dev-info{min-width:0}' +
      '.dev-name{font-size:.95rem;line-height:1.3;word-break:break-word}' +
      '.dev-row .sub{font-size:.78rem;margin-top:2px}' +
      '.dev-del{width:auto!important;background:#7f1d1d!important;color:#fecaca!important;' +
        'font-size:.85rem;padding:6px 12px!important;border-radius:10px;flex:0 0 auto}' +
      '.dev-bar{display:flex;align-items:center;gap:8px;margin-bottom:4px}' +
      '.dev-bar button{width:auto!important;font-size:.85rem;padding:6px 12px!important}';
    document.head.appendChild(s);
  }

  function setStatus(t) { if (statusEl) statusEl.textContent = t || ''; }

  function render(data) {
    if (!listEl) return;
    listEl.textContent = '';
    if (!Array.isArray(data) || !data.length) {
      listEl.appendChild(el('div', 'sub', 'مفيش أجهزة مربوطة بأي حساب.'));
      return;
    }
    data.forEach(function (acc) {
      var box = el('div', 'dev-acc');
      var head = el('div', 'dev-head');
      head.appendChild(el('b', null, acc.nick || ''));
      var meta = [];
      if (acc.days_left != null) meta.push('باقي ' + acc.days_left + ' يوم');
      if (acc.max != null) meta.push(((acc.devices || []).length) + '/' + acc.max + ' جهاز');
      if (meta.length) head.appendChild(el('span', 'sub', meta.join(' · ')));
      box.appendChild(head);

      (acc.devices || []).forEach(function (d) {
        var row = el('div', 'dev-row');
        var info = el('div', 'dev-info');
        info.appendChild(el('div', 'dev-name', deviceLabel(d)));
        info.appendChild(el('div', 'sub', 'آخر ظهور: ' + ago(d.last_seen)));
        row.appendChild(info);
        var btn = el('button', 'dev-del', 'إزالة');
        btn.type = 'button';
        btn.onclick = function () { removeDevice(acc.nick, d, btn); };
        row.appendChild(btn);
        box.appendChild(row);
      });
      listEl.appendChild(box);
    });
  }

  function load() {
    setStatus('...');
    rpc('admin_devices_list').then(function (d) {
      if (d && d.denied) { setStatus('مش مسموح'); return; }
      render(d);
      setStatus('');
    });
  }

  function removeDevice(nick, dev, btn) {
    var label = deviceLabel(dev);
    if (!confirm('هيتقفل المحتوى على الجهاز ده:\n' + label + '\n\nمتأكد؟')) return;
    btn.disabled = true;
    setStatus('بيشيل...');
    rpc('admin_device_remove', { p_nick: nick, p_ref: dev.ref }).then(function (d) {
      if (d && d.removed) { setStatus('اتشال. باقي ' + d.left + ' جهاز.'); load(); }
      else { btn.disabled = false; setStatus('ماحصلش. جرّب تاني.'); }
    });
  }

  function build() {
    var scr = document.getElementById('adminScreen');
    if (!scr || card) return;
    style();
    card = el('div', 'card');
    card.id = 'devCard';
    card.appendChild(el('h3', 'sec', 'الأجهزة المربوطة'));
    var bar = el('div', 'dev-bar');
    var b = el('button', 'ghost', 'تحديث');
    b.type = 'button';
    b.onclick = load;
    bar.appendChild(b);
    statusEl = el('span', 'sub', '');
    bar.appendChild(statusEl);
    card.appendChild(bar);
    listEl = el('div', 'dev-list');
    card.appendChild(listEl);

    var anchor = null, kids = scr.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].tagName === 'BUTTON') { anchor = kids[i]; break; }
    if (anchor) scr.insertBefore(card, anchor); else scr.appendChild(card);
    load();
  }

  /* ---------- boot ---------- */
  function start() {
    note();
    try {
      sb.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user;
        if (u && u.email === ADMIN_EMAIL) build();
      }, function () {});
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
        if (s && s.user && s.user.email === ADMIN_EMAIL) build();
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
