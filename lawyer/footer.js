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
 * SHARED FOOTER COMPONENT
 * Injects the site footer HTML into .site-footer on every page.
 */
(function () {
  var footer = document.querySelector('.site-footer');
  if (!footer) return;

  footer.innerHTML =
    '<div class="footer-top">' +
      '<div class="footer-brand">' +
        '<a href="index.html" class="logo">' +
          '<span class="logo-icon footer-logo-icon" id="footerLogoIcon"></span>' +
          '<div class="logo-text">' +
            '<div class="logo-name">Пономаренко Вікторія</div>' +
          '</div>' +
        '</a>' +
      '</div>' +
      '<div class="footer-col">' +
        '<span class="footer-col-label">Навігація</span>' +
        '<a href="index.html">Головна</a>' +
        '<a href="praktyka.html">Практика</a>' +
        '<a href="spravy.html">Справи</a>' +
        '<a href="pro-nas.html">Про нас</a>' +
        '<a href="kontakty.html">Контакти</a>' +
      '</div>' +
      '<div class="footer-col">' +
        '<span class="footer-col-label">Зв\'язок</span>' +
        '<a href="#">Telegram</a>' +
        '<a href="#">WhatsApp</a>' +
        '<a href="#">Email</a>' +
      '</div>' +
      '<div class="footer-col">' +
        '<span class="footer-col-label">Адреса</span>' +
        '<a href="https://maps.google.com/?q=Павлоград+вул.+Промислова+6" target="_blank" rel="noopener noreferrer">м. Павлоград, вул. Промислова, 6, 1А</a>' +
        '<a href="https://maps.google.com/?q=Павлоград+вул.+Промислова+6" target="_blank" rel="noopener noreferrer">офіс 4, 1 поверх</a>' +
      '</div>' +
      '<div class="footer-col">' +
        '<span class="footer-col-label">Години</span>' +
        '<span>Пн &mdash; Пт<br>9:00 &mdash; 18:00</span>' +
        '<span style="margin-top:8px">Сб &mdash; Нд<br>за домовленістю</span>' +
      '</div>' +
    '</div>' +
    '<div class="footer-big-word" id="footerBigWord">' +
      '<span class="fbw-letter" style="--i:0">А</span>' +
      '<span class="fbw-letter" style="--i:1">Д</span>' +
      '<span class="fbw-letter" style="--i:2">В</span>' +
      '<span class="fbw-letter" style="--i:3">О</span>' +
      '<span class="fbw-letter" style="--i:4">К</span>' +
      '<span class="fbw-letter" style="--i:5">А</span>' +
      '<span class="fbw-letter" style="--i:6">Т</span>' +
    '</div>';

  // Animated Lottie logo (scales-of-justice icon) in the footer.
  if (window.initScaleLogo) window.initScaleLogo('footerLogoIcon');
})();
