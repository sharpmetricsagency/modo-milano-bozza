/* Modo Milano: testata che segue la luce, titoli parola per parola, immagini «a strati»,
   cornice che cambia forma (capitolo Form della home), galleria a schermo intero nelle pagine dei pezzi. */
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var head = document.querySelector('.mm-head-wrap');

  /* ---- La testata prende il colore del fondo nel punto in cui si trova ----
     Stessi passaggi del gradiente del body in style.css. */
  var stops = [[0, [232, 228, 221]], [0.28, [239, 237, 232]], [0.52, [247, 246, 243]], [0.72, [252, 251, 250]], [0.88, [255, 255, 255]], [1, [255, 255, 255]]];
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

  /* ---- Galleria delle pagine dei pezzi: ogni foto si apre a tutto schermo ----
     Fondo chiaro come la pagina (niente nero), frecce e tasti ← →, scorrimento col dito, Esc per chiudere. */
  var lbImgs = Array.prototype.slice.call(document.querySelectorAll('.single-mm_piece .mm-piece-hero__img img, .single-mm_piece .mm-content :is(.mm-gallery, .mm-mirror) img'));
  if (lbImgs.length && window.HTMLDialogElement) {
    var arrow = function (d) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
    var dlg = document.createElement('dialog');
    dlg.className = 'mm-lb';
    dlg.setAttribute('aria-label', 'Photos');
    dlg.innerHTML = '<p class="mm-lb__count" aria-live="polite"></p><figure class="mm-lb__fig"><img alt=""><figcaption class="mm-lb__cap"></figcaption></figure>' +
      '<button type="button" class="mm-lb__btn mm-lb__prev" aria-label="Previous photo">' + arrow('M19 12H5M11 6l-6 6 6 6') + '</button>' +
      '<button type="button" class="mm-lb__btn mm-lb__next" aria-label="Next photo">' + arrow('M5 12h14M13 6l6 6-6 6') + '</button>' +
      '<button type="button" class="mm-lb__btn mm-lb__close" aria-label="Close" autofocus>' + arrow('M6 6l12 12M18 6 6 18') + '</button>';
    document.body.appendChild(dlg);
    var big = dlg.querySelector('img'), cap = dlg.querySelector('.mm-lb__cap'), cnt = dlg.querySelector('.mm-lb__count'), at = 0;
    var largest = function (img) {
      var best = img.currentSrc || img.src, bw = 0;
      (img.getAttribute('srcset') || '').split(',').forEach(function (c) {
        var part = c.trim().split(/\s+/), w = parseInt(part[1], 10);
        if (part[0] && w > bw) { bw = w; best = part[0]; }
      });
      return best;
    };
    var show = function (i) {
      at = (i + lbImgs.length) % lbImgs.length;
      var im = lbImgs[at], fig = im.closest('figure'), fc = fig && fig.querySelector('figcaption');
      big.src = largest(im);
      big.alt = im.alt;
      cap.textContent = fc ? fc.textContent : '';
      cnt.textContent = (at + 1 < 10 ? '0' : '') + (at + 1) + ' / ' + (lbImgs.length < 10 ? '0' : '') + lbImgs.length;
    };
    lbImgs.forEach(function (im, i) {
      var fig = im.closest('figure') || im.parentNode;
      fig.classList.add('mm-zoom');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mm-zoom__btn';
      b.setAttribute('aria-label', 'Enlarge photo' + (im.alt ? ': ' + im.alt : ''));
      b.addEventListener('click', function () { show(i); dlg.showModal(); });
      fig.appendChild(b);
    });
    dlg.querySelector('.mm-lb__prev').addEventListener('click', function () { show(at - 1); });
    dlg.querySelector('.mm-lb__next').addEventListener('click', function () { show(at + 1); });
    dlg.querySelector('.mm-lb__close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
    });
    // un clic fuori dalla foto chiude
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('mm-lb__fig')) dlg.close(); });
    var x0 = null;
    dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 48) show(at + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ---- I · Form: la cornice prende i simboli del depliant ----
     Le forme sono poligoni con lo stesso numero di punti, tutti partono dall'alto al centro in senso orario:
     così una si trasforma nell'altra. Coordinate da 0 a 1 in una cornice 4:5.
     Il contorno sta a distanza costante dalla foto (16px), anche nelle rientranze della lampada. */
  var faces = document.querySelector('.mm-faces');
  var facesSteps = faces ? Array.prototype.slice.call(faces.querySelectorAll('.mm-face')) : [];
  var NP = 96, HALF = Math.PI / 2, GAP = 16;
  var resample = function (pts) {
    var n = pts.length, L = [0], tot = 0, i;
    for (i = 1; i <= n; i++) {
      var a = pts[i - 1], b = pts[i % n];
      tot += Math.hypot(b[0] - a[0], (b[1] - a[1]) * 1.25);
      L.push(tot);
    }
    var out = [], j = 0;
    for (var k = 0; k < NP; k++) {
      var d = k / NP * tot;
      while (L[j + 1] < d) j++;
      var p = pts[j], q = pts[(j + 1) % n], t = (d - L[j]) / ((L[j + 1] - L[j]) || 1);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
    // Gli spigoli veri (non i punti degli archi) cadono esattamente su un punto: niente angoli smussati.
    for (i = 0; i < n; i++) {
      var p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      var a1 = Math.atan2((p1[1] - p0[1]) * 1.25, p1[0] - p0[0]), a2 = Math.atan2((p2[1] - p1[1]) * 1.25, p2[0] - p1[0]);
      var turn = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)));
      if (turn > 0.35) out[Math.round(L[i] / tot * NP) % NP] = p1.slice();
    }
    return out;
  };
  var arc = function (cx, cy, rx, ry, a0, a1, n) {
    var o = [];
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return o;
  };
  var SHAPES = {
    // arco con i lati dritti: la sedia vista dall'alto
    arch: resample(arc(0.5, 0.4, 0.5, 0.4, -HALF, 0, 24).concat([[1, 1], [0, 1]], arc(0.5, 0.4, 0.5, 0.4, Math.PI, Math.PI + HALF, 24).slice(0, -1))),
    // la lampada: paralume a triangolo sopra la base a trapezio
    lamp: resample([[0.5, 0], [1, 0.45], [0.625, 0.45], [0.81, 1], [0.19, 1], [0.375, 0.45], [0, 0.45]]),
    // lo scudo della fila (sopra dritto, sotto tondo): contiene la lampada alta senza tagliarla
    shield: resample([[0.5, 0], [1, 0]].concat(arc(0.5, 0.6, 0.5, 0.4, 0, Math.PI, 48), [[0, 0]])),
    // il cerchio della fila (un cerchio vero, non un'ellisse)
    circle: resample(arc(0.5, 0.5, 0.5, 0.4, -HALF, 3 * HALF, 64).slice(0, -1))
  };
  var shapeOf = function (st) { var m = st.className.match(/mm-shape-(\w+)/); return SHAPES[m && m[1]] || SHAPES.circle; };
  var mix = function (a, b, t) { return a.map(function (p, i) { return [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]; }); };
  var toClip = function (pts) { return 'polygon(' + pts.map(function (p) { return (p[0] * 100).toFixed(2) + '% ' + (p[1] * 100).toFixed(2) + '%'; }).join(',') + ')'; };
  // Contorno spostato verso l'esterno di GAP pixel lungo la normale di ogni lato (spigolo vivo, limitato a 3×).
  var offsetPoints = function (all, w, h) {
    // Prima si tolgono i punti allineati dei lati dritti: vicino a una rientranza sposterebbero il contorno
    // oltre l'angolo e le due linee si incrocerebbero. Restano gli spigoli e i punti degli archi.
    var pts = all.filter(function (p1, i) {
      var p0 = all[(i + all.length - 1) % all.length], p2 = all[(i + 1) % all.length];
      var a1 = Math.atan2((p1[1] - p0[1]) * h, (p1[0] - p0[0]) * w), a2 = Math.atan2((p2[1] - p1[1]) * h, (p2[0] - p1[0]) * w);
      return Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))) > 0.012;
    });
    if (pts.length < 3) pts = all;
    var n = pts.length, out = [];
    var nrm = function (a, b) { var dx = (b[0] - a[0]) * w, dy = (b[1] - a[1]) * h, l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      var a = nrm(p0, p1), b = nrm(p1, p2), mx = a[0] + b[0], my = a[1] + b[1], ml = Math.hypot(mx, my);
      if (ml < 1e-6) { mx = a[0]; my = a[1]; ml = 1; }
      mx /= ml; my /= ml;
      var len = GAP / Math.max(0.34, mx * a[0] + my * a[1]);
      out.push((p1[0] * w + mx * len).toFixed(1) + ',' + (p1[1] * h + my * len).toFixed(1));
    }
    return out.join(' ');
  };
  var NS = 'http://www.w3.org/2000/svg';
  var outline = function () {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-faces__line');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.appendChild(document.createElementNS(NS, 'polygon'));
    return svg;
  };
  // Disegna il contorno di una forma attorno a un riquadro largo w e alto h (l'SVG sporge di 3×GAP per lato).
  var drawOutline = function (svg, pts, w, h) {
    if (!w || !h) return;
    var m = GAP * 3;
    svg.setAttribute('viewBox', (-m) + ' ' + (-m) + ' ' + (w + 2 * m) + ' ' + (h + 2 * m));
    svg.firstChild.setAttribute('points', offsetPoints(pts, w, h));
  };
  // Inquadratura per forma (style.css: --z ingrandimento, --fx/--fy punto di riferimento): la foto entra intera.
  var copyFrame = function (from, to) {
    var cs = getComputedStyle(from);
    ['--z', '--fx', '--fy'].forEach(function (v) { var x = cs.getPropertyValue(v).trim(); if (x) to.style.setProperty(v, x); });
  };
  // Finestre ferme (telefono, «riduci movimento»): la foto in un ritaglio con la sua forma, contorno a filo.
  var still = [];
  facesSteps.forEach(function (st) {
    var fig = st.querySelector('.mm-face__img'), img = fig && fig.querySelector('img');
    if (!img) return;
    var clip = document.createElement('span');
    clip.className = 'mm-face__clip';
    img.parentNode.insertBefore(clip, img);
    clip.appendChild(img);
    var svg = outline();
    fig.appendChild(svg);
    fig.classList.add('is-framed');
    still.push([fig, svg, shapeOf(st)]);
  });
  var drawStill = function () { still.forEach(function (f) { drawOutline(f[1], f[2], f[0].clientWidth, f[0].clientHeight); }); };
  if (still.length) {
    drawStill();
    window.addEventListener('resize', drawStill);
    if ('ResizeObserver' in window) { var sro = new ResizeObserver(drawStill); still.forEach(function (f) { sro.observe(f[0]); }); }
  }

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
    if (el.closest('.mm-hero, .mm-piece-hero, .mm-faces')) return;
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


  /* ---- I · Form sul desktop: capitolo fermo, la cornice passa dall'arco alla lampada allo scudo ----
     La sezione si allunga (220% dello schermo di scroll) e il contenuto resta fermo con position: sticky. */
  if (faces && facesSteps.length > 1) {
    var stepsWrap = faces.querySelector('.mm-faces__steps');
    var track = document.createElement('div'), sticky = document.createElement('div'), stage = document.createElement('div');
    track.className = 'mm-faces__track';
    sticky.className = 'mm-faces__sticky';
    stage.className = 'mm-faces__stage';
    stage.setAttribute('aria-hidden', 'true');
    var nF = facesSteps.length;
    stage.innerHTML = '<div class="mm-faces__win"><div class="mm-faces__clip"></div></div><div class="mm-faces__meta"><span class="mm-faces__count">01</span><span class="mm-faces__bar"><i></i></span><span>0' + nF + '</span></div>';
    stepsWrap.parentNode.insertBefore(track, stepsWrap);
    track.appendChild(sticky);
    sticky.appendChild(stepsWrap);
    sticky.appendChild(stage);
    var clipEl = stage.querySelector('.mm-faces__clip'), win = stage.querySelector('.mm-faces__win');
    var shapes = facesSteps.map(shapeOf), layers = [];
    facesSteps.forEach(function (st, i) {
      var src = st.querySelector('img');
      if (!src) return;
      var c = src.cloneNode(true);
      c.removeAttribute('class'); c.removeAttribute('loading'); c.alt = '';
      c.style.opacity = i ? '0' : '1';
      copyFrame(st, c);
      clipEl.appendChild(c);
      layers.push(c);
    });
    var line = outline();
    win.appendChild(line);
    var countEl = stage.querySelector('.mm-faces__count'), barEl = stage.querySelector('.mm-faces__bar i');
    var inOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var clamp01 = function (v) { return Math.min(1, Math.max(0, v)); };
    var active = -1, wide = window.matchMedia('(min-width: 900px)');
    var render = function (s) {
      var seg = Math.min(nF - 2, Math.floor(s)), m = inOut(clamp01((s - seg - 0.3) / 0.4));
      var pts = mix(shapes[seg], shapes[seg + 1], m);
      clipEl.style.clipPath = toClip(pts);
      drawOutline(line, pts, win.clientWidth, win.clientHeight);
      layers.forEach(function (im, i) { im.style.opacity = i === seg ? 1 - m : (i === seg + 1 ? m : 0); });
      barEl.style.transform = 'scaleX(' + (s / (nF - 1)).toFixed(4) + ')';
      var a = Math.min(nF - 1, Math.floor(s + 0.5));
      if (a !== active) {
        active = a;
        facesSteps.forEach(function (st, i) { st.classList.toggle('is-active', i === a); });
        countEl.textContent = '0' + (a + 1);
      }
    };
    var range = function () { return Math.max(1, track.offsetHeight - sticky.offsetHeight); };
    var update = function () {
      if (!faces.classList.contains('is-pinned')) return;
      render(clamp01(-track.getBoundingClientRect().top / range()) * (nF - 1));
    };
    var setMode = function () {
      faces.classList.toggle('is-pinned', wide.matches);
      if (!wide.matches) { active = -1; facesSteps.forEach(function (st) { st.classList.remove('is-active'); }); }
      update();
    };
    // Con la tastiera: il link di un passo porta il capitolo a quel passo.
    facesSteps.forEach(function (st, i) {
      st.addEventListener('focusin', function () {
        if (!faces.classList.contains('is-pinned') || i === active) return;
        var top = window.scrollY + track.getBoundingClientRect().top + Math.min(0.98, Math.max(0.02, i / (nF - 1))) * range();
        window.scrollTo({ top: top, behavior: 'auto' });
      });
    });
    var fq = false;
    window.addEventListener('scroll', function () { if (!fq) { fq = true; window.requestAnimationFrame(function () { fq = false; update(); }); } }, { passive: true });
    window.addEventListener('resize', update);
    if (wide.addEventListener) wide.addEventListener('change', setMode);
    setMode();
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
