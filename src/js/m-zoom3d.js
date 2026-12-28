/* De la oblea al átomo en 3D: seis escenas (oblea, chip, interconexiones, transistores, nanohojas, átomos).
   Cada escena se acerca a un punto de anclaje y se funde con la siguiente. El ancho real de la vista se interpola
   en escala logarítmica entre niveles. Ilustraciones esquemáticas con dimensiones representativas. */
(function () {
  const L = LAB,
    { pal } = L,
    G = () => L.g3;
  const LV = [
    {
      t: 'La oblea',
      fov: 0.3,
      k: 1.25,
      an: [2.2, -1.6, 0.35],
      d: 'Un disco de silicio monocristalino de 300 mm de diámetro y 0.775 mm de grueso. Cada cuadrito es un chip; todos se fabrican a la vez y al final se cortan.'
    },
    {
      t: 'Un chip',
      fov: 0.015,
      k: 1.2,
      an: [-4.2, 3.6, 1.2],
      d: 'Unos 100 a 600 mm² con decenas de miles de millones de transistores: núcleos de cómputo, memoria caché, gráficos y, en la orilla, las conexiones al exterior.'
    },
    {
      t: 'Las interconexiones',
      fov: 10e-6,
      k: 1.3,
      an: [0, 0, -3.6],
      d: 'Arriba de los transistores hay más de diez niveles de pistas de cobre, cruzadas en direcciones alternas y unidas por vías verticales. Las de abajo miden unas decenas de nanómetros; las de arriba, micrómetros.'
    },
    {
      t: 'Los transistores',
      fov: 150e-9,
      k: 1.25,
      an: [0, -1.6, 0.6],
      d: 'Transistores de compuerta envolvente (GAA): el canal son nanohojas de silicio y la compuerta, en azul, las rodea. En un nodo «3 nm» la separación entre compuertas es de unos 45 a 50 nm: el nombre del nodo ya no mide nada físico.'
    },
    {
      t: 'Las nanohojas',
      fov: 25e-9,
      k: 1.35,
      an: [0, 0, 0],
      d: 'Tres láminas de silicio de unos 5 nm de grueso, apiladas, rodeadas por un aislante de alta permitividad (amarillo) y por el metal de la compuerta. Rodearlas por los cuatro lados es lo que le da control sobre el canal.'
    },
    {
      t: 'Los átomos',
      fov: 1.6e-9,
      k: 0,
      an: [0, 0, 0],
      d: 'La red de diamante del silicio: cada átomo con 4 vecinos a 0.235 nm. Una nanohoja de 5 nm tiene unas 35 capas de átomos; una impureza o un átomo fuera de lugar ya cuenta.'
    }
  ];
  const CMP = [
    [0.3, 'una oblea'],
    [0.02, 'una moneda'],
    [8e-5, 'el grosor de un cabello'],
    [7e-6, 'un glóbulo rojo'],
    [1e-6, 'una bacteria'],
    [1e-7, 'un virus'],
    [2e-9, 'el ancho del ADN'],
    [2.4e-10, 'la distancia entre dos átomos de silicio']
  ];
  const fmtL = m =>
    m >= 1e-3
      ? (m * 1e3).toPrecision(3).replace(/\.?0+$/, '') + ' mm'
      : m >= 1e-6
        ? (m * 1e6).toPrecision(3).replace(/\.?0+$/, '') + ' µm'
        : (m * 1e9).toPrecision(3).replace(/\.?0+$/, '') + ' nm';

  /* ---------- escenas ---------- */
  function sWafer() {
    const g = G(),
      out = [],
      R = 10;
    out.push(...g.cyl([0, 0, -0.35], [0, 0, 0.25], R, '#9fb4cc', { n: 64, capCol: '#b8c7d8' }));
    const d = 1.25; // chips en rejilla dentro del disco (dejando la orilla)
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const x = i * d,
          y = j * d;
        if (Math.hypot(Math.abs(x) + d / 2, Math.abs(y) + d / 2) > R - 0.5) continue;
        // reflejo irisado de los chips: varía suave con la posición
        const u = 0.5 + 0.5 * Math.sin(i * 0.55 + j * 0.35),
          v = 0.5 + 0.5 * Math.cos(i * 0.3 - j * 0.5),
          cc = `rgb(${Math.round(110 + 90 * u)},${Math.round(130 + 60 * v)},${Math.round(200 + 40 * (1 - u))})`;
        out.push(
          g.face(
            [
              [x - d / 2 + 0.06, y - d / 2 + 0.06, 0.27],
              [x + d / 2 - 0.06, y - d / 2 + 0.06, 0.27],
              [x + d / 2 - 0.06, y + d / 2 - 0.06, 0.27],
              [x - d / 2 + 0.06, y + d / 2 - 0.06, 0.27]
            ],
            cc
          )
        );
      }
    out.push(
      g.lab([0, -R - 1.6, -0.3], '300 mm', pal.ink, { px: 13 }),
      g.seg([-R, -R - 0.7, -0.3], [R, -R - 0.7, -0.3], pal.ink, 1.5),
      g.seg([-R, -R - 0.3, -0.3], [-R, -R - 1.1, -0.3], pal.ink, 1.5),
      g.seg([R, -R - 0.3, -0.3], [R, -R - 1.1, -0.3], pal.ink, 1.5)
    );
    return out;
  }
  function sChip() {
    const g = G(),
      out = [],
      H = 10;
    out.push(...g.box(-H, H, -H, H, -0.8, 0, '#5d6675'));
    const blk = [
      [-H + 1.2, -1, 1.2, H - 1.2, 0.9, '#5aa2e6', 'núcleos'],
      [0.2, H - 1.2, 1.2, H - 1.2, 0.6, '#38a3a5', 'caché'],
      [-H + 1.2, H - 1.2, -H + 1.2, 0.4, 0.75, '#a970d6', 'gráficos'],
      [-1, -0.6, -0.6, H - 1.2, 0.5, '#c9a227', '']
    ];
    blk.forEach(([x0, x1, y0, y1, z, c, t]) => {
      out.push(...g.box(x0, x1, y0, y1, 0, z, c));
      if (t) out.push(g.lab([(x0 + x1) / 2, (y0 + y1) / 2, z + 0.9], t, '#fff', { px: 13, halo: false }));
    });
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++)
        out.push(
          ...g.box(-H + 1.6 + i * 2.2, -H + 3.4 + i * 2.2, 1.6 + j * 4.2, 5.4 + j * 4.2, 0.9, 1.25, '#7db8ee')
        );
    for (let k = -8; k <= 8; k += 1.6) {
      out.push(
        ...g.box(k - 0.3, k + 0.3, -H + 0.2, -H + 0.8, 0, 0.3, '#d9b44a'),
        ...g.box(k - 0.3, k + 0.3, H - 0.8, H - 0.2, 0, 0.3, '#d9b44a')
      );
    }
    out.push(g.lab([0, -H - 1.4, 0], 'conexiones al exterior', pal.mut, { px: 12 }));
    return out;
  }
  function sWires() {
    const g = G(),
      out = [],
      cols = ['#c88033', '#d4914a', '#c88033', '#d4914a', '#c88033'];
    out.push(
      ...g.box(-10, 10, -10, 10, -4.6, -3.6, '#6b7380'),
      g.lab([9.5, -10.6, -4.1], 'transistores', pal.mut, { px: 12, align: 'right' })
    );
    for (let lv = 0; lv < 5; lv++) {
      const z0 = -3 + lv * 1.5,
        th = 0.35 + lv * 0.12,
        pitch = 1.3 + lv * 0.5,
        wd = 0.45 + lv * 0.18;
      for (let k = -10 + pitch / 2; k < 10; k += pitch) {
        if (lv % 2 === 0) out.push(...g.box(-10, 10, k - wd / 2, k + wd / 2, z0, z0 + th, cols[lv]));
        else out.push(...g.box(k - wd / 2, k + wd / 2, -10, 10, z0, z0 + th, cols[lv]));
      }
      if (lv)
        for (let q = 0; q < 6; q++) {
          const x = -7 + q * 2.8,
            y = -6 + ((q * 5) % 7) * 2;
          out.push(...g.box(x - 0.18, x + 0.18, y - 0.18, y + 0.18, z0 - 1.15, z0, '#e0a060'));
        }
    }
    out.push(g.lab([-10.5, 0, 4.4], 'cobre', '#b06a20', { px: 12, align: 'right' }));
    return out;
  }
  function sTrans() {
    const g = G(),
      out = [];
    out.push(...g.box(-10, 10, -10, 10, -1.6, -0.6, '#8a93a3'));
    for (let f = -1; f <= 1; f++) {
      const y = f * 4.5 - 1.6;
      for (let s = 0; s < 3; s++)
        out.push(...g.box(-10, 10, y - 1.1, y + 1.1, -0.2 + s * 0.7, 0.2 + s * 0.7, '#c4cad4'));
    }
    for (let k = -2; k <= 2; k++) {
      const x = k * 4;
      out.push(...g.box(x - 0.8, x + 0.8, -10, 10, -0.6, 2.6, '#3c7fd6', { a: 0.85 }));
    }
    for (let k = -2; k < 2; k++) {
      const x = k * 4 + 2;
      out.push(...g.box(x - 0.55, x + 0.55, -9, 9, 1.5, 3.4, '#c88033'));
    }
    out.push(g.lab([0, -11.4, 2.6], 'compuertas (azul) y contactos (cobre)', pal.ink, { px: 12 }));
    return out;
  }
  function sSheets() {
    const g = G(),
      out = [];
    out.push(...g.box(-9, 9, -6, 6, -7.2, -5.6, '#8a93a3'));
    for (let s = 0; s < 3; s++) {
      const z = -3.8 + s * 3.4;
      out.push(...g.box(-9, 9, -3, 3, z - 0.75, z + 0.75, '#c4cad4'));
      out.push(...g.box(-4, 4, -3.45, 3.45, z - 1.2, z + 1.2, '#f2c81d', { a: 0.35 }));
    }
    out.push(...g.box(-4.4, 4.4, -4.2, 4.2, -5.6, 6.2, '#3c7fd6', { a: 0.22 }));
    out.push(
      g.lab([9.6, 0, 3.0], 'nanohoja de silicio', pal.ink, { px: 12, align: 'left' }),
      g.lab([4.8, -4.6, 6.6], 'compuerta metálica', '#2a64b0', { px: 12, align: 'left' }),
      g.lab([4.6, -3.8, -2.4], 'aislante high-k', '#a08000', { px: 12, align: 'left' })
    );
    return out;
  }
  function sAtoms() {
    const g = G(),
      out = [],
      lat = L.phys.lat3d ? L.phys.lat3d('dia', 1, 'Si', 'Si') : null;
    if (!lat) return out;
    const at = lat.at,
      c = 1,
      sc = 7.2;
    const Q = p => [(p[0] - c) * sc, (p[1] - c) * sc, (p[2] - c) * sc];
    at.forEach(o => out.push(g.sph(Q(o.p), 0.75, '#e3b778')));
    const cut = (Math.sqrt(3) / 4) * 1.1;
    for (let i = 0; i < at.length; i++)
      for (let j = i + 1; j < at.length; j++) {
        const p = at[i].p,
          q = at[j].p;
        if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < cut)
          out.push(g.seg(Q(p), Q(q), '#c9a060', 3));
      }
    out.push(g.lab([0, -8.5, -8.6], 'celda de 0.543 nm por lado', pal.ink, { px: 12 }));
    return out;
  }
  const SCN = [sWafer, sChip, sWires, sTrans, sSheets, sAtoms],
    cache = [];
  const scene = i => cache[i] || (cache[i] = SCN[i]());

  const S = { t: 0, play: false };
  let cv, V;
  const smooth = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  function info() {
    const i = Math.min(5, Math.floor(S.t + 1e-9)),
      f = S.t - i,
      A = LV[i],
      B = LV[Math.min(5, i + 1)];
    const fov = Math.exp(Math.log(A.fov) + (Math.log(B.fov) - Math.log(A.fov)) * (i < 5 ? f : 0));
    const cm = CMP.reduce((m, x) =>
      Math.abs(Math.log(x[0] / fov)) < Math.abs(Math.log(m[0] / fov)) ? x : m
    );
    const cur = f > 0.6 && i < 5 ? B : A;
    L.$('#z3r').innerHTML =
      `<div><span>Ancho de la vista</span><b>${fmtL(fov)}</b></div><div><span>Comparable con</span><b>${cm[1]}</b></div><div><span>Aumento desde la oblea</span><b>×${L.sci(0.3 / fov, 2)}</b></div><div><span>Nivel</span><b>${LV.indexOf(cur) + 1} de 6</b></div>`;
    L.$('#z3h').textContent = cur.t;
    L.$('#z3d').textContent = cur.d;
  }
  function draw() {
    const w = cv.clientWidth,
      h = Math.min(500, Math.max(340, w * 0.62)),
      { c } = L.fit(cv, h);
    c.fillStyle = pal.panel;
    c.fillRect(0, 0, w, h);
    const i = Math.min(5, Math.floor(S.t + 1e-9)),
      f = i < 5 ? S.t - i : 0,
      A = LV[i];
    // escena actual: acercamiento hacia su anclaje y desvanecimiento al final
    const z = Math.pow(10, A.k * smooth(f)),
      a1 = 1 - smooth((f - 0.62) / 0.38),
      an = A.an;
    const base = {
      yaw: V.yaw,
      pitch: V.pitch,
      dist: 220,
      scale: 1.5,
      zoom: V.zoom * z,
      tx: [an[0] * smooth(f), an[1] * smooth(f), an[2] * smooth(f)]
    };
    c.globalAlpha = Math.max(0, a1);
    G().draw(c, w, h, base, scene(i));
    c.globalAlpha = 1;
    if (i < 5 && f > 0.62) {
      const a2 = smooth((f - 0.62) / 0.38),
        nb = {
          yaw: V.yaw,
          pitch: V.pitch,
          dist: 220,
          scale: 1.5,
          zoom: V.zoom * (0.25 + 0.75 * a2),
          tx: [0, 0, 0]
        };
      c.globalAlpha = a2;
      G().draw(c, w, h, nb, scene(i + 1));
      c.globalAlpha = 1;
    }
    L.text(c, 'Arrastra para girar', w - 10, 14, pal.mut, 12, 'right');
  }
  L.sub('industria', {
    init() {
      cv = L.$('#z3c');
      if (!cv) return;
      V = G().view(cv, { yaw: -0.6, pitch: 0.62, dist: 220, scale: 1.5 });
      V.spin = false;
      G().controls(L.$('#z3g'), V, () => {
        V.yaw = -0.6;
        V.pitch = 0.62;
        V.zoom = 1;
      });
      L.range(
        '#z3sl',
        v => LV[Math.min(5, Math.round(v))].t,
        v => {
          S.t = v;
          info();
          V.dirty = true;
        }
      );
      const pb = L.$('#z3play');
      pb.addEventListener('click', () => {
        S.play = !S.play;
        if (S.play && S.t >= 4.999) S.t = 0;
        pb.textContent = S.play ? 'Pausa' : 'Viajar';
      });
      L.$$('#z3lv button').forEach((b, k) =>
        b.addEventListener('click', () => {
          S.t = k;
          S.play = false;
          pb.textContent = 'Viajar';
          const r = L.$('#z3sl');
          r.value = k;
          r.dispatchEvent(new Event('input'));
        })
      );
      info();
    },
    frame(dt = 0.016) {
      if (!cv || !cv.clientWidth) return;
      if (S.play) {
        S.t = Math.min(5, S.t + dt * 0.28);
        const r = L.$('#z3sl');
        r.value = S.t;
        L.$('#z3slo').textContent = LV[Math.min(5, Math.round(S.t))].t;
        info();
        V.dirty = true;
        if (S.t >= 5) {
          S.play = false;
          L.$('#z3play').textContent = 'Viajar';
        }
      }
      if (V.dirty || cv._w !== cv.clientWidth) {
        V.dirty = false;
        draw();
      }
    }
  });
})();
