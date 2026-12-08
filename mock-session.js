/* جلسة وهمية للتصوير بس: مفيش أي شبكة ولا كتابة — بيانات ثابتة في الصفحة */
(function(){try{
  var p=new URLSearchParams(location.search), s=p.get('screen');
  if(!s) return;
  function q(id){return document.getElementById(id);}
  var scr=['nameScreen','campScreen','emptyScreen','loginScreen','adminScreen','quizScreen','honorScreen','filesScreen','fbScreen'];
  function hideAll(){scr.forEach(function(i){var e=q(i); if(e) e.classList.add('hidden');});}
  function row(t,meta){var d=document.createElement('div'); d.className='mock-row';
    var a=document.createElement('span'); a.className='mock-t'; a.textContent=t;
    var b=document.createElement('span'); b.className='mock-m'; b.textContent=meta;
    d.appendChild(a); d.appendChild(b); return d;}
  function run(){
    try{
      if(s==='files'){ hideAll(); var fs=q('filesScreen'); if(!fs) return; fs.classList.remove('hidden');
        var list=q('filesList'); if(list){ list.innerHTML='';
          list.appendChild(row('باطنة — محاضرة ٣.pdf','PDF · 4.2 ميجا'));
          list.appendChild(row('جراحة — ملخص الفاينل.pdf','PDF · 1.8 ميجا'));
          list.appendChild(row('باثولوجي — أسئلة محلولة.pdf','PDF · 2.6 ميجا'));
          list.appendChild(row('فارما — شيت المراجعة.pdf','PDF · 900 كيلو'));
        }
      }
      else if(s==='play'){
        hideAll(); var qs=q('quizScreen'); if(qs) qs.classList.remove('hidden');
        var sub=q('quizSubjects'); if(sub) sub.classList.add('hidden');
        var les=q('quizLessons'); if(les) les.classList.add('hidden');
        var pl=q('quizPlay'); if(pl) pl.classList.remove('hidden');
        var t=q('quizSubjTitle'); if(t) t.textContent='باطنة — محاضرة ٣';
        var sc=q('quizScore'); if(sc) sc.textContent='سؤال ٤ من ١٠ · ٦ صح';
        var qq=q('quizQ'); if(qq) qq.textContent='Which of the following is the most appropriate next step in management?';
        var opts=q('quizOpts');
        if(opts){ opts.innerHTML='';
          ['Start IV antibiotics','Request CT abdomen','Observe for 24 hours','Discharge with analgesia'].forEach(function(txt,i){
            var b=document.createElement('button'); b.className='mock-opt'+(i===1?' on':'');
            b.textContent=txt; opts.appendChild(b); });
        }
      }
      else if(s==='admin'){ hideAll(); var ad=q('adminScreen'); if(ad) ad.classList.remove('hidden'); }
    }catch(e){}
  }
  setTimeout(run,1500); setTimeout(run,3200);
}catch(e){}})();
