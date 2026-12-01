(function () {
  var ctx = null;

  function getCtx() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
    }
    return ctx;
  }

  function play() {
    var ac = getCtx();
    if (!ac) return;
    try {
      var resume = ac.state !== 'running' ? ac.resume() : Promise.resolve();
      resume.then(function () {
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.connect(g);
        g.connect(ac.destination);
        o.type = 'sine';
        o.frequency.setValueAtTime(1000, ac.currentTime);
        o.frequency.exponentialRampToValueAtTime(400, ac.currentTime + 0.07);
        g.gain.setValueAtTime(0.15, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.09);
        o.start(ac.currentTime);
        o.stop(ac.currentTime + 0.1);
      });
    } catch(e) {}
  }

  var SEL = 'a, button, .btn-pill, .cta-outline-btn, .hero-mobile-btn, ' +
            '.nav-link, .faq-item, .pcard, .svc-card, [role="button"]';

  /* Desktop: hover */
  var last = null;
  document.addEventListener('mouseover', function (e) {
    var el = e.target.closest(SEL);
    if (el && el !== last) { last = el; play(); }
  }, { passive: true });
  document.addEventListener('mouseout', function (e) {
    if (e.target.closest(SEL)) last = null;
  }, { passive: true });

  /* Mobile: touch */
  document.addEventListener('touchstart', function (e) {
    if (e.target.closest(SEL)) play();
  }, { passive: true });
})();
