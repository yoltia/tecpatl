# Laboratorio de Semiconductores

Laboratorio virtual de física de semiconductores, del átomo al transistor y a la línea de prueba. Funciona en cualquier navegador, sin instalar nada y sin conexión a internet.

**Autor:** Luis Eduardo Sánchez González · Instituto Tecnológico de Saltillo, TecNM

## Qué contiene

| | |
|---|---|
| **13 estaciones** | Fundamentos cuánticos, cristal, bandas, red y dopado, estadísticas, nivel de Fermi, transporte, unión PN, diodos, luz, BJT, JFET y MOSFET, y prueba de producción. Cada una con simulación, preguntas, problemas con datos aleatorios y teoría con sus límites. |
| **5 experimentos guiados** | Diodo, LED (constante de Planck), celda solar, BJT y MOSFET: predicción, medición, ajuste con incertidumbres e intervalos de confianza, comparación de modelos y reporte para imprimir. |
| **Materiales** | Tabla periódica de los semiconductores, comparador con fuentes, ¿por qué silicio y no germanio? y qué viene después. |
| **Materiales 2D en 3D** | Grafeno, hBN, MoS₂ y una heteroestructura de van der Waals, átomo por átomo; bandas en 3D con los conos de Dirac. |
| **Hojas de datos** | 1N4148, 2N2222A y 2N7000 con valores reales del fabricante, área de operación segura, y el dispositivo en 3D: encapsulado, corte y chip por dentro. |
| **Industria y región** | Cómo se fabrica un chip (transistores en 3D, del wafer al átomo, el límite cuántico) y semiconductores en Coahuila. |
| **Verificación** | Página de pruebas que corre en el navegador: 136 revisiones, 67 de ellas contra cálculos independientes en Python. |
| **Cuadernos de Python** | Un cuaderno por experimento para repetir el análisis en Colab o Jupyter. |

## Usarlo

Es un sitio estático: no necesita servidor ni base de datos. El trabajo de cada estudiante se guarda en su navegador y se puede exportar con «Guardar mi sesión».

## Desarrollarlo

```
npm install       # una vez
npm run build     # construye dist/
npm run serve     # http://localhost:8000
npm test          # construye y corre todas las revisiones (requiere Python con playwright)
```

La organización del código y cómo agregar una estación están en [docs/CONTRIBUIR.md](docs/CONTRIBUIR.md).

## Publicarlo en GitHub Pages

1. Crea un repositorio en GitHub y sube esta carpeta.
2. En *Settings → Pages*, elige *Source: GitHub Actions*.
3. Cada vez que subas cambios a `main`, el flujo `.github/workflows/ci.yml` construye el sitio, corre todas las pruebas y, solo si pasan, lo publica.

## Verificación y validación

- **Verificación:** 136 pruebas automáticas, incluidas 67 comparaciones con implementaciones independientes en Python (bisección, Poisson integrado, matriz de transferencia, diagonalización).
- **Validación física (en construcción):** protocolo de medición, trazador de curvas con Arduino (`hardware/trazador/`), plantillas y script de comparación listos. Las prácticas con mediciones reales se están desarrollando en el laboratorio antes de llevarlas al aula.
- **Validación didáctica:** propuesta de estudio pre/post.

Detalles en [docs/VALIDACION.md](docs/VALIDACION.md).

## Constantes

Todas viven en `src/js/constants.js`. Los materiales de las estaciones usan la tabla clásica de los libros de texto (Si: n_i = 1.5×10¹⁰, N_C = 2.8×10¹⁹, N_V = 1.04×10¹⁹ cm⁻³ a 300 K); el explorador de materiales indica la fuente de cada valor.

## Licencia

Por definir.

## Créditos de terceros

- [KaTeX](https://katex.org) (MIT) para las ecuaciones, prerenderizadas al construir.
- Tipografías con licencia SIL Open Font License 1.1, incluidas en `src/vendor/fonts/`: STIX Two Text (títulos), Source Sans 3 (texto) e IBM Plex Mono (números).

## Novedades de la versión 2.7

- **Materiales 2D** como apartado propio: estructura atómica en 3D (grafeno, hBN, MoS₂, heteroestructura con separación ajustable), bandas en 3D sobre la zona de Brillouin con los conos de Dirac y el transistor 2D.
- **Hojas de datos en 3D:** encapsulados DO-35 y TO-92 con sus dimensiones y terminales reales, corte con el chip, el marco y los hilos, y el chip por dentro (diodo planar, BJT planar y MOSFET vertical DMOS).
- **Motor 3D propio** (`src/js/g3d.js`) en Canvas 2D: sin bibliotecas externas, con giro, acercamiento y pruebas automáticas.
- **Tipografía científica** autoalojada (funciona sin internet) y **pie de página** nuevo.
- **En construcción:** sección de prácticas con mediciones reales en el inicio y en la página de pruebas.
- **Verificación:** 21 pruebas nuevas; las bandas del amarre fuerte se comparan con la diagonalización numérica en Python y sus parámetros viven en `constants.js`.

## Novedades de la versión 2.6

- **Hojas de datos interactivas** (1N4148, 2N2222A, 2N7000): límites máximos y características eléctricas tomados de las hojas de Vishay y onsemi, cada renglón explicado y ligado a su estación; curvas con el área de operación segura, potencia máxima reducida con la temperatura y punto de operación movible.
- **Materiales como tabla periódica**: semiconductores, dopantes, compuestos III-V y II-VI, elementos del chip y de los materiales 2D; al elegir dos elementos aparece el compuesto que forman.
- **¿Por qué silicio y no germanio?**: n<sub>i</sub> contra temperatura (Ge, Si, GaAs, SiC, GaN), óxido nativo, proceso planar y abundancia.
- **Más allá del silicio**: materiales 2D (grafeno, MoS₂, hBN) con la longitud natural de escalamiento, GaN/SiC, Ga₂O₃, CFET, chiplets, fotónica y qubits de espín.
- **Experimentos**: intervalos de confianza del 95 % (t de Student), comparación de modelos del diodo (ideal contra resistencia en serie), señalamiento de datos atípicos sin eliminarlos y reporte completo en HTML para imprimir o guardar como PDF.
- **Producción**: rendimiento observado contra verdadero, C<sub>pk</sub> observado, aviso del modelo simplificado y lectura de CSV con encabezados.

## Novedades de la versión 2.5

- **Incertidumbres en los cinco experimentos**: cada parámetro se reporta como valor ± error estándar del ajuste, con residuales; la constante de Planck se compara con el valor exacto en desviaciones estándar. Regiones de operación del BJT, transconductancia del MOSFET, potencia máxima con ajuste parabólico y comparación con hojas de datos.
- **Estación 13, «Prueba de producción»**: oblea con cientos de dados, límites de las hojas de datos del 1N4148 y del 2N7000, rendimiento, C<sub>pk</sub>, Pareto de fallas, escapes, sobre-rechazo y banda de guarda; se comparan con mediciones reales (modo lote del trazador).
- **Buscador** (tecla /), **bitácora** del estudiante en la portada, **código de colores** del laboratorio y **bibliografía** consolidada en «Acerca de».
