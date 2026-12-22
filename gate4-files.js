/* gate4-files.js — Gap 1: the lectures bucket is private, links are signed server-side.
   New file, no core edits. Undo: delete the <script src="gate4-files.js?v=1"> line.
   How it works:
     - The app still builds the old public link for each PDF. This script catches those links,
       asks the lecture-link function for a signed link (the function checks the device and the
       subscription first), and swaps the href in place. Opening and downloading look the same.
     - If a link is older than 10 minutes the click refreshes it first.
     - If the function refuses (no subscription), the link stays as it was: nothing opens. */
(function () {
  try {
    if (window.__gate4 || typeof sb === 'undefined' || !sb) return;
    window.__gate4 = 1;
    var MARK = '/object/public/lectures/';
    var FN = 'https://efqvrnbetfctayswjgvq.supabase.co/functions/v1/lecture-link';
    var ANON = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
    var TTL = 900, STALE = 600;
    var cache = {};          // path -> { url, at }
    var busy = false, again = false;

    function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
    function hash16(s) {
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        h1 = Math.imul((h1 ^ c) >>> 0, 0x01000193) >>> 0;
        h2 = Math.imul((h2 + c * (i + 7)) >>> 0, 0x85ebca6b) >>> 0;
      }
      function hex(x) { return ('00000000' + x.toString(16)).slice(-8); }
      return hex(h1) + hex(h2);
    }
    function devFp() {
      var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
        screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
        navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function splitHref(href) {
      var i = href.indexOf(MARK);
      if (i < 0) return null;
      var rest = href.slice(i + MARK.length);
      var q = rest.indexOf('?');
      var raw = q < 0 ? rest : rest.slice(0, q);
      var query = q < 0 ? '' : rest.slice(q + 1);
      var path;
      try { path = decodeURIComponent(raw); } catch (e) { path = raw; }
      return { path: path, query: query };
    }

    function ask(paths) {
      if (busy) { again = true; return Promise.resolve(); }
      busy = true; again = false;
      var body = { nick: LS('ttt_nick'), tok: LS('ttt_dev'), fp: devFp(), paths: paths, ttl: TTL };
      return fetch(FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
        body: JSON.stringify(body)
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.urls) {
          var now = Date.now();
          for (var p in d.urls) cache[p] = { url: d.urls[p], at: now };
        }
      }, function () {}).then(function () {
        busy = false;
        if (again) { again = false; return scan(); }
      });
    }

    function scan() {
      var anchors = document.querySelectorAll('a[href*="' + MARK + '"]');
      var need = [], now = Date.now();
      for (var i = 0; i < anchors.length; i++) {
        var a = anchors[i], info = splitHref(a.getAttribute('href') || '');
        if (!info) continue;
        var hit = cache[info.path];
        if (!hit || now - hit.at > STALE) { need.push(info.path); continue; }
        var want = hit.url + (info.query ? (hit.url.indexOf('?') < 0 ? '?' : '&') + info.query : '');
        if (a.getAttribute('href') !== want) a.setAttribute('href', want);
      }
      if (need.length) {
        var uniq = [];
        for (var j = 0; j < need.length; j++) if (uniq.indexOf(need[j]) < 0) uniq.push(need[j]);
        return ask(uniq).then(function () { rewriteOnly(); });
      }
      return Promise.resolve();
    }

    function rewriteOnly() {
      var anchors = document.querySelectorAll('a[href*="' + MARK + '"]');
      var now = Date.now();
      for (var i = 0; i < anchors.length; i++) {
        var a = anchors[i], info = splitHref(a.getAttribute('href') || '');
        if (!info) continue;
        var hit = cache[info.path];
        if (!hit || now - hit.at > STALE) continue;
        a.setAttribute('href', hit.url + (info.query ? (hit.url.indexOf('?') < 0 ? '?' : '&') + info.query : ''));
      }
    }

    /* a click on a link whose signed URL is old: refresh, then go */
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href*="' + MARK + '"]') : null;
      if (!a) return;
      var info = splitHref(a.getAttribute('href') || '');
      if (!info) return;
      var hit = cache[info.path];
      if (hit && Date.now() - hit.at <= STALE) return;      // fresh enough: let it go
      ev.preventDefault();
      var blank = a.getAttribute('target') === '_blank';
      var w = blank ? window.open('', '_blank') : null;
      ask([info.path]).then(function () {
        var h = cache[info.path];
        if (!h) { if (w) try { w.close(); } catch (e) {} return; }
        var url = h.url + (info.query ? (h.url.indexOf('?') < 0 ? '?' : '&') + info.query : '');
        if (w) { try { w.location.href = url; } catch (e) { window.open(url, '_blank'); } }
        else { window.location.href = url; }
      });
    }, true);

    try {
      var mo = new MutationObserver(function () { scan(); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    setInterval(function () { try { scan(); } catch (e) {} }, 1500);
    setTimeout(function () { try { scan(); } catch (e) {} }, 800);
  } catch (e) {}
})();
