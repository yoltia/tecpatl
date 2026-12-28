(() => {
  const L = LAB,
    { pal, rgba } = L;
  const VT = CONST.VT,
    IS = 1e-14,
    VA = 80;
  const S = { IB: 20, WB: 0.5, NE: 1e19, VCC: 12, RC: 2, view: 'dev', e: [], h: [], fx: [] };
  let cv, cg;
  // modelo de diodo corto: base p con N_B, emisor n+ de ancho W_E (µm), difusividades de minoritarios
  const NB = 5e17,
    DnB = 20,
    DpE = 2,
    WE = 0.5,
    LnB = 14;
  const gamma = (WB = S.WB, NE = S.NE) => 1 / (1 + (DpE * NB * WB) / (DnB * NE * WE));
  const alphaT = (WB = S.WB) => 1 / Math.cosh(WB / LnB);
  const beta = (WB = S.WB, NE = S.NE) => {
    const a = gamma(WB, NE) * alphaT(WB);
    return a / (1 - a);
  };
  const Ic = (ib, vce, b = beta()) => b * ib * (1 + vce / VA) * (1 - Math.exp(-vce / 0.08));
  function qpoint(o = S) {
    const ib = o.IB * 1e-6,
      b = beta(o.WB, o.NE);
    if (ib <= 0) return { vce: o.VCC, ic: 0, ib: 0 };
    let lo = 0,
      hi = o.VCC;
    for (let k = 0; k < 60; k++) {
      const m = (lo + hi) / 2;
      if (Ic(ib, m, b) > (o.VCC - m) / (o.RC * 1e3)) hi = m;
      else lo = m;
    }
    const vce = (lo + hi) / 2;
    return { vce, ic: (o.VCC - vce) / (o.RC * 1e3), ib };
  }
  L.phys.bjt = { gamma, alphaT, beta, Ic, qpoint, VA, NB, DnB, DpE, WE, LnB };
  function region(Q) {
    if (S.IB <= 0.05) return 'corte';
    if (Q.vce < 0.25) return 'saturación';
    return 'activa';
  }
  function device(dt, Q, reg) {
    const w = cv.clientWidth,
      h = 340,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const y0 = 90,
      y1 = h - 70,
      bw = L.clamp(S.WB * 38, 14, 130),
      xb0 = w / 2 - bw / 2,
      xb1 = w / 2 + bw / 2,
      xe = 40,
      xc = w - 40;
    c.fillStyle = pal.cbf;
    c.fillRect(xe, y0, xb0 - xe, y1 - y0);
    c.fillStyle = pal.vbf;
    c.fillRect(xb0, y0, bw, y1 - y0);
    c.fillStyle = rgba(pal.cb, 0.12);
    c.fillRect(xb1, y0, xc - xb1, y1 - y0);
    c.strokeStyle = rgba(pal.ink, 0.4);
    c.lineWidth = 1.5;
    c.strokeRect(xe, y0, xc - xe, y1 - y0);
    L.text(c, 'emisor (n⁺)', (xe + xb0) / 2, y1 + 18, pal.cb, 14, 'center', 700);
    L.text(c, 'base (p)', w / 2, y1 + 18, pal.vb, 14, 'center', 700);
    L.text(c, 'colector (n)', (xb1 + xc) / 2, y1 + 18, pal.cb, 14, 'center', 700);
    L.line(c, w / 2, y0, w / 2, 40, pal.ink, 3);
    L.line(c, xe, (y0 + y1) / 2, 12, (y0 + y1) / 2, pal.ink, 3);
    L.line(c, xc, (y0 + y1) / 2, w - 12, (y0 + y1) / 2, pal.ink, 3);
    const fmt = a => (a >= 1e-3 ? (a * 1e3).toFixed(2) + ' mA' : (a * 1e6).toFixed(1) + ' µA');
    L.text(c, 'I_B = ' + fmt(Q.ib), w / 2 + 8, 30, pal.vb, 14, 'left', 700);
    L.text(c, 'I_E = ' + fmt(Q.ic + Q.ib), 14, y0 - 14, pal.ink, 14, 'left', 700);
    L.text(c, 'I_C = ' + fmt(Q.ic), w - 14, y0 - 14, pal.cb, 14, 'right', 700);
    // flujo de electrones
    const rate = L.clamp(Q.ic * 1e3 * 4, 0, 45),
      b = beta(),
      pr = Math.max(0.04, (1 / b) * 6) * (reg === 'saturación' ? 3 : 1);
    if (Math.random() < rate * dt)
      S.e.push({ x: xe + 6, y: y0 + 10 + Math.random() * (y1 - y0 - 20), r: Math.random() < pr, vy: 0 });
    S.e = S.e.filter(p => {
      const inBase = p.x > xb0 && p.x < xb1;
      p.x += (inBase ? 70 : p.x > xb1 ? 180 : 110) * dt * (reg === 'saturación' && inBase ? 0.35 : 1);
      if (inBase) p.y += (Math.random() - 0.5) * 3;
      if (p.r && p.x > xb0 + bw * 0.5 && inBase) {
        S.fx.push({ x: p.x, y: p.y, t: 0 });
        S.h.push({ x: w / 2 + (Math.random() - 0.5) * bw * 0.5, y: y0, ty: p.y, t: 0 });
        return false;
      }
      L.dot(c, p.x, p.y, 3.6, pal.cb);
      return p.x < xc;
    });
    S.h = S.h.filter(p => {
      p.t += dt * 3;
      const y = y0 - 30 + (p.ty - y0 + 30) * Math.min(1, p.t);
      L.dot(c, p.x, y, 3.6, pal.panel, pal.vb, 1.8);
      return p.t < 1;
    });
    S.fx = S.fx.filter(f => {
      f.t += dt;
      L.dot(c, f.x, f.y, 3 + f.t * 24, null, rgba('rgb(224,168,0)', 1 - f.t / 0.4), 2);
      return f.t < 0.4;
    });
    L.text(
      c,
      reg === 'corte'
        ? 'corte: la unión base-emisor no está polarizada en directa'
        : reg === 'saturación'
          ? 'saturación: ambas uniones en directa, el colector ya no "jala" más'
          : 'activa: casi todos los electrones cruzan la base y los recoge el colector',
      w / 2,
      h - 22,
      pal.ink,
      13,
      'center',
      600
    );
  }
  function bands(dt, Q, reg) {
    const w = cv.clientWidth,
      h = 340,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const VBE = Q.ib > 0 ? VT * Math.log(Q.ic / IS + 1) : 0.3,
      VCB = Q.vce - VBE,
      Vbi = 0.85,
      sc = 46;
    const bw = L.clamp(S.WB * 38, 20, 130),
      xb0 = w / 2 - bw / 2,
      xb1 = w / 2 + bw / 2,
      t = 24;
    const EcE = 120,
      EcB = EcE - (Vbi - VBE) * sc,
      EcC = EcB + (Vbi + VCB) * sc;
    const Ec = x =>
      x < xb0 - t
        ? EcE
        : x < xb0
          ? EcE + (EcB - EcE) * (0.5 - 0.5 * Math.cos((Math.PI * (x - xb0 + t)) / t))
          : x < xb1
            ? EcB
            : x < xb1 + t * 2
              ? EcB + (EcC - EcB) * (0.5 - 0.5 * Math.cos((Math.PI * (x - xb1)) / (2 * t)))
              : EcC;
    const gap = 1.12 * sc;
    [0, gap].forEach((o, k) => {
      c.beginPath();
      for (let x = 20; x <= w - 20; x += 2) c.lineTo(x, Math.min(h - 40, Ec(x) + o));
      c.strokeStyle = k ? pal.vb : pal.cb;
      c.lineWidth = 2.5;
      c.stroke();
    });
    L.text(c, 'emisor', (20 + xb0) / 2, h - 18, pal.cb, 13, 'center', 700);
    L.text(c, 'base', w / 2, h - 18, pal.vb, 13, 'center', 700);
    L.text(c, 'colector', (xb1 + w) / 2, h - 18, pal.cb, 13, 'center', 700);
    L.text(
      c,
      'barrera E-B = ' + Math.max(0, Vbi - VBE).toFixed(2) + ' eV',
      w / 2,
      Math.max(16, EcB - 22),
      pal.ink,
      13,
      'center',
      600
    );
    const rate = L.clamp(Q.ic * 1e3 * 4, 0, 40);
    if (Math.random() < rate * dt) S.e.push({ x: 24 + Math.random() * 40, k: 'b' });
    S.e = S.e.filter(p => {
      if (p.k !== 'b') return false;
      p.x += (p.x > xb1 ? 220 : 120) * dt;
      L.dot(c, p.x, Math.min(h - 44, Ec(p.x)) - 6, 4, pal.cb);
      return p.x < w - 24;
    });
    for (let k = 0; k < 10; k++) L.dot(c, 24 + k * ((xb0 - 60) / 10), EcE - 6, 4, rgba(pal.cb, 0.5));
    L.text(c, 'electrones del emisor', 24, EcE - 20, pal.cb, 12, 'left');
    L.text(c, 'caen por la pendiente del colector', w - 24, Math.min(h - 50, EcC) - 18, pal.cb, 12, 'right');
  }
  function curves(Q) {
    const w = cg.clientWidth,
      h = 300,
      { c } = L.fit(cg, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 56,
      x1 = w - 60,
      y0 = h - 40,
      y1 = 16,
      Vm = Math.max(12, S.VCC) * 1.05,
      Im = Math.max(beta() * 60e-6 * 1.15, (S.VCC / (S.RC * 1e3)) * 1.1) * 1e3;
    const X = v => x0 + (v / Vm) * (x1 - x0),
      Y = i => y0 - (i / Im) * (y0 - y1);
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y1, x0, y0, pal.mut, 1);
    for (let v = 0; v <= Vm; v += Vm > 15 ? 5 : 2) L.text(c, String(v), X(v), y0 + 14, pal.mut, 12, 'center');
    [0, 0.5, 1].forEach(k => L.text(c, (Im * k).toFixed(1), x0 - 6, Y(Im * k), pal.mut, 12, 'right'));
    L.text(c, 'V_CE (V)', x1, y0 + 30, pal.mut, 12, 'right');
    L.text(c, 'I_C (mA)', x0 + 6, y1 + 4, pal.mut, 12);
    c.fillStyle = rgba(pal.vb, 0.08);
    c.fillRect(x0, y1, X(0.25) - x0, y0 - y1);
    const labs = [];
    [10, 20, 30, 40, 50, 60].forEach(ib => {
      c.beginPath();
      for (let k = 0; k <= 200; k++) {
        const v = (Vm * k) / 200,
          i = Ic(ib * 1e-6, v) * 1e3;
        k ? c.lineTo(X(v), Y(Math.min(i, Im))) : c.moveTo(X(v), Y(i));
      }
      c.strokeStyle = Math.abs(ib - S.IB) < 0.5 ? pal.cb : rgba(pal.mut, 0.75);
      c.lineWidth = Math.abs(ib - S.IB) < 0.5 ? 3 : 1.5;
      c.stroke();
      const ie = Ic(ib * 1e-6, Vm) * 1e3;
      if (ie < Im) labs.push([ib + ' µA', Y(ie)]);
    });
    // etiquetas de las curvas: separadas para que no se encimen cuando las curvas quedan juntas
    L.spread(
      labs.map(l => l[1]),
      13,
      y1 + 6,
      y0 - 4
    ).forEach((y, i) => L.text(c, labs[i][0], x1 + 4, y, pal.mut, 12, 'left'));
    if (S.IB % 10) {
      c.beginPath();
      for (let k = 0; k <= 200; k++) {
        const v = (Vm * k) / 200;
        c.lineTo(X(v), Y(Math.min(Ic(S.IB * 1e-6, v) * 1e3, Im)));
      }
      c.strokeStyle = pal.cb;
      c.lineWidth = 3;
      c.stroke();
    }
    L.line(c, X(0), Y(S.VCC / S.RC), X(S.VCC), Y(0), pal.vb, 2, [7, 5]);
    // etiqueta de la recta: en el tramo lejano al punto Q y dentro de la gráfica
    {
      const tq = Q.vce / S.VCC,
        t = tq > 0.5 ? 0.22 : 0.72,
        lx = L.clamp(X(S.VCC * t), x0 + 30, x1 - 100),
        vce = ((lx - x0) / (x1 - x0)) * Vm,
        ly = Y(Math.max(0, (S.VCC - vce) / S.RC));
      L.text(c, 'recta de carga', lx + 6, L.clamp(ly - 14, y1 + 30, y0 - 10), pal.vb, 12, 'left', 600);
    }
    L.dot(c, X(Q.vce), Y(Q.ic * 1e3), 7, pal.vb, pal.panel, 2.5);
    L.text(c, 'Q', X(Q.vce) + 10, Y(Q.ic * 1e3) - 10, pal.vb, 14, 'left', 700);
    L.text(c, 'saturación', X(0.12), y1 + 22, pal.vb, 11, 'center');
  }
  L.reg('bjt', {
    init() {
      cv = L.$('#bc');
      cg = L.$('#bg');
      L.chips(
        '#bview2',
        [
          ['dev', 'Dispositivo'],
          ['band', 'Diagrama de bandas']
        ],
        'dev',
        k => {
          S.view = k;
          S.e = [];
        }
      );
      L.range(
        '#bIB',
        v => v + ' µA',
        v => (S.IB = v)
      );
      L.range(
        '#bWB',
        v => v.toFixed(1) + ' µm',
        v => (S.WB = v)
      );
      L.chips(
        '#bNE',
        [
          ['3e18', '3×10¹⁸'],
          ['1e19', '10¹⁹'],
          ['3e19', '3×10¹⁹']
        ],
        '1e19',
        k => (S.NE = +k)
      );
      L.range(
        '#bVCC',
        v => v + ' V',
        v => (S.VCC = v)
      );
      L.range(
        '#bRC',
        v => v.toFixed(1) + ' kΩ',
        v => (S.RC = v)
      );
    },
    frame(dt) {
      const Q = qpoint(),
        reg = region(Q);
      (S.view === 'dev' ? device : bands)(dt, Q, reg);
      curves(Q);
      const $ = L.$,
        b = beta();
      $('#rb1').textContent = b.toFixed(0);
      $('#rb2').textContent = (b / (b + 1)).toFixed(4);
      $('#bgam').innerHTML =
        'Eficiencia de inyección γ = ' +
        gamma().toFixed(4) +
        ' · factor de transporte α<sub>T</sub> = ' +
        alphaT().toFixed(4) +
        ' · α = γα<sub>T</sub>';
      $('#rb3').textContent = (Q.ic * 1e3).toFixed(2) + ' mA';
      $('#rb4').textContent = Q.vce.toFixed(2) + ' V';
      $('#rb5').textContent = Q.ib > 0 ? (VT * Math.log(Q.ic / IS + 1)).toFixed(3) + ' V' : '< 0.5 V';
      $('#rb6').textContent = reg;
      $('#rb7').textContent = ((Q.ic / VT) * 1e3).toFixed(0) + ' mA/V';
      $('#rb8').textContent = (Q.ic * Q.vce * 1e3).toFixed(1) + ' mW';
    }
  });
})();
