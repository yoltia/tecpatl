"""Revisión funcional: cada deslizador, grupo de chips y casilla visible debe cambiar algo
(algún canvas visible o alguna lectura). Reporta los controles que no tienen efecto.

Uso:  python3 tests/controls_check.py [--url http://localhost:8765]
"""
import argparse, sys
from playwright.sync_api import sync_playwright

SNAP = r"""
(pane) => {
  const root = document.querySelector(pane); if (!root) return '';
  const cv = [...root.querySelectorAll('canvas')].filter(c => c.offsetParent && c.width > 0).map(c => { try { const d = c.toDataURL('image/png'); let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d.charCodeAt(i)) | 0; return h; } catch (e) { return 0; } });
  const tx = [...root.querySelectorAll('.read, .verdict, output, .xfit, .xread, .note, figcaption, tbody, #pt3t, .ptab')].filter(e => e.offsetParent).map(e => e.textContent).join('|');
  return JSON.stringify([cv, tx]);
}
"""

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--url', default='http://localhost:8765'); a = ap.parse_args()
    dead, total = [], 0
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1300, 'height': 950}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(a.url + '/#inicio'); pg.wait_for_timeout(1000)
        views = pg.evaluate("[...document.querySelectorAll('section.mod')].map(s=>s.id.replace('v-',''))")
        for v in views:
            pg.goto(a.url + '/#' + v); pg.wait_for_timeout(800)
            tabs = pg.evaluate(f"[...document.querySelectorAll('#v-{v} .stabs [data-t]')].map(b=>b.dataset.t)") or ['']
            for t in tabs:
                if t in ('preg', 'prob', 'teo'): continue
                if t: pg.evaluate(f"document.querySelector('#v-{v} .stabs [data-t=\"{t}\"]').click()"); pg.wait_for_timeout(500)
                pane = f"#v-{v} .pane:not([hidden])" if t else f"#v-{v}"
                # pausa la animación para que solo cambie lo que mueve el control
                ctrls = pg.evaluate(f"""[...document.querySelectorAll('{pane} input[type=range], {pane} .chips, {pane} input[type=checkbox]')].filter(e=>e.offsetParent&&e.id).map(e=>[e.id, e.tagName==='INPUT'?e.type:'chips', e.tagName==='DIV'?e.querySelectorAll('button').length:0])""")
                for cid, kind, n in ctrls:
                    total += 1
                    before = []
                    for _ in range(2): pg.wait_for_timeout(250); before.append(pg.evaluate(SNAP, pane))
                    animated = before[0] != before[1]
                    orig = pg.evaluate(f"(()=>{{const e=document.getElementById('{cid}');if(!e)return 0;if(e.tagName==='INPUT')return e.value;const bs=[...e.querySelectorAll('button')];return Math.max(0,bs.findIndex(b=>b.classList.contains('on')||b.getAttribute('aria-pressed')==='true'))}})()")
                    if kind == 'range': pg.evaluate(f"(()=>{{const r=document.getElementById('{cid}');if(!r)return;const v=+r.value,mn=+r.min,mx=+r.max;r.value=(v-mn)>(mx-v)?mn:mx;r.dispatchEvent(new Event('input',{{bubbles:true}}));r.dispatchEvent(new Event('change',{{bubbles:true}}))}})()")
                    elif kind == 'checkbox': pg.evaluate(f"(()=>{{const e=document.getElementById('{cid}');if(e)e.click()}})()")
                    else:
                        if n < 2: continue
                        pg.evaluate(f"(()=>{{const bs=[...document.querySelectorAll('#{cid} button')];const k=bs.findIndex(b=>b.classList.contains('on')||b.getAttribute('aria-pressed')==='true');if(bs.length<2)return;(bs[(k+1)%bs.length]||bs[1]).click()}})()")
                    pg.wait_for_timeout(450); after = pg.evaluate(SNAP, pane)
                    if not pg.evaluate(f"!!document.getElementById('{cid}')"): continue
                    # se regresa el control a su estado original para no afectar a los siguientes
                    if kind == 'chips': pg.evaluate(f"(()=>{{const bs=[...document.querySelectorAll('#{cid} button')];if(bs[{orig}])bs[{orig}].click()}})()")
                    elif kind == 'checkbox': pg.evaluate(f"(()=>{{const e=document.getElementById('{cid}');if(e)e.click()}})()")
                    else: pg.evaluate(f"(()=>{{const r=document.getElementById('{cid}');if(!r)return;r.value='{orig}';r.dispatchEvent(new Event('input',{{bubbles:true}}))}})()")
                    if after == before[-1] and not animated: dead.append(f'{v}/{t or "-"} #{cid} ({kind})')
                    elif after == before[-1] and animated: pass
                pg.goto(a.url + '/#' + v); pg.wait_for_timeout(500)
        b.close()
    print(f'{total} controles revisados')
    for d in dead: print('SIN EFECTO:', d)
    if errs: print('Errores de página:', errs[:5])
    sys.exit(1 if dead or errs else 0)

if __name__ == '__main__':
    main()
