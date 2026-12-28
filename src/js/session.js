/* Guardar y cargar la sesión del estudiante como archivo JSON.
   Todo el trabajo (avance, mediciones, predicciones y conclusiones de los experimentos) vive en el
   almacenamiento del navegador; con esto se puede llevar a otro equipo o entregar al profesor. */
(() => {
  const L = LAB,
    PREFIX = 'lab-',
    FORMAT = 'laboratorio-semiconductores/sesion';
  function collect() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith(PREFIX)) data[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return {
      formato: FORMAT,
      version: (window.MANIFEST || {}).version,
      fecha: new Date().toISOString(),
      datos: data
    };
  }
  function restore(obj) {
    if (!obj || obj.formato !== FORMAT || typeof obj.datos !== 'object')
      throw new Error('El archivo no es una sesión de este laboratorio.');
    const entries = Object.entries(obj.datos).filter(
      ([k, v]) => k.startsWith(PREFIX) && typeof v === 'string'
    );
    entries.forEach(([k, v]) => localStorage.setItem(k, v));
    return entries.length;
  }
  L.session = { collect, restore };
  function init() {
    const out = L.$('#sessout'),
      inp = L.$('#sessin'),
      file = L.$('#sessfile');
    if (!out) return;
    out.addEventListener('click', () => {
      const s = collect(),
        d = new Date(),
        stamp = d.toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'sesion-laboratorio-' + stamp + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    inp.addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      const f = file.files[0];
      if (!f) return;
      f.text()
        .then(t => {
          const n = restore(JSON.parse(t));
          alertBox(`Sesión cargada (${n} registros). La página se recargará para mostrarla.`);
          setTimeout(() => location.reload(), 1200);
        })
        .catch(e => alertBox('No se pudo cargar: ' + e.message));
      file.value = '';
    });
  }
  // aviso no bloqueante (no usamos alert(), que detiene la página)
  function alertBox(msg) {
    let b = L.$('#sessmsg');
    if (!b) {
      b = document.createElement('div');
      b.id = 'sessmsg';
      b.setAttribute('role', 'status');
      document.body.appendChild(b);
    }
    b.textContent = msg;
    b.classList.add('on');
    clearTimeout(b._t);
    b._t = setTimeout(() => b.classList.remove('on'), 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
