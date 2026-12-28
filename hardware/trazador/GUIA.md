# Trazador de curvas I-V con Arduino

Un instrumento barato (≈ 25 USD además del Arduino) para medir las curvas de los cinco experimentos del laboratorio con cientos de puntos en segundos. Los datos salen en el mismo formato CSV del laboratorio virtual y entran directo a los cuadernos y a `tools/validate_models.py`.

## ¿Por qué no solo el multímetro?

| | Multímetro a mano | Este trazador |
|---|---|---|
| Exactitud por punto | Mejor (0.1 a 0.5 %) | 0.1 a 0.3 % **después de calibrar con el multímetro** |
| Puntos por curva | 10 a 20 | 100 a 300 |
| Tiempo por curva | 10 a 20 min | Segundos (BJT: un par de minutos) |
| Autocalentamiento | Sí: el dispositivo se calienta mientras anotas | Menor, pero no nulo: arriba de unos 10 mA la unión sí se calienta durante el barrido (ver «Cuidados») |
| Corrientes de µA | Difícil | Sí (resolución ≈ 0.1 µA con R_s = 100 Ω) |

La idea es usar **los dos**: el multímetro calibra el trazador en tres puntos y el trazador mide la curva.

**No uses el ADC del Arduino:** tiene 10 bits (pasos de 4.9 mV) y no alcanza para la parte exponencial del diodo. Por eso va un ADS1115 de 16 bits.

## Material

| Pieza | Para qué | Notas |
|---|---|---|
| Arduino Uno o Nano | Controla todo por I²C y USB | |
| ADS1115 (módulo) | ADC de 16 bits, 4 canales, con amplificador programable | Dirección 0x48 (ADDR a GND) |
| 2 × MCP4725 (módulo) | DAC de 12 bits: fuentes A y B | Uno en 0x60 y otro en 0x61 (A0 a VCC). Algunos módulos vienen en 0x62/0x63: cámbialo en `trazador.ino` |
| LM358 o TL072 | Dos seguidores de voltaje | Alimentado con el eliminador (15 V recomendado) |
| TIP31 o BD139 | Refuerzo de corriente de la fuente A | Dentro del lazo del op-amp |
| Eliminador de 15 V, 1 A (sirve uno de 12 V) | Alimentación de la fuente A | Con 12 V la fuente A llega a unos 9.5 V, no a 10 V |
| R_s: 100 Ω 1 %, ½ W (y 10 Ω ½ W; 1 Ω 1 W para la celda) | Resistencia de sensado de corriente | Mídela con el multímetro |
| R_lim: 150 Ω, ½ W | Limita la corriente si el dispositivo está en corto o mal conectado | Entre el emisor del TIP31 y TP_A |
| 4 × 1 kΩ y 2 × BAT54S (o 8 diodos Schottky 1N5819) | Protección de las cuatro entradas del ADS1115 | Cada entrada: 1 kΩ en serie y diodos a GND y a 5 V |
| Fusible reajustable (PTC) de 100 mA | Protege la fuente A y el eliminador | En serie con la salida del eliminador hacia el colector del TIP31 |
| Disipador pequeño para el TIP31 | | Necesario si usas 15 V |
| R_B: 100 kΩ 1 % | Corriente de base del BJT | Mídela |
| Divisor: 20 kΩ y 10 kΩ 1 % | Baja hasta 10 V al rango del ADS1115 | |
| 2 × 10 kΩ | Ganancia 2 de la fuente A | |
| Protoboard o placa perforada, zócalo de 3 pines | | |

## Circuito

```
            Fuente A (0 a 10 V)                              Fuente B (0 a 5 V)
 MCP4725 A ──(+)LM358─┬─ base TIP31                MCP4725 B ──(+)LM358──┬── TP_B ──[R_B 100 kΩ]── nodo B
              (−)─────┤   colector: PTC 100 mA → eliminador     (−)───────┘                (BJT: base;
              10 kΩ   └── emisor TIP31 ──[R_lim 150 Ω]── TP_A                              MOSFET: compuerta,
              al emisor,                                                                   con un puente en R_B)
              10 kΩ a GND  (ganancia 2)

   TP_A ──┬── DISPOSITIVO (lado alto: ánodo, colector o drenaje)
          │          │
       [20 kΩ]       └── lado bajo (cátodo, emisor o fuente) ── nodo S ──[R_s]── GND
          ├── ADS A0
       [10 kΩ]
          │
         GND
   ADS A1 = nodo S        ADS A2 = TP_B        ADS A3 = nodo B
   Cada entrada del ADS1115 (A0 a A3) pasa por 1 kΩ en serie y tiene un diodo Schottky a GND y otro a 5 V:

       nodo ──[1 kΩ]──┬── ADS Ax
                      ├──|◄── 5 V      (cátodo a 5 V)
                      └──►|── GND      (ánodo a GND)

   Todas las tierras juntas: Arduino, ADS1115, MCP4725, LM358, eliminador.
```

Lo que mide cada canal y cómo lo usa `trazador.py`:

| Canal | Mide | Se usa para |
|---|---|---|
| A0 | TP_A / 3 (divisor) | Voltaje del lado alto |
| A1 | Voltaje en R_s | Corriente: I = V_A1 / R_s |
| A2 | Salida de la fuente B | Corriente de base: I_B = (V_A2 − V_A3) / R_B |
| A3 | Nodo B (base o compuerta) | V_BE o V_GS |

## Conexiones por experimento

| Experimento | Lado alto (TP_A) | Lado bajo (nodo S) | Nodo B | R_s | Comando |
|---|---|---|---|---|---|
| Diodo 1N4148 | Ánodo | Cátodo | — | 100 Ω | `diodo --T 297` |
| LED | Ánodo (pata larga) | Cátodo | — | 100 Ω | `led --lam 630` (un archivo por juego de LED; repite con cada color) |
| BJT NPN (2N2222, BC547) | Colector | Emisor | Base, por R_B | 100 Ω | `bjt --ib 10 20 30 40` |
| MOSFET 2N7000 | Drenaje | Fuente | Compuerta, R_B puenteada | 100 Ω | `mosfet --vds 5` |
| Celda o minipanel solar | + de la celda (fuente A desconectada) | El 2N7000 hace de carga: drenaje a +, fuente al nodo S; − de la celda a GND | Compuerta del 2N7000 | 1 Ω | `solar --rs 1 --G 800` |

**Modo lote (prueba de producción).** Mide un dispositivo tras otro en el mismo punto de prueba de la hoja de datos y escribe un CSV que se pega en la estación «Prueba de producción»:

- Diodos: `python3 trazador.py lote --puerto COM5 --dispositivo 1N4148 --n 20` mide V_F a 10 mA (conexión como en el experimento del diodo).
- MOSFET: `python3 trazador.py lote --puerto COM5 --dispositivo 2N7000 --tipo mosfet --n 20` mide V_GS(th) a 1 mA con la compuerta unida al drenaje en el lado alto (así V_GS = V_DS, como pide la hoja de datos).

El programa pide cambiar de dispositivo entre mediciones.

Para el diodo a otra temperatura: mételo en una bolsa delgada dentro de agua tibia con un termómetro y corre otra vez con la nueva `--T` y el mismo `--salida`; las filas se agregan al mismo archivo.

## Uso

1. Instala en el IDE de Arduino las bibliotecas **Adafruit ADS1X15** y **Adafruit MCP4725**, y carga `trazador/trazador.ino`.
2. En la computadora: `pip install pyserial matplotlib`.
3. `python3 trazador.py puertos` para ver el puerto (COM5, /dev/ttyUSB0, etc.).
4. **Calibración** (una vez, o si cambias resistencias): `python3 trazador.py calibrar --puerto COM5`. Te pide medir con el multímetro el pin de 5 V, R_s, R_B y el voltaje en TP_A en tres puntos, y guarda `calibracion.json`.
5. Mide, por ejemplo: `python3 trazador.py diodo --puerto COM5 --dispositivo 1N4148 --T 297 --grafica`.
6. El CSV queda en `data/mediciones/` con un `.md` al lado para anotar el montaje. Después: `python3 tools/validate_models.py`.

Sin hardware, `--simular` recorre todo el flujo con modelos simples. Sirve para probar la instalación y para mostrar en clase qué hace cada barrido.

## Antes de conectar un dispositivo

El modo simulado prueba el programa, no el circuito. Antes de la primera medición real:

1. Sin dispositivo, barre la fuente A y mide TP_A con el multímetro: debe subir de 0 hasta unos 9.5 V (12 V de alimentación) o 10 V (15 V). Si se queda corta, revisa la alimentación del LM358.
2. Pon una resistencia de 1 kΩ en lugar del dispositivo y mide su curva: debe salir una recta con pendiente 1/1000 dentro del 1 %. Es la mejor prueba de que la calibración y las cuentas están bien.
3. Pon un puente (corto) en lugar del dispositivo y lleva la fuente A al máximo: la corriente debe quedarse en unos 40 mA, y con el multímetro ningún pin del ADS1115 debe pasar de 5 V.

## Cuidados

- **Por qué R_lim y las protecciones.** El límite `--imax` es de software: si el dispositivo está en corto, mal conectado o al revés, el programa no alcanza a reaccionar. Sin R_lim, un corto pondría los 10 V completos sobre R_s y sobre la entrada A1, que se dañaría (el máximo absoluto del ADS1115 es su alimentación más 0.3 V, es decir 5.3 V). Con R_lim de 150 Ω la corriente de corto queda en unos 40 mA (4 V en R_s), y la resistencia de 1 kΩ con los diodos Schottky protege cada entrada aunque falle todo lo demás. R_lim queda fuera del lazo del op-amp, así que la corriente baja el voltaje que llega al dispositivo; no importa, porque el programa mide el voltaje real en TP_A y en el nodo S.
- **Margen de la fuente A.** El LM358 no llega a su alimentación (le faltan unos 1.5 V) y el TIP31 resta otros 0.7 a 1 V. Con 12 V, la fuente A llega a unos 9.5 V; con 15 V, a los 10 V completos. A eso hay que restarle la caída en R_lim y en R_s cuando circula corriente: con 20 mA son unos 5 V. Para un BJT con V_CE alto o un LED azul a 20 mA, usa el eliminador de 15 V.
- **Autocalentamiento.** El 1N4148 tiene una resistencia térmica de unión a ambiente de unos 350 K/W. A 100 mA disipa unos 0.1 W y la unión se calienta unos 35 °C; como el voltaje del diodo baja unos 2 mV por grado, la curva se corre unos 70 mV y el factor de idealidad que ajustas sale mal. **Para ajustar n e I_s, no pases de 10 mA** (unos 2 °C). Si de todas formas quieres la parte de alta corriente, cambia R_s a 10 Ω y trátala como una medición aparte, sabiendo que está caliente.
- La corriente se limita por software a `--imax` (20 mA por omisión). Para LED no subas de 20 mA.
- El divisor protege la entrada A0 hasta 10 V. **Ningún canal del ADS1115 debe pasar de 5.3 V.**

- En el BJT, la caída en R_s del emisor cambia I_B al subir I_C; el programa reajusta la base en cada punto para mantener I_B constante (por eso tarda más). En una prueba con el simulador, sin ese reajuste V_A salía 20 % alto.
- La celda solar: usa una lámpara fija a distancia constante y mide la irradiancia con un luxómetro (con luz solar, unos 100 a 120 lux por cada W/m²; con lámparas el factor cambia, así que úsalo solo como referencia relativa).
