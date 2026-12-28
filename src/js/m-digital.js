/* Del transistor a la computadora: inversor CMOS (curva de transferencia y corriente de corto circuito),
   compuertas NOT, NAND y NOR a nivel de transistores, y un sumador de 4 bits con acarreo en cascada.
   MOSFET de ley cuadrática con modulación del canal; V_DD = 1 V, |V_T| = 0.35 V, k_n = k_p. */
(function () {
  const L = LAB,
    { pal, rgba } = L;
  const P = { VDD: 1, VT: 0.35, k: 1, lam: 0.06 };
  // corriente de drenaje (ley cuadrática); vgs y vds ya con el signo del canal (positivos para el que conduce)
  function idsq(vgs, vds) {
    const ov = vgs - P.VT;
    if (ov <= 0 || vds <= 0) return 0;
    return vds < ov
      ? P.k * (ov * vds - (vds * vds) / 2) * (1 + P.lam * vds)
      : (P.k / 2) * ov * ov * (1 + P.lam * vds);
  }
  // salida del inversor: corriente del nMOS = corriente del pMOS (bisección; In crece y Ip decrece con Vout)
  function inv(vin) {
    let lo = 0,
      hi = P.VDD;
    for (let i = 0; i < 60; i++) {
      const v = (lo + hi) / 2,
        f = idsq(vin, v) - idsq(P.VDD - vin, P.VDD - v);
      if (f > 0) hi = v;
      else lo = v;
    }
    const vo = (lo + hi) / 2;
    return { vo, I: idsq(vin, vo) };
  }
  L.phys.cmos = { inv, idsq, P };

  /* ---------- inversor ---------- */
  const S = { vin: 0.2, tab: 'inv', gate: 'nand', A: 1, B: 0, a: 5, b: 9 };
  let c1, c2, c3;
  function fet(c, x, y, on, type, lab, g) {
    // transistor esquemático: canal vertical, compuerta a la izquierda
    const col = on ? (type === 'n' ? '#3c7fd6' : '#d9566a') : '#9aa3b2';
    c.fillStyle = on
      ? rgba(type === 'n' ? 'rgb(60,127,214)' : 'rgb(217,86,106)', 0.16)
      : 'rgba(154,163,178,.12)';
    c.fillRect(x - 18, y - 22, 36, 44);
    L.line(c, x, y - 26, x, y - 16, pal.ink, 2);
    L.line(c, x, y + 16, x, y + 26, pal.ink, 2);
    L.line(c, x - 4, y - 16, x - 4, y + 16, col, on ? 4 : 2, on ? null : [4, 4]);
    L.line(c, x - 4, y - 16, x, y - 16, pal.ink, 2);
    L.line(c, x - 4, y + 16, x, y + 16, pal.ink, 2);
    L.line(c, x - 12, y - 14, x - 12, y + 14, pal.ink, 2);
    L.line(c, x - 24, y, x - 12, y, pal.ink, 2);
    if (type === 'p') {
      c.beginPath();
      c.arc(x - 15, y, 3, 0, 7);
      c.fillStyle = pal.panel;
      c.fill();
      c.strokeStyle = pal.ink;
      c.lineWidth = 1.6;
      c.stroke();
    }
    L.text(c, lab, x + 8, y, col, 12, 'left', 700);
    if (g !== undefined) L.text(c, g, x - 28, y, pal.ink, 12, 'right', 700);
  }
  function drawInv() {
    const w = c1.clientWidth,
      h = 380,
      { c } = L.fit(c1, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const R = inv(S.vin),
      sx = Math.min(170, w * 0.32),
      cx = sx * 0.62;
    // esquemático
    L.line(c, cx - 50, 30, cx + 50, 30, pal.vb, 3);
    L.text(c, 'V_DD = 1 V', cx, 16, pal.vb, 12, 'center', 700);
    L.line(c, cx - 50, h - 40, cx + 50, h - 40, pal.mut, 3);
    L.text(c, 'tierra', cx, h - 24, pal.mut, 12, 'center', 700);
    const yp = 100,
      yn = h - 110,
      ym = (yp + yn) / 2,
      onP = S.vin < P.VDD - P.VT,
      onN = S.vin > P.VT;
    L.line(c, cx, 30, cx, yp - 26, pal.ink, 2);
    L.line(c, cx, yp + 26, cx, yn - 26, pal.ink, 2);
    L.line(c, cx, yn + 26, cx, h - 40, pal.ink, 2);
    fet(c, cx, yp, onP, 'p', 'pMOS');
    fet(c, cx, yn, onN, 'n', 'nMOS');
    L.line(c, cx - 24, yp, cx - 40, yp, pal.ink, 2);
    L.line(c, cx - 24, yn, cx - 40, yn, pal.ink, 2);
    L.line(c, cx - 40, yp, cx - 40, yn, pal.ink, 2);
    L.line(c, cx - 56, ym, cx - 40, ym, pal.ink, 2);
    L.text(c, 'entrada', cx - 58, ym - 12, pal.ink, 12, 'right', 600);
    L.text(c, S.vin.toFixed(2) + ' V', cx - 58, ym + 6, pal.cb, 13, 'right', 700);
    L.line(c, cx, ym, cx + (w < 520 ? 14 : 46), ym, pal.ink, 2);
    c.beginPath();
    c.arc(cx, ym, 3.5, 0, 7);
    c.fillStyle = pal.ink;
    c.fill();
    if (w < 520) {
      L.text(c, 'salida ' + R.vo.toFixed(2) + ' V', cx + 6, ym + 22, pal.vb, 12, 'left', 700);
    } else {
      L.text(c, 'salida', cx + 50, ym - 12, pal.ink, 12, 'left', 600);
      L.text(c, R.vo.toFixed(2) + ' V', cx + 50, ym + 6, pal.vb, 13, 'left', 700);
    }
    // corriente de corto circuito: el hilo de V_DD a tierra se pinta de naranja con intensidad proporcional
    if (onP && onN) {
      const a = Math.min(1, R.I / 0.02);
      [
        [30, yp - 26],
        [yp + 26, ym - 4],
        [ym + 4, yn - 26],
        [yn + 26, h - 40]
      ].forEach(([u, v]) => L.line(c, cx + 3, u, cx + 3, v, rgba('rgb(224,140,0)', 0.35 + 0.65 * a), 3));
    }
    // curva de transferencia
    const x0 = sx + 46,
      x1 = w - 16,
      y0 = h - 44,
      y1 = 22,
      X = v => x0 + v * (x1 - x0),
      Y = v => y0 - v * (y0 - y1);
    L.line(c, x0, y0, x1, y0, pal.mut, 1);
    L.line(c, x0, y0, x0, y1, pal.mut, 1);
    [0, 0.5, 1].forEach(v => {
      L.text(c, v.toFixed(1), X(v), y0 + 14, pal.mut, 11, 'center');
      L.text(c, v.toFixed(1), x0 - 6, Y(v), pal.mut, 11, 'right');
    });
    L.text(c, 'entrada (V)', x1, y0 + 30, pal.mut, 12, 'right');
    L.text(c, 'salida (V)', x0 + 4, y1 - 8, pal.mut, 12, 'left');
    // corriente (escala aparte) sombreada
    let Im = 0;
    const cur = [];
    for (let k = 0; k <= 200; k++) {
      const v = k / 200,
        r = inv(v);
      cur.push([v, r]);
      Im = Math.max(Im, r.I);
    }
    c.beginPath();
    cur.forEach(([v, r], k) => {
      const yy = y0 - (r.I / Im) * (y0 - y1) * 0.45;
      k ? c.lineTo(X(v), yy) : c.moveTo(X(v), yy);
    });
    c.lineTo(X(1), y0);
    c.lineTo(X(0), y0);
    c.fillStyle = 'rgba(224,140,0,.18)';
    c.fill();
    c.beginPath();
    cur.forEach(([v, r], k) => (k ? c.lineTo(X(v), Y(r.vo)) : c.moveTo(X(v), Y(r.vo))));
    c.strokeStyle = pal.vb;
    c.lineWidth = 2.6;
    c.stroke();
    L.line(c, X(S.vin), y0, X(S.vin), Y(R.vo), pal.cb, 1, [4, 4]);
    L.dot(c, X(S.vin), Y(R.vo), 6, pal.cb);
    L.text(c, 'corriente (sombra)', X(0.5), y0 - (y0 - y1) * 0.47 - 10, 'rgb(190,110,0)', 11, 'center', 600);
    // lecturas
    const vm = (() => {
      let lo = 0,
        hi = 1;
      for (let i = 0; i < 50; i++) {
        const m = (lo + hi) / 2;
        inv(m).vo > m ? (lo = m) : (hi = m);
      }
      return (lo + hi) / 2;
    })();
    const g = (inv(vm + 1e-3).vo - inv(vm - 1e-3).vo) / 2e-3;
    L.$('#dgr').innerHTML =
      `<div><span>Salida</span><b>${R.vo.toFixed(3)} V</b></div><div><span>Lógica</span><b>${R.vo > 0.8 ? '1' : R.vo < 0.2 ? '0' : 'indefinida'}</b></div><div><span>Corriente de la fuente</span><b>${(R.I * 1000).toFixed(1)} (unid. rel.)</b></div><div><span>Umbral de conmutación</span><b>${vm.toFixed(2)} V</b></div><div><span>Ganancia máxima</span><b>${Math.abs(g).toFixed(0)}</b></div><div><span>Transistores encendidos</span><b>${(onP ? 'pMOS ' : '') + (onN ? 'nMOS' : '') || 'ninguno'}</b></div>`;
    const v = L.$('#dgv');
    v.className = 'verdict ' + (onP && onN ? '' : 'ok');
    v.innerHTML =
      onP && onN
        ? 'Zona de transición: los dos transistores conducen a la vez y pasa corriente de la fuente a tierra. Por eso un chip gasta energía cada vez que sus compuertas cambian de estado.'
        : `Solo conduce el ${onP ? 'pMOS: la salida queda conectada a V_DD (un 1)' : 'nMOS: la salida queda conectada a tierra (un 0)'}. No hay camino de V_DD a tierra: en reposo casi no se consume energía. Esa es la gran ventaja de CMOS.`;
  }

  /* ---------- compuertas ---------- */
  const GATES = {
    not: { n: 'NOT (inversor)', tr: 2, f: a => !a },
    nand: { n: 'NAND', tr: 4, f: (a, b) => !(a && b) },
    nor: { n: 'NOR', tr: 4, f: (a, b) => !(a || b) }
  };
  function drawGate() {
    const w = c2.clientWidth,
      h = 380,
      { c } = L.fit(c2, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const g = S.gate,
      A = !!S.A,
      B = g === 'not' ? false : !!S.B,
      out = GATES[g].f(A, B),
      cx = Math.min(w * 0.36, 210),
      top = 34,
      bot = h - 40,
      mid = h / 2;
    const up = out,
      act = up ? '#d9566a' : '#3c7fd6';
    L.line(c, cx - 80, top, cx + 80, top, pal.vb, 3);
    L.text(c, 'V_DD', cx, top - 14, pal.vb, 12, 'center', 700);
    L.line(c, cx - 80, bot, cx + 80, bot, pal.mut, 3);
    L.text(c, 'tierra', cx, bot + 16, pal.mut, 12, 'center', 700);
    const pc = on => (on ? '#d9566a' : pal.ink),
      nc = on => (on ? '#3c7fd6' : pal.ink);
    if (g === 'not') {
      L.line(c, cx, top, cx, top + 44, up ? act : pal.ink, up ? 3 : 2);
      fet(c, cx, top + 70, !A, 'p', 'pMOS', 'A');
      L.line(c, cx, top + 96, cx, bot - 96, pal.ink, 2);
      fet(c, cx, bot - 70, A, 'n', 'nMOS', 'A');
      L.line(c, cx, bot - 44, cx, bot, !up ? act : pal.ink, !up ? 3 : 2);
    } else if (g === 'nand') {
      const xl = cx - 44,
        xr = cx + 44,
        yp = top + 70;
      L.line(c, xl, top, xl, yp - 26, pc(!A && up), 2);
      L.line(c, xr, top, xr, yp - 26, pc(!B && up), 2);
      fet(c, xl, yp, !A, 'p', '', 'A');
      fet(c, xr, yp, !B, 'p', '', 'B');
      L.line(c, xl, yp + 26, xl, mid, pal.ink, 2);
      L.line(c, xr, yp + 26, xr, mid, pal.ink, 2);
      L.line(c, xl, mid, xr, mid, pal.ink, 2);
      L.line(c, cx, mid, cx, mid + 34, pal.ink, 2);
      fet(c, cx, mid + 60, A, 'n', '', 'A');
      fet(c, cx, mid + 112, B, 'n', '', 'B');
      L.line(c, cx, mid + 138, cx, bot, nc(A && B), 2);
    } else {
      const xl = cx - 44,
        xr = cx + 44;
      L.line(c, cx, top, cx, top + 26, pc(up), 2);
      fet(c, cx, top + 52, !A, 'p', '', 'A');
      fet(c, cx, top + 104, !B, 'p', '', 'B');
      L.line(c, cx, top + 130, cx, mid, pal.ink, 2);
      L.line(c, xl, mid, xr, mid, pal.ink, 2);
      L.line(c, xl, mid, xl, mid + 46, pal.ink, 2);
      L.line(c, xr, mid, xr, mid + 46, pal.ink, 2);
      fet(c, xl, mid + 72, A, 'n', '', 'A');
      fet(c, xr, mid + 72, B, 'n', '', 'B');
      L.line(c, xl, mid + 98, xl, bot, nc(A), 2);
      L.line(c, xr, mid + 98, xr, bot, nc(B), 2);
    }
    const ym = g === 'not' ? mid : mid;
    c.beginPath();
    c.arc(cx, ym, 4, 0, 7);
    c.fillStyle = pal.ink;
    c.fill();
    L.line(c, cx, ym, cx + 100, ym, pal.ink, 2);
    L.text(c, 'salida = ' + (out ? '1' : '0'), cx + 106, ym, out ? '#d9566a' : '#3c7fd6', 15, 'left', 700);
    L.text(
      c,
      w < 560
        ? out
          ? 'a V_DD (pMOS)'
          : 'a tierra (nMOS)'
        : out
          ? 'conectada a V_DD por los pMOS (rojo)'
          : 'conectada a tierra por los nMOS (azul)',
      cx + 106,
      ym + 20,
      pal.mut,
      12,
      'left'
    );
    // tabla de verdad
    const tx = Math.max(cx + 110, w - 170),
      rows =
        g === 'not'
          ? [[0], [1]]
          : [
              [0, 0],
              [0, 1],
              [1, 0],
              [1, 1]
            ],
      cw = 34,
      ty = 40;
    L.text(c, 'tabla de verdad', tx, ty - 18, pal.mut, 12, 'left', 600);
    const head = g === 'not' ? ['A', 'S'] : ['A', 'B', 'S'];
    head.forEach((t, i) => L.text(c, t, tx + i * cw + 12, ty, pal.ink, 13, 'center', 700));
    rows.forEach((r, k) => {
      const s = GATES[g].f(!!r[0], !!r[1]) ? 1 : 0,
        cur = r[0] === S.A && (g === 'not' || r[1] === S.B),
        yy = ty + 22 + k * 22;
      if (cur) {
        c.fillStyle = 'rgba(242,200,29,.35)';
        c.fillRect(tx - 4, yy - 10, head.length * cw, 20);
      }
      r.concat(s).forEach((v, i) =>
        L.text(c, String(v), tx + i * cw + 12, yy, pal.ink, 13, 'center', i === r.length ? 700 : 400)
      );
    });
    L.$('#dgr2').innerHTML =
      `<div><span>Compuerta</span><b>${GATES[g].n}</b></div><div><span>Transistores</span><b>${GATES[g].tr}</b></div><div><span>Salida</span><b>${out ? 1 : 0}</b></div><div><span>Camino de V_DD a tierra</span><b>nunca a la vez</b></div>`;
  }

  /* ---------- sumador de 4 bits ---------- */
  function drawAdd() {
    const w = c3.clientWidth,
      h = 300,
      { c } = L.fit(c3, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const bits = n => [0, 1, 2, 3].map(i => (n >> i) & 1);
    const a = bits(S.a),
      b = bits(S.b),
      cin = [0],
      s = [],
      cout = [];
    for (let i = 0; i < 4; i++) {
      const t = a[i] + b[i] + cin[i];
      s.push(t & 1);
      cout.push(t >> 1);
      cin.push(t >> 1);
    }
    const bw = Math.min(110, (w - 60) / 5.4),
      gap = (w - 40 - 4 * bw) / 4,
      X = i => w - 30 - (i + 1) * bw - i * gap,
      y0 = 90,
      bh = 92;
    for (let i = 0; i < 4; i++) {
      const x = X(i);
      c.fillStyle = rgba('rgb(90,162,230)', 0.14);
      c.strokeStyle = pal.cb;
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(x, y0, bw, bh, 10);
      c.fill();
      c.stroke();
      L.text(c, 'sumador completo', x + bw / 2, y0 + 16, pal.cb, 11, 'center', 600);
      L.text(c, '28 transistores', x + bw / 2, y0 + 32, pal.mut, 11, 'center');
      // en pantallas angostas a y b van uno arriba del otro
      const nar = bw < 80;
      L.text(
        c,
        `a${i} = ${a[i]}`,
        nar ? x + bw / 2 : x + bw * 0.3,
        nar ? y0 - 46 : y0 - 28,
        a[i] ? '#d9566a' : pal.mut,
        13,
        'center',
        700
      );
      L.text(
        c,
        `b${i} = ${b[i]}`,
        nar ? x + bw / 2 : x + bw * 0.7,
        y0 - 28,
        b[i] ? '#d9566a' : pal.mut,
        13,
        'center',
        700
      );
      L.line(c, x + bw * 0.3, y0 - 18, x + bw * 0.3, y0, pal.ink, 1.5);
      L.line(c, x + bw * 0.7, y0 - 18, x + bw * 0.7, y0, pal.ink, 1.5);
      L.line(c, x + bw / 2, y0 + bh, x + bw / 2, y0 + bh + 22, pal.ink, 1.5);
      L.text(c, `s${i} = ${s[i]}`, x + bw / 2, y0 + bh + 36, s[i] ? '#d9566a' : pal.mut, 15, 'center', 700);
      // acarreo hacia la izquierda
      const xc = i < 3 ? X(i + 1) + bw : 20;
      L.line(c, x, y0 + bh * 0.62, xc, y0 + bh * 0.62, cout[i] ? '#e08c00' : pal.mut, cout[i] ? 3 : 1.5);
      L.text(
        c,
        'c' + (i + 1) + ' = ' + cout[i],
        (x + xc) / 2,
        y0 + bh * 0.62 - 12,
        cout[i] ? '#b06a00' : pal.mut,
        12,
        'center',
        700
      );
    }
    const sum = S.a + S.b;
    L.text(
      c,
      `${S.a} + ${S.b} = ${sum}${sum > 15 ? '  (el quinto bit es el acarreo final)' : ''}`,
      w / 2,
      h - 18,
      pal.ink,
      15,
      'center',
      700
    );
    L.$('#dgr3').innerHTML =
      `<div><span>A (binario)</span><b>${a.slice().reverse().join('')}</b></div><div><span>B (binario)</span><b>${b.slice().reverse().join('')}</b></div><div><span>Suma (binario)</span><b>${cout[3]}${s.slice().reverse().join('')}</b></div><div><span>Transistores</span><b>4 × 28 = 112</b></div><div><span>Ruta más lenta</span><b>el acarreo cruza los 4 bloques</b></div>`;
  }
  function draw() {
    if (c1 && c1.clientWidth) drawInv();
    if (c2 && c2.clientWidth) drawGate();
    if (c3 && c3.clientWidth) drawAdd();
  }

  L.reg('digital', {
    init() {
      c1 = L.$('#dgc');
      c2 = L.$('#dgc2');
      c3 = L.$('#dgc3');
      L.range(
        '#dgvin',
        v => v.toFixed(2) + ' V',
        v => {
          S.vin = v;
          draw();
        }
      );
      L.chips(
        '#dggate',
        [
          ['not', 'NOT'],
          ['nand', 'NAND'],
          ['nor', 'NOR']
        ],
        S.gate,
        v => {
          S.gate = v;
          L.$('#dgBw').hidden = v === 'not';
          draw();
        }
      );
      const tog = (id, k) => {
        const b = L.$(id);
        const set = () => {
          b.textContent = (k === 'A' ? 'A = ' : 'B = ') + S[k];
          b.classList.toggle('main', !!S[k]);
        };
        b.addEventListener('click', () => {
          S[k] ^= 1;
          set();
          draw();
        });
        set();
      };
      tog('#dgA', 'A');
      tog('#dgB', 'B');
      const bitrow = (id, key) => {
        const host = L.$(id);
        host.innerHTML = [3, 2, 1, 0]
          .map(i => `<button type="button" class="btn bitb" data-i="${i}"></button>`)
          .join('');
        const paint = () =>
          host.querySelectorAll('button').forEach(b => {
            const v = (S[key] >> +b.dataset.i) & 1;
            b.textContent = v;
            b.classList.toggle('main', !!v);
            b.setAttribute('aria-label', `bit ${b.dataset.i} = ${v}`);
          });
        host.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (!b) return;
          S[key] ^= 1 << +b.dataset.i;
          paint();
          draw();
        });
        paint();
      };
      bitrow('#dga', 'a');
      bitrow('#dgb', 'b');
    },
    start() {
      draw();
    },
    resize() {
      draw();
    },
    frame() {
      [c1, c2, c3].forEach(cv => {
        if (cv && cv.clientWidth && cv._w !== cv.clientWidth) draw();
      });
    }
  });
})();
