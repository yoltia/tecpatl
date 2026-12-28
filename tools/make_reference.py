"""Genera valores de referencia con implementaciones INDEPENDIENTES en Python.

Las simulaciones del laboratorio están en JavaScript. Aquí se recalculan las mismas magnitudes
por otro camino (otro lenguaje, otras unidades y, donde se puede, otro método numérico),
y el resultado se guarda en src/js/reference.js. La página de pruebas compara ambos.
Si alguien cambia un modelo o una constante en un lado y no en el otro, las pruebas fallan.

Uso:  python3 tools/make_reference.py
Requiere numpy.
"""
import json, math, re, datetime
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent

# Las constantes se LEEN de constants.js para comparar modelos, no tablas: si una constante
# cambia, la referencia debe regenerarse (y el cambio queda visible en el control de versiones).
src = (ROOT / 'src/js/constants.js').read_text()
def num(name, block=None):
    text = src if block is None else block
    m = re.search(r'\b' + name + r':\s*([-\d.e]+)', text)
    return float(m.group(1))
Si_block = re.search(r"Si: \{\s*n: 'Si'[^}]*\}", src).group(0)
Si = {k: num(k, Si_block) for k in ['Eg0', 'a', 'b', 'Nc', 'Nv', 'ni300', 'eps']}

# Constantes fundamentales del SI (exactas o CODATA 2018), escritas aquí de forma independiente.
q, h, kJ, m0, eps0 = 1.602176634e-19, 6.62607015e-34, 1.380649e-23, 9.1093837015e-31, 8.8541878128e-12
hbar, kB = h / (2 * math.pi), kJ / q

def Eg(T): return Si['Eg0'] - Si['a'] * T * T / (T + Si['b'])
def ni(T):  # n_i(T) = n_i(300) (T/300)^{3/2} exp[(Eg(300)/300 − Eg(T)/T)/(2k)]
    return Si['ni300'] * (T / 300) ** 1.5 * math.exp((Eg(300) / 300 - Eg(T) / T) / (2 * kB))

def bisect(f, lo, hi, n=200):
    flo = f(lo)
    for _ in range(n):
        mid = 0.5 * (lo + hi); fm = f(mid)
        if (fm > 0) == (flo > 0): lo, flo = mid, fm
        else: hi = mid
    return 0.5 * (lo + hi)

cases = []
def add(group, name, js, expected, tol):
    # 10 cifras significativas: muy por debajo de cualquier tolerancia, y el archivo sale idéntico
    # aunque numpy o el procesador cambien el último dígito (así la revisión de GitHub Actions no falla)
    if isinstance(expected, float): expected = float(f'{expected:.10g}')
    cases.append({'grupo': group, 'nombre': name, 'js': js, 'esperado': expected, 'tol': tol})

# 1. Portadores: neutralidad de carga resuelta por bisección sobre E_F (no con la fórmula cerrada).
for T, ND, NA in [(300, 1e16, 0), (300, 0, 1e17), (400, 1e14, 0), (500, 1e15, 0), (300, 1e16, 3e15), (250, 1e15, 0)]:
    kT, n_i = kB * T, ni(T)
    u = bisect(lambda x: n_i * math.exp(x) - n_i * math.exp(-x) - (ND - NA), -60, 60)   # u = (E_F − E_i)/kT
    add('Portadores', f'n en Si con T = {T} K, N_D = {ND:.0e}, N_A = {NA:.0e}', f"L.phys.carriers('Si', {T}, {ND}, {NA}).n", n_i * math.exp(u), 1e-6)
    add('Portadores', f'E_F − E_i en Si con T = {T} K, N_D = {ND:.0e}, N_A = {NA:.0e}', f"(r => r.EF - r.Ei)(L.phys.carriers('Si', {T}, {ND}, {NA}))", u * kT, 1e-5)

# 2. Unión PN: se integra Poisson numéricamente en unidades SI y se busca el ancho W por bisección.
def pn_numeric(NA, ND, V):
    Vbi = kB * 300 * math.log(NA * ND / ni(300) ** 2)
    eps = Si['eps'] * eps0
    NAm, NDm = NA * 1e6, ND * 1e6
    def drop(W):  # caída de potencial con la zona de agotamiento de ancho W y carga neutra
        # malla propia para cada lado: el lado muy dopado es delgadísimo y necesita sus propios puntos
        xp = W * NDm / (NAm + NDm); xa = np.linspace(-xp, 0, 4001); xb = np.linspace(0, W - xp, 4001)
        Ea = -q * NAm * (xa + xp) / eps                      # campo en el lado p: dE/dx = −qN_A/ε
        Eb = Ea[-1] + q * NDm * xb / eps                     # campo en el lado n: dE/dx = +qN_D/ε
        return np.trapezoid(Ea, xa) + np.trapezoid(Eb, xb), min(Ea.min(), Eb.min())
    W = bisect(lambda w: -drop(w)[0] - (Vbi - V), 1e-9, 1e-4, 80)
    return Vbi, W * 100, -drop(W)[1] / 100   # V, cm, V/cm
for NA, ND, V in [(1e16, 1e16, 0), (1e17, 1e15, 0), (1e18, 1e16, -5), (1e15, 1e15, 0.3)]:
    Vbi, W, Em = pn_numeric(NA, ND, V)
    a = f'L.phys.pnAnal({NA}, {ND}, {V})'
    add('Unión PN', f'V_bi con N_A = {NA:.0e}, N_D = {ND:.0e}', a + '.Vbi', Vbi, 1e-6)
    add('Unión PN', f'W (Poisson numérico) con N_A = {NA:.0e}, N_D = {ND:.0e}, V = {V} V', a + '.W', W, 1e-3)
    add('Unión PN', f'Campo máximo con N_A = {NA:.0e}, N_D = {ND:.0e}, V = {V} V', a + '.Em', Em, 2e-3)

# 3. Bandas: niveles de la cadena de amarre fuerte por diagonalización numérica.
for N, t in [(4, 1.0), (8, 0.7), (16, 1.3)]:
    H = np.diag(np.zeros(N)) - t * (np.eye(N, k=1) + np.eye(N, k=-1))
    lv = np.sort(np.linalg.eigvalsh(H))
    add('Bandas', f'Niveles de una cadena de {N} átomos (diagonalización), nivel más bajo', f'Math.min(...L.phys.tbLevels(0, {N}, {t}))', float(lv[0]), 1e-9)
    add('Bandas', f'Niveles de una cadena de {N} átomos (diagonalización), ancho de la banda', f'(a => Math.max(...a) - Math.min(...a))(L.phys.tbLevels(0, {N}, {t}))', float(lv[-1] - lv[0]), 1e-9)

# 4. Efecto túnel: matriz de transferencia con ħ y m₀ del SI (la estación usa la fórmula cerrada).
def tunnel_tm(E, V0, a_nm, mr=1.0):
    k = math.sqrt(2 * mr * m0 * E * q) / hbar; kap = math.sqrt(2 * mr * m0 * (V0 - E) * q) / hbar; a = a_nm * 1e-9
    def M(kk, x):  # matriz de onda plana [e^{ikx}, e^{-ikx}] y su derivada
        return np.array([[np.exp(1j * kk * x), np.exp(-1j * kk * x)], [1j * kk * np.exp(1j * kk * x), -1j * kk * np.exp(-1j * kk * x)]])
    def Mb(x): return np.array([[np.exp(kap * x), np.exp(-kap * x)], [kap * np.exp(kap * x), -kap * np.exp(-kap * x)]])
    T = np.linalg.inv(M(k, 0)) @ Mb(0) @ np.linalg.inv(Mb(a)) @ M(k, a)
    return float(abs(1 / T[0, 0]) ** 2)
for E, V0, a in [(0.5, 1, 0.5), (0.2, 1, 1.0), (0.9, 1, 0.3), (1, 3, 0.5)]:
    add('Fundamentos cuánticos', f'Transmisión por túnel, E = {E} eV, V₀ = {V0} eV, a = {a} nm (matriz de transferencia)', f'L.phys.Tun({E}, {V0}, {a})', tunnel_tm(E, V0, a), 2e-3)

# 4b. Límite cuántico (industria): túnel con masa efectiva por el óxido de compuerta y a lo largo del canal.
for t in [1.0, 1.4, 2.0]:
    add('Industria', f'Túnel por SiO₂ de {t} nm (φ = 3.1 eV, m* = 0.5 m₀, matriz de transferencia)', f'L.phys.oxideLeak({t})', tunnel_tm(kB * 300, 3.1, t, 0.5), 2e-3)
for Lg in [3, 5, 8]:
    add('Industria', f'Túnel fuente-drenaje en un canal de {Lg} nm (φ = 0.4 eV, m* = 0.2 m₀)', f'L.phys.sdTunnel({Lg}, 0.4)', tunnel_tm(kB * 300, 0.4, Lg, 0.2), 2e-3)

# 5. Celda solar: punto de máxima potencia con Newton sobre dP/dV = 0 (la estación barre una malla).
VT = kB * 300
for G in [1000, 500, 200]:
    IL, I0 = 0.035 * 100 * G / 1000, 1e-10
    V = 0.5
    for _ in range(100):
        e = math.exp(V / VT); f = IL - I0 * (e - 1) - V * I0 * e / VT; df = -I0 * e / VT * (2 + V / VT); V -= f / df
    P = V * (IL - I0 * (math.exp(V / VT) - 1))
    add('Luz', f'Potencia máxima de la celda a G = {G} W/m² (Newton)', f'L.phys.solar({G}).mpp.P', P, 1e-4)
    add('Luz', f'Voltaje de circuito abierto a G = {G} W/m²', f'L.phys.solar({G}).Voc', VT * math.log(IL / I0 + 1), 1e-6)

# 6. Capacitancia de un varactor p⁺n: misma integración de Poisson que arriba.
for ND, Vr in [(1e15, 0), (1e16, -5)]:
    Vbi, W, _ = pn_numeric(1e18, ND, Vr)
    add('Diodos', f'Capacitancia de unión p⁺n, N_D = {ND:.0e}, V = {Vr} V, A = 10⁻³ cm²', f'L.phys.cj({ND}, {Vr}).C', Si['eps'] * eps0 / 100 * 1e-3 / W, 2e-3)

# 7. BJT: punto de operación con la recta de carga resuelta por Newton (la estación usa bisección).
for IB, VCC, RC in [(20, 12, 2), (10, 9, 3), (40, 12, 1)]:
    NB, DnB, DpE, WE, LnB, WB, NE, VA = 5e17, 20, 2, 0.5, 14, 0.5, 1e19, 80
    gam = 1 / (1 + DpE * NB * WB / (DnB * NE * WE)); a = gam / math.cosh(WB / LnB); beta = a / (1 - a)
    ib = IB * 1e-6
    f = lambda v: beta * ib * (1 + v / VA) * (1 - math.exp(-v / 0.08)) - (VCC - v) / (RC * 1e3)
    v = bisect(f, 0, VCC)
    add('Transistor BJT', f'Punto Q: V_CE con I_B = {IB} µA, V_CC = {VCC} V, R_C = {RC} kΩ', f'L.phys.bjt.qpoint({{ IB: {IB}, WB: 0.5, NE: 1e19, VCC: {VCC}, RC: {RC} }}).vce', v, 1e-6)

# 8. Coahuila: capa de deriva ideal (Baliga) y celda solar con temperatura, por otro camino.
DB = {}
for k in ['Si', 'SiC', 'GaN']:
    blk = re.search(r"\{\s*k: '" + k + r"'[^}]*\}", src).group(0)
    DB[k] = {x: num(x, blk) for x in ['er', 'mun', 'Ebr']}
for k, VB in [('Si', 600), ('Si', 1200), ('SiC', 1200), ('GaN', 650)]:
    d = DB[k]; eps = d['er'] * eps0 / 100; Ec = d['Ebr']; W = 2 * VB / Ec; ND = eps * Ec ** 2 / (2 * q * VB)
    # resistencia integrando dx/(qμN_D) por la capa (numéricamente), no con la fórmula cerrada
    x = np.linspace(0, W, 2001); Ron = float(np.trapezoid(np.full_like(x, 1 / (q * d['mun'] * ND)), x))
    add('Coahuila', f'Resistencia ideal de deriva, {k} a {VB} V', f"L.phys.drift('{k}', {VB}).Ron", Ron, 1e-6)

# 9. Materiales 2D (el gap nulo del grafeno, una comparación relativa con cero, se prueba aparte en tests.js): se DIAGONALIZA numéricamente el hamiltoniano 2×2 de amarre fuerte (numpy.linalg.eigvalsh),
#    en lugar de usar la fórmula cerrada E = ±√(Δ² + t²|f|²) del laboratorio.
tb = re.search(r"TB2D: \{(.*?)\n\s*\}", src, re.S).group(1)
def tbp(k, keys): blk = re.search(k + r": \{[^}]*\}", tb).group(0); return {x: num(x, blk) for x in keys}
TB = {'grafeno': tbp('grafeno', ['t', 'D', 'acc']), 'hbn': tbp('hbn', ['t', 'D', 'acc'])}
m2 = tbp('mos2', ['hv', 'gap', 'a']); acc = m2['a'] / math.sqrt(3); TB['mos2'] = {'t': m2['hv'] / (1.5 * acc), 'D': m2['gap'] / 2, 'acc': acc}
def bands(k, kx, ky):
    p = TB[k]; a = p['acc']
    # vecinos de A: tres vectores δ en el espacio real (otra forma de escribir f, equivalente salvo una fase global)
    d = np.array([[a, 0], [-a / 2, a * math.sqrt(3) / 2], [-a / 2, -a * math.sqrt(3) / 2]])
    f = np.sum(np.exp(1j * (d @ np.array([kx, ky]))))
    H = np.array([[p['D'], -p['t'] * f], [-p['t'] * np.conj(f), -p['D']]])
    return np.linalg.eigvalsh(H)
for k in ['grafeno', 'hbn', 'mos2']:
    a = TB[k]['acc']; K = (2 * math.pi / (3 * a), 2 * math.pi / (3 * math.sqrt(3) * a)); M = (2 * math.pi / (3 * a), 0.0)
    for nom, (kx, ky) in [('Γ', (0.0, 0.0)), ('M', M), ('a medio camino Γ–K', (K[0] / 2, K[1] / 2))]:
        add('Materiales 2D', f'{k}: banda de conducción en {nom} (diagonalización 2×2)', f"L.phys.tb2d.Ek('{k}', {kx!r}, {ky!r})", float(bands(k, kx, ky)[1]), 1e-9)
    if TB[k]['D'] > 0: add('Materiales 2D', f'{k}: gap en K (diagonalización 2×2)', f"(K => 2 * L.phys.tb2d.Ek('{k}', K[0], K[1]))(L.phys.tb2d.Kpt('{k}'))", float(np.diff(bands(k, *K))[0]), 1e-6)
# velocidad de Fermi del grafeno: pendiente del valor propio de conducción al alejarse de K (el cono es |k|, así que la diferencia es hacia un lado), en m/s
a = TB['grafeno']['acc']; K = (2 * math.pi / (3 * a), 2 * math.pi / (3 * math.sqrt(3) * a)); dk = 1e-5
slope = (bands('grafeno', K[0] + dk, K[1])[1] - bands('grafeno', K[0], K[1])[1]) / dk
add('Materiales 2D', 'Grafeno: velocidad de Fermi (pendiente de los valores propios en K)', "L.phys.tb2d.vF('grafeno')", float(slope) * 1e-10 * q / hbar, 2e-3)

out = {'generado': datetime.date.today().isoformat(), 'por': 'tools/make_reference.py', 'casos': cases}
(ROOT / 'src/js/reference.js').write_text(
    '/* ARCHIVO GENERADO por tools/make_reference.py: no lo edites a mano.\n'
    '   Valores calculados en Python con métodos independientes; tests.js los compara con las simulaciones. */\n'
    'window.REFERENCE = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')
print(f'{len(cases)} casos de referencia escritos en src/js/reference.js')
