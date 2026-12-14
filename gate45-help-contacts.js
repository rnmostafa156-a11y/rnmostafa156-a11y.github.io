/* gate45-help-contacts.js — محتوى تاب «المساعدة»: أرقام التفعيل + تحويل الكاش.
   إيه: بيحط كارت واحد جوه شاشة المساعدة (#helpScreen) فيه:
        - عنوان «للتفعيل الاشتراكات برجاء التواصل مع الأرقام الآتية»
        - واتساب 01507444627 (زرار بيفتح wa.me)
        - تليجرام @togethertothetop12 (زرار بيفتح t.me)
        - محفظة الكاش 01507444627 (زرار نسخ)
        - سطر طريقة التفعيل، وسطر تحذير إن مفيش رد على أرقام تانية، وسطر التوقيع.
   بيخفي كارت gate26 القديم (الأرقام القديمة) من غير ما يمسحه، فكل حاجة ترجع بمسح السطر.
   مفيش أي قراءة أو كتابة في Supabase، ولا أي تعديل على أي ملف قديم.
   الرجوع: امسح سطر <script src="gate45-help-contacts.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate45) return;
    window.__gate45 = 1;

    var TITLE  = 'للتفعيل الاشتراكات برجاء التواصل مع الأرقام الآتية';
    var WA_NUM = '01507444627';
    var WA_URL = 'https://wa.me/201507444627';
    var TG_USER = '@togethertothetop12';
    var TG_URL = 'https://t.me/togethertothetop12';
    var CASH   = '01507444627';
    var LINE1  = 'ابعت سكرين التحويل على واتس أو تليجرام، وتستلم كود التفعيل';
    var WARN   = 'لن يتم الرد على أي رسائل تُرسَل على أرقام أخرى. التواصل والتفعيل على الأرقام المذكورة أعلاه فقط.';
    var FOOT   = 'كل اللي بينزل على التطبيق صنع بواسطة مصطفى ياسر.';

    var CARD = 'g45Card';
    var HELP = 'helpScreen';

    function $(id) { return document.getElementById(id); }

    function css() {
      if ($('g45Style')) return;
      var s = document.createElement('style');
      s.id = 'g45Style';
      s.textContent = [
        /* كارت gate26 القديم بيتخبى (الأرقام القديمة) من غير ما يتمسح */
        '#' + HELP + '>.card:not(#' + CARD + '){display:none!important}',
        '#' + HELP + '{width:100%;max-width:480px;padding-bottom:96px}',
        '#' + CARD + '{margin-top:2px}',
        '#' + CARD + ' h3{margin:0 0 12px!important;font-size:1.05rem!important;line-height:1.8;text-align:center}',
        '#' + CARD + ' .g45row{display:flex;align-items:center;justify-content:space-between;gap:8px;',
        'flex-wrap:wrap;padding:12px 14px;margin-bottom:10px;border-radius:16px;background:rgba(255,255,255,.07);',
        'border:1px solid rgba(196,181,253,.22)}',
        '#' + CARD + ' .g45txt{flex:1 1 auto;min-width:0}',
        '#' + CARD + ' .g45lab{font-size:.78rem;color:#c4b5fd;margin-bottom:2px}',
        '#' + CARD + ' .g45val{font-weight:800;font-size:1.02rem;direction:ltr;text-align:left;',
        'unicode-bidi:plaintext;letter-spacing:.3px;overflow-wrap:anywhere;word-break:break-word}',
        '#' + CARD + ' .g45btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;',
        'flex:0 0 auto;width:auto!important;min-width:86px;padding:11px 12px;border:0;border-radius:14px;font-family:inherit;font-weight:800;',
        'font-size:.92rem;text-decoration:none;color:#fff;background:linear-gradient(135deg,#8b5cf6,#6d28d9);',
        'box-shadow:0 6px 18px rgba(109,40,217,.45);cursor:pointer;margin:0}',
        '#' + CARD + ' .g45btn.tg{background:linear-gradient(135deg,#38bdf8,#0284c7);box-shadow:0 6px 18px rgba(2,132,199,.45)}',
        '#' + CARD + ' .g45btn.cash{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b;box-shadow:0 6px 18px rgba(245,158,11,.4)}',
        '#' + CARD + ' .g45line{margin:0 0 10px;font-size:.95rem;line-height:1.9;color:#f5f3ff}',
        '#' + CARD + ' .g45warn{background:rgba(244,63,94,.14);border:1px solid rgba(244,63,94,.55);',
        'border-radius:14px;padding:11px 13px;margin:0 0 12px;font-size:.92rem;font-weight:800;',
        'line-height:1.9;color:#fecdd3}',
        '#' + CARD + ' .g45foot{margin:0;padding-top:10px;border-top:1px solid rgba(196,181,253,.22);',
        'font-size:.82rem;line-height:1.8;text-align:center;color:#c4b5fd}',
        'html.xl ' + '#' + CARD + ' .g45row{background:#fff!important;border-color:#ddd6fe!important}',
        'html.xl ' + '#' + CARD + ' .g45lab{color:#5b21b6!important}',
        'html.xl ' + '#' + CARD + ' .g45val{color:#1e1b4b!important}',
        'html.xl ' + '#' + CARD + ' .g45line{color:#1e1b4b!important}',
        'html.xl ' + '#' + CARD + ' .g45warn{background:#fff1f2!important;border-color:#fda4af!important;color:#9f1239!important}',
        'html.xl ' + '#' + CARD + ' .g45foot{color:#5b21b6!important;border-color:#ddd6fe!important}',
        '@media (max-width:400px){',
        '#' + CARD + ' .g45val{font-size:.9rem}',
        '#' + CARD + ' .g45btn{min-width:78px;padding:10px 10px;font-size:.86rem}',
        '#' + CARD + ' .g45row{padding:10px 12px;gap:6px}',
        '}'
      ].join('');
      document.head.appendChild(s);
    }

    function el(tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    }

    function row(label, value, btnText, btnCls, href) {
      var r = el('div', 'g45row');
      var left = el('div', 'g45txt');
      left.appendChild(el('div', 'g45lab', label));
      left.appendChild(el('div', 'g45val', value));
      r.appendChild(left);
      if (href) {
        var a = el('a', 'g45btn ' + (btnCls || ''), btnText);
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener';
        r.appendChild(a);
      } else {
        var b = el('button', 'g45btn ' + (btnCls || ''), btnText);
        b.type = 'button';
        r.appendChild(b);
        r.__copyBtn = b;
      }
      return r;
    }

    function copyText(txt, btn) {
      var done = function () {
        if (!btn) return;
        var old = btn.textContent;
        btn.textContent = 'اتنسخ ✅';
        setTimeout(function () { btn.textContent = old; }, 1800);
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, function () { fallback(); });
          return;
        }
      } catch (e) {}
      fallback();
      function fallback() {
        try {
          var t = document.createElement('textarea');
          t.value = txt;
          t.setAttribute('readonly', '');
          t.style.cssText = 'position:fixed;top:-1000px;opacity:0';
          document.body.appendChild(t);
          t.select();
          document.execCommand('copy');
          document.body.removeChild(t);
          done();
        } catch (e) {
          if (btn) { btn.textContent = txt; }
        }
      }
    }

    function build() {
      var hs = $(HELP);
      if (!hs) return false;
      if ($(CARD)) return true;

      var card = el('div', 'card');
      card.id = CARD;

      var h = el('h3', 'sec', TITLE);
      card.appendChild(h);

      var rWa = row('واتس', WA_NUM, 'واتساب', '', WA_URL);
      card.appendChild(rWa);

      var rTg = row('تليجرام', TG_USER, 'تليجرام', 'tg', TG_URL);
      card.appendChild(rTg);

      var rCash = row('محفظة الكاش', CASH, 'نسخ', 'cash', null);
      card.appendChild(rCash);
      if (rCash.__copyBtn) {
        rCash.__copyBtn.addEventListener('click', function () { copyText(CASH, rCash.__copyBtn); });
      }

      card.appendChild(el('p', 'g45line', LINE1));
      card.appendChild(el('div', 'g45warn', WARN));
      card.appendChild(el('p', 'g45foot', FOOT));

      hs.appendChild(card);
      return true;
    }

    function tick() {
      try { css(); build(); } catch (e) {}
    }

    tick();
    setInterval(tick, 1200);
  } catch (e) {}
})();
