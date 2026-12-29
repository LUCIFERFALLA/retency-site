/* Offer helpers: India or international pricing, limited-offer cut-off, form spend options.
   The head of each page sets html[data-currency] before paint (see the inline
   snippet there); this file wires the buttons and keeps everything in sync. */
(function () {
  'use strict';
  var KEY = 'retency_currency';

  function detect() {
    try { var saved = localStorage.getItem(KEY); if (saved === 'inr' || saved === 'usd') return saved; } catch (e) {}
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') ? 'inr' : 'usd';
  }

  function apply(cur, save) {
    document.documentElement.setAttribute('data-currency', cur);
    if (save) { try { localStorage.setItem(KEY, cur); } catch (e) {} }
    document.querySelectorAll('[data-set-cur]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-set-cur') === cur ? 'true' : 'false');
    });
    // ad spend options follow the currency
    document.querySelectorAll('select[data-spend]').forEach(function (sel) {
      var keep = sel.selectedIndex;
      var opts = cur === 'usd'
        ? ['Under $1,000', '$1,000 to $5,000', '$5,000 to $20,000', 'Above $20,000']
        : ['Under ₹1 lakh', '₹1 to 5 lakh', '₹5 to 20 lakh', 'Above ₹20 lakh'];
      sel.length = 1; // keep the placeholder
      opts.forEach(function (t) { var o = document.createElement('option'); o.textContent = t; o.value = t; sel.appendChild(o); });
      sel.selectedIndex = keep < sel.length ? keep : 0;
    });
    var hidden = document.querySelector('input[name="currency"]');
    if (hidden) hidden.value = cur.toUpperCase();
  }

  function limited() {
    document.querySelectorAll('[data-until]').forEach(function (el) {
      var end = Date.parse(el.getAttribute('data-until'));
      if (!isNaN(end) && Date.now() > end) el.hidden = true;
    });
  }

  // The timezone guess paints first; the IP country (Vercel edge) corrects it
  // unless the visitor picked a region themselves.
  function geo() {
    try { if (localStorage.getItem(KEY)) return; } catch (e) {}
    var cached = null;
    try { cached = sessionStorage.getItem('retency_country'); } catch (e) {}
    var use = function (c) { if (c) apply(c === 'IN' ? 'inr' : 'usd', false); };
    if (cached !== null) { use(cached); return; }
    if (!window.fetch) return;
    fetch('/api/region', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var c = d && typeof d.country === 'string' ? d.country.toUpperCase() : '';
      try { sessionStorage.setItem('retency_country', c); } catch (e) {}
      use(c);
    }).catch(function () {});
  }

  function init() {
    apply(document.documentElement.getAttribute('data-currency') || detect(), false);
    document.querySelectorAll('[data-set-cur]').forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-set-cur'), true); });
    });
    // one quiet link: India pricing or international pricing, never side by side
    document.querySelectorAll('[data-region-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var now = document.documentElement.getAttribute('data-currency') === 'usd' ? 'inr' : 'usd';
        apply(now, true);
      });
    });
    geo();
    limited();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
