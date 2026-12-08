/* Prototype additions: sticky header on scroll and cookie notice. */
(function () {
  var root = document.documentElement;

  // Sticky header: once the page is scrolled past the top of the header, the logo and menu
  // buttons sit on a bar that stays over the page content.
  var header = document.querySelector('header');
  var ticking = false;
  function update() {
    ticking = false;
    var limit = header ? Math.max(90, header.offsetHeight * 0.6) : 90;
    if (document.body.classList.contains('is-home')) limit = 60;
    root.classList.toggle('pef-scrolled', window.pageYOffset > limit);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();

  // Cookie notice
  var KEY = 'pef-cookie-consent';
  var box = document.querySelector('.pef-cookies');
  function stored() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function show() {
    if (!box) return;
    box.hidden = false;
    window.requestAnimationFrame(function () { box.classList.add('is-visible'); });
  }
  function hide() {
    if (!box) return;
    box.classList.remove('is-visible');
    setTimeout(function () { box.hidden = true; }, 400);
  }
  if (box) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pef-consent]');
      if (!b) return;
      try { window.localStorage.setItem(KEY, JSON.stringify({ choice: b.getAttribute('data-pef-consent'), date: new Date().toISOString() })); } catch (err) {}
      hide();
    });
    if (!stored()) setTimeout(show, 800);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-pef-cookie-settings]');
    if (!a) return;
    e.preventDefault();
    show();
  });
})();

/* reCAPTCHA v3 on forms: the token is checked on the server (/api/verify-recaptcha) before a form counts as sent. */
(function () {
  var KEY = window.PEF_RECAPTCHA_SITE_KEY;
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-pef-recaptcha]');
    if (!form) return;
    e.preventDefault();
    var note = form.querySelector('.prototype-form-note'), err = form.querySelector('.prototype-form-error');
    var btn = form.querySelector('[type=submit]');
    if (note) note.hidden = true; if (err) err.hidden = true;
    if (btn) btn.disabled = true;
    var done = function (ok) { if (btn) btn.disabled = false; if (ok && note) note.hidden = false; else if (err) err.hidden = false; };
    if (!window.grecaptcha || !KEY) { done(false); return; }
    window.grecaptcha.ready(function () {
      window.grecaptcha.execute(KEY, { action: form.getAttribute('data-pef-recaptcha') }).then(function (token) {
        return fetch('/api/verify-recaptcha', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token, action: form.getAttribute('data-pef-recaptcha') }) });
      }).then(function (r) { return r.json(); }).then(function (j) { done(j && j.success); }).catch(function () { done(false); });
    });
  });
})();

/* Axis Agro enquiry form: posts to the site's /api/contact route (reCAPTCHA v3 checked on the server, emails sent with Resend). */
(function () {
  var KEY = window.PEF_RECAPTCHA_SITE_KEY;
  var form = document.querySelector('form[data-axis-form="contact"]');
  if (!form) return;
  var startedAt = Date.now();
  // "Request a quote" links carry the product name: start the message with it
  var product = new URLSearchParams(location.search).get('product');
  if (product) {
    var msg = form.querySelector('[name=message]'), topic = form.querySelector('[name=topic]');
    if (msg && !msg.value) msg.value = 'Quotation request: ' + product.slice(0, 120) + '\n\nVolume:\nPacking:\nDelivery point and timing:\n';
    if (topic) topic.value = 'Product availability';
  }
  var note = form.querySelector('.prototype-form-note'), err = form.querySelector('.prototype-form-error');
  var btn = form.querySelector('[type=submit]');
  var clearMarks = function () { form.querySelectorAll('.hs-form-field.error').forEach(function (f) { f.classList.remove('error'); var m = f.querySelector('.hs-error-msg'); if (m) m.remove(); }); };
  var show = function (el, text) { if (el) { el.textContent = text; el.hidden = false; } };
  var post = function (token) {
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
    var consent = form.querySelector('[name=privacy]');
    data.privacy = !!(consent && consent.checked);
    data.recaptchaToken = token || '';
    data.startedAt = startedAt;
    return fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Something went wrong. Please email us instead.' }; }); });
  };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearMarks();
    note.hidden = true; err.hidden = true;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    btn.disabled = true; btn.value = 'Sending...';
    var send = function (token) {
      post(token).then(function (j) {
        if (j && j.ok) {
          form.querySelectorAll('.hs-form-field, .hs_submit').forEach(function (f) { f.hidden = true; });
          show(note, 'Thank you, your message has been sent. Your reference is ' + j.reference + '. We will reply by email' + (j.acknowledged ? ', and a confirmation is on its way to you.' : '.'));
          note.focus && note.setAttribute('tabindex', '-1'), note.focus();
        } else {
          var fields = (j && j.fields) || {};
          Object.keys(fields).forEach(function (k) {
            var input = form.querySelector('[name="' + k + '"]');
            var box = input && input.closest('.hs-form-field');
            if (box) { box.classList.add('error'); var m = document.createElement('p'); m.className = 'hs-error-msg'; m.textContent = fields[k]; box.appendChild(m); }
          });
          show(err, (j && j.error) || 'Your message could not be sent. Please email info@axisagro.co.uk.');
        }
      }).catch(function () { show(err, 'Your message could not be sent. Please check your connection, or email info@axisagro.co.uk.'); })
        .then(function () { btn.disabled = false; btn.value = 'Send'; });
    };
    if (window.grecaptcha && KEY) window.grecaptcha.ready(function () { window.grecaptcha.execute(KEY, { action: 'contact' }).then(send, function () { send(''); }); });
    else send('');
  });
})();

/* Pictures fade in when they have loaded (works with lazy loading) */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('main img, footer img').forEach(function (img) {
    if (img.complete && img.naturalWidth) return; // already there: leave it
    img.classList.add('axis-fade');
    var done = function () { img.classList.add('is-loaded'); };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
})();
