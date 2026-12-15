# Laboratorio de Semiconductores

Laboratorio virtual de física de semiconductores: trece estaciones interactivas del átomo al transistor y a la línea de prueba, cinco experimentos guiados, preguntas, problemas, cuadernos de Python, explorador de materiales y una sección sobre cómo se fabrica un chip.

Autor: Luis Eduardo Sánchez González.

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

- **Verificación:** 115 pruebas automáticas, incluidas 55 comparaciones con implementaciones independientes en Python.
- **Validación física:** protocolo de medición, trazador de curvas con Arduino (`hardware/trazador/`), plantillas y script de comparación listos; faltan las mediciones.
- **Validación didáctica:** propuesta de estudio pre/post.

Detalles en [docs/VALIDACION.md](docs/VALIDACION.md).

## Constantes

Todas viven en `src/js/constants.js`. Los materiales de las estaciones usan la tabla clásica de los libros de texto (Si: n_i = 1.5×10¹⁰, N_C = 2.8×10¹⁹, N_V = 1.04×10¹⁹ cm⁻³ a 300 K); el explorador de materiales indica la fuente de cada valor.

## Licencia

Por definir.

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
