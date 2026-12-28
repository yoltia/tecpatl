(() => {
  const L = LAB,
    { pal, rgba } = L;
  const MATS = {
    Si: { n: 'Silicio', a: 5.431, A: 'Si', B: 'Si', cA: null, cB: null },
    Ge: { n: 'Germanio', a: 5.658, A: 'Ge', B: 'Ge', cA: '#7d8fa6', cB: '#7d8fa6' },
    GaAs: { n: 'GaAs', a: 5.653, A: 'Ga', B: 'As', cA: '#6d5bd0', cB: '#c9822b' },
    C: { n: 'Diamante', a: 3.567, A: 'C', B: 'C', cA: '#4a5160', cB: '#4a5160' }
  };
  const S = {
    m: 'Si',
    n: 1,
    th: 0.6,
    ph: 0.45,
    tth: null,
    tph: null,
    auto: true,
    cell: true,
    tet: false,
    pos: false,
    drag: null
  };
  let atoms = [],
    bonds = [],
    cv;
  const F = [
    [0, 0, 0],
    [0, 0.5, 0.5],
    [0.5, 0, 0.5],
    [0.5, 0.5, 0]
  ];
  function build() {
    const n = S.n,
      e = 1e-6;
    atoms = [];
    for (let i = -1; i <= n; i++)
      for (let j = -1; j <= n; j++)
        for (let k = -1; k <= n; k++)
          for (const s of [0, 1])
            for (const f of F) {
              const p = [i + f[0] + s * 0.25, j + f[1] + s * 0.25, k + f[2] + s * 0.25];
              if (p.every(v => v > -e && v < n + e)) {
                const onb = p.filter(v => Math.abs(v) < e || Math.abs(v - n) < e).length;
                atoms.push({
                  p,
                  s,
                  cls: n === 1 ? (onb === 3 ? 'corner' : onb === 1 ? 'face' : 'in') : 'in'
                });
              }
            }
    bonds = [];
    for (let a = 0; a < atoms.length; a++)
      for (let b = a + 1; b < atoms.length; b++) {
        const d = atoms[a].p.map((v, q) => v - atoms[b].p[q]),
          r = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
        if (Math.abs(r - 0.1875) < 0.01) bonds.push([a, b]);
      }
  }
  function proj(p, w, h) {
    const c = S.n / 2,
      x = p[0] - c,
      y = p[1] - c,
      z = p[2] - c;
    const ct = Math.cos(S.th),
      st = Math.sin(S.th),
      cp = Math.cos(S.ph),
      sp = Math.sin(S.ph);
    const x1 = ct * x - st * y,
      y1 = st * x + ct * y; // giro alrededor de z
    const y2 = cp * y1 - sp * z,
      z2 = sp * y1 + cp * z; // inclinación
    const sc = (Math.min(w, h) * 0.62) / (S.n * 1.25),
      f = 4.2 * S.n,
      k = f / (f + y2);
    return [w / 2 + x1 * sc * k, h / 2 - z2 * sc * k, y2, k, sc];
  }
  function draw() {
    const w = cv.clientWidth,
      h = Math.min(520, Math.max(340, w * 0.72)),
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const M = MATS[S.m],
      col = s => (s ? M.cB : M.cA) || pal.si;
    const P = atoms.map(a => proj(a.p, w, h));
    const items = [];
    bonds.forEach(([a, b]) =>
      items.push({
        d: (P[a][2] + P[b][2]) / 2 + 0.05,
        f: () => {
          const xa = P[a][0],
            ya = P[a][1],
            xb = P[b][0],
            yb = P[b][1],
            xm = (xa + xb) / 2,
            ym = (ya + yb) / 2;
          const lw = Math.max(2, P[a][4] * 0.06 * P[a][3]);
          L.line(c, xa, ya, xm, ym, rgba(col(atoms[a].s), 0.75), lw);
          L.line(c, xm, ym, xb, yb, rgba(col(atoms[b].s), 0.75), lw);
        }
      })
    );
    const cc = { corner: '#8a93a3', face: pal.cb, in: pal.vb };
    atoms.forEach((a, q) =>
      items.push({
        d: P[q][2],
        f: () => {
          const [x, y, , k, sc] = P[q],
            r = sc * 0.085 * k * (S.n > 2 ? 0.8 : 1);
          const base = S.pos && S.n === 1 ? cc[a.cls] : col(a.s);
          const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
          g.addColorStop(0, rgba('rgb(255,255,255)', 0.9));
          g.addColorStop(0.25, base);
          g.addColorStop(1, rgba(pal.ink, 0.9));
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fillStyle = base;
          c.fill();
          c.fillStyle = g;
          c.globalAlpha = 0.55;
          c.fill();
          c.globalAlpha = 1;
        }
      })
    );
    items.sort((A, B) => B.d - A.d).forEach(it => it.f());
    if (S.cell) {
      const E = [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [0, 1, 1]
      ].map(v => proj(v, w, h));
      [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 4],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7]
      ].forEach(([a, b]) => L.line(c, E[a][0], E[a][1], E[b][0], E[b][1], rgba(pal.ink, 0.7), 1.5, [6, 5]));
    }
    if (S.tet) {
      const ctr = proj([0.25, 0.25, 0.25], w, h),
        V = [
          [0, 0, 0],
          [0.5, 0.5, 0],
          [0.5, 0, 0.5],
          [0, 0.5, 0.5]
        ].map(v => proj(v, w, h));
      [
        [0, 1, 2],
        [0, 1, 3],
        [0, 2, 3],
        [1, 2, 3]
      ].forEach(t => {
        c.beginPath();
        t.forEach((q, i) => (i ? c.lineTo(V[q][0], V[q][1]) : c.moveTo(V[q][0], V[q][1])));
        c.closePath();
        c.fillStyle = rgba(pal.vb, 0.12);
        c.fill();
        c.strokeStyle = rgba(pal.vb, 0.8);
        c.lineWidth = 1.5;
        c.stroke();
      });
      V.forEach(v => L.line(c, ctr[0], ctr[1], v[0], v[1], pal.vb, 4));
      L.text(c, '109.5°', ctr[0] + 14, ctr[1] - 16, pal.vb, 15, 'left', 700);
    }
    // ejes
    const ax = [
        [1, 0, 0, 'x'],
        [0, 1, 0, 'y'],
        [0, 0, 1, 'z']
      ],
      o = [54, h - 50];
    ax.forEach(([x, y, z, l]) => {
      const ct = Math.cos(S.th),
        st = Math.sin(S.th),
        cp = Math.cos(S.ph),
        sp = Math.sin(S.ph);
      const x1 = ct * x - st * y,
        y1 = st * x + ct * y,
        z2 = sp * y1 + cp * z;
      L.line(c, o[0], o[1], o[0] + x1 * 30, o[1] - z2 * 30, pal.mut, 2);
      L.text(c, l, o[0] + x1 * 38, o[1] - z2 * 38, pal.mut, 13, 'center', 600);
    });
    if (M.A !== M.B) {
      L.dot(c, w - 120, 22, 7, M.cA);
      L.text(c, M.A, w - 108, 22, pal.ink, 14);
      L.dot(c, w - 64, 22, 7, M.cB);
      L.text(c, M.B, w - 52, 22, pal.ink, 14);
    }
    if (S.pos && S.n === 1) {
      [
        ['esquina', 'corner'],
        ['cara', 'face'],
        ['interior', 'in']
      ].forEach(([l, k], i) => {
        L.dot(c, 20, 22 + i * 22, 7, cc[k]);
        L.text(c, l, 34, 22 + i * 22, pal.ink, 14);
      });
    }
  }
  function readouts() {
    const M = MATS[S.m],
      a = M.a;
    L.$('#rc-a').textContent = a.toFixed(3) + ' Å';
    L.$('#rc-d').textContent = ((Math.sqrt(3) * a) / 4).toFixed(3) + ' Å';
    L.$('#rc-n').innerHTML = L.sci(8 / (a * 1e-8) ** 3) + ' cm⁻³';
    L.$('#rc-s').textContent = M.A === M.B ? 'diamante' : 'zincblenda';
  }
  L.phys.crystal = n => {
    const o = S.n;
    S.n = n;
    build();
    const nb = new Array(atoms.length).fill(0);
    bonds.forEach(([a, b]) => {
      nb[a]++;
      nb[b]++;
    });
    const k = atoms.findIndex(t => t.p.every(v => Math.abs(v - 0.25) < 1e-6));
    const r = {
      atoms: atoms.length,
      cls: atoms.reduce((m, t) => ((m[t.cls] = (m[t.cls] || 0) + 1), m), {}),
      coord: nb[k]
    };
    S.n = o;
    build();
    return r;
  };
  let H = null,
    hth = 0;
  /* portada: cristal de silicio de 2×2×2 celdas que gira, con electrones (verde) y huecos (rojo) que viajan por los enlaces */
  let HP = null,
    hdrag = null,
    hpitch = 0.42;
  L.drawHero3D = (cvh, dt) => {
    const NH = 2;
    if (!H) {
      const o = S.n;
      S.n = NH;
      build();
      H = { atoms: atoms.slice(), bonds: bonds.slice() };
      S.n = o;
      build();
      H.adj = H.atoms.map(() => []);
      H.bonds.forEach(([a, b], i) => {
        H.adj[a].push(i);
        H.adj[b].push(i);
      });
      HP = Array.from({ length: 22 }, (_, i) => ({
        e: i < 15,
        b: Math.floor(Math.random() * H.bonds.length),
        t: Math.random(),
        dir: 1,
        sp: 0.5 + Math.random() * 0.7
      }));
      cvh.style.touchAction = 'pan-y';
      cvh.addEventListener('pointerdown', e => {
        hdrag = [e.clientX, e.clientY];
      });
      cvh.addEventListener('pointermove', e => {
        if (!hdrag) return;
        hth -= (e.clientX - hdrag[0]) * 0.01;
        hpitch = L.clamp(hpitch + (e.clientY - hdrag[1]) * 0.006, 0.05, 1.2);
        hdrag = [e.clientX, e.clientY];
      });
      ['pointerup', 'pointerleave'].forEach(ev => cvh.addEventListener(ev, () => (hdrag = null)));
    }
    const w = cvh.clientWidth,
      h = Math.min(520, Math.round(w * 0.78)),
      { c } = L.fit(cvh, h);
    if (!hdrag) hth += dt * 0.25;
    const bg = c.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    bg.addColorStop(0, '#143052');
    bg.addColorStop(1, '#070f1a');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    const P = p => {
      const x = (p[0] - NH / 2) / NH,
        y = (p[1] - NH / 2) / NH,
        z = (p[2] - NH / 2) / NH,
        ct = Math.cos(hth),
        st = Math.sin(hth),
        cp = Math.cos(hpitch),
        sp = Math.sin(hpitch);
      const x1 = ct * x - st * y,
        y1 = st * x + ct * y,
        y2 = cp * y1 - sp * z,
        z2 = sp * y1 + cp * z,
        sc = Math.min(w, h) * 0.66,
        k = 3.2 / (3.2 + y2);
      return [w / 2 + x1 * sc * k, h / 2 - z2 * sc * k, y2, k, sc];
    };
    const pp = H.atoms.map(a => P(a.p)),
      items = [];
    H.bonds.forEach(([a, b]) =>
      items.push({
        d: (pp[a][2] + pp[b][2]) / 2 + 0.02,
        f: () =>
          L.line(
            c,
            pp[a][0],
            pp[a][1],
            pp[b][0],
            pp[b][1],
            `rgba(170,190,215,${0.22 + 0.3 * pp[a][3] * pp[a][3]})`,
            Math.max(1.5, pp[a][4] * 0.016 * pp[a][3])
          )
      })
    );
    H.atoms.forEach((a, i) =>
      items.push({
        d: pp[i][2],
        f: () => {
          const [x, y, , k, sc] = pp[i],
            r = sc * 0.032 * k,
            g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, '#c3ccd8');
          g.addColorStop(1, '#56627a');
          c.fillStyle = g;
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fill();
        }
      })
    );
    // portadores: avanzan por un enlace y al llegar a un átomo eligen otro enlace al azar
    HP.forEach(q => {
      q.t += dt * q.sp * q.dir;
      if (q.t > 1 || q.t < 0) {
        const [a, b] = H.bonds[q.b],
          at = q.t > 1 ? b : a,
          nb = H.adj[at].filter(i => i !== q.b),
          nx = nb.length ? nb[Math.floor(Math.random() * nb.length)] : q.b;
        q.b = nx;
        const [na] = H.bonds[nx];
        q.dir = na === at ? 1 : -1;
        q.t = q.dir > 0 ? 0 : 1;
      }
      const [a, b] = H.bonds[q.b],
        A = pp[a],
        B = pp[b],
        x = A[0] + (B[0] - A[0]) * q.t,
        y = A[1] + (B[1] - A[1]) * q.t,
        d = A[2] + (B[2] - A[2]) * q.t - 0.03,
        k = A[3];
      items.push({
        d,
        f: () => {
          const r = 13 * k,
            g = c.createRadialGradient(x, y, 0, x, y, r);
          const col = q.e ? '90,170,255' : '255,90,100';
          g.addColorStop(0, `rgba(${col},1)`);
          g.addColorStop(0.35, `rgba(${col},.55)`);
          g.addColorStop(1, `rgba(${col},0)`);
          c.fillStyle = g;
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fill();
        }
      });
    });
    items.sort((A, B) => B.d - A.d).forEach(it => it.f());
    L.text(c, '● electrones', 14, h - 34, '#5aaaff', 12, 'left', 600, false);
    L.text(c, '● huecos', 14, h - 16, '#ff5a64', 12, 'left', 600, false);
    L.text(c, 'Arrastra para girar', w - 14, h - 16, 'rgba(200,220,240,.6)', 12, 'right', 400, false);
  };
  const VIEWS = {
    '001': [0, 1.5707],
    100: [Math.PI / 2, 0],
    110: [Math.PI / 4, 0],
    111: [Math.PI / 4, -Math.atan(1 / Math.SQRT2)]
  };
  L.reg('cristal', {
    init() {
      cv = L.$('#c3d');
      build();
      L.chips(
        '#cmat',
        Object.entries(MATS).map(([k, v]) => [k, v.n]),
        'Si',
        k => {
          S.m = k;
          readouts();
        }
      );
      L.chips(
        '#csize',
        [
          ['1', 'Una celda'],
          ['2', '2×2×2'],
          ['3', '3×3×3']
        ],
        '1',
        k => {
          S.n = +k;
          build();
        }
      );
      const view = L.chips(
        '#cview',
        [
          ['001', 'Vista [001]'],
          ['110', '[110]'],
          ['111', '[111]']
        ],
        '',
        k => {
          S.auto = false;
          L.$('#cauto').checked = false;
          [S.tth, S.tph] = VIEWS[k];
        }
      );
      [
        ['#cauto', 'auto'],
        ['#ccell', 'cell'],
        ['#ctet', 'tet'],
        ['#cpos', 'pos']
      ].forEach(([id, k]) =>
        L.$(id).addEventListener('change', e => {
          S[k] = e.target.checked;
          if (k === 'pos' && S.n !== 1 && S[k]) {
            S.n = 1;
            build();
            L.$('#csize button').click();
          }
        })
      );
      cv.addEventListener('pointerdown', e => {
        S.drag = [e.clientX, e.clientY];
        S.tth = null;
        cv.setPointerCapture(e.pointerId);
        view('');
      });
      cv.addEventListener('pointermove', e => {
        if (!S.drag) return;
        S.th -= (e.clientX - S.drag[0]) * 0.01;
        S.ph = L.clamp(S.ph + (e.clientY - S.drag[1]) * 0.01, -1.5, 1.5);
        S.drag = [e.clientX, e.clientY];
      });
      cv.addEventListener('pointerup', () => (S.drag = null));
      readouts();
    },
    frame(dt) {
      if (S.tth !== null) {
        S.th += (S.tth - S.th) * Math.min(1, dt * 5);
        S.ph += (S.tph - S.ph) * Math.min(1, dt * 5);
      } else if (S.auto && !S.drag) S.th += dt * 0.35;
      draw();
    }
  });
})();
