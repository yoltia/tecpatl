"""Trazador de curvas I-V con Arduino (ver GUIA.md).

Hace los barridos de los cinco experimentos del laboratorio y guarda un CSV con las MISMAS columnas
que el laboratorio virtual, listo para los cuadernos de Python y para tools/validate_models.py.

Ejemplos:
  python3 trazador.py puertos                                  # lista los puertos serie
  python3 trazador.py calibrar --puerto COM5                   # calibración con el multímetro (una vez)
  python3 trazador.py diodo  --puerto COM5 --dispositivo 1N4148 --T 297
  python3 trazador.py led    --puerto COM5 --dispositivo rojo --lam 630
  python3 trazador.py bjt    --puerto COM5 --dispositivo 2N2222 --ib 10 20 30 40
  python3 trazador.py mosfet --puerto COM5 --dispositivo 2N7000 --vds 5
  python3 trazador.py solar  --puerto COM5 --dispositivo panel5V --G 800
  python3 trazador.py diodo  --simular                         # sin hardware: prueba todo el flujo

Requiere: pip install pyserial  (y matplotlib si quieres --grafica)
"""
import argparse, csv, datetime, json, math, random, sys, time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
CAL_FILE = AQUI / 'calibracion.json'
CAL0 = {
    'vdd': 5.0,      # V, referencia de los DAC (los 5 V del Arduino; mídelos)
    'gainA': 2.0,    # ganancia del seguidor de la fuente A
    'K0': 3.0,       # factor del divisor del canal A0 (20 kΩ + 10 kΩ -> 3)
    'Rs': 100.0,     # Ω, resistencia de sensado (mídela con el multímetro)
    'Rlim': 150.0,   # Ω, limitadora de la fuente A (solo la usa el modo simulado; las mediciones reales leen TP_A)
    'RB': 100e3,     # Ω, resistencia de base del BJT (mídela)
}
COLS = {
    'lote': ['dispositivo', 'parámetro', 'valor', 'unidad'],
    'diodo': ['T (K)', 'V (V)', 'I (mA)'],
    'led': ['λ (nm)', 'V (V)', 'I (mA)'],
    'solar': ['G (W/m²)', 'R (Ω)', 'V (V)', 'I (A)', 'P (W)'],
    'bjt': ['I_B (µA)', 'V_CE (V)', 'I_C (mA)'],
    'mosfet': ['V_DS (V)', 'V_GS (V)', 'I_D (mA)'],
}


def cargar_cal():
    cal = dict(CAL0)
    if CAL_FILE.exists():
        cal.update(json.loads(CAL_FILE.read_text()))
    return cal


# ---------------------------------------------------------------- instrumentos
class Arduino:
    def __init__(self, puerto):
        import serial
        self.s = serial.Serial(puerto, 115200, timeout=3)
        time.sleep(2.0)  # el Arduino se reinicia al abrir el puerto
        self.s.reset_input_buffer()
        if not self.orden('ID').startswith('TRAZADOR'):
            sys.exit('El dispositivo no responde como trazador. ¿Cargaste trazador.ino?')

    def orden(self, txt):
        self.s.write((txt + '\n').encode())
        r = self.s.readline().decode().strip()
        if r.startswith('ERROR'):
            raise RuntimeError(r)
        return r

    def dac(self, canal, mv):
        self.orden(f'{canal} {int(round(max(0, min(5000, mv))))}')

    def medir(self, n=8):
        r = self.orden(f'M {n}').split()
        return [float(x) for x in r[1:5]]

    def cero(self):
        self.orden('Z')


class Simulado:
    """Resuelve el circuito con modelos simples. Sirve para probar el flujo sin hardware."""
    VT = 0.025852

    def __init__(self, exp, cal, args):
        self.exp, self.c, self.a, self.mv = exp, cal, args, {'A': 0, 'B': 0}
        self.var = {'Is': 1.0, 'Vt': 0.0}
        T = getattr(args, 'T', 300) or 300
        self.VTT = 8.617333e-5 * T
        lam = getattr(args, 'lam', 630) or 630
        self.led_Is = 1e-3 / (math.exp(1239.84 / lam / (2 * 0.025852)) - 1)   # 1 mA a V ≈ hc/λ con n = 2

    def nuevo(self):
        # otro dispositivo de la misma bolsa: pequeñas variaciones de fabricación
        self.var = {'Is': math.exp(random.gauss(0, 0.18)), 'Vt': random.gauss(0, 0.2)}

    def dac(self, canal, mv):
        self.mv[canal] = max(0, min(5000, mv))

    def cero(self):
        self.mv = {'A': 0, 'B': 0}

    @staticmethod
    def _bis(f, lo, hi, n=80):
        flo = f(lo)
        for _ in range(n):
            m = 0.5 * (lo + hi); fm = f(m)
            if (fm > 0) == (flo > 0): lo, flo = m, fm
            else: hi = m
        return 0.5 * (lo + hi)

    def medir(self, n=8):
        c = self.c
        VA = self.mv['A'] / 1000 * c['gainA']
        VB = self.mv['B'] / 1000
        Rs, Rl = c['Rs'], c.get('Rlim', 150.0)
        e = self.exp
        mos_lote = e == 'lote' and (self.a.tipo == 'mosfet')
        if e in ('diodo', 'led') or (e == 'lote' and not mos_lote):
            if e in ('diodo', 'lote'):
                T = getattr(self.a, 'T', 300) or 300
                Is = 2.52e-9 * (T / 300) ** (3 / 1.752) * math.exp(-1.11 / (1.752 * self.VTT) * (1 - T / 300)) * self.var['Is']
                Vd = lambda I: 1.752 * self.VTT * math.log(I / Is + 1) + 0.568 * I
            else:
                Vd = lambda I: 2 * self.VT * math.log(I / self.led_Is + 1) + 15 * I
            I = self._bis(lambda I: Vd(I) + I * (Rs + Rl) - VA, 0, VA / (Rs + Rl) + 1e-12) if VA > 0 else 0
            m = [(VA - I * Rl) / c['K0'], I * Rs, VB, VB]
        elif mos_lote:   # compuerta unida al drenaje: V_GS = V_DS
            Vt, K = 2.1 + self.var['Vt'], 0.11
            Id = lambda v: K * max(v - Vt, 0) ** 2
            I = self._bis(lambda I: I - Id(VA - I * (Rs + Rl)), 0, VA / (Rs + Rl) + 1e-12) if VA > 0 else 0
            m = [(VA - I * Rl) / c['K0'], I * Rs, VB, VB]
        elif e == 'mosfet':
            Vt, K, lam = 2.1, 0.11, 0.02    # A/V², típico de un 2N7000 pequeño
            def Id(vgs, vds):
                ov = vgs - Vt
                if ov <= 0: return 1e-9 * math.exp(ov / 0.08)
                return K * (2 * ov * vds - vds * vds) * (1 + lam * vds) if vds < ov else K * ov * ov * (1 + lam * vds)
            I = self._bis(lambda I: I - Id(VB - I * Rs, VA - I * (Rs + Rl)), 0, VA / (Rs + Rl) + 1e-12) if VA > 0 else 0
            m = [(VA - I * Rl) / c['K0'], I * Rs, VB, VB]
        elif e == 'bjt':
            Isb, beta, VAe = 1e-16, 180, 75
            Ib = Ic = 0
            for _ in range(80):   # base y colector acoplados por la caída en R_s del emisor
                Ie = Ic + Ib
                Ib = self._bis(lambda x: VB - self.VT * math.log(x / Isb + 1) - x * c['RB'] - (Ic + x) * Rs, 0, VB / c['RB'] + 1e-15) if VB > 0 else 0
                Vce = max(VA - Ic * Rl - (Ic + Ib) * Rs, 0)
                Ic = 0.5 * Ic + 0.5 * beta * Ib * (1 + Vce / VAe) * (1 - math.exp(-Vce / 0.08))
            Vbe = self.VT * math.log(Ib / Isb + 1) if Ib > 0 else 0
            Ie = Ic + Ib
            m = [(VA - Ic * Rl) / c['K0'], Ie * Rs, VB, Vbe + Ie * Rs]
        elif e == 'solar':
            IL = 0.08 * (getattr(self.a, 'G', 1000) or 1000) / 1000
            I0, nV, Vt, K = 1e-9, 8 * 1.3 * self.VT, 2.1, 0.11    # minipanel de 8 celdas
            cell = lambda V: IL - I0 * (math.exp(V / nV) - 1)
            def Id(vgs, vds):
                ov = vgs - Vt
                if ov <= 0: return 0.0
                return K * (2 * ov * vds - vds * vds) if vds < ov else K * ov * ov
            V = self._bis(lambda V: cell(V) - Id(VB - cell(V) * Rs, V - cell(V) * Rs), 0, nV * math.log(IL / I0 + 1))
            m = [V / c['K0'], max(cell(V), 0) * Rs, VB, VB]
        return [x + random.gauss(0, 2e-5) for x in m]


# ---------------------------------------------------------------- lectura convertida a magnitudes
def magnitudes(m, cal):
    Vtop = m[0] * cal['K0']
    return {'Vtop': Vtop, 'Is': m[1] / cal['Rs'], 'Vlow': m[1], 'VBdrive': m[2], 'VBnode': m[3],
            'Ib': (m[2] - m[3]) / cal['RB']}


# ---------------------------------------------------------------- barridos
def barrido_dos_terminales(ins, cal, imax, vmin=0.0, paso_mv=5):
    """Diodo o LED: sube la fuente A hasta llegar a la corriente máxima."""
    filas = []
    mv = 0
    while mv <= 5000:
        ins.dac('A', mv); time.sleep(0.002)
        q = magnitudes(ins.medir(), cal)
        V, I = q['Vtop'] - q['Vlow'], q['Is']
        if V >= vmin:
            filas.append((V, I))
        if I >= imax:
            break
        # pasos más cortos cuando la corriente crece rápido
        mv += paso_mv if I > 1e-4 else 4 * paso_mv
    ins.cero()
    return filas


def ajustar(ins, canal, objetivo, medir_fn, mv0, lo=0, hi=5000, tol=0.02, it=25):
    """Busca el valor del DAC que lleva medir_fn() al objetivo (bisección; la respuesta es creciente)."""
    mv = mv0
    for _ in range(it):
        ins.dac(canal, mv); time.sleep(0.002)
        v = medir_fn()
        if abs(v - objetivo) <= tol * abs(objetivo):
            return mv, v
        if v < objetivo: lo = mv
        else: hi = mv
        mv = 0.5 * (lo + hi)
    return mv, v


def correr(exp, ins, cal, a):
    filas = []
    if exp == 'diodo':
        for V, I in barrido_dos_terminales(ins, cal, a.imax * 1e-3, vmin=0.25):
            filas.append([a.T, V, I * 1e3])
    elif exp == 'led':
        for V, I in barrido_dos_terminales(ins, cal, a.imax * 1e-3, vmin=0.5):
            filas.append([a.lam, V, I * 1e3])
    elif exp == 'bjt':
        for ib in a.ib:
            ins.dac('A', 1000)
            mvB, got = ajustar(ins, 'B', ib * 1e-6, lambda: magnitudes(ins.medir(), cal)['Ib'], 2500)
            if abs(got / (ib * 1e-6) - 1) > 0.05:
                print(f'  aviso: I_B = {got * 1e6:.1f} µA en lugar de {ib} µA (revisa R_B)')
            for mv in list(range(0, 400, 20)) + list(range(400, 5001, 200)):
                ins.dac('A', mv); time.sleep(0.002)
                # la caída en R_s del emisor cambia I_B al subir I_C: se reajusta la base en cada punto
                mvB, _ = ajustar(ins, 'B', ib * 1e-6, lambda: magnitudes(ins.medir(), cal)['Ib'], mvB, lo=max(0, mvB - 400), hi=min(5000, mvB + 400), tol=0.005)
                q = magnitudes(ins.medir(), cal)
                Ic = q['Is'] - q['Ib']
                if Ic * 1e3 > a.imax: break
                filas.append([ib, q['Vtop'] - q['Vlow'], Ic * 1e3])
        ins.cero()
    elif exp == 'mosfet':
        mvA = 2500
        for vgs_mv in range(0, 5001, 50):
            ins.dac('B', vgs_mv)
            mvA, _ = ajustar(ins, 'A', a.vds, lambda: (lambda q: q['Vtop'] - q['Vlow'])(magnitudes(ins.medir(), cal)), mvA, tol=0.01)
            q = magnitudes(ins.medir(), cal)
            ID = q['Is']
            filas.append([a.vds, q['VBnode'] - q['Vlow'], ID * 1e3])
            if ID * 1e3 > a.imax: break
        ins.cero()
    elif exp == 'lote':
        # prueba de producción: un dispositivo tras otro, el mismo punto de prueba de la hoja de datos
        mosfet = a.dispositivo.upper().startswith('2N7000') or a.tipo == 'mosfet'
        for k in range(1, a.n + 1):
            if not isinstance(ins, Simulado):
                input(f'Coloca el dispositivo {k} de {a.n} y presiona Enter… ')
            else:
                ins.nuevo()
            if mosfet:   # V_GS(th): compuerta unida al drenaje (en el lado alto), I_D = 1 mA
                mv, _ = ajustar(ins, 'A', 1e-3, lambda: magnitudes(ins.medir(), cal)['Is'], 1500, tol=0.01)
                q = magnitudes(ins.medir(16), cal); filas.append([k, 'V_GS(th) a 1 mA', q['Vtop'] - q['Vlow'], 'V'])
            else:        # V_F a 10 mA
                mv, _ = ajustar(ins, 'A', 10e-3, lambda: magnitudes(ins.medir(), cal)['Is'], 1500, tol=0.005)
                q = magnitudes(ins.medir(16), cal); filas.append([k, 'V_F a 10 mA', q['Vtop'] - q['Vlow'], 'V'])
            ins.cero()
            print(f'  {k}: {filas[-1][1]} = {filas[-1][2]:.4f} V')
    elif exp == 'solar':
        for mv in [0] + list(range(1500, 5001, 50)):
            ins.dac('B', mv); time.sleep(0.005)
            q = magnitudes(ins.medir(), cal)
            V, I = q['Vtop'], q['Is']
            filas.append([a.G, V / I if I > 1e-9 else float('inf'), V, I, V * I])
        ins.cero()
    return filas


# ---------------------------------------------------------------- calibración
def calibrar(ins, cal):
    print('Calibración. Necesitas el multímetro. Quita cualquier dispositivo del zócalo.')
    cal['vdd'] = float(input('1) Mide el pin 5V del Arduino contra GND y escribe el valor (V): '))
    cal['Rs'] = float(input('2) Mide la resistencia de sensado R_s (Ω): '))
    cal['RB'] = float(input('3) Mide la resistencia de base R_B (Ω): '))
    print('4) Conecta una resistencia de 1 kΩ en el zócalo (de A a R_s).')
    xs, ys = [], []
    for mv in (1000, 2500, 4000):
        ins.dac('A', mv); time.sleep(0.3)
        m = ins.medir(16)
        v = float(input(f'   Con el DAC A en {mv} mV, mide el voltaje en el punto TP_A (lado alto del zócalo) contra GND (V): '))
        xs.append(m[0]); ys.append(v)
    ins.cero()
    cal['K0'] = sum(x * y for x, y in zip(xs, ys)) / sum(x * x for x in xs)   # mínimos cuadrados por el origen
    cal['gainA'] = ys[-1] / (4.0 * cal['vdd'] / 5.0)   # el DAC da mv/1000 · V_dd/5
    CAL_FILE.write_text(json.dumps(cal, indent=1))
    print(f'Listo: K0 = {cal["K0"]:.4f}, ganancia A = {cal["gainA"]:.3f}. Guardado en {CAL_FILE.name}.')


# ---------------------------------------------------------------- principal
def main():
    p = argparse.ArgumentParser(description='Trazador de curvas I-V con Arduino')
    p.add_argument('exp', choices=['puertos', 'calibrar', *COLS])
    p.add_argument('--n', type=int, default=20, help='dispositivos a medir en modo lote')
    p.add_argument('--tipo', choices=['diodo', 'mosfet'], default='diodo', help='tipo de dispositivo en modo lote')
    p.add_argument('--puerto'); p.add_argument('--simular', action='store_true')
    p.add_argument('--dispositivo', default='dut'); p.add_argument('--salida')
    p.add_argument('--T', type=float, default=298.0, help='temperatura del dispositivo en K (diodo)')
    p.add_argument('--lam', type=float, default=630.0, help='longitud de onda del LED en nm')
    p.add_argument('--ib', type=float, nargs='+', default=[10, 20, 30, 40], help='corrientes de base en µA')
    p.add_argument('--vds', type=float, default=5.0, help='V_DS fijo en V (MOSFET)')
    p.add_argument('--G', type=float, default=1000.0, help='irradiancia en W/m² (solar)')
    p.add_argument('--imax', type=float, default=20.0, help='corriente máxima en mA')
    p.add_argument('--rs', type=float, help='R_s en Ω si usas otra distinta a la calibrada (por ejemplo 1 Ω para la celda solar)')
    p.add_argument('--grafica', action='store_true')
    a = p.parse_args()

    if a.exp == 'puertos':
        from serial.tools import list_ports
        for x in list_ports.comports(): print(x.device, '-', x.description)
        return
    cal = cargar_cal()
    if a.rs: cal['Rs'] = a.rs
    if a.simular:
        ins = Simulado(a.exp, cal, a)
    else:
        if not a.puerto: sys.exit('Indica --puerto (usa "python3 trazador.py puertos" para verlos) o usa --simular.')
        ins = Arduino(a.puerto)
    if a.exp == 'calibrar':
        if a.simular: sys.exit('La calibración necesita el hardware.')
        return calibrar(ins, cal)
    if not CAL_FILE.exists() and not a.simular:
        print('Aviso: no hay calibración; uso valores nominales. Corre "calibrar" para mejorar la exactitud.')

    t0 = time.time()
    filas = correr(a.exp, ins, cal, a)
    origen = 'simulacion' if a.simular else 'laboratorio'
    fecha = datetime.date.today().isoformat()
    if a.salida: out = Path(a.salida)
    elif a.simular: out = Path('/tmp' if Path('/tmp').exists() else '.') / f'{a.exp}_{a.dispositivo}_{fecha}_simulado.csv'
    else: out = RAIZ / 'data' / 'mediciones' / f'{a.exp}_{a.dispositivo}_{fecha}.csv'
    out.parent.mkdir(parents=True, exist_ok=True)
    # si ya existe (por ejemplo, otra temperatura del mismo diodo), se agregan filas
    nuevo = not out.exists()
    with open(out, 'a', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        if nuevo: w.writerow(COLS[a.exp] + ['origen'])
        for r in filas: w.writerow([f'{x:.6g}' if isinstance(x, float) else x for x in r] + [origen])
    print(f'{len(filas)} puntos en {time.time() - t0:.1f} s -> {out}')
    if not a.simular and nuevo:
        meta = out.with_suffix('.md')
        meta.write_text(f'# {out.name}\n\n- Dispositivo: {a.dispositivo}\n- Fecha: {fecha}\n- Instrumento: trazador Arduino + ADS1115 + MCP4725\n'
                        f'- Calibración: {json.dumps(cal)}\n- Montaje y observaciones: (completar)\n')
    if a.grafica:
        import matplotlib.pyplot as plt
        x, y = {'diodo': (1, 2), 'led': (1, 2), 'solar': (2, 3), 'bjt': (1, 2), 'mosfet': (1, 2)}[a.exp]
        plt.plot([r[x] for r in filas], [r[y] for r in filas], '.')
        plt.xlabel(COLS[a.exp][x]); plt.ylabel(COLS[a.exp][y])
        if a.exp == 'diodo': plt.yscale('log')
        plt.show()


if __name__ == '__main__':
    main()
