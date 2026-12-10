/* gate11-free-admin.js — the free-content controls get their own clear corner in the admin screen.
   Why: the free card was mixed in with the other admin cards and read as a wall of rows on a phone.
   What: it is moved to the top of the admin screen, titled «🎁 المجاني», given a «اقفل المجاني كله»
   button, and every subject becomes its own block: a checkbox next to every lesson and every file,
   one «حفظ» button that saves the whole block, and a line showing how many are open now.
   Any number of lessons and files can be open in the same subject (free_set_many).
   New file, no edits to any app file. Admin only: it does nothing unless the admin card exists.
   Undo: delete <script src="gate11-free-admin.js?v=1"></script> from index.html */
(function () {
  if (window.__gate11) return;
  window.__gate11 = 1;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function rpc(name, args) {
    try { return Promise.resolve(sb.rpc(name, args)).then(function (r) { return (r && !r.error) ? r.data : null; }, function () { return null; }); }
    catch (e) { return Promise.resolve(null); }
  }
  function fmtSize(n) { return n ? Math.round(n / 1024) + ' كيلو' : ''; }

  function css() {
    if (document.getElementById('gate11Style')) return;
    var s = document.createElement('style');
    s.id = 'gate11Style';
    s.textContent = [
      '#freeCard{border:1px solid rgba(251,191,36,.45);border-radius:16px}',
      '#freeCard>h3{font-size:1.05rem}',
      '#freeCard .fbody{display:none}',                    /* the old rows are replaced by this file */
      '#freeCard .g11all{display:block;width:100%;padding:12px;border-radius:12px;background:#ef4444;color:#fff;',
      'border:0;font-weight:800;font-family:inherit;font-size:.95rem;margin:2px 0 10px;cursor:pointer}',
      '#freeCard .g11all[disabled]{opacity:.6}',
      '#freeCard .g11sec{display:block;margin:16px 0 4px;font-size:.95rem;font-weight:800;color:#fbbf24}',
      '#freeCard .g11blk{background:rgba(148,163,184,.10);border:1px solid rgba(148,163,184,.18);',
      'border-radius:14px;padding:10px;margin-top:8px}',
      '#freeCard .g11subj{font-weight:800;color:#fbbf24;font-size:.95rem}',
      '#freeCard .g11cnt{font-size:.76rem;color:#cbd5e1;margin:2px 0 6px}',
      '#freeCard .g11row{display:flex;align-items:center;gap:9px;padding:8px 6px;border-radius:10px;font-size:.86rem;line-height:1.45}',
      '#freeCard .g11row:active{background:rgba(251,191,36,.10)}',
      '#freeCard .g11row input{width:20px;height:20px;flex:none;accent-color:#22c55e}',
      '#freeCard .g11row span{flex:1;word-break:break-word}',
      '#freeCard .g11save{width:100%;margin-top:8px;padding:11px;border-radius:11px;border:0;',
      'background:#22c55e;color:#052e16;font-weight:800;font-family:inherit;font-size:.9rem;cursor:pointer}',
      '#freeCard .g11save[disabled]{opacity:.6}',
      '#freeCard .g11note{font-size:.78rem;color:#86efac;margin-top:6px;min-height:1em}'
    ].join('');
    document.head.appendChild(s);
  }

  function box() {
    var card = $('freeCard');
    if (!card) return null;
    var b = document.getElementById('g11box');
    if (!b) { b = el('div'); b.id = 'g11box'; card.appendChild(b); }
    return b;
  }

  function block(kind, subject, options, openNow, onChange) {
    var wrap = el('div', 'g11blk');
    wrap.appendChild(el('div', 'g11subj', subject));
    wrap.appendChild(el('div', 'g11cnt', openNow.length ? ('مفتوح دلوقتي: ' + openNow.length) : 'مقفول كله'));
    var boxes = [];
    options.forEach(function (o) {
      var row = el('label', 'g11row');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = o.value;
      cb.checked = openNow.map(String).indexOf(String(o.value)) > -1;
      row.appendChild(cb);
      row.appendChild(el('span', null, o.text));
      wrap.appendChild(row);
      boxes.push(cb);
    });
    var save = el('button', 'g11save', 'حفظ');
    save.type = 'button';
    var note = el('div', 'g11note', '');
    save.onclick = function () {
      save.disabled = true;
      var refs = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
      rpc('free_set_many', { p_kind: kind, p_subject: subject, p_refs: refs }).then(function (d) {
        save.disabled = false;
        if (d && d.ok) { note.textContent = 'اتحفظ ✓ (' + (d.count || 0) + ' مفتوح)'; if (onChange) onChange(); }
        else note.textContent = 'مش اتحفظ. جرّب تاني.';
      });
    };
    wrap.appendChild(save);
    wrap.appendChild(note);
    return wrap;
  }

  function render() {
    var b = box();
    if (!b) return;
    rpc('free_admin_list').then(function (d) {
      b.textContent = '';
      if (!d || d.denied) { b.appendChild(el('div', 'g11cnt', 'مش مسموح.')); return; }
      var all = el('button', 'g11all', '🔒 اقفل المجاني كله');
      all.type = 'button';
      all.onclick = function () {
        all.disabled = true;
        var jobs = [];
        (d.lessons || []).forEach(function (s) { jobs.push(rpc('free_set_many', { p_kind: 'lesson', p_subject: s.subject, p_refs: [] })); });
        (d.files || []).forEach(function (s) { jobs.push(rpc('free_set_many', { p_kind: 'file', p_subject: s.subject, p_refs: [] })); });
        Promise.all(jobs).then(function () { all.disabled = false; render(); });
      };
      b.appendChild(all);

      b.appendChild(el('div', 'g11sec', '📚 الدروس'));
      (d.lessons || []).forEach(function (s) {
        var opts = (s.options || []).map(function (l) { return { value: l, text: l }; });
        b.appendChild(block('lesson', s.subject, opts, s.free || [], render));
      });

      b.appendChild(el('div', 'g11sec', '📄 الملفات'));
      (d.files || []).forEach(function (s) {
        var opts = (s.options || []).map(function (f) { return { value: f.id, text: f.title + (f.size ? ' (' + fmtSize(f.size) + ')' : '') }; });
        b.appendChild(block('file', s.subject, opts, s.free || [], render));
      });
    });
  }

  function place() {
    var card = $('freeCard');
    if (!card) return;
    var scr = $('adminScreen');
    if (scr && scr.firstElementChild !== card) scr.insertBefore(card, scr.firstElementChild);
    var h = card.querySelector('h3');
    if (h && h.textContent.trim() !== '🎁 المجاني') h.textContent = '🎁 المجاني';
    if (!document.getElementById('g11box')) render();
  }

  function boot() { css(); place(); setInterval(place, 1500); }
  setTimeout(boot, 1500);
  setTimeout(boot, 4000);
})();
