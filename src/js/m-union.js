(() => {
  const L = LAB,
    { pal, rgba } = L;

  /* ---------- motor de partículas 1D (x en [0,1]) ---------- */
  function makePN() {
    const NB = 100,
      D = 0.01,
      K = 1.0,
      KR = 0.6,
      NI2 = 64 * Math.exp(-13);
    const S = {
      joined: false,
      V: 0,
      NA: 200,
      ND: 200,
      ions: [],
      h: [],
      e: [],
      fx: [],
      E: new Float64Array(NB + 1),
      phi: new Float64Array(NB + 1),
      rho: new Float64Array(NB),
      rhoA: new Float64Array(NB),
      nh: new Float64Array(NB),
      ne: new Float64Array(NB),
      I: 0,
      Iacc: 0,
      t: 0
    };
    function setup(NA, ND) {
      S.NA = NA;
      S.ND = ND;
      S.ions = [];
      S.h = [];
      S.e = [];
      S.joined = false;
      S.I = 0;
      S.t = 0;
      S.rhoA.fill(0);
      for (let i = 0; i < NA; i++) {
        const x = ((i + 0.5) / NA) * 0.49;
        S.ions.push({ x, y: Math.random(), q: -1 });
        S.h.push({ x: x, y: Math.random() });
      }
      for (let i = 0; i < ND; i++) {
        const x = 0.51 + ((i + 0.5) / ND) * 0.49;
        S.ions.push({ x, y: Math.random(), q: 1 });
        S.e.push({ x: x, y: Math.random() });
      }
    }
    const bin = x => Math.min(NB - 1, Math.max(0, Math.floor(x * NB)));
    function field() {
      S.rho.fill(0);
      S.ions.forEach(o => (S.rho[bin(o.x)] += o.q));
      S.h.forEach(p => (S.rho[bin(p.x)] += 1));
      S.e.forEach(p => (S.rho[bin(p.x)] -= 1));
      // Poisson con la caída de potencial fijada entre contactos: φ(1) − φ(0) = V_bi − V
      const Cc = new Float64Array(NB + 1);
      let acc = 0;
      for (let b = 0; b < NB; b++) {
        acc += S.rho[b];
        Cc[b + 1] = acc;
      }
      let E0 = 0;
      if (S.joined) {
        let I = 0;
        for (let b = 0; b < NB; b++) I += (Cc[b] + Cc[b + 1]) / 2 / NB;
        const nA = S.NA / 49,
          nD = S.ND / 49,
          Vbi = Math.log((nA * nD) / NI2);
        E0 = -(Vbi - S.V / CONST.VT) - K * I;
      }
      for (let b = 0; b <= NB; b++) S.E[b] = E0 + K * Cc[b];
      S.phi[0] = 0;
      for (let b = 0; b < NB; b++) S.phi[b + 1] = S.phi[b] - (S.E[b] + S.E[b + 1]) / 2 / NB;
    }
    const Eat = x => {
      const u = L.clamp(x * NB, 0, NB),
        b = Math.min(NB - 1, Math.floor(u)),
        f = u - b;
      return S.E[b] * (1 - f) + S.E[b + 1] * f;
    };
    function step(dt) {
      S.t += dt;
      field();
      const sd = Math.sqrt(2 * D * dt),
        mu = D; // kT = 1
      let Iin = 0;
      const move = (arr, sgn) => {
        for (const p of arr) {
          p.x += sgn * mu * Eat(p.x) * dt + sd * L.gauss();
          p.y += sd * 2 * L.gauss();
          if (p.y < 0) p.y = -p.y;
          if (p.y > 1) p.y = 2 - p.y;
          if (!S.joined) {
            if (p.x < 0.5 && p.x > 0.49) p.x = 0.98 - p.x;
            if (p.x >= 0.5 && p.x < 0.51) p.x = 1.02 - p.x;
          }
        }
      };
      move(S.h, 1);
      move(S.e, -1);
      // contactos: lo que sale se absorbe y se repone la densidad de mayoritarios
      S.h = S.h.filter(p => {
        if (p.x < 0) {
          Iin -= 1;
          return false;
        }
        if (p.x > 1) {
          return false;
        }
        return true;
      });
      S.e = S.e.filter(p => {
        if (p.x < 0) {
          Iin += 1;
          return false;
        }
        if (p.x > 1) {
          return false;
        }
        return true;
      });
      const zone = 0.04,
        cntH = S.h.filter(p => p.x < zone).length,
        tgtH = (S.NA * zone) / 0.49;
      for (let k = cntH; k < tgtH; k++) {
        S.h.push({ x: Math.random() * zone, y: Math.random() });
        Iin += 1;
      }
      const cntE = S.e.filter(p => p.x > 1 - zone).length,
        tgtE = (S.ND * zone) / 0.49;
      for (let k = cntE; k < tgtE; k++) S.e.push({ x: 1 - Math.random() * zone, y: Math.random() });
      // recombinación y generación por celdas
      if (S.joined) {
        const HB = Array.from({ length: NB }, () => []),
          EB = Array.from({ length: NB }, () => []);
        S.h.forEach((p, i) => HB[bin(p.x)].push(i));
        S.e.forEach((p, i) => EB[bin(p.x)].push(i));
        const dh = new Set(),
          de = new Set();
        for (let b = 0; b < NB; b++) {
          const nh = HB[b].length,
            ne = EB[b].length;
          if (!nh || !ne) continue;
          let r = KR * nh * ne * dt;
          let n = Math.floor(r) + (Math.random() < r % 1 ? 1 : 0);
          n = Math.min(n, nh, ne);
          for (let k = 0; k < n; k++) {
            const hi = HB[b][k],
              ei = EB[b][k];
            dh.add(hi);
            de.add(ei);
            S.fx.push({ x: S.h[hi].x, y: S.h[hi].y, t: 0 });
          }
        }
        if (dh.size) {
          S.h = S.h.filter((_, i) => !dh.has(i));
          S.e = S.e.filter((_, i) => !de.has(i));
        }
        let g = KR * NI2 * NB * dt;
        let ng = Math.floor(g) + (Math.random() < g % 1 ? 1 : 0);
        while (ng-- > 0) {
          const x = 0.04 + Math.random() * 0.92,
            y = Math.random();
          S.h.push({ x, y });
          S.e.push({ x, y });
        }
      }
      S.I += (Iin / dt - S.I) * Math.min(1, dt * 0.35);
      for (let b = 0; b < NB; b++) S.rhoA[b] += (S.rho[b] - S.rhoA[b]) * Math.min(1, dt * 2);
      S.fx = S.fx.filter(f => (f.t += dt) < 0.5);
    }
    function width() {
      // ancho de agotamiento: celdas donde la carga neta promedio supera la mitad de la carga iónica
      let lo = null,
        hi = null;
      const ia = S.NA / 0.49 / 100,
        id = S.ND / 0.49 / 100;
      for (let b = 0; b < NB; b++) {
        const thr = (b < 50 ? ia : id) * 0.5;
        if (Math.abs(S.rhoA[b]) > thr) {
          if (lo === null) lo = b;
          hi = b;
        }
      }
      return lo === null ? null : [lo / NB, (hi + 1) / NB];
    }
    return { S, setup, step, field, width, NB, NI2, D, K };
  }
  L.makePN = makePN;

  if (typeof document === 'undefined' || !document.getElementById('pnsim')) return;

  /* ---------- estación ---------- */
  let pn,
    c1,
    c2,
    c3,
    c4,
    pts = [],
    vSet;
  const S2 = { n: null };
  const A = { NA: 16, ND: 16, V: 0 };
  function drawSim() {
    const S = pn.S,
      w = c1.clientWidth,
      h = 230,
      { c } = L.fit(c1, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const m = 14,
      X = x => m + x * (w - 2 * m),
      Y = y => 28 + y * (h - 56);
    c.fillStyle = rgba(pal.vbf, 0.7);
    c.fillRect(X(0), Y(0), X(S.joined ? 0.5 : 0.49) - X(0), Y(1) - Y(0));
    c.fillStyle = rgba(pal.cbf, 0.7);
    c.fillRect(X(S.joined ? 0.5 : 0.51), Y(0), X(1) - X(S.joined ? 0.5 : 0.51), Y(1) - Y(0));
    const W = pn.width();
    if (S.joined && W) {
      c.fillStyle = rgba(pal.ink, 0.08);
      c.fillRect(X(W[0]), Y(0) - 6, X(W[1]) - X(W[0]), Y(1) - Y(0) + 12);
      L.text(c, 'zona de agotamiento', (X(W[0]) + X(W[1])) / 2, h - 10, pal.ink, 13, 'center', 600);
    }
    c.font = L.font(13, 700);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    S.ions.forEach(o => {
      c.fillStyle = rgba(o.q < 0 ? pal.b : pal.p, 0.75);
      c.fillText(o.q < 0 ? '−' : '+', X(o.x), Y(o.y));
    });
    // se dibuja una posición suavizada: la física (difusión con ruido) no cambia, pero el temblor térmico no marea
    const sm = q => {
      if (q.sx === undefined) {
        q.sx = q.x;
        q.sy = q.y;
      }
      q.sx += (q.x - q.sx) * 0.18;
      q.sy += (q.y - q.sy) * 0.18;
    };
    S.h.forEach(p => {
      sm(p);
      L.dot(c, X(p.sx), Y(p.sy), 3.6, null, pal.vb, 1.7);
    });
    S.e.forEach(p => {
      sm(p);
      L.dot(c, X(p.sx), Y(p.sy), 3.4, pal.cb);
    });
    S.fx.forEach(f => L.dot(c, X(f.x), Y(f.y), 4 + f.t * 20, null, rgba('rgb(224,168,0)', 1 - f.t / 0.5), 2));
    L.text(c, 'lado p (boro)', X(0) + 4, 13, pal.vb, 14, 'left', 700);
    L.text(c, 'lado n (fósforo)', X(1) - 4, 13, pal.cb, 14, 'right', 700);
    L.text(c, 'contacto', X(0) + 4, h - 10, pal.mut, 12, 'left');
    L.text(c, 'contacto', X(1) - 4, h - 10, pal.mut, 12, 'right');
  }
  function drawFields() {
    const S = pn.S,
      w = c2.clientWidth,
      h = 300,
      { c } = L.fit(c2, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const m = 14,
      X = x => m + x * (w - 2 * m),
      NB = pn.NB;
    const yA = 70,
      sA = 55 / Math.max(6, ...Array.from(S.rhoA, Math.abs));
    L.line(c, X(0), yA, X(1), yA, pal.mut, 1);
    for (let b = 0; b < NB; b++) {
      const v = S.rhoA[b];
      c.fillStyle = v > 0 ? rgba(pal.p, 0.6) : rgba(pal.b, 0.6);
      c.fillRect(X(b / NB), yA, (w - 2 * m) / NB, -v * sA);
    }
    L.text(c, 'carga neta ρ(x)', X(0) + 4, 14, pal.ink, 13, 'left', 700);
    let Em = 1;
    for (let b = 0; b <= NB; b++) Em = Math.max(Em, Math.abs(S.E[b]));
    c.beginPath();
    for (let b = 0; b <= NB; b++) {
      const y = yA - (S.E[b] / Em) * 50;
      b ? c.lineTo(X(b / NB), y) : c.moveTo(X(b / NB), y);
    }
    c.strokeStyle = pal.ink;
    c.lineWidth = 2;
    c.stroke();
    L.text(c, 'campo E(x)', X(1) - 4, 14, pal.ink, 13, 'right', 700);
    const yB = 200;
    let pm = 1e-9,
      pn0 = 1e9;
    for (let b = 0; b <= NB; b++) {
      pm = Math.max(pm, S.phi[b]);
      pn0 = Math.min(pn0, S.phi[b]);
    }
    const span = Math.max(4, pm - pn0),
      Yp = v => yB - 50 + ((v - pn0) / span) * 110;
    c.beginPath();
    for (let b = 0; b <= NB; b++) {
      const y = Yp(S.phi[b]);
      b ? c.lineTo(X(b / NB), y) : c.moveTo(X(b / NB), y);
    }
    c.strokeStyle = pal.cb;
    c.lineWidth = 2.5;
    c.stroke();
    L.text(c, 'energía de un electrón, −qφ(x): la barrera', X(0) + 4, yB - 62, pal.cb, 13, 'left', 700);
    const bar = (S.phi[0] - S.phi[NB]) * CONST.VT;
    L.text(c, 'altura ≈ ' + Math.abs(bar).toFixed(2) + ' eV', X(1) - 4, h - 12, pal.ink, 13, 'right', 600);
  }
  function drawIV() {
    const w = c3.clientWidth,
      h = 250,
      { c } = L.fit(c3, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 58,
      x1 = w - 14,
      y0 = h - 40,
      y1 = 16,
      X = v => x0 + ((v + 0.3) / 0.6) * (x1 - x0);
    const Imax = Math.max(20, ...pts.map(p => p[1] * 1.15)),
      Imin = Math.min(-5, ...pts.map(p => p[1] * 1.15)),
      Y = i => y0 - ((i - Imin) / (Imax - Imin)) * (y0 - y1);
    L.line(c, x0, Y(0), x1, Y(0), pal.mut, 1);
    L.line(c, X(0), y1, X(0), y0, pal.mut, 1);
    [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].forEach(v =>
      L.text(c, v.toFixed(1), X(v), y0 + 14, pal.mut, 12, 'center')
    );
    L.text(c, 'voltaje V (V)', x1, y0 + 30, pal.mut, 13, 'right');
    [0, Math.round(Imax / 2), Math.round(Imax)].forEach(i =>
      L.text(c, String(i), x0 - 6, Y(i), pal.mut, 12, 'right')
    );
    L.text(c, 'corriente medida (portadores/s)', x0 + 4, y1 + 2, pal.mut, 13, 'left');
    const pos = pts.filter(p => p[0] > 0.04 && p[1] > 0.3);
    S2.n = null;
    if (pos.length >= 2) {
      const m = pos.length,
        xs = pos.map(p => p[0]),
        ys = pos.map(p => Math.log(p[1]));
      const mx = xs.reduce((a, b) => a + b) / m,
        my = ys.reduce((a, b) => a + b) / m;
      let sxy = 0,
        sxx = 0;
      xs.forEach((x, k) => {
        sxy += (x - mx) * (ys[k] - my);
        sxx += (x - mx) ** 2;
      });
      if (sxx > 1e-6 && sxy > 0) {
        const sl = sxy / sxx,
          a = my - sl * mx;
        S2.n = 1 / (sl * CONST.VT);
        c.beginPath();
        for (let q = 0; q <= 200; q++) {
          const v = -0.3 + (0.6 * q) / 200,
            i = Math.exp(a) * (Math.exp(sl * v) - 1);
          if (i > Imax) break;
          q ? c.lineTo(X(v), Y(i)) : c.moveTo(X(v), Y(i));
        }
        c.strokeStyle = pal.ink;
        c.lineWidth = 2;
        c.setLineDash([6, 4]);
        c.stroke();
        c.setLineDash([]);
        L.text(
          c,
          'ajuste exponencial: I ∝ e^(qV/nkT), n = ' + S2.n.toFixed(1),
          x0 + 4,
          y1 + 22,
          pal.ink,
          13,
          'left',
          600
        );
      }
    }
    pts.forEach(([v, i]) => L.dot(c, X(v), Y(i), 6, pal.vb, pal.panel, 2));
    L.dot(c, X(pn.S.V), Y(L.clamp(pn.S.I, Imin, Imax)), 7, null, pal.vb, 2.5);
  }
  /* modelo analítico (Si, 300 K) */
  function anal(NA, ND, V) {
    const m = L.MAT.Si,
      kT = L.kB * 300,
      ni = L.NI(m, 300),
      g = L.Eg(m, 300),
      q = CONST.q,
      eps = m.eps * CONST.eps0;
    const Vbi = kT * Math.log((NA * ND) / ni / ni),
      Vj = Math.min(V, Vbi - 0.03);
    const W = Math.sqrt(((2 * eps * (Vbi - Vj)) / q) * (1 / NA + 1 / ND)),
      xn = (W * NA) / (NA + ND),
      xp = (W * ND) / (NA + ND);
    return { kT, ni, g, eps, q, Vbi, Vj, W, xn, xp, Em: (q * ND * xn) / eps };
  }
  L.phys.pnAnal = anal;
  function drawBands() {
    const NA = 10 ** A.NA,
      ND = 10 ** A.ND,
      V = A.V,
      J = anal(NA, ND, V),
      R = anal(NA, ND, -2),
      { kT, g, eps, q } = J;
    const Lx = 1.2 * Math.max(R.xn, R.xp),
      Evp = -kT * Math.log(L.MAT.Si.Nv / NA),
      Ecp = Evp + g;
    const phi = x =>
      x <= -J.xp
        ? 0
        : x <= 0
          ? (q * NA * (x + J.xp) ** 2) / (2 * eps)
          : x < J.xn
            ? J.Vbi - J.Vj - (q * ND * (J.xn - x) ** 2) / (2 * eps)
            : J.Vbi - J.Vj;
    const hi = Ecp + 0.3,
      lo = Ecp - (R.Vbi + 2) - g - 0.3;
    const w = c4.clientWidth,
      h = 380,
      { c } = L.fit(c4, h),
      x0 = 50,
      x1 = w - 14;
    const X = x => x0 + ((x + Lx) / (2 * Lx)) * (x1 - x0),
      Y = E => 14 + ((hi - E) / (hi - lo)) * (h - 60);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    c.fillStyle = rgba(pal.ink, 0.08);
    c.fillRect(X(-J.xp), 14, X(J.xn) - X(-J.xp), h - 60);
    const pathE = off => {
      c.beginPath();
      for (let i = 0; i <= 300; i++) {
        const x = -Lx + (2 * Lx * i) / 300,
          E = Ecp - phi(x) - off;
        i ? c.lineTo(X(x), Y(E)) : c.moveTo(X(x), Y(E));
      }
    };
    pathE(0);
    c.strokeStyle = pal.cb;
    c.lineWidth = 2.5;
    c.stroke();
    pathE(g);
    c.strokeStyle = pal.vb;
    c.lineWidth = 2.5;
    c.stroke();
    L.line(c, X(-Lx), Y(0), X(0), Y(0), pal.ink, 2, [7, 5]);
    L.line(c, X(0), Y(J.Vj), X(Lx), Y(J.Vj), pal.ink, 2, [7, 5]);
    L.tsub(c, 'E', 'F', X(-Lx) + 6, Y(0) - 12, pal.ink, 14);
    L.tsub(c, 'E', 'F', X(Lx) - 6, Y(J.Vj) - 12, pal.ink, 14, 'right');
    L.tsub(c, 'E', 'C', X(-Lx) + 6, Y(Ecp) - 12, pal.cb, 14);
    L.tsub(c, 'E', 'V', X(-Lx) + 6, Y(Ecp - g) + 14, pal.vb, 14);
    L.text(
      c,
      'barrera ' + (J.Vbi - J.Vj).toFixed(2) + ' eV',
      (X(-J.xp) + X(J.xn)) / 2,
      26,
      pal.ink,
      13,
      'center',
      600
    );
    L.text(c, 'lado p', x0 + 4, h - 26, pal.vb, 14, 'left', 700);
    L.text(c, 'lado n', x1 - 4, h - 26, pal.cb, 14, 'right', 700);
    L.text(
      c,
      'W = ' + (J.W * 1e4).toFixed(3) + ' µm',
      (X(-J.xp) + X(J.xn)) / 2,
      h - 26,
      pal.ink,
      13,
      'center'
    );
    const $ = L.$,
      Is = q * 1e-3 * J.ni ** 2 * (35 / (1e-2 * NA) + 12 / (1e-2 * ND)),
      I = Is * (Math.exp(V / kT) - 1),
      Ab = Math.abs(I);
    $('#ra-b').textContent = J.Vbi.toFixed(3) + ' V';
    $('#ra-w').textContent = (J.W * 1e4).toFixed(3) + ' µm';
    $('#ra-x').textContent = (J.xp * 1e4).toFixed(3) + ' / ' + (J.xn * 1e4).toFixed(3) + ' µm';
    $('#ra-e').textContent = (J.Em / 1e3).toFixed(1) + ' kV/cm';
    $('#ra-i').innerHTML =
      (I < 0 ? '−' : '') +
      (Ab >= 1e-3
        ? (Ab * 1e3).toPrecision(3) + ' mA'
        : Ab >= 1e-6
          ? (Ab * 1e6).toPrecision(3) + ' µA'
          : L.sci(Ab) + ' A');
  }
  // menos portadores que antes (se aprecia cada uno y la zona de agotamiento sale más ancha); el modelo es el mismo para cualquier número
  let rate = 1,
    paused = false;
  const SIMS = { sym: [220, 220], pn: [340, 120], np: [120, 340] };
  L.reg('union', {
    init() {
      pn = makePN();
      pn.setup(...SIMS.sym);
      c1 = L.$('#pnsim');
      c2 = L.$('#pnfld');
      c3 = L.$('#pniv');
      c4 = L.$('#pnb');
      const join = L.$('#pnjoin');
      join.addEventListener('click', () => {
        if (pn.S.joined) {
          pn.setup(pn.S.NA, pn.S.ND);
          join.textContent = 'Unir las piezas';
        } else {
          pn.S.joined = true;
          join.textContent = 'Separar y reiniciar';
        }
      });
      L.chips(
        '#pnasym',
        [
          ['sym', 'Simétrica'],
          ['pn', 'p⁺n (p más dopado)'],
          ['np', 'pn⁺ (n más dopado)']
        ],
        'sym',
        k => {
          pn.setup(...SIMS[k]);
          join.textContent = 'Unir las piezas';
          pts = [];
        }
      );
      vSet = L.range(
        '#pnV',
        v => (v > 0 ? '+' : '') + v.toFixed(2) + ' V' + (v > 0 ? ' (directa)' : v < 0 ? ' (inversa)' : ''),
        v => (pn.S.V = v)
      );
      L.$('#pnrec').addEventListener('click', () => {
        if (pn.S.joined) {
          pts = pts.filter(p => Math.abs(p[0] - pn.S.V) > 0.005);
          pts.push([pn.S.V, pn.S.I]);
        }
      });
      L.$('#pnclr').addEventListener('click', () => (pts = []));
      L.chips(
        '#pnrate',
        [
          ['0.35', 'Lento'],
          ['1', 'Normal'],
          ['2.5', 'Rápido']
        ],
        '1',
        v => (rate = +v)
      );
      L.$('#pnpause').addEventListener('click', e => {
        paused = !paused;
        e.target.textContent = paused ? 'Continuar' : 'Pausa';
      });
      L.range(
        '#paNA',
        v => L.pw(v) + ' cm⁻³',
        v => {
          A.NA = v;
          drawBands();
        }
      );
      L.range(
        '#paND',
        v => L.pw(v) + ' cm⁻³',
        v => {
          A.ND = v;
          drawBands();
        }
      );
      L.range(
        '#paV',
        v => (v > 0 ? '+' : '') + v.toFixed(2) + ' V',
        v => {
          A.V = v;
          drawBands();
        }
      );
    },
    start() {
      drawBands();
    },
    resize() {
      drawBands();
    },
    frame(dt) {
      const n = 3,
        r = paused ? 0 : rate;
      if (r) for (let k = 0; k < n; k++) pn.step((Math.min(dt, 0.03) / n) * 1.2 * r);
      drawSim();
      drawFields();
      drawIV();
      const W = pn.width(),
        $ = L.$;
      $('#rn-i').textContent = pn.S.joined ? pn.S.I.toFixed(1) + ' /s' : '—';
      $('#rn-w').textContent =
        pn.S.joined && W ? ((W[1] - W[0]) * 100).toFixed(0) + ' % del dispositivo' : '—';
      $('#rn-b').textContent = pn.S.joined
        ? (Math.abs(pn.S.phi[0] - pn.S.phi[pn.NB]) * CONST.VT).toFixed(2) + ' eV'
        : '—';
      $('#rn-n').textContent = pn.S.e.length + ' e⁻, ' + pn.S.h.length + ' h⁺';
    }
  });
})();
