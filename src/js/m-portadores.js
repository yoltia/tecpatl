(() => {
  const L = LAB,
    { pal, rgba } = L;
  const S = { m: 'Si', T: 300, nd: 11, na: 11, z: 10 };
  let cv, cn;
  L.phys.carriers = (mk, T, ND, NA) => {
    const m = L.MAT[mk],
      kT = L.kB * T,
      g = L.Eg(m, T),
      ni = L.NI(m, T),
      D = ND - NA;
    let n, p;
    if (D >= 0) {
      n = D / 2 + Math.sqrt((D * D) / 4 + ni * ni);
      p = (ni * ni) / n;
    } else {
      p = -D / 2 + Math.sqrt((D * D) / 4 + ni * ni);
      n = (ni * ni) / p;
    }
    const Ei = g / 2 + (kT / 2) * Math.log(m.Nv / m.Nc);
    return { n, p, ni, g, Ei, EF: Ei + kT * Math.log(n / ni) };
  };
  function calc() {
    const m = L.MAT[S.m],
      T = S.T,
      kT = L.kB * T,
      g = L.Eg(m, T),
      ni = L.NI(m, T);
    const ND = S.nd <= 11 ? 0 : 10 ** S.nd,
      NA = S.na <= 11 ? 0 : 10 ** S.na,
      D = ND - NA;
    let n, p;
    if (D >= 0) {
      n = D / 2 + Math.sqrt((D * D) / 4 + ni * ni);
      p = (ni * ni) / n;
    } else {
      p = -D / 2 + Math.sqrt((D * D) / 4 + ni * ni);
      n = (ni * ni) / p;
    }
    const Ei = g / 2 + (kT / 2) * Math.log(m.Nv / m.Nc),
      EF = Ei + kT * Math.log(n / ni);
    return { m, T, kT, g, ni, ND, NA, n, p, Ei, EF };
  }
  function draw(R) {
    const w = cv.clientWidth,
      h = 440,
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const { g, kT, EF } = R,
      lo = -0.55,
      hi = g + 0.55,
      Y = E => 16 + ((hi - E) / (hi - lo)) * (h - 56);
    const x0 = 46,
      gap = 14,
      pw = (w - x0 - 10 - 2 * gap) / 3,
      P = [x0, x0 + pw + gap, x0 + 2 * (pw + gap)];
    const f = E => 1 / (1 + Math.exp((E - EF) / kT));
    const gc = E => (E > g ? Math.sqrt(E - g) / Math.sqrt(0.55) : 0),
      gv = E => (E < 0 ? Math.sqrt(-E) / Math.sqrt(0.55) : 0);
    P.forEach(px => {
      c.fillStyle = rgba(pal.cbf, 0.6);
      c.fillRect(px, Y(hi), pw, Y(g) - Y(hi));
      c.fillStyle = rgba(pal.vbf, 0.6);
      c.fillRect(px, Y(0), pw, Y(lo) - Y(0));
      L.line(c, px, Y(g), px + pw, Y(g), pal.cb, 1.5);
      L.line(c, px, Y(0), px + pw, Y(0), pal.vb, 1.5);
      L.line(c, px, 12, px, h - 40, pal.mut, 1);
    });
    L.line(c, x0, Y(EF), w - 10, Y(EF), pal.ink, 2, [7, 5]);
    // E_C, E_F y E_V a la izquierda: se separan si el nivel de Fermi se acerca a una banda
    {
      const [yc, yf, yv] = L.spread([Y(g), Y(EF), Y(0)], 15, 10, h - 44);
      L.tsub(c, 'E', 'C', x0 - 6, yc, pal.cb, 14, 'right');
      L.tsub(c, 'E', 'V', x0 - 6, yv, pal.vb, 14, 'right');
      L.tsub(c, 'E', 'F', x0 - 6, yf, pal.ink, 14, 'right', 700);
    }
    const curve = (px, fn, col, fill) => {
      c.beginPath();
      c.moveTo(px, Y(lo));
      for (let q = 0; q <= 300; q++) {
        const E = lo + ((hi - lo) * q) / 300;
        c.lineTo(px + L.clamp(fn(E), 0, 1) * pw, Y(E));
      }
      c.lineTo(px, Y(hi));
      if (fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      }
      c.strokeStyle = col;
      c.lineWidth = 2.2;
      c.stroke();
    };
    curve(P[0], E => gc(E) + gv(E), pal.ink);
    curve(P[1], f, pal.ink);
    const A = 10 ** S.z;
    c.save();
    c.beginPath();
    c.rect(P[2], 0, pw, h);
    c.clip();
    curve(P[2], E => gc(E) * f(E) * A, pal.cb, rgba(pal.cb, 0.35));
    curve(P[2], E => gv(E) * (1 - f(E)) * A, pal.vb, rgba(pal.vb, 0.3));
    c.restore();
    const lab = ['densidad de estados g(E)', 'probabilidad f(E)', 'n(E) y p(E) × 10' + L.supn(S.z)];
    // cada título cabe en el ancho de su panel (en celular se reduce)
    lab.forEach((t, q) => {
      c.font = L.font(13, 600);
      const px = Math.max(9, Math.min(13, Math.floor((13 * (pw - 6)) / c.measureText(t).width)));
      L.text(c, t, P[q] + pw / 2, h - 22, pal.mut, px, 'center', 600);
    });
    L.text(c, '0', P[1], h - 36, pal.mut, 12, 'center');
    L.text(c, '1', P[1] + pw, h - 36, pal.mut, 12, 'center');
    L.text(c, 'electrones n', P[2] + pw - 6, Y(g) - 14, pal.cb, 13, 'right', 700);
    L.text(c, 'huecos p', P[2] + pw - 6, Y(0) + 14, pal.vb, 13, 'right', 700);
    if (R.ND) {
      L.line(c, P[0], Y(g - 0.045), P[0] + pw, Y(g - 0.045), pal.p, 1.5, [3, 4]);
      L.tsub(c, 'E', 'd', P[0] + pw - 4, Y(g - 0.045) + 12, pal.p, 13, 'right');
    }
    if (R.NA) {
      L.line(c, P[0], Y(0.045), P[0] + pw, Y(0.045), pal.b, 1.5, [3, 4]);
      L.tsub(c, 'E', 'a', P[0] + pw - 4, Y(0.045) - 12, pal.b, 13, 'right');
    }
  }
  function drawNi() {
    const w = cn.clientWidth,
      h = 260,
      { c } = L.fit(cn, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 58,
      x1 = w - 70,
      X = T => x0 + ((T - 150) / 650) * (x1 - x0),
      Y = l => 12 + ((20 - l) / 20) * (h - 52);
    [0, 5, 10, 15, 20].forEach(l => {
      L.line(c, x0, Y(l), x1, Y(l), pal.line, 1);
      L.text(c, '10' + L.supn(l), x0 - 6, Y(l), pal.mut, 12, 'right');
    });
    [200, 300, 400, 500, 600, 700, 800].forEach(T =>
      L.text(c, String(T), X(T), h - 28, pal.mut, 12, 'center')
    );
    L.text(c, 'Temperatura (K)', (x0 + x1) / 2, h - 10, pal.mut, 13, 'center');
    Object.entries(L.MAT).forEach(([k, m]) => {
      const sel = k === S.m;
      c.beginPath();
      let st = false;
      for (let T = 150; T <= 800; T += 5) {
        const l = Math.log10(L.NI(m, T));
        if (l < 0) continue;
        st ? c.lineTo(X(T), Y(Math.min(l, 20))) : c.moveTo(X(T), Y(Math.min(l, 20)));
        st = true;
      }
      c.strokeStyle = sel ? pal.cb : rgba(pal.mut, 0.7);
      c.lineWidth = sel ? 3 : 1.5;
      c.stroke();
      L.text(
        c,
        m.n,
        x1 + 6,
        Y(Math.min(Math.log10(L.NI(m, 800)), 20)),
        sel ? pal.cb : pal.mut,
        14,
        'left',
        sel ? 700 : 400
      );
    });
    const l = Math.log10(L.NI(L.MAT[S.m], S.T));
    if (S.T >= 150 && l >= 0) L.dot(c, X(S.T), Y(Math.min(l, 20)), 7, pal.vb, pal.panel, 2);
    const nd = S.nd > 11 ? S.nd : S.na > 11 ? S.na : 0;
    if (nd) {
      L.line(c, x0, Y(nd), x1, Y(nd), pal.p, 1.5, [6, 4]);
      L.text(c, 'nivel de dopado', x0 + 6, Y(nd) - 10, pal.p, 13);
    }
  }
  function readouts(R) {
    const $ = L.$;
    $('#rp-n').innerHTML = L.sci(R.n) + ' cm⁻³';
    $('#rp-p').innerHTML = L.sci(R.p) + ' cm⁻³';
    $('#rp-i').innerHTML = L.sci(R.ni) + ' cm⁻³';
    const d = R.EF - R.Ei;
    $('#rp-f').textContent = (d >= 0 ? '+' : '') + d.toFixed(3) + ' eV';
    $('#rp-c').textContent = (R.g - R.EF).toFixed(3) + ' eV';
    $('#rp-g').textContent = R.g.toFixed(3) + ' eV';
    $('#rp-v').innerHTML =
      R.n > 10 * R.p
        ? 'Tipo n: E<sub>F</sub> se acerca a la banda de conducción.'
        : R.p > 10 * R.n
          ? 'Tipo p: E<sub>F</sub> se acerca a la banda de valencia.'
          : 'Intrínseco: E<sub>F</sub> cerca de la mitad del gap.';
    const rows = [
      ['N_D', R.ND, 'var(--p)'],
      ['N_A', R.NA, 'var(--b)'],
      ['n', R.n, 'var(--cb)'],
      ['p', R.p, 'var(--vb)'],
      ['n_i', R.ni, 'var(--mut)']
    ];
    $('#pbars').innerHTML = rows
      .map(
        ([l, v, col]) =>
          `<div class="bar"><span>${l.replace(/_(\w)/, '<sub>$1</sub>')}</span><i style="width:${v > 1 ? L.clamp((Math.log10(v) / 20) * 100, 0.5, 100) : 0.5}%;background:${col}"></i><span>${v > 0 ? L.sci(v) : '0'}</span></div>`
      )
      .join('');
  }
  function all() {
    const R = calc();
    draw(R);
    drawNi();
    readouts(R);
  }
  L.reg('portadores', {
    init() {
      cv = L.$('#pg');
      cn = L.$('#pni');
      L.chips(
        '#pmat',
        [
          ['Ge', 'Germanio'],
          ['Si', 'Silicio'],
          ['GaAs', 'GaAs']
        ],
        'Si',
        k => {
          S.m = k;
          all();
        }
      );
      L.range(
        '#pT',
        v => v + ' K',
        v => {
          S.T = v;
          all();
        }
      );
      L.range(
        '#pND',
        v => (v <= 11 ? 'sin dopar' : L.pw(v) + ' cm⁻³'),
        v => {
          S.nd = v;
          all();
        }
      );
      L.range(
        '#pNA',
        v => (v <= 11 ? 'sin dopar' : L.pw(v) + ' cm⁻³'),
        v => {
          S.na = v;
          all();
        }
      );
      L.range(
        '#pz',
        v => '× 10<sup>' + v + '</sup>',
        v => {
          S.z = v;
          all();
        }
      );
    },
    start: all,
    resize: all
  });
})();
