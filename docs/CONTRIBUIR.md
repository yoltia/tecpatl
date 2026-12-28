# Cómo está organizado y cómo agregar cosas

## Estructura

```
manifest.json          Lista de estaciones, grupos, páginas de recursos y scripts (fuente única de la navegación)
src/shell.html         Esqueleto de la página: cabecera, menú, pie
src/pages/<id>.html    Contenido de cada vista (HTML con ecuaciones en \( \) y \[ \])
src/css/lab.css        Estilos
src/js/constants.js    TODAS las constantes físicas y de materiales
src/js/core.js         Navegación, avance, utilidades de dibujo y registro de módulos
src/js/m-<id>.js       Simulación de cada estación
src/js/exp.js          Experimentos guiados
src/js/quiz.js         Preguntas y problemas
src/js/tests.js        Pruebas de verificación
src/js/reference.js    GENERADO por tools/make_reference.py
src/js/session.js      Guardar y cargar la sesión del estudiante
notebooks/             Cuadernos de Python (GENERADOS por tools/make_notebooks.py)
data/mediciones/       Mediciones reales para validación
hardware/trazador/     Trazador de curvas con Arduino: firmware, script de Python y guía de armado
tools/                 Construcción, referencias, cuadernos y validación
tests/run_tests.py     Revisión automática completa
dist/                  Sitio construido (no se edita ni se sube a git)
```

## Comandos

```
npm install                          # una vez (instala KaTeX)
npm run build                        # construye dist/
npm run serve                        # sirve dist/ en http://localhost:8000
npm test                             # construye y revisa todo
python3 tools/make_reference.py      # regenera las referencias de Python
python3 tools/make_notebooks.py      # regenera los cuadernos
python3 tools/validate_models.py     # compara mediciones reales con los modelos
```

## Formato del código

El código fuente está formateado con Prettier (`.prettierrc.json`). En Visual Studio Code, al abrir la carpeta te sugerirá instalar la extensión Prettier; con ella, cada archivo se acomoda solo al guardar. También puedes formatear todo con `npm run format`. No edites `dist/` ni `src/js/reference.js`: se generan.

## Agregar una estación

1. Agrega la entrada en `manifest.json` (`stations`) con `id`, `name`, `desc`, `icon` (contenido SVG de 48×48) y `experiments`, y ponla en un grupo de `groups`.
2. Crea `src/pages/<id>.html` con `<section class="mod" id="v-<id>">`. Copia la estructura de pestañas de otra estación.
3. Crea `src/js/m-<id>.js` que llame `L.reg('<id>', { init, start, stop, frame, resize })`, y agrégalo a `scripts` en el manifiesto.
4. Expón las funciones físicas en `L.phys.<algo>` y agrega pruebas en `tests.js` y, si se puede, un caso independiente en `tools/make_reference.py`.
5. Agrega preguntas y problemas en `quiz.js` (`Q.<id>` y `P.<id>`).
6. En `tools/build.mjs`, agrega la estación a `VAL`: qué grupos de pruebas la verifican y su estado de validación experimental. La construcción falla si falta, y con eso se genera la franja «Estado del modelo» de su teoría (que debe tener un recuadro «Modelo y límites»).
7. `npm test`.

El menú, las tarjetas de inicio, la ruta, el conteo de avance y los números de la portada se generan solos.

## Legibilidad de las gráficas

`python3 tests/text_overlap.py` recorre todas las vistas, pestañas, modos y extremos de los deslizadores y reporta textos que se enciman entre sí, que caen sobre una gráfica o que se salen del canvas (`--ancho 390` revisa el tamaño de celular). Para etiquetas apiladas, como las de una familia de curvas, usa `L.spread(ys, separación, mín, máx)`, que las separa conservando su orden.

## Controles que sí hacen algo

`python3 tests/controls_check.py` mueve cada deslizador, grupo de opciones y casilla de cada vista y confirma que cambia algún canvas o alguna lectura. Hay excepciones esperadas: la casilla de residuos de un experimento sin mediciones, el filtro de la tabla periódica (cambia botones, no un canvas) y el avance automático de «Fabrica un MOSFET».

## Páginas complementarias

Para agregar una pestaña nueva a una página que ya tiene módulo, usa `L.sub('pagina', { init, frame })`: recibe `init` y `frame` junto con el módulo de la página (ejemplos: `m-lito.js`, `m-zoom3d.js`, `m-yield.js`, `m-mat3d.js`).

## Vistas en 3D

`src/js/g3d.js` es un motor 3D mínimo sobre Canvas 2D (sin bibliotecas). Se arma una lista de primitivas y se dibuja:

```js
const V = L.g3.view(canvas, { yaw: -0.5, pitch: 0.5, dist: 70, scale: 1.5 });   // cámara orbital: arrastrar gira
const P = [...L.g3.box(0, 1, 0, 1, 0, 1, '#86b6e6'), L.g3.sph([0, 0, 2], 0.3, '#f2c81d'), L.g3.lab([0, 0, 3], 'texto')];
// en frame(dt): si L.g3.tick(V, dt) devuelve true, redibujar con L.g3.draw(c, w, h, V, P)
```

Hay cajas, prismas, cilindros, esferas, segmentos, hilos curvos, etiquetas y `section()`, que extruye un corte transversal hecho de rectángulos. Las caras de sólidos cerrados se descartan si miran hacia atrás y todo se ordena por profundidad. Ejemplos: `m-2d.js` (redes y bandas) y `m-hojas3d.js` (encapsulados y chips).

## Reglas

- **Ningún número físico fuera de `constants.js`.** Si un texto cita una constante, la construcción revisa que coincida.
- **Cada modelo declara sus límites** en el recuadro «Modelo y límites» de su estación.
- **Todo cambio pasa `npm test`** antes de publicarse.
