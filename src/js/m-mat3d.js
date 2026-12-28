/* Materiales en 3D: estructura cristalina del elemento o compuesto elegido en la tabla periódica
   (diamante, blenda de zinc, wurtzita, metales fcc/bcc/hcp, un dopante en la red de silicio)
   y el átomo con sus capas de electrones. Constantes de red en Å (valores de tabla a temperatura ambiente). */
(function () {
  const L = LAB,
    { pal } = L,
    G = () => L.g3,
    s3 = Math.sqrt(3);
  const COL = {
    Si: '#e3b778',
    Ge: '#5f8f8f',
    C: '#5d6675',
    Sn: '#7a8a8a',
    Ga: '#c28f8f',
    As: '#a970d6',
    In: '#a67573',
    P: '#ff8a1f',
    Sb: '#9e63b5',
    N: '#3c5ae0',
    Al: '#b9a3a3',
    Zn: '#7d80b0',
    O: '#ff3b3b',
    S: '#f2c81d',
    Se: '#ffa100',
    Te: '#d47a00',
    Cd: '#e8c470',
    B: '#ffb0b0',
    Cu: '#c88033',
    W: '#2194d6',
    Au: '#f5c518',
    Ag: '#b8bcc6',
    Pt: '#c9cdd6',
    Ti: '#a9adb5',
    Co: '#e8879a',
    Ni: '#55c055',
    Hf: '#4db8f0',
    Mo: '#38a3a5',
    Ta: '#4da6ff',
    Fe: '#e06633',
    Zr: '#94e0e0'
  };
  const col = e => COL[e] || '#9aa3b2';
  // estructuras: tipo, a (Å), c (Å, solo hexagonales), especies
  const EL = {
    Si: ['dia', 5.431],
    Ge: ['dia', 5.658],
    C: ['dia', 3.567],
    Sn: ['dia', 6.489],
    Al: ['fcc', 4.05],
    Cu: ['fcc', 3.615],
    Au: ['fcc', 4.078],
    Ag: ['fcc', 4.086],
    Pt: ['fcc', 3.924],
    Ni: ['fcc', 3.524],
    W: ['bcc', 3.165],
    Mo: ['bcc', 3.147],
    Ta: ['bcc', 3.303],
    Fe: ['bcc', 2.867],
    Ti: ['hcp', 2.951, 4.686],
    Co: ['hcp', 2.507, 4.07],
    Hf: ['hcp', 3.195, 5.051],
    Zr: ['hcp', 3.232, 5.147]
  };
  const CP = {
    GaAs: ['zb', 5.653, 'Ga', 'As'],
    GaP: ['zb', 5.451, 'Ga', 'P'],
    GaSb: ['zb', 6.096, 'Ga', 'Sb'],
    InP: ['zb', 5.869, 'In', 'P'],
    InAs: ['zb', 6.058, 'In', 'As'],
    InSb: ['zb', 6.479, 'In', 'Sb'],
    AlAs: ['zb', 5.661, 'Al', 'As'],
    ZnS: ['zb', 5.41, 'Zn', 'S'],
    ZnSe: ['zb', 5.668, 'Zn', 'Se'],
    ZnTe: ['zb', 6.1, 'Zn', 'Te'],
    CdTe: ['zb', 6.48, 'Cd', 'Te'],
    SiC: ['zb', 4.36, 'Si', 'C'],
    SiGe: ['sige', 5.54, 'Si', 'Ge'],
    GaN: ['wz', 3.189, 'Ga', 'N', 5.185],
    AlN: ['wz', 3.112, 'Al', 'N', 4.982],
    InN: ['wz', 3.545, 'In', 'N', 5.703],
    ZnO: ['wz', 3.25, 'Zn', 'O', 5.207],
    CdS: ['wz', 4.136, 'Cd', 'S', 6.714],
    CdSe: ['wz', 4.3, 'Cd', 'Se', 7.01],
    hBN: ['hbn', 2.504, 'B', 'N', 6.66]
  };
  const DON = ['P', 'As', 'Sb'],
    ACC = ['B', 'Al', 'Ga', 'In'];
  const VAL = {
    B: 3,
    Al: 3,
    Ga: 3,
    In: 3,
    N: 5,
    P: 5,
    As: 5,
    Sb: 5,
    Zn: 2,
    Cd: 2,
    O: 6,
    S: 6,
    Se: 6,
    Te: 6,
    Si: 4,
    Ge: 4,
    C: 4,
    Sn: 4
  };
  const ZN = {
    H: 1,
    He: 2,
    Li: 3,
    Be: 4,
    B: 5,
    C: 6,
    N: 7,
    O: 8,
    F: 9,
    Ne: 10,
    Na: 11,
    Mg: 12,
    Al: 13,
    Si: 14,
    P: 15,
    S: 16,
    Cl: 17,
    Ar: 18,
    K: 19,
    Ca: 20,
    Sc: 21,
    Ti: 22,
    V: 23,
    Cr: 24,
    Mn: 25,
    Fe: 26,
    Co: 27,
    Ni: 28,
    Cu: 29,
    Zn: 30,
    Ga: 31,
    Ge: 32,
    As: 33,
    Se: 34,
    Br: 35,
    Kr: 36,
    Rb: 37,
    Sr: 38,
    Y: 39,
    Zr: 40,
    Nb: 41,
    Mo: 42,
    Tc: 43,
    Ru: 44,
    Rh: 45,
    Pd: 46,
    Ag: 47,
    Cd: 48,
    In: 49,
    Sn: 50,
    Sb: 51,
    Te: 52,
    I: 53,
    Xe: 54,
    Cs: 55,
    Ba: 56,
    Hf: 72,
    Ta: 73,
    W: 74,
    Re: 75,
    Os: 76,
    Ir: 77,
    Pt: 78,
    Au: 79,
    Hg: 80,
    Tl: 81,
    Pb: 82,
    Bi: 83
  };
  // capas de electrones por llenado de Madelung (suficiente para dibujar; ignora excepciones como Cr y Cu)
  function shells(Z) {
    const order = [
        [1, 0],
        [2, 0],
        [2, 1],
        [3, 0],
        [3, 1],
        [4, 0],
        [3, 2],
        [4, 1],
        [5, 0],
        [4, 2],
        [5, 1],
        [6, 0],
        [4, 3],
        [5, 2],
        [6, 1],
        [7, 0]
      ],
      sh = [];
    let left = Z;
    for (const [n, l] of order) {
      if (left <= 0) break;
      const k = Math.min(left, 2 * (2 * l + 1));
      sh[n - 1] = (sh[n - 1] || 0) + k;
      left -= k;
    }
    return sh.map(x => x || 0);
  }
  L.phys.shells = shells;

  /* ---------- redes ---------- */
  function cubic(a, basis, n) {
    // basis: [[x, y, z, especie]] en fracciones de la celda
    const at = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++)
        for (let k = 0; k <= n; k++)
          for (const [x, y, z, e] of basis) {
            const X = (i + x) * a,
              Y = (j + y) * a,
              Z = (k + z) * a;
            if (X <= n * a + 1e-6 && Y <= n * a + 1e-6 && Z <= n * a + 1e-6) at.push({ e, p: [X, Y, Z] });
          }
    return at;
  }
  const FCC = [
    [0, 0, 0],
    [0.5, 0.5, 0],
    [0.5, 0, 0.5],
    [0, 0.5, 0.5]
  ];
  function hexcell(a, c, basis, n, m) {
    const at = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        for (let k = 0; k < m; k++)
          for (const [u, v, w, e] of basis) {
            const fx = i + u,
              fy = j + v;
            at.push({ e, p: [a * (fx - fy / 2), ((a * s3) / 2) * fy, c * (k + w)] });
          }
    return at;
  }
  function build(kind, a, A, B, c) {
    const n = 2;
    if (kind === 'dia' || kind === 'zb' || kind === 'sige') {
      const bs = FCC.map(([x, y, z]) => [x, y, z, A]).concat(
        FCC.map(([x, y, z]) => [x + 0.25, y + 0.25, z + 0.25, kind === 'dia' ? A : B])
      );
      let at = cubic(a, bs, n);
      if (kind === 'sige') {
        let s = 7;
        at.forEach(o => {
          s = (s * 9301 + 49297) % 233280;
          if (s / 233280 < 0.3) o.e = B;
        });
      }
      return { at, nn: (a * s3) / 4, box: [n * a, n * a, n * a], bonds: true };
    }
    if (kind === 'fcc')
      return {
        at: cubic(
          a,
          FCC.map(([x, y, z]) => [x, y, z, A]),
          n
        ),
        nn: a / Math.SQRT2,
        box: [n * a, n * a, n * a],
        bonds: false
      };
    if (kind === 'bcc')
      return {
        at: cubic(
          a,
          [
            [0, 0, 0, A],
            [0.5, 0.5, 0.5, A]
          ],
          n
        ),
        nn: (a * s3) / 2,
        box: [n * a, n * a, n * a],
        bonds: false
      };
    if (kind === 'hcp')
      return {
        at: hexcell(
          a,
          c,
          [
            [1 / 3, 2 / 3, 0.25, A],
            [2 / 3, 1 / 3, 0.75, A]
          ],
          3,
          2
        ),
        nn: a,
        bonds: false
      };
    if (kind === 'wz') {
      const u = 0.375;
      return {
        at: hexcell(
          a,
          c,
          [
            [1 / 3, 2 / 3, 0, A],
            [2 / 3, 1 / 3, 0.5, A],
            [1 / 3, 2 / 3, u, B],
            [2 / 3, 1 / 3, 0.5 + u, B]
          ],
          4,
          2
        ),
        nn: c * u,
        bonds: true
      };
    }
    if (kind === 'hbn')
      return {
        at: hexcell(
          a,
          c / 2,
          [
            [1 / 3, 2 / 3, 0, A],
            [2 / 3, 1 / 3, 0, B],
            [1 / 3, 2 / 3, 1, B],
            [2 / 3, 1 / 3, 1, A]
          ],
          4,
          1
        ),
        nn: a / s3,
        bonds: true,
        inplane: true
      };
  }
  L.phys.lat3d = build;

  const S = { sel: [], mode: 'cr' };
  let cv,
    V,
    P = null,
    txt = '';
  function crystalFor(sel) {
    const [a, b] = sel;
    if (a && b) {
      const key = Object.keys(CP).find(k => {
        const q = CP[k];
        return (
          (q[2] === a && q[3] === b) ||
          (q[2] === b && q[3] === a) ||
          (k === 'hBN' && [a, b].sort().join() === 'B,N')
        );
      });
      if (key) return { name: key, def: CP[key] };
      return null;
    }
    if (a && EL[a]) return { name: a, def: [EL[a][0], EL[a][1], a, a, EL[a][2]] };
    if (a && (DON.includes(a) || ACC.includes(a)))
      return { name: a + ' en silicio', def: ['dop', 5.431, 'Si', a] };
    return null;
  }
  const KIND = {
    dia: 'de diamante',
    zb: 'de blenda de zinc',
    sige: 'de diamante con Si y Ge al azar',
    fcc: 'cúbica centrada en las caras (fcc)',
    bcc: 'cúbica centrada en el cuerpo (bcc)',
    hcp: 'hexagonal compacta (hcp)',
    wz: 'de wurtzita',
    hbn: 'hexagonal en capas',
    dop: 'de diamante (silicio) con un átomo sustituido'
  };
  function sceneCrystal(cr) {
    const g = G(),
      out = [],
      [kind, a, A, B, c] = cr.def;
    let L0,
      dop = null;
    if (kind === 'dop') {
      L0 = build('dia', a, 'Si', 'Si');
      const ctr = L0.at.reduce(
        (m, o) => {
          const d = Math.hypot(o.p[0] - a, o.p[1] - a, o.p[2] - a);
          return d < m.d ? { d, o } : m;
        },
        { d: 1e9 }
      ).o;
      ctr.e = B;
      dop = ctr;
    } else L0 = build(kind, a, A, B, c);
    const at = L0.at,
      cx = at.reduce((s, o) => s + o.p[0], 0) / at.length,
      cy = at.reduce((s, o) => s + o.p[1], 0) / at.length,
      cz = at.reduce((s, o) => s + o.p[2], 0) / at.length;
    const sc = 10 / Math.max(...at.map(o => Math.hypot(o.p[0] - cx, o.p[1] - cy, o.p[2] - cz))),
      Q = p => [(p[0] - cx) * sc, (p[1] - cy) * sc, (p[2] - cz) * sc];
    at.forEach(o =>
      out.push(
        g.sph(
          Q(o.p),
          (o === dop ? 0.85 : 1) * (L0.bonds ? 0.55 : L0.nn * sc * 0.42),
          col(o.e),
          o === dop ? { ring: '#111' } : {}
        )
      )
    );
    if (L0.bonds) {
      const cut = L0.nn * 1.12;
      for (let i = 0; i < at.length; i++)
        for (let j = i + 1; j < at.length; j++) {
          const p = at[i].p,
            q = at[j].p,
            d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          if (d < cut && (!L0.inplane || Math.abs(p[2] - q[2]) < 0.1)) {
            const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
            out.push(g.seg(Q(p), Q(m), col(at[i].e), 2.6), g.seg(Q(m), Q(q), col(at[j].e), 2.6));
          }
        }
    }
    if (L0.box) {
      const [bx, by, bz] = L0.box,
        E = [
          [0, 0, 0],
          [bx, 0, 0],
          [bx, by, 0],
          [0, by, 0],
          [0, 0, bz],
          [bx, 0, bz],
          [bx, by, bz],
          [0, by, bz]
        ].map(Q);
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
      ].forEach(([i, j]) => out.push(g.seg(E[i], E[j], pal.mut, 1, { a: 0.5, dash: [4, 4] })));
    }
    if (dop)
      out.push(
        g.lab(
          Q(dop.p).map((v, i) => (i === 2 ? v + 3.2 : v)),
          B + (DON.includes(B) ? ' (donador)' : ' (aceptor)'),
          pal.ink,
          { px: 13 }
        )
      );
    // texto
    const sp = A === B || kind === 'dop' ? A : A + ' y ' + B;
    txt =
      kind === 'dop'
        ? `<b>${B} sustituyendo a un Si.</b> El átomo ocupa el lugar de uno de silicio en la red de diamante. ${DON.includes(B) ? `Tiene 5 electrones de valencia: 4 forman los enlaces con sus vecinos y el quinto queda débilmente atado (≈ 0.045 eV), listo para conducir. Es un donador: dopado tipo n.` : `Tiene 3 electrones de valencia: a uno de los 4 enlaces le falta un electrón, y ese hueco puede moverse. Es un aceptor: dopado tipo p.`} En un cristal real hay uno de estos por cada 10⁴ a 10⁸ átomos de silicio.`
        : `<b>${cr.name}: estructura ${KIND[kind]}</b>${kind === 'sige' ? '' : `, a = ${a.toFixed(3)} Å${c ? `, c = ${c.toFixed(3)} Å` : ''}`}. ` +
          {
            dia: 'Cada átomo tiene 4 vecinos en las esquinas de un tetraedro: los 4 electrones de valencia forman 4 enlaces covalentes. Son dos redes fcc desplazadas un cuarto de la diagonal.',
            zb: `Como el diamante, pero las dos redes son de átomos distintos: cada ${A} está rodeado de 4 ${B} y viceversa. ${VAL[A] && VAL[B] ? `Sus ${VAL[A]} + ${VAL[B]} electrones de valencia dan en promedio 4 por átomo, como en el silicio.` : ''}${cr.name === 'SiC' ? ' El SiC tiene muchos politipos; este es el cúbico (3C). En electrónica de potencia se usa el hexagonal 4H.' : ''}`,
            sige: 'Aleación: los átomos de germanio ocupan lugares al azar en la red de diamante. Como el Ge es más grande, la red se estira; eso se aprovecha para tensar canales y acelerar a los portadores.',
            fcc: 'Metal: los electrones de valencia no forman enlaces dirigidos, se comparten en todo el cristal. Por eso conduce tan bien; en un chip forma las interconexiones o los contactos.',
            bcc: 'Metal de átomos grandes y punto de fusión alto. En un chip se usa en contactos y tapones entre capas.',
            hcp: 'Metal hexagonal compacto; en un chip se usa en barreras, siliciuros o, como óxido, en dieléctricos de compuerta.',
            wz: `Red hexagonal: cada ${A} sigue rodeado por 4 ${B} en tetraedro, pero las capas se apilan ABAB en vez de ABC como en la blenda de zinc. ${cr.name === 'GaN' ? 'Es la estructura del GaN de los LED azules y de los transistores de potencia.' : 'Es la misma estructura del GaN de los LED azules.'}`,
            hbn: 'Capas de panal como las del grafito, con boro y nitrógeno alternados, unidas entre sí solo por fuerzas de van der Waals.'
          }[kind];
    return out;
  }
  function sceneAtom(e) {
    const g = G(),
      out = [],
      Z = ZN[e];
    if (!Z) {
      txt = '';
      return out;
    }
    const sh = shells(Z),
      nsh = sh.length,
      val = sh[nsh - 1];
    out.push(
      g.sph([0, 0, 0], 0.9, '#d9566a'),
      g.sph([0.45, 0.25, 0.35], 0.65, '#5aa2e6'),
      g.sph([-0.35, -0.35, 0.25], 0.65, '#d9566a'),
      g.sph([0.1, -0.45, -0.45], 0.65, '#5aa2e6'),
      g.lab([0, 0, -1.8], 'núcleo', pal.mut, { px: 11 })
    );
    sh.forEach((ne, k) => {
      const r = ((2.4 + k * 2.1) * 9.5) / (2.4 + (nsh - 1) * 2.1),
        tilt = 0.35 + k * 0.5,
        isV = k === nsh - 1,
        cc = isV ? '#0b4f8a' : '#8a93a3',
        P3 = t => {
          const x = r * Math.cos(t),
            y = r * Math.sin(t);
          return [x, y * Math.cos(tilt), y * Math.sin(tilt)];
        };
      for (let q = 0; q < 64; q++)
        out.push(
          g.seg(P3((q / 64) * 2 * Math.PI), P3(((q + 1) / 64) * 2 * Math.PI), cc, isV ? 1.6 : 1, {
            a: isV ? 0.8 : 0.45
          })
        );
      for (let q = 0; q < ne; q++)
        out.push(g.sph(P3((q / ne) * 2 * Math.PI + k * 0.4), isV ? 0.55 : 0.36, isV ? '#5aa2e6' : '#9aa3b2'));
    });
    txt = `<b>Átomo de ${e} (Z = ${Z}).</b> Capas: ${sh.join(', ')}. En azul, la capa de valencia con ${val} electrones: son los que forman enlaces y deciden su papel en un semiconductor${val === 4 ? ' (4, como el silicio: forma la red)' : val === 5 ? ' (5: donador en silicio)' : val === 3 ? ' (3: aceptor en silicio)' : ''}. Modelo de capas de Bohr, solo para contar electrones: en la mecánica cuántica los electrones ocupan orbitales, no órbitas.`;
    return out;
  }
  function rebuild() {
    if (!V) return;
    const cr = crystalFor(S.sel),
      a = S.sel[0];
    const crOk = !!cr;
    L.$$('#pt3m button').forEach((b, i) => (b.disabled = i === 0 && !crOk));
    const mode = !crOk ? 'at' : S.mode;
    P = !a
      ? null
      : mode === 'cr'
        ? sceneCrystal(cr)
        : sceneAtom(S.sel.length > 1 && mode === 'at' ? S.sel[S.atIdx || 0] : a);
    L.$('#pt3t').innerHTML = !a ? 'Elige un elemento o dos (por ejemplo, Ga y As) para verlo en 3D.' : txt;
    L.$('#pt3w').hidden = !a;
    V.dirty = true;
  }
  L.mat3d = {
    set(sel) {
      S.sel = sel.slice();
      S.atIdx = 0;
      rebuild();
    }
  };
  L.sub('materiales', {
    init() {
      cv = L.$('#pt3c');
      if (!cv) return;
      V = G().view(cv, { yaw: -0.6, pitch: 0.42, dist: 80, scale: 1.25 });
      G().controls(L.$('#pt3g'), V, () => {
        V.yaw = -0.6;
        V.pitch = 0.42;
        V.zoom = 1;
      });
      L.chips(
        '#pt3m',
        [
          ['cr', 'Cristal'],
          ['at', 'Átomo']
        ],
        S.mode,
        v => {
          S.mode = v;
          rebuild();
        }
      );
      rebuild();
    },
    frame(dt = 0.016) {
      if (!cv || !cv.clientWidth || !P) return;
      if (!G().tick(V, dt) && cv._w === cv.clientWidth) return;
      const w = cv.clientWidth,
        h = Math.min(400, Math.max(300, w * 0.85)),
        { c } = L.fit(cv, h);
      c.fillStyle = pal.panel;
      c.fillRect(0, 0, w, h);
      G().draw(c, w, h, V, P);
      L.text(c, 'Arrastra para girar', w - 10, 14, pal.mut, 12, 'right');
    }
  });
})();
