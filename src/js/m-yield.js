/* Rendimiento y costo: chips en una oblea, defectos al azar (proceso de Poisson) y costo por chip bueno.
   Modelos: Poisson Y = e^(−A·D0) y Murphy Y = [(1 − e^(−A·D0))/(A·D0)]². Chiplets: un chip grande partido en k piezas
   que se prueban por separado (solo se arman las buenas). No incluye el costo ni el rendimiento del encapsulado. */
(function () {
  const L = LAB,
    { pal, rgba } = L;
  const S = { D: 300, A: 100, D0: 0.1, cost: 10000, k: 1, seed: 1, edge: 3 };
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  // modelos (A en mm², D0 en defectos/cm²)
  const poisson = (A, D0) => Math.exp((-A / 100) * D0);
  const murphy = (A, D0) => {
    const x = (A / 100) * D0;
    return x < 1e-9 ? 1 : ((1 - Math.exp(-x)) / x) ** 2;
  };
  const dpwFormula = (D, A) => (Math.PI * (D / 2) ** 2) / A - (Math.PI * D) / Math.sqrt(2 * A);
  // chips completos que caben en la oblea (rejilla centrada, con orilla excluida)
  function grid(D, A, edge) {
    const s = Math.sqrt(A),
      R = D / 2 - edge,
      out = [],
      n = Math.ceil(D / s) + 2;
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const x0 = i * s - s / 2,
          y0 = j * s - s / 2,
          far = Math.max(
            Math.hypot(x0, y0),
            Math.hypot(x0 + s, y0),
            Math.hypot(x0, y0 + s),
            Math.hypot(x0 + s, y0 + s)
          );
        if (far <= R) out.push({ x0, y0, s });
      }
    return out;
  }
  L.phys.yieldm = { poisson, murphy, dpwFormula, grid };

  let cv,
    last = null;
  function simulate() {
    const g = grid(S.D, S.A, S.edge),
      R = S.D / 2,
      area = (Math.PI * R * R) / 100,
      r = rng(S.seed * 7919 + 13),
      lam = S.D0 * area;
    // número de defectos ~ Poisson(λ): suma de exponenciales; posiciones uniformes en el disco
    let nd = 0,
      t = -Math.log(r());
    while (t < lam && nd < 20000) {
      nd++;
      t += -Math.log(r());
    }
    const defs = [];
    for (let k = 0; k < nd; k++) {
      const rr = R * Math.sqrt(r()),
        th = 2 * Math.PI * r();
      defs.push([rr * Math.cos(th), rr * Math.sin(th)]);
    }
    // con chiplets, cada chip se divide en k piezas iguales en franjas; una pieza es buena si no tiene defectos
    const k = S.k,
      cols = k === 2 ? 2 : Math.sqrt(k),
      rows = k / cols;
    g.forEach(d => {
      d.bad = new Array(k).fill(false);
      for (const [x, y] of defs)
        if (x >= d.x0 && x < d.x0 + d.s && y >= d.y0 && y < d.y0 + d.s) {
          const q =
            Math.min(cols - 1, Math.floor(((x - d.x0) / d.s) * cols)) +
            cols * Math.min(rows - 1, Math.floor(((y - d.y0) / d.s) * rows));
          d.bad[q] = true;
        }
    });
    const pieces = g.length * k,
      goodPieces = g.reduce((a, d) => a + d.bad.filter(b => !b).length, 0),
      goodMono = g.filter(d => !d.bad.some(Boolean)).length;
    last = { g, defs, pieces, goodPieces, goodMono, nd };
    return last;
  }
  function draw() {
    if (!cv || !cv.clientWidth) return;
    const Rz = simulate(),
      w = cv.clientWidth,
      h = Math.min(520, Math.max(340, w * 0.8)),
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const R = S.D / 2,
      cx = w / 2,
      cy = h / 2 + 4,
      sc = (Math.min(w, h) / 2 - 22) / R,
      X = x => cx + x * sc,
      Y = y => cy - y * sc;
    c.beginPath();
    c.arc(cx, cy, R * sc, 0, 7);
    c.fillStyle = '#c9d3e0';
    c.fill();
    c.strokeStyle = '#8a93a3';
    c.lineWidth = 1.5;
    c.stroke();
    c.beginPath();
    c.arc(cx, cy - R * sc, 5, 0, Math.PI);
    c.fillStyle = pal.panel;
    c.fill(); // muesca
    const cols = S.k === 2 ? 2 : Math.sqrt(S.k),
      rows = S.k / cols;
    Rz.g.forEach(d => {
      const px = X(d.x0),
        py = Y(d.y0 + d.s),
        ps = d.s * sc;
      if (S.k === 1) {
        c.fillStyle = d.bad[0] ? '#e4606c' : '#3fae6a';
        c.fillRect(px + 0.6, py + 0.6, ps - 1.2, ps - 1.2);
      } else
        for (let q = 0; q < S.k; q++) {
          const qi = q % cols,
            qj = Math.floor(q / cols),
            pw = ps / cols,
            ph = ps / rows;
          c.fillStyle = d.bad[q] ? '#e4606c' : '#3fae6a';
          c.fillRect(px + qi * pw + 0.5, py + ps - (qj + 1) * ph + 0.5, pw - 1, ph - 1);
        }
      if (S.k > 1) {
        c.strokeStyle = 'rgba(10,37,64,.55)';
        c.lineWidth = 1;
        c.strokeRect(px + 0.5, py + 0.5, ps - 1, ps - 1);
      }
    });
    if (Rz.defs.length < 4000)
      Rz.defs.forEach(([x, y]) => {
        c.beginPath();
        c.arc(X(x), Y(y), 1.6, 0, 7);
        c.fillStyle = '#111';
        c.fill();
      });
    L.text(c, `oblea de ${S.D} mm · ${Rz.nd} defectos`, 10, 14, pal.ink, 12, 'left', 600);
    c.fillStyle = '#3fae6a';
    c.fillRect(w - 150, 8, 11, 11);
    L.text(c, 'bueno', w - 134, 14, pal.ink, 12, 'left');
    c.fillStyle = '#e4606c';
    c.fillRect(w - 88, 8, 11, 11);
    L.text(c, 'con defecto', w - 72, 14, pal.ink, 12, 'left');
    readouts(Rz);
  }
  function readouts(Rz) {
    const A = S.A,
      f = dpwFormula(S.D, A),
      Ys = Rz.goodMono / Math.max(1, Rz.g.length),
      Yp = poisson(A, S.D0),
      Ym = murphy(A, S.D0);
    const costMono = S.cost / Math.max(1, Rz.goodMono);
    // con chiplets: cada sistema necesita k piezas buenas; costo de silicio por sistema = costo de la oblea / (piezas buenas / k)
    const sysK = Rz.goodPieces / S.k,
      costK = S.cost / Math.max(1e-9, sysK);
    const $ = L.$;
    $('#ylr').innerHTML =
      `<div><span>Chips completos en la oblea</span><b>${Rz.g.length}</b></div><div><span>Con la fórmula aproximada</span><b>${Math.max(0, Math.round(f))}</b></div><div><span>Rendimiento (simulado)</span><b>${(Ys * 100).toFixed(1)} %</b></div><div><span>Poisson · Murphy</span><b>${(Yp * 100).toFixed(1)} % · ${(Ym * 100).toFixed(1)} %</b></div><div><span>Chips buenos</span><b>${Rz.goodMono}</b></div><div><span>Costo por chip bueno</span><b>${costMono < 1e5 ? '$' + costMono.toFixed(costMono < 100 ? 2 : 0) : '—'}</b></div>` +
      (S.k > 1
        ? `<div><span>Con ${S.k} chiplets: piezas buenas</span><b>${Rz.goodPieces} de ${Rz.pieces}</b></div><div><span>Silicio por sistema armado</span><b>$${costK.toFixed(costK < 100 ? 2 : 0)}</b></div>`
        : '');
    const v = $('#ylv');
    if (S.k > 1) {
      const save = 1 - costK / costMono;
      v.className = 'verdict ' + (save > 0 ? 'ok' : '');
      v.innerHTML =
        save > 0.02
          ? `Partido en ${S.k} chiplets, el silicio de cada sistema cuesta ${(save * 100).toFixed(0)} % menos: un defecto ya no tira el chip entero, solo una pieza. A cambio hay que pagar un encapsulado más complejo que las une.`
          : `Con chips tan pequeños o tan pocos defectos, partirlos casi no ahorra: el rendimiento ya era alto.`;
    } else {
      v.className = 'verdict ' + (Ys > 0.7 ? 'ok' : Ys > 0.35 ? '' : 'bad');
      v.innerHTML = `En promedio caen A·D₀ = ${((A / 100) * S.D0).toFixed(2)} defectos por chip. ${Ys > 0.7 ? 'La mayoría sale bien.' : Ys > 0.35 ? 'Se pierde una parte importante de la oblea.' : 'Casi todo se pierde: un chip así de grande solo es viable con un proceso muy maduro o partiéndolo en chiplets.'}`;
    }
  }

  L.sub('produccion', {
    init() {
      cv = L.$('#ylc');
      if (!cv) return;
      L.chips(
        '#ylD',
        [
          ['200', '200 mm'],
          ['300', '300 mm']
        ],
        '300',
        v => {
          S.D = +v;
          draw();
        }
      );
      L.range(
        '#ylA',
        v => Math.round(Math.pow(10, v)) + ' mm²',
        v => {
          S.A = Math.pow(10, v);
          draw();
        }
      );
      L.range(
        '#ylD0',
        v => v.toFixed(2) + ' /cm²',
        v => {
          S.D0 = v;
          draw();
        }
      );
      L.range(
        '#ylC',
        v => '$' + Math.round(v).toLocaleString('es-MX'),
        v => {
          S.cost = v;
          draw();
        }
      );
      L.chips(
        '#ylK',
        [
          ['1', 'Un solo chip'],
          ['2', '2 chiplets'],
          ['4', '4 chiplets']
        ],
        '1',
        v => {
          S.k = +v;
          draw();
        }
      );
      L.$('#ylnew').addEventListener('click', () => {
        S.seed++;
        draw();
      });
    },
    frame() {
      if (cv && cv.clientWidth && cv._w !== cv.clientWidth) draw();
    }
  });
})();
