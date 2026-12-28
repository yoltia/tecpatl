(() => {
  const L = LAB,
    { pal, rgba } = L;
  const kB = CONST.kB,
    COLS = ['#0b4f8a', '#c1121f', '#0d8a7a', '#a8327f', '#c9822b', '#6d5bd0', '#2f7d32'],
    COLS_OSC = ['#5aa2e6', '#ff5a64', '#2fc4ae', '#e46bbd', '#e5a04f', '#a596f5', '#6fc274']; // las mismas series, legibles sobre fondo oscuro
  const noise = (x, r = 0.01) => x * (1 + r * L.gauss());
  const esc = s =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const sub = s => esc(s).replace(/([A-Za-zα-ωφ])_([A-Za-z0-9]+)/g, '$1<sub>$2</sub>');
  const fmt = (x, d = 3) =>
    !isFinite(x)
      ? '—'
      : Math.abs(x) >= 1e4 || (Math.abs(x) < 1e-3 && x !== 0)
        ? x.toExponential(d - 1)
        : (+x.toPrecision(d)).toString();
  // mínimos cuadrados con errores estándar de pendiente y ordenada, su covarianza y los residuales
  function linfit(xs, ys) {
    const n = xs.length;
    if (n < 2) return null;
    const mx = xs.reduce((a, b) => a + b) / n,
      my = ys.reduce((a, b) => a + b) / n;
    let sxy = 0,
      sxx = 0,
      syy = 0;
    xs.forEach((x, i) => {
      sxy += (x - mx) * (ys[i] - my);
      sxx += (x - mx) ** 2;
      syy += (ys[i] - my) ** 2;
    });
    if (sxx === 0) return null;
    const m = sxy / sxx,
      b = my - m * mx;
    const res = xs.map((x, i) => ys[i] - (m * x + b)),
      s2 = n > 2 ? res.reduce((a, r) => a + r * r, 0) / (n - 2) : NaN;
    return {
      m,
      b,
      r2: syy ? (sxy * sxy) / (sxx * syy) : 1,
      sm: Math.sqrt(s2 / sxx),
      sb: Math.sqrt(s2 * (1 / n + (mx * mx) / sxx)),
      cov: (-mx * s2) / sxx,
      res,
      xs,
      n
    };
  }
  // valor ± incertidumbre con dos cifras significativas en la incertidumbre
  function pm(x, s, unit = '') {
    if (!isFinite(x)) return '—';
    if (!isFinite(s) || s <= 0) return fmt(x) + (unit ? ' ' + unit : '');
    const e = Math.floor(Math.log10(s)) - 1,
      k = 10 ** e,
      sc = Math.abs(x) >= 1e4 || Math.abs(x) < 1e-3;
    if (sc) {
      const p = Math.floor(Math.log10(Math.abs(x))),
        f = 10 ** p;
      const dd = Math.max(0, p - e);
      return `(${(x / f).toFixed(dd)} ± ${(s / f).toFixed(dd)})×10<sup>${p}</sup>` + (unit ? ' ' + unit : '');
    }
    const d = Math.max(0, -e);
    return (
      `${(Math.round(x / k) * k).toFixed(d)} ± ${(Math.round(s / k) * k).toFixed(d)}` +
      (unit ? ' ' + unit : '')
    );
  }
  // t de Student al 97.5 % (intervalo de confianza del 95 %) para ν grados de libertad
  const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228];
  const t95 = nu => (nu < 1 ? NaN : nu <= 10 ? T95[nu - 1] : 1.96 + 2.4 / nu + 2.9 / (nu * nu));
  const ci = (x, s, nu, u = '') =>
    isFinite(s) && s > 0 && nu >= 1
      ? ` <span class="ci">IC 95 %: ${fmt(x - t95(nu) * s)} a ${fmt(x + t95(nu) * s)}${u ? ' ' + u : ''}</span>`
      : '';
  // datos atípicos (se señalan, no se eliminan)
  // dato atípico si cumple dos criterios: su residuo supera 3.5 veces la desviación robusta (mediana de |residuo|, Iglewicz y Hoaglin)
  // y, al ajustar sin él, se separa de la recta más de 5 veces la dispersión de los demás
  const outl = f => {
    if (!f || f.n < 6) return [];
    const ab = f.res.map(Math.abs).sort((x, y) => x - y),
      mad = 1.4826 * ab[ab.length >> 1],
      ys = f.xs.map((x, i) => f.m * x + f.b + f.res[i]),
      o = [];
    for (let i = 0; i < f.n; i++) {
      const g = linfit(
        f.xs.filter((_, j) => j !== i),
        ys.filter((_, j) => j !== i)
      );
      if (!g) continue;
      const s = Math.sqrt(g.res.reduce((a, r) => a + r * r, 0) / (g.n - 2));
      if (s > 0 && Math.abs(ys[i] - g.m * f.xs[i] - g.b) > 5 * s && Math.abs(f.res[i]) > 3.5 * mad) o.push(i);
    }
    return o;
  };
  const outMsg = (f, name, xl) => {
    const o = outl(f);
    return o.length
      ? `<span class="warn">Posible dato atípico en ${esc(name)} (${xl} = ${o.map(i => fmt(f.xs[i])).join(', ')}): su residuo es varias veces mayor que el típico del resto. No se elimina; revisa la medición.</span>`
      : '';
  };
  // incertidumbre de la intersección con el eje x, x0 = −b/m
  // parábola y = ax² + bx + c por mínimos cuadrados
  function quadfit(xs, ys) {
    const S = k => xs.reduce((a, x) => a + x ** k, 0),
      T = k => xs.reduce((a, x, i) => a + x ** k * ys[i], 0);
    const A = [
        [S(4), S(3), S(2)],
        [S(3), S(2), S(1)],
        [S(2), S(1), xs.length]
      ],
      B = [T(2), T(1), T(0)];
    const det = M =>
      M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
      M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
      M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    const D = det(A);
    if (!D) return null;
    const col = j => det(A.map((r, i) => r.map((v, k) => (k === j ? B[i] : v)))) / D;
    return { a: col(0), b: col(1), c: col(2) };
  }
  const sx0 = f =>
    Math.sqrt((f.sb / f.m) ** 2 + ((f.b * f.sm) / (f.m * f.m)) ** 2 - ((2 * f.b) / f.m ** 3) * f.cov);
  const groupBy = (rows, f) =>
    rows.reduce((g, r) => {
      const k = f(r);
      (g[k] = g[k] || []).push(r);
      return g;
    }, {});
  const bisect = (f, lo, hi, n = 80) => {
    for (let i = 0; i < n; i++) {
      const m = (lo + hi) / 2;
      if (f(m) > 0) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };

  /* ---------- modelos de los instrumentos ---------- */
  // diodo 1N4148 con parámetros de su modelo SPICE
  const D = { IS: 2.52e-9, N: 1.752, RS: 0.568, EG: 1.11, XTI: 3 };
  function diodeI(V, T) {
    const Vt = kB * T,
      IS = D.IS * (T / 300) ** (D.XTI / D.N) * Math.exp(((T / 300 - 1) * D.EG) / (D.N * Vt));
    if (V <= 0) return -IS;
    return bisect(I => IS * (Math.exp((V - I * D.RS) / (D.N * Vt)) - 1) - I, 0, V / D.RS + 1e-9);
  }
  const LEDS = {
    rojo: [630, 0],
    naranja: [605, -0.01],
    amarillo: [590, 0.01],
    verde: [565, -0.005],
    azul: [470, 0.015]
  };
  function ledI(V, key) {
    const [lam, d] = LEDS[key],
      Vth = (CONST.hc / lam) * (1 + d),
      s = 0.03,
      Rs = 20;
    return (s / Rs) * Math.log(1 + Math.exp((V - Vth) / s));
  }

  /* ---------- definiciones de experimentos ---------- */
  const X = [
    {
      id: 'diodo',
      st: 'union',
      title: 'Curva I-V de un diodo de silicio y su dependencia con la temperatura',
      obj: 'Medir la curva corriente-voltaje de un diodo real (modelo SPICE del 1N4148), obtener su factor de idealidad y su corriente de saturación, y medir cómo cambia el voltaje de conducción con la temperatura.',
      pred: '¿Cómo esperas que crezca la corriente al aumentar el voltaje directo: lineal, cuadrática o exponencial? Si calientas el diodo, ¿necesitará más o menos voltaje para conducir 1 mA?',
      how: 'Fija una temperatura y mide al menos 8 puntos entre 0.3 y 0.8 V. Luego cambia la temperatura y repite. Activa la escala logarítmica para ver la parte exponencial como una recta.',
      ctl: [
        { k: 'V', l: 'Voltaje aplicado', mn: 0, mx: 1, st: 0.01, v: 0.6, u: 'V' },
        { k: 'T', l: 'Temperatura', mn: 250, mx: 400, st: 5, v: 300, u: 'K' }
      ],
      cols: [
        { k: 'T', l: 'T (K)' },
        { k: 'V', l: 'V (V)' },
        { k: 'I', l: 'I (mA)' }
      ],
      lab: [
        { k: 'V', l: 'V (V)' },
        { k: 'I', l: 'I (mA)' }
      ],
      read: p => ({ l: 'Corriente', v: diodeI(p.V, p.T) * 1e3, u: 'mA' }),
      meas: p => ({ T: p.T, V: p.V, I: noise(diodeI(p.V, p.T) * 1e3, 0.01) }),
      ser: r => (r.src === 'lab' ? 'laboratorio' : r.T + ' K'),
      x: 'V',
      y: 'I',
      xl: 'V (V)',
      yl: 'I (mA)',
      logy: true,
      fit(rows) {
        const g = groupBy(rows, this.ser),
          out = [],
          curves = [],
          v1 = [],
          resid = [];
        Object.entries(g).forEach(([s, rr]) => {
          const pts = rr.filter(r => r.I > 1e-4 && r.I < 1);
          const f = linfit(
            pts.map(r => r.V),
            pts.map(r => Math.log(r.I * 1e-3))
          );
          if (!f || pts.length < 3) return;
          const T = rr[0].T || 300,
            Vt = kB * T,
            n = 1 / (f.m * Vt),
            Is = Math.exp(f.b),
            V1 = (Math.log(1e-3) - f.b) / f.m;
          const sV1 = Math.sqrt(
            (f.sb / f.m) ** 2 +
              (((Math.log(1e-3) - f.b) * f.sm) / f.m ** 2) ** 2 +
              ((2 * (Math.log(1e-3) - f.b)) / f.m ** 3) * f.cov
          );
          out.push(
            `<b>${esc(s)}</b>: factor de idealidad n = ${pm(n, (n * f.sm) / f.m)}${ci(n, (n * f.sm) / f.m, f.n - 2)}, I<sub>s</sub> = ${pm(Is, Is * f.sb, 'A')}, voltaje para 1 mA = ${pm(V1, sV1, 'V')} (R² = ${f.r2.toFixed(4)}, ${f.n} puntos)` +
              outMsg(f, s, 'V')
          );
          // comparación de modelos con todos los puntos: ideal (recta de ln I) contra el que agrega R_s: V = nV_T ln(I/I_s) + R_s·I
          const all = rr.filter(r => r.I > 1e-4).map(r => [r.V, r.I * 1e-3]);
          if (all.some(([, I]) => I > 5e-3) && all.length >= 5) {
            const X = all.map(([, I]) => [Math.log(I), I, 1]),
              Yv = all.map(([V]) => V),
              A = [0, 1, 2].map(i => [0, 1, 2].map(j => X.reduce((a, x) => a + x[i] * x[j], 0))),
              B = [0, 1, 2].map(i => X.reduce((a, x, q) => a + x[i] * Yv[q], 0));
            const det = M =>
                M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
                M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
                M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]),
              Dt = det(A);
            if (Dt) {
              const sol = [0, 1, 2].map(
                  j => det(A.map((r, i) => r.map((v, q) => (q === j ? B[i] : v)))) / Dt
                ),
                rms = a => Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length) * 1e3;
              const eA = all.map(([V, I]) => V - (Math.log(I) - f.b) / f.m),
                eB = all.map(([V, I], q) => V - (sol[0] * X[q][0] + sol[1] * I + sol[2]));
              out.push(
                `<b>Comparación de modelos</b> (${esc(s)}, ${all.length} puntos de todo el intervalo): el modelo ideal, ajustado solo en la región exponencial, se desvía ${fmt(rms(eA), 2)} mV en promedio; el que agrega la resistencia en serie, V = nV<sub>T</sub> ln(I/I<sub>s</sub>) + R<sub>s</sub>I, se desvía ${fmt(rms(eB), 2)} mV, con n = ${fmt(sol[0] / Vt)} y R<sub>s</sub> = ${fmt(sol[1])} Ω. A corriente alta la caída en R<sub>s</sub> deja de ser despreciable: por eso el ajuste ideal se hace solo donde la curva es recta en escala logarítmica.`
              );
            }
          }
          curves.push({ s, f: V => Math.exp(f.m * V + f.b) * 1e3 });
          resid.push({ s, pts: f.xs.map((x, i) => [x, f.res[i]]), yl: 'residuo de ln I' });
          if (rr[0].T) v1.push([T, V1]);
          if (s === 'laboratorio') {
            const lab = rr.slice().sort((a, b) => a.I - b.I),
              hi = lab.find(r => r.I >= 10);
            if (hi)
              out.push(
                `<b>Contra la hoja de datos</b>: V<sub>F</sub> a 10 mA ≈ ${fmt(hi.V)} V; el 1N4148 garantiza V<sub>F</sub> ≤ 1 V → ${hi.V <= 1 ? 'cumple' : 'no cumple'}.`
              );
          }
        });
        if (v1.length >= 2) {
          const f = linfit(
            v1.map(a => a[0]),
            v1.map(a => a[1])
          );
          if (f)
            out.push(
              `<b>Coeficiente de temperatura</b> del voltaje a 1 mA: ${v1.length > 2 ? pm(f.m * 1e3, f.sm * 1e3, 'mV/K') : fmt(f.m * 1e3) + ' mV/K (mide una tercera temperatura para tener su incertidumbre)'}; el valor típico para un diodo de silicio es de unos −2 mV/K.`
            );
        }
        if (!out.length)
          out.push(
            'Mide al menos tres puntos con corriente entre 0.1 µA y 1 A en una misma temperatura para ajustar.'
          );
        return { html: out, curves, resid };
      },
      formal:
        'En la región exponencial, ln I = ln I<sub>s</sub> + qV/(nkT): la pendiente de ln I contra V da el factor de idealidad n. Un diodo ideal tiene n = 1; la recombinación en la zona de agotamiento lo lleva hacia 2. El 1N4148 real tiene n ≈ 1.75. A temperatura mayor, I<sub>s</sub> crece muy rápido (∝ T³e<sup>−E<sub>g</sub>/kT</sup>) y el diodo conduce con menos voltaje.',
      q: '¿Qué valor de n obtuviste y qué te dice sobre el mecanismo dominante de la corriente? ¿Por qué la curva se aparta de la recta en escala logarítmica a corrientes altas?'
    },

    {
      id: 'led',
      st: 'luz',
      title: 'Constante de Planck con LED de colores',
      obj: 'Medir el voltaje de encendido de LED de cinco colores y, a partir de la relación entre ese voltaje y la longitud de onda emitida, obtener la constante de Planck.',
      pred: 'Un LED azul y uno rojo: ¿cuál necesitará más voltaje para encender? ¿Por qué el color tendría algo que ver con el voltaje?',
      how: 'Para cada color mide al menos 5 puntos donde el LED ya conduce (corriente entre 2 y 40 mA). El voltaje de encendido se obtiene extrapolando la parte recta de la curva hasta corriente cero.',
      ctl: [
        {
          k: 'led',
          l: 'LED',
          ch: Object.keys(LEDS).map(k => [k, k[0].toUpperCase() + k.slice(1) + ' (' + LEDS[k][0] + ' nm)']),
          v: 'rojo'
        },
        { k: 'V', l: 'Voltaje aplicado', mn: 0, mx: 4, st: 0.01, v: 2, u: 'V' }
      ],
      cols: [
        { k: 'lam', l: 'λ (nm)' },
        { k: 'V', l: 'V (V)' },
        { k: 'I', l: 'I (mA)' }
      ],
      lab: [
        { k: 'lam', l: 'λ (nm)' },
        { k: 'V', l: 'V (V)' },
        { k: 'I', l: 'I (mA)' }
      ],
      read: p => ({ l: 'Corriente', v: ledI(p.V, p.led) * 1e3, u: 'mA' }),
      meas: p => ({ lam: LEDS[p.led][0], V: p.V, I: noise(ledI(p.V, p.led) * 1e3, 0.01) }),
      ser: r => (r.src === 'lab' ? 'lab ' : '') + r.lam + ' nm',
      x: 'V',
      y: 'I',
      xl: 'V (V)',
      yl: 'I (mA)',
      logy: false,
      fit(rows) {
        const g = groupBy(rows, this.ser),
          out = [],
          curves = [],
          th = [],
          resid = [];
        Object.entries(g).forEach(([s, rr]) => {
          const pts = rr.filter(r => r.I > 2 && r.I < 60);
          const f = linfit(
            pts.map(r => r.V),
            pts.map(r => r.I)
          );
          if (!f || pts.length < 3) return;
          const Vth = -f.b / f.m;
          th.push([1 / rr[0].lam, Vth, sx0(f)]);
          out.push(
            `<b>${esc(s)}</b>: voltaje de encendido ${pm(Vth, sx0(f), 'V')}; energía del fotón ${fmt(CONST.hc / rr[0].lam)} eV`
          );
          resid.push({ s, pts: f.xs.map((x, i) => [x, f.res[i]]), yl: 'residuo de I (mA)' });
          curves.push({ s, f: V => Math.max(0, f.m * V + f.b) });
        });
        if (th.length >= 2) {
          const f = linfit(
              th.map(a => a[0]),
              th.map(a => a[1])
            ),
            k = (1e-9 * CONST.q) / CONST.c,
            h = f.m * k,
            sh = f.sm * k;
          const z = th.length > 2 && sh > 0 ? Math.abs(h - CONST.h) / sh : NaN;
          out.push(
            `<b>Constante de Planck</b>: pendiente de V<sub>enc</sub> contra 1/λ = ${pm(f.m * 1e-9, f.sm * 1e-9, 'V·m')}, de donde h = e·pendiente/c = ${pm(h, sh, 'J·s')}${ci(h * 1e34, sh * 1e34, th.length - 2, '×10⁻³⁴ J·s')}. Valor exacto: 6.62607015×10⁻³⁴ J·s; diferencia ${fmt((Math.abs(h - CONST.h) / CONST.h) * 100, 2)} %` +
              (isFinite(z)
                ? `, es decir, ${fmt(z, 2)} desviaciones estándar: ${z < 2 ? 'compatible con el valor exacto.' : 'la diferencia es mayor que la incertidumbre estadística, así que hay un error sistemático del método (el voltaje de encendido no es exactamente hc/eλ).'}`
                : '. Con tres o más colores se obtiene también la incertidumbre.')
          );
        } else out.push('Mide al menos dos colores (tres puntos cada uno, arriba de 2 mA) para obtener h.');
        return { html: out, curves, resid };
      },
      formal:
        'Un electrón que cruza la unión y se recombina emite un fotón de energía cercana al gap, eV<sub>enc</sub> ≈ hc/λ. Así, V<sub>enc</sub> = (hc/e)(1/λ): la pendiente contra 1/λ da h. El método tiene errores de algunos por ciento porque el voltaje de encendido no coincide exactamente con el gap (resistencias, ancho espectral, materiales distintos).',
      q: '¿Qué tan lejos quedó tu h del valor aceptado? ¿Qué LED se aparta más de la recta y qué podría explicarlo?'
    },

    {
      id: 'solar',
      st: 'luz',
      title: 'Curva I-V y potencia máxima de una celda solar',
      obj: 'Medir la curva corriente-voltaje de una celda de silicio de 100 cm² variando la carga, encontrar el punto de máxima potencia y calcular el factor de llenado y la eficiencia a dos irradiancias.',
      pred: '¿Con qué carga crees que la celda entrega más potencia: con resistencia casi cero (cortocircuito), muy grande (circuito abierto) o intermedia?',
      how: 'Fija la irradiancia y mide unos 10 puntos variando la resistencia de carga desde 0.02 Ω hasta 2 Ω, más fino cerca del codo de la curva. Repite con otra irradiancia.',
      ctl: [
        { k: 'R', l: 'Resistencia de carga', mn: 0.02, mx: 2, st: 0.01, v: 0.15, u: 'Ω' },
        { k: 'G', l: 'Irradiancia', mn: 200, mx: 1000, st: 100, v: 1000, u: 'W/m²' }
      ],
      cols: [
        { k: 'G', l: 'G (W/m²)' },
        { k: 'R', l: 'R (Ω)' },
        { k: 'V', l: 'V (V)' },
        { k: 'I', l: 'I (A)' },
        { k: 'P', l: 'P (W)' }
      ],
      lab: [
        { k: 'V', l: 'V (V)' },
        { k: 'I', l: 'I (A)' }
      ],
      op(p) {
        const s = L.phys.solar(p.G),
          V = bisect(v => s.Icell(v) - v / p.R, 0, s.Voc);
        return { V, I: V / p.R };
      },
      read(p) {
        const o = this.op(p);
        return { l: 'Potencia', v: o.V * o.I, u: 'W' };
      },
      meas(p) {
        const o = this.op(p),
          V = noise(o.V, 0.005),
          I = noise(o.I, 0.005);
        return { G: p.G, R: p.R, V, I, P: V * I };
      },
      ser: r => (r.src === 'lab' ? 'laboratorio' : r.G + ' W/m²'),
      x: 'V',
      y: 'I',
      xl: 'V (V)',
      yl: 'I (A)',
      logy: false,
      fit(rows) {
        const g = groupBy(rows, this.ser),
          out = [],
          curves = [];
        Object.entries(g).forEach(([s, rr]) => {
          if (rr.length < 4) return;
          rr.forEach(r => (r.P = r.P || r.V * r.I));
          const best = rr.reduce((a, b) => (b.P > a.P ? b : a)),
            Voc = Math.max(...rr.map(r => r.V)),
            Isc = Math.max(...rr.map(r => r.I)),
            G = rr[0].G;
          const th = G ? L.phys.solar(G) : null;
          // refinamiento: parábola P(V) por los puntos cercanos al máximo
          const near = rr.filter(r => r.P >= 0.8 * best.P);
          let Pm = best.P,
            Vm = best.V,
            how = 'el mejor punto medido';
          if (near.length >= 3) {
            const q = quadfit(
              near.map(r => r.V),
              near.map(r => r.P)
            );
            if (q && q.a < 0) {
              Vm = -q.b / (2 * q.a);
              Pm = q.c - (q.b * q.b) / (4 * q.a);
              how = 'una parábola por ' + near.length + ' puntos cercanos al máximo';
            }
          }
          out.push(
            `<b>${esc(s)}</b>: P<sub>max</sub> = ${fmt(Pm)} W en V = ${fmt(Vm)} V (de ${how}); FF ≈ ${fmt(Pm / (Voc * Isc))} (con los extremos medidos)` +
              (G
                ? `; eficiencia ${fmt((Pm / (G * 0.01)) * 100)} % (la incertidumbre de η la domina la de la irradiancia: un luxómetro da ±5 a 10 %). Teoría: P<sub>max</sub> = ${fmt(th.mpp.P)} W, V<sub>oc</sub> = ${fmt(th.Voc)} V, I<sub>sc</sub> = ${fmt(th.IL)} A`
                : '')
          );
          if (G) curves.push({ s, f: V => Math.max(0, th.Icell(V)) });
        });
        if (!out.length) out.push('Mide al menos cuatro cargas distintas en una misma irradiancia.');
        return { html: out, curves };
      },
      formal:
        'I = I<sub>L</sub> − I<sub>0</sub>(e<sup>qV/kT</sup> − 1). La potencia P = IV es cero en cortocircuito y en circuito abierto, y máxima en el codo de la curva. FF = P<sub>max</sub>/(V<sub>oc</sub>I<sub>sc</sub>) y η = P<sub>max</sub>/(G·A). Al bajar la irradiancia, I<sub>sc</sub> baja en proporción y V<sub>oc</sub> solo un poco (logarítmicamente).',
      q: '¿Por qué V<sub>oc</sub> casi no cambia al bajar la irradiancia, mientras que I<sub>sc</sub> sí? ¿Qué resistencia de carga conviene para cada irradiancia?'
    },

    {
      id: 'bjt',
      st: 'bjt',
      title: 'Curvas características de salida del BJT',
      obj: 'Medir la familia de curvas I<sub>C</sub> contra V<sub>CE</sub> de un transistor NPN para varias corrientes de base, identificar las regiones de operación y obtener la ganancia β y el voltaje de Early.',
      pred: 'Si duplicas la corriente de base, ¿qué esperas que pase con la corriente de colector en la región activa? ¿Debería depender mucho de V<sub>CE</sub>?',
      how: 'Para cada corriente de base (10, 20, 30 y 40 µA) mide unos 8 puntos de V<sub>CE</sub> entre 0 y 12 V, más fino entre 0 y 1 V.',
      ctl: [
        { k: 'IB', l: 'Corriente de base I_B', mn: 0, mx: 60, st: 5, v: 20, u: 'µA' },
        { k: 'VCE', l: 'Voltaje V_CE', mn: 0, mx: 12, st: 0.1, v: 5, u: 'V' }
      ],
      cols: [
        { k: 'IB', l: 'I_B (µA)' },
        { k: 'VCE', l: 'V_CE (V)' },
        { k: 'IC', l: 'I_C (mA)' }
      ],
      lab: [
        { k: 'IB', l: 'I_B (µA)' },
        { k: 'VCE', l: 'V_CE (V)' },
        { k: 'IC', l: 'I_C (mA)' }
      ],
      ic: p => {
        const B = L.phys.bjt;
        return B.Ic(p.IB * 1e-6, p.VCE, B.beta(0.5, 1e19)) * 1e3;
      },
      read(p) {
        return { l: 'Corriente de colector', v: this.ic(p), u: 'mA' };
      },
      meas(p) {
        return { IB: p.IB, VCE: p.VCE, IC: noise(this.ic(p), 0.008) };
      },
      ser: r => (r.src === 'lab' ? 'lab ' : '') + r.IB + ' µA',
      x: 'VCE',
      y: 'IC',
      xl: 'V_CE (V)',
      yl: 'I_C (mA)',
      logy: false,
      fit(rows) {
        const g = groupBy(rows, this.ser),
          out = [],
          curves = [],
          act = [],
          resid = [];
        Object.entries(g).forEach(([s, rr]) => {
          const pts = rr.filter(r => r.VCE >= 1);
          const f = linfit(
            pts.map(r => r.VCE),
            pts.map(r => r.IC)
          );
          if (!f || pts.length < 3) return;
          act.push([rr[0].IB, f.m * 5 + f.b]);
          out.push(
            `<b>${esc(s)}</b>: en región activa I<sub>C</sub>(5 V) = ${fmt(f.m * 5 + f.b)} mA; la recta corta el eje en V<sub>CE</sub> = ${fmt(-f.b / f.m)} V, así que V<sub>A</sub> = ${pm(f.b / f.m, sx0(f), 'V')}${ci(f.b / f.m, sx0(f), f.n - 2, 'V')}` +
              outMsg(f, s, 'V<sub>CE</sub>')
          );
          resid.push({ s, pts: f.xs.map((x, i) => [x, f.res[i]]), yl: 'residuo de I_C (mA)' });
          curves.push({ s, f: V => (V >= 0.5 ? f.m * V + f.b : NaN) });
        });
        if (act.length >= 2) {
          const f = linfit(
            act.map(a => a[0] * 1e-3),
            act.map(a => a[1])
          );
          out.push(
            `<b>Ganancia</b>: β = ΔI<sub>C</sub>/ΔI<sub>B</sub> a 5 V = ${act.length > 2 ? pm(f.m, f.sm) : fmt(f.m)} (el modelo del laboratorio tiene β = ${fmt(L.phys.bjt.beta(0.5, 1e19))} y V<sub>A</sub> = ${L.phys.bjt.VA} V). Un 2N2222 real garantiza h<sub>FE</sub> ≥ 75 a 10 mA y de 100 a 300 a 150 mA: la ganancia de un transistor real depende de la corriente.`
          );
        } else if (!out.length)
          out.push('Mide al menos tres puntos con V<sub>CE</sub> ≥ 1 V en dos corrientes de base distintas.');
        return {
          html: out,
          curves,
          resid,
          bands: [
            { x0: 0, x1: 0.3, l: 'saturación', c: 'vb' },
            { x0: 0.3, x1: 1e9, l: 'activa', c: 'cb' }
          ]
        };
      },
      formal:
        'En la región activa I<sub>C</sub> = βI<sub>B</sub>(1 + V<sub>CE</sub>/V<sub>A</sub>): las curvas son casi horizontales, con una pequeña pendiente cuya extrapolación corta el eje en −V<sub>A</sub> (efecto Early, por el angostamiento de la base). Debajo de unos 0.2 V el transistor se satura y I<sub>C</sub> cae.',
      q: '¿En qué rango de V<sub>CE</sub> está la saturación? ¿Tu β es la misma para todas las corrientes de base? En un transistor real, ¿esperarías que lo fuera?'
    },

    {
      id: 'mosfet',
      st: 'fet',
      title: 'Curva de transferencia y voltaje umbral del MOSFET',
      obj: 'Medir la curva I<sub>D</sub> contra V<sub>GS</sub> de un MOSFET de enriquecimiento en saturación y obtener su voltaje umbral V<sub>T</sub> y su parámetro K con el método de la raíz cuadrada.',
      pred: '¿A partir de qué V<sub>GS</sub> esperas que empiece a circular corriente? Una vez encendido, ¿la corriente crece de forma lineal con V<sub>GS</sub>?',
      how: 'Fija V<sub>DS</sub> = 8 V (saturación) y mide I<sub>D</sub> para V<sub>GS</sub> de 0 a 5 V cada 0.25 V. Opcional: repite con V<sub>DS</sub> = 1 V para ver la región óhmica.',
      ctl: [
        { k: 'VGS', l: 'Voltaje V_GS', mn: 0, mx: 5, st: 0.05, v: 2.5, u: 'V' },
        { k: 'VDS', l: 'Voltaje V_DS', mn: 0, mx: 10, st: 0.5, v: 8, u: 'V' }
      ],
      cols: [
        { k: 'VDS', l: 'V_DS (V)' },
        { k: 'VGS', l: 'V_GS (V)' },
        { k: 'ID', l: 'I_D (mA)' }
      ],
      lab: [
        { k: 'VGS', l: 'V_GS (V)' },
        { k: 'ID', l: 'I_D (mA)' }
      ],
      read: p => ({ l: 'Corriente de drenaje', v: L.phys.fet.Id(p.VGS, p.VDS, 'mosE'), u: 'mA' }),
      meas: p => ({
        VDS: p.VDS,
        VGS: p.VGS,
        ID: Math.max(0, noise(L.phys.fet.Id(p.VGS, p.VDS, 'mosE'), 0.01) + 0.0005 * L.gauss())
      }),
      ser: r => (r.src === 'lab' ? 'laboratorio' : 'V_DS = ' + r.VDS + ' V'),
      x: 'VGS',
      y: 'ID',
      xl: 'V_GS (V)',
      yl: 'I_D (mA)',
      logy: false,
      fit(rows) {
        const g = groupBy(rows, this.ser),
          out = [],
          curves = [],
          resid = [];
        Object.entries(g).forEach(([s, rr]) => {
          const pts = rr.filter(r => r.ID > 0.05 && (r.VDS === undefined || r.VDS >= r.VGS - 1.4));
          const f = linfit(
            pts.map(r => r.VGS),
            pts.map(r => Math.sqrt(r.ID))
          );
          if (!f || pts.length < 3) return;
          const VT = -f.b / f.m,
            K = f.m * f.m;
          out.push(
            `<b>${esc(s)}</b>: √I<sub>D</sub> contra V<sub>GS</sub> es una recta (R² = ${f.r2.toFixed(4)}); V<sub>T</sub> = ${pm(VT, sx0(f), 'V')}${ci(VT, sx0(f), f.n - 2, 'V')}, K = ${pm(K, 2 * f.m * f.sm, 'mA/V²')}` +
              outMsg(f, s, 'V<sub>GS</sub>')
          );
          // transconductancia: derivada numérica de los datos contra la del modelo, 2K(V_GS − V_T)
          const so = rr.filter(r => r.ID > 0.05).sort((a, b) => a.VGS - b.VGS);
          if (so.length >= 3) {
            const i = so.length - 2,
              gm = (so[i + 1].ID - so[i - 1].ID) / (so[i + 1].VGS - so[i - 1].VGS);
            out.push(
              `Transconductancia en V<sub>GS</sub> = ${fmt(so[i].VGS)} V: g<sub>m</sub> = ΔI<sub>D</sub>/ΔV<sub>GS</sub> ≈ ${fmt(gm)} mS de los datos; 2K(V<sub>GS</sub> − V<sub>T</sub>) = ${fmt(2 * K * (so[i].VGS - VT))} mS del ajuste.`
            );
          }
          if (s === 'laboratorio')
            out.push(
              `<b>Contra la hoja de datos</b>: el 2N7000 garantiza V<sub>GS(th)</sub> entre 0.8 y 3.0 V (medido con V<sub>DS</sub> = V<sub>GS</sub> e I<sub>D</sub> = 1 mA) → ${VT >= 0.8 && VT <= 3 ? 'cumple' : 'no cumple'}. Ojo: el método de la raíz y el de 1 mA no dan exactamente el mismo umbral.`
            );
          curves.push({ s, f: v => (v > VT ? K * (v - VT) ** 2 : 0) });
          resid.push({ s, pts: f.xs.map((x, i) => [x, f.res[i]]), yl: 'residuo de √I_D' });
        });
        out.push(
          `Valores del modelo: V<sub>T</sub> = 1.5 V, K = 1 mA/V² (multiplicado por 1 + λV<sub>DS</sub> = ${fmt(1 + L.phys.fet.lam * 8)} a 8 V).`
        );
        return { html: out, curves, resid };
      },
      formal:
        'En saturación I<sub>D</sub> = K(V<sub>GS</sub> − V<sub>T</sub>)², así que √I<sub>D</sub> = √K(V<sub>GS</sub> − V<sub>T</sub>): una recta cuya intersección con el eje da V<sub>T</sub> y cuya pendiente al cuadrado da K. Es el método estándar para extraer el umbral de un MOSFET.',
      q: '¿Qué pasa con el método si V<sub>DS</sub> es pequeño? ¿Qué parte de la curva real se aparta de la ley cuadrática cerca del umbral?'
    }
  ];

  /* ---------- estado guardado ---------- */
  const key = id => 'lab-exp-' + id;
  const load = id => {
    try {
      return (
        JSON.parse(localStorage.getItem(key(id)) || 'null') || { rows: [], pred: '', concl: '', ans: '' }
      );
    } catch (e) {
      return { rows: [], pred: '', concl: '', ans: '' };
    }
  };
  const save = (id, st) => {
    try {
      localStorage.setItem(key(id), JSON.stringify(st));
    } catch (e) {}
  };

  /* ---------- gráfica con cursor, series y escala log ---------- */
  function plot(ui) {
    const E = ui.E,
      st = ui.st,
      cv = ui.cv,
      w = cv.clientWidth;
    if (!w) return;
    const fit = E.fit(st.rows);
    ui.fitRes = fit;
    const showR = ui.resOn && fit.resid && fit.resid.some(r => r.pts.length > 2),
      H = 320 + (showR ? 110 : 0),
      h = 320,
      { c } = L.fit(cv, H);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, H);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const rows = st.rows.filter(r => isFinite(r[E.x]) && isFinite(r[E.y])),
      logy = ui.logy;
    const x0 = 62,
      x1 = w - 14,
      y0 = h - 40,
      y1 = 16;
    const xs = rows.map(r => r[E.x]),
      ys = rows.map(r => r[E.y]).filter(v => !logy || v > 0);
    let xmin = Math.min(0, ...xs),
      xmax = Math.max(...xs, E.ctl.find(k => k.k === E.x)?.mx || 1);
    let ymin = logy ? Math.log10(Math.max(1e-9, Math.min(...ys, 1))) : Math.min(0, ...ys),
      ymax = logy ? Math.log10(Math.max(...ys, 1e-3)) : Math.max(...ys, 1e-3);
    if (logy) {
      ymin = Math.floor(ymin);
      ymax = Math.ceil(ymax + 0.1);
    } else ymax *= 1.1;
    if (!rows.length) {
      xmax = E.ctl.find(k => k.k === E.x)?.mx || 1;
      ymax = logy ? 2 : 1;
    }
    const X = x => x0 + ((x - xmin) / (xmax - xmin || 1)) * (x1 - x0),
      Y = y => {
        const v = logy ? Math.log10(Math.max(y, 1e-12)) : y;
        return y0 - ((v - ymin) / (ymax - ymin || 1)) * (y0 - y1);
      };
    ui.map = { X, Y, x0, x1, y0, y1, xmin, xmax, ymin, ymax, logy };
    // en escala logarítmica las marcas van en décadas enteras, para que la etiqueta coincida con su posición
    const pasoY = logy ? Math.max(1, Math.ceil((ymax - ymin) / 8)) : (ymax - ymin) / 5;
    for (let k = 0; k * pasoY <= ymax - ymin + 1e-9 * pasoY; k++) {
      const v = ymin + k * pasoY,
        y = y0 - ((y0 - y1) * (v - ymin)) / (ymax - ymin || 1);
      L.line(c, x0, y, x1, y, pal.line, 1);
      L.text(c, logy ? '10' + L.supn(Math.round(v)) : fmt(v, 2), x0 - 6, y, pal.mut, 11, 'right');
    }
    for (let k = 0; k <= 5; k++) {
      const v = xmin + ((xmax - xmin) * k) / 5,
        x = x0 + ((x1 - x0) * k) / 5;
      L.text(c, fmt(v, 2), x, y0 + 13, pal.mut, 11, 'center');
    }
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y1, x0, y0, pal.mut, 1);
    L.text(c, E.xl, x1, y0 + 30, pal.mut, 12, 'right');
    L.text(c, E.yl, x0 + 6, y1 + 2, pal.mut, 12, 'left');
    const series = [...new Set(rows.map(E.ser))];
    ui.series = series;
    const oscuro = (pal.bg.match(/[\d.]+/g) || [255]).slice(0, 3).every(v => +v < 128),
      cols = oscuro ? COLS_OSC : COLS;
    const col = s =>
      s.includes('lab') ? pal.vb : cols[series.filter(z => !z.includes('lab')).indexOf(s) % cols.length];
    c.save();
    c.beginPath();
    c.rect(x0, y1, x1 - x0, y0 - y1);
    c.clip();
    (fit.bands || []).forEach((bd, i) => {
      const a = X(Math.max(bd.x0, xmin)),
        b = X(Math.min(bd.x1, xmax));
      if (b <= a) return;
      c.fillStyle = rgba(pal[bd.c], 0.07);
      c.fillRect(a, y1, b - a, y0 - y1);
      L.text(
        c,
        bd.l,
        b - a > 140 ? (a + b) / 2 : a + 4,
        y1 + 12 + 14 * i,
        rgba(pal[bd.c], 0.9),
        11,
        b - a > 140 ? 'center' : 'left',
        700
      );
    });
    fit.curves.forEach(cu => {
      if (ui.hide.has(cu.s)) return;
      c.beginPath();
      let on = false;
      for (let k = 0; k <= 300; k++) {
        const x = xmin + ((xmax - xmin) * k) / 300,
          y = cu.f(x);
        if (!isFinite(y) || (logy && y <= 0)) {
          on = false;
          continue;
        }
        on ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y));
        on = true;
      }
      c.strokeStyle = rgba(col(cu.s), 0.6);
      c.lineWidth = 1.6;
      c.setLineDash([5, 4]);
      c.stroke();
      c.setLineDash([]);
    });
    rows.forEach(r => {
      const s = E.ser(r);
      if (ui.hide.has(s) || (logy && r[E.y] <= 0)) return;
      if (r.src === 'lab') {
        const x = X(r[E.x]),
          y = Y(r[E.y]);
        L.line(c, x - 5, y - 5, x + 5, y + 5, col(s), 2.5);
        L.line(c, x - 5, y + 5, x + 5, y - 5, col(s), 2.5);
      } else L.dot(c, X(r[E.x]), Y(r[E.y]), 4.5, col(s), pal.panel, 1.5);
    });
    c.restore();
    if (ui.cur) {
      const { px, py } = ui.cur;
      if (px > x0 && px < x1 && py > y1 && py < y0) {
        L.line(c, px, y1, px, y0, rgba(pal.ink, 0.35), 1, [3, 3]);
        L.line(c, x0, py, x1, py, rgba(pal.ink, 0.35), 1, [3, 3]);
        const xv = xmin + ((px - x0) / (x1 - x0)) * (xmax - xmin),
          yr = ymin + ((y0 - py) / (y0 - y1)) * (ymax - ymin),
          yv = logy ? 10 ** yr : yr;
        L.text(
          c,
          `(${fmt(xv)}, ${fmt(yv)})`,
          Math.min(px + 8, x1 - 90),
          Math.max(py - 12, y1 + 10),
          pal.ink,
          12,
          'left',
          600
        );
      }
    }
    if (showR) {
      // residuales: lo que el ajuste no explica; deben verse como ruido sin forma
      const r0 = h + 14,
        r1 = H - 22,
        all = fit.resid.flatMap(r => r.pts.map(p => Math.abs(p[1]))),
        M = Math.max(...all, 1e-12) * 1.2,
        RY = v => (r0 + r1) / 2 - ((v / M) * (r1 - r0)) / 2;
      c.fillStyle = rgba(pal.mut, 0.06);
      c.fillRect(x0, r0, x1 - x0, r1 - r0);
      L.line(c, x0, RY(0), x1, RY(0), pal.mut, 1, [4, 4]);
      L.text(c, fit.resid[0].yl, x0 + 6, r0 + 9, pal.mut, 11, 'left');
      L.text(c, '+' + fmt(M / 1.2, 2), x0 - 6, RY(M / 1.2), pal.mut, 10, 'right');
      L.text(c, '−' + fmt(M / 1.2, 2), x0 - 6, RY(-M / 1.2), pal.mut, 10, 'right');
      fit.resid.forEach(rs => {
        if (ui.hide.has(rs.s)) return;
        rs.pts.forEach(([x, r]) => {
          if (x >= xmin && x <= xmax) L.dot(c, X(x), RY(r), 3.2, col(rs.s));
        });
      });
    }
    ui.leg.innerHTML =
      series
        .map(
          s =>
            `<button type="button" data-s="${esc(s)}" aria-pressed="${!ui.hide.has(s)}"><i style="background:${col(s)}"></i>${sub(s)}</button>`
        )
        .join('') || '<span class="note">Sin mediciones todavía.</span>';
    ui.fitbox.innerHTML = fit.html.map(t => `<p>${t}</p>`).join('');
  }

  /* ---------- interfaz de un experimento ---------- */
  function mount(host, E) {
    const st = load(E.id),
      id = 'x-' + E.id,
      p = {};
    E.ctl.forEach(k => (p[k.k] = k.v));
    const ctlHtml = E.ctl
      .map(k =>
        k.ch
          ? `<div class="ctl"><label><span>${sub(k.l)}</span></label><div class="chips" id="${id}-${k.k}"></div></div>`
          : `<div class="ctl"><label for="${id}-${k.k}"><span>${sub(k.l)}</span> <output id="${id}-${k.k}o"></output></label><input type="range" id="${id}-${k.k}" min="${k.mn}" max="${k.mx}" step="${k.st}" value="${k.v}"></div>`
      )
      .join('');
    host.innerHTML = `<div class="xp">
<div class="xhead"><small>Experimento guiado</small><h3>${E.title}</h3><p>${E.obj}</p></div>
<ol class="xsteps">
<li><b>Predicción</b><p>${E.pred}</p><textarea id="${id}-pred" rows="3" placeholder="Escribe tu predicción antes de medir"></textarea></li>
<li><b>Experimentación</b><p>${E.how}</p>
<div class="xsim"><b>Ojo:</b> <span>al pulsar «Medir» obtienes datos <b>simulados</b>: salen del modelo con un ruido aleatorio de 0.5 a 1 % agregado a propósito, para que se parezcan a una medición. No son mediciones de un dispositivo real. Las que tú hagas en el laboratorio agrégalas abajo: se marcan como «laboratorio» y se ajustan por separado.</span></div>
<div class="xinst"><div class="xctl">${ctlHtml}</div><div class="xread"><span id="${id}-rl"></span><b id="${id}-rv"></b><button type="button" class="btn main" data-a="meas">Medir y registrar</button></div></div>
<details class="xlab"><summary>Agregar una medición hecha en el laboratorio real</summary><div class="row">${E.lab.map(k => `<label class="xin"><span>${sub(k.l)}</span><input id="${id}-lab-${k.k}" inputmode="decimal"></label>`).join('')}<button type="button" class="btn" data-a="labadd">Agregar</button></div><p class="note">Los puntos de laboratorio se dibujan con una cruz roja y se ajustan por separado, para comparar el modelo con tu dispositivo real.</p></details>
<div class="xtbl"><table><thead><tr><th>#</th>${E.cols.map(k => `<th>${sub(k.l)}</th>`).join('')}<th>origen</th><th></th></tr></thead><tbody></tbody></table></div></li>
<li><b>Análisis</b><div class="xbar"><label class="check"><input type="checkbox" id="${id}-log"> Escala logarítmica en el eje vertical</label><label class="check"><input type="checkbox" id="${id}-res" checked> Ver residuales del ajuste</label><div class="xleg"></div></div><canvas class="xplot" aria-label="Gráfica de las mediciones"></canvas><div class="xfit"></div></li>
<li><b>Formalización</b><p>${E.formal}</p></li>
<li><b>Conclusión</b><p>${E.q}</p><textarea id="${id}-concl" rows="4" placeholder="Explica con la física del curso lo que obtuviste"></textarea></li>
</ol>
<div class="row xtools"><button type="button" class="btn" data-a="csv">Copiar datos (CSV)</button><button type="button" class="btn" data-a="dcsv">Descargar CSV</button><button type="button" class="btn" data-a="rep">Copiar reporte</button><button type="button" class="btn" data-a="drep">Descargar reporte</button><button type="button" class="btn main" data-a="hrep">Reporte para imprimir o PDF</button><button type="button" class="btn" data-a="clr">Borrar mediciones</button><span class="note xmsg" aria-live="polite"></span></div>
<p class="note xnb">¿Quieres hacer el análisis tú mismo? Descarga el CSV y el cuaderno de Python <a href="notebooks/${E.id}.ipynb" download>${E.id}.ipynb</a>; ábrelo en Google Colab o Jupyter. Hace los mismos ajustes que esta página y te deja modificarlos.</p>
</div>`;
    const $ = s => host.querySelector(s),
      ui = {
        E,
        st,
        cv: $('.xplot'),
        leg: $('.xleg'),
        fitbox: $('.xfit'),
        hide: new Set(),
        logy: !!E.logy,
        resOn: true
      };
    $('#' + id + '-log').checked = ui.logy;
    E.ctl.forEach(k => {
      if (k.ch)
        L.chips('#' + id + '-' + k.k, k.ch, k.v, v => {
          p[k.k] = v;
          live();
        });
      else
        L.range(
          '#' + id + '-' + k.k,
          v => fmt(v) + ' ' + k.u,
          v => {
            p[k.k] = v;
            live();
          }
        );
    });
    const live = () => {
      const r = E.read(p);
      $('#' + id + '-rl').textContent = r.l;
      $('#' + id + '-rv').textContent = fmt(r.v) + ' ' + r.u;
    };
    const table = () => {
      $('tbody').innerHTML = st.rows
        .map(
          (r, i) =>
            `<tr><td>${i + 1}</td>${E.cols.map(k => `<td>${r[k.k] === undefined ? '' : fmt(r[k.k], 4)}</td>`).join('')}<td>${r.src === 'lab' ? 'laboratorio' : 'simulación'}</td><td><button type="button" class="lnk" data-del="${i}" aria-label="Borrar fila ${i + 1}">borrar</button></td></tr>`
        )
        .join('');
      plot(ui);
      save(E.id, st);
    };
    const msg = t => {
      const m = $('.xmsg');
      m.textContent = t;
      clearTimeout(m._t);
      m._t = setTimeout(() => (m.textContent = ''), 3000);
    };
    const csv = () =>
      [
        E.cols
          .map(k => k.l)
          .concat('origen')
          .join(','),
        ...st.rows.map(r =>
          E.cols
            .map(k => r[k.k] ?? '')
            .concat(r.src === 'lab' ? 'laboratorio' : 'simulacion')
            .join(',')
        )
      ].join('\n');
    const report = () => {
      const tmp = document.createElement('div');
      tmp.innerHTML = (ui.fitRes?.html || []).join('\n');
      const d = new Date();
      return `REPORTE DE PRÁCTICA: ${E.title}\nTecpatl · laboratorio virtual de semiconductores · ${d.toLocaleDateString('es-MX')} ${d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}\n\nOBJETIVO\n${E.obj.replace(/<[^>]+>/g, '')}\n\nPREDICCIÓN\n${st.pred || '(sin escribir)'}\n\nMEDICIONES (${st.rows.length}). Origen «simulacion»: datos del modelo con ruido aleatorio agregado; origen «laboratorio»: mediciones reales.\n${csv()}\n\nANÁLISIS\n${tmp.innerText || tmp.textContent}\n\nCONCLUSIÓN\n${st.concl || '(sin escribir)'}\n`;
    };
    // reporte completo en HTML: se abre en cualquier navegador y se imprime o guarda como PDF
    const htmlReport = () => {
      const d = new Date(),
        e = t =>
          String(t || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;'),
        img = (() => {
          try {
            return ui.cv.toDataURL('image/png');
          } catch (x) {
            return '';
          }
        })();
      const rows = st.rows
        .map(
          (r, i) =>
            `<tr><td>${i + 1}</td>${E.cols.map(k => `<td>${r[k.k] === undefined ? '' : fmt(r[k.k], 4)}</td>`).join('')}<td>${r.src === 'lab' ? 'laboratorio' : 'simulación'}</td></tr>`
        )
        .join('');
      return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Reporte: ${e(E.title)}</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 20px;color:#111}h1{font-size:24px;margin:0}h2{font-size:17px;border-bottom:2px solid #0b4f8a;padding-bottom:3px;margin-top:26px;color:#0b4f8a}table{border-collapse:collapse;font-size:13px;width:100%}td,th{border:1px solid #ccc;padding:3px 6px;text-align:right}th{background:#eef2f6}img{max-width:100%;border:1px solid #ddd;border-radius:6px}.meta{color:#555}.box{background:#f4f6f9;border-radius:8px;padding:10px 14px;white-space:pre-wrap}.ci{color:#0b4f8a}.warn{display:block;color:#a8327f}p{margin:6px 0}@media print{body{margin:0}}</style></head><body>
<h1>${e(E.title)}</h1><p class="meta">Tecpatl · laboratorio virtual de semiconductores · ${d.toLocaleDateString('es-MX')} · Nombre: ______________________ · Grupo: ______</p>
<h2>Objetivo</h2><p>${E.obj}</p><h2>Predicción</h2><div class="box">${e(st.pred) || '(sin escribir)'}</div>
<h2>Procedimiento</h2><p>${E.how}</p><p class="meta">Datos «simulación»: modelo con ruido aleatorio agregado. Datos «laboratorio»: mediciones reales.</p>
<h2>Datos (${st.rows.length} mediciones)</h2><table><tr><th>#</th>${E.cols.map(k => `<th>${k.l}</th>`).join('')}<th>origen</th></tr>${rows}</table>
<h2>Gráfica y ajuste</h2>${img ? `<img src="${img}" alt="Gráfica de las mediciones">` : ''}${(ui.fitRes?.html || []).map(h => `<p>${h}</p>`).join('')}
<h2>Formalización</h2><p>${E.formal}</p><h2>Conclusión</h2><p>${E.q}</p><div class="box">${e(st.concl) || '(sin escribir)'}</div>
<p class="meta" style="margin-top:30px">Incertidumbres: errores estándar de los ajustes por mínimos cuadrados; intervalos de confianza del 95 % con t de Student. Para guardar en PDF: Archivo → Imprimir → Guardar como PDF.</p></body></html>`;
    };
    const copy = (t, ok) => {
      try {
        navigator.clipboard.writeText(t).then(
          () => msg(ok),
          () => msg('No se pudo copiar; usa el botón de descarga.')
        );
      } catch (e) {
        msg('No se pudo copiar.');
      }
    };
    const dl = (t, name, type) => {
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([t], { type }));
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        msg('Descarga iniciada (si tu navegador la bloquea, usa Copiar).');
      } catch (e) {
        msg('No se pudo descargar; usa Copiar.');
      }
    };
    host.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.del !== undefined) {
        st.rows.splice(+b.dataset.del, 1);
        table();
        return;
      }
      if (b.dataset.s) {
        const s = b.dataset.s;
        ui.hide.has(s) ? ui.hide.delete(s) : ui.hide.add(s);
        plot(ui);
        return;
      }
      const a = b.dataset.a;
      if (a === 'meas') {
        st.rows.push(E.meas(p));
        table();
        msg('Medición ' + st.rows.length + ' registrada.');
      }
      if (a === 'labadd') {
        const r = { src: 'lab' };
        let ok = true;
        E.lab.forEach(k => {
          const v = parseFloat(String($('#' + id + '-lab-' + k.k).value).replace(',', '.'));
          if (!isFinite(v)) ok = false;
          r[k.k] = v;
        });
        if (!ok) {
          msg('Completa todos los campos con números.');
          return;
        }
        if (E.id === 'solar') r.P = r.V * r.I;
        st.rows.push(r);
        table();
        E.lab.forEach(k => ($('#' + id + '-lab-' + k.k).value = ''));
        msg('Medición de laboratorio agregada.');
      }
      if (a === 'csv') copy(csv(), 'Datos copiados en formato CSV.');
      if (a === 'dcsv') dl(csv(), E.id + '.csv', 'text/csv');
      if (a === 'rep') copy(report(), 'Reporte copiado: pégalo en tu documento.');
      if (a === 'drep') dl(report(), 'reporte-' + E.id + '.txt', 'text/plain');
      if (a === 'hrep') dl(htmlReport(), 'reporte-' + E.id + '.html', 'text/html');
      if (a === 'clr') {
        if (b.dataset.sure) {
          st.rows = [];
          table();
          b.textContent = 'Borrar mediciones';
          delete b.dataset.sure;
        } else {
          b.dataset.sure = 1;
          b.textContent = '¿Seguro? Toca otra vez';
          setTimeout(() => {
            b.textContent = 'Borrar mediciones';
            delete b.dataset.sure;
          }, 3000);
        }
      }
    });
    ['pred', 'concl'].forEach(f => {
      const t = $('#' + id + '-' + f);
      t.value = st[f] || '';
      t.addEventListener('input', () => {
        st[f] = t.value;
        save(E.id, st);
      });
    });
    $('#' + id + '-log').addEventListener('change', e => {
      ui.logy = e.target.checked;
      plot(ui);
    });
    $('#' + id + '-res').addEventListener('change', e => {
      ui.resOn = e.target.checked;
      plot(ui);
    });
    ui.cv.addEventListener('pointermove', e => {
      const r = ui.cv.getBoundingClientRect();
      ui.cur = { px: e.clientX - r.left, py: e.clientY - r.top };
      plot(ui);
    });
    ui.cv.addEventListener('pointerleave', () => {
      ui.cur = null;
      plot(ui);
    });
    live();
    table();
    return ui;
  }
  const UIS = {};
  L.EXP = X;
  L.reg('exp', {
    init() {
      const byst = groupBy(X, e => e.st);
      Object.entries(byst).forEach(([stn, list]) => {
        const host = L.$('#xp-' + stn);
        if (!host) return;
        if (list.length > 1) {
          host.innerHTML = `<div class="ctl"><label>Experimento</label><div class="chips" id="xsel-${stn}"></div></div><div class="xbody"></div>`;
          const body = host.querySelector('.xbody'),
            show = k => {
              const E = list.find(e => e.id === k),
                d = document.createElement('div');
              body.innerHTML = '';
              body.appendChild(d);
              UIS[stn] = mount(d, E);
            };
          L.chips(
            '#xsel-' + stn,
            list.map(e => [
              e.id,
              e.id === 'led' ? 'Constante de Planck con LED' : e.id === 'solar' ? 'Celda solar' : e.title
            ]),
            list[0].id,
            show
          );
          show(list[0].id);
        } else UIS[stn] = mount(host, list[0]);
      });
      new ResizeObserver(() => Object.values(UIS).forEach(u => u && plot(u))).observe(document.body);
    }
  });
  L.expReplot = stn => {
    const u = UIS[stn];
    if (u) requestAnimationFrame(() => plot(u));
  };
})();
