/* Mohamed Ewis portfolio: small, dependency-free enhancements. The page works without this file. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  /* layout recalculation on resize. On touch phones and tablets the address bar hides and reappears while scrolling,
     which changes only the height; that must not resize or move anything mid-scroll, so there only a change of width
     (e.g. turning the phone) counts. Desktop windows still react to any resize. */
  var touchUI = window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(pointer: fine)').matches;
  var lastRW = window.innerWidth;
  var onResize = function (fn) {
    window.addEventListener('resize', function () {
      if (touchUI && window.innerWidth === lastRW) return;
      fn();
    }, { passive: true });
  };
  window.addEventListener('resize', function () { setTimeout(function () { lastRW = window.innerWidth; }, 0); }, { passive: true });

  /* smooth scrolling (Lenis): each wheel step moves the page a little less than the browser's default and the page
     glides to a stop, so scrolling never feels rushed. Touch screens keep their own native scrolling. */
  var lenis = null, viewLenis = null;   /* viewLenis: the same smooth scrolling inside a project opened over the home page */
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.07, wheelMultiplier: 0.7, smoothWheel: true });
    var lenisFrame = function (t) { lenis.raf(t); if (viewLenis) viewLenis.raf(t); requestAnimationFrame(lenisFrame); };
    requestAnimationFrame(lenisFrame);
  }
  /* current scroll position; with Lenis it comes from Lenis itself, which avoids asking the page (asking can force a layout) */
  var scrollPos = function () { return lenis && !lenis.isStopped ? lenis.scroll : window.scrollY; };
  var holdScroll = function (v) { if (lenis) { if (v) lenis.stop(); else lenis.start(); } };

  /* theme toggle (light first) */
  var tog = $('#tog');
  function isDark() { return root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches; }
  function label() { if ($('#togl')) $('#togl').textContent = isDark() ? 'Light' : 'Dark'; }
  label();
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#tog, [data-tog]')) return;
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('ewis-theme', root.dataset.theme); } catch (e2) {}
    label();
  });

  /* live local clock */
  function tick() {
    $$('.clock').forEach(function (el) {
      var off = parseFloat(el.dataset.offset || '0');
      var t = new Date(Date.now() + off * 3600e3);
      el.textContent = String(t.getUTCHours()).padStart(2, '0') + ':' + String(t.getUTCMinutes()).padStart(2, '0');
    });
  }
  tick(); setInterval(tick, 15000);

  /* split headlines into words so they stamp in */
  $$('.words').forEach(function (el) {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w, i) { return '<span style="--i:' + i + '">' + w + '</span>'; }).join(' ');
  });

  /* featured covers carousel */
  var covers = $('#covers');
  if (covers) {
    var slides = $$('.slide', covers), dots = $$('.dots button', covers), ci = 0, timer;
    var show = function (i) {
      slides[ci].classList.remove('on'); dots[ci].removeAttribute('aria-current');
      ci = i; void slides[ci].offsetWidth;
      slides[ci].classList.add('on'); dots[ci].setAttribute('aria-current', 'true');
    };
    var restart = function () { clearInterval(timer); if (!reduce && slides.length > 1) timer = setInterval(function () { show((ci + 1) % slides.length); }, 4600); };
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); restart(); }); });
    covers.addEventListener('mouseenter', function () { clearInterval(timer); });
    covers.addEventListener('mouseleave', restart);
    covers.addEventListener('focusin', function () { clearInterval(timer); });
    restart();
  }

  /* index filters */
  var filters = $('#filters'), rows = $('#rows');
  if (filters && rows) filters.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    $$('button', filters).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var cat = b.dataset.cat;
    $$('.row', rows).forEach(function (r) { r.classList.toggle('out', cat !== 'all' && r.dataset.cat !== cat); });
  });

  /* Works (in place of Selected work): the project under the pointer (or keyboard focus) shows its type, title and line
     beside the title; the space is empty otherwise */
  var wki = $('#wki'), tiles = $('#tiles');
  if (wki && tiles) {
    var wkCur = null;
    var wkShow = function (t) {
      if (t === wkCur) return;
      wkCur = t;
      ['.tl-u', '.tl-t'].forEach(function (k) { $(k, wki).textContent = $(k, t).textContent; });
      /* the description as a short list: one line per phrase, like the reference's lists */
      var box = $('.tl-s', wki); box.textContent = '';
      var parts = [];
      $('.tl-s', t).textContent.split(/[,.;:]\s+|\.$/).forEach(function (x) {
        x = x.trim(); if (!x) return;
        /* a phrase of one or two words stays on the line before it ("…the Alcatel 1V, bold") */
        if (parts.length && x.split(/\s+/).length < 3) parts[parts.length - 1] += ', ' + x; else parts.push(x);
      });
      parts.forEach(function (x) { var e = document.createElement('span'); e.textContent = x.charAt(0).toUpperCase() + x.slice(1); box.appendChild(e); });
      /* the lines come in one after another (labels, type, title, then the description) */
      $$('.wk-lab, .tl-u, .tl-t, .tl-s > span', wki).forEach(function (e, i) { e.style.setProperty('--i', i); });
      wki.classList.remove('play'); void wki.offsetWidth; wki.classList.add('play', 'on');
    };
    var wkHide = function () { wkCur = null; wki.classList.remove('on'); };
    tiles.addEventListener('mouseover', function (e) { var t = e.target.closest('.tile'); if (t) wkShow(t); });
    tiles.addEventListener('mouseleave', wkHide);
    /* keyboard focus only: a picture that keeps focus after a click must not leave the text showing */
    tiles.addEventListener('focusin', function (e) { var t = e.target.closest('.tile'); if (t && t.matches(':focus-visible')) wkShow(t); });
    tiles.addEventListener('focusout', function (e) { if (!tiles.contains(e.relatedTarget)) wkHide(); });
  }

  /* landing "viewfinder": a film timecode rolls for a moment, then the name slides up and the portrait pulls focus */
  var land = $('.landing');
  if (land) {
    var tc = $('.tc b', land), f = 0;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    if (reduce || !tc) land.classList.add('go');
    else {
      /* the name only slides up once its font has arrived (at most ~1.6 s), so phones don't redo the layout mid-animation;
         the timecode simply keeps rolling while it waits */
      var fontsIn = !(document.fonts && document.fonts.ready);
      if (!fontsIn) document.fonts.ready.then(function () { fontsIn = true; });
      var roll = setInterval(function () {
        f += 2; tc.textContent = '00:00:' + pad(Math.floor(f / 24)) + ':' + pad(f % 24);
        if (f >= 48 && (fontsIn || f >= 114)) {
          clearInterval(roll); land.classList.add('anim');
          requestAnimationFrame(function () { land.classList.add('go'); });
          setTimeout(function () { land.classList.remove('anim'); }, 2200);
        }
      }, 28);
    }
  }

  /* top bar: slides away while scrolling down, comes back as soon as you scroll up */
  var nv = $('.nv');
  if (nv) {
    var lastY = window.scrollY, ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, d = y - lastY;
        if (y < 80 || d < -4) nv.classList.remove('away');
        else if (d > 4 && !nv.contains(document.activeElement)) nv.classList.add('away');
        lastY = y; ticking = false;
      });
    }, { passive: true });
  }

  /* top-bar height, used by the pinned landing */
  var topBar = $('.bar');
  var setBarH = function () { root.style.setProperty('--barh', (topBar ? topBar.offsetHeight : 60) + 'px'); };
  /* the labels change width when their font arrives, so the bar can go from three lines to two: measure it again, then lay the landing out again */
  var barWas = 0;
  if (topBar && window.ResizeObserver) new ResizeObserver(function () { var h = topBar.offsetHeight; if (h === barWas) return; barWas = h; setBarH(); if (landRedo) landRedo(); }).observe(topBar);
  var landRedo = null;
  setBarH(); window.addEventListener('resize', setBarH, { passive: true });
  /* landing on scroll (client feedback round 2): the stage stays pinned while the full-width name shrinks into the
     top-left corner, the portrait grows on the right, the disciplines fade out and a short line fades in */
  var landing = $('.landing'), stage = landing && $('.stage', landing);
  if (landing && stage && !reduce) {
    landing.classList.add('pinned');
    var lName = $('h1', landing), lPic = $('.vf', landing), lRole = $('.role', landing), lBio = $('.bio', landing), lLow = $('.low', landing), lHello = $('h1 .l1', landing), lGrid = $('.gl', landing);
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var clamp01 = function (x) { return Math.max(0, Math.min(1, x)); };
    var easeIO = function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    var L = null, landBusy = false, LBEAR = 0.078;   /* the blank space before the H and M, so the letters themselves start on the first grid line */
    var measure = function () {
      var W = stage.clientWidth, H = stage.clientHeight, g = parseFloat(getComputedStyle(landing).paddingLeft) || 0, phone = W < 760 || H > W * 1.15;
      if (!g) { landing.classList.remove('pinned'); g = parseFloat(getComputedStyle(landing).paddingLeft) || 16; landing.classList.add('pinned'); }
      landing.style.setProperty('--gx', g + 'px');
      lName.style.transform = 'none';
      var nw = lName.offsetWidth, nh = lName.offsetHeight, lowH = lLow ? lLow.offsetHeight : 0, helloH = lHello ? lHello.offsetHeight : 0;
      /* the opening is laid out on four columns on desktop (the name spans two, the photo sits in the last), two on phones */
      var cols = phone ? 2 : 4, cw = (W - 2 * g) / cols, roleH = lRole ? lRole.offsetHeight + 8 : 0;
      var big = Math.min((phone ? W - 2 * g : 2 * cw) / nw, (H * (phone ? 0.34 : 0.46)) / nh), small = Math.min((phone ? Math.min(220, W * 0.58) : Math.min(420, W * 0.27)) / nw, (H * (phone ? 0.24 : 0.36)) / nh);
      /* the name is set 2pt (about 2.7px) bigger than the fit above, on both screens (client) */
      var nfs = parseFloat(getComputedStyle(lName).fontSize) || 100;
      big *= (nfs * big + 2.67) / (nfs * big); small *= (nfs * small + 2.67) / (nfs * small);
      if (!phone) big *= 1.1;   /* the opening name a little bigger again on wider screens (phones already fill the width) */
      var bigH = nh * big, smallH = nh * small, top1 = phone ? 18 : 26;
      /* as in his slide 33: the name near the top, the tagline just under it, the portrait in the last column level with the
         name's last line (on phones under the tagline, on the right) */
      var top0 = phone ? Math.max(24, H * 0.07) : Math.max(30, H * 0.12);
      var lowTop = top0 + bigH + (phone ? 26 : Math.max(36, H * 0.07));
      var ay = phone ? lowTop + lowH + 28 : top0 + bigH * 0.62;
      /* the photo starts exactly on a grid line (.gl: 27.9 / 55.9 / 84%): the last one, or the third on phones; it moves up
         a little when the screen is too low for it */
      var ext = phone ? 0 : g * 0.6;   /* on desktop it also covers the end of the line across, which runs .6 of the margin further (client) */
      var aw = (W - 2 * g - 1) * (phone ? 0.441 : 0.16) + 1 + ext;
      ay = Math.max(phone ? lowTop + lowH + 10 : top0, Math.min(ay, H - 16 - roleH - aw * 1.25));
      aw = Math.max(Math.min(aw, (H - 16 - roleH - ay) / 1.25), phone ? 110 : 140);
      if (lLow) { lLow.style.top = lowTop.toFixed(1) + 'px'; lLow.style.bottom = 'auto'; }
      var bw = phone ? Math.min(W * 0.62, (H * 0.5) / 1.25) : Math.max(aw, Math.min(W * 0.32, 540, (H - 90) / 1.25));
      var nameEnd = top1 + smallH - helloH * small, lowTop1 = lowTop;  /* the tagline keeps its place from the opening (client) */
      var bioTop = phone ? lowTop1 + lowH + 22 : Math.max(lowTop1 + lowH + 40, H * 0.3);
      if (lBio) lBio.style.maxWidth = (phone ? W - 2 * g : Math.min(560, W - bw - 3 * g - 40)) + 'px';
      var bioH = lBio ? lBio.offsetHeight : 0;
      /* on phones the photo takes the room left under the text (never smaller than it started) */
      if (phone) bw = Math.max(aw, Math.min(bw, (H - bioTop - bioH - 28 - 34) / 1.25));
      var by = phone ? Math.max(bioTop + bioH + 28, H - bw * 1.25 - 34) : Math.max(top1 + 10, (H - bw * 1.25) / 2);
      /* the portrait box is laid out once at its final size; scrolling only moves and scales it (transform), so the
         browser never has to redo the page layout while you scroll */
      lPic.style.width = bw.toFixed(1) + 'px'; lPic.style.height = (bw * 1.25).toFixed(1) + 'px';
      lPic.style.left = (W - g - bw).toFixed(1) + 'px'; lPic.style.top = '0px';
      if (lRole) lRole.style.top = '0px';
      if (lBio) lBio.style.top = '0px';
      /* grid lines behind the opening: across at the top of the capitals and under the last line */
      if (lGrid) { var gf = nfs * big, over = gf * 0.34, c1 = gf * 0.0985; lGrid.style.top = (top0 + c1 - over).toFixed(1) + 'px'; lGrid.style.height = (gf * 2.54 + over * 2).toFixed(1) + 'px'; lGrid.style.setProperty('--g1', over.toFixed(1) + 'px'); lGrid.style.setProperty('--g2', over.toFixed(1) + 'px'); }
      var stTop = parseFloat(getComputedStyle(stage).top) || 0;
      L = { W: W, H: H, g: g, bear: nfs * LBEAR, ext: ext, nh: nh, helloH: helloH, lowTop: lowTop, lowTop1: lowTop1, phone: phone, bioH: bioH, bioTop: bioTop, big: big, small: small, top0: top0, top1: top1, aw: aw, ay: ay, bw: bw, by: by,
            start: landing.getBoundingClientRect().top + window.scrollY - stTop, run: (landing.offsetHeight - H) * 0.85 };
    };
    /* where everything sits at progress p (0 = start, 1 = end) */
    var pose = function (p) {
      /* scrolling, "HELLO, I'M" fades and the name moves up into its place, so the corner reads MOHAMED EWIS; the tagline
         stays and moves up under it */
      var s = lerp(L.big, L.small, p), ny = lerp(L.top0, L.top1 - L.helloH * L.small, p);
      var w = lerp(L.aw, L.bw, p), h = w * 1.25, y = lerp(L.ay, L.by, p);
      /* the line stays just under the name while the name is still shrinking, and fades in */
      var bv = clamp01((p - 0.55) / 0.35), bioY = Math.max(L.bioTop, ny + L.nh * s + 18);
      /* on phones the photo sits under the line: the line only shows once the photo has moved clear of it */
      if (L.phone) bv = Math.min(bv, clamp01((y - (bioY + L.bioH) - 30) / 20));
      return {
        name: 'translate3d(' + (L.g - L.bear * s).toFixed(1) + 'px,' + ny.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')',
        pic: 'translate3d(' + (L.bw - w + L.ext * (1 - p)).toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (w / L.bw).toFixed(4) + ')',
        role: 'translate3d(' + (L.ext * (1 - p)).toFixed(1) + 'px,' + (y + h + 8).toFixed(1) + 'px,0)',
        bioO: bv.toFixed(3), bio: 'translate3d(0,' + (bioY + (1 - bv) * 20).toFixed(1) + 'px,0)',
        low: '1', lowT: 'translate3d(0,' + (lerp(L.lowTop, L.lowTop1, p) - L.lowTop).toFixed(1) + 'px,0)', hello: clamp01(1 - p / 0.45).toFixed(3)
      };
    };
    /* phones and tablets with scroll-linked CSS animations (Safari 26+, Chrome): the browser itself moves the name and
       photo as you scroll, so it doesn't wait for this script on every step (iPhone Safari could only manage ~9 updates
       a second that way). The motion is sampled from pose() so it is the same as on desktop. */
    var sda = touchUI && window.CSS && CSS.supports('animation-timeline', 'scroll()') && CSS.supports('animation-range', '0px 100px');
    var sdaCss = null, sdaN = 0;
    var buildSda = function () {
      measure(); sdaN++;
      var k = { n: '', p: '', r: '', b: '', l: '', h: '' };
      for (var i = 0; i <= 24; i++) {
        var o = pose(easeIO(i / 24)), at = (i / 24 * 100).toFixed(3) + '%';
        k.n += at + '{transform:' + o.name + '}'; k.p += at + '{transform:' + o.pic + '}'; k.r += at + '{transform:' + o.role + '}';
        k.b += at + '{opacity:' + o.bioO + ';transform:' + o.bio + '}'; k.l += at + '{opacity:' + o.low + ';transform:' + o.lowT + '}'; k.h += at + '{opacity:' + o.hello + '}';
      }
      var a = function (id) { return 'animation:ewis-' + id + sdaN + ' auto linear both;animation-timeline:scroll(root);animation-range:' + L.start.toFixed(1) + 'px ' + (L.start + L.run).toFixed(1) + 'px}'; };
      if (!sdaCss) { sdaCss = document.createElement('style'); document.head.appendChild(sdaCss); }
      sdaCss.textContent = '@keyframes ewis-n' + sdaN + '{' + k.n + '}@keyframes ewis-p' + sdaN + '{' + k.p + '}@keyframes ewis-r' + sdaN + '{' + k.r + '}@keyframes ewis-b' + sdaN + '{' + k.b + '}@keyframes ewis-l' + sdaN + '{' + k.l + '}@keyframes ewis-h' + sdaN + '{' + k.h + '}' +
        '.landing.sda h1{' + a('n') + '.landing.sda .vf{' + a('p') + '.landing.sda .role{' + a('r') + '.landing.sda .bio{' + a('b') + '.landing.sda.ready .low{' + a('l') + '.landing.sda h1 .l1,.landing.sda .gl{' + a('h');
      landing.classList.add('sda');
    };
    var lastP = -1;
    var landFrame = function () {
      landBusy = false; if (!L) { measure(); lastP = -1; }
      var p = easeIO(clamp01((scrollPos() - L.start) / L.run));
      if (p === lastP) return; lastP = p;   /* nothing to change (e.g. scrolling further down the page) */
      var o = pose(p);
      lName.style.transform = o.name; lPic.style.transform = o.pic;
      if (lRole) lRole.style.transform = o.role;
      if (lBio) { lBio.style.opacity = o.bioO; lBio.style.transform = o.bio; }
      if (lLow && landing.classList.contains('ready')) { lLow.style.opacity = o.low; lLow.style.transform = o.lowT; }
      if (lHello) lHello.style.opacity = o.hello;
      if (lGrid) lGrid.style.opacity = o.hello;
    };
    var landReq = function () { if (!landBusy) { landBusy = true; requestAnimationFrame(landFrame); } };
    if (sda) {
      buildSda();
      /* after the opening animation the disciplines follow the scroll */
      setTimeout(function () { landing.classList.add('ready'); }, 2600);
      onResize(buildSda); landRedo = buildSda;
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildSda);
    } else {
      /* after the opening animation the disciplines follow the scroll directly (no transition delay) */
      setTimeout(function () { landing.classList.add('ready'); lastP = -1; landReq(); }, 2600);
      window.addEventListener('scroll', landReq, { passive: true });
      landRedo = function () { L = null; landReq(); }; onResize(landRedo);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { L = null; landReq(); });
      landFrame();
    }
  }
  /* the landing photo is shown in black and white; when the photo file already is, drop the live filter, which Safari
     would otherwise recalculate on every scroll step while the photo grows */
  var bwImg = $('.landing .vf img');
  if (bwImg) {
    var bwCheck = function () {
      try {
        var c = document.createElement('canvas'); c.width = 24; c.height = 30;
        var x = c.getContext('2d'); x.drawImage(bwImg, 0, 0, 24, 30);
        var d = x.getImageData(0, 0, 24, 30).data;
        for (var i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[i + 1]) > 6 || Math.abs(d[i + 1] - d[i + 2]) > 6) return;
        bwImg.classList.add('bw');
      } catch (e) {}
    };
    if (bwImg.complete && bwImg.naturalWidth) bwCheck(); else bwImg.addEventListener('load', bwCheck);
  }
  /* ...and in every other section the title wipes in and the content rises softly as it arrives */
  if (window.IntersectionObserver && !reduce && !touchUI) {   /* phones: sections are simply there */
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    $$('body > section').forEach(function (sec) {
      if (sec.classList.contains('landing')) return;
      Array.prototype.forEach.call(sec.children, function (c, k) {
        if (c.classList.contains('films') || sec.id === 'about') return;   /* About has its own opening, in the CSS */   /* the films strip slides sideways instead */
        var h = c.querySelector && c.querySelector('h2'); if (h) { h.classList.add('rise-h'); rio.observe(h); }
        c.classList.add('rise-r'); c.style.transitionDelay = Math.min(k, 4) * 0.08 + 's'; rio.observe(c);
      });
    });
    /* at the very end of the page, anything still waiting shows: a short block just above the footer (e.g. the contact
       list on About, on wide screens) can never reach the trigger line because the page can't scroll any further */
    var rioEnd = function () {
      if (window.innerHeight + scrollPos() < document.documentElement.scrollHeight - 4) return;
      $$('.rise-r:not(.in), h2.rise-h:not(.in)').forEach(function (e) { e.classList.add('in'); rio.unobserve(e); });
    };
    window.addEventListener('scroll', rioEnd, { passive: true });
    window.addEventListener('load', rioEnd);
  }

  /* films reel: the Films section holds in place while the films slide sideways as you keep scrolling down */
  var reel = $('#films'), reelTrack = reel && $('.films', reel);
  if (reel && reelTrack && !reduce) {
    var pin = document.createElement('div'); pin.className = 'reel-pin';
    while (reel.firstChild) pin.appendChild(reel.firstChild);
    reel.appendChild(pin); reel.classList.add('reel-on');
    var reelDist = 0, reelX = 0, reelTo = 0, reelRun = false, reelSpan = 1, reelTop = 0;
    var REEL_SLOW = 2;   /* scroll this many pixels down for each pixel the films move sideways */
    var reelSize = function () {
      var pad = parseFloat(getComputedStyle(reel).paddingLeft) || 0;
      reelDist = Math.max(0, reelTrack.scrollWidth - window.innerWidth + pad * 2);
      reel.style.height = (window.innerHeight + reelDist * REEL_SLOW) + 'px'; reelSpan = reelDist * REEL_SLOW;
      reelTop = reel.getBoundingClientRect().top + window.scrollY;
      reelMove();
    };
    /* the films ease towards where the scroll says they should be, so they glide instead of jumping */
    var reelStep = function () {
      reelX += (reelTo - reelX) * 0.1;
      if (Math.abs(reelTo - reelX) < 0.3) reelX = reelTo;
      reelTrack.style.transform = 'translate3d(' + (-reelX).toFixed(1) + 'px,0,0)';
      if (reelX !== reelTo) requestAnimationFrame(reelStep); else reelRun = false;
    };
    var reelMove = function () {
      /* position from remembered numbers, so scrolling never forces the browser to measure the page */
      var top = reelTop - scrollPos(), span = reelSpan;
      reelTo = Math.max(0, Math.min(1, -top / Math.max(1, span))) * reelDist;
      if (top + span + window.innerHeight < 0 || top > window.innerHeight) { reelX = reelTo; reelTrack.style.transform = 'translate3d(' + (-reelX).toFixed(1) + 'px,0,0)'; return; }   /* off screen: no need to animate */
      if (!reelRun) { reelRun = true; requestAnimationFrame(reelStep); }
    };
    window.addEventListener('scroll', reelMove, { passive: true });
    onResize(reelSize); window.addEventListener('load', reelSize);
    reelSize();
  }

  /* services: each row comes up from pale as it reaches the middle of the screen */
  var svcRows = $$('.svc-row');
  if (svcRows.length && window.IntersectionObserver && !reduce && !touchUI) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); sio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -35% 0px' });
    svcRows.forEach(function (r) { sio.observe(r); });
  } else svcRows.forEach(function (r) { r.classList.add('in'); });

  /* expertise statement: words darken one by one as it scrolls up the screen */
  var xp = $('.xp-t');
  if (xp) {
    var words = xp.textContent.trim().split(/\s+/); xp.textContent = '';
    words.forEach(function (w, i) { var sp = document.createElement('span'); sp.className = 'w'; sp.textContent = w; xp.appendChild(sp); if (i < words.length - 1) xp.appendChild(document.createTextNode(' ')); });
    var ws = $$('.w', xp);
    var litN = -1, xpTop = 0;
    var xpMeasure = function () { xpTop = xp.getBoundingClientRect().top + window.scrollY; };
    var light = function () {
      var vh = window.innerHeight, top = xpTop - scrollPos();
      var p = reduce ? 1 : Math.max(0, Math.min(1, (vh * 0.9 - top) / (vh * 0.55)));
      var n = Math.round(p * ws.length);
      if (n === litN) return;   /* only touch the words when the count changes */
      ws.forEach(function (w, i) { if ((i < n) !== (i < litN)) w.classList.toggle('on', i < n); });
      litN = n;
    };
    xpMeasure(); light(); window.addEventListener('scroll', light, { passive: true });
    var xpRe = function () { xpMeasure(); litN = -1; light(); };
    onResize(xpRe); window.addEventListener('load', xpRe);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(xpRe);
  }

  /* selected work: depth carousel. The project in front is large; the next ones wait behind it, each smaller and paler.
     It goes round endlessly: the front card leaves to the left and comes back in at the end of the line.
     Arrows, dashes, a click on a waiting card, a swipe or the arrow keys bring the next one forward; a click on the
     front card opens it. Card sizes are measured only on resize; changing project only sets transforms. */
  var dc = $('#dc');
  if (dc) {
    var dcStage = $('.dc-stage', dc), dcCards = $$('.dc-card', dc), dcDash = $$('.dc-dash button', dc), dcN = dcCards.length, dcI = 0;
    var dcTxt = $('.dc-txt', dc), dcU = $('.dc-u', dc), dcT = $('.dc-t', dc), dcS = $('.dc-s', dc);
    var DX, DS, DF;
    var dcLook = function (ph) {   /* where each waiting card sits (share of the front card's width), its size and paleness; phones show fewer */
      if (ph) { DX = [0, 0.86, 1.3, 1.56]; DS = [1, 0.74, 0.56, 0.44]; DF = [0, 0.14, 0.34, 0.54]; }
      else { DX = [0, 0.98, 1.58, 1.95, 2.2, 2.38]; DS = [1, 0.82, 0.66, 0.54, 0.45, 0.38]; DF = [0, 0.1, 0.24, 0.38, 0.52, 0.66]; }
    };
    var dcW = 0;
    var dcPose = function (c, d) {   /* d: 0 = front, 1 = first one behind, ... */
      var j = Math.min(d, DX.length - 1);
      c.style.transform = 'translate3d(' + (DX[j] * dcW).toFixed(1) + 'px,' + ((1 - DS[j]) * dcW * 0.2).toFixed(1) + 'px,0) scale(' + DS[j] + ') rotateY(' + (d ? 14 : 7) + 'deg)';
      c.style.setProperty('--fade', DF[j]); c.style.zIndex = 50 - d;
      c.classList.toggle('off', d > DX.length - 1);
    };
    var dcExit = function (c) {   /* just left of the front spot, invisible */
      c.style.transform = 'translate3d(' + (-0.35 * dcW).toFixed(1) + 'px,0,0) scale(1.04) rotateY(7deg)';
      c.style.zIndex = 60; c.classList.add('off');
    };
    var dcJump = function (c, fn) { c.style.transition = 'none'; fn(); void c.offsetWidth; c.style.transition = ''; };
    var dcPlace = function (dir, instant) {
      dcCards.forEach(function (c, k) {
        var nd = ((k - dcI) % dcN + dcN) % dcN, od = c._d;
        clearTimeout(c._t);
        c.classList.toggle('on', nd === 0);
        c.tabIndex = nd === 0 ? 0 : -1; c.setAttribute('aria-hidden', nd === 0 ? 'false' : 'true');
        if (instant || od === undefined || reduce) dcPose(c, nd);
        else if (dir > 0 && nd > od) {   /* was in front: leaves to the left, then reappears at the back */
          dcExit(c);
          c._t = setTimeout(function () { dcJump(c, function () { dcPose(c, nd); c.classList.add('off'); }); dcPose(c, nd); }, 480);
        } else if (dir < 0 && nd < od) {   /* comes round from the back: enters from the left */
          dcJump(c, function () { dcExit(c); }); dcPose(c, nd);
        } else dcPose(c, nd);
        c._d = nd;
      });
    };
    var dcSize = function () {
      var w = dcStage.clientWidth, ph = window.innerWidth < 760;
      dcLook(ph);
      var last = Math.min(DX.length, dcN) - 1, ext = DX[last] + DS[last];
      dcW = Math.min(w / ext, window.innerHeight * (ph ? 0.46 : 0.56) / 1.25);
      dc.style.setProperty('--cw', dcW.toFixed(1) + 'px');
      dcStage.style.height = (dcW * 1.25).toFixed(1) + 'px';
      dcPlace(0, true);
    };
    var dcInfo = function () {
      var c = dcCards[dcI];
      dcU.textContent = c.dataset.sub || ''; dcT.textContent = c.dataset.title || ''; dcS.textContent = c.dataset.sum || '';
      dcDash.forEach(function (b, k) { if (k === dcI) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    };
    var dcTimer = 0;
    var dcGo = function (i, dir) {
      i = (i % dcN + dcN) % dcN; if (i === dcI) return;
      if (!dir) { var f = (i - dcI + dcN) % dcN; dir = f <= dcN / 2 ? 1 : -1; }   /* the short way round */
      dcI = i; dcPlace(dir);
      if (reduce) { dcInfo(); return; }
      dcTxt.classList.add('out'); clearTimeout(dcTimer);
      dcTimer = setTimeout(function () { dcInfo(); dcTxt.classList.remove('out'); }, 200);
    };
    $('.dc-prev', dc).addEventListener('click', function () { dcGo(dcI - 1, -1); });
    $('.dc-next', dc).addEventListener('click', function () { dcGo(dcI + 1, 1); });
    dcDash.forEach(function (b, k) { b.addEventListener('click', function () { dcGo(k); }); });
    /* a click on a waiting card brings it forward instead of opening it; a drag never opens anything */
    var dcDragged = false;
    dcStage.addEventListener('click', function (e) {
      var c = e.target.closest('.dc-card'); if (!c) return;
      if (dcDragged || !c.classList.contains('on')) { e.preventDefault(); e.stopPropagation(); if (!dcDragged) dcGo(dcCards.indexOf(c), 1); }
    });
    /* swipe / drag sideways */
    var dcX0 = null, dcY0 = 0;
    dcStage.addEventListener('pointerdown', function (e) { if (e.button > 0) return; dcX0 = e.clientX; dcY0 = e.clientY; dcDragged = false; });
    window.addEventListener('pointermove', function (e) {
      if (dcX0 === null || dcDragged) return;
      var dx = Math.abs(e.clientX - dcX0);
      if (dx > 12 && dx > Math.abs(e.clientY - dcY0)) { dcDragged = true; dc.classList.add('drag'); }
    }, { passive: true });
    window.addEventListener('pointerup', function (e) {
      if (dcX0 === null) return;
      var dx = e.clientX - dcX0; dcX0 = null; dc.classList.remove('drag');
      if (dcDragged && Math.abs(dx) > 40) { if (dx < 0) dcGo(dcI + 1, 1); else dcGo(dcI - 1, -1); }
      setTimeout(function () { dcDragged = false; }, 0);
    });
    window.addEventListener('pointercancel', function () { dcX0 = null; dcDragged = false; dc.classList.remove('drag'); });
    dc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); dcGo(dcI + 1, 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); dcGo(dcI - 1, -1); }
    });
    dc.classList.add('dc-on'); dcInfo(); dcSize();
    onResize(dcSize);
  }

  /* services header: starts centred (heading over his line); as it scrolls up, the heading slides to the left and
     the line to the right. Positions are measured once (and on resize); scrolling only sets transforms. */
  var sh = $('.svc-head');
  if (sh && !reduce) {
    var shH = $('.svc-h', sh), shT = $('.svc-txt', sh), shA = null, shP = -1, SH_S = 0.72;
    var shMeasure = function () {
      shH.style.transform = shT.style.transform = ''; sh.style.height = ''; shP = -1; shA = null;
      var on = window.innerWidth > 1100 && shT.offsetHeight > 0;
      sh.classList.toggle('svc-move', on);
      if (!on) return;
      var top = 0, el = sh; while (el) { top += el.offsetTop; el = el.offsetParent; }
      var bh = sh.offsetHeight, cy = bh / 2;
      /* offsets inside the header box (layout values, unaffected by the reveal transforms) */
      var hx = shH.offsetLeft, hy = shH.offsetTop, hw = shH.offsetWidth, hh = shH.offsetHeight;
      var tx = shT.offsetLeft, ty = shT.offsetTop, tw = shT.offsetWidth, th = shT.offsetHeight;
      sh.style.height = bh + 'px';
      shA = { top: top, hx: -hx, hy: cy - hh * SH_S / 2 - hy, tx: sh.clientWidth - tw - tx, ty: cy - th / 2 - ty };
    };
    var shFrame = function () {
      if (!shA) return;
      var vh = window.innerHeight, top = shA.top - scrollPos();
      var p = Math.max(0, Math.min(1, (vh * 0.85 - top) / (vh * 0.8)));
      p = Math.round(p * 1000) / 1000; if (p === shP) return; shP = p;
      /* sideways first, up/down a little later, so the heading and the line never cross */
      var io = function (x) { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
      var ex = io(p / 0.7), ey = io((p - 0.3) / 0.7);
      shH.style.transform = 'translate3d(' + (shA.hx * ex).toFixed(1) + 'px,' + (shA.hy * ey).toFixed(1) + 'px,0) scale(' + (1 + (SH_S - 1) * ex).toFixed(3) + ')';
      shT.style.transform = 'translate3d(' + (shA.tx * ex).toFixed(1) + 'px,' + (shA.ty * ey).toFixed(1) + 'px,0)';
    };
    var shRe = function () { shMeasure(); shFrame(); };
    shRe(); window.addEventListener('scroll', shFrame, { passive: true });
    onResize(shRe); window.addEventListener('load', shRe);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(shRe);
  }

  /* links to a section of the home page glide there like the wheel does (instead of jumping) */
  if (lenis) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      var a = e.target.closest('a[href*="#"]'); if (!a || a.closest('#view')) return;
      var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
      if (u.origin !== location.origin || u.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;
      var id = u.hash.slice(1); if (!id || /^work-/.test(id)) return;
      var t = document.getElementById(id); if (!t) return;
      e.preventDefault();
      lenis.scrollTo(t, { offset: -(topBar ? topBar.offsetHeight : 0), duration: 1.4 });
      try { history.replaceState(null, '', '#' + id); } catch (err) {}
    });
  }

  /* scrollbar: the browser's own bar jumps the page in big steps (it cannot use the smooth scrolling), so on screens
     with a mouse it is replaced by a thin bar that scrolls through the same smooth scrolling as the wheel */
  if (lenis && window.matchMedia('(pointer: fine)').matches) {
    root.classList.add('sbar-on');
    var sb = document.createElement('div'); sb.className = 'sbar'; sb.setAttribute('aria-hidden', 'true'); sb.innerHTML = '<i></i>';
    document.body.appendChild(sb);
    var sbT = sb.firstChild, sbMax = 1, sbTh = 40, sbH = 1, sbHide = 0, sbDrag = null;
    var sbMove = function () { sbT.style.transform = 'translate3d(0,' + ((lenis.scroll / sbMax) * (sbH - sbTh)).toFixed(1) + 'px,0)'; };
    var sbSize = function () {
      var docH = document.documentElement.scrollHeight; sbH = window.innerHeight;
      sbMax = Math.max(1, docH - sbH); sbTh = Math.max(44, sbH * sbH / docH);
      sbT.style.height = sbTh.toFixed(1) + 'px'; sb.hidden = docH <= sbH + 1; sbMove();
    };
    var sbShow = function () {
      sb.classList.add('show'); clearTimeout(sbHide);
      sbHide = setTimeout(function () { if (!sbDrag) sb.classList.remove('show'); }, 1000);
    };
    lenis.on('scroll', function () { sbMove(); sbShow(); });
    var sbTo = function (y) { lenis.scrollTo(Math.max(0, Math.min(sbMax, y))); };
    sbT.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); sbT.setPointerCapture(e.pointerId);
      sbDrag = { y: e.clientY, s: lenis.targetScroll }; sb.classList.add('drag', 'show');
    });
    sbT.addEventListener('pointermove', function (e) {
      if (!sbDrag) return;
      sbTo(sbDrag.s + (e.clientY - sbDrag.y) / Math.max(1, sbH - sbTh) * sbMax);
    });
    var sbEnd = function () { if (!sbDrag) return; sbDrag = null; sb.classList.remove('drag'); sbShow(); };
    sbT.addEventListener('pointerup', sbEnd); sbT.addEventListener('pointercancel', sbEnd);
    sb.addEventListener('pointerdown', function (e) {   /* a click on the track goes to that point */
      if (e.target !== sb) return; e.preventDefault();
      sbTo((e.clientY - sbTh / 2) / Math.max(1, sbH - sbTh) * sbMax);
    });
    sbSize(); window.addEventListener('resize', sbSize, { passive: true }); window.addEventListener('load', sbSize);
    if (window.ResizeObserver) new ResizeObserver(sbSize).observe(document.body);
  }

  /* menu: a full-screen film slate that claps shut */
  var slate = $('#slate'), mopen = $('#mopen');
  if (slate && mopen) {
    var setSlate = function (v, viaLink) {
      slate.classList.toggle('open', v); slate.setAttribute('aria-hidden', String(!v));
      mopen.setAttribute('aria-expanded', String(v)); root.style.overflow = v ? 'hidden' : '';
      if (v) { var first = $('ol a', slate); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 450); }
      else if (!viaLink) mopen.focus({ preventScroll: true }); else if (document.activeElement && slate.contains(document.activeElement)) document.activeElement.blur();
    };
    mopen.addEventListener('click', function () { setSlate(true); });
    $$('[data-slate-close]', slate).forEach(function (el) { el.addEventListener('click', function () { setSlate(false, el.tagName === 'A'); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && slate.classList.contains('open')) setSlate(false); });
  }

  /* image that follows the cursor over the index (blob reveal) */
  var blob = $('#blob');
  if (blob && rows && window.matchMedia('(hover: hover)').matches) {
    var bx = 0, by = 0, tx = 0, ty = 0, raf = 0, stop = window.innerWidth, img = $('#blobImg'), pl = $('#blobPl');
    var KIND = { film: '▶ Watch', link: '↗ Visit', case: '◼ Case study' };
    var loop = function () {
      bx += (tx - bx) * (reduce ? 1 : 0.18); by += (ty - by) * (reduce ? 1 : 0.18);
      var x = Math.max(12, Math.min(bx, stop - blob.offsetWidth - 24));
      blob.style.transform = 'translate(' + x + 'px,' + by + 'px)';
      raf = blob.classList.contains('on') ? requestAnimationFrame(loop) : 0;
    };
    /* load every preview photo ahead of time so switching rows is instant */
    var cache = {};
    var load = function (src) {
      if (!cache[src]) { var im = new Image(); im.decoding = 'async'; im.src = src; cache[src] = im.decode ? im.decode().then(function () { return im; }, function () { return im; }) : Promise.resolve(im); }
      return cache[src];
    };
    var preloadAll = function () { $$('.row', rows).forEach(function (r) { if (r.dataset.img) load(r.dataset.img); }); };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en.some(function (e) { return e.isIntersecting; })) { preloadAll(); io.disconnect(); } }, { rootMargin: '600px 0px' });
      io.observe(rows);
    } else preloadAll();
    var showPreview = function (r) {
      var src = r.dataset.img; img.dataset.src = src; pl.textContent = KIND[r.dataset.kind] || '';
      /* never leave the previous project's photo up while the new one loads */
      if (img.src !== new URL(src, location.href).href) blob.classList.add('wait');
      load(src).then(function () { if (img.dataset.src === src) { img.src = src; blob.classList.remove('wait'); } });
    };
    var mx = -1, my = -1;
    var track = function (x, y) {
      var el = document.elementFromPoint(x, y), r = el && el.closest('.row');
      if (!r || !rows.contains(r)) { blob.classList.remove('on'); return; }
      /* keep the preview clear of the Watch / Visit / Case study button column */
      var act = $('.act', r); stop = act ? act.getBoundingClientRect().left - 24 : window.innerWidth;
      tx = x + blob.offsetWidth + 60 > stop ? x - blob.offsetWidth - 40 : x + 30;
      ty = y - blob.offsetHeight / 2;
      if (img.dataset.src !== r.dataset.img) showPreview(r);
      blob.classList.add('on'); if (!raf) raf = requestAnimationFrame(loop);
    };
    rows.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; track(mx, my); });
    /* scrolling moves rows under a still mouse, so re-check which project is under it */
    var sraf = 0;
    window.addEventListener('scroll', function () {
      if (mx < 0 || sraf) return;
      sraf = requestAnimationFrame(function () { sraf = 0; track(mx, my); });
    }, { passive: true });
    document.addEventListener('mouseleave', function () { mx = -1; blob.classList.remove('on'); });
    rows.addEventListener('mouseleave', function () { blob.classList.remove('on'); });
    document.addEventListener('mousemove', function (e) { if (!rows.contains(e.target)) mx = -1; }, { passive: true });
  }

  /* film player: YouTube, Vimeo or a video file */
  function embed(url) {
    if (!url) return '';
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
    var t = url.match(/[?&#](?:t|start)=(\d+)s?(?:&|$)/);   /* a link copied "at current time" (…&t=39) starts there */
    if (m) return '<iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0' + (t ? '&start=' + t[1] : '') + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Film"></iframe>';
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return '<iframe src="https://player.vimeo.com/video/' + m[1] + '?autoplay=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Film"></iframe>';
    return '<video src="' + url.replace(/"/g, '&quot;') + '" controls autoplay playsinline></video>';
  }
  var lb = $('#lb'), lastFocus = null;
  function openFilm(el) {
    if (!lb || !el.dataset.video) return false;
    lastFocus = document.activeElement;
    $('#lbKick').textContent = '▶ ' + (el.dataset.sub || 'Film');
    $('#lbTitle').textContent = el.dataset.title || '';
    $('#lbScr').innerHTML = embed(el.dataset.video);
    $('#lbMore').href = el.dataset.page || '#';
    lb.hidden = false; $('#lbX').focus();
    return true;
  }
  function closeFilm() { if (!lb || lb.hidden) return; lb.hidden = true; $('#lbScr').innerHTML = ''; if (lastFocus) lastFocus.focus(); }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-kind="film"], .js-play');
    if (el && el.dataset.video && !e.metaKey && !e.ctrlKey) { if (openFilm(el)) e.preventDefault(); }
  });
  if (lb) {
    $('#lbX').addEventListener('click', closeFilm);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeFilm(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeFilm(); });
  }
  /* inline player on a project page. A YouTube film is loaded quietly under its picture as the reader scrolls near it, so
     play starts at once instead of after a few seconds of black; the play button spins until the film is running.
     A video file (his own film) is preloaded the same way. Vimeo loads on the click, as before */
  var ytId = function (url) { var m = (url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/); return m && m[1]; };
  /* iPhone Safari takes a video's poster away before its first picture is drawn, so the empty box (black) flashes for a
     moment. firstFrame() says when a picture is really on the screen; still() keeps the poster on top of a silent clip until then */
  function firstFrame(v, fn) {
    var done = false, ok = function () { if (done) return; done = true; requestAnimationFrame(function () { requestAnimationFrame(fn); }); };
    if (v.requestVideoFrameCallback) { v.requestVideoFrameCallback(ok); return; }
    var t0 = v.currentTime, chk = function () { if (v.currentTime > t0 + 0.06) { v.removeEventListener('timeupdate', chk); ok(); } };
    v.addEventListener('timeupdate', chk);
  }
  function still(v, pic) {
    if (!pic) return;
    if (!v._still) {
      var c = v._still = document.createElement('span'); c.className = 'vstill'; c.setAttribute('aria-hidden', 'true');
      v.parentNode.appendChild(c);
      var wait = false;
      v.addEventListener('play', function () {
        if (wait || c.classList.contains('off')) return; wait = true;
        firstFrame(v, function () { wait = false; if (v.getAttribute('src')) c.classList.add('off'); });
      });
      v.addEventListener('emptied', function () { c.classList.remove('off'); });   /* stopped loading: the poster is back */
    }
    v._still.style.backgroundImage = 'url("' + pic + '")';
  }
  function warmPlayer(p) {
    if (p._yt) return p._yt;
    var url = p.dataset.video, id = ytId(url);
    if (!id && /\.(mp4|webm|mov)(\?|#|$)/i.test(url)) {
      /* his own film file: loaded quietly under its picture, then played straight from the click */
      var v = document.createElement('video');
      /* full HD on computers and big screens; phones (or data saver) keep the lighter file */
      var hd = p.dataset.videoHd, big = matchMedia('(min-width: 900px)').matches, save = navigator.connection && navigator.connection.saveData;
      v.src = hd && big && !save ? hd : url; v.preload = 'metadata'; v.playsInline = true; v.controls = false; v.tabIndex = -1;
      var pic = (p.querySelector('.playbig').style.backgroundImage.match(/url\(['"]?([^'")]+)/) || [])[1]; if (pic) v.poster = pic;
      v.addEventListener('playing', function () { p.classList.remove('wait'); firstFrame(v, function () { p.classList.add('on'); }); v.controls = true; v.tabIndex = 0;
        [].forEach.call(document.querySelectorAll('.player video'), function (o) { if (o !== v) o.pause(); }); });   /* one film at a time */
      var full = function () { if (v.preload !== 'auto') v.preload = 'auto'; };
      p.addEventListener('pointerenter', full); p.addEventListener('touchstart', full, { passive: true });
      p._file = true;
      p.insertBefore(v, p.firstChild);
      return (p._yt = { play: function () { full(); var r = v.play(); if (r && r.catch) r.catch(function () { p.classList.remove('wait'); p.classList.add('on'); }); } });
    }
    if (!id) return null;
    var t = url.match(/[?&#](?:t|start)=(\d+)s?(?:&|$)/);
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?enablejsapi=1&rel=0&playsinline=1' + (t ? '&start=' + t[1] : '') + '&origin=' + encodeURIComponent(location.origin);
    f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = p.dataset.title || 'Film'; f.tabIndex = -1;
    var yt = p._yt = { ready: false, want: false, heard: false };
    var send = function (o) { try { f.contentWindow.postMessage(JSON.stringify(o), '*'); } catch (e) {} };
    yt.play = function () { yt.want = true; if (yt.ready) send({ event: 'command', func: 'playVideo', args: '', id: 1, channel: 'widget' }); };
    window.addEventListener('message', function (e) {
      if (e.source !== f.contentWindow) return;
      var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
      if (!d) return; yt.heard = true;
      if ((d.event === 'onReady' || d.event === 'initialDelivery') && !yt.ready) { yt.ready = true; if (yt.want) yt.play(); }
      if (d.info && d.info.playerState === 1) { p.classList.remove('wait'); p.classList.add('on'); }
    });
    f.addEventListener('load', function () {
      var n = 0, hi = function () { if (yt.heard || n++ > 40) return; send({ event: 'listening', id: 1, channel: 'widget' }); setTimeout(hi, 250); }; hi();
    });
    p.insertBefore(f, p.firstChild);
    return yt;
  }
  /* phones: setting up a video freezes the page for about a tenth of a second, felt as a stutter mid-scroll. So there the
     videos wait until the page is still, then start one at a time (their first picture shows meanwhile) */
  var vidQ = [], vidT = 0, lastMove = 0;
  function runStill() {
    vidT = 0; if (!vidQ.length) return;
    var idle = Date.now() - lastMove;
    if (idle >= 180) vidQ.shift()();
    if (vidQ.length) vidT = setTimeout(runStill, idle >= 180 ? 90 : 180 - idle);
  }
  function whenStill(fn) { if (!touchUI) { fn(); return; } vidQ.push(fn); if (!vidT) vidT = setTimeout(runStill, 60); }
  if (touchUI) ['scroll', 'touchmove'].forEach(function (t) { document.addEventListener(t, function () { lastMove = Date.now(); }, { capture: true, passive: true }); });
  var warmO = 'IntersectionObserver' in window && new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = e.target; warmO.unobserve(p); whenStill(function () { if (p.isConnected) warmPlayer(p); }); } }); }, { rootMargin: '1500px 0px' });
  /* short silent clips on a photo wall: each loads when it is near the screen and plays only while it is on it */
  var loopO = 'IntersectionObserver' in window && !reduce && new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (!v.isConnected) { loopO.unobserve(v); return; }
      v._on = e.isIntersecting;
      if (!v._on) {
        v.pause();
        /* phones: a clip passed before it arrived stops loading, so it does not hold up the photos further down */
        if (touchUI && v.getAttribute('src') && v.readyState < 3) { v.removeAttribute('src'); v.load(); }
        return;
      }
      whenStill(function go() {
        if (!v._on || !v.isConnected || !v.paused) return;
        /* phones: the photos on the screen come first, then the clips (after 4 seconds at the latest) */
        if (touchUI && !v.getAttribute('src')) {
          v._w = v._w || Date.now();
          if (Date.now() - v._w < 4000 && photosComing()) { setTimeout(function () { whenStill(go); }, 200); return; }
        }
        v._w = 0;
        if (!v.getAttribute('src')) v.src = (touchUI && v.dataset.loopPhone) || v.dataset.loop;
        v.muted = true; var r = v.play(); if (r && r.catch) r.catch(function () {});
      });
    });
  }, { rootMargin: '120px 0px' });
  function photosComing() {
    return [].some.call(document.querySelectorAll('.cs-body img'), function (im) {
      if (im.complete) return false;
      var r = im.getBoundingClientRect(); return r.width && r.top < innerHeight * 1.5 && r.bottom > 0;
    });
  }
  function watchLoops(scope) { if (loopO) [].forEach.call(scope.querySelectorAll('video[data-loop]'), function (v) { still(v, v.getAttribute('poster')); loopO.observe(v); }); }
  /* a storyboard opens large; Esc, the cross or a tap closes it */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-zoom]'); if (!b) return;
    var z = document.createElement('div'); z.className = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('data-lenis-prevent', '');
    var im = new Image(); im.src = b.dataset.zoom; im.alt = b.querySelector('img').alt;
    var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Close');
    z.appendChild(im); z.appendChild(x); document.body.appendChild(z); x.focus({ preventScroll: true });
    var off = function () { z.remove(); document.removeEventListener('keydown', key, true); b.focus({ preventScroll: true }); };
    var key = function (k) { if (k.key === 'Escape') { k.stopPropagation(); k.preventDefault(); off(); } else if (k.key === 'Tab') k.preventDefault(); };
    document.addEventListener('keydown', key, true); z.addEventListener('click', off);
  });
  /* a film as short shots: arrows, arrow keys or a swipe; a shot that ends moves on to the next (a very short one repeats
     until about 3 seconds have passed). There is no pause. Only the shot on show and the next one load */
  function shotReel(box) {
    if (box._reel) return; box._reel = true;
    var S = [].slice.call(box.querySelectorAll('.rs')), n = S.length, cur = 0, seen = false, since = 0;
    if (!n) return;
    var V = S.map(function (s) { return s.firstElementChild; });
    var pic = function (v) { v.poster = v.dataset.poster; still(v, v.dataset.poster); };
    var src = function (v, pre) { if (!v.getAttribute('src')) { v.preload = pre; v.src = (touchUI && v.dataset.phone) || v.dataset.src; } };
    var off = function (i) { var o = ((i - cur) % n + n) % n; return o > n / 2 ? o - n : o; };
    var play = function () {
      var v = V[cur]; if (!seen || reduce) return;
      whenStill(function () { if (v !== V[cur] || !seen || !box.isConnected) return;
        src(v, 'auto'); v.muted = true; var r = v.play(); if (r && r.catch) r.catch(function () {}); });
    };
    var show = function () {
      S.forEach(function (s, i) { var o = off(i), a = Math.abs(o), far = a > 2;
        s.classList.toggle('far', far || (s._o != null && Math.abs(s._o - o) > 2)); s._o = o;
        s.style.setProperty('--o', o); s.classList.toggle('on', !o); s.setAttribute('aria-hidden', o ? 'true' : 'false');
        if (seen && a <= 2 && !V[i].poster) pic(V[i]);
        if (o) V[i].pause(); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { S.forEach(function (s) { if (Math.abs(s._o) <= 2) s.classList.remove('far'); }); }); });
      since = Date.now();
    };
    var go = function (d) { cur = (cur + d + n) % n; var v = V[cur]; if (v.readyState) v.currentTime = 0; show(); play(); };
    V.forEach(function (v) {
      v.addEventListener('playing', function () { var x = V[(cur + 1) % n]; if (v === V[cur]) whenStill(function () { src(x, 'auto'); }); });
      v.addEventListener('ended', function () { if (v !== V[cur]) return; if (Date.now() - since < 2600) { v.currentTime = 0; play(); } else go(1); });
    });
    box.querySelector('.rp').addEventListener('click', function () { go(-1); });
    box.querySelector('.rn').addEventListener('click', function () { go(1); });
    box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(e.key === 'ArrowLeft' ? -1 : 1); } });
    var x0 = null, dx = 0;
    box.addEventListener('pointerdown', function (e) { if (e.button || e.target.closest('.rb')) return; x0 = e.clientX; dx = 0; });
    box.addEventListener('pointermove', function (e) { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) { if (!box.classList.contains('drag')) { box.classList.add('drag'); try { box.setPointerCapture(e.pointerId); } catch (x) {} } box.style.setProperty('--d', dx + 'px'); } });
    var end = function (e) {
      if (x0 === null) return; x0 = null; box.classList.remove('drag'); box.style.setProperty('--d', '0px');
      if (e.type === 'pointercancel') return;
      if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) <= 6) { var v = V[cur]; if (v.paused) { if (reduce) { src(v, 'auto'); v.play(); } else play(); } } /* only starts a shot that isn't playing */
    };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    show();
    if (!('IntersectionObserver' in window)) { seen = true; show(); play(); return; }
    new IntersectionObserver(function (es, o) { if (es.some(function (e) { return e.isIntersecting; })) { o.disconnect(); V.forEach(function (v, i) { if (Math.abs(off(i)) <= 2) pic(v); }); } }, { rootMargin: '900px 0px' }).observe(box);
    new IntersectionObserver(function (es) { es.forEach(function (e) { seen = e.isIntersecting; if (seen) { since = Date.now(); play(); } else V[cur].pause(); }); }, { threshold: 0.35 }).observe(box);
  }
  function watchPlayers(scope) { [].forEach.call(scope.querySelectorAll('[data-reel]'), shotReel); [].forEach.call(scope.querySelectorAll('.cs-video .player[data-video]'), function (p) { if (warmO) warmO.observe(p); else warmPlayer(p); }); watchLoops(scope); }
  watchPlayers(document);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.playbig'); if (!b) return;
    var p = b.closest('.player'), yt = p.closest('.cs-video') && warmPlayer(p);
    if (!yt) { p.innerHTML = embed(p.dataset.video); return; }
    p.classList.add('wait'); yt.play();
    /* a phone that wants its own tap on the film: after a few seconds show YouTube's player itself */
    if (!p._file) setTimeout(function () { if (!p.classList.contains('on')) { p.classList.remove('wait'); p.classList.add('on'); } }, 4500);
  });

  /* reading progress on project pages */
  function progress(scroller, bar) {
    var el = scroller === window ? document.documentElement : scroller;
    var max = el.scrollHeight - el.clientHeight;
    bar.style.setProperty('--pr', (max > 0 ? Math.min(100, (el.scrollTop / max) * 100) : 0) + '%');
  }
  var ownBar = $('.is-project .progress');
  if (ownBar) window.addEventListener('scroll', function () { progress(window, ownBar); }, { passive: true });

  /* projects open in the same tab: the case file slides up over the home page and starts at the top */
  var view = $('#view');
  if (view) {
    /* a film file in a closed project stops downloading (otherwise it keeps using the connection in the background) */
    var stopFilms = function (box) { $$('video', box).forEach(function (v) { try { v.pause(); v.src = ''; v.load(); } catch (e) {} }); };
    var opened = false, returnFocus = null, homePath = location.pathname + location.search;
    var isWorkPath = function (path) { return /\/work\/[^/]+\/?(index\.html)?$/.test(path); };
    var isProjectHref = function (a) {
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
      var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return false; }
      return u.origin === location.origin && /\/work\/[^/]+\/?(index\.html)?$/.test(u.pathname);
    };
    var absolutize = function (node, base) {
      $$('[src],[href],[data-page],[data-img],[data-zoom],[data-loop],[poster]', node).forEach(function (el) {
        ['src', 'href', 'data-page', 'data-img', 'data-zoom', 'data-loop', 'poster'].forEach(function (k) {
          var v = el.getAttribute(k);
          if (v && !/^(#|mailto:|tel:|https?:|data:)/.test(v)) el.setAttribute(k, new URL(v, base).href);
        });
      });
      $$('[style*="url("]', node).forEach(function (el) {
        el.setAttribute('style', el.getAttribute('style').replace(/url\('([^']+)'\)/g, function (m, v) { return "url('" + new URL(v, base).href + "')"; }));
      });
    };
    /* project pages are fetched once and kept, and fetched early when a pointer rests on a link */
    var pages = {};
    var getPage = function (url) {
      if (!pages[url]) pages[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
      pages[url].catch(function () { delete pages[url]; });
      return pages[url];
    };
    var prefetch = function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && isProjectHref(a)) getPage(new URL(a.getAttribute('href'), location.href).href);
    };
    document.addEventListener('pointerover', prefetch, { passive: true });
    document.addEventListener('touchstart', prefetch, { passive: true });
    var openProject = function (href, fromNav) {
      var url = new URL(href, location.href).href;
      document.body.insertAdjacentHTML('beforeend', '<div class="view-loading mono" id="vload">Opening…</div>');
      return getPage(url).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var file = doc.querySelector('.casefile'); if (!file) throw new Error('no casefile');
        absolutize(file, url);
        if (!opened) returnFocus = document.activeElement;
        stopFilms(view); view.innerHTML = ''; view.appendChild(document.importNode(file, true));
        view.hidden = false; view.scrollTop = 0; root.classList.add('view-open'); holdScroll(true); csReveal(view); watchPlayers(view);
        if (lenis) { if (viewLenis) viewLenis.destroy(); viewLenis = new window.Lenis({ wrapper: view, content: view.firstElementChild, lerp: 0.07, wheelMultiplier: 0.7, smoothWheel: true }); }
        /* once the project fully covers the screen, stop drawing the page behind it (it is hidden anyway) */
        clearTimeout(stillT); stillT = setTimeout(function () { if (!view.hidden) root.classList.add('view-still'); }, reduce ? 0 : 600);
        if (!reduce && !fromNav) { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); }
        var t = $('.ptitle', view); document.title = doc.title || ((t ? t.textContent + ' · ' : '') + 'Mohamed Ewis');
        var bar = $('.progress', view); view.onscroll = function () { progress(view, bar); };
        var close = $('.cb-close', view); if (close) close.focus({ preventScroll: true });
        var slug = file.getAttribute('data-slug');
        /* the address bar shows the project's own address (not #work-...), so a reload opens the project page straight away
           instead of loading the home page first */
        var own = new URL(url).pathname;
        try { if (!opened) history.pushState({ ewisView: slug }, '', own); else history.replaceState({ ewisView: slug }, '', own); } catch (e) {}
        opened = true;
      }).catch(function () { location.href = url; }).then(function () { var l = $('#vload'); if (l) l.remove(); });
    };
    /* leaving a project: while the project still covers the screen, the page underneath moves straight to where the link
       points (unseen), then the project fades and lifts away to reveal it. Only opacity and transform animate, so it stays smooth */
    var stillT = 0;
    var jumpTo = function (y) {
      y = Math.max(0, y);
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
    };
    var closeProject = function (target) {
      if (view.hidden) return;
      clearTimeout(stillT); root.classList.remove('view-still', 'view-open'); holdScroll(false);
      document.title = 'Mohamed Ewis · Creative/Art Director';
      if (target === 'top') jumpTo(0);
      else if (target) { var el = document.getElementById(target); if (el) jumpTo(el.getBoundingClientRect().top + window.scrollY - (topBar ? topBar.offsetHeight : 0)); }
      var done = function () {
        if (viewLenis) { viewLenis.destroy(); viewLenis = null; }
        view.hidden = true; view.classList.remove('leave'); stopFilms(view); view.innerHTML = '';
        if (!target && returnFocus) returnFocus.focus({ preventScroll: true });
      };
      if (opened) { opened = false; try { history.replaceState(null, '', homePath + (target && target !== 'top' ? '#' + target : '')); } catch (e) {} }
      /* let the page draw once under the still-solid project, then fade the project away */
      if (reduce) done();
      else requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(function () { view.classList.add('leave'); setTimeout(done, 650); }, 30); }); });
    };
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      var a = e.target.closest('a'); if (!a) return;
      if (view.contains(a) && a.hasAttribute('data-close')) {
        e.preventDefault(); var h = a.getAttribute('href').split('#')[1]; closeProject(a.hasAttribute('data-go') ? h : (h === 'work' ? null : h)); return;   /* data-go: always land on the target (the project footer) */
      }
      if (view.contains(a) && a.hasAttribute('data-jump')) {
        e.preventDefault(); var t = view.querySelector(a.getAttribute('href')); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return;
      }
      if (isProjectHref(a)) { e.preventDefault(); openProject(a.href, !view.hidden); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !view.hidden && (!lb || lb.hidden)) closeProject(); });
    window.addEventListener('popstate', function () {
      if (isWorkPath(location.pathname)) { if (view.hidden) openProject(location.href); return; }   /* forward button back into a project */
      if (!view.hidden && !/^#work-/.test(location.hash)) { opened = false; closeProject(); }
    });
    /* deep link: index.html#work-gorillaz */
    var m = location.hash.match(/^#work-([\w-]+)$/);
    if (m) { var link = $('a[href*="/work/' + m[1] + '/"], a[href*="work/' + m[1] + '/"]'); if (link) openProject(link.href); }
  }

  /* personal: focus carousel. The centre photo is large; every other photo is one smaller size and fades step by step
     with distance, all in colour and sharp (client feedback round 2: no blur, no black and white, just a fade, like
     Framer's "3D Scale Carousel"). Clicking a photo glides it to the centre (sizes and fade blend on the way); the arrow keys also work. No drag or wheel control, so
     scrolling over the section always scrolls the page. */
  var fc = $('#fc');
  if (fc) {
    var its = $$('.fc-it', fc), trk = $('.fc-track', fc), N = its.length;
    var pos = 0, target = 0, running = false, lastShown = -1;
    var OPAC = [1, 0.85, 0.62, 0.45, 0.3, 0.12];
    var wrap = function (d) { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var dims = function () {
      var W = trk.clientWidth, ph = window.innerWidth < 760;
      var base = ph ? Math.min(W * 0.54, 300) : Math.min(400, Math.max(200, W * 0.28));
      var cw = base * 0.75;   /* the centre photo is a quarter smaller than the size the side photos are worked out from */
      var gap = base * 0.055, sw = base * 0.4, side = Math.min(3, Math.floor((N - 1) / 2));
      if (!ph && side >= 3) {   /* (only with 7 or more photos; fewer stay close together) fill the row to both edges: side photos between 30% and 50% of the base size, spacing takes the rest */
        var room = W / 2 - cw / 2;
        sw = Math.max(base * 0.3, Math.min(base * 0.5, (room - side * gap) / side));
        gap = Math.max(gap, (room - side * sw) / side);
      }
      return { cw: cw, ch: cw * 4 / 3, sw: sw, sh: sw * 4 / 3, gap: gap };
    };
    var D = dims();
    var render = function () {
      its.forEach(function (el, i) {
        var d = wrap(i - pos), a = Math.abs(d), t = Math.min(1, a);
        var w = lerp(D.cw, D.sw, t), h = lerp(D.ch, D.sh, t);
        var near = D.cw / 2 + D.gap + D.sw / 2;
        var x = a <= 1 ? a * near : near + (a - 1) * (D.sw + D.gap);
        var k = Math.min(5, Math.floor(a)), f = a - Math.floor(a), op = a >= 5 ? Math.max(0, 0.12 - (a - 5) * 0.15) : lerp(OPAC[k], OPAC[Math.min(5, k + 1)], f);
        if (N > 2 && N % 2 === 0) op *= Math.max(0, Math.min(1, N / 2 - a));   /* an even number of photos: the one farthest away has no partner on the other side, so it fades out and both sides stay equal */
        el.style.width = w.toFixed(1) + 'px'; el.style.height = h.toFixed(1) + 'px';
        el.style.transform = 'translate3d(' + ((d < 0 ? -x : x) - w / 2).toFixed(1) + 'px,' + (-h / 2).toFixed(1) + 'px,0)';
        el.style.opacity = op.toFixed(3); el.style.zIndex = String(100 - Math.round(a * 10));
        el.style.visibility = op < 0.01 && el !== document.activeElement ? 'hidden' : '';   /* (hiding the focused one would stop the arrow keys) */
      });
      var cur = ((Math.round(pos) % N) + N) % N;
      if (cur !== lastShown) {
        lastShown = cur;
        its.forEach(function (el, i) { var on = i === cur; el.classList.toggle('on', on); el.setAttribute('aria-current', on ? 'true' : 'false'); el.tabIndex = on ? 0 : -1; });
        var cap = $('.fc-cap', fc), on = its[cur];
        if (cap && on) {
          var ct = $('.fc-t', cap), ci = $('.fc-i', cap), nt = on.dataset.title || '', ni = on.dataset.info || '';
          if (ct.textContent !== nt || ci.textContent !== ni) {
            cap.classList.add('swap');
            setTimeout(function () { ct.textContent = nt; ci.textContent = ni; cap.classList.remove('swap'); }, ct.textContent ? 160 : 0);
          }
        }
      }
    };
    /* eased glide to the target photo: about 0.65s for one step, a little longer for far photos */
    var from = 0, t0 = 0, dur = 650;
    var ease = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
    var tick = function (now) {
      var k = Math.min(1, (now - t0) / dur); pos = from + (target - from) * ease(k);
      render();
      if (k < 1) requestAnimationFrame(tick); else { pos = target; running = false; }
    };
    var kick = function () {
      from = pos; t0 = performance.now(); dur = Math.min(1100, 650 + 110 * (Math.abs(target - from) - 1));
      if (!running) { running = true; requestAnimationFrame(tick); }
    };
    var goTo = function (i) {   /* go to photo i the short way round */
      target = Math.round(pos + wrap(i - pos)); kick();
    };
    var step = function (n) { target = Math.round(target) + n; kick(); };
    its.forEach(function (el, i) { el.addEventListener('click', function () { goTo(i); }); });
    fc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    var size = function () { trk.style.height = (D.ch + 8) + 'px'; fc.style.setProperty('--cw', Math.min(trk.clientWidth, Math.max(D.cw, 300)) + 'px'); };   /* the caption keeps room for one line under the smaller photo */
    onResize(function () { D = dims(); size(); render(); });
    size(); render();
  }

  /* Let's Work Together: a touch screen has no pointer to open it, so it opens when it comes into view and closes again after */
  var bigTalk = $('.talk a.big');
  if (bigTalk && touchUI && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { bigTalk.classList.toggle('open', e.isIntersecting); }); }, { rootMargin: '0px 0px -22% 0px', threshold: 1 }).observe(bigTalk);

  /* pin-board drifts with the cursor */
  var board = $('#board');
  if (board && !reduce) {
    var pins = $$('.pin', board);
    board.addEventListener('mousemove', function (e) {
      var b = board.getBoundingClientRect(), dx = (e.clientX - b.left) / b.width - 0.5, dy = (e.clientY - b.top) / b.height - 0.5;
      pins.forEach(function (el) {
        var d = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 1;
        el.style.setProperty('--tx', (dx * -36 * d) + 'px'); el.style.setProperty('--ty', (dy * -28 * d) + 'px'); el.style.setProperty('--rr', (dx * 5 * d) + 'deg');
      });
    });
    board.addEventListener('mouseleave', function () { pins.forEach(function (el) { el.style.removeProperty('--tx'); el.style.removeProperty('--ty'); el.style.removeProperty('--rr'); }); });
  }

  /* CV timeline: clips jump to chapters, typed command */
  $$('.clip').forEach(function (c) {
    c.addEventListener('click', function () {
      var t = document.getElementById(c.dataset.k); if (!t) return;
      t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); setCur(c.dataset.k);
    });
  });
  function setCur(k) {
    $$('.clip').forEach(function (c) { c.classList.toggle('cur', c.dataset.k === k); });
    $$('.entry').forEach(function (a) { a.classList.toggle('cur', a.id === k); });
  }
  $$('.entry').forEach(function (a) { a.addEventListener('mouseenter', function () { setCur(a.id); }); });
  var cmd = $('.cmd');
  if (cmd) {
    var full = cmd.dataset.cmd, out = $('.typed', cmd), at = full.indexOf(':');
    var paint = function (s) { out.innerHTML = ''; var b = document.createElement('b'); b.textContent = s.slice(0, Math.min(s.length, at)); out.appendChild(b); out.appendChild(document.createTextNode(s.slice(at))); };
    if (reduce || !('IntersectionObserver' in window)) paint(full);
    else {
      /* types while the line is on screen; the replay every 6 s only happens while it is visible */
      var i = 0, seen = false, typing = false;
      var type = function () { typing = true; paint(full.slice(0, i)); i++; if (i <= full.length) setTimeout(type, 38); else { typing = false; setTimeout(function () { if (seen) { i = 0; type(); } }, 6000); } };
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen && !typing && i === 0) type(); else if (seen && !typing && i > full.length) { i = 0; type(); } }).observe(cmd);
    }
  }

  /* looping animations (REC dots, CV caret and play-head) pause while their section is off screen */
  if ('IntersectionObserver' in window) {
    var aio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('anim-off', !e.isIntersecting); }); });
    $$('#films, #cv').forEach(function (s) { aio.observe(s); });
  }


  /* copy buttons */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.copy-b'); if (!b) return;
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1400); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.v).then(done, function () {});
  });

  /* gentle reveal: content is visible without JS; only lifts items that start below the fold */
  if (!reduce && !touchUI && 'IntersectionObserver' in window) {
    root.classList.add('js-motion');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('pre'); io.unobserve(e.target); } }); }, { threshold: 0.12 });
    $$('.rv').forEach(function (el) { if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('pre'); io.observe(el); } });
  }

  /* case studies: each block fades and rises into place as it scrolls in, images unveil from the top and the full-width strip
     wipes in from the left, the big headline slides up out of a mask. On phones only where the project asks for it (motion_phone) */
  function csReveal(scope) {
    csPreload(scope);
    watchCards(scope);
    if (reduce || (touchUI && !scope.querySelector('.cs-phone-too')) || !('IntersectionObserver' in window)) return;
    /* a block plays in once 12% of it is on screen, but never later than when about a tenth of the screen of it shows:
       tall pictures (STEM Racing's on its black page) otherwise left a long stretch of empty black first */
    var ths = []; for (var k = 0; k <= 12; k++) ths.push(k / 100);
    var cb = scope.querySelector('.cs-body');
    var quick = cb && /(^|\s)cs-m-/.test(cb.className);   /* a chosen motion starts once a little of the picture shows, so its movement is seen */
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && e.boundingClientRect.height > 1 && (quick ? e.intersectionRect.height >= innerHeight * 0.18 || e.intersectionRatio >= 0.12 : e.intersectionRatio >= 0.12 || e.intersectionRect.height >= innerHeight * 0.1)) { e.target.classList.add('cs-in'); o.unobserve(e.target); }
      });
    }, { threshold: ths });
    var mix = /(^|\s)cs-m-mix(\s|$)/.test(cb && cb.className);   /* mix: five small ways, one after another */
    var nv = 0;   /* with a chosen motion, the pictures take turns among four ways of arriving, in this order: rise, curtains, from the right, from the bottom */
    scope.querySelectorAll('.cs-intro, .cs-img, .cs-text, .cs-pair figure, .cs-hl, .cs-st, .cs-split figure, .cs-pn figure, .cs-pt, .cs-ft, .mz').forEach(function (el) {
      var im = el.querySelector('img');   /* once a picture has loaded and has its size, look again whether it is on screen */
      if (im && !im.complete) im.addEventListener('load', function () { if (!el.classList.contains('cs-in')) { o.unobserve(el); o.observe(el); } }, { once: true });
      el.classList.add('cs-rv'); if (quick && el.querySelector('img')) el.classList.add('cs-v' + (mix ? nv++ % 5 : [0, 2, 1, 3][nv++ % 4])); o.observe(el);
    });
  }
  /* phones have no hover: the cards of a cut-out picture (.cs-pcs) lift one after another the first time it is well on
     screen, and a tap lifts the card that was touched */
  function watchCards(scope) {
    if (reduce || !touchUI || !('IntersectionObserver' in window)) return;
    [].forEach.call(scope.querySelectorAll('.cs-pcs'), function (fig) {
      var cards = [].slice.call(fig.querySelectorAll('.pc'));
      var lift = function (c, ms) { clearTimeout(c._t); c.classList.add('lift'); c._t = setTimeout(function () { c.classList.remove('lift'); }, ms); };
      fig.addEventListener('click', function (e) { var c = e.target.closest('.pc'); if (c) lift(c, 900); });
      var o = new IntersectionObserver(function (es) {
        if (!es.some(function (e) { return e.isIntersecting; })) return;
        o.disconnect();
        cards.forEach(function (c, i) { setTimeout(function () { lift(c, 520); }, (fig.classList.contains('cs-rv') ? 1900 : 300) + i * 230); });
      }, { threshold: 0.6 });
      o.observe(fig);
    });
  }
  /* case studies: the pictures are fetched one after another from the top as soon as the page opens, rather than only
     when the reader scrolls near each one, so they are there by the time they play in */
  function csPreload(scope) {
    var imgs = [].slice.call(scope.querySelectorAll('.cs-img img, .cs-pair img, .cs-split img, .cs-board img, .mz img, .cs-pn img')), i = 0;
    var next = function () {
      var im = imgs[i++]; if (!im) return;
      im.loading = 'eager';
      if (im.complete) next(); else { im.addEventListener('load', next, { once: true }); im.addEventListener('error', next, { once: true }); }
    };
    /* phones: three at a time, so the photos stay ahead of the reader on a slower connection */
    setTimeout(function () { for (var n = touchUI ? 3 : 1; n--;) next(); }, 150);
  }
  if ($('.proj .cs-head')) csReveal(document);

  /* moving between pages: browsers with cross-page view transitions animate it from site.css; the others get a short
     fade-out here before the next page loads */
  if (!('onpagereveal' in window) && !reduce) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      var a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
      if (u.origin !== location.origin || u.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '')) return;
      if (/\/admin\//.test(u.pathname)) return;
      e.preventDefault(); root.classList.add('page-out');
      setTimeout(function () { location.href = u.href; }, 340);
    });
    window.addEventListener('pageshow', function () { root.classList.remove('page-out'); });
  }
})();
