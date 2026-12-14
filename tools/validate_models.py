"""Validación física: compara mediciones REALES (data/mediciones/*.csv) con los modelos del laboratorio.

Para cada archivo extrae los mismos parámetros que los cuadernos (n, dV/dT, h, Pmax y FF, β y V_A, V_T y K)
y los pone junto al valor del modelo, con la desviación relativa. Escribe el resumen en
docs/validacion-resultados.md. Sin mediciones, lo dice y termina sin error.

Uso:  python3 tools/validate_models.py
Requiere numpy y pandas.
"""
import math, sys, datetime
from pathlib import Path
import numpy as np, pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data' / 'mediciones'
kB = 1.380649e-23 / 1.602176634e-19

# Valores que usa el laboratorio virtual (si cambias un modelo, actualiza aquí y en docs/VALIDACION.md).
MODEL = {
    'diodo': {'n': 1.752, 'dVdT (mV/K)': -2.0},
    'led': {'h (J·s)': 6.62607015e-34},
    'solar': {'FF': 0.83},
    'bjt': {'β': 188, 'V_A (V)': 80},
    'mosfet': {'V_T (V)': 1.5, 'K (mA/V²)': 1.0},
}

def lab(df):
    df.columns = [c.strip() for c in df.columns]
    return df[df['origen'].astype(str).str.startswith('lab')] if 'origen' in df else df

def diodo(df):
    out, v1 = {}, []
    ns = []
    for T, g in df.groupby(df.columns[0]):
        g = g[(g.iloc[:, 2] > 1e-3) & (g.iloc[:, 2] < 20)]
        if len(g) < 3: continue
        m, b = np.polyfit(g.iloc[:, 1], np.log(g.iloc[:, 2] * 1e-3), 1)
        ns.append(1 / (m * kB * T)); v1.append((T, (math.log(1e-3) - b) / m))
    if ns: out['n'] = float(np.mean(ns))
    if len(v1) >= 2: T, v = np.array(v1).T; out['dVdT (mV/K)'] = float(np.polyfit(T, v, 1)[0] * 1e3)
    return out

def led(df):
    pts = []
    for lam, g in df.groupby(df.columns[0]):
        r = g[g.iloc[:, 2] > 0.3 * g.iloc[:, 2].max()]
        if len(r) < 3: continue
        m, b = np.polyfit(r.iloc[:, 1], r.iloc[:, 2], 1); pts.append((lam, -b / m))
    if len(pts) < 3: return {}
    lam, V = np.array(pts).T
    return {'h (J·s)': float(np.polyfit(1 / (lam * 1e-9), V, 1)[0] * 1.602176634e-19 / 299792458)}

def solar(df):
    g = df.sort_values(df.columns[2]); V, I = g.iloc[:, 2].values, g.iloc[:, 3].values
    P = V * I
    return {'FF': float(P.max() / (V.max() * I.max()))} if len(V) >= 5 else {}

def bjt(df):
    b, va = [], []
    for IB, g in df.groupby(df.columns[0]):
        a = g[g.iloc[:, 1] >= 1]
        if len(a) < 2 or IB <= 0: continue
        m, c = np.polyfit(a.iloc[:, 1], a.iloc[:, 2], 1); b.append(c / (IB * 1e-3)); va.append(c / m)
    return {'β': float(np.mean(b)), 'V_A (V)': float(np.mean(va))} if b else {}

def mosfet(df):
    g = df[df.iloc[:, 2] > 0.05 * df.iloc[:, 2].max()]
    if len(g) < 3: return {}
    m, c = np.polyfit(g.iloc[:, 1], np.sqrt(g.iloc[:, 2]), 1)
    return {'V_T (V)': float(-c / m), 'K (mA/V²)': float(m * m)}

FN = {'diodo': diodo, 'led': led, 'solar': solar, 'bjt': bjt, 'mosfet': mosfet}

files = sorted(p for p in DATA.glob('*.csv'))
lines = [f'# Resultados de validación física', '', f'Generado el {datetime.date.today().isoformat()} por `tools/validate_models.py`.', '']
if not files:
    lines += ['Todavía no hay mediciones en `data/mediciones/`. Sigue el protocolo de `docs/VALIDACION.md`.']
    print('No hay mediciones reales todavía en data/mediciones/.')
else:
    lines += ['| Archivo | Parámetro | Medido | Modelo | Desviación |', '|---|---|---|---|---|']
    for f in files:
        exp = f.stem.split('_')[0]
        if exp not in FN: print('Se ignora (nombre no reconocido):', f.name); continue
        res = FN[exp](lab(pd.read_csv(f)))
        if not res: print(f'{f.name}: pocos datos para ajustar'); continue
        for k, v in res.items():
            ref = MODEL[exp].get(k)
            dev = f'{100 * (v / ref - 1):+.1f} %' if ref else '—'
            lines.append(f'| {f.name} | {k} | {v:.4g} | {ref if ref is not None else "—"} | {dev} |')
            print(f'{f.name:40s} {k:14s} medido {v:.4g}   modelo {ref}   {dev}')
(ROOT / 'docs' / 'validacion-resultados.md').write_text('\n'.join(lines) + '\n')
