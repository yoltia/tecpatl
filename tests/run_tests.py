"""Corre todas las revisiones automáticas sobre dist/ en un navegador sin ventana.

1. Abre cada vista y falla si hay errores de JavaScript.
2. Corre la página de pruebas de verificación (incluye la comparación con Python) y falla si alguna no pasa.
3. Revisa que en un celular (390 px) ninguna vista se salga de la pantalla.
4. Con --notebooks, ejecuta los cuadernos de Python y falla si alguno da error.

Uso:  python3 tests/run_tests.py [--notebooks]
Requiere: pip install playwright && python3 -m playwright install chromium
"""
import asyncio, functools, http.server, json, sys, threading
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
MAN = json.loads((ROOT / 'manifest.json').read_text())
VIEWS = ['inicio'] + [s['id'] for s in MAN['stations']] + [i['id'] for g in MAN['pages'] for i in g['items']]


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DIST))
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'


async def main():
    if not (DIST / 'index.html').exists():
        sys.exit('No existe dist/index.html: corre primero  npm run build')
    srv, url = serve()
    problems = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1360, 'height': 1000})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        # bloquear fuentes externas: el sitio debe funcionar sin ellas
        await pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        await pg.goto(url)
        for v in VIEWS:
            await pg.evaluate(f"location.hash = '{v}'")
            await pg.wait_for_timeout(400)
            if errs:
                problems.append(f'Errores de JavaScript en #{v}: {errs[:3]}'); errs.clear()
        # pruebas de verificación
        await pg.evaluate("location.hash = 'pruebas'")
        summary = ''
        for _ in range(240):
            await pg.wait_for_timeout(500)
            summary = await pg.evaluate("document.querySelector('#tsum').textContent")
            if 'pasan' in summary:
                break
        rows = await pg.evaluate("[...document.querySelectorAll('.trow')].map(r => [r.classList.contains('no'), [...r.children].map(c => c.textContent).join(' | ')])")
        print(summary)
        bad = [t for isbad, t in rows if isbad or t.startswith('✗')]
        for t in bad:
            problems.append('Prueba fallida: ' + t)
        if not rows:
            problems.append('La página de pruebas no mostró resultados.')
        # celular
        m = await b.new_page(viewport={'width': 390, 'height': 844})
        await m.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        await m.goto(url)
        for v in VIEWS:
            await m.evaluate(f"location.hash = '{v}'")
            await m.wait_for_timeout(250)
            w = await m.evaluate('document.documentElement.scrollWidth')
            if w > 392:
                problems.append(f'#{v} se desborda en celular: {w} px de ancho')
        await b.close()
    srv.shutdown()

    if '--notebooks' in sys.argv:
        import nbformat, os, tempfile
        from nbclient import NotebookClient
        os.environ.setdefault('MPLBACKEND', 'Agg')
        for f in sorted((ROOT / 'notebooks').glob('*.ipynb')):
            nb = nbformat.read(f, 4)
            try:
                with tempfile.TemporaryDirectory() as d:
                    NotebookClient(nb, timeout=180, kernel_name='python3', resources={'metadata': {'path': d}}).execute()
                print(f'cuaderno {f.name}: ok')
            except Exception as e:
                problems.append(f'El cuaderno {f.name} falló: {str(e)[-300:]}')

    # trazador de curvas en modo simulado -> validación física de punta a punta
    import subprocess, tempfile
    with tempfile.TemporaryDirectory() as d:
        tz = ROOT / 'hardware' / 'trazador' / 'trazador.py'
        runs = [['diodo', '--T', '300', '--salida', f'{d}/diodo_1N4148_x.csv'], ['diodo', '--T', '330', '--salida', f'{d}/diodo_1N4148_x.csv'],
                ['led', '--lam', '630', '--salida', f'{d}/led_kit_x.csv'], ['led', '--lam', '590', '--salida', f'{d}/led_kit_x.csv'], ['led', '--lam', '470', '--salida', f'{d}/led_kit_x.csv'],
                ['bjt', '--salida', f'{d}/bjt_2N2222_x.csv'], ['lote', '--n', '5', '--salida', f'{d}/lote_x.csv'], ['mosfet', '--salida', f'{d}/mosfet_2N7000_x.csv'], ['solar', '--rs', '1', '--salida', f'{d}/solar_panel_x.csv']]
        for r in runs:
            out = subprocess.run([sys.executable, str(tz), *r, '--simular'], capture_output=True, text=True)
            if out.returncode: problems.append(f'El trazador simulado falló en {r[0]}: {out.stderr[-300:]}')
        for f in Path(d).glob('*.csv'):
            f.write_text(f.read_text().replace('simulacion', 'laboratorio'))
        out = subprocess.run([sys.executable, str(ROOT / 'tools' / 'validate_models.py'), '--carpeta', d], capture_output=True, text=True)
        lines = [l for l in out.stdout.splitlines() if 'aceptable' in l]
        bad = [l for l in lines if l.rstrip().endswith('no')]
        print(f'trazador simulado + validación: {len(lines)} parámetros, {len(bad)} fuera de intervalo')
        if out.returncode or len(lines) < 7 or bad: problems.append('Validación del trazador simulado: ' + (out.stderr[-300:] or '; '.join(bad) or 'faltan parámetros'))

    if problems:
        print('\nPROBLEMAS:\n- ' + '\n- '.join(problems))
        sys.exit(1)
    print(f'Todo en orden: {len(VIEWS)} vistas sin errores, {len(rows)} pruebas, sin desbordes en celular.')


asyncio.run(main())
