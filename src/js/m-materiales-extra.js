/* Materiales: tabla periódica de los semiconductores, ¿por qué silicio y no germanio? y más allá del silicio (2D). */
(() => {
  const L = LAB,
    { pal, rgba } = L,
    C = CONST;

  /* ---------------- tabla periódica ---------------- */
  const ROWS = [
    'H,,,,,,,,,,,,,,,,,He',
    'Li,Be,,,,,,,,,,,B,C,N,O,F,Ne',
    'Na,Mg,,,,,,,,,,,Al,Si,P,S,Cl,Ar',
    'K,Ca,Sc,Ti,V,Cr,Mn,Fe,Co,Ni,Cu,Zn,Ga,Ge,As,Se,Br,Kr',
    'Rb,Sr,Y,Zr,Nb,Mo,Tc,Ru,Rh,Pd,Ag,Cd,In,Sn,Sb,Te,I,Xe',
    'Cs,Ba,*,Hf,Ta,W,Re,Os,Ir,Pt,Au,Hg,Tl,Pb,Bi,Po,At,Rn',
    'Fr,Ra,**,Rf,Db,Sg,Bh,Hs,Mt,Ds,Rg,Cn,Nh,Fl,Mc,Lv,Ts,Og'
  ];
  const FROWS = [
    'La,Ce,Pr,Nd,Pm,Sm,Eu,Gd,Tb,Dy,Ho,Er,Tm,Yb,Lu',
    'Ac,Th,Pa,U,Np,Pu,Am,Cm,Bk,Cf,Es,Fm,Md,No,Lr'
  ];
  // número atómico en orden de lectura de la tabla
  const Z = {};
  (() => {
    let z = 1;
    const main = ROWS.map(r => r.split(','));
    const f = FROWS.map(r => r.split(','));
    main.forEach((row, p) =>
      row.forEach((s, g) => {
        if (!s) return;
        if (s === '*') {
          f[0].forEach(x => (Z[x] = z++));
          return;
        }
        if (s === '**') {
          f[1].forEach(x => (Z[x] = z++));
          return;
        }
        Z[s] = z++;
      })
    );
  })();
  // corrige el orden: La y Ac van antes de Hf y Rf en la numeración real
  ['La', 'Ce', 'Pr', 'Nd', 'Pm', 'Sm', 'Eu', 'Gd', 'Tb', 'Dy', 'Ho', 'Er', 'Tm', 'Yb', 'Lu'].forEach(
    (s, i) => (Z[s] = 57 + i)
  );
  ['Ac', 'Th', 'Pa', 'U', 'Np', 'Pu', 'Am', 'Cm', 'Bk', 'Cf', 'Es', 'Fm', 'Md', 'No', 'Lr'].forEach(
    (s, i) => (Z[s] = 89 + i)
  );
  'Hf,Ta,W,Re,Os,Ir,Pt,Au,Hg,Tl,Pb,Bi,Po,At,Rn'.split(',').forEach((s, i) => (Z[s] = 72 + i));
  'Rf,Db,Sg,Bh,Hs,Mt,Ds,Rg,Cn,Nh,Fl,Mc,Lv,Ts,Og'.split(',').forEach((s, i) => (Z[s] = 104 + i));
  'Cs,Ba'.split(',').forEach((s, i) => (Z[s] = 55 + i));
  'Fr,Ra'.split(',').forEach((s, i) => (Z[s] = 87 + i));

  const CAT = {
    semi: ['Semiconductores', '#0b4f8a'],
    don: ['Donadores en Si', '#0d8a7a'],
    acc: ['Aceptores en Si', '#a8327f'],
    comp: ['Forman compuestos III-V y II-VI', '#c9822b'],
    chip: ['En el chip: metales y dieléctricos', '#6b7a8f'],
    d2: ['Materiales 2D', '#7b4fd1']
  };
  const INFO = {
    C: [
      'Carbono',
      ['semi', 'd2'],
      'Grupo IV, como el silicio. Como diamante es un aislante de gap enorme (5.5 eV); en una sola capa es el grafeno: un semimetal sin gap, con electrones muy rápidos pero difícil de apagar.'
    ],
    Si: [
      'Silicio',
      ['semi'],
      'El semiconductor de la electrónica: 4 electrones de valencia, red de diamante, gap de 1.12 eV, abundante y con un óxido excelente (SiO₂).',
      'cristal'
    ],
    Ge: [
      'Germanio',
      ['semi'],
      'Grupo IV, gap de 0.66 eV. El primer transistor (1947) fue de germanio. Hoy se usa aleado con silicio (SiGe) y en detectores infrarrojos.'
    ],
    Sn: [
      'Estaño',
      ['semi', 'chip'],
      'El estaño gris (α-Sn) es un semiconductor de gap casi cero. En electrónica, el estaño está sobre todo en la soldadura del encapsulado.'
    ],
    Se: [
      'Selenio',
      ['semi', 'comp', 'd2'],
      'Fue de los primeros semiconductores usados (rectificadores y fotocopiadoras). Forma compuestos II-VI (ZnSe, CdSe) y dicalcogenuros 2D (MoSe₂, WSe₂).'
    ],
    Te: [
      'Telurio',
      ['semi', 'comp', 'd2'],
      'Forma CdTe, el material de muchas celdas solares de película delgada, y dicalcogenuros 2D como MoTe₂.'
    ],
    B: [
      'Boro',
      ['acc', 'comp', 'd2'],
      'Grupo III: tres electrones de valencia. En silicio acepta un electrón y deja un hueco: el dopante tipo p más usado. Con nitrógeno forma hBN, el aislante 2D.',
      'red'
    ],
    Al: [
      'Aluminio',
      ['acc', 'comp', 'chip'],
      'Grupo III. Forma AlN y AlGaAs, y fue el metal de interconexión de los chips hasta que lo reemplazó el cobre.'
    ],
    Ga: [
      'Galio',
      ['acc', 'comp'],
      'Grupo III. Con arsénico forma GaAs y con nitrógeno GaN: los semiconductores de los LED, los láseres y la electrónica de potencia y de radiofrecuencia.'
    ],
    In: [
      'Indio',
      ['acc', 'comp'],
      'Grupo III. Forma InP (láseres para fibra óptica), InGaN (LED azules y verdes) e ITO, el óxido transparente de las pantallas táctiles.'
    ],
    N: [
      'Nitrógeno',
      ['comp', 'chip', 'd2'],
      'Grupo V. Forma GaN y AlN (gaps grandes) y el nitruro de silicio (Si₃N₄), aislante y capa protectora de los chips.'
    ],
    P: [
      'Fósforo',
      ['don', 'comp', 'd2'],
      'Grupo V: cinco electrones de valencia. En silicio dona un electrón: el dopante tipo n clásico. En capa única es el fosforeno.',
      'red'
    ],
    As: [
      'Arsénico',
      ['don', 'comp'],
      'Grupo V. Donador en silicio (se usa en las fuente y drenaje de los MOSFET porque se difunde poco) y forma GaAs, InAs y AlAs.',
      'red'
    ],
    Sb: [
      'Antimonio',
      ['don', 'comp'],
      'Grupo V. Donador en silicio y forma InSb y GaSb, de gaps pequeños, para detectores infrarrojos.'
    ],
    O: [
      'Oxígeno',
      ['comp', 'chip'],
      'El SiO₂ fue el aislante de compuerta por décadas; hoy se usa HfO₂. Forma ZnO y Ga₂O₃, semiconductores de gap ancho.'
    ],
    S: [
      'Azufre',
      ['comp', 'd2'],
      'Forma ZnS y CdS (II-VI) y los dicalcogenuros 2D más estudiados: MoS₂ y WS₂.'
    ],
    Zn: [
      'Zinc',
      ['comp'],
      'Grupo 12. Forma ZnO, ZnS, ZnSe y ZnTe: semiconductores II-VI de gap ancho (UV, recubrimientos, fósforos).'
    ],
    Cd: ['Cadmio', ['comp'], 'Grupo 12. Forma CdTe (celdas solares), CdS y CdSe (puntos cuánticos).'],
    Hg: [
      'Mercurio',
      ['comp'],
      'HgCdTe es el material de los detectores infrarrojos de alto desempeño: su gap se sintoniza cambiando la proporción.'
    ],
    Cu: [
      'Cobre',
      ['chip'],
      'Las pistas de interconexión de los chips desde finales de los noventa: conduce mejor que el aluminio.'
    ],
    W: [
      'Tungsteno',
      ['chip', 'd2'],
      'Rellena los contactos y vías verticales del chip. Con S o Se forma WS₂ y WSe₂, semiconductores 2D.'
    ],
    Mo: [
      'Molibdeno',
      ['d2'],
      'Con azufre forma MoS₂: en una sola capa (0.65 nm) es un semiconductor de gap directo, candidato a canal de transistores futuros.'
    ],
    Hf: [
      'Hafnio',
      ['chip'],
      'Su óxido, HfO₂, es el dieléctrico de alta permitividad (high-k) que reemplazó al SiO₂ en la compuerta desde 2007.',
      'industria'
    ],
    Ti: [
      'Titanio',
      ['chip'],
      'TiN y Ti se usan como barreras y en la compuerta metálica de los transistores modernos.'
    ],
    Ta: ['Tantalio', ['chip'], 'Barrera (Ta/TaN) que impide que el cobre se difunda hacia el silicio.'],
    Co: [
      'Cobalto',
      ['chip'],
      'Usado en contactos e interconexiones locales en los nodos más avanzados, y en siliciuros.'
    ],
    Ru: ['Rutenio', ['chip'], 'Candidato a reemplazar al cobre en las pistas más delgadas.'],
    Ni: [
      'Níquel',
      ['chip'],
      'Forma siliciuro de níquel (NiSi), que baja la resistencia de contacto en fuente y drenaje.'
    ],
    Au: ['Oro', ['chip'], 'Alambres de conexión del encapsulado (wire bonding) en muchos dispositivos.'],
    Ag: ['Plata', ['chip'], 'Pastas conductoras de las celdas solares y adhesivos de encapsulado.'],
    F: ['Flúor', ['chip'], 'Los plasmas con flúor graban el silicio y sus óxidos.'],
    Er: ['Erbio', ['chip'], 'Dopante de las fibras ópticas amplificadoras (1.55 µm).'],
    Pb: [
      'Plomo',
      ['chip'],
      'Estuvo en las soldaduras de estaño-plomo; hoy se evita por la normativa ambiental.'
    ]
  };
  const PAIRS = {
    // compuestos: gap aproximado a 300 K (eV), tipo y usos
    'Ga-As': ['GaAs', 1.42, 'directo', 'Electrónica de alta frecuencia, láseres, celdas solares espaciales'],
    'Ga-N': ['GaN', 3.4, 'directo', 'LED azules y blancos, cargadores rápidos, potencia'],
    'Ga-P': ['GaP', 2.26, 'indirecto', 'LED verdes y rojos antiguos'],
    'Ga-Sb': ['GaSb', 0.73, 'directo', 'Detectores y láseres infrarrojos'],
    'In-P': ['InP', 1.34, 'directo', 'Láseres y detectores para fibra óptica'],
    'As-In': ['InAs', 0.35, 'directo', 'Detectores infrarrojos, transistores muy rápidos'],
    'In-Sb': ['InSb', 0.17, 'directo', 'Cámaras térmicas'],
    'In-N': ['InN', 0.7, 'directo', 'Con GaN forma InGaN, el material de los LED azules y verdes'],
    'Al-N': ['AlN', 6.0, 'directo', 'LED ultravioleta profundo, sustratos'],
    'Al-As': ['AlAs', 2.16, 'indirecto', 'Barreras en heteroestructuras AlGaAs/GaAs'],
    'B-N': ['hBN', 6.0, 'indirecto', 'Aislante 2D: encapsula y protege a otros materiales 2D'],
    'C-Si': ['SiC', 3.23, 'indirecto', 'Electrónica de potencia (autos eléctricos)', 'materiales'],
    'Ge-Si': [
      'SiGe',
      '0.66 a 1.12',
      'indirecto',
      'Transistores bipolares de radiofrecuencia, canales tensados'
    ],
    'O-Zn': ['ZnO', 3.37, 'directo', 'Óxidos transparentes, UV, varistores'],
    'S-Zn': ['ZnS', 3.6, 'directo', 'Fósforos, recubrimientos ópticos'],
    'Se-Zn': ['ZnSe', 2.7, 'directo', 'Óptica infrarroja, LED azules tempranos'],
    'Te-Zn': ['ZnTe', 2.26, 'directo', 'Optoelectrónica verde'],
    'Cd-S': ['CdS', 2.42, 'directo', 'Capa ventana de celdas solares, fotorresistencias'],
    'Cd-Se': ['CdSe', 1.74, 'directo', 'Puntos cuánticos de pantallas QLED'],
    'Cd-Te': ['CdTe', 1.5, 'directo', 'Celdas solares de película delgada'],
    'Mo-S': [
      'MoS₂ (monocapa)',
      1.8,
      'directo',
      'Transistores 2D, fotodetectores (en volumen: 1.2 eV, indirecto)'
    ],
    'S-W': ['WS₂ (monocapa)', 2.0, 'directo', 'Transistores y emisores 2D'],
    'Se-W': ['WSe₂ (monocapa)', 1.65, 'directo', 'Canal tipo p en CMOS 2D'],
    'Mo-Se': ['MoSe₂ (monocapa)', 1.55, 'directo', 'Optoelectrónica 2D'],
    'O-Ga': ['Ga₂O₃', 4.8, 'indirecto', 'Potencia de muy alto voltaje (gap ultra ancho)'],
    'Hf-O': ['HfO₂', 5.8, 'aislante', 'Dieléctrico de compuerta high-k'],
    'O-Si': ['SiO₂', 9, 'aislante', 'Aislante de compuerta clásico y entre pistas']
  };
  const T = { filt: 'semi', sel: [] };
  const valence = s => {
    const r = ROWS.findIndex(x => x.split(',').includes(s));
    if (r < 0) return null;
    const g = ROWS[r].split(',').indexOf(s) + 1;
    return g <= 2 ? g : g >= 13 ? g - 10 : null;
  };
  function renderPT() {
    const box = L.$('#ptab');
    if (!box) return;
    let h = '';
    ROWS.forEach((r, p) =>
      r.split(',').forEach((s, g) => {
        if (!s) return;
        h += cell(s, p + 1, g + 1);
      })
    );
    FROWS.forEach((r, k) =>
      r.split(',').forEach((s, i) => {
        h += cell(s, 9 + k, 4 + i);
      })
    );
    box.innerHTML = h;
    if (L.mat3d) L.mat3d.set(T.sel);
  }
  function cell(s, row, col) {
    if (s === '*' || s === '**')
      return `<div class="pte star" style="grid-row:${row};grid-column:${col}">${s === '*' ? '57–71' : '89–103'}</div>`;
    const inf = INFO[s],
      cats = inf ? inf[1] : [],
      on = cats.includes(T.filt),
      selc = T.sel.includes(s);
    const col0 = on ? CAT[T.filt][1] : null;
    return `<button type="button" class="pte${inf ? ' has' : ''}${on ? ' on' : ''}${selc ? ' sel' : ''}" data-s="${s}" style="grid-row:${row};grid-column:${col}${col0 ? `;--c:${col0}` : ''}" aria-pressed="${selc}"><small>${Z[s]}</small><b>${s}</b></button>`;
  }
  function renderCard() {
    const box = L.$('#ptcard');
    if (!box) return;
    const [a, b] = T.sel;
    const one = s => {
      const inf = INFO[s],
        v = valence(s);
      return `<div class="ptel"><div class="ptbig"><small>${Z[s]}</small><b>${s}</b></div><div><h3>${inf ? inf[0] : 'Elemento ' + s}</h3>${v ? `<p class="note">${v} electrones de valencia</p>` : ''}${inf ? '<p>' + inf[1].map(k => `<span class="ptag" style="--c:${CAT[k][1]}">${CAT[k][0]}</span>`).join(' ') + '</p><p>' + inf[2] + '</p>' + (inf[3] ? `<p><a href="#${inf[3]}">Ver en el laboratorio</a></p>` : '') : '<p class="note">Sin un papel destacado en este laboratorio.</p>'}</div></div>`;
    };
    if (!a) {
      box.innerHTML =
        '<p class="note">Toca un elemento para ver su papel en los semiconductores. Toca dos (por ejemplo, Ga y As) para formar un compuesto.</p>';
      if (L.mat3d) L.mat3d.set([]);
      return;
    }
    let h = one(a);
    if (b) {
      h += one(b);
      const key = [a, b].sort().join('-'),
        cp = PAIRS[key] || PAIRS[[b, a].join('-')] || PAIRS[[a, b].join('-')];
      const va = valence(a),
        vb = valence(b);
      h += cp
        ? `<div class="ptcomp"><small>Compuesto</small><b>${cp[0]}</b><p>Gap ≈ ${cp[1]} eV (${cp[2]}). ${cp[3]}.</p>${va && vb ? `<p class="note">${va} + ${vb} = ${va + vb} electrones de valencia por par: en promedio ${(va + vb) / 2} por átomo, como el silicio. Por eso forman la misma red tetraédrica.</p>` : ''}</div>`
        : `<div class="ptcomp"><small>Compuesto</small><p>No hay un semiconductor conocido de estos dos en esta tabla.${va && vb && va + vb === 8 ? ' Aunque sus electrones de valencia suman 8, como los de un III-V.' : ''}</p></div>`;
    }
    box.innerHTML = h;
  }

  /* ---------------- ¿por qué silicio? concentración intrínseca contra temperatura ---------------- */
  const NIM = [
    ['Ge', { Nc: 1.04e19, Nv: 6.0e18, Eg0: 0.7437, a: 4.774e-4, b: 235 }, '#c9822b'],
    ['Si', { Nc: 2.8e19, Nv: 1.04e19, Eg0: 1.17, a: 4.73e-4, b: 636 }, '#0b4f8a'],
    ['GaAs', { Nc: 4.7e17, Nv: 7.0e18, Eg0: 1.519, a: 5.405e-4, b: 204 }, '#a8327f'],
    ['SiC', { Nc: 1.7e19, Nv: 2.5e19, Eg: 3.23 }, '#0d8a7a'],
    ['GaN', { Nc: 2.3e18, Nv: 4.6e19, Eg: 3.39 }, '#7b4fd1']
  ];
  const EgT = (m, T) => (m.Eg !== undefined ? m.Eg : m.Eg0 - (m.a * T * T) / (T + m.b));
  // n_i(T) = √(N_C N_V)(T/300)^{3/2} e^{−E_g(T)/2kT}; para Si, Ge y GaAs se normaliza al valor de tabla a 300 K
  function niT(k, T) {
    const m = NIM.find(x => x[0] === k)[1],
      raw = T2 => Math.sqrt(m.Nc * m.Nv) * (T2 / 300) ** 1.5 * Math.exp(-EgT(m, T2) / (2 * C.kB * T2));
    const tab = C.MAT[k];
    return tab ? (raw(T) * tab.ni300) / raw(300) : raw(T);
  }
  function Tmax(k, N) {
    let lo = 200,
      hi = 2000;
    if (niT(k, hi) < N) return Infinity;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      if (niT(k, m) < N) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }
  L.phys.niT = niT;
  L.phys.Tmax = Tmax;
  const W = { N: 1e15 };
  function drawNi() {
    const cv = L.$('#mnic');
    if (!cv || !cv.clientWidth) return;
    const w = cv.clientWidth,
      h = 320,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 64,
      x1 = w - 56,
      y0 = h - 44,
      y1 = 14,
      Tm = 250,
      TM = 1000,
      em = -10,
      eM = 20;
    const X = T => x0 + ((T - Tm) / (TM - Tm)) * (x1 - x0),
      Y = e => y0 - ((e - em) / (eM - em)) * (y0 - y1);
    for (let e = em; e <= eM; e += 5) {
      L.line(c, x0, Y(e), x1, Y(e), rgba(pal.mut, 0.15), 1);
      L.text(c, '10' + L.supn(e), x0 - 8, Y(e), pal.mut, 11, 'right');
    }
    [300, 400, 500, 600, 700, 800, 900, 1000].forEach(T =>
      L.text(c, T, X(T), y0 + 14, pal.mut, 11, 'center')
    );
    L.text(c, 'temperatura (K)', (x0 + x1) / 2, y0 + 32, pal.ink, 12, 'center', 600);
    L.text(c, 'n_i (cm⁻³)', x0 + 6, y1 + 6, pal.mut, 12);
    const yN = Y(Math.log10(W.N));
    L.line(c, x0, yN, x1, yN, pal.ink, 1.5, [6, 4]);
    L.text(c, 'dopado elegido', x1 - 4, yN - 8, pal.ink, 11, 'right', 600);
    L.line(c, X(300), y1, X(300), y0, rgba(pal.ink, 0.25), 1, [3, 4]);
    L.text(c, '27 °C', X(300) + 4, y0 - 8, pal.mut, 10, 'left');
    NIM.forEach(([k, , col]) => {
      c.beginPath();
      for (let T = Tm; T <= TM; T += 5) {
        const y = Y(Math.max(em, Math.log10(niT(k, T))));
        T === Tm ? c.moveTo(X(T), y) : c.lineTo(X(T), y);
      }
      c.strokeStyle = col;
      c.lineWidth = 2.5;
      c.stroke();
      const tm = Tmax(k, W.N);
      if (isFinite(tm) && tm <= TM) L.dot(c, X(tm), yN, 6, col, pal.panel, 2);
    });
    // etiquetas al final de cada curva, separadas para que no se encimen
    const labs = NIM.map(([k, , col]) => ({
      k,
      col,
      y: Y(Math.max(em, Math.min(eM, Math.log10(niT(k, TM)))))
    })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < labs.length; i++) labs[i].y = Math.max(labs[i].y, labs[i - 1].y + 14);
    labs.forEach(l => L.text(c, l.k, x1 + 6, l.y, l.col, 12, 'left', 700));
    L.$('#mnir').innerHTML = NIM.map(([k, , col]) => {
      const tm = Tmax(k, W.N);
      return `<div><span style="color:${col};font-weight:700">${k}</span><b>${isFinite(tm) ? Math.round(tm - 273.15) + ' °C' : '> 1700 °C'}</b></div>`;
    }).join('');
  }

  /* ---------------- más allá del silicio: longitud de escala del canal ---------------- */
  // λ = √(ε_canal/ε_óxido · t_canal · t_óxido): la compuerta controla el canal si L > unas 5λ (Yan, Ourmazd y Lee, 1992)
  const F = { tsi: 6, tox: 0.9 };
  const lam = (eps, t, tox) => Math.sqrt((eps / 3.9) * t * tox);
  // movilidad del Si en capas ultradelgadas: cae ≈ t⁶ por la rugosidad de la superficie (Uchida et al., 2002). Modelo ilustrativo.
  const muSi = t => 400 / (1 + (3.5 / t) ** 6);
  L.phys.scaleLen = lam;
  function draw2d() {
    const cv = L.$('#m2dc');
    if (!cv || !cv.clientWidth) return;
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const lSi = lam(11.7, F.tsi, F.tox),
      l2 = lam(7, 0.65, F.tox),
      LSi = 5 * lSi,
      L2 = 5 * l2;
    const x0 = 140,
      x1 = w - 20,
      M = Math.max(LSi, L2, 30),
      X = v => x0 + (v / M) * (x1 - x0);
    [
      ['Canal de silicio', `${F.tsi.toFixed(1)} nm de grueso`, LSi, '#0b4f8a', 50],
      ['Canal de MoS₂', 'una capa: 0.65 nm', L2, '#7b4fd1', 130]
    ].forEach(([n, d, v, col, y]) => {
      c.fillStyle = col;
      c.fillRect(x0, y, X(v) - x0, 34);
      L.text(c, n, x0 - 10, y + 11, pal.ink, 13, 'right', 700);
      L.text(c, d, x0 - 10, y + 27, pal.mut, 11, 'right');
      // el valor va dentro de la barra si no cabe a su derecha
      if (X(v) + 70 < w) L.text(c, v.toFixed(1) + ' nm', X(v) + 8, y + 17, pal.ink, 13, 'left', 700);
      else L.text(c, v.toFixed(1) + ' nm', X(v) - 8, y + 17, '#fff', 13, 'right', 700, false);
    });
    L.text(
      c,
      'longitud de compuerta mínima con buen control (≈ 5λ)',
      (x0 + x1) / 2,
      30,
      pal.ink,
      12,
      'center',
      600
    );
    L.$('#m2dr').innerHTML =
      `<div><span>λ del silicio</span><b>${lSi.toFixed(2)} nm</b></div><div><span>λ del MoS₂</span><b>${l2.toFixed(2)} nm</b></div><div><span>Movilidad del Si a ${F.tsi.toFixed(1)} nm (modelo ilustrativo)</span><b>≈ ${Math.round(muSi(F.tsi))} cm²/V·s</b></div>`;
    const yb = 200;
    L.text(c, 'Movilidad de electrones (cm²/V·s) contra grosor del canal', x0, yb, pal.ink, 12, 'left', 600);
    const bx0 = x0,
      bx1 = x1,
      by0 = h - 22,
      by1 = yb + 16,
      TX = t => bx0 + ((t - 1) / 9) * (bx1 - bx0),
      MY = m => by0 - (m / 450) * (by0 - by1);
    c.fillStyle = 'rgba(123,79,209,.14)';
    c.fillRect(bx0, MY(150), bx1 - bx0, MY(30) - MY(150));
    L.text(
      c,
      'MoS₂ monocapa: ≈ 30 a 150, sin depender del grosor',
      bx1 - 6,
      MY(90),
      '#7b4fd1',
      11,
      'right',
      600
    );
    [0, 200, 400].forEach(m => L.text(c, m, bx0 - 8, MY(m), pal.mut, 10, 'right'));
    c.beginPath();
    for (let t = 1; t <= 10; t += 0.05) {
      const y = MY(muSi(t));
      t === 1 ? c.moveTo(TX(t), y) : c.lineTo(TX(t), y);
    }
    c.strokeStyle = '#0b4f8a';
    c.lineWidth = 2.5;
    c.stroke();
    L.dot(c, TX(F.tsi), MY(muSi(F.tsi)), 6, '#0b4f8a', pal.panel, 2);
    L.text(c, 'silicio', TX(9.5), MY(muSi(9.5)) - 10, '#0b4f8a', 11, 'right', 700);
    [1, 4, 7, 10].forEach(t => L.text(c, t + ' nm', TX(t), by0 + 12, pal.mut, 10, 'center'));
  }

  L.matExtra = {
    init() {
      if (!L.$('#ptab')) return;
      L.chips(
        '#ptfilt',
        Object.entries(CAT).map(([k, v]) => [k, v[0]]),
        T.filt,
        k => {
          T.filt = k;
          renderPT();
        }
      );
      L.$('#ptleg').innerHTML = '';
      L.$('#ptab').addEventListener('click', e => {
        const b = e.target.closest('.pte[data-s]');
        if (!b) return;
        const s = b.dataset.s;
        T.sel = T.sel.includes(s) ? T.sel.filter(x => x !== s) : T.sel.length >= 2 ? [s] : T.sel.concat(s);
        renderPT();
        renderCard();
      });
      renderPT();
      renderCard();
      L.range(
        '#mnin',
        v => '10' + L.supn(v) + ' cm⁻³',
        v => (W.N = 10 ** v)
      );
    },
    // el transistor 2D vive en la página de Materiales 2D
    init2d() {
      if (!L.$('#m2dt')) return;
      L.range(
        '#m2dt',
        v => v.toFixed(1) + ' nm',
        v => (F.tsi = v)
      );
      L.range(
        '#m2dox',
        v => v.toFixed(1) + ' nm',
        v => (F.tox = v)
      );
    },
    draw2d,
    frame() {
      drawNi();
    }
  };
})();
