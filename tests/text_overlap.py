"""Revisión de legibilidad de los canvas: detecta textos que se enciman entre sí o que caen sobre
gráficas, en todas las vistas, pestañas, modos (chips) y extremos de los deslizadores.

Uso:  python3 tests/text_overlap.py [--url http://localhost:8765] [--vistas cuantica,bandas] [--ancho 1300]
Imprime un renglón por problema y deja un JSON en tests/salida/encimados.json.
"""
import json, sys, argparse, os
from playwright.sync_api import sync_playwright

HOOK = r"""
(() => {
  if (window.__TX) return; window.__TX = { rec: [], fid: 0 };
  const T = window.__TX; const loop = () => { T.fid++; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  const P = CanvasRenderingContext2D.prototype, fT = P.fillText, sT = P.strokeText;
  const box = (c, s, x, y) => {
    const m = c.measureText(s), w = m.width, a = c.textAlign, b = c.textBaseline;
    const asc = m.actualBoundingBoxAscent || 8, des = m.actualBoundingBoxDescent || 3;
    let x0 = a === 'center' ? x - w / 2 : (a === 'right' || a === 'end') ? x - w : x;
    let y0 = b === 'middle' ? y - (asc + des) / 2 : b === 'top' ? y : b === 'bottom' ? y - asc - des : y - asc;
    const t = c.getTransform(); // a la escala del dispositivo; se guarda en píxeles CSS
    const d = t.a || 1; return [ (t.a * x0 + t.e) / d, (t.d * y0 + t.f) / d, (t.a * (x0 + w) + t.e) / d, (t.d * (y0 + asc + des) + t.f) / d ];
  };
  const ink = (c, bb) => {
    try {
      const cv = c.canvas, r = cv.width / (cv.clientWidth || cv.width), x = Math.max(0, Math.floor(bb[0] * r)), y = Math.max(0, Math.floor(bb[1] * r));
      const w = Math.min(cv.width - x, Math.ceil((bb[2] - bb[0]) * r)), h = Math.min(cv.height - y, Math.ceil((bb[3] - bb[1]) * r)); if (w < 2 || h < 2) return 0;
      // qué tan poco uniforme es el fondo bajo el texto: fracción de píxeles distintos del color dominante
      const d = c.getImageData(x, y, w, h).data, hist = new Map(); let tot = 0;
      for (let i = 0; i < d.length; i += 8) { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4); hist.set(k, (hist.get(k) || 0) + 1); tot++; }
      return 1 - Math.max(...hist.values()) / tot;
    } catch (e) { return 0; }
  };
  let pend = null;
  P.strokeText = function (s, x, y, ...r) { if (this.canvas && this.canvas.id) { const bb = box(this, s, x, y); pend = { s: String(s), bb, ink: ink(this, bb) }; } return sT.call(this, s, x, y, ...r); };
  P.fillText = function (s, x, y, ...r) {
    if (this.canvas && this.canvas.id && String(s).trim()) {
      const bb = box(this, s, x, y), halo = pend && pend.s === String(s);
      T.rec.push({ cv: this.canvas.id, f: T.fid, s: String(s), bb, ink: halo ? pend.ink : ink(this, bb), halo, col: this.fillStyle });
      if (T.rec.length > 40000) T.rec.splice(0, 20000);
    }
    pend = null; return fT.call(this, s, x, y, ...r);
  };
})();
"""

ANALYZE = r"""
() => {
  const T = window.__TX, byCv = {};
  for (const r of T.rec) { const cv = document.getElementById(r.cv); if (!cv || !cv.offsetParent) continue; (byCv[r.cv] = byCv[r.cv] || []).push(r); }
  const out = [];
  for (const [id, rs] of Object.entries(byCv)) {
    const fmax = Math.max(...rs.map(r => r.f)), fr = rs.filter(r => r.f === fmax);
    // un mismo texto con sus subíndices se dibuja por partes: se juntan las partes contiguas del mismo renglón
    const cv = document.getElementById(id), W = cv.clientWidth, H = cv.clientHeight;
    for (let i = 0; i < fr.length; i++) {
      const a = fr[i].bb;
      if (a[0] < -1 || a[2] > W + 1 || a[1] < -1 || a[3] > H + 1) out.push({ cv: id, k: 'fuera', a: fr[i].s, b: '', ov: 0 });
      for (let j = i + 1; j < fr.length; j++) {
        const b = fr[j].bb, ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
        if (ox > 1.5 && oy > 2.5) {
          const adj = Math.abs(a[2] - b[0]) < 1.5 || Math.abs(b[2] - a[0]) < 1.5; if (adj) continue;   // partes de un mismo texto
          if (fr[i].s === fr[j].s) continue;   // el mismo texto dibujado dos veces en un cuadro (redibujo al mover un control)
          const ar = Math.min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]));
          out.push({ cv: id, k: 'texto', a: fr[i].s, b: fr[j].s, ov: +(ox * oy / ar).toFixed(2) });
        }
      }
      if (fr[i].ink > 0.2 && fr[i].s.length > 1) out.push({ cv: id, k: 'grafica', a: fr[i].s, b: '', ov: +fr[i].ink.toFixed(2), halo: fr[i].halo });
    }
  }
  T.rec = [];
  return out;
}
"""

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--url', default='http://localhost:8765'); ap.add_argument('--vistas', default=''); ap.add_argument('--ancho', type=int, default=1300)
    a = ap.parse_args()
    found = {}
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': a.ancho, 'height': 950})
        pg.add_init_script(HOOK)
        pg.goto(a.url + '/#inicio'); pg.wait_for_timeout(1200)
        views = pg.evaluate("[...document.querySelectorAll('section.mod')].map(s=>s.id.replace('v-',''))")
        if a.vistas: views = [v for v in views if v in a.vistas.split(',')]
        def check(view, state):
            pg.wait_for_timeout(450)
            for r in pg.evaluate(ANALYZE):
                key = (view, r['cv'], r['k'], r['a'], r['b'])
                if key not in found: found[key] = dict(r, vista=view, estado=state)
        for v in views:
            pg.goto(a.url + '/#' + v); pg.wait_for_timeout(900)
            tabs = pg.evaluate(f"[...document.querySelectorAll('#v-{v} .stabs [data-t]')].map(b=>b.dataset.t)") or ['']
            for t in tabs:
                if t: pg.evaluate(f"document.querySelector('#v-{v} .stabs [data-t=\"{t}\"]').click()")
                check(v, t or 'inicio')
                pane = f"#v-{v} .pane:not([hidden])" if t else f"#v-{v}"
                # cada opción de cada grupo de chips visible
                groups = pg.evaluate(f"[...document.querySelectorAll('{pane} .chips')].filter(g=>g.offsetParent&&g.id).map(g=>[g.id,g.querySelectorAll('button').length])")
                for gid, n in groups:
                    for k in range(n):
                        pg.evaluate(f"document.querySelectorAll('#{gid} button')[{k}].click()"); check(v, f'{t} #{gid}[{k}]')
                    pg.evaluate(f"document.querySelectorAll('#{gid} button')[0].click()")
                # extremos de cada deslizador visible
                rngs = pg.evaluate(f"[...document.querySelectorAll('{pane} input[type=range]')].filter(r=>r.offsetParent&&r.id).map(r=>r.id)")
                for rid in rngs:
                    orig = pg.evaluate(f"document.getElementById('{rid}').value")
                    for end in ('min', 'max'):
                        pg.evaluate(f"(()=>{{const r=document.getElementById('{rid}');r.value=r.{end};r.dispatchEvent(new Event('input',{{bubbles:true}}))}})()"); check(v, f'{t} #{rid}={end}')
                    pg.evaluate(f"(()=>{{const r=document.getElementById('{rid}');r.value='{orig}';r.dispatchEvent(new Event('input',{{bubbles:true}}))}})()")
        b.close()
    res = sorted(found.values(), key=lambda r: (r['vista'], r['k'], -r['ov']))
    os.makedirs('tests/salida', exist_ok=True); json.dump(res, open('tests/salida/encimados.json', 'w'), ensure_ascii=False, indent=1)
    for r in res: print(f"{r['vista']:12s} {r['cv']:10s} {r['k']:8s} {r['ov']:5}  «{r['a'][:40]}»" + (f" × «{r['b'][:40]}»" if r['b'] else '') + f"   [{r['estado']}]")
    print(len(res), 'problemas')

if __name__ == '__main__':
    main()
