import nbformat as nbf, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'notebooks')
COMMON = '''import numpy as np, pandas as pd, matplotlib.pyplot as plt
from pathlib import Path
plt.rcParams.update({"figure.dpi": 110, "axes.grid": True, "grid.alpha": .3})

def cargar(nombre, ejemplo):
    """Lee el CSV descargado del laboratorio. Si no existe, usa datos de ejemplo."""
    p = Path(nombre)
    if p.exists():
        df = pd.read_csv(p)
        print(f"Datos leídos de {p}: {len(df)} filas")
    else:
        df = ejemplo()
        print(f"No encontré {p}; uso datos de ejemplo generados aquí ({len(df)} filas).")
    df.columns = [c.strip() for c in df.columns]
    return df'''
def nb(fname, title, intro, example, analysis, preguntas):
    n = nbf.v4.new_notebook()
    n.cells = [
        nbf.v4.new_markdown_cell(f"# {title}\n\n{intro}\n\n**Cómo usarlo.** En el laboratorio, en la pestaña *Experimento*, toma tus mediciones y pulsa **Descargar CSV**. Sube el archivo junto a este cuaderno (en Google Colab: el ícono de carpeta, a la izquierda) y ejecuta las celdas en orden. Si no hay archivo, el cuaderno usa datos de ejemplo para que veas el análisis completo.\n\nLa columna `origen` distingue los datos de la simulación (`simulacion`) de los que agregaste del laboratorio real (`laboratorio`)."),
        nbf.v4.new_code_cell(COMMON),
        nbf.v4.new_code_cell(example),
        nbf.v4.new_markdown_cell("## Análisis"),
        nbf.v4.new_code_cell(analysis),
        nbf.v4.new_markdown_cell("## Para tu reporte\n\n" + preguntas)]
    n.metadata = {"kernelspec": {"name": "python3", "display_name": "Python 3", "language": "python"}, "language_info": {"name": "python"}}
    nbf.write(n, os.path.join(OUT, fname))

nb('diodo.ipynb', 'Diodo de silicio: factor de idealidad y coeficiente de temperatura',
 'Ajustamos $\\ln I$ contra $V$ en la región exponencial para obtener el factor de idealidad $n$ y la corriente de saturación $I_s$ a cada temperatura, y medimos cómo cambia el voltaje necesario para conducir 1 mA cuando sube la temperatura.',
'''def ejemplo():
    # modelo SPICE del 1N4148 (como en el laboratorio), con 1 % de ruido
    rng = np.random.default_rng(1); filas = []
    for T in (275, 300, 325, 350):
        Vt = 8.617333e-5 * T; Is = 2.52e-9 * (T/300)**(3/1.752) * np.exp(-1.11/(1.752*Vt) * (1 - T/300))
        for V in np.arange(0.35, 0.76, 0.05):
            filas.append((T, round(V, 2), Is*(np.exp(V/(1.752*Vt)) - 1)*1e3*(1 + .01*rng.normal()), 'simulacion'))
    return pd.DataFrame(filas, columns=['T (K)', 'V (V)', 'I (mA)', 'origen'])
df = cargar('diodo.csv', ejemplo)
df.head()''',
'''k = 8.617333e-5  # eV/K
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
V1 = []
for (T, org), g in df.groupby(['T (K)', 'origen']):
    g = g[(g['I (mA)'] > 1e-3) & (g['I (mA)'] < 20)].sort_values('V (V)')   # región exponencial
    if len(g) < 3: continue
    m, b = np.polyfit(g['V (V)'], np.log(g['I (mA)']*1e-3), 1)
    n = 1/(m*k*T); Is = np.exp(b)
    v1 = (np.log(1e-3) - b)/m
    V1.append((T, v1))
    print(f"{org:12s} T = {T:5.0f} K   n = {n:.3f}   Is = {Is:.2e} A   V(1 mA) = {v1:.3f} V")
    ax[0].semilogy(g['V (V)'], g['I (mA)'], 'o', label=f'{T:.0f} K ({org})')
    vv = np.linspace(g['V (V)'].min(), g['V (V)'].max(), 50); ax[0].semilogy(vv, np.exp(m*vv + b)*1e3, '-', lw=1)
ax[0].set(xlabel='V (V)', ylabel='I (mA)', title='Curvas I-V y ajuste exponencial'); ax[0].legend(fontsize=8)
if len(V1) >= 2:
    T_, v_ = np.array(V1).T; c = np.polyfit(T_, v_, 1)
    print(f"\\nCoeficiente de temperatura: dV/dT = {c[0]*1e3:.2f} mV/K (típico en Si: unos -2 mV/K)")
    ax[1].plot(T_, v_, 'o'); ax[1].plot(T_, np.polyval(c, T_), '-')
ax[1].set(xlabel='T (K)', ylabel='V para 1 mA (V)', title='Voltaje de encendido contra temperatura')
plt.tight_layout(); plt.show()''',
'1. ¿Qué valor de $n$ obtuviste? ¿Qué mecanismo de corriente domina si se acerca a 1 y cuál si se acerca a 2?\n2. ¿Por qué baja el voltaje para conducir 1 mA al calentar el diodo, si $I_s$ sube con $n_i^2$?\n3. Si agregaste datos reales, ¿en qué región se separan del modelo? (Pista: resistencia en serie a corriente alta.)')

nb('led.ipynb', 'Constante de Planck con LED de colores',
 'Cada LED empieza a emitir cuando $qV$ alcanza aproximadamente la energía de sus fotones, $hc/\\lambda$. Extrapolamos la parte recta de cada curva I-V para obtener su voltaje umbral y ajustamos $V_{umbral}$ contra $1/\\lambda$: la pendiente es $hc/q$.',
'''def ejemplo():
    leds = {630: 0, 605: -.01, 590: .01, 565: -.005, 470: .015}; rng = np.random.default_rng(2); filas = []
    for lam, d in leds.items():
        Vth = 1240/lam*(1 + d)
        for V in np.arange(Vth - .1, Vth + .4, .05):
            I = .03/20*np.log1p(np.exp((V - Vth)/.03))*1e3
            filas.append((lam, round(V, 2), I*(1 + .01*rng.normal()), 'simulacion'))
    return pd.DataFrame(filas, columns=['λ (nm)', 'V (V)', 'I (mA)', 'origen'])
df = cargar('led.csv', ejemplo)
df.columns = ['lam', 'V', 'I', 'origen']
df.head()''',
'''q, c = 1.602176634e-19, 2.99792458e8
fig, ax = plt.subplots(1, 2, figsize=(11, 4)); pts = []
for (lam, org), g in df.groupby(['lam', 'origen']):
    g = g.sort_values('V'); rec = g[g['I'] > 0.3*g['I'].max()]           # parte recta de la curva
    if len(rec) < 3: continue
    m, b = np.polyfit(rec['V'], rec['I'], 1); Vth = -b/m; pts.append((lam, Vth))
    ax[0].plot(g['V'], g['I'], 'o', label=f'{lam:.0f} nm'); vv = np.linspace(Vth, g['V'].max(), 20); ax[0].plot(vv, m*vv + b, '--', lw=1)
    print(f"λ = {lam:.0f} nm   V_umbral = {Vth:.3f} V   hc/(qλ) = {1239.84/lam:.3f} V")
ax[0].set(xlabel='V (V)', ylabel='I (mA)', title='Curvas I-V y extrapolación'); ax[0].legend(fontsize=8)
lam, Vth = np.array(pts).T; x = 1/(lam*1e-9)
m, b = np.polyfit(x, Vth, 1); h = m*q/c
print(f"\\nh = {h:.3e} J·s   (valor exacto 6.626e-34; diferencia {100*(h/6.62607015e-34 - 1):+.1f} %)")
ax[1].plot(x*1e-6, Vth, 'o'); ax[1].plot(x*1e-6, m*x + b, '-')
ax[1].set(xlabel='1/λ (1/µm)', ylabel='V umbral (V)', title='Pendiente = hc/q'); plt.tight_layout(); plt.show()''',
'1. ¿Qué tan cerca quedó tu $h$ del valor exacto? ¿Qué parte del error se debe a la forma de elegir el umbral?\n2. ¿Por qué la ordenada al origen no es exactamente cero? (Pista: la energía del fotón no es exactamente $E_g$ y hay caídas de voltaje extra.)\n3. ¿Qué LED tiene el gap más grande y qué material semiconductor podría ser?')

nb('solar.ipynb', 'Celda solar: curva I-V, potencia máxima y eficiencia',
 'Con la curva I-V medida con distintas resistencias de carga calculamos la potencia $P = IV$, el punto de máxima potencia, el factor de llenado $FF = P_{max}/(V_{oc}I_{sc})$ y la eficiencia $\\eta = P_{max}/(G A)$.',
'''AREA = 0.01  # m², la celda del laboratorio mide 100 cm²; cámbiala si mides otra celda
def ejemplo():
    VT, I0 = 0.02585, 1e-10; filas = []
    for G in (1000, 500):
        IL = 0.035*100*G/1000
        for V in np.linspace(0, VT*np.log(IL/I0 + 1), 16):
            I = IL - I0*(np.exp(V/VT) - 1); R = V/I if I > 0 else np.inf
            filas.append((G, R, V, I, V*I, 'simulacion'))
    return pd.DataFrame(filas, columns=['G (W/m²)', 'R (Ω)', 'V (V)', 'I (A)', 'P (W)', 'origen'])
df = cargar('solar.csv', ejemplo)
df.columns = ['G', 'R', 'V', 'I', 'P', 'origen']
df.head()''',
'''fig, ax = plt.subplots(1, 2, figsize=(11, 4))
for (G, org), g in df.groupby(['G', 'origen']):
    g = g.sort_values('V'); P = g['V']*g['I']; i = P.idxmax()
    Isc, Voc = g['I'].max(), g['V'].max(); FF = P[i]/(Isc*Voc)
    print(f"G = {G:.0f} W/m² ({org}): Isc = {Isc:.3f} A, Voc = {Voc:.3f} V, Pmax = {P[i]:.3f} W en V = {g['V'][i]:.3f} V, FF = {FF:.3f}" + (f", η = {100*P[i]/(G*AREA):.1f} %" if G > 0 else ''))
    ax[0].plot(g['V'], g['I'], 'o-', label=f'{G:.0f} W/m²'); ax[1].plot(g['V'], P, 'o-'); ax[1].plot(g['V'][i], P[i], 'k*', ms=12)
ax[0].set(xlabel='V (V)', ylabel='I (A)', title='Curva I-V'); ax[0].legend()
ax[1].set(xlabel='V (V)', ylabel='P (W)', title='Potencia (★ = máximo)'); plt.tight_layout(); plt.show()''',
'1. ¿Cómo cambian $I_{sc}$ y $V_{oc}$ al reducir la irradiancia a la mitad? Explícalo con la ecuación del diodo.\n2. ¿Con qué resistencia de carga obtuviste la potencia máxima? ¿Por qué existe una carga óptima?\n3. El FF que calculas con los extremos medidos es aproximado: ¿lo sobreestima o lo subestima si no mediste exactamente $V_{oc}$ e $I_{sc}$?')

nb('bjt.ipynb', 'Transistor BJT: ganancia de corriente y voltaje de Early',
 'En la región activa, $I_C \\approx \\beta I_B (1 + V_{CE}/V_A)$. Calculamos $\\beta$ para cada corriente de base y extrapolamos las rectas de la región activa hasta $I_C = 0$: se cruzan cerca de $V_{CE} = -V_A$.',
'''def ejemplo():
    rng = np.random.default_rng(3); filas = []
    for IB in (10, 20, 30, 40):
        for VCE in (0.05, 0.1, 0.2, 0.4, 1, 2, 4, 6, 8, 10):
            IC = 188*IB*1e-3*(1 + VCE/80)*(1 - np.exp(-VCE/0.08))
            filas.append((IB, VCE, IC*(1 + .005*rng.normal()), 'simulacion'))
    return pd.DataFrame(filas, columns=['I_B (µA)', 'V_CE (V)', 'I_C (mA)', 'origen'])
df = cargar('bjt.csv', ejemplo)
df.columns = ['IB', 'VCE', 'IC', 'origen']
df.head()''',
'''fig, ax = plt.subplots(figsize=(7, 4.5)); VA = []
for (IB, org), g in df.groupby(['IB', 'origen']):
    g = g.sort_values('VCE'); act = g[g['VCE'] >= 1.0]          # región activa
    ax.plot(g['VCE'], g['IC'], 'o', label=f'{IB:.0f} µA ({org})')
    if len(act) < 2: continue
    m, b = np.polyfit(act['VCE'], act['IC'], 1); va = b/m; VA.append(va)
    beta = b/(IB*1e-3)   # I_C extrapolada a V_CE = 0, entre I_B
    vv = np.linspace(-va, g['VCE'].max(), 50); ax.plot(vv, m*vv + b, '--', lw=.8)
    print(f"I_B = {IB:4.0f} µA: β = {beta:.0f}, V_A = {va:.0f} V")
if VA: print(f"\\nV_A promedio = {np.mean(VA):.0f} V")
ax.axhline(0, color='k', lw=.6); ax.set(xlabel='V_CE (V)', ylabel='I_C (mA)', title='Curvas de salida y extrapolación de Early')
ax.legend(fontsize=8); plt.tight_layout(); plt.show()''',
'1. ¿$\\beta$ es igual para todas las corrientes de base? ¿Qué lo haría cambiar en un transistor real?\n2. Explica el efecto Early con la anchura de la base: ¿qué pasa con la zona de agotamiento colector-base al subir $V_{CE}$?\n3. ¿Por debajo de qué $V_{CE}$ deja el transistor la región activa?')

nb('mosfet.ipynb', 'MOSFET: voltaje umbral y parámetro de transconductancia',
 'En saturación, $I_D = K(V_{GS} - V_T)^2$, así que $\\sqrt{I_D}$ es una recta en $V_{GS}$: su cruce con el eje da $V_T$ y su pendiente al cuadrado da $K$.',
'''def ejemplo():
    rng = np.random.default_rng(4); filas = []
    for VGS in np.arange(0, 5.01, 0.25):
        ID = 1.12*max(VGS - 1.5, 0)**2
        filas.append((10, round(VGS, 2), ID*(1 + .01*rng.normal()), 'simulacion'))
    return pd.DataFrame(filas, columns=['V_DS (V)', 'V_GS (V)', 'I_D (mA)', 'origen'])
df = cargar('mosfet.csv', ejemplo)
df.columns = ['VDS', 'VGS', 'ID', 'origen']
df.head()''',
'''fig, ax = plt.subplots(1, 2, figsize=(11, 4))
for (VDS, org), g in df.groupby(['VDS', 'origen']):
    g = g.sort_values('VGS'); s = np.sqrt(g['ID'].clip(lower=0))
    ax[0].plot(g['VGS'], g['ID'], 'o', label=f'V_DS = {VDS:g} V ({org})'); ax[1].plot(g['VGS'], s, 'o')
    sat = g[(g['ID'] > 0.05*g['ID'].max()) & (g['VDS'] >= g['VGS'] - g['VGS'].min())]   # encendido y en saturación
    if len(sat) < 3: continue
    m, b = np.polyfit(sat['VGS'], np.sqrt(sat['ID']), 1); VT, K = -b/m, m**2
    vv = np.linspace(VT, g['VGS'].max(), 30); ax[1].plot(vv, m*vv + b, '--'); ax[0].plot(vv, K*(vv - VT)**2, '--')
    print(f"V_DS = {VDS:g} V ({org}): V_T = {VT:.2f} V, K = {K:.3f} mA/V²")
ax[0].set(xlabel='V_GS (V)', ylabel='I_D (mA)', title='Curva de transferencia'); ax[0].legend(fontsize=8)
ax[1].set(xlabel='V_GS (V)', ylabel='√I_D (√mA)', title='Linealización: cruce = V_T'); plt.tight_layout(); plt.show()''',
'1. ¿Qué pasa físicamente en el canal cuando $V_{GS}$ cruza $V_T$?\n2. ¿Por qué hay que medir en saturación ($V_{DS} \\ge V_{GS} - V_T$) para que la linealización funcione?\n3. En un MOSFET real, cerca de $V_T$ la corriente no es cero sino exponencial (subumbral). ¿Cómo se vería eso en tu gráfica de $\\sqrt{I_D}$?')
print('ok')
