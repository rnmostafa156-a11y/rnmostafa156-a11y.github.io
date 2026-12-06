/* timer-holo.js — شكل الهولوجرام لعداد المعسكر + نكات بتتبدل كل 3 ثواني
   ملف جديد لوحده. مفيش أي تعديل في app1.js / app2.js / schedule.js / index.html (غير سطر واحد).
   اللي بيعمله:
   1) يحوّل عداد المعسكر (#countdown) لصندوق هولوجرام (خطوط مسح + شريط ضوء).
   2) يحط تحته نكتة واحدة بس، بتفضل 3 ثواني وبعدها تتغيّر لواحدة تانية من بنك 120 نكتة.
   لإلغاء كل حاجة: امسح سطر <script src="timer-holo.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__timerHolo) return;
  window.__timerHolo = 1;

  /* ---------- بنك النكات ---------- */
  var PHRASES = [
    'كل دقيقة مذاكرة بتقربك من القمة',
    'اللي بيذاكر دلوقتي بيرتاح بكرة',
    'القمة مستنياك.. كمّل',
    'ركّز دلوقتي.. المستقبل بيتعمل هنا',
    'سهر الليلة.. راحة سنين',
    'هدفك قريب.. متسيبش التركيز',
    'تعبك النهارده فخرك بكرة',
    'مش فاضل كتير.. اصبر شوية',
    'انت أقرب مما انت فاكر',
    'اللي بيبدأ تعبان بيوصل مبسوط',
    'النص هو اللي بيفرق.. كمّل والباقي أقصر',
    'التعب ده استثمار',
    'اختم صح.. لو هتتعب اتعب لحد الآخر',
    'مذاكرة ساعة أحسن من ندم سنة',
    'انت مش لوحدك.. كلنا هنا بنذاكر',
    'المستشفى مستنية دكتور شاطر.. يلا',
    'المرضى بيعتمدوا عليك بعد سنين',
    'حلمك مش بعيد.. هو على بعد صفحة',
    'كل صفحة بتقراها بتشيل خوفك',
    'اللي بيستحمل بيوصل',
    'متقارنش نفسك بحد.. قارن نفسك بأمس',
    'قوم دلوقتي.. مش بكرة',
    'خد نفس عميق.. وارجع كمّل',
    'التعب بيمشي.. اللي بتتعلمه بيفضل',
    'المذاكرة الصغيرة كل يوم بتفرق',
    'سيب الموبايل دقيقتين واقرا',
    'انت بتستثمر في نفسك مش بتتعذب',
    'الشهادة مش بتيجي بالتمني',
    'حط هدفك قدامك وامشي ناحيته',
    'لسه في وقت تعمل حاجة تفتخر بيها',
    'متسيبش المكتب دلوقتي.. لسه بدري على الراحة',
    'احنا بنكسب بالصبر مش بالسرعة',
    'اللي فات مات.. اللي جاي في إيدك',
    'ذاكر كأنك بتحكي لحد بتحبه',
    'خلي كل صفحة خطوة',
    'الفهم أحسن من الحفظ.. افهم وارتاح',
    'لو تعبت.. ارتاح ٥ دقايق وارجع',
    'المذاكرة مع الصحاب أحلى',
    'متخافش من السؤال الصعب.. هاته',
    'الامتحان مش وحش.. انت جاهز',
    'يوم صعب مش نهاية.. كمّل',
    'انت بتتحسن ومش حاسس',
    'خد الأمور خطوة خطوة',
    'اللي بيذاكر بذكاء بيوصل أسرع',
    'حدد أول حاجة هتعملها حالًا',
    'اكتب اللي فهمته بكلامك.. هيثبت',
    'حل أسئلة كتير.. دي أسرع طريقة',
    'المراجعة الصغيرة بتفرق جدًا',
    'متذاكرش وانت تعبان جدًا.. نوم ساعة وارجع',
    'شرب مية.. واقف.. وارجع كمّل',
    'خليك فاكر ليه بتبدأ',
    'مفيش حد بيوصل لوحده',
    'اطلب مساعدة لو محتاج.. ده مش ضعف',
    'كل مرة ترجع للمذاكرة انت أقوى',
    'انت مش متأخر.. انت في الطريق',
    'خلي هدفك النهارده حاجة واحدة صغيرة',
    'خلص الحاجة الصغيرة وافتخر بيها',
    'الدكتور الشاطر بدأ من هنا',
    'مش كل يوم هيبقى سهل.. بس كمّل',
    'اللي بيحب اللي بيعمله بيبدع',
    'خلي الشغل النهارده أحسن من امبارح',
    'الصفحة اللي هتقراها دلوقتي ممكن تغير حاجة',
    'لو الملل دخل.. غيّر المادة وارجع',
    'ذاكر بصوت عالي.. هتفتكر أكتر',
    'اشرح لحد.. هتفهم أكتر',
    'لخص بكلامك.. ده اللي بيثبت',
    'متجمعش كل حاجة لآخر يوم',
    'خد وقتك في الفهم مش في الزنقة',
    'التوفيق من ربنا.. والسعي منك',
    'ادعي وابدأ.. الاتنين مع بعض',
    'الدنيا بتكافئ اللي بيكمل',
    'كل تعب ليه مقابل',
    'اللي زرعته هتحصده',
    'المجهود مش بيروح هدر',
    'افتخر إنك لسه بتحاول',
    'مفيش حاجة اسمها متأخر',
    'خلي كل ١٠ دقايق مذاكرة عادة',
    'الروتين بيكسب مش الحماس',
    'أهم حاجة تبدأ',
    'انت بتعمل حاجة كتير مش بيعملوها',
    'اللي بيتعب النهارده بيرتاح بكرة',
    'خليك مستمر.. ده اللي بيفرق',
    'افصل الموبايل وذاكر ٢٥ دقيقة',
    'بعد ٢٥ دقيقة استرح ٥',
    'التركيز بيتعب.. بس بيترجع',
    'الحفظ بالتكرار',
    'الفهم بالأسئلة',
    'الراحة جزء من المذاكرة',
    'نوم كويس = ذاكرة أحسن',
    'قلل السوشيال.. هتكسب وقت',
    'خطة بسيطة أحسن من خطة مثالية',
    'اكتب اللي هتعمله بكرة',
    'ابدأ بالأصعب وانت فايق',
    'سيب الأسهل لآخر اليوم',
    'خليك واثق.. انت اتعلمت حاجات كتير',
    'كل خطوة صغيرة بتتحسب',
    'متستسلمش في النص',
    'النص هو أصعب حتة.. وانت فيها',
    'خلاص فاضل حتة صغيرة',
    'كمّل عشان نفسك',
    'عشان اللي واقفين معاك',
    'عشان اللي بيدعيلك',
    'عشان البطاقة اللي هتفرح بيها',
    'انت قادر.. جرب تاني',
    'المرة اللي جاية هتبقى أحسن',
    'خلي تعبك يستاهل',
    'النجاح مش صدفة',
    'الالتزام بيغلب الموهبة',
    'اللي بيحاول بيوصل',
    'لسه في وقت تفرح',
    'بكرة هتشكر نفسك',
    'ساعة مذاكرة النهارده = ثقة بكرة',
    'الخوف بيقل لما تفهم',
    'اللي بتفهمه مش هيتنسي',
    'خلي هدفك النجاح مش الكمال',
    'كلنا بنغلط.. المهم نكمل',
    'افتكر ليه بدأت',
    'انت أحسن من امبارح',
    'كمّل.. القمة قريبة'
  ];

  /* ---------- تنسيقات ---------- */
  function addCss() {
    if (document.getElementById('holo-css')) return;
    var css = [
      '#holoWrap{position:relative;margin:8px auto 6px;padding:14px 10px 12px;border-radius:18px;overflow:hidden;',
      'background:linear-gradient(180deg,rgba(56,189,248,.14),rgba(124,58,237,.10));',
      'border:1px solid rgba(56,189,248,.45);box-shadow:0 0 30px rgba(56,189,248,.35),inset 0 0 40px rgba(56,189,248,.18)}',
      '#holoWrap #countdown{margin:0!important;background:transparent!important;border:0!important;',
      'color:#e0f2fe!important;text-shadow:0 0 6px #7dd3fc,0 0 18px #38bdf8,0 0 42px rgba(56,189,248,.85)}',
      '#holoScan{position:absolute;inset:0;pointer-events:none;',
      'background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 4px)}',
      '#holoSweep{position:absolute;left:0;right:0;height:38%;pointer-events:none;',
      'background:linear-gradient(180deg,transparent,rgba(125,211,252,.28),transparent);animation:holoSweep 3.2s linear infinite}',
      '@keyframes holoSweep{0%{top:-40%}100%{top:105%}}',
      '#holoPhrase{position:relative;margin-top:8px;min-height:1.7em;font-size:.92rem;font-weight:700;color:#e0f2fe;',
      'text-shadow:0 0 10px rgba(56,189,248,.9),0 0 26px rgba(56,189,248,.55);line-height:1.7;',
      'transition:opacity .35s ease,transform .35s ease;opacity:1;transform:translateY(0)}',
      '#holoPhrase.out{opacity:0;transform:translateY(4px)}',
      '#holoWrap{display:flex!important;flex-direction:column!important;align-items:center!important;height:auto!important;min-height:0!important;overflow:hidden!important}',
      '#holoWrap > *:not(#holoScan):not(#holoSweep):not(#holoPhrase){position:static!important;display:block!important;',
      'width:100%!important;max-width:100%!important;height:auto!important;background:none!important;border:0!important;',
      'box-shadow:none!important;padding:0!important;margin:0!important}',
      '#holoWrap #countdown{display:block!important;position:static!important;height:auto!important;line-height:1.15!important;',
      'margin:0!important;padding:0!important;text-align:center!important}',
      '#holoPhrase{display:block!important;position:static!important;width:100%!important;margin:12px 0 2px!important;clear:both!important}',
      '#holoWrap #xRing{position:static!important;display:block!important;width:100%!important;max-width:100%!important;height:auto!important;',
      'background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important}',
      '#holoWrap #xRing svg{display:none!important}',
      '#holoWrap #countdown{font-size:2.6rem!important;font-weight:800!important;letter-spacing:.04em!important}',
      '#motivation,#motTick{display:none!important}',
      '@media (prefers-reduced-motion:reduce){#holoSweep{animation:none;opacity:.25}}'
    ].join('');
    var st = document.createElement('style');
    st.id = 'holo-css';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- بناء الصندوق حوالين العداد ---------- */
  var phraseEl = null, idx = Math.floor(Math.random() * PHRASES.length), timer = null;

  function build() {
    var cd = document.getElementById('countdown');
    if (!cd || !cd.parentNode) return false;
    if (document.getElementById('holoWrap')) return true;
    addCss();
    var wrap = document.createElement('div');
    wrap.id = 'holoWrap';
    var scan = document.createElement('div'); scan.id = 'holoScan';
    var sweep = document.createElement('div'); sweep.id = 'holoSweep';
    phraseEl = document.createElement('div');
    phraseEl.id = 'holoPhrase';
    phraseEl.textContent = PHRASES[idx];
    phraseEl.style.opacity = '1';
    cd.parentNode.insertBefore(wrap, cd);
    wrap.appendChild(sweep);
    wrap.appendChild(scan);
    wrap.appendChild(cd);
    wrap.appendChild(phraseEl);
    startRotation();
    return true;
  }

  function swap() {
    if (!phraseEl) return;
    idx = (idx + 1) % PHRASES.length;
    phraseEl.textContent = PHRASES[idx];
    phraseEl.style.opacity = '1';
    phraseEl.style.transform = 'translateY(0)';
  }

  function startRotation() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      try {
        var s = document.getElementById('campScreen');
        if (s && s.classList.contains('hidden')) return;
        swap();
      } catch (e) {}
    }, 3000);
  }

  if (!build()) {
    var tries = 0;
    var wait = setInterval(function () {
      if (build() || ++tries > 40) clearInterval(wait);
    }, 250);
  }
  try {
    new MutationObserver(function () { build(); }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
})();
