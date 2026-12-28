(() => {
  const L = LAB,
    { pal, rgba } = L;
  const BM = {
    Si: ['Silicio', 1.12],
    Ge: ['Germanio', 0.66],
    GaAs: ['GaAs', 1.42],
    GaN: ['GaN', 3.4],
    C: ['Diamante', 5.5],
    M: ['Metal', -1]
  };
  const Ns = [1, 2, 3, 4, 6, 8, 12, 16, 32, 64];
  const S = { m: 'Si', N: 8, a: 1, view: 'lev', sel: { b: 'v', j: 1 }, hit: [] };
  let cvA,
    cvB,
    t0 = 0;
  const t = a => t0 * Math.exp(-(a - 1) / 0.45);
  const lev = (E0, N, tt) =>
    Array.from({ length: N }, (_, q) => E0 - 2 * tt * Math.cos(((q + 1) * Math.PI) / (N + 1)));

  L.phys.tbLevels = lev;
  function drawChain() {
    const w = cvA.clientWidth,
      h = 230,
      { c } = L.fit(cvA, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const N = S.N,
      a = S.a,
      span = Math.max((N - 1) * a, 0.001) + 2.2,
      sc = (w - 30) / span;
    const X = x => w / 2 + x * sc,
      xs = Array.from({ length: N }, (_, m) => (m - (N - 1) / 2) * a);
    const yA = 150,
      base = 200;
    // pozos de potencial
    c.beginPath();
    for (let px = 0; px <= w; px += 2) {
      const x = (px - w / 2) / sc;
      let V = 0;
      xs.forEach(m => (V -= 1 / Math.sqrt((x - m) ** 2 + 0.02)));
      const y = 140 + Math.min(70, -V * 7);
      px ? c.lineTo(px, y) : c.moveTo(px, y);
    }
    c.strokeStyle = rgba(pal.mut, 0.6);
    c.lineWidth = 1.5;
    c.stroke();
    // función de onda del estado elegido
    const { b, j } = S.sel,
      wd = b === 'v' ? 0.28 : 0.42,
      col = b === 'v' ? pal.vb : pal.cb;
    const cm = xs.map((_, m) => Math.sin(((m + 1) * j * Math.PI) / (N + 1)));
    const pts = [];
    let mx = 1e-9;
    for (let px = 0; px <= w; px += 1.5) {
      const x = (px - w / 2) / sc;
      let p = 0;
      xs.forEach((m, q) => (p += cm[q] * Math.exp(-Math.abs(x - m) / wd)));
      pts.push([px, p]);
      mx = Math.max(mx, Math.abs(p));
    }
    const Y = p => 80 - (p / mx) * 58;
    L.line(c, 0, 80, w, 80, rgba(pal.mut, 0.5), 1, [3, 4]);
    c.beginPath();
    c.moveTo(0, 80);
    pts.forEach(([px, p]) => c.lineTo(px, Y(p)));
    c.lineTo(w, 80);
    c.closePath();
    c.fillStyle = rgba(col, 0.15);
    c.fill();
    c.beginPath();
    pts.forEach(([px, p], q) => (q ? c.lineTo(px, Y(p)) : c.moveTo(px, Y(p))));
    c.strokeStyle = col;
    c.lineWidth = 2.5;
    c.stroke();
    // átomos
    const r = L.clamp(sc * 0.18, 3, 14);
    xs.forEach(m => L.dot(c, X(m), 196, r, pal.si));
    L.text(c, 'ψ(x)', 12, 22, col, 15, 'left', 700);
    L.text(
      c,
      `${b === 'v' ? 'banda de valencia' : 'banda de conducción'}, estado ${j} de ${N}: ${j - 1} ${j - 1 === 1 ? 'nodo' : 'nodos'}`,
      w - 12,
      22,
      pal.ink,
      14,
      'right',
      600
    );
    L.text(c, 'pozos de potencial de los núcleos', w - 12, h - 12, pal.mut, 13, 'right');
  }

  function drawLevels() {
    const w = cvB.clientWidth,
      h = 420,
      { c } = L.fit(cvB, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const ym = 4 + 2 * t(0.8) + 0.6,
      x0 = 48,
      x1 = w * 0.55,
      l0 = x1 + 34,
      l1 = w - 14;
    const X = x => x0 + ((x - 0.8) / 3.2) * (x1 - x0),
      Y = E => 14 + ((ym - E) / (2 * ym)) * (h - 58);
    const env = (E0, col) => {
      c.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = 0.8 + (3.2 * i) / 80;
        c.lineTo(X(x), Y(E0 + 2 * t(x)));
      }
      for (let i = 80; i >= 0; i--) {
        const x = 0.8 + (3.2 * i) / 80;
        c.lineTo(X(x), Y(E0 - 2 * t(x)));
      }
      c.fillStyle = col;
      c.fill();
    };
    env(-4, pal.vbf);
    env(4, pal.cbf);
    L.line(c, X(1), 14, X(1), h - 44, pal.mut, 1, [3, 4]);
    L.text(c, 'cristal real', X(1) + 5, 24, pal.mut, 13);
    L.line(c, X(S.a), 14, X(S.a), h - 44, pal.ink, 2);
    L.line(c, x0, h - 44, x1, h - 44, pal.mut, 1);
    L.line(c, x0, 14, x0, h - 44, pal.mut, 1);
    L.text(c, 'distancia entre átomos a/a₀ →', (x0 + x1) / 2, h - 26, pal.mut, 13, 'center');
    c.save();
    c.translate(16, (h - 44) / 2);
    c.rotate(-Math.PI / 2);
    L.text(c, 'Energía (eV)', 0, 0, pal.mut, 13, 'center');
    c.restore();
    L.text(c, 'conducción', X(3.9), Y(4) - 10, pal.cb, 14, 'right', 600);
    L.text(c, 'valencia', X(3.9), Y(-4) + 14, pal.vb, 14, 'right', 600);
    const tt = t(S.a),
      V = lev(-4, S.N, tt),
      Cc = lev(4, S.N, tt);
    S.hit = [];
    if (S.view === 'lev') {
      c.fillStyle = pal.bg;
      c.fillRect(l0 - 10, 8, l1 - l0 + 20, h - 46);
      const lw = S.N > 16 ? 1.2 : 2.5;
      [
        ['v', V, pal.vb],
        ['c', Cc, pal.cb]
      ].forEach(([b, arr, col]) =>
        arr.forEach((E, q) => {
          const on = S.sel.b === b && S.sel.j === q + 1;
          L.line(c, l0, Y(E), l1, Y(E), on ? pal.ink : col, on ? 4 : lw, b === 'c' && !on ? [6, 3] : null);
          S.hit.push({ b, j: q + 1, x: (l0 + l1) / 2, y: Y(E) });
        })
      );
      L.text(c, S.N + (S.N === 1 ? ' átomo' : ' átomos'), (l0 + l1) / 2, h - 26, pal.mut, 13, 'center');
      L.text(c, 'llenos', l1 - 4, Y(Math.max(...V)) + 14, pal.vb, 13, 'right');
      L.text(c, 'vacíos', l1 - 4, Y(Math.min(...Cc)) - 12, pal.cb, 13, 'right');
    } else {
      const k0 = l0 + 6,
        k1 = l1 - 6,
        K = k => k0 + (k / Math.PI) * (k1 - k0);
      c.fillStyle = pal.bg;
      c.fillRect(l0 - 10, 8, l1 - l0 + 20, h - 46);
      [
        [-4, pal.vb],
        [4, pal.cb]
      ].forEach(([E0, col]) => {
        c.beginPath();
        for (let i = 0; i <= 60; i++) {
          const k = (Math.PI * i) / 60;
          c.lineTo(K(k), Y(E0 - 2 * tt * Math.cos(k)));
        }
        c.strokeStyle = rgba(col, 0.5);
        c.lineWidth = 1.5;
        c.setLineDash([4, 4]);
        c.stroke();
        c.setLineDash([]);
      });
      [
        ['v', V, pal.vb],
        ['c', Cc, pal.cb]
      ].forEach(([b, arr, col]) =>
        arr.forEach((E, q) => {
          const k = ((q + 1) * Math.PI) / (S.N + 1),
            on = S.sel.b === b && S.sel.j === q + 1;
          L.dot(c, K(k), Y(E), on ? 7 : 4.5, on ? pal.ink : col);
          S.hit.push({ b, j: q + 1, x: K(k), y: Y(E) });
        })
      );
      L.line(c, k0, h - 44, k1, h - 44, pal.mut, 1);
      L.text(c, '0', k0, h - 32, pal.mut, 13, 'center');
      L.text(c, 'π/a', k1, h - 32, pal.mut, 13, 'center');
      L.text(c, 'número de onda k', (k0 + k1) / 2, h - 18, pal.mut, 13, 'center');
    }
    const vt = Math.max(...V),
      cb = Math.min(...Cc),
      gN = cb - vt;
    if (gN > 0.15) {
      const xm = S.view === 'lev' ? l0 + (l1 - l0) * 0.3 : l0 + (l1 - l0) * 0.5;
      L.line(c, xm, Y(vt) - 3, xm, Y(cb) + 3, pal.ink, 1.5);
      L.text(c, 'gap ' + gN.toFixed(2) + ' eV', xm + 8, (Y(vt) + Y(cb)) / 2, pal.ink, 14, 'left', 700);
    }
    return { gN, gC: 8 - 4 * tt };
  }
  function readouts(g) {
    const $ = L.$,
      { gN, gC } = g,
      lam = gN > 0 ? CONST.hc / gN : 0;
    $('#rb-g').textContent = gN > 0 ? gN.toFixed(2) + ' eV' : 'sin gap';
    $('#rb-c').textContent = gC > 0 ? gC.toFixed(2) + ' eV' : 'sin gap';
    $('#rb-l').textContent = gN > 0.05 ? Math.round(lam) + ' nm' : '—';
    $('#rb-r').textContent =
      gN <= 0.05 ? '—' : lam < 380 ? 'ultravioleta' : lam <= 750 ? 'visible' : 'infrarrojo';
    $('#rb-v').textContent =
      gN <= 0
        ? 'Conductor: las bandas se traslapan y hay estados vacíos justo arriba de los llenos.'
        : gN < 4
          ? 'Semiconductor: gap moderado; la temperatura o la luz pueden cruzarlo.'
          : 'Aislante: el gap es demasiado grande para cruzarlo a temperatura ambiente.';
  }
  function all() {
    drawChain();
    readouts(drawLevels());
  }
  L.reg('bandas', {
    init() {
      cvA = L.$('#bch');
      cvB = L.$('#blev');
      const setT = () => (t0 = (8 - BM[S.m][1]) / 4);
      setT();
      L.chips(
        '#bmat',
        Object.entries(BM).map(([k, v]) => [k, v[0]]),
        'Si',
        k => {
          S.m = k;
          setT();
          all();
        }
      );
      L.chips(
        '#bview',
        [
          ['lev', 'Niveles'],
          ['ek', 'Relación E(k)']
        ],
        'lev',
        k => {
          S.view = k;
          all();
        }
      );
      L.range(
        '#bn',
        v => Ns[v],
        v => {
          S.N = Ns[v];
          S.sel.j = Math.min(S.sel.j, S.N);
          all();
        }
      );
      L.range(
        '#ba',
        v => 'a/a₀ = ' + v.toFixed(2),
        v => {
          S.a = v;
          all();
        }
      );
      cvB.addEventListener('click', ev => {
        const r = cvB.getBoundingClientRect(),
          x = ev.clientX - r.left,
          y = ev.clientY - r.top;
        let best = null,
          d = 22;
        S.hit.forEach(p => {
          const dd =
            S.view === 'lev' ? (x > cvB._w * 0.55 ? Math.abs(p.y - y) : 99) : Math.hypot(p.x - x, p.y - y);
          if (dd < d) {
            d = dd;
            best = p;
          }
        });
        if (best) {
          S.sel = { b: best.b, j: best.j };
          all();
        }
      });
      // el botón elegido se marca como los demás grupos de opciones
      L.$$('#bsel button').forEach(b =>
        b.addEventListener('click', () => {
          const [band, pos] = b.dataset.k.split('-');
          S.sel = { b: band, j: pos === 'lo' ? 1 : S.N };
          L.$$('#bsel button').forEach(x => x.setAttribute('aria-pressed', x === b));
          all();
        })
      );
    },
    start: all,
    resize: all
  });
})();
