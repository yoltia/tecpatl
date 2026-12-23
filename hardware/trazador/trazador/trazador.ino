/*
  Trazador de curvas I-V para Tecpatl, laboratorio virtual de semiconductores.

  El Arduino es solo un instrumento: fija dos voltajes (DAC A y DAC B) y mide cuatro canales.
  Toda la lógica de los barridos vive en Python (trazador.py).

  Hardware (ver GUIA.md):
    - Arduino Uno o Nano
    - ADS1115 (ADC de 16 bits) en 0x48
    - MCP4725 A (DAC de 12 bits) en 0x60 -> seguidor con ganancia 2 -> fuente A (0 a 10 V)
    - MCP4725 B (DAC de 12 bits) en 0x61 -> seguidor -> fuente B (0 a 5 V)

  Bibliotecas (Administrador de bibliotecas del IDE de Arduino):
    - Adafruit ADS1X15
    - Adafruit MCP4725

  Protocolo serie, 115200 baudios, una orden por línea:
    ID            -> TRAZADOR 1
    A <mV>        -> OK      (salida del DAC A en milivolts, 0 a 5000; la fuente A da el doble)
    B <mV>        -> OK      (salida del DAC B en milivolts, 0 a 5000)
    M <n>         -> M v0 v1 v2 v3   (voltajes en las entradas del ADS1115, en volts, promedio de n lecturas)
    Z             -> OK      (las dos fuentes a cero)
*/
#include <Wire.h>
#include <Adafruit_ADS1X15.h>
#include <Adafruit_MCP4725.h>

Adafruit_ADS1115 ads;
Adafruit_MCP4725 dacA, dacB;
const float VDD_DAC = 5.0;     // referencia de los DAC: el voltaje de 5 V del Arduino (medirlo y calibrar en Python)

// Rangos del amplificador del ADS1115, de mayor a menor, con su voltaje a escala completa
const adsGain_t GAINS[] = { GAIN_TWOTHIRDS, GAIN_ONE, GAIN_TWO, GAIN_FOUR, GAIN_EIGHT, GAIN_SIXTEEN };
const float FS[] = { 6.144, 4.096, 2.048, 1.024, 0.512, 0.256 };

void setDac(Adafruit_MCP4725 &d, long mv) {
  if (mv < 0) mv = 0;
  if (mv > 5000) mv = 5000;
  d.setVoltage((uint16_t)(mv / (VDD_DAC * 1000.0) * 4095.0 + 0.5), false);
}

// Lee un canal escogiendo el rango más fino que no se sature (autorrango)
float readAuto(uint8_t ch) {
  for (uint8_t g = 0; g < 6; g++) {
    ads.setGain(GAINS[g]);
    int16_t raw = ads.readADC_SingleEnded(ch);
    float v = raw * FS[g] / 32768.0;
    bool last = (g == 5);
    // si cabe en el siguiente rango (con 10 % de margen), sigue bajando; si no, este es el bueno
    if (last || fabs(v) > 0.9 * FS[g + 1]) return v;
  }
  return 0;
}

void setup() {
  Serial.begin(115200);
  Wire.begin();
  Wire.setClock(400000);
  if (!ads.begin(0x48)) { Serial.println("ERROR ADS1115"); }
  ads.setDataRate(RATE_ADS1115_128SPS);
  dacA.begin(0x60);
  dacB.begin(0x61);
  setDac(dacA, 0);
  setDac(dacB, 0);
}

void loop() {
  if (!Serial.available()) return;
  String s = Serial.readStringUntil('\n');
  s.trim();
  if (s == "ID") { Serial.println("TRAZADOR 1"); return; }
  if (s == "Z") { setDac(dacA, 0); setDac(dacB, 0); Serial.println("OK"); return; }
  char c = s.charAt(0);
  long arg = s.substring(1).toInt();
  if (c == 'A') { setDac(dacA, arg); Serial.println("OK"); return; }
  if (c == 'B') { setDac(dacB, arg); Serial.println("OK"); return; }
  if (c == 'M') {
    int n = arg < 1 ? 4 : (arg > 64 ? 64 : arg);
    float acc[4] = { 0, 0, 0, 0 };
    for (int k = 0; k < n; k++)
      for (uint8_t ch = 0; ch < 4; ch++) acc[ch] += readAuto(ch);
    Serial.print("M");
    for (uint8_t ch = 0; ch < 4; ch++) { Serial.print(' '); Serial.print(acc[ch] / n, 6); }
    Serial.println();
    return;
  }
  Serial.println("ERROR orden desconocida");
}
