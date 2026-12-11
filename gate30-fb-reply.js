/* gate30-fb-reply.js — رد الأدمن على الآراء في تاب «المساعدة».
   إيه: الرد بيتحفظ في نفس جدول app_feedback (عمودين reply و reply_at الموجودين أصلًا).
   الرد بيظهر تحت الرأي لكل الناس، والأدمن بس اللي بيشوف زر «رد» ويقدر يكتب أو يعدّل.
   السيرفر نفسه بيرفض أي حد غير الأدمن (policy fb_admin_update) وبيحدد الرد بـ٥٠٠ حرف.
   ملف جديد، مفيش أي تعديل على أي ملف قديم.
   الرجوع: امسح سطر <script src="gate30-fb-reply.js?v=1"></script> من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate30) return;
    window.__gate30 = 1;

    var TABLE = 'app_feedback';
    var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
    var MAX = 500;

    function $(id) { return document.getElementById(id); }
    function client() {
      try { if (typeof sb !== 'undefined' && sb && sb.from) return sb; } catch (e) {}
      return window.sb || null;
    }
    function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
    function arDate(t) {
      try { return new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }

    var isAdmin = false, replies = {}, loading = false, editing = '';

    function css() {
      if ($('g30Style')) return;
      var s = document.createElement('style');
      s.id = 'g30Style';
      s.textContent = [
        '#g27List .g30rep{margin-top:7px;padding:7px 9px;border-radius:11px;background:rgba(251,191,36,.1);border-right:3px solid #fbbf24}',
        '#g27List .g30lab{font-size:.68rem;font-weight:800;color:#fbbf24;margin-bottom:3px;display:flex;justify-content:space-between;gap:8px}',
        '#g27List .g30tx{font-size:.88rem;line-height:1.6;white-space:pre-wrap;word-break:break-word;color:#f8fafc}',
        '#g27List .g30dt{font-size:.66rem;color:#c4b5fd;font-weight:400}',
        '#g27List .g30btn{width:auto!important;margin:7px 0 0!important;padding:3px 10px!important;font-size:.72rem!important;' +
          'border-radius:9px!important;background:rgba(251,191,36,.16)!important;color:#fde68a!important;' +
          'border:1px solid rgba(251,191,36,.45)!important;box-shadow:none!important}',
        '#g27List .g30ed{margin-top:7px}',
        '#g27List .g30ta{width:100%;box-sizing:border-box;min-height:58px;border-radius:10px;border:1px solid rgba(251,191,36,.45);' +
          'background:rgba(15,12,60,.5);color:#f8fafc;padding:7px 9px;font:inherit;font-size:.86rem;line-height:1.6;resize:vertical;direction:rtl}',
        '#g27List .g30row{display:flex;gap:6px;margin-top:6px}',
        '#g27List .g30sv{width:auto!important;margin:0!important;padding:5px 12px!important;font-size:.76rem!important;border-radius:9px!important;' +
          'background:linear-gradient(135deg,#22c55e,#16a34a)!important;color:#fff!important;border:0!important;box-shadow:none!important}',
        '#g27List .g30cx{width:auto!important;margin:0!important;padding:5px 12px!important;font-size:.76rem!important;border-radius:9px!important;' +
          'background:rgba(255,255,255,.1)!important;color:#e2e8f0!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:none!important}',
        '#g27List .g30ct{font-size:.68rem;color:#c4b5fd;margin-top:3px;text-align:left;direction:ltr}'
      ].join('');
      document.head.appendChild(s);
    }

    function loadReplies() {
      var c = client();
      if (!c || loading) return;
      loading = true;
      Promise.resolve(c.from(TABLE).select('id,reply,reply_at')).then(function (r) {
        loading = false;
        var d = r && r.data;
        if (!Array.isArray(d)) return;
        d.forEach(function (x) { if (x && x.id) replies[x.id] = { reply: x.reply, at: x.reply_at }; });
        paint();
      }, function () { loading = false; });
    }

    var pending = false;
    function schedulePaint() {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; paint(); }, 250);
    }

    function paint() {
      var list = $('g27List');
      if (!list) return;
      var items = list.querySelectorAll('.g27it');
      [].forEach.call(items, function (it) {
        var id = it.getAttribute('data-id') || '';
        if (!id) return;
        var rec = replies[id] || {};
        var has = rec.reply && String(rec.reply).trim() !== '';

        var old = it.querySelector('.g30rep');
        if (old && !has) { old.remove(); old = null; }
        if (has) {
          if (!old) { old = document.createElement('div'); old.className = 'g30rep'; it.appendChild(old); }
          var html = '<div class="g30lab"><span>رد الأدمن</span>'
            + (rec.at ? '<span class="g30dt">' + esc(arDate(rec.at)) + '</span>' : '') + '</div>'
            + '<div class="g30tx">' + esc(rec.reply) + '</div>';
          if (old.getAttribute('data-h') !== html) { old.setAttribute('data-h', html); old.innerHTML = html; }
        }

        var btn = it.querySelector('.g30btn');
        if (!isAdmin) { if (btn) btn.remove(); }
        else if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'g30btn';
          btn.textContent = has ? '✏️ تعديل الرد' : '↩️ رد';
          btn.onclick = function () { openEditor(it, id); };
          it.appendChild(btn);
        }

        if (editing !== id) {
          var ed = it.querySelector('.g30ed');
          if (ed) ed.remove();
        }
      });
    }

    function openEditor(it, id) {
      editing = id;
      var old = it.querySelector('.g30ed');
      if (old) old.remove();
      var rec = replies[id] || {};
      var box = document.createElement('div');
      box.className = 'g30ed';
      box.innerHTML = '<textarea class="g30ta" maxlength="' + MAX + '" placeholder="اكتب ردك هنا...">'
        + esc(rec.reply || '') + '</textarea>'
        + '<div class="g30row"><button type="button" class="g30sv">حفظ الرد</button>'
        + '<button type="button" class="g30cx">إلغاء</button></div>'
        + '<div class="g30ct"><span class="g30n">0</span>/' + MAX + '</div>';
      it.appendChild(box);
      var ta = box.querySelector('.g30ta');
      var cnt = box.querySelector('.g30n');
      function tick() { cnt.textContent = String(ta.value.length); }
      ta.addEventListener('input', tick); tick();
      try { ta.focus(); } catch (e) {}
      box.querySelector('.g30cx').onclick = function () { editing = ''; box.remove(); };
      box.querySelector('.g30sv').onclick = function () { save(id, ta.value, box); };
    }

    function save(id, text, box) {
      var c = client();
      if (!c) return;
      var t = String(text || '').trim();
      if (!t) { alert('اكتب الرد الأول.'); return; }
      if (t.length > MAX) { alert('الرد أطول من ' + MAX + ' حرف.'); return; }
      var btn = box.querySelector('.g30sv');
      btn.disabled = true; btn.textContent = 'بنحفظ...';
      var now = new Date().toISOString();
      Promise.resolve(c.from(TABLE).update({ reply: t, reply_at: now }).eq('id', id)).then(function (r) {
        btn.disabled = false; btn.textContent = 'حفظ الرد';
        if (r && r.error) { alert('مش قادر أحفظ الرد. جرّب تاني.'); return; }
        replies[id] = { reply: t, at: now };
        editing = '';
        box.remove();
        paint();
      }, function () {
        btn.disabled = false; btn.textContent = 'حفظ الرد';
        alert('مش قادر أحفظ الرد. جرّب تحديث الصفحة.');
      });
    }

    function admin() {
      var c = client();
      if (!c || !c.auth) return;
      Promise.resolve(c.auth.getSession()).then(function (s) {
        var em = s && s.data && s.data.session && s.data.session.user && s.data.session.user.email;
        var v = !!em && String(em).toLowerCase() === ADMIN_EMAIL;
        if (v !== isAdmin) { isAdmin = v; paint(); }
      }, function () {});
    }

    function start() {
      css();
      admin();
      loadReplies();
      try {
        new MutationObserver(function () { if ($('g27List')) schedulePaint(); })
          .observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
      setInterval(function () { if ($('g27List')) { admin(); } }, 4000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) { window.__g30err = String(e && e.message || e); }
})();
