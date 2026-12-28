// Servidor local para ver dist/. Usa el puerto 8000 o, si está ocupado, el siguiente libre.
// Uso: npm run serve            (o PORT=8080 npm run serve para pedir un puerto)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('No existe dist/index.html: corre primero  npm run build');
  process.exit(1);
}
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.ipynb': 'application/json',
  '.csv': 'text/csv; charset=utf-8',
  '.md': 'text/plain; charset=utf-8'
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, path.normalize(p));
  if (!f.startsWith(DIST)) {
    res.writeHead(403);
    return res.end();
  }
  fs.readFile(f, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('No encontrado');
    }
    // sin caché: al recargar siempre ves la última construcción
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  });
});

let port = +(process.env.PORT || 8000);
const first = port;
server.on('error', e => {
  if (e.code === 'EADDRINUSE' && port < first + 20) {
    console.log(`El puerto ${port} está ocupado; pruebo ${port + 1}…`);
    server.listen(++port);
  } else {
    console.error(e.message);
    process.exit(1);
  }
});
server.on('listening', () =>
  console.log(
    `\nTecpatl en  http://localhost:${port}\nDeja esta terminal abierta; ciérrala con Ctrl + C.\nEn otra terminal: edita, corre  npm run build  y recarga el navegador.\n`
  )
);
server.listen(port);
