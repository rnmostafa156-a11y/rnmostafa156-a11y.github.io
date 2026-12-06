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

  function refreshRows() {
    try {
      if (typeof sb === 'undefined' || !sb || !sb.from) return;
      var now = Date.now();
      if (window.__cfRowsAt && now - window.__cfRowsAt < 15000) return;
      window.__cfRowsAt = now;
      Promise.resolve(sb.from('chat_messages').select('id,created_at').order('created_at', { ascending: false }).limit(200)).then(function (r) {
        if (!r || !r.data) return;
        var map = window.__cfRows || (window.__cfRows = {});
        r.data.forEach(function (x) { if (x && x.id) map[x.id] = x; });
      }, function () {});
    } catch (e) {}
  }

  function sweep() {
    refreshRows();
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
      /* ترتيب: رسايل متتالية من نفس الشخص */
      '#xCM .m.same .nm{display:none}',
      '#xCM .m.same{margin-top:-4px}',
      '#xCM .m.same .b{border-start-start-radius:6px;border-start-end-radius:6px}',
      /* فاصل اليوم */
      '#xCM .cfmDay{display:flex;align-items:center;gap:8px;margin:6px 2px;font-size:.68rem;font-weight:800;',
      'color:#94a3b8;opacity:.9}',
      '#xCM .cfmDay:before,#xCM .cfmDay:after{content:"";flex:1;height:1px;background:rgba(148,163,184,.28)}'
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

  function dayLabel(iso) {
    try {
      var d = new Date(iso);
      var now = new Date();
      var same = d.toDateString() === now.toDateString();
      if (same) return 'النهارده';
      var y = new Date(now.getTime() - 864e5);
      if (d.toDateString() === y.toDateString()) return 'امبارح';
      return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
    } catch (e) { return ''; }
  }

  function organize() {
    var boxEl = $('xCM');
    if (!boxEl) return;
    var ms = boxEl.querySelectorAll('.m');
    var prevNick = null, prevTime = 0, prevDay = null;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      var b = m.querySelector('.b');
      if (b) highlight(b);
      var nmEl = m.querySelector('.nm');
      var nk = nmEl ? (nmEl.textContent || '').trim() : (m.classList.contains('me') ? '__me' : '');
      var tmEl = m.querySelector('.tm');
      var t = tmEl ? (tmEl.textContent || '') : '';
      /* فاصل اليوم */
      var id = m.dataset.id || '';
      var dayKey = null;
      try {
        var row = (window.__cfRows && window.__cfRows[id]) || null;
        dayKey = row && row.created_at ? dayLabel(row.created_at) : null;
      } catch (e) {}
      if (dayKey && dayKey !== prevDay) {
        var prev = m.previousElementSibling;
        var already = prev && prev.classList && prev.classList.contains('cfmDay') && prev.dataset.day === dayKey;
        if (!already) {
          var dEl = document.createElement('div');
          dEl.className = 'cfmDay';
          dEl.dataset.day = dayKey;
          dEl.textContent = dayKey;
          m.parentNode.insertBefore(dEl, m);
        }
        prevDay = dayKey;
        prevNick = null;
      }
      /* نفس الشخص ورا بعض */
      if (nk && nk === prevNick) m.classList.add('same');
      else m.classList.remove('same');
      prevNick = nk || null;
    }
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
