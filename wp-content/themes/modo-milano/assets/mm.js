/* Modo Milano: testata che segue la luce, titoli parola per parola, immagini «a strati». */
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var head = document.querySelector('.mm-head-wrap');

  /* ---- La testata prende il colore del fondo nel punto in cui si trova ----
     Stessi passaggi del gradiente del body in style.css. */
  var stops = [[0, [231, 221, 204]], [0.28, [239, 232, 220]], [0.52, [247, 243, 236]], [0.72, [252, 251, 248]], [0.88, [255, 255, 255]], [1, [255, 255, 255]]];
  function colorAt(t) {
    for (var i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        var a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0] || 1);
        return 'rgb(' + [0, 1, 2].map(function (c) { return Math.round(a[1][c] + (b[1][c] - a[1][c]) * k); }).join(',') + ')';
      }
    }
    return 'rgb(255,255,255)';
  }
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    var h = document.body.scrollHeight || 1;
    if (head) {
      head.style.setProperty('--mm-head-bg', colorAt(Math.min(1, Math.max(0, (y + 38) / h))));
      head.classList.toggle('is-scrolled', y > 8);
      var menuOpen = head.querySelector('.is-menu-open');
      if (!menuOpen && !head.contains(document.activeElement)) {
        head.classList.toggle('is-hidden', y > lastY && y > 320);
      }
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  if (head) head.addEventListener('focusin', function () { head.classList.remove('is-hidden'); });

  /* ---- Torna su (visibile da telefono e tablet, vedi style.css) ---- */
  var toTop = document.querySelector('.mm-totop');
  if (toTop) {
    toTop.hidden = false;
    var showTop = function () { toTop.classList.toggle('is-visible', window.scrollY > window.innerHeight * 1.2); };
    window.addEventListener('scroll', showTop, { passive: true });
    showTop();
    toTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      var mark = document.querySelector('.mm-head .mm-mark a');
      if (mark) mark.focus({ preventScroll: true });
    });
  }
  onScroll();

  if (reduce || !('IntersectionObserver' in window)) return;

  /* ---- Titoli parola per parola: il testo intero resta come nome accessibile ---- */
  document.querySelectorAll('.mm-split').forEach(function (el) {
    if (el.querySelector('a, strong, em')) return;
    var label = Array.prototype.map.call(el.childNodes, function (n) { return n.nodeName === 'BR' ? ' ' : n.textContent; }).join('').replace(/\s+/g, ' ').trim();
    var i = 0, out = document.createDocumentFragment();
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          var s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
          w.appendChild(s); out.appendChild(w);
        });
      } else {
        out.appendChild(node.cloneNode(true));
      }
    });
    el.textContent = '';
    el.appendChild(out);
    el.setAttribute('aria-label', label);
  });

  /* ---- Cosa entra in scena ---- */
  var main = document.querySelector('.mm-main');
  if (!main) return;
  main.querySelectorAll('figure.wp-block-image, .wp-block-post-featured-image, .mm-others img').forEach(function (el) {
    if (el.closest('.mm-hero, .mm-piece-hero')) return;
    (el.tagName === 'IMG' ? el.parentNode : el).classList.add('mm-reveal');
  });
  main.querySelectorAll('.mm-sec :is(p, h2, h3, .wp-block-buttons, .wp-block-table, .wp-block-quote, .mm-timeline, .mm-glyphs, .mm-form, .mm-others)').forEach(function (el) {
    if (el.classList.contains('mm-split')) return;
    if (el.parentElement.closest('figure, .mm-form, .wp-block-quote, .mm-timeline, .wp-block-table, .mm-others, .mm-hero, .mm-piece-hero')) return;
    el.classList.add('mm-rise');
  });

  // Nella stessa riga, chi entra insieme parte con un piccolo scarto.
  var io = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      io.unobserve(el);
      if (el.classList.contains('mm-rise')) el.style.setProperty('--d', (n++ * 0.08) + 's');
      // L'immagine sale solo quando è arrivata, altrimenti si rivelerebbe un riquadro vuoto.
      var img = el.classList.contains('mm-reveal') ? el.querySelector('img') : null;
      if (img && !img.complete) {
        img.loading = 'eager';
        img.addEventListener('load', function () { el.classList.add('is-in'); }, { once: true });
        img.addEventListener('error', function () { el.classList.add('is-in'); }, { once: true });
        return;
      }
      el.classList.add('is-in');
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  main.querySelectorAll('.mm-reveal, .mm-rise, .mm-split').forEach(function (el) { io.observe(el); });

  // Il browser non carica da solo un'immagine «lazy» finché è nascosta dalla maschera:
  // la si chiede quando manca poco più di uno schermo.
  var pre = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var img = e.target.querySelector('img');
      if (img) img.loading = 'eager';
      pre.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px 200% 0px' });
  main.querySelectorAll('.mm-reveal').forEach(function (el) { pre.observe(el); });

  // Nel primo schermo i titoli partono subito, il resto segue.
  var hero = main.querySelector('.mm-hero, .mm-piece-hero, .mm-page-head, .mm-archive-head');
  if (hero) {
    hero.querySelectorAll('.mm-split').forEach(function (el) { el.classList.add('is-in'); io.unobserve(el); });
    hero.querySelectorAll(':scope > * > :is(p, .wp-block-buttons, .mm-actions), :scope > :is(p, .mm-actions)').forEach(function (el, k) {
      el.classList.add('mm-rise'); el.style.setProperty('--d', (0.45 + k * 0.12) + 's');
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { el.classList.add('is-in'); }); });
    });
  }

  /* ---- Movimento legato allo scroll ----
     Ogni elemento .mm-sx riceve --p: 0 quando il suo bordo alto entra dal fondo dello schermo,
     1 quando il bordo basso esce in alto. Cosa farne lo decide style.css («Scroll»). */

  // Cornice attorno alle foto: la foto si muove dentro la cornice, la cornice (da telefono) si apre.
  main.querySelectorAll('figure.mm-img, .mm-hero__img, .mm-piece-hero__img, .mm-catalogue__img').forEach(function (fig) {
    var img = fig.querySelector('img');
    if (!img || img.parentNode.classList.contains('mm-frame')) return;
    var frame = document.createElement('span');
    frame.className = 'mm-frame mm-sx';
    img.parentNode.insertBefore(frame, img);
    frame.appendChild(img);
  });

  // Frasi grandi e citazioni: le parole si accendono una alla volta seguendo lo scroll.
  main.querySelectorAll('.mm-statement, .mm-quote p').forEach(function (el) {
    if (el.children.length) return;
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'sw'; s.textContent = w; s.style.setProperty('--i', i);
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.style.setProperty('--n', words.length);
    el.classList.remove('mm-rise'); io.unobserve(el);
    el.classList.add('mm-scrub', 'mm-sx');
  });

  // File di glifi: si disegnano da sinistra a destra.
  document.querySelectorAll('.mm-glyphs').forEach(function (el) {
    el.classList.remove('mm-rise'); io.unobserve(el);
    el.classList.add('mm-draw', 'mm-sx');
  });

  // Griglia delle superfici: le colonne scorrono a velocità diverse.
  main.querySelectorAll('.mm-tex-grid > *').forEach(function (el) { el.classList.add('mm-sx'); });

  var live = new Set(), queued = false;
  function paint() {
    queued = false;
    var vh = window.innerHeight;
    live.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = (vh - r.top) / (vh + r.height);
      el.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(4));
    });
  }
  function tick() { if (!queued) { queued = true; window.requestAnimationFrame(paint); } }
  var vio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { live.add(e.target); } else { live.delete(e.target); }
      // chi esce prende il valore finale, così non resta a metà se lo scroll è stato veloce
      if (!e.isIntersecting) e.target.style.setProperty('--p', e.boundingClientRect.top < 0 ? '1' : '0');
    });
    tick();
  }, { rootMargin: '10% 0px 10% 0px' });
  document.querySelectorAll('.mm-sx').forEach(function (el) { vio.observe(el); });
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);
})();
