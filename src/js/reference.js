/* ARCHIVO GENERADO por tools/make_reference.py: no lo edites a mano.
   Valores calculados en Python con métodos independientes; tests.js los compara con las simulaciones. */
window.REFERENCE = {
 "generado": "2026-12-14",
 "por": "tools/make_reference.py",
 "casos": [
  {
   "grupo": "Portadores",
   "nombre": "n en Si con T = 300 K, N_D = 1e+16, N_A = 0e+00",
   "js": "L.phys.carriers('Si', 300, 1e+16, 0).n",
   "esperado": 1.000000000002249e+16,
   "tol": 1e-06
  },
  {
   "grupo": "Portadores",
   "nombre": "E_F − E_i en Si con T = 300 K, N_D = 1e+16, N_A = 0e+00",
   "js": "(r => r.EF - r.Ei)(L.phys.carriers('Si', 300, 1e+16, 0))",
   "esperado": 0.3466764921058291,
   "tol": 1e-05
  },
  {
   "grupo": "Portadores",
   "nombre": "n en Si con T = 300 K, N_D = 0e+00, N_A = 1e+17",
   "js": "L.phys.carriers('Si', 300, 0, 1e+17).n",
   "esperado": 2249.999999999949,
   "tol": 1e-06
  },
  {
   "grupo": "Portadores",
   "nombre": "E_F − E_i en Si con T = 300 K, N_D = 0e+00, N_A = 1e+17",
   "js": "(r => r.EF - r.Ei)(L.phys.carriers('Si', 300, 0, 1e+17))",
   "esperado": -0.40620292143810327,
   "tol": 1e-05
  },
  {
   "grupo": "Portadores",
   "nombre": "n en Si con T = 400 K, N_D = 1e+14, N_A = 0e+00",
   "js": "L.phys.carriers('Si', 400, 100000000000000.0, 0).n",
   "esperado": 100622922702277.25,
   "tol": 1e-06
  },
  {
   "grupo": "Portadores",
   "nombre": "E_F − E_i en Si con T = 400 K, N_D = 1e+14, N_A = 0e+00",
   "js": "(r => r.EF - r.Ei)(L.phys.carriers('Si', 400, 100000000000000.0, 0))",
   "esperado": 0.08763333176953396,
   "tol": 1e-05
  },
  {
   "grupo": "Portadores",
   "nombre": "n en Si con T = 500 K, N_D = 1e+15, N_A = 0e+00",
   "js": "L.phys.carriers('Si', 500, 1000000000000000.0, 0).n",
   "esperado": 1129445924765121.0,
   "tol": 1e-06
  },
  {
   "grupo": "Portadores",
   "nombre": "E_F − E_i en Si con T = 500 K, N_D = 1e+15, N_A = 0e+00",
   "js": "(r => r.EF - r.Ei)(L.phys.carriers('Si', 500, 1000000000000000.0, 0))",
   "esperado": 0.04666758266363013,
   "tol": 1e-05
  },
  {
   "grupo": "Portadores",
   "nombre": "n en Si con T = 300 K, N_D = 1e+16, N_A = 3e+15",
   "js": "L.phys.carriers('Si', 300, 1e+16, 3000000000000000.0).n",
   "esperado": 7000000000032138.0,
   "tol": 1e-06
  },
  {
   "grupo": "Portadores",
   "nombre": "E_F − E_i en Si con T = 300 K, N_D = 1e+16, N_A = 3e+15",
   "js": "(r => r.EF - r.Ei)(L.phys.carriers('Si', 300, 1e+16, 3000000000000000.0))",
   "esperado": 0.33745573153135866,
   "tol": 1e-05
  },
  {
   "grupo": "Portadores",
   "nombre": "n en Si con T = 250 K, N_D = 1e+15, N_A = 0e+00",
   "js": "L.phys.carriers('Si', 250, 1000000000000000.0, 0).n",
   "esperado": 1000000000000014.6,
   "tol": 1e-06
  },
  {
   "grupo": "Portadores",
   "nombre": "E_F − E_i en Si con T = 250 K, N_D = 1e+15, N_A = 0e+00",
   "js": "(r => r.EF - r.Ei)(L.phys.carriers('Si', 250, 1000000000000000.0, 0))",
   "esperado": 0.3449506341389765,
   "tol": 1e-05
  },
  {
   "grupo": "Unión PN",
   "nombre": "V_bi con N_A = 1e+16, N_D = 1e+16",
   "js": "L.phys.pnAnal(1e+16, 1e+16, 0).Vbi",
   "esperado": 0.6933529842115419,
   "tol": 1e-06
  },
  {
   "grupo": "Unión PN",
   "nombre": "W (Poisson numérico) con N_A = 1e+16, N_D = 1e+16, V = 0 V",
   "js": "L.phys.pnAnal(1e+16, 1e+16, 0).W",
   "esperado": 4.234667240041035e-05,
   "tol": 0.001
  },
  {
   "grupo": "Unión PN",
   "nombre": "Campo máximo con N_A = 1e+16, N_D = 1e+16, V = 0 V",
   "js": "L.phys.pnAnal(1e+16, 1e+16, 0).Em",
   "esperado": 32746.51560129778,
   "tol": 0.002
  },
  {
   "grupo": "Unión PN",
   "nombre": "V_bi con N_A = 1e+17, N_D = 1e+15",
   "js": "L.phys.pnAnal(1e+17, 1000000000000000.0, 0).Vbi",
   "esperado": 0.6933529842115419,
   "tol": 1e-06
  },
  {
   "grupo": "Unión PN",
   "nombre": "W (Poisson numérico) con N_A = 1e+17, N_D = 1e+15, V = 0 V",
   "js": "L.phys.pnAnal(1e+17, 1000000000000000.0, 0).W",
   "esperado": 9.516231055469265e-05,
   "tol": 0.001
  },
  {
   "grupo": "Unión PN",
   "nombre": "Campo máximo con N_A = 1e+17, N_D = 1e+15, V = 0 V",
   "js": "L.phys.pnAnal(1e+17, 1000000000000000.0, 0).Em",
   "esperado": 14572.00818622518,
   "tol": 0.002
  },
  {
   "grupo": "Unión PN",
   "nombre": "V_bi con N_A = 1e+18, N_D = 1e+16",
   "js": "L.phys.pnAnal(1e+18, 1e+16, -5).Vbi",
   "esperado": 0.8124058428762053,
   "tol": 1e-06
  },
  {
   "grupo": "Unión PN",
   "nombre": "W (Poisson numérico) con N_A = 1e+18, N_D = 1e+16, V = -5 V",
   "js": "L.phys.pnAnal(1e+18, 1e+16, -5).W",
   "esperado": 8.712960576898323e-05,
   "tol": 0.001
  },
  {
   "grupo": "Unión PN",
   "nombre": "Campo máximo con N_A = 1e+18, N_D = 1e+16, V = -5 V",
   "js": "L.phys.pnAnal(1e+18, 1e+16, -5).Em",
   "esperado": 133419.76683074425,
   "tol": 0.002
  },
  {
   "grupo": "Unión PN",
   "nombre": "V_bi con N_A = 1e+15, N_D = 1e+15",
   "js": "L.phys.pnAnal(1000000000000000.0, 1000000000000000.0, 0.3).Vbi",
   "esperado": 0.5743001255468786,
   "tol": 1e-06
  },
  {
   "grupo": "Unión PN",
   "nombre": "W (Poisson numérico) con N_A = 1e+15, N_D = 1e+15, V = 0.3 V",
   "js": "L.phys.pnAnal(1000000000000000.0, 1000000000000000.0, 0.3).W",
   "esperado": 8.422773029341925e-05,
   "tol": 0.001
  },
  {
   "grupo": "Unión PN",
   "nombre": "Campo máximo con N_A = 1e+15, N_D = 1e+15, V = 0.3 V",
   "js": "L.phys.pnAnal(1000000000000000.0, 1000000000000000.0, 0.3).Em",
   "esperado": 6513.2973331066905,
   "tol": 0.002
  },
  {
   "grupo": "Bandas",
   "nombre": "Niveles de una cadena de 4 átomos (diagonalización), nivel más bajo",
   "js": "Math.min(...L.phys.tbLevels(0, 4, 1.0))",
   "esperado": -1.618033988749895,
   "tol": 1e-09
  },
  {
   "grupo": "Bandas",
   "nombre": "Niveles de una cadena de 4 átomos (diagonalización), ancho de la banda",
   "js": "(a => Math.max(...a) - Math.min(...a))(L.phys.tbLevels(0, 4, 1.0))",
   "esperado": 3.23606797749979,
   "tol": 1e-09
  },
  {
   "grupo": "Bandas",
   "nombre": "Niveles de una cadena de 8 átomos (diagonalización), nivel más bajo",
   "js": "Math.min(...L.phys.tbLevels(0, 8, 0.7))",
   "esperado": -1.3155696691002714,
   "tol": 1e-09
  },
  {
   "grupo": "Bandas",
   "nombre": "Niveles de una cadena de 8 átomos (diagonalización), ancho de la banda",
   "js": "(a => Math.max(...a) - Math.min(...a))(L.phys.tbLevels(0, 8, 0.7))",
   "esperado": 2.631139338200543,
   "tol": 1e-09
  },
  {
   "grupo": "Bandas",
   "nombre": "Niveles de una cadena de 16 átomos (diagonalización), nivel más bajo",
   "js": "Math.min(...L.phys.tbLevels(0, 16, 1.3))",
   "esperado": -2.555730059178144,
   "tol": 1e-09
  },
  {
   "grupo": "Bandas",
   "nombre": "Niveles de una cadena de 16 átomos (diagonalización), ancho de la banda",
   "js": "(a => Math.max(...a) - Math.min(...a))(L.phys.tbLevels(0, 16, 1.3))",
   "esperado": 5.111460118356289,
   "tol": 1e-09
  },
  {
   "grupo": "Fundamentos cuánticos",
   "nombre": "Transmisión por túnel, E = 0.5 eV, V₀ = 1 eV, a = 0.5 nm (matriz de transferencia)",
   "js": "L.phys.Tun(0.5, 1, 0.5)",
   "esperado": 0.10136213446946793,
   "tol": 0.002
  },
  {
   "grupo": "Fundamentos cuánticos",
   "nombre": "Transmisión por túnel, E = 0.2 eV, V₀ = 1 eV, a = 1.0 nm (matriz de transferencia)",
   "js": "L.phys.Tun(0.2, 1, 1.0)",
   "esperado": 0.0002679657183288549,
   "tol": 0.002
  },
  {
   "grupo": "Fundamentos cuánticos",
   "nombre": "Transmisión por túnel, E = 0.9 eV, V₀ = 1 eV, a = 0.3 nm (matriz de transferencia)",
   "js": "L.phys.Tun(0.9, 1, 0.3)",
   "esperado": 0.5849686280232991,
   "tol": 0.002
  },
  {
   "grupo": "Fundamentos cuánticos",
   "nombre": "Transmisión por túnel, E = 1 eV, V₀ = 3 eV, a = 0.5 nm (matriz de transferencia)",
   "js": "L.phys.Tun(1, 3, 0.5)",
   "esperado": 0.0025342663181235404,
   "tol": 0.002
  },
  {
   "grupo": "Industria",
   "nombre": "Túnel por SiO₂ de 1.0 nm (φ = 3.1 eV, m* = 0.5 m₀, matriz de transferencia)",
   "js": "L.phys.oxideLeak(1.0)",
   "esperado": 4.023953975175073e-07,
   "tol": 0.002
  },
  {
   "grupo": "Industria",
   "nombre": "Túnel por SiO₂ de 1.4 nm (φ = 3.1 eV, m* = 0.5 m₀, matriz de transferencia)",
   "js": "L.phys.oxideLeak(1.4)",
   "esperado": 2.4995657445400883e-09,
   "tol": 0.002
  },
  {
   "grupo": "Industria",
   "nombre": "Túnel por SiO₂ de 2.0 nm (φ = 3.1 eV, m* = 0.5 m₀, matriz de transferencia)",
   "js": "L.phys.oxideLeak(2.0)",
   "esperado": 1.2237298823762385e-12,
   "tol": 0.002
  },
  {
   "grupo": "Industria",
   "nombre": "Túnel fuente-drenaje en un canal de 3 nm (φ = 0.4 eV, m* = 0.2 m₀)",
   "js": "L.phys.sdTunnel(3, 0.4)",
   "esperado": 0.0002156777887395255,
   "tol": 0.002
  },
  {
   "grupo": "Industria",
   "nombre": "Túnel fuente-drenaje en un canal de 5 nm (φ = 0.4 eV, m* = 0.2 m₀)",
   "js": "L.phys.sdTunnel(5, 0.4)",
   "esperado": 7.927770328198434e-07,
   "tol": 0.002
  },
  {
   "grupo": "Industria",
   "nombre": "Túnel fuente-drenaje en un canal de 8 nm (φ = 0.4 eV, m* = 0.2 m₀)",
   "js": "L.phys.sdTunnel(8, 0.4)",
   "esperado": 1.7673337236016336e-10,
   "tol": 0.002
  },
  {
   "grupo": "Luz",
   "nombre": "Potencia máxima de la celda a G = 1000 W/m² (Newton)",
   "js": "L.phys.solar(1000).mpp.P",
   "esperado": 1.8299563244144763,
   "tol": 0.0001
  },
  {
   "grupo": "Luz",
   "nombre": "Voltaje de circuito abierto a G = 1000 W/m²",
   "js": "L.phys.solar(1000).Voc",
   "esperado": 0.6276507213180524,
   "tol": 1e-06
  },
  {
   "grupo": "Luz",
   "nombre": "Potencia máxima de la celda a G = 500 W/m² (Newton)",
   "js": "L.phys.solar(500).mpp.P",
   "esperado": 0.8850549137687034,
   "tol": 0.0001
  },
  {
   "grupo": "Luz",
   "nombre": "Voltaje de circuito abierto a G = 500 W/m²",
   "js": "L.phys.solar(500).Voc",
   "esperado": 0.6097314805549869,
   "tol": 1e-06
  },
  {
   "grupo": "Luz",
   "nombre": "Potencia máxima de la celda a G = 200 W/m² (Newton)",
   "js": "L.phys.solar(200).mpp.P",
   "esperado": 0.3382271498736316,
   "tol": 0.0001
  },
  {
   "grupo": "Luz",
   "nombre": "Voltaje de circuito abierto a G = 200 W/m²",
   "js": "L.phys.solar(200).Voc",
   "esperado": 0.5860435327524792,
   "tol": 1e-06
  },
  {
   "grupo": "Diodos",
   "nombre": "Capacitancia de unión p⁺n, N_D = 1e+15, V = 0 V, A = 10⁻³ cm²",
   "js": "L.phys.cj(1000000000000000.0, 0).C",
   "esperado": 1.0493678274852428e-11,
   "tol": 0.002
  },
  {
   "grupo": "Diodos",
   "nombre": "Capacitancia de unión p⁺n, N_D = 1e+16, V = -5 V, A = 10⁻³ cm²",
   "js": "L.phys.cj(1e+16, -5).C",
   "esperado": 1.1889643766371525e-11,
   "tol": 0.002
  },
  {
   "grupo": "Transistor BJT",
   "nombre": "Punto Q: V_CE con I_B = 20 µA, V_CC = 12 V, R_C = 2 kΩ",
   "js": "L.phys.bjt.qpoint({ IB: 20, WB: 0.5, NE: 1e19, VCC: 12, RC: 2 }).vce",
   "esperado": 4.509377942888822,
   "tol": 1e-06
  },
  {
   "grupo": "Transistor BJT",
   "nombre": "Punto Q: V_CE con I_B = 10 µA, V_CC = 9 V, R_C = 3 kΩ",
   "js": "L.phys.bjt.qpoint({ IB: 10, WB: 0.5, NE: 1e19, VCC: 9, RC: 3 }).vce",
   "esperado": 3.4523049562235792,
   "tol": 1e-06
  },
  {
   "grupo": "Transistor BJT",
   "nombre": "Punto Q: V_CE con I_B = 40 µA, V_CC = 12 V, R_C = 1 kΩ",
   "js": "L.phys.bjt.qpoint({ IB: 40, WB: 0.5, NE: 1e19, VCC: 12, RC: 1 }).vce",
   "esperado": 4.509377942888822,
   "tol": 1e-06
  },
  {
   "grupo": "Coahuila",
   "nombre": "Resistencia ideal de deriva, Si a 600 V",
   "js": "L.phys.drift('Si', 600).Ron",
   "esperado": 0.038135581044567504,
   "tol": 1e-06
  },
  {
   "grupo": "Coahuila",
   "nombre": "Resistencia ideal de deriva, Si a 1200 V",
   "js": "L.phys.drift('Si', 1200).Ron",
   "esperado": 0.15254232417827002,
   "tol": 1e-06
  },
  {
   "grupo": "Coahuila",
   "nombre": "Resistencia ideal de deriva, SiC a 1200 V",
   "js": "L.phys.drift('SiC', 1200).Ron",
   "esperado": 0.000277134346721391,
   "tol": 1e-06
  },
  {
   "grupo": "Coahuila",
   "nombre": "Resistencia ideal de deriva, GaN a 650 V",
   "js": "L.phys.drift('GaN', 650).Ron",
   "esperado": 5.967688535650251e-05,
   "tol": 1e-06
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "grafeno: banda de conducción en Γ (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('grafeno', 0.0, 0.0)",
   "esperado": 8.399999999999999,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "grafeno: banda de conducción en M (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('grafeno', 1.4749261284459123, 0.0)",
   "esperado": 2.8,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "grafeno: banda de conducción en a medio camino Γ–K (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('grafeno', 0.7374630642229562, 0.42577449864653)",
   "esperado": 5.6,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "hbn: banda de conducción en Γ (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('hbn', 0.0, 0.0)",
   "esperado": 9.252999513671227,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "hbn: banda de conducción en M (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('hbn', 1.4484060182525555, 0.0)",
   "esperado": 4.172145730915926,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "hbn: banda de conducción en a medio camino Γ–K (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('hbn', 0.7242030091262778, 0.4181188022669935)",
   "esperado": 6.556370947406804,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "hbn: gap en K (diagonalización 2×2)",
   "js": "(K => 2 * L.phys.tb2d.Ek('hbn', K[0], K[1]))(L.phys.tb2d.Kpt('hbn'))",
   "esperado": 5.96,
   "tol": 1e-06
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "mos2: banda de conducción en Γ (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('mos2', 0.0, 0.0)",
   "esperado": 3.8974208943376496,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "mos2: banda de conducción en M (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('mos2', 1.1361098429277905, 0.0)",
   "esperado": 1.516615003794806,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "mos2: banda de conducción en a medio camino Γ–K (diagonalización 2×2)",
   "js": "L.phys.tb2d.Ek('mos2', 0.5680549214638952, 0.32796666182167167)",
   "esperado": 2.670914502364702,
   "tol": 1e-09
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "mos2: gap en K (diagonalización 2×2)",
   "js": "(K => 2 * L.phys.tb2d.Ek('mos2', K[0], K[1]))(L.phys.tb2d.Kpt('mos2'))",
   "esperado": 1.66,
   "tol": 1e-06
  },
  {
   "grupo": "Materiales 2D",
   "nombre": "Grafeno: velocidad de Fermi (pendiente de los valores propios en K)",
   "js": "L.phys.tb2d.vF('grafeno')",
   "esperado": 906091.1058747476,
   "tol": 0.002
  }
 ]
};
