/* Retency Academy sales page */
(function () {
  'use strict';

  /* ==========================================================
     MEDIA lives in /academy/academy.media.json (Cloudinary public
     ids). Every URL below is built from that file. Delivery URLs
     only: no upload widget, no API key on the page.
     ========================================================== */
  var MEDIA_URL = '/academy/academy.media.json';
  var SKOOL = 'https://www.skool.com/retency/plans';
  var DEADLINE = Date.parse('2027-01-15T23:59:00+05:30');
  var CONFIG_URL = '/academy/academy.config.json';
  var REVIEWS_URL = '/academy/data/reviews.json';

  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOVER = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var SMALL = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  var hasIO = 'IntersectionObserver' in window;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function safePlay(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }

  /* ---------- Cloudinary URL builders ---------- */
  var M = null;
  function base() { return 'https://res.cloudinary.com/' + encodeURIComponent(M.cloudName) + '/'; }
  function videoUrl(id, w) { return base() + 'video/upload/f_auto,q_auto,w_' + w + '/' + id; }
  function posterUrl(id, w, so) { return base() + 'video/upload/so_' + (so || 0) + ',f_jpg,q_auto,w_' + w + '/' + id + '.jpg'; }
  // still images (before, after, founder): a full URL, a site path, or a Cloudinary image public id
  function imageUrl(v, w) {
    if (/^(https?:)?\/\//.test(v) || v.charAt(0) === '/') return v;
    return base() + 'image/upload/f_auto,q_auto,w_' + w + '/' + v;
  }
  var LOOP_W = SMALL ? 480 : 720;   // grid loops and the moreAds row are lighter on phones

  /* posters load as their section nears the screen, so offscreen ones cost nothing.
     A swipe row is watched as a whole, so cards past the edge are ready before the swipe. */
  var posterIO = hasIO ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target;
      var list = t.tagName === 'VIDEO' ? [t] : $$('video[data-poster]', t);
      list.forEach(function (v) { if (!v.poster) v.poster = v.getAttribute('data-poster'); });
      posterIO.unobserve(t);
    });
  }, { rootMargin: '400px 0px' }) : null;
  function lazyPoster(v, url) {
    if (!posterIO) { v.poster = url; return; }
    v.setAttribute('data-poster', url);
    posterIO.observe(v.closest('.rail') || v);
  }

  /* ---------- buy buttons: keep UTMs and fbclid, fire InitiateCheckout ---------- */
  function setupJoin() {
    var href = SKOOL + window.location.search;
    $$('[data-join]').forEach(function (a) {
      a.href = href;
      a.removeAttribute('target');
      a.addEventListener('click', function (e) {
        var value = Number(a.getAttribute('data-value')) || 9;
        if (typeof window.fbq === 'function') {
          window.fbq('track', 'InitiateCheckout', { content_name: 'Retency Academy', currency: 'USD', value: value });
        }
        // let new-tab clicks behave normally
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        // short pause so the pixel request leaves before the page unloads
        setTimeout(function () { window.location.href = href; }, 250);
      });
    });
  }

  /* ---------- countdown to 15 Jan 2027 23:59 IST ---------- */
  function setupCountdown() {
    var inline = $$('[data-cd-inline]');
    var d = $('[data-cd-d]'), h = $('[data-cd-h]'), m = $('[data-cd-m]');
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function tick() {
      var left = Math.max(0, DEADLINE - Date.now());
      var mins = Math.floor(left / 60000);
      var dd = Math.floor(mins / 1440), hh = Math.floor((mins % 1440) / 60), mm = mins % 60;
      inline.forEach(function (el) { el.textContent = dd + 'd ' + pad(hh) + 'h ' + pad(mm) + 'm'; });
      if (d) { d.textContent = pad(dd); h.textContent = pad(hh); m.textContent = pad(mm); }
    }
    tick();
    setInterval(tick, 15000);
  }

  /* ---------- hero video with Tap for sound ---------- */
  function setupHero() {
    var v = $('[data-hero]');
    var btn = $('[data-sound-toggle]');
    if (!v || !M.hero) return;
    v.poster = posterUrl(M.hero, 720);
    v.muted = true;
    v.src = videoUrl(M.hero, 720);
    if (RM) { v.removeAttribute('autoplay'); } else { safePlay(v); }
    if (!btn) return;
    var label = $('span', btn);
    btn.addEventListener('click', function () {
      if (v.muted) {
        pauseSound(null);
        v.muted = false;
        v.currentTime = 0;
        safePlay(v);
        btn.setAttribute('aria-pressed', 'true');
        label.textContent = 'Sound on';
      } else {
        v.muted = true;
        btn.setAttribute('aria-pressed', 'false');
        label.textContent = 'Tap for sound';
      }
    });
  }
  function muteHero() {
    var hero = $('[data-hero]'), hb = $('[data-sound-toggle]');
    if (hero && !hero.muted) {
      hero.muted = true;
      if (hb) { hb.setAttribute('aria-pressed', 'false'); $('span', hb).textContent = 'Tap for sound'; }
    }
  }

  /* ---------- silent grid loops: load near view, play in view, hover on desktop ---------- */
  function setupLoops() {
    var grid = Array.isArray(M.grid) ? M.grid : [];
    var vids = [];
    $$('video[data-loop]').forEach(function (v) {
      var item = grid[Number(v.getAttribute('data-loop'))];
      var fig = v.closest('figure');
      if (!item || !item.id) { if (fig) fig.hidden = true; return; }
      v.muted = true;
      v.setAttribute('data-src', videoUrl(item.id, LOOP_W));
      lazyPoster(v, posterUrl(item.id, LOOP_W));
      if (RM) v.removeAttribute('autoplay');
      var cap = fig && $('figcaption', fig);
      if (cap && item.label) cap.textContent = item.label;
      vids.push(v);
    });

    function load(v) { if (!v.getAttribute('src')) { v.src = v.getAttribute('data-src'); } }

    if (!hasIO) { vids.forEach(function (v) { load(v); if (!RM) safePlay(v); }); return; }

    var loader = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { load(e.target); loader.unobserve(e.target); } });
    }, { rootMargin: '300px 0px' });

    var player = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !RM) { load(v); safePlay(v); }
        else if (!e.isIntersecting) { v.pause(); }
      });
    }, { threshold: 0.35 });

    vids.forEach(function (v) {
      loader.observe(v);
      player.observe(v);
      var frame = v.parentNode;
      if (HOVER) {
        frame.addEventListener('mouseenter', function () { load(v); safePlay(v); });
        if (RM) frame.addEventListener('mouseleave', function () { v.pause(); });
      } else {
        frame.addEventListener('click', function () { load(v); if (v.paused) safePlay(v); else v.pause(); });
      }
    });
  }

  /* ---------- videos with sound (sameTools, whoItsFor, moreAds): poster first, click to play ---------- */
  var soundFrames = [];
  function pauseSound(except) {
    soundFrames.forEach(function (f) {
      var v = $('video', f);
      if (f !== except && v && !v.paused) v.pause();
    });
  }
  function setupSound() {
    soundFrames = $$('[data-sound]');
    soundFrames.forEach(function (f) {
      var kind = f.getAttribute('data-sound');
      var id, w = 720;
      if (kind === 'more') {
        id = (M.moreAds || [])[Number(f.getAttribute('data-i'))];
        w = LOOP_W;
      } else {
        id = M[kind];
      }
      var holder = f.closest('figure') || f.parentNode;
      if (!id) { if (holder) holder.hidden = true; return; }
      var v = $('video', f), btn = $('.play', f);
      // the who-it's-for clip opens on a blank page; its poster is the full 'Don't join' frame at 5s
      lazyPoster(v, posterUrl(id, w, kind === 'whoItsFor' ? 5 : 0));
      btn.addEventListener('click', function () {
        pauseSound(f);
        muteHero();
        if (!v.getAttribute('src')) v.src = videoUrl(id, w);
        v.controls = true;
        v.muted = false;
        f.classList.add('is-playing');
        safePlay(v);
      });
    });
  }

  /* ---------- before / after images ---------- */
  function setupBeforeAfter() {
    var before = $('[data-ba-before]'), after = $('[data-ba-after]');
    if (!before || !after) return;
    var grid = Array.isArray(M.grid) ? M.grid : [];
    function gridStill(name) {
      for (var i = 0; i < grid.length; i++) if (grid[i].id && grid[i].id.indexOf(name) !== -1) return posterUrl(grid[i].id, 900, 2);
      return grid[0] ? posterUrl(grid[0].id, 900, 2) : '';
    }
    // TODO: before and after are null in academy.media.json, so the slider shows
    // stills (so_2) of the mafia and doctor loops. Set "before" and "after" to real images.
    if (!M.before || !M.after) { var ba = before.closest('.ba'); if (ba) ba.hidden = true; return; }
    before.src = imageUrl(M.before, 900);
    after.src = imageUrl(M.after, 900);
  }

  /* ---------- founder photo: hidden until founderPhoto is set ---------- */
  function setupFounder() {
    var img = $('[data-founder]');
    if (!img || !M.founderPhoto) return;
    var box = img.parentNode, wrap = box.parentNode;
    img.onload = function () { box.hidden = false; wrap.classList.remove('no-photo'); };
    img.src = imageUrl(M.founderPhoto, 800);
  }

  /* ---------- before / after drag slider (mouse, touch, keyboard) ---------- */
  function setupSlider() {
    var ba = $('[data-ba]');
    if (!ba) return;
    var knob = $('.ba-knob', ba);

    var pos = 50, dragging = false, startX = 0, startY = 0, decided = false;
    function set(p) {
      pos = Math.max(0, Math.min(100, p));
      ba.style.setProperty('--pos', pos + '%');
      knob.setAttribute('aria-valuenow', String(Math.round(pos)));
    }
    function fromEvent(e) {
      var r = ba.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }
    ba.addEventListener('pointerdown', function (e) {
      dragging = true; decided = e.pointerType === 'mouse';
      startX = e.clientX; startY = e.clientY;
      if (decided) { baTookOver = true; ba.setPointerCapture(e.pointerId); fromEvent(e); }
    });
    ba.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      if (!decided) {
        // on touch, only take over once the finger clearly moves sideways
        var dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) { dragging = false; return; }
        decided = true;
        baTookOver = true;
        try { ba.setPointerCapture(e.pointerId); } catch (err) {}
      }
      fromEvent(e);
    });
    function end() { dragging = false; }
    ba.addEventListener('pointerup', end);
    ba.addEventListener('pointercancel', end);
    knob.addEventListener('keydown', function (e) {
      if (!baTookOver) { baTookOver = true; pos = parseFloat(ba.style.getPropertyValue('--pos')) || pos; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { set(pos - 5); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { set(pos + 5); e.preventDefault(); }
      else if (e.key === 'Home') { set(0); e.preventDefault(); }
      else if (e.key === 'End') { set(100); e.preventDefault(); }
    });
  }

  /* ---------- pricing toggle ---------- */
  function setupPricing() {
    var btns = $$('[data-bill]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var yearly = b.getAttribute('data-bill') === 'y';
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        $$('[data-m]').forEach(function (el) { el.textContent = el.getAttribute(yearly ? 'data-y' : 'data-m'); });
        $$('[data-per]').forEach(function (el) { el.textContent = yearly ? '/year' : '/month'; });
        $$('[data-save]').forEach(function (el) { el.hidden = !yearly; });
      });
    });
  }

  /* ---------- config: founding seats and client row ---------- */
  function setupConfig() {
    if (!window.fetch) return;
    fetch(CONFIG_URL, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      if (!c) return;
      var total = Number(c.proSeatsTotal) || 50;
      var taken = Math.max(0, Math.min(total, Number(c.proSeatsTaken) || 0));
      var box = $('[data-seats]'), txt = $('[data-seats-txt]'), bar = $('[data-seats-bar]');
      // the bar only shows once 5 or more seats are taken; the "50 founding seats" tag stays either way
      if (box) box.hidden = taken < 5;
      if (txt) txt.textContent = taken + ' of ' + total + ' founding seats taken';
      if (bar) bar.style.width = (taken / total * 100) + '%';

      var row = $('[data-clients]');
      if (row && Array.isArray(c.clients) && c.clients.length) {
        row.textContent = '';
        c.clients.forEach(function (cl) {
          if (!cl || !cl.name) return;
          var box = document.createElement('div');
          box.className = 'client';
          if (cl.logo) {
            var img = document.createElement('img');
            img.src = cl.logo; img.alt = cl.name; img.loading = 'lazy'; img.decoding = 'async';
            if (cl.width && cl.height) { img.width = cl.width; img.height = cl.height; }
            box.appendChild(img);
          } else {
            var n = document.createElement('span');
            n.className = 'client-name'; n.textContent = cl.name;
            box.appendChild(n);
          }
          if (cl.note) { var s = document.createElement('small'); s.textContent = cl.note; box.appendChild(s); }
          row.appendChild(box);
        });
      }
    }).catch(function () {});
  }

  /* ---------- reviews: only entries with permission: true ----------
     Up to 7 reviews show as a grid. 8 or more become a wall of two rows that drift in
     opposite directions (pause on hover or focus). With reduced motion, rows scroll by hand. */
  function reviewCard(r) {
    var card = document.createElement('article');
    card.className = 'rv' + (r.video ? ' rv-video' : '');
    if (r.video) {
      var fr = document.createElement('div'); fr.className = 'frame';
      var v = document.createElement('video');
      v.src = r.video; v.controls = true; v.preload = 'none'; v.playsInline = true;
      if (r.photo) v.poster = r.photo;
      fr.appendChild(v); card.appendChild(fr);
    }
    var q = document.createElement('p'); q.className = 'rv-text'; q.textContent = '"' + r.text + '"';
    card.appendChild(q);
    var who = document.createElement('div'); who.className = 'rv-who';
    if (r.photo && !r.video) {
      var img = document.createElement('img'); img.src = r.photo; img.alt = ''; img.width = 44; img.height = 44; img.loading = 'lazy'; img.decoding = 'async';
      who.appendChild(img);
    } else {
      var ini = document.createElement('span'); ini.className = 'rv-ini'; ini.setAttribute('aria-hidden', 'true');
      ini.textContent = String(r.name).trim().charAt(0).toUpperCase();
      who.appendChild(ini);
    }
    var meta = document.createElement('div');
    var nm = document.createElement('p'); nm.className = 'rv-name'; nm.textContent = r.name;
    meta.appendChild(nm);
    var role = [r.role, r.company].filter(Boolean).join(', ');
    if (role) { var rl = document.createElement('p'); rl.className = 'rv-role'; rl.textContent = role; meta.appendChild(rl); }
    who.appendChild(meta);
    card.appendChild(who);
    return card;
  }
  function setupReviews() {
    var section = $('#reviews'), wall = $('[data-reviews]');
    if (!section || !wall || !window.fetch) return;
    fetch(REVIEWS_URL, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      var ok = (Array.isArray(list) ? list : []).filter(function (r) {
        return r && r.permission === true && r.name && r.text;
      });
      if (!ok.length) return;
      if (ok.length < 8) {
        wall.className = 'rv-grid';
        ok.forEach(function (r) { wall.appendChild(reviewCard(r)); });
      } else {
        wall.className = 'rv-wall';
        var half = Math.ceil(ok.length / 2);
        [ok.slice(0, half), ok.slice(half)].forEach(function (rows, k) {
          var row = document.createElement('div'); row.className = 'rv-row' + (k ? ' rv-row-b' : '');
          var inner = document.createElement('div'); inner.className = 'rv-in';
          rows.forEach(function (r) { inner.appendChild(reviewCard(r)); });
          // second copy makes the drift loop seamless; hidden from screen readers and tab order
          rows.forEach(function (r) {
            var c = reviewCard(r); c.setAttribute('aria-hidden', 'true');
            $$('video, a, button', c).forEach(function (x) { x.setAttribute('tabindex', '-1'); });
            c.classList.add('rv-dup'); inner.appendChild(c);
          });
          inner.style.animationDuration = Math.max(40, rows.length * 9) + 's';
          row.appendChild(inner); wall.appendChild(row);
        });
      }
      section.hidden = false;
    }).catch(function () {});
  }

  /* ---------- pop-ups: real reviews (permission: true) and true facts from academy.config.json ---------- */
  function setupToasts() {
    if (!window.fetch || !document.body) return;
    var get = function (u, fb) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : fb; }).catch(function () { return fb; }); };
    Promise.all([get(REVIEWS_URL, []), get(CONFIG_URL, {})]).then(function (res) {
      var reviews = (Array.isArray(res[0]) ? res[0] : []).filter(function (r) { return r && r.permission === true && r.name && r.text; });
      var facts = (res[1] && Array.isArray(res[1].popups) ? res[1].popups : []).filter(function (f) { return typeof f === 'string' && f.trim(); });
      var items = [];
      var days = Math.ceil((DEADLINE - Date.now()) / 86400000);
      if (days > 0) items.push({ fact: days === 1 ? 'Founding price ends tomorrow, 15 Jan.' : 'Founding price ends in ' + days + ' days. Founding members keep their price.' });
      // reviews and facts take turns so the same kind never shows twice in a row
      var r = reviews.slice().sort(function () { return Math.random() - 0.5; });
      var f = facts.slice();
      while (r.length || f.length) { if (r.length) items.push({ review: r.shift() }); if (f.length) items.push({ fact: f.shift() }); }
      if (!items.length) return;

      var box = document.createElement('aside');
      box.className = 'toast'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
      var body = document.createElement('div'); body.className = 'toast-body';
      var x = document.createElement('button'); x.className = 'toast-x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
      box.appendChild(body); box.appendChild(x); document.body.appendChild(box);

      var i = 0, shown = 0, MAX = 8, timer = null, stopped = false;
      function fill(it) {
        body.textContent = '';
        if (it.review) {
          var rv = it.review;
          var ini = document.createElement('span'); ini.className = 'toast-ini'; ini.setAttribute('aria-hidden', 'true');
          ini.textContent = String(rv.name).trim().charAt(0).toUpperCase();
          var t = document.createElement('div');
          var q = String(rv.text).trim(); if (q.length > 120) q = q.slice(0, 117).replace(/\s+\S*$/, '') + '...';
          var qp = document.createElement('p'); qp.className = 'toast-q'; qp.textContent = '"' + q + '"';
          var who = document.createElement('p'); who.className = 'toast-who';
          who.textContent = rv.name + (rv.role ? ', ' + rv.role : '') + (rv.company ? ', ' + rv.company : '');
          t.appendChild(qp); t.appendChild(who); body.appendChild(ini); body.appendChild(t);
        } else {
          var dot = document.createElement('span'); dot.className = 'toast-dot'; dot.setAttribute('aria-hidden', 'true');
          var fp = document.createElement('p'); fp.className = 'toast-fact'; fp.textContent = it.fact;
          body.appendChild(dot); body.appendChild(fp);
        }
      }
      function next() {
        if (stopped || shown >= MAX) return;
        if (document.hidden) { timer = setTimeout(next, 4000); return; }
        fill(items[i % items.length]); i++; shown++;
        box.classList.add('on');
        timer = setTimeout(function () {
          box.classList.remove('on');
          timer = setTimeout(next, 14000);
        }, 6500);
      }
      x.addEventListener('click', function () { stopped = true; clearTimeout(timer); box.classList.remove('on'); });
      timer = setTimeout(next, 9000);
    });
  }

  /* ---------- sticky header and mobile bar after the hero ---------- */
  function setupSticky() {
    var hero = $('#hero'), bar = $('#sticky'), mbar = $('#mbar');
    if (!hero || !hasIO) return;
    new IntersectionObserver(function (entries) {
      var past = !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0;
      [bar, mbar].forEach(function (el) {
        if (!el) return;
        el.classList.toggle('on', past);
        el.setAttribute('aria-hidden', String(!past));
        $$('a', el).forEach(function (a) { a.tabIndex = past ? 0 : -1; });
      });
    }, { threshold: 0 }).observe(hero);
  }

  /* ---------- FAQ: one open at a time ---------- */
  function setupFaq() {
    var items = $$('.faq details');
    items.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) items.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  }

  /* ---------- gentle fade-up. Content is visible by default; JS only hides
     what is still below the fold, so nothing stays hidden if JS fails. ---------- */
  function setupFade() {
    if (RM || !hasIO) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    var vh = window.innerHeight;
    $$('.fx').forEach(function (el) {
      if (el.getBoundingClientRect().top < vh) return;
      el.classList.add('fx-pre');
      io.observe(el);
    });
  }

  /* ---------- scroll-driven layer ----------
     One passive scroll listener, batched to one frame. Each track turns the
     scroll position into progress (0 to 1) for an element near the screen, so
     every effect plays forward and back with the reader. Off under reduced motion. */
  var baTookOver = false;
  function setupScroll() {
    if (RM || !hasIO || !window.requestAnimationFrame) return;
    document.documentElement.classList.add('sx');
    var vh = window.innerHeight, tracks = [], ticking = false;
    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    // 0 when el's top sits at `from` x viewport height, 1 when it reaches `to`
    function prog(r, from, to) { return clamp((vh * from - r.top) / (vh * (from - to))); }
    function track(el, fn) {
      if (!el) return;
      var t = { el: el, fn: fn, live: false };
      tracks.push(t);
      new IntersectionObserver(function (es) { t.live = es[0].isIntersecting; if (t.live) schedule(); }, { rootMargin: '200px 0px' }).observe(el);
    }
    function run() {
      ticking = false;
      for (var i = 0; i < tracks.length; i++) if (tracks[i].live) tracks[i].fn(tracks[i].el.getBoundingClientRect());
      var doc = document.documentElement, max = doc.scrollHeight - vh;
      if (sticky) sticky.style.setProperty('--sp', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : '0');
    }
    function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(run); } }
    var sticky = $('#sticky');

    // 1. hero: video tilts back and recedes as the hero leaves
    track($('#hero'), function (r) {
      $('#hero').style.setProperty('--hp', clamp(-r.top / (r.height * 0.9)).toFixed(4));
    });

    // 2. stats count up as they scroll in
    $$('[data-count]').forEach(function (b) {
      var target = Number(b.getAttribute('data-count'));
      if (!hasIO || RM) return;
      b.textContent = '0';
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        var t0 = performance.now();
        (function step(t) {
          var k = Math.min(1, (t - t0) / 700);
          b.textContent = String(Math.round(target * (1 - Math.pow(1 - k, 3))));
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      }, { threshold: 0.6 });
      io.observe(b);
    });

    // 3. signature move: the before/after wipes from random prompt to workflow, until the reader takes over
    var ba = $('[data-ba]');
    track(ba, function (r) {
      if (baTookOver) return;
      var p = prog(r, 0.85, 0.2);
      var pos = 92 - 84 * p;
      ba.style.setProperty('--pos', pos.toFixed(2) + '%');
      var knob = $('.ba-knob', ba);
      if (knob) knob.setAttribute('aria-valuenow', String(Math.round(pos)));
    });

    // 4. how it works: on desktop the step cards are pinned and slide sideways with the scroll
    var hs = $('[data-hs]');
    if (hs) {
      var hsTrack = $('.hs-track', hs), hsCards = $$('.step-card', hs), dist = 0, pinned = false;
      var measure = function () {
        pinned = window.innerWidth >= 1024;
        hs.classList.toggle('pin', pinned);
        if (!pinned) { hs.style.height = ''; hsTrack.style.removeProperty('--hx'); return; }
        dist = Math.max(0, hsTrack.scrollWidth - window.innerWidth);
        hs.style.height = (window.innerHeight + dist) + 'px';
      };
      measure();
      window.addEventListener('resize', measure);
      track(hs, function (r) {
        if (!pinned) return;
        var p = dist ? clamp(-r.top / dist) : 0;
        hsTrack.style.setProperty('--hx', (-p * dist).toFixed(1) + 'px');
        hs.style.setProperty('--hsp', p.toFixed(4));
        var mid = window.innerWidth / 2;
        hsCards.forEach(function (c) {
          var cr = c.getBoundingClientRect();
          var a = 1 - Math.min(1, Math.abs(cr.left + cr.width / 2 - mid) / (window.innerWidth * 0.6));
          c.style.setProperty('--a', a.toFixed(3));
        });
      });
    }

    // 4b. one face, four shots: the stack fans out as it scrolls in
    var fan = $('.same-fan');
    track(fan, function (r) { fan.style.setProperty('--fan', (0.08 + 0.92 * prog(r, 0.95, 0.5)).toFixed(3)); });

    // 4c. photo backgrounds and paper props drift against the page
    $$('.sec-bg img, .prop').forEach(function (el) {
      var isBg = el.tagName === 'IMG' && el.closest('.sec-bg');
      var host = isBg ? el.closest('section') : el;
      track(host, function (r) {
        var p = clamp((vh - r.top) / (vh + r.height)) - 0.5;
        el.style.setProperty(isBg ? '--by' : '--py', (p * (isBg ? -90 : -120)).toFixed(1) + 'px');
      });
    });

    // 5. what's inside: each module lights up as it crosses 72% of the screen
    var mods = $$('.mods li');
    track($('.mods'), function () {
      mods.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top < vh * 0.72); });
    });

    // 6. founder quote: word by word
    var q = $('[data-words]');
    if (q) {
      var words = q.textContent.trim().split(/\s+/);
      q.setAttribute('aria-label', q.textContent.trim());
      q.textContent = '';
      var spans = words.map(function (w, i) {
        var s = document.createElement('span');
        s.className = 'w'; s.setAttribute('aria-hidden', 'true'); s.textContent = w;
        q.appendChild(s);
        if (i < words.length - 1) q.appendChild(document.createTextNode(' '));
        return s;
      });
      track(q, function (r) {
        var n = Math.round(prog(r, 0.88, 0.38) * spans.length);
        for (var i = 0; i < spans.length; i++) spans[i].classList.toggle('on', i < n);
      });
    }

    // 7. ads grid on desktop: middle column drifts against the outer two
    var cards = $$('.work-grid .card');
    track($('.work-grid'), function (r) {
      if (window.innerWidth < 1024) return;
      var p = clamp((vh - r.top) / (vh + r.height)) - 0.5;
      cards.forEach(function (c, i) { c.style.setProperty('--dy', ((i % 3 === 1 ? -90 : 40) * p).toFixed(1) + 'px'); });
    });

    // 8. ticker band runs faster with the scroll, and backwards when scrolling up
    var tk = $('[data-ticker]');
    var tkAnim = tk && tk.getAnimations ? tk.getAnimations()[0] : null;
    var lastY = window.scrollY, tkTimer = 0;
    function tickerSpeed() {
      if (!tkAnim) return;
      var dy = window.scrollY - lastY; lastY = window.scrollY;
      var rate = 1 + Math.min(7, Math.abs(dy) / 10);
      tkAnim.playbackRate = dy < 0 ? -rate : rate;
      clearTimeout(tkTimer);
      tkTimer = setTimeout(function () { tkAnim.playbackRate = tkAnim.playbackRate < 0 ? -1 : 1; }, 140);
    }

    window.addEventListener('scroll', function () { schedule(); tickerSpeed(); }, { passive: true });
    window.addEventListener('resize', function () { vh = window.innerHeight; schedule(); });
    schedule();
  }

  /* ---------- hero poster wall: AI faces and our posters, drifting behind the headline ---------- */
  var WALL = ['face-a', 'poster1-she-doesnt-exist', 'face-d', 'face-h', 'poster4-dont-join', 'face-c',
    'face-i', 'face-l', 'poster2-its-your-plan', 'face-b', 'face-k', 'face-j',
    'poster5-founding-price', 'face-g', 'face-e', 'face-f', 'poster3-pipeline-public', 'face-a', 'face-h', 'face-d'];
  function setupWall() {
    var wall = $('[data-wall]'), hero = $('#hero');
    if (!wall || !hero) return;
    var cols = window.innerWidth >= 960 ? 6 : 4, per = 4;
    var inner = document.createElement('div');
    inner.className = 'wall-in';
    for (var c = 0; c < cols; c++) {
      var col = document.createElement('div');
      col.className = 'wcol';
      var imgs = [];
      for (var k = 0; k < per; k++) imgs.push(WALL[(c * per + k + c) % WALL.length]);
      // each column holds its tiles twice so the loop is seamless
      imgs.concat(imgs).forEach(function (name) {
        var im = document.createElement('img');
        im.src = '/academy/img/' + name + '-s.webp';
        im.alt = ''; im.width = 320; im.height = 400; im.decoding = 'async';
        col.appendChild(im);
      });
      if (!RM) col.style.animationDelay = (-c * 7) + 's';
      inner.appendChild(col);
    }
    wall.appendChild(inner);
    if (RM || !HOVER) return;
    // the wall and the red glow follow the pointer
    var raf = 0, mx = 0, my = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        inner.style.setProperty('--wx', (-mx * 40).toFixed(1) + 'px');
        inner.style.setProperty('--wy', (-my * 30).toFixed(1) + 'px');
        hero.style.setProperty('--gx', (50 + mx * 100).toFixed(1) + '%');
        hero.style.setProperty('--gy', (50 + my * 100).toFixed(1) + '%');
      });
    });
  }

  /* ---------- Real or AI? Swipe left for AI, right for real. Every face is AI. ---------- */
  function setupSpot() {
    var game = $('[data-spot]');
    if (!game) return;
    var cards = $$('.spot-card', game);
    var count = $('[data-spot-count]', game), end = $('[data-spot-end]', game), score = $('[data-spot-score]', game);
    var idx = 0, fooled = 0, busy = false;
    game.classList.add('on');
    // the top card's image loads now, the rest right behind it
    cards.forEach(function (c) { var im = $('img', c); if (im) im.loading = 'eager'; });

    function layout() {
      cards.forEach(function (c, i) {
        var k = i - idx;
        if (k < 0) return;
        c.classList.remove('revealed', 'drag');
        c.style.setProperty('--d', '0');
        c.style.zIndex = String(50 - k);
        c.style.opacity = k > 3 ? '0' : '1';
        c.style.transform = 'translate(' + ((k % 2 ? 1 : -1) * k * 10) + 'px,' + (k * 12) + 'px) scale(' + (1 - k * 0.05).toFixed(2) + ') rotate(' + ((k % 2 ? 1 : -1) * k * 3.5).toFixed(1) + 'deg)';
        c.setAttribute('aria-hidden', String(k !== 0));
      });
      count.textContent = idx < cards.length ? 'Face ' + (idx + 1) + ' of ' + cards.length : '';
    }
    function answer(real, dx) {
      if (busy || idx >= cards.length) return;
      busy = true;
      var c = cards[idx];
      if (real) fooled++;
      $('.spot-note', c).textContent = real ? 'Nope. Made with AI.' : 'Right. Made with AI.';
      c.classList.remove('drag');
      c.style.setProperty('--d', '0');
      c.style.transform = 'translateX(' + (dx || 0) + 'px) rotate(' + ((dx || 0) / 18).toFixed(1) + 'deg)';
      c.classList.add('revealed');
      setTimeout(function () {
        var dir = dx ? (dx > 0 ? 1 : -1) : (real ? 1 : -1);
        c.style.transform = 'translateX(' + (dir * 140) + '%) rotate(' + (dir * 22) + 'deg)';
        c.style.opacity = '0';
        c.style.pointerEvents = 'none';
        idx++;
        busy = false;
        layout();
        if (idx >= cards.length) finish();
      }, RM ? 450 : 1100);
    }
    function finish() {
      score.textContent = fooled === 0 ? 'Sharp eye. You called every one.' : (fooled === 1 ? '1 of 6 fooled you' : fooled + ' of 6 fooled you');
      end.hidden = false;
      game.classList.add('done');
      // all six come back, stamped, in a loose pile
      cards.forEach(function (c, i) {
        c.style.pointerEvents = 'none';
        c.style.zIndex = String(i);
        c.classList.add('revealed');
        $('.spot-note', c).textContent = '';
        c.style.opacity = '1';
        c.style.transform = 'translate(' + ((i % 3 - 1) * 56) + '%,' + ((Math.floor(i / 3) - 0.5) * 62) + '%) scale(.5) rotate(' + ((i - 2.5) * 3).toFixed(1) + 'deg)';
      });
      var b = $('.btn', end); if (b) b.focus({ preventScroll: true });
    }
    $$('[data-spot-a]', game).forEach(function (b) {
      b.addEventListener('click', function () { answer(b.getAttribute('data-spot-a') === 'real', 0); });
    });
    $('[data-spot-again]', game).addEventListener('click', function () {
      idx = 0; fooled = 0; end.hidden = true; game.classList.remove('done');
      cards.forEach(function (c) { c.style.opacity = '1'; c.style.pointerEvents = ''; $('.spot-note', c).textContent = ''; });
      layout();
    });
    game.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { answer(false, 0); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { answer(true, 0); e.preventDefault(); }
    });

    // drag the top card; past 90px it counts as an answer
    var deck = $('.spot-deck', game), drag = null;
    deck.addEventListener('pointerdown', function (e) {
      var c = cards[idx];
      if (!c || busy || !c.contains(e.target)) return;
      drag = { c: c, x: e.clientX, y: e.clientY, dx: 0, on: e.pointerType === 'mouse', id: e.pointerId };
      if (drag.on) { c.classList.add('drag'); try { deck.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    deck.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.on = true; drag.c.classList.add('drag');
        try { deck.setPointerCapture(e.pointerId); } catch (err) {}
      }
      drag.dx = dx;
      drag.c.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 18).toFixed(1) + 'deg)';
      drag.c.style.setProperty('--d', Math.max(-1, Math.min(1, dx / 110)).toFixed(2));
    });
    function release() {
      if (!drag) return;
      var d = drag; drag = null;
      d.c.classList.remove('drag');
      if (Math.abs(d.dx) > 90) answer(d.dx > 0, d.dx);
      else layout();
    }
    deck.addEventListener('pointerup', release);
    deck.addEventListener('pointercancel', release);
    layout();
  }

  /* ---------- desktop: cards tilt toward the pointer, buttons lean in ---------- */
  function setupTilt() {
    if (RM || !HOVER) return;
    $$('.step-card, .work-grid .frame, .more-grid .frame').forEach(function (el) {
      el.classList.add('tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add('tilting');
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 7).toFixed(2) + 'deg) rotateY(' + (x * 9).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', function () { el.classList.remove('tilting'); el.style.transform = ''; });
    });
    $$('.btn:not(.btn-sm)').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  function setupMedia() {
    if (!window.fetch) return;
    fetch(MEDIA_URL).then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
      if (!m || !m.cloudName) return;
      M = m;
      setupHero();
      setupLoops();
      setupSound();
      setupBeforeAfter();
      setupFounder();
    }).catch(function () {});
  }

  function init() {
    setupJoin();
    setupWall();
    setupSpot();
    setupCountdown();
    setupMedia();
    setupSlider();
    setupScroll();
    setupPricing();
    setupConfig();
    setupReviews();
    setupToasts();
    setupSticky();
    setupFaq();
    setupFade();
    setupTilt();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
