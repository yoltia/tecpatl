(() => {
  const L = LAB,
    { pal, rgba } = L;
  const STEPS = [
    [
      'Oblea de silicio tipo p',
      'Partimos de una oblea de silicio monocristalino dopada con boro, pulida a espejo. Todo el transistor se construirá en unas cuantas micras de su superficie.',
      'red'
    ],
    [
      'Oxidación térmica',
      'En un horno a unos 1000 °C con oxígeno, el silicio de la superficie se convierte en SiO₂. Esta capa, de apenas unos nanómetros, será el aislante de la compuerta.',
      'fet'
    ],
    [
      'Depósito de polisilicio',
      'Por depósito químico en fase vapor (CVD) se cubre el óxido con silicio policristalino muy dopado: será el electrodo de la compuerta.',
      'fet'
    ],
    [
      'Resina fotosensible',
      'Se reparte una gota de resina sobre la oblea que gira a miles de revoluciones por minuto, para dejar una película uniforme.',
      'luz'
    ],
    [
      'Exposición con luz ultravioleta',
      'Una máscara deja pasar la luz solo donde la resina debe eliminarse. En los chips más avanzados se usa luz ultravioleta extrema de 13.5 nm: la longitud de onda limita qué tan pequeño se puede dibujar.',
      'luz'
    ],
    [
      'Revelado',
      'Un líquido revelador disuelve la resina expuesta. Queda una "plantilla" de resina justo donde irá la compuerta.',
      null
    ],
    [
      'Grabado',
      'Un plasma de iones reactivos elimina el polisilicio y el óxido que no están protegidos por la resina. Es un grabado anisotrópico: corta hacia abajo, no de lado.',
      null
    ],
    [
      'Retiro de la resina',
      'Se elimina la resina. La compuerta de polisilicio sobre su óxido delgado ya tiene su forma final.',
      null
    ],
    [
      'Implantación de iones',
      'Iones de arsénico o fósforo se aceleran contra la oblea. La compuerta funciona como máscara: la fuente y el drenaje n⁺ quedan alineados automáticamente con ella.',
      'red'
    ],
    [
      'Recocido',
      'Un calentamiento rápido repara la red dañada por los iones y coloca a los átomos de dopante en sitios de la red, donde se vuelven donadores activos.',
      'red'
    ],
    [
      'Aislante y contactos metálicos',
      'Se deposita un aislante, se abren ventanas por litografía y se rellenan con metal. Así nacen las terminales de fuente (S), compuerta (G) y drenaje (D). Un chip moderno repite este tipo de pasos cientos de veces y apila más de diez niveles de interconexiones de cobre.',
      'fet'
    ]
  ];
  let cv,
    cm,
    step = 0,
    auto = false,
    at = 0,
    t = 0;
  function drawFab(dt) {
    const w = cv.clientWidth,
      h = 330,
      { c } = L.fit(cv, h);
    t += dt;
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const ys = 200,
      gx0 = w * 0.42,
      gx1 = w * 0.58,
      ox = 7,
      po = 26,
      rs = 18,
      x0 = 20,
      x1 = w - 20;
    // sustrato
    c.fillStyle = pal.vbf;
    c.fillRect(x0, ys, x1 - x0, h - 20 - ys);
    L.text(c, 'silicio tipo p (sustrato)', x0 + 10, h - 34, pal.vb, 13, 'left', 700);
    // regiones n+
    if (step >= 8) {
      const grow = step >= 9 ? 1 : 0.75,
        r = (gx0 - x0) * 0.45;
      [
        [x0 + (gx0 - x0) * 0.5, 'fuente n⁺'],
        [x1 - (x1 - gx1) * 0.5, 'drenaje n⁺']
      ].forEach(([cx, l]) => {
        c.fillStyle = rgba(pal.cb, 0.55);
        c.beginPath();
        c.ellipse(cx, ys, r * grow + (cx < w / 2 ? 0 : 0), 34 * grow, 0, 0, Math.PI);
        c.fill();
        L.text(c, l, cx, ys + 18, pal.cb, 13, 'center', 700);
      });
    }
    const gateOnly = step >= 6;
    const span = (y, hh, col, full) => {
      c.fillStyle = col;
      if (full) c.fillRect(x0, y, x1 - x0, hh);
      else c.fillRect(gx0, y, gx1 - gx0, hh);
    };
    if (step >= 1) span(ys - ox, ox, '#c9d3df', !gateOnly);
    if (step >= 2) span(ys - ox - po, po, '#7d8796', !gateOnly);
    if (step >= 3 && step <= 6) {
      const y = ys - ox - po - rs;
      if (step <= 4) {
        c.fillStyle = '#d98ad0';
        c.fillRect(x0, y, x1 - x0, rs);
        if (step === 4) {
          c.fillStyle = rgba('rgb(120,40,160)', 0.55);
          c.fillRect(x0, y, gx0 - x0, rs);
          c.fillRect(gx1, y, x1 - gx1, rs);
        }
      } else {
        c.fillStyle = '#d98ad0';
        c.fillRect(gx0, y, gx1 - gx0, rs);
      }
    }
    if (step === 4) {
      c.fillStyle = '#2b2f36';
      c.fillRect(gx0, 40, gx1 - gx0, 12);
      c.fillStyle = rgba(pal.mut, 0.3);
      c.fillRect(x0, 40, x1 - x0, 12);
      c.fillStyle = '#2b2f36';
      c.fillRect(gx0, 40, gx1 - gx0, 12);
      L.text(c, 'máscara', x0 + 6, 32, pal.ink, 12, 'left', 600);
      for (let x = x0 + 12; x < x1; x += 22) {
        if (x > gx0 - 4 && x < gx1 + 4) continue;
        const ph = (t * 2 + x / 50) % 1;
        L.line(c, x, 52, x, ys - ox - po - rs, rgba('rgb(140,70,220)', 0.35), 2);
        L.dot(c, x, 52 + ph * (ys - ox - po - rs - 52), 3, 'rgb(140,70,220)');
      }
      L.text(c, 'luz ultravioleta', w / 2, 20, 'rgb(120,60,200)', 13, 'center', 700);
    }
    if (step === 6)
      for (let k = 0; k < 18; k++) {
        const x = x0 + ((k * 53 + t * 60) % (x1 - x0));
        if (x > gx0 - 2 && x < gx1 + 2) continue;
        const y = 60 + ((k * 37 + t * 140) % 120);
        L.dot(c, x, y, 3, rgba('rgb(255,140,60)', 0.8));
      }
    if (step === 6) L.text(c, 'plasma de grabado', w / 2, 30, 'rgb(220,110,40)', 13, 'center', 700);
    if (step === 8) {
      for (let x = x0 + 14; x < x1; x += 26) {
        const ph = (t * 1.5 + x / 80) % 1,
          yend = x > gx0 && x < gx1 ? ys - ox - po : ys;
        L.line(c, x, 40 + ph * (yend - 50), x, 52 + ph * (yend - 50), pal.cb, 2.5);
        L.dot(c, x, 54 + ph * (yend - 50), 3, pal.cb);
      }
      L.text(c, 'haz de iones de fósforo o arsénico', w / 2, 22, pal.cb, 13, 'center', 700);
    }
    if (step === 9) {
      const g = c.createLinearGradient(0, 0, 0, ys);
      g.addColorStop(0, 'rgba(255,120,40,0)');
      g.addColorStop(1, `rgba(255,120,40,${0.25 + 0.1 * Math.sin(t * 4)})`);
      c.fillStyle = g;
      c.fillRect(x0, 40, x1 - x0, ys - 40);
      L.text(c, 'recocido térmico rápido', w / 2, 30, 'rgb(220,100,30)', 13, 'center', 700);
    }
    if (step >= 10) {
      const yi = ys - ox - po - 40;
      c.fillStyle = rgba(pal.mut, 0.22);
      c.fillRect(x0, yi, x1 - x0, ys - yi);
      c.fillStyle = '#7d8796';
      c.fillRect(gx0, ys - ox - po, gx1 - gx0, po);
      c.fillStyle = '#c9d3df';
      c.fillRect(gx0, ys - ox, gx1 - gx0, ox);
      const xs = x0 + (gx0 - x0) * 0.5,
        xd = x1 - (x1 - gx1) * 0.5,
        xg = (gx0 + gx1) / 2;
      [
        [xs, ys, 'S'],
        [xg, ys - ox - po, 'G'],
        [xd, ys, 'D']
      ].forEach(([x, yb, l]) => {
        c.fillStyle = '#c47a3a';
        c.fillRect(x - 9, yi - 22, 18, yb - yi + 22);
        c.fillRect(x - 30, yi - 30, 60, 10);
        L.text(c, l, x, yi - 44, pal.ink, 16, 'center', 700);
      });
      L.text(c, 'canal (se forma al aplicar V_GS > V_T)', w / 2, ys + 52, pal.ink, 12, 'center', 600);
    }
    if (step >= 1 && step < 6) {
      if (step >= 2) L.text(c, 'polisilicio', x1 - 8, ys - ox - po / 2, '#fff', 12, 'right', 700, false);
      L.text(
        c,
        'óxido',
        x1 - 8,
        ys - ox - (step >= 2 ? po : 0) - (step >= 3 ? rs : 0) - 8,
        pal.mut,
        12,
        'right'
      );
      if (step >= 3) L.text(c, 'resina', x0 + 8, ys - ox - po - rs - 8, '#b05aa6', 12, 'left', 700);
    }
    if (step >= 6 && step < 10) {
      L.text(
        c,
        'compuerta de polisilicio sobre óxido delgado',
        (gx0 + gx1) / 2,
        ys - ox - po - 14,
        pal.ink,
        12,
        'center',
        600
      );
    }
    const [ti, tx, stn] = STEPS[step],
      $ = L.$;
    $('#fstep').textContent = 'Paso ' + (step + 1) + ' de ' + STEPS.length + ': ' + ti;
    if ($('#ftext')._s !== step) {
      $('#ftext')._s = step;
      $('#ftext').textContent = tx;
      const a = $('#flink');
      if (stn) {
        a.hidden = false;
        a.href = '#' + stn;
        a.textContent =
          'Relación con la estación: ' +
          { red: 'Red y dopado', fet: 'JFET y MOSFET', luz: 'Luz y semiconductores' }[stn];
      } else a.hidden = true;
    }
    if (auto) {
      at += dt;
      if (at > 3.2) {
        at = 0;
        step = (step + 1) % STEPS.length;
      }
    }
  }
  const MOORE = [
    [1971, 2300, 'Intel 4004'],
    [1978, 29000, 'Intel 8086'],
    [1985, 275000, 'Intel 80386'],
    [1993, 3.1e6, 'Pentium'],
    [2000, 4.2e7, 'Pentium 4'],
    [2006, 2.91e8, 'Core 2 Duo'],
    [2008, 7.31e8, 'Core i7'],
    [2017, 4.3e9, 'Apple A11'],
    [2020, 1.6e10, 'Apple M1'],
    [2022, 8.0e10, 'NVIDIA H100'],
    [2024, 2.08e11, 'NVIDIA B200']
  ];
  function drawMoore() {
    const w = cm.clientWidth;
    if (!w) return;
    const h = 340,
      { c } = L.fit(cm, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 60,
      x1 = w - 20,
      y0 = h - 36,
      y1 = 16,
      X = y => x0 + ((y - 1968) / (2027 - 1968)) * (x1 - x0),
      Y = n => y0 - ((Math.log10(n) - 3) / (12 - 3)) * (y0 - y1);
    for (let e = 3; e <= 12; e += 3) {
      L.line(c, x0, Y(10 ** e), x1, Y(10 ** e), pal.line, 1);
      L.text(c, '10' + L.supn(e), x0 - 8, Y(10 ** e), pal.mut, 12, 'right');
    }
    [1970, 1980, 1990, 2000, 2010, 2020].forEach(y =>
      L.text(c, String(y), X(y), y0 + 16, pal.mut, 12, 'center')
    );
    c.beginPath();
    for (let y = 1971; y <= 2026; y++) {
      const n = 2300 * 2 ** ((y - 1971) / 2);
      y === 1971 ? c.moveTo(X(y), Y(n)) : c.lineTo(X(y), Y(Math.min(n, 1e12)));
    }
    c.strokeStyle = rgba(pal.vb, 0.6);
    c.lineWidth = 2;
    c.setLineDash([6, 5]);
    c.stroke();
    c.setLineDash([]);
    L.text(c, 'línea: el doble cada 2 años', X(2012), Y(1e5), pal.vb, 12, 'center', 700);
    MOORE.forEach(([y, n, l], i) => {
      L.dot(c, X(y), Y(n), 6, pal.cb, pal.panel, 2);
      const r = i % 2 && i < 9;
      L.text(c, l, X(y) + (r ? 10 : -10), Y(n) + (r ? 12 : -4), pal.ink, 12, r ? 'left' : 'right', 600);
    });
    L.text(c, 'transistores por chip (escala logarítmica)', x0 + 6, y1 + 4, pal.mut, 12);
    [
      [2007, 'high-k', 'right'],
      [2011, 'FinFET', 'left'],
      [2022, 'GAA', 'left']
    ].forEach(([y, l, al]) => {
      L.line(c, X(y), y1 + 14, X(y), y0, rgba(pal.ink, 0.25), 1, [3, 4]);
      L.text(c, l, X(y) + (al === 'left' ? 4 : -4), y0 - 10, pal.mut, 11, al, 600);
    });
  }
  L.reg('industria', {
    init() {
      cv = L.$('#fab');
      cm = L.$('#moore');
      if (L.indExtra) L.indExtra.init();
      L.$('#fprev').addEventListener('click', () => {
        step = (step + STEPS.length - 1) % STEPS.length;
        auto = false;
        L.$('#fauto').checked = false;
      });
      L.$('#fnext').addEventListener('click', () => {
        step = (step + 1) % STEPS.length;
        auto = false;
        L.$('#fauto').checked = false;
      });
      L.$('#fauto').addEventListener('change', e => {
        auto = e.target.checked;
        at = 0;
      });
    },
    start() {
      cm._w = 0;
    },
    resize() {
      cm._w = 0;
    },
    frame(dt) {
      if (L.indExtra) L.indExtra.frame(dt);
      if (cv.clientWidth) drawFab(dt);
      if (cm.clientWidth && cm._w !== cm.clientWidth) {
        drawMoore();
        cm._w = cm.clientWidth;
      }
    }
  });
})();
