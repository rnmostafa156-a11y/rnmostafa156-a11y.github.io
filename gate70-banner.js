/* gate70-banner.js — شريط إعلان المعسكر.
   الفكرة: الأدمن بيكتب نص في لوحة الأدمن، والنص ده بيظهر كشريط دهبي فاتح في شاشة المعسكر بس.
   المصدر: جدول camp_banner (صف واحد id=1: text, enabled, updated_at) — كاش دقيقتين.
   الشكل (المختار ٣): ارتفاع ~38px، حواف مدورة 12px، مسافة 12px من الجوانب، خلفية #fbe7ab،
   حد #ecd08a، نص كحلي #1e2a44، ✕ رمادية صغيرة على الشمال.
   ✕ بيخفي الشريط للجلسة الحالية بس، ولو النص اتغير بيرجع يظهر.
   مفيش MutationObserver ومفيش أي عنصر جوه كارت: الشريط بيتحط قبل #campScreen، ومؤقت كل ثانية بيظبط الظهور.
   ملف جديد مستقل. للرجوع: امسح سطر gate70-banner.js من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate70) return;
    window.__gate70 = 1;

    var TTL = 120000;            /* كاش القراءة: دقيقتين */
    var KEY = 'ttt_g70_banner';
    var HIDE = 'ttt_g70_hide';   /* بصمة النص اللي المستخدم قفله في الجلسة دي */
    var row = null;              /* آخر بيانات من الجدول */
    var lastTxt = '';            /* آخر نص معروض */
    var loading = false;

    function $(id) { return document.getElementById(id); }
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function shown(e) {
      try {
        if (!e || e.classList.contains('hidden') || getComputedStyle(e).display === 'none') return false;
        var r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      } catch (x) { return false; }
    }
    /* أي شاشة تانية مفتوحة أو أي طبقة فوق الشاشة = الشريط يختفي */
    function elsewhere() {
      var ids = ['quizScreen', 'honorScreen', 'filesScreen', 'fbScreen', 'helpScreen', 'adminScreen', 'nameScreen', 'loginScreen', 'lockSheet', 'freeOv'];
      for (var i = 0; i < ids.length; i++) { if (shown($(ids[i]))) return true; }
      return false;
    }
    function hash(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); }
    function sessGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
    function sessSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

    function css() {
      if ($('g70css')) return;
      var s = document.createElement('style');
      s.id = 'g70css';
      s.textContent = [
        '#g70bar{flex:none;align-self:center;width:100%;max-width:456px;margin:0 auto 8px;box-sizing:border-box;',
        'display:flex;align-items:center;gap:9px;direction:rtl;',
        'background:#fbe7ab;border:1px solid #ecd08a;border-radius:12px;padding:8px 11px;',
        'color:#1e2a44;font-size:12.5px;font-weight:600;font-family:inherit}',
        '#g70bar .g70t{flex:1;line-height:1.5;word-break:break-word}',
        '#g70bar .g70x{flex:none;width:auto;min-width:22px;height:auto;background:none;border:0;color:#8a7b55;font-size:11px;line-height:1;',
        'padding:2px;cursor:pointer;font-family:inherit}',
        '#g70adm textarea{width:100%;box-sizing:border-box;min-height:64px;border-radius:12px;border:1px solid #334155;',
        'background:#0b1220;color:#f8fafc;padding:10px;font-family:inherit;font-size:.92rem;line-height:1.6;resize:vertical}',
        '#g70adm .g70row{display:flex;gap:8px;margin-top:8px}',
        '#g70adm button{flex:1;padding:11px;border:0;border-radius:11px;font-weight:800;font-family:inherit;font-size:.9rem;cursor:pointer}',
        '#g70adm .g70save{background:#22c55e;color:#052e16}',
        '#g70adm .g70clear{background:rgba(148,163,184,.22);color:#e2e8f0}',
        '#g70adm button[disabled]{opacity:.6}',
        '#g70adm .g70note{font-size:.78rem;color:#86efac;margin-top:6px;min-height:1em;text-align:right}'
      ].join('');
      document.head.appendChild(s);
    }

    /* ---------- قراءة الجدول (كاش دقيقتين) ---------- */
    function cached() {
      try {
        var raw = localStorage.getItem(KEY);
        if (!raw) return null;
        var o = JSON.parse(raw);
        if (!o || !o.t || (Date.now() - o.t) > TTL) return null;
        return { d: o.d };
      } catch (e) { return null; }
    }
    function save(d) {
      try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
    }
    function load(force) {
      if (!force) {
        var c = cached();
        if (c) return Promise.resolve(c.d);
      }
      if (loading) return Promise.resolve(row);
      loading = true;
      var p;
      try {
        if (typeof sb === 'undefined' || !sb || !sb.from) { loading = false; return Promise.resolve(null); }
        p = Promise.resolve(sb.from('camp_banner').select('text,enabled').eq('id', 1).maybeSingle());
      } catch (e) { loading = false; return Promise.resolve(null); }
      return p.then(function (r) {
        loading = false;
        var d = (r && !r.error && r.data) ? r.data : null;
        save(d);
        return d;
      }, function () { loading = false; return null; });
    }

    /* ---------- الشريط ---------- */
    function bar() {
      var b = $('g70bar');
      if (b) return b;
      var anchor = $('campScreen') || $('emptyScreen');
      if (!anchor || !anchor.parentNode) return null;
      css();
      b = el('div'); b.id = 'g70bar';
      var t = el('span', 'g70t', '');
      var x = el('button', 'g70x', '✕');
      x.type = 'button';
      x.setAttribute('aria-label', 'إغلاق الإعلان');
      x.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
        sessSet(HIDE, hash(String(lastTxt || '')));
        b.style.display = 'none';
      });
      b.appendChild(t); b.appendChild(x);
      anchor.parentNode.insertBefore(b, anchor);
      return b;
    }

    function paint() {
      var b = bar();
      if (!b) return;
      var txt = (row && row.text) ? String(row.text).trim() : '';
      lastTxt = txt;
      var on = !!(row && row.enabled !== false && txt);
      var camps = shown($('campScreen')) || shown($('emptyScreen'));
      if (camps && elsewhere()) camps = false;
      if (on && sessGet(HIDE) === hash(txt)) on = false;   /* المستخدم قفله في الجلسة دي */
      if (!on || !camps) { b.style.display = 'none'; return; }
      var t = b.querySelector('.g70t');
      if (t && t.textContent !== txt) t.textContent = txt;
      b.style.display = '';
    }

    function sync(force) {
      return load(force).then(function (d) { if (d !== null || force) row = d; paint(); return row; });
    }

    /* ---------- كارت الأدمن ---------- */
    function isAdminNow() {
      try { if (typeof isAdmin !== 'undefined' && isAdmin) return true; } catch (e) {}
      return false;
    }
    function write(payload, note) {
      try {
        if (typeof sb === 'undefined' || !sb || !sb.from) throw new Error('no sb');
        return Promise.resolve(sb.from('camp_banner').upsert(payload, { onConflict: 'id' })).then(function (r) {
          if (r && r.error) throw new Error(r.error.message || 'error');
          save(payload); row = payload; paint();
          if (note) { note.style.color = '#86efac'; note.textContent = 'اتحفظ ✓'; }
          return true;
        }, function (e) {
          if (note) { note.style.color = '#fca5a5'; note.textContent = 'مش اتحفظ: ' + (e && e.message ? e.message : 'حاول تاني'); }
          return false;
        });
      } catch (e) {
        if (note) { note.style.color = '#fca5a5'; note.textContent = 'مش اتحفظ'; }
        return Promise.resolve(false);
      }
    }
    function adminCard() {
      if (!isAdminNow()) return;
      var a = $('adminScreen');
      if (!a) return;
      css();
      if ($('g70adm')) { return; }
      var card = el('div', 'card'); card.id = 'g70adm';
      card.appendChild(el('h3', 'sec', '📢 إعلان المعسكر'));
      var ta = el('textarea'); ta.id = 'g70ta'; ta.maxLength = 140;
      ta.placeholder = 'اكتب الإعلان اللي يظهر في شاشة المعسكر (سطر أو اتنين)';
      var note = el('div', 'g70note', '');
      var rowEl = el('div', 'g70row');
      var saveBtn = el('button', 'g70save', 'حفظ'); saveBtn.type = 'button';
      var clearBtn = el('button', 'g70clear', 'مسح'); clearBtn.type = 'button';
      rowEl.appendChild(saveBtn); rowEl.appendChild(clearBtn);
      card.appendChild(ta); card.appendChild(rowEl); card.appendChild(note);
      a.appendChild(card);

      load(true).then(function (d) { if (d && d.text) ta.value = d.text; });

      saveBtn.addEventListener('click', function () {
        var v = (ta.value || '').trim();
        saveBtn.disabled = true; clearBtn.disabled = true;
        note.style.color = '#cbd5e1'; note.textContent = 'بيتحفظ...';
        write({ id: 1, text: v, enabled: !!v, updated_at: new Date().toISOString() }, note)
          .then(function () { saveBtn.disabled = false; clearBtn.disabled = false; });
      });
      clearBtn.addEventListener('click', function () {
        saveBtn.disabled = true; clearBtn.disabled = true;
        note.style.color = '#cbd5e1'; note.textContent = 'بيتمسح...';
        write({ id: 1, text: '', enabled: false, updated_at: new Date().toISOString() }, note)
          .then(function () { saveBtn.disabled = false; clearBtn.disabled = false; ta.value = ''; });
      });
    }

    /* ---------- التشغيل ---------- */
    function tick() {
      try { paint(); } catch (e) {}
      try { adminCard(); } catch (e) {}
    }
    function boot() {
      try { sync(true); } catch (e) {}
      setTimeout(tick, 1200);
      setInterval(tick, 1000);
      setInterval(function () { try { sync(false); } catch (e) {} }, TTL);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.__g70 = { refresh: function () { return sync(true); }, paint: paint, get row() { return row; }, hash: hash };
  } catch (e) {}
})();
