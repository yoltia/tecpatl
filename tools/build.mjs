// Construye el sitio estático en dist/ a partir de manifest.json y src/.
// Uso: npm run build      (node tools/build.mjs)
// Falla con código 1 si algo del manifiesto no existe o si una ecuación no se puede renderizar.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src'),
  DIST = path.join(ROOT, 'dist');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const errors = [];
const fail = m => errors.push(m);

const M = JSON.parse(read('manifest.json'));
const stationIds = M.stations.map(s => s.id);
const pageIds = M.pages.flatMap(g => g.items.map(i => i.id));
const S = Object.fromEntries(M.stations.map(s => [s.id, s]));

// --- revisiones de consistencia del manifiesto ---
const inGroups = M.groups.flatMap(g => g.stations);
stationIds.forEach(id => {
  if (!inGroups.includes(id)) fail(`La estación "${id}" no está en ningún grupo.`);
});
inGroups.forEach(id => {
  if (!S[id]) fail(`El grupo menciona "${id}", que no está en stations.`);
});
const dup = [...stationIds, ...pageIds].filter((x, i, a) => a.indexOf(x) !== i);
if (dup.length) fail('Identificadores repetidos: ' + dup.join(', '));
['inicio', ...stationIds, ...pageIds].forEach(id => {
  if (!fs.existsSync(path.join(SRC, 'pages', id + '.html'))) fail(`Falta src/pages/${id}.html`);
});
M.scripts.forEach(f => {
  if (!fs.existsSync(path.join(SRC, 'js', f))) fail(`Falta src/js/${f}`);
});

// --- piezas generadas ---
const icon = (svg, cls = '') =>
  `<svg viewBox="0 0 48 48" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${svg}</svg>`;
const HOME = '<path d="M8 22 24 8l16 14v18H8Z"/><path d="M19 40V28h10v12"/>';
const SIDEBAR =
  '<div class="search" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="q" type="search" autocomplete="off" placeholder="Buscar: gap, Cpk, Zener…" aria-label="Buscar en el laboratorio"><kbd>/</kbd><div id="qres" role="listbox" hidden></div></div>' +
  '<nav id="tabs" aria-label="Estaciones">' +
  `<a href="#inicio" class="home">${icon(HOME)}Inicio</a>` +
  M.groups
    .map(
      g =>
        `<h4>${g.name}</h4>` +
        g.stations
          .map(
            id =>
              `<a href="#${id}">${icon(S[id].icon)}<span>${S[id].name}</span><i class="bdg" data-k="${id}"></i></a>`
          )
          .join('')
    )
    .join('') +
  M.pages
    .map(
      g =>
        `<h4>${g.group}</h4>` +
        g.items.map(i => `<a href="#${i.id}">${icon(i.icon)}<span>${i.name}</span></a>`).join('')
    )
    .join('') +
  `<div class="sfoot"><div class="prog-bar"><i></i></div><span>Estaciones completas: <b class="prog-n">0 de ${stationIds.length}</b></span>` +
  '<div class="sess"><button type="button" class="lnk" id="sessout">Guardar mi sesión</button><button type="button" class="lnk" id="sessin">Cargar sesión</button><input type="file" id="sessfile" accept=".json,application/json" hidden></div>' +
  '<button type="button" class="lnk" id="progreset">Reiniciar avance</button></div></nav>';
const CARDS = M.groups
  .map(
    g =>
      `<div class="grp"><div class="gh"><b>${g.name}</b></div><div class="cards">` +
      g.stations
        .map(
          id =>
            `<a class="card" href="#${id}">${icon(S[id].icon)}<b>${S[id].name}</b><span>${S[id].desc}</span></a>`
        )
        .join('') +
      '</div></div>'
  )
  .join('\n');
// ruta de aprendizaje como mapa: una etapa por grupo, estaciones numeradas en orden (sin desplazamiento horizontal)
let rn = 0;
const ROUTE =
  '<ol class="rmap">' +
  M.groups
    .map(
      (g, gi) =>
        `<li class="rstage"><div class="rsh"><i>${gi + 1}</i><span>Etapa ${gi + 1}</span><b>${g.name}</b></div><div class="rnodes">` +
        g.stations
          .map(
            id =>
              `<a class="rnode" href="#${id}" data-k="${id}">${icon(S[id].icon)}<span><em>${++rn}</em>${S[id].name}</span></a>`
          )
          .join('') +
        '</div></li>'
    )
    .join('') +
  '</ol>';

// --- conteos tomados del código, no escritos a mano ---
const quiz = read('src/js/quiz.js'),
  exp = read('src/js/exp.js');
const N = {
  N_STATIONS: stationIds.length,
  N_EXPERIMENTS: (exp.match(/\{\s*id: '/g) || []).length,
  N_QUESTIONS: (quiz.match(/\{\s*t: '(?:Predice|Observa|Explica)'/g) || []).length,
  N_PROBLEMS: (quiz.match(/^\s*\(\) => \{/gm) || []).length + (quiz.match(/push\(\(\) =>/g) || []).length
};

// --- los textos (problemas, teoría) deben citar los mismos valores que constants.js ---
const ctx = { window: {} };
vm.runInNewContext(read('src/js/constants.js'), ctx);
const C = ctx.window.CONST,
  Si = C.MAT.Si;
const sup = n => String(n).replace(/./g, ch => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(ch)] || ch);
const sciTxt = x => {
  const e = Math.floor(Math.log10(x));
  return `${+(x / 10 ** e).toPrecision(3)}×10${sup(e)}`;
};
const allText = quiz + [...stationIds, ...pageIds].map(id => read(`src/pages/${id}.html`)).join('');
const quoted = [
  [/n_i = ([\d.]+×10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+) cm⁻³/g, sciTxt(Si.ni300), 'n_i del Si'],
  [/N_C = ([\d.]+×10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+) cm⁻³/g, sciTxt(Si.Nc), 'N_C del Si'],
  [/N_V = ([\d.]+×10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+) cm⁻³/g, sciTxt(Si.Nv), 'N_V del Si'],
  [/μ_n = (\d+) cm²/g, String(Si.mun), 'μ_n del Si'],
  [/ε_s = ([\d.]+) ε₀/g, String(Si.eps), 'ε_r del Si']
];
for (const [re, want, what] of quoted)
  for (const m of allText.matchAll(re))
    if (m[1] !== want) fail(`Un texto cita ${what} = ${m[1]}, pero constants.js dice ${want}.`);

const fill = (t, vars) =>
  t.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => {
    if (!(k in vars)) {
      fail('Marcador sin valor: ' + m);
      return m;
    }
    return vars[k];
  });
const inicio = fill(read('src/pages/inicio.html'), { ...N, ROUTE, CARDS });
// --- estado de validación de cada estación: se cuenta a partir de las pruebas reales ---
const testsSrc = read('src/js/tests.js'),
  refSrc = read('src/js/reference.js');
const count = (src, re) => {
  const c = {};
  for (const m of src.matchAll(re)) c[m[1]] = (c[m[1]] || 0) + 1;
  return c;
};
const nT = count(testsSrc, /add\(\s*'([^']+)'/g),
  nP = count(refSrc, /"grupo": "([^"]+)"/g);
const VAL = {
  cuantica: [
    ['Fundamentos cuánticos'],
    ['Fundamentos cuánticos'],
    'contra datos tabulados: líneas del hidrógeno'
  ],
  cristal: [['El cristal'], [], 'no aplica: geometría del cristal'],
  bandas: [['Bandas'], ['Bandas'], 'no aplica: modelo conceptual de enlace fuerte'],
  red: [['Red y dopado'], [], 'no aplica: animación cualitativa'],
  estadistica: [['Estadísticas cuánticas'], [], 'no aplica: comparación con la solución exacta'],
  portadores: [
    ['Nivel de Fermi', 'Constantes'],
    ['Portadores'],
    'contra tablas de referencia (Neamen; Sze y Ng)'
  ],
  transporte: [['Transporte'], [], 'pendiente: sin práctica de medición todavía'],
  union: [['Unión PN'], ['Unión PN'], 'pendiente: curva I-V del 1N4148 con el trazador'],
  diodos: [['Diodos'], ['Diodos'], 'pendiente: curva I-V del 1N4148 con el trazador'],
  luz: [['Luz y semiconductores'], ['Luz'], 'pendiente: LED y celda solar con el trazador'],
  bjt: [['Transistor BJT'], ['Transistor BJT'], 'pendiente: curvas del 2N2222 con el trazador'],
  fet: [['JFET y MOSFET'], [], 'pendiente: curvas del 2N7000 con el trazador'],
  digital: [['Digital'], [], 'no aplica: modelo de ley cuadrática ideal'],
  produccion: [
    ['Prueba de producción', 'Rendimiento'],
    [],
    'no aplica: estadística de producción con datos sintéticos'
  ]
};
const valStrip = id => {
  const v = VAL[id];
  if (!v) return '';
  const a = v[0].reduce((t, k) => t + (nT[k] || 0), 0),
    b = v[1].reduce((t, k) => t + (nP['Contra Python · ' + k] || nP[k] || 0), 0);
  const ex = v[2],
    st = ex.startsWith('pendiente') ? 'pend' : ex.startsWith('contra') ? 'ok' : 'na';
  return `<div class="vstate"><b>Estado del modelo</b><span><i class="ok"></i>Verificación numérica: ${a} prueba${a === 1 ? '' : 's'} automática${a === 1 ? '' : 's'}${b ? ` y ${b} comparaci${b === 1 ? 'ón' : 'ones'} con Python` : ''} · <a href="#pruebas">ver pruebas</a></span><span><i class="${st}"></i>Validación experimental: ${ex.replace(/^([^:]+): (.*)$/, '$1 ($2)')}</span></div>`;
};
for (const id of stationIds)
  if (!VAL[id]) fail(`Falta el estado de validación de la estación «${id}» en build.mjs (VAL)`);
const DOI = (M.doi || '').trim(),
  CITE_REF = DOI ? 'https://doi.org/' + DOI : M.repo || '';
const PVARS = {
  REPO: M.repo || '',
  SITE: M.site || '',
  CITE_REF,
  DOI_BIB: DOI ? `  doi       = {${DOI}},\n` : '',
  DOI_NOTE: DOI
    ? `Esta versión está archivada en Zenodo con el DOI <a href="https://doi.org/${DOI}">${DOI}</a>.`
    : 'Cuando la versión tenga DOI de Zenodo, la cita usará ese DOI en lugar de la dirección del repositorio.'
};
const page = id => {
  let t = read(`src/pages/${id}.html`).replace(
    /\{\{(REPO|SITE|CITE_REF|DOI_BIB|DOI_NOTE)\}\}/g,
    (m, k) => PVARS[k]
  );
  if (VAL[id]) {
    const k = t.indexOf('<h3>Modelo y límites</h3>');
    if (k < 0) fail(`La estación «${id}» no tiene recuadro «Modelo y límites»`);
    else t = t.slice(0, k + 25) + valStrip(id) + t.slice(k + 25);
  }
  return t;
};
const PAGES = [...stationIds, ...pageIds].map(page).join('\n');
const MANIFEST = {
  version: M.version,
  goatcounter: (M.goatcounter || '').trim(),
  stations: M.stations.map(({ id, name, experiments }) => ({ id, name, experiments })),
  pages: M.pages.map(g => ({ group: g.group, items: g.items.map(({ id, name }) => ({ id, name })) }))
};
const SCRIPTS =
  `<script>window.MANIFEST = ${JSON.stringify(MANIFEST)};</script>\n` +
  M.scripts.map(f => `<script src="js/${f}"></script>`).join('\n');
let html = fill(read('src/shell.html'), {
  TITLE: M.title,
  SIDEBAR,
  INICIO: inicio,
  PAGES,
  SCRIPTS,
  VERSION: M.version.replace(/\.0$/, ''),
  REPO: M.repo || ''
});

// --- ecuaciones: se renderizan aquí para que el sitio no dependa de un CDN ---
let nTex = 0;
const tex = (t, display) => {
  nTex++;
  try {
    return katex.renderToString(t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), {
      displayMode: display,
      throwOnError: true
    });
  } catch (e) {
    fail(`KaTeX: ${e.message.slice(0, 120)} en «${t.slice(0, 60)}»`);
    return t;
  }
};
html = html
  .replace(/\\\[([\s\S]*?)\\\]/g, (m, t) => tex(t, true))
  .replace(/\\\(([\s\S]*?)\\\)/g, (m, t) => tex(t, false));

if (errors.length) {
  console.error('La construcción falló:\n- ' + errors.join('\n- '));
  process.exit(1);
}

// --- escribir dist/ ---
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), html);
for (const d of ['js', 'css', 'vendor', 'icons'])
  fs.cpSync(path.join(SRC, d), path.join(DIST, d), { recursive: true });
fs.cpSync(path.join(ROOT, 'notebooks'), path.join(DIST, 'notebooks'), { recursive: true });
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
console.log(
  `dist/ listo: ${N.N_STATIONS} estaciones, ${N.N_EXPERIMENTS} experimentos, ${N.N_QUESTIONS} preguntas, ${N.N_PROBLEMS} problemas, ${nTex} ecuaciones, ${(html.length / 1024).toFixed(0)} KB de HTML.`
);
