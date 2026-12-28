/* Hojas de datos interactivas: 1N4148, 2N2222A y 2N7000.
   Tablas con los valores de los fabricantes (y sus condiciones de prueba) explicadas con la física del laboratorio,
   y curvas típicas calculadas con modelos, con el área de operación segura. */
(() => {
  const L = LAB,
    { pal, rgba } = L,
    C = CONST;
  const k = C.kB;

  /* ---------- modelos típicos (no son las curvas del fabricante) ---------- */
  // 1N4148: modelo SPICE (IS = 2.52 nA, N = 1.752, RS = 0.568 Ω, EG = 1.11 eV, XTI = 3)
  const D = { Is: 2.52e-9, n: 1.752, Rs: 0.568, Eg: 1.11, Xti: 3 };
  const IsT = T =>
    D.Is * (T / 300.15) ** (D.Xti / D.n) * Math.exp((-D.Eg / (D.n * k * T)) * (1 - T / 300.15));
  function diodeV(I, Tc) {
    const T = Tc + 273.15;
    return D.n * k * T * Math.log(I / IsT(T) + 1) + D.Rs * I;
  }
  const IR = (VR, Tc) => 3e-9 * (VR / 20) ** 0.5 * 2 ** ((Tc - 25) / 10); // fuga típica a 25 °C ≈ 3 nA a 20 V; se duplica cada 10 °C
  // 2N2222A: β que depende de la corriente (forma típica de la curva h_FE), efecto Early y rodilla de saturación
  const beta = Ic => 200 * Math.exp(-((Math.log10(Math.max(Ic, 1e-6) / 0.03) / 2.2) ** 2));
  function bjtIc(IB, VCE) {
    let Ic = 200 * IB;
    for (let i = 0; i < 40; i++) Ic = 0.5 * Ic + 0.5 * beta(Ic) * IB;
    return Ic * (1 + VCE / 100) * (1 - Math.exp(-VCE / 0.08));
  }
  // 2N7000: ley cuadrática con V_T = 2.1 V y K = 0.06 A/V² a 25 °C; V_T baja ≈ 3 mV/°C y la movilidad cae como T^−1.5
  function mosId(VGS, VDS, Tc) {
    const VT = 2.1 - 0.003 * (Tc - 25),
      K = 0.06 * ((Tc + 273.15) / 298.15) ** -1.5,
      ov = VGS - VT;
    if (ov <= 0) return 1e-9 * Math.exp(ov / 0.09);
    return (VDS < ov ? K * (2 * ov * VDS - VDS * VDS) : K * ov * ov) * (1 + 0.01 * VDS);
  }
  // IRF540N: misma ley cuadrática a escala de potencia: V_T típico 3.0 V (hoja: 2 a 4 V), K = 2 A/V² ⇒ r_DS(on) ≈ 1/(2K·ov) ≈ 36 mΩ a 10 V
  function powId(VGS, VDS, Tc) {
    const VT = 3.0 - 0.004 * (Tc - 25),
      K = 2.0 * ((Tc + 273.15) / 298.15) ** -1.5,
      ov = VGS - VT;
    if (ov <= 0) return 1e-7 * Math.exp(ov / 0.09);
    return (VDS < ov ? K * (2 * ov * VDS - VDS * VDS) : K * ov * ov) * (1 + 0.005 * VDS);
  }
  L.phys.ds = { diodeV, IR, beta, bjtIc, mosId, powId };

  /* ---------- datos de las hojas (valores del fabricante) ---------- */
  const DEV = {
    '1N4148': {
      t: 'Diodo de conmutación rápida',
      mk: 'Vishay Semiconductors',
      pkg: 'DO-35 (vidrio, axial)',
      st: 'diodos',
      max: [
        [
          'V_RRM',
          'Voltaje inverso repetitivo de pico',
          '100',
          'V',
          '',
          'Más que esto en inversa y la zona de agotamiento llega a la ruptura por avalancha: la corriente se dispara y el diodo puede dañarse.',
          'diodos'
        ],
        [
          'V_R',
          'Voltaje inverso continuo',
          '75',
          'V',
          '',
          'El voltaje inverso que puede soportar de forma permanente, con margen respecto a la ruptura.',
          'union'
        ],
        [
          'I_F',
          'Corriente directa continua',
          '300',
          'mA',
          '',
          'Limitada por el calor: la potencia V_F·I_F calienta la unión.',
          'diodos'
        ],
        [
          'I_F(AV)',
          'Corriente directa promedio',
          '150',
          'mA',
          'V_R = 0',
          'En un rectificador la corriente es pulsada: importa el promedio.',
          'diodos'
        ],
        [
          'I_FRM',
          'Corriente directa repetitiva de pico',
          '500',
          'mA',
          '',
          'Pulsos breves y repetidos; la unión no alcanza a calentarse del todo.',
          null
        ],
        [
          'I_FSM',
          'Corriente de sobrecarga no repetitiva',
          '2',
          'A',
          't_p = 1 µs',
          'Un solo pulso brevísimo, como al conectar un capacitor descargado.',
          null
        ],
        [
          'P_tot',
          'Disipación de potencia',
          '500',
          'mW',
          'terminales de 4 mm, T_L ≤ 25 °C',
          'Si la unión disipa más, su temperatura pasa del máximo. Con T_L = 45 °C baja a 440 mW.',
          null
        ],
        [
          'R_thJA',
          'Resistencia térmica unión-ambiente',
          '350',
          'K/W',
          'terminales de 4 mm',
          'Cada watt disipado sube la temperatura de la unión 350 °C sobre la del ambiente: ΔT = P·R_th.',
          null
        ],
        [
          'T_j',
          'Temperatura máxima de la unión',
          '175',
          '°C',
          '',
          'A más temperatura, n_i crece tanto que la fuga y los mecanismos de falla se aceleran.',
          'portadores'
        ]
      ],
      el: [
        [
          'V_F',
          'Voltaje directo',
          '',
          '',
          '1',
          'V',
          'I_F = 10 mA',
          'Es la ecuación del diodo: V_F = nV_T ln(I_F/I_s) + R_s I_F. Lo garantizan con mucho margen: uno típico da unos 0.7 V.',
          'union'
        ],
        [
          'I_R',
          'Corriente inversa (fuga)',
          '',
          '',
          '25',
          'nA',
          'V_R = 20 V',
          'Generación térmica de pares en la zona de agotamiento, proporcional a n_i. Por eso crece tanto con la temperatura:',
          'diodos'
        ],
        [
          'I_R',
          'Corriente inversa a 150 °C',
          '',
          '',
          '50',
          'µA',
          'V_R = 20 V, T_j = 150 °C',
          '…a 150 °C la fuga permitida es dos mil veces mayor que a 25 °C.',
          'portadores'
        ],
        [
          'I_R',
          'Corriente inversa a 75 V',
          '',
          '',
          '5',
          'µA',
          'V_R = 75 V',
          'La zona de agotamiento es más ancha y hay más volumen donde se generan portadores.',
          'union'
        ],
        [
          'V_(BR)',
          'Voltaje de ruptura',
          '100',
          '',
          '',
          'V',
          'I_R = 100 µA (pulsos)',
          'Avalancha: el campo en la unión es tan grande que los portadores ganan energía para ionizar la red.',
          'diodos'
        ],
        [
          'C_D',
          'Capacitancia del diodo',
          '',
          '',
          '4',
          'pF',
          'V_R = 0 V, f = 1 MHz',
          'La zona de agotamiento es un capacitor de placas separadas por W; si W crece con V_R, C_D baja.',
          'diodos'
        ],
        [
          't_rr',
          'Tiempo de recuperación inversa',
          '',
          '',
          '8',
          'ns',
          'I_F = I_R = 10 mA, i_R = 1 mA',
          'Tiempo para retirar los portadores minoritarios almacenados al pasar de directa a inversa. Es lo que lo hace "rápido".',
          'transporte'
        ]
      ],
      pdf: 'https://www.vishay.com/docs/81857/1n4148.pdf',
      src: 'Vishay 1N4148, documento 81857.'
    },
    '2N2222A': {
      t: 'Transistor bipolar NPN de propósito general',
      mk: 'onsemi (P2N2222A)',
      pkg: 'TO-92',
      st: 'bjt',
      max: [
        [
          'V_CEO',
          'Voltaje colector-emisor con la base abierta',
          '40',
          'V',
          '',
          'La ruptura con la base abierta es menor que la de la unión sola: los portadores generados se multiplican por la ganancia.',
          'bjt'
        ],
        [
          'V_CBO',
          'Voltaje colector-base',
          '75',
          'V',
          '',
          'Ruptura de la unión colector-base, poco dopada del lado del colector.',
          'union'
        ],
        [
          'V_EBO',
          'Voltaje emisor-base',
          '6.0',
          'V',
          '',
          'El emisor está muy dopado: su unión con la base rompe a pocos volts (como un Zener).',
          'diodos'
        ],
        [
          'I_C',
          'Corriente de colector continua',
          '600',
          'mA',
          '',
          'Arriba de esto la ganancia cae y el calor y los alambres internos limitan.',
          'bjt'
        ],
        [
          'P_D',
          'Disipación',
          '≈ 625',
          'mW',
          'T_A = 25 °C; de T_J máx. = 150 °C y R_θJA = 200 °C/W',
          'La potencia V_CE·I_C se vuelve calor; el máximo baja al subir la temperatura ambiente.',
          null
        ],
        [
          'R_θJA',
          'Resistencia térmica unión-ambiente',
          '200',
          '°C/W',
          '',
          'ΔT = P·R_θJA: a 625 mW la unión sube 125 °C sobre el ambiente.',
          null
        ]
      ],
      el: [
        [
          'h_FE',
          'Ganancia de corriente',
          '35',
          '',
          '',
          '',
          'I_C = 0.1 mA, V_CE = 10 V',
          'A corriente baja domina la recombinación en la zona de agotamiento base-emisor: la ganancia es menor.',
          'bjt'
        ],
        [
          'h_FE',
          'Ganancia de corriente',
          '75',
          '',
          '',
          '',
          'I_C = 10 mA, V_CE = 10 V',
          'Región media: β ≈ γα_T/(1 − γα_T), la eficiencia del emisor y el transporte por la base.',
          'bjt'
        ],
        [
          'h_FE',
          'Ganancia de corriente',
          '100',
          '',
          '300',
          '',
          'I_C = 150 mA, V_CE = 10 V',
          'Por eso las hojas dan un intervalo: β varía de transistor a transistor (lo viste en la prueba de producción).',
          'produccion'
        ],
        [
          'h_FE',
          'Ganancia de corriente',
          '40',
          '',
          '',
          '',
          'I_C = 500 mA, V_CE = 10 V',
          'A corriente alta la inyección en la base es tan grande que la ganancia cae (alta inyección).',
          'bjt'
        ],
        [
          'V_CE(sat)',
          'Saturación colector-emisor',
          '',
          '',
          '0.3',
          'V',
          'I_C = 150 mA, I_B = 15 mA',
          'En saturación las dos uniones están en directa: el transistor es un interruptor cerrado con una pequeña caída.',
          'bjt'
        ],
        [
          'V_BE(sat)',
          'Saturación base-emisor',
          '0.6',
          '',
          '1.2',
          'V',
          'I_C = 150 mA, I_B = 15 mA',
          'Es el voltaje de una unión PN en directa, más la caída en la resistencia de la base.',
          'union'
        ],
        [
          'f_T',
          'Frecuencia de transición',
          '300',
          '',
          '',
          'MHz',
          'I_C = 20 mA, V_CE = 20 V, f = 100 MHz',
          'Frecuencia a la que la ganancia cae a 1: depende del tiempo que tardan los electrones en cruzar la base.',
          'transporte'
        ]
      ],
      pdf: 'https://www.onsemi.com/pdf/datasheet/p2n2222a-d.pdf',
      src: 'onsemi P2N2222A/D; f_T de la hoja de datos de Fairchild 2N2222.'
    },
    '2N7000': {
      t: 'MOSFET de canal n, enriquecimiento',
      mk: 'onsemi',
      pkg: 'TO-92',
      st: 'fet',
      max: [
        [
          'V_DSS',
          'Voltaje drenaje-fuente',
          '60',
          'V',
          '',
          'Ruptura de la unión del drenaje con el cuerpo.',
          'fet'
        ],
        [
          'V_GS',
          'Voltaje compuerta-fuente continuo',
          '±20',
          'V',
          '',
          'El óxido de compuerta es delgadísimo: un campo excesivo lo perfora y el daño es permanente.',
          'industria'
        ],
        [
          'V_GSM',
          'Compuerta-fuente no repetitivo',
          '±40',
          'V',
          't_p ≤ 50 µs',
          'Un pulso breve, como una descarga electrostática pequeña; por eso se manejan con pulsera antiestática.',
          null
        ],
        [
          'I_D',
          'Corriente de drenaje continua',
          '200',
          'mA',
          '',
          'Limitada por el calor en la resistencia del canal.',
          'fet'
        ],
        ['I_DM', 'Corriente de drenaje pulsada', '500', 'mA', '', 'Pulsos breves.', null],
        [
          'P_D',
          'Disipación',
          '350',
          'mW',
          'T_C = 25 °C; baja 2.8 mW por °C',
          'P = V_DS·I_D se vuelve calor.',
          null
        ],
        ['T_J', 'Temperatura de operación y almacenamiento', '−55 a 150', '°C', '', '', null]
      ],
      el: [
        [
          'V_(BR)DSS',
          'Ruptura drenaje-fuente',
          '60',
          '',
          '',
          'V',
          'V_GS = 0, I_D = 10 µA',
          'Avalancha en la unión drenaje-cuerpo.',
          'union'
        ],
        [
          'I_GSSF',
          'Fuga de compuerta',
          '',
          '',
          '10',
          'nA',
          'V_GSF = 15 V, V_DS = 0',
          'El óxido aísla casi perfectamente: lo que pasa es efecto túnel y defectos del óxido.',
          'industria'
        ],
        [
          'V_GS(th)',
          'Voltaje umbral',
          '0.8',
          '',
          '3.0',
          'V',
          'V_DS = V_GS, I_D = 1 mA',
          'Cuando el canal de inversión aparece bajo la compuerta. Intervalo amplio: varía con el grosor del óxido y el dopado.',
          'fet'
        ],
        [
          'r_DS(on)',
          'Resistencia de encendido',
          '',
          '',
          '5.0',
          'Ω',
          'V_GS = 10 V, I_D = 0.5 A',
          'En la región óhmica el canal es una resistencia; con más V_GS hay más electrones en el canal y baja.',
          'fet'
        ],
        [
          'r_DS(on)',
          'Resistencia de encendido',
          '',
          '',
          '6.0',
          'Ω',
          'V_GS = 4.5 V, I_D = 75 mA',
          'A menos V_GS, menos carga en el canal: más resistencia.',
          'fet'
        ],
        [
          'g_fs',
          'Transconductancia',
          '100',
          '',
          '',
          'mS',
          'V_DS = 10 V, I_D = 200 mA',
          'g_m = ∂I_D/∂V_GS = 2√(K·I_D) en saturación: lo extraes en el experimento del MOSFET.',
          'fet'
        ],
        [
          'C_iss',
          'Capacitancia de entrada',
          '',
          '',
          '60',
          'pF',
          'V_DS = 25 V, V_GS = 0, f = 1 MHz',
          'La compuerta y el canal forman un capacitor a través del óxido: hay que cargarlo para encender.',
          'fet'
        ],
        [
          't_on',
          'Tiempo de encendido',
          '',
          '',
          '10',
          'ns',
          'V_DD = 15 V, I_D = 500 mA, R_G = 25 Ω',
          'Lo que tarda en cargarse la capacitancia de compuerta.',
          null
        ]
      ],
      src: 'onsemi 2N7000/D.',
      doc: 'Busca el documento 2N7000/D en onsemi.com.'
    },
    IRF540N: {
      t: 'MOSFET de potencia de canal n (HEXFET)',
      mk: 'Infineon (antes International Rectifier)',
      pkg: 'TO-220AB',
      st: 'fet',
      max: [
        [
          'V_DSS',
          'Voltaje drenaje-fuente',
          '100',
          'V',
          '',
          'Lo aguanta la capa n⁻ gruesa del chip vertical: mira «El chip por dentro».',
          'fet'
        ],
        [
          'V_GS',
          'Voltaje compuerta-fuente',
          '±20',
          'V',
          '',
          'Igual que en el 2N7000: el óxido de compuerta se perfora si se excede.',
          'industria'
        ],
        [
          'I_D',
          'Corriente de drenaje continua',
          '33',
          'A',
          'T_C = 25 °C, V_GS = 10 V',
          'Con la carcasa a 25 °C, lo que exige un buen disipador. Sin disipador el límite real es mucho menor.',
          'fet'
        ],
        [
          'I_D',
          'Corriente de drenaje continua',
          '23',
          'A',
          'T_C = 100 °C',
          'Al calentarse sube la resistencia del canal y baja la corriente permitida.',
          null
        ],
        [
          'I_DM',
          'Corriente pulsada',
          '110',
          'A',
          '',
          'Pulsos breves, limitados por la temperatura de la unión.',
          null
        ],
        [
          'P_D',
          'Disipación',
          '130',
          'W',
          'T_C = 25 °C; baja 0.87 W por °C',
          'Solo con la carcasa a 25 °C. La resistencia térmica unión-carcasa es 1.15 °C/W; sin disipador, unión-ambiente es 62 °C/W: unos 2 W bastan para llegar al límite.',
          null
        ],
        ['T_J', 'Temperatura de la unión', '−55 a 175', '°C', '', '', null]
      ],
      el: [
        [
          'V_(BR)DSS',
          'Ruptura drenaje-fuente',
          '100',
          '',
          '',
          'V',
          'V_GS = 0, I_D = 250 µA',
          'Avalancha en la unión del cuerpo p con la capa de deriva n⁻.',
          'union'
        ],
        [
          'r_DS(on)',
          'Resistencia de encendido',
          '',
          '',
          '44',
          'mΩ',
          'V_GS = 10 V, I_D = 16 A',
          'Cien veces menor que la del 2N7000: el chip tiene miles de celdas en paralelo (la «hexagonal» de HEXFET).',
          'fet'
        ],
        [
          'V_GS(th)',
          'Voltaje umbral',
          '2.0',
          '',
          '4.0',
          'V',
          'V_DS = V_GS, I_D = 250 µA',
          'Necesita unos 10 V para encender por completo: un microcontrolador de 3.3 V no basta (para eso existen las versiones «nivel lógico»).',
          'fet'
        ],
        [
          'g_fs',
          'Transconductancia',
          '21',
          '',
          '',
          'S',
          'V_DS = 50 V, I_D = 16 A',
          'Cada volt extra en la compuerta suma unos 20 A.',
          'fet'
        ],
        [
          'I_DSS',
          'Fuga de drenaje',
          '',
          '',
          '25',
          'µA',
          'V_DS = 100 V, V_GS = 0',
          'Corriente inversa de la unión cuerpo-deriva, mucho mayor que en el 2N7000 porque el área es enorme.',
          'union'
        ],
        [
          'I_GSS',
          'Fuga de compuerta',
          '',
          '',
          '100',
          'nA',
          'V_GS = 20 V',
          'El óxido sigue aislando: nanoamperes aun con 33 A en el canal.',
          'industria'
        ],
        [
          'Q_g',
          'Carga total de compuerta',
          '',
          '',
          '71',
          'nC',
          'I_D = 16 A, V_DS = 80 V, V_GS = 10 V',
          'La compuerta es un capacitor grande: para conmutar rápido hay que meterle y sacarle esta carga, por eso se usan manejadores de compuerta.',
          'fet'
        ],
        [
          't_d(on)',
          'Retardo de encendido',
          '',
          '11',
          '',
          'ns',
          'V_DD = 50 V, I_D = 16 A, R_G = 5.1 Ω',
          'Lo que tarda la compuerta en llegar al umbral.',
          null
        ]
      ],
      src: 'International Rectifier/Infineon IRF540N, PD-91341B.',
      doc: 'Busca IRF540NPBF en infineon.com.'
    }
  };
  const S = { dev: '1N4148', T: 25, x: 0.5, y: 0.3, row: null };
  const sub = s =>
    String(s)
      .replace(/_\(([^)]+)\)/g, '<sub>($1)</sub>')
      .replace(/_([A-Za-z0-9(),]+)/g, '<sub>$1</sub>');
  let cv;
  function tables() {
    const d = DEV[S.dev],
      row = (r, i, kind) =>
        `<tr data-r="${kind}${i}" class="${S.row === kind + i ? 'on' : ''}"><td><b>${sub(r[0])}</b></td><td>${r[1]}</td>`;
    L.$('#dshead').innerHTML =
      `<div><small>${d.mk}</small><h3>${S.dev}</h3><p>${d.t} · encapsulado ${d.pkg}</p></div><div class="row" style="gap:8px">${d.pdf ? `<a class="btn" href="${d.pdf}" target="_blank" rel="noopener">Hoja oficial (PDF)</a>` : `<span class="note">${d.doc || ''}</span>`}<a class="btn" href="#${d.st}">Estación relacionada</a></div>`;
    L.$('#dsmax').innerHTML =
      '<thead><tr><th>Símbolo</th><th>Parámetro</th><th>Valor</th><th>Condición</th></tr></thead><tbody>' +
      d.max
        .map(
          (r, i) =>
            row(r, i, 'm') + `<td class="num">${r[2]} ${r[3]}</td><td class="cond">${sub(r[4])}</td></tr>`
        )
        .join('') +
      '</tbody>';
    L.$('#dsel').innerHTML =
      '<thead><tr><th>Símbolo</th><th>Parámetro</th><th>Mín.</th><th>Típ.</th><th>Máx.</th><th>Unidad</th><th>Condición de prueba</th></tr></thead><tbody>' +
      d.el
        .map(
          (r, i) =>
            row(r, i, 'e') +
            `<td class="num">${r[2] || '—'}</td><td class="num">${r[3] || '—'}</td><td class="num">${r[4] || '—'}</td><td>${r[5]}</td><td class="cond">${sub(r[6])}</td></tr>`
        )
        .join('') +
      '</tbody>';
    L.$('#dssrc').textContent =
      'Fuente: ' +
      d.src +
      ' Las curvas de arriba son típicas, calculadas con los modelos del laboratorio; los valores de las tablas son los garantizados por el fabricante.';
    explain();
  }
  function explain() {
    const d = DEV[S.dev],
      box = L.$('#dsexp');
    if (!S.row) {
      box.innerHTML =
        '<p class="note">Toca cualquier renglón de las tablas para ver qué significa físicamente.</p>';
      return;
    }
    const r = S.row[0] === 'm' ? d.max[+S.row.slice(1)] : d.el[+S.row.slice(1)],
      txt = S.row[0] === 'm' ? r[5] : r[7],
      st = S.row[0] === 'm' ? r[6] : r[8];
    box.innerHTML = `<small>${S.row[0] === 'm' ? 'Máximo absoluto' : 'Característica eléctrica'}</small><b>${sub(r[0])} · ${r[1]}</b><p>${sub(txt || '')}</p>${st ? `<a href="#${st}">Ir a la estación</a>` : ''}`;
  }
  /* ---------- gráfica ---------- */
  function axes(c, x0, x1, y0, y1, xl, yl, xs, ys) {
    L.line(c, x0, y0, x1, y0, pal.line, 1.2);
    L.line(c, x0, y0, x0, y1, pal.line, 1.2);
    xs.forEach(([v, s]) => L.text(c, s, v, y0 + 14, pal.mut, 11, 'center'));
    ys.forEach(([v, s]) => {
      L.line(c, x0, v, x1, v, rgba(pal.mut, 0.12), 1);
      L.text(c, s, x0 - 6, v, pal.mut, 11, 'right');
    });
    L.text(c, xl, (x0 + x1) / 2, y0 + 30, pal.ink, 12, 'center', 600);
    L.text(c, yl, x0 + 6, y1 - 2, pal.mut, 12, 'left');
  }
  function draw() {
    const w = cv.clientWidth;
    if (!w) return;
    const h = 340,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 58,
      x1 = w - 16,
      y0 = h - 46,
      y1 = 22,
      out = L.$('#dsread');
    if (S.dev === '1N4148') {
      const em = -9,
        eM = 0,
        X = V => x0 + (V / 1.2) * (x1 - x0),
        Y = I => y0 - ((Math.log10(Math.max(I, 1e-12)) - em) / (eM - em)) * (y0 - y1);
      axes(
        c,
        x0,
        x1,
        y0,
        y1,
        'V_F (V)',
        'I_F (A), escala logarítmica',
        [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2].map(v => [X(v), v]),
        [-9, -6, -3, 0].map(e => [Y(10 ** e), '10' + L.supn(e)])
      );
      c.fillStyle = 'rgba(193,18,31,.08)';
      c.fillRect(x0, y1, x1 - x0, Y(0.3) - y1);
      L.text(c, 'arriba de I_F = 300 mA: fuera del máximo', x1 - 6, Y(0.3) - 8, pal.vb, 11, 'right', 600);
      [
        [25, pal.cb],
        [75, '#c9822b'],
        [125, pal.vb]
      ].forEach(([T, col]) => {
        c.beginPath();
        let f = true;
        for (let e = -9; e <= -0.3; e += 0.02) {
          const I = 10 ** e,
            V = diodeV(I, T);
          if (V > 1.2) break;
          f ? c.moveTo(X(V), Y(I)) : c.lineTo(X(V), Y(I));
          f = false;
        }
        c.strokeStyle = col;
        c.lineWidth = T === S.T ? 3 : 1.5;
        c.stroke();
        const Il = { 25: 1e-8, 75: 1e-6, 125: 1e-4 }[T];
        L.text(c, T + ' °C', X(diodeV(Il, T)) - 6, Y(Il), col, 11, 'right', 700);
      });
      c.beginPath();
      let f = true;
      for (let e = -9; e <= -0.3; e += 0.02) {
        const I = 10 ** e,
          V = diodeV(I, S.T);
        if (V > 1.2) break;
        f ? c.moveTo(X(V), Y(I)) : c.lineTo(X(V), Y(I));
        f = false;
      }
      c.strokeStyle = pal.ink;
      c.lineWidth = 2.5;
      c.setLineDash([5, 4]);
      c.stroke();
      c.setLineDash([]);
      // punto garantizado por la hoja: V_F ≤ 1 V a 10 mA
      L.line(c, X(1), Y(0.01) - 8, X(1), Y(0.01) + 8, pal.vb, 2.5);
      L.line(c, X(0), Y(0.01), X(1), Y(0.01), rgba(pal.vb, 0.5), 1.5, [3, 3]);
      L.text(c, 'garantía: V_F ≤ 1 V a 10 mA', X(1) - 6, Y(0.01) - 12, pal.vb, 11, 'right', 700);
      const I = 10 ** (-6 + S.x * 5.5),
        V = diodeV(I, S.T),
        P = V * I;
      L.dot(c, X(V), Y(I), 7, '#f2b84b', pal.panel, 2);
      out.innerHTML = `<div><span>Punto de operación</span><b>${L.sci(I)} A a ${V.toFixed(3)} V</b></div><div><span>Potencia en la unión</span><b class="${P > 0.5 ? 'bad' : ''}">${(P * 1e3).toFixed(1)} mW de 500</b></div><div><span>Temperatura de la unión</span><b class="${S.T + P * 350 > 175 ? 'bad' : ''}">${(S.T + P * 350).toFixed(0)} °C de 175</b></div><div><span>Fuga típica a 20 V y ${S.T} °C</span><b class="${IR(20, S.T) > (S.T < 30 ? 25e-9 : 50e-6) ? 'bad' : ''}">${L.sci(IR(20, S.T))} A</b></div>`;
    } else if (S.dev === '2N2222A') {
      const VM = 45,
        IM = 0.7,
        X = V => x0 + (V / VM) * (x1 - x0),
        Y = I => y0 - (I / IM) * (y0 - y1),
        PD = Math.max(0, (150 - S.T) / 200);
      axes(
        c,
        x0,
        x1,
        y0,
        y1,
        'V_CE (V)',
        'I_C (mA)',
        [0, 10, 20, 30, 40].map(v => [X(v), v]),
        [0, 0.2, 0.4, 0.6].map(i => [Y(i), (i * 1e3).toFixed(0)])
      );
      c.fillStyle = 'rgba(13,138,122,.08)';
      c.beginPath();
      c.moveTo(X(0), Y(0));
      c.lineTo(X(0), Y(0.6));
      for (let V = PD / 0.6; V <= 40; V += 0.2) c.lineTo(X(V), Y(Math.min(0.6, PD / V)));
      c.lineTo(X(40), Y(0));
      c.closePath();
      c.fill();
      L.line(c, X(0), Y(0.6), X(40), Y(0.6), pal.vb, 1.5, [5, 4]);
      L.text(c, 'I_C máx. 600 mA', X(22), Y(0.6) - 8, pal.vb, 11, 'center', 600);
      L.line(c, X(40), y1, X(40), y0, pal.vb, 1.5, [5, 4]);
      L.text(c, 'V_CEO', X(40) - 4, y1 + 10, pal.vb, 11, 'right', 600);
      c.beginPath();
      for (let V = PD / 0.7; V <= 45; V += 0.2) {
        const y = Y(Math.min(IM, PD / V));
        V === PD / 0.7 ? c.moveTo(X(V), y) : c.lineTo(X(V), y);
      }
      c.strokeStyle = pal.vb;
      c.lineWidth = 2;
      c.stroke();
      L.text(
        c,
        `P_D = ${(PD * 1e3).toFixed(0)} mW a ${S.T} °C`,
        X(PD / 0.25) + 6,
        Y(0.25),
        pal.vb,
        11,
        'left',
        700
      );
      const cl = [];
      [0.1, 0.25, 0.5, 1, 2].forEach(ib => {
        const IB = ib * 1e-3;
        c.beginPath();
        for (let V = 0; V <= 45; V += 0.25) {
          const I = bjtIc(IB, V);
          V === 0 ? c.moveTo(X(V), Y(I)) : c.lineTo(X(V), Y(Math.min(I, IM)));
        }
        c.strokeStyle = pal.cb;
        c.lineWidth = 1.8;
        c.stroke();
        cl.push([`I_B = ${ib} mA`, Y(Math.min(IM, bjtIc(IB, 44))) - 8]);
      });
      L.spread(
        cl.map(q => q[1]),
        13,
        y1 + 8,
        y0 - 6
      ).forEach((y, i) => L.text(c, cl[i][0], X(44), y, pal.cb, 10, 'right'));
      const VCE = S.x * 44,
        IB = (0.02 + S.y * 2.0) * 1e-3,
        Ic = bjtIc(IB, VCE),
        P = VCE * Ic;
      L.dot(c, X(VCE), Y(Math.min(Ic, IM)), 7, '#f2b84b', pal.panel, 2);
      out.innerHTML = `<div><span>Punto de operación</span><b>${VCE.toFixed(1)} V, ${(Ic * 1e3).toFixed(0)} mA</b></div><div><span>β en este punto</span><b>${(Ic / IB).toFixed(0)}</b></div><div><span>Potencia</span><b class="${P > PD ? 'bad' : ''}">${(P * 1e3).toFixed(0)} mW de ${(PD * 1e3).toFixed(0)}</b></div><div><span>¿Dentro del área segura?</span><b class="${P > PD || Ic > 0.6 || VCE > 40 ? 'bad' : ''}">${P > PD || Ic > 0.6 || VCE > 40 ? 'No' : 'Sí'}</b></div>`;
    } else if (S.dev === 'IRF540N') {
      const VM = 20,
        IM = 60,
        X = V => x0 + (V / VM) * (x1 - x0),
        Y = I => y0 - (I / IM) * (y0 - y1),
        PD = Math.max(0, 130 - 0.87 * Math.max(0, S.T - 25)),
        IDM = Math.max(0, 33 - ((33 - 23) * Math.max(0, S.T - 25)) / 75);
      axes(
        c,
        x0,
        x1,
        y0,
        y1,
        'V_DS (V)',
        'I_D (A)',
        [0, 5, 10, 15, 20].map(v => [X(v), v]),
        [0, 20, 40, 60].map(i => [Y(i), i])
      );
      c.fillStyle = 'rgba(13,138,122,.08)';
      c.beginPath();
      c.moveTo(X(0), Y(0));
      c.lineTo(X(0), Y(IDM));
      for (let V = PD / IDM; V <= VM; V += 0.1) c.lineTo(X(V), Y(Math.min(IDM, PD / V)));
      c.lineTo(X(VM), Y(0));
      c.closePath();
      c.fill();
      L.line(c, X(0), Y(IDM), X(VM), Y(IDM), pal.vb, 1.5, [5, 4]);
      L.text(
        c,
        `I_D máx. ${IDM.toFixed(0)} A (T_C = ${S.T} °C)`,
        X(VM * 0.5),
        Y(IDM) - 8,
        pal.vb,
        11,
        'center',
        600
      );
      c.beginPath();
      let f = true;
      for (let V = PD / IM; V <= VM; V += 0.1) {
        const y = Y(Math.min(IM, PD / V));
        f ? c.moveTo(X(V), y) : c.lineTo(X(V), y);
        f = false;
      }
      c.strokeStyle = pal.vb;
      c.lineWidth = 2;
      c.stroke();
      L.text(
        c,
        `P_D = ${PD.toFixed(0)} W con disipador`,
        X(Math.min(VM - 2, PD / 12)) + 6,
        Y(12) - 8,
        pal.vb,
        11,
        'left',
        700
      );
      const cl = [];
      [4, 4.5, 5, 5.5, 6].forEach(vg => {
        c.beginPath();
        for (let V = 0; V <= VM; V += 0.05) {
          const I = powId(vg, V, S.T);
          V === 0 ? c.moveTo(X(V), Y(Math.min(I, IM))) : c.lineTo(X(V), Y(Math.min(I, IM)));
        }
        c.strokeStyle = pal.cb;
        c.lineWidth = 1.8;
        c.stroke();
        cl.push([`V_GS = ${vg} V`, Y(Math.min(IM, powId(vg, VM, S.T))) + 12]);
      });
      L.spread(
        cl.map(q => q[1]),
        13,
        y1 + 8,
        y0 - 6
      ).forEach((y, i) => L.text(c, cl[i][0], X(VM) - 4, y, pal.cb, 10, 'right'));
      const VDS = S.x * VM,
        VGS = 3 + S.y * 4,
        I = powId(VGS, VDS, S.T),
        P = VDS * I,
        Ron = 1 / (2 * 2.0 * ((S.T + 273.15) / 298.15) ** -1.5 * (10 - (3.0 - 0.004 * (S.T - 25))));
      L.dot(c, X(VDS), Y(Math.min(I, IM)), 7, '#f2b84b', pal.panel, 2);
      out.innerHTML = `<div><span>Punto de operación</span><b>V<sub>GS</sub> = ${VGS.toFixed(2)} V, V<sub>DS</sub> = ${VDS.toFixed(1)} V, ${I.toFixed(1)} A</b></div><div><span>r<sub>DS(on)</sub> típico a 10 V</span><b>${(Ron * 1e3).toFixed(0)} mΩ (hoja: ≤ 44)</b></div><div><span>Potencia</span><b class="${P > PD ? 'bad' : ''}">${P.toFixed(1)} W de ${PD.toFixed(0)}</b></div><div><span>T de la unión (carcasa a ${S.T} °C)</span><b class="${S.T + P * 1.15 > 175 ? 'bad' : ''}">${(S.T + P * 1.15).toFixed(0)} °C</b></div>`;
    } else {
      const VM = 20,
        IM = 0.6,
        X = V => x0 + (V / VM) * (x1 - x0),
        Y = I => y0 - (I / IM) * (y0 - y1),
        PD = Math.max(0, 0.35 - 0.0028 * Math.max(0, S.T - 25));
      axes(
        c,
        x0,
        x1,
        y0,
        y1,
        'V_DS (V)',
        'I_D (mA)',
        [0, 5, 10, 15, 20].map(v => [X(v), v]),
        [0, 0.2, 0.4, 0.6].map(i => [Y(i), (i * 1e3).toFixed(0)])
      );
      c.fillStyle = 'rgba(13,138,122,.08)';
      c.beginPath();
      c.moveTo(X(0), Y(0));
      c.lineTo(X(0), Y(0.2));
      for (let V = PD / 0.2; V <= VM; V += 0.1) c.lineTo(X(V), Y(Math.min(0.2, PD / V)));
      c.lineTo(X(VM), Y(0));
      c.closePath();
      c.fill();
      L.line(c, X(0), Y(0.2), X(VM), Y(0.2), pal.vb, 1.5, [5, 4]);
      L.text(c, 'I_D continua máx. 200 mA', X(VM * 0.5), Y(0.2) - 8, pal.vb, 11, 'center', 600);
      L.line(c, X(0), Y(0.5), X(VM), Y(0.5), rgba(pal.vb, 0.5), 1, [2, 4]);
      L.text(c, 'pulsada 500 mA', X(VM * 0.5), Y(0.5) - 8, pal.vb, 11, 'center');
      c.beginPath();
      let f = true;
      for (let V = PD / IM; V <= VM; V += 0.1) {
        const y = Y(Math.min(IM, PD / V));
        f ? c.moveTo(X(V), y) : c.lineTo(X(V), y);
        f = false;
      }
      c.strokeStyle = pal.vb;
      c.lineWidth = 2;
      c.stroke();
      L.text(c, `P_D = ${(PD * 1e3).toFixed(0)} mW`, X(PD / 0.1) + 6, Y(0.1) - 6, pal.vb, 11, 'left', 700);
      const cl = [];
      [3, 3.5, 4, 4.5, 5].forEach(vg => {
        c.beginPath();
        for (let V = 0; V <= VM; V += 0.1) {
          const I = mosId(vg, V, S.T);
          V === 0 ? c.moveTo(X(V), Y(Math.min(I, IM))) : c.lineTo(X(V), Y(Math.min(I, IM)));
        }
        c.strokeStyle = pal.cb;
        c.lineWidth = 1.8;
        c.stroke();
        const Ie = Math.min(IM, mosId(vg, VM, S.T));
        cl.push([`V_GS = ${vg} V`, Y(Ie) + 12]);
      });
      L.spread(
        cl.map(q => q[1]),
        13,
        y1 + 8,
        y0 - 6
      ).forEach((y, i) => L.text(c, cl[i][0], X(VM) - 4, y, pal.cb, 10, 'right'));
      const VDS = S.x * VM,
        VGS = 2 + S.y * 4,
        I = mosId(VGS, VDS, S.T),
        P = VDS * I;
      L.dot(c, X(VDS), Y(Math.min(I, IM)), 7, '#f2b84b', pal.panel, 2);
      out.innerHTML = `<div><span>Punto de operación</span><b>V<sub>GS</sub> = ${VGS.toFixed(2)} V, V<sub>DS</sub> = ${VDS.toFixed(1)} V, ${(I * 1e3).toFixed(0)} mA</b></div><div><span>V<sub>T</sub> típico a ${S.T} °C</span><b>${(2.1 - 0.003 * (S.T - 25)).toFixed(2)} V (hoja: 0.8 a 3.0)</b></div><div><span>Potencia</span><b class="${P > PD ? 'bad' : ''}">${(P * 1e3).toFixed(0)} mW de ${(PD * 1e3).toFixed(0)}</b></div><div><span>¿Dentro del área segura?</span><b class="${P > PD || I > 0.2 ? 'bad' : ''}">${P > PD || I > 0.2 ? 'No' : 'Sí'}</b></div>`;
    }
  }
  function labels() {
    const L1 = {
      '1N4148': ['Corriente directa', 'Fuga inversa (sin uso)'],
      '2N2222A': ['V_CE', 'I_B'],
      '2N7000': ['V_DS', 'V_GS'],
      IRF540N: ['V_DS', 'V_GS']
    }[S.dev];
    L.$('#dsxl').innerHTML = sub(L1[0]);
    L.$('#dsyl').innerHTML = sub(L1[1]);
    L.$('#dsyc').hidden = S.dev === '1N4148';
  }
  L.reg('hojas', {
    init() {
      cv = L.$('#dsc');
      const defaults = {
        '1N4148': [0.5, 0.3],
        '2N2222A': [0.12, 0.15],
        '2N7000': [0.15, 0.25],
        IRF540N: [0.1, 0.3]
      };
      const setDef = () => {
        const [x, y] = defaults[S.dev];
        [
          ['#dsx', x],
          ['#dsy', y]
        ].forEach(([id, v]) => {
          const r = L.$(id);
          r.value = v;
          r.dispatchEvent(new Event('input'));
        });
      };
      L.chips(
        '#dsdev',
        Object.keys(DEV).map(k => [k, k]),
        S.dev,
        v => {
          S.dev = v;
          S.row = null;
          tables();
          labels();
          setDef();
          if (L.ds3d) L.ds3d.set(v);
        }
      );
      if (L.ds3d) {
        L.ds3d.init();
        L.ds3d.set(S.dev);
      }
      L.range(
        '#dsT',
        v => v + ' °C',
        v => (S.T = v)
      );
      L.range(
        '#dsx',
        v => Math.round(v * 100) + ' %',
        v => (S.x = v)
      );
      L.range(
        '#dsy',
        v => Math.round(v * 100) + ' %',
        v => (S.y = v)
      );
      const click = e => {
        const tr = e.target.closest('tr[data-r]');
        if (!tr) return;
        S.row = tr.dataset.r;
        L.$$('#v-hojas tr[data-r]').forEach(t => t.classList.toggle('on', t === tr));
        explain();
      };
      L.$('#dsmax').addEventListener('click', click);
      L.$('#dsel').addEventListener('click', click);
      tables();
      labels();
    },
    frame(dt) {
      draw();
      if (L.ds3d) L.ds3d.frame(dt);
    }
  });
})();
