/* Bitácora en la portada: avance en preguntas y problemas, y el estado de cada experimento guiado.
   Todo sale del almacenamiento del navegador (lo mismo que se exporta con «Guardar mi sesión»). */
(() => {
  const L = LAB;
  const get = k => {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null');
    } catch (e) {
      return null;
    }
  };
  function render() {
    const box = L.$('#bstats');
    if (!box) return;
    const PR = get('lab-prog') || {},
      ent = Object.values(PR);
    const ans = ent.reduce((a, p) => a + (p.n || 0), 0),
      tot = ent.reduce((a, p) => a + (p.t || 0), 0),
      ok = ent.reduce((a, p) => a + (p.ok || 0), 0);
    const PB = get('lab-probs') || {},
      pbs = Object.values(PB).reduce((a, r) => a + r.s.length, 0),
      pbt = Object.values(PB).reduce((a, r) => a + r.t, 0);
    const exps = (L.EXP || []).map(E => {
      const st = get('lab-exp-' + E.id) || { rows: [] },
        lab = st.rows.filter(r => r.src === 'lab').length;
      return { E, n: st.rows.length, lab, concl: !!(st.concl && st.concl.trim()) };
    });
    const nm = { diodo: 'Diodo', led: 'Planck con LED', solar: 'Celda solar', bjt: 'BJT', mosfet: 'MOSFET' };
    box.innerHTML =
      `<div class="bst"><small>Preguntas</small><b>${ans ? ok + ' correctas de ' + ans : 'Aún sin responder'}</b><span>${tot ? 'en ' + Object.keys(PR).length + ' estaciones' : 'Las preguntas de cada estación cuentan aquí.'}</span></div>` +
      `<div class="bst"><small>Problemas</small><b>${pbs ? pbs + ' resueltos' : 'Aún sin resolver'}</b><span>${pbs ? 'de ' + pbt + ' en ' + Object.keys(PB).length + ' estaciones' : 'Cada problema resuelto bien cuenta una vez.'}</span></div>` +
      `<div class="bst bexp"><small>Experimentos guiados</small>` +
      exps
        .map(
          x =>
            `<a href="#${x.E.st}" class="${x.concl ? 'done' : x.n ? 'go' : ''}"><i></i>${nm[x.E.id] || x.E.id}<em>${x.concl ? 'con conclusión' : x.n ? x.n + ' mediciones' + (x.lab ? ' · ' + x.lab + ' reales' : '') : 'sin empezar'}</em></a>`
        )
        .join('') +
      `</div>`;
  }
  function biblio() {
    const box = L.$('#biblio');
    if (!box || box.children.length) return;
    const names = {};
    window.MANIFEST.stations
      .concat(window.MANIFEST.pages.flatMap(g => g.items))
      .forEach(x => (names[x.id] = x.name));
    box.innerHTML = L.$$('section.mod')
      .map(sec => {
        const r = sec.querySelector('.limits .refs'),
          id = sec.id.slice(2);
        if (!r) return '';
        return `<div><a href="#${id}">${names[id] || id}</a><p>${r.innerHTML.replace(/^<b>Referencias\.<\/b>\s*/, '')}</p></div>`;
      })
      .join('');
  }
  L.bitacora = render;
  setTimeout(biblio, 0);
  window.addEventListener('hashchange', () => {
    if (!location.hash || location.hash === '#inicio') render();
  });
  setTimeout(render, 0);
})();
