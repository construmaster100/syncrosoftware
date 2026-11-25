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

- **La navegación es una sola**, en `plantilla.html`, y la arma `sitio.js` para todas las páginas. Para agregar
  una sección: una línea en `PAGINAS` (`sitio.js`) y su archivo en `paginas/`.
- **El contenido** de cada página está en `paginas/*.html`. Estilos e imágenes: `public/`.
- **Probar en este equipo:** `npm start` y abrir http://localhost:3000.

## Publicar

Las dos formas usan las mismas páginas.

- **Web hosting de GoDaddy (cPanel, plan pago):** `python publicar.py`.
  - Genera `dist/` (`node construir.js`) y la sube por FTP con TLS a la raíz pública. Solo sube lo que cambió.
  - Las credenciales están en `%USERPROFILE%\.construmaster_ftp.json`, fuera del repositorio.
  - En el `.htaccess` de la raíz solo toca el bloque `# BEGIN SYNCRO … # END SYNCRO`.
  - No toca `/catastro` ni `/api`, que se publican desde `SYNCRO SOFTWARE\WEB`.
  - Con `--simular` muestra lo que subiría sin subir nada.
- **Hosting Node.js de GoDaddy (Airo):** la aplicación ejecuta `npm start` y entrega el puerto en `PORT`.
