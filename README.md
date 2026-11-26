# syncro-software-web

Sitio de https://construmaster.co. **CONSTRUMASTER** es la página principal; desde ella se entra rápido a
**SYNCRO SOFTWARE**, **GRAFICAD** y **DM SUMINISTROS** por las pestañas de arriba. Las otras no tienen pestañas: solo
vuelven a CONSTRUMASTER por sus servicios. Todos los `.html` se abren con doble clic y se ven completos.

## Carpetas

```
index.html                 CONSTRUMASTER: inicio (página principal)
404.html                   dirección que no existe
css/estilos.css            estilos de todo el sitio
js/carrusel.js             carrusel del inicio
js/planos.js               revisión de la fotografía del plano
img/favicon.svg            ícono común
pages/
  construmaster/           planos.html, presupuesto.html, registrarse.html, ingresar.html
    img/  docs/            imágenes y videos del carrusel / documentos de CONSTRUMASTER
  syncro-software/         index.html
    css/syncro.css         identidad del logo: azul marino #010f5b, dorado #fec703 y blanco
    img/logo/              logo original y syncro-web.png (versión liviana que usa la página)
    docs/
  graficad/                index.html
    css/graficad.css       identidad del logo: verde #0c8e62 a #026043 y blanco
    img/logo/              logo original y graficad-web.jpg (versión liviana que usa la página)
    docs/
  dm-suministros/          index.html (en preparación)
    img/  docs/
server.js, package.json    los usa GoDaddy; no hay que tocarlos
```

## Las tres páginas

- **CONSTRUMASTER** (`index.html`): "Arquitectura, planos, modelado 3D, presupuesto y prefabricados."
  - Pestañas arriba: CONSTRUMASTER · SYNCRO SOFTWARE · GRAFICAD.
  - Pestañas arriba: también DM SUMINISTROS.
  - Menú: Inicio · Planos · Presupuesto · Servicios (SYNCRO SOFTWARE, GRAFICAD, DM SUMINISTROS) · Ingresar (Registrarse, Ingresar).
  - Inicio: carrusel de proyectos y las divisiones Construmaster y Proyectos de vivienda. Para el carrusel, cambie un
    recuadro `<div class="carrusel__vacio">…</div>` por `<img src="pages/construmaster/img/NOMBRE.jpg" alt="…">` o por
    `<video src="pages/construmaster/img/NOMBRE.mp4" controls muted playsinline></video>`.
  - Planos: conversión y digitación en ArchiCAD y AutoCAD, software de planos y "Subir fotografía del plano". Se
    valida como plano si el fondo blanco cubre al menos el 55 % y hay dibujo; la foto no sale del navegador.
    "Enviar a registro" todavía no envía nada. Presupuesto, Registrarse e Ingresar: en preparación.
- **SYNCRO SOFTWARE** (`pages/syncro-software/index.html`): "Desarrollo de software y aplicaciones empresariales."
  Divisiones AVA y kARTOS · Catastro Boyacá. Menú: Servicios → CONSTRUMASTER.
- **GRAFICAD** (`pages/graficad/index.html`): página limpia, verde y blanca, sin pestañas ni botón de volver.
  "Publicidad digital, videos, edición de imágenes, impresión, ingeniería y software." Servicios: Impresión,
  Plotter, Digitación, e Ingeniería y construcción · CONSTRUMASTER (la única salida).

**Para cambiar un texto:** cada parte tiene una marca como `<!-- AVA -->`. El nombre va entre `<h2>` y `</h2>`, y el
texto entre `<p>` y `</p>`.

## Actualizar el sitio en internet

1. Subir los cambios a GitHub (rama `main`).
2. En GoDaddy, en la aplicación: **Actualizar vista previa** y luego **Publicar como activo**.
