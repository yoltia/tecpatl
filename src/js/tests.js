(() => {
  const L = LAB;
  const kB = CONST.kB,
    q = CONST.q,
    h = CONST.h,
    me = CONST.m0,
    e0 = CONST.eps0;
  const rel = (a, b) => Math.abs(a - b) / Math.abs(b);
  const f3 = x =>
    Math.abs(x) >= 1e4 || (Math.abs(x) < 1e-2 && x !== 0)
      ? x.toExponential(3)
      : (+x.toPrecision(4)).toString();

  /* ocupación media canónica exacta (recursión sobre niveles) */
  function exactCanon(type, N, kT, NL) {
    const maxn = type === 'F' ? 2 : N,
      g = n => (type === 'F' ? [1, 2, 1][n] : 1),
      w = (j, n) => g(n) * Math.exp((-j * n) / kT);
    const Z = skip => {
      let z = new Array(N + 1).fill(0);
      z[0] = 1;
      for (let j = 0; j < NL; j++) {
        if (j === skip) continue;
        const nz = new Array(N + 1).fill(0);
        for (let m = 0; m <= N; m++)
          if (z[m]) for (let n = 0; n <= maxn && m + n <= N; n++) nz[m + n] += z[m] * w(j, n);
        z = nz;
      }
      return z;
    };
    const ZN = Z(-1)[N];
    return [...Array(NL).keys()].map(j => {
      const z = Z(j);
      let s = 0;
      for (let n = 1; n <= maxn && n <= N; n++) s += n * w(j, n) * z[N - n];
      return s / ZN;
    });
  }
  /* eigenvalores de una matriz simétrica por rotaciones de Jacobi */
  function jacobi(A) {
    const n = A.length,
      a = A.map(r => r.slice());
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++)
        for (let r = p + 1; r < n; r++) {
          if (Math.abs(a[p][r]) < 1e-14) continue;
          const th = (a[r][r] - a[p][p]) / (2 * a[p][r]),
            t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)),
            c = 1 / Math.sqrt(t * t + 1),
            s = t * c;
          for (let k = 0; k < n; k++) {
            const akp = a[k][p],
              akr = a[k][r];
            a[k][p] = c * akp - s * akr;
            a[k][r] = s * akp + c * akr;
          }
          for (let k = 0; k < n; k++) {
            const apk = a[p][k],
              ark = a[r][k];
            a[p][k] = c * apk - s * ark;
            a[r][k] = s * apk + c * ark;
          }
        }
    }
    return a.map((r, i) => r[i]).sort((x, y) => x - y);
  }

  /* generador reproducible (mulberry32): las pruebas de Monte Carlo usan siempre la misma secuencia,
     así una prueba no falla al azar y cualquier resultado se puede repetir */
  const seeded = (seed, fn) => {
    const r0 = Math.random;
    let s = seed >>> 0;
    Math.random = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try {
      return fn();
    } finally {
      Math.random = r0;
    }
  };
  const T = [];
  const add = (st, name, fn) => T.push({ st, name, fn });
  const chk = (got, exp, tol, extra = '') => ({
    got,
    exp,
    ok: rel(got, exp) <= tol,
    tol: '±' + (tol * 100).toFixed(tol < 0.01 ? 2 : 0) + ' %',
    extra
  });
  const abs = (got, exp, tol, extra = '') => ({
    got,
    exp,
    ok: Math.abs(got - exp) <= tol,
    tol: '±' + tol,
    extra
  });

  /* ---------- constantes y nivel de Fermi ---------- */
  add('Nivel de Fermi', 'n_i del silicio a 300 K contra la tabla (1.5×10¹⁰ cm⁻³)', () =>
    chk(L.NI(L.MAT.Si, 300), 1.5e10, 0.005)
  );
  add('Nivel de Fermi', 'n_i del germanio a 300 K (2.4×10¹³ cm⁻³)', () =>
    chk(L.NI(L.MAT.Ge, 300), 2.4e13, 0.005)
  );
  add('Nivel de Fermi', 'n_i del GaAs a 300 K (1.8×10⁶ cm⁻³)', () =>
    chk(L.NI(L.MAT.GaAs, 300), 1.8e6, 0.005)
  );
  add('Nivel de Fermi', 'Gap del silicio a 300 K, relación de Varshni (1.12 eV)', () =>
    chk(L.Eg(L.MAT.Si, 300), 1.12, 0.01)
  );
  add('Nivel de Fermi', 'Neutralidad de carga con N_D = 10¹⁶: n − p − N_D = 0', () => {
    const r = L.phys.carriers('Si', 300, 1e16, 0);
    return abs((r.n - r.p - 1e16) / 1e16, 0, 1e-9, 'relativo');
  });
  add('Nivel de Fermi', 'Ley de acción de masas: n·p = n_i²', () => {
    const r = L.phys.carriers('Si', 300, 3e15, 1e15);
    return chk(r.n * r.p, r.ni * r.ni, 1e-9);
  });
  add('Nivel de Fermi', 'E_F − E_i = kT ln(N_D/n_i) para N_D = 10¹⁶', () => {
    const r = L.phys.carriers('Si', 300, 1e16, 0);
    return chk(r.EF - r.Ei, kB * 300 * Math.log(1e16 / 1.5e10), 1e-3);
  });
  add('Nivel de Fermi', 'n_i(T) crece con T: n_i(400 K)/n_i(300 K) ≫ 1', () => {
    const x = L.NI(L.MAT.Si, 400) / L.NI(L.MAT.Si, 300);
    return { got: x, exp: '> 100', ok: x > 100, tol: '' };
  });

  /* ---------- cristal ---------- */
  add('El cristal', 'Átomos que pertenecen a la celda: 8 × 1/8 + 6 × 1/2 + 4 = 8', () => {
    const c = L.phys.crystal(1);
    const n = (c.cls.corner || 0) / 8 + (c.cls.face || 0) / 2 + (c.cls.in || 0);
    return abs(n, 8, 1e-9, c.atoms + ' átomos dibujados');
  });
  add('El cristal', 'Coordinación: cada átomo tiene 4 vecinos', () => abs(L.phys.crystal(2).coord, 4, 0));
  add('El cristal', 'Densidad atómica del Si, 8/a³ contra 5.0×10²² cm⁻³', () =>
    chk(8 / 5.431e-8 ** 3, 5.0e22, 0.01)
  );

  /* ---------- bandas ---------- */
  add('Bandas', 'Enlace fuerte, N = 8: fórmula analítica contra diagonalización numérica', () => {
    const N = 8,
      t = 1.3,
      H = Array.from({ length: N }, (_, i) =>
        Array.from({ length: N }, (_, j) => (Math.abs(i - j) === 1 ? -t : 0))
      );
    const num = jacobi(H),
      an = L.phys.tbLevels(0, N, t).sort((a, b) => a - b);
    return abs(Math.max(...num.map((v, i) => Math.abs(v - an[i]))), 0, 1e-9, 'diferencia máxima en eV');
  });
  add('Bandas', 'Ancho de banda con N = 64 tiende a 4t', () => {
    const l = L.phys.tbLevels(0, 64, 1);
    return chk(Math.max(...l) - Math.min(...l), 4, 0.01);
  });

  /* ---------- cuántica ---------- */
  add('Fundamentos cuánticos', 'Línea H-alfa del hidrógeno (n = 3 → 2) contra 656.3 nm', () =>
    chk(1240 / (L.phys.En(3) - L.phys.En(2)), 656.3, 0.002)
  );
  add('Fundamentos cuánticos', 'Estado base de un pozo de 1 nm, h²/8mL² con constantes SI (0.376 eV)', () =>
    chk((h * h) / (8 * me * 1e-18) / 1.602177e-19, 0.376, 0.002)
  );
  add(
    'Fundamentos cuánticos',
    'Túnel: fórmula exacta contra el límite de barrera gruesa 16E(V₀−E)/V₀² e^(−2κa)',
    () => {
      const E = 0.5,
        V0 = 1,
        a = 1.5,
        k = (Math.sqrt(2 * me * (V0 - E) * 1.602177e-19) / (h / (2 * Math.PI))) * 1e-9;
      return chk(
        L.phys.Tun(E, V0, a),
        ((16 * E * (V0 - E)) / V0 / V0) * Math.exp(-2 * k * a),
        0.01,
        'κ = ' + k.toFixed(3) + ' nm⁻¹'
      );
    }
  );

  /* ---------- estadística ---------- */
  [
    ['F', 10, 0.6],
    ['F', 10, 1.5],
    ['B', 10, 0.8],
    ['B', 10, 2]
  ].forEach(([ty, N, kT]) =>
    add(
      'Estadísticas cuánticas',
      `Metropolis contra ensamble canónico exacto: ${ty === 'F' ? 'fermiones' : 'bosones'}, N = ${N}, kT = ${kT}Δ`,
      () => {
        const m = seeded(20261228 + N * 7 + kT * 100, () =>
            L.phys.mc(ty, N, kT, ty === 'B' ? 120000 : 30000)
          ),
          e = exactCanon(ty, N, kT, L.phys.NL);
        return abs(
          Math.max(...m.map((v, j) => Math.abs(v - e[j]))),
          0,
          0.05,
          'error máximo en la ocupación de un nivel'
        );
      }
    )
  );

  /* ---------- transporte ---------- */
  add('Transporte', 'Velocidad de deriva simulada contra v_d = −μE', () => {
    const P = L.phys.transport,
      r = P.run(0.5, 0.2, 300, 20);
    return chk(r.vd, -P.QM * 0.2 * 0.5, 0.06);
  });
  add('Transporte', 'Relación de Einstein: D/μ simulado contra kT/q', () => {
    const P = L.phys.transport,
      r = P.run(0, 0.2, 300, 20);
    return chk(r.D / (P.QM * 0.2), P.vthT(300) ** 2 / P.QM, 0.08);
  });

  /* ---------- red ---------- */
  add('Red y dopado', 'Conservación de carga en la red: e − h = P⁺ − B⁻ en cada paso', () => {
    const lat = L.makeLattice(10, 7);
    lat.S.T = 650;
    lat.S.Eg = L.Eg(L.MAT.Si, 650);
    lat.S.light = true;
    lat.S.E = 0.4;
    [
      [1, 1],
      [6, 1],
      [8, 4],
      [3, 5],
      [5, 3]
    ].forEach(([i, j]) => lat.setAtom(j * 10 + i, 'P'));
    [
      [2, 4],
      [7, 6],
      [4, 2]
    ].forEach(([i, j]) => lat.setAtom(j * 10 + i, 'B'));
    let bad = 0;
    for (let k = 0; k < 3000; k++) {
      lat.step(0.02);
      const c = lat.count();
      if (c.e - c.h !== c.Pi - c.Bi) bad++;
    }
    return abs(bad, 0, 0, '3000 pasos');
  });

  /* ---------- unión PN ---------- */
  add('Unión PN', 'Ancho W (N_A = N_D = 10¹⁶): unidades CGS del código contra cálculo en SI', () => {
    const r = L.phys.pnAnal(1e16, 1e16, 0),
      epsSI = 11.7 * 8.854188e-12,
      N = 1e22;
    const W = Math.sqrt(((2 * epsSI * r.Vbi) / 1.602177e-19) * (2 / N));
    return chk(r.W * 1e-2, W, 0.002, 'W = ' + (W * 1e6).toFixed(3) + ' µm');
  });
  add('Unión PN', 'Neutralidad de la zona de agotamiento: x_n N_D = x_p N_A', () => {
    const r = L.phys.pnAnal(1e18, 1e15, -1);
    return chk(r.xn * 1e15, r.xp * 1e18, 1e-9);
  });
  add('Unión PN', 'Campo máximo: qN_Dx_n/ε = 2(V_bi − V)/W', () => {
    const r = L.phys.pnAnal(1e17, 3e15, -2);
    return chk(r.Em, (2 * (r.Vbi - r.Vj)) / r.W, 1e-6);
  });
  add('Unión PN', 'Partículas en equilibrio (V = 0): barrera contra V_bi del modelo', () => {
    const pn = L.makePN();
    pn.setup(400, 400);
    pn.S.joined = true;
    pn.S.V = 0;
    for (let k = 0; k < 3500; k++) pn.step(0.02);
    const Vbi = Math.log((400 / 49) ** 2 / pn.NI2),
      bar = pn.S.phi[pn.NB] - pn.S.phi[0];
    return chk(bar, Vbi, 0.01, 'en unidades de kT');
  });
  add('Unión PN', 'Partículas: corriente neta en equilibrio ≈ 0 y crecimiento en directa', () => {
    const I = V => {
      const pn = L.makePN();
      pn.setup(400, 400);
      pn.S.joined = true;
      pn.S.V = V;
      for (let k = 0; k < 3000; k++) pn.step(0.02);
      let a = 0;
      for (let k = 0; k < 1500; k++) {
        pn.step(0.02);
        a += pn.S.I;
      }
      return a / 1500;
    };
    const i0 = I(0),
      i1 = I(0.1),
      i2 = I(0.2);
    return {
      got: `${i0.toFixed(2)} · ${i1.toFixed(2)} · ${i2.toFixed(2)}`,
      exp: '≈0 · >0 · > 5×',
      ok: Math.abs(i0) < 0.3 && i2 > 5 * Math.max(i1, 0.05),
      tol: '',
      extra: 'I(0), I(0.1 V), I(0.2 V)'
    };
  });

  /* ---------- diodos ---------- */
  add('Diodos', 'Rectificador de media onda: promedio simulado contra la integral exacta', () => {
    const Vp = 12,
      Vd = 0.7,
      w = L.phys.rect({ Vp, Vd, full: false, filt: false, C: 100 }),
      avg = w.out.reduce((s, v) => s + v, 0) / w.out.length,
      th0 = Math.asin(Vd / Vp);
    return chk(avg, (2 * Vp * Math.cos(th0) - Vd * (Math.PI - 2 * th0)) / (2 * Math.PI), 0.01);
  });
  add('Diodos', 'Rizo con filtro (470 µF, 1 kΩ, onda completa) contra V_p/(fRC)', () => {
    const w = L.phys.rect({ Vp: 12, Vd: 0.7, full: true, filt: true, C: 470 }),
      o = w.out.slice(200);
    return chk(
      Math.max(...o) - Math.min(...o),
      (12 - 1.4) / (120 * 1000 * 470e-6),
      0.12,
      'aproximación de descarga lineal'
    );
  });
  add('Diodos', 'Capacitancia: C ∝ (V_bi − V)^(−1/2)', () => {
    const a = L.phys.cj(1e16, -3),
      b = L.phys.cj(1e16, -8);
    return chk(a.C / b.C, Math.sqrt((a.Vbi + 8) / (a.Vbi + 3)), 1e-9);
  });

  /* ---------- BJT ---------- */
  add('Transistor BJT', 'β = α/(1 − α) con α = γα_T, y β dentro del rango típico (50 a 500)', () => {
    const B = L.phys.bjt,
      b = B.beta(0.5, 1e19),
      a = B.gamma(0.5, 1e19) * B.alphaT(0.5);
    return { got: b, exp: a / (1 - a), ok: rel(b, a / (1 - a)) < 1e-12 && b > 50 && b < 500, tol: '' };
  });
  add('Transistor BJT', 'Punto Q: satisface a la vez la recta de carga y la curva del transistor', () => {
    const B = L.phys.bjt,
      o = { IB: 25, WB: 0.5, NE: 1e19, VCC: 12, RC: 2 },
      Q = B.qpoint(o);
    return chk(B.Ic(Q.ib, Q.vce, B.beta(o.WB, o.NE)), (o.VCC - Q.vce) / (o.RC * 1e3), 1e-6);
  });
  add('Transistor BJT', 'Base más ancha da menor β (W_B = 0.5 contra 3 µm)', () => {
    const B = L.phys.bjt,
      a = B.beta(0.5, 1e19),
      b = B.beta(3, 1e19);
    return { got: a.toFixed(0) + ' → ' + b.toFixed(0), exp: 'disminuye', ok: b < a / 4, tol: '' };
  });

  /* ---------- FET ---------- */
  add('JFET y MOSFET', 'Continuidad de I_D en la frontera óhmica-saturación (MOSFET)', () => {
    const F = L.phys.fet,
      ov = 3 - 1.5;
    return chk(F.Id(3, ov - 1e-9, 'mosE'), F.Id(3, ov + 1e-9, 'mosE'), 1e-6);
  });
  add('JFET y MOSFET', 'JFET: I_D(V_GS = 0) en saturación = I_DSS = 10 mA', () => {
    const F = L.phys.fet;
    return chk(F.Id(0, 4, 'jfet') / (1 + F.lam * 4), 10, 1e-9);
  });
  add('JFET y MOSFET', 'Transconductancia: derivada numérica contra 2K(V_GS − V_T)', () => {
    const F = L.phys.fet,
      d = (F.Id(3.001, 6, 'mosE') - F.Id(2.999, 6, 'mosE')) / 0.002;
    return chk(d, 2 * 1 * 1.5 * (1 + F.lam * 6), 1e-5);
  });

  /* ---------- luz ---------- */
  add('Luz y semiconductores', 'Celda solar: V_oc analítico contra la raíz numérica de I(V) = 0', () => {
    const s = L.phys.solar(1000);
    let lo = 0,
      hi = 1;
    for (let k = 0; k < 80; k++) {
      const m = (lo + hi) / 2;
      if (s.Icell(m) > 0) lo = m;
      else hi = m;
    }
    return chk(s.Voc, lo, 1e-6);
  });
  add(
    'Luz y semiconductores',
    'Celda solar: factor de llenado y eficiencia en rangos de silicio real',
    () => {
      const s = L.phys.solar(1000),
        FF = s.mpp.P / (s.Voc * s.IL),
        eta = s.mpp.P / 10;
      return {
        got: 'FF ' + FF.toFixed(3) + ' · η ' + (eta * 100).toFixed(1) + ' %',
        exp: 'FF 0.75–0.86 · η 15–25 %',
        ok: FF > 0.75 && FF < 0.86 && eta > 0.15 && eta < 0.25,
        tol: ''
      };
    }
  );

  /* ---------- experimentos guiados ---------- */
  const xrun = (id, plan) => {
    const E = L.EXP.find(e => e.id === id),
      rows = [];
    plan.forEach(p => rows.push(E.meas(p)));
    return { E, rows, txt: E.fit(rows).html.join(' ') };
  };
  add(
    'Experimentos',
    'Diodo: el ajuste recupera el factor de idealidad del modelo SPICE del 1N4148 (n = 1.752)',
    () => {
      const { txt } = xrun(
        'diodo',
        [0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65].map(V => ({ V, T: 300 }))
      );
      const n = parseFloat(txt.match(/n = ([\d.]+)/)[1]);
      return chk(n, 1.752, 0.03);
    }
  );
  add('Experimentos', 'LED: la constante de Planck obtenida queda dentro del 10 % del valor aceptado', () => {
    const plan = [];
    [
      ['rojo', 1.97],
      ['naranja', 2.03],
      ['amarillo', 2.12],
      ['verde', 2.18],
      ['azul', 2.69]
    ].forEach(([led, th]) => [0.12, 0.2, 0.28, 0.36].forEach(d => plan.push({ led, V: th + d })));
    const { txt } = xrun('led', plan),
      m = txt.match(/h = e·pendiente\/c = \(([\d.]+) ± [\d.]+\)×10<sup>(-?\d+)<\/sup>/),
      h = parseFloat(m[1]) * 10 ** +m[2];
    return chk(h, 6.62607e-34, 0.1);
  });
  add('Experimentos', 'MOSFET: el método de la raíz cuadrada recupera V_T = 1.5 V', () => {
    const { txt } = xrun(
      'mosfet',
      [2, 2.5, 3, 3.5, 4, 4.5, 5].map(VGS => ({ VGS, VDS: 8 }))
    );
    return chk(parseFloat(txt.match(/V<sub>T<\/sub> = ([\d.]+)/)[1]), 1.5, 0.03);
  });

  add(
    'Experimentos',
    'Incertidumbres: el n verdadero del diodo cae dentro de 4σ del ajuste (datos con 1 % de ruido)',
    () => {
      const { txt } = xrun(
          'diodo',
          [0.35, 0.38, 0.41, 0.44, 0.47, 0.5, 0.53, 0.56, 0.59, 0.62].map(V => ({ V, T: 300 }))
        ),
        m = txt.match(/n = ([\d.]+) ± ([\d.]+)/);
      const n = +m[1],
        sn = +m[2],
        z = Math.abs(n - 1.752) / sn;
      return { got: z, exp: 0, ok: z < 4 && sn > 0, tol: '< 4σ', extra: `n = ${m[1]} ± ${m[2]}` };
    }
  );
  add('Experimentos', 'BJT: el ajuste recupera V_A = 80 V con su incertidumbre', () => {
    const plan = [];
    [20, 40].forEach(IB => [1, 2, 4, 6, 8, 10, 12].forEach(VCE => plan.push({ IB, VCE })));
    const { txt } = xrun('bjt', plan),
      m = txt.match(/V<sub>A<\/sub> = ([\d.]+) ± ([\d.]+)/);
    return chk(+m[1], 80, 0.25);
  });

  /* prueba de producción: estadística del probador */
  add('Prueba de producción', 'C_pk de una muestra conocida: media 0.7, σ = 0.05, LSE = 1 → C_pk = 2', () => {
    const xs = [];
    for (let k = -500; k <= 500; k++) xs.push(0.7 + 0.05 * Math.SQRT2 * L.phys.erfinv(k / 501));
    const r = L.phys.prod.cpk(xs, undefined, 1);
    return chk(r.cpk, 2, 0.02);
  });
  add(
    'Prueba de producción',
    'Rendimiento por defectos al azar contra Poisson, Y = e^(−D/N) (promedio de 40 obleas)',
    () => {
      const P = L.phys.prod;
      let y = 0,
        N = 0;
      for (let k = 0; k < 40; k++) {
        const W = P.makeWafer('diodo', { sig: 0.01, grad: 0, contam: 0, defects: 60, seed: 1000 + k });
        N = W.dies.length;
        y += P.testWafer(W, { noise: 0, gb: 0 }).yield;
      }
      return chk(y / 40, Math.exp(-60 / N), 0.02);
    }
  );
  add('Prueba de producción', 'Sin ruido en el instrumento no hay escapes ni sobre-rechazo', () => {
    const P = L.phys.prod,
      W = P.makeWafer('diodo', { sig: 1.5, grad: 2, contam: 1, defects: 20, seed: 777 }),
      r = P.testWafer(W, { noise: 0, gb: 0 });
    return { got: r.esc + r.over, exp: 0, ok: r.esc + r.over === 0, tol: 'igual', extra: '' };
  });
  add('Prueba de producción', 'La banda de guarda reduce los escapes (ruido ×3)', () => {
    const P = L.phys.prod,
      mk = () => P.makeWafer('diodo', { sig: 1.5, grad: 2, contam: 1, defects: 0, seed: 4242 });
    const a = P.testWafer(mk(), { noise: 3, gb: 0 }).esc,
      b = P.testWafer(mk(), { noise: 3, gb: 2 }).esc;
    return { got: b, exp: a, ok: b <= a, tol: 'menor o igual', extra: `sin banda ${a}, con banda ${b}` };
  });

  add(
    'Experimentos',
    'Diodo: un punto con corriente triplicada se señala como atípico (y no se elimina)',
    () => {
      const E = L.EXP.find(e => e.id === 'diodo'),
        rows = [0.32, 0.35, 0.38, 0.41, 0.44, 0.47, 0.5, 0.53, 0.56].map(V => E.meas({ V, T: 300 }));
      rows[4].I *= 3;
      const t = E.fit(rows).html.join(' ');
      return {
        got: /atípico/.test(t) ? 1 : 0,
        exp: 1,
        ok: /atípico/.test(t) && rows.length === 9,
        tol: 'señalado',
        extra: ''
      };
    }
  );
  add('Experimentos', 'Diodo: con corriente alta, el modelo con R_s se ajusta mejor que el ideal', () => {
    const E = L.EXP.find(e => e.id === 'diodo'),
      rows = [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85].map(V => E.meas({ V, T: 300 })),
      t = E.fit(rows)
        .html.join(' ')
        .replace(/<[^>]+>/g, ''),
      m = t.match(/se desvía ([\d.]+) mV en promedio; .*?se desvía ([\d.]+) mV/);
    return {
      got: m ? +m[2] : NaN,
      exp: m ? +m[1] : NaN,
      ok: !!m && +m[2] < +m[1],
      tol: 'R_s < ideal',
      extra: m ? `ideal ${m[1]} mV, con R_s ${m[2]} mV` : 'sin comparación'
    };
  });
  /* materiales 2D: amarre fuerte en la red de panal y geometría de las capas */
  add('Materiales 2D', 'Grafeno: las bandas se tocan en K (f(K) = 0) y E(Γ) = 3t', () => {
    const tb = L.phys.tb2d,
      K = tb.Kpt('grafeno'),
      eK = tb.Ek('grafeno', K[0], K[1]),
      eG = tb.Ek('grafeno', 0, 0);
    return {
      got: eG,
      exp: 3 * 2.8,
      ok: eK < 1e-9 && Math.abs(eG - 8.4) < 1e-9,
      tol: '1e-9',
      extra: `E(K) = ${eK.toExponential(1)} eV`
    };
  });
  add('Materiales 2D', 'Grafeno: velocidad de Fermi numérica = 3t·a_cc/(2ħ) ≈ 9.1×10⁵ m/s', () =>
    chk(L.phys.tb2d.vF('grafeno'), (1.5 * 2.8 * 1.42e-10) / 6.582119569e-16, 2e-3)
  );
  add('Materiales 2D', 'hBN y MoS₂: el gap en K es 2Δ (≈ 6 eV y 1.66 eV)', () => {
    const tb = L.phys.tb2d,
      g = k => {
        const K = tb.Kpt(k);
        return 2 * tb.Ek(k, K[0], K[1]);
      };
    return {
      got: g('mos2'),
      exp: 1.66,
      ok: Math.abs(g('mos2') - 1.66) < 1e-9 && Math.abs(g('hbn') - 5.96) < 1e-9,
      tol: '1e-9',
      extra: `hBN ${g('hbn').toFixed(2)} eV`
    };
  });
  add('Materiales 2D', 'MoS₂: ħv del modelo = 3.51 eV·Å (Xiao et al., 2012)', () => {
    const M = L.phys.tb2d.BM.mos2;
    return chk(1.5 * M.t * M.acc, 3.51, 1e-9);
  });
  add('Materiales 2D', 'Densidad de átomos del grafeno = 4/(√3 a²) ≈ 3.82×10¹⁵ cm⁻²', () =>
    chk(L.phys.areal2d('grafeno'), 4 / (Math.sqrt(3) * 2.46e-8 ** 2), 1e-3)
  );
  add('Materiales 2D', 'Red generada: cada carbono del interior tiene 3 vecinos a 1.42 Å', () => {
    const { layer, bonds } = L.phys.lat2d,
      at = layer('grafeno', 10),
      bd = bonds(at, 'grafeno'),
      deg = at.map(() => 0);
    bd.forEach(([i, j]) => {
      deg[i]++;
      deg[j]++;
    });
    const inner = at.map((a, i) => [Math.hypot(a.p[0], a.p[1]), deg[i]]).filter(([r]) => r < 7),
      d = Math.min(...bd.map(([i, j]) => Math.hypot(at[i].p[0] - at[j].p[0], at[i].p[1] - at[j].p[1])));
    return {
      got: d,
      exp: 1.42,
      ok: inner.every(([, k]) => k === 3) && Math.abs(d - 1.42) < 1e-9,
      tol: '3 vecinos',
      extra: `${inner.length} átomos interiores`
    };
  });
  add('Materiales 2D', 'MoS₂: enlace Mo–S de la geometría = 2.41 Å (valor experimental ≈ 2.41)', () => {
    const { layer } = L.phys.lat2d,
      at = layer('mos2', 8),
      mo = at.filter(a => a.el === 'Mo'),
      s = at.filter(a => a.el === 'S'),
      d = Math.min(
        ...mo
          .slice(0, 5)
          .flatMap(m => s.map(q => Math.hypot(m.p[0] - q.p[0], m.p[1] - q.p[1], m.p[2] - q.p[2])))
      );
    return chk(d, 2.41, 5e-3);
  });
  /* motor 3D */
  add('Motor 3D', 'Un cubo visto en perspectiva muestra a lo más 3 caras (las traseras se descartan)', () => {
    const cv = document.createElement('canvas');
    cv.width = 200;
    cv.height = 200;
    const c = cv.getContext('2d');
    let n = 0;
    const fill = c.fill.bind(c);
    c.fill = (...a) => {
      n++;
      fill(...a);
    };
    L.g3.draw(
      c,
      200,
      200,
      { yaw: 0.7, pitch: 0.5, dist: 60, scale: 10, zoom: 1, tx: [0, 0, 0] },
      L.g3.box(-1, 1, -1, 1, -1, 1, '#888888')
    );
    return { got: n, exp: 3, ok: n === 3, tol: 'exacto', extra: '' };
  });
  add('Motor 3D', 'Corte transversal: un rectángulo extruido da un prisma de 6 caras', () => {
    const f = L.g3.section([[0, 2, 0, 1, '#888888']], 3);
    return { got: f.length, exp: 6, ok: f.length === 6, tol: 'exacto', extra: '' };
  });
  /* fotolitografía (Abbe) */
  add('Fotolitografía', 'Luz recta: con p < λ/NA solo pasa el orden 0 y la imagen es uniforme', () => {
    const li = L.phys.lito;
    li.set({ ill: 'coh', duty: 0.5 });
    const p = (0.9 * 193) / 0.93,
      I1 = li.intensity(0, 193, p, 0.93),
      I2 = li.intensity(p / 2, 193, p, 0.93);
    return {
      got: Math.abs(I1 - I2),
      exp: 0,
      ok: Math.abs(I1 - I2) < 1e-12 && li.passing(0, 193, p, 0.93).length === 1,
      tol: '1e-12',
      extra: 'I = ' + I1.toFixed(3)
    };
  });
  add('Fotolitografía', 'Luz recta: con p > λ/NA pasan 0 y ±1; la imagen tiene contraste', () => {
    const li = L.phys.lito;
    li.set({ ill: 'coh' });
    const p = (1.1 * 193) / 0.93,
      o = li.passing(0, 193, p, 0.93),
      C = li.intensity(0, 193, p, 0.93) - li.intensity(p / 2, 193, p, 0.93);
    return {
      got: o.length,
      exp: 3,
      ok: o.length === 3 && C > 0.3,
      tol: 'exacto',
      extra: 'contraste ' + C.toFixed(2)
    };
  });
  add('Fotolitografía', 'Iluminación oblicua: imprime hasta k₁ = 0.25 (p = λ/2NA) y no más allá', () => {
    const li = L.phys.lito;
    li.set({ ill: 'obl' });
    const s = p => li.passing(Math.min(0.93, 193 / (2 * p)), 193, p, 0.93).length;
    const ok = s((1.02 * 193) / (2 * 0.93)) === 2 && s((0.98 * 193) / (2 * 0.93)) === 1;
    li.set({ ill: 'coh' });
    return { got: ok ? 1 : 0, exp: 1, ok, tol: 'límite', extra: '' };
  });
  add(
    'Fotolitografía',
    'Máscara de líneas y espacios iguales: c₀ = 1/2, c±₁ = 1/π, órdenes pares nulos',
    () => {
      const li = L.phys.lito;
      li.set({ duty: 0.5 });
      return {
        got: li.cm(1),
        exp: 1 / Math.PI,
        ok:
          Math.abs(li.cm(0) - 0.5) < 1e-12 &&
          Math.abs(li.cm(1) - 1 / Math.PI) < 1e-12 &&
          Math.abs(li.cm(2)) < 1e-12,
        tol: '1e-12',
        extra: ''
      };
    }
  );
  /* rendimiento de fabricación */
  add('Rendimiento', 'Poisson: un chip de 1 cm² con D₀ = 0.1 /cm² sale bien el 90.5 %', () =>
    chk(L.phys.yieldm.poisson(100, 0.1), Math.exp(-0.1), 1e-12)
  );
  add('Rendimiento', 'Murphy ≥ Poisson para todo A·D₀ > 0 y ambos → 1 sin defectos', () => {
    const y = L.phys.yieldm;
    let ok = true;
    for (const x of [0.05, 0.3, 1, 3]) ok = ok && y.murphy(100 * x, 1) >= y.poisson(100 * x, 1);
    return {
      got: ok ? 1 : 0,
      exp: 1,
      ok: ok && Math.abs(y.murphy(100, 1e-12) - 1) < 1e-6,
      tol: 'orden',
      extra: ''
    };
  });
  add(
    'Rendimiento',
    'Chips de 100 mm² en 300 mm: la rejilla da cerca de la fórmula aproximada (±5 %)',
    () => {
      const y = L.phys.yieldm,
        n = y.grid(300, 100, 0).length,
        f = y.dpwFormula(300, 100);
      return { got: n, exp: f, ok: Math.abs(n / f - 1) < 0.05, tol: '5 %', extra: '' };
    }
  );
  /* lógica CMOS */
  add('Digital', 'Inversor CMOS: salida ≈ V_DD con entrada 0 y ≈ 0 con entrada V_DD', () => {
    const m = L.phys.cmos,
      a = m.inv(0).vo,
      b = m.inv(1).vo;
    return {
      got: a,
      exp: 1,
      ok: a > 0.999 && b < 0.001,
      tol: '1 mV',
      extra: 'salida(1 V) = ' + b.toExponential(1)
    };
  });
  add('Digital', 'Inversor simétrico: umbral de conmutación en V_DD/2 y sin corriente en reposo', () => {
    const m = L.phys.cmos;
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 50; i++) {
      const x = (lo + hi) / 2;
      m.inv(x).vo > x ? (lo = x) : (hi = x);
    }
    return {
      got: (lo + hi) / 2,
      exp: 0.5,
      ok: Math.abs((lo + hi) / 2 - 0.5) < 1e-6 && m.inv(0).I < 1e-9 && m.inv(1).I < 1e-9,
      tol: '1e-6',
      extra: ''
    };
  });
  /* estructuras 3D */
  add('Materiales 3D', 'Diamante: cada átomo interior del Si tiene 4 vecinos a a√3/4 = 2.35 Å', () => {
    const lat = L.phys.lat3d('dia', 5.431, 'Si', 'Si'),
      at = lat.at,
      nn = (5.431 * Math.sqrt(3)) / 4,
      c = [5.431, 5.431, 5.431];
    const inner = at.filter(o => Math.hypot(o.p[0] - c[0], o.p[1] - c[1], o.p[2] - c[2]) < 3.5);
    const ok = inner.every(
      o =>
        at.filter(
          q => q !== o && Math.abs(Math.hypot(q.p[0] - o.p[0], q.p[1] - o.p[1], q.p[2] - o.p[2]) - nn) < 1e-6
        ).length === 4
    );
    return {
      got: nn,
      exp: 2.3517,
      ok: ok && inner.length > 0,
      tol: '4 vecinos',
      extra: inner.length + ' átomos interiores'
    };
  });
  add('Materiales 3D', 'Capas de electrones: Si = 2, 8, 4; Ga = 2, 8, 18, 3; P = 2, 8, 5', () => {
    const sh = L.phys.shells,
      j = z => sh(z).join(',');
    return {
      got: j(14),
      exp: '2,8,4',
      ok: j(14) === '2,8,4' && j(31) === '2,8,18,3' && j(15) === '2,8,5',
      tol: 'exacto',
      extra: ''
    };
  });
  add('Hojas de datos', 'IRF540N típico: r_DS(on) ≤ 44 mΩ a V_GS = 10 V y V_T dentro de 2 a 4 V', () => {
    const ds = L.phys.ds,
      R = 0.1 / ds.powId(10, 0.1, 25);
    let lo = 0,
      hi = 10;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      ds.powId(m, 10, 25) < 250e-6 ? (lo = m) : (hi = m);
    }
    return {
      got: R * 1e3,
      exp: 44,
      ok: R <= 0.044 && lo >= 2 && lo <= 4,
      tol: '≤ 44 mΩ',
      extra: 'V_T(250 µA) = ' + lo.toFixed(2) + ' V'
    };
  });
  /* hojas de datos: los modelos típicos deben cumplir lo que garantiza el fabricante */
  add('Hojas de datos', '1N4148 típico: V_F a 10 mA ≤ 1 V (garantía de Vishay)', () => {
    const v = L.phys.ds.diodeV(0.01, 25);
    return { got: v, exp: 1, ok: v <= 1 && v > 0.5, tol: '≤ 1 V', extra: 'V' };
  });
  add(
    'Hojas de datos',
    '2N2222A típico: h_FE dentro de la garantía a 10 mA (≥ 75) y a 150 mA (100 a 300)',
    () => {
      const b1 = L.phys.ds.beta(0.01),
        b2 = L.phys.ds.beta(0.15);
      return {
        got: b2,
        exp: 200,
        ok: b1 >= 75 && b2 >= 100 && b2 <= 300,
        tol: 'intervalo',
        extra: `β(10 mA) = ${b1.toFixed(0)}, β(150 mA) = ${b2.toFixed(0)}`
      };
    }
  );
  add('Hojas de datos', '2N7000 típico: r_DS(on) ≤ 5 Ω a V_GS = 10 V y g_fs ≥ 100 mS a 200 mA', () => {
    const ds = L.phys.ds,
      R = 0.1 / ds.mosId(10, 0.1, 25),
      VGS = (() => {
        let lo = 2,
          hi = 10;
        for (let i = 0; i < 60; i++) {
          const m = (lo + hi) / 2;
          ds.mosId(m, 10, 25) < 0.2 ? (lo = m) : (hi = m);
        }
        return lo;
      })(),
      gm = (ds.mosId(VGS + 0.01, 10, 25) - ds.mosId(VGS - 0.01, 10, 25)) / 0.02;
    return {
      got: R,
      exp: 5,
      ok: R <= 5 && gm >= 0.1,
      tol: '≤ 5 Ω',
      extra: `g_fs = ${(gm * 1e3).toFixed(0)} mS`
    };
  });
  /* materiales: el silicio de las estaciones y el orden de temperaturas máximas */
  add('Materiales', 'n_i(300 K) del silicio en la gráfica de temperatura = valor de tabla', () =>
    chk(L.phys.niT('Si', 300), CONST.MAT.Si.ni300, 1e-9)
  );
  add('Materiales', 'Temperatura máxima de operación (n_i = 10¹⁵): Ge < Si < GaAs < SiC < GaN', () => {
    const t = ['Ge', 'Si', 'GaAs', 'SiC', 'GaN'].map(k => L.phys.Tmax(k, 1e15));
    return {
      got: t[0],
      exp: t[1],
      ok: t.every((v, i) => !i || v > t[i - 1]),
      tol: 'orden',
      extra: t.map(v => Math.round(v - 273) + ' °C').join(' < ')
    };
  });
  add('Materiales', 'Longitud natural: λ = √(ε_c/ε_ox · t_c · t_ox) para Si de 5 nm y óxido de 1 nm', () =>
    chk(L.phys.scaleLen(11.7, 5, 1), Math.sqrt((11.7 / 3.9) * 5), 1e-12)
  );

  /* ---------- interfaz ---------- */
  function run() {
    const box = L.$('#tlist'),
      sum = L.$('#tsum');
    box.innerHTML = '';
    let i = 0,
      ok = 0;
    sum.textContent = 'Corriendo pruebas…';
    const next = () => {
      if (i >= T.length) {
        sum.textContent = `${ok} de ${T.length} pruebas pasan.`;
        sum.className = 'verdict ' + (ok === T.length ? 'ok' : 'no');
        return;
      }
      const t = T[i++];
      let r;
      try {
        r = seeded(1000 + i, t.fn);
      } catch (e) {
        r = { got: 'error', exp: String(e), ok: false, tol: '' };
      }
      if (r.ok) ok++;
      const row = document.createElement('div');
      row.className = 'trow ' + (r.ok ? 'ok' : 'no');
      const cell = (cls, txt) => {
        const d = document.createElement('div');
        d.className = cls;
        d.innerHTML = String(txt)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/([A-Za-zα-ωφ])_([A-Za-z0-9]+)/g, '$1<sub>$2</sub>');
        return d;
      };
      row.append(
        cell('tst', r.ok ? '✓' : '✗'),
        cell('tsn', t.st),
        cell('tnm', t.name + (r.extra ? ' (' + r.extra + ')' : '')),
        cell('tv', 'obtenido ' + (typeof r.got === 'number' ? f3(r.got) : r.got)),
        cell('tv', 'esperado ' + (typeof r.exp === 'number' ? f3(r.exp) : r.exp) + (r.tol ? ' ' + r.tol : ''))
      );
      box.appendChild(row);
      sum.textContent = `Corriendo… ${i} de ${T.length}`;
      setTimeout(next, 10);
    };
    next();
  }
  /* comparación con implementaciones independientes en Python (tools/make_reference.py) */
  if (window.REFERENCE)
    REFERENCE.casos.forEach(c =>
      add('Contra Python · ' + c.grupo, c.nombre, () => {
        let got;
        try {
          got = Function('L', 'return ' + c.js)(L);
        } catch (e) {
          return { got: NaN, exp: c.esperado, ok: false, tol: '', extra: 'error: ' + e.message };
        }
        return chk(got, c.esperado, c.tol);
      })
    );
  /* las constantes no se pueden modificar por accidente */
  add('Constantes', 'Las constantes compartidas están congeladas', () => {
    const before = CONST.MAT.Si.ni300;
    try {
      CONST.MAT.Si.ni300 = 1;
    } catch (e) {}
    return {
      got: CONST.MAT.Si.ni300,
      exp: before,
      ok: CONST.MAT.Si.ni300 === before && Object.isFrozen(CONST.MAT.Si),
      tol: 'igual',
      extra: ''
    };
  });
  add('Constantes', 'Las estaciones usan la misma tabla de materiales que constants.js', () => ({
    got: L.MAT === CONST.MAT ? 1 : 0,
    exp: 1,
    ok: L.MAT === CONST.MAT,
    tol: 'igual',
    extra: ''
  }));
  /* Coahuila: la celda solar del modelo debe comportarse como una celda de silicio real */
  add('Coahuila', 'dV_oc/dT de la celda de silicio entre −2.5 y −1.7 mV/K', () => {
    const a = L.phys.solarT(1000, 25).Voc,
      b = L.phys.solarT(1000, 65).Voc,
      d = ((b - a) / 40) * 1e3;
    return { got: d, exp: -2.1, ok: d > -2.5 && d < -1.7, tol: '−2.5 a −1.7', extra: 'mV/K' };
  });
  add('Coahuila', 'Pérdida de potencia por temperatura entre 0.3 y 0.5 %/°C', () => {
    const a = L.phys.solarT(1000, 25).Pm,
      b = L.phys.solarT(1000, 65).Pm,
      d = ((b / a - 1) / 40) * 100;
    return { got: d, exp: -0.4, ok: d < -0.3 && d > -0.5, tol: '−0.5 a −0.3', extra: '%/°C' };
  });
  L.reg('pruebas', {
    init() {
      L.$('#trun').addEventListener('click', run);
    },
    start() {
      if (!L.$('#tlist').children.length) run();
    }
  });
  L.phys.tests = T;
})();
