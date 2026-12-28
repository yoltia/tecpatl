/* Buscador global: estaciones, secciones de teoría, glosario, fórmulas y materiales.
   El índice se arma al cargar, leyendo la propia página; no hay que mantenerlo a mano. */
(() => {
  const L = LAB;
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const IDX = [];
  function build() {
    const names = {};
    window.MANIFEST.stations
      .concat(window.MANIFEST.pages.flatMap(g => g.items))
      .forEach(s => (names[s.id] = s.name));
    L.$$('section.mod').forEach(sec => {
      const view = sec.id.replace('v-', '');
      if (view === 'inicio') return;
      const h2 = sec.querySelector('h2'),
        lead = sec.querySelector('.lead');
      IDX.push({
        t: h2 ? h2.textContent : names[view],
        d: lead ? lead.textContent.slice(0, 140) : '',
        view,
        tab: null,
        el: null,
        w: 3,
        kind: 'Estación'
      });
      sec.querySelectorAll('.pane').forEach(p => {
        const tab = p.dataset.p,
          tabName = (sec.querySelector(`.stabs button[data-t="${tab}"]`) || {}).textContent || '';
        p.querySelectorAll('h3').forEach(h => {
          if (h.closest('.limits')) return;
          IDX.push({
            t: h.textContent,
            d: (names[view] || '') + ' · ' + tabName,
            view,
            tab,
            el: h,
            w: 2,
            kind: 'Sección'
          });
        });
        p.querySelectorAll('dl.glos dt').forEach(dt =>
          IDX.push({
            t: dt.textContent,
            d: (dt.nextElementSibling || {}).textContent || '',
            view,
            tab,
            el: dt,
            w: 2,
            kind: 'Glosario'
          })
        );
      });
      sec
        .querySelectorAll('.ktab > div > span')
        .forEach(sp =>
          IDX.push({
            t: sp.textContent,
            d: (sp.nextElementSibling || {}).textContent || '',
            view,
            tab: sp.closest('.pane')?.dataset.p,
            el: sp,
            w: 1,
            kind: 'Dato'
          })
        );
    });
    CONST.MATDB.forEach(m =>
      IDX.push({
        t: m.k,
        d: 'Material: gap ' + m.Eg + ' eV',
        view: 'materiales',
        tab: null,
        el: null,
        w: 1,
        kind: 'Material'
      })
    );
    IDX.forEach(x => {
      x.nt = norm(x.t);
      x.nd = norm(x.d);
    });
  }
  function find(q) {
    const n = norm(q);
    if (n.length < 2) return [];
    const words = n.split(' ');
    return IDX.map(x => {
      let s = 0;
      if (x.nt === n) s += 50;
      if (x.nt.startsWith(n)) s += 20;
      if (x.nt.includes(n)) s += 10;
      words.forEach(w => {
        if (x.nt.includes(w)) s += 4;
        else if (x.nd.includes(w)) s += 1;
        else s -= 3;
      });
      return { x, s: s + x.w };
    })
      .filter(r => r.s > 4)
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .map(r => r.x);
  }
  function go(x) {
    location.hash = x.view;
    setTimeout(() => {
      const sec = L.$('#v-' + x.view);
      if (x.tab) {
        const b = sec && sec.querySelector(`.stabs button[data-t="${x.tab}"]`);
        if (b) b.click();
      }
      if (x.el) {
        const d = x.el.closest('details');
        if (d) d.open = true;
        x.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        x.el.classList.add('flash');
        setTimeout(() => x.el.classList.remove('flash'), 1800);
      }
    }, 60);
  }
  function init() {
    const inp = L.$('#q'),
      box = L.$('#qres');
    if (!inp) return;
    build();
    let res = [],
      sel = -1;
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const show = () => {
      res = find(inp.value);
      sel = -1;
      box.innerHTML = res.length
        ? res
            .map(
              (x, i) =>
                `<button type="button" role="option" data-i="${i}"><small>${x.kind}</small><b>${esc(x.t)}</b><span>${esc(x.d.slice(0, 90))}</span></button>`
            )
            .join('')
        : inp.value.trim().length > 1
          ? '<p class="note">Sin resultados.</p>'
          : '';
      box.hidden = !box.innerHTML;
      const r = inp.parentElement.getBoundingClientRect();
      box.style.left = Math.max(8, r.left) + 'px';
      box.style.top = r.bottom + 6 + 'px';
    };
    inp.addEventListener('input', show);
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % Math.max(1, res.length);
        box.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === sel));
      }
      if (e.key === 'Enter' && res.length) {
        go(res[Math.max(0, sel)]);
        inp.value = '';
        box.hidden = true;
        inp.blur();
      }
      if (e.key === 'Escape') {
        box.hidden = true;
        inp.blur();
      }
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      go(res[+b.dataset.i]);
      inp.value = '';
      box.hidden = true;
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('.search')) box.hidden = true;
    });
    document.addEventListener('keydown', e => {
      if (
        e.key === '/' &&
        document.activeElement.tagName !== 'INPUT' &&
        document.activeElement.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inp.focus();
      }
    });
  }
  L.search = { find, init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
})();
