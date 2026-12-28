/* Fotolitografía: teoría de formación de imagen de Abbe para una máscara de líneas y espacios.
   La máscara (rejilla de periodo p) difracta la luz en órdenes con sen θ_m = mλ/p; la lente solo recoge los que
   caben en su apertura (|s_i + mλ/p| ≤ NA); la imagen en la oblea es la interferencia de esos órdenes.
   El resist positivo se disuelve donde la intensidad supera el umbral. Iluminación coherente o oblicua (dipolo). */
(function () {
  const L = LAB,
    { pal, rgba } = L;
  // equipos: λ (nm), NA máxima, NA por omisión, años
  const TOOLS = {
    g: { n: 'Línea g (Hg)', l: 436, na: 0.45, na0: 0.4, y: 'años 80' },
    i: { n: 'Línea i (Hg)', l: 365, na: 0.62, na0: 0.57, y: 'años 90' },
    krf: { n: 'KrF', l: 248, na: 0.82, na0: 0.8, y: 'desde 1995' },
    arf: { n: 'ArF en seco', l: 193, na: 0.93, na0: 0.93, y: 'desde 2001' },
    imm: { n: 'ArF de inmersión', l: 193, na: 1.35, na0: 1.35, y: 'desde 2007' },
    euv: { n: 'EUV', l: 13.5, na: 0.33, na0: 0.33, y: 'desde 2019' },
    hna: { n: 'EUV de alta NA', l: 13.5, na: 0.55, na0: 0.55, y: 'desde 2025' }
  };
  const S = { tool: 'arf', NA: 0.93, hp: 130, ill: 'coh', T: 0.3, duty: 0.5 };

  // coeficientes de Fourier de la máscara: espacio transparente de ancho (1 − d)p centrado en x = 0
  const cm = m => {
    const a = 1 - S.duty;
    return m === 0 ? a : Math.sin(Math.PI * m * a) / (Math.PI * m);
  };
  // órdenes que atraviesan la lente para una dirección de iluminación s_i (seno del ángulo)
  const passing = (si, lam, p, NA) => {
    const out = [];
    const M = Math.ceil(((NA + Math.abs(si)) * p) / lam) + 1;
    for (let m = -M; m <= M; m++) if (Math.abs(si + (m * lam) / p) <= NA + 1e-12) out.push(m);
    return out;
  };
  function dirs(lam, p, NA) {
    return S.ill === 'obl' ? [Math.min(NA, lam / (2 * p)), -Math.min(NA, lam / (2 * p))] : [0];
  }
  // intensidad en la oblea (normalizada: campo abierto = 1), suma incoherente sobre las direcciones de iluminación
  function intensity(x, lam, p, NA) {
    const D = dirs(lam, p, NA);
    let I = 0;
    for (const si of D) {
      let re = 0,
        im = 0;
      for (const m of passing(si, lam, p, NA)) {
        const c = cm(m),
          ph = (2 * Math.PI * m * x) / p;
        re += c * Math.cos(ph);
        im += c * Math.sin(ph);
      }
      I += re * re + im * im;
    }
    return I / D.length;
  }
  L.phys.lito = { intensity, passing, cm, set: o => Object.assign(S, o), S };

  let cv1, cv2;
  function tool() {
    return TOOLS[S.tool];
  }
  function analyze() {
    const t = tool(),
      lam = t.l,
      p = 2 * S.hp,
      NA = S.NA,
      N = 400,
      xs = [],
      Is = [];
    for (let k = 0; k <= N; k++) {
      const x = -p + (2 * p * k) / N;
      xs.push(x);
      Is.push(intensity(x, lam, p, NA));
    }
    const Imax = Math.max(...Is),
      Imin = Math.min(...Is),
      C = (Imax - Imin) / (Imax + Imin || 1);
    // ancho impreso del espacio (donde I ≥ umbral) en el periodo central
    let w = 0;
    for (let k = 0; k < N; k++) {
      const x = xs[k];
      if (Math.abs(x) <= p / 2 && Is[k] >= S.T) w += (2 * p) / N;
    }
    const ords = passing(dirs(lam, p, NA)[0], lam, p, NA),
      prints = C > 0.25 && Imax >= S.T && Imin < S.T;
    return { lam, p, NA, xs, Is, Imax, Imin, C, w, ords, prints, k1: (S.hp * NA) / lam };
  }

  function drawOptics(A) {
    const w = cv1.clientWidth,
      h = 358,
      { c } = L.fit(cv1, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const cx = w / 2,
      yS = 24,
      yM = 78,
      yL = 200,
      yW = 296,
      R = Math.min(w * 0.36, 230),
      lam = A.lam,
      p = A.p;
    // fuente y luz incidente
    L.text(c, `${tool().n} · λ = ${lam} nm`, cx, yS - 8, pal.ink, 13, 'center', 700);
    const D = dirs(lam, p, A.NA);
    D.forEach(si => {
      for (let k = -3; k <= 3; k++) {
        const x0 = cx + k * 24 - si * 60;
        L.line(c, x0, yS + 4, x0 + (si * 60 * (yM - yS - 4)) / 60, yM - 4, 'rgba(150,90,220,.45)', 1.5);
      }
    });
    // máscara: rejilla de cromo
    const per = Math.max(10, Math.min(46, 6000 / p)),
      lw = per * S.duty;
    c.fillStyle = 'rgba(180,200,220,.35)';
    c.fillRect(cx - R, yM - 6, 2 * R, 12);
    for (let x = cx - R + (per - lw) / 2; x < cx + R - lw; x += per) {
      c.fillStyle = '#5b6372';
      c.fillRect(x, yM - 6, lw, 12);
    }
    L.text(c, 'máscara (líneas de cromo)', cx - R, yM - 16, pal.mut, 12, 'left');
    // órdenes de difracción desde el centro de la máscara
    const shown = [];
    for (const si of D)
      for (let m = -4; m <= 4; m++) {
        const s = si + (m * lam) / p;
        if (Math.abs(s) >= 1) continue;
        shown.push({ m, s, ok: Math.abs(s) <= A.NA + 1e-12 });
      }
    const vis = s => Math.max(-1, Math.min(1, s / Math.max(A.NA * 1.6, 0.35))); // escala visual de ángulos
    shown.forEach(o => {
      const x1 = cx + vis(o.s) * R * 1.05;
      L.line(
        c,
        cx,
        yM + 6,
        x1,
        yL - 12,
        o.ok ? 'rgba(150,90,220,.85)' : 'rgba(150,90,220,.25)',
        o.ok ? 2.2 : 1.4,
        o.ok ? null : [4, 4]
      );
      if (S.ill === 'coh' && (shown.length <= 7 || Math.abs(o.m) <= 1))
        L.text(c, (o.m > 0 ? '+' : '') + o.m, x1, yL - 24, o.ok ? pal.ink : pal.mut, 11, 'center', 700);
    });
    // lente con su apertura
    const ap = vis(A.NA) * R * 1.05;
    c.fillStyle = 'rgba(90,162,230,.18)';
    c.beginPath();
    c.ellipse(cx, yL, R * 1.12, 12, 0, 0, 7);
    c.fill();
    c.fillStyle = 'rgba(90,162,230,.45)';
    c.fillRect(cx - ap, yL - 4, 2 * ap, 8);
    c.fillStyle = '#5b6372';
    c.fillRect(cx - R * 1.12, yL - 3, R * 1.12 - ap, 6);
    c.fillRect(cx + ap, yL - 3, R * 1.12 - ap, 6);
    L.text(c, `lente: apertura NA = ${A.NA.toFixed(2)}`, cx + R * 1.12, yL + 22, pal.cb, 12, 'right', 700);
    // convergencia sobre la oblea
    shown
      .filter(o => o.ok)
      .forEach(o => {
        const x1 = cx + vis(o.s) * R * 1.05;
        L.line(c, Math.max(cx - ap, Math.min(cx + ap, x1)), yL + 6, cx, yW - 14, 'rgba(150,90,220,.7)', 1.8);
      });
    if (S.tool === 'imm') {
      c.fillStyle = 'rgba(90,162,230,.22)';
      c.fillRect(cx - 70, yL + 8, 140, yW - yL - 20);
      L.text(c, 'agua (n = 1.44)', cx + 76, yW - 34, pal.cb, 11, 'left');
    }
    c.fillStyle = '#c9a227';
    c.fillRect(cx - R, yW - 12, 2 * R, 6);
    c.fillStyle = '#8a93a3';
    c.fillRect(cx - R, yW - 6, 2 * R, 10);
    L.text(c, 'oblea con resist', cx - R, yW + 14, pal.mut, 12, 'left');
    const nOk = A.ords.length;
    L.text(
      c,
      nOk <= 1
        ? 'Solo pasa el orden 0: la lente no recibe información del patrón'
        : S.ill === 'obl'
          ? 'Por cada dirección de luz pasan el orden 0 y uno de los ±1: interfieren'
          : nOk > 5
            ? `Pasan ${nOk} órdenes: la imagen copia muy bien la máscara`
            : `Pasan ${nOk} órdenes (${A.ords.join(', ')}): interfieren y forman la imagen`,
      cx,
      h - 8,
      nOk <= 1 ? pal.vb : pal.ink,
      13,
      'center',
      600
    );
  }

  function drawImage(A) {
    const w = cv2.clientWidth,
      h = 300,
      { c } = L.fit(cv2, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 22,
      x1 = w - 16,
      yM0 = 22,
      yI0 = 64,
      yI1 = 196,
      yR0 = 232,
      yR1 = 262,
      p = A.p,
      X = x => x0 + ((x + p) / (2 * p)) * (x1 - x0),
      top = Math.max(1.2, A.Imax * 1.1),
      Y = I => yI1 - (I / top) * (yI1 - yI0);
    // máscara de referencia
    for (let k = -1; k <= 1; k++) {
      const a = X(k * p - p / 2 + ((1 - S.duty) * p) / 2),
        b = X(k * p + p / 2 - ((1 - S.duty) * p) / 2);
      c.fillStyle = '#5b6372';
      c.fillRect(Math.max(x0, a), yM0, Math.min(x1, b) - Math.max(x0, a), 14);
    }
    L.text(c, 'máscara', x0, yM0 - 10, pal.mut, 11, 'left', 600);
    // ejes de intensidad
    L.line(c, x0, yI1, x1, yI1, pal.mut, 1);
    L.line(c, x0, yI0, x0, yI1, pal.mut, 1);
    L.text(c, 'intensidad en la oblea', x0, yI0 - 14, pal.mut, 11, 'left', 600);
    L.text(c, '1', x0 - 4, Y(1), pal.mut, 11, 'right');
    L.text(c, '0', x0 - 4, yI1, pal.mut, 11, 'right');
    c.beginPath();
    A.xs.forEach((x, k) => {
      const px = X(x),
        py = Y(A.Is[k]);
      k ? c.lineTo(px, py) : c.moveTo(px, py);
    });
    c.strokeStyle = 'rgb(150,90,220)';
    c.lineWidth = 2.5;
    c.stroke();
    c.lineTo(X(p), yI1);
    c.lineTo(X(-p), yI1);
    c.closePath();
    c.fillStyle = 'rgba(150,90,220,.12)';
    c.fill();
    L.line(c, x0, Y(S.T), x1, Y(S.T), pal.vb, 1.5, [6, 4]);
    L.text(c, 'umbral del resist', x1 - 4, Y(S.T) - 9, pal.vb, 11, 'right', 600);
    // resist revelado (positivo): queda donde I < umbral
    c.fillStyle = '#8a93a3';
    c.fillRect(x0, yR1, x1 - x0, 12);
    let run = null;
    const N = A.xs.length;
    for (let k = 0; k < N; k++) {
      const keep = A.Is[k] < S.T;
      if (keep && run === null) run = k;
      if ((!keep || k === N - 1) && run !== null) {
        c.fillStyle = '#c9a227';
        c.fillRect(X(A.xs[run]), yR0, X(A.xs[k]) - X(A.xs[run]), yR1 - yR0);
        run = null;
      }
    }
    L.text(c, 'resist después de revelar', x0, yR0 - 12, pal.mut, 11, 'left', 600);
    L.text(c, 'posición en la oblea (dos periodos)', (x0 + x1) / 2, h - 12, pal.mut, 12, 'center');
  }

  function readouts(A) {
    const r = L.$('#lir'),
      v = L.$('#liv');
    if (!r) return;
    const target = (1 - S.duty) * A.p;
    r.innerHTML = `<div><span>Medio periodo (lo que se quiere imprimir)</span><b>${S.hp.toFixed(S.hp < 20 ? 1 : 0)} nm</b></div><div><span>Factor k₁ = medio periodo · NA / λ</span><b>${A.k1.toFixed(2)}</b></div><div><span>Órdenes que pasan</span><b>${A.ords.length}</b></div><div><span>Contraste de la imagen</span><b>${(A.C * 100).toFixed(0)} %</b></div><div><span>Espacio impreso / diseño</span><b>${A.prints ? A.w.toFixed(0) + ' / ' + target.toFixed(0) + ' nm' : '—'}</b></div><div><span>Mínimo con esta luz</span><b>${((0.25 * A.lam) / A.NA).toFixed(1)} nm (k₁ = 0.25)</b></div>`;
    v.className = 'verdict ' + (A.prints ? 'ok' : 'bad');
    v.innerHTML = A.prints
      ? A.k1 < 0.5 && S.ill === 'obl'
        ? `Se imprime gracias a la iluminación oblicua: con luz recta, el límite es k₁ = 0.5 (${((0.5 * A.lam) / A.NA).toFixed(0)} nm).`
        : `Se imprime. Contraste de ${(A.C * 100).toFixed(0)} %; ${A.C < 0.6 ? 'bajo: un pequeño error de dosis cambia mucho el ancho impreso.' : 'suficiente para un proceso estable.'}`
      : A.ords.length <= 1
        ? 'No se imprime: el patrón es más fino de lo que esta lente puede resolver. Prueba una λ menor, más NA o iluminación oblicua.'
        : 'La imagen existe, pero el umbral del resist no la separa: ajusta la dosis (umbral) para que corte la curva.';
  }

  function draw() {
    if (!cv1 || !cv1.clientWidth) return;
    const A = analyze();
    drawOptics(A);
    drawImage(A);
    readouts(A);
  }

  L.sub('industria', {
    init() {
      cv1 = L.$('#lic1');
      cv2 = L.$('#lic2');
      if (!cv1) return;
      const setTool = k => {
        S.tool = k;
        const t = tool(),
          r = L.$('#liNA');
        r.max = t.na;
        r.min = Math.min(0.2, t.na);
        S.NA = t.na0;
        r.value = S.NA;
        r.dispatchEvent(new Event('input'));
        L.$('#lit').textContent = `${t.n}: λ = ${t.l} nm, NA hasta ${t.na}, ${t.y}.`;
        draw();
      };
      L.chips(
        '#litool',
        Object.entries(TOOLS).map(([k, t]) => [k, t.n.replace(' (Hg)', '')]),
        S.tool,
        setTool
      );
      L.chips(
        '#liill',
        [
          ['coh', 'Recta (coherente)'],
          ['obl', 'Oblicua (dipolo)']
        ],
        S.ill,
        v => {
          S.ill = v;
          draw();
        }
      );
      L.range(
        '#liNA',
        v => v.toFixed(2),
        v => {
          S.NA = v;
          draw();
        }
      );
      L.range(
        '#lihp',
        v => {
          const hp = Math.pow(10, v);
          return (hp < 20 ? hp.toFixed(1) : hp.toFixed(0)) + ' nm';
        },
        v => {
          S.hp = Math.pow(10, v);
          draw();
        }
      );
      L.range(
        '#liT',
        v => (v * 100).toFixed(0) + ' %',
        v => {
          S.T = v;
          draw();
        }
      );
      setTool(S.tool);
    },
    frame() {
      if (cv1 && cv1.clientWidth && (cv1._w !== cv1.clientWidth || cv1._dirty !== false)) {
        cv1._dirty = false;
        draw();
      }
    }
  });
})();
