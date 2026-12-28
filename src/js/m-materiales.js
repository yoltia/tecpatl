(() => {
  const L = LAB;
  // los valores numéricos viven en constants.js (CONST.MATDB), con su fuente
  const MATS = [
    {
      k: 'Si',
      n: 'Silicio',
      est: 'Diamante',
      gap: 'indirecto',
      app: 'Circuitos integrados, memorias, sensores, celdas solares y transistores de potencia hasta unos cientos de volts.'
    },
    {
      k: 'Ge',
      n: 'Germanio',
      est: 'Diamante',
      gap: 'indirecto',
      app: 'Fotodetectores infrarrojos para fibra óptica, transistores SiGe de alta frecuencia y lentes para cámaras térmicas.'
    },
    {
      k: 'GaAs',
      n: 'Arseniuro de galio',
      est: 'Zincblenda',
      gap: 'directo',
      app: 'Amplificadores de radiofrecuencia de celulares, LED y láseres infrarrojos, celdas solares para satélites.'
    },
    {
      k: 'InP',
      n: 'Fosfuro de indio',
      est: 'Zincblenda',
      gap: 'directo',
      app: 'Láseres y detectores para comunicaciones por fibra óptica (con InGaAs) y electrónica de muy alta frecuencia.'
    },
    {
      k: 'GaN',
      n: 'Nitruro de galio',
      est: 'Wurtzita',
      gap: 'directo',
      app: 'LED azules y blancos, láseres azules, cargadores rápidos y amplificadores de potencia para 5G.'
    },
    {
      k: 'SiC',
      n: 'Carburo de silicio (4H)',
      est: 'Hexagonal',
      gap: 'indirecto',
      app: 'Electrónica de potencia de alto voltaje: inversores de autos eléctricos, cargadores y redes eléctricas.'
    }
  ].map(m =>
    Object.assign(
      {},
      m,
      CONST.MATDB.find(d => d.k === m.k)
    )
  );
  const SI = CONST.MATDB[0],
    bfom = m => (m.er * m.mun * m.Ebr ** 3) / (SI.er * SI.mun * SI.Ebr ** 3);
  const PROPS = [
    [
      'Eg',
      'Gap (eV)',
      m => m.Eg,
      false,
      'Decide qué luz absorbe o emite y qué tan bien aguanta la temperatura.'
    ],
    [
      'mun',
      'Movilidad de electrones (cm²/V·s)',
      m => m.mun,
      false,
      'Más movilidad significa transistores más rápidos.'
    ],
    ['mup', 'Movilidad de huecos (cm²/V·s)', m => m.mup, false, 'Limita a los dispositivos tipo p.'],
    [
      'Ebr',
      'Campo de ruptura (V/cm)',
      m => m.Ebr,
      true,
      'Cuánto voltaje aguanta un dispositivo de cierto grosor.'
    ],
    [
      'kt',
      'Conductividad térmica (W/cm·K)',
      m => m.kt,
      false,
      'Qué tan bien saca el calor un chip de potencia.'
    ],
    [
      'ni',
      'Concentración intrínseca (cm⁻³)',
      m => m.ni,
      true,
      'Muy baja significa que funciona a temperatura alta sin volverse intrínseco.'
    ],
    ['er', 'Permitividad relativa', m => m.er, false, 'Entra en la capacitancia y el ancho de agotamiento.'],
    [
      'bf',
      'Figura de mérito de Baliga (Si = 1)',
      bfom,
      true,
      'ε·μ·E³: compara materiales para interruptores de potencia.'
    ]
  ];
  let sel = 'Si',
    prop = 'Eg';
  function detail() {
    const m = MATS.find(x => x.k === sel),
      $ = L.$;
    const row = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
    $('#mdet').innerHTML =
      `<h3>${m.n} (${m.k})</h3><p>${m.app}</p><div class="read mread">` +
      row('Estructura', m.est) +
      row('Constante de red', m.a + ' Å') +
      row('Gap', m.Eg + ' eV, ' + m.gap) +
      row('λ de corte', Math.round(CONST.hc / m.Eg) + ' nm') +
      row('Permitividad relativa', m.er) +
      row('Afinidad electrónica', m.chi + ' eV') +
      row('Movilidad μ<sub>n</sub> / μ<sub>p</sub>', m.mun + ' / ' + m.mup + ' cm²/V·s') +
      row('n<sub>i</sub> a 300 K', L.sci(m.ni) + ' cm⁻³') +
      row('Campo de ruptura', L.sci(m.Ebr) + ' V/cm') +
      row('Conductividad térmica', m.kt + ' W/cm·K') +
      '</div><p class="note">Fuente: ' +
      m.ver +
      '.</p>';
  }
  function bars() {
    const P = PROPS.find(p => p[0] === prop),
      vals = MATS.map(m => [m, P[2](m)]).sort((a, b) => b[1] - a[1]);
    const mx = Math.max(...vals.map(v => v[1])),
      mn = Math.min(...vals.map(v => v[1]));
    const wd = v =>
      P[3]
        ? ((Math.log10(v) - Math.log10(mn) + 0.3) / (Math.log10(mx) - Math.log10(mn) + 0.3)) * 100
        : (v / mx) * 100;
    L.$('#mbars').innerHTML =
      `<p class="note">${P[4]}${P[3] ? ' Escala logarítmica.' : ''}</p>` +
      vals
        .map(
          ([m, v]) =>
            `<button type="button" class="mbar${m.k === sel ? ' on' : ''}" data-k="${m.k}"><span>${m.k}</span><i style="width:${Math.max(2, wd(v))}%"></i><em>${P[3] || v >= 1e4 ? L.sci(v) : +v.toPrecision(3)}</em></button>`
        )
        .join('');
  }
  L.reg('materiales', {
    init() {
      L.$('#mcards').innerHTML = MATS.map(
        m =>
          `<button type="button" class="mcard" data-k="${m.k}" aria-pressed="${m.k === sel}"><b>${m.k}</b><span>${m.n}</span><em>${m.Eg} eV · ${m.gap}</em></button>`
      ).join('');
      L.chips(
        '#mprop',
        PROPS.map(p => [p[0], p[1].replace(/ \(.*\)/, '')]),
        'Eg',
        k => {
          prop = k;
          bars();
        }
      );
      const pick = k => {
        sel = k;
        L.$$('.mcard').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
        detail();
        bars();
      };
      L.$('#mcards').addEventListener('click', e => {
        const b = e.target.closest('.mcard');
        if (b) pick(b.dataset.k);
      });
      L.$('#mbars').addEventListener('click', e => {
        const b = e.target.closest('.mbar');
        if (b) pick(b.dataset.k);
      });
      detail();
      bars();
      if (L.matExtra) L.matExtra.init();
    },
    frame(dt) {
      if (L.matExtra) L.matExtra.frame(dt);
    }
  });
  L.MATS = MATS;
})();
