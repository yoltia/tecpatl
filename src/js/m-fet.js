(() => {
  const L = LAB,
    { pal, rgba } = L;
  const M = {
    jfet: { n: 'JFET de canal n', Vt: -4, K: 10 / 16, vg: [-5, 0.5, -1], lab: 'V_P' },
    mosE: { n: 'MOSFET de enriquecimiento', Vt: 1.5, K: 1, vg: [0, 5, 3], lab: 'V_T' },
    mosD: { n: 'MOSFET de empobrecimiento', Vt: -3, K: 1, vg: [-4, 2, 0], lab: 'V_T' }
  };
  const S = { m: 'mosE', VGS: 3, VDS: 4, e: [] };
  let cv, cg, setVG;
  const lam = 0.015;
  function Id(vgs, vds, m = S.m) {
    if (m === 'jfet' && vgs > 0.4) vgs = 0.4;
    const d = M[m],
      ov = vgs - d.Vt;
    if (ov <= 0) return 0;
    return vds < ov ? d.K * (2 * ov * vds - vds * vds) * (1 + lam * vds) : d.K * ov * ov * (1 + lam * vds);
  }
  L.phys.fet = { Id, M, lam };
  function region() {
    const ov = S.VGS - M[S.m].Vt;
    return ov <= 0 ? 'corte' : S.VDS < ov ? 'óhmica (triodo)' : 'saturación';
  }
  function device(dt) {
    const w = cv.clientWidth,
      h = 340,
      { c } = L.fit(cv, h),
      d = M[S.m],
      ov = S.VGS - d.Vt,
      vsat = Math.max(0, ov);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 30,
      x1 = w - 30,
      xs = x0 + 70,
      xd = x1 - 70,
      I = Id(S.VGS, S.VDS);
    // espesor relativo del canal en x (0..1)
    const thick = u => {
      const v = Math.min(S.VDS, vsat) * u;
      return ov <= 0 ? 0 : Math.max(0, (ov - v) / Math.max(ov, 0.01));
    };
    if (S.m === 'jfet') {
      const yc = h / 2,
        H = 90;
      c.fillStyle = pal.cbf;
      c.fillRect(x0, yc - H, x1 - x0, 2 * H);
      c.fillStyle = pal.vbf;
      c.fillRect(xs, yc - H - 40, xd - xs, 40);
      c.fillRect(xs, yc + H, xd - xs, 40);
      L.text(c, 'compuerta p⁺', (xs + xd) / 2, yc - H - 20, pal.vb, 13, 'center', 700);
      L.text(c, 'compuerta p⁺', (xs + xd) / 2, yc + H + 20, pal.vb, 13, 'center', 700);
      const dep = u => {
        const t = ov <= 0 ? 0 : thick(u);
        const sat = S.VDS > vsat && u > 0.92;
        return H * (1 - (sat ? 0.04 : Math.max(0.04, t * 0.85 + 0.15 * Math.max(0, (S.VGS - d.Vt) / -d.Vt))));
      };
      c.fillStyle = rgba(pal.ink, 0.16);
      c.beginPath();
      c.moveTo(xs, yc - H);
      for (let x = xs; x <= xd; x += 3) c.lineTo(x, yc - H + dep((x - xs) / (xd - xs)));
      c.lineTo(xd, yc - H);
      c.fill();
      c.beginPath();
      c.moveTo(xs, yc + H);
      for (let x = xs; x <= xd; x += 3) c.lineTo(x, yc + H - dep((x - xs) / (xd - xs)));
      c.lineTo(xd, yc + H);
      c.fill();
      L.text(c, 'zona de agotamiento', (xs + xd) / 2, yc - H + 16, pal.ink, 12, 'center');
      flow(c, dt, I, x0, x1, u => {
        const xx = (u * (x1 - x0) + x0 - xs) / (xd - xs);
        if (xx < 0 || xx > 1) return [yc - H + 10, yc + H - 10];
        const dd = dep(xx);
        return [yc - H + dd + 4, yc + H - dd - 4];
      });
      L.text(c, 'fuente', x0 + 30, yc, pal.ink, 13, 'center', 700);
      L.text(c, 'drenaje', x1 - 34, yc, pal.ink, 13, 'center', 700);
    } else {
      const ys = 120,
        yb = h - 30,
        ox = 14;
      c.fillStyle = pal.vbf;
      c.fillRect(x0, ys, x1 - x0, yb - ys);
      L.text(c, 'sustrato p', (x0 + x1) / 2, yb - 14, pal.vb, 13, 'center', 700);
      c.fillStyle = pal.cbf;
      c.beginPath();
      c.ellipse(x0 + 40, ys, 50, 46, 0, 0, Math.PI);
      c.fill();
      c.beginPath();
      c.ellipse(x1 - 40, ys, 50, 46, 0, 0, Math.PI);
      c.fill();
      L.text(c, 'n⁺', x0 + 40, ys + 22, pal.cb, 14, 'center', 700);
      L.text(c, 'n⁺', x1 - 40, ys + 22, pal.cb, 14, 'center', 700);
      c.fillStyle = light();
      c.fillRect(xs, ys - ox, xd - xs, ox);
      L.text(c, 'óxido aislante', xs + 8, ys - ox / 2, pal.ink, 11, 'left', 600);
      c.fillStyle = '#8b95a5';
      c.fillRect(xs, ys - ox - 22, xd - xs, 22);
      L.text(c, 'compuerta (G)', (xs + xd) / 2, ys - ox - 11, '#fff', 13, 'center', 700, false);
      L.line(c, (xs + xd) / 2, ys - ox - 22, (xs + xd) / 2, 30, pal.ink, 2.5);
      L.line(c, x0 + 40, ys - 2, x0 + 40, 30, pal.ink, 2.5);
      L.line(c, x1 - 40, ys - 2, x1 - 40, 30, pal.ink, 2.5);
      L.text(c, 'S', x0 + 40, 22, pal.ink, 14, 'center', 700);
      L.text(c, 'G', (xs + xd) / 2, 22, pal.ink, 14, 'center', 700);
      L.text(c, 'D', x1 - 40, 22, pal.ink, 14, 'center', 700);
      // zona de agotamiento bajo la compuerta
      const depth = 14 + Math.min(40, Math.max(0, S.VGS - (S.m === 'mosD' ? -6 : 0)) * 6);
      c.fillStyle = rgba(pal.ink, 0.1);
      c.fillRect(xs, ys, xd - xs, depth + 10);
      // canal de inversión o implantado
      const cmax = 22;
      c.fillStyle = rgba(pal.cb, 0.75);
      c.beginPath();
      c.moveTo(xs, ys);
      for (let x = xs; x <= xd; x += 3) {
        const u = (x - xs) / (xd - xs),
          t = thick(u);
        c.lineTo(
          x,
          ys + Math.max(S.VDS > vsat && u > 0.93 && ov > 0 ? 0.6 : 0, t * cmax * Math.min(1, ov / 2.5))
        );
      }
      c.lineTo(xd, ys);
      c.fill();
      if (ov > 0)
        L.text(
          c,
          S.m === 'mosE' ? 'canal de inversión (electrones)' : 'canal n implantado',
          (xs + xd) / 2,
          ys + cmax + depth + 6,
          pal.cb,
          12,
          'center',
          600
        );
      flow(c, dt, I, x0 + 40, x1 - 40, u => {
        const xx = (u * (x1 - x0 - 80) + x0 + 40 - xs) / (xd - xs);
        if (xx < 0 || xx > 1) return [ys + 4, ys + 26];
        const t = thick(xx) * cmax * Math.min(1, ov / 2.5);
        return [ys + 1, ys + Math.max(2, t)];
      });
    }
    L.text(
      c,
      region() === 'corte'
        ? 'corte: no hay canal que conduzca'
        : region() === 'saturación'
          ? 'saturación: el canal se estrangula junto al drenaje'
          : 'región óhmica: el canal se comporta como una resistencia',
      w / 2,
      h - 8 - (S.m === 'jfet' ? 0 : 0),
      pal.ink,
      13,
      'center',
      600
    );
  }
  const light = () => rgba(pal.mut, 0.35);
  function flow(c, dt, I, xa, xb, band) {
    const rate = L.clamp(I * 4, 0, 40);
    if (Math.random() < rate * dt) S.e.push({ u: 0, r: Math.random() });
    S.e = S.e.filter(p => {
      p.u += dt * (0.35 + I * 0.03);
      const [ya, yb] = band(p.u);
      L.dot(c, xa + p.u * (xb - xa), ya + (yb - ya) * p.r, 3.4, pal.cb);
      return p.u < 1;
    });
  }
  function curves() {
    const w = cg.clientWidth,
      h = 300,
      { c } = L.fit(cg, h),
      d = M[S.m],
      split = w > 560;
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const Imax = Id(d.vg[1], 10) * 1.08 || 1;
    // transferencia
    const tW = split ? w * 0.38 : w,
      oX = split ? w * 0.42 : 0,
      tH = split ? h : h * 0.45;
    const panel = (px0, py0, pw, ph, xl, xr, xlab, fn, mark) => {
      const x0 = px0 + 50,
        x1 = px0 + pw - 14,
        y0 = py0 + ph - 34,
        y1 = py0 + 14,
        X = v => x0 + ((v - xl) / (xr - xl)) * (x1 - x0),
        Y = i => y0 - (i / Imax) * (y0 - y1);
      L.line(c, x0, y0, x1, y0, pal.mut, 1);
      L.line(c, x0, y1, x0, y0, pal.mut, 1);
      L.text(c, xlab, x1, y0 + 26, pal.mut, 12, 'right');
      L.text(c, 'I_D (mA)', x0 + 6, y1 + 2, pal.mut, 12);
      [xl, (xl + xr) / 2, xr].forEach(v =>
        L.text(c, (+v.toFixed(1)).toString(), X(v), y0 + 12, pal.mut, 11, 'center')
      );
      [0, Imax / 2, Imax].forEach(v => L.text(c, v.toFixed(1), x0 - 6, Y(v), pal.mut, 11, 'right'));
      fn(X, Y);
      mark(X, Y);
    };
    panel(
      0,
      0,
      tW,
      tH,
      d.vg[0],
      d.vg[1],
      'V_GS (V)',
      (X, Y) => {
        c.beginPath();
        for (let k = 0; k <= 200; k++) {
          const v = d.vg[0] + ((d.vg[1] - d.vg[0]) * k) / 200;
          c.lineTo(X(v), Y(Id(v, 10)));
        }
        c.strokeStyle = pal.cb;
        c.lineWidth = 2.5;
        c.stroke();
        L.line(c, X(d.Vt), Y(0) - 6, X(d.Vt), Y(0) + 6, pal.vb, 2);
        L.text(c, d.lab + ' = ' + d.Vt + ' V', X(d.Vt), Y(Imax * 0.12), pal.vb, 12, 'center', 700);
      },
      (X, Y) => L.dot(c, X(S.VGS), Y(Id(S.VGS, 10)), 6, pal.vb, pal.panel, 2)
    );
    const py = split ? 0 : tH;
    panel(
      oX,
      py,
      split ? w - oX : w,
      split ? h : h - tH,
      0,
      10,
      'V_DS (V)',
      (X, Y) => {
        const n = 5;
        for (let k = 1; k <= n; k++) {
          const vg = d.Vt + ((d.vg[1] - d.Vt) * k) / n;
          c.beginPath();
          for (let q = 0; q <= 200; q++) {
            const v = (10 * q) / 200;
            c.lineTo(X(v), Y(Id(vg, v)));
          }
          c.strokeStyle = rgba(pal.mut, 0.8);
          c.lineWidth = 1.4;
          c.stroke();
          L.text(c, vg.toFixed(1) + ' V', X(10) - 2, Y(Id(vg, 10)) - 8, pal.mut, 11, 'right');
        }
        c.beginPath();
        for (let q = 0; q <= 200; q++) {
          const v = (10 * q) / 200;
          c.lineTo(X(v), Y(Id(S.VGS, v)));
        }
        c.strokeStyle = pal.cb;
        c.lineWidth = 3;
        c.stroke();
        c.beginPath();
        for (let q = 0; q <= 100; q++) {
          const ov = ((d.vg[1] - d.Vt) * q) / 100;
          c.lineTo(X(ov), Y(d.K * ov * ov));
        }
        c.strokeStyle = pal.vb;
        c.setLineDash([5, 4]);
        c.lineWidth = 1.5;
        c.stroke();
        c.setLineDash([]);
      },
      (X, Y) => L.dot(c, X(S.VDS), Y(Id(S.VGS, S.VDS)), 7, pal.vb, pal.panel, 2)
    );
  }
  L.reg('fet', {
    init() {
      cv = L.$('#fc');
      cg = L.$('#fg');
      setVG = L.range(
        '#fVGS',
        v => v.toFixed(2) + ' V',
        v => (S.VGS = v)
      );
      L.range(
        '#fVDS',
        v => v.toFixed(2) + ' V',
        v => (S.VDS = v)
      );
      L.chips(
        '#ftype',
        Object.entries(M).map(([k, v]) => [k, v.n]),
        'mosE',
        k => {
          S.m = k;
          S.e = [];
          const el = L.$('#fVGS');
          el.min = M[k].vg[0];
          el.max = M[k].vg[1];
          setVG.set(M[k].vg[2]);
          L.$('#fnote').innerHTML = {
            jfet: 'Canal n ya existente entre dos compuertas p⁺. Un V<sub>GS</sub> negativo polariza en inversa las uniones y ensancha las zonas de agotamiento, que aprietan el canal como una pinza a una manguera.',
            mosE: 'Sin voltaje en la compuerta no hay canal. Un V<sub>GS</sub> positivo atrae electrones bajo el óxido; arriba de V<sub>T</sub> se forma una capa de inversión que une fuente y drenaje.',
            mosD: 'El canal n viene implantado de fábrica: conduce con V<sub>GS</sub> = 0. Un V<sub>GS</sub> negativo lo vacía (empobrece) y uno positivo lo refuerza.'
          }[k];
        }
      );
      L.$('#fnote').innerHTML =
        'Sin voltaje en la compuerta no hay canal. Un V<sub>GS</sub> positivo atrae electrones bajo el óxido; arriba de V<sub>T</sub> se forma una capa de inversión que une fuente y drenaje.';
    },
    frame(dt) {
      device(dt);
      curves();
      const d = M[S.m],
        I = Id(S.VGS, S.VDS),
        ov = S.VGS - d.Vt,
        gm = (Id(S.VGS + 0.01, S.VDS) - Id(S.VGS - 0.01, S.VDS)) / 0.02,
        $ = L.$;
      $('#rf1').textContent = I.toFixed(2) + ' mA';
      $('#rf2').textContent = region();
      $('#rf3').textContent = ov > 0 ? ov.toFixed(2) + ' V' : '—';
      $('#rf4').textContent = gm.toFixed(2) + ' mA/V';
      $('#rf5').textContent = I > 1e-4 ? (S.VDS / I).toFixed(2) + ' kΩ' : '∞';
      $('#rf6').textContent = (I * S.VDS).toFixed(1) + ' mW';
    }
  });
})();
