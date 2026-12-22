/* gate12-code-input.js — يخلي خانة رمز التفعيل تقبل الأرقام العربية (٠-٩) وتحوّلها إنجليزي قبل الفحص */
(function(){
  var AR = "٠١٢٣٤٥٦٧٨٩", FA = "۰۱۲۳۴۵۶۷۸۹";
  function fix(s){
    var out = "";
    for (var i = 0; i < s.length; i++){
      var c = s.charAt(i), a = AR.indexOf(c), f = FA.indexOf(c);
      if (a > -1) out += String(a);
      else if (f > -1) out += String(f);
      else out += c;
    }
    return out;
  }
  function handle(el){
    if (!el || el.id !== "lockCode") return;
    var v = el.value, n = fix(v);
    if (n !== v){
      var p = el.selectionStart;
      el.value = n;
      try { el.setSelectionRange(p, p); } catch(e){}
    }
  }
  document.addEventListener("input", function(e){ handle(e.target); }, true);
  document.addEventListener("change", function(e){ handle(e.target); }, true);
  document.addEventListener("paste", function(){ setTimeout(function(){ handle(document.activeElement); }, 0); }, true);
  window.__gate12fix = fix;
})();
