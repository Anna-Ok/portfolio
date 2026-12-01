/**
 * SPINNING CURSOR — subpages
 * Adds the rotating dashes circle that follows the mouse.
 * Hides automatically when cursor.js activates the dot (body.cursor-dot),
 * and never renders at all on mobile/tablet (≤1024px) — matches the
 * breakpoint mobile-nav.css uses to force the native cursor back on touch
 * devices, so this bails out before creating any elements or listeners there.
 */
(function () {
  if (window.matchMedia('(max-width: 1024px)').matches) return;

  /* ── CSS ── */
  var style = document.createElement('style');
  style.textContent =
    '*, *::before, *::after { cursor: none !important; }' +
    '#cursor {' +
    '  position: fixed; z-index: 10000; pointer-events: none;' +
    '  left: 0; top: 0; transform: translate(-50%,-50%);' +
    '  mix-blend-mode: difference;' +
    '  transition: opacity 0.2s ease;' +
    '}' +
    '.c-spin-wrap {' +
    '  width: 34.5px; height: 34.5px;' +
    '  animation: cspin 4.5s linear infinite;' +
    '}' +
    '.c-spin-wrap img { width: 100%; height: 100%; display: block; filter: invert(1); }' +
    'body.cursor-dot #cursor { opacity: 0; }' +
    '@keyframes cspin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }';
  document.head.appendChild(style);

  /* ── Element ── */
  var el   = document.createElement('div');
  el.id    = 'cursor';
  var wrap = document.createElement('div');
  wrap.className = 'c-spin-wrap';
  var img  = document.createElement('img');
  img.src  = 'https://res.cloudinary.com/dbvoxbebo/image/upload/v1787685258/Vector_bnbxtk.svg';
  img.alt  = '';
  wrap.appendChild(img);
  el.appendChild(wrap);
  document.body.appendChild(el);

  /* ── Smooth follow ── */
  var cx = -300, cy = -300, tx = -300, ty = -300;
  function tick() {
    cx += (tx - cx) * 0.18;
    cy += (ty - cy) * 0.18;
    el.style.left = cx + 'px';
    el.style.top  = cy + 'px';
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.addEventListener('mousemove', function (e) {
    tx = e.clientX;
    ty = e.clientY;
  });
})();
