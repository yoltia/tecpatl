# Fundamentos y metodología de Tecpatl

Este documento explica por qué Tecpatl es como es: qué problema de aprendizaje atiende, qué idea de aprendizaje lo guía, por qué se eligieron sus modelos y sus aproximaciones, cómo se diseñaron las actividades y cómo se evaluará si funciona. No es un manual de programación (eso está en `CONTRIBUIR.md`) ni un informe de pruebas (eso está en `VALIDACION.md`). Es la base de la que debería salir un artículo de investigación educativa sobre el laboratorio.

## 1. El problema

Física de Semiconductores (ETF-1017) se imparte en el tercer semestre de Ingeniería Electrónica del TecNM. El programa oficial da por sentadas competencias de física moderna (cuantización, estructura atómica, bandas) que los estudiantes en la práctica no traen, y tampoco traen ecuaciones diferenciales. El resultado habitual es un aprendizaje memorístico: el estudiante aprende a sustituir en la ecuación del diodo de Shockley sin saber qué es un portador minoritario, ni por qué la corriente crece exponencialmente, ni qué tiene que ver todo eso con el transistor que usará en el siguiente semestre.

La investigación en enseñanza de la física ha documentado dificultades concretas en este tema que coinciden con lo que se observa en el aula: la idea de que un material dopado tiene carga neta; la de que el hueco es una partícula positiva del núcleo o una vacancia de la red; la de que en una unión PN en equilibrio los portadores dejan de moverse porque «ya se formó la barrera»; la de que el color de un LED depende del voltaje; o la de que calentar cualquier material reduce su conductividad, que es cierta en los metales y falsa en los semiconductores. Estas ideas no se corrigen con más ecuaciones: se corrigen cuando el estudiante ve el fenómeno contradecir su predicción.

El segundo problema es de acceso. Un laboratorio de caracterización de dispositivos cuesta, y la industria de semiconductores que llega a Coahuila necesita técnicos e ingenieros que entiendan qué pasa dentro de un chip, no solo cómo se conecta. Un laboratorio virtual que corre en el celular, más un trazador de curvas de unos 25 dólares, baja esa barrera.

## 2. La idea de aprendizaje

El curso, y Tecpatl con él, se organiza alrededor de una pregunta guía: ¿cómo funciona un transistor? Cada tema es una pieza necesaria para responderla, y el orden de las estaciones sigue la cadena causal de la física, no el índice de un libro: del fotón y el átomo al cristal, del cristal a las bandas, de las bandas a los portadores, de los portadores a la unión PN, y de la unión al diodo, al BJT, al MOSFET, a la compuerta lógica y a la fábrica.

Dentro de cada tema se sigue lo que en el curso llamamos aprendizaje conceptual progresivo, en cuatro fases: intuición (el fenómeno primero), construcción (el mecanismo físico), formalización (la ecuación, una vez que se entiende qué describe) y aplicación. La matemática no se elimina: se pospone hasta que tiene algo que describir. Este enfoque toma ideas de Arons (construcción conceptual antes de la formalización), de Hestenes (el modelo como objeto central del aprendizaje), de Mazur (preguntas conceptuales con retroalimentación inmediata) y, en general, de la investigación en enseñanza de la física, que exige evidencia empírica de que una intervención funciona.

En Tecpatl, cada fase tiene un lugar concreto. La simulación es la intuición: el estudiante mueve un control y ve qué pasa antes de leer nada. Las preguntas de predicción son la construcción: obligan a comprometerse con una respuesta y explican por qué las otras opciones fallan. La teoría es la formalización, y siempre cierra con el recuadro «Modelo y límites», que dice qué aproxima la ecuación y cuándo deja de valer. Los problemas, los experimentos guiados y el trazador son la aplicación.

## 3. Por qué estos modelos

Un laboratorio didáctico enfrenta una tensión permanente entre exactitud y legibilidad. Un simulador de dispositivos profesional (TCAD) resuelve Poisson y deriva-difusión de forma autoconsistente en dos o tres dimensiones, con modelos de movilidad, recombinación y estrechamiento del gap; su resultado es exacto pero opaco para quien empieza. Tecpatl elige el modelo más simple que todavía muestra el mecanismo, y declara lo que deja fuera.

Los criterios fueron tres. El primero es que el modelo sea el mismo que el estudiante encuentra en los libros del curso (Neamen; Sze y Ng; Streetman), para que la simulación y el pizarrón hablen el mismo idioma; por eso los parámetros del silicio son los de la tabla clásica y no los del Instituto Ioffe, y la diferencia se discute abiertamente en `VALIDACION.md`. El segundo es que el modelo responda en tiempo real en un celular, lo que excluye la solución numérica pesada en casi todas las estaciones. El tercero es que el modelo sea verificable: cada uno tiene una solución analítica o un cálculo independiente en Python contra el cual compararse.

Algunos ejemplos de lo que esto implica. La unión PN es una simulación de partículas en una dimensión con deriva, difusión y un campo recalculado con Poisson en cada paso; es autoconsistente en el campo, pero usa unidades propias y una recombinación simplificada, y no pretende reproducir la curva de un 1N4148 punto por punto (para eso está el panel en números reales, que usa la aproximación de agotamiento y el diodo de Shockley). Las bandas se construyen con una cadena de enlace fuerte, que muestra cómo un nivel atómico se abre en una banda pero no da la estructura de bandas real del silicio. El MOSFET usa la ley cuadrática con modulación de canal, que describe bien un transistor de compuerta larga y mal uno de 5 nm. Cada una de estas decisiones está escrita en su estación.

## 4. Verificación y validación

Conviene separar tres preguntas que suelen mezclarse. La verificación pregunta si el código resuelve bien su modelo; se responde con pruebas automáticas contra soluciones analíticas y contra cálculos independientes en Python, y en Tecpatl está hecha y automatizada en cada cambio. La validación física pregunta si el modelo describe dispositivos reales; se responde midiendo, y en Tecpatl la infraestructura está lista (trazador de curvas, formato de datos, scripts de ajuste) pero faltan las mediciones. La validación didáctica pregunta si los estudiantes aprenden más; se responde con un estudio, y está diseñada pero no realizada.

Cada estación muestra su estado en el recuadro «Modelo y límites»: cuántas pruebas la verifican y si su modelo ya se comparó con mediciones. El sitio no presenta como validado lo que solo está verificado.

## 5. Las actividades

Las preguntas de cada estación son de opción múltiple con retroalimentación por opción: la explicación de cada distractor dice qué idea previa representa y por qué falla. Siempre que se puede, la explicación remite a la simulación («compruébalo moviendo la temperatura»).

Los problemas usan datos aleatorios dentro de rangos físicos, de modo que dos estudiantes no tienen el mismo resultado y la respuesta no se puede copiar; cada problema ofrece pistas graduadas antes de la solución.

Los cinco experimentos guiados (diodo, LED, celda solar, BJT y MOSFET) siguen la secuencia de un laboratorio de caracterización real: predecir, medir (en la simulación o con el trazador), ajustar por mínimos cuadrados, reportar incertidumbres e intervalos de confianza, analizar residuos, detectar datos atípicos y comparar modelos. Con esto se busca que el estudiante aprenda a confiar en un número solo cuando sabe cuánto se puede equivocar.

La sección industrial (fabricación, fotolitografía, rendimiento, prueba de producción, hojas de datos) conecta cada concepto con la decisión que toma un ingeniero: por qué se usa EUV, por qué un chip grande es caro, por qué una banda de guarda reduce escapes a costa de rechazar piezas buenas.

## 6. Cómo se evaluará

La evaluación se plantea en tres niveles, de lo más inmediato a lo más exigente.

El primero es el diagnóstico antes y después. La página «Evaluación diagnóstica» tiene diez reactivos conceptuales, uno por idea central del curso, con distractores construidos a partir de las ideas previas del apartado 1. Se aplica en la primera semana y en la última, con un código anónimo por estudiante, y se calcula la ganancia normalizada de Hake, g = (después − antes)/(100 − antes). La versión 1.0 del instrumento debe pilotearse con un grupo para revisar la dificultad y la discriminación de cada reactivo, y eliminar o reescribir los que no funcionen, antes de usarla en un estudio formal.

El segundo es el análisis por reactivo y por estación. Las respuestas a las preguntas de cada estación quedan en la bitácora del estudiante, y con su consentimiento se pueden reunir para ver qué ideas previas persisten después de usar la simulación correspondiente.

El tercero es la comparación entre grupos. El diseño más sencillo que permite una conclusión es comparar la ganancia de un grupo que usa Tecpatl con la de un grupo del mismo semestre que lleva el curso tradicional, o con la del mismo profesor en un semestre anterior, sabiendo que ninguna de las dos comparaciones controla todo. A esto se agrega lo cualitativo: observar dónde se atoran los estudiantes y recoger su opinión sobre cada estación.

Cualquier recolección de datos de estudiantes requiere su consentimiento informado y el aval de la institución, y los datos deben anonimizarse antes de analizarse o publicarse.

## 7. Lo que Tecpatl no es

Tecpatl no es un simulador de dispositivos para diseño ni para investigación, y no debe usarse para predecir el comportamiento de un circuito real con exactitud. Tampoco sustituye el laboratorio físico: lo prepara y lo complementa. Su propósito es que un estudiante de ingeniería entienda el mecanismo detrás de cada ecuación, sepa cuándo esa ecuación deja de valer y pueda contrastarla con una medición.

## Referencias

- A. B. Arons, *Teaching Introductory Physics* (Wiley, 1997).
- D. Hestenes, «Toward a modeling theory of physics instruction», *Am. J. Phys.* 55, 440 (1987).
- E. Mazur, *Peer Instruction: A User's Manual* (Prentice Hall, 1997).
- R. R. Hake, «Interactive-engagement versus traditional methods: A six-thousand-student survey of mechanics test data for introductory physics courses», *Am. J. Phys.* 66, 64 (1998).
- C. E. Wieman, W. K. Adams y K. K. Perkins, «PhET: Simulations that enhance learning», *Science* 322, 682 (2008).
- D. A. Neamen, *Semiconductor Physics and Devices*, 4.ª ed. (McGraw-Hill, 2012).
- S. M. Sze y K. K. Ng, *Physics of Semiconductor Devices*, 3.ª ed. (Wiley, 2007).
