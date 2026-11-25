// Sitio de SYNCRO SOFTWARE (construmaster.co): servidor Node.js sin dependencias.
// Cada página de paginas/ se arma dentro de plantilla.html, que tiene la navegación común: así todas las páginas
// comparten el mismo menú y los enlaces entre ellas no se desfasan. Los archivos de public/ se sirven tal cual.
// GoDaddy (y cualquier hosting Node) arranca con "npm start" y entrega el puerto en la variable PORT.
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PUERTO = Number(process.env.PORT) || 3000;
const RAIZ = __dirname;
const PUBLICO = path.join(RAIZ, 'public');

// ruta del sitio, archivo en paginas/, texto del menú y título de la pestaña
const PAGINAS = [
  { ruta: '/', archivo: 'inicio', menu: 'Inicio', titulo: 'SYNCRO SOFTWARE' },
  { ruta: '/servicios', archivo: 'servicios', menu: 'Servicios', titulo: 'Servicios' },
  { ruta: '/nosotros', archivo: 'nosotros', menu: 'Nosotros', titulo: 'Nosotros' },
  { ruta: '/construmaster', archivo: 'construmaster', menu: 'Construmaster', titulo: 'Construmaster' },
  { ruta: '/catastro', archivo: 'catastro', menu: 'Catastro', titulo: 'Catastro' },
  { ruta: '/syncro-software', archivo: 'syncro-software', menu: 'Syncro Software', titulo: 'Syncro Software' },
];
const NO_EXISTE = { ruta: null, archivo: '404', menu: '', titulo: 'Página no encontrada' };

const TIPOS = {
  '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
};

function leer(archivo) {
  return fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
}

function armar(pagina) {
  const menu = PAGINAS.map((p) =>
    `<a href="${p.ruta}"${p === pagina ? ' aria-current="page"' : ''}>${p.menu}</a>`).join('\n        ');
  return leer('plantilla.html')
    .replace('{{titulo}}', pagina.titulo === 'SYNCRO SOFTWARE' ? pagina.titulo : `${pagina.titulo} · SYNCRO SOFTWARE`)
    .replace('{{menu}}', menu)
    .replace('{{contenido}}', leer(path.join('paginas', `${pagina.archivo}.html`)))
    .replace('{{anio}}', String(new Date().getFullYear()));
}

function responder(res, codigo, tipo, cuerpo, extra) {
  res.writeHead(codigo, Object.assign({
    'Content-Type': tipo,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
  }, extra || {}));
  res.end(cuerpo);
}

const servidor = http.createServer((req, res) => {
  let ruta;
  try {
    ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  } catch (e) {
    return responder(res, 400, 'text/plain; charset=utf-8', 'Solicitud inválida');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return responder(res, 405, 'text/plain; charset=utf-8', 'Método no permitido', { Allow: 'GET, HEAD' });
  }
  if (ruta === '/salud') {                       // para comprobar que el despliegue está vivo
    return responder(res, 200, 'application/json', JSON.stringify({ ok: true, sitio: 'SYNCRO SOFTWARE' }),
                     { 'Cache-Control': 'no-store' });
  }
  if (ruta.length > 1 && ruta.endsWith('/')) {   // /servicios/ -> /servicios
    return responder(res, 301, 'text/plain; charset=utf-8', '', { Location: ruta.replace(/\/+$/, '') || '/' });
  }
  const pagina = PAGINAS.find((p) => p.ruta === ruta);
  if (pagina) {
    return responder(res, 200, 'text/html; charset=utf-8', req.method === 'HEAD' ? '' : armar(pagina),
                     { 'Cache-Control': 'no-cache' });
  }
  const archivo = path.normalize(path.join(PUBLICO, ruta));
  const tipo = TIPOS[path.extname(archivo).toLowerCase()];
  if (tipo && archivo.startsWith(PUBLICO + path.sep) && fs.existsSync(archivo) && fs.statSync(archivo).isFile()) {
    return responder(res, 200, tipo, req.method === 'HEAD' ? '' : fs.readFileSync(archivo),
                     { 'Cache-Control': 'public, max-age=3600' });
  }
  return responder(res, 404, 'text/html; charset=utf-8', armar(NO_EXISTE));
});

servidor.listen(PUERTO, () => {
  console.log(`SYNCRO SOFTWARE en http://localhost:${PUERTO}`);
});
