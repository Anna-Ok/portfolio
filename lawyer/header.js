/**
 * SHARED SCALE-LOGO LOADER
 * Loads lottie.min.js + scale-logo-data.js once (order-independent —
 * header.js and footer.js may run in either order) and renders the
 * animation into any element id passed to window.initScaleLogo(id).
 */
if (!window.initScaleLogo) {
  (function () {
    var pending = [];

    function renderPending() {
      if (typeof lottie === 'undefined' || typeof SCALE_LOGO_DATA === 'undefined') return;
      pending.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el || el.__scaleLogoInit) return;
        el.__scaleLogoInit = true;
        lottie.loadAnimation({
          container: el,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          animationData: SCALE_LOGO_DATA
        });
      });
    }

    function loadScript(src) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = renderPending;
      document.head.appendChild(s);
    }

    window.initScaleLogo = function (id) {
      pending.push(id);
      if (typeof lottie === 'undefined' && !window.__lottieLoading) {
        window.__lottieLoading = true;
        loadScript('lottie.min.js');
      }
      if (typeof SCALE_LOGO_DATA === 'undefined' && !window.__scaleDataLoading) {
        window.__scaleDataLoading = true;
        loadScript('scale-logo-data.js');
      }
      renderPending();
    };
  })();
}

/**
 * SHARED NAV COMPONENT
 * Rebuilds the .nav element with unified HTML on every page.
 * Sets the active link based on the current filename.
 */
(function () {
  var nav = document.querySelector('.nav');
  if (!nav) return;

  var page = window.location.pathname.split('/').pop() || 'index.html';
  if (!page) page = 'index.html';

  var links = [
    { href: 'index.html',    label: 'Головна' },
    { href: 'praktyka.html', label: 'Практика' },
    { href: 'spravy.html',   label: 'Справи' },
    { href: 'pro-nas.html',  label: 'Про нас' },
    { href: 'kontakty.html', label: 'Контакти' },
  ];

  var lis = links.map(function (l) {
    var cls = l.href === page ? ' class="active"' : '';
    return '<li><a href="' + l.href + '"' + cls + '>' + l.label + '</a></li>';
  }).join('');

  nav.innerHTML =
    '<a href="index.html" class="logo">' +
      '<span class="logo-icon" id="logoIcon"></span>' +
      '<div class="logo-name">Пономаренко Вікторія</div>' +
    '</a>' +
    '<ul class="nav-links">' +
      lis +
      '<li><a href="kontakty.html" class="nav-cta">Отримати консультацію</a></li>' +
    '</ul>' +
    '<button class="nav-hamburger" id="navHamburger" aria-label="Меню">' +
      '<span></span><span></span><span></span>' +
    '</button>';

  // Animated Lottie logo (scales-of-justice icon) in the nav.
  if (window.initScaleLogo) window.initScaleLogo('logoIcon');
})();
