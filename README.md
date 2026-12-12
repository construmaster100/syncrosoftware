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
js/graficad.js             GRAFICAD: la tarjeta cabe en la pantalla; letra de los botones, alto del logo y
                           ventanas de pedido y de cita (envío por WhatsApp)
js/torneo-suizo/           Mundo Gamer y Torneo suizo de DM SUMINISTROS: música, sonidos, perfil, tablero, motor
                           Kraken, personajes.js (lista de los 12 personajes), seleccion.js (selección de personaje)
                           cinta.js (cintas de la portada) y apartar.js (apartar consola). Van aquí y no en su carpeta porque server.js solo
                           entrega los .js que estén dentro de /js/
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
    img/planos/            planos de vivienda en JPG: alta/ (6000 px), vista/ (carrusel) y mini/ (miniaturas)
    tools/planos_a_jpg.py  convierte los PDF de los planos a esos JPG y tapa los datos personales
    docs/
  dm-suministros/          index.html: catálogo, servicios y la tarjeta Mundo gamer
    pages/mundo-gamer.html pestaña Mundo gamer: formato de DM SUMINISTROS con Mundo Gamer embebido en el main
    torneo-suizo/          aplicación Mundo Gamer: index.html (portada con las tres cintas), una sección por juego
                           (ajedrez.html, fifa.html, mortal-kombat.html, blur.html) y la copia del Torneo Suizo
                           (carpeta SYNCRO SOFTWARE/Torneo Suizo): torneo_suizo.html, perfil.html y tablero/
      img/portada/         coliseo-mg.webp (fondo de la portada), originales, el diseño PORTADA MUNDO GAMER.pptx,
                           MENU PORTADA/ (fotos originales de las consolas) y MENU PORTADA/JUEGOS DISPONIBLES/
                           (portadas originales de los juegos, descargadas de Wikipedia); sus versiones WebP
                           livianas, las que usa la portada, en menu/ y juegos/
      img/esports/<juego>/ ambientación de cada juego (ajedrez tiene la suya; fifa, mortal-kombat y blur, vacías)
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
- **GRAFICAD** (`pages/graficad/index.html`): página limpia, verde y blanca, sin pestañas, botón de volver ni
  enlaces a otras páginas. "Publicidad digital, videos, edición de imágenes, impresión, ingeniería y software."
  Servicios: tres botones verdes, en este orden; los dos primeros con sus opciones siempre a la vista debajo, como
  botones gris claro:
  - IMPRIMIR: Documento · Plano Medio Pliego 70×50 $4.000 · Plano Pliego 100×70 $5.000.
  - DIBUJAR/DIGITAR: IMAGEN · PLANO. Al tocar PLANO, el botón crece con efecto elástico y muestra adentro los tipos
    de plano (Arquitectura · Taller · Estructural · Hidráulico · Topográfico), mientras IMPRIMIR se comprime (botón
    más bajo y opciones recogidas) para que la tarjeta no cambie de tamaño. Se cierra tocando PLANO, fuera de él o
    con Esc.
  - ASESORÍA: al tocarla se despliega debajo, con efecto elástico, un cuadro con ARQUITECTO · INGENIERO CIVIL ·
    MERCADEO, mientras DIBUJAR/DIGITAR se comprime para que la tarjeta no cambie de tamaño. Se cierra tocando
    ASESORÍA, fuera de ella o con Esc. Cada uno abre la ventana para asignar una cita: nombre, número de WhatsApp,
    correo (opcional), día (de lunes a sábado, hasta 90 días después), hora (8, 9, 10 y 11 a. m.; 2, 3, 4 y 5 p. m.)
    y tema (opcional). ENVIAR abre el chat de WhatsApp de GrafiCad con la solicitud de cita en un solo mensaje;
    GrafiCad confirma la cita por ese chat. Las horas se cambian en la ventana de cita, en `<select name="hora">`.
  Ventana de pedido: las opciones de IMPRIMIR y DIBUJAR/DIGITAR (Documento, los dos planos, IMAGEN y cada tipo de plano) abren la
  misma ventana, en el centro de la pantalla, como ventana de alerta de Windows (barra de título con la ✕, mensaje
  con ícono y botones abajo). Arriba dice el servicio y su valor. Pide, en este orden: número de WhatsApp, imagen o
  documento, correo (opcional) y la descripción del servicio; abajo, el botón verde ENVIAR. En IMPRIMIR, al adjuntar
  el archivo aparece el pago por Nequi: "Ya pagué por Nequi" pide el comprobante y "Pagaré después" muestra el
  recordatorio de pago. El cliente elige a cuál WhatsApp de GrafiCad envía: 314 493 3047 o 301 261 9548.
  Al tocar ENVIAR se abre, en el mismo toque, el chat de WhatsApp del número elegido con todo el pedido en un solo
  mensaje de texto (servicio, valor, descripción, nombre del archivo adjunto, pago por Nequi, WhatsApp y correo del
  cliente), para que el cliente lo envíe desde su WhatsApp. Un enlace de WhatsApp solo lleva texto: el archivo y el
  comprobante los adjunta el cliente en ese chat. Nada se sube a ningún
  servidor. La ventana está al final de la página, en `<dialog>`; se cierra con Cerrar, con la ✕, con Esc o tocando
  fuera. Los números de WhatsApp están en la ventana de pedido, en `<fieldset class="g-destino">`; la de cita usa los mismos.
  Las opciones son todas del mismo tamaño (más pequeñas que el botón verde). El servicio de cada una va en
  `data-servicio`, el precio en `data-valor` y entre `<b>` y `</b>`, y `data-nequi` pide el pago por Nequi. `js/graficad.js` achica la letra de un texto largo hasta que quepa, y todas las
  opciones de una misma lista (y los dos botones verdes) llevan el mismo tamaño de letra. En
  computador, además, reduce en proporción los botones para que la tarjeta quepa entera en la pantalla sin
  desplazarse, y le da al logo el mismo alto que la columna de botones. En celular y tableta el logo va arriba.
  Debajo, tres secciones en orden: la inicial (tarjeta y texto), PLANOS DE VIVIENDA y VIDEOS.
  PLANOS DE VIVIENDA: los planos de la carpeta `SYNCRO SOFTWARE/Estructural/planos de vivienda` (A1 a A3
  arquitectónicos, E-001 a E-006 estructurales) en JPG, un plano a la vez en un carrusel con miniaturas (avanza solo
  cada 6 segundos). Al tocar uno se abre el visor de alta resolución (6000 px de ancho) para acercar, alejar y moverse
  por el plano. `pages/graficad/tools/planos_a_jpg.py` hace los JPG desde los PDF (`img/planos/alta`, `vista` y
  `mini`) y tapa los datos personales: cédula y nombre del titular, cédula catastral, matrícula inmobiliaria y los
  textos de `tools/tapar.txt` (nombres de los vecinos en los linderos), que no se sube al repositorio. Si cambian los
  planos, vuelva a correrlo.
  VIDEOS: carrusel de videos de YouTube que se reproducen solos, sin sonido y en bucle (los Shorts, verticales);
  debajo de cada uno, su título con el enlace a YouTube. Cada video es un `<li>` en `<section class="g-videos">`: el
  enlace en `href` (watch, youtu.be o shorts) y el título entre `<span class="g-video__titulo">` y `</span>`.
- **DM SUMINISTROS** (`pages/dm-suministros/index.html`): catálogo y servicios. Encabezado de 3/4 de alto (`--logo-alto`): en el cuadro
  del logo, la foto del local (`img/inicio/escaparate.webp`, con el alto del banner; su ancho sale de ese alto) y, de lado a lado,
  el banner con la cabecera del modelo `pages/DM suministros/programa.png` (logo, "Suministros y tecnología SAS" y
  robot; `img/banner/cabecera-dm.webp` es esa imagen con su fondo azul alargado a la derecha, para llenar pantallas
  anchas sin recortar el logo ni el título). La barra de navegación va debajo, de lado a lado (también en Mundo
  gamer). Ícono de la pestaña: `img/logo/dm-icono.png`. El main empieza solo con los botones del modelo: siete
  tarjetas con los íconos recortados de esa imagen (`img/inicio/programa/`; cada una lleva a su sección o a Mundo
  gamer). La barra lateral tiene el estilo del menú del modelo, y
  la barra de navegación y la barra lateral usan el sistema de íconos de `css/dm.css` (ÍCONOS: `<span class="ic
  ic-NOMBRE">`). Los originales (logo, vitrina, modelo) están en `pages/DM suministros/`. En Mundo gamer, el banner muestra, a la derecha del
  nombre, las cuatro imágenes de portada de Mundo Gamer (`torneo-suizo/img/portada/banner/`, versiones livianas de los
  originales de `img/portada/`) enteras, sin recortar, una cada 4 segundos (en Inicio, la foto de la vitrina). Las letras DM SUMINISTROS llevan los
  colores del logo (la D roja, el resto plateado). En la pestaña Mundo gamer el banner dice MUNDO GAMER (la M y la G
  azules) sobre un escenario de líneas rosas estilo Tron que se va dibujando (piso y techo de cuadrícula en
  perspectiva y montañas de alambre; `css/dm.css`, BANNER TRON). "Mundo gamer" es la única pestaña
  del juego: en el menú, la barra lateral y la tarjeta con la foto abre `pages/dm-suministros/pages/mundo-gamer.html`
  (ya no hay pestaña "Torneo suizo": sus funciones están dentro de Mundo Gamer). Tiene el mismo logo, banner y menú
  de DM SUMINISTROS (sin barra lateral ni título): el main empieza con una galería de las imágenes de portada (al
  centro, enteras, cada 4 segundos, con flechas y miniaturas) y sigue con la portada de Mundo Gamer embebida, que
  ocupa el alto de la pantalla; debajo, los botones de pantalla completa y de abrir en otra pestaña, y "Cómo
  funciona". La aplicación sigue en la carpeta `torneo-suizo/` (y sus scripts en `js/torneo-suizo/`).
  Portada MUNDO GAMER (`torneo-suizo/index.html`, según `img/portada/PORTADA MUNDO GAMER.pptx`): la imagen Festival
  Gamer MG (coliseo cyberpunk) ocupa todo el fondo; arriba, el letrero de neón MUNDO GAMER, y debajo tres
  cintas magenta, cada una un carrusel que avanza una tarjeta cada 5 segundos (se detiene con el mouse encima; tiene
  flechas): CONSOLAS DISPONIBLES (avanza cada 2 segundos y la consola del centro se ve más grande; PlayStation 5, Xbox One, Xbox Series X y Computador gamer, cada una con su valor por hora arriba de la foto, $4k/h; al pulsarla se abre la ventana APARTAR CONSOLA con su estado, disponible o no disponible, y el botón "Apartar consola": nombre, celular, fecha, hora y tiempo, con el total, y el mensaje se abre en el WhatsApp de DM SUMINISTROS (`js/torneo-suizo/apartar.js`). El estado y el valor de cada consola van en su tarjeta (`data-estado="disponible"` o `"no-disponible"`, `data-valor-hora="4000"`) y el número de WhatsApp en `data-whatsapp` de la ventana (`<dialog id="apartar">`); mientras esté vacío, la ventana pide apartar en el local; las
  fotos salen de `img/portada/MENU PORTADA/` en versión liviana en `img/portada/menu/`), JUEGOS DISPONIBLES (la cinta
  más grande: Red Dead Redemption 2, FIFA 19, EA Sports FC 27, Call of Duty, Overcooked, League of Legends, Roblox,
  Free Fire, Mortal Kombat, Blur y Ajedrez; FIFA, Mortal Kombat, Blur y Ajedrez abren su sección, los demás
  "próximamente") y TORNEOS (solo FIFA, Mortal Kombat, Blur y Ajedrez, sin repetirse: si caben quedan quietas y
  centradas; en pantallas angostas la cinta las recorre. Ajedrez entra al torneo suizo; los demás, "próximamente"). Las portadas de los juegos
  (`img/portada/juegos/`) son las carátulas de Wikipedia (Call of Duty = Black Ops 7, Mortal Kombat = Mortal Kombat 1);
  League of Legends, Roblox y Free Fire solo tienen logotipo allí, puesto sobre una portada vertical de neón. Las
  fuentes están anotadas al principio de `torneo-suizo/index.html`. Cada tarjeta mide lo mismo que su portada, sin
  recortarla: toma el alto de la cinta y `js/torneo-suizo/cinta.js` le da el ancho según la proporción de la imagen.
  La imagen de una tarjeta se pone cambiando su `<span class="sin-img">` por un `<img>`.
  Sección de cada juego: selección de personaje (los 12 pilotos MG; la elección se guarda en el navegador, una por
  juego) y su ambientación, que va en `img/esports/<juego>/`. Ajedrez (`ajedrez.html`) lleva la de la portada anterior
  (caballo y torre blancos, piezas negras, tablero, estandartes y trofeos) y JUGAR abre el tablero; FIFA, Mortal Kombat
  y Blur tienen por ahora la escena de neón con el color del juego. Los juegos no llevan al torneo: al torneo suizo se
  entra solo por la tarjeta AJEDREZ de la cinta TORNEOS, y su botón Salir vuelve a la portada de Mundo Gamer.
  La aplicación va dentro de la pestaña Mundo Gamer de DM SUMINISTROS (`pages/mundo-gamer.html`), con la barra y el
  menú de DM alrededor; `mundo-gamer.html?app=torneo_suizo.html` la abre directamente en esa página. El marco de la
  aplicación crece con su contenido, así que la página se desplaza entera con una sola barra (el marco no tiene barra
  propia). La página no lleva sección "Cómo funciona".
  El torneo es la copia de `pages/dm-suministros/torneo-suizo/`, igual a la original: torneo (jugadores,
  emparejamientos suizos, resultados, posiciones y rondas anteriores), perfil y tablero contra Kraken. Las mesas de la
  ronda son un carrusel circular en perspectiva: todas las mesas de pie sobre un anillo, en una pista redonda con el
  piso inclinado 65° (`--inclinacion` en `.carrusel`), que por eso se ve ovalada. La mesa del frente es la grande y las
  del fondo se ven a la mitad de su tamaño (`CAR_FONDO` en el script); a sus pies se leen la ronda y el número de mesas.
  El anillo gira una mesa cada 5 segundos y deja al frente la mesa activa, con los dos pilotos frente a frente; el
  tamaño de las tarjetas y el del anillo se ajustan solos al ancho y al número de mesas, de modo que de cada mesa se
  vea al menos su parte de arriba. Al elegir el ganador en Mesas, esa mesa pasa al frente, el ganador se ilumina en su
  silueta y el perdedor queda gris.
  Puntos de esta copia: victoria por mate (M) 2, victoria por tiempo (T) 1, tablas ½ y descanso 1. En Mesas, debajo
  del escudo de cada jugador están los botones M y T para marcar cómo ganó, y en medio ½ para tablas; tocar otra vez
  el mismo botón borra el resultado. Una victoria registrada antes de esta regla (sin M ni T) cuenta 1. El historial
  de rondas dice cómo se ganó cada mesa.
  El torneo (también cada resultado) se guarda en el navegador de quien lo usa. A diferencia del original (paño verde),
  el fondo es morado y negro con luces de neón y piso de cuadrícula (`torneo-suizo/img/suelo-neon.svg`), como el
  póster del Mundo Gamer MG, y los dorados del original (botones, bordes, marcos, la moneda de la ronda) son rosa neón
  y cian, estilo Vice / cyberpunk; los colores están al principio de `torneo-suizo/css/tema.css`. "Iniciar torneo" es
  el único botón verde neón. La cabecera es una franja delgada, del alto de los botones: una foto de la portada
  (`torneo-suizo/img/portada/arena-mini.webp`), Tablero, Perfil, Iniciar torneo (que con el torneo en marcha cambia
  por Finalizar torneo, rojo neón, que borra jugadores y resultados) y RONDA junto a su número; el título queda solo
  para lectores de pantalla. El panel del carrusel no lleva título, para darle más espacio. El lateral derecho (Mesas) mide la mitad del alto, con la lista
  desplazable por dentro, y "Siguiente ronda" queda justo debajo. La clasificación del lateral izquierdo lleva el
  escudo de cada jugador antes del nombre, con un halo del color de su personaje; con el torneo en marcha los tres
  primeros van con borde y número en rosa, cian y morado neón.
  Personajes: en lugar de los 18 caballeros, cada jugador recibe al azar uno de los 12 pilotos del Mundo Gamer MG
  que no tenga nadie más (con más de 12 jugadores se repite el menos usado): su piloto sobre la plataforma en las
  mesas y su escudo en la clasificación, los resultados y las posiciones. Las imágenes originales van en
  `torneo-suizo/img/personajes/PJ/` (fondo blanco, una por personaje, con el nombre del escudo: `leon.png`) y
  `torneo-suizo/tools/recortar_personajes.py` recorta de cada una el piloto (`PJ/pilotos/`) y el escudo
  (`PJ/escudos/`) en WebP livianos. Un personaje nuevo se agrega al final de la lista de `js/torneo-suizo/personajes.js`.
  Avatares: los guerreros de `PJ/avatar/` (fondo blanco) se unen con su piloto (el mismo animal y color) con
  `torneo-suizo/tools/avatar_piloto.py`: el avatar a tamaño normal, sin fondo, se desvanece en degradé hacia abajo y
  delante va el piloto a 1/4 del alto; quedan en `PJ/avatar-piloto/<id>.png` (completo) y `.webp` (liviano), y el
  avatar solo en `PJ/avatares/<id>.webp` (casi entero: solo se desvanece al pie). Solo `PJ/avatares/` va en el
  repositorio: `PJ/avatar/` y `PJ/avatar-piloto/` pesan unos 76 MB y ninguna página las usa, así que se quedan en
  el equipo (con los originales en `PJ/avatar/` se vuelven a sacar todas). Las mesas del carrusel no tienen
  tarjeta (ni fondo ni borde): los personajes flotan sobre la escena, un poco separados. El avatar va grande, con
  las orillas suavizadas, y el piloto más pequeño (88 % del alto del avatar), de pie en el mismo piso, con el casco
  en la cabeza del avatar y los hombros a la misma altura. La mesa que llega al frente muestra al piloto 2 s, este se
  disuelve en el avatar con un destello blanco leve entre los dos, el avatar dura 2 s y 1 s después el carrusel gira
  a la siguiente mesa; las demás mesas muestran al piloto. El segundo jugador va siempre en espejo para que los dos
  se enfrenten. Debajo del "vs" va MESA #. La mesa del frente es un 45 % más grande y crece hacia abajo, y el
  carrusel ocupa todo el ancho de su panel. La canción de la portada original no
  se copió (es de un juego comercial): para poner música propia va en `torneo-suizo/music/tema.mp3`, y en internet
  además hay que agregar el tipo `.mp3` en server.js.

**Para cambiar un texto:** cada parte tiene una marca como `<!-- AVA -->`. El nombre va entre `<h2>` y `</h2>`, y el
texto entre `<p>` y `</p>`.

## Actualizar el sitio en internet

1. Subir los cambios a GitHub (rama `main`).
2. En GoDaddy, en la aplicación: **Actualizar vista previa** y luego **Publicar como activo**.

En construmaster.co, Cloudflare hace que el navegador guarde los `.css`, `.js` e imágenes hasta 31 días. Para que
después de publicar no se vea la página nueva con los estilos viejos, `server.js` pide cada uno de esos archivos con
`?v=` y una huella de su contenido (por ejemplo `css/dm.css?v=fe7726cb6e`): cuando el archivo cambia, cambia la
dirección y el navegador lo vuelve a pedir. Funciona solo con los archivos que la página nombra en `src` o `href`.
