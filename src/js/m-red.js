(() => {
  const L = LAB,
    { pal, rgba } = L;
  const Ed = 0.045,
    Ea = 0.045;

  /* motor de la red, se usa en la estación y en la portada */
  function makeLattice(C, R) {
    const S = {
      C,
      R,
      T: 300,
      E: 0,
      light: false,
      atoms: [],
      bonds: [],
      ab: [],
      nb: [],
      el: [],
      fx: [],
      ph: [],
      cur: 0,
      pause: false,
      Eg: 1.12
    };
    for (let j = 0; j < R; j++)
      for (let i = 0; i < C; i++) S.atoms.push({ i, j, t: 'Si', ion: 0, ang: Math.random() * 6.28 });
    const id = (i, j) => ((j + R) % R) * C + ((i + C) % C);
    for (let k = 0; k < C * R; k++) {
      const { i, j } = S.atoms[k];
      S.bonds.push({ a: k, b: id(i + 1, j), h: 1, mx: i + 1, my: j + 0.5, ne: 2, hb: -1 });
      S.bonds.push({ a: k, b: id(i, j + 1), h: 0, mx: i + 0.5, my: j + 1, ne: 2, hb: -1 });
    }
    for (let k = 0; k < C * R; k++) {
      const { i, j } = S.atoms[k];
      S.ab.push([2 * k, 2 * k + 1, 2 * id(i - 1, j), 2 * id(i, j - 1) + 1]);
    }
    S.bonds.forEach((b, n) => {
      const s = new Set([...S.ab[b.a], ...S.ab[b.b]]);
      s.delete(n);
      S.nb.push([...s]);
    });
    const wrap = (d, P) => d - P * Math.round(d / P);

    function setAtom(k, t) {
      const a = S.atoms[k];
      if (a.t === 'B')
        S.ab[k].forEach(n => {
          if (S.bonds[n].hb === k) {
            S.bonds[n].hb = -1;
            S.bonds[n].ne = 2;
          }
        });
      a.t = t;
      a.ion = 0;
      if (t === 'B') {
        const free = S.ab[k].filter(n => S.bonds[n].ne === 2);
        if (free.length) {
          const n = free[Math.floor(Math.random() * free.length)];
          S.bonds[n].ne = 1;
          S.bonds[n].hb = k;
        } else a.ion = -1;
      }
    }
    function reset() {
      S.el = [];
      S.fx = [];
      S.ph = [];
      S.cur = 0;
      S.bonds.forEach(b => {
        b.ne = 2;
        b.hb = -1;
      });
      S.atoms.forEach((a, k) => {
        const t = a.t;
        a.t = 'Si';
        a.ion = 0;
        if (t !== 'Si') setAtom(k, t);
      });
    }
    function newElectron(x, y) {
      const v = 1.1 * Math.sqrt(S.T / 300),
        th = Math.random() * 6.283;
      S.el.push({ x, y, vx: v * Math.cos(th), vy: v * Math.sin(th), tr: [] });
    }
    function genPair(n) {
      const b = S.bonds[n];
      if (b.ne !== 2 || b.hb !== -1) return false;
      b.ne = 1;
      newElectron(b.mx, b.my);
      S.fx.push({ x: b.mx, y: b.my, t: 0, c: 'g' });
      return true;
    }
    function step(dt) {
      if (S.pause) return;
      const kT = L.kB * Math.max(S.T, 5),
        vth = 1.1 * Math.sqrt(S.T / 300);
      // generación térmica (tasa comprimida)
      const G = 2 * Math.exp((-0.4 * S.Eg) / (2 * kT)) * S.bonds.length * dt;
      let ng = Math.floor(G) + (Math.random() < G % 1 ? 1 : 0);
      while (ng-- > 0) genPair(Math.floor(Math.random() * S.bonds.length));
      // luz
      if (S.light && Math.random() < 5 * dt) {
        const n = Math.floor(Math.random() * S.bonds.length),
          b = S.bonds[n];
        S.ph.push({ n, x0: b.mx - 2, y0: -0.5, t: 0 });
      }
      S.ph = S.ph.filter(p => {
        p.t += dt * 2.5;
        if (p.t >= 1) {
          genPair(p.n);
          return false;
        }
        return true;
      });
      // donadores y aceptores
      const pion = 4 * Math.exp(-Ed / kT) * dt;
      S.atoms.forEach((a, k) => {
        a.ang += dt * 3;
        if (a.t === 'P' && a.ion === 0 && Math.random() < pion) {
          a.ion = 1;
          newElectron(a.i + 0.5 + 0.42 * Math.cos(a.ang), a.j + 0.5 + 0.42 * Math.sin(a.ang));
        }
        if (a.t === 'B' && a.ion === 0) {
          const hn = S.ab[k].find(n => S.bonds[n].hb === k);
          if (hn === undefined) return;
          if (Math.random() < 3 * dt) {
            // el hueco ligado da vueltas alrededor del boro
            const o = S.ab[k].filter(n => S.bonds[n].ne === 2 && S.bonds[n].hb === -1);
            if (o.length) {
              const m = o[Math.floor(Math.random() * o.length)];
              S.bonds[hn].ne = 2;
              S.bonds[hn].hb = -1;
              S.bonds[m].ne = 1;
              S.bonds[m].hb = k;
            }
          } else if (Math.random() < 4 * Math.exp(-Ea / kT) * dt) {
            const o = S.nb[hn].filter(
              n => S.bonds[n].ne === 2 && S.bonds[n].hb === -1 && !S.ab[k].includes(n)
            );
            if (o.length) {
              const m = o[Math.floor(Math.random() * o.length)];
              S.bonds[hn].ne = 2;
              S.bonds[hn].hb = -1;
              S.bonds[m].ne = 1;
              a.ion = -1;
            }
          }
        }
      });
      // electrones libres
      let flow = 0;
      const keep = [];
      for (const e of S.el) {
        if (Math.random() < dt / 0.4) {
          const th = Math.random() * 6.283,
            v = vth * (0.6 + 0.8 * Math.random());
          e.vx = v * Math.cos(th);
          e.vy = v * Math.sin(th);
        }
        e.vx += -S.E * 4 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        flow -= e.vx * dt;
        e.tr.push([e.x, e.y]);
        if (e.tr.length > 14) e.tr.shift();
        if (e.x < 0 || e.x >= C || e.y < 0 || e.y >= R) {
          e.x = (e.x + C) % C;
          e.y = (e.y + R) % R;
          e.tr = [];
        }
        let gone = false;
        // recombinación con huecos libres
        for (let n = 0; n < S.bonds.length && !gone; n++) {
          const b = S.bonds[n];
          if (b.ne === 1 && b.hb === -1) {
            const dx = wrap(e.x - b.mx, C),
              dy = wrap(e.y - b.my, R);
            if (dx * dx + dy * dy < 0.12 && Math.random() < 1 - Math.exp(-8 * dt)) {
              b.ne = 2;
              gone = true;
              S.fx.push({ x: b.mx, y: b.my, t: 0, c: 'r' });
            }
          }
        }
        // captura por un donador ionizado
        if (!gone)
          for (const a of S.atoms) {
            if (a.t === 'P' && a.ion === 1) {
              const dx = wrap(e.x - a.i - 0.5, C),
                dy = wrap(e.y - a.j - 0.5, R);
              if (dx * dx + dy * dy < 0.25 && Math.random() < 1 - Math.exp(-5 * dt)) {
                a.ion = 0;
                gone = true;
                break;
              }
            }
          }
        if (!gone) keep.push(e);
      }
      S.el = keep;
      // huecos libres: un electrón vecino salta al enlace vacío
      const hr = (2.5 * Math.sqrt(S.T / 300) + 0.3) * dt,
        beta = S.E * 1.6;
      S.bonds.forEach((b, n) => {
        if (b.ne !== 1 || b.hb !== -1 || b._m) return;
        if (Math.random() > hr) return;
        const o = S.nb[n].filter(m => S.bonds[m].ne === 2 && S.bonds[m].hb === -1);
        if (!o.length) return;
        const w = o.map(m => Math.exp(beta * wrap(S.bonds[m].mx - b.mx, C)));
        let r = Math.random() * w.reduce((s, x) => s + x, 0),
          m = o[0];
        for (let q = 0; q < o.length; q++) {
          r -= w[q];
          if (r <= 0) {
            m = o[q];
            break;
          }
        }
        const B2 = S.bonds[m];
        flow += wrap(B2.mx - b.mx, C);
        b.ne = 2;
        B2.ne = 1;
        B2._m = 1;
        // captura por un aceptor ionizado
        for (const k of [B2.a, B2.b]) {
          const a = S.atoms[k];
          if (a.t === 'B' && a.ion === -1 && Math.random() < 0.35) {
            a.ion = 0;
            B2.hb = k;
            break;
          }
        }
      });
      S.bonds.forEach(b => (b._m = 0));
      S.cur += (flow / dt / C - S.cur) * Math.min(1, dt * 1.2);
      S.fx = S.fx.filter(f => (f.t += dt) < 0.6);
    }
    function geom(w, h) {
      const s = Math.min(w / C, h / R);
      return { s, ox: (w - C * s) / 2, oy: (h - R * s) / 2 };
    }
    function draw(c, w, h, opt = {}) {
      const { s, ox, oy } = geom(w, h),
        X = x => ox + x * s,
        Y = y => oy + y * s;
      c.fillStyle = pal.panel;
      c.fillRect(0, 0, w, h);
      c.save();
      c.beginPath();
      c.rect(ox, oy, C * s, R * s);
      c.clip();
      const bw = Math.max(2, s * 0.07);
      // enlaces
      S.bonds.forEach(b => {
        const A = S.atoms[b.a];
        const x1 = A.i + 0.5,
          y1 = A.j + 0.5,
          x2 = b.h ? x1 + 1 : x1,
          y2 = b.h ? y1 : y1 + 1;
        const seg = (ax, ay, bx, by) => {
          L.line(c, X(ax), Y(ay), X(bx), Y(by), rgba(pal.mut, 0.45), bw);
        };
        seg(x1, y1, x2, y2);
        if (x2 > C || y2 > R)
          seg(x1 - (b.h ? C : 0), y1 - (b.h ? 0 : R), x2 - (b.h ? C : 0), y2 - (b.h ? 0 : R));
        const mx = b.h ? x1 + 0.5 : x1,
          my = b.h ? y1 : y1 + 0.5,
          px = b.h ? 0 : 0.09,
          py = b.h ? 0.09 : 0;
        const slots = [
          [mx - px, my - py],
          [mx + px, my + py]
        ];
        const drawSlots = (dx, dy) =>
          slots.forEach((p, q) => {
            const x = X(p[0] + dx),
              y = Y(p[1] + dy);
            if (q === 1 && b.ne === 1)
              L.dot(c, x, y, s * 0.075, null, b.hb >= 0 ? pal.b : pal.vb, Math.max(1.5, s * 0.035));
            else L.dot(c, x, y, s * 0.05, rgba(pal.ink, 0.55));
          });
        drawSlots(0, 0);
        if (mx > C - 0.01 || my > R - 0.01) drawSlots(mx > C - 0.01 ? -C : 0, my > R - 0.01 ? -R : 0);
      });
      // átomos
      S.atoms.forEach(a => {
        const x = X(a.i + 0.5),
          y = Y(a.j + 0.5),
          col = a.t === 'P' ? pal.p : a.t === 'B' ? pal.b : pal.si;
        if (a.t === 'B' && a.ion === 0) L.dot(c, x, y, s * 0.55, rgba(pal.b, 0.1));
        if (a.t === 'P' && a.ion === 0) {
          c.setLineDash([3, 4]);
          L.dot(c, x, y, s * 0.42, null, rgba(pal.p, 0.6), 1.2);
          c.setLineDash([]);
        }
        L.dot(c, x, y, s * 0.2, col);
        if (s > 34) L.text(c, a.t, x, y + 0.5, '#fff', Math.round(s * 0.17), 'center', 700, false);
        if (a.ion) {
          L.dot(c, x + s * 0.17, y - s * 0.17, s * 0.1, pal.bg, col, 1.5);
          L.text(
            c,
            a.ion > 0 ? '+' : '−',
            x + s * 0.17,
            y - s * 0.17,
            col,
            Math.round(s * 0.15),
            'center',
            700,
            false
          );
        }
        if (a.t === 'P' && a.ion === 0)
          L.dot(c, x + s * 0.42 * Math.cos(a.ang), y + s * 0.42 * Math.sin(a.ang), s * 0.085, pal.cb);
      });
      // electrones libres
      S.el.forEach(e => {
        c.beginPath();
        e.tr.forEach((p, q) => (q ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))));
        c.strokeStyle = rgba(pal.cb, 0.35);
        c.lineWidth = s * 0.06;
        c.stroke();
        L.dot(c, X(e.x), Y(e.y), s * 0.095, pal.cb, pal.panel, 1.5);
      });
      // fotones
      S.ph.forEach(p => {
        const b = S.bonds[p.n],
          x0 = X(p.x0),
          y0 = Y(p.y0),
          x1 = X(b.mx),
          y1 = Y(b.my),
          t = p.t;
        c.beginPath();
        for (let q = 0; q <= 20; q++) {
          const u = Math.max(0, t - 0.4) + (q / 20) * Math.min(t, 0.4),
            dx = x1 - x0,
            dy = y1 - y0,
            l = Math.hypot(dx, dy),
            wv = Math.sin((u * l) / 5) * 4;
          const x = x0 + dx * u - (dy / l) * wv,
            y = y0 + dy * u + (dx / l) * wv;
          q ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = '#e0a800';
        c.lineWidth = 2.5;
        c.stroke();
      });
      // destellos
      S.fx.forEach(f => {
        L.dot(
          c,
          X(f.x),
          Y(f.y),
          s * (0.15 + f.t),
          null,
          rgba(f.c === 'g' ? '#e0a800' : pal.ink, 1 - f.t / 0.6),
          2
        );
      });
      c.restore();
      if (opt.arrow && S.E) {
        const d = Math.sign(S.E),
          y = oy + 16,
          x = w / 2;
        // placa de fondo: la flecha y su etiqueta no se pierden entre los átomos
        c.fillStyle = rgba(pal.panel, 0.92);
        c.beginPath();
        c.roundRect(x - 58, y - 12, 116, 44, 8);
        c.fill();
        L.line(c, x - 40 * d, y, x + 40 * d, y, pal.ink, 3);
        c.beginPath();
        c.moveTo(x + 40 * d, y);
        c.lineTo(x + 30 * d, y - 7);
        c.lineTo(x + 30 * d, y + 7);
        c.fillStyle = pal.ink;
        c.fill();
        L.text(c, 'campo E', x, y + 16, pal.ink, 13, 'center', 600);
      }
    }
    function atomAt(px, py, w, h) {
      const { s, ox, oy } = geom(w, h),
        i = Math.floor((px - ox) / s),
        j = Math.floor((py - oy) / s);
      return i >= 0 && i < C && j >= 0 && j < R ? j * C + i : -1;
    }
    const count = () => {
      let h = 0,
        Pn = 0,
        Pi = 0,
        Bn = 0,
        Bi = 0;
      S.bonds.forEach(b => {
        if (b.ne === 1 && b.hb === -1) h++;
      });
      S.atoms.forEach(a => {
        if (a.t === 'P') {
          Pn++;
          if (a.ion) Pi++;
        }
        if (a.t === 'B') {
          Bn++;
          if (a.ion) Bi++;
        }
      });
      return { e: S.el.length, h, Pn, Pi, Bn, Bi };
    };
    return { S, step, draw, setAtom, reset, atomAt, count };
  }
  L.makeLattice = makeLattice;

  /* ------------- estación ------------- */
  let lat,
    tool = 'P',
    cv,
    bc,
    setPre;
  function bandDraw() {
    const { c, w, h } = L.fit(bc, 250),
      n = lat.count(),
      S = lat.S;
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 44,
      x1 = w - 10,
      yC = 70,
      yV = h - 70,
      yD = yC + 22,
      yA = yV - 22;
    c.fillStyle = pal.cbf;
    c.fillRect(x0, 8, x1 - x0, yC - 8);
    c.fillStyle = pal.vbf;
    c.fillRect(x0, yV, x1 - x0, h - 8 - yV);
    L.line(c, x0, yC, x1, yC, pal.cb, 2);
    L.line(c, x0, yV, x1, yV, pal.vb, 2);
    L.tsub(c, 'E', 'C', x0 - 6, yC, pal.ink, 14, 'right');
    L.tsub(c, 'E', 'V', x0 - 6, yV, pal.ink, 14, 'right');
    const rr = q => (((Math.sin(q * 12.9898) * 43758.5453) % 1) + 1) % 1;
    for (let q = 0; q < n.e; q++)
      L.dot(c, x0 + 10 + rr(q + 1) * (x1 - x0 - 20), 16 + rr(q + 50) * (yC - 28), 5, pal.cb);
    for (let q = 0; q < n.h; q++)
      L.dot(
        c,
        x0 + 10 + rr(q + 9) * (x1 - x0 - 20),
        yV + 12 + rr(q + 70) * (h - yV - 28),
        5,
        pal.panel,
        pal.vb,
        2
      );
    if (n.Pn) {
      L.line(c, x0, yD, x1, yD, pal.p, 1.5, [6, 4]);
      L.tsub(c, 'E', 'd', x0 - 6, yD, pal.p, 14, 'right');
      const P = S.atoms.filter(a => a.t === 'P');
      P.forEach((a, q) => {
        const x = x0 + 14 + q * Math.min(18, (x1 - x0 - 28) / Math.max(1, P.length - 1));
        if (a.ion) L.text(c, '+', x, yD, pal.p, 16, 'center', 700);
        else L.dot(c, x, yD, 5, pal.cb);
      });
    }
    if (n.Bn) {
      L.line(c, x0, yA, x1, yA, pal.b, 1.5, [6, 4]);
      L.tsub(c, 'E', 'a', x0 - 6, yA, pal.b, 14, 'right');
      const B = S.atoms.filter(a => a.t === 'B');
      B.forEach((a, q) => {
        const x = x0 + 14 + q * Math.min(18, (x1 - x0 - 28) / Math.max(1, B.length - 1));
        if (a.ion) L.dot(c, x, yA, 5, pal.cb);
        else L.dot(c, x, yA, 5, pal.panel, pal.b, 2);
      });
    }
    L.text(c, 'banda de conducción', x1 - 6, 20, pal.cb, 13, 'right', 600);
    L.text(c, 'banda de valencia', x1 - 6, h - 18, pal.vb, 13, 'right', 600);
    L.text(c, 'gap', (x0 + x1) / 2, (yC + yV) / 2, pal.mut, 13, 'center');
  }
  function readouts() {
    const n = lat.count(),
      $ = L.$;
    $('#rl-e').textContent = n.e;
    $('#rl-h').textContent = n.h;
    $('#rl-p').textContent = n.Pn ? n.Pi + ' de ' + n.Pn : 'ninguno';
    $('#rl-b').textContent = n.Bn ? n.Bi + ' de ' + n.Bn : 'ninguno';
    const I = lat.S.cur,
      a = Math.min(1, Math.abs(I) / 3);
    $('#rl-i').style.width = a * 50 + '%';
    $('#rl-i').style.marginLeft = I >= 0 ? '50%' : 50 - a * 50 + '%';
    $('#rl-iv').textContent =
      Math.abs(I) < 0.3 ? 'casi cero' : I > 0 ? 'hacia la derecha' : 'hacia la izquierda';
    const v =
      n.e > n.h * 1.5 + 1
        ? 'Dominan los electrones: comportamiento tipo n.'
        : n.h > n.e * 1.5 + 1
          ? 'Dominan los huecos: comportamiento tipo p.'
          : n.e + n.h === 0
            ? 'Sin portadores libres: la red casi no conduce.'
            : 'Electrones y huecos comparables: comportamiento intrínseco.';
    $('#rl-v').textContent = v;
  }
  const PRE = {
    puro: [],
    n: [
      [1, 1],
      [6, 1],
      [8, 4],
      [3, 5],
      [5, 3]
    ],
    p: [
      [1, 1],
      [6, 1],
      [8, 4],
      [3, 5],
      [5, 3]
    ],
    comp: [
      [1, 1, 'P'],
      [6, 1, 'B'],
      [8, 4, 'P'],
      [3, 5, 'B'],
      [5, 3, 'P'],
      [9, 6, 'B']
    ]
  };
  function preset(k) {
    lat.S.atoms.forEach((a, q) => lat.setAtom(q, 'Si'));
    PRE[k].forEach(([i, j, t]) => lat.setAtom(j * lat.S.C + i, t || (k === 'n' ? 'P' : 'B')));
    lat.reset();
  }
  L.reg('red', {
    init() {
      lat = makeLattice(10, 7);
      cv = L.$('#lat');
      bc = L.$('#lband');
      L.chips(
        '#ltool',
        [
          ['P', 'Agregar fósforo'],
          ['B', 'Agregar boro'],
          ['Si', 'Quitar impureza']
        ],
        'P',
        k => (tool = k)
      );
      setPre = L.chips(
        '#lpre',
        [
          ['puro', 'Silicio puro'],
          ['n', 'Tipo n'],
          ['p', 'Tipo p'],
          ['comp', 'Compensado']
        ],
        'n',
        k => preset(k)
      );
      L.range(
        '#lT',
        v => v + ' K',
        v => {
          lat.S.T = v;
          lat.S.Eg = L.Eg(L.MAT.Si, Math.max(v, 1));
        }
      );
      L.range(
        '#lE',
        v => (v === 0 ? 'apagado' : (v > 0 ? '→ ' : '← ') + Math.abs(v).toFixed(1)),
        v => (lat.S.E = v)
      );
      L.$('#llight').addEventListener('change', e => (lat.S.light = e.target.checked));
      L.$('#lpause').addEventListener('click', e => {
        lat.S.pause = !lat.S.pause;
        e.target.textContent = lat.S.pause ? 'Continuar' : 'Pausa';
      });
      L.$('#lreset').addEventListener('click', () => lat.reset());
      cv.addEventListener('click', ev => {
        const r = cv.getBoundingClientRect(),
          k = lat.atomAt(ev.clientX - r.left, ev.clientY - r.top, cv._w, cv._h);
        if (k >= 0) {
          lat.setAtom(k, tool);
          setPre('');
        }
      });
      preset('n');
    },
    frame(dt) {
      lat.step(dt);
      const w = cv.clientWidth,
        h = Math.min(600, Math.round((w * 7) / 10));
      const { c } = L.fit(cv, h);
      lat.draw(c, cv._w, h, { arrow: true });
      bandDraw();
      readouts();
    }
  });

  /* portada */
  let hl, hc;
  L.reg('hero', {
    init() {
      hl = makeLattice(10, 7);
      hc = L.$('#hero');
      hl.S.T = 500;
      hl.S.Eg = L.Eg(L.MAT.Si, 500);
      hl.S.E = 0.25;
      [
        [2, 2],
        [6, 1],
        [8, 5],
        [3, 5]
      ].forEach(([i, j]) => hl.setAtom(j * 10 + i, 'P'));
      hl.setAtom(4 * 10 + 6, 'B');
      L.heroMode = '3d';
      L.chips(
        '#hmode',
        [
          ['3d', 'Cristal 3D'],
          ['red', 'Portadores']
        ],
        '3d',
        k => {
          L.heroMode = k;
          L.$('#htitle').textContent =
            k === '3d' ? 'Cristal de silicio: 2×2×2 celdas' : 'Red de silicio a 500 K con fósforo y boro';
        }
      );
    },
    frame(dt) {
      if (L.heroMode !== 'red' && L.drawHero3D) {
        L.drawHero3D(hc, dt);
        return;
      }
      hl.step(dt);
      const w = hc.clientWidth,
        h = Math.min(460, Math.round(w * 0.7));
      const { c } = L.fit(hc, h);
      hl.draw(c, hc._w, h);
    }
  });
})();
