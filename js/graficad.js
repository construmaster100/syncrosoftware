// GRAFICAD
// 1. En computador (logo al lado de los botones) la tarjeta cabe entera en la pantalla, sin desplazarse: si no
//    cabe, se reduce --o (alto de una opción, hasta 30 px) y con él, en proporción, toda la columna de botones.
// 2. La letra de los botones se ajusta a su ancho: se parte del tamaño grande que da css/graficad.css y un texto largo
//    se achica, de medio en medio píxel, hasta caber (nunca menos de 11 px). Los botones de un mismo grupo (los dos
//    verdes, las opciones de una misma lista o los tipos de plano) llevan todos el mismo tamaño: el que necesita el
//    más largo.
// 3. En computador el logo tiene el mismo alto que la columna de botones: se le da el ancho que corresponde a ese
//    alto, sin recortarlo. La columna se mide con todo cerrado, con PLANO abierto y con ASESORÍA abierta, y se toma la
//    mayor, para que la tarjeta no cambie de tamaño al abrirlos.
// 4. PLANO y ASESORÍA se abren y se cierran al tocarlos (el CSS hace el movimiento); también se cierran tocando fuera
//    o con Esc. Al abrir uno se cierra el otro.
// 5. Las opciones de IMPRIMIR y DIBUJAR/DIGITAR abren la misma ventana de pedido (de alerta, estilo Windows) con el
//    servicio del botón (data-servicio) y su valor (data-valor). Se cierra con "Cerrar", con la ✕, con Esc o tocando
//    fuera; PLANO sigue abierto detrás.
// 6. ENVIAR: revisa los datos y abre, en el mismo toque, el chat de WhatsApp del número elegido con todo el pedido en
//    un solo mensaje de texto: servicio, valor, descripción, nombre del archivo adjunto, pago por Nequi, WhatsApp y
//    correo del cliente. Un enlace de WhatsApp solo lleva texto: el archivo (y el comprobante) se adjuntan en ese chat.
// 7. ARQUITECTO, INGENIERO CIVIL y MERCADEO (en ASESORÍA) abren la ventana de cita. ENVIAR abre el chat de WhatsApp
//    del número elegido con la solicitud de cita (asesoría, día, hora y datos del cliente) en un solo mensaje. No se
//    dejan elegir domingos ni horas que ya pasaron; GrafiCad confirma la cita por el chat.
// 8. VIDEOS (al final de la página): cada enlace de YouTube se cambia por su reproductor (youtube-nocookie.com), que
//    arranca solo, sin sonido (así lo permiten los navegadores) y en bucle; el título queda debajo como enlace a
//    YouTube. Los Shorts van verticales. El carrusel avanza un video cada 6 segundos y al final vuelve al principio;
//    se detiene con el mouse encima, al tocar un video, con el teclado dentro, con la pestaña oculta o si el sistema
//    pide reducir el movimiento (entonces los videos tampoco arrancan solos). Las flechas lo mueven a mano; si caben
//    todos, no hay flechas.
// 9. PLANOS DE VIVIENDA: galería con un plano a la vez y sus miniaturas debajo; avanza sola cada 6 segundos (se detiene
//    con el mouse encima, con el teclado dentro o con el visor abierto). Al tocar un plano se abre el visor de alta
//    resolución: muestra primero la imagen del carrusel y la cambia por la grande cuando termina de cargar; acercar y
//    alejar con los botones, la rueda del mouse, doble clic (o doble toque) y las teclas + y -; se mueve arrastrando
//    (en celular, con el dedo). Con el plano ajustado, las flechas del teclado pasan de plano.
(function () {
  var LETRA_MINIMA = 11;
  var OPCION_MINIMA = 30;   // alto mínimo de una opción; con menos, se desplaza la página
  var MARGEN_ABAJO = 24;    // espacio libre entre la tarjeta y el borde de abajo de la pantalla
  var COLUMNA_MINIMA = 336; // ancho mínimo de la columna de botones en el CSS
  var grupos = [document.querySelectorAll('.g-tarjeta__botones .g-boton')];
  document.querySelectorAll('.g-opciones, .g-tipos').forEach(function (lista) {
    grupos.push(lista.querySelectorAll(':scope > li'));
  });
  var tarjeta = document.querySelector('.g-tarjeta');
  var columna = document.querySelector('.g-tarjeta__botones');
  var servicios = document.querySelector('.g-tarjeta__botones .g-servicios');
  var logo = document.querySelector('.g-tarjeta__logo img');
  var abridores = document.querySelectorAll('.g-abre');
  var alLado = window.matchMedia('(min-width: 1024px)');   // el mismo límite de css/graficad.css

  function altoActual() {
    var estilo = getComputedStyle(columna);
    return servicios.offsetHeight + parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
  }

  // alto de la columna con todo cerrado y con cada PLANO abierto: el mayor (sin animaciones mientras se mide)
  function altoColumna() {
    tarjeta.classList.add('g-quieto');
    var antes = [];
    abridores.forEach(function (abre) { antes.push(abre.getAttribute('aria-expanded')); abre.setAttribute('aria-expanded', 'false'); });
    var alto = altoActual();
    abridores.forEach(function (abre) {
      abre.setAttribute('aria-expanded', 'true');
      alto = Math.max(alto, altoActual());
      abre.setAttribute('aria-expanded', 'false');
    });
    abridores.forEach(function (abre, i) { abre.setAttribute('aria-expanded', antes[i]); });
    altoActual();
    tarjeta.classList.remove('g-quieto');
    return alto;
  }

  function caberEnPantalla() {
    tarjeta.style.removeProperty('--o');
    if (!alLado.matches) return;
    var opcion = parseFloat(getComputedStyle(tarjeta).getPropertyValue('--o'));   // 44 px del CSS
    var arriba = tarjeta.getBoundingClientRect().top + window.scrollY;
    var cabe = window.innerHeight - arriba - MARGEN_ABAJO;
    var nueva = Math.max(OPCION_MINIMA, Math.min(opcion, opcion * cabe / altoColumna()));
    tarjeta.style.setProperty('--o', nueva.toFixed(1) + 'px');
  }

  // tamaño de letra con el que cabe el texto del botón
  function medirLetra(boton) {
    if (!boton.dataset.letra) boton.dataset.letra = parseFloat(getComputedStyle(boton).fontSize);
    var tam = Number(boton.dataset.letra);
    boton.style.fontSize = tam + 'px';
    while (boton.scrollWidth > boton.clientWidth && tam > LETRA_MINIMA) {
      tam -= 0.5;
      boton.style.fontSize = tam + 'px';
    }
    return tam;
  }

  function igualarLetra(grupo) {
    var menor = Infinity;
    grupo.forEach(function (boton) { menor = Math.min(menor, medirLetra(boton)); });
    grupo.forEach(function (boton) { boton.style.fontSize = menor + 'px'; });
  }

  function igualarLogo() {
    if (!alLado.matches) {
      tarjeta.style.removeProperty('--ancho-logo');
      return;
    }
    var ancho = Math.floor(altoColumna() * logo.getAttribute('width') / logo.getAttribute('height'));
    var cabe = tarjeta.parentElement.clientWidth - COLUMNA_MINIMA;
    tarjeta.style.setProperty('--ancho-logo', Math.min(ancho, cabe) + 'px');
  }

  function ajustarTodo() {
    caberEnPantalla();
    grupos.forEach(igualarLetra);
    igualarLogo();
  }

  window.addEventListener('resize', ajustarTodo);
  ajustarTodo();

  abridores.forEach(function (abre) {
    var boton = abre.closest('li');   // PLANO con sus tipos adentro
    function mostrar(abierto) {
      abre.setAttribute('aria-expanded', abierto);
    }
    abre.addEventListener('click', function () {
      mostrar(abre.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('click', function (e) {
      if (!boton.contains(e.target) && !e.target.closest('dialog')) mostrar(false);
    });
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('dialog[open]')) return;   // Esc cierra primero el cuadro
      if (e.key === 'Escape' && abre.getAttribute('aria-expanded') === 'true') {
        mostrar(false);
        abre.focus();
      }
    });
  });

  document.querySelectorAll('[data-cuadro]').forEach(function (boton) {
    var cuadro = document.getElementById(boton.dataset.cuadro);
    boton.addEventListener('click', function () { cuadro.dispatchEvent(new CustomEvent('abrir', { detail: boton })); });
  });
  document.querySelectorAll('.g-ventana').forEach(function (cuadro) {
    cuadro.addEventListener('click', function (e) {
      var r = cuadro.getBoundingClientRect();
      var fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (e.target === cuadro && fuera) cuadro.close();
      if (e.target.closest('[data-cerrar]')) cuadro.close();
    });
  });

  var pedido = document.getElementById('g-cuadro-pedido');
  if (pedido) ventanaDePedido(pedido);
  var cita = document.getElementById('g-cuadro-cita');
  if (cita) ventanaDeCita(cita);

  // número de WhatsApp del cliente: de 7 a 15 cifras (puede llevar +, espacios o guiones)
  function revisarNumero(entrada) {
    var cifras = entrada.value.replace(/\D/g, '').length;
    entrada.setCustomValidity(cifras && (cifras < 7 || cifras > 15) ?
      'Escriba un número de WhatsApp válido, por ejemplo 300 123 4567.' : '');
  }

  // abre el chat de WhatsApp en otra pestaña (o en la aplicación); dice si el navegador lo dejó abrir
  function abrirChat(url) {
    var ventana = window.open(url, '_blank');
    if (ventana) ventana.opener = null;
    return !!ventana;
  }

  function ventanaDeCita(cuadro) {
    var form = cuadro.querySelector('form');
    var campos = form.elements;
    var chat = cuadro.querySelector('.g-listo__chat');
    var datos = cuadro.querySelectorAll('.g-cita__datos');
    var listo = cuadro.querySelectorAll('.g-cita__listo');
    var asesoria = '';

    // los números de WhatsApp de GrafiCad: los mismos de la ventana de pedido
    var destino = document.querySelector('#g-cuadro-pedido .g-destino');
    if (destino) cuadro.querySelector('.g-cita__destino').replaceWith(destino.cloneNode(true));

    function aTexto(fecha) {   // como lo usa la casilla de fecha: 2026-12-17
      return fecha.getFullYear() + '-' + String(fecha.getMonth() + 1).padStart(2, '0') + '-' + String(fecha.getDate()).padStart(2, '0');
    }
    function diaElegido() {
      var partes = campos.dia.value.split('-');
      return partes.length === 3 ? new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2])) : null;
    }
    function revisarHora() {
      var dia = diaElegido();
      var ahora = new Date();
      var paso = dia && campos.hora.value && aTexto(dia) === aTexto(ahora) && Number(campos.hora.value) <= ahora.getHours();
      campos.hora.setCustomValidity(paso ? 'Esa hora ya pasó: elija una hora más tarde u otro día.' : '');
    }
    function revisarDia() {
      var dia = diaElegido();
      campos.dia.setCustomValidity(dia && dia.getDay() === 0 ? 'Los domingos no hay atención: elija otro día.' : '');
      revisarHora();
    }
    campos.dia.addEventListener('input', revisarDia);
    campos.dia.addEventListener('change', revisarDia);
    campos.hora.addEventListener('change', revisarHora);
    campos.telefono.addEventListener('input', function () { revisarNumero(campos.telefono); });

    function mostrar(enviada) {
      datos.forEach(function (el) { el.hidden = enviada; });
      listo.forEach(function (el) { el.hidden = !enviada; });
    }
    function yaEnviada() { return !listo[0].hidden; }
    // después de enviar se borran el día, la hora y el tema; el nombre, el teléfono y el correo quedan
    function limpiar() {
      campos.dia.value = '';
      campos.hora.value = '';
      campos.tema.value = '';
      mostrar(false);
    }

    cuadro.addEventListener('abrir', function (e) {
      asesoria = e.detail.dataset.asesoria || e.detail.textContent.trim();
      if (yaEnviada()) limpiar();
      cuadro.querySelectorAll('.g-cita__asesoria').forEach(function (el) { el.textContent = asesoria; });
      var hoy = new Date();
      campos.dia.min = aTexto(hoy);
      campos.dia.max = aTexto(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 90));
      revisarNumero(campos.telefono);
      revisarDia();
      cuadro.showModal();
    });
    cuadro.addEventListener('close', function () { if (yaEnviada()) limpiar(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();   // ENVIAR no cierra la ventana: abre WhatsApp
      var dia = diaElegido().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      var hora = campos.hora.options[campos.hora.selectedIndex].text;
      var numeroVisto = form.querySelector('input[name="destino"]:checked').parentNode.textContent.trim();
      var lineas = ['*Solicitud de cita · GrafiCad*', '*Asesoría:* ' + asesoria, '*Día:* ' + dia, '*Hora:* ' + hora,
                    '*Nombre:* ' + campos.nombre.value.trim(), '*Mi WhatsApp:* ' + campos.telefono.value.trim()];
      if (campos.correo.value.trim()) lineas.push('*Correo:* ' + campos.correo.value.trim());
      if (campos.tema.value.trim()) lineas.push('*Tema:* ' + campos.tema.value.trim());
      lineas.push('', '¿Me confirman la cita, por favor?');
      var url = 'https://wa.me/' + campos.destino.value + '?text=' + encodeURIComponent(lineas.join('\n'));
      chat.href = url;
      var abierto = abrirChat(url);
      cuadro.querySelector('.g-cita__resumen').textContent =
        (abierto ? 'Se abrió el chat de WhatsApp de GrafiCad (' + numeroVisto + ') con su solicitud de cita'
                 : 'Toque Abrir WhatsApp: se abre el chat de GrafiCad (' + numeroVisto + ') con su solicitud de cita') +
        ' (' + asesoria + ', ' + dia + ', ' + hora + '). Envíela desde su WhatsApp; GrafiCad le confirma la cita por ese chat.';
      mostrar(true);
      cuadro.querySelector('.g-cita__listo [data-cerrar]').focus();
    });
  }

  function ventanaDePedido(cuadro) {
    var form = cuadro.querySelector('form');
    var campos = form.elements;
    var pago = cuadro.querySelector('.g-pago');
    var aviso = cuadro.querySelector('.g-pedido__aviso');
    var enviarBoton = cuadro.querySelector('.g-enviar');
    var chat = cuadro.querySelector('.g-listo__chat');
    var actual = {};           // el servicio de la ventana abierta

    function todos(selector, hacer) { cuadro.querySelectorAll(selector).forEach(hacer); }

    function tamano(bytes) {
      return bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1048576).toFixed(1).replace('.', ',') + ' MB';
    }
    function esImagen(archivo) { return !!archivo && /^image\/(jpeg|png|gif|webp|bmp|avif)$/.test(archivo.type); }

    // adjuntar: el botón abre el selector de archivos escondido; se ve el nombre, el tamaño y, si es imagen, una muestra
    todos('input[type="file"]', function (entrada) {
      var campo = entrada.closest('.g-campo');
      var nombre = campo.querySelector('.g-adjunto__nombre');
      var vista = campo.querySelector('.g-adjunto__vista');
      campo.querySelector('.g-adjunto button').addEventListener('click', function () { entrada.click(); });
      entrada.addEventListener('change', function () {
        var archivo = entrada.files[0];
        nombre.textContent = archivo ? archivo.name + ' (' + tamano(archivo.size) + ')' : 'Ningún archivo seleccionado';
        if (vista.src) URL.revokeObjectURL(vista.src);
        vista.removeAttribute('src');
        vista.hidden = !esImagen(archivo);
        if (!vista.hidden) vista.src = URL.createObjectURL(archivo);
        if (archivo) aviso.textContent = '';
        actualizarPago();
      });
    });

    // pago por Nequi: solo en IMPRIMIR y después de adjuntar el archivo
    function actualizarPago() {
      var ver = actual.nequi && campos.archivo.files.length > 0;
      pago.hidden = pago.disabled = !ver;
      var eleccion = campos.pago.value;
      cuadro.querySelector('.g-pago__comprobante').hidden = eleccion !== 'pagado';
      pago.querySelector('.g-pago__recordatorio').hidden = eleccion !== 'pendiente';
    }
    form.addEventListener('change', function (e) { if (e.target.name === 'pago') actualizarPago(); });

    function revisarTelefono() { revisarNumero(campos.telefono); }
    campos.telefono.addEventListener('input', revisarTelefono);

    function paso(listo) {
      todos('.g-pedido__datos', function (el) { el.hidden = listo; });
      todos('.g-pedido__listo', function (el) { el.hidden = !listo; });
      enviarBoton.disabled = false;
      enviarBoton.textContent = 'ENVIAR';
    }

    // al cambiar de servicio o después de enviar: se borra el pedido; el teléfono, el correo y el número de GrafiCad quedan
    function limpiar() {
      campos.descripcion.value = '';
      todos('input[type="file"]', function (entrada) { entrada.value = ''; entrada.dispatchEvent(new Event('change')); });
      todos('input[name="pago"]', function (radio) { radio.checked = false; });
      aviso.textContent = '';
      actualizarPago();
    }

    function yaEnviado() { return !cuadro.querySelector('.g-pedido__listo').hidden; }

    cuadro.addEventListener('abrir', function (e) {
      var boton = e.detail;
      var servicio = boton.dataset.servicio || boton.textContent.trim();
      if (servicio !== actual.servicio || yaEnviado()) limpiar();
      actual = { servicio: servicio, valor: boton.dataset.valor || '', nequi: boton.hasAttribute('data-nequi') };
      todos('.g-pedido__servicio', function (el) { el.textContent = servicio; });
      cuadro.querySelector('.g-pedido__valor').textContent = actual.valor ? 'Valor: ' + actual.valor : '';
      todos('.g-pedido__monto', function (el) { el.textContent = actual.valor ? ' ' + actual.valor : ''; });
      paso(false);
      actualizarPago();
      revisarTelefono();
      cuadro.showModal();
    });

    cuadro.addEventListener('close', function () {
      if (yaEnviado()) {
        limpiar();
        paso(false);
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();   // ENVIAR no cierra la ventana: abre WhatsApp con el pedido
      var archivo = campos.archivo.files[0];
      var pagado = !pago.disabled && campos.pago.value === 'pagado';
      if (!archivo) return avisar('Adjunte la imagen o el documento.', campos.archivo);
      if (pagado && !campos.comprobante.files[0]) return avisar('Adjunte el comprobante de pago Nequi.', campos.comprobante);
      enviar({
        servicio: actual.servicio,
        valor: actual.valor,
        telefono: campos.telefono.value.trim(),
        correo: campos.correo.value.trim(),
        descripcion: campos.descripcion.value.trim(),
        archivo: archivo,
        pago: pago.disabled ? '' : campos.pago.value,
        comprobante: pagado ? campos.comprobante.files[0] : null,
        numero: campos.destino.value,
        numeroVisto: form.querySelector('input[name="destino"]:checked').parentNode.textContent.trim()
      });
    });

    function avisar(texto, entrada) {
      aviso.textContent = texto;
      entrada.closest('.g-campo').querySelector('.g-adjunto button').focus();
    }

    // el pedido completo en un solo mensaje de texto
    function mensaje(d) {
      var lineas = ['*Pedido GrafiCad*', '*Servicio:* ' + d.servicio];
      if (d.valor) lineas.push('*Valor:* ' + d.valor);
      lineas.push('*Descripción:* ' + d.descripcion);
      lineas.push('*Archivo adjunto:* ' + d.archivo.name + ' (' + tamano(d.archivo.size) + ')');
      if (d.pago === 'pagado') lineas.push('*Pago Nequi:* ya pagué (comprobante: ' + d.comprobante.name + ')');
      if (d.pago === 'pendiente') lineas.push('*Pago Nequi:* pendiente, pagaré después');
      lineas.push('*Mi WhatsApp:* ' + d.telefono);
      if (d.correo) lineas.push('*Correo:* ' + d.correo);
      lineas.push('', d.comprobante ? 'En este chat le envío el archivo y el comprobante.' : 'En este chat le envío el archivo.');
      return lineas.join('\n');
    }

    function enviar(d) {
      var url = 'https://wa.me/' + d.numero + '?text=' + encodeURIComponent(mensaje(d));
      chat.href = url;
      var abierto = abrirChat(url);   // en el mismo toque de ENVIAR, para que el navegador no lo bloquee
      var adjuntar = d.comprobante ? 'su archivo (' + d.archivo.name + ') y el comprobante (' + d.comprobante.name + ')'
                                   : 'su archivo (' + d.archivo.name + ')';
      cuadro.querySelector('.g-listo__texto').textContent =
        (abierto ? 'Se abrió el chat de WhatsApp de GrafiCad (' + d.numeroVisto + ') con todo su pedido en un solo mensaje: tóquelo para enviarlo.'
                 : 'Toque Abrir WhatsApp: se abre el chat de GrafiCad (' + d.numeroVisto + ') con todo su pedido en un solo mensaje.') +
        ' Un enlace de WhatsApp solo lleva texto: en ese chat adjunte ' + adjuntar + '.';
      cuadro.querySelector('.g-pedido__listo .g-pago__recordatorio').hidden = d.pago !== 'pendiente';
      paso(true);
      cuadro.querySelector('.g-pedido__listo [data-cerrar]').focus();
    }
  }
})();

// 8. VIDEOS: carrusel de videos de YouTube que se reproducen solos
(function () {
  var carrusel = document.querySelector('.g-carrusel');
  if (!carrusel) return;
  var pista = carrusel.querySelector('.g-carrusel__pista');
  var MS = 6000;
  var reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
  var encima = false, enVideo = false, conTeclado = false;

  function idDeYoutube(url) {
    var m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url || '');
    return m ? m[1] : '';
  }

  [].forEach.call(pista.querySelectorAll('.g-video'), function (a) {
    var li = a.parentNode;
    var url = a.getAttribute('href') || '';
    var id = idDeYoutube(url);
    var titulo = a.querySelector('.g-video__titulo');
    var marco = document.createElement('div');
    marco.className = 'g-video__marco';
    li.insertBefore(marco, a);
    if (!id) {
      li.classList.add('g-video--pronto');
      a.removeAttribute('href');
      marco.textContent = 'Video próximamente';
      if (!titulo.textContent.trim()) titulo.textContent = 'Próximamente';
      return;
    }
    if (/\/shorts\//.test(url) || a.hasAttribute('data-vertical')) li.classList.add('g-video--vertical');
    var nombre = titulo.textContent.trim() || 'Video de GrafiCad';
    var video = document.createElement('iframe');
    video.src = 'https://www.youtube-nocookie.com/embed/' + id + '?' + [
      'autoplay=' + (reducir.matches ? 0 : 1), 'mute=1', 'loop=1', 'playlist=' + id, 'playsinline=1', 'rel=0'
    ].join('&');
    video.title = nombre;
    video.loading = 'lazy';
    video.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    video.allowFullscreen = true;
    video.referrerPolicy = 'strict-origin-when-cross-origin';
    marco.appendChild(video);
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', nombre + ': ver en YouTube (se abre en otra pestaña)');
  });

  // Los videos miden distinto (verticales y horizontales): se avanza hasta el comienzo del siguiente
  function posiciones() {
    var base = pista.firstElementChild ? pista.firstElementChild.offsetLeft : 0;
    return [].map.call(pista.children, function (li) { return li.offsetLeft - base; });
  }
  function mover(dir) {
    var max = pista.scrollWidth - pista.clientWidth;
    if (max <= 1) return;
    var x = pista.scrollLeft, pos = posiciones(), destino;
    if (dir > 0) {
      var sig = pos.filter(function (p) { return p > x + 2; })[0];
      destino = x >= max - 2 ? 0 : Math.min(max, sig === undefined ? max : sig);
    } else {
      var antes = pos.filter(function (p) { return p < x - 2; });
      destino = x <= 2 ? max : antes[antes.length - 1];
    }
    pista.scrollTo({ left: destino, behavior: reducir.matches ? 'auto' : 'smooth' });
  }
  function revisar() {
    carrusel.classList.toggle('g-carrusel--quieto', pista.scrollWidth - pista.clientWidth <= 1);
  }

  // Encima: el mouse sobre el carrusel. Sobre un video, la página deja de recibir el mouse (el reproductor es otra
  // página), así que vale la última posición conocida, que quedó dentro del carrusel.
  document.addEventListener('pointermove', function (e) {
    var r = carrusel.getBoundingClientRect();
    encima = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  });
  // Al tocar un video, el foco pasa a su reproductor y la ventana lo pierde
  window.addEventListener('blur', function () {
    setTimeout(function () { enVideo = carrusel.contains(document.activeElement); }, 0);
  });
  window.addEventListener('focus', function () { enVideo = false; });
  carrusel.addEventListener('focusin', function (e) { conTeclado = e.target.matches(':focus-visible'); });
  carrusel.addEventListener('focusout', function () { conTeclado = false; });

  var reloj;
  function arrancar() {
    clearInterval(reloj);
    reloj = setInterval(function () {
      if (!encima && !enVideo && !conTeclado && !document.hidden && !reducir.matches) mover(1);
    }, MS);
  }
  carrusel.querySelector('.g-carrusel__flecha--ant').addEventListener('click', function () { mover(-1); arrancar(); });
  carrusel.querySelector('.g-carrusel__flecha--sig').addEventListener('click', function () { mover(1); arrancar(); });
  pista.addEventListener('touchstart', function () { arrancar(); }, { passive: true });
  window.addEventListener('resize', revisar);
  revisar();
  arrancar();
})();

// 9. PLANOS DE VIVIENDA: galería y visor de alta resolución
(function () {
  var galeria = document.querySelector('.g-galeria');
  var visor = document.getElementById('g-visor');
  if (!galeria || !visor) return;
  var seccion = galeria.closest('section') || galeria;
  var pista = galeria.querySelector('.g-galeria__pista');
  var hojas = [].slice.call(pista.children);
  var minis = document.querySelector('.g-galeria__minis');
  var reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
  var MS = 6000, actual = 0, encima = false, conTeclado = false;
  if (!hojas.length) return;

  function datos(i) {
    var li = hojas[i], a = li.querySelector('.g-plano-abrir'), img = a.querySelector('img');
    var cap = li.querySelector('figcaption'), cod = cap.querySelector('b');
    return {
      alta: a.getAttribute('href'), vista: img.currentSrc || img.src, mini: a.getAttribute('data-mini') || img.src,
      codigo: cod ? cod.textContent.trim() : '', nombre: cap.textContent.replace(cod ? cod.textContent : '', '').trim(),
      proporcion: (Number(img.getAttribute('height')) || 1) / (Number(img.getAttribute('width')) || 1)
    };
  }

  // ---- Galería ----
  var botones = hojas.map(function (li, i) {
    var d = datos(i);
    var item = document.createElement('li');
    var b = document.createElement('button');
    var img = document.createElement('img');
    var cod = document.createElement('span');
    b.type = 'button';
    b.setAttribute('aria-label', 'Plano ' + d.codigo + ': ' + d.nombre);
    img.alt = '';
    img.loading = 'lazy';
    img.src = d.mini;
    cod.textContent = d.codigo;
    b.appendChild(img);
    b.appendChild(cod);
    b.addEventListener('click', function () { ir(i); arrancar(); });
    item.appendChild(b);
    minis.appendChild(item);
    return b;
  });

  function marcar(i) {
    actual = i;
    botones.forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    var item = botones[i].parentNode, base = minis.firstElementChild.offsetLeft;
    minis.scrollTo({ left: item.offsetLeft - base - (minis.clientWidth - item.offsetWidth) / 2,
                     behavior: reducir.matches ? 'auto' : 'smooth' });
  }
  function ir(i) {
    i = (i + hojas.length) % hojas.length;
    pista.scrollTo({ left: hojas[i].offsetLeft - hojas[0].offsetLeft, behavior: reducir.matches ? 'auto' : 'smooth' });
    marcar(i);
  }
  var tPaso;
  pista.addEventListener('scroll', function () {   // al deslizar con el dedo
    clearTimeout(tPaso);
    tPaso = setTimeout(function () {
      var i = Math.max(0, Math.min(hojas.length - 1, Math.round(pista.scrollLeft / pista.clientWidth)));
      if (i !== actual) marcar(i);
    }, 140);
  });
  galeria.querySelector('.g-carrusel__flecha--ant').addEventListener('click', function () { ir(actual - 1); arrancar(); });
  galeria.querySelector('.g-carrusel__flecha--sig').addEventListener('click', function () { ir(actual + 1); arrancar(); });
  seccion.addEventListener('mouseenter', function () { encima = true; });
  seccion.addEventListener('mouseleave', function () { encima = false; });
  seccion.addEventListener('focusin', function (e) { conTeclado = e.target.matches(':focus-visible'); });
  seccion.addEventListener('focusout', function () { conTeclado = false; });
  var reloj;
  function arrancar() {
    clearInterval(reloj);
    reloj = setInterval(function () {
      if (!encima && !conTeclado && !visor.open && !document.hidden && !reducir.matches) ir(actual + 1);
    }, MS);
  }
  window.addEventListener('resize', function () {
    pista.scrollTo({ left: hojas[actual].offsetLeft - hojas[0].offsetLeft, behavior: 'auto' });
  });
  marcar(0);
  arrancar();

  // ---- Visor de alta resolución ----
  var lienzo = visor.querySelector('.g-visor__lienzo');
  var vImg = visor.querySelector('.g-visor__img');
  var vTitulo = visor.querySelector('.g-visor__titulo');
  var vZoom = visor.querySelector('.g-visor__zoom');
  var vAbrir = visor.querySelector('.g-visor__abrir');
  var vCargando = visor.querySelector('.g-visor__cargando');
  var ANCHO_REAL = 6000;   // ancho de las imágenes de img/planos/alta/
  var escala = 1, enVisor = 0, proporcion = 1;

  function anchoAjustado() {
    var w = lienzo.clientWidth - 24, h = lienzo.clientHeight - 24;
    return Math.max(60, Math.min(w, h / proporcion));
  }
  // cx, cy: el punto del lienzo que queda quieto al acercar o alejar (si no se da, el centro)
  function aplicar(nueva, cx, cy) {
    var base = anchoAjustado();
    nueva = Math.max(1, Math.min(Math.max(1, ANCHO_REAL / base), nueva));
    if (cx === undefined) { cx = lienzo.clientWidth / 2; cy = lienzo.clientHeight / 2; }
    var antes = vImg.offsetWidth || base;
    var px = (lienzo.scrollLeft + cx - vImg.offsetLeft) / antes;
    var py = (lienzo.scrollTop + cy - vImg.offsetTop) / (antes * proporcion);
    escala = nueva;
    var w = base * escala;
    vImg.style.width = w + 'px';
    vImg.style.height = w * proporcion + 'px';
    lienzo.scrollLeft = px * w + vImg.offsetLeft - cx;
    lienzo.scrollTop = py * w * proporcion + vImg.offsetTop - cy;
    vZoom.textContent = Math.round(w / ANCHO_REAL * 100) + ' %';
  }

  function abrirVisor(i) {
    i = (i + hojas.length) % hojas.length;
    enVisor = i;
    var d = datos(i);
    proporcion = d.proporcion;
    vTitulo.textContent = '';
    var cod = document.createElement('b');
    cod.textContent = d.codigo;
    vTitulo.appendChild(cod);
    vTitulo.appendChild(document.createTextNode(d.nombre));
    vImg.alt = 'Plano ' + d.codigo + ': ' + d.nombre;
    vImg.src = d.vista;
    vAbrir.href = d.alta;
    vCargando.hidden = false;
    var grande = new Image();
    grande.onload = function () { if (enVisor === i) { vImg.src = d.alta; vCargando.hidden = true; } };
    grande.onerror = function () { if (enVisor === i) vCargando.hidden = true; };
    grande.src = d.alta;
    if (!visor.open) visor.showModal();
    lienzo.scrollLeft = lienzo.scrollTop = 0;
    escala = 1;
    vImg.style.width = '';
    requestAnimationFrame(function () { aplicar(1); });
  }

  hojas.forEach(function (li, i) {
    li.querySelector('.g-plano-abrir').addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;   // abrir en otra pestaña: normal
      e.preventDefault();
      abrirVisor(i);
    });
  });

  visor.addEventListener('click', function (e) {
    var b = e.target.closest('[data-visor]');
    if (!b) return;
    var accion = b.getAttribute('data-visor');
    if (accion === 'cerrar') visor.close();
    else if (accion === 'ant' || accion === 'sig') { var n = enVisor + (accion === 'sig' ? 1 : -1); abrirVisor(n); ir(n); }
    else if (accion === 'mas') aplicar(escala * 1.6);
    else if (accion === 'menos') aplicar(escala / 1.6);
    else if (accion === 'ajustar') aplicar(1);
  });
  visor.addEventListener('keydown', function (e) {
    if (e.key === '+' || e.key === '=') { aplicar(escala * 1.6); e.preventDefault(); }
    else if (e.key === '-') { aplicar(escala / 1.6); e.preventDefault(); }
    else if (e.key === '0') { aplicar(1); e.preventDefault(); }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && escala <= 1.01) {
      var n = enVisor + (e.key === 'ArrowRight' ? 1 : -1);
      abrirVisor(n); ir(n); e.preventDefault();
    }
  });
  lienzo.addEventListener('wheel', function (e) {
    e.preventDefault();
    var r = lienzo.getBoundingClientRect();
    aplicar(escala * Math.exp(-Math.max(-300, Math.min(300, e.deltaY)) * 0.0022), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  lienzo.addEventListener('dblclick', function (e) {
    var r = lienzo.getBoundingClientRect();
    aplicar(escala > 1.01 ? 1 : ANCHO_REAL / anchoAjustado(), e.clientX - r.left, e.clientY - r.top);
  });
  // arrastrar con el mouse para moverse por el plano (con el dedo lo hace el navegador)
  var arrastre = null;
  lienzo.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    arrastre = { x: e.clientX, y: e.clientY, l: lienzo.scrollLeft, t: lienzo.scrollTop };
    lienzo.setPointerCapture(e.pointerId);
    lienzo.classList.add('arrastrando');
    e.preventDefault();
  });
  lienzo.addEventListener('pointermove', function (e) {
    if (!arrastre) return;
    lienzo.scrollLeft = arrastre.l - (e.clientX - arrastre.x);
    lienzo.scrollTop = arrastre.t - (e.clientY - arrastre.y);
  });
  function soltar() { arrastre = null; lienzo.classList.remove('arrastrando'); }
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);
  window.addEventListener('resize', function () { if (visor.open) aplicar(escala); });
})();
