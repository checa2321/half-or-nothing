window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}

// Analytics consent: off until Accept in Europe (by browser time zone), on until Decline elsewhere.
// privacy.html describes this rule. Change both together.
(function(){
  var GA = 'G-1R6E61L78L', KEY = 'hon-consent', choice = null, zone = '';
  try { choice = localStorage.getItem(KEY); } catch (e) {}
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var europe = /^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))/.test(zone);
  var on = choice === 'granted' || (choice === null && !europe);
  window.honAnalyticsOn = on;
  window['ga-disable-' + GA] = !on;
  gtag('js', new Date());
  gtag('config', GA);
  // Searchable's tag comes later in <head>. Its data-consent="denied" mode still sends cookieless
  // beacons (tested), so take away its site id instead: it then starts nothing and logs one console line.
  // shortcut: accepting mid-page starts Searchable on the next page load, not this one.
  var sa = document.querySelector('script[data-domain]');
  if (sa && !on) sa.removeAttribute('data-domain');

  function dropCookies(){
    document.cookie.split(';').forEach(function(c){
      var n = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_clck|_clsk)/.test(n)) return;
      ['', '; domain=.' + location.hostname].forEach(function(d){ document.cookie = n + '=; max-age=0; path=/' + d; });
    });
  }
  function choose(value){
    var was = window.honAnalyticsOn, now = value === 'granted';
    try { localStorage.setItem(KEY, value); } catch (e) {}
    window.honAnalyticsOn = now;
    window['ga-disable-' + GA] = !now;
    if (window.sa) window.sa('consent', value);
    if (now && !was) { gtag('event', 'page_view'); if (window.honClarity) window.honClarity(); }
    if (!now) {
      if (window.clarity) window.clarity('consent', false);
      dropCookies();
      if (was) return location.reload(); // the only sure way to stop scripts already running
    }
    var box = document.getElementById('consent');
    if (box) box.remove();
    document.body.classList.remove('has-consent');
  }
  function banner(){
    if (document.getElementById('consent')) return;
    var box = document.createElement('div');
    box.id = 'consent';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookie choice');
    box.innerHTML = '<p>Analytics cookies (Google Analytics, Microsoft Clarity, Searchable) show us how the site is used. <a href="/privacy.html">Privacy</a></p>'
      + '<div><button type="button" data-consent="denied">Decline</button><button type="button" data-consent="granted">Accept</button></div>';
    document.body.appendChild(box);
    document.body.classList.add('has-consent');
  }
  // Phone-only bar: the page's own buy button on a deal page, otherwise a way back to the deals.
  function mobileCta(){
    var buy = document.querySelector('a.deal-cta'), a;
    if (buy) { a = buy.cloneNode(true); a.removeAttribute('id'); }
    else {
      a = document.createElement('a');
      a.href = document.getElementById('deals') ? '#deals' : '/';
      a.textContent = 'See today’s deals';
    }
    a.className = 'mcta';
    document.body.appendChild(a);
    function toggle(){ document.body.classList.toggle('has-mcta', window.scrollY > 500); }
    window.addEventListener('scroll', toggle, {passive: true});
    toggle();
  }
  var CSS = '#consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:600;max-width:640px;margin:0 auto;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:center;text-align:center;padding:14px 16px;background:#20211f;color:#fff;border-radius:12px;font-size:14px;line-height:1.4;box-shadow:0 6px 24px rgba(0,0,0,.3)}'
    + '#consent p{margin:0;flex:1 1 260px;color:#fff}#consent a{color:#fff;text-decoration:underline}#consent div{display:flex;gap:8px}'
    + '#consent button{font:inherit;font-weight:700;min-height:44px;min-width:96px;padding:0 16px;border-radius:8px;border:1px solid #fff;background:#fff;color:#20211f;cursor:pointer}'
    + '.mcta{display:none}'
    + '@media(max-width:680px){body.has-mcta:not(.has-consent){padding-bottom:76px}'
    + 'body.has-mcta:not(.has-consent) .mcta{display:flex;align-items:center;justify-content:center;position:fixed;left:12px;right:12px;bottom:12px;z-index:65;min-height:50px;margin:0;border-radius:12px;background:#b83310;color:#fff;font-weight:700;font-size:16px;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.25)}'
    + 'body.has-mcta .back-to-top,body.has-mcta #notice{bottom:76px}}';

  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target : null;
    if (!t) return;
    var pick = t.closest('[data-consent]');
    if (pick && pick.tagName === 'BUTTON') choose(pick.getAttribute('data-consent'));
    else if (t.closest('[data-consent-open]')) banner();
  });
  function start(){
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    mobileCta();
    if (choice === null) banner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
