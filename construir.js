// Genera dist/: el mismo sitio como archivos estáticos para el Web hosting (cPanel) de GoDaddy.
// Cada página va en su carpeta (/servicios -> dist/servicios/index.html), así los enlaces del menú funcionan igual
// que en el servidor Node. Copia también public/ (estilos e íconos). Uso: npm run construir
'use strict';

const fs = require('fs');
const path = require('path');
const { RAIZ, PAGINAS, NO_EXISTE, armar } = require('./sitio');

const DIST = path.join(RAIZ, 'dist');
fs.rmSync(DIST, { recursive: true, force: true });

function escribir(relativo, contenido) {
  const destino = path.join(DIST, relativo);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, contenido);
  console.log(`  dist/${relativo.replace(/\\/g, '/')}`);
}

for (const p of PAGINAS) {
  escribir(p.ruta === '/' ? 'index.html' : path.join(p.ruta.slice(1), 'index.html'), armar(p));
}
escribir('404.html', armar(NO_EXISTE));
fs.cpSync(path.join(RAIZ, 'public'), DIST, { recursive: true });
for (const f of fs.readdirSync(path.join(RAIZ, 'public'))) {
  console.log(`  dist/${f}`);
}
console.log(`sitio estático listo: ${PAGINAS.length} páginas + 404`);
