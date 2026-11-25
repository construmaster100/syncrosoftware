# syncro-software-web

Sitio de SYNCRO SOFTWARE para construmaster.co. Es un servidor Node.js sin dependencias, pensado para el despliegue
de aplicaciones Node.js desde GitHub de GoDaddy.

| Ruta | Página |
|---|---|
| `/` | Inicio: enlaces a todas las secciones |
| `/servicios` | Servicios |
| `/nosotros` | Nosotros |
| `/construmaster` | Construmaster |
| `/catastro` | Catastro (Catastro Boyacá y Catastro Tunja, con ingreso; pendiente) |
| `/syncro-software` | Syncro Software |
| `/salud` | `{"ok": true}`, para comprobar que el despliegue está vivo |

- **La navegación es una sola**, en `plantilla.html`, y la arma `server.js` para todas las páginas. Para agregar
  una sección: una línea en `PAGINAS` (`server.js`) y su archivo en `paginas/`.
- **El contenido** de cada página está en `paginas/*.html`. Estilos e imágenes: `public/`.
- **Probar en este equipo:** `npm start` y abrir http://localhost:3000.
- **Despliegue:** GoDaddy ejecuta `npm start` y entrega el puerto en `PORT`.
