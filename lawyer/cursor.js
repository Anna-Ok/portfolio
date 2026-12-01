/**
 * CUSTOM HAND CURSOR
 * Щоб замінити на власний малюнок — змінити вміст змінної SVG нижче
 * або замінити на: el.innerHTML = '<img src="my-cursor.png" width="32" />';
 * Hotspot (вершина вказівного пальця) зараз: x=11, y=0
 *
 * On mobile/tablet (≤1024px) no custom cursor should render at all, so this
 * bails out before creating the element or attaching any listeners —
 * matches the same breakpoint spin-cursor.js and mobile-nav.css use.
 */
(function () {
  if (window.matchMedia('(max-width: 1024px)').matches) return;

  /* ── Елемент курсора ── */
  var el = document.createElement('div');
  el.id  = 'hand-cursor';
  el.style.cssText =
    'position:fixed;top:0;left:0;pointer-events:none;z-index:99999;' +
    'opacity:0;transition:opacity 0.12s ease;will-change:transform;';
  el.style.width  = '10px';
  el.style.height = '10px';
  el.style.background = '#111';
  el.style.borderRadius = '50%';
  document.body.appendChild(el);

  /* hotspot — центр точки */
  var HOT_X = 5, HOT_Y = 5;

  /* ── Слідкуємо за мишею ── */
  document.addEventListener('mousemove', function (e) {
    el.style.transform =
      'translate(' + (e.clientX - HOT_X) + 'px,' + (e.clientY - HOT_Y) + 'px)';
  });

  /* ── Визначаємо чи фон темний ── */
  function isDarkBg(target) {
    var node = target;
    while (node && node !== document.body) {
      var bg = window.getComputedStyle(node).backgroundColor;
      var m  = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        var r = +m[1], g = +m[2], b = +m[3];
        // пропускаємо прозорий
        if (!(r === 0 && g === 0 && b === 0 && bg.indexOf('rgba') === 0 &&
              parseFloat(bg.split(',')[3]) === 0)) {
          // відносна яскравість (перцептивна)
          var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          if (lum < 100) return true;
          if (lum >= 100) return false;
        }
      }
      node = node.parentElement;
    }
    return false;
  }

  /* ── Показуємо на інтерактивних елементах ── */
  var SEL = 'a, button, .filter-btn, .nav-cta, .cta-btn, .messenger-btn, .submit-btn';

  document.addEventListener('mouseover', function (e) {
    var t = e.target.closest(SEL);
    if (t) {
      el.style.background = isDarkBg(t) ? '#fff' : '#111';
      el.style.opacity = '1';
      document.body.style.cursor = 'none';
      document.body.classList.add('cursor-dot');
    }
  });
  document.addEventListener('mouseout', function (e) {
    var to = e.relatedTarget;
    if (!to || !to.closest(SEL)) {
      el.style.opacity = '0';
      document.body.style.cursor = '';
      document.body.classList.remove('cursor-dot');
    }
  });

})();
