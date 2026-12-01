/**
 * LEAD FORM — popup modal (ім'я, прізвище, телефон) replacing the old
 * Telegram-redirect buttons. Submits to a Google Sheet via a Google
 * Apps Script Web App endpoint.
 *
 * SETUP REQUIRED — see comment at GOOGLE_SCRIPT_URL below.
 */
(function () {
  // 1. Paste your deployed Google Apps Script Web App URL here.
  var GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby98pL9B1BJoZnzpbSJna7eVmR0HkKBWc0bk7ZJdp8hDiprA5c7iDwmBzQN848-aDcAGg/exec';

  var SEL = '.nav-cta, .btn-pill, .hero-mobile-btn, .cert-panel-cta, .cta-outline-btn, .cta-btn';

  var overlay, modal;

  function buildModal() {
    overlay = document.createElement('div');
    overlay.className = 'lf-overlay';
    overlay.innerHTML =
      '<div class="lf-modal" data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="lfTitle">' +
        '<button type="button" class="lf-close" aria-label="Закрити">' +
          '<svg viewBox="0 0 16 16" fill="none"><path d="M1 1L15 15M15 1L1 15" stroke="currentColor" stroke-width="1.4"/></svg>' +
        '</button>' +
        '<div class="lf-header">' +
          '<div class="lf-eyebrow">Безкоштовна консультація</div>' +
          '<h2 class="lf-title" id="lfTitle">Залиште заявку</h2>' +
          '<p class="lf-subtitle">Ми зв\u2019яжемось з вами протягом робочого дня.</p>' +
        '</div>' +
        '<form class="lf-form" novalidate>' +
          '<div class="lf-field">' +
            '<label class="lf-label" for="lfName">Ім\u2019я</label>' +
            '<input class="lf-input" type="text" id="lfName" name="firstName" autocomplete="given-name" placeholder="Ваше ім\u2019я" required>' +
            '<div class="lf-field-msg">Вкажіть ім\u2019я</div>' +
          '</div>' +
          '<div class="lf-field">' +
            '<label class="lf-label" for="lfSurname">Прізвище</label>' +
            '<input class="lf-input" type="text" id="lfSurname" name="lastName" autocomplete="family-name" placeholder="Ваше прізвище" required>' +
            '<div class="lf-field-msg">Вкажіть прізвище</div>' +
          '</div>' +
          '<div class="lf-field">' +
            '<label class="lf-label" for="lfPhone">Номер телефону</label>' +
            '<input class="lf-input" type="tel" id="lfPhone" name="phone" autocomplete="tel" inputmode="numeric" placeholder="+380" required>' +
            '<div class="lf-field-msg">Вкажіть коректний номер телефону</div>' +
          '</div>' +
          '<button type="submit" class="lf-submit">Надіслати заявку</button>' +
          '<p class="lf-note">Натискаючи «Надіслати», ви погоджуєтесь на обробку персональних даних.</p>' +
        '</form>' +
        '<div class="lf-success">' +
          '<div class="lf-success-icon">' +
            '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"/></svg>' +
          '</div>' +
          '<div class="lf-success-title">Заявку прийнято</div>' +
          '<p class="lf-success-text">Ми зв\u2019яжемось з вами найближчим часом.</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    modal = overlay.querySelector('.lf-modal');

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });
    overlay.querySelector('.lf-close').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('lf-open')) closeModal();
    });

    overlay.querySelector('.lf-form').addEventListener('submit', handleSubmit);

    bindPhoneField();
  }

  function bindPhoneField() {
    var phone = overlay.querySelector('#lfPhone');

    // Digits-only filter (keeps a leading "+" if present), cursor-safe.
    phone.addEventListener('input', function () {
      var start = phone.selectionStart;
      var before = phone.value;
      var hasPlus = before.charAt(0) === '+';
      var digits = before.replace(/\D/g, '');
      var after = (hasPlus ? '+' : '') + digits;
      if (after !== before) {
        var diff = before.length - after.length;
        phone.value = after;
        var pos = Math.max(0, start - diff);
        phone.setSelectionRange(pos, pos);
      }
    });

    // Prefill +380 when the user starts typing in an empty field.
    // It's just a normal value, so it can be deleted like any other text.
    phone.addEventListener('focus', function () {
      if (!phone.value) {
        phone.value = '+380';
        setTimeout(function () {
          phone.setSelectionRange(phone.value.length, phone.value.length);
        }, 0);
      }
    });
  }

  // Scroll-lock: block scroll INPUT (wheel/touch/keys) instead of toggling
  // `overflow` on <html>/<body>. Toggling overflow was the actual cause of
  // the "white screen" — several sections further down the page use
  // `position: sticky` (.cert-panel, .grow-sticky), and browsers can lose
  // track of a sticky element's stuck position when its scrolling ancestor's
  // `overflow` is mutated mid-scroll, snapping it back to its static (often
  // far off-screen) position and exposing blank space behind it. Since we
  // never touch overflow now, sticky sections stay exactly as rendered and
  // nothing shows through. Events inside `.lf-modal` itself are left alone
  // so its own internal overflow-y:auto scroll still works.
  function preventScroll(e) {
    if (e.target && e.target.closest && e.target.closest('.lf-modal')) return;
    e.preventDefault();
  }
  var SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar'];
  function preventScrollKey(e) {
    if (SCROLL_KEYS.indexOf(e.key) === -1) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return; // let typing work in the form fields
    e.preventDefault();
  }

  function lockScroll() {
    window.addEventListener('wheel', preventScroll, { passive: false });
    window.addEventListener('touchmove', preventScroll, { passive: false });
    window.addEventListener('keydown', preventScrollKey, { passive: false });
  }

  function unlockScroll() {
    window.removeEventListener('wheel', preventScroll, { passive: false });
    window.removeEventListener('touchmove', preventScroll, { passive: false });
    window.removeEventListener('keydown', preventScrollKey, { passive: false });
  }

  function openModal() {
    if (!overlay) buildModal();
    resetForm();
    overlay.classList.add('lf-open');
    lockScroll();
    // Lets any background mouse-driven effects (hero parallax image, cursor
    // lines, etc.) know to freeze while the modal is up — otherwise moving
    // the mouse over the modal still moves the page behind it, since those
    // effects listen on `document` and the overlay doesn't stop the event.
    document.body.classList.add('lf-modal-open');
    // Also pause Lenis so its wheel/touch listeners don't fight the lock.
    if (window._lenis && typeof window._lenis.stop === 'function') window._lenis.stop();
    // Clear any stale hand-cursor state left over from hovering the trigger
    // button at the moment it was clicked (the mouse hasn't moved yet, so
    // cursor.js's own mouseover/mouseout listeners won't have fired) —
    // otherwise the dot can be stuck showing/hidden until the mouse moves.
    var dot = document.getElementById('hand-cursor');
    if (dot) dot.style.opacity = '0';
    document.body.style.cursor = '';
    document.body.classList.remove('cursor-dot');
  }

  function closeModal() {
    overlay.classList.remove('lf-open');
    unlockScroll();
    document.body.classList.remove('lf-modal-open');
    if (window._lenis && typeof window._lenis.start === 'function') window._lenis.start();
  }

  function resetForm() {
    var header = overlay.querySelector('.lf-header');
    var form = overlay.querySelector('.lf-form');
    var success = overlay.querySelector('.lf-success');
    header.classList.remove('lf-hide');
    form.classList.remove('lf-hide');
    success.classList.remove('lf-show');
    form.reset();
    form.querySelectorAll('.lf-input').forEach(function (el) { el.classList.remove('lf-error'); });
    form.querySelectorAll('.lf-field-msg').forEach(function (el) { el.classList.remove('lf-show'); });
    var btn = form.querySelector('.lf-submit');
    btn.disabled = false;
    btn.classList.remove('lf-loading');
    btn.textContent = 'Надіслати заявку';
  }

  function validate(form) {
    var ok = true;
    var name = form.querySelector('#lfName');
    var surname = form.querySelector('#lfSurname');
    var phone = form.querySelector('#lfPhone');

    [name, surname].forEach(function (input) {
      var valid = input.value.trim().length > 1;
      toggleFieldError(input, !valid);
      if (!valid) ok = false;
    });

    var phoneDigits = phone.value.replace(/\D/g, '');
    var phoneValid = phoneDigits.length >= 11;
    toggleFieldError(phone, !phoneValid);
    if (!phoneValid) ok = false;

    return ok;
  }

  function toggleFieldError(input, hasError) {
    input.classList.toggle('lf-error', hasError);
    var msg = input.parentElement.querySelector('.lf-field-msg');
    if (msg) msg.classList.toggle('lf-show', hasError);
  }

  function handleSubmit(e) {
    e.preventDefault();
    var form = e.target;
    if (!validate(form)) return;

    var btn = form.querySelector('.lf-submit');
    btn.disabled = true;
    btn.classList.add('lf-loading');
    btn.textContent = 'Надсилаємо…';

    var payload = {
      firstName: form.querySelector('#lfName').value.trim(),
      lastName: form.querySelector('#lfSurname').value.trim(),
      phone: form.querySelector('#lfPhone').value.trim(),
      page: window.location.pathname,
      date: new Date().toISOString()
    };

    if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL.indexOf('PASTE_YOUR') === 0) {
      console.warn('[lead-form] GOOGLE_SCRIPT_URL is not set — see lead-form.js');
    }

    // Some requests (especially failed ones, e.g. against an unset/invalid
    // URL) can resolve almost instantly — faster than the browser gets a
    // chance to paint the loading state at all. Enforce a minimum visible
    // loading duration so the spinner always has time to show up.
    var MIN_LOADING_MS = 700;
    var startedAt = Date.now();
    function finish() {
      var wait = Math.max(0, MIN_LOADING_MS - (Date.now() - startedAt));
      setTimeout(showSuccess, wait);
    }

    fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    })
      .then(finish)
      .catch(finish);
  }

  function showSuccess() {
    overlay.querySelector('.lf-header').classList.add('lf-hide');
    overlay.querySelector('.lf-form').classList.add('lf-hide');
    overlay.querySelector('.lf-success').classList.add('lf-show');
  }

  function bindTriggers() {
    document.querySelectorAll(SEL).forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        openModal();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindTriggers);
  } else {
    bindTriggers();
  }
})();
