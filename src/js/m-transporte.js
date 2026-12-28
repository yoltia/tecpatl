(() => {
  const L = LAB,
    { pal, rgba } = L;
  const QM = 0.6,
    NP = 300,
    AR = 0.5,
    XD = 0.75,
    X0 = 0.22;
  const S = {
    life: 8,
    light: true,
    N: [],
    gen: 0,
    mode: 'deriva',
    E: 0.5,
    tau: 0.2,
    T: 300,
    ps: [],
    tr: [],
    vd: 0,
    t: 0,
    s0: 0,
    pts: [],
    scope: [],
    peak: null
  };
  let cv, cp, eSet;
  const vthT = T => 0.11 * Math.sqrt(T / 300),
    vth = () => vthT(S.T);
  // regla de movimiento: choques al azar con tiempo medio tau y aceleración a entre choques
  function advance(ps, dt, a, tau, v) {
    let sx = 0;
    for (const p of ps) {
      if (Math.random() < dt / tau) {
        p.vx = v * L.gauss();
        p.vy = v * L.gauss();
      }
      p.vx += a * dt;
      p.x += p.vx * dt;
      p.ux += p.vx * dt;
      p.y += p.vy * dt;
      p.x = (p.x + 1) % 1;
      p.y = (p.y + AR) % AR;
      sx += p.vx;
    }
    return sx;
  }
  L.phys.transport = {
    QM,
    vthT,
    run(E, tau, T, dur, n = 3000, dt = 0.005) {
      const v = vthT(T),
        ps = Array.from({ length: n }, () => ({ x: 0.5, y: 0, vx: v * L.gauss(), vy: v * L.gauss(), ux: 0 }));
      let vs = 0,
        k = 0;
      for (let t = 0; t < dur; t += dt) {
        const sx = advance(ps, dt, -QM * E, tau, v);
        if (t > dur / 2) {
          vs += sx / n;
          k++;
        }
      }
      const m = ps.reduce((s, p) => s + p.ux, 0) / n,
        var_ = ps.reduce((s, p) => s + (p.ux - m) ** 2, 0) / n;
      return { vd: vs / k, D: var_ / (2 * dur) };
    }
  };
  function reset() {
    if (S.mode === 'exc') {
      S.ps = [];
      S.tr = [];
      S.t = 0;
      S.N = [];
      S.vd = 0;
      return;
    }
    S.ps = [];
    S.tr = [];
    S.t = 0;
    S.scope = [];
    S.peak = null;
    S.vd = 0;
    const v = vth(),
      pulse = S.mode !== 'deriva',
      x0 = S.mode === 'hs' ? X0 : 0.5;
    for (let i = 0; i < NP; i++)
      S.ps.push({
        x: pulse ? x0 + 0.008 * L.gauss() : Math.random(),
        y: Math.random() * AR,
        vx: v * L.gauss(),
        vy: v * L.gauss(),
        ux: 0
      });
    S.ps.forEach(p => (p.ux = p.x));
    S.s0 = pulse ? 0.008 : 0;
  }
  function excStep(dt) {
    const v = vth();
    S.t += dt;
    if (S.light) {
      S.gen += 40 * dt;
      while (S.gen >= 1) {
        S.gen--;
        S.ps.push({
          x: Math.random() * 0.02,
          y: Math.random() * AR,
          vx: v * L.gauss(),
          vy: v * L.gauss(),
          ux: 0
        });
      }
    }
    S.ps = S.ps.filter(p => {
      if (Math.random() < dt / S.life) return false;
      if (Math.random() < dt / S.tau) {
        p.vx = v * L.gauss();
        p.vy = v * L.gauss();
      }
      p.x += p.vx * dt;
      p.y = (p.y + p.vy * dt + AR) % AR;
      if (p.x < 0) {
        p.x = -p.x;
        p.vx = -p.vx;
      }
      return p.x < 1;
    });
    S.N.push([S.t, S.ps.length]);
    if (S.N.length > 1500) S.N.shift();
  }
  function step(dt) {
    if (S.mode === 'exc') return excStep(dt);
    const v = vth(),
      a = -QM * (S.mode === 'dif' ? 0 : S.E);
    S.t += dt;
    const sx = advance(S.ps, dt, a, S.tau, v);
    S.vd += (sx / NP - S.vd) * Math.min(1, dt * 0.8);
    const h = S.ps[0];
    S.tr.push([h.x, h.y]);
    if (S.tr.length > 500) S.tr.shift();
    if (S.mode === 'hs') {
      const n = S.ps.filter(p => Math.abs(p.ux - XD) < 0.02).length;
      S.scope.push([S.t, n]);
      if (S.scope.length > 2000) S.scope.shift();
      if (!S.peak || n > S.peak[1]) S.peak = [S.t, n];
    }
  }
  function draw() {
    const w = cv.clientWidth,
      h = Math.min(360, Math.round(w * AR)),
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const X = x => x * w,
      Y = y => (y / AR) * h;
    const Ef = S.mode === 'dif' || S.mode === 'exc' ? 0 : S.E;
    if (Ef) {
      c.globalAlpha = 0.18;
      for (let yy = 30; yy < h; yy += 60)
        for (let xx = 40; xx < w; xx += 90) {
          const d = Math.sign(Ef);
          L.line(c, xx - 20 * d, yy, xx + 20 * d, yy, pal.ink, 2);
          c.beginPath();
          c.moveTo(xx + 20 * d, yy);
          c.lineTo(xx + 12 * d, yy - 5);
          c.lineTo(xx + 12 * d, yy + 5);
          c.fillStyle = pal.ink;
          c.fill();
        }
      c.globalAlpha = 1;
    }
    if (S.mode === 'exc' && S.light) {
      const g = c.createLinearGradient(0, 0, 60, 0);
      g.addColorStop(0, 'rgba(224,168,0,.55)');
      g.addColorStop(1, 'rgba(224,168,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 60, h);
      L.text(c, 'luz', 10, 14, pal.ink, 13, 'left', 700);
    }
    if (S.mode === 'hs') {
      c.fillStyle = rgba(pal.vb, 0.12);
      c.fillRect(X(XD - 0.02), 0, X(0.04), h);
      L.text(c, 'detector', X(XD), 14, pal.vb, 13, 'center', 700);
      L.line(c, X(X0), 0, X(X0), h, rgba(pal.ink, 0.4), 1.5, [5, 5]);
      L.text(c, 'inyección', X(X0), 14, pal.mut, 13, 'center');
    }
    S.ps.forEach((p, i) => {
      if (i) L.dot(c, X(p.x), Y(p.y), 2.6, rgba(pal.cb, 0.75));
    });
    if (S.mode === 'deriva') {
      c.beginPath();
      let prev = null;
      S.tr.forEach(([x, y]) => {
        if (!prev || Math.abs(x - prev[0]) > 0.5 || Math.abs(y - prev[1]) > AR / 2) c.moveTo(X(x), Y(y));
        else c.lineTo(X(x), Y(y));
        prev = [x, y];
      });
      c.strokeStyle = pal.vb;
      c.lineWidth = 1.8;
      c.stroke();
      L.dot(c, X(S.ps[0].x), Y(S.ps[0].y), 6, pal.vb, pal.panel, 2);
    }
    if (Ef) L.text(c, 'campo E ' + (Ef > 0 ? '→' : '←'), w - 10, h - 14, pal.ink, 14, 'right', 700);
  }
  function plot() {
    const w = cp.clientWidth,
      h = 250,
      { c } = L.fit(cp, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 56,
      x1 = w - 14,
      y0 = h - 38,
      y1 = 14,
      mu = QM * S.tau;
    if (S.mode === 'exc') {
      const half = (x1 - x0) / 2 - 20,
        nb = 30,
        hist = new Array(nb).fill(0);
      S.ps.forEach(p => {
        const b = Math.floor(p.x * nb);
        if (b >= 0 && b < nb) hist[b]++;
      });
      const Ld = Math.sqrt(vth() ** 2 * S.tau * S.life),
        mx = Math.max(8, ...hist) * 1.1,
        X = x => x0 + x * half,
        Hh = n => y0 - (n / mx) * (y0 - y1);
      hist.forEach((n, b) => {
        c.fillStyle = rgba(pal.cb, 0.45);
        c.fillRect(X(b / nb) + 1, Hh(n), half / nb - 2, y0 - Hh(n));
      });
      const n0 = (40 * S.life * (1 - Math.exp(-1 / nb / Ld))) / (1 - Math.exp(-1 / Ld));
      c.beginPath();
      for (let q = 0; q <= 100; q++) {
        const x = q / 100;
        q ? c.lineTo(X(x), Hh(n0 * Math.exp(-x / Ld))) : c.moveTo(X(x), Hh(n0));
      }
      c.strokeStyle = pal.ink;
      c.lineWidth = 2;
      c.stroke();
      L.line(c, x0, y0, x0 + half, y0, pal.mut, 1);
      L.text(c, 'distancia desde la cara iluminada', x0 + half, y0 + 20, pal.mut, 12, 'right');
      // en pantallas angostas el título se parte en dos renglones para no invadir el panel de la derecha
      if (bx0 - x0 > 230) L.text(c, 'perfil Δn(x) · curva: e^(−x/L_D)', x0, y1 + 4, pal.ink, 12, 'left', 600);
      else {
        L.text(c, 'perfil Δn(x)', x0, y1 + 4, pal.ink, 12, 'left', 600);
        L.text(c, 'curva: e^(−x/L_D)', x0, y1 + 19, pal.mut, 11, 'left');
      }
      const bx0 = x0 + half + 40,
        bx1 = x1,
        tm = Math.max(6, S.t),
        nm = Math.max(10, ...S.N.map(p => p[1])) * 1.1,
        T = t => bx0 + ((t - Math.max(0, S.t - 12)) / 12) * (bx1 - bx0),
        Nn = n => y0 - (n / nm) * (y0 - y1);
      L.line(c, bx0, y0, bx1, y0, pal.mut, 1);
      L.line(c, bx0, y1, bx0, y0, pal.mut, 1);
      c.beginPath();
      S.N.filter(p => p[0] > S.t - 12).forEach(([t, n], i) =>
        i ? c.lineTo(T(t), Nn(n)) : c.moveTo(T(t), Nn(n))
      );
      c.strokeStyle = pal.vb;
      c.lineWidth = 2;
      c.stroke();
      if (bx1 - bx0 > 220)
        L.text(c, 'portadores en exceso contra tiempo', bx0 + 4, y1 + 4, pal.ink, 12, 'left', 600);
      else {
        L.text(c, 'portadores en exceso', bx0 + 4, y1 + 4, pal.ink, 12, 'left', 600);
        L.text(c, 'contra tiempo', bx0 + 4, y1 + 19, pal.mut, 11, 'left');
      }
      L.text(c, 'últimos 12 s', bx1, y0 + 20, pal.mut, 12, 'right');
      return;
    }
    if (S.mode === 'deriva') {
      const X = e => x0 + ((e + 1) / 2) * (x1 - x0),
        V = v => (y0 + y1) / 2 - ((v / 0.32) * (y0 - y1)) / 2;
      L.line(c, x0, V(0), x1, V(0), pal.mut, 1);
      L.line(c, X(0), y1, X(0), y0, pal.mut, 1);
      L.line(c, X(-1), V(mu), X(1), V(-mu), pal.ink, 2, [6, 4]);
      L.text(c, 'teoría: v = −μE', X(0.95), V(-mu * 0.95) - 14, pal.ink, 13, 'right', 600);
      S.pts.forEach(([e, v]) => L.dot(c, X(e), V(L.clamp(v, -0.32, 0.32)), 6, pal.vb, pal.panel, 2));
      L.dot(c, X(S.E), V(L.clamp(S.vd, -0.32, 0.32)), 7, null, pal.vb, 2.5);
      L.text(c, 'campo E', x1, y0 + 20, pal.mut, 13, 'right');
      L.text(c, 'velocidad de deriva', x0 + 4, y1 + 4, pal.mut, 13, 'left');
    } else if (S.mode === 'dif') {
      const nb = 50,
        hist = new Array(nb).fill(0);
      S.ps.forEach(p => {
        const b = Math.floor(p.x * nb);
        if (b >= 0 && b < nb) hist[b]++;
      });
      const D = vth() ** 2 * S.tau,
        s = Math.sqrt(S.s0 ** 2 + 2 * D * S.t),
        mx = Math.max(12, ...hist);
      const X = x => x0 + x * (x1 - x0),
        Hh = n => y0 - (n / mx) * (y0 - y1);
      hist.forEach((n, b) => {
        c.fillStyle = rgba(pal.cb, 0.45);
        c.fillRect(X(b / nb) + 1, Hh(n), (x1 - x0) / nb - 2, y0 - Hh(n));
      });
      c.beginPath();
      for (let q = 0; q <= 300; q++) {
        const x = q / 300,
          g = ((NP / nb) * Math.exp(-((x - 0.5) ** 2) / (2 * s * s))) / (s * Math.sqrt(2 * Math.PI));
        q ? c.lineTo(X(x), Hh(Math.min(g, mx * 1.2))) : c.moveTo(X(x), Hh(g));
      }
      c.strokeStyle = pal.ink;
      c.lineWidth = 2.2;
      c.stroke();
      L.line(c, x0, y0, x1, y0, pal.mut, 1);
      L.text(c, 'posición x', x1, y0 + 20, pal.mut, 13, 'right');
      L.text(
        c,
        'barras: simulación · curva: gaussiana con σ² = σ₀² + 2Dt',
        x0,
        y1 + 4,
        pal.ink,
        13,
        'left',
        600
      );
    } else {
      const tm = Math.max(4, S.t),
        mx = Math.max(10, S.peak ? S.peak[1] * 1.15 : 10);
      const X = t => x0 + (t / tm) * (x1 - x0),
        Hh = n => y0 - (n / mx) * (y0 - y1);
      c.beginPath();
      S.scope.forEach(([t, n], q) => (q ? c.lineTo(X(t), Hh(n)) : c.moveTo(X(t), Hh(n))));
      c.strokeStyle = pal.vb;
      c.lineWidth = 2;
      c.stroke();
      L.line(c, x0, y0, x1, y0, pal.mut, 1);
      if (S.peak && S.peak[1] > 5) {
        L.line(c, X(S.peak[0]), y1, X(S.peak[0]), y0, pal.ink, 1.2, [4, 4]);
        L.text(c, 'llegada del pico', X(S.peak[0]) + 6, y1 + 8, pal.ink, 13, 'left', 600);
      }
      L.text(c, 'tiempo', x1, y0 + 20, pal.mut, 13, 'right');
      L.text(c, 'señal en el detector', x0 + 4, y1 + 26, pal.mut, 13, 'left');
    }
  }
  function readouts() {
    const $ = L.$,
      mu = QM * S.tau,
      D = vth() ** 2 * S.tau,
      kq = vth() ** 2 / QM;
    const spans = L.$$('#v-transporte .read span');
    if (!S.lab0) S.lab0 = spans.map(s => s.innerHTML);
    const LX = [
      'Portadores en exceso ahora',
      'Esperados en estado estacionario',
      'Movilidad μ',
      'D teórica',
      'Longitud de difusión',
      'Tiempo de vida'
    ];
    spans.forEach((s, i) => (s.innerHTML = S.mode === 'exc' ? LX[i] : S.lab0[i]));
    if (S.mode === 'exc') {
      const Ld = Math.sqrt(D * S.life),
        m = S.ps.length ? S.ps.reduce((a, p) => a + p.x, 0) / S.ps.length : 0;
      $('#rt-v').textContent = S.ps.length;
      $('#rt-vt').textContent = (40 * S.life).toFixed(0) + ' (G·τ)';
      $('#rt-mu').textContent = mu.toFixed(3);
      $('#rt-d').textContent = D.toFixed(4);
      $('#rt-dm').textContent = 'teórica ' + Ld.toFixed(3) + ' · medida ' + m.toFixed(3);
      $('#rt-k').textContent = 'τ = ' + S.life.toFixed(1) + ' s';
      return;
    }
    $('#rt-v').textContent = S.mode === 'deriva' ? S.vd.toFixed(3) : '—';
    $('#rt-vt').textContent = S.mode === 'deriva' ? (-mu * S.E).toFixed(3) : '—';
    $('#rt-mu').textContent = mu.toFixed(3);
    $('#rt-d').textContent = D.toFixed(4);
    let Dm = '—';
    if (S.mode === 'dif' && S.t > 1.5) {
      const m = S.ps.reduce((s, p) => s + p.ux, 0) / NP,
        v = S.ps.reduce((s, p) => s + (p.ux - m) ** 2, 0) / NP;
      Dm = ((v - S.s0 ** 2) / (2 * S.t)).toFixed(4);
    }
    if (S.mode === 'hs' && S.peak && S.peak[1] > 5 && S.t > S.peak[0] + 1) {
      Dm = 'μ medida = ' + ((XD - X0) / S.peak[0] / Math.abs(S.E)).toFixed(3);
    }
    $('#rt-dm').textContent = Dm;
    $('#rt-k').textContent = 'D/μ = ' + (D / mu).toFixed(4) + ' · kT/q = ' + kq.toFixed(4);
  }
  L.reg('transporte', {
    init() {
      cv = L.$('#tr');
      cp = L.$('#trp');
      L.chips(
        '#tmode',
        [
          ['deriva', 'Deriva'],
          ['dif', 'Difusión'],
          ['hs', 'Haynes-Shockley'],
          ['exc', 'Portadores en exceso']
        ],
        'deriva',
        k => {
          S.mode = k;
          if (k === 'hs' && S.E >= 0) eSet.set(-0.6);
          L.$('#tinfo').innerHTML = {
            deriva:
              'Electrones distribuidos uniformemente. El rojo deja su trayectoria: zigzag térmico con un corrimiento lento por el campo. Usa "Registrar punto" con varios campos.',
            dif: 'Todos los electrones salen del centro. Sin campo, el pulso solo se ensancha.',
            hs: 'Un pulso de portadores se inyecta a la izquierda, el campo lo arrastra y el detector mide cuándo llega y qué tan ancho es.',
            exc: 'La luz genera portadores en la cara izquierda. Cada uno vive en promedio un tiempo τ antes de recombinarse, y mientras tanto se difunde. Apaga la luz para ver el decaimiento.'
          }[k];
          L.$('#texc').style.display = k === 'exc' ? '' : 'none';
          reset();
        }
      );
      eSet = L.range(
        '#tE',
        v => v.toFixed(2),
        v => (S.E = v)
      );
      L.range(
        '#ttau',
        v => v.toFixed(2) + ' s',
        v => (S.tau = v)
      );
      L.range(
        '#tT',
        v => v + ' K',
        v => (S.T = v)
      );
      L.$('#treset').addEventListener('click', reset);
      L.range(
        '#tlife',
        v => v.toFixed(1) + ' s',
        v => (S.life = v)
      );
      L.$('#tlight').addEventListener('change', e => (S.light = e.target.checked));
      L.$('#trec').addEventListener('click', () => {
        if (S.mode === 'deriva') S.pts.push([S.E, S.vd]);
      });
      L.$('#tclr').addEventListener('click', () => (S.pts = []));
      reset();
      L.$('#tinfo').textContent =
        'Electrones distribuidos uniformemente. El rojo deja su trayectoria: zigzag térmico con un corrimiento lento por el campo. Usa "Registrar punto" con varios campos.';
    },
    frame(dt) {
      for (let k = 0; k < 2; k++) step(dt / 2);
      draw();
      plot();
      readouts();
    }
  });
})();
