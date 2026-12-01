/**
 * STICKY NAV  +  DARK/LIGHT THEME DETECTION
 * Scroll down → compact (logo-icon + cta only, text slides up)
 * Scroll up   → full nav
 * Auto-detects dark section under nav → switches to white palette
 */
(function () {
  var nav = document.querySelector('.nav');
  if (!nav) return;

  var lastY   = 0;
  var ticking = false;
  var THRESHOLD = 60;

  /* ── Continuous compact/expand animation ──
     The nav's own size/position NEVER changes — no padding animation, so
     nothing about the bar moves toward the top edge of the screen. The
     only thing "compact" does is fade the middle nav-links + logo text
     out/in, driven every animation frame by a persistent lerp toward
     whichever target the current .nav--compact class implies (instead of
     a CSS transition, which gets torn down and restarted from scratch on
     every class toggle — combined with the scroll-direction hysteresis
     below, which can flip the class several times in quick succession
     during real scrolling, that produced visible flicker). A single
     persistent lerp loop can't "restart"; it just smoothly re-aims at
     whatever the current target is. */
  var PROGRESS_EASE   = 0.18;
  var compactProgress = 0; /* 0 = fully expanded, 1 = fully compact */

  function animNav() {
    var target = nav.classList.contains('nav--compact') ? 1 : 0;
    compactProgress += (target - compactProgress) * PROGRESS_EASE;
    if (Math.abs(target - compactProgress) < 0.002) compactProgress = target;

    var op   = 1 - compactProgress;
    var fade = compactProgress > 0.5;
    var lis  = nav.querySelectorAll('.nav-links li:not(:last-child)');
    for (var i = 0; i < lis.length; i++) {
      lis[i].style.opacity       = op;
      lis[i].style.pointerEvents = fade ? 'none' : '';
    }
    var logoName = nav.querySelector('.logo-name');
    if (logoName) {
      logoName.style.opacity       = op;
      logoName.style.pointerEvents = fade ? 'none' : '';
    }

    requestAnimationFrame(animNav);
  }
  requestAnimationFrame(animNav);

  /* ── Peek through the nav to detect background colour ── */
  function isDarkUnderNav() {
    var navH = nav.offsetHeight;
    /* Temporarily remove pointer-events so elementFromPoint goes through the nav */
    nav.style.pointerEvents = 'none';
    var el = document.elementFromPoint(window.innerWidth / 2, navH + 4);
    nav.style.pointerEvents = '';

    /* Skip page-transition overlay — its panels are position:absolute children
       of the fixed wrapper, so we check closest() for the data attribute. */
    if (el && el.closest('[data-nav-ignore]')) return false;

    var node = el;
    while (node && node !== document.documentElement) {
      var bg = window.getComputedStyle(node).backgroundColor;
      var m  = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
      if (m) {
        var a = m[4] !== undefined ? parseFloat(m[4]) : 1;
        if (a > 0.1) {
          var lum = 0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3];
          return lum < 128;
        }
      }
      node = node.parentElement;
    }
    return false;
  }

  function update() {
    var y = window.scrollY || window.pageYOffset || 0;

    /* ── Compact logic ── */
    if (y < THRESHOLD) {
      nav.classList.remove('nav--compact', 'nav--scrolled');
    } else if (y > lastY + 2) {
      nav.classList.add('nav--compact', 'nav--scrolled');
    } else if (y < lastY - 2) {
      nav.classList.remove('nav--compact');
      nav.classList.add('nav--scrolled');
    }

    /* ── Theme logic ── */
    nav.classList.toggle('nav--on-dark', isDarkUnderNav());

    lastY   = y;
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });

  update();
  /* Fallback re-check after transition overlay finishes sliding out (~1 s) */
  setTimeout(update, 1100);
})();

/* ── Mobile hamburger menu ── */
(function () {
  // Wait for header.js to inject nav (it runs synchronously before nav.js)
  var hamburger = document.getElementById('navHamburger');
  if (!hamburger) return;

  var links = [
    { href: 'index.html',    label: 'Головна' },
    { href: 'praktyka.html', label: 'Практика' },
    { href: 'spravy.html',   label: 'Справи' },
    { href: 'pro-nas.html',  label: 'Про нас' },
    { href: 'kontakty.html', label: 'Контакти' },
  ];

  var page = window.location.pathname.split('/').pop() || 'index.html';

  var overlay = document.createElement('div');
  overlay.className = 'nav-mobile-overlay';
  overlay.id = 'navMobileOverlay';

  links.forEach(function (l) {
    var a = document.createElement('a');
    a.href = l.href;
    a.textContent = l.label;
    if (l.href === page) a.className = 'active';
    overlay.appendChild(a);
  });

  var cta = document.createElement('a');
  cta.href = 'kontakty.html';
  cta.className = 'nav-cta';
  cta.textContent = 'Отримати консультацію';
  overlay.appendChild(cta);

  document.body.appendChild(overlay);

  function openMenu() {
    overlay.classList.add('open');
    hamburger.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    overlay.classList.remove('open');
    hamburger.classList.remove('open');
    document.body.style.overflow = '';
  }

  hamburger.addEventListener('click', function () {
    overlay.classList.contains('open') ? closeMenu() : openMenu();
  });

  overlay.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', closeMenu);
  });
})();
