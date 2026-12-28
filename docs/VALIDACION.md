# Verificación y validación del laboratorio

El laboratorio se revisa en tres niveles que responden preguntas distintas:

| Nivel | Pregunta | Cómo se revisa | Estado |
|---|---|---|---|
| Verificación | ¿El código resuelve bien su modelo? | Pruebas automáticas contra soluciones analíticas e implementaciones independientes en Python | Hecho y automatizado |
| Validación física | ¿El modelo describe dispositivos reales? | Mediciones en el laboratorio físico comparadas con el modelo | Infraestructura lista; faltan las mediciones |
| Validación didáctica | ¿Los estudiantes aprenden más? | Estudio pre/post y análisis de reactivos | Por diseñar con el grupo |

## 1. Verificación

`npm test` construye el sitio y corre `tests/run_tests.py`, que:

- abre las 20 vistas y falla si hay un error de JavaScript;
- corre las pruebas de la página «Pruebas de verificación»: casos analíticos (n_i, V_bi, ocupaciones de Fermi-Dirac y Bose-Einstein exactas, línea H-alfa, etc.) y **67 casos calculados en Python por otro método** (`tools/make_reference.py`): neutralidad de carga por bisección, Poisson integrado numéricamente, diagonalización de la cadena de amarre fuerte, túnel por matriz de transferencia con constantes SI, punto de máxima potencia por Newton, punto Q por bisección, túnel con masa efectiva para el límite de la miniaturización y diagonalización del hamiltoniano 2×2 de los materiales 2D;
- revisa que ninguna vista se desborde en un celular de 390 px;
- corre el trazador de curvas en modo simulado y pasa sus datos por `tools/validate_models.py`, de modo que la cadena completa medición → CSV → validación queda probada;
- con `--notebooks`, ejecuta los cinco cuadernos de Python.

Además, `npm run build` falla si un texto (problemas, formulario, teoría) cita una constante distinta de la de `src/js/constants.js`, si una ecuación no se puede renderizar o si el manifiesto menciona una página o un script que no existe.

Las pruebas que usan números aleatorios (Monte Carlo, transporte, producción) corren con una semilla fija, de modo que el resultado es reproducible y una prueba no puede fallar por azar.

GitHub Actions corre todo esto en cada cambio (`.github/workflows/ci.yml`).

**Lo que ya encontró.** Al introducir la comparación con Python apareció que la capacitancia del varactor usaba la aproximación de unión de un solo lado (sin el término 1/N_A). Con N_A = 10¹⁸ y N_D = 10¹⁶ la diferencia era de 0.5 %. Se corrigió para usar el ancho completo.

### Diferencias conocidas entre fuentes

Los valores de los materiales no son únicos. El laboratorio usa la **tabla clásica de los libros de texto** (Neamen; Sze y Ng) para Si, Ge y GaAs porque es la que los estudiantes encuentran en clase. Otras fuentes difieren; por ejemplo, para el silicio a 300 K:

| Parámetro | Tabla clásica (laboratorio) | Instituto Ioffe |
|---|---|---|
| n_i | 1.5×10¹⁰ cm⁻³ | 1×10¹⁰ cm⁻³ |
| N_C | 2.8×10¹⁹ cm⁻³ | 3.2×10¹⁹ cm⁻³ |
| N_V | 1.04×10¹⁹ cm⁻³ | 1.8×10¹⁹ cm⁻³ |

Esta diferencia es en sí misma un buen tema de discusión en clase. Cada ficha del explorador de materiales dice de dónde sale cada valor (`CONST.MATDB` en `constants.js`).

## 2. Validación física: protocolo de medición

Objetivo: tener, para cada experimento guiado, al menos un conjunto de datos medidos en un dispositivo real, con su incertidumbre, y reportar la desviación del modelo como número.

### Instrumento

Hay dos opciones: el multímetro a mano (10 a 20 puntos por curva) o el **trazador de curvas con Arduino** de `hardware/trazador/` (cientos de puntos en segundos, calibrado con el multímetro). La guía de armado está en `hardware/trazador/GUIA.md`; el trazador escribe directamente el CSV en `data/mediciones/`.

### Dispositivos y montaje sugeridos

| Experimento | Dispositivo | Montaje | Barrido | Lo que se extrae |
|---|---|---|---|---|
| Diodo | 1N4148 | Fuente variable + resistencia en serie de 100 Ω a 1 kΩ; voltímetro en el diodo, amperímetro en serie | 0.30 a 0.75 V en pasos de 0.02 V, a temperatura ambiente y en baño de agua tibia (≈ 330 K, termómetro junto al diodo) | n, I_s, dV/dT a 1 mA |
| LED | 5 LED de colores con su λ de hoja de datos | Igual que el diodo, resistencia de 220 Ω | Desde antes de encender hasta ≈ 20 mA | V de encendido por extrapolación, h |
| Celda solar | Celda o minipanel de área conocida | Década de resistencias como carga; voltímetro y amperímetro | Corto circuito a circuito abierto, ≥ 15 cargas; irradiancia con luxómetro o piranómetro, o lámpara a distancia fija | V_oc, I_sc, P_max, FF, η |
| BJT | 2N2222 o BC547 | Emisor común; I_B fija con fuente y resistencia grande; barrer V_CE | V_CE de 0 a 10 V para 3 o 4 valores de I_B | β, V_A |
| MOSFET | 2N7000 | Fuente común; V_DS fija en saturación (≈ 10 V) | V_GS de 0 a 5 V en pasos de 0.1 V cerca del umbral | V_T, K |

### Procedimiento

1. Anotar el modelo y la incertidumbre de cada instrumento (resolución y exactitud de la hoja de datos).
2. Medir cada punto dos veces y anotar el promedio; si difieren más que la incertidumbre, medir una tercera.
3. Evitar autocalentamiento: pocos segundos por punto a corriente alta.
4. Guardar el CSV en `data/mediciones/` con las columnas de `plantillas/` y `laboratorio` en `origen`, y un `.md` con el montaje.
5. Correr `python3 tools/validate_models.py`; el resultado queda en `docs/validacion-resultados.md`.

### Criterios

El laboratorio virtual no simula un componente comercial exacto (salvo el 1N4148, que usa su modelo SPICE). Por eso se valida la **física**, no el número:

- **Diodo:** n entre 1 y 2; dV/dT entre −1.5 y −2.5 mV/K.
- **LED:** h dentro de ±15 % (el método de extrapolación tiene un sesgo conocido).
- **Celda:** FF entre 0.6 y 0.85; I_sc proporcional a la irradiancia (R² > 0.98).
- **BJT:** β dentro del intervalo de la hoja de datos; V_A positivo y del orden de decenas de volts.
- **MOSFET:** V_T dentro del intervalo de la hoja de datos; √I_D lineal en saturación (R² > 0.99).

Si un dispositivo real sale de estos intervalos de forma reproducible, se documenta en la sección «Modelo y límites» de la estación correspondiente.

## 3. Validación didáctica (propuesta)

- **Instrumento:** examen pre/post de 15 a 20 reactivos conceptuales, revisado por al menos otro docente antes de aplicarlo. Puede salir de las preguntas del laboratorio, pero con reactivos que no estén en la página, para no medir memoria.
- **Diseño:** pre al inicio del tema y post al final; si hay dos grupos, uno usa el laboratorio y otro no, o ambos lo usan en temas cruzados.
- **Medida:** ganancia normalizada de Hake, g = (post − pre)/(100 − pre), con intervalos de confianza.
- **Análisis de reactivos:** dificultad y discriminación de las 59 preguntas, a partir de las sesiones exportadas («Guardar mi sesión»).
- **Ética:** consentimiento informado, participación voluntaria, datos anonimizados y aprobación del comité que corresponda antes de publicar.

Los resultados de este nivel son la base natural de un artículo de investigación en enseñanza de la física.
