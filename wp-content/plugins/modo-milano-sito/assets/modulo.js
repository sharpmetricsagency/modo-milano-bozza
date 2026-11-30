/* Modulo richieste: controllo dei campi prima dell'invio e nota nella copia statica di anteprima. */
(function () {
  var form = document.getElementById('enquiry');
  if (!form) return;
  var note = form.querySelector('[data-mm-note]');

  // Pezzo già scelto da ?piece= (lo fa anche PHP; qui serve alla copia statica).
  var piece = new URLSearchParams(window.location.search).get('piece');
  var select = form.querySelector('[name="mm_piece"]');
  if (piece && select && select.querySelector('option[value="' + piece.replace(/[^a-z0-9-]/g, '') + '"]')) select.value = piece;

  function say(text, isError) {
    note.textContent = text;
    note.hidden = false;
    note.classList.toggle('is-error', !!isError);
  }

  form.addEventListener('submit', function (e) {
    var bad = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      var ok = el.type === 'checkbox' ? el.checked : el.value.trim() !== '' && el.checkValidity();
      if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
      if (!ok && !bad) bad = el;
    });
    if (bad) {
      e.preventDefault();
      say('Please complete the fields marked with an asterisk.', true);
      bad.focus();
      return;
    }
    // Copia statica della bozza (GitHub Pages): non c'è WordPress dietro, il modulo non parte.
    if (document.documentElement.hasAttribute('data-mm-static')) {
      e.preventDefault();
      say('Draft preview: on the live site this enquiry is sent to Modo Milano and saved in the site.');
    }
  });

  form.addEventListener('input', function (e) {
    if (e.target.hasAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid');
  });
})();
