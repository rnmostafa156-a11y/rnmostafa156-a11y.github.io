/* gate11-free-admin.js — the free-content controls get their own clear corner in the admin screen.
   Why: the free card was mixed in with the other admin cards and read as a wall of rows on a phone.
   What: it is moved to the top of the admin screen, titled «🎁 المجاني», given a «اقفل المجاني كله»
   button, and each subject becomes its own readable block (name, current free item, the picker,
   and the two buttons under it). The controls themselves are the same ones that were already there.
   New file, no edits to any app file. Admin only: it does nothing unless the admin card exists.
   Undo: delete <script src="gate11-free-admin.js?v=1"></script> from index.html */
(function () {
  if (window.__gate11) return;
  window.__gate11 = 1;

  function $(id) { return document.getElementById(id); }

  function css() {
    if (document.getElementById('gate11Style')) return;
    var s = document.createElement('style');
    s.id = 'gate11Style';
    s.textContent = [
      '#freeCard{border:1px solid rgba(251,191,36,.45);border-radius:16px}',
      '#freeCard>h3{font-size:1.05rem;letter-spacing:.2px}',
      '#freeCard .fsec{display:block;margin:14px 0 2px;font-size:.92rem;font-weight:800;color:#fbbf24}',
      '#freeCard .fr7{display:flex;flex-wrap:wrap;gap:8px;align-items:center;',
      'background:rgba(148,163,184,.10);border:1px solid rgba(148,163,184,.18);border-radius:14px;padding:10px;margin-top:8px}',
      '#freeCard .fr7 .fn7{flex:1 1 100%;font-weight:800;color:#fbbf24;font-size:.95rem}',
      '#freeCard .fr7 .fs7{display:block;font-weight:500;font-size:.78rem;color:#cbd5e1;margin-top:2px;line-height:1.5}',
      '#freeCard .fr7 .sel7{flex:1 1 100%;width:100%;padding:11px;border-radius:11px;font-family:inherit;font-size:.9rem}',
      '#freeCard .fr7 .b7{flex:1 1 45%;padding:11px;border-radius:11px;font-size:.9rem;font-weight:800;font-family:inherit}',
      '#freeCard .g11all{display:block;width:100%;padding:12px;border-radius:12px;background:#ef4444;color:#fff;',
      'border:0;font-weight:800;font-family:inherit;font-size:.95rem;margin:2px 0 4px;cursor:pointer}',
      '#freeCard .g11all[disabled]{opacity:.6}'
    ].join('');
    document.head.appendChild(s);
  }

  function clearAll(btn) {
    btn.disabled = true;
    btn.textContent = 'بقتل...';
    var list = (typeof sb !== 'undefined' && sb && sb.rpc) ? sb.rpc('free_admin_list') : Promise.resolve(null);
    Promise.resolve(list).then(function (r) {
      var d = r && r.data;
      if (!d || d.denied) { btn.disabled = false; btn.textContent = '🔒 اقفل المجاني كله'; return; }
      var jobs = [];
      (d.lessons || []).forEach(function (s) { jobs.push(sb.rpc('free_clear', { p_kind: 'lesson', p_subject: s.subject })); });
      (d.files || []).forEach(function (s) { jobs.push(sb.rpc('free_clear', { p_kind: 'file', p_subject: s.subject })); });
      return Promise.all(jobs).then(function () {
        btn.disabled = false;
        btn.textContent = '🔒 اقفل المجاني كله';
        var card = $('freeCard');
        var off = card && card.querySelector('.b7.off');   // the card reloads itself after a change
        if (off) off.click();
      });
    }, function () { btn.disabled = false; btn.textContent = '🔒 اقفل المجاني كله'; });
  }

  function place() {
    var card = $('freeCard');
    if (!card) return;
    var scr = $('adminScreen');
    if (scr && scr.firstElementChild !== card) scr.insertBefore(card, scr.firstElementChild);
    var h = card.querySelector('h3');
    if (h && h.textContent.trim() !== '🎁 المجاني') h.textContent = '🎁 المجاني';
    var body = card.querySelector('.fbody');
    if (!body) return;
    if (!body.querySelector('.g11all')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'g11all';
      b.textContent = '🔒 اقفل المجاني كله';
      b.onclick = function () { clearAll(b); };
      body.insertBefore(b, body.firstChild);
    }
  }

  function boot() {
    css();
    place();
    var scr = $('adminScreen');
    if (scr && !scr.__g11) {
      scr.__g11 = 1;
      new MutationObserver(function () { place(); }).observe(scr, { childList: true, subtree: true });
    }
    setInterval(place, 2500);
  }
  setTimeout(boot, 1500);
  setTimeout(boot, 4000);
})();
