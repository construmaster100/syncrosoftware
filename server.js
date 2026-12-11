// Sitio construmaster.co: entrega los archivos de esta carpeta (index.html, pages/, css/, js/, img/).
// GoDaddy lo arranca con "npm start" y le da el puerto en PORT. Las páginas se editan directamente en los .html.
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PUERTO = Number(process.env.PORT) || 3000;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf',
};

// Las pestañas de arriba (<nav class="pestanas">) son solo para editar: se ven al abrir el archivo con doble clic.
// Al usuario de construmaster.co se le entregan las páginas sin ellas.
function sinPestanas(html) {
  return html.replace(/(<!-- PESTAÑAS[\s\S]*?-->\s*)?<nav class="pestanas"[\s\S]*?<\/nav>\s*/g, '');
}

// Versiones: en construmaster.co, Cloudflare hace que el navegador guarde los .css, .js e imágenes hasta 31 días.
// Para que tras cada publicación se vean los archivos nuevos, cada página los pide con ?v=<huella del archivo>: si el
// archivo cambia, cambia la dirección y el navegador lo vuelve a pedir; si no cambia, usa el que ya tenía.
const huellas = new Map();
function huella(archivo) {
  try {
    const datos = fs.statSync(archivo);
    if (!datos.isFile()) return '';
    const clave = `${archivo}|${datos.mtimeMs}|${datos.size}`;
    if (!huellas.has(clave)) {
      huellas.set(clave, crypto.createHash('md5').update(fs.readFileSync(archivo)).digest('hex').slice(0, 10));
    }
    return huellas.get(clave);
  } catch (e) {
    return '';
  }
}
const VERSIONAR = /(\s(?:src|href)=")([^"?#:]+\.(?:css|js|png|jpe?g|webp|svg|gif))"/gi;
function conVersiones(html, rutaPagina) {
  const carpeta = path.posix.dirname(rutaPagina);
  return html.replace(VERSIONAR, (todo, antes, url) => {
    let archivo;
    try {
      archivo = path.join(__dirname, path.normalize(decodeURIComponent(url.startsWith('/') ? url : path.posix.join(carpeta, url))));
    } catch (e) {
      return todo;
    }
    if (!archivo.startsWith(__dirname + path.sep)) return todo;
    const h = huella(archivo);
    return h ? `${antes}${url}?v=${h}"` : todo;
  });
}

function noEncontrado(res) {
  res.writeHead(404, { 'Content-Type': TIPOS['.html'] });
  res.end(sinPestanas(fs.readFileSync(path.join(__dirname, '404.html'), 'utf8')));
}

http.createServer((req, res) => {
  let ruta;
  try {
    ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  } catch (e) {
    return noEncontrado(res);
  }
  if (ruta.endsWith('/')) ruta += 'index.html';                           // / -> /index.html
  const archivo = path.join(__dirname, path.normalize(ruta));
  if (!archivo.startsWith(__dirname + path.sep)) return noEncontrado(res);
  // carpeta sin "/" final (/pages/graficad): se redirige a /pages/graficad/ para que sus enlaces funcionen
  if (!path.extname(archivo) && fs.existsSync(path.join(archivo, 'index.html'))) {
    res.writeHead(301, { Location: ruta + '/' });
    return res.end();
  }
  const ext = path.extname(archivo).toLowerCase();
  const visible = TIPOS[ext] && !ruta.split('/').some((p) => p.startsWith('.'))   // nada de .git ni ocultos
    && (ext !== '.js' || ruta.startsWith('/js/'));                         // server.js no se entrega
  if (!visible || !fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) return noEncontrado(res);

  // páginas: se entregan sin las pestañas de arriba
  if (ext === '.html') {
    const html = Buffer.from(conVersiones(sinPestanas(fs.readFileSync(archivo, 'utf8')), ruta));
    res.writeHead(200, { 'Content-Type': TIPOS[ext], 'Content-Length': html.length });
    return res.end(req.method === 'HEAD' ? undefined : html);
  }

  // los videos se piden por partes (Range) para poder adelantarlos
  const tam = fs.statSync(archivo).size;
  const rango = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (rango && (rango[1] || rango[2])) {
    const inicio = rango[1] ? Number(rango[1]) : Math.max(0, tam - Number(rango[2]));
    const fin = rango[1] && rango[2] ? Math.min(Number(rango[2]), tam - 1) : tam - 1;
    if (inicio > fin || inicio >= tam) {
      res.writeHead(416, { 'Content-Range': `bytes */${tam}` });
      return res.end();
    }
    res.writeHead(206, { 'Content-Type': TIPOS[ext], 'Content-Range': `bytes ${inicio}-${fin}/${tam}`,
                         'Accept-Ranges': 'bytes', 'Content-Length': fin - inicio + 1 });
    return fs.createReadStream(archivo, { start: inicio, end: fin }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': TIPOS[ext], 'Accept-Ranges': 'bytes', 'Content-Length': tam });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(archivo).pipe(res);
}).listen(PUERTO);
