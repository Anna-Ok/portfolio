/**
 * SMOOTH SCROLL via Lenis
 * https://github.com/darkroomengineering/lenis
 */
(function () {
  /* Prevent CSS scroll-behavior from conflicting with Lenis */
  var style = document.createElement('style');
  style.textContent = 'html.lenis,html.lenis body{height:auto}.lenis.lenis-smooth{scroll-behavior:auto!important}.lenis.lenis-smooth [data-lenis-prevent]{overscroll-behavior:contain}.lenis.lenis-stopped{overflow:hidden}';
  document.head.appendChild(style);

  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.14/dist/lenis.min.js';
  s.onload = function () {
    var lenis = new Lenis({
      lerp: 0.1,          /* smoothness — 0.1 is balanced, raise to 0.15 for snappier */
      smoothWheel: true,
      syncTouch: false,   /* native touch scroll on mobile — no lag */
      prevent: function (node) {
        /* Let overflow-scroll containers scroll natively (modals, custom scrollbars) */
        return node.dataset.lenisPrevent !== undefined;
      },
    });

    window._lenis = lenis;

    /* Single RAF loop — approach.js and other scroll listeners fire off native events.
       Was starting unconditionally on page load, which meant it ran forever from the
       very first frame — even before the user ever touched the page. That's exactly
       the kind of perpetual "something is always animating" activity that stops
       Lighthouse's automated (no-interaction) page-load trace from ever detecting
       the page as settled, inflating LCP hugely even though nothing is actually wrong
       with any real resource load. Now it only starts once the user actually begins
       scrolling (wheel/touch/keyboard) — Lenis's own wheel/touch listeners are already
       attached via the constructor above, so the first scroll input is still captured
       and smoothed from frame one; nothing is lost for real visitors. */
    var rafStarted = false;
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    function startRaf() {
      if (rafStarted) return;
      rafStarted = true;
      requestAnimationFrame(raf);
    }
    ['wheel', 'touchstart', 'keydown'].forEach(function (evt) {
      window.addEventListener(evt, startRaf, { passive: true, once: true });
    });
  };
  document.head.appendChild(s);
})();
