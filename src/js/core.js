window.LAB = (() => {
  const mods = {};
  let cur = null,
    last = 0,
    speed = 0.6;
  try {
    const v = parseFloat(localStorage.getItem('lab-speed'));
    if (v > 0) speed = v;
  } catch (e) {}
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const kB = CONST.kB;

  /* colores resueltos para canvas */
  const pal = {};
  const probe = document.createElement('i');
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const names = ['bg', 'ink', 'mut', 'line', 'panel', 'cb', 'vb', 'cbf', 'vbf', 'si', 'p', 'b'];
  function refresh() {
    for (const n of names) {
      probe.style.color = `var(--${n})`;
      pal[n] = getComputedStyle(probe).color;
    }
  }
  refresh();
  new MutationObserver(refresh).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refresh);
  } catch (e) {}
  const rgba = (c, a) => {
    // acepta también #rrggbb: antes se leían mal sus dígitos y el color salía casi negro
    if (c[0] === '#' && c.length === 7) {
      const n = parseInt(c.slice(1), 16);
      return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
    }
    const m = c.match(/[\d.]+/g) || [0, 0, 0];
    return `rgba(${m[0]},${m[1]},${m[2]},${a})`;
  };

  /* canvas con alta resolución */
  function fit(cv, h) {
    const r = window.devicePixelRatio || 1,
      w = Math.max(280, cv.clientWidth);
    if (cv._w !== w || cv._h !== h || cv._r !== r) {
      cv.width = Math.round(w * r);
      cv.height = Math.round(h * r);
      cv.style.height = h + 'px';
      cv._w = w;
      cv._h = h;
      cv._r = r;
    }
    const c = cv.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0);
    return { c, w, h };
  }
  const font = (px, wt = 400) => `${wt} ${px}px 'Source Sans 3', system-ui, sans-serif`;
  // separa posiciones verticales de etiquetas para que no se encimen: ys en píxeles, gap mínimo, límites lo y hi
  function spread(ys, gap = 14, lo = -Infinity, hi = Infinity) {
    const ix = ys.map((y, i) => i).sort((a, b) => ys[a] - ys[b]),
      out = ys.slice();
    for (let k = 0; k < ix.length; k++) {
      const i = ix[k];
      out[i] = Math.max(out[i], lo + 0, k ? out[ix[k - 1]] + gap : -Infinity);
    }
    for (let k = ix.length - 1; k >= 0; k--) {
      const i = ix[k];
      out[i] = Math.min(out[i], k < ix.length - 1 ? out[ix[k + 1]] - gap : hi);
    }
    return out;
  }
  function text(c, s, x, y, col, px = 13, align = 'left', wt = 400, halo = true) {
    s = String(s);
    if (s.includes('_')) {
      const parts = [];
      let last = 0;
      const re = /_([A-Za-zα-ω0-9]+)/g;
      let m;
      while ((m = re.exec(s))) {
        if (m.index > last) parts.push([s.slice(last, m.index), 0]);
        parts.push([m[1], 1]);
        last = re.lastIndex;
      }
      if (last < s.length) parts.push([s.slice(last), 0]);
      const sp = Math.round(px * 0.72);
      const ws = parts.map(([t, sb]) => {
        c.font = font(sb ? sp : px, wt);
        return c.measureText(t).width;
      });
      const tw = ws.reduce((a, b) => a + b, 0);
      let x0 = align === 'right' ? x - tw : align === 'center' ? x - tw / 2 : x;
      parts.forEach(([t, sb], i) => {
        text(c, t, x0, sb ? y + px * 0.3 : y, col, sb ? sp : px, 'left', wt, halo);
        x0 += ws[i];
      });
      return;
    }
    c.font = font(px, wt);
    c.textAlign = align;
    c.textBaseline = 'middle';
    // que el texto quepa en el canvas: se recorre hacia adentro; si es más ancho que el canvas, se parte en dos renglones o se reduce
    const W = c.canvas && c.canvas.clientWidth,
      tw = c.measureText(s).width;
    const tf = c.getTransform();
    if (W && tf.b === 0 && tf.c === 0 && tf.e === 0 && tf.f === 0) {
      const avail = W - 8;
      if (tw > avail) {
        const sp = s.indexOf(' ', Math.floor(s.length / 2) - 4),
          cut = sp > 0 ? sp : s.lastIndexOf(' ', Math.floor(s.length / 2));
        const Hc = c.canvas.clientHeight;
        if (Hc && y + px * 1.15 > Hc) y = Hc - px * 1.15; // el segundo renglón no se sale por abajo
        if (cut > 0 && px >= 11) {
          const a = s.slice(0, cut),
            b = s.slice(cut + 1);
          text(c, a, x, y - px * 0.58, col, px, align, wt, halo);
          text(c, b, x, y + px * 0.58, col, px, align, wt, halo);
          return;
        }
        c.font = font((px = Math.max(9, Math.floor((px * avail) / tw))), wt);
      }
      const w2 = c.measureText(s).width,
        left = align === 'center' ? x - w2 / 2 : align === 'right' ? x - w2 : x;
      if (left < 4) x += 4 - left;
      else if (left + w2 > W - 4) x -= left + w2 - (W - 4);
    }
    if (halo) {
      c.lineWidth = 4;
      c.strokeStyle = pal.panel;
      c.lineJoin = 'round';
      c.strokeText(s, x, y);
    }
    c.fillStyle = col;
    c.fillText(s, x, y);
  }
  /* texto con subíndice: tsub(c,'E','C',...) */
  function tsub(c, b, s, x, y, col, px = 14, align = 'left', wt = 400) {
    c.font = font(px, wt);
    const wb = c.measureText(b).width;
    c.font = font(Math.round(px * 0.72), wt);
    const ws = c.measureText(s).width;
    const x0 = align === 'right' ? x - wb - ws : align === 'center' ? x - (wb + ws) / 2 : x;
    text(c, b, x0, y, col, px, 'left', wt);
    text(c, s, x0 + wb, y + px * 0.3, col, Math.round(px * 0.72), 'left', wt);
  }
  function line(c, x1, y1, x2, y2, col, w = 1.5, dash) {
    c.beginPath();
    c.setLineDash(dash || []);
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
    c.setLineDash([]);
  }
  function dot(c, x, y, r, fill, stroke, sw = 2) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = sw;
      c.stroke();
    }
  }

  /* controles */
  function chips(sel, list, cur, on) {
    const el = $(sel);
    el.innerHTML = list
      .map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`)
      .join('');
    el.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      on(b.dataset.k);
    });
    return k => el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === k));
  }
  function range(sel, fmt, on) {
    const el = $(sel),
      out = $(sel + 'o');
    const upd = () => {
      if (out) out.innerHTML = fmt(+el.value);
    };
    el.addEventListener('input', () => {
      upd();
      on && on(+el.value);
    });
    upd();
    return {
      get v() {
        return +el.value;
      },
      set(v) {
        el.value = v;
        upd();
        on && on(+el.value);
      }
    };
  }

  /* física compartida */
  const MAT = CONST.MAT;
  const Eg = (m, T) => m.Eg0 - (m.a * T * T) / (T + m.b);
  // n_i(T) con la forma √(N_C N_V)(T/300)^{3/2} e^{−E_g(T)/2kT}, normalizada para dar el valor de tabla a 300 K
  const NIraw = (m, T) => Math.sqrt(m.Nc * m.Nv) * (T / 300) ** 1.5 * Math.exp(-Eg(m, T) / (2 * kB * T));
  const NI = (m, T) => NIraw(m, T) * (m.ni300 / NIraw(m, 300));
  const sci = (x, d = 2) => {
    if (!isFinite(x) || x <= 0) return '≈ 0';
    let e = Math.floor(Math.log10(x)),
      m = x / 10 ** e;
    if (+m.toFixed(d) >= 10) {
      m = 1;
      e++;
    }
    if (e >= -2 && e <= 3) return (+x.toPrecision(3)).toString();
    return m.toFixed(d) + '×10<sup>' + e + '</sup>';
  };
  const pw = v => {
    let e = Math.floor(v + 1e-9),
      m = 10 ** (v - e);
    if (m >= 9.95) {
      m = 1;
      e++;
    }
    return (m < 1.05 ? '' : m.toFixed(1) + '×') + '10<sup>' + e + '</sup>';
  };
  const gauss = () => {
    let u = 0,
      v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v);
  };
  const supn = n =>
    String(n)
      .split('')
      .map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(ch)] || (ch === '-' ? '⁻' : ch))
      .join('');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function wl2rgb(nm, a = 1) {
    let r = 0,
      g = 0,
      b = 0;
    if (nm >= 380 && nm < 440) {
      r = (440 - nm) / 60;
      b = 1;
    } else if (nm < 490) {
      g = (nm - 440) / 50;
      b = 1;
    } else if (nm < 510) {
      g = 1;
      b = (510 - nm) / 20;
    } else if (nm < 580) {
      r = (nm - 510) / 70;
      g = 1;
    } else if (nm < 645) {
      r = 1;
      g = (645 - nm) / 65;
    } else if (nm <= 780) {
      r = 1;
    }
    let f = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (780 - nm)) / 80 : 1;
    if (nm < 380 || nm > 780) {
      return `rgba(150,150,160,${a})`;
    }
    const k = v => Math.round(255 * Math.pow(v * f, 0.8));
    return `rgba(${k(r)},${k(g)},${k(b)},${a})`;
  }

  /* registro y animación */
  function reg(name, m) {
    mods[name] = m;
  }
  // complementos de una página existente (otra pestaña, otra vista): reciben init y frame junto con el módulo de la página
  const subs = {};
  function sub(view, m) {
    (subs[view] = subs[view] || []).push(m);
  }
  function tick(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016) * speed;
    last = t;
    const m = mods[cur];
    if (m && m.frame) {
      try {
        m.frame(dt);
      } catch (e) {
        console.error(e);
      }
    }
    (subs[cur] || []).forEach(x => {
      if (x.frame) {
        try {
          x.frame(dt);
        } catch (e) {
          console.error(e);
        }
      }
    });
    if (mods.hero && cur === 'inicio') {
      try {
        mods.hero.frame(dt);
      } catch (e) {
        console.error(e);
      }
    }
    requestAnimationFrame(tick);
  }
  const M = window.MANIFEST,
    stationIds = M.stations.map(s => s.id),
    views = ['inicio', ...stationIds, ...M.pages.flatMap(g => g.items.map(i => i.id))];
  function show() {
    const h = location.hash.slice(1),
      v = views.includes(h) ? h : 'inicio';
    if (cur && mods[cur] && mods[cur].stop) mods[cur].stop();
    cur = v;
    if (stationIds.includes(v)) {
      try {
        localStorage.setItem('lab-last', v);
      } catch (e) {}
    }
    views.forEach(k => {
      const s = $('#v-' + k);
      if (s) s.classList.toggle('on', k === v);
    });
    $$('#tabs a').forEach(a => {
      if (a.hash === '#' + v) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.body.classList.remove('nav-open');
    if (mods[v] && mods[v].start) {
      try {
        mods[v].start();
      } catch (e) {
        console.error(e);
      }
    }
    if (v === 'inicio' && mods.hero && mods.hero.start) mods.hero.start();
  }
  function speedUI() {
    const bs = $$('.top .spd button');
    if (!bs.length) return;
    const set = k => bs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === k)));
    bs.forEach(
      b =>
        (b.onclick = () => {
          speed = +b.dataset.v;
          set(b.dataset.v);
          try {
            localStorage.setItem('lab-speed', b.dataset.v);
          } catch (e) {}
        })
    );
    set(String(speed));
  }
  function tabs() {
    document.addEventListener('click', ev => {
      const b = ev.target.closest('.stabs button');
      if (!b) return;
      const sec = b.closest('section'),
        t = b.dataset.t;
      sec.querySelectorAll('.stabs button').forEach(x => x.setAttribute('aria-selected', x === b));
      sec.querySelectorAll('.pane').forEach(p => (p.hidden = p.dataset.p !== t));
      if (t === 'sim') {
        const m = mods[cur];
        requestAnimationFrame(() => {
          if (m && m.start) m.start();
          if (m && m.resize) m.resize();
        });
      }
      if (t === 'exp' && LAB.expReplot) LAB.expReplot(cur);
    });
  }
  /* progreso guardado por estación */
  let PR = {};
  try {
    PR = JSON.parse(localStorage.getItem('lab-prog') || '{}');
  } catch (e) {}
  function paint() {
    let done = 0;
    const total = stationIds.length;
    $$('.bdg').forEach(b => {
      const p = PR[b.dataset.k];
      if (!p) {
        b.textContent = '';
        b.className = 'bdg';
        return;
      }
      const full = p.n >= p.t;
      if (full) done++;
      b.textContent = full && p.ok === p.t ? '✓' : p.ok + '/' + p.t;
      b.className = 'bdg' + (full ? ' done' : '');
    });
    $$('.prog-n').forEach(e => (e.textContent = done + ' de ' + total));
    $$('.rnode').forEach(n => {
      const p = PR[n.dataset.k];
      n.classList.toggle('done', !!p && p.n >= p.t);
    });
    $$('.prog-bar i').forEach(e => (e.style.width = (done / total) * 100 + '%'));
  }
  // avance de las preguntas: refleja las respuestas guardadas de la estación; reset = el alumno pidió reintentar
  function prog(k, ok, n, t, reset) {
    if (reset) delete PR[k];
    else if (!n) return;
    else PR[k] = { ok, n, t };
    try {
      localStorage.setItem('lab-prog', JSON.stringify(PR));
    } catch (e) {}
    paint();
  }
  // si el navegador no deja guardar (algunas vistas previas o modos privados), se avisa una vez en el inicio
  setTimeout(() => {
    let ok = true;
    try {
      localStorage.setItem('lab-t', '1');
      ok = localStorage.getItem('lab-t') === '1';
      localStorage.removeItem('lab-t');
    } catch (e) {
      ok = false;
    }
    const h = $('#v-inicio');
    if (!ok && h && !$('.storewarn'))
      h.insertAdjacentHTML(
        'afterbegin',
        '<p class="storewarn"><b>Tu avance no se guarda en este navegador.</b> Aquí no se permite el almacenamiento local, así que tus respuestas y mediciones se perderán al cerrar. Usa «Guardar mi sesión», en el menú lateral, para descargarlas, o abre el laboratorio desde su propia dirección.</p>'
      );
  }, 0);
  /* La simulación no se pierde al bajar a los controles: la figura se queda fija arriba si cabe en la pantalla
     (en computadora junto al panel; en celular arriba, con los controles y lecturas pasando por debajo). */
  function stickFigs() {
    const mob = innerWidth <= 880;
    $$('.lab>figure, .lab>.stack').forEach(f => {
      const cvs = [...f.querySelectorAll('canvas')],
        hc = cvs.length ? cvs.reduce((t, c) => t + c.offsetHeight, 0) : f.offsetHeight;
      f.classList.toggle(
        'stick',
        mob ? hc > 0 && hc < innerHeight * 0.62 : f.offsetHeight > 0 && f.offsetHeight < innerHeight - 84
      );
    });
  }
  addEventListener('resize', stickFigs);
  addEventListener('hashchange', () => setTimeout(stickFigs, 60));
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => stickFigs());
    setTimeout(() => $$('.lab>figure, .lab>.stack').forEach(f => ro.observe(f)), 0);
  }
  /* Botones «Copiar» genéricos: <button data-copy="id-del-elemento"> */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const src = document.getElementById(b.dataset.copy),
      m = b.parentElement.querySelector('.msg');
    const say = t => {
      if (m) {
        m.textContent = t;
        setTimeout(() => {
          m.textContent = '';
        }, 2500);
      }
    };
    try {
      navigator.clipboard.writeText(src.textContent).then(
        () => say('Copiado.'),
        () => say('No se pudo copiar; selecciona el texto.')
      );
    } catch (err) {
      say('No se pudo copiar; selecciona el texto.');
    }
  });
  /* Accesibilidad: cada canvas se anuncia como imagen con una descripción (su pie de figura o el título de la vista) */
  function labelCanvases() {
    $$('canvas').forEach(c => {
      if (c.hasAttribute('aria-label')) {
        c.setAttribute('role', 'img');
        return;
      }
      const fig = c.closest('figure'),
        cap = fig && fig.querySelector('figcaption'),
        sec = c.closest('section.mod'),
        h = sec && sec.querySelector('h2');
      const t = (cap ? cap.textContent : h ? 'Simulación: ' + h.textContent : 'Simulación')
        .replace(/\s+/g, ' ')
        .trim();
      c.setAttribute('role', 'img');
      c.setAttribute(
        'aria-label',
        t.slice(0, 220) + '. Los controles de la vista permiten cambiarla y las lecturas dan sus valores.'
      );
    });
  }
  setTimeout(labelCanvases, 0);
  /* Contador de visitas (opcional): se activa poniendo el código de GoatCounter en manifest.json → "goatcounter" */
  (() => {
    const gc = (window.MANIFEST || {}).goatcounter;
    if (
      !gc ||
      /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname) ||
      location.protocol === 'file:'
    )
      return;
    const base = 'https://' + gc + '.goatcounter.com';
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = base + '/count';
    document.head.appendChild(s);
    fetch(base + '/counter/TOTAL.json')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        const box = document.getElementById('visits');
        if (!d || !box || d.count == null) return;
        box.querySelector('b').textContent = String(d.count)
          .replace(/[,.\s]/g, '')
          .replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
        box.hidden = false;
      })
      .catch(() => {});
  })();
  /* Panel de control uniforme: ordena los hijos directos de cada panel lateral siempre igual */
  function tidyPanels() {
    const rank = e => {
      const c = e.classList;
      if (
        c.contains('ctl') ||
        c.contains('check') ||
        c.contains('sub') ||
        c.contains('side') ||
        c.contains('chips')
      )
        return 0;
      if (c.contains('row')) return 1;
      if (c.contains('read')) return 2;
      if (c.contains('verdict')) return 3;
      if (e.tagName === 'CANVAS') return 4;
      return 5; // textos: guías, notas y explicaciones
    };
    $$('.lab > .side').forEach(sd => {
      const kids = [...sd.children].map((e, i) => [e, rank(e), i]);
      kids.sort((a, b) => a[1] - b[1] || a[2] - b[2]).forEach(([e]) => sd.appendChild(e));
    });
  }
  function init() {
    tidyPanels();
    speedUI();
    tabs();
    paint();
    try {
      const last = localStorage.getItem('lab-last'),
        a = last && $('#tabs a[href="#' + last + '"]');
      if (a) {
        $('#cont').href = '#' + last;
        $('#contn').textContent = a.textContent.trim();
        const en = $('#enter');
        if (en) {
          en.href = '#' + last;
          en.textContent = 'Continuar: ' + a.textContent.trim();
        }
      } else {
        $('#cont small').textContent = 'Empieza aquí';
      }
    } catch (e) {}
    /* botón ☰: en celular abre el menú encima; en computadora oculta o muestra el menú lateral (y lo recuerda) */
    const wide = () => innerWidth > 1000,
      mb = $('#menu');
    try {
      if (localStorage.getItem('lab-side') === 'oculto') document.body.classList.add('side-hidden');
    } catch (e) {}
    const lab = () => {
      if (mb)
        mb.setAttribute(
          'aria-label',
          wide()
            ? document.body.classList.contains('side-hidden')
              ? 'Mostrar el menú de estaciones'
              : 'Ocultar el menú de estaciones'
            : 'Abrir el menú de estaciones'
        );
    };
    if (mb)
      mb.addEventListener('click', () => {
        if (!wide()) {
          document.body.classList.toggle('nav-open');
          return;
        }
        const h = document.body.classList.toggle('side-hidden');
        try {
          localStorage.setItem('lab-side', h ? 'oculto' : 'visible');
        } catch (e) {}
        lab();
        setTimeout(() => dispatchEvent(new Event('resize')), 0);
      });
    addEventListener('resize', lab);
    lab();
    const sc = $('#scrim');
    if (sc) sc.addEventListener('click', () => document.body.classList.remove('nav-open'));
    const rs = $('#progreset');
    if (rs)
      rs.addEventListener('click', () => {
        PR = {};
        try {
          localStorage.removeItem('lab-prog');
        } catch (e) {}
        paint();
      });
    for (const k in mods)
      if (mods[k].init) {
        try {
          mods[k].init();
        } catch (e) {
          console.error(k, e);
        }
      }
    for (const k in subs)
      subs[k].forEach(x => {
        if (x.init) {
          try {
            x.init();
          } catch (e) {
            console.error(k, e);
          }
        }
      });
    window.addEventListener('hashchange', () => {
      show();
      window.scrollTo(0, 0);
    });
    const ro = new ResizeObserver(() => {
      const m = mods[cur];
      if (m && m.resize) m.resize();
      if (cur === 'inicio' && mods.hero && mods.hero.resize) mods.hero.resize();
    });
    ro.observe(document.body);
    show();
    requestAnimationFrame(tick);
    try {
      renderMathInElement(document.body, {
        delimiters: [
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false }
        ]
      });
    } catch (e) {}
  }
  return {
    phys: {},
    prog,
    $,
    $$,
    kB,
    pal,
    rgba,
    fit,
    font,
    text,
    spread,
    tsub,
    line,
    dot,
    chips,
    range,
    MAT,
    Eg,
    NI,
    sci,
    pw,
    gauss,
    clamp,
    supn,
    wl2rgb,
    reg,
    sub,
    init,
    get cur() {
      return cur;
    }
  };
})();
