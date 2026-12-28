(() => {
  const L = LAB,
    { pal, rgba } = L;
  // profundidad de absorción aproximada (µm) contra λ (nm)
  const SI = [
    [300, 0.008],
    [400, 0.1],
    [500, 0.9],
    [600, 2.4],
    [700, 5.4],
    [800, 12],
    [900, 33],
    [1000, 156],
    [1100, 3000]
  ];
  const interp = (T, x) => {
    if (x <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++)
      if (x <= T[i][0]) {
        const [a, A] = T[i - 1],
          [b, B] = T[i];
        return Math.exp(Math.log(A) + ((Math.log(B) - Math.log(A)) * (x - a)) / (b - a));
      }
    return Infinity;
  };
  const DET = {
    Ge: {
      n: 'Germanio',
      Eg: 0.66,
      col: '#7d8fa6',
      d: l => (l < 1550 ? 0.6 : l < 1880 ? 0.6 * Math.exp((l - 1550) / 90) : Infinity)
    },
    Si: { n: 'Silicio', Eg: 1.12, col: '#8a93a3', d: l => (l < 1107 ? interp(SI, l) : Infinity) },
    GaAs: { n: 'GaAs', Eg: 1.42, col: '#6d5bd0', d: l => (l < 873 ? 0.8 : Infinity) },
    GaN: { n: 'GaN', Eg: 3.4, col: '#c9a227', d: l => (l < 365 ? 0.12 : Infinity) }
  };
  const LED = {
    GaAs: { n: 'GaAs (infrarrojo)', Eg: 1.42, dir: true },
    AlGaAs: { n: 'AlGaAs (rojo)', Eg: 1.88, dir: true },
    GaAsP: { n: 'GaAsP (naranja)', Eg: 2.03, dir: true },
    AlInGaP: { n: 'AlInGaP (ámbar)', Eg: 2.1, dir: true },
    InGaNg: { n: 'InGaN (verde)', Eg: 2.36, dir: true },
    InGaNb: { n: 'InGaN (azul)', Eg: 2.76, dir: true },
    GaN: { n: 'GaN (ultravioleta)', Eg: 3.4, dir: true },
    Si: { n: 'Silicio (gap indirecto)', Eg: 1.12, dir: false }
  };
  const TH = 20; // espesor de la placa, µm
  const S = {
    G: 1000,
    R: 0.15,
    sp: [],
    mode: 'det',
    dm: 'Si',
    lm: 'InGaNb',
    lam: 650,
    I: 0.5,
    ph: [],
    pr: [],
    hits: 0,
    abs: 0,
    glow: 0,
    heat: []
  };
  let cv, cs;
  function color(l, a = 1) {
    return l < 380 || l > 780 ? rgba(pal.mut, a) : L.wl2rgb(l, a);
  }
  function drawDet(dt) {
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h),
      M = DET[S.dm];
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const sx0 = w * 0.42,
      sx1 = w * 0.78,
      sy0 = 70,
      sy1 = h - 70,
      lx = 50,
      ly = h / 2;
    // lámpara
    const g = c.createRadialGradient(lx, ly, 2, lx, ly, 60);
    g.addColorStop(0, color(S.lam, 0.9));
    g.addColorStop(1, color(S.lam, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(lx, ly, 60, 0, 7);
    c.fill();
    L.dot(c, lx, ly, 16, color(S.lam), pal.ink, 2);
    L.text(c, 'fuente', lx, ly + 34, pal.ink, 13, 'center', 600);
    // placa y electrodos
    c.fillStyle = rgba(M.col, 0.35);
    c.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
    c.strokeStyle = M.col;
    c.lineWidth = 2;
    c.strokeRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
    c.fillStyle = pal.ink;
    c.fillRect(sx0, sy0 - 10, sx1 - sx0, 10);
    c.fillRect(sx0, sy1, sx1 - sx0, 10);
    L.text(c, '+', sx1 + 10, sy0 - 5, pal.ink, 16, 'left', 700);
    L.text(c, '−', sx1 + 10, sy1 + 5, pal.ink, 16, 'left', 700);
    L.text(c, M.n + ', ' + TH + ' µm de espesor', (sx0 + sx1) / 2, sy1 + 28, pal.ink, 13, 'center', 600);
    c.fillStyle = rgba(pal.ink, 0.12);
    c.fillRect(w - 26, sy0, 14, sy1 - sy0);
    L.text(c, 'pantalla', w - 6, sy0 - 14, pal.mut, 12, 'right');
    // fotones
    if (Math.random() < dt * 14)
      S.ph.push({ x: lx + 18, y: ly + (Math.random() - 0.5) * 120, st: 0, dx: null });
    const dep = M.d(S.lam),
      v = 190;
    S.ph = S.ph.filter(p => {
      p.x += v * dt;
      if (p.dx === null && p.x > sx0) {
        const z = -Math.log(Math.random()) * dep;
        p.dx = z < TH ? sx0 + (z / TH) * (sx1 - sx0) : Infinity;
        S.hits++;
        if (p.dx !== Infinity) S.abs++;
      }
      if (p.dx !== null && p.dx !== Infinity && p.x >= p.dx) {
        S.pr.push({ x: p.dx, y: p.y, ey: p.y, hy: p.y, t: 0 });
        return false;
      }
      if (p.x > w - 26) return false;
      c.beginPath();
      for (let q = 0; q <= 12; q++) {
        const xx = p.x - 24 + q * 2;
        c.lineTo(xx, p.y + Math.sin(xx * 0.5) * 4);
      }
      c.strokeStyle = color(S.lam);
      c.lineWidth = 2.5;
      c.stroke();
      return true;
    });
    // pares que se separan hacia los electrodos
    S.pr = S.pr.filter(p => {
      p.t += dt;
      p.ey -= 120 * dt;
      p.hy += 90 * dt;
      if (p.ey > sy0) L.dot(c, p.x, p.ey, 4.5, pal.cb);
      if (p.hy < sy1) L.dot(c, p.x, p.hy, 4.5, pal.panel, pal.vb, 2);
      if (p.t < 0.25) L.dot(c, p.x, p.y, 6 + p.t * 40, null, rgba('rgb(224,168,0)', 1 - p.t / 0.25), 2);
      return p.ey > sy0 || p.hy < sy1;
    });
    const E = CONST.hc / S.lam,
      frac = isFinite(dep) ? 1 - Math.exp(-TH / dep) : 0;
    L.text(c, 'fotón de ' + E.toFixed(2) + ' eV', lx + 30, 24, pal.ink, 14, 'left', 700);
    L.text(
      c,
      E >= M.Eg ? 'energía mayor que el gap: puede crear un par' : 'energía menor que el gap: atraviesa',
      lx + 30,
      44,
      E >= M.Eg ? pal.cb : pal.vb,
      13,
      'left',
      600
    );
    const $ = L.$;
    $('#rz-e').textContent = E.toFixed(2) + ' eV';
    $('#rz-g').textContent = M.Eg.toFixed(2) + ' eV';
    $('#rz-c').textContent = Math.round(CONST.hc / M.Eg) + ' nm';
    $('#rz-d').textContent = isFinite(dep)
      ? (dep < 1 ? dep.toFixed(2) : dep < 100 ? dep.toFixed(1) : Math.round(dep)) + ' µm'
      : 'no absorbe';
    $('#rz-a').textContent = Math.round(frac * 100) + ' %';
    $('#rz-s').textContent = S.hits ? Math.round((S.abs / S.hits) * 100) + ' % de ' + S.hits : '—';
  }
  function drawLed(dt) {
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h),
      M = LED[S.lm],
      lam = CONST.hc / M.Eg;
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 24,
      x1 = w * 0.6,
      y0 = 120,
      y1 = h - 60,
      xj = (x0 + x1) / 2;
    c.fillStyle = pal.vbf;
    c.fillRect(x0, y0, xj - x0, y1 - y0);
    c.fillStyle = pal.cbf;
    c.fillRect(xj, y0, x1 - xj, y1 - y0);
    L.text(c, 'p', x0 + 10, y0 + 16, pal.vb, 16, 'left', 700);
    L.text(c, 'n', x1 - 10, y0 + 16, pal.cb, 16, 'right', 700);
    L.text(c, 'unión', xj, y1 + 16, pal.mut, 13, 'center');
    // inyección de portadores
    if (Math.random() < dt * 30 * S.I) {
      const y = y0 + 10 + Math.random() * (y1 - y0 - 20);
      S.ph.push({ k: 'e', x: x1, y, tx: xj + 4 + Math.random() * 10 });
      S.ph.push({ k: 'h', x: x0, y: y + (Math.random() - 0.5) * 20, tx: xj - 4 - Math.random() * 10 });
    }
    const keep = [];
    S.ph.forEach(p => {
      if (p.k === 'e' || p.k === 'h') {
        const d = p.k === 'e' ? -1 : 1;
        p.x += d * 120 * dt;
        p.y += (Math.random() - 0.5) * 2;
        if ((d < 0 && p.x <= p.tx) || (d > 0 && p.x >= p.tx)) {
          if (p.k === 'e') {
            const em = M.dir ? Math.random() < 0.9 : Math.random() < 0.02;
            if (em) {
              const th = Math.random() * 6.283,
                l = CONST.hc / (M.Eg + CONST.VT * (0.5 + Math.random() * 1.5));
              keep.push({ k: 'p', x: p.x, y: p.y, vx: Math.cos(th) * 220, vy: Math.sin(th) * 220, l });
              S.glow = Math.min(1, S.glow + 0.06);
            } else S.heat.push({ x: p.x, y: p.y, t: 0 });
          }
          return;
        }
        if (p.k === 'e') L.dot(c, p.x, p.y, 4, pal.cb);
        else L.dot(c, p.x, p.y, 4, pal.panel, pal.vb, 2);
        keep.push(p);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) return;
        c.beginPath();
        for (let q = 0; q <= 8; q++) {
          const u = q / 8;
          c.lineTo(
            p.x - p.vx * 0.05 * u + (Math.sin(u * 12) * 3 * -p.vy) / 220,
            p.y - p.vy * 0.05 * u + (Math.sin(u * 12) * 3 * p.vx) / 220
          );
        }
        c.strokeStyle = color(p.l);
        c.lineWidth = 2.5;
        c.stroke();
        keep.push(p);
      }
    });
    S.ph = keep;
    S.heat = S.heat.filter(q => {
      q.t += dt;
      c.beginPath();
      for (let k = 0; k <= 10; k++) c.lineTo(q.x - 10 + k * 2, q.y - q.t * 30 + (k % 2 ? -3 : 3));
      c.strokeStyle = rgba(pal.mut, 1 - q.t);
      c.lineWidth = 1.5;
      c.stroke();
      return q.t < 1;
    });
    S.glow *= Math.exp(-dt * 1.5);
    // dibujo del LED encapsulado
    const cx = w * 0.82,
      cy = 150,
      R = Math.min(70, w * 0.12);
    const gl = c.createRadialGradient(cx, cy, 4, cx, cy, R * 2.6);
    gl.addColorStop(0, color(lam, 0.85 * S.glow));
    gl.addColorStop(1, color(lam, 0));
    c.fillStyle = gl;
    c.beginPath();
    c.arc(cx, cy, R * 2.6, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(cx - R, cy + R * 0.9);
    c.lineTo(cx - R, cy);
    c.arc(cx, cy, R, Math.PI, 0);
    c.lineTo(cx + R, cy + R * 0.9);
    c.closePath();
    c.fillStyle = color(lam, 0.25 + 0.5 * S.glow);
    c.fill();
    c.strokeStyle = rgba(pal.ink, 0.5);
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = rgba(pal.ink, 0.6);
    c.fillRect(cx - R - 8, cy + R * 0.9, 2 * R + 16, 10);
    L.line(c, cx - R * 0.4, cy + R * 0.9 + 10, cx - R * 0.4, h - 30, pal.mut, 4);
    L.line(c, cx + R * 0.4, cy + R * 0.9 + 10, cx + R * 0.4, h - 50, pal.mut, 4);
    L.dot(c, cx, cy + R * 0.3, 5, color(lam, 0.9));
    L.text(c, M.n, cx, h - 14, pal.ink, 13, 'center', 600);
    const $ = L.$;
    $('#rz-e').textContent = M.Eg.toFixed(2) + ' eV';
    $('#rz-g').textContent = Math.round(lam) + ' nm';
    $('#rz-c').textContent = lam < 380 ? 'ultravioleta' : lam > 780 ? 'infrarrojo' : 'visible';
    $('#rz-d').textContent = M.dir ? 'directo' : 'indirecto';
    $('#rz-a').textContent = M.dir ? 'alta' : 'muy baja';
    $('#rz-s').textContent = ((2.355 * CONST.VT * 1.8 * lam * lam) / CONST.hc).toFixed(0) + ' nm';
  }
  /* ---------- celda solar ---------- */
  const VT = CONST.VT,
    I0 = 1e-10,
    AREA = 100;
  const IL = () => (0.035 * AREA * S.G) / 1000,
    Icell = V => IL() - I0 * (Math.exp(V / VT) - 1),
    Voc = () => (IL() > 0 ? VT * Math.log(IL() / I0 + 1) : 0);
  L.phys.solar = G => {
    const il = (0.035 * AREA * G) / 1000,
      f = V => il - I0 * (Math.exp(V / VT) - 1),
      voc = VT * Math.log(il / I0 + 1);
    let best = { P: 0 };
    for (let k = 0; k <= 4000; k++) {
      const V = (voc * k) / 4000,
        P = V * f(V);
      if (P > best.P) best = { P, V, I: f(V) };
    }
    return { IL: il, Voc: voc, Icell: f, mpp: best, I0, VT };
  };
  function opPoint() {
    let lo = 0,
      hi = Math.max(Voc(), 1e-6);
    for (let k = 0; k < 60; k++) {
      const m = (lo + hi) / 2;
      if (Icell(m) > m / S.R) lo = m;
      else hi = m;
    }
    const V = (lo + hi) / 2;
    return { V, I: Math.max(0, Icell(V)) };
  }
  function mpp() {
    let best = { P: 0, V: 0, I: 0 };
    const vo = Voc();
    for (let k = 0; k <= 400; k++) {
      const V = (vo * k) / 400,
        I = Icell(V),
        P = V * I;
      if (P > best.P) best = { P, V, I };
    }
    return best;
  }
  function drawSol(dt) {
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h),
      op = opPoint(),
      mp = mpp();
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 40,
      x1 = w * 0.62,
      yt = 120,
      yj = 160,
      yb = 290;
    const g = c.createRadialGradient(x1 * 0.5, 0, 10, x1 * 0.5, 0, 140);
    g.addColorStop(0, `rgba(255,205,60,${0.25 + (0.7 * S.G) / 1000})`);
    g.addColorStop(1, 'rgba(255,205,60,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, x1 + 60, yt);
    c.fillStyle = pal.cbf;
    c.fillRect(x0, yt, x1 - x0, yj - yt);
    c.fillStyle = pal.vbf;
    c.fillRect(x0, yj, x1 - x0, yb - yj);
    for (let x = x0 + 20; x < x1; x += 46) {
      c.fillStyle = '#c9ced8';
      c.fillRect(x, yt - 6, 8, 6);
    }
    c.fillStyle = '#8b95a5';
    c.fillRect(x0, yb, x1 - x0, 8);
    L.text(c, 'emisor n (delgado)', x1 - 8, yt + 16, pal.cb, 12, 'right', 700);
    L.text(c, 'base p', x1 - 8, yb - 14, pal.vb, 12, 'right', 700);
    L.line(c, x0, yj, x1, yj, rgba(pal.ink, 0.4), 1, [4, 4]);
    L.text(c, 'unión: el campo separa los pares', x0 + 6, yj + 12, pal.ink, 12, 'left', 600);
    if (Math.random() < (dt * 25 * S.G) / 1000) {
      const x = x0 + 20 + Math.random() * (x1 - x0 - 40);
      S.sp.push({ x, y: yt + 20 + Math.random() * (yb - yt - 50), t: 0, p: 0 });
    }
    S.sp = S.sp.filter(p => {
      p.t += dt;
      if (p.t < 0.3) {
        const yy = yt * (p.t / 0.3);
        c.beginPath();
        for (let k = 0; k < 8; k++) c.lineTo(p.x + Math.sin(k * 1.5) * 3, yy - k * 4);
        c.strokeStyle = '#e0a800';
        c.lineWidth = 2;
        c.stroke();
        return true;
      }
      const u = p.t - 0.3;
      L.dot(c, p.x, Math.max(yt + 4, p.y - u * 160), 3.6, pal.cb);
      L.dot(c, p.x, Math.min(yb - 4, p.y + u * 120), 3.6, pal.panel, pal.vb, 1.8);
      return u < 1;
    });
    // circuito y carga
    const rx = w * 0.82;
    L.line(c, x1 - 10, yt - 6, x1 - 10, 60, pal.ink, 2);
    L.line(c, x1 - 10, 60, rx, 60, pal.ink, 2);
    L.line(c, rx, 60, rx, 160, pal.ink, 2);
    c.beginPath();
    for (let k = 0; k <= 8; k++) c.lineTo(rx + (k % 2 ? 10 : -10) * (k && k < 8 ? 1 : 0), 160 + k * 9);
    c.strokeStyle = pal.ink;
    c.lineWidth = 2;
    c.stroke();
    L.line(c, rx, 232, rx, yb + 30, pal.ink, 2);
    L.line(c, rx, yb + 30, x1 - 10, yb + 30, pal.ink, 2);
    L.line(c, x1 - 10, yb + 30, x1 - 10, yb + 8, pal.ink, 2);
    L.text(c, 'carga ' + S.R.toFixed(2) + ' Ω', rx + 16, 196, pal.ink, 13, 'left', 700);
    const n = Math.round(L.clamp(op.I * 3, 0, 12));
    for (let k = 0; k < n; k++) {
      const u = ((S.cl = (S.cl || 0) + dt * 0.02 * op.I) + k / Math.max(n, 1)) % 1;
      L.dot(c, x1 - 10 + (rx - x1 + 10) * Math.min(1, u * 2.2), 60, 3, pal.vb);
    }
    L.text(c, 'Irradiancia ' + S.G + ' W/m²', 12, 20, pal.ink, 13, 'left', 700);
    const $ = L.$;
    $('#rz-e').textContent = IL().toFixed(2) + ' A';
    $('#rz-g').textContent = Voc().toFixed(3) + ' V';
    $('#rz-c').textContent = op.V.toFixed(3) + ' V · ' + op.I.toFixed(2) + ' A';
    $('#rz-d').textContent = (op.V * op.I).toFixed(2) + ' W';
    $('#rz-a').textContent = mp.P.toFixed(2) + ' W (R = ' + (mp.V / Math.max(mp.I, 1e-9)).toFixed(3) + ' Ω)';
    $('#rz-s').textContent =
      S.G > 0
        ? ((mp.P / (S.G * AREA * 1e-4)) * 100).toFixed(1) +
          ' % · FF ' +
          (mp.P / (Voc() * IL()) || 0).toFixed(2)
        : '—';
  }
  function solG() {
    const w = cs.clientWidth,
      h = 240,
      { c } = L.fit(cs, h),
      op = opPoint(),
      mp = mpp();
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 54,
      x1 = w - 54,
      y0 = h - 34,
      y1 = 14,
      Vm = 0.75,
      Im = 3.9,
      Pm = 2.4,
      X = v => x0 + (v / Vm) * (x1 - x0),
      Y = i => y0 - (i / Im) * (y0 - y1),
      Yp = p => y0 - (p / Pm) * (y0 - y1);
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y1, x0, y0, pal.mut, 1);
    L.line(c, x1, y1, x1, y0, pal.mut, 1);
    [0, 0.2, 0.4, 0.6].forEach(v => L.text(c, v.toFixed(1), X(v), y0 + 12, pal.mut, 11, 'center'));
    [0, 1, 2, 3].forEach(i => L.text(c, String(i), x0 - 6, Y(i), pal.cb, 11, 'right'));
    [0, 1, 2].forEach(p => L.text(c, String(p), x1 + 6, Yp(p), pal.vb, 11, 'left'));
    L.text(c, 'I (A)', x0 + 4, y1 + 2, pal.cb, 12, 'left', 700);
    L.text(c, 'P (W)', x1 - 4, y1 + 2, pal.vb, 12, 'right', 700);
    L.text(c, 'V (V)', (x0 + x1) / 2, y0 + 26, pal.mut, 12, 'center');
    c.beginPath();
    for (let k = 0; k <= 300; k++) {
      const v = (Vm * k) / 300,
        i = Icell(v);
      if (i < 0) break;
      c.lineTo(X(v), Y(i));
    }
    c.strokeStyle = pal.cb;
    c.lineWidth = 2.5;
    c.stroke();
    c.beginPath();
    for (let k = 0; k <= 300; k++) {
      const v = (Vm * k) / 300,
        i = Icell(v);
      if (i < 0) break;
      c.lineTo(X(v), Yp(v * i));
    }
    c.strokeStyle = pal.vb;
    c.lineWidth = 2;
    c.setLineDash([6, 4]);
    c.stroke();
    c.setLineDash([]);
    L.line(
      c,
      X(0),
      Y(0),
      X(Math.min(Vm, Im * S.R)),
      Y(Math.min(Im, Vm / S.R)),
      rgba(pal.ink, 0.5),
      1.5,
      [3, 4]
    );
    L.dot(c, X(mp.V), Yp(mp.P), 6, pal.vb, pal.panel, 2);
    L.text(c, 'máxima potencia', X(mp.V) - 10, Yp(mp.P) + 16, pal.vb, 12, 'right', 700);
    L.dot(c, X(op.V), Y(op.I), 7, pal.ink, pal.panel, 2);
    L.text(c, 'tu punto de operación', X(op.V) - 10, Y(op.I) - 14, pal.ink, 12, 'right', 600);
  }
  function drawSpec() {
    if (S.mode === 'sol') return solG();
    const w = cs.clientWidth,
      h = 110,
      { c } = L.fit(cs, h),
      x0 = 10,
      x1 = w - 10,
      l0 = 250,
      l1 = 1900,
      X = l => x0 + ((l - l0) / (l1 - l0)) * (x1 - x0),
      y0 = 34,
      y1 = 64;
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    for (let x = x0; x < x1; x++) {
      const l = l0 + ((x - x0) / (x1 - x0)) * (l1 - l0);
      c.fillStyle = l < 380 || l > 780 ? rgba(pal.mut, 0.25) : L.wl2rgb(l);
      c.fillRect(x, y0, 1.5, y1 - y0);
    }
    L.text(c, 'UV', X(310), y0 + 15, pal.ink, 12, 'center', 600);
    L.text(c, 'infrarrojo', X(1300), y0 + 15, pal.ink, 12, 'center', 600);
    [400, 600, 800, 1000, 1200, 1400, 1600, 1800].forEach(l =>
      L.text(c, l + '', X(l), y1 + 12, pal.mut, 12, 'center')
    );
    L.text(c, 'longitud de onda (nm)', x1, h - 10, pal.mut, 12, 'right');
    if (S.mode === 'det') {
      Object.entries(DET).forEach(([k, m]) => {
        const lc = CONST.hc / m.Eg,
          sel = k === S.dm;
        L.line(c, X(lc), y0 - 8, X(lc), y1 + 2, sel ? pal.ink : rgba(pal.ink, 0.4), sel ? 3 : 1.5);
        L.text(
          c,
          m.n,
          L.clamp(X(lc), x0 + 28, x1 - 30),
          y0 - 16,
          sel ? pal.ink : pal.mut,
          12,
          'center',
          sel ? 700 : 400
        );
      });
      c.beginPath();
      c.moveTo(X(S.lam), y1 + 2);
      c.lineTo(X(S.lam) - 7, y1 + 14);
      c.lineTo(X(S.lam) + 7, y1 + 14);
      c.fillStyle = pal.vb;
      c.fill();
      L.text(c, 'toca el espectro para elegir λ', x0, h - 10, pal.mut, 12, 'left');
    } else {
      const lam = CONST.hc / LED[S.lm].Eg,
        sig = (CONST.VT * 1.8 * lam * lam) / CONST.hc;
      c.beginPath();
      for (let l = l0; l <= l1; l += 2) {
        const v = Math.exp(-((l - lam) ** 2) / (2 * sig * sig));
        c.lineTo(X(l), y0 - v * 28);
      }
      c.strokeStyle = pal.ink;
      c.lineWidth = 2;
      c.stroke();
      L.text(c, 'espectro de emisión', x0, 12, pal.mut, 12, 'left');
    }
  }
  let setDm;
  function ui() {
    const d = S.mode === 'det';
    L.$('#zdet').style.display = d ? '' : 'none';
    L.$('#zled').style.display = S.mode === 'led' ? '' : 'none';
    L.$('#zsol').style.display = S.mode === 'sol' ? '' : 'none';
    const lab = d
      ? [
          'Energía del fotón',
          'Gap del material',
          'λ de corte',
          'Profundidad de absorción',
          'Absorbido en 20 µm (teoría)',
          'Absorbido (simulación)'
        ]
      : S.mode === 'led'
        ? ['Gap', 'λ del pico', 'Región', 'Tipo de gap', 'Eficiencia radiativa', 'Ancho espectral (≈1.8kT)']
        : [
            'Corriente de cortocircuito',
            'Voltaje de circuito abierto',
            'Punto de operación',
            'Potencia entregada',
            'Potencia máxima',
            'Eficiencia y factor de llenado'
          ];
    L.$$('#zread span').forEach((s, i) => (s.textContent = lab[i]));
    S.ph = [];
    S.pr = [];
    S.hits = 0;
    S.abs = 0;
  }
  L.reg('luz', {
    init() {
      cv = L.$('#lz');
      cs = L.$('#lzs');
      L.range(
        '#lzG',
        v => v + ' W/m²',
        v => (S.G = v)
      );
      L.range(
        '#lzR',
        v => v.toFixed(2) + ' Ω',
        v => (S.R = v)
      );
      L.chips(
        '#lzmode',
        [
          ['det', 'Fotodetector'],
          ['led', 'LED'],
          ['sol', 'Celda solar']
        ],
        'det',
        k => {
          S.mode = k;
          ui();
        }
      );
      setDm = L.chips(
        '#lzdm',
        Object.entries(DET).map(([k, v]) => [k, v.n]),
        'Si',
        k => {
          S.dm = k;
          S.hits = 0;
          S.abs = 0;
        }
      );
      L.chips(
        '#lzlm',
        Object.entries(LED).map(([k, v]) => [k, v.n]),
        'InGaNb',
        k => {
          S.lm = k;
          S.ph = [];
        }
      );
      const lr = L.range(
        '#lzl',
        v => v + ' nm',
        v => {
          S.lam = v;
          S.hits = 0;
          S.abs = 0;
        }
      );
      L.range(
        '#lzi',
        v => Math.round(v * 100) + ' %',
        v => (S.I = v)
      );
      cs.addEventListener('click', ev => {
        if (S.mode !== 'det') return;
        const r = cs.getBoundingClientRect(),
          x = ev.clientX - r.left,
          l = 250 + ((x - 10) / (cs._w - 20)) * 1650;
        lr.set(Math.round(L.clamp(l, 250, 1900) / 10) * 10);
      });
      ui();
    },
    frame(dt) {
      if (S.mode === 'det') drawDet(dt);
      else if (S.mode === 'led') drawLed(dt);
      else drawSol(dt);
      drawSpec();
    }
  });
})();
