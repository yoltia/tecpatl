/* Industria: transistor en 3D (planar, FinFET, GAA), zoom de la oblea al átomo y límite cuántico de la miniaturización.
   Lo llama m-industria.js (init y frame); expone las funciones físicas en L.phys para las pruebas. */
(() => {
  const L = LAB,
    { pal, rgba } = L;
  const C = CONST;

  /* ---------------- física: túnel por una barrera rectangular con masa efectiva ---------------- */
  // T(E) exacto; E y V0 en eV, a en nm, mr = m*/m0. Constante √(2m₀·1 eV)/ħ en nm⁻¹.
  const K0 = (Math.sqrt(2 * C.m0 * C.q) / C.hbar) * 1e-9; // 5.1231 nm⁻¹
  function tunRect(E, V0, a, mr) {
    if (E >= V0) return 1;
    const k = K0 * Math.sqrt(mr * (V0 - E)) * a,
      s = Math.sinh(k);
    if (k > 300) return 0;
    return 1 / (1 + (V0 * V0 * s * s) / (4 * E * (V0 - E)));
  }
  const OX = { phi: 3.1, mr: 0.5 }; // electrones de Si a través de SiO₂: barrera ≈ 3.1 eV, masa de túnel ≈ 0.5 m₀
  const SD = { mr: 0.2 }; // a lo largo del canal de Si, masa de transporte ≈ 0.2 m₀
  const kT = C.VT;
  L.phys.tunRect = tunRect;
  L.phys.oxideLeak = t => tunRect(kT, OX.phi, t, OX.mr);
  L.phys.sdTunnel = (Lnm, phi) => tunRect(kT, phi, Lnm, SD.mr);
  L.phys.thermionic = phi => Math.exp(-phi / kT);

  /* ---------------- transistor en 3D ---------------- */
  const COL = {
    sub: '#b39a9a',
    nplus: '#5b8fd1',
    chan: '#f0c987',
    ox: '#e9eef4',
    gate: '#8a94a6',
    metal: '#c98a4b',
    sti: '#b9c6d3',
    hk: '#9ed8c3'
  };
  const B = (x0, x1, y0, y1, z0, z1, c, opt = {}) => Object.assign({ b: [x0, x1, y0, y1, z0, z1], c }, opt);
  const MODELS = {
    planar: {
      t: 'MOSFET planar',
      y: 'Hasta 2011',
      d: 'El canal es una capa delgada en la superficie del silicio y la compuerta lo controla solo desde arriba. Al acortar el canal, el drenaje empieza a "jalar" electrones por debajo de la compuerta y el transistor ya no se apaga bien.',
      parts: [
        B(-60, 60, -40, 40, -26, -10, COL.sub, { l: 'sustrato p', s: 1 }),
        B(-60, -15, -40, 40, -10, 0, COL.nplus, { l: 'fuente n⁺' }),
        B(-15, 15, -40, 40, -10, 0, COL.chan, { l: 'canal' }),
        B(15, 60, -40, 40, -10, 0, COL.nplus, { l: 'drenaje n⁺' }),
        B(-15, 15, -30, 30, 0, 2, COL.ox, { u: 0.5, l: 'óxido' }),
        B(-15, 15, -30, 30, 2, 16, COL.gate, { u: 1, l: 'compuerta' }),
        B(-48, -32, -8, 8, 0, 26, COL.metal, { u: 1.6, l: 'S' }),
        B(32, 48, -8, 8, 0, 26, COL.metal, { u: 1.6, l: 'D' }),
        B(-6, 6, -8, 8, 16, 30, COL.metal, { u: 1.8, l: 'G' })
      ]
    },
    finfet: {
      t: 'FinFET',
      y: 'Desde 2011 (22 nm)',
      d: 'El canal se levanta como una aleta y la compuerta lo abraza por tres lados. Con más control sobre el canal, el transistor se apaga mejor y se puede seguir encogiendo.',
      parts: [
        B(-60, 60, -40, 40, -26, -12, COL.sub, { l: 'sustrato', s: 1 }),
        B(-60, 60, -40, -6, -12, 0, COL.sti, { l: 'aislante', s: 1 }),
        B(-60, 60, 6, 40, -12, 0, COL.sti),
        B(-60, -15, -6, 6, -12, 24, COL.nplus, { l: 'fuente' }),
        B(-15, 15, -6, 6, -12, 24, COL.chan, { l: 'aleta (canal)' }),
        B(15, 60, -6, 6, -12, 24, COL.nplus, { l: 'drenaje' }),
        B(-15, 15, -9, -6, 0, 24, COL.hk, { u: 0.5 }),
        B(-15, 15, 6, 9, 0, 24, COL.hk, { u: 0.5 }),
        B(-15, 15, -9, 9, 24, 27, COL.hk, { u: 0.5, l: 'high-k' }),
        B(-15, 15, -30, -9, 0, 36, COL.gate, { u: 1 }),
        B(-15, 15, 9, 30, 0, 36, COL.gate, { u: 1 }),
        B(-15, 15, -9, 9, 27, 36, COL.gate, { u: 1, l: 'compuerta metálica' }),
        B(-48, -32, -8, 8, 24, 40, COL.metal, { u: 1.6, l: 'S' }),
        B(32, 48, -8, 8, 24, 40, COL.metal, { u: 1.6, l: 'D' }),
        B(-6, 6, -8, 8, 36, 46, COL.metal, { u: 1.8, l: 'G' })
      ]
    },
    gaa: {
      t: 'Compuerta envolvente (GAA)',
      y: 'Desde 2022 (3 nm)',
      d: 'El canal son láminas apiladas y la compuerta las rodea por los cuatro lados. Es el máximo control electrostático posible; aun así, abajo de unos 5 nm de canal el efecto túnel entre fuente y drenaje se vuelve un límite.',
      parts: (() => {
        const p = [
          B(-60, 60, -40, 40, -26, -12, COL.sub, { l: 'sustrato', s: 1 }),
          B(-60, 60, -40, 40, -12, -2, COL.sti, { l: 'aislante', s: 1 }),
          B(-60, -15, -16, 16, -2, 34, COL.nplus, { l: 'fuente' }),
          B(15, 60, -16, 16, -2, 34, COL.nplus, { l: 'drenaje' })
        ];
        [2, 13, 24].forEach((z, i) =>
          p.push(B(-15, 15, -12, 12, z, z + 5, COL.chan, { l: i === 2 ? 'láminas (canal)' : '' }))
        );
        [
          [-2, 2],
          [7, 13],
          [18, 24],
          [29, 34]
        ].forEach(([z0, z1], i) =>
          p.push(B(-15, 15, -12, 12, z0, z1, COL.gate, { u: 1, l: i === 3 ? 'compuerta envolvente' : '' }))
        );
        p.push(
          B(-15, 15, -24, -12, -2, 34, COL.gate, { u: 1 }),
          B(-15, 15, 12, 24, -2, 34, COL.gate, { u: 1 })
        );
        p.push(
          B(-48, -32, -8, 8, 34, 48, COL.metal, { u: 1.6, l: 'S' }),
          B(32, 48, -8, 8, 34, 48, COL.metal, { u: 1.6, l: 'D' }),
          B(-6, 6, -8, 8, 34, 50, COL.metal, { u: 1.8, l: 'G' })
        );
        return p;
      })()
    }
  };
  const V = { m: 'finfet', yaw: -0.65, pitch: 0.55, ex: 0, drag: null, idle: 0 };
  let c3, cz, cox, csd;
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16),
      r = n >> 16,
      g = (n >> 8) & 255,
      b = n & 255;
    return `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`;
  };
  function draw3d(dt) {
    const w = c3.clientWidth;
    if (!w) return;
    const h = Math.min(460, Math.max(320, w * 0.62)),
      { c } = L.fit(c3, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    if (!V.drag) {
      V.idle += dt;
      if (V.idle > 2.5) V.yaw += dt * 0.25;
    }
    const cy = Math.cos(V.yaw),
      sy = Math.sin(V.yaw),
      cpz = Math.cos(V.pitch),
      spz = Math.sin(V.pitch);
    const sc = Math.min(w, h) / (150 + 45 * V.ex);
    const rot = ([x, y, z]) => {
      const x1 = cy * x - sy * y,
        y1 = sy * x + cy * y;
      return [x1, cpz * y1 - spz * (z - 8), spz * y1 + cpz * (z - 8)];
    };
    const pr = ([x, y, z]) => [w / 2 + x * sc, h * (0.58 + 0.08 * V.ex) - z * sc];
    const light = [0.35, -0.55, 0.75],
      ln = Math.hypot(...light);
    const M = MODELS[V.m];
    // dirección hacia el observador en coordenadas del modelo (el observador mira hacia +y rotado)
    const vd = [-sy * cpz, -cy * cpz, spz];
    const boxes = M.parts.map(pt => {
      const lift = (pt.u || 0) * V.ex * 30,
        b = pt.b;
      return { pt, b: [b[0], b[1], b[2], b[3], b[4] + lift, b[5] + lift] };
    });
    // orden de dibujo exacto para cajas alineadas que no se traslapan: si A y B están separadas en un eje,
    // la que queda del lado opuesto al observador se dibuja primero
    const n = boxes.length,
      before = boxes.map(() => []),
      indeg = new Array(n).fill(0);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const A = boxes[i].b,
          Bb = boxes[j].b;
        for (let k = 0; k < 3; k++) {
          const a0 = A[2 * k],
            a1 = A[2 * k + 1],
            b0 = Bb[2 * k],
            b1 = Bb[2 * k + 1];
          if (a1 <= b0 + 1e-9 || b1 <= a0 + 1e-9) {
            const aLow = a1 <= b0 + 1e-9; // A está del lado negativo del eje k
            const farA = vd[k] > 0 ? aLow : !aLow; // el observador está del lado positivo si vd[k] > 0
            if (Math.abs(vd[k]) < 1e-9) continue;
            if (farA) {
              before[i].push(j);
              indeg[j]++;
            } else {
              before[j].push(i);
              indeg[i]++;
            }
            break;
          }
        }
      }
    const order = [],
      q = [];
    indeg.forEach((d, i) => {
      if (!d) q.push(i);
    });
    while (q.length) {
      const i = q.shift();
      order.push(i);
      before[i].forEach(j => {
        if (!--indeg[j]) q.push(j);
      });
    }
    for (let i = 0; i < n; i++) if (!order.includes(i)) order.push(i); // por si hubiera un ciclo
    const faces = [];
    order
      .map(i => boxes[i])
      .forEach(({ pt, b: bb }) => {
        const [x0, x1, y0, y1, Z0, Z1] = bb;
        const v = [
          [x0, y0, Z0],
          [x1, y0, Z0],
          [x1, y1, Z0],
          [x0, y1, Z0],
          [x0, y0, Z1],
          [x1, y0, Z1],
          [x1, y1, Z1],
          [x0, y1, Z1]
        ].map(rot);
        [
          [
            [0, 1, 2, 3],
            [0, 0, -1]
          ],
          [
            [4, 5, 6, 7],
            [0, 0, 1]
          ],
          [
            [0, 1, 5, 4],
            [0, -1, 0]
          ],
          [
            [2, 3, 7, 6],
            [0, 1, 0]
          ],
          [
            [1, 2, 6, 5],
            [1, 0, 0]
          ],
          [
            [3, 0, 4, 7],
            [-1, 0, 0]
          ]
        ].forEach(([ix, n]) => {
          const nr = rot([n[0], n[1], n[2] + 8]);
          if (nr[1] > 1e-6) return; // cara de espaldas (el observador mira hacia +y)
          const lam = Math.max(0, (nr[0] * light[0] + nr[1] * light[1] + nr[2] * light[2]) / ln);
          faces.push({ p: ix.map(i => pr([v[i][0], 0, v[i][2]])), col: shade(pt.c, 0.6 + 0.4 * lam) });
        });
        if (pt.l) {
          // etiqueta en la esquina superior más cercana al observador, un poco hacia el centro
          const cx = (x0 + x1) / 2,
            cyy = (y0 + y1) / 2;
          const near = [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1]
          ]
            .map(([x, y]) => [x, y, rot([x, y, Z1])[1]])
            .sort((a, b) => a[2] - b[2])[0];
          const f = (x1 - x0) * (y1 - y0) > 2000 ? 0.75 : 0.0,
            top = rot([
              near[0] + (cx - near[0]) * (1 - f) * (f ? 1 : 1) * (f ? 0.33 : 1),
              near[1] + (cyy - near[1]) * (f ? 0.33 : 1),
              Z1
            ]);
          pt._lab = pr([top[0], 0, top[2]]);
          if (pt.s) {
            const e = rot([near[0], near[1], (Z0 + Z1) / 2]);
            pt._lab = pr([e[0], 0, e[2]]);
            pt._lab[1] += 2;
          } // capas enterradas: etiqueta en su cara de enfrente
        }
      });
    faces.forEach(f => {
      c.beginPath();
      f.p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = f.col;
      c.fill();
      c.strokeStyle = 'rgba(20,30,45,.35)';
      c.lineWidth = 0.8;
      c.stroke();
    });
    // etiquetas sin encimarse: primero las de las piezas más importantes (las últimas de la lista)
    const placed = [];
    [...M.parts].reverse().forEach(pt => {
      if (!pt.l || !pt._lab) return;
      const [x, y] = pt._lab,
        wl = pt.l.length * 6.5 + 8;
      if (placed.some(([px, py, pw]) => Math.abs(px - x) < (pw + wl) / 2 && Math.abs(py - y) < 16)) return;
      placed.push([x, y, wl]);
      L.text(c, pt.l, x, y - 8, pal.ink, 12, 'center', 700);
    });
    L.text(c, 'Arrastra para girar', 12, h - 14, pal.mut, 12);
  }

  /* ---------------- de la oblea al átomo ---------------- */
  const ST = [
    { lv: -0.52, t: 'Oblea de 300 mm', n: 'Cientos de chips idénticos en una sola oblea.', d: wafer },
    { lv: -2, t: 'Un chip (≈ 1 cm)', n: 'Núcleos de cómputo, memoria caché y controladores.', d: die },
    {
      lv: -4,
      t: 'Celdas lógicas (≈ 100 µm)',
      n: 'Filas de celdas estándar: compuertas lógicas hechas de transistores. Un cabello humano mide unos 80 µm.',
      d: cells
    },
    {
      lv: -6,
      t: 'Interconexiones (≈ 1 µm)',
      n: 'Pistas de cobre en varios niveles, unidas por vías verticales.',
      d: wires
    },
    {
      lv: -7.4,
      t: 'Transistores (≈ 40 nm)',
      n: 'Aletas de silicio cruzadas por compuertas. Un virus mide unos 100 nm.',
      d: fins
    },
    {
      lv: -9,
      t: 'Átomos de silicio (≈ 1 nm)',
      n: 'La red del silicio: el canal de un transistor moderno mide apenas unas decenas de átomos.',
      d: atoms
    }
  ];
  const Z = { v: -0.52 };
  function rnd(i) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function wafer(c, w, h, s) {
    const R = Math.min(w, h) * 0.42 * s;
    c.save();
    c.translate(w / 2, h / 2);
    const g = c.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, '#cfd8e3');
    g.addColorStop(0.45, '#7fa8d8');
    g.addColorStop(0.6, '#d6b3ff');
    g.addColorStop(1, '#8fd1c4');
    c.beginPath();
    c.arc(0, 0, R, 0, 7);
    c.fillStyle = g;
    c.fill();
    c.clip();
    const d = R / 9;
    c.strokeStyle = 'rgba(11,23,38,.35)';
    c.lineWidth = 1;
    for (let k = -10; k <= 10; k++) {
      c.beginPath();
      c.moveTo(k * d, -R);
      c.lineTo(k * d, R);
      c.moveTo(-R, k * d);
      c.lineTo(R, k * d);
      c.stroke();
    }
    c.restore();
  }
  function die(c, w, h, s) {
    const S = Math.min(w, h) * 0.8 * s;
    c.save();
    c.translate(w / 2 - S / 2, h / 2 - S / 2);
    c.fillStyle = '#26384d';
    c.fillRect(0, 0, S, S);
    const blk = [
      [0.05, 0.05, 0.42, 0.4, '#4a6f99', 'núcleo'],
      [0.53, 0.05, 0.42, 0.4, '#4a6f99', 'núcleo'],
      [0.05, 0.5, 0.42, 0.25, '#7b6aa8', 'caché'],
      [0.53, 0.5, 0.42, 0.25, '#7b6aa8', 'caché'],
      [0.05, 0.8, 0.9, 0.15, '#3f8b7c', 'E/S']
    ];
    blk.forEach(([x, y, bw, bh, col, l]) => {
      c.fillStyle = col;
      c.fillRect(x * S, y * S, bw * S, bh * S);
      if (s < 3) L.text(c, l, (x + bw / 2) * S, (y + bh / 2) * S, '#fff', 13, 'center', 700, false);
    });
    c.restore();
  }
  function cells(c, w, h, s) {
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(s, s);
    const rows = 14,
      rh = (h / rows) * 1.2;
    for (let r = -rows; r < rows; r++) {
      let x = -w;
      let i = r * 50;
      while (x < w) {
        const cw = 18 + rnd(i++) * 40;
        c.fillStyle = ['#4a6f99', '#5a7fa9', '#3f5f88', '#6b8cb3'][Math.floor(rnd(i) * 4)];
        c.fillRect(x, r * rh, cw - 2, rh - 3);
        x += cw;
      }
    }
    c.restore();
  }
  function wires(c, w, h, s) {
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(s, s);
    c.fillStyle = '#1d2b3a';
    c.fillRect(-w, -h, 2 * w, 2 * h);
    for (let k = -20; k < 20; k++) {
      c.fillStyle = '#c98a4b';
      c.fillRect(-w, k * 22, 2 * w, 8);
    }
    for (let k = -30; k < 30; k++) {
      c.fillStyle = 'rgba(230,170,110,.75)';
      c.fillRect(k * 30, -h, 12, 2 * h);
    }
    for (let i = 0; i < 160; i++) {
      const x = Math.round((rnd(i) - 0.5) * 60) * 30,
        y = Math.round((rnd(i + 99) - 0.5) * 40) * 22;
      c.fillStyle = '#f2d36b';
      c.fillRect(x, y - 2, 12, 12);
    }
    c.restore();
  }
  function fins(c, w, h, s) {
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(s, s);
    c.fillStyle = '#b9c6d3';
    c.fillRect(-w, -h, 2 * w, 2 * h);
    for (let k = -12; k < 12; k++) {
      c.fillStyle = '#e3b7b7';
      c.fillRect(-w, k * 26, 2 * w, 8);
    }
    for (let k = -16; k < 16; k++) {
      c.fillStyle = 'rgba(138,148,166,.92)';
      c.fillRect(k * 42, -h, 16, 2 * h);
    }
    c.restore();
  }
  function atoms(c, w, h, s) {
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(s, s);
    c.fillStyle = pal.panel;
    c.fillRect(-w, -h, 2 * w, 2 * h);
    const a = 34;
    for (let i = -14; i < 14; i++)
      for (let j = -10; j < 10; j++) {
        const x = i * a + (j % 2 ? a / 2 : 0),
          y = j * a * 0.6;
        [
          [a, 0],
          [a / 2, a * 0.6],
          [-a / 2, a * 0.6]
        ].forEach(([dx, dy]) => L.line(c, x, y, x + dx, y + dy, 'rgba(90,130,180,.45)', 2.5));
      }
    for (let i = -14; i < 14; i++)
      for (let j = -10; j < 10; j++) {
        const x = i * a + (j % 2 ? a / 2 : 0),
          y = j * a * 0.6;
        L.dot(c, x, y, 7, '#5b8fd1', 'rgba(255,255,255,.6)', 1.5);
      }
    c.restore();
  }
  function drawZoom() {
    const w = cz.clientWidth;
    if (!w) return;
    const h = Math.min(420, Math.max(300, w * 0.55)),
      { c } = L.fit(cz, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    let i = 0;
    while (i < ST.length - 2 && Z.v < ST[i + 1].lv) i++;
    const a = ST[i],
      b = ST[i + 1],
      t0 = L.clamp((a.lv - Z.v) / (a.lv - b.lv), 0, 1),
      t = t0 * t0 * (3 - 2 * t0);
    const sA = 10 ** (a.lv - Z.v),
      sB = 10 ** (b.lv - Z.v);
    c.save();
    c.globalAlpha = 1 - t * t;
    a.d(c, w, h, sA);
    c.restore();
    c.save();
    c.globalAlpha = t;
    b.d(c, w, h, Math.min(sB * 6, 1));
    c.restore();
    const cur = t < 0.5 ? a : b,
      m = 10 ** Z.v;
    const fmt = x => {
      const u = x >= 1e-2 ? [100, 'cm'] : x >= 1e-3 ? [1e3, 'mm'] : x >= 1e-6 ? [1e6, 'µm'] : [1e9, 'nm'];
      const v = x * u[0];
      return (v >= 100 ? Math.round(v) : +v.toPrecision(2)) + ' ' + u[1];
    };
    c.fillStyle = 'rgba(11,23,38,.72)';
    c.fillRect(0, h - 54, w, 54);
    L.text(c, cur.t, 14, h - 34, '#fff', 15, 'left', 700, false);
    L.text(c, 'ancho de la vista ≈ ' + fmt(m), w - 14, h - 34, '#cfe0f2', 13, 'right', 600, false);
    L.$('#zcap').textContent = cur.n;
  }

  /* ---------------- límite cuántico ---------------- */
  const Q = { tox: 1.2, Lg: 8, phi: 0.4 };
  function axes(c, x0, x1, y0, y1, xl, yl, xt, yt) {
    L.line(c, x0, y0, x1, y0, pal.line, 1.2);
    L.line(c, x0, y0, x0, y1, pal.line, 1.2);
    xt.forEach(([v, s]) => {
      L.line(c, v, y0, v, y0 + 4, pal.mut, 1);
      L.text(c, s, v, y0 + 16, pal.mut, 12, 'center');
    });
    yt.forEach(([v, s]) => {
      L.line(c, x0 - 4, v, x1, v, rgba(pal.mut, 0.15), 1);
      L.text(c, s, x0 - 8, v, pal.mut, 12, 'right');
    });
    L.text(c, xl, (x0 + x1) / 2, y0 + 34, pal.ink, 13, 'center', 600);
    c.save();
    c.translate(16, (y0 + y1) / 2);
    c.rotate(-Math.PI / 2);
    L.text(c, yl, 0, 0, pal.ink, 13, 'center', 600);
    c.restore();
  }
  function drawOx() {
    const w = cox.clientWidth;
    if (!w) return;
    const h = 300,
      { c } = L.fit(cox, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 64,
      x1 = w - 16,
      y0 = h - 48,
      y1 = 14,
      tmin = 0.5,
      tmax = 3,
      emin = -24,
      emax = 0;
    const X = t => x0 + ((t - tmin) / (tmax - tmin)) * (x1 - x0),
      Y = e => y0 - ((e - emin) / (emax - emin)) * (y0 - y1);
    axes(
      c,
      x0,
      x1,
      y0,
      y1,
      'grosor del óxido de compuerta (nm)',
      'probabilidad de túnel',
      [0.5, 1, 1.5, 2, 2.5, 3].map(t => [X(t), String(t)]),
      [-24, -18, -12, -6, 0].map(e => [Y(e), '10' + L.supn(e)])
    );
    c.fillStyle = rgba(pal.cb, 0.08);
    c.fillRect(X(1.0), y1, X(1.6) - X(1.0), y0 - y1);
    L.text(c, 'SiO₂ en los últimos nodos planos', (X(1.0) + X(1.6)) / 2, y1 + 12, pal.cb, 11, 'center', 600);
    c.beginPath();
    for (let t = tmin; t <= tmax + 1e-9; t += 0.02) {
      const y = Y(Math.max(emin, Math.log10(L.phys.oxideLeak(t))));
      t === tmin ? c.moveTo(X(t), y) : c.lineTo(X(t), y);
    }
    c.strokeStyle = pal.vb;
    c.lineWidth = 2.5;
    c.stroke();
    const T = L.phys.oxideLeak(Q.tox);
    L.dot(c, X(Q.tox), Y(Math.max(emin, Math.log10(T))), 7, pal.vb, pal.panel, 2);
    const r = T / L.phys.oxideLeak(Q.tox + 0.2);
    L.$('#qox').innerHTML =
      `<div><span>Grosor</span><b>${Q.tox.toFixed(1)} nm ≈ ${Math.round(Q.tox / 0.24)} capas atómicas</b></div><div><span>Probabilidad de túnel</span><b>${L.sci(T)}</b></div><div><span>Si se adelgaza 0.2 nm</span><b>la fuga crece ${r.toFixed(0)} veces</b></div>`;
  }
  function drawSd() {
    const w = csd.clientWidth;
    if (!w) return;
    const h = 300,
      { c } = L.fit(csd, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const x0 = 64,
      x1 = w - 16,
      y0 = h - 48,
      y1 = 14,
      lmin = 1,
      lmax = 20,
      emin = -24,
      emax = 0;
    const X = l => x0 + ((l - lmin) / (lmax - lmin)) * (x1 - x0),
      Y = e => y0 - ((e - emin) / (emax - emin)) * (y0 - y1);
    axes(
      c,
      x0,
      x1,
      y0,
      y1,
      'longitud del canal (nm)',
      'fracción de electrones que cruzan',
      [1, 5, 10, 15, 20].map(l => [X(l), String(l)]),
      [-24, -18, -12, -6, 0].map(e => [Y(e), '10' + L.supn(e)])
    );
    const th = L.phys.thermionic(Q.phi),
      yt = Y(Math.max(emin, Math.log10(th)));
    L.line(c, x0, yt, x1, yt, pal.cb, 2.5, [7, 5]);
    L.text(c, 'por encima de la barrera (térmica)', x1 - 4, yt - 9, pal.cb, 12, 'right', 600);
    c.beginPath();
    for (let l = lmin; l <= lmax + 1e-9; l += 0.1) {
      const y = Y(Math.max(emin, Math.log10(L.phys.sdTunnel(l, Q.phi))));
      l === lmin ? c.moveTo(X(l), y) : c.lineTo(X(l), y);
    }
    c.strokeStyle = pal.vb;
    c.lineWidth = 2.5;
    c.stroke();
    L.text(c, 'a través de la barrera (túnel)', X(3.2), y1 + 14, pal.vb, 12, 'left', 600);
    let lc = null;
    for (let l = lmin; l <= lmax; l += 0.01)
      if (L.phys.sdTunnel(l, Q.phi) < th) {
        lc = l;
        break;
      }
    if (lc) {
      L.line(c, X(lc), y1, X(lc), y0, rgba(pal.ink, 0.5), 1, [3, 4]);
    }
    const Tt = L.phys.sdTunnel(Q.Lg, Q.phi);
    L.dot(c, X(Q.Lg), Y(Math.max(emin, Math.log10(Tt))), 7, pal.vb, pal.panel, 2);
    L.$('#qsd').innerHTML =
      `<div><span>Túnel / térmica</span><b>${L.sci(Tt / th)}</b></div><div><span>El túnel domina por debajo de</span><b>${lc ? lc.toFixed(1) + ' nm' : '—'}</b></div><div><span>Canal de ${Q.Lg} nm</span><b>≈ ${Math.round((Q.Lg / 0.543) * 2)} capas atómicas</b></div>`;
  }

  /* ---------------- enlace con m-industria ---------------- */
  L.indExtra = {
    init() {
      c3 = L.$('#t3d');
      cz = L.$('#zoom');
      cox = L.$('#qoxc');
      csd = L.$('#qsdc');
      L.chips(
        '#t3m',
        [
          ['planar', 'Planar'],
          ['finfet', 'FinFET'],
          ['gaa', 'GAA']
        ],
        V.m,
        v => {
          V.m = v;
          info();
        }
      );
      const info = () => {
        const M = MODELS[V.m];
        L.$('#t3t').textContent = M.t;
        L.$('#t3y').textContent = M.y;
        L.$('#t3d-txt').textContent = M.d;
      };
      info();
      L.range(
        '#t3ex',
        v => (v < 0.02 ? 'armado' : 'separado ' + Math.round(v * 100) + ' %'),
        v => (V.ex = v)
      );
      c3.addEventListener('pointerdown', e => {
        V.drag = [e.clientX, e.clientY];
        V.idle = 0;
        c3.setPointerCapture(e.pointerId);
      });
      c3.addEventListener('pointermove', e => {
        if (!V.drag) return;
        V.yaw += (e.clientX - V.drag[0]) * 0.01;
        V.pitch = L.clamp(V.pitch + (e.clientY - V.drag[1]) * 0.01, 0.05, 1.3);
        V.drag = [e.clientX, e.clientY];
        V.idle = 0;
      });
      c3.addEventListener('pointerup', () => (V.drag = null));
      c3.style.touchAction = 'none';
      L.range(
        '#qtox',
        v => v.toFixed(1) + ' nm',
        v => (Q.tox = v)
      );
      L.range(
        '#qlg',
        v => v + ' nm',
        v => (Q.Lg = v)
      );
      L.range(
        '#qphi',
        v => v.toFixed(2) + ' eV',
        v => (Q.phi = v)
      );
    },
    frame(dt) {
      if (c3 && c3.clientWidth) draw3d(dt);
      if (cz && cz.clientWidth) drawZoom();
      if (cox && cox.clientWidth) {
        drawOx();
        drawSd();
      }
    }
  };
})();
