(() => {
  const L = LAB;
  /* ---------- utilidades ---------- */
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b, d = 2) => +(a + Math.random() * (b - a)).toFixed(d);
  const pow = () => pick([1, 2, 3, 5]) * 10 ** pick([14, 15, 16, 17]);
  const S = (x, d = 2) => L.sci(x, d);
  const kT = CONST.VT,
    C = CONST,
    Si = CONST.MAT.Si;
  const F = s =>
    String(s)
      .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
      .replace(/([A-Za-zεμλα])_\{?([A-Za-z0-9]+)\}?/g, '$1<sub>$2</sub>');
  function parse(s) {
    s = String(s).trim().replace(/\s/g, '').replace(',', '.').replace(/[−–]/g, '-');
    s = s
      .replace(/^10\^?/, '1e')
      .replace(/[×x*·]10\^?/i, 'e')
      .replace(/e\+/, 'e');
    const v = Number(s);
    return isFinite(v) ? v : NaN;
  }

  /* ---------- preguntas por estación ---------- */
  const Q = {
    cristal: [
      {
        t: 'Predice',
        q: 'En una sola celda unitaria cúbica del silicio se ven 18 átomos. ¿Cuántos pertenecen realmente a esa celda?',
        o: ['18', '14', '8', '4'],
        a: 2,
        e: 'Las 8 esquinas aportan 1/8 cada una (1 átomo), las 6 caras aportan 1/2 (3 átomos) y hay 4 átomos interiores: 1 + 3 + 4 = 8. Compruébalo activando "Colorear por posición".'
      },
      {
        t: 'Observa',
        q: 'Resalta el tetraedro. ¿Cuántos vecinos más cercanos tiene cada átomo de silicio?',
        o: ['2', '4', '6', '8'],
        a: 1,
        e: 'Cuatro vecinos, uno en cada esquina del tetraedro: los cuatro orbitales híbridos sp³ forman un enlace covalente cada uno.'
      },
      {
        t: 'Explica',
        q: '¿Por qué el ángulo entre enlaces es 109.5° y no 90°?',
        o: [
          'Porque la red es cúbica',
          'Porque los cuatro orbitales sp³ se alejan lo más posible entre sí',
          'Porque el silicio es un metal',
          'Por la temperatura del cristal'
        ],
        a: 1,
        e: 'Cuatro pares de electrones que se repelen se acomodan en las esquinas de un tetraedro, donde el ángulo es arccos(−1/3) ≈ 109.47°.'
      },
      {
        t: 'Observa',
        q: 'Cambia a GaAs. ¿Qué diferencia hay con el silicio?',
        o: [
          'Tiene otra geometría, hexagonal',
          'Misma geometría, pero cada Ga tiene solo vecinos As',
          'Tiene el doble de átomos por celda',
          'No tiene enlaces covalentes'
        ],
        a: 1,
        e: 'La zincblenda es la red del diamante con las dos subredes ocupadas por especies distintas: cada Ga está rodeado de cuatro As y viceversa.'
      }
    ],
    bandas: [
      {
        t: 'Predice',
        q: 'En una cadena de 8 átomos, ¿cuántos nodos tiene la función de onda del nivel más bajo de la banda de valencia?',
        o: ['0', '1', '7', '8'],
        a: 0,
        e: 'El estado más bajo tiene todos los orbitales en fase (enlazante): no hay nodos. El más alto alterna de signo y tiene N − 1 = 7 nodos. Tócalos en el diagrama para verlo.'
      },
      {
        t: 'Observa',
        q: 'Fija a/a₀ = 1 y sube N de 1 a 64. ¿Qué le pasa al gap?',
        o: [
          'Crece sin límite',
          'Disminuye y se estabiliza en el valor del cristal',
          'No cambia',
          'Se vuelve cero'
        ],
        a: 1,
        e: 'Con pocos átomos los bordes de banda no alcanzan su valor extremo y el gap es mayor. Al crecer N se acerca al gap del cristal: es el efecto de confinamiento de los puntos cuánticos.'
      },
      {
        t: 'Explica',
        q: 'Si el número de átomos N se duplica, ¿qué pasa con el ancho de la banda?',
        o: ['Se duplica', 'Se reduce a la mitad', 'Casi no cambia: lo fija el acoplamiento t', 'Desaparece'],
        a: 2,
        e: 'El ancho es 4t y depende del traslape entre vecinos. Más átomos solo agregan más niveles dentro del mismo intervalo.'
      },
      {
        t: 'Observa',
        q: 'Separa los átomos hasta a/a₀ = 4. ¿Qué observas?',
        o: [
          'Las bandas se ensanchan',
          'Los niveles se juntan en los niveles atómicos',
          'El gap desaparece',
          'Aparecen más bandas'
        ],
        a: 1,
        e: 'Sin traslape, t → 0 y cada átomo conserva su nivel: N niveles degenerados en la energía atómica.'
      },
      {
        t: 'Explica',
        q: 'En la vista E(k), ¿qué cuenta k?',
        o: [
          'El número de átomos',
          'Cuántos nodos tiene la función de onda',
          'La energía del gap',
          'La temperatura'
        ],
        a: 1,
        e: 'k_j = jπ/((N+1)a): el estado j tiene j − 1 nodos. Más nodos, más curvatura, más energía.'
      }
    ],
    red: [
      {
        t: 'Predice',
        q: 'En silicio puro a 300 K, ¿cuántos electrones libres hay por cada átomo, aproximadamente?',
        o: [
          'Uno por átomo',
          'Uno por cada mil átomos',
          'Uno por cada 10¹² átomos, aproximadamente',
          'Ninguno, exactamente cero'
        ],
        a: 2,
        e: 'n_i = 1.5×10¹⁰ cm⁻³ y hay 5×10²² átomos por cm³: un electrón libre por cada 3×10¹² átomos. En la simulación las tasas están aceleradas, por eso ves algunos.'
      },
      {
        t: 'Observa',
        q: 'Configuración tipo n a 300 K. ¿Qué pasa con el quinto electrón de cada fósforo?',
        o: [
          'Se queda siempre ligado',
          'Se libera casi siempre y deja un ion P⁺',
          'Forma un sexto enlace',
          'Se recombina con el fósforo'
        ],
        a: 1,
        e: 'Su energía de ionización es de unos 45 meV, menos de 2kT a 300 K: casi todos los donadores están ionizados.'
      },
      {
        t: 'Observa',
        q: 'Baja la temperatura a 40 K y espera. ¿Qué pasa con los electrones de los donadores?',
        o: [
          'Se liberan más',
          'Regresan a sus fósforos: congelamiento',
          'Rompen enlaces Si-Si',
          'Nada cambia'
        ],
        a: 1,
        e: 'A 40 K, kT ≈ 3.4 meV, mucho menor que 45 meV: los electrones quedan atrapados. Mira el diagrama de bandas: los puntos vuelven al nivel E_d.'
      },
      {
        t: 'Explica',
        q: 'Cuando un hueco "se mueve" hacia la derecha, ¿qué ocurre realmente?',
        o: [
          'Una carga positiva viaja por el cristal',
          'Un electrón de un enlace vecino salta hacia la izquierda, al lugar vacío',
          'Un átomo de boro se desplaza',
          'Un protón cambia de átomo'
        ],
        a: 1,
        e: 'El hueco es la ausencia de un electrón en un enlace. Cuando un electrón vecino ocupa ese lugar, el vacío aparece donde estaba él.'
      },
      {
        t: 'Explica',
        q: 'Con igual número de fósforos y boros (compensado), la conductividad es…',
        o: [
          'Mayor que con solo fósforo',
          'Menor: los electrones donados llenan a los aceptores',
          'Igual que con solo fósforo',
          'Infinita'
        ],
        a: 1,
        e: 'Cada electrón liberado por un P lo captura un B. Quedan iones de ambos signos y pocos portadores libres.'
      }
    ],
    estadistica: [
      {
        t: 'Predice',
        q: 'Con 10 fermiones (espín ½) y kT muy pequeña, ¿hasta qué nivel llegan?',
        o: ['Todos en el nivel 0', 'Hasta el nivel 4', 'Hasta el nivel 9', 'Se reparten al azar'],
        a: 1,
        e: 'Dos por nivel (↑↓): los niveles 0 a 4 quedan llenos. Es el mar de Fermi.'
      },
      {
        t: 'Observa',
        q: 'Al subir la temperatura con fermiones, ¿qué niveles cambian primero de ocupación?',
        o: ['Los del fondo', 'Los que están a unos kT de μ', 'Todos por igual', 'Solo el más alto'],
        a: 1,
        e: 'Un electrón del fondo no puede subir un poco porque los niveles cercanos están ocupados. Solo los cercanos a μ tienen lugares libres al alcance.'
      },
      {
        t: 'Observa',
        q: 'Con bosones a kT baja, ¿dónde se acomodan?',
        o: ['Uno por nivel', 'Casi todos en el nivel base', 'En los niveles más altos', 'Dos por nivel'],
        a: 1,
        e: 'Sin exclusión, los bosones se amontonan en el estado de menor energía. Es la base de la condensación de Bose-Einstein y del láser.'
      },
      {
        t: 'Explica',
        q: '¿Cuándo dan casi lo mismo Fermi-Dirac y Maxwell-Boltzmann?',
        o: ['Cuando E − μ ≫ kT', 'Cuando E = μ', 'A temperatura cero', 'Nunca'],
        a: 0,
        e: 'Si E − μ ≫ kT, el 1 del denominador es despreciable y f ≈ e^{−(E−μ)/kT}. Por eso en un semiconductor no degenerado usamos la aproximación de Boltzmann.'
      }
    ],
    portadores: [
      {
        t: 'Predice',
        q: 'n(E) = g(E)·f(E). ¿Dónde está el máximo de electrones en la banda de conducción?',
        o: ['Justo en E_C', 'Un poco arriba, en E_C + kT/2', 'En el nivel de Fermi', 'En el centro del gap'],
        a: 1,
        e: 'g(E) crece como √(E − E_C) y f(E) cae exponencialmente: el producto tiene su máximo en E_C + kT/2. Usa la lupa para verlo.'
      },
      {
        t: 'Observa',
        q: 'Agrega N_D = 10¹⁷ cm⁻³ al silicio. ¿Qué pasa con la concentración de huecos?',
        o: ['Aumenta', 'No cambia', 'Disminuye unas diez millones de veces', 'Se iguala a n'],
        a: 2,
        e: 'np = n_i² se conserva: si n pasa de 1.5×10¹⁰ a 10¹⁷, p baja de 1.5×10¹⁰ a unos 2×10³.'
      },
      {
        t: 'Observa',
        q: 'Con tipo n, ¿hacia dónde se mueve E_F?',
        o: [
          'Hacia la banda de conducción',
          'Hacia la banda de valencia',
          'Se queda en el centro',
          'Sale del gap siempre'
        ],
        a: 0,
        e: 'E_F − E_i = kT ln(n/n_i) > 0: el nivel de Fermi sube hacia E_C.'
      },
      {
        t: 'Explica',
        q: 'Silicio con N_D = 10¹⁵ cm⁻³. ¿A qué temperatura aproximada vuelve a ser intrínseco?',
        o: ['150 K', '300 K', '550 K', '2000 K'],
        a: 2,
        e: 'Cuando n_i(T) alcanza 10¹⁵ cm⁻³, cerca de 550 K en silicio. Míralo en la gráfica de n_i contra T.'
      }
    ],
    transporte: [
      {
        t: 'Predice',
        q: 'Si duplicas el tiempo entre choques τ, la velocidad de deriva…',
        o: ['Se duplica', 'Se reduce a la mitad', 'No cambia', 'Se cuadruplica'],
        a: 0,
        e: 'v_d = μE con μ = qτ/m*. Duplicar τ duplica μ y la deriva.'
      },
      {
        t: 'Observa',
        q: 'Sigue al electrón rojo. Comparada con v_d, su velocidad típica es…',
        o: ['Mucho mayor', 'Igual', 'Mucho menor', 'Cero'],
        a: 0,
        e: 'El movimiento térmico es rápido y en direcciones al azar; la deriva es un corrimiento pequeño sobre ese zigzag.'
      },
      {
        t: 'Observa',
        q: 'En difusión, si el ancho del pulso es σ a los 4 s, ¿cuánto vale a los 16 s?',
        o: ['σ', '2σ', '4σ', '16σ'],
        a: 1,
        e: 'σ² = 2Dt, así que σ ∝ √t: cuatro veces más tiempo, el doble de ancho.'
      },
      {
        t: 'Explica',
        q: 'En Haynes-Shockley, ¿cómo se obtiene la movilidad?',
        o: [
          'Del ancho de la señal',
          'De la distancia, el campo y el tiempo de llegada: μ = d/(E·t)',
          'De la altura del pico',
          'De la temperatura'
        ],
        a: 1,
        e: 'El centro del pulso viaja a v_d = μE: midiendo cuándo llega a una distancia d, μ = d/(E·t). El ancho da D.'
      }
    ],
    union: [
      {
        t: 'Predice',
        q: 'Al unir las piezas, ¿todos los electrones del lado n pasan al lado p?',
        o: [
          'Sí, hasta igualar concentraciones',
          'No: el campo de los iones descubiertos frena la difusión',
          'Ninguno pasa',
          'Pasan y regresan sin dejar carga'
        ],
        a: 1,
        e: 'Cada portador que cruza deja un ion sin compensar. El campo de esos iones empuja de regreso hasta equilibrar la difusión.'
      },
      {
        t: 'Observa',
        q: 'Después de unir, ¿qué signo tiene la carga neta del lado p junto a la unión?',
        o: ['Positiva', 'Negativa', 'Cero', 'Cambia al azar'],
        a: 1,
        e: 'Los huecos se fueron y quedaron iones de boro negativos fijos.'
      },
      {
        t: 'Observa',
        q: 'En una unión p⁺n, la zona de agotamiento se extiende principalmente…',
        o: [
          'Hacia el lado p⁺',
          'Hacia el lado n, el menos dopado',
          'Igual hacia ambos lados',
          'Fuera del dispositivo'
        ],
        a: 1,
        e: 'x_n N_D = x_p N_A: del lado menos dopado se necesita más distancia para juntar la misma carga.'
      },
      {
        t: 'Explica',
        q: 'En polarización inversa la barrera es más alta y el campo más fuerte, pero la corriente es casi cero. ¿Por qué?',
        o: [
          'Porque no hay campo',
          'Porque solo cruzan los pocos minoritarios generados térmicamente',
          'Porque los electrones se detienen',
          'Porque la resistencia es cero'
        ],
        a: 1,
        e: 'Los mayoritarios no pueden superar la barrera; el campo solo arrastra minoritarios, que son muy escasos.'
      },
      {
        t: 'Observa',
        q: 'En directa, ¿cuánto hay que subir el voltaje para multiplicar la corriente por 10 (diodo ideal, 300 K)?',
        o: ['6 mV', '60 mV', '0.6 V', '6 V'],
        a: 1,
        e: 'I ∝ e^{qV/kT}: ΔV = (kT/q) ln 10 ≈ 59.5 mV por década.'
      }
    ],
    luz: [
      {
        t: 'Predice',
        q: '¿Un detector de silicio (E_g = 1.12 eV) responde al infrarrojo de 1310 nm de las fibras ópticas?',
        o: [
          'Sí, absorbe todo',
          'No: el fotón tiene 0.95 eV, menos que el gap',
          'Solo si se calienta',
          'Sí, pero solo a la mitad'
        ],
        a: 1,
        e: 'E = 1240/1310 ≈ 0.95 eV < 1.12 eV. Por eso las telecomunicaciones usan detectores de Ge o InGaAs.'
      },
      {
        t: 'Observa',
        q: 'En silicio, ¿qué luz penetra más: azul (450 nm) o infrarroja (1000 nm)?',
        o: ['La azul', 'La infrarroja', 'Igual', 'Ninguna penetra'],
        a: 1,
        e: 'Cerca del gap el silicio absorbe débilmente (gap indirecto): la luz de 1000 nm penetra cientos de micras, la azul menos de una.'
      },
      {
        t: 'Observa',
        q: 'En modo LED, ¿qué determina el color?',
        o: ['La corriente', 'El gap del material', 'El tamaño del encapsulado', 'La temperatura únicamente'],
        a: 1,
        e: 'El fotón sale con energía cercana a E_g: λ ≈ 1240/E_g nm.'
      },
      {
        t: 'Explica',
        q: '¿Por qué casi no existen LED de silicio?',
        o: [
          'El silicio es transparente',
          'Por su gap indirecto: la recombinación produce sobre todo calor',
          'Porque el silicio no se puede dopar',
          'Porque su gap es demasiado grande'
        ],
        a: 1,
        e: 'En un gap indirecto el electrón necesita un fonón para recombinar emitiendo luz; casi siempre la energía se va en calor.'
      }
    ]
  };

  /* ---------- problemas con datos al azar ---------- */
  const SIa = { Si: [5.431, 28.09], Ge: [5.658, 72.63], C: [3.567, 12.01] };
  const NAME = { Si: 'silicio', Ge: 'germanio', C: 'diamante' };
  const P = {
    cristal: [
      () => {
        const m = pick(['Si', 'Ge', 'C']),
          a = SIa[m][0],
          ans = 8 / (a * 1e-8) ** 3;
        return {
          q: `El ${NAME[m]} tiene la estructura del diamante con constante de red a = ${a} Å. Calcula la densidad de átomos.`,
          u: 'átomos/cm³',
          ans,
          hint: 'Hay 8 átomos por celda cúbica de volumen a³. Convierte Å a cm (1 Å = 10⁻⁸ cm).',
          sol: `n = 8/a³ = 8 / (${a}×10⁻⁸ cm)³ = ${S(ans)} cm⁻³`
        };
      },
      () => {
        const m = pick(['Si', 'Ge', 'C']),
          a = SIa[m][0],
          ans = (Math.sqrt(3) * a) / 4;
        return {
          q: `Con a = ${a} Å (${NAME[m]}), calcula la distancia entre átomos vecinos más cercanos.`,
          u: 'Å',
          ans,
          hint: 'Los vecinos están en (0,0,0) y (¼,¼,¼)a: la distancia es un cuarto de la diagonal del cubo.',
          sol: `d = √3·a/4 = 1.732 × ${a} / 4 = ${ans.toFixed(3)} Å`
        };
      },
      () => {
        const m = pick(['Si', 'Ge']),
          [a, M] = SIa[m],
          ans = ((8 / (a * 1e-8) ** 3) * M) / 6.022e23;
        return {
          q: `Calcula la densidad de masa del ${NAME[m]}: a = ${a} Å, masa molar ${M} g/mol, N_A = 6.022×10²³ mol⁻¹.`,
          u: 'g/cm³',
          ans,
          hint: 'Primero la densidad de átomos 8/a³; luego multiplica por la masa de un átomo, M/N_A.',
          sol: `n = 8/a³ = ${S(8 / (a * 1e-8) ** 3)} cm⁻³; ρ = n·M/N_A = ${ans.toFixed(3)} g/cm³`
        };
      }
    ],
    bandas: [
      () => {
        const E = rnd(0.5, 3.5, 2),
          ans = C.hc / E;
        return {
          q: `Un semiconductor tiene E_g = ${E} eV. ¿Cuál es la longitud de onda de un fotón con exactamente esa energía?`,
          u: 'nm',
          ans,
          hint: 'λ = hc/E, con hc ≈ 1240 eV·nm.',
          sol: `λ = 1240 / ${E} = ${ans.toFixed(0)} nm`
        };
      },
      () => {
        const l = Math.round(rnd(400, 950, 0) / 5) * 5,
          ans = C.hc / l;
        return {
          q: `Un LED emite con pico en ${l} nm. Estima el gap del material.`,
          u: 'eV',
          ans,
          hint: 'El fotón sale con energía cercana al gap: E_g ≈ hc/λ.',
          sol: `E_g ≈ 1240 / ${l} = ${ans.toFixed(3)} eV`
        };
      },
      () => {
        const D = rnd(6, 10, 1),
          t = rnd(0.8, 1.9, 2),
          ans = D - 4 * t;
        return {
          q: `En un modelo de enlace fuerte, dos niveles atómicos están separados ${D} eV y el acoplamiento entre vecinos es t = ${t} eV. ¿Cuánto vale el gap del cristal (N → ∞)?`,
          u: 'eV',
          ans,
          hint: 'Cada banda tiene ancho 4t centrado en su nivel atómico, así que cada borde avanza 2t hacia el centro.',
          sol: `E_g = Δ − 4t = ${D} − 4(${t}) = ${ans.toFixed(2)} eV${ans < 0 ? ' (negativo: las bandas se traslapan, es un metal)' : ''}`,
          tolA: 0.01
        };
      }
    ],
    red: [
      () => {
        const N = pow(),
          ans = 5e22 / N;
        return {
          q: `Un silicio tiene N_D = ${S(N)} cm⁻³. Si hay 5×10²² átomos/cm³, ¿uno de cada cuántos átomos es fósforo?`,
          u: 'átomos',
          ans,
          hint: 'Divide la densidad de átomos entre la de impurezas.',
          sol: `5×10²² / ${S(N)} = ${S(ans)}`
        };
      },
      () => {
        const m = rnd(0.1, 0.4, 2),
          e = rnd(10, 16, 1),
          ans = ((13.6 * m) / (e * e)) * 1000;
        return {
          q: `Modelo hidrogenoide del donador: masa efectiva m* = ${m} m₀ y ε_r = ${e}. Estima la energía de ionización.`,
          u: 'meV',
          ans,
          hint: 'E_d = 13.6 eV × (m*/m₀)/ε_r².',
          sol: `E_d = 13.6 × ${m} / ${e}² eV = ${ans.toFixed(1)} meV`
        };
      },
      () => {
        const m = rnd(0.1, 0.4, 2),
          e = rnd(10, 16, 1),
          ans = (0.529 * e) / m;
        return {
          q: `Con m* = ${m} m₀ y ε_r = ${e}, estima el radio de la órbita del electrón del donador.`,
          u: 'Å',
          ans,
          hint: 'a_d = a₀ ε_r /(m*/m₀), con a₀ = 0.529 Å.',
          sol: `a_d = 0.529 × ${e} / ${m} = ${ans.toFixed(1)} Å, unas ${(ans / 5.43).toFixed(0)} constantes de red del silicio`
        };
      }
    ],
    estadistica: [
      () => {
        const T = pick([200, 300, 400, 500]),
          d = rnd(0.05, 0.25, 2),
          k = C.kB * T,
          ans = 1 / (Math.exp(d / k) + 1);
        return {
          q: `A T = ${T} K, ¿cuál es la probabilidad de que esté ocupado un estado ${d} eV arriba del nivel de Fermi?`,
          u: '',
          ans,
          hint: 'f(E) = 1/(1 + e^{(E−E_F)/kT}), con k = 8.617×10⁻⁵ eV/K.',
          sol: `kT = ${k.toFixed(4)} eV; f = 1/(1 + e^{${(d / k).toFixed(2)}}) = ${S(ans, 3)}`
        };
      },
      () => {
        const T = pick([250, 300, 350, 400]),
          k = C.kB * T,
          ans = k * Math.log(99);
        return {
          q: `A ${T} K, ¿qué tan arriba de E_F debe estar un estado para que su probabilidad de ocupación sea 1 %?`,
          u: 'eV',
          ans,
          hint: 'Despeja de f = 0.01: e^{(E−E_F)/kT} = 99.',
          sol: `E − E_F = kT ln 99 = ${k.toFixed(4)} × 4.595 = ${ans.toFixed(4)} eV`
        };
      },
      () => {
        const n = pick([2, 3, 4, 5]),
          ans = (Math.exp(-n) / (1 / (Math.exp(n) + 1)) - 1) * 100;
        return {
          q: `Para E − E_F = ${n}kT, ¿en qué porcentaje sobrestima la aproximación de Boltzmann a la ocupación de Fermi-Dirac?`,
          u: '%',
          ans,
          hint: 'Calcula f_FD = 1/(e^n + 1) y f_MB = e^{−n}; compara.',
          sol: `f_FD = ${(1 / (Math.exp(n) + 1)).toFixed(5)}, f_MB = ${Math.exp(-n).toFixed(5)}; error = ${ans.toFixed(2)} %`
        };
      }
    ],
    portadores: [
      () => {
        const N = pow(),
          ans = Si.ni300 ** 2 / N;
        return {
          q: `Silicio a 300 K con N_D = ${S(N)} cm⁻³ (ionización completa) y n_i = 1.5×10¹⁰ cm⁻³. Calcula la concentración de huecos.`,
          u: 'cm⁻³',
          ans,
          hint: 'Como N_D ≫ n_i, n ≈ N_D; usa la ley de acción de masas.',
          sol: `n ≈ ${S(N)}; p = n_i²/n = 2.25×10²⁰/${S(N)} = ${S(ans)} cm⁻³`
        };
      },
      () => {
        const N = pow(),
          ans = kT * Math.log(N / Si.ni300);
        return {
          q: `Con N_D = ${S(N)} cm⁻³, n_i = 1.5×10¹⁰ cm⁻³ y kT = 0.02585 eV, ¿cuánto está E_F arriba de E_i?`,
          u: 'eV',
          ans,
          hint: 'E_F − E_i = kT ln(n/n_i).',
          sol: `E_F − E_i = 0.02585 × ln(${S(N / 1.5e10)}) = ${ans.toFixed(3)} eV`
        };
      },
      () => {
        const E = rnd(0.6, 1.5, 2),
          ans = Math.sqrt(Si.Nc * Si.Nv) * Math.exp(-E / (2 * kT));
        return {
          q: `Un semiconductor a 300 K tiene N_C = 2.8×10¹⁹ cm⁻³, N_V = 1.04×10¹⁹ cm⁻³ y E_g = ${E} eV. Calcula n_i.`,
          u: 'cm⁻³',
          ans,
          hint: 'n_i = √(N_C N_V) e^{−E_g/2kT}, con kT = 0.02585 eV.',
          sol: `√(N_C N_V) = 1.71×10¹⁹; E_g/2kT = ${(E / (2 * kT)).toFixed(2)}; n_i = ${S(ans)} cm⁻³`,
          tol: 0.05
        };
      }
    ],
    transporte: [
      () => {
        const mu = pick([480, 1350, 3900, 8500]),
          E = pick([10, 50, 100, 500]),
          ans = mu * E;
        return {
          q: `Portadores con movilidad μ = ${mu} cm²/V·s en un campo de ${E} V/cm. ¿Cuál es su velocidad de deriva?`,
          u: 'cm/s',
          ans,
          hint: 'v_d = μE.',
          sol: `v_d = ${mu} × ${E} = ${S(ans)} cm/s`
        };
      },
      () => {
        const N = pow(),
          ans = 1 / (C.q * N * 1350);
        return {
          q: `Silicio tipo n con N_D = ${S(N)} cm⁻³ y μ_n = 1350 cm²/V·s. Calcula la resistividad (desprecia los huecos).`,
          u: 'Ω·cm',
          ans,
          hint: 'σ = q n μ_n y ρ = 1/σ, con q = 1.602×10⁻¹⁹ C.',
          sol: `σ = 1.602×10⁻¹⁹ × ${S(N)} × 1350 = ${S(1 / ans)} S/cm; ρ = ${S(ans, 3)} Ω·cm`
        };
      },
      () => {
        const mu = pick([480, 1350, 3900, 8500]),
          ans = mu * kT;
        return {
          q: `A 300 K, portadores con μ = ${mu} cm²/V·s. Usa la relación de Einstein para calcular su coeficiente de difusión.`,
          u: 'cm²/s',
          ans,
          hint: 'D = μ kT/q, con kT/q = 0.02585 V.',
          sol: `D = ${mu} × 0.02585 = ${ans.toFixed(1)} cm²/s`
        };
      }
    ],
    union: [
      () => {
        const NA = pow(),
          ND = pow(),
          ans = kT * Math.log((NA * ND) / Si.ni300 ** 2);
        return {
          q: `Unión de silicio a 300 K con N_A = ${S(NA)} cm⁻³ y N_D = ${S(ND)} cm⁻³ (n_i = 1.5×10¹⁰ cm⁻³). Calcula el potencial de contacto.`,
          u: 'V',
          ans,
          hint: 'V_bi = (kT/q) ln(N_A N_D / n_i²).',
          sol: `V_bi = 0.02585 × ln(${S((NA * ND) / 2.25e20)}) = ${ans.toFixed(3)} V`
        };
      },
      () => {
        const NA = pow(),
          ND = pow(),
          Vbi = kT * Math.log((NA * ND) / 2.25e20),
          eps = Si.eps * C.eps0,
          ans = Math.sqrt(((2 * eps * Vbi) / C.q) * (1 / NA + 1 / ND)) * 1e4;
        return {
          q: `Para la unión con N_A = ${S(NA)} y N_D = ${S(ND)} cm⁻³, V_bi = ${Vbi.toFixed(3)} V, ε_s = 11.7 ε₀ (ε₀ = 8.854×10⁻¹⁴ F/cm). Calcula el ancho de agotamiento sin voltaje aplicado.`,
          u: 'µm',
          ans,
          hint: 'W = √[2ε_s V_bi/q · (1/N_A + 1/N_D)]; el resultado sale en cm, conviértelo a µm.',
          sol: `W = √[2(1.036×10⁻¹²)(${Vbi.toFixed(3)})/1.602×10⁻¹⁹ × (${S(1 / NA + 1 / ND)})] = ${ans.toFixed(3)} µm`
        };
      },
      () => {
        const f = pick([2, 10, 100, 1000]),
          ans = kT * Math.log(f) * 1000;
        return {
          q: `En un diodo ideal a 300 K en directa, ¿cuántos milivolts hay que aumentar el voltaje para multiplicar la corriente por ${f}?`,
          u: 'mV',
          ans,
          hint: 'En directa I ≈ I_s e^{qV/kT}; despeja ΔV de I₂/I₁ = e^{qΔV/kT}.',
          sol: `ΔV = (kT/q) ln ${f} = 25.85 mV × ${Math.log(f).toFixed(3)} = ${ans.toFixed(1)} mV`
        };
      }
    ],
    luz: [
      () => {
        const m = pick([
            ['germanio', 0.66],
            ['silicio', 1.12],
            ['GaAs', 1.42],
            ['GaN', 3.4],
            ['InP', 1.34]
          ]),
          ans = C.hc / m[1];
        return {
          q: `¿Cuál es la longitud de onda de corte de un fotodetector de ${m[0]} (E_g = ${m[1]} eV)?`,
          u: 'nm',
          ans,
          hint: 'Solo se absorben fotones con E ≥ E_g, es decir, con λ ≤ hc/E_g.',
          sol: `λ_c = 1240 / ${m[1]} = ${ans.toFixed(0)} nm`
        };
      },
      () => {
        const a = pick([1e3, 3e3, 1e4, 5e4]),
          d = pick([1, 2, 5, 10, 20]),
          ans = (1 - Math.exp(-a * d * 1e-4)) * 100;
        return {
          q: `Un material tiene coeficiente de absorción α = ${S(a)} cm⁻¹. ¿Qué porcentaje de la luz absorbe una capa de ${d} µm?`,
          u: '%',
          ans,
          hint: 'I(x) = I₀ e^{−αx}; lo absorbido es 1 − e^{−αd}. Pasa d a cm.',
          sol: `αd = ${S(a)} × ${d}×10⁻⁴ = ${(a * d * 1e-4).toFixed(2)}; absorbido = 1 − e^{−${(a * d * 1e-4).toFixed(2)}} = ${ans.toFixed(1)} %`,
          tolA: 0.5
        };
      },
      () => {
        const l = pick([450, 650, 850, 1310, 1550]),
          eta = pick([0.6, 0.7, 0.8, 0.9]),
          P = pick([0.5, 1, 2, 5]),
          ans = ((eta * l) / C.hc) * P;
        return {
          q: `Un fotodiodo con eficiencia cuántica ${eta} recibe ${P} mW de luz de ${l} nm. ¿Qué fotocorriente produce?`,
          u: 'mA',
          ans,
          hint: 'Fotones por segundo = P/(hc/λ); cada uno da η electrones. Equivale a R = ηλ/1240 A/W con λ en nm.',
          sol: `R = ${eta} × ${l}/1240 = ${((eta * l) / 1240).toFixed(3)} A/W; I = R·P = ${ans.toFixed(3)} mA`
        };
      }
    ]
  };

  /* ---------- estaciones nuevas ---------- */
  Object.assign(Q, {
    cuantica: [
      {
        t: 'Predice',
        q: 'Iluminas zinc (φ = 4.3 eV) con luz roja de 650 nm muy intensa. ¿Salen electrones?',
        o: [
          'Sí, muchos, porque la luz es intensa',
          'No: cada fotón tiene 1.9 eV, menos que φ',
          'Sí, pero lentos',
          'Solo si se calienta el metal'
        ],
        a: 1,
        e: 'La energía llega en fotones de hf = 1240/650 ≈ 1.9 eV. Ningún fotón alcanza los 4.3 eV necesarios; más intensidad solo significa más fotones igual de débiles.'
      },
      {
        t: 'Observa',
        q: 'Con sodio y luz de 300 nm, subes la intensidad. ¿Qué cambia?',
        o: [
          'La energía máxima de los electrones',
          'La corriente, pero no el voltaje de frenado',
          'Nada',
          'La función trabajo'
        ],
        a: 1,
        e: 'Más fotones arrancan más electrones (más corriente), pero cada uno sale con la misma energía máxima hf − φ: el voltaje de frenado no cambia.'
      },
      {
        t: 'Explica',
        q: 'Al graficar el voltaje de frenado contra la frecuencia, ¿qué es la pendiente?',
        o: ['La función trabajo', 'La constante h/e', 'La carga del electrón', 'La intensidad'],
        a: 1,
        e: 'eV₀ = hf − φ, así que V₀ = (h/e)f − φ/e. Millikan midió así h en 1916.'
      },
      {
        t: 'Observa',
        q: 'En el átomo de hidrógeno, ¿qué serie de transiciones produce líneas visibles?',
        o: ['Lyman (hasta n = 1)', 'Balmer (hasta n = 2)', 'Paschen (hasta n = 3)', 'Ninguna'],
        a: 1,
        e: 'Las transiciones que terminan en n = 2 liberan entre 1.9 y 3.4 eV: rojo (656 nm), turquesa, azul y violeta.'
      },
      {
        t: 'Observa',
        q: 'Si el ancho del pozo se reduce a la mitad, la energía del estado base…',
        o: ['Se reduce a la mitad', 'Se duplica', 'Se cuadruplica', 'No cambia'],
        a: 2,
        e: 'E₁ ∝ 1/L². Por eso los puntos cuánticos más pequeños emiten luz más azul.'
      },
      {
        t: 'Explica',
        q: 'Si duplicas el ancho de una barrera, la probabilidad de atravesarla por efecto túnel…',
        o: [
          'Se reduce a la mitad',
          'Se reduce de forma exponencial, muchísimo más que a la mitad',
          'Se duplica',
          'No cambia'
        ],
        a: 1,
        e: 'T ≈ e^{−2κa}: duplicar a eleva al cuadrado un número pequeño. Si T era 10⁻³, pasa a cerca de 10⁻⁶.'
      }
    ],
    diodos: [
      {
        t: 'Predice',
        q: 'Un rectificador de media onda sin filtro, con entrada senoidal de 12 V pico. ¿Cómo es la salida?',
        o: [
          'Una senoidal completa',
          'Solo los semiciclos positivos, con pico cerca de 11.3 V',
          'Un voltaje constante de 12 V',
          'Solo los semiciclos negativos'
        ],
        a: 1,
        e: 'El diodo conduce solo cuando la entrada supera unos 0.7 V; la salida son "jorobas" positivas con pico Vp − 0.7 V.'
      },
      {
        t: 'Observa',
        q: 'Activa el capacitor de filtro y auméntalo. ¿Qué pasa con el rizo?',
        o: ['Aumenta', 'Disminuye', 'No cambia', 'Desaparece la salida'],
        a: 1,
        e: 'Un capacitor mayor se descarga menos entre picos: V_r ≈ V_p/(f R C).'
      },
      {
        t: 'Explica',
        q: 'Con el mismo capacitor, ¿por qué el rizo de onda completa es menor que el de media onda?',
        o: [
          'Porque usa diodos más rápidos',
          'Porque el capacitor se recarga el doble de veces por segundo',
          'Porque el voltaje pico es mayor',
          'Porque no hay caída en los diodos'
        ],
        a: 1,
        e: 'La onda completa aprovecha ambos semiciclos: el rizo tiene 120 Hz y el capacitor solo se descarga la mitad del tiempo.'
      },
      {
        t: 'Observa',
        q: 'En un diodo Zener de 5.1 V, ¿qué mecanismo causa la ruptura?',
        o: [
          'Avalancha por impacto',
          'Efecto túnel de banda a banda',
          'Fusión del silicio',
          'Emisión termoiónica'
        ],
        a: 1,
        e: 'Con dopado muy alto la zona de agotamiento mide decenas de nanómetros y el campo supera 10⁶ V/cm: los electrones de la banda de valencia del lado p atraviesan por túnel hasta la de conducción del lado n.'
      },
      {
        t: 'Explica',
        q: '¿Por qué un diodo Schottky enciende con menos voltaje que uno PN de silicio?',
        o: [
          'Porque su barrera φ_B es menor y conduce con portadores mayoritarios',
          'Porque es más grande',
          'Porque no tiene zona de agotamiento',
          'Porque usa germanio'
        ],
        a: 0,
        e: 'La corriente la llevan electrones que saltan la barrera metal-semiconductor (emisión termoiónica); con φ_B de 0.5 a 0.8 eV basta con 0.2 a 0.4 V. Además no almacena minoritarios, por eso conmuta rápido.'
      },
      {
        t: 'Observa',
        q: 'Al aumentar la polarización inversa de la unión, la capacitancia…',
        o: ['Aumenta', 'Disminuye, porque W crece', 'No cambia', 'Se vuelve negativa'],
        a: 1,
        e: 'C = εA/W y W crece como √(V_bi + V_R): las "placas" se separan.'
      }
    ],
    bjt: [
      {
        t: 'Predice',
        q: '¿Por qué la base de un BJT se fabrica muy delgada?',
        o: [
          'Para que sea barata',
          'Para que los electrones la crucen antes de recombinarse',
          'Para que conduzca mejor el calor',
          'Para que su voltaje sea menor'
        ],
        a: 1,
        e: 'Si W_B ≪ L_n, casi todos los electrones inyectados por el emisor llegan al colector; los pocos que se recombinan forman la corriente de base.'
      },
      {
        t: 'Observa',
        q: 'Aumenta el ancho de la base de 0.5 a 3 µm. ¿Qué le pasa a β?',
        o: ['Aumenta', 'Disminuye mucho', 'No cambia', 'Se vuelve negativa'],
        a: 1,
        e: 'Más electrones se recombinan en una base gruesa; la corriente de base crece y β = I_C/I_B cae de unos 180 a unos 20.'
      },
      {
        t: 'Observa',
        q: 'Con V_CC = 12 V y R_C = 5 kΩ, sube I_B hasta 60 µA. ¿En qué región queda el transistor?',
        o: ['Corte', 'Activa', 'Saturación', 'Ruptura'],
        a: 2,
        e: 'β I_B pediría más de 10 mA, pero la resistencia solo permite unos 2.4 mA. V_CE cae a unos 0.2 V y ambas uniones quedan en directa.'
      },
      {
        t: 'Explica',
        q: 'En la región activa, ¿cómo están polarizadas las uniones?',
        o: [
          'Ambas en directa',
          'Base-emisor en directa y base-colector en inversa',
          'Ambas en inversa',
          'Base-emisor en inversa y base-colector en directa'
        ],
        a: 1,
        e: 'La unión de emisor inyecta electrones a la base; la de colector, en inversa, tiene un campo que los recoge.'
      },
      {
        t: 'Explica',
        q: 'Si β = 100 e I_B = 50 µA en la región activa, ¿cuánto vale I_E?',
        o: ['5 mA', '5.05 mA', '50 µA', '4.95 mA'],
        a: 1,
        e: 'I_C = β I_B = 5 mA e I_E = I_C + I_B = 5.05 mA.'
      }
    ],
    digital: [
      {
        t: 'Predice',
        q: 'Con la entrada quieta en 0 V, ¿cuánta corriente toma el inversor CMOS de la fuente?',
        o: ['La máxima', 'Prácticamente ninguna', 'La mitad de la máxima', 'Depende de la salida'],
        a: 1,
        e: 'Con 0 V el nMOS está apagado: no hay camino de V_DD a tierra. En reposo, CMOS casi no consume.'
      },
      {
        t: 'Observa',
        q: '¿En qué tramo de la entrada conducen el pMOS y el nMOS a la vez?',
        o: ['Cerca de 0 V', 'Cerca de 1 V', 'Entre V_T y V_DD − V_T, alrededor de la mitad', 'Nunca'],
        a: 2,
        e: 'Entre 0.35 y 0.65 V los dos están encendidos: ahí aparece la corriente de corto circuito, el pico sombreado.'
      },
      {
        t: 'Observa',
        q: 'En la compuerta NAND, ¿con qué entradas la salida es 0?',
        o: ['A = 0 y B = 0', 'Solo con A = 1 y B = 1', 'Con A = 1 o con B = 1', 'Nunca'],
        a: 1,
        e: 'Los nMOS están en serie: solo conectan la salida a tierra si los dos conducen.'
      },
      {
        t: 'Explica',
        q: 'Si V_DD baja de 1.2 V a 0.8 V con la misma frecuencia y capacitancia, la potencia dinámica…',
        o: ['Baja a 2/3', 'Baja a menos de la mitad (≈ 44 %)', 'No cambia', 'Sube'],
        a: 1,
        e: 'P ∝ V_DD²: (0.8/1.2)² = 0.44.'
      },
      {
        t: 'Explica',
        q: '¿Por qué un sumador de acarreo en cascada se vuelve lento con muchos bits?',
        o: [
          'Porque usa más voltaje',
          'Porque cada bit espera el acarreo del anterior',
          'Porque los transistores se calientan',
          'Porque la suma binaria es inexacta'
        ],
        a: 1,
        e: 'El acarreo atraviesa todos los bloques en secuencia; el tiempo crece con el número de bits.'
      }
    ],
    fet: [
      {
        t: 'Predice',
        q: 'Un MOSFET de enriquecimiento con V_GS = 0. ¿Conduce?',
        o: ['Sí, al máximo', 'No: todavía no hay canal', 'Solo si V_DS es negativo', 'Conduce la mitad'],
        a: 1,
        e: 'Entre fuente y drenaje solo hay sustrato p: dos uniones espalda con espalda. El canal se crea al superar V_T.'
      },
      {
        t: 'Observa',
        q: 'Con V_GS fijo arriba de V_T, aumentas V_DS. ¿Qué hace I_D?',
        o: ['Crece sin límite', 'Crece y luego casi se estabiliza', 'Disminuye', 'Es siempre cero'],
        a: 1,
        e: 'Al principio el canal es una resistencia. Cuando V_DS alcanza V_GS − V_T el canal se estrangula junto al drenaje y la corriente se satura.'
      },
      {
        t: 'Observa',
        q: '¿Cuáles conducen con V_GS = 0?',
        o: [
          'Solo el MOSFET de enriquecimiento',
          'El JFET y el MOSFET de empobrecimiento',
          'Ninguno',
          'Todos'
        ],
        a: 1,
        e: 'Ambos tienen un canal de fábrica: son "normalmente encendidos". El de enriquecimiento es "normalmente apagado".'
      },
      {
        t: 'Explica',
        q: '¿Por qué la compuerta de un MOSFET casi no toma corriente?',
        o: [
          'Porque es de metal',
          'Porque está aislada del canal por el óxido',
          'Porque V_GS es pequeño',
          'Porque el canal es tipo n'
        ],
        a: 1,
        e: 'El SiO₂ es un aislante: la compuerta forma un capacitor con el canal y en DC no circula corriente.'
      },
      {
        t: 'Explica',
        q: 'En saturación, si el sobrevoltaje V_GS − V_T se duplica, la corriente de drenaje…',
        o: ['Se duplica', 'Se cuadruplica', 'No cambia', 'Se reduce a la mitad'],
        a: 1,
        e: 'I_D = K(V_GS − V_T)², ley cuadrática.'
      }
    ]
  });
  Q.transporte.push({
    t: 'Observa',
    q: 'En "Portadores en exceso", si cuadruplicas el tiempo de vida τ, la longitud de difusión…',
    o: ['Se cuadruplica', 'Se duplica', 'No cambia', 'Se reduce a la mitad'],
    a: 1,
    e: 'L_D = √(Dτ): cuatro veces τ da el doble de L_D.'
  });
  Q.luz.push({
    t: 'Observa',
    q: 'En la celda solar, ¿en qué condición entrega la máxima potencia?',
    o: [
      'En cortocircuito',
      'En circuito abierto',
      'En un punto intermedio, en el "codo" de la curva I-V',
      'Con la carga más grande posible'
    ],
    a: 2,
    e: 'En cortocircuito V = 0 y en circuito abierto I = 0: en ambos casos P = 0. El máximo está donde la curva dobla, cerca de 0.5 V en silicio.'
  });
  const MET = [
    ['cesio', 2.1],
    ['sodio', 2.28],
    ['zinc', 4.3],
    ['cobre', 4.7]
  ];
  Object.assign(P, {
    cuantica: [
      () => {
        const m = pick(MET),
          lmax = Math.floor(C.hc / m[1]),
          l = Math.round(rnd(150, lmax - 20, 0) / 5) * 5,
          ans = C.hc / l - m[1];
        return {
          q: `Luz de ${l} nm ilumina ${m[0]} (φ = ${m[1]} eV). ¿Cuál es la energía cinética máxima de los electrones?`,
          u: 'eV',
          ans,
          hint: 'K_max = hf − φ, con hf = 1240/λ eV si λ está en nm.',
          sol: `hf = 1240/${l} = ${(1240 / l).toFixed(3)} eV; K_max = ${(1240 / l).toFixed(3)} − ${m[1]} = ${ans.toFixed(3)} eV`
        };
      },
      () => {
        const a = pick([3, 4, 5, 6]),
          b = 2,
          ans = C.hc / (13.6 / 4 - 13.6 / (a * a));
        return {
          q: `Un electrón del hidrógeno baja del nivel n = ${a} al n = ${b}. ¿Qué longitud de onda tiene el fotón emitido?`,
          u: 'nm',
          ans,
          hint: 'E_n = −13.6/n² eV; λ = 1240/ΔE.',
          sol: `ΔE = 13.6(1/4 − 1/${a * a}) = ${(13.6 / 4 - 13.6 / (a * a)).toFixed(3)} eV; λ = ${ans.toFixed(1)} nm`
        };
      },
      () => {
        const Lw = rnd(0.5, 3, 1),
          ans = 0.376 / (Lw * Lw);
        return {
          q: `Un electrón está confinado en un pozo infinito de ${Lw} nm de ancho. Calcula la energía de su estado base.`,
          u: 'eV',
          ans,
          hint: 'E₁ = h²/(8mL²) = 0.376 eV / (L en nm)².',
          sol: `E₁ = 0.376 / ${Lw}² = ${ans.toFixed(4)} eV`
        };
      }
    ],
    diodos: [
      () => {
        const Vp = pick([10, 12, 15, 17]),
          f = pick([60, 120]),
          C = pick([100, 220, 470, 1000]),
          ans = Vp / (f * 1000 * C * 1e-6);
        return {
          q: `Un rectificador con filtro entrega pico de ${Vp} V a una carga de 1 kΩ con un capacitor de ${C} µF. El rizo tiene ${f} Hz. Estima el voltaje de rizo pico a pico.`,
          u: 'V',
          ans,
          hint: 'V_r ≈ V_p/(f R C).',
          sol: `V_r ≈ ${Vp} / (${f} × 1000 × ${C}×10⁻⁶) = ${ans.toFixed(3)} V`
        };
      },
      () => {
        const Vs = pick([9, 12, 15]),
          R = pick([220, 330, 470]),
          RL = pick([1000, 2200, 4700]),
          ans = ((Vs - 5.1) / R - 5.1 / RL) * 1000;
        return {
          q: `Regulador Zener: fuente de ${Vs} V, resistencia en serie de ${R} Ω, Zener de 5.1 V y carga de ${RL} Ω. ¿Qué corriente circula por el Zener?`,
          u: 'mA',
          ans,
          hint: 'La corriente de la resistencia en serie se reparte entre el Zener y la carga, que tiene 5.1 V.',
          sol: `I_R = (${Vs} − 5.1)/${R} = ${(((Vs - 5.1) / R) * 1000).toFixed(2)} mA; I_L = 5.1/${RL} = ${((5.1 / RL) * 1000).toFixed(2)} mA; I_Z = ${ans.toFixed(2)} mA`
        };
      },
      () => {
        const ND = pick([1e15, 5e15, 1e16, 5e16]),
          VR = pick([1, 3, 5, 10]),
          Vbi = 0.85,
          epsS = Si.eps * C.eps0,
          ans = 1e-3 * Math.sqrt((C.q * epsS * ND) / (2 * (Vbi + VR))) * 1e12;
        return {
          q: `Unión p⁺n de silicio con N_D = ${S(ND)} cm⁻³, V_bi = 0.85 V, área 10⁻³ cm², polarizada con ${VR} V en inversa. Calcula su capacitancia (ε_s = 1.036×10⁻¹² F/cm).`,
          u: 'pF',
          ans,
          hint: 'C = A√(qε_sN_D / 2(V_bi + V_R)).',
          sol: `C = 10⁻³ × √(1.602×10⁻¹⁹ × 1.036×10⁻¹² × ${S(ND)} / (2 × ${(Vbi + VR).toFixed(2)})) = ${ans.toFixed(1)} pF`
        };
      }
    ],
    bjt: [
      () => {
        const b = pick([80, 100, 150, 200]),
          ib = pick([10, 20, 30, 40, 50]),
          ans = ((b + 1) * ib) / 1000;
        return {
          q: `Un BJT en región activa tiene β = ${b} e I_B = ${ib} µA. Calcula la corriente de emisor.`,
          u: 'mA',
          ans,
          hint: 'I_C = βI_B e I_E = I_C + I_B.',
          sol: `I_C = ${b} × ${ib} µA = ${((b * ib) / 1000).toFixed(2)} mA; I_E = ${ans.toFixed(3)} mA`
        };
      },
      () => {
        const b = 100,
          ib = pick([10, 15, 20, 25]),
          VCC = pick([10, 12, 15]),
          RC = pick([1, 1.5, 2, 2.2]),
          ic = (b * ib) / 1000,
          ans = VCC - ic * RC;
        return {
          q: `Emisor común: V_CC = ${VCC} V, R_C = ${RC} kΩ, β = ${b}, I_B = ${ib} µA. Calcula V_CE (supón región activa).`,
          u: 'V',
          ans,
          hint: 'V_CE = V_CC − I_C R_C, con I_C = βI_B. Si sale menor que 0.2 V, el transistor estaría saturado.',
          sol: `I_C = ${ic.toFixed(2)} mA; V_CE = ${VCC} − ${ic.toFixed(2)} × ${RC} = ${ans.toFixed(2)} V`
        };
      },
      () => {
        const ic = pick([0.5, 1, 2, 5]),
          ans = ic / kT;
        return {
          q: `Un BJT opera con I_C = ${ic} mA a 300 K. ¿Cuál es su transconductancia?`,
          u: 'mA/V',
          ans,
          hint: 'g_m = I_C/V_T, con V_T = 25.85 mV.',
          sol: `g_m = ${ic} mA / 0.02585 V = ${ans.toFixed(1)} mA/V`
        };
      }
    ],
    digital: [
      () => {
        const C = pick([1, 2, 5]),
          V = pick([0.7, 0.8, 1.0]),
          f = pick([1, 2, 3]),
          al = pick([0.1, 0.15, 0.2]),
          ans = al * C * 1e-9 * V * V * f * 1e9;
        return {
          q: `Un chip tiene una capacitancia conmutada total de ${C} nF, V_DD = ${V} V, reloj de ${f} GHz y factor de actividad α = ${al}. Calcula la potencia dinámica.`,
          u: 'W',
          ans,
          hint: 'P = α C V_DD² f.',
          sol: `P = ${al} × ${C}×10⁻⁹ × ${V}² × ${f}×10⁹ = ${ans.toFixed(3)} W`
        };
      },
      () => {
        const n = pick([8, 16, 32, 64]),
          t = pick([10, 15, 20]),
          ans = n * 2 * t;
        return {
          q: `En un sumador de acarreo en cascada de ${n} bits, el acarreo tarda 2 retardos de compuerta en cruzar cada sumador completo, y cada retardo es de ${t} ps. ¿Cuánto tarda, en el peor caso, en estar lista la suma?`,
          u: 'ps',
          ans,
          hint: 'El peor caso es cuando el acarreo atraviesa todos los bits.',
          sol: `t = ${n} × 2 × ${t} ps = ${ans} ps`
        };
      }
    ],
    fet: [
      () => {
        const idss = pick([8, 10, 12]),
          vp = pick([-3, -4, -5]),
          vgs = -pick([0.5, 1, 1.5, 2]),
          ans = idss * (1 - vgs / vp) ** 2;
        return {
          q: `JFET de canal n con I_DSS = ${idss} mA y V_P = ${vp} V, en saturación con V_GS = ${vgs} V. Calcula I_D.`,
          u: 'mA',
          ans,
          hint: 'I_D = I_DSS(1 − V_GS/V_P)².',
          sol: `I_D = ${idss}(1 − ${vgs}/${vp})² = ${idss} × ${((1 - vgs / vp) ** 2).toFixed(4)} = ${ans.toFixed(3)} mA`
        };
      },
      () => {
        const K = pick([0.5, 1, 2]),
          vt = pick([1, 1.5, 2]),
          vgs = vt + pick([1, 1.5, 2, 3]),
          ans = K * (vgs - vt) ** 2;
        return {
          q: `MOSFET de enriquecimiento con K = ${K} mA/V² y V_T = ${vt} V, en saturación con V_GS = ${vgs} V. Calcula I_D.`,
          u: 'mA',
          ans,
          hint: 'I_D = K(V_GS − V_T)².',
          sol: `I_D = ${K} × (${vgs} − ${vt})² = ${ans.toFixed(3)} mA`
        };
      },
      () => {
        const K = 1,
          vt = 1.5,
          vgs = pick([3, 3.5, 4]),
          vds = pick([0.5, 1]),
          ans = K * (2 * (vgs - vt) * vds - vds * vds);
        return {
          q: `MOSFET con K = 1 mA/V², V_T = 1.5 V, V_GS = ${vgs} V y V_DS = ${vds} V. Decide la región y calcula I_D.`,
          u: 'mA',
          ans,
          hint: 'Compara V_DS con V_GS − V_T. En región óhmica, I_D = K[2(V_GS − V_T)V_DS − V_DS²].',
          sol: `V_GS − V_T = ${vgs - vt} V > V_DS: región óhmica. I_D = 2(${vgs - vt})(${vds}) − ${vds}² = ${ans.toFixed(3)} mA`
        };
      }
    ]
  });
  P.transporte.push(() => {
    const D = pick([12, 35, 100]),
      t = pick([1, 10, 100]),
      ans = Math.sqrt(D * t * 1e-6) * 1e4;
    return {
      q: `Portadores minoritarios con D = ${D} cm²/s y tiempo de vida τ = ${t} µs. Calcula su longitud de difusión.`,
      u: 'µm',
      ans,
      hint: 'L_D = √(Dτ); pasa τ a segundos y el resultado de cm a µm.',
      sol: `L_D = √(${D} × ${t}×10⁻⁶) cm = ${ans.toFixed(1)} µm`
    };
  });
  P.luz.push(() => {
    const IL = pick([2, 3, 3.5, 4]),
      I0 = pick([1e-10, 1e-11, 1e-12]),
      ans = kT * Math.log(IL / I0 + 1);
    return {
      q: `Una celda solar produce I_L = ${IL} A con I₀ = ${S(I0)} A a 300 K. Calcula su voltaje de circuito abierto.`,
      u: 'V',
      ans,
      hint: 'V_oc = (kT/q) ln(I_L/I₀ + 1).',
      sol: `V_oc = 0.02585 × ln(${S(IL / I0)}) = ${ans.toFixed(3)} V`
    };
  });

  Q.produccion = [
    {
      t: 'Predice',
      q: 'Sube la contaminación metálica y fabrica otra vez. ¿Qué parámetro esperas que falle más?',
      o: [
        'V_F a 10 mA',
        'La fuga I_R',
        'El voltaje de ruptura',
        'Ninguno: la contaminación no afecta lo eléctrico'
      ],
      a: 1,
      e: 'Los átomos metálicos crean trampas a mitad del gap que generan pares electrón-hueco en la zona de agotamiento: la corriente de fuga en inversa crece justo donde está la mancha.'
    },
    {
      t: 'Observa',
      q: 'Con los valores iniciales, ¿qué parámetro del 1N4148 casi nunca rechaza dados?',
      o: ['V_F', 'I_R', 'V_BR', 'La continuidad'],
      a: 0,
      e: 'V_F ≈ 0.7 V contra un límite de 1 V: hay muchas desviaciones estándar de margen (C_pk muy alto). La hoja de datos lo garantiza con holgura; los que deciden el rendimiento son la fuga, la ruptura y los defectos.'
    },
    {
      t: 'Observa',
      q: 'Sube el ruido del instrumento a 3 y activa "Mostrar la verdad". ¿Qué aparece?',
      o: [
        'Nada cambia',
        'Dados mal clasificados cerca de los límites',
        'Todos los dados fallan',
        'Los defectos desaparecen'
      ],
      a: 1,
      e: 'Un dado cuyo valor verdadero está cerca del límite puede medirse del otro lado: aparecen escapes (malos que pasan) y sobre-rechazo (buenos que se tiran).'
    },
    {
      t: 'Explica',
      q: '¿Para qué sirve la banda de guarda?',
      o: [
        'Para que pasen más dados',
        'Para que casi ningún dado malo llegue al cliente aunque el instrumento tenga ruido',
        'Para medir más rápido',
        'Para reducir la contaminación'
      ],
      a: 1,
      e: 'El límite de prueba se pone más estricto que el de la hoja de datos, unas desviaciones del instrumento adentro. Bajan los escapes, pero se tiran algunos dados buenos: es una decisión económica.'
    },
    {
      t: 'Explica',
      q: 'Al subir el gradiente del horno, ¿dónde se concentran los dados con V_BR bajo?',
      o: ['En el centro', 'En la orilla de la oblea', 'Al azar', 'En una línea diagonal'],
      a: 1,
      e: 'El dopado varía del centro a la orilla; donde hay más dopado la zona de agotamiento es más delgada y el campo de ruptura se alcanza con menos voltaje.'
    }
  ];
  P.produccion = [
    () => {
      const mu = pick([0.7, 0.72, 0.74]),
        sd = pick([0.01, 0.02, 0.05]),
        usl = 1.0,
        ans = (usl - mu) / (3 * sd);
      return {
        q: `En un lote de 1N4148, V_F a 10 mA tiene media ${mu} V y desviación estándar ${sd * 1000} mV. El límite de la hoja de datos es V_F ≤ 1 V. Calcula C_pk.`,
        u: '',
        ans,
        hint: 'Con solo límite superior, C_pk = (LSE − μ)/(3σ).',
        sol: `C_pk = (1 − ${mu})/(3 × ${sd}) = ${ans.toFixed(2)}`
      };
    },
    () => {
      const N = pick([300, 400, 500]),
        D = pick([10, 20, 40, 60]),
        ans = 100 * Math.exp(-D / N);
      return {
        q: `Caen ${D} partículas al azar sobre una oblea de ${N} dados. Si cada partícula mata al dado donde cae, ¿qué porcentaje de dados se espera que no tenga ningún defecto?`,
        u: '%',
        ans,
        hint: 'Con defectos al azar, el número por dado sigue una distribución de Poisson con media D/N: Y = e^{−D/N}.',
        sol: `Y = e^{−${D}/${N}} = ${(ans / 100).toFixed(4)}, es decir, ${ans.toFixed(1)} %`
      };
    },
    () => {
      const mu = pick([2.0, 2.1, 2.2]),
        sd = pick([0.15, 0.2, 0.3]),
        ans = Math.min(3.0 - mu, mu - 0.8) / (3 * sd);
      return {
        q: `El V_GS(th) de un lote de 2N7000 tiene media ${mu} V y desviación ${sd} V; la hoja de datos pide entre 0.8 y 3.0 V. Calcula C_pk.`,
        u: '',
        ans,
        hint: 'C_pk = mín[(LSE − μ)/3σ, (μ − LIE)/3σ]: cuenta el límite más cercano a la media.',
        sol: `(3.0 − ${mu})/(3 × ${sd}) = ${((3 - mu) / (3 * sd)).toFixed(2)}; (${mu} − 0.8)/(3 × ${sd}) = ${((mu - 0.8) / (3 * sd)).toFixed(2)}; C_pk = ${ans.toFixed(2)}`
      };
    }
  ];

  /* ---------- render ---------- */
  function quiz(k) {
    const el = L.$('#q-' + k);
    if (!el) return;
    const list = Q[k];
    el.innerHTML =
      list
        .map(
          (x, i) =>
            `<div class="q" data-i="${i}"><p><b>${x.t}.</b> ${F(x.q)}</p><div class="opts">${x.o.map((o, j) => `<button type="button" data-j="${j}">${F(o)}</button>`).join('')}</div><div class="fb" hidden></div></div>`
        )
        .join('') +
      `<div class="score"><span></span><button type="button" class="btn">Reintentar</button></div>`;
    // respuestas guardadas: al volver a la estación se ven contestadas, igual que las cuenta la bitácora
    const KEY = 'lab-quiz-' + k,
      saved = (() => {
        try {
          return JSON.parse(localStorage.getItem(KEY) || '{}');
        } catch (e) {
          return {};
        }
      })();
    const sc = el.querySelector('.score span'),
      done = {},
      picks = {};
    const upd = () => {
      const n = Object.keys(done).length,
        ok = Object.values(done).filter(Boolean).length;
      L.prog && L.prog(k, ok, n, list.length);
      sc.textContent = n
        ? `${ok} de ${n} correctas` +
          (n === list.length
            ? ok === n
              ? '. ¡Excelente!'
              : '. Revisa las explicaciones y vuelve a intentar.'
            : '')
        : `${list.length} preguntas`;
    };
    el.onclick = ev => {
      // se reemplaza (no se acumula) al reintentar
      const b = ev.target.closest('.opts button');
      if (b) {
        const qd = b.closest('.q'),
          i = +qd.dataset.i;
        if (i in done) return;
        answer(qd, i, +b.dataset.j);
        try {
          localStorage.setItem(KEY, JSON.stringify(picks));
        } catch (e) {}
        upd();
        return;
      }
      if (ev.target.closest('.score button')) {
        try {
          localStorage.removeItem(KEY);
        } catch (e) {}
        L.prog && L.prog(k, 0, 0, list.length, true);
        quiz(k);
      }
    };
    function answer(qd, i, j) {
      const x = list[i],
        ok = j === x.a;
      done[i] = ok;
      picks[i] = j;
      qd.querySelectorAll('.opts button').forEach((bb, jj) => {
        bb.disabled = true;
        if (jj === x.a) bb.className = 'ok';
        else if (jj === j) bb.className = 'no';
      });
      const fb = qd.querySelector('.fb');
      fb.hidden = false;
      fb.className = 'fb ' + (ok ? 'ok' : 'no');
      fb.innerHTML = `<b>${ok ? 'Correcto.' : 'No exactamente.'}</b> ${F(x.e)}`;
    }
    Object.entries(saved).forEach(([i, j]) => {
      const qd = el.querySelector(`.q[data-i="${i}"]`);
      if (qd && list[+i] && +j < list[+i].o.length) answer(qd, +i, +j);
    });
    upd();
  }
  function probs(k) {
    const el = L.$('#p-' + k);
    if (!el) return;
    el.innerHTML =
      `<p class="hint">Los datos cambian con "Otro problema". Escribe números como 2.5e15 o 2.5×10^15. Se aceptan respuestas dentro del 3 %.</p><div class="plist">` +
      P[k].map((_, i) => `<div class="prob" data-i="${i}"></div>`).join('') +
      '</div>';
    el.querySelectorAll('.prob').forEach(d => fill(k, d));
  }
  function fill(k, d) {
    const i = +d.dataset.i,
      x = P[k][i](),
      id = `pi-${k}-${i}`;
    d._x = x;
    d.innerHTML = `<p><b>Problema ${i + 1}.</b> ${F(x.q)}</p><div class="ans"><label for="${id}" class="vh">Respuesta</label><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="tu respuesta"><span>${F(x.u)}</span></div>
      <div class="row"><button type="button" class="btn main" data-a="chk">Revisar</button><button type="button" class="btn" data-a="hint">Pista</button><button type="button" class="btn" data-a="sol">Solución</button><button type="button" class="btn" data-a="new">Otro problema</button></div><div class="fb" hidden></div>`;
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('.prob button');
    if (!b) return;
    const d = b.closest('.prob'),
      k = d.closest('[id^=p-]').id.slice(2),
      x = d._x,
      fb = d.querySelector('.fb'),
      a = b.dataset.a;
    if (a === 'new') {
      fill(k, d);
      return;
    }
    fb.hidden = false;
    if (a === 'hint') {
      fb.className = 'fb';
      fb.innerHTML = '<b>Pista.</b> ' + F(x.hint);
    }
    if (a === 'sol') {
      fb.className = 'fb';
      fb.innerHTML = '<b>Solución.</b> ' + F(x.sol);
    }
    if (a === 'chk') {
      const v = parse(d.querySelector('input').value);
      if (isNaN(v)) {
        fb.className = 'fb no';
        fb.innerHTML = 'Escribe un número, por ejemplo 2.5e15.';
        return;
      }
      const ok = x.tolA
        ? Math.abs(v - x.ans) <= x.tolA
        : Math.abs(v - x.ans) <= Math.abs(x.ans) * (x.tol || 0.03);
      const mag =
        !ok && x.ans > 0 && v > 0 && Math.abs(Math.log10(v / x.ans)) > 0.9
          ? ' Revisa el orden de magnitud y las unidades.'
          : '';
      if (ok) L.probSolved && L.probSolved(k, +d.dataset.i, P[k].length);
      fb.className = 'fb ' + (ok ? 'ok' : 'no');
      fb.innerHTML = ok
        ? '<b>Correcto.</b> ' + F(x.sol)
        : '<b>Todavía no.</b> Revisa tus cuentas.' + mag + ' Puedes pedir una pista.';
    }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && ev.target.matches('.prob input'))
      ev.target.closest('.prob').querySelector('[data-a=chk]').click();
  });
  // problemas resueltos: cuántos distintos de cada estación se han contestado bien (los datos cambian, el problema es el mismo)
  L.probSolved = (k, i, t) => {
    try {
      const all = JSON.parse(localStorage.getItem('lab-probs') || '{}'),
        r = all[k] || { s: [], t };
      if (!r.s.includes(i)) r.s.push(i);
      r.t = t;
      all[k] = r;
      localStorage.setItem('lab-probs', JSON.stringify(all));
    } catch (e) {}
  };
  L.reg('quiz', {
    init() {
      Object.keys(Q).forEach(k => {
        quiz(k);
        probs(k);
      });
    }
  });
})();
