/* honorboard-v2.js — نسخة تحسينات لوحة الشرف + شاشة الأسئلة
   الملف ده ملف جديد لوحده. مفيش أي تعديل في app1.js / app2.js / schedule.js.
   اللي بيعمله:
   1) يشيل كارت «ترتيب الأسئلة» من شاشة الأسئلة، والمواد تاخد المساحة كلها.
   2) يشيل سطر شرح النقاط اللي فوق لوحة الشرف.
   3) لوحة الشرف تعرض كل اللي جاوب سؤال واحد على الأقل (بدون سقف 50).
   4) الشاشة نفسها ثابتة، والقائمة بس هي اللي بتتحرك جوه كارت الترتيب.
   5) يغيّر اسم زرار «ملازم» في الشريط السفلي لـ «PDF» من غير لمس الملفات الأساسية.
   لإلغاء كل حاجة: امسح سطر <script src="honorboard-v2.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__honorV2) return;
  window.__honorV2 = 1;

  /* ---------- 1) تنسيقات ---------- */
  try {
    var css = [
      /* شاشة الأسئلة: كارت المواد ياخد المساحة اللي كان فيها ترتيب الأسئلة */
      '#quizSubjects > .card:first-child{flex:1 1 auto!important;min-height:0}',
      '#quizSubjects > .card:first-child #subjList{flex:1 1 auto!important;min-height:0;overflow-y:auto;overscroll-behavior:contain}',

      /* شاشة الشرف: الصفحة نفسها ثابتة، القائمة بس بتتحرك */
      'body:has(#honorScreen:not(.hidden)){height:100dvh!important;min-height:0!important;overflow:hidden!important}',
      'body:has(#honorScreen:not(.hidden)) > *{flex-shrink:0}',
      '#honorScreen:not(.hidden){flex:1 1 0!important;min-height:0;display:flex!important;flex-direction:column;padding-bottom:0!important}',
      '#honorScreen:not(.hidden) > .card{margin-bottom:8px!important;flex:none}',
      '#honorScreen:not(.hidden) > .card:last-child{flex:1 1 0;min-height:0;display:flex;flex-direction:column;overflow:hidden;margin-bottom:0!important}',
      '#honorList{flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'honor-v2-css';
    st.textContent = css;
    document.head.appendChild(st);
  } catch (e) {}

  /* ---------- 2) إزالة كارت «ترتيب الأسئلة» ---------- */
  function killQuizBoard() {
    try {
      var b = document.getElementById('quizBoard');
      if (!b) return;
      var card = b.closest ? b.closest('.card') : null;
      var target = card || b.parentNode;
      if (target && target.parentNode) target.parentNode.removeChild(target);
    } catch (e) {}
  }
  killQuizBoard();
  try {
    new MutationObserver(killQuizBoard).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  /* ---------- 3) إزالة سطر شرح النقاط من لوحة الشرف ---------- */
  function killExplain() {
    try {
      var s = document.getElementById('honorScreen');
      if (!s) return;
      var all = s.querySelectorAll('div');
      for (var i = 0; i < all.length; i++) {
        var d = all[i];
        var t = d.textContent || '';
        var isCard = (d.className || '').toString().indexOf('card') !== -1;
        if (!isCard && t.indexOf('كل إجابة صح') !== -1 && t.length < 220 && d.children.length <= 4) {
          d.style.display = 'none';
        }
      }
    } catch (e) {}
  }
  killExplain();
  try {
    new MutationObserver(killExplain).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  /* ---------- 4) لوحة الشرف بدون سقف ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  async function fullHonor() {
    var box = document.getElementById('honorList');
    if (!box) return;
    /* نفس مصدر اللوحة الأصلية بالحرف (view honor_board) — بس بدون سقف 50 */
    var r = await sb.from('honor_board')
      .select('nickname, ok, minutes, points')
      .gt('points', 0)
      .order('points', { ascending: false })
      .order('ok', { ascending: false });
    if (r.error || !r.data) return;
    var rows = r.data;
    box.innerHTML = '';
    if (!rows.length) {
      box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪';
      return;
    }
    var me = (typeof nick !== 'undefined' && nick) ? nick : '';
    var frag = document.createDocumentFragment();
    rows.forEach(function (x, i) {
      var d = document.createElement('div');
      d.className = 'row';
      var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
      var l = document.createElement('span');
      l.className = i < 3 ? 'gold' : '';
      l.textContent = medal + x.nickname + (x.nickname === me ? ' (أنت)' : '');
      var v = document.createElement('span');
      v.className = 'gold';
      v.textContent = x.points + ' نقطة';
      v.title = x.ok + ' إجابة صح · ' + x.minutes + ' دقيقة';
      d.appendChild(l);
      d.appendChild(v);
      frag.appendChild(d);
    });
    box.appendChild(frag);
  }

  var busy = false;
  try {
    loadHonor = function () {
      if (busy) return Promise.resolve();
      busy = true;
      return fullHonor()
        .catch(function () {})
        .then(function () { busy = false; });
    };
  } catch (e) {}


  /* ---------- 5) تغيير اسم «ملازم» في الشريط السفلي لـ «PDF» من غير لمس الملفات الأساسية ---------- */
  function renameFilesTab() {
    try {
      var nav = document.getElementById('bottomNav');
      if (!nav) return;
      var btns = nav.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var t = (b.textContent || '').replace(/\s+/g, '');
        if (t.indexOf('ملازم') !== -1) {
          var kids = b.querySelectorAll('*');
          var done = false;
          for (var k = 0; k < kids.length; k++) {
            if ((kids[k].textContent || '').indexOf('ملازم') !== -1 && kids[k].children.length === 0) {
              kids[k].textContent = kids[k].textContent.replace('ملازم', 'PDF');
              done = true;
            }
          }
          if (!done) b.textContent = b.textContent.replace('ملازم', 'PDF');
          if (!b.querySelector('svg')) {
            var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'ic');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('fill', 'none');
            svg.setAttribute('stroke', 'currentColor');
            svg.setAttribute('stroke-width', '1.9');
            svg.setAttribute('stroke-linecap', 'round');
            svg.setAttribute('stroke-linejoin', 'round');
            svg.setAttribute('aria-hidden', 'true');
            svg.style.width = '23px';
            svg.style.height = '23px';
            svg.style.margin = '0';
            var pth = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            pth.setAttribute('d', 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M9 8h6');
            svg.appendChild(pth);
            b.insertBefore(svg, b.firstChild);
          }
        }
      }
    } catch (e) {}
  }
  renameFilesTab();
  try {
    new MutationObserver(renameFilesTab).observe(document.body, { childList: true, subtree: true, characterData: true });
  } catch (e) {}

  /* تحديث هادي كل 45 ثانية وأنا واقف على شاشة الشرف بس */
  setInterval(function () {
    try {
      var s = document.getElementById('honorScreen');
      if (s && !s.classList.contains('hidden')) loadHonor();
    } catch (e) {}
  }, 45000);
})();
