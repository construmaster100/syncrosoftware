// Páginas del sitio y armado con la plantilla común (la usan server.js y construir.js).
// Cada página de paginas/ se arma dentro de plantilla.html, que tiene la navegación: todas las páginas comparten el
// mismo menú y los enlaces entre ellas no se desfasan. Para agregar una sección: una línea en PAGINAS y su archivo.
'use strict';

const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;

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

module.exports = { RAIZ, PAGINAS, NO_EXISTE, armar };
