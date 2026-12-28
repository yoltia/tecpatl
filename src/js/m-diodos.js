(() => {
  const L = LAB,
    { pal, rgba } = L;
  const q = CONST.q,
    eps = CONST.MAT.Si.eps * CONST.eps0,
    kT = CONST.VT,
    ni = CONST.MAT.Si.ni300;
  const S = {
    mode: 'rect',
    full: false,
    filt: false,
    C: 100,
    Vp: 12,
    Vd: 0.7,
    t: 0,
    zt: 'z',
    VR: 0,
    zp: [],
    phim: 4.6,
    ND: 16,
    Vs: 0,
    Vc: -3,
    NDc: 16
  };
  let cv, cg;
  const show = () =>
    ['rect', 'zener', 'schottky', 'cap'].forEach(
      m => (L.$('#dd-' + m).style.display = m === S.mode ? '' : 'none')
    );
  const ax = (c, x0, y0, x1, y1) => {
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y1, x0, y0, pal.mut, 1);
  };

  /* ---------- rectificador ---------- */
  function wave(o = S) {
    const f = 60,
      RC = o.C * 1e-6 * 1000,
      N = 600,
      T = 3 / f,
      out = [],
      inn = [];
    let vc = 0;
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < N; i++) {
        const t = (i / N) * T,
          vin = o.Vp * Math.sin(2 * Math.PI * f * t);
        const vr = o.full ? Math.max(0, Math.abs(vin) - 2 * o.Vd) : Math.max(0, vin - o.Vd);
        vc = o.filt ? Math.max(vr, vc * Math.exp(-(T / N) / RC)) : vr;
        if (pass) {
          out.push(vc);
          inn.push(vin);
        }
      }
    return { out, inn };
  }
  L.phys.rect = wave;
  L.phys.cj = (ND, V, A = 1e-3) => {
    const NA = 1e18,
      Vbi = kT * Math.log((NA * ND) / ni / ni),
      W = Math.sqrt(((2 * eps * (Vbi - V)) / q) * (1 / NA + 1 / ND));
    return { Vbi, W, C: (eps * A) / W };
  };
  function drawDiode(c, x, y, dir, on, sz = 14) {
    c.save();
    c.translate(x, y);
    c.rotate(dir);
    c.beginPath();
    c.moveTo(-sz, -sz);
    c.lineTo(sz * 0.8, 0);
    c.lineTo(-sz, sz);
    c.closePath();
    c.fillStyle = on ? pal.cb : pal.bg;
    c.fill();
    c.strokeStyle = pal.ink;
    c.lineWidth = 2;
    c.stroke();
    L.line(c, sz * 0.8, -sz, sz * 0.8, sz, pal.ink, 3);
    c.restore();
  }
  function rect(dt) {
    const w = cv.clientWidth,
      h = 300,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    S.t += dt * 0.5;
    const ph = S.t * 2 * Math.PI,
      vin = S.Vp * Math.sin(ph),
      pos = vin > S.Vd;
    const sx = w * 0.14,
      cy = h / 2,
      rx = w * 0.82,
      top = 60,
      bot = h - 60;
    // fuente
    L.dot(c, sx, cy, 26, pal.bg, pal.ink, 2);
    c.beginPath();
    for (let q2 = 0; q2 <= 20; q2++) {
      const u = q2 / 20;
      c.lineTo(sx - 14 + 28 * u, cy - 9 * Math.sin(u * 6.283));
    }
    c.strokeStyle = pal.ink;
    c.lineWidth = 2;
    c.stroke();
    L.text(c, 'v_entrada', sx, cy + 44, pal.mut, 12, 'center');
    L.line(c, sx, cy - 26, sx, top, pal.ink, 2);
    L.line(c, sx, cy + 26, sx, bot, pal.ink, 2);
    // carga
    L.line(c, rx, top, rx, cy - 36, pal.ink, 2);
    L.line(c, rx, cy + 36, rx, bot, pal.ink, 2);
    c.beginPath();
    for (let k = 0; k <= 8; k++) c.lineTo(rx + (k % 2 ? 10 : -10) * (k && k < 8 ? 1 : 0), cy - 36 + k * 9);
    c.strokeStyle = pal.ink;
    c.lineWidth = 2;
    c.stroke();
    L.text(c, 'R = 1 kΩ', rx + 16, cy, pal.ink, 13, 'left', 600);
    if (S.filt) {
      const cxp = rx - 70;
      L.line(c, cxp, top, cxp, cy - 6, pal.ink, 2);
      L.line(c, cxp - 16, cy - 6, cxp + 16, cy - 6, pal.ink, 3);
      L.line(c, cxp - 16, cy + 6, cxp + 16, cy + 6, pal.ink, 3);
      L.line(c, cxp, cy + 6, cxp, bot, pal.ink, 2);
      L.text(c, S.C + ' µF', cxp - 20, cy, pal.ink, 13, 'right', 600);
    }
    if (!S.full) {
      L.line(c, sx, top, rx, top, pal.ink, 2);
      L.line(c, sx, bot, rx, bot, pal.ink, 2);
      drawDiode(c, w * 0.45, top, 0, pos);
      if (pos)
        for (let k = 0; k < 8; k++) {
          const u = (S.t * 2 + k / 8) % 1;
          L.dot(c, sx + u * (rx - sx), top, 3.5, pal.vb);
        }
    } else {
      const bx = w * 0.45,
        d = 46;
      L.line(c, sx, top, bx, top, pal.ink, 2);
      L.line(c, sx, bot, bx, bot, pal.ink, 2);
      L.line(c, bx, top, bx, cy - d, pal.ink, 2);
      L.line(c, bx, bot, bx, cy + d, pal.ink, 2);
      const P = [
        [bx, cy - d],
        [bx + d, cy],
        [bx, cy + d],
        [bx - d, cy]
      ];
      c.beginPath();
      P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.closePath();
      c.strokeStyle = rgba(pal.ink, 0.6);
      c.lineWidth = 2;
      c.stroke();
      const neg = vin < -S.Vd * 2,
        posF = vin > S.Vd * 2;
      drawDiode(c, bx + d / 2, cy - d / 2, Math.PI / 4, posF, 10);
      drawDiode(c, bx - d / 2, cy + d / 2, Math.PI / 4, posF, 10);
      drawDiode(c, bx + d / 2, cy + d / 2, -Math.PI / 4, neg, 10);
      drawDiode(c, bx - d / 2, cy - d / 2, -Math.PI / 4, neg, 10);
      L.line(c, bx + d, cy, rx, cy, pal.ink, 0);
      L.line(c, bx + d, cy, bx + d + 20, cy, pal.ink, 2);
      L.line(c, bx + d + 20, cy, bx + d + 20, top, pal.ink, 2);
      L.line(c, bx + d + 20, top, rx, top, pal.ink, 2);
      L.line(c, bx - d, cy, bx - d - 20, cy, pal.ink, 2);
      L.line(c, bx - d - 20, cy, bx - d - 20, bot + 18, pal.ink, 2);
      L.line(c, bx - d - 20, bot + 18, rx, bot + 18, pal.ink, 2);
      L.line(c, rx, bot, rx, bot + 18, pal.ink, 2);
      L.text(c, 'puente de diodos', bx, cy - d - 16, pal.mut, 12, 'center');
    }
    L.text(
      c,
      pos || (S.full && Math.abs(vin) > 2 * S.Vd) ? 'conduce' : 'bloquea',
      w * 0.45,
      26,
      pos || (S.full && Math.abs(vin) > 2 * S.Vd) ? pal.cb : pal.vb,
      15,
      'center',
      700
    );
    // osciloscopio
    const W2 = cg.clientWidth,
      H2 = 260,
      g = L.fit(cg, H2).c,
      { out, inn } = wave();
    g.fillStyle = '#0d1b26';
    g.fillRect(0, 0, W2, H2);
    for (let i = 1; i < 10; i++) L.line(g, (W2 * i) / 10, 0, (W2 * i) / 10, H2, 'rgba(120,170,200,.15)', 1);
    for (let i = 1; i < 8; i++) L.line(g, 0, (H2 * i) / 8, W2, (H2 * i) / 8, 'rgba(120,170,200,.15)', 1);
    const Y = v => H2 / 2 - (v / 22) * (H2 / 2 - 10),
      X = i => (i / out.length) * W2;
    g.beginPath();
    inn.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))));
    g.strokeStyle = 'rgba(200,210,220,.55)';
    g.lineWidth = 1.5;
    g.stroke();
    g.beginPath();
    out.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))));
    g.strokeStyle = '#ffd34d';
    g.lineWidth = 2.5;
    g.stroke();
    const cur = ((S.t % 3) / 3) * W2;
    L.line(g, cur, 0, cur, H2, 'rgba(255,255,255,.35)', 1);
    g.font = L.font(13, 600);
    g.fillStyle = '#ffd34d';
    g.textAlign = 'left';
    g.fillText('salida', 10, 18);
    g.fillStyle = 'rgba(200,210,220,.8)';
    g.fillText('entrada', 70, 18);
    g.fillStyle = 'rgba(200,210,220,.7)';
    g.textAlign = 'right';
    g.fillText('5 V/div · 5 ms/div', W2 - 10, 18);
    const vmax = Math.max(...out),
      vmin = Math.min(...out.slice(out.length / 3)),
      avg = out.reduce((s, v) => s + v, 0) / out.length,
      $ = L.$;
    $('#rd1').textContent = vmax.toFixed(2) + ' V';
    $('#rd2').textContent = avg.toFixed(2) + ' V';
    $('#rd3').textContent = S.filt ? (vmax - vmin).toFixed(2) + ' V' : '—';
    $('#rd4').textContent = (S.full ? S.Vp - S.Vd : S.Vp).toFixed(1) + ' V';
    $('#rd5').textContent = (S.full ? 120 : 60) + ' Hz';
    $('#rd6').textContent = S.full ? '4 diodos, 2 a la vez' : '1 diodo';
  }
  /* ---------- ruptura ---------- */
  const ZT = { z: { n: 'Zener', Vz: 5.1, N: 5e18 }, a: { n: 'Avalancha', Vz: 30, N: 2e16 } };
  function Iz(V) {
    const Z = ZT[S.zt];
    if (V >= 0) return 1e-12 * (Math.exp(V / kT) - 1) * 1e3;
    const r = -V;
    return -(1e-9 + (r > Z.Vz ? (r - Z.Vz) / (S.zt === 'z' ? 8 : 2) : 0)) * 1e3;
  }
  function zener(dt) {
    const w = cv.clientWidth,
      h = 300,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const Z = ZT[S.zt],
      Vbi = kT * Math.log((Z.N * Z.N) / ni / ni),
      Wd = Math.sqrt(((2 * eps * (Vbi + S.VR)) / q) * (2 / Z.N)) * 1e4;
    const tot = Vbi + S.VR,
      x0 = 30,
      x1 = w - 30,
      xj0 = w * 0.5 - (S.zt === 'z' ? 30 : 30 + Math.min(150, S.VR * 4)),
      xj1 = w * 0.5 + (S.zt === 'z' ? 30 : 30 + Math.min(150, S.VR * 4));
    const sc = 150 / Math.max(6, Z.Vz * 1.3 + 1),
      yC0 = 70,
      Ec = x =>
        x < xj0
          ? yC0
          : x > xj1
            ? yC0 + tot * sc
            : yC0 + tot * sc * (0.5 - 0.5 * Math.cos((Math.PI * (x - xj0)) / (xj1 - xj0)));
    const gap = 1.12 * sc + 20;
    c.fillStyle = rgba(pal.ink, 0.07);
    c.fillRect(xj0, 20, xj1 - xj0, h - 40);
    [0, gap].forEach((o, k) => {
      c.beginPath();
      for (let x = x0; x <= x1; x += 2) c.lineTo(x, Math.min(h - 10, Ec(x) + o));
      c.strokeStyle = k ? pal.vb : pal.cb;
      c.lineWidth = 2.5;
      c.stroke();
    });
    L.tsub(c, 'E', 'C', x0, yC0 - 12, pal.cb, 14);
    L.tsub(c, 'E', 'V', x0, yC0 + gap + 14, pal.vb, 14);
    L.text(c, 'lado p', x0 + 30, h - 16, pal.vb, 13, 'center', 700);
    L.text(c, 'lado n', x1 - 30, h - 16, pal.cb, 13, 'center', 700);
    const br = S.VR > Z.Vz;
    if (br && Math.random() < dt * 14) {
      if (S.zt === 'z') {
        const y = yC0 + gap + 3 + Math.random() * 8;
        let xe = xj0;
        while (xe < xj1 && Ec(xe) < y) xe += 1;
        S.zp.push({ k: 't', x: xj0 - 4, y, xe, t: 0 });
      } else S.zp.push({ k: 'a', x: xj0 + 4, y: Ec(xj0 + 4) - 6, t: 0, g: 0 });
    }
    S.zp = S.zp
      .filter(p => {
        p.t += dt;
        if (p.k === 't') {
          const xe = Math.min(p.x + p.t * 160, p.xe);
          L.line(c, p.x, p.y, xe, p.y, rgba(pal.cb, 0.6), 1.5, [3, 3]);
          L.dot(c, p.x, p.y, 4, pal.panel, pal.vb, 2);
          L.dot(c, xe, p.y, 4.5, pal.cb);
          return p.t < 1.2;
        }
        p.x += 260 * dt;
        const y = Math.min(h - 10, Ec(p.x)) - 6;
        L.dot(c, p.x, y, 4.5, pal.cb);
        if (p.x > xj0 + (xj1 - xj0) * (0.3 + 0.25 * p.g) && p.g < 2) {
          p.g++;
          S.zp.push({ k: 'a', x: p.x, y, t: 0, g: p.g });
          S.zp.push({ k: 'f', x: p.x, y, t: 0 });
        }
        return p.x < x1;
      })
      .filter(p => {
        if (p.k === 'f') {
          L.dot(c, p.x, p.y, 4 + p.t * 30, null, rgba('rgb(224,168,0)', 1 - p.t / 0.4), 2);
          return p.t < 0.4;
        }
        return true;
      });
    L.text(
      c,
      br
        ? S.zt === 'z'
          ? 'efecto túnel de banda a banda'
          : 'ionización por impacto: cada electrón genera más pares'
        : 'por debajo de la ruptura: solo la pequeña corriente de saturación',
      w / 2,
      22,
      br ? pal.ink : pal.mut,
      14,
      'center',
      700
    );
    // curva I-V
    const W2 = cg.clientWidth,
      H2 = 260,
      g = L.fit(cg, H2).c,
      Vmin = -(Z.Vz * 1.4),
      gx0 = 50,
      gx1 = W2 - 14,
      gy0 = 30,
      gy1 = H2 - 30;
    g.fillStyle = pal.panel;
    g.fillRect(0, 0, W2, H2);
    const X = V => gx0 + ((V - Vmin) / (1 - Vmin)) * (gx1 - gx0),
      Y = I => gy0 + ((10 - I) / 30) * (gy1 - gy0);
    L.line(g, gx0, Y(0), gx1, Y(0), pal.mut, 1);
    L.line(g, X(0), gy0, X(0), gy1, pal.mut, 1);
    g.beginPath();
    for (let k = 0; k <= 400; k++) {
      const V = Vmin + ((1 - Vmin) * k) / 400,
        I = L.clamp(Iz(V), -20, 10);
      k ? g.lineTo(X(V), Y(I)) : g.moveTo(X(V), Y(I));
    }
    g.strokeStyle = pal.ink;
    g.lineWidth = 2.5;
    g.stroke();
    L.line(g, X(-Z.Vz), gy0, X(-Z.Vz), gy1, pal.vb, 1, [4, 4]);
    L.text(g, '−V_Z = −' + Z.Vz + ' V', X(-Z.Vz), gy1 + 14, pal.vb, 12, 'center', 600);
    const Ip = L.clamp(Iz(-S.VR), -20, 10);
    L.dot(g, X(-S.VR), Y(Ip), 7, pal.vb, pal.panel, 2);
    L.text(g, 'I (mA)', X(0) + 6, gy0 + 4, pal.mut, 12);
    L.text(g, 'V', gx1, Y(0) - 10, pal.mut, 12, 'right');
    const $ = L.$;
    $('#rd1').textContent = Z.Vz + ' V';
    $('#rd2').textContent = Wd.toFixed(3) + ' µm';
    $('#rd3').textContent = ((2 * (Vbi + S.VR)) / (Wd * 1e-4) / 1e5).toFixed(0) + ' ×10⁵ V/cm';
    $('#rd4').textContent = br ? (-Iz(-S.VR)).toFixed(2) + ' mA' : '≈ 1 nA';
    $('#rd5').textContent = S.zt === 'z' ? 'túnel (Zener)' : 'avalancha';
    $('#rd6').textContent = S.zt === 'z' ? 'negativo' : 'positivo';
  }
  /* ---------- metal-semiconductor ---------- */
  function schottky() {
    const w = cv.clientWidth,
      h = 300,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const chi = CONST.MAT.Si.chi,
      ND = 10 ** S.ND,
      EcF = kT * Math.log(CONST.MAT.Si.Nc / ND),
      phis = chi + EcF,
      rect = S.phim > phis,
      phiB = S.phim - chi,
      Vbi = S.phim - phis;
    const sc = (h - 70) / 6,
      Yv = E => 24 + E * sc; // E = energía bajo el nivel de vacío
    const xm = w * 0.32,
      x1 = w - 16,
      Wd = rect ? Math.sqrt((2 * eps * Vbi) / q / ND) * 1e4 : 0,
      Wpx = Math.min(w * 0.45, Wd * 900 + (rect ? 20 : 0));
    // metal
    c.fillStyle = rgba(pal.mut, 0.35);
    c.fillRect(16, Yv(S.phim), xm - 16, h - 30 - Yv(S.phim));
    L.text(c, 'metal', (16 + xm) / 2, h - 16, pal.ink, 13, 'center', 700);
    L.line(c, 16, Yv(S.phim), w - 16, Yv(S.phim), pal.ink, 2, [7, 5]);
    L.tsub(c, 'E', 'F', w - 20, Yv(S.phim) - 12, pal.ink, 14, 'right');
    L.line(c, 16, Yv(0), w - 16, Yv(0), rgba(pal.mut, 0.7), 1, [2, 4]);
    L.text(c, 'nivel de vacío (lejos del contacto)', w - 20, Yv(0) - 10, pal.mut, 12, 'right');
    // borde de conducción: en el contacto vale φ_B bajo E_F; lejos vale E_C−E_F
    c.beginPath();
    for (let x = xm; x <= x1; x += 2) {
      const u = Math.min(1, (x - xm) / Math.max(Wpx, 1));
      const below = rect ? EcF + Vbi * (1 - u) ** 2 : EcF - (phis - S.phim) * Math.exp(-((x - xm) / 30));
      c.lineTo(x, Yv(S.phim - below));
    }
    c.strokeStyle = pal.cb;
    c.lineWidth = 2.5;
    c.stroke();
    c.beginPath();
    for (let x = xm; x <= x1; x += 2) {
      const u = Math.min(1, (x - xm) / Math.max(Wpx, 1));
      const below = rect ? EcF + Vbi * (1 - u) ** 2 : EcF - (phis - S.phim) * Math.exp(-((x - xm) / 30));
      c.lineTo(x, Yv(S.phim - below + 1.12));
    }
    c.strokeStyle = pal.vb;
    c.lineWidth = 2.5;
    c.stroke();
    if (rect) {
      c.fillStyle = rgba(pal.ink, 0.07);
      c.fillRect(xm, 16, Wpx, h - 46);
      L.line(c, xm + 4, Yv(S.phim), xm + 4, Yv(S.phim - phiB), pal.vb, 3);
      L.text(
        c,
        'φ_B = ' + phiB.toFixed(2) + ' eV',
        xm + 10,
        (Yv(S.phim) + Yv(S.phim - phiB)) / 2,
        pal.vb,
        13,
        'left',
        700
      );
    }
    L.text(c, 'silicio tipo n', (xm + x1) / 2 + 30, h - 16, pal.cb, 13, 'center', 700);
    L.text(
      c,
      rect ? 'contacto rectificante (Schottky)' : 'contacto óhmico: no hay barrera para los electrones',
      w / 2,
      h - 36 + 0,
      rect ? pal.ink : pal.p,
      14,
      'center',
      700
    );
    // curvas I-V
    const W2 = cg.clientWidth,
      H2 = 260,
      g = L.fit(cg, H2).c,
      gx0 = 50,
      gx1 = W2 - 14,
      gy0 = 20,
      gy1 = H2 - 34;
    g.fillStyle = pal.panel;
    g.fillRect(0, 0, W2, H2);
    const X = V => gx0 + ((V + 0.5) / 1.5) * (gx1 - gx0),
      Y = I => gy1 - ((I + 2) / 22) * (gy1 - gy0),
      A = 1e-3;
    const Isch = V =>
        rect
          ? A * 112 * 9e4 * Math.exp(-phiB / kT) * (Math.exp(V / kT) - 1) * 1e3
          : (((V / 10) * 1e3) / 1e3) * 50,
      Ipn = V => 1e-14 * (Math.exp(V / kT) - 1) * 1e3;
    ax(g, gx0, Y(0), gx1, gy0);
    L.line(g, X(0), gy0, X(0), gy1, pal.mut, 1);
    [-0.5, 0, 0.5, 1].forEach(v => L.text(g, v.toFixed(1), X(v), gy1 + 14, pal.mut, 12, 'center'));
    [
      [Ipn, pal.mut, 'diodo PN de silicio'],
      [Isch, pal.cb, rect ? 'Schottky' : 'contacto óhmico']
    ].forEach(([f, col, lab], k) => {
      g.beginPath();
      let last = null;
      for (let i = 0; i <= 300; i++) {
        const V = -0.5 + (1.5 * i) / 300,
          I = f(V);
        if (I > 20) break;
        const p = [X(V), Y(Math.max(-2, I))];
        i ? g.lineTo(...p) : g.moveTo(...p);
        last = p;
      }
      g.strokeStyle = col;
      g.lineWidth = 2.5;
      g.stroke();
      if (last) L.text(g, lab, last[0] - 6, last[1] + (k ? -10 : 14), col, 12, 'right', 700);
    });
    L.text(g, 'I (mA), área 0.1 mm²', X(0) - 6, gy0 + 4, pal.mut, 12, 'right');
    L.text(g, 'V (V)', gx1, gy1 + 28, pal.mut, 12, 'right');
    const $ = L.$,
      Von = rect ? phiB + kT * Math.log(1e-3 / (A * 112 * 9e4)) : 0;
    $('#rd1').textContent = phis.toFixed(2) + ' eV';
    $('#rd2').textContent = rect ? phiB.toFixed(2) + ' eV' : 'no hay';
    $('#rd3').textContent = rect ? Vbi.toFixed(2) + ' V' : '—';
    $('#rd4').textContent = rect ? Wd.toFixed(3) + ' µm' : '—';
    $('#rd5').textContent = rect ? Math.max(0, Von).toFixed(2) + ' V' : 'lineal';
    $('#rd6').textContent = rect ? 'rectificante' : 'óhmico';
  }
  /* ---------- capacitancia ---------- */
  function cap() {
    const w = cv.clientWidth,
      h = 300,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const ND = 10 ** S.NDc,
      NA = 1e18,
      Vbi = kT * Math.log((NA * ND) / ni / ni),
      Vj = Math.min(S.Vc, Vbi - 0.05),
      A = 1e-3;
    const W = Math.sqrt(((2 * eps * (Vbi - Vj)) / q) * (1 / NA + 1 / ND)),
      Cj = ((eps * A) / W) * 1e12,
      f = 1 / (2 * Math.PI * Math.sqrt(10e-6 * Cj * 1e-12)) / 1e6;
    const x0 = 30,
      x1 = w - 30,
      xj = w * 0.3,
      Wpx = Math.min(x1 - xj - 20, W * 1e4 * 60),
      yt = 62,
      yb = h - 64;
    c.fillStyle = pal.vbf;
    c.fillRect(x0, yt, xj - x0, yb - yt);
    c.fillStyle = pal.cbf;
    c.fillRect(xj, yt, x1 - xj, yb - yt);
    c.fillStyle = rgba(pal.ink, 0.1);
    c.fillRect(xj - 6, yt, Wpx + 6, yb - yt);
    for (let y = yt + 14; y < yb; y += 22) {
      L.text(c, '−', xj - 3, y, pal.b, 16, 'center', 700);
      for (let x = xj + 14; x < xj + Wpx; x += 20) L.text(c, '+', x, y, pal.p, 14, 'center', 700);
    }
    L.line(c, xj - 6, yt - 10, xj - 6, yb + 10, pal.ink, 4);
    L.line(c, xj + Wpx, yt - 10, xj + Wpx, yb + 10, pal.ink, 4);
    // si la zona es angosta, una sola etiqueta para las dos placas
    if (Wpx > 46) {
      L.text(c, 'placa', xj - 6, yt - 20, pal.ink, 12, 'center', 600);
      L.text(c, 'placa', xj + Wpx, yt - 20, pal.ink, 12, 'center', 600);
    } else L.text(c, 'placas', xj + Wpx / 2 - 3, yt - 20, pal.ink, 12, 'center', 600);
    L.text(c, 'W = ' + (W * 1e4).toFixed(3) + ' µm', xj + Wpx / 2, yb + 22, pal.ink, 14, 'center', 700);
    L.text(c, 'p⁺', x0 + 20, yb + 22, pal.vb, 14, 'center', 700);
    L.text(c, 'n', x1 - 20, yb + 22, pal.cb, 14, 'center', 700);
    L.text(
      c,
      'la zona de agotamiento actúa como el dieléctrico de un capacitor',
      w / 2,
      16,
      pal.mut,
      13,
      'center'
    );
    const W2 = cg.clientWidth,
      H2 = 260,
      g = L.fit(cg, H2).c,
      gx0 = 56,
      gx1 = W2 - 14,
      gy0 = 20,
      gy1 = H2 - 34;
    g.fillStyle = pal.panel;
    g.fillRect(0, 0, W2, H2);
    const Cof = V =>
        ((eps * A) / Math.sqrt(((2 * eps * (Vbi - Math.min(V, Vbi - 0.05))) / q) * (1 / NA + 1 / ND))) * 1e12,
      Cm = Cof(0.5) * 1.05;
    const X = V => gx0 + ((V + 10) / 10.5) * (gx1 - gx0),
      Y = C => gy1 - (C / Cm) * (gy1 - gy0);
    ax(g, gx0, gy1, gx1, gy0);
    [-10, -8, -6, -4, -2, 0].forEach(v => L.text(g, String(v), X(v), gy1 + 14, pal.mut, 12, 'center'));
    [0, 0.5, 1].forEach(k => L.text(g, (Cm * k).toFixed(0), gx0 - 6, Y(Cm * k), pal.mut, 12, 'right'));
    g.beginPath();
    for (let i = 0; i <= 300; i++) {
      const V = -10 + (10.5 * i) / 300;
      i ? g.lineTo(X(V), Y(Cof(V))) : g.moveTo(X(V), Y(Cof(V)));
    }
    g.strokeStyle = pal.cb;
    g.lineWidth = 2.5;
    g.stroke();
    L.dot(g, X(S.Vc), Y(Cj), 7, pal.vb, pal.panel, 2);
    L.text(g, 'C (pF)', gx0 + 6, gy0 + 4, pal.mut, 12);
    L.text(g, 'voltaje V (V)', gx1, gy1 + 28, pal.mut, 12, 'right');
    const $ = L.$;
    $('#rd1').textContent = Vbi.toFixed(3) + ' V';
    $('#rd2').textContent = (W * 1e4).toFixed(3) + ' µm';
    $('#rd3').textContent = Cj.toFixed(1) + ' pF';
    $('#rd4').textContent = f.toFixed(2) + ' MHz';
    $('#rd5').textContent = '10 µH';
    $('#rd6').textContent = 'p⁺n, A = 0.1 mm²';
  }
  const LBL = {
    rect: [
      'Voltaje pico de salida',
      'Voltaje promedio (DC)',
      'Rizo pico a pico',
      'Voltaje inverso máximo por diodo',
      'Frecuencia del rizo',
      'Diodos que conducen'
    ],
    zener: [
      'Voltaje de ruptura',
      'Ancho de agotamiento',
      'Campo máximo',
      'Corriente inversa',
      'Mecanismo',
      'Coeficiente de temperatura de V_Z'
    ],
    schottky: [
      'Función trabajo del Si tipo n',
      'Barrera Schottky φ_B',
      'Potencial de contacto',
      'Ancho de agotamiento',
      'Voltaje para 1 mA',
      'Tipo de contacto'
    ],
    cap: [
      'Potencial de contacto',
      'Ancho W',
      'Capacitancia de la unión',
      'Frecuencia de un circuito LC',
      'Inductor',
      'Unión'
    ]
  };
  const labels = () =>
    L.$$('#dread span').forEach((s, i) => (s.innerHTML = LBL[S.mode][i].replace(/_(\w)/, '<sub>$1</sub>')));
  L.reg('diodos', {
    init() {
      cv = L.$('#dc');
      cg = L.$('#dg');
      L.chips(
        '#dmode',
        [
          ['rect', 'Rectificador'],
          ['zener', 'Ruptura y Zener'],
          ['schottky', 'Metal-semiconductor'],
          ['cap', 'Capacitancia (varactor)']
        ],
        'rect',
        k => {
          S.mode = k;
          show();
          labels();
        }
      );
      L.chips(
        '#dwave',
        [
          ['h', 'Media onda'],
          ['f', 'Onda completa']
        ],
        'h',
        k => (S.full = k === 'f')
      );
      L.chips(
        '#ddio',
        [
          ['0.7', 'Silicio (0.7 V)'],
          ['0.3', 'Schottky (0.3 V)']
        ],
        '0.7',
        k => (S.Vd = +k)
      );
      L.$('#dfilt').addEventListener('change', e => (S.filt = e.target.checked));
      L.range(
        '#dC',
        v => v + ' µF',
        v => (S.C = v)
      );
      L.range(
        '#dVp',
        v => v + ' V',
        v => (S.Vp = v)
      );
      L.chips(
        '#dzt',
        [
          ['z', 'Diodo Zener de 5.1 V'],
          ['a', 'Ruptura por avalancha, 30 V']
        ],
        'z',
        k => {
          S.zt = k;
          S.zp = [];
          L.$('#dVR').max = k === 'z' ? 8 : 40;
        }
      );
      L.range(
        '#dVR',
        v => v.toFixed(1) + ' V',
        v => (S.VR = v)
      );
      L.range(
        '#dphi',
        v => v.toFixed(2) + ' eV',
        v => (S.phim = v)
      );
      L.range(
        '#dND',
        v => L.pw(v) + ' cm⁻³',
        v => (S.ND = v)
      );
      L.range(
        '#dVc',
        v => v.toFixed(2) + ' V',
        v => (S.Vc = v)
      );
      L.range(
        '#dNDc',
        v => L.pw(v) + ' cm⁻³',
        v => (S.NDc = v)
      );
      show();
      labels();
    },
    frame(dt) {
      ({ rect: () => rect(dt), zener: () => zener(dt), schottky, cap })[S.mode](dt);
    }
  });
})();
