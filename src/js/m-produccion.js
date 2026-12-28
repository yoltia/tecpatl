/* Práctica 6: prueba eléctrica de producción (la etapa de "prueba" del ensamble y prueba).
   Una oblea con cientos de dados, cada uno con sus parámetros físicos; un probador mide cada dado contra
   los límites de la hoja de datos y lo clasifica. Variación de proceso, contaminación, defectos, ruido del
   instrumento y banda de guarda: lo que decide el rendimiento y la calidad de un lote. */
(() => {
  const L = LAB,
    { pal, rgba } = L,
    C = CONST;

  /* ---------- números aleatorios con semilla (cada oblea es reproducible) ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    const u = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const g = () => {
      let x = 0,
        y = 0;
      while (!x) x = u();
      while (!y) y = u();
      return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * y);
    };
    return { u, g };
  }

  /* ---------- productos con los límites de sus hojas de datos ---------- */
  const VT = C.VT,
    VTn = C.kB * 298.15;
  const PRODUCTS = {
    diodo: {
      name: 'Diodo 1N4148',
      ds: 'Vishay 1N4148 (25 °C)',
      params: [
        { k: 'VF', l: 'V_F a 10 mA', u: 'V', usl: 1.0, d: 3, note: 'I_F = 10 mA', sm: 0.005 },
        { k: 'IR', l: 'I_R a 20 V', u: 'nA', usl: 25, log: true, d: 3, note: 'V_R = 20 V', sm: 0.1 },
        { k: 'BV', l: 'V_BR', u: 'V', lsl: 100, d: 1, note: 'I_R = 100 µA', sm: 1.0 }
      ],
      die(r, R, P) {
        const lnIs = Math.log(2.52e-9) + P.grad * 0.35 * r * r + P.sig * 0.18 * R.g(),
          n = 1.752 + P.sig * 0.015 * R.g(),
          Rs = 0.568 * (1 + P.sig * 0.1 * R.g());
        const VF = n * VTn * Math.log(0.01 / Math.exp(lnIs) + 1) + Rs * 0.01;
        const IR = 2 * Math.exp(P.sig * 0.45 * R.g()) * P.cont * (r > 0.9 ? 3 : 1);
        const BV = 118 - P.grad * 12 * r * r + P.sig * 6 * R.g();
        return { VF, IR, BV };
      },
      kill(t, R) {
        return R.u() < 0.6
          ? { VF: 0.002, IR: 5e6, BV: 0.1, short: true }
          : { VF: 9.99, IR: 0.01, BV: 999, open: true };
      },
      bins: ['Pasa', 'Abierto o corto', 'V_F alto', 'Fuga I_R', 'V_BR bajo']
    },
    mosfet: {
      name: 'MOSFET 2N7000',
      ds: 'onsemi 2N7000 (25 °C)',
      params: [
        {
          k: 'VTH',
          l: 'V_GS(th)',
          u: 'V',
          lsl: 0.8,
          usl: 3.0,
          d: 3,
          note: 'V_DS = V_GS, I_D = 1 mA',
          sm: 0.01
        },
        { k: 'RON', l: 'R_DS(on)', u: 'Ω', usl: 5.0, d: 2, note: 'V_GS = 10 V, I_D = 0.5 A', sm: 0.03 },
        { k: 'IGSS', l: 'I_GSS', u: 'nA', usl: 10, log: true, d: 3, note: 'V_GS = 15 V', sm: 0.1 }
      ],
      die(r, R, P) {
        const VTH = 2.1 + P.grad * 0.25 * r * r + P.sig * 0.22 * R.g();
        const RON = 1.6 * (1 + P.grad * 0.15 * r * r) + P.sig * 0.25 * R.g();
        const IGSS = 0.3 * Math.exp(P.sig * 0.5 * R.g()) * P.cont * (r > 0.9 ? 3 : 1);
        return { VTH, RON, IGSS };
      },
      kill(t, R) {
        return R.u() < 0.7
          ? { VTH: 0, RON: 0.05, IGSS: 5e5, short: true }
          : { VTH: 9.99, RON: 9e3, IGSS: 0.01, open: true };
      },
      bins: ['Pasa', 'Abierto o corto', 'V_GS(th) fuera', 'R_DS(on) alta', 'Fuga I_GSS']
    }
  };
  const BINCOL = ['#0d8a7a', '#2b2f36', '#c9822b', '#a8327f', '#c1121f'];

  /* ---------- fabricar una oblea ---------- */
  // P: { sig, grad, contam, defects, seed }. Devuelve dados con valores verdaderos.
  function makeWafer(prod, P) {
    const R = rng(P.seed),
      N = 26,
      dies = [];
    const clusters = Array.from({ length: 3 }, () => {
      const a = R.u() * 2 * Math.PI,
        rr = Math.sqrt(R.u()) * 0.8;
      return [rr * Math.cos(a), rr * Math.sin(a)];
    });
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N) * 2 - 1,
          y = ((j + 0.5) / N) * 2 - 1,
          r = Math.hypot(x, y);
        if (r > 0.95) continue;
        const k = clusters.reduce(
          (s, [cx, cy]) => s + Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * 0.15 * 0.15)),
          0
        );
        const cont = Math.exp(P.contam * 4.2 * Math.min(k, 1.2));
        dies.push({ i, j, x, y, r, t: PRODUCTS[prod].die(r, R, { sig: P.sig, grad: P.grad, cont }) });
      }
    // defectos fatales: partículas que caen al azar (distribución de Poisson por dado)
    const nd = Math.round(P.defects);
    for (let d = 0; d < nd; d++) {
      const die = dies[Math.floor(R.u() * dies.length)];
      die.t = Object.assign({}, die.t, PRODUCTS[prod].kill(die.t, R));
    }
    const W = { prod, dies, N, seed: P.seed };
    W.seq = dies.slice().sort((a, b) => a.j - b.j || (a.j % 2 ? b.i - a.i : a.i - b.i)); // recorrido en serpentina, como un probador real
    return W;
  }

  /* ---------- probar: medir con ruido y clasificar contra los límites de prueba ---------- */
  function limits(prod, gb, noise) {
    // límite de prueba = límite de la hoja de datos estrechado por la banda de guarda (gb desviaciones del instrumento)
    return PRODUCTS[prod].params.map(p => {
      const s = p.sm * noise,
        tl = {};
      if (p.usl !== undefined) tl.usl = p.log ? p.usl / Math.exp(gb * s) : p.usl - gb * s;
      if (p.lsl !== undefined) tl.lsl = p.log ? p.lsl * Math.exp(gb * s) : p.lsl + gb * s;
      return tl;
    });
  }
  function classify(prod, v, lim) {
    if (v.short || v.open) return 1;
    const ps = PRODUCTS[prod].params;
    for (let q = 0; q < ps.length; q++) {
      const x = v[ps[q].k],
        l = lim[q];
      if ((l.usl !== undefined && x > l.usl) || (l.lsl !== undefined && x < l.lsl)) return q + 2;
    }
    return 0;
  }
  function measure(prod, t, noise, R) {
    const m = { short: t.short, open: t.open };
    PRODUCTS[prod].params.forEach(p => {
      const s = p.sm * noise;
      m[p.k] = p.log ? t[p.k] * Math.exp(s * R.g()) : t[p.k] + s * R.g();
    });
    return m;
  }
  function testWafer(W, P) {
    const spec = limits(W.prod, 0, 0),
      test = limits(W.prod, P.gb, P.noise);
    W.seq.forEach((d, q) => {
      d.m = measure(W.prod, d.t, P.noise, rng(W.seed * 7919 + q));
      d.bin = classify(W.prod, d.m, test);
      d.trueBin = classify(W.prod, d.t, spec);
    });
    return summary(W);
  }
  function summary(W) {
    const done = W.dies.filter(d => d.bin !== undefined),
      n = done.length,
      pass = done.filter(d => d.bin === 0).length;
    const esc = done.filter(d => d.bin === 0 && d.trueBin !== 0).length,
      over = done.filter(d => d.bin !== 0 && d.trueBin === 0).length;
    const bins = PRODUCTS[W.prod].bins.map((_, b) => done.filter(d => d.bin === b).length);
    const truePass = done.filter(d => d.trueBin === 0).length;
    return { n, pass, yield: n ? pass / n : 0, trueYield: n ? truePass / n : 0, esc, over, bins };
  }
  // índice de capacidad del proceso: qué tan lejos están los límites, en unidades de 3σ
  function cpk(xs, lsl, usl) {
    const n = xs.length;
    if (n < 3) return NaN;
    const mu = xs.reduce((a, b) => a + b, 0) / n,
      sd = Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / (n - 1));
    const up = usl !== undefined ? (usl - mu) / (3 * sd) : Infinity,
      lo = lsl !== undefined ? (mu - lsl) / (3 * sd) : Infinity;
    return { mu, sd, cpk: Math.min(up, lo) };
  }
  // inversa de la función de error (aproximación de Giles), para construir muestras normales exactas en las pruebas
  L.phys.erfinv = x => {
    let w = -Math.log((1 - x) * (1 + x)),
      p;
    if (w < 5) {
      w -= 2.5;
      p = 2.81022636e-8;
      [
        3.43273939e-7, -3.5233877e-6, -4.39150654e-6, 0.00021858087, -0.00125372503, -0.00417768164,
        0.246640727, 1.50140941
      ].forEach(c => (p = c + p * w));
    } else {
      w = Math.sqrt(w) - 3;
      p = -0.000200214257;
      [
        0.000100950558, 0.00134934322, -0.00367342844, 0.00573950773, -0.0076224613, 0.00943887047,
        1.00167406, 2.83297682
      ].forEach(c => (p = c + p * w));
    }
    return p * x;
  };
  L.phys.prod = { makeWafer, testWafer, cpk, limits, classify, PRODUCTS };

  /* ---------- estado e interfaz ---------- */
  const S = {
    prod: 'diodo',
    sig: 1,
    grad: 1,
    contam: 0.6,
    defects: 12,
    noise: 1,
    gb: 0,
    seed: 20261,
    par: 0,
    truth: false,
    prober: -1,
    speed: 0,
    real: []
  };
  let W = null,
    cw,
    ch,
    cp,
    lastSum = null;
  const P = () => ({
    sig: S.sig,
    grad: S.grad,
    contam: S.contam,
    defects: S.defects,
    seed: S.seed,
    noise: S.noise,
    gb: S.gb
  });
  function fabricate() {
    W = makeWafer(S.prod, P());
    S.prober = -1;
    lastSum = null;
  }
  function retest() {
    if (!W) return;
    lastSum = testWafer(W, P());
    S.prober = -1;
  }
  function drawWafer(dt) {
    const w = cw.clientWidth;
    if (!w) return;
    const h = Math.min(460, Math.max(320, w * 0.8)),
      { c } = L.fit(cw, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const Rr = Math.min(w, h) * 0.44,
      cx = w / 2,
      cy = h / 2,
      s = (Rr * 2) / W.N;
    const g = c.createRadialGradient(cx - Rr * 0.3, cy - Rr * 0.3, Rr * 0.1, cx, cy, Rr * 1.05);
    g.addColorStop(0, '#dfe7f0');
    g.addColorStop(1, '#9fb2c7');
    c.beginPath();
    c.arc(cx, cy, Rr * 1.03, 0, 7);
    c.fillStyle = g;
    c.fill();
    c.fillStyle = pal.panel;
    c.fillRect(cx - 14, cy + Rr * 1.0, 28, 8); // muesca de orientación
    // animación del probador
    if (S.prober >= 0) {
      S.speed += dt * 60 * 2.2;
      const spec = limits(W.prod, 0, 0),
        test = limits(W.prod, S.gb, S.noise);
      while (S.speed >= 1 && S.prober < W.seq.length) {
        S.speed -= 1;
        const d = W.seq[S.prober];
        d.m = measure(W.prod, d.t, S.noise, rng(W.seed * 7919 + S.prober));
        d.bin = classify(W.prod, d.m, test);
        d.trueBin = classify(W.prod, d.t, spec);
        S.prober++;
      }
      if (S.prober >= W.seq.length) {
        S.prober = -1;
      }
      lastSum = summary(W);
    }
    W.dies.forEach(d => {
      const x = cx + d.x * Rr - s / 2,
        y = cy + d.y * Rr - s / 2;
      c.fillStyle = d.bin === undefined ? 'rgba(80,100,125,.35)' : BINCOL[d.bin];
      c.fillRect(x + 0.6, y + 0.6, s - 1.2, s - 1.2);
      if (S.truth && d.bin !== undefined && (d.bin === 0) !== (d.trueBin === 0)) {
        c.strokeStyle = d.bin === 0 ? '#ff3b30' : '#1e88ff';
        c.lineWidth = 2.5;
        c.strokeRect(x - 0.5, y - 0.5, s + 1, s + 1);
      }
    });
    if (S.prober >= 0 && S.prober < W.seq.length) {
      const d = W.seq[S.prober],
        x = cx + d.x * Rr - s / 2,
        y = cy + d.y * Rr - s / 2;
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.strokeRect(x - 1, y - 1, s + 2, s + 2);
      L.line(c, x + s / 2, y - 40, x + s / 2, y + s / 2, 'rgba(255,255,255,.8)', 1.5);
    }
    L.text(c, `${W.dies.length} dados · oblea ${W.seed}`, 12, h - 12, pal.mut, 12);
  }
  const fmt = (x, d = 3) =>
    !isFinite(x) ? '—' : Math.abs(x) >= 1e4 ? x.toExponential(1) : (+x.toPrecision(d)).toString();
  function readouts() {
    const box = L.$('#prd');
    if (!lastSum) {
      box.innerHTML = '<div><span>Estado</span><b>Oblea sin probar</b></div>';
      return;
    }
    const S2 = lastSum,
      pr = PRODUCTS[S.prod];
    const good = W.dies.filter(d => d.bin !== undefined && !d.m.short && !d.m.open);
    const cps = pr.params.map((p, q) => {
      const xs = good.map(d => (p.log ? Math.log10(d.m[p.k]) : d.m[p.k])),
        sp = { lsl: p.lsl, usl: p.usl };
      return cpk(
        xs,
        p.log && sp.lsl ? Math.log10(sp.lsl) : sp.lsl,
        p.log && sp.usl ? Math.log10(sp.usl) : sp.usl
      );
    });
    box.innerHTML =
      `<div><span>Rendimiento observado (pasan la prueba)</span><b>${(S2.yield * 100).toFixed(1)} %</b></div><div><span>Rendimiento verdadero (solo lo sabe el simulador)</span><b>${(S2.trueYield * 100).toFixed(1)} %</b></div><div><span>Dados probados</span><b>${S2.n} de ${W.dies.length}</b></div>` +
      `<div><span>Escapes (malos que pasaron)</span><b class="${S2.esc ? 'bad' : ''}">${S2.esc}</b></div><div><span>Sobre-rechazo (buenos tirados)</span><b>${S2.over}</b></div>` +
      pr.params
        .map(
          (p, q) =>
            `<div><span>C<sub>pk</sub> observado de ${sub(p.l)}${p.log ? ' (log)' : ''}${p.lsl !== undefined && p.usl !== undefined ? ` · C<sub>p</sub> = ${fmt((p.log ? Math.log10(p.usl) - Math.log10(p.lsl) : p.usl - p.lsl) / (6 * cps[q].sd), 2)}` : ''}</span><b>${fmt(cps[q].cpk, 2)}</b></div>`
        )
        .join('');
  }
  const sub = s => s.replace(/_([A-Za-z0-9()]+)/g, '<sub>$1</sub>');
  function drawHist() {
    const w = ch.clientWidth;
    if (!w || !W) return;
    const h = 260,
      { c } = L.fit(ch, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const p = PRODUCTS[S.prod].params[S.par],
      tr = v => (p.log ? Math.log10(v) : v);
    const vals = W.dies.filter(d => d.bin !== undefined && !d.m.short && !d.m.open).map(d => tr(d.m[p.k]));
    const real =
      S.prod === 'diodo' && p.k === 'VF' ? S.real : S.prod === 'mosfet' && p.k === 'VTH' ? S.real : [];
    const lim = [p.lsl, p.usl].filter(v => v !== undefined).map(tr),
      tl = limits(S.prod, S.gb, S.noise)[S.par],
      tlim = [tl.lsl, tl.usl].filter(v => v !== undefined).map(tr);
    const all = vals.concat(real, lim);
    if (!all.length) {
      L.text(c, 'Prueba la oblea para ver la distribución', w / 2, h / 2, pal.mut, 13, 'center');
      return;
    }
    let lo = Math.min(...all),
      hi = Math.max(...all);
    const pad = (hi - lo) * 0.08 || 0.1;
    lo -= pad;
    hi += pad;
    const x0 = 50,
      x1 = w - 14,
      y0 = h - 40,
      y1 = 16,
      X = v => x0 + ((v - lo) / (hi - lo)) * (x1 - x0),
      nb = 36,
      bw = (hi - lo) / nb;
    const H = new Array(nb).fill(0);
    vals.forEach(v => H[Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / bw)))]++);
    const Hr = new Array(nb).fill(0);
    real.forEach(v => Hr[Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / bw)))]++);
    const mx = Math.max(...H, 1),
      mr = Math.max(...Hr, 1);
    H.forEach((n, k) => {
      const yh = (n / mx) * (y0 - y1);
      c.fillStyle = rgba(pal.cb, 0.75);
      c.fillRect(X(lo + k * bw) + 1, y0 - yh, (x1 - x0) / nb - 2, yh);
    });
    if (real.length)
      Hr.forEach((n, k) => {
        if (!n) return;
        const yh = (n / mr) * (y0 - y1) * 0.6;
        c.strokeStyle = pal.vb;
        c.lineWidth = 2.5;
        c.strokeRect(X(lo + k * bw) + 2, y0 - yh, (x1 - x0) / nb - 4, yh);
      });
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    for (let k = 0; k <= 5; k++) {
      const v = lo + ((hi - lo) * k) / 5;
      L.text(c, p.log ? fmt(10 ** v, 2) : fmt(v, 3), X(v), y0 + 14, pal.mut, 11, 'center');
    }
    L.text(
      c,
      `${p.l} (${p.u})${p.log ? ', escala logarítmica' : ''} · ${p.note}`,
      (x0 + x1) / 2,
      y0 + 32,
      pal.ink,
      12,
      'center',
      600
    );
    const side = v => (X(v) > (x0 + x1) / 2 ? [-4, 'right'] : [4, 'left']); // las etiquetas del límite derecho van a su izquierda
    lim.forEach(v => {
      const [dx, al] = side(v);
      L.line(c, X(v), y1, X(v), y0, pal.vb, 2.5);
      L.text(c, 'hoja de datos', X(v) + dx, y1 + 8, pal.vb, 11, al, 700);
    });
    if (S.gb > 0)
      tlim.forEach(v => {
        const [dx, al] = side(v);
        L.line(c, X(v), y1 + 14, X(v), y0, pal.ink, 1.5, [5, 4]);
        L.text(c, 'límite de prueba', X(v) + dx, y1 + 24, pal.ink, 11, al, 600);
      });
    if (real.length)
      L.text(c, `□ tus ${real.length} mediciones reales`, x0 + 4, y1 + 8, pal.vb, 11, 'left', 700);
  }
  function drawPareto() {
    const w = cp.clientWidth;
    if (!w || !W) return;
    const h = 260,
      { c } = L.fit(cp, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    if (!lastSum) {
      L.text(c, 'Sin resultados todavía', w / 2, h / 2, pal.mut, 13, 'center');
      return;
    }
    const names = PRODUCTS[S.prod].bins,
      b = lastSum.bins,
      mx = Math.max(...b, 1),
      bh = (h - 30) / names.length;
    names.forEach((nm, k) => {
      const y = 14 + k * bh,
        wb = (b[k] / mx) * (w - 200);
      c.fillStyle = BINCOL[k];
      c.fillRect(150, y, Math.max(2, wb), bh - 10);
      L.text(c, `Bin ${k + 1}: ${nm}`, 142, y + (bh - 10) / 2, pal.ink, 12, 'right', 600);
      L.text(c, String(b[k]), 156 + wb, y + (bh - 10) / 2, pal.ink, 12, 'left', 700);
    });
  }
  // lector de mediciones reales: entiende el CSV del trazador (columnas parámetro, valor, unidad) o una lista de números
  function parseReal() {
    const lines = L.$('#prreal')
        .value.split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean),
      want = S.prod === 'diodo' ? /v_?f/i : /v_?gs/i,
      nums = [];
    let msg = '';
    if (lines.length && /[a-zA-Záéíóú]/.test(lines[0]) && /[,;\t]/.test(lines[0])) {
      const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',',
        H = lines[0].split(sep).map(h => h.trim().toLowerCase());
      let iv = H.findIndex(h => h === 'valor');
      const ip = H.findIndex(h => h.startsWith('par')),
        iu = H.findIndex(h => h.startsWith('unidad'));
      if (iv < 0) iv = H.findIndex(h => want.test(h));
      if (iv < 0)
        msg =
          'No encontré una columna «valor» ni una de ' +
          (S.prod === 'diodo' ? 'V_F' : 'V_GS(th)') +
          ' en el encabezado.';
      else
        lines.slice(1).forEach(l => {
          const c = l.split(sep);
          if (ip >= 0 && !want.test(c[ip] || '')) return;
          let v = parseFloat(String(c[iv]).replace(',', '.'));
          const u = iu >= 0 ? (c[iu] || '').trim() : (H[iv].match(/\((m?v)\)/i) || [])[1];
          if (u && /^mv$/i.test(u)) v /= 1000;
          if (isFinite(v)) nums.push(v);
        });
    } else
      lines.forEach(l => {
        const v = parseFloat(l.replace(',', '.'));
        if (isFinite(v)) nums.push(v > 10 ? v / 1000 : v);
      }); // un número por línea; si es mayor que 10 se toma como mV
    S.real = nums.filter(v => v > 0 && v < 10);
    const p = PRODUCTS[S.prod].params[0],
      r = cpk(S.real, p.lsl, p.usl);
    L.$('#prrealout').innerHTML =
      msg ||
      (S.real.length >= 3
        ? `${S.real.length} dispositivos: media ${fmt(r.mu, 4)} ${p.u}, desviación estándar ${fmt(r.sd * 1e3, 3)} m${p.u}, C<sub>pk</sub> observado = ${fmt(r.cpk, 3)} contra la hoja de datos. Con tan pocas piezas, C<sub>pk</sub> es solo una estimación: su incertidumbre es grande.`
        : 'Pega al menos tres valores.');
  }
  L.reg('produccion', {
    init() {
      cw = L.$('#prw');
      ch = L.$('#prh');
      cp = L.$('#prp');
      const setPar = () =>
        L.chips(
          '#prpar',
          PRODUCTS[S.prod].params.map((p, q) => [String(q), sub(p.l)]),
          String(S.par),
          v => {
            S.par = +v;
          }
        );
      L.chips(
        '#prprod',
        Object.entries(PRODUCTS).map(([k, v]) => [k, v.name]),
        S.prod,
        v => {
          S.prod = v;
          S.par = 0;
          setPar();
          fabricate();
          ds();
          L.$('#prrealhint').textContent =
            v === 'diodo'
              ? 'Valores de V_F a 10 mA en volts, uno por línea (o el CSV del trazador en modo lote).'
              : 'Valores de V_GS(th) a 1 mA en volts, uno por línea (o el CSV del trazador en modo lote).';
          parseReal();
        }
      );
      setPar();
      [
        ['#prsig', 'sig', v => '×' + v.toFixed(2)],
        ['#prgrad', 'grad', v => v.toFixed(1)],
        ['#prcont', 'contam', v => v.toFixed(2)],
        ['#prdef', 'defects', v => v + ' partículas'],
        ['#prnoise', 'noise', v => '×' + v.toFixed(1)],
        ['#prgb', 'gb', v => (v ? v.toFixed(1) + ' σ' : 'sin banda')]
      ].forEach(([id, k, f]) =>
        L.range(id, f, v => {
          S[k] = v;
          if (k === 'noise' || k === 'gb') retest();
        })
      );
      L.$('#prnew').addEventListener('click', () => {
        S.seed = Math.floor(Math.random() * 90000) + 10000;
        fabricate();
      });
      L.$('#prfab').addEventListener('click', () => fabricate());
      L.$('#prgo').addEventListener('click', () => {
        if (!W) fabricate();
        W.dies.forEach(d => {
          delete d.bin;
          delete d.m;
        });
        lastSum = null;
        S.prober = 0;
        S.speed = 0;
      });
      L.$('#prnow').addEventListener('click', () => {
        if (!W) fabricate();
        retest();
      });
      L.$('#prtruth').addEventListener('change', e => (S.truth = e.target.checked));
      L.$('#prreal').addEventListener('input', parseReal);
      const ds = () => {
        const pr = PRODUCTS[S.prod];
        L.$('#v-produccion .binleg').innerHTML = pr.bins
          .map((b, k) => `<span><i style="background:${BINCOL[k]}"></i>${sub(b)}</span>`)
          .join(' ');
        L.$('#prds').innerHTML =
          `<b>Límites de la hoja de datos</b> (${pr.ds}): ` +
          pr.params
            .map(
              p =>
                `${sub(p.l)} ${p.lsl !== undefined && p.usl !== undefined ? `entre ${p.lsl} y ${p.usl}` : p.usl !== undefined ? '≤ ' + p.usl : '≥ ' + p.lsl} ${p.u} (${sub(p.note)})`
            )
            .join('; ') +
          '.';
      };
      ds();
      fabricate();
    },
    frame(dt) {
      if (!W) return;
      if (cw.clientWidth) drawWafer(dt);
      readouts();
      drawHist();
      drawPareto();
    }
  });
})();
