/**
 * CHAR HOVER — wave effect on letters
 * Must load AFTER header.js (which rebuilds nav innerHTML)
 * Only runs on devices with real mouse hover — on touch phones/tablets
 * there's no mousemove to drive the wave, so splitting text into spans
 * would just be extra markup with no visual benefit. Leave that text as
 * plain text there.
 */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  function initCharHover(selector) {
    document.querySelectorAll(selector).forEach(function (link) {
      if (link.dataset.ch) return;
      link.dataset.ch = '1';
      var text = link.textContent.trim();
      if (!text) return;
      link.innerHTML = text.split('').map(function (c) {
        return '<span style="display:inline-block;transition:transform 0.38s cubic-bezier(0.16,1,0.3,1)">' +
          (c === ' ' ? '&nbsp;' : c) + '</span>';
      }).join('');
      var spans = Array.from(link.querySelectorAll('span'));
      link.addEventListener('mousemove', function (e) {
        var mx = e.clientX;
        spans.forEach(function (s) {
          var r = s.getBoundingClientRect();
          var dist = Math.abs(mx - (r.left + r.width / 2));
          var lift = Math.max(0, 1 - dist / 52) * 7;
          s.style.transform = lift > 0.1 ? 'translateY(-' + lift.toFixed(1) + 'px)' : '';
        });
      });
      link.addEventListener('mouseleave', function () {
        spans.forEach(function (s) { s.style.transform = ''; });
      });
    });
  }

  /* .oc-all / .oc-all-text excluded — it's a bordered button, not a plain
     text link, so it shouldn't get the letter-wave hover treatment at
     all (only its own CSS hover — the arrow nudging right — applies). */
  initCharHover('.nav-links a:not(.nav-cta), .footer-col a, .cta-btn');
})();
