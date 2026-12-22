/* gate53-code-copy.js — زرار «نسخ» جنب كل كود بيتولّد في «الاشتراك والرموز».
   ليه: بعد ما الأدمن يولّد رموز، كان لازم يحدد الكود بإيده عشان يبعته لطالب.
   إيه: أول ما الرموز تظهر في صندوق التوليد، بيتحط جنب كل كود زرار صغير «نسخ» بينسخ الكود لوحده
   (بنسخة من النص الظاهر، اللي هو نفس الكود اللي الطالب بيكتبه). الزرار بيرجع «✓ اتنسخ» ثانية ونص.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم. الرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  if (window.__gate53) return;
  window.__gate53 = 1;

  function $(id) { return document.getElementById(id); }

  function css() {
    if ($('g53css')) return;
    var s = document.createElement('style');
    s.id = 'g53css';
    s.textContent = [
      '#lockCard .g53row{display:flex;align-items:center;justify-content:center;gap:9px;margin:2px 0;direction:ltr}',
      '#lockCard .g53row b{margin:0!important}',
      '#lockCard .g53cp{display:inline-block;width:auto;margin:0;padding:4px 10px;border:0;',
      'border-radius:9px;background:rgba(251,191,36,.22);color:#fde68a;font-family:inherit;',
      'font-size:.72rem;font-weight:800;line-height:1.5;letter-spacing:0;flex:none;',
      'cursor:pointer;box-shadow:none}',
      '#lockCard .g53cp:active{transform:scale(.96)}',
      '#lockCard .g53cp.ok{background:rgba(16,185,129,.32);color:#a7f3d0}',
      '#lockCard .g53cp.bad{background:rgba(239,68,68,.3);color:#fecaca}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function flash(btn, cls, txt) {
    try {
      btn.className = 'g53cp ' + cls;
      btn.textContent = txt;
      clearTimeout(btn.__g53t);
      btn.__g53t = setTimeout(function () {
        btn.className = 'g53cp';
        btn.textContent = 'نسخ';
      }, 1500);
    } catch (e) {}
  }

  function legacyCopy(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(ta);
    try { ta.select(); ta.setSelectionRange(0, txt.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function copy(txt, btn) {
    var done = function (ok) { flash(btn, ok ? 'ok' : 'bad', ok ? '✓ اتنسخ' : 'مقدرتش'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(legacyCopy(txt)); });
        return;
      }
    } catch (e) {}
    done(legacyCopy(txt));
  }

  function tick() {
    try {
      css();
      var box = $('lockNewBox');
      if (!box) return;
      var list = box.querySelector('.lkNew');
      if (!list) return;
      var codes = list.querySelectorAll('b');
      for (var i = 0; i < codes.length; i++) {
        var b = codes[i];
        if (b.__g53) continue;
        b.__g53 = 1;
        var code = (b.textContent || '').trim();
        if (!code) continue;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'g53cp';
        btn.textContent = 'نسخ';
        btn.setAttribute('title', 'انسخ الكود');
        (function (txt, el) {
          el.onclick = function (ev) {
            try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
            copy(txt, el);
          };
        })(code, btn);
        /* كل كود في سطر لوحده: الكود وجنبه الزرار */
        var row = document.createElement('div');
        row.className = 'g53row';
        b.parentNode.insertBefore(row, b);
        row.appendChild(b);
        row.appendChild(btn);
      }
    } catch (e) {}
  }

  var tries = 0;
  var iv = setInterval(function () {
    tick();
    if (++tries > 200000) clearInterval(iv);
  }, 700);
})();
