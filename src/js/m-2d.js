/* Materiales 2D: estructura atómica en 3D (grafeno, hBN, MoS₂ y una heteroestructura de van der Waals),
   bandas de energía en 3D sobre la zona de Brillouin (conos de Dirac) y el transistor 2D (longitud natural).
   Distancias en Å; energías en eV. */
(function () {
  const L = LAB,
    { pal } = L,
    G = () => L.g3,
    s3 = Math.sqrt(3);

  /* ---------------- estructura ---------------- */
  // capas: honeycomb con distancia proyectada acc entre subredes A y B; z de cada especie
  const MATS = {
    grafeno: {
      n: 'Grafeno',
      acc: 1.42,
      A: ['C', 0],
      B: [['C', 0]],
      a: 2.46,
      t: 0.335,
      gap: '0 (semimetal)',
      gapv: 0,
      mu: 'más de 10⁴, hasta ≈ 10⁵ encapsulado en hBN',
      uso: 'Contactos, interconexiones, sensores y electrodos transparentes. No sirve como canal de un transistor lógico: sin gap no se apaga.',
      ref: 'Novoselov et al., Science 306, 666 (2004).'
    },
    hbn: {
      n: 'Nitruro de boro hexagonal (hBN)',
      acc: 1.446,
      A: ['B', 0],
      B: [['N', 0]],
      a: 2.5,
      t: 0.333,
      gap: '≈ 6 eV (aislante)',
      gapv: 6,
      mu: 'no conduce: es dieléctrico',
      uso: 'El «óxido» del mundo 2D: sustrato atómicamente plano y sin cargas atrapadas, dieléctrico de compuerta y encapsulado que protege a las otras capas.',
      ref: 'Dean et al., Nat. Nanotechnol. 5, 722 (2010).'
    },
    mos2: {
      n: 'Disulfuro de molibdeno (MoS₂)',
      acc: 3.16 / s3,
      A: ['Mo', 0],
      B: [
        ['S', 1.565],
        ['S', -1.565]
      ],
      a: 3.16,
      t: 0.65,
      gap: '≈ 1.8 eV directo en una capa (1.2 eV indirecto en el sólido)',
      gapv: 1.8,
      mu: '≈ 10 a 200',
      uso: 'Canal de transistores ultradelgados, fotodetectores y emisores de luz. Es el candidato más estudiado para sustituir al silicio en el canal.',
      ref: 'Radisavljevic et al., Nat. Nanotechnol. 6, 147 (2011); Mak et al., PRL 105, 136805 (2010).'
    }
  };
  const EL = {
    C: ['#5d6675', 0.36, 'Carbono'],
    B: ['#f0a0a0', 0.36, 'Boro'],
    N: ['#3c5ae0', 0.34, 'Nitrógeno'],
    Mo: ['#38a3a5', 0.58, 'Molibdeno'],
    S: ['#f2c81d', 0.48, 'Azufre']
  };
  const S = { m: 'grafeno', R: 12, gap: 1, bonds: true, lbl: true };
  // celda: a1 = acc(3/2, √3/2), a2 = acc(3/2, −√3/2); A en el origen, B en (acc, 0)
  function layer(key, R, z0 = 0, rot = 0) {
    const M = MATS[key],
      a = M.acc,
      N = Math.ceil(R / a) + 2,
      at = [],
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    const put = (x, y, el, z, sl) => {
      const X = cr * x - sr * y,
        Y = sr * x + cr * y;
      if (X * X + Y * Y <= R * R) at.push({ el, sl, p: [X, Y, z0 + z] });
    };
    for (let i = -N; i <= N; i++)
      for (let j = -N; j <= N; j++) {
        const x = a * 1.5 * (i + j),
          y = ((a * s3) / 2) * (i - j);
        put(x, y, M.A[0], M.A[1], 0);
        M.B.forEach(([el, z]) => put(x + a, y, el, z, 1));
      }
    return at;
  }
  // enlaces: pares más cercanos que 1.15 × la distancia de enlace de la capa
  function bonds(at, key) {
    const M = MATS[key],
      b = Math.hypot(M.acc, key === 'mos2' ? 1.565 : 0) * 1.12,
      out = [];
    for (let i = 0; i < at.length; i++)
      for (let j = i + 1; j < at.length; j++) {
        const p = at[i].p,
          q = at[j].p,
          d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        if (d < b && at[i].sl !== at[j].sl) out.push([i, j]);
      }
    return out;
  }
  // densidad superficial de átomos (cm⁻²): átomos por celda / área de la celda (√3/2)a²
  const areal = key => {
    const M = MATS[key];
    return (1 + M.B.length) / ((s3 / 2) * M.a * M.a * 1e-16);
  };
  L.phys.areal2d = areal;
  L.phys.lat2d = { layer, bonds };

  let cvS,
    VS,
    built = null;
  function build() {
    const g = G(),
      P = [];
    const add = (key, z0, R, tag) => {
      const at = layer(key, R, z0, 0),
        bd = S.bonds ? bonds(at, key) : [];
      at.forEach(a => P.push(g.sph(a.p, EL[a.el][1], EL[a.el][0])));
      bd.forEach(([i, j]) => {
        const p = at[i].p,
          q = at[j].p,
          m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
        P.push(g.seg(p, m, EL[at[i].el][0], 2.2), g.seg(m, q, EL[at[j].el][0], 2.2));
      });
      if (tag && S.lbl)
        P.push(g.lab([R * 0.95, -R * 0.55, z0 + 1.2], tag, pal.ink, { px: 13, align: 'left' }));
      return at.length;
    };
    let n = 0;
    if (S.m === 'hetero') {
      // grafeno arriba, hBN en medio, MoS₂ abajo; separaciones reales ≈ 3.3 Å (grafeno/hBN) y ≈ 3.1 + 1.6 Å (hBN/MoS₂), multiplicadas por la expansión
      const R = Math.min(S.R, 14),
        d1 = 3.33 * S.gap,
        d2 = (3.1 + 1.565) * S.gap;
      n += add('grafeno', d1, R, 'grafeno');
      n += add('hbn', 0, R, 'hBN');
      n += add('mos2', -d2, R, 'MoS₂');
      built = { P, n, z: (d1 - d2) / 2 };
    } else {
      n = add(S.m, 0, S.R, '');
      built = { P, n, z: 0 };
    }
    // escala: barra de 1 nm sobre el borde
    if (S.lbl) {
      const R = S.m === 'hetero' ? Math.min(S.R, 14) : S.R,
        y = -R - 2,
        z = S.m === 'hetero' ? -(3.1 + 1.565) * S.gap - 2.4 : -2.2;
      P.push(
        G().seg([-5, y, z], [5, y, z], pal.ink, 3),
        G().lab([0, y, z - 1.4], '1 nm', pal.ink, { px: 12 })
      );
    }
    // encuadre: la muestra completa y su barra de escala caben en el canvas para cualquier tamaño
    VS.tx = [0, -1, built.z];
    VS.scale =
      S.m === 'hetero' ? (1.5 * 11) / (Math.min(S.R, 14) + 3 * S.gap) : 1.5 * Math.min(1, 13 / (S.R + 2));
    VS.dirty = true;
    info();
  }
  function info() {
    const r = L.$('#t2dr');
    if (!r) return;
    if (S.m === 'hetero') {
      r.innerHTML = `<div><span>Átomos dibujados</span><b>${built.n}</b></div><div><span>Grosor de las tres capas</span><b>≈ 2 nm</b></div><div><span>Enlaces entre capas</span><b>ninguno (van der Waals)</b></div><div><span>Desajuste de red grafeno/hBN</span><b>${((MATS.hbn.a / MATS.grafeno.a - 1) * 100).toFixed(1)} %</b></div>`;
      L.$('#t2dtxt').innerHTML =
        '<b>Heteroestructura de van der Waals.</b> Las capas se apilan sin enlaces químicos entre ellas, así que no necesitan tener la misma constante de red: se combinan como piezas de Lego atómicas. Aquí, de abajo hacia arriba: MoS₂ como canal semiconductor, hBN como aislante y grafeno como electrodo. El desajuste de 1.6 % entre grafeno y hBN produce un patrón de moiré. <span class="cite">Geim y Grigorieva, Nature 499, 419 (2013).</span>';
      return;
    }
    const M = MATS[S.m];
    r.innerHTML = `<div><span>Átomos dibujados</span><b>${built.n}</b></div><div><span>Átomos por cm²</span><b>${L.sci(areal(S.m), 3)}</b></div><div><span>Constante de red</span><b>${M.a.toFixed(2)} Å</b></div><div><span>Grosor de una capa</span><b>${M.t} nm</b></div><div><span>Gap</span><b>${M.gap}</b></div><div><span>Movilidad (cm²/V·s)</span><b>${M.mu}</b></div>`;
    L.$('#t2dtxt').innerHTML = `<b>${M.n}.</b> ${M.uso} <span class="cite">${M.ref}</span>`;
  }

  /* ---------------- bandas en 3D ---------------- */
  // amarre fuerte de primeros vecinos en la red de panal con potencial ±Δ en las subredes:
  // E± = ±√(Δ² + t²|f(k)|²), f(k) = 1 + e^{ik·a1} + e^{ik·a2}. MoS₂: modelo de dos bandas tipo Dirac masivo (Xiao et al., PRL 108, 196802, 2012)
  // escrito en la misma red: ħv = (3/2)t·a_cc = 3.51 eV·Å y 2Δ = 1.66 eV. hBN: Δ ajustada al gap de ≈ 6 eV (ilustrativo).
  const T2 = CONST.TB2D,
    BM = {
      grafeno: { n: 'Grafeno', ...T2.grafeno },
      hbn: { n: 'hBN', ...T2.hbn },
      // MoS₂ en la misma red: a_cc = a/√3, ħv = (3/2)t·a_cc  ⇒  t = ħv/(3/2 · a/√3); Δ = gap/2
      mos2: { n: 'MoS₂', t: T2.mos2.hv / ((1.5 * T2.mos2.a) / s3), D: T2.mos2.gap / 2, acc: T2.mos2.a / s3 }
    };
  const HBAR = 6.582119569e-16; // eV·s
  function Ek(key, kx, ky) {
    const M = BM[key],
      a = M.acc,
      p1 = kx * 1.5 * a + ((ky * s3) / 2) * a,
      p2 = kx * 1.5 * a - ((ky * s3) / 2) * a;
    const re = 1 + Math.cos(p1) + Math.cos(p2),
      im = Math.sin(p1) + Math.sin(p2);
    return Math.sqrt(M.D * M.D + M.t * M.t * (re * re + im * im));
  }
  const Kpt = key => {
    const a = BM[key].acc;
    return [(2 * Math.PI) / (3 * a), (2 * Math.PI) / (3 * s3 * a)];
  };
  // velocidad de Fermi numérica: pendiente de E en K (solo con Δ = 0) o velocidad de grupo asintótica ħv = (3/2)t·a_cc
  const vF = key => {
    const M = BM[key],
      K = Kpt(key),
      d = 1e-4;
    return (((Ek(key, K[0] + d, K[1]) - Ek(key, K[0], K[1])) / d) * 1e-10) / HBAR;
  };
  L.phys.tb2d = { Ek, Kpt, vF, BM };

  const B = { m: 'grafeno', N: 48, val: true, zoom: 'bz' };
  let cvB,
    VB,
    bandP = null;
  function buildBands() {
    const g = G(),
      P = [],
      key = B.m,
      M = BM[key],
      K = Kpt(key),
      Kr = Math.hypot(K[0], K[1]);
    // zona de Brillouin: hexágono con vértices en los puntos K (radio |K|)
    const hexv = Array.from({ length: 6 }, (_, i) => {
      const t = Math.atan2(K[1], K[0]) + (i * Math.PI) / 3;
      return [Kr * Math.cos(t), Kr * Math.sin(t)];
    });
    const near = B.zoom === 'k',
      c0 = near ? K : [0, 0],
      rad = near ? 0.28 * Kr : Kr * 1.02,
      Emax = near ? Math.max(Ek(key, K[0] + rad, K[1]), 0.5) : Math.sqrt(M.D * M.D + 9 * M.t * M.t);
    const SK = 10 / rad,
      SE = 7 / Emax,
      X = kx => (kx - c0[0]) * SK,
      Y = ky => (ky - c0[1]) * SK,
      Z = E => E * SE;
    const CB = [90, 162, 230],
      VBc = [228, 96, 108];
    let quads = 0;
    const cell = cs => {
      // cs: vértices (kx, ky) de un triángulo o cuadrilátero de la malla
      const e = cs.map(([x, y]) => Ek(key, x, y)),
        em = e.reduce((a, b) => a + b) / e.length,
        f = Math.min(1, em / Emax);
      const colC = `rgb(${Math.round(CB[0] * (0.55 + 0.45 * f))},${Math.round(CB[1] * (0.55 + 0.45 * f))},${Math.round(CB[2] * (0.7 + 0.3 * f))})`;
      P.push(
        g.face(
          cs.map(([x, y], q) => [X(x), Y(y), Z(e[q])]),
          colC
        )
      );
      quads++;
      if (B.val) {
        const colV = `rgb(${Math.round(VBc[0] * (0.7 + 0.3 * f))},${Math.round(VBc[1] * (0.55 + 0.45 * f))},${Math.round(VBc[2] * (0.55 + 0.45 * f))})`;
        P.push(
          g.face(
            cs.map(([x, y], q) => [X(x), Y(y), -Z(e[q])]),
            colV
          )
        );
        quads++;
      }
    };
    if (near) {
      // malla polar alrededor de K: anillos y sectores, sin bordes dentados
      const m = Math.max(6, Math.round(B.N / 4)),
        na = 4 * m,
        P2 = (i, j) => {
          const r = (rad * i) / m,
            t = (2 * Math.PI * j) / na;
          return [c0[0] + r * Math.cos(t), c0[1] + r * Math.sin(t)];
        };
      for (let i = 0; i < m; i++)
        for (let j = 0; j < na; j++)
          cell(i ? [P2(i, j), P2(i + 1, j), P2(i + 1, j + 1), P2(i, j + 1)] : [c0, P2(1, j), P2(1, j + 1)]);
    } else {
      // la zona de Brillouin como seis triángulos (Γ, Kᵢ, Kᵢ₊₁), cada uno subdividido en m² triángulos
      const m = Math.max(6, Math.round(B.N / 3));
      for (let s6 = 0; s6 < 6; s6++) {
        const A = hexv[s6],
          C = hexv[(s6 + 1) % 6],
          Q = (i, j) => [(A[0] * i + C[0] * j) / m, (A[1] * i + C[1] * j) / m];
        for (let i = 0; i < m; i++)
          for (let j = 0; i + j < m; j++) {
            cell([Q(i, j), Q(i + 1, j), Q(i, j + 1)]);
            if (i + j + 1 < m) cell([Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1)]);
          }
      }
    }
    const zf = -Z(Emax) - 1.2;
    if (!near) {
      hexv.forEach((v, i) => {
        const w = hexv[(i + 1) % 6];
        P.push(g.seg([X(v[0]), Y(v[1]), zf], [X(w[0]), Y(w[1]), zf], pal.ink, 1.6));
      });
      hexv.forEach((v, i) =>
        P.push(
          g.lab([X(v[0]) * 1.09, Y(v[1]) * 1.09, zf], i % 2 ? "K'" : 'K', pal.ink, { px: 13, top: false })
        )
      );
      P.push(g.lab([0, 0, zf], 'Γ', pal.ink, { px: 14, top: false }));
      const Mp = [(hexv[0][0] + hexv[1][0]) / 2, (hexv[0][1] + hexv[1][1]) / 2];
      P.push(g.lab([X(Mp[0]) * 1.1, Y(Mp[1]) * 1.1, zf], 'M', pal.mut, { px: 12, top: false }));
    } else P.push(g.lab([0, 0, zf], 'K', pal.ink, { px: 14, top: false }));
    // gap en K: segmento vertical
    const eK = Ek(key, K[0], K[1]),
      kx = X(K[0]),
      ky = Y(K[1]);
    P.push(g.seg([kx, ky, zf], [kx, ky, -Z(eK)], pal.mut, 1.2, { dash: [4, 4] }));
    if (eK > 0.05)
      P.push(
        g.seg([kx, ky, -Z(eK)], [kx, ky, Z(eK)], '#f2c81d', 3),
        g.lab([kx, ky, Z(eK) + 1.1], 'gap ' + (2 * eK).toFixed(2) + ' eV', pal.ink, { px: 12 })
      );
    bandP = { P, quads, eK };
    VB.dirty = true;
    const v = vF(key),
      r = L.$('#b2dr');
    if (r)
      r.innerHTML = `<div><span>Gap en K</span><b>${(2 * eK).toFixed(2)} eV</b></div><div><span>Ancho de banda (Γ)</span><b>${(2 * Math.sqrt(M.D * M.D + 9 * M.t * M.t)).toFixed(1)} eV</b></div><div><span>${M.D ? 'Velocidad de Dirac v' : 'Velocidad de Fermi'}</span><b>${L.sci(M.D ? (1.5 * M.t * M.acc * 1e-10) / HBAR : v, 3)} m/s</b></div><div><span>Polígonos</span><b>${quads}</b></div>`;
  }

  /* ---------------- ciclo ---------------- */
  L.reg('mat2d', {
    init() {
      cvS = L.$('#t2dc');
      cvB = L.$('#b2dc');
      VS = G().view(cvS, { yaw: -0.5, pitch: 0.6, dist: 90, scale: 1.5 });
      VB = G().view(cvB, { yaw: -0.9, pitch: 0.5, dist: 80, scale: 1.3 });
      G().controls(L.$('#t2dg'), VS, () => {
        VS.yaw = -0.5;
        VS.pitch = 0.6;
        VS.zoom = 1;
      });
      G().controls(L.$('#b2dg'), VB, () => {
        VB.yaw = -0.9;
        VB.pitch = 0.5;
        VB.zoom = 1;
      });
      L.chips(
        '#t2dm',
        [
          ['grafeno', 'Grafeno'],
          ['hbn', 'hBN'],
          ['mos2', 'MoS₂'],
          ['hetero', 'Heteroestructura']
        ],
        S.m,
        v => {
          S.m = v;
          L.$('#t2dgapw').hidden = v !== 'hetero';
          build();
        }
      );
      L.range(
        '#t2dR',
        v => ((2 * v) / 10).toFixed(1) + ' nm',
        v => {
          S.R = v;
          build();
        }
      );
      L.range(
        '#t2dgap',
        v => '× ' + v.toFixed(1),
        v => {
          S.gap = v;
          build();
        }
      );
      L.$('#t2db').addEventListener('change', e => {
        S.bonds = e.target.checked;
        build();
      });
      L.$('#t2dl').addEventListener('change', e => {
        S.lbl = e.target.checked;
        build();
      });
      L.chips(
        '#b2dm',
        [
          ['grafeno', 'Grafeno'],
          ['hbn', 'hBN'],
          ['mos2', 'MoS₂']
        ],
        B.m,
        v => {
          B.m = v;
          buildBands();
        }
      );
      L.chips(
        '#b2dz',
        [
          ['bz', 'Toda la zona'],
          ['k', 'Cerca del punto K']
        ],
        B.zoom,
        v => {
          B.zoom = v;
          buildBands();
        }
      );
      L.range(
        '#b2dN',
        v => v + ' × ' + v,
        v => {
          B.N = v;
          buildBands();
        }
      );
      L.$('#b2dv').addEventListener('change', e => {
        B.val = e.target.checked;
        buildBands();
      });
      L.$('#t2dgapw').hidden = true;
      build();
      buildBands();
      if (L.matExtra && L.matExtra.init2d) L.matExtra.init2d();
      window.addEventListener('resize', () => {
        VS.dirty = VB.dirty = true;
      });
    },
    frame(dt = 0.016) {
      const g = G();
      if (cvS && cvS.clientWidth && built && (g.tick(VS, dt) || cvS._w !== cvS.clientWidth)) {
        const w = cvS.clientWidth,
          h = Math.min(460, Math.max(320, w * 0.62)),
          { c } = L.fit(cvS, h);
        cvS._w = w;
        c.fillStyle = pal.panel;
        c.fillRect(0, 0, w, h);
        g.draw(c, w, h, VS, built.P);
        L.text(c, 'Arrastra para girar', w - 12, 14, pal.mut, 12, 'right');
      }
      if (cvB && cvB.clientWidth && bandP && (g.tick(VB, dt) || cvB._w !== cvB.clientWidth)) {
        const w = cvB.clientWidth,
          h = Math.min(460, Math.max(320, w * 0.62)),
          { c } = L.fit(cvB, h);
        cvB._w = w;
        c.fillStyle = pal.panel;
        c.fillRect(0, 0, w, h);
        g.draw(c, w, h, VB, bandP.P);
        L.text(c, 'E(k) en eV contra el vector de onda (kx, ky)', 12, h - 14, pal.mut, 12, 'left');
        // leyenda fija en la esquina: no se enciman con las superficies al girar
        c.fillStyle = 'rgb(90,162,230)';
        c.fillRect(14, 14, 12, 12);
        L.text(c, 'banda de conducción', 32, 20, pal.ink, 12, 'left', 600);
        if (B.val) {
          c.fillStyle = 'rgb(228,96,108)';
          c.fillRect(14, 34, 12, 12);
          L.text(c, 'banda de valencia', 32, 40, pal.ink, 12, 'left', 600);
        }
      }
      if (L.matExtra && L.matExtra.draw2d) L.matExtra.draw2d();
    }
  });
})();
