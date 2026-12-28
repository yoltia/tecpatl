/* Hojas de datos en 3D: el encapsulado real (DO-35 de vidrio, TO-92 de epoxi), un corte que deja ver el chip,
   el marco de terminales y los hilos de conexión, y el chip por dentro (corte transversal esquemático).
   Encapsulados en mm con las dimensiones de las hojas de datos; el chip y su corte son ilustrativos. */
(function () {
  const L = LAB,
    { pal } = L,
    G = () => L.g3;
  const S = { dev: '1N4148', mode: 'pkg', dep: true, vr: 0 };
  // colores de las regiones del corte (mismo código que el curso: n en azules, p en rojos)
  const C = {
    np: '#2f6db5',
    n: '#86b6e6',
    nm: '#b7d3f0',
    pp: '#d9566a',
    p: '#f0a3ae',
    ox: '#dfe7f1',
    al: '#b9c0ca',
    poly: '#8a63cf',
    au: '#d4a017',
    cu: '#b87333',
    epo: '#26292f',
    lead: '#c9ced6',
    si: '#6b7380',
    glass: '#a9d8e6'
  };
  // terminales y su función según la hoja de datos (onsemi TO-92: P2N2222A estilo 17, 2N7000 estilo 22)
  const PINS = {
    '2N2222A': [
      ['1', 'C', 'colector'],
      ['2', 'B', 'base'],
      ['3', 'E', 'emisor']
    ],
    '2N7000': [
      ['1', 'S', 'fuente'],
      ['2', 'G', 'compuerta'],
      ['3', 'D', 'drenaje']
    ],
    IRF540N: [
      ['1', 'G', 'compuerta'],
      ['2', 'D', 'drenaje'],
      ['3', 'S', 'fuente']
    ]
  };
  const TXT = {
    '1N4148': {
      pkg: '<b>DO-35 de vidrio</b>, unos 4 mm de largo y 1.9 mm de diámetro. El vidrio es transparente: con lupa se ve el chip prensado entre dos pernos. La franja negra marca el <b>cátodo</b>.',
      cut: 'Construcción de doble perno: el chip de silicio (≈ 0.5 mm, ilustrativo) queda prensado entre dos pernos de cobre recubierto, sellados dentro del tubo de vidrio. No hay hilos de conexión: por eso el encapsulado es tan pequeño y rápido (C<sub>D</sub> ≈ 4 pF).',
      die: '<b>Diodo planar epitaxial.</b> Sobre un sustrato n<sup>+</sup> (el cátodo, abajo) crece una capa n; por una ventana del óxido se difunde una región p<sup>+</sup> (el ánodo). La unión PN es la frontera entre el rojo y el azul: ahí está toda la física de la estación de la unión.'
    },
    '2N2222A': {
      pkg: '<b>TO-92 de epoxi</b>: 4.5 a 5.2 mm de alto, 4.3 a 5.3 mm de ancho. Con la cara plana hacia ti y las patas hacia abajo, de izquierda a derecha: <b>1 colector, 2 base, 3 emisor</b> (P2N2222A de onsemi). ¡Ojo! Otros fabricantes usan el orden E-B-C: revisa siempre la hoja.',
      cut: 'Dentro del epoxi: el chip va soldado sobre la plataforma de la terminal del <b>colector</b>, porque la parte de atrás del chip es el colector. Dos hilos muy finos (≈ 25 µm) conectan el emisor y la base del chip con sus terminales.',
      die: '<b>Transistor planar epitaxial NPN.</b> Sustrato n<sup>+</sup> y capa n: el colector. Dentro, un pozo p: la base. Dentro de la base, una región n<sup>+</sup> muy dopada: el emisor. La base mide menos de un micrómetro de grueso: por eso casi todos los electrones del emisor la cruzan y llegan al colector (β ≈ 200).'
    },
    '2N7000': {
      pkg: '<b>TO-92 de epoxi</b>. Con la cara plana hacia ti: <b>1 fuente, 2 compuerta, 3 drenaje</b> (onsemi, estilo 22). Otros fabricantes usan otro orden.',
      cut: 'El chip va sobre la plataforma de la terminal del <b>drenaje</b>: en este MOSFET la parte de atrás del chip es el drenaje. Los hilos conectan la fuente y la compuerta.',
      die: '<b>MOSFET vertical de doble difusión (DMOS).</b> A diferencia del MOSFET de la estación, la corriente no corre por la superficie de fuente a drenaje: entra por la fuente, cruza el canal bajo la compuerta (la delgada franja del cuerpo p) y <b>baja</b> por la capa n<sup>−</sup> hasta el sustrato, que es el drenaje. Así el chip aguanta 60 V en la capa n<sup>−</sup> y caben miles de celdas en paralelo.'
    }
  };

  TXT['IRF540N'] = {
    pkg: '<b>TO-220AB</b>: cuerpo de epoxi de unos 10 × 9 mm con una lengüeta metálica que se atornilla a un disipador. Con la cara del texto hacia ti: <b>1 compuerta, 2 drenaje, 3 fuente</b>. La lengüeta también es el drenaje: cuidado al montarla sobre un disipador conectado a tierra.',
    cut: 'El chip, de varios mm², va soldado directo sobre la lengüeta de cobre: su parte de atrás es el drenaje y el calor sale por ahí hacia el disipador. Hilos gruesos de aluminio conectan la fuente (varios, porque llevan decenas de amperes) y la compuerta.',
    die: '<b>MOSFET vertical (HEXFET)</b>: la misma estructura DMOS del 2N7000, repetida en miles de celdas hexagonales en paralelo sobre un chip grande. Más celdas, menos resistencia: 44 mΩ en lugar de 5 Ω. La capa de deriva n⁻ es más gruesa para aguantar 100 V.'
  };
  // zonas de agotamiento sobre la cara del corte: [x0, x1, z0, z1] por dispositivo, a polarización cero; se ensanchan con √(1 + V_R/V_bi)
  const DEP = {
    '1N4148': w => [
      [-2.6 - w, 2.6 + w, 4.6 - w, 4.6],
      [-2.6 - w, -2.6, 4.6, 6],
      [2.6, 2.6 + w, 4.6, 6]
    ],
    '2N2222A': w => [
      [-4.5 - w, 4.5 + w, 5 - w, 5],
      [-4.5 - w, -4.5, 5, 7],
      [4.5, 4.5 + w, 5, 7],
      [-2.8 - 0.25, 0.6 + 0.25, 6.2 - 0.25, 6.2],
      [-2.8 - 0.25, -2.8, 6.2, 7],
      [0.6, 0.85, 6.2, 7]
    ],
    '2N7000': w => [
      [-9, -1.6 + w, 6.4 - w, 6.4],
      [-1.6, -1.6 + w, 6.4, 9],
      [1.6 - w, 9, 6.4 - w, 6.4],
      [1.6 - w, 1.6, 6.4, 9]
    ]
  };
  DEP['IRF540N'] = DEP['2N7000'];
  let cv,
    V,
    P = null;
  function to92(dev, cut) {
    const g = G(),
      out = [],
      r = 2.45,
      cy = -0.4,
      yf = -1.5,
      H = 4.8,
      xf = Math.sqrt(r * r - (yf - cy) ** 2),
      t0 = Math.atan2(yf - cy, xf),
      poly = [];
    for (let i = 0; i <= 24; i++) {
      const t = t0 + ((Math.PI - 2 * t0) * i) / 24;
      poly.push([r * Math.cos(t), cy + r * Math.sin(t)]);
    }
    poly.reverse();
    out.push(...g.prism(poly, 0, H, C.epo, cut ? { a: 0.18, edge: 'rgba(120,130,145,.55)' } : {}));
    // terminales: 0.45 mm de lado, paso de 1.27 mm, 12.7 mm de largo mínimo (se dibujan 9 mm)
    const xs = [-1.27, 0, 1.27],
      pins = PINS[dev];
    xs.forEach((x, k) => {
      out.push(...g.box(x - 0.22, x + 0.22, -0.62, -0.18, -6, cut ? 2.4 : 0.05, C.lead));
      out.push(
        g.lab([x, -0.4, -6.8], pins[k][0], pal.ink, { px: 14 }),
        g.lab([x, -0.4, -7.7], pins[k][1], pal.cb, { px: 13 })
      );
    });
    out.push(
      g.lab([0, -0.4, -8.9], pins.map(q => q[0] + ' ' + q[2]).join(' · '), pal.mut, { px: 12, wt: 600 })
    );
    if (!cut) {
      out.push(
        g.lab([0, yf - 0.05, 3.3], dev === '2N7000' ? '2N7000' : 'P2N2222A', '#e8ebf2', {
          px: 11,
          top: false,
          wt: 600
        })
      );
      return out;
    }
    // plataforma del chip en la terminal 1 (colector) o 3 (drenaje), chip y dos hilos
    const kp = dev === '2N2222A' ? 0 : 2,
      xp = xs[kp];
    out.push(...g.box(-0.85, 0.85, -0.62, -0.18, 2.4, 3.9, C.lead)); // plataforma
    out.push(...g.box(Math.min(xp, 0) - 0.22, Math.max(xp, 0) + 0.22, -0.62, -0.18, 2.4, 2.75, C.lead));
    out.push(...g.box(-0.3, 0.3, -0.92, -0.62, 2.85, 3.45, C.si)); // chip de silicio (ilustrativo)
    const pad = [
        [-0.15, -0.93, 3.3],
        [0.15, -0.93, 3.3]
      ],
      others = [0, 1, 2].filter(k => k !== kp);
    others.forEach((k, q) => out.push(...g.wire(pad[q], [xs[k], -0.64, 2.35], 0.7, C.au, 2.2, [0, -1, 0])));
    out.push(
      g.lab([2.7, -1.4, 3.7], 'chip', pal.ink, { px: 12, align: 'left' }),
      g.lab([2.7, -1.4, 2.7], 'hilos de oro', '#b8860b', { px: 12, align: 'left' }),
      g.lab([2.7, -1.4, 1.7], 'marco de terminales', pal.mut, { px: 12, align: 'left' }),
      g.lab([-2.8, -1, 4.7], 'epoxi', pal.mut, { px: 12, align: 'right' })
    );
    out.push(
      g.seg([2.6, -1.4, 3.7], [0.3, -0.95, 3.2], pal.mut, 1),
      g.seg([2.6, -1.4, 1.7], [0.9, -0.62, 2.6], pal.mut, 1)
    );
    return out;
  }
  function to220(cut) {
    const g = G(),
      out = [],
      pins = PINS['IRF540N'];
    // lengüeta de cobre con agujero (aproximado con un marco) y cuerpo de epoxi
    out.push(
      ...g.box(-5.1, 5.1, 0.9, 2.2, 8.6, 15.2, '#c7ccd4'),
      ...g.box(-5.1, -1.8, 0.9, 2.2, 15.2, 15.9, '#c7ccd4'),
      ...g.box(1.8, 5.1, 0.9, 2.2, 15.2, 15.9, '#c7ccd4')
    );
    out.push(
      g.face(
        [
          [-1.8, 0.88, 15.2],
          [1.8, 0.88, 15.2],
          [1.8, 0.88, 11.8],
          [-1.8, 0.88, 11.8]
        ],
        '#9aa3b2'
      )
    );
    out.push(
      ...g.box(-5.1, 5.1, -2.4, 0.9, 0, 9.2, C.epo, cut ? { a: 0.18, edge: 'rgba(120,130,145,.55)' } : {})
    );
    out.push(...g.box(-5.1, 5.1, 0.9, 2.2, 0, 8.6, '#c7ccd4', cut ? { a: 0.5 } : {}));
    [-2.54, 0, 2.54].forEach((x, k) => {
      out.push(
        ...g.box(x - 0.4, x + 0.4, -0.5, 0, -12, cut ? 3 : 0.05, C.lead),
        ...g.box(x - 0.75, x + 0.75, -0.5, 0, -2.5, 0, C.lead)
      );
      out.push(
        g.lab([x, -0.3, -13], pins[k][0], pal.ink, { px: 14 }),
        g.lab([x, -0.3, -14.1], pins[k][1], pal.cb, { px: 13 })
      );
    });
    out.push(
      g.lab([0, -0.3, -15.6], pins.map(q => q[0] + ' ' + q[2]).join(' · '), pal.mut, { px: 12, wt: 600 }),
      g.lab([5.6, 1.5, 14.5], 'lengüeta = drenaje', pal.mut, { px: 12, align: 'left' })
    );
    if (!cut) {
      out.push(g.lab([0, -2.45, 6.2], 'IRF540N', '#e8ebf2', { px: 11, top: false, wt: 600 }));
      return out;
    }
    out.push(...g.box(-2.2, 2.2, 0.35, 0.9, 3.2, 7.4, C.si));
    const pads = [
      [-1.2, 0.33, 6.8],
      [0.6, 0.33, 6.6],
      [1.4, 0.33, 6.6]
    ];
    out.push(
      ...g.wire(pads[0], [-2.54, -0.25, 2.9], 1.2, '#b8bcc6', 2.4, [0, -1, 0]),
      ...g.wire(pads[1], [2.4, -0.25, 2.9], 1.3, '#b8bcc6', 3.6, [0, -1, 0]),
      ...g.wire(pads[2], [2.7, -0.25, 2.9], 1.1, '#b8bcc6', 3.6, [0, -1, 0])
    );
    out.push(
      g.lab([5.6, -1, 6.4], 'chip de potencia', pal.ink, { px: 12, align: 'left' }),
      g.lab([5.6, -1, 3.6], 'hilos de aluminio', '#7a808c', { px: 12, align: 'left' })
    );
    return out;
  }
  function do35(cut) {
    const g = G(),
      out = [],
      Lb = 3.8,
      R = 0.95;
    out.push(
      ...g.cyl([-6.5, 0, 0], [-Lb / 2 + 0.1, 0, 0], 0.26, C.lead),
      ...g.cyl([Lb / 2 - 0.1, 0, 0], [6.5, 0, 0], 0.26, C.lead)
    );
    out.push(
      ...g.cyl([-1.75, 0, 0], [-0.17, 0, 0], 0.55, C.cu),
      ...g.cyl([0.17, 0, 0], [1.75, 0, 0], 0.55, C.cu)
    );
    out.push(...g.box(-0.17, 0.17, -0.32, 0.32, -0.32, 0.32, C.si));
    out.push(
      ...g.cyl([-Lb / 2, 0, 0], [Lb / 2, 0, 0], R, C.glass, {
        a: cut ? 0.16 : 0.4,
        edge: 'rgba(90,150,170,.35)',
        n: 24
      })
    );
    out.push(...g.cyl([1.0, 0, 0], [1.45, 0, 0], R + 0.02, '#15171c', { a: 0.92, caps: false, n: 24 }));
    out.push(
      g.lab([-6.5, 0, 0.9], 'ánodo', pal.ink, { px: 13 }),
      g.lab([6.5, 0, 0.9], 'cátodo', pal.ink, { px: 13 })
    );
    if (!cut) out.push(g.lab([1.25, 0, 1.7], 'franja del cátodo', pal.mut, { px: 12 }));
    else
      out.push(
        g.lab([0, 0, -1.9], 'chip de silicio', pal.ink, { px: 12 }),
        g.lab([-1.0, 0, 1.6], 'perno de cobre', '#a0522d', { px: 12 }),
        g.lab([-2.9, 0, -1.7], 'tubo de vidrio', 'rgb(60,130,150)', { px: 12 }),
        g.seg([0, 0, -1.6], [0, 0, -0.35], pal.mut, 1)
      );
    return out;
  }
  // corte transversal del chip: rectángulos [x0, x1, z0, z1, color, clave] en el plano xz, extruidos en y (profundidad D)
  function die(dev, orig) {
    const g = G(),
      D = 7,
      out = [],
      lb = (p, t, c, o) =>
        out.push(
          g.lab(
            p,
            t,
            c || pal.ink,
            Object.assign({ px: 12 }, /^#(123|5a1020|b0213a)/.test(c || '') ? { halo: false } : {}, o || {})
          )
        );
    let R;
    if (dev === '1N4148') {
      R = [
        [-6, 6, -0.6, 0, C.al, 'mb'],
        [-6, 6, 0, 3, C.np],
        [-6, 6, 3, 6, C.n],
        [-2.6, 2.6, 4.6, 6, C.pp],
        [-6, -2.1, 6, 6.6, C.ox],
        [2.1, 6, 6, 6.6, C.ox],
        [-2.4, 2.4, 6, 7.2, C.al, 'm']
      ];
      out.push(...g.section(R, D));
      lb([0, 0, 7.9], 'ánodo (metal)');
      lb([0, -0.1, 5.3], 'p⁺', '#fff', { px: 13 });
      lb([-4.2, -0.1, 4.5], 'n', '#123', { px: 13 });
      lb([-3.5, -0.1, 1.5], 'sustrato n⁺', '#fff');
      lb([0, 0, -1.4], 'cátodo (metal de atrás)');
      lb([-4.4, 0, 7.2], 'óxido SiO₂', pal.mut, { px: 11 });
      lb([4.4, -0.1, 4.6], 'unión PN', '#b0213a', { px: 12 });
    } else if (dev === '2N2222A') {
      R = [
        [-7, 7, -0.6, 0, C.al, 'mb'],
        [-7, 7, 0, 2.5, C.np],
        [-7, 7, 2.5, 7, C.n],
        [-4.5, 4.5, 5, 7, C.p],
        [-2.8, 0.6, 6.2, 7, C.np, 'em'],
        [2.2, 3.6, 6.4, 7, C.pp, 'bc'],
        [-7, 7, 7, 7.5, C.ox],
        [-2.3, 0.1, 7, 8.4, C.al, 'me'],
        [2.3, 3.5, 7, 8.4, C.al, 'mbc']
      ];
      out.push(...g.section(R, D));
      lb([-1.1, 0, 9.1], 'emisor E');
      lb([2.9, 0, 9.1], 'base B');
      lb([-1.1, -0.1, 6.6], 'n⁺', '#fff', { px: 13 });
      lb([-3.7, -0.1, 5.6], 'base p', '#5a1020', { px: 12 });
      lb([-5.6, -0.1, 4.0], 'colector n', '#123', { px: 12 });
      lb([0, -0.1, 1.2], 'sustrato n⁺', '#fff');
      lb([0, 0, -1.4], 'colector C (atrás del chip)');
      // electrones del emisor al colector: flecha
      out.push(
        g.seg([-1.1, -0.15, 6.2], [-1.1, -0.15, 2.0], '#f2c81d', 3.5),
        g.seg([-1.1, -0.15, 2.0], [-1.5, -0.15, 2.7], '#f2c81d', 3.5),
        g.seg([-1.1, -0.15, 2.0], [-0.7, -0.15, 2.7], '#f2c81d', 3.5)
      );
    } else {
      R = [
        [-9, 9, -0.6, 0, C.al, 'mb'],
        [-9, 9, 0, 3, C.np],
        [-9, 9, 3, 9, C.nm],
        [-9, -1.6, 6.4, 9, C.p, 'pb'],
        [1.6, 9, 6.4, 9, C.p, 'pb'],
        [-3.4, -2.0, 8.2, 9, C.np, 'sl'],
        [2.0, 3.4, 8.2, 9, C.np, 'sr'],
        [-2.8, 2.8, 9, 9.3, C.ox, 'gox'],
        [-2.5, 2.5, 9.3, 10.4, C.poly, 'g'],
        [-2.8, 2.8, 10.4, 11, C.ox, 'iso'],
        [-3.1, -2.5, 9.3, 11, C.ox, 'isl'],
        [2.5, 3.1, 9.3, 11, C.ox, 'isr'],
        [-9, -3.1, 9, 11, C.al, 'ml'],
        [3.1, 9, 9, 11, C.al, 'mr'],
        [-9, 9, 11, 12, C.al, 'mt']
      ];
      out.push(...g.section(R, D));
      lb([0, 0, 12.8], 'fuente S (metal)');
      lb([0, -0.1, 9.85], 'compuerta', '#fff', { px: 11 });
      lb([-2.7, -0.1, 8.6], 'n⁺', '#fff', { px: 11 });
      lb([-6, -0.1, 7.6], 'cuerpo p', '#5a1020');
      lb([0, -0.1, 5.2], `deriva n⁻ (aguanta ${orig === 'IRF540N' ? 100 : 60} V)`, '#123');
      lb([0, -0.1, 1.5], 'sustrato n⁺', '#fff');
      lb([0, 0, -1.4], 'drenaje D (atrás del chip)');
      // camino de la corriente: fuente → canal (superficie del cuerpo p bajo la compuerta) → baja por la deriva al drenaje
      const y = -0.15,
        A = '#f2c81d';
      [[-1], [1]].forEach(([sg]) => {
        const P = [
          [sg * 2.6, y, 8.85],
          [sg * 1.55, y, 8.85],
          [sg * 0.9, y, 8.3],
          [sg * 0.5, y, 3.2]
        ];
        for (let i = 0; i < 3; i++) out.push(g.seg(P[i], P[i + 1], A, 3.5));
        out.push(
          g.seg(P[3], [sg * 0.5 - 0.35, y, 3.9], A, 3.5),
          g.seg(P[3], [sg * 0.5 + 0.35, y, 3.9], A, 3.5)
        );
      });
      lb([-6.5, 0, 10.0], 'canal', '#b8860b', { px: 11 });
      out.push(g.seg([-6.0, -0.1, 9.6], [-1.8, -0.1, 8.95], '#b8860b', 1.2));
    }
    lb([7, 0, -2.6], 'corte esquemático, no a escala', pal.mut, { px: 11 });
    return out;
  }
  function build() {
    if (!V) return;
    const d = S.dev,
      m = S.mode;
    P =
      m === 'die'
        ? die(d === 'IRF540N' ? '2N7000' : d, d)
        : d === '1N4148'
          ? do35(m === 'cut')
          : d === 'IRF540N'
            ? to220(m === 'cut')
            : to92(d, m === 'cut');
    if (m === 'die' && S.dep) {
      const g = G(),
        w = 0.35 * Math.sqrt(1 + 8 * S.vr);
      DEP[d](w).forEach(([x0, x1, z0, z1]) =>
        P.push(
          g.face(
            [
              [x0, -0.04, z0],
              [x1, -0.04, z0],
              [x1, -0.04, z1],
              [x0, -0.04, z1]
            ],
            '#ffffff',
            { a: 0.55, edge: 'rgba(20,20,20,.55)' }
          )
        )
      );
      P.push(
        g.lab(
          [-7.5, 0, d === '2N7000' || d === 'IRF540N' ? 14 : 9.6],
          'blanco: zonas de agotamiento (uniones PN)',
          pal.ink,
          { px: 12, align: 'left' }
        )
      );
    }
    // encuadre por modo y dispositivo
    const big = d === '2N7000' || d === 'IRF540N',
      cam =
        m === 'die'
          ? { tx: [0, 3.5, big ? 5.5 : 4], scale: big ? 1.55 : 1.8, pitch: 0.32, yaw: -0.42 }
          : d === '1N4148'
            ? { tx: [0, 0, 0], scale: 2.6, pitch: 0.42, yaw: -0.35 }
            : d === 'IRF540N'
              ? { tx: [0, 0, 1], scale: 1.25, pitch: 0.28, yaw: -0.45 }
              : { tx: [0, 0, -1.9], scale: 2.6, pitch: 0.28, yaw: -0.45 };
    Object.assign(V, { tx: cam.tx, scale: cam.scale });
    if (!V._set || V._key !== d + m) {
      V.yaw = cam.yaw;
      V.pitch = cam.pitch;
      V.zoom = 1;
      V._set = 1;
      V._key = d + m;
    }
    V.dirty = true;
    const t = L.$('#ds3t');
    if (t) t.innerHTML = TXT[d][m];
  }
  L.ds3d = {
    init() {
      cv = L.$('#ds3c');
      if (!cv) return;
      V = G().view(cv, { dist: 70, scale: 1.7 });
      G().controls(L.$('#ds3g'), V, () => {
        V._set = 0;
        build();
      });
      L.chips(
        '#ds3m',
        [
          ['pkg', 'Encapsulado'],
          ['cut', 'Corte del encapsulado'],
          ['die', 'Corte del chip: las uniones']
        ],
        S.mode,
        v => {
          S.mode = v;
          L.$('#ds3j').hidden = v !== 'die';
          build();
        }
      );
      L.$('#ds3dep').addEventListener('change', e => {
        S.dep = e.target.checked;
        build();
      });
      L.range(
        '#ds3vr',
        v => (v < 0.01 ? 'sin polarizar' : Math.round(v * 100) + ' % del máximo'),
        v => {
          S.vr = v;
          build();
        }
      );
      L.$('#ds3j').hidden = true;
      build();
    },
    set(dev) {
      S.dev = dev;
      build();
    },
    frame(dt = 0.016) {
      if (!cv || !cv.clientWidth || !P) return;
      if (!G().tick(V, dt) && cv._w === cv.clientWidth) return;
      const w = cv.clientWidth,
        h = Math.min(440, Math.max(320, w * 0.6)),
        { c } = L.fit(cv, h);
      cv._w = w;
      c.fillStyle = pal.panel;
      c.fillRect(0, 0, w, h);
      G().draw(c, w, h, V, P, { light: [-0.5, -0.8, 0.6] });
      L.text(c, 'Arrastra para girar', w - 12, 14, pal.mut, 12, 'right');
    }
  };
})();
