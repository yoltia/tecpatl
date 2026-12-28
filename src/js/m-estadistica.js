(() => {
  const L = LAB,
    { pal, rgba } = L;
  const NL = 14;
  const S = {
    type: 'F',
    N: 10,
    kT: 0.6,
    speed: 60,
    ps: [],
    acc: new Array(NL).fill(0),
    cnt: 0,
    Eacc: 0,
    run: true
  };
  const COLS = [
    '#0b4f8a',
    '#c1121f',
    '#0d8a7a',
    '#a8327f',
    '#c9822b',
    '#6d5bd0',
    '#2f7d32',
    '#8a5a2b',
    '#1d6fa5',
    '#b0306a',
    '#4d6b00',
    '#7a3fb0',
    '#9c6b00',
    '#355c7d',
    '#c0392b',
    '#16a085',
    '#8e44ad',
    '#d35400',
    '#2c3e50',
    '#27ae60'
  ];
  let cv;
  const occOf = st => {
    const o = new Array(NL).fill(0);
    st.ps.forEach(p => o[p.l]++);
    return o;
  };
  const occ = () => occOf(S);
  function reset() {
    S.ps = [];
    const used = new Set();
    for (let i = 0; i < S.N; i++) {
      let l,
        s = 0;
      do {
        l = 4 + Math.floor(Math.random() * (NL - 4));
        s = Math.round(Math.random());
      } while (S.type === 'F' && used.has(l * 2 + s) && used.size < 2 * NL);
      used.add(l * 2 + s);
      S.ps.push({ l, s, y: null, x: null, id: i });
    }
    clearAvg();
  }
  function clearAvg() {
    S.acc.fill(0);
    S.cnt = 0;
    S.Eacc = 0;
  }
  // un barrido de Metropolis sobre el estado st = { type, N, kT, ps }
  function moveStep(st) {
    for (let n = 0; n < st.N; n++) {
      const i = Math.floor(Math.random() * st.N),
        p = st.ps[i],
        a = p.l;
      const b = a + [-2, -1, 1, 2][Math.floor(Math.random() * 4)];
      if (b < 0 || b >= NL) continue;
      let A = Math.exp(-(b - a) / st.kT),
        s = p.s;
      if (st.type === 'F') {
        s = Math.round(Math.random());
        if (st.ps.some(q => q.l === b && q.s === s)) continue;
      }
      if (st.type === 'B') {
        const o = occOf(st);
        A *= (o[b] + 1) / o[a];
      }
      if (Math.random() < A) {
        p.l = b;
        p.s = s;
      }
    }
  }
  L.phys.mc = (type, N, kT, sweeps, burn = 2000) => {
    const st = { type, N, kT, ps: [] },
      used = new Set();
    for (let i = 0; i < N; i++) {
      let l, s;
      do {
        l = Math.floor(Math.random() * NL);
        s = Math.round(Math.random());
      } while (type === 'F' && used.has(l * 2 + s));
      used.add(l * 2 + s);
      st.ps.push({ l, s });
    }
    const acc = new Array(NL).fill(0);
    let c = 0;
    for (let k = 0; k < burn + sweeps; k++) {
      moveStep(st);
      if (k >= burn) {
        occOf(st).forEach((v, j) => (acc[j] += v));
        c++;
      }
    }
    return acc.map(v => v / c);
  };
  L.phys.NL = NL;
  function sweep() {
    moveStep(S);
    const o = occ();
    o.forEach((v, j) => (S.acc[j] += v));
    S.cnt++;
    S.Eacc += S.ps.reduce((s, p) => s + p.l, 0);
  }
  function theory() {
    const kT = S.kT,
      e = [...Array(NL).keys()];
    if (S.type === 'M') {
      const Z = e.reduce((s, x) => s + Math.exp(-x / kT), 0);
      return { n: e.map(x => (S.N * Math.exp(-x / kT)) / Z), mu: null };
    }
    const tot = mu =>
      e.reduce(
        (s, x) =>
          s + (S.type === 'F' ? 2 / (Math.exp((x - mu) / kT) + 1) : 1 / (Math.exp((x - mu) / kT) - 1)),
        0
      );
    let lo = S.type === 'F' ? -30 : -40,
      hi = S.type === 'F' ? NL + 30 : -1e-9;
    for (let k = 0; k < 80; k++) {
      const m = (lo + hi) / 2;
      if (tot(m) > S.N) hi = m;
      else lo = m;
    }
    const mu = (lo + hi) / 2;
    return {
      mu,
      n: e.map(x => (S.type === 'F' ? 2 / (Math.exp((x - mu) / kT) + 1) : 1 / (Math.exp((x - mu) / kT) - 1)))
    };
  }
  function draw() {
    const w = cv.clientWidth,
      h = 480,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const y0 = h - 40,
      y1 = 26,
      Y = j => y0 - (j * (y0 - y1)) / (NL - 1);
    const lx0 = 56,
      lx1 = Math.max(220, w * 0.42),
      hx0 = lx1 + 40,
      hx1 = w - 16;
    // escalera
    for (let j = 0; j < NL; j++) {
      L.line(c, lx0, Y(j), lx1, Y(j), rgba(pal.mut, 0.7), 2);
      L.text(c, j + 'Δ', lx0 - 8, Y(j), pal.mut, 13, 'right');
    }
    L.text(c, 'Energía', lx0 - 8, 10, pal.mut, 13, 'right');
    const o = new Array(NL).fill(0),
      slot = {};
    const r = Math.min(9, ((y0 - y1) / (NL - 1)) * 0.32);
    S.ps.forEach(p => {
      let tx;
      if (S.type === 'F') tx = lx0 + (lx1 - lx0) * (p.s ? 0.62 : 0.38);
      else {
        const k = o[p.l]++;
        tx = lx0 + 16 + k * Math.min(2 * r + 3, (lx1 - lx0 - 30) / Math.max(1, S.N - 1));
      }
      const ty = Y(p.l) - r - 1;
      if (p.x === null) {
        p.x = tx;
        p.y = ty;
      }
      p.x += (tx - p.x) * 0.35;
      p.y += (ty - p.y) * 0.35;
      const col = S.type === 'M' ? COLS[p.id % COLS.length] : S.type === 'F' ? pal.cb : pal.p;
      L.dot(c, p.x, p.y, r, col);
      if (S.type === 'F')
        L.text(c, p.s ? '↓' : '↑', p.x, p.y, '#fff', Math.round(r * 1.5), 'center', 700, false);
      if (S.type === 'M' && r > 6)
        L.text(c, String(p.id + 1), p.x, p.y + 0.5, '#fff', Math.round(r * 1.1), 'center', 700, false);
    });
    // histograma alineado con los niveles
    const th = theory(),
      avg = S.acc.map(v => (S.cnt ? v / S.cnt : 0));
    const nmax = S.type === 'F' ? 2 : Math.max(2, ...th.n, ...avg) * 1.1,
      X = v => hx0 + Math.min(1, v / nmax) * (hx1 - hx0);
    L.line(c, hx0, y1 - 10, hx0, y0 + 10, pal.mut, 1);
    const bh = ((y0 - y1) / (NL - 1)) * 0.55;
    avg.forEach((v, j) => {
      c.fillStyle = rgba(S.type === 'F' ? pal.cb : S.type === 'B' ? pal.p : pal.mut, 0.45);
      c.fillRect(hx0, Y(j) - bh / 2, X(v) - hx0, bh);
    });
    c.beginPath();
    for (let q = 0; q <= 200; q++) {
      const e = (q / 200) * (NL - 1),
        kT = S.kT;
      let v;
      if (S.type === 'M') {
        const Z = [...Array(NL).keys()].reduce((s, x) => s + Math.exp(-x / kT), 0);
        v = (S.N * Math.exp(-e / kT)) / Z;
      } else if (S.type === 'F') v = 2 / (Math.exp((e - th.mu) / kT) + 1);
      else v = 1 / (Math.exp((e - th.mu) / kT) - 1);
      q ? c.lineTo(X(v), Y(e)) : c.moveTo(X(v), Y(e));
    }
    c.strokeStyle = pal.ink;
    c.lineWidth = 2.5;
    c.stroke();
    if (th.mu !== null && th.mu > -0.5 && th.mu < NL - 0.5) {
      L.line(c, hx0, Y(th.mu), hx1, Y(th.mu), pal.vb, 1.5, [6, 4]);
      L.text(c, 'μ', hx1 - 4, Y(th.mu) - 10, pal.vb, 15, 'right', 700);
    }
    L.text(c, '0', hx0, y0 + 22, pal.mut, 13, 'center');
    L.text(c, S.type === 'F' ? '2' : nmax.toFixed(1), hx1, y0 + 22, pal.mut, 13, 'center');
    // el título del eje va un renglón abajo de los números, para que no choque con ellos en pantallas angostas
    L.text(
      c,
      'ocupación promedio por nivel',
      (hx0 + hx1) / 2,
      y0 + (hx1 - hx0 < 260 ? 33 : 22),
      pal.mut,
      13,
      'center'
    );
    L.text(c, 'barras: simulación · curva: teoría', hx1, 12, pal.ink, 13, 'right', 600);
    return th;
  }
  function readouts(th) {
    const $ = L.$;
    $('#rs-e').textContent = S.cnt ? (S.Eacc / S.cnt).toFixed(2) + ' Δ' : '—';
    $('#rs-m').textContent = th.mu === null ? 'no aplica' : th.mu.toFixed(2) + ' Δ';
    $('#rs-c').textContent = S.cnt.toLocaleString('es-MX');
    const name = { F: 'Fermi-Dirac', B: 'Bose-Einstein', M: 'Maxwell-Boltzmann' }[S.type];
    $('#rs-t').textContent = name;
  }
  L.reg('estadistica', {
    init() {
      cv = L.$('#stl');
      L.chips(
        '#stype',
        [
          ['F', 'Fermiones (electrones)'],
          ['B', 'Bosones (fotones, fonones)'],
          ['M', 'Clásicas distinguibles']
        ],
        'F',
        k => {
          S.type = k;
          if (k === 'F' && S.N > 2 * NL) S.N = 2 * NL;
          reset();
        }
      );
      L.range(
        '#sN',
        v => v,
        v => {
          S.N = v;
          reset();
        }
      );
      L.range(
        '#sT',
        v => 'kT = ' + v.toFixed(2) + ' Δ',
        v => {
          S.kT = v;
          clearAvg();
        }
      );
      L.range(
        '#sV',
        v => v + ' barridos/s',
        v => (S.speed = v)
      );
      L.$('#sreset').addEventListener('click', reset);
      L.$('#sclear').addEventListener('click', clearAvg);
      reset();
    },
    frame(dt) {
      S.carry = (S.carry || 0) + S.speed * dt;
      let n = Math.floor(S.carry);
      S.carry -= n;
      while (n-- > 0) sweep();
      readouts(draw());
    }
  });
})();
