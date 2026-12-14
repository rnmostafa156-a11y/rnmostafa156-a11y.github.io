/* gate50-acct-compact.js — كارت «أمّن حسابك» بقى صغير ومظبوط، مش بيكدّس فوق شيت الاشتراك.
   المشكلة: الكارت كان طويل (حشو كبير + خطوط كبيرة + نص توضيحي طويل)، فبيغطي السعر ورقم الواتساب.
   الحل: CSS بس — مسافات وخطوط وحقول أصغر، والنص التوضيحي بقى سطر واحد قصير،
   والكارت قعد تحت الشاشة عشان السعر ورقم الواتساب يفضلوا باينين فوقه.
   مفيش أي عنصر جديد بيتضاف للصفحة (ده اللي كان بيعمل لفة إعادة رسم ويعطّل التطبيق).
   ملف جديد مستقل. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate50) return;
    window.__gate50 = 1;

    function css() {
      if (document.getElementById('g50css')) return;
      var st = document.createElement('style');
      st.id = 'g50css';
      st.textContent = [
        /* الكارت يقعد فوق: السعر وزرار الواتساب يفضلوا باينين تحته */
        '#acctOv{align-items:flex-start!important;padding:10px!important}',
        '#acctOv .bx{padding:14px 14px 12px!important;border-radius:18px!important;max-height:88vh!important}',

        /* العنوان */
        '#acctOv h3{font-size:1.05rem!important;margin:0 0 2px!important;line-height:1.3!important}',
        /* النص الطويل بيتشال، وبداله سطر قصير من غير أي عنصر جديد */
        '#acctOv .bx>p{display:none!important}',
        '#acctOv h3:after{content:"يوزر وكلمة سر عشان بياناتك ترجعلك من أي موبايل";display:block;',
        'font-size:.72rem!important;font-weight:400;color:#c4b5fd;margin-top:3px;text-align:center}',

        /* العناوين والحقول */
        '#acctOv label{font-size:.74rem!important;margin:8px 2px 3px!important}',
        '#acctOv input{padding:9px 11px!important;font-size:.92rem!important;border-radius:11px!important;height:40px!important}',
        '#acctOv .pw input{padding-left:58px!important}',
        '#acctOv .pw button{padding:5px 9px!important;font-size:.74rem!important;border-radius:8px!important}',

        /* سطر التوضيح: سطر واحد صغير */
        '#acctOv .hint{font-size:.62rem!important;margin:3px 2px 0!important;line-height:1.2!important;',
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',

        /* رسالة الخطأ */
        '#acctOv .err{font-size:.8rem!important;min-height:14px!important;margin-top:4px!important}',

        /* الأزرار */
        '#acctOv .join.go{margin-top:8px!important;padding:11px!important;font-size:.95rem!important;border-radius:12px!important}',
        '#acctOv .ghost{margin-top:6px!important;padding:9px!important;font-size:.86rem!important;border-radius:12px!important}'
      ].join('');
      document.head.appendChild(st);
    }

    css();
    setInterval(css, 2000);   /* لو حد شال الستايل أو الصفحة ركّبت من جديد */
  } catch (e) {}
})();
