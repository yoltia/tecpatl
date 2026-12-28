# Arquitectura y escalabilidad

## Estructura del repositorio

```
tecpatl/
├── manifest.json          Fuente única de la navegación: estaciones, grupos, páginas, scripts, versión
├── package.json           Dependencia de construcción (KaTeX) y comandos npm
├── LICENSE                MIT (código)
├── LICENSE-CONTENIDO.md   CC BY 4.0 (textos, preguntas, problemas, figuras, documentación)
├── CITATION.cff           Datos de cita; GitHub muestra «Cite this repository»
├── README.md
├── src/                   Lo que se edita
│   ├── shell.html         Esqueleto: barra superior, menú, pie de página, marcadores {{...}}
│   ├── pages/             Una página HTML por estación o recurso (texto, teoría, controles)
│   ├── js/
│   │   ├── constants.js   Constantes físicas y parámetros de materiales (fuente única)
│   │   ├── core.js        Infraestructura: navegación, controles, gráficas, bitácora, accesibilidad
│   │   ├── g3d.js         Motor 3D propio sobre Canvas 2D
│   │   ├── m-*.js         Un módulo por estación o complemento (simulación y física)
│   │   ├── exp.js         Experimentos guiados: ajuste, incertidumbres, residuos, reporte
│   │   ├── quiz.js        Preguntas y problemas de todas las estaciones
│   │   ├── m-diag.js      Evaluación diagnóstica antes y después
│   │   ├── tests.js       Pruebas de verificación (se ven en la página «Pruebas»)
│   │   └── reference.js   GENERADO por tools/make_reference.py: valores de Python para comparar
│   ├── css/lab.css        Todo el estilo
│   └── vendor/            KaTeX y tipografías autoalojadas (sin CDN)
├── tools/
│   ├── build.mjs          Construye dist/: une páginas, pre-renderiza ecuaciones, revisa constantes
│   ├── make_reference.py  Calcula en Python, con otros métodos, los valores de comparación
│   ├── validate_models.py Ajusta mediciones reales (CSV) y las compara con los modelos
│   └── make_notebooks.py  Genera los cuadernos de Jupyter
├── tests/
│   ├── run_tests.py       Prueba completa en navegador (Playwright): vistas, pruebas, celular, trazador
│   ├── text_overlap.py    Revisa que ningún texto de las gráficas se encime o se salga
│   └── controls_check.py  Mueve cada control y revisa que la simulación responda
├── notebooks/             Cinco cuadernos de análisis (diodo, LED, solar, BJT, MOSFET)
├── hardware/trazador/     Trazador de curvas: guía, firmware de Arduino y programa de Python
├── data/mediciones/       Plantillas y lugar de las mediciones reales
├── docs/                  FUNDAMENTOS (metodología), VALIDACION, CONTRIBUIR, ARQUITECTURA
├── .github/workflows/     CI: construye, prueba y publica en GitHub Pages en cada cambio
└── dist/                  GENERADO por npm run build: el sitio listo para publicar (no se sube a git)
```

## Herramientas

| Para qué | Herramienta | Notas |
|---|---|---|
| El sitio | HTML, CSS y JavaScript sin frameworks | Canvas 2D para todas las gráficas y el 3D |
| Ecuaciones | KaTeX 0.16, pre-renderizado al construir | El sitio no descarga nada de internet al usarse |
| Construcción | Node.js 18 o más reciente (`npm run build`) | Una sola dependencia: KaTeX |
| Pruebas | Python 3.10+ con Playwright (Chromium) | Además numpy, pandas, matplotlib para referencias y cuadernos |
| Cuadernos | Jupyter (nbformat, nbclient, ipykernel) | Solo para `--notebooks` |
| Trazador | Arduino IDE (ADS1X15, MCP4725 de Adafruit) y Python con pyserial | Modo `--simular` sin hardware |
| Publicación | GitHub Pages con GitHub Actions | `.github/workflows/ci.yml` |
| Contador de visitas | GoatCounter (opcional) | Se activa con el código en `manifest.json` → `goatcounter` |

## Cómo crece

Agregar una estación es tocar cuatro lugares: su página en `src/pages/`, su módulo en `src/js/m-*.js`, su entrada en `manifest.json` (estación, grupo y script) y su estado de validación en `tools/build.mjs` (`VAL`). La construcción falla si falta cualquiera de las piezas, si una ecuación no compila o si un texto cita una constante distinta de `constants.js`, así que un olvido no llega a publicarse. Las preguntas y problemas se agregan en `quiz.js` y las pruebas en `tests.js`, que ya se agrupan por estación.

## Revisión de escalabilidad (versión 1.0)

Medido en la versión 1.0, con 14 estaciones y 10 páginas: el HTML construido pesa unos 840 KB, el JavaScript unos 540 KB y las tipografías y el estilo de KaTeX unos 730 KB, sin comprimir; GitHub Pages los sirve comprimidos, unas tres veces menos. En un celular simulado con el procesador cuatro veces más lento, la página queda lista en poco más de un segundo y usa unos 10 MB de memoria.

Lo que escala bien: la navegación sale de un solo manifiesto; la física está separada en módulos y las constantes en un solo archivo; las pruebas se agrupan por estación y corren en cada cambio; el sitio no depende de ningún servidor.

Lo que crece de forma lineal y conviene vigilar:

1. **Todo el sitio es un solo `index.html`.** Cada estación nueva agrega su texto y sus ecuaciones pre-renderizadas (unos 40 a 60 KB por estación con mucha teoría). Hasta unas 25 o 30 estaciones no es un problema. Más allá, conviene que la construcción genere un archivo por página y los cargue al navegar.
2. **Todos los módulos se inicializan al abrir el sitio.** `core.js` llama a `init()` de cada estación al arrancar, aunque el estudiante solo abra una. Hoy cuesta poco; si las simulaciones crecen, conviene inicializar cada módulo la primera vez que se muestra su vista (un cambio pequeño en `core.js`).
3. **El orden de los scripts importa.** Los módulos se comunican por el objeto global `LAB`, y `manifest.json` fija el orden de carga. Funciona y es simple de leer, pero un módulo que use algo de otro tiene que ir después en la lista. Pasar a módulos ES (`import`) lo haría explícito, a cambio de complicar un poco la construcción.
4. **`quiz.js` concentra todas las preguntas.** Con 69 preguntas y 43 problemas sigue siendo manejable; si otros docentes contribuyen, conviene separarlo en un archivo de datos por estación.
5. **La prueba completa tarda unos minutos** porque abre cada vista en un navegador real. Si crece mucho, se puede dividir en trabajos paralelos en GitHub Actions.

Ninguno de estos puntos requiere cambios para la versión 1.0. Están escritos aquí para que la decisión se tome con datos cuando llegue el momento.
