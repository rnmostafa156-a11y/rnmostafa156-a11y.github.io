/* lock-mock.js — بيانات وهمية للتجربة بس (ملف منفصل، مش بيتحمّل في التطبيق الحقيقي)
   بيتحمّل قبل lock-gate.js و lock-admin.js على صفحة التجربة عشان نجرب الشكل والسلوك
   من غير أي قراءة أو كتابة على داتابيز الإنتاج.
   الوضع بيتحدد من اللينك: ?lockmock=locked | device | expired | ok | admin */
(function(){
try{
  var q = (location.search.match(/lockmock=([a-z]+)/) || [])[1] || 'locked';
  var DAY = 86400000;
  var now = Date.now();
  var cfg = {
    mode: 'all', price_egp: 30, days: 15, max_devices: 2,
    gated: ['#navQuiz', '#navHonor', '#navFiles', '#navFb', '#subjList > *', '#lessList > *', '#quizBoard > *', '#quizSubjects > *', '#xFQ', '#xFT'],
    wa: '201144462949', tg: 'mostafa152006', pay_note: 'الدفع كاش'
  };
  var codes = [
    { code: 'AB12-CD34-EF', status: 'unused', nick: null, days: 15, max: 2, devices: 0 },
    { code: 'GH56-JK78-MN', status: 'active', nick: 'منة', days: 15, max: 2, devices: 2, days_left: 6, expires_at: new Date(now + 6 * DAY).toISOString() },
    { code: 'PQ90-RS12-TU', status: 'expired', nick: 'يوسف', days: 15, max: 2, devices: 1, days_left: 0, expires_at: new Date(now - 3 * DAY).toISOString() },
    { code: 'VW34-XY56-ZA', status: 'revoked', nick: 'كريم', days: 15, max: 2, devices: 1, days_left: 0 }
  ];
  function statusFor(n, a){
    if(q === 'ok') return { locked: false, mode: 'all', days_left: 2, devices: 1, max: 2, expires_at: new Date(now + 2 * DAY).toISOString() };
    if(q === 'device') return { locked: true, reason: 'device', mode: 'all', days_left: 6, devices: 2, max: 2, expires_at: new Date(now + 6 * DAY).toISOString() };
    if(q === 'expired') return { locked: true, reason: 'expired', mode: 'all', expires_at: new Date(now - 3 * DAY).toISOString() };
    return { locked: true, reason: 'none', mode: 'all', price: 30 };
  }
  function activate(a){
    var c = String((a && a.p_code) || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if(c === 'USEDUSEDUS') return { r: 'used' };
    if(c === 'EXPIREDEXP') return { r: 'expired' };
    if(c === 'FULLFULLFU') return { r: 'devices', max: 2 };
    if(c === 'ZZZZZZZZZZ') return { r: 'bad' };
    if(c === 'AB12CD34EF' || c === 'GH56JK78MN' || c.length === 10) return { r: 'ok', days_left: 15, expires_at: new Date(now + 15 * DAY).toISOString() };
    return { r: 'bad' };
  }
  window.__LOCK_MOCK = {
    mode: q,
    rpc: function(n, a){
      if(n === 'lock_config') return { data: cfg, error: null };
      if(n === 'lock_status') return { data: statusFor(a && a.p_nick, a), error: null };
      if(n === 'lock_activate') return { data: activate(a), error: null };
      if(n === 'lock_admin_list') return { data: codes, error: null };
      if(n === 'lock_admin_new'){
        var cnt = (a && a.p_count) || 5, out = [];
        for(var i = 0; i < cnt; i++) out.push('NEW' + (i + 1) + '-CODE-' + String(Math.random()).slice(2, 4).toUpperCase());
        return { data: { codes: out, days: (a && a.p_days) || 15 }, error: null };
      }
      if(n === 'lock_admin_reset_devices') return { data: { r: 'ok', deleted: 2 }, error: null };
      if(n === 'lock_admin_revoke') return { data: { r: 'ok' }, error: null };
      if(n === 'lock_admin_set_config'){ cfg = Object.assign({}, cfg, { mode: (a && a.p_mode) || cfg.mode }); return { data: cfg, error: null }; }
      return { data: null, error: { message: 'mock: unknown ' + n } };
    }
  };
}catch(e){}
})();
