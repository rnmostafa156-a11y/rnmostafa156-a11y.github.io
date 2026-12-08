/* يحمّل تصميم الطبقة الجديدة آخر حاجة، عشان يغلب ستايل القديم المحقون */
(function(){try{
  if(window.__tttNewTheme) return; window.__tttNewTheme=1;
  var l=document.createElement('link');
  l.rel='stylesheet'; l.href='theme-final.css?v=17';
  (document.head||document.documentElement).appendChild(l);
  var map={navHome:'المعسكر',navQuiz:'الأسئلة',navHonor:'الشرف'};
  function fix(){Object.keys(map).forEach(function(id){var b=document.getElementById(id);
    if(b&&b.textContent!==map[id]) b.textContent=map[id];});}
  fix(); setTimeout(fix,600); setTimeout(fix,2000); setTimeout(fix,4000);
  /* القائمة «المزيد» أزرارها SVG — نسيبها زي ما هي */
}catch(e){}})();
