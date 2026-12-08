/* حالة عرض للتجربة بس: بيفتح شاشة ويحط بيانات وهمية في الصفحة — مفيش أي كتابة في قاعدة البيانات */
(function(){try{
  var p=new URLSearchParams(location.search), s=p.get('screen')||'quiz';
  function q(id){return document.getElementById(id);}
  var screens=['nameScreen','campScreen','emptyScreen','loginScreen','adminScreen','quizScreen','honorScreen','filesScreen','fbScreen'];
  function hideAll(){screens.forEach(function(i){var e=q(i); if(e) e.classList.add('hidden');});}
  function show(id){var e=q(id); if(e) e.classList.remove('hidden');}
  function demo(){
    try{
      if(s==='quiz'){ hideAll(); show('quizScreen'); if(typeof renderSubjects==='function') renderSubjects(); }
      else if(s==='camp'){
        hideAll(); show('campScreen');
        var cn=q('campName'); if(cn) cn.textContent='معسكر آخر الطريق';
        var cd=q('countdown'); if(cd) cd.textContent='01:12:40';
        var cs=q('campState'); if(cs) cs.textContent='باقي ساعة و١٢ دقيقة';
        var pc=q('pcount'); if(pc) pc.textContent='6';
        var pl=q('plist');
        if(pl){ pl.innerHTML=''; ['أحمد','منة','يوسف','سلمى','كريم','نور'].forEach(function(n,i){
          var li=document.createElement('li'); var a=document.createElement('span'); a.textContent=n;
          var b=document.createElement('span'); b.className='in'; b.textContent=(i<3?'داخل':'');
          li.appendChild(a); li.appendChild(b); pl.appendChild(li);});}
      }
      else if(s==='honor'){ hideAll(); show('honorScreen'); if(typeof loadHonor==='function') loadHonor(); }
      else if(s==='files'){ hideAll(); show('filesScreen'); }
      else if(s==='admin'){ hideAll(); show('adminScreen'); }
      else if(s==='chat'){ hideAll(); show('campScreen'); var c=q('chatBox')||q('chatList'); }
    }catch(e){}
  }
  setTimeout(demo,1500); setTimeout(demo,3000);
}catch(e){}})();
