(function () {
  var N    = 5;      // кількість смуг
  var DUR  = 0.58;   // тривалість однієї смуги (сек)
  var STAG = 68;     // затримка між смугами (мс)

  /* ── Overlay ── */
  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;';
  ov.setAttribute('data-nav-ignore', '1'); /* nav.js skips this overlay in colour detection */

  var panels = [];
  for (var i = 0; i < N; i++) {
    var p = document.createElement('div');
    var h = 100 / N;
    /* Each panel's top/height is computed independently from vh, and the
       browser rounds each to a device pixel separately — on many viewport
       heights that rounding doesn't line up between adjacent panels, leaving
       a 1px hairline gap at the seam where the lighter page background peeks
       through. That's the "gap between the lines" during reload. Overlap
       each panel by 1px on both edges so seams always cover, regardless of
       rounding. */
    p.style.cssText =
      'position:absolute;left:0;width:100%;' +
      'height:calc(' + h + 'vh + 2px);top:calc(' + (i * h) + 'vh - 1px);' +
      'background:#111;will-change:transform;transform:translateX(-110%);';
    ov.appendChild(p);
    panels.push(p);
  }
  document.body.appendChild(ov);

  function ease(p, i, delay0) {
    p.style.transition =
      'transform ' + DUR + 's cubic-bezier(0.76,0,0.24,1) ' +
      (delay0 + i * STAG) + 'ms';
  }

  /* Смуги закривають екран (зліва → центр) */
  function coverIn(cb) {
    ov.style.pointerEvents = 'all';
    /* Скинути на ліву позицію без анімації, щоб завжди летіли зліва */
    panels.forEach(function (p) {
      p.style.transition = 'none';
      p.style.transform = 'translateX(-110%)';
    });
    /* Форсувати reflow, потім запустити анімацію */
    ov.getBoundingClientRect();
    panels.forEach(function (p, i) {
      ease(p, i, 0);
      p.style.transform = 'translateX(0)';
    });
    setTimeout(cb, DUR * 1000 + (N - 1) * STAG + 80);
  }

  /* Смуги відкривають екран (центр → вправо) */
  function coverOut() {
    panels.forEach(function (p, i) {
      ease(p, i, 30);
      p.style.transform = 'translateX(110%)';
    });
    setTimeout(function () {
      ov.style.pointerEvents = 'none';
    }, DUR * 1000 + (N - 1) * STAG + 120);
  }

  /* ── Перехоплення кліків по посиланнях ── */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href[0] === '#' || /^(mailto|tel|http|https):/.test(href)) return;
    e.preventDefault();
    sessionStorage.setItem('pgt', '1');
    coverIn(function () { location.href = href; });
  });

  /* ── Відкриття нової сторінки ── */
  if (sessionStorage.getItem('pgt')) {
    sessionStorage.removeItem('pgt');
    /* Миттєво накрити */
    panels.forEach(function (p) {
      p.style.transition = 'none';
      p.style.transform = 'translateX(0)';
    });
    ov.style.pointerEvents = 'all';

    /* Чекаємо шрифти — щоб текст не "стрибав" під час відкриття.
       Якщо через 350 мс шрифти ще не готові — відкриваємо все одно. */
    var _done = false;
    function _startOut() {
      if (_done) return;
      _done = true;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { coverOut(); });
      });
    }
    var _fb = setTimeout(_startOut, 350);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { clearTimeout(_fb); _startOut(); });
    }
  }
})();
