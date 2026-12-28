(() => {
  const L = LAB,
    { pal, rgba } = L;
  const METAL = { Cs: ['Cesio', 2.1], Na: ['Sodio', 2.28], Zn: ['Zinc', 4.3], Cu: ['Cobre', 4.7] };
  const S = {
    mode: 'foto',
    met: 'Na',
    lam: 400,
    I: 0.6,
    V: 0,
    e: [],
    ph: [],
    pts: [],
    cur: 0,
    n: 1,
    ni: 3,
    nf: 2,
    auto: false,
    lines: {},
    flight: [],
    tA: 0,
    Lw: 1.0,
    sel: 1,
    V0: 1.0,
    a: 0.5,
    E: 0.5,
    tw: 0,
    td: [],
    ok: 0,
    tot: 0
  };
  let cv, cg;
  const col = (l, a = 1) => (l < 380 || l > 780 ? rgba(pal.mut, a) : L.wl2rgb(l, a));
  const show = () =>
    ['foto', 'atomo', 'pozo', 'tunel'].forEach(
      m => (L.$('#qq-' + m).style.display = m === S.mode ? '' : 'none')
    );

  /* ---------- efecto fotoeléctrico ---------- */
  function foto(dt) {
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const phi = METAL[S.met][1],
      E = CONST.hc / S.lam,
      K = Math.max(0, E - phi);
    const px = w * 0.2,
      cx = w * 0.82,
      y0 = 90,
      y1 = h - 60;
    // tubo de vacío
    c.strokeStyle = rgba(pal.ink, 0.35);
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(px - 40, y0 - 30, cx - px + 80, y1 - y0 + 60, 40);
    c.stroke();
    c.fillStyle = '#9aa3b2';
    c.fillRect(px - 14, y0, 14, y1 - y0);
    L.text(c, METAL[S.met][0], px - 7, y1 + 18, pal.ink, 13, 'center', 600);
    c.fillStyle = pal.ink;
    c.fillRect(cx, y0, 10, y1 - y0);
    L.text(c, 'colector', cx + 5, y1 + 18, pal.ink, 13, 'center', 600);
    // lámpara
    const lx = w * 0.45,
      ly = 28;
    const g = c.createRadialGradient(lx, ly, 2, lx, ly, 40);
    g.addColorStop(0, col(S.lam, 0.9 * S.I + 0.1));
    g.addColorStop(1, col(S.lam, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(lx, ly, 40, 0, 7);
    c.fill();
    L.dot(c, lx, ly, 10, col(S.lam), pal.ink, 1.5);
    if (Math.random() < dt * 30 * S.I) S.ph.push({ t: 0, y: y0 + 20 + Math.random() * (y1 - y0 - 40) });
    S.ph = S.ph.filter(p => {
      p.t += dt * 2.2;
      const x = lx + (px - lx) * p.t,
        y = ly + (p.y - ly) * p.t;
      c.beginPath();
      for (let q = 0; q <= 8; q++) {
        const u = p.t - q * 0.015;
        c.lineTo(lx + (px - lx) * u + Math.sin(q * 1.6) * 3, ly + (p.y - ly) * u);
      }
      c.strokeStyle = col(S.lam);
      c.lineWidth = 2.2;
      c.stroke();
      if (p.t >= 1) {
        if (K > 0) S.e.push({ x: 0, v: Math.sqrt(Math.random()), y: p.y, k: Math.random() * K });
        return false;
      }
      return true;
    });
    // electrones: energía cinética k, frenados por V
    let arrive = 0;
    S.e = S.e.filter(e => {
      const span = cx - px;
      if (!e.dir) e.dir = 1;
      if (e.k - S.V * e.x <= 0.0001 && e.dir > 0) e.dir = -1;
      const sp = Math.max(25, Math.sqrt(Math.max(0, e.k - S.V * e.x)) * 260);
      e.x += (e.dir * sp * dt) / span;
      L.dot(c, px + e.x * span, e.y, 4, pal.cb);
      if (e.x >= 1) {
        arrive++;
        return false;
      }
      if (e.x < 0) return false;
      return true;
    });
    S.cur += (arrive / dt - S.cur) * Math.min(1, dt * 1.5);
    L.text(c, 'V = ' + S.V.toFixed(2) + ' V (frenado)', (px + cx) / 2, y1 + 40, pal.ink, 13, 'center', 600);
    const $ = L.$;
    $('#rq1').textContent = E.toFixed(2) + ' eV';
    $('#rq2').textContent = phi.toFixed(2) + ' eV';
    $('#rq3').textContent = K > 0 ? K.toFixed(2) + ' eV' : 'no hay emisión';
    $('#rq4').textContent = S.cur.toFixed(1) + ' e⁻/s';
    $('#rq5').textContent = (2998 / S.lam).toFixed(2) + ' ×10¹⁴ Hz';
    $('#rq6').textContent = K > 0 ? K.toFixed(2) + ' V' : '—';
  }
  function fotoG() {
    const w = cg.clientWidth,
      h = 240,
      { c } = L.fit(cg, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 56,
      x1 = w - 16,
      y0 = h - 40,
      y1 = 16,
      X = f => x0 + (f / 20) * (x1 - x0),
      Y = v => y0 - (v / 6) * (y0 - y1);
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y1, x0, y0, pal.mut, 1);
    [0, 5, 10, 15, 20].forEach(f => L.text(c, String(f), X(f), y0 + 14, pal.mut, 12, 'center'));
    [0, 2, 4, 6].forEach(v => L.text(c, String(v), x0 - 8, Y(v), pal.mut, 12, 'right'));
    L.text(c, 'frecuencia (10¹⁴ Hz)', x1, y0 + 30, pal.mut, 13, 'right');
    L.text(c, 'voltaje de frenado V₀ (V)', x0 + 6, y1 + 4, pal.mut, 13, 'left');
    const phi = METAL[S.met][1],
      f0 = phi / 4.136e-15 / 1e14;
    c.beginPath();
    c.moveTo(X(f0), Y(0));
    c.lineTo(X(20), Y(4.136e-15 * 20e14 - phi));
    c.strokeStyle = rgba(pal.ink, 0.5);
    c.setLineDash([6, 4]);
    c.lineWidth = 2;
    c.stroke();
    c.setLineDash([]);
    L.text(c, 'umbral f₀ = ' + f0.toFixed(2), X(f0), Y(0) - 12, pal.ink, 12, 'center', 600);
    S.pts.forEach(([f, v]) => L.dot(c, X(f), Y(v), 6, pal.vb, pal.panel, 2));
    if (S.pts.length >= 2) {
      const n = S.pts.length,
        mx = S.pts.reduce((s, p) => s + p[0], 0) / n,
        my = S.pts.reduce((s, p) => s + p[1], 0) / n;
      let a = 0,
        b = 0;
      S.pts.forEach(([f, v]) => {
        a += (f - mx) * (v - my);
        b += (f - mx) ** 2;
      });
      if (b > 1e-6) {
        const sl = a / b;
        L.text(
          c,
          'pendiente medida: h/e = ' + (sl * 1e-14).toExponential(2) + ' V·s',
          x1,
          y1 + 4,
          pal.vb,
          13,
          'right',
          700
        );
      }
    }
  }
  /* ---------- átomo de hidrógeno ---------- */
  const En = n => -13.6 / (n * n);
  const series = nf => ({ 1: 'Lyman', 2: 'Balmer', 3: 'Paschen', 4: 'Brackett', 5: 'Pfund' })[nf] || '';
  function emit(a, b) {
    const l = CONST.hc / (En(a) - En(b));
    S.flight.push({ t: 0, l, th: Math.random() * 6.28 });
    const k = a + '-' + b;
    S.lines[k] = (S.lines[k] || 0) + 1;
    S.last = { a, b, l };
  }
  function atomo(dt) {
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const cx = w * 0.3,
      cy = h / 2,
      R = n => 14 + (n * n * Math.min(w * 0.27, h * 0.46)) / 36;
    for (let n = 1; n <= 6; n++) {
      c.beginPath();
      c.arc(cx, cy, R(n), 0, 7);
      c.strokeStyle = rgba(pal.mut, n === S.n ? 0.9 : 0.35);
      c.lineWidth = n === S.n ? 2 : 1;
      c.stroke();
    }
    L.dot(c, cx, cy, 7, pal.vb);
    L.text(c, '+', cx, cy, '#fff', 11, 'center', 700, false);
    S.tA += dt;
    if (S.auto) {
      S.ac = (S.ac || 0) - dt;
      if (S.ac <= 0) {
        if (S.n === 1) {
          S.n = 2 + Math.floor(Math.random() * 5);
          S.ac = 0.4;
        } else {
          const b = 1 + Math.floor(Math.random() * (S.n - 1));
          emit(S.n, b);
          S.n = b;
          S.ac = 0.35;
        }
      }
    }
    const an = (S.tA * 2) / S.n;
    L.dot(c, cx + R(S.n) * Math.cos(an), cy + R(S.n) * Math.sin(an), 6, pal.cb, pal.panel, 2);
    S.flight = S.flight.filter(p => {
      p.t += dt;
      const r = 20 + p.t * 260;
      if (r > w) return false;
      c.beginPath();
      for (let q = 0; q <= 10; q++) {
        const rr = r - q * 3;
        c.lineTo(cx + rr * Math.cos(p.th) + Math.sin(q) * 3, cy + rr * Math.sin(p.th) + Math.cos(q) * 3);
      }
      c.strokeStyle = col(p.l);
      c.lineWidth = 2.5;
      c.stroke();
      return true;
    });
    // diagrama de niveles
    const x0 = w * 0.62,
      x1 = w - 20;
    for (let n = 1; n <= 6; n++) {
      const y = h - 26 - (1 - 1 / (n * n)) * (h - 60);
      L.line(c, x0, y, x1, y, n === S.n ? pal.cb : rgba(pal.ink, 0.6), n === S.n ? 3 : 1.5);
      if (n <= 4) {
        L.text(c, 'n=' + n, x0 - 6, y, pal.mut, 12, 'right');
        L.text(c, En(n).toFixed(2) + ' eV', x1, y - 9, pal.mut, 11, 'right');
      }
    }
    L.text(c, 'n = 5, 6, …', x0 - 6, h - 26 - (h - 60) * 0.985, pal.mut, 11, 'right');
    if (S.last) {
      const ya = h - 26 - (1 - 1 / S.last.a ** 2) * (h - 60),
        yb = h - 26 - (1 - 1 / S.last.b ** 2) * (h - 60),
        xm = (x0 + x1) / 2;
      L.line(c, xm, ya, xm, yb, col(S.last.l), 3);
    }
    const $ = L.$,
      a = S.ni,
      b = S.nf;
    if (a > b) {
      const dE = En(a) - En(b),
        l = CONST.hc / dE;
      $('#rq1').textContent = dE.toFixed(3) + ' eV';
      $('#rq2').textContent = l.toFixed(1) + ' nm';
      $('#rq3').textContent = series(b);
      $('#rq4').textContent = l < 380 ? 'ultravioleta' : l > 750 ? 'infrarrojo' : 'visible';
    } else {
      ['#rq1', '#rq2', '#rq3', '#rq4'].forEach(i => ($(i).textContent = '—'));
    }
    $('#rq5').textContent = 'n = ' + S.n;
    $('#rq6').textContent = En(S.n).toFixed(2) + ' eV';
  }
  function atomoG() {
    const w = cg.clientWidth,
      h = 240,
      { c } = L.fit(cg, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 16,
      x1 = w - 16,
      l0 = 80,
      l1 = 2000,
      X = l => x0 + (Math.log(l / l0) / Math.log(l1 / l0)) * (x1 - x0),
      y0 = 150,
      y1 = 40;
    for (let x = x0; x < x1; x++) {
      const l = l0 * Math.exp(((x - x0) / (x1 - x0)) * Math.log(l1 / l0));
      c.fillStyle = l < 380 || l > 780 ? rgba(pal.ink, 0.92) : L.wl2rgb(l, 0.16);
      c.fillRect(x, y1, 1.5, y0 - y1);
    }
    const mx = Math.max(1, ...Object.values(S.lines));
    Object.entries(S.lines).forEach(([k, n]) => {
      const [a, b] = k.split('-').map(Number),
        l = CONST.hc / (En(a) - En(b));
      c.globalAlpha = 0.35 + (0.65 * n) / mx;
      L.line(c, X(l), y1, X(l), y0, l < 380 || l > 780 ? '#e8ebf2' : L.wl2rgb(l), 3);
      c.globalAlpha = 1;
    });
    [100, 200, 400, 700, 1000, 2000].forEach(l => L.text(c, l + '', X(l), y0 + 14, pal.mut, 12, 'center'));
    [
      ['Lyman (UV)', 100],
      ['Balmer', 500],
      ['Paschen (IR)', 1300]
    ].forEach(([t, l]) => L.text(c, t, X(l), y1 - 12, pal.ink, 12, 'center', 600));
    L.text(c, 'longitud de onda (nm, escala logarítmica)', x1, h - 14, pal.mut, 12, 'right');
    L.text(c, 'espectro de emisión acumulado', x0, 14, pal.mut, 12, 'left');
  }
  /* ---------- pozo cuántico ---------- */
  function pozo(dt) {
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const E1 = 0.376 / (S.Lw * S.Lw),
      Emax = Math.max(E1 * 16, 1.5),
      wx0 = w * 0.25,
      wx1 = w * 0.75,
      yb = h - 30,
      Y = E => yb - (E / Emax) * (h - 60);
    c.fillStyle = rgba(pal.ink, 0.12);
    c.fillRect(0, 10, wx0, yb - 10);
    c.fillRect(wx1, 10, w - wx1, yb - 10);
    L.line(c, wx0, 10, wx0, yb, pal.ink, 3);
    L.line(c, wx1, 10, wx1, yb, pal.ink, 3);
    L.line(c, wx0, yb, wx1, yb, pal.ink, 3);
    S.tw += dt;
    for (let n = 1; n <= 4; n++) {
      const E = n * n * E1,
        y = Y(E);
      if (y < 16) continue;
      L.line(c, wx0, y, wx1, y, n === S.sel ? pal.cb : rgba(pal.mut, 0.8), n === S.sel ? 2.5 : 1.2, [4, 4]);
      L.text(
        c,
        'n=' + n + '  ' + E.toFixed(2) + ' eV',
        wx1 + 8,
        y,
        n === S.sel ? pal.cb : pal.mut,
        12,
        'left',
        n === S.sel ? 700 : 400
      );
      if (n === S.sel) {
        const A = Math.min(40, (Y(E1) - Y(4 * E1)) * 0.45 + 18);
        c.beginPath();
        for (let q = 0; q <= 120; q++) {
          const u = q / 120,
            v = Math.sin(n * Math.PI * u) * Math.cos(S.tw * 3);
          c.lineTo(wx0 + u * (wx1 - wx0), y - v * A);
        }
        c.strokeStyle = pal.cb;
        c.lineWidth = 2.5;
        c.stroke();
        c.beginPath();
        for (let q = 0; q <= 120; q++) {
          const u = q / 120,
            v = Math.sin(n * Math.PI * u) ** 2;
          c.lineTo(wx0 + u * (wx1 - wx0), y - v * A);
        }
        c.lineTo(wx1, y);
        c.lineTo(wx0, y);
        c.fillStyle = rgba(pal.vb, 0.15);
        c.fill();
      }
    }
    L.text(c, 'ancho L = ' + S.Lw.toFixed(2) + ' nm', (wx0 + wx1) / 2, yb + 16, pal.ink, 13, 'center', 600);
    L.text(c, 'ψ (azul) y |ψ|² (rojo)', 12, 22, pal.mut, 12, 'left');
    const dE = 3 * E1,
      l = CONST.hc / dE,
      $ = L.$;
    $('#rq1').textContent = E1.toFixed(3) + ' eV';
    $('#rq2').textContent = (S.sel * S.sel * E1).toFixed(3) + ' eV';
    $('#rq3').textContent = dE.toFixed(3) + ' eV';
    $('#rq4').textContent = Math.round(l) + ' nm';
    $('#rq5').textContent = S.sel - 1 + (S.sel === 2 ? ' nodo' : ' nodos');
    $('#rq6').textContent = l < 380 ? 'ultravioleta' : l > 750 ? 'infrarrojo' : 'visible';
  }
  function pozoG() {
    const w = cg.clientWidth,
      h = 240,
      { c } = L.fit(cg, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 56,
      x1 = w - 16,
      y0 = h - 40,
      y1 = 16,
      X = Lw => x0 + ((Lw - 0.3) / 2.7) * (x1 - x0),
      Y = E => y0 - (Math.min(E, 4) / 4) * (y0 - y1);
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y1, x0, y0, pal.mut, 1);
    [0.5, 1, 1.5, 2, 2.5, 3].forEach(v => L.text(c, String(v), X(v), y0 + 14, pal.mut, 12, 'center'));
    [0, 1, 2, 3, 4].forEach(v => L.text(c, String(v), x0 - 8, Y(v), pal.mut, 12, 'right'));
    L.text(c, 'ancho del pozo L (nm)', x1, y0 + 30, pal.mut, 13, 'right');
    L.text(c, 'energía (eV)', x0 + 6, y1 + 4, pal.mut, 13);
    for (let n = 1; n <= 3; n++) {
      c.beginPath();
      for (let q = 0; q <= 200; q++) {
        const Lw = 0.3 + (2.7 * q) / 200;
        c.lineTo(X(Lw), Y((n * n * 0.376) / (Lw * Lw)));
      }
      c.strokeStyle = n === S.sel ? pal.cb : rgba(pal.mut, 0.7);
      c.lineWidth = n === S.sel ? 2.5 : 1.5;
      c.stroke();
    }
    L.dot(c, X(S.Lw), Y((S.sel * S.sel * 0.376) / S.Lw ** 2), 6, pal.vb, pal.panel, 2);
  }
  /* ---------- efecto túnel ---------- */
  const Tun = (E, V0, a) => {
    if (E >= V0) return 1;
    const k = 5.123 * Math.sqrt(V0 - E) * a;
    const s = Math.sinh(k);
    return 1 / (1 + (V0 * V0 * s * s) / (4 * E * (V0 - E)));
  };
  L.phys.Tun = Tun;
  L.phys.En = En;
  function tunel(dt) {
    const w = cv.clientWidth,
      h = 380,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const T = Tun(S.E, S.V0, S.a),
      bx0 = w * 0.45,
      bx1 = bx0 + (S.a / 2) * w * 0.3,
      yb = h - 40,
      Y = E => yb - (E / 2.2) * (h - 90);
    c.fillStyle = rgba(pal.vb, 0.18);
    c.fillRect(bx0, Y(S.V0), bx1 - bx0, yb - Y(S.V0));
    c.strokeStyle = pal.vb;
    c.lineWidth = 2;
    c.strokeRect(bx0, Y(S.V0), bx1 - bx0, yb - Y(S.V0));
    L.text(c, 'barrera ' + S.V0.toFixed(2) + ' eV', (bx0 + bx1) / 2, Y(S.V0) - 12, pal.vb, 13, 'center', 600);
    L.line(c, 0, yb, w, yb, pal.ink, 2);
    L.line(c, 0, Y(S.E), w, Y(S.E), pal.cb, 1.2, [5, 5]);
    L.text(c, 'energía del electrón ' + S.E.toFixed(2) + ' eV', 10, Y(S.E) - 52, pal.cb, 13, 'left', 600);
    S.tw += dt;
    const ye = Y(S.E),
      k = 0.09,
      A = 34,
      kap = 5.123 * Math.sqrt(Math.max(0, S.V0 - S.E)),
      sT = Math.sqrt(T);
    c.beginPath();
    for (let x = 0; x <= w; x += 2) {
      let v;
      if (x < bx0) v = Math.cos(k * (x - bx0) - S.tw * 4);
      else if (x <= bx1) {
        const u = (x - bx0) / (bx1 - bx0);
        v = Math.cos(-S.tw * 4) * Math.exp(Math.log(Math.max(sT, 1e-9)) * u);
      } else v = sT * Math.cos(k * (x - bx1) - S.tw * 4);
      x ? c.lineTo(x, ye - v * A) : c.moveTo(x, ye - v * A);
    }
    c.strokeStyle = pal.cb;
    c.lineWidth = 2.5;
    c.stroke();
    // electrones que llegan
    if (Math.random() < dt * 6) S.td.push({ x: 0, d: 1, y: ye + 40 + Math.random() * 20 });
    S.td = S.td.filter(p => {
      p.x += p.d * 160 * dt;
      if (p.d > 0 && p.x >= bx0 && !p.dec) {
        p.dec = 1;
        S.tot++;
        if (Math.random() < T) {
          p.x = bx1;
          S.ok++;
        } else p.d = -1;
      }
      if (p.x < 0 || p.x > w) return false;
      L.dot(c, p.x, p.y, 4, p.d > 0 ? pal.cb : rgba(pal.cb, 0.45));
      return true;
    });
    L.text(c, 'onda (esquema): la amplitud decae dentro de la barrera', w - 10, 20, pal.mut, 12, 'right');
    const $ = L.$;
    $('#rq1').innerHTML = T >= 0.001 ? (T * 100).toFixed(2) + ' %' : L.sci(T);
    $('#rq2').textContent = kap.toFixed(2) + ' nm⁻¹';
    $('#rq3').textContent = (1 / Math.max(kap, 1e-9)).toFixed(3) + ' nm';
    $('#rq4').textContent = S.tot ? S.ok + ' de ' + S.tot : '—';
    $('#rq5').textContent = S.a.toFixed(2) + ' nm';
    $('#rq6').textContent = (S.V0 - S.E).toFixed(2) + ' eV';
  }
  function tunelG() {
    const w = cg.clientWidth,
      h = 240,
      { c } = L.fit(cg, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 64,
      x1 = w - 16,
      y0 = h - 40,
      y1 = 16,
      X = a => x0 + ((a - 0.1) / 1.9) * (x1 - x0),
      Y = l => y0 - ((l + 12) / 12) * (y0 - y1);
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y1, x0, y0, pal.mut, 1);
    [0.5, 1, 1.5, 2].forEach(v => L.text(c, String(v), X(v), y0 + 14, pal.mut, 12, 'center'));
    [0, -4, -8, -12].forEach(v => L.text(c, '10' + L.supn(v), x0 - 8, Y(v), pal.mut, 12, 'right'));
    L.text(c, 'ancho de la barrera (nm)', x1, y0 + 30, pal.mut, 13, 'right');
    L.text(c, 'transmisión T (escala log)', x0 + 6, y1 + 4, pal.mut, 13);
    c.beginPath();
    for (let q = 0; q <= 200; q++) {
      const a = 0.1 + (1.9 * q) / 200,
        l = Math.max(-12, Math.log10(Tun(S.E, S.V0, a)));
      c.lineTo(X(a), Y(l));
    }
    c.strokeStyle = pal.cb;
    c.lineWidth = 2.5;
    c.stroke();
    L.dot(c, X(S.a), Y(Math.max(-12, Math.log10(Tun(S.E, S.V0, S.a)))), 6, pal.vb, pal.panel, 2);
  }
  const LBL = {
    foto: [
      'Energía del fotón',
      'Función trabajo φ',
      'Energía cinética máxima',
      'Corriente',
      'Frecuencia',
      'V₀ esperado'
    ],
    atomo: [
      'ΔE de la transición elegida',
      'λ del fotón',
      'Serie',
      'Región',
      'Estado actual',
      'Energía del estado'
    ],
    pozo: [
      'Energía del estado base E₁',
      'Energía del estado elegido',
      'Transición 1 → 2',
      'λ de esa transición',
      'Nodos del estado elegido',
      'Región del espectro'
    ],
    tunel: [
      'Probabilidad de transmisión T',
      'Decaimiento κ',
      'Profundidad 1/κ',
      'Electrones que cruzaron',
      'Ancho de la barrera',
      'V₀ − E'
    ]
  };
  function labels() {
    L.$$('#qread span').forEach((s, i) => (s.textContent = LBL[S.mode][i]));
  }
  L.reg('cuantica', {
    init() {
      cv = L.$('#qc');
      cg = L.$('#qg');
      L.chips(
        '#qmode',
        [
          ['foto', 'Efecto fotoeléctrico'],
          ['atomo', 'Átomo de hidrógeno'],
          ['pozo', 'Pozo cuántico'],
          ['tunel', 'Efecto túnel']
        ],
        'foto',
        k => {
          S.mode = k;
          show();
          labels();
        }
      );
      L.chips(
        '#qmet',
        Object.entries(METAL).map(([k, v]) => [k, v[0] + ' (' + v[1] + ' eV)']),
        'Na',
        k => {
          S.met = k;
          S.e = [];
        }
      );
      L.range(
        '#ql',
        v => v + ' nm',
        v => (S.lam = v)
      );
      L.range(
        '#qi',
        v => Math.round(v * 100) + ' %',
        v => (S.I = v)
      );
      L.range(
        '#qv',
        v => v.toFixed(2) + ' V',
        v => (S.V = v)
      );
      L.$('#qrec').addEventListener('click', () => S.pts.push([2998 / S.lam, S.V]));
      L.$('#qclr').addEventListener('click', () => (S.pts = []));
      const nn = [1, 2, 3, 4, 5, 6].map(n => [String(n), 'n=' + n]);
      L.chips('#qni', nn, '3', k => (S.ni = +k));
      L.chips('#qnf', nn, '2', k => (S.nf = +k));
      L.$('#qemit').addEventListener('click', () => {
        if (S.ni > S.nf) {
          emit(S.ni, S.nf);
          S.n = S.nf;
        }
      });
      L.$('#qauto').addEventListener('change', e => (S.auto = e.target.checked));
      L.$('#qspec').addEventListener('click', () => (S.lines = {}));
      L.range(
        '#qL',
        v => v.toFixed(2) + ' nm',
        v => (S.Lw = v)
      );
      L.chips(
        '#qsel',
        [1, 2, 3, 4].map(n => [String(n), 'n = ' + n]),
        '1',
        k => (S.sel = +k)
      );
      L.range(
        '#qV0',
        v => v.toFixed(2) + ' eV',
        v => {
          S.V0 = v;
          S.ok = S.tot = 0;
        }
      );
      L.range(
        '#qa',
        v => v.toFixed(2) + ' nm',
        v => {
          S.a = v;
          S.ok = S.tot = 0;
        }
      );
      L.range(
        '#qE',
        v => v.toFixed(2) + ' eV',
        v => {
          S.E = v;
          S.ok = S.tot = 0;
        }
      );
      show();
      labels();
    },
    frame(dt) {
      ({
        foto: () => {
          foto(dt);
          fotoG();
        },
        atomo: () => {
          atomo(dt);
          atomoG();
        },
        pozo: () => {
          pozo(dt);
          pozoG();
        },
        tunel: () => {
          tunel(dt);
          tunelG();
        }
      })[S.mode]();
    }
  });
})();
