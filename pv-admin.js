/* pv-admin.js — تجميع كروت الأدمن في تابات + تعبئة تجريبية على نسخة التجربة فقط. */
(function () {
  'use strict';
  var D = document;
  var TRIAL = /admin-trial/.test(location.pathname) || /index-v2-admin/.test(location.pathname);

  function build() {
    var sc = D.getElementById('adminScreen');
    if (!sc || sc.getAttribute('data-pvadm')) return false;
    sc.setAttribute('data-pvadm', '1');
    var cards = [].slice.call(sc.children).filter(function (n) { return n.classList && n.classList.contains('card'); });
    var groups = [[0, 3, 4], [1], [2], [5]];
    var names = ['معسكر', 'إعلان', 'أسئلة', 'أعضاء'];
    var head = D.createElement('div'); head.id = 'pvAdmHead';
    head.innerHTML = '<b>لوحة الأدمن</b><span>كل اللي بتديره من مكان واحد</span>';
    var seg = D.createElement('div'); seg.id = 'pvAdmSeg';
    var cur = 0;
    function show(i) {
      cur = i;
      cards.forEach(function (c, j) { c.style.display = groups[i].indexOf(j) >= 0 ? '' : 'none'; });
      [].forEach.call(seg.children, function (b, k) { b.classList.toggle('on', k === i); });
      window.scrollTo(0, 0);
    }
    names.forEach(function (n, i) {
      var b = D.createElement('button'); b.type = 'button'; b.textContent = n;
      b.onclick = function () { show(i); };
      seg.appendChild(b);
    });
    sc.insertBefore(seg, sc.firstChild);
    sc.insertBefore(head, seg);
    show(0);
    return true;
  }

  function mock() {
    var camps = D.getElementById('adminCamps');
    if (camps && !camps.children.length) {
      camps.innerHTML =
        '<div class="pvRow"><div><b>معسكر الباطنة</b><small>متبقي 92 دقيقة · 18 مشترك</small></div><span class="pvPts">شغال</span></div>' +
        '<div class="pvRow"><div><b>معسكر التغذية</b><small>خلص ٤ ديسمبر · 26 مشترك</small></div><span>خلص</span></div>';
    }
    var parts = D.getElementById('adminParts');
    if (parts && !parts.children.length) {
      parts.innerHTML =
        '<li class="pvRow"><div class="pvAv">ح</div><div style="flex:1"><b>Habiba</b><small>دخلت ٤:١٠ م</small></div><span class="pvPts">380</span></li>' +
        '<li class="pvRow"><div class="pvAv">م</div><div style="flex:1"><b>Mostafa</b><small>دخل ٤:١٤ م</small></div><span class="pvPts">212</span></li>' +
        '<li class="pvRow"><div class="pvAv">س</div><div style="flex:1"><b>Sara</b><small>دخلت ٤:٢٢ م</small></div><span class="pvPts">140</span></li>';
    }
    var mem = D.getElementById('adminMembers');
    if (mem && !mem.children.length) {
      mem.innerHTML =
        '<div class="pvRow"><div><b>Habiba</b><small>habiba_1 · 380 نقطة</small></div><span>أدمن</span></div>' +
        '<div class="pvRow"><div><b>Mostafa</b><small>mostafa_9 · 212 نقطة</small></div><span>عضو</span></div>';
    }
  }

  function openTrial() {
    var sc = D.getElementById('adminScreen'); if (!sc) return;
    ['nameScreen', 'campScreen', 'quizScreen', 'honorScreen', 'filesScreen', 'emptyScreen', 'loginScreen'].forEach(function (id) {
      var e = D.getElementById(id); if (e) e.classList.add('hidden');
    });
    sc.classList.remove('hidden');
    D.body.classList.add('pv-trial');
    sc.style.setProperty('display','block','important');
    ['nameScreen','campScreen','quizScreen','honorScreen','filesScreen','emptyScreen','loginScreen','bottomNav','pvMe','pvFab','xBar','xBarL'].forEach(function (id) {
      var e = D.getElementById(id); if (e) e.style.setProperty('display','none','important');
    });
    window.scrollTo(0, 0);
    mock();
  }

  function start() {
    if (!build()) return;
    if (TRIAL) { setTimeout(function () { build(); openTrial(); }, 2000); setInterval(function () { build(); openTrial(); }, 900); }
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
  setTimeout(start, 1500);
})();
