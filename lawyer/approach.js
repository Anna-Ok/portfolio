(function () {
  var scene  = document.getElementById('apScene');
  var sticky = document.getElementById('apSticky');
  var strip  = document.getElementById('apPhotosStrip');
  if (!scene || !sticky || !strip) return;

  var cards  = Array.prototype.slice.call(sticky.querySelectorAll('.ap-card'));
  var photos = Array.prototype.slice.call(strip.querySelectorAll('.ap-photo'));
  var imgs   = Array.prototype.slice.call(strip.querySelectorAll('img'));
  var N      = photos.length;   /* 5 */
  var ticking = false;
  /* This whole scroll-jacking rig (sticky pin + translated photo strip)
     only exists as a layout at widths > 1024px — the ≤1024px CSS turns
     .ap-scene back into a normal, short, non-sticky block (.ap-scene
     {height:auto}, .ap-sticky{position:static}) and force-shows all
     cards instead. Below, this same listener was still running its
     desktop math against that now-short element, computing a huge/
     wrong "scrolled" value and translating the strip far out of view —
     leaving blank background showing through the photo panel. Gate the
     transform work to the desktop layout only; at ≤1024px just leave
     the strip untransformed so it shows its first photo, static, as the
     simplified tablet/mobile layout intends. */
  var isJackedLayout = window.matchMedia('(min-width: 1025px)');

  /* Scene = 500vh → max scrollable = 400vh (4 × viewport).
     Photos are square (aspect-ratio 1/1), so photoH = right-panel width.
     Strip travels (N-1) × photoH over 400vh of scroll.

     Parallax: img is 140 % tall (CSS) → 40 % overflow, kept in sync via
     IMG_OVERFLOW below. Center offset = −20 % of photoH (half the
     overflow). Coef cap scaled down proportionally from the old 100%-
     overflow value (0.4) to match — was reading as an overly strong,
     zoomed-in effect at the old 200%/0.4 settings.

     Cards appear at:  0px, 133vh, 267vh  (evenly across 400vh).        */
  var IMG_OVERFLOW = 0.4; /* must match (.ap-photo img height% − 100) / 100 */

  function update() {
    if (!isJackedLayout.matches) {
      strip.style.transform = 'none';
      imgs.forEach(function (img) { img.style.transform = 'none'; });
      ticking = false;
      return;
    }

    var rect     = scene.getBoundingClientRect();
    var vh       = window.innerHeight;
    var scrolled = Math.max(0, -rect.top); /* clamp to 0 so initial transforms are always set */

    /* Photo height = actual rendered height (now sized off the panel's
       own width, not vh — see .ap-photo CSS) */
    var photoH   = photos.length ? photos[0].offsetHeight : vh;
    var maxScroll = 3 * vh;                       /* 400vh − 100vh */
    /* Cap the strip's travel at exactly how far it can move while still
       keeping its bottom edge flush with the porthole's bottom (vh) —
       since photoH no longer matches vh, (N-1)*photoH alone could
       overshoot or undershoot, leaving a gap of background showing
       through at the end of the scroll. This guarantees full coverage
       regardless of how tall/short the (width-based) photos end up. */
    var maxTY    = Math.max(0, N * photoH - vh);

    /* ── Strip ── */
    var ty = -scrolled * (maxTY / maxScroll);
    if (ty < -maxTY) ty = -maxTY;
    strip.style.transform = 'translateY(' + ty.toFixed(1) + 'px)';

    /* ── Parallax: each img moves at up to 40 % of scroll in opposite dir ──
       The img is only 200 % tall (i.e. it has exactly ±50 % of photoH of
       vertical headroom around its centered rest position), so a fixed
       0.4 coefficient is only safe when a photo's own on-screen dwell
       window (how far `scrolled` travels while that photo is actually
       within the viewport) is short relative to photoH. On tall/narrow
       viewports (large vh relative to the column-width-driven photoH),
       that dwell window can be long enough that local*0.4 overruns the
       image's headroom, sliding it clean off one edge of its container
       and exposing the flat background behind it — a real "hole" in the
       photo panel (confirmed via getBoundingClientRect: up to ~240px of
       background exposed at 1440×1600).

       Fix: derive, per photo, the actual scrolled-range over which it is
       visible, and scale its coefficient down (never up) just enough that
       local*coef never exceeds the ±(IMG_OVERFLOW/2)*photoH headroom
       across that range. On ordinary desktop ratios this evaluates to the
       full COEF_CAP (no visible change); it only tapers on extreme aspect
       ratios, smoothly, so it never "freezes" against a hard clamp
       mid-scroll. The hard clamp below is kept regardless, as a cheap
       guarantee. */
    var safeHalf = photoH * (IMG_OVERFLOW / 2);
    /* Coefficient cap scaled down from the old 0.4-at-100%-overflow
       baseline, proportional to how much less headroom the image now has
       — keeps the parallax feeling equally "full" relative to the smaller
       crop instead of just getting clamped down harder. */
    var COEF_CAP = 0.4 * IMG_OVERFLOW;
    imgs.forEach(function (img, i) {
      var centerScroll = i * maxScroll / (N - 1);
      var local = scrolled - centerScroll;

      var visStart = maxTY > 0 ? Math.max(0, (i * photoH - vh) * maxScroll / maxTY) : 0;
      var visEnd   = maxTY > 0 ? Math.min(maxScroll, (i + 1) * photoH * maxScroll / maxTY) : maxScroll;
      var maxAbsLocal = Math.max(Math.abs(visStart - centerScroll), Math.abs(visEnd - centerScroll), 1);
      var coef = Math.min(COEF_CAP, safeHalf / maxAbsLocal);

      var imgTY = -safeHalf - local * coef;
      /* Belt-and-braces hard clamp: guarantees the image can never expose
         the background even if the geometry assumptions above are ever
         off (e.g. a future layout tweak, N change, mid-resize timing).
         Bound is now the image's actual overflow (IMG_OVERFLOW*photoH),
         not the old full photoH, since the image is no longer 2x tall. */
      if (imgTY > 0) imgTY = 0;
      if (imgTY < -photoH * IMG_OVERFLOW) imgTY = -photoH * IMG_OVERFLOW;
      img.style.transform = 'translateY(' + imgTY.toFixed(1) + 'px)';
    });

    /* ── Cards: evenly across 400vh ── */
    var step = maxScroll / 3;
    cards.forEach(function (card, i) {
      card.classList.toggle('ap-in', scrolled >= (i === 0 ? 20 : i * step));
    });

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
