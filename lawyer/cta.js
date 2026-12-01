(function() {
  var scene    = document.getElementById('ctaScene');
  var sticky   = document.getElementById('ctaSticky');
  var photoImg = sticky && sticky.querySelector('.cta-photo-img');
  var photoEl  = photoImg && photoImg.querySelector('img');
  var bgText   = sticky && sticky.querySelector('.cta-bg-text');
  var content  = document.getElementById('ctaContent');
  var ctaBtn   = document.getElementById('ctaBtn');
  var rlInners = document.querySelectorAll('.cta-rl-inner');
  var footer   = document.querySelector('.site-footer');
  if (!scene || !photoImg || !photoEl) return;

  var titleShown  = false;
  var btnShown    = false;
  var ticking     = false;
  var phaseADone  = false;
  var phaseBDone  = false;
  var imgRatio    = 0;
  var initialized = false;

  (function loadRatio() {
    if (photoEl.naturalWidth) {
      imgRatio = photoEl.naturalWidth / photoEl.naturalHeight;
    } else {
      photoEl.addEventListener('load', function() {
        imgRatio = photoEl.naturalWidth / photoEl.naturalHeight;
        /* The photo's width/height are entirely JS-driven (see cta.css),
           and every sizing function no-ops while imgRatio is unknown
           (image still loading). If layout already ran once with
           imgRatio == 0 — e.g. on a slow connection — calling update()
           here isn't enough: it's guarded by `initialized` and only
           re-triggers phase functions on a scroll-state change, so a
           visitor who hasn't scrolled yet stays stuck with the photo
           rendered at its raw intrinsic size instead of covering the
           frame. Force the current phase's sizing math to re-run now
           that the real ratio is known. */
        var vh = window.innerHeight;
        var vw = Math.min(window.innerWidth, MAX_VW);
        var so = Math.max(0, (window.innerWidth - vw) / 2);
        if (phaseADone || phaseBDone) {
          setCoverSize(vw, vh);
        } else {
          resetPhaseA(vw, vh, so);
        }
        update();
      });
    }
  })();

  var V1 = 24, H1 = 29;
  var MOBILE      = window.innerWidth <= 768;
  var MARGIN2     = MOBILE ? 32 : 100;
  var CONTENT_PAD = MOBILE ? 0  : 40;
  var PAD_B       = MOBILE ? 17 : 40;   /* Phase B / photo-inner content padding */
  var MAX_VW      = 1744; /* content+padding cap — matches the original
                              pre-4K-widening reference (1628px content /
                              1744px content+padding = 1628 + 2×58 max
                              side-padding), so the banner freezes its
                              scaling at that width instead of continuing
                              to grow on large/4K screens. */
  var FOOTER_GAP  = MOBILE ? 32 : 24;   /* constant clearance kept above the
                                            footer's rising top edge in Phase B */
  var MOVE_DUR_MS  = 700;
  var MOVE_DUR_CSS = (MOVE_DUR_MS / 1000) + 's cubic-bezier(0.65, 0, 0.35, 1)';
  var TOP_DUR_CSS  = '0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'; /* Phase B's
     `top` transition duration. Two earlier attempts at hand-rolled per-frame
     JS easing (plain lerp, then a spring) both had real bugs — the lerp
     snapped hard on the first frame, the spring was under-damped and
     overshot — and running that math in its own independent rAF loop
     (reading getBoundingClientRect/offsetHeight every frame regardless of
     whether the page was actually scrolling) fought the concurrent clip-path
     transition for layout/paint time, which is what caused the photo to
     flicker. Dropping all of that in favor of a plain CSS transition removes
     both problems: the browser's own compositor handles the easing (no
     hand-tuned math to get wrong), and the target is only recomputed inside
     the existing scroll-driven update() below — once per scroll frame, in
     the same layout read as everything else — instead of a second competing
     read loop. */

  function fitContain(w, h) {
    if (!imgRatio) return { w: w, h: h };
    return (w / h > imgRatio)
      ? { w: h * imgRatio, h: h }
      : { w: w,            h: w / imgRatio };
  }
  function fitCover(w, h) {
    if (!imgRatio) return { w: w, h: h };
    return (w / h > imgRatio)
      ? { w: w,            h: w / imgRatio }
      : { w: h * imgRatio, h: h };
  }

  /* Cap the PHOTO FRAME itself (.cta-photo-img) to the content width
     (MAX_VW) and center it, instead of only capping the inner <img>'s
     rendered size. The frame still stretches top-to-bottom (top:0;
     bottom:0 in CSS) — only its width shrinks — so the visible photo
     panel stays full-height (no letterboxing above/below) while showing
     orange on the sides past MAX_VW. The <img> inside keeps using plain
     fitCover(vw, vh) against that same capped width, so it can still
     legitimately render wider than the frame when a tall viewport needs
     it to cover the full height — the frame's own overflow:hidden simply
     crops that excess off the sides, exactly like normal "cover" cropping,
     just bounded by a narrower box than the raw viewport.
     Below MAX_VW (mobile/tablet/normal desktop) vw === innerWidth, so the
     frame naturally stays full width and this is a no-op vs. the original
     always-full-bleed behavior. */
  function setCoverSize(vw, vh) {
    if (!imgRatio) return;
    photoImg.style.width = vw.toFixed(0) + 'px';
    var cv = fitCover(vw, vh);
    photoEl.style.width  = cv.w.toFixed(0) + 'px';
    photoEl.style.height = cv.h.toFixed(0) + 'px';
  }

  /* Scale factor so photo appears as "contain" within the clip window.
     The clip window is based on the capped vw (1744px zone). Must mirror
     setCoverSize's own reference width exactly, or Phase A's windowed
     photo would be scaled against a hypothetically-different cover size
     than what Phase B actually renders. */
  function containScale(vw, vh) {
    if (!imgRatio) return 1;
    var cv   = fitCover(vw, vh);
    var ph1W = vw * (1 - 2 * H1 / 100);
    var ph1H = vh * (1 - 2 * V1 / 100);
    var ct   = fitContain(ph1W, ph1H);
    return Math.min(ct.w / cv.w, ct.h / cv.h);
  }

  /* ── PHASE A ── */
  function triggerPhaseA(vw, vh, so) {
    phaseADone = true;
    var H2  = MARGIN2 / vw * 100, V2 = MARGIN2 / vh * 100;
    var dur = '1.0s cubic-bezier(0.16, 1, 0.3, 1)';

    photoImg.style.transition = 'clip-path ' + dur;
    photoImg.style.clipPath   =
      'inset(' + V2.toFixed(2) + '% ' + H2.toFixed(2) + '% ' +
                 V2.toFixed(2) + '% ' + H2.toFixed(2) + '%)';

    setCoverSize(vw, vh);
    photoEl.style.transition = 'transform ' + dur;
    photoEl.style.transform  = 'translate(-50%,-50%) scale(1)';

    content.style.transition = 'left ' + dur + ', top ' + dur + ', right ' + dur;
    if (MOBILE) {
      var ch = content.offsetHeight;
      content.style.left  = (MARGIN2 + PAD_B) + 'px';
      /* Mirror the left inset on the right edge too, so the button (which
         stretches to 100% width on mobile) stays the same distance from
         the photo's right edge as the text is from its left edge, instead
         of relying on the CSS media-query's fixed right:17px — that value
         only matched Phase B's full-bleed photo, not this windowed inset. */
      content.style.right = (MARGIN2 + PAD_B) + 'px';
      content.style.top   = (vh - MARGIN2 - ch - PAD_B) + 'px';
    } else {
      content.style.left = (so + MARGIN2 + CONTENT_PAD) + 'px';
      content.style.top  = (MARGIN2 + CONTENT_PAD) + 'px';
    }

    bgText.style.transition =
      'opacity ' + dur + ', letter-spacing ' + dur +
      ', filter ' + dur + ', transform ' + dur;
    bgText.style.opacity       = '0';
    bgText.style.letterSpacing = '0.61em';
    bgText.style.filter        = 'blur(10px)';
    bgText.style.transform     = 'scaleY(0.75)';

    if (!titleShown) {
      titleShown = true;
      /* Clear any fast exit-transition left over from reversePhaseA, so
         entrance always uses the normal staggered CSS durations. */
      rlInners.forEach(function(el) { el.style.transition = ''; el.classList.add('in'); });
      content.style.pointerEvents = 'all';
    }
    if (!btnShown) {
      btnShown = true;
      ctaBtn.style.transition = '';
      ctaBtn.classList.add('in');
    }
  }

  /* ── Reset Phase A (init only — no transition) ── */
  function resetPhaseA(vw, vh, so) {
    phaseADone = false;
    photoImg.style.transition = photoEl.style.transition =
      content.style.transition = bgText.style.transition = 'none';

    photoImg.style.clipPath =
      'inset(' + V1 + '% ' + H1 + '% ' + V1 + '% ' + H1 + '%)';

    setCoverSize(vw, vh);
    var s = containScale(vw, vh);
    photoEl.style.transform = 'translate(-50%,-50%) scale(' + s.toFixed(4) + ')';

    content.style.left = (so + vw * H1 / 100 + CONTENT_PAD) + 'px';
    content.style.top  = (vh * V1 / 100 + CONTENT_PAD) + 'px';

    bgText.style.opacity       = '1';
    bgText.style.letterSpacing = '0.06em';
    bgText.style.filter        = 'none';
    bgText.style.transform     = 'none';

    if (titleShown) {
      titleShown = false;
      rlInners.forEach(function(el) { el.classList.remove('in'); });
      content.style.pointerEvents = 'none';
    }
    if (btnShown) {
      btnShown = false;
      ctaBtn.classList.remove('in');
    }
  }

  /* ── Reverse Phase A (scroll-back — animated) ── */
  function reversePhaseA(vw, vh, so) {
    phaseADone = false;
    var dur = '0.8s cubic-bezier(0.16, 1, 0.3, 1)';

    photoImg.style.transition = 'clip-path ' + dur;
    photoImg.style.clipPath   =
      'inset(' + V1 + '% ' + H1 + '% ' + V1 + '% ' + H1 + '%)';

    setCoverSize(vw, vh);
    var s = containScale(vw, vh);
    photoEl.style.transition = 'transform ' + dur;
    photoEl.style.transform  = 'translate(-50%,-50%) scale(' + s.toFixed(4) + ')';

    if (!MOBILE) {
      content.style.transition = 'left ' + dur + ', top ' + dur;
      content.style.left = (so + vw * H1 / 100 + CONTENT_PAD) + 'px';
      content.style.top  = (vh * V1 / 100 + CONTENT_PAD) + 'px';
    }

    bgText.style.transition =
      'opacity ' + dur + ', letter-spacing ' + dur +
      ', filter ' + dur + ', transform ' + dur;
    bgText.style.opacity       = '1';
    bgText.style.letterSpacing = '0.06em';
    bgText.style.filter        = 'none';
    bgText.style.transform     = 'none';

    /* Disappear (exit) faster than the entrance — override the CSS's
       default 0.9s/0.5s durations with a quick fade so scrolling back
       from Phase A to Phase 1 feels snappy. Reset in triggerPhaseA so
       the next entrance always uses the normal staggered speed again. */
    var exitDur = '0.25s ease';
    if (titleShown) {
      titleShown = false;
      rlInners.forEach(function(el) {
        el.style.transition = 'transform ' + exitDur;
        el.classList.remove('in');
      });
      content.style.pointerEvents = 'none';
    }
    if (btnShown) {
      btnShown = false;
      ctaBtn.style.transition = 'opacity ' + exitDur + ', transform ' + exitDur;
      ctaBtn.classList.remove('in');
    }
  }

  /* ── PHASE B ── */

  /* Target `top` for the content block while Phase B is active: stay
     FOOTER_GAP above whichever is higher up — the viewport's own bottom
     edge, or the footer's rising top edge (once it's close enough to
     matter). Called from the main scroll-driven update() loop below, not
     from any separate rAF loop of its own — see TOP_DUR_CSS for why. */
  function phaseBTop(vh) {
    var ch = content.offsetHeight;
    var footerRect = footer ? footer.getBoundingClientRect() : { top: vh };
    return Math.min(vh - ch - FOOTER_GAP, footerRect.top - ch - FOOTER_GAP);
  }

  function triggerPhaseB(so, vh) {
    phaseBDone = true;
    /* Measure BEFORE touching any styles, while Phase A's layout is still
       stable (no pending transition) — reading offsetHeight right after
       changing a transitioned property can return the pre-change value,
       which previously produced a wrong (sometimes negative) `top` and
       made the block vanish behind the sticky's overflow:hidden. */
    var dur = '1.3s cubic-bezier(0.16, 1, 0.3, 1)';
    var moveDur = MOVE_DUR_CSS;

    photoImg.style.transition = 'none';
    content.style.transition  = 'none';
    void photoImg.offsetWidth;

    photoImg.style.transition = 'clip-path ' + dur;
    photoImg.style.clipPath   = 'inset(0% 0% 0% 0%)';

    /* `top` gets its own shorter, snappier transition (TOP_DUR_CSS) instead
       of sharing `moveDur` with `left` — update() re-sets this target once
       per scroll frame as the footer rises, and a shorter duration means
       each successive re-target finishes (or nearly finishes) before the
       next one arrives, instead of stacking up into an ever-lagging chase. */
    content.style.transition = 'left ' + moveDur + ', top ' + TOP_DUR_CSS + (MOBILE ? ', right ' + moveDur : '');
    content.style.left = (so + PAD_B) + 'px';
    if (MOBILE) {
      /* Photo is full-bleed here (clip-path inset(0)), so mirror the left
         inset on the right edge too — same PAD_B gap on both sides. Only
         mobile's content stretches full-width, so only it needs `right`
         set; desktop's content keeps its own intrinsic/max width. */
      content.style.right = PAD_B + 'px';
    }
    content.style.top = phaseBTop(vh).toFixed(2) + 'px';
  }

  function resetPhaseB(vw, vh, so) {
    phaseBDone    = false;
    var H2  = MARGIN2 / vw * 100, V2 = MARGIN2 / vh * 100;
    var dur = '0.5s cubic-bezier(0.16, 1, 0.3, 1)';
    /* Same gentle ease as the up-fly-over, so the down move (back to
       bottom-anchored Phase A) glides just as smoothly. */
    var moveDur = MOVE_DUR_CSS;

    photoImg.style.transition = 'clip-path ' + dur;
    photoImg.style.clipPath   =
      'inset(' + V2.toFixed(2) + '% ' + H2.toFixed(2) + '% ' +
                 V2.toFixed(2) + '% ' + H2.toFixed(2) + '%)';

    content.style.transition = 'left ' + moveDur + ', top ' + moveDur + ', right ' + moveDur;
    if (MOBILE) {
      /* Mirror triggerPhaseA's mobile formula exactly (bottom-anchored,
         MARGIN2+PAD_B on both sides) — this reverses Phase B back into
         the same windowed state triggerPhaseA produces, so it must land
         on identical coordinates or the text visibly jumps mid-scroll.
         Measured before mutating left/right, same reasoning as
         triggerPhaseB — avoids reading a stale offsetHeight. */
      var ch = content.offsetHeight;
      content.style.left  = (MARGIN2 + PAD_B) + 'px';
      content.style.right = (MARGIN2 + PAD_B) + 'px';
      content.style.top   = (vh - MARGIN2 - ch - PAD_B) + 'px';
    } else {
      content.style.left = (so + MARGIN2 + CONTENT_PAD) + 'px';
      content.style.top  = (MARGIN2 + CONTENT_PAD) + 'px';
    }
  }

  /* ── Footer ── */
  if (footer) {
    var footerObs = new IntersectionObserver(function(entries) {
      if (entries[0].isIntersecting) {
        footer.classList.add('in');
        footer.style.transition = 'transform 1.4s cubic-bezier(0.16, 1, 0.3, 1)';
        footer.style.transform  = 'translateY(0)';
        footerObs.disconnect();
      }
    }, { threshold: 0.05 });
    footerObs.observe(footer);
  }

  function update() {
    var rect = scene.getBoundingClientRect();
    var vh   = window.innerHeight;
    var vw   = Math.min(window.innerWidth, MAX_VW);
    var so   = Math.max(0, (window.innerWidth - vw) / 2); /* side offset for content */

    /* Bring the sticky up into view from below as the scene approaches
       (`shiftIn`), then leave it pinned at translateY(0) for the rest of
       the scene's scroll range — it does not push/slide itself back out.
       The footer is the very next element after .cta-scene in the DOM, so
       once its box scrolls up far enough to reach the top of the screen it
       naturally paints OVER this banner (footer z-index 10 > sticky's 1,
       see cta.css) — a rising curtain that covers the banner in place,
       rather than the banner moving out of the footer's way. Once the
       scene has fully scrolled past (rect.bottom <= 0) the sticky is
       hidden outright so nothing is left painted above/around the footer
       for the remainder of the page. */
    var shiftIn = Math.max(0, Math.min(1, rect.top / vh));
    var shift   = shiftIn;
    sticky.style.transform = 'translateY(' + (shift * 100).toFixed(2) + '%)';

    var fullyOut = rect.bottom <= 0;
    sticky.style.visibility = fullyOut ? 'hidden' : '';

    sticky.classList.toggle('active',
      !fullyOut && (rect.top < vh || titleShown));

    if (!initialized) {
      initialized = true;
      resetPhaseA(vw, vh, so);
    }

    var scrolled = -rect.top;

    if (scrolled > vh * 0.04 && !phaseADone) triggerPhaseA(vw, vh, so);
    if (scrolled <= 0         &&  phaseADone) reversePhaseA(vw, vh, so);

    var PH_B_TRIGGER = vh * 1.10;
    var PH_B_RESET   = vh * 0.90;
    if (scrolled > PH_B_TRIGGER && phaseADone && !phaseBDone) triggerPhaseB(so, vh);
    if (scrolled < PH_B_RESET   && phaseBDone)                 resetPhaseB(vw, vh, so);

    /* Re-target `top` every scroll frame while Phase B is active, so it
       keeps tracking the footer's live position as it rises. The CSS
       transition set in triggerPhaseB (TOP_DUR_CSS) smooths each of these
       re-targets — no JS-side easing math needed. */
    if (phaseBDone) content.style.top = phaseBTop(vh).toFixed(2) + 'px';

    ticking = false;
  }

  window.addEventListener('scroll', function() {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
