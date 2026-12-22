/* يخلي لابلات شريط التحت نص عربي من غير إيموجي (التصميم الجديد) */
(function(){try{
  var map={navHome:'المعسكر',navQuiz:'الأسئلة',navHonor:'الشرف'};
  function fix(){Object.keys(map).forEach(function(id){var b=document.getElementById(id);
    if(b&&b.textContent!==map[id]) b.textContent=map[id];});}
  if(document.readyState!=='loading') fix(); else document.addEventListener('DOMContentLoaded',fix);
  setTimeout(fix,800); setTimeout(fix,2500);
}catch(e){}})();
