# Tecpatl · laboratorio virtual de semiconductores

Laboratorio virtual de física de semiconductores, del átomo al transistor y a la línea de prueba. *Tecpatl* es «pedernal» en náhuatl: sílice, la misma piedra que dio nombre al silicio (del latín *silex*). Funciona en cualquier navegador, sin instalar nada y sin conexión a internet.

**Autor:** Luis Eduardo Sánchez González · Instituto Tecnológico de Saltillo, TecNM

## Qué contiene

| | |
|---|---|
| **14 estaciones** | Fundamentos cuánticos, cristal, bandas, red y dopado, estadísticas, nivel de Fermi, transporte, unión PN, diodos, luz, BJT, JFET y MOSFET, del transistor a la computadora (inversor CMOS, compuertas, sumador) y producción (prueba, rendimiento y costo, el camino de una oblea). Cada una con simulación, preguntas, problemas con datos aleatorios y teoría con sus límites. |
| **5 experimentos guiados** | Diodo, LED (constante de Planck), celda solar, BJT y MOSFET: predicción, medición, ajuste con incertidumbres e intervalos de confianza, comparación de modelos y reporte para imprimir. |
| **Materiales** | Tabla periódica de los semiconductores con cada elemento y compuesto en 3D (diamante, blenda de zinc, wurtzita, metales, dopantes, el átomo y sus capas), comparador con fuentes, ¿por qué silicio y no germanio? y qué viene después. |
| **Materiales 2D en 3D** | Grafeno, hBN, MoS₂ y una heteroestructura de van der Waals, átomo por átomo; bandas en 3D con los conos de Dirac. |
| **Hojas de datos** | 1N4148, 2N2222A, 2N7000 e IRF540N con valores reales del fabricante, área de operación segura, y el dispositivo en 3D: encapsulado, corte y corte del chip con sus uniones y zonas de agotamiento. |
| **Industria y región** | Cómo se fabrica un chip: fotolitografía con óptica de Abbe, transistores en 3D, viaje en 3D de la oblea al átomo, el límite cuántico; y semiconductores en Coahuila. |
| **Verificación** | Página de pruebas que corre en el navegador: 148 revisiones, 67 de ellas contra cálculos independientes en Python. Cada estación muestra en su teoría cuántas pruebas la verifican y si su modelo ya se comparó con mediciones. |
| **Evaluación diagnóstica** | Diez preguntas conceptuales para aplicar antes y después del curso, con código anónimo, archivo descargable y ganancia normalizada de Hake. |
| **Cuadernos de Python** | Un cuaderno por experimento para repetir el análisis en Colab o Jupyter. |

## Usarlo

Es un sitio estático: no necesita servidor ni base de datos. El trabajo de cada estudiante se guarda en su navegador y se puede exportar con «Guardar mi sesión».

## Desarrollarlo

```
npm install       # una vez
npm run build     # construye dist/
npm run serve     # http://localhost:8000 (o el siguiente puerto libre)
npm test          # construye y corre todas las revisiones (requiere Python con playwright)
```

La organización del código y cómo agregar una estación están en [docs/CONTRIBUIR.md](docs/CONTRIBUIR.md); la estructura de carpetas, las herramientas y la revisión de escalabilidad, en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md); el porqué del diseño didáctico y de los modelos, en [docs/FUNDAMENTOS.md](docs/FUNDAMENTOS.md).

## Publicarlo en GitHub Pages

1. Crea un repositorio en GitHub y sube esta carpeta. Si cambias de cuenta u organización, actualiza la dirección en `manifest.json` (`"repo"` y `"site"`), `CITATION.cff`, `.zenodo.json` y `LICENSE-CONTENIDO.md`.
2. En *Settings → Pages*, elige *Source: GitHub Actions*.
3. Cada vez que subas cambios a `main`, el flujo `.github/workflows/ci.yml` construye el sitio, corre todas las pruebas y, solo si pasan, lo publica.

**Contador de visitas (opcional).** Crea una cuenta gratuita en [goatcounter.com](https://www.goatcounter.com) con un código (por ejemplo `tecpatl`), activa en su configuración *Allow adding visitor counts on your website* y escribe ese código en `manifest.json`, en `"goatcounter"`. El inicio mostrará el total de visitas. GoatCounter no usa cookies ni guarda datos personales, y no cuenta las visitas desde `localhost`.

## Archivarlo en Zenodo (DOI)

1. Entra a [zenodo.org](https://zenodo.org) con tu cuenta de GitHub y, en *GitHub*, activa el repositorio `tecpatl`.
2. En GitHub, crea un *Release* desde la etiqueta `v1.0.0`. Zenodo lo archiva solo y le asigna un DOI, con los datos de `.zenodo.json`.
3. Escribe el DOI en `manifest.json` (campo `"doi"`, por ejemplo `10.5281/zenodo.1234567`) y en `CITATION.cff` (agrega una línea `doi: 10.5281/zenodo.1234567`). Al construir, la página «Licencia, cita y contribuir» cambia sola la cita para usar el DOI. Cada versión recibe su propio DOI; el DOI «concepto» siempre apunta a la más reciente y es el que conviene poner.

## Verificación y validación

- **Verificación:** 148 pruebas automáticas, incluidas 67 comparaciones con implementaciones independientes en Python (bisección, Poisson integrado, matriz de transferencia, diagonalización).
- **Validación física (en construcción):** protocolo de medición, trazador de curvas con Arduino (`hardware/trazador/`), plantillas y script de comparación listos. Las prácticas con mediciones reales se están desarrollando en el laboratorio antes de llevarlas al aula.
- **Validación didáctica:** evaluación diagnóstica antes y después lista en el sitio; falta aplicarla y pilotear los reactivos. Metodología en [docs/FUNDAMENTOS.md](docs/FUNDAMENTOS.md).

Detalles en [docs/VALIDACION.md](docs/VALIDACION.md).

## Constantes

Todas viven en `src/js/constants.js`. Los materiales de las estaciones usan la tabla clásica de los libros de texto (Si: n_i = 1.5×10¹⁰, N_C = 2.8×10¹⁹, N_V = 1.04×10¹⁹ cm⁻³ a 300 K); el explorador de materiales indica la fuente de cada valor.

## Contribuir

Reportes de errores, preguntas, mediciones y estaciones nuevas son bienvenidos: ver [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia y cita

- **Código** (JavaScript, CSS, estructura HTML, herramientas, pruebas, firmware): [MIT](LICENSE).
- **Contenido** (textos, teoría, preguntas, problemas, experimentos, figuras, documentación, cuadernos): [CC BY 4.0](LICENSE-CONTENIDO.md). Puedes reutilizarlo y adaptarlo para cualquier fin, siempre que cites la obra.

Si usas Tecpatl en un curso o en una publicación, cítalo así (o usa el botón «Cite this repository», que lee [CITATION.cff](CITATION.cff)):

> Sánchez González, L. E. (2026). *Tecpatl: laboratorio virtual de física de semiconductores* (versión 1.0) [Software y recurso educativo]. Instituto Tecnológico de Saltillo, TecNM. https://github.com/yoltia/tecpatl

## Créditos de terceros

- [KaTeX](https://katex.org) (MIT) para las ecuaciones, prerenderizadas al construir.
- Tipografías con licencia SIL Open Font License 1.1, incluidas en `src/vendor/fonts/`: STIX Two Text (títulos), Source Sans 3 (texto) e IBM Plex Mono (números).

## Versión

1.0 (diciembre de 2026): primera versión pública.
