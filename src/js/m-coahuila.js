/* Semiconductores en Coahuila: el inversor del auto eléctrico (Si contra SiC y GaN) y la celda solar con calor. */
(() => {
  const L = LAB,
    { pal, rgba } = L,
    C = CONST;
  const DB = k => C.MATDB.find(m => m.k === k);

  /* ---- región de deriva ideal de un dispositivo unipolar (MOSFET de potencia) ----
     Para soportar V_B con un campo máximo E_c: W = 2V_B/E_c, N_D = εE_c²/(2qV_B), R_on,sp = W/(qμN_D) = 4V_B²/(εμE_c³) */
  function drift(k, VB) {
    const m = DB(k),
      eps = m.er * C.eps0,
      Ec = m.Ebr;
    return {
      W: ((2 * VB) / Ec) * 1e4,
      ND: (eps * Ec * Ec) / (2 * C.q * VB),
      Ron: (4 * VB * VB) / (eps * m.mun * Ec ** 3)
    }; // µm, cm⁻³, Ω·cm²
  }
  L.phys.drift = drift;

  /* ---- celda solar de silicio con temperatura ----
     I = I_L − I_0(e^{qV/kT} − 1); I_L crece un poco con T (0.05 %/K); I_0 ∝ T³ e^{−E_g(T)/kT}, ajustada para V_oc = 0.68 V a 25 °C. */
  const A = 1,
    JL0 = 0.04; // cm², A/cm² con 1000 W/m²
  const k = C.kB,
    Si = C.MAT.Si,
    T25 = 298.15;
  const I0raw = T => T ** 3 * Math.exp(-L.Eg(Si, T) / (k * T));
  const I0c = JL0 / (Math.exp(0.68 / (k * T25)) - 1) / I0raw(T25);
  function cell(G, Tc) {
    const T = Tc + 273.15,
      IL = ((JL0 * A * G) / 1000) * (1 + 5e-4 * (Tc - 25)),
      I0 = I0c * I0raw(T),
      VT = k * T;
    const I = V => IL - I0 * (Math.exp(V / VT) - 1),
      Voc = VT * Math.log(IL / I0 + 1);
    let lo = 0,
      hi = Voc; // máximo de P(V): dP/dV = 0, por bisección
    const dP = V => I(V) - ((V * I0) / VT) * Math.exp(V / VT);
    for (let n = 0; n < 80; n++) {
      const m = (lo + hi) / 2;
      if (dP(m) > 0) lo = m;
      else hi = m;
    }
    const Vm = (lo + hi) / 2;
    return { IL, I0, Voc, Isc: IL, Vm, Pm: Vm * I(Vm), I };
  }
  L.phys.solarT = cell;
  const NOCT = 45; // °C, temperatura nominal de operación de la celda
  const cellTemp = (Ta, G) => Ta + ((NOCT - 20) / 800) * G;

  const S = { VB: 1200, Ta: 25, G: 1000 };
  let cd, cs;
  function drawDrift() {
    const w = cd.clientWidth;
    if (!w) return;
    const h = 300,
      { c } = L.fit(cd, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const mats = [
        ['Si', '#5b8fd1'],
        ['SiC', '#0d8a7a'],
        ['GaN', '#a8327f']
      ],
      R = mats.map(([m]) => drift(m, S.VB).Ron * 1e3);
    const x0 = 70,
      x1 = w - 20,
      emin = -2,
      emax = 4,
      X = v => x0 + ((Math.log10(v) - emin) / (emax - emin)) * (x1 - x0);
    for (let e = emin; e <= emax; e++) {
      L.line(c, X(10 ** e), 20, X(10 ** e), h - 40, rgba(pal.mut, 0.18), 1);
      L.text(c, '10' + L.supn(e), X(10 ** e), h - 24, pal.mut, 12, 'center');
    }
    L.text(
      c,
      'resistencia específica de encendido ideal (mΩ·cm², escala logarítmica)',
      (x0 + x1) / 2,
      h - 6,
      pal.ink,
      12,
      'center',
      600
    );
    mats.forEach(([m, col], i) => {
      const y = 34 + i * 72,
        v = Math.max(R[i], 10 ** emin);
      c.fillStyle = col;
      c.fillRect(x0, y, Math.max(2, X(v) - x0), 38);
      L.text(c, m, x0 - 10, y + 19, pal.ink, 15, 'right', 700);
      L.text(
        c,
        (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2)) + ' mΩ·cm²',
        Math.min(X(v) + 8, x1 - 90),
        y + 19,
        pal.ink,
        13,
        'left',
        600
      );
    });
    const dSi = drift('Si', S.VB),
      dSiC = drift('SiC', S.VB);
    L.$('#cqd').innerHTML =
      `<div><span>Si / SiC</span><b>${Math.round(dSi.Ron / dSiC.Ron)} veces más resistencia</b></div><div><span>Capa de deriva</span><b>Si ${dSi.W.toFixed(0)} µm · SiC ${dSiC.W.toFixed(1)} µm</b></div><div><span>Dopado de la deriva</span><b>Si ${L.sci(dSi.ND)} · SiC ${L.sci(dSiC.ND)} cm⁻³</b></div>`;
  }
  function drawSolar() {
    const w = cs.clientWidth;
    if (!w) return;
    const h = 300,
      { c } = L.fit(cs, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const Tc = cellTemp(S.Ta, S.G),
      ref = cell(1000, 25),
      now = cell(S.G, Tc),
      cool = cell(S.G, 25);
    const x0 = 56,
      x1 = w - 16,
      y0 = h - 40,
      y1 = 16,
      Vmax = 0.75,
      Pmax = ref.Pm * 1.1;
    const X = V => x0 + (V / Vmax) * (x1 - x0),
      Y = P => y0 - (P / Pmax) * (y0 - y1);
    L.line(c, x0, y0, x1, y0, pal.line, 1.2);
    L.line(c, x0, y0, x0, y1, pal.line, 1.2);
    [0, 0.2, 0.4, 0.6].forEach(V => L.text(c, V.toFixed(1), X(V), y0 + 16, pal.mut, 12, 'center'));
    L.text(c, 'voltaje de la celda (V)', (x0 + x1) / 2, y0 + 32, pal.ink, 12, 'center', 600);
    L.text(c, 'potencia', x0 + 6, y1 + 4, pal.mut, 12);
    const curve = (o, col, dash) => {
      c.beginPath();
      for (let V = 0; V <= o.Voc; V += 0.003) {
        const y = Y(Math.max(0, V * o.I(V)));
        V === 0 ? c.moveTo(X(V), y) : c.lineTo(X(V), y);
      }
      c.strokeStyle = col;
      c.lineWidth = 2.5;
      c.setLineDash(dash || []);
      c.stroke();
      c.setLineDash([]);
      L.dot(c, X(o.Vm), Y(o.Pm), 5, col, pal.panel, 2);
    };
    curve(cool, rgba(pal.cb, 0.55), [6, 5]);
    curve(now, pal.vb);
    L.text(c, 'celda a 25 °C', X(cool.Vm) - 8, Math.max(12, Y(cool.Pm) - 12), pal.cb, 12, 'right', 600);
    L.text(c, `celda a ${Tc.toFixed(0)} °C`, X(now.Vm) - 8, Y(now.Pm) + 18, pal.vb, 12, 'right', 600);
    const loss = (1 - now.Pm / cool.Pm) * 100,
      coef = ((now.Pm / cool.Pm - 1) / (Tc - 25)) * 100;
    L.$('#cqs').innerHTML =
      `<div><span>Temperatura de la celda</span><b>${Tc.toFixed(0)} °C</b></div><div><span>Potencia perdida por el calor</span><b>${loss.toFixed(1)} %</b></div><div><span>Coeficiente de temperatura</span><b>${isFinite(coef) && Math.abs(Tc - 25) > 0.5 ? coef.toFixed(2) + ' %/°C' : '—'}</b></div><div><span>V<sub>oc</sub> a 25 °C → ahora</span><b>${cool.Voc.toFixed(3)} → ${now.Voc.toFixed(3)} V</b></div>`;
  }
  L.reg('coahuila', {
    init() {
      cd = L.$('#cqdc');
      cs = L.$('#cqsc');
      L.range(
        '#cqvb',
        v => v + ' V',
        v => (S.VB = v)
      );
      L.chips(
        '#cqbat',
        [
          ['650', '400 V → 650 V'],
          ['1200', '800 V → 1200 V']
        ],
        '1200',
        v => {
          const r = L.$('#cqvb');
          r.value = v;
          r.dispatchEvent(new Event('input'));
        }
      );
      L.range(
        '#cqta',
        v => v + ' °C',
        v => (S.Ta = v)
      );
      L.range(
        '#cqg',
        v => v + ' W/m²',
        v => (S.G = v)
      );
    },
    frame() {
      if (cd && cd.clientWidth) drawDrift();
      if (cs && cs.clientWidth) drawSolar();
    }
  });
})();
