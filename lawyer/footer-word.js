/**
 * FOOTER WORD — "АДВОКАТ" as scan lines.
 * Hover over a line on a letter → that line waves once and stops.
 * Shows a dot cursor over the canvas.
 */
(function () {
  var TEXT       = 'АДВОКАТ';
  var GAP        = 10;
  var STROKE     = 0.45;
  var COLOR      = '#ffffff';
  var AMP        = 8;     /* peak vertical amplitude px   */
  var FREQ       = 0.06;  /* spatial frequency along line */
  var ANIM_SPEED = 0.022; /* per frame → ~0.7s total       */
  var STEP       = 3;     /* px step for wavy path        */
  var RADIUS     = 13;    /* px to detect nearest line    */

  function init() {
    var wordEl = document.getElementById('footerBigWord');
    if (!wordEl) return;
    var footer = document.getElementById('siteFooter') || wordEl.parentElement;

    /* ── Canvas ── */
    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;';
    wordEl.innerHTML = '';
    wordEl.style.overflow = 'visible';
    wordEl.appendChild(canvas);

    var ctx          = canvas.getContext('2d');
    var lines        = [];
    var letterBounds = [];
    var W = 0, H = 0;

    var hoveredLetter   = -1;
    var lastTriggerLine = -1;
    var mouseY          = -999;
    var lineAnims       = {}; /* lineIndex → t (0..1) */


    /* ── Build scan lines ── */
    function buildLines() {
      W = wordEl.clientWidth || footer.clientWidth || window.innerWidth;
      if (W < 10) W = window.innerWidth;

      var off = document.createElement('canvas');
      off.width = W; off.height = 400;
      var oc = off.getContext('2d');

      var fs = Math.floor(W / 5);
      oc.font = '800 ' + fs + 'px "Geologica", sans-serif';
      var mw = oc.measureText(TEXT).width;
      if (mw > 0) fs = Math.floor(fs * W * 0.995 / mw);
      oc.font = '800 ' + fs + 'px "Geologica", sans-serif';

      letterBounds = [];
      for (var li = 0; li < TEXT.length; li++) {
        letterBounds.push({
          x1: Math.round(oc.measureText(TEXT.substring(0, li)).width),
          x2: Math.round(oc.measureText(TEXT.substring(0, li + 1)).width)
        });
      }

      var m      = oc.measureText(TEXT);
      var ascent = m.actualBoundingBoxAscent  || fs * 0.78;
      var desc   = m.actualBoundingBoxDescent || fs * 0.15;
      H = Math.ceil(ascent + desc) + 6;

      off.width = W; off.height = H;
      oc = off.getContext('2d');
      oc.font = '800 ' + fs + 'px "Geologica", sans-serif';
      oc.fillStyle = '#fff';
      oc.textBaseline = 'alphabetic';
      oc.fillText(TEXT, 0, ascent + 3);

      var px = oc.getImageData(0, 0, W, H).data;
      lines = [];

      for (var y = 1; y < H; y += GAP) {
        var x1 = -1;
        for (var x = 0; x <= W; x++) {
          var a = x < W ? px[(y * W + x) * 4 + 3] : 0;
          if (a > 80) {
            if (x1 < 0) x1 = x;
          } else if (x1 >= 0) {
            var cx  = (x1 + x - 1) / 2;
            var ltr = 0;
            for (var k = 0; k < letterBounds.length; k++) {
              if (cx >= letterBounds[k].x1 && cx < letterBounds[k].x2) { ltr = k; break; }
            }
            lines.push({ x1: x1, x2: x - 1, y: y, letter: ltr });
            x1 = -1;
          }
        }
      }

      canvas.width  = W;
      canvas.height = H;
      lineAnims = {};
      lastTriggerLine = -1;
    }

    /* Find nearest line where mx falls within the segment and my is close */
    function nearestLine(mx, my) {
      var best = -1, bestD = RADIUS;
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        if (mx < l.x1 - 2 || mx > l.x2 + 2) continue; /* not over segment */
        var d = Math.abs(l.y - my);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }

    /* ── Render ── */
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = COLOR;
      ctx.lineWidth   = STROKE;

      /* Advance animations */
      var keys = Object.keys(lineAnims);
      for (var ki = 0; ki < keys.length; ki++) {
        lineAnims[keys[ki]] += ANIM_SPEED;
        if (lineAnims[keys[ki]] >= 1) delete lineAnims[keys[ki]];
      }

      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        var t = lineAnims[i];

        if (t === undefined) {
          /* straight */
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y + 0.5);
          ctx.lineTo(l.x2, l.y + 0.5);
          ctx.stroke();
        } else {
          /* wave: bell envelope × travelling sine */
          var envelope = Math.exp(-t * 6);               /* impulse decay  */
          var amp      = AMP * envelope;
          var phase    = t * Math.PI * 3;               /* fast wave run  */
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y + amp * Math.sin(l.x1 * FREQ - phase));
          for (var x = l.x1 + STEP; x <= l.x2; x += STEP) {
            ctx.lineTo(x, l.y + amp * Math.sin(x * FREQ - phase));
          }
          ctx.lineTo(l.x2, l.y + amp * Math.sin(l.x2 * FREQ - phase));
          ctx.stroke();
        }
      }
    }

    /* Was an unconditional RAF loop redrawing the canvas every frame
       forever, even though it's only ever animated (wavy line) right
       after a hover trigger. Now it only keeps requesting frames while
       an animation is actually in progress, and draws once statically
       otherwise. */
    var rafId = null;
    function loop() {
      draw();
      if (Object.keys(lineAnims).length > 0) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }
    function ensureLoop() {
      if (rafId === null) rafId = requestAnimationFrame(loop);
    }

    /* ── Cursor: reuse the same dot as links/buttons ── */
    canvas.addEventListener('mouseenter', function () {
      var cur = document.getElementById('hand-cursor');
      if (cur) { cur.style.background = '#fff'; cur.style.opacity = '1'; }
      document.body.classList.add('cursor-dot'); /* hides spin-cursor */
    });

    /* ── Events ── */
    canvas.addEventListener('mouseleave', function () {
      var cur = document.getElementById('hand-cursor');
      if (cur) cur.style.opacity = '0';
      document.body.classList.remove('cursor-dot');
      hoveredLetter   = -1;
      lastTriggerLine = -1;
    });

    canvas.addEventListener('mousemove', function (e) {
      var r  = canvas.getBoundingClientRect();
      var mx = (e.clientX - r.left) * (W / r.width);
      mouseY = (e.clientY - r.top)  * (H / r.height);

      var nl = nearestLine(mx, mouseY);
      if (nl >= 0) {
        hoveredLetter = lines[nl].letter;
        if (nl !== lastTriggerLine) {
          lineAnims[nl]   = 0;
          lastTriggerLine = nl;
          ensureLoop();
        }
      } else {
        hoveredLetter   = -1;
        lastTriggerLine = -1;
      }
    });

    window.addEventListener('resize', function () { buildLines(); });

    /* ── Scroll reveal ── */
    canvas.style.opacity    = '0';
    canvas.style.transform  = 'translateY(30px)';
    canvas.style.transition = 'opacity 0.9s ease, transform 0.9s cubic-bezier(0.16,1,0.3,1)';

    if ('IntersectionObserver' in window && footer) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          canvas.style.opacity   = '1';
          canvas.style.transform = 'translateY(0)';
          io.disconnect();
        }
      }, { threshold: 0.1 });
      io.observe(footer);
    } else {
      canvas.style.opacity   = '1';
      canvas.style.transform = 'translateY(0)';
    }

    buildLines();
    draw();

    /* Canvas text doesn't repaint itself when a webfont finishes loading —
       unlike regular DOM text, a <canvas> fillText/measureText call just
       silently uses whatever font is available (often the fallback) at the
       exact moment it runs, then never gets told to redraw once the real
       font arrives. document.fonts.ready is meant to guard against this,
       but it only waits for fonts the browser has already started fetching
       by the time this script runs — on a slow connection the 800-weight
       Geologica file can still be mid-download right then, so ready
       resolves "early" relative to this specific weight. That's why the
       word sometimes rendered in a fallback font (wrong glyph widths, so
       the scan lines built from it looked broken or the word came out
       empty/misaligned) instead of Geologica — intermittently, depending
       on network timing. Rebuilding once more after a short delay (by
       which point the font is reliably done) fixes it without needing to
       detect the exact moment it finishes. */
    setTimeout(function () { buildLines(); draw(); }, 400);
  }

  function start() {
    /* Explicitly request the exact family/weight/style used by the canvas
       (size doesn't matter for triggering the download) so the browser
       starts fetching it immediately, instead of relying on it having
       already been requested by some other element on the page. */
    if (document.fonts && document.fonts.load) {
      document.fonts.load('800 100px "Geologica"').catch(function () {});
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(init);
    } else {
      setTimeout(init, 300);
    }
  }

  start();
})();
