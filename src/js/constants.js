/* Constantes físicas y de materiales: ÚNICA fuente para todo el laboratorio.
   Si cambias un valor aquí, cambia en simulaciones, problemas y pruebas a la vez.
   Constantes fundamentales: CODATA 2018 (las del SI 2019 son exactas).
   Materiales a 300 K: tabla clásica de Sze y Ng, Physics of Semiconductor Devices, 3.ª ed., apéndice G,
   y Neamen, Semiconductor Physics and Devices, 4.ª ed., apéndice B. */
(function () {
  const q = 1.602176634e-19; // C, exacta
  const h = 6.62607015e-34; // J·s, exacta
  const kJ = 1.380649e-23; // J/K, exacta
  const c = 299792458; // m/s, exacta
  const kB = kJ / q; // eV/K = 8.617333e-5
  const T0 = 300;
  const C = {
    q,
    h,
    hbar: h / (2 * Math.PI),
    kJ,
    kB,
    c,
    m0: 9.1093837015e-31, // kg
    eps0: 8.8541878128e-14, // F/cm
    eps0SI: 8.8541878128e-12, // F/m
    hc: ((h * c) / q) * 1e9, // eV·nm = 1239.84
    T0,
    VT: kB * T0, // V a 300 K = 0.025852
    Ry: 13.6057, // eV
    // Materiales a 300 K. Eg0, a, b: parámetros de Varshni (Eg(T) = Eg0 − aT²/(T + b)).
    MAT: {
      Si: {
        n: 'Si',
        Eg0: 1.17,
        a: 4.73e-4,
        b: 636,
        Eg: 1.12,
        Nc: 2.8e19,
        Nv: 1.04e19,
        ni300: 1.5e10,
        at: 5.0e22,
        eps: 11.7,
        chi: 4.05,
        mun: 1350,
        mup: 480,
        latt: 5.431
      },
      Ge: {
        n: 'Ge',
        Eg0: 0.7437,
        a: 4.774e-4,
        b: 235,
        Eg: 0.66,
        Nc: 1.04e19,
        Nv: 6.0e18,
        ni300: 2.4e13,
        at: 4.42e22,
        eps: 16.0,
        chi: 4.0,
        mun: 3900,
        mup: 1900,
        latt: 5.658
      },
      GaAs: {
        n: 'GaAs',
        Eg0: 1.519,
        a: 5.405e-4,
        b: 204,
        Eg: 1.42,
        Nc: 4.7e17,
        Nv: 7.0e18,
        ni300: 1.8e6,
        at: 4.42e22,
        eps: 12.9,
        chi: 4.07,
        mun: 8500,
        mup: 400,
        latt: 5.653
      }
    },
    /* Ficha comparativa del explorador de materiales. ver = de dónde sale cada valor.
       Para Si, Ge y GaAs se usa la tabla clásica de los libros de texto (la misma que en las estaciones);
       otras fuentes dan valores distintos: el Instituto Ioffe da para el Si n_i = 1×10¹⁰, N_C = 3.2×10¹⁹ y N_V = 1.8×10¹⁹ cm⁻³.
       Ioffe: base de datos NSM del Instituto Ioffe, www.ioffe.ru/SVA/NSM/Semicond/ (consultada en diciembre de 2026).
       Para GaN y SiC, n_i se calcula con √(N_C N_V) e^(−E_g/2kT) y los N_C, N_V de Ioffe. */
    MATDB: [
      {
        k: 'Si',
        Eg: 1.12,
        er: 11.7,
        chi: 4.05,
        mun: 1350,
        mup: 480,
        ni: 1.5e10,
        Ebr: 3e5,
        kt: 1.3,
        a: '5.431',
        ver: 'Tabla clásica (Neamen; Sze y Ng); conductividad térmica: Ioffe'
      },
      {
        k: 'Ge',
        Eg: 0.66,
        er: 16.0,
        chi: 4.0,
        mun: 3900,
        mup: 1900,
        ni: 2.4e13,
        Ebr: 1e5,
        kt: 0.58,
        a: '5.658',
        ver: 'Tabla clásica (Neamen; Sze y Ng); ε, χ, a y conductividad térmica: Ioffe'
      },
      {
        k: 'GaAs',
        Eg: 1.42,
        er: 12.9,
        chi: 4.07,
        mun: 8500,
        mup: 400,
        ni: 1.8e6,
        Ebr: 4e5,
        kt: 0.55,
        a: '5.653',
        ver: 'Tabla clásica (Neamen; Sze y Ng); ε, χ, a y conductividad térmica: Ioffe'
      },
      {
        k: 'InP',
        Eg: 1.344,
        er: 12.5,
        chi: 4.38,
        mun: 5400,
        mup: 200,
        ni: 1.3e7,
        Ebr: 5e5,
        kt: 0.68,
        a: '5.869',
        ver: 'Ioffe (las movilidades son máximos, ≤)'
      },
      {
        k: 'GaN',
        Eg: 3.39,
        er: 8.9,
        chi: 4.1,
        mun: 1000,
        mup: 200,
        ni: 3.4e-10,
        Ebr: 3.3e6,
        kt: 1.3,
        a: '3.189 (c = 5.186)',
        ver: 'Ioffe, wurtzita (movilidades máximas; en GaN tipo p real μ_p suele ser de 10 a 30); campo de ruptura: Chow y Ghezzo (1996) vía Ioffe; n_i calculada'
      },
      {
        k: 'SiC',
        Eg: 3.23,
        er: 9.66,
        chi: 3.2,
        mun: 900,
        mup: 120,
        ni: 1.5e-8,
        Ebr: 3e6,
        kt: 3.7,
        a: '3.073 (c = 10.053)',
        ver: 'Ioffe, politipo 4H (movilidades máximas; el campo de ruptura va de 3 a 5 MV/cm); n_i calculada; χ: valor típico de la literatura, no está en Ioffe'
      }
    ],
    /* Materiales 2D: amarre fuerte de primeros vecinos en la red de panal (t, Δ en eV; acc = distancia entre subredes en Å).
       Grafeno: Castro Neto et al., RMP 81, 109 (2009). hBN: Δ ajustada a un gap de ≈ 6 eV (ilustrativo).
       MoS₂: modelo de Xiao et al., PRL 108, 196802 (2012): a = 3.193 Å, ħv = at = 3.51 eV·Å, gap 1.66 eV. */
    TB2D: {
      grafeno: { t: 2.8, D: 0, acc: 1.42 },
      hbn: { t: 2.92, D: 2.98, acc: 1.446 },
      mos2: { hv: 3.51, gap: 1.66, a: 3.193 }
    }
  };
  // Congelado a fondo: nadie puede modificar una constante por accidente en tiempo de ejecución.
  const deep = o => {
    Object.values(o).forEach(v => typeof v === 'object' && deep(v));
    return Object.freeze(o);
  };
  window.CONST = deep(C);
})();
