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
// 6. ENVIAR: revisa los datos, arma una imagen compacta del pedido (JPEG de 720 px de ancho con el servicio, la imagen
//    adjunta, la descripción, el comprobante y los datos del cliente) y abre el chat de WhatsApp del número elegido con
//    todo el pedido escrito en un solo mensaje. Un enlace de WhatsApp solo lleva texto: en computador la imagen queda
//    copiada para pegarla en el chat (Ctrl+V); en celular, "Compartir imagen" la manda a WhatsApp. También se puede
//    descargar.
// 7. ARQUITECTO, INGENIERO CIVIL y MERCADEO (en ASESORÍA) abren la ventana de cita. ENVIAR abre el chat de WhatsApp
//    del número elegido con la solicitud de cita (asesoría, día, hora y datos del cliente) en un solo mensaje. No se
//    dejan elegir domingos ni horas que ya pasaron; GrafiCad confirma la cita por el chat.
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
    var compartir = cuadro.querySelector('.g-listo__compartir');
    var descargar = cuadro.querySelector('.g-listo__descargar');
    var vistaListo = cuadro.querySelector('.g-listo__vista');
    var actual = {};           // el servicio de la ventana abierta
    var imagenUrl = null;      // la imagen del pedido, para verla y descargarla
    var archivosCompartir = null;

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
      e.preventDefault();   // ENVIAR no cierra la ventana: arma el pedido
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
        numeroVisto: form.querySelector('input[name="destino"]:checked').parentNode.textContent.trim(),
        fecha: new Date()
      });
    });

    function avisar(texto, entrada) {
      aviso.textContent = texto;
      entrada.closest('.g-campo').querySelector('.g-adjunto button').focus();
    }

    function mensaje(d) {
      var lineas = ['*Pedido GrafiCad*', '*Servicio:* ' + d.servicio];
      if (d.valor) lineas.push('*Valor:* ' + d.valor);
      lineas.push('*Descripción:* ' + d.descripcion);
      lineas.push('*Mi WhatsApp:* ' + d.telefono);
      if (d.correo) lineas.push('*Correo:* ' + d.correo);
      lineas.push('*Archivo:* ' + d.archivo.name + ' (' + tamano(d.archivo.size) + ')');
      if (d.pago === 'pagado') lineas.push('*Pago Nequi:* ya pagué (el comprobante va en la imagen del pedido)');
      if (d.pago === 'pendiente') lineas.push('*Pago Nequi:* pendiente, pagaré después');
      lineas.push('', esImagen(d.archivo) ? 'Le envío la imagen del pedido.' : 'Le envío la imagen del pedido y el documento.');
      return lineas.join('\n');
    }

    function enviar(d) {
      var url = 'https://wa.me/' + d.numero + '?text=' + encodeURIComponent(mensaje(d));
      var tactil = window.matchMedia('(pointer: coarse)').matches;
      var abierto = null;
      chat.href = url;
      enviarBoton.disabled = true;
      enviarBoton.textContent = 'Preparando…';
      if (tactil) abierto = abrirChat(url);   // en celular, el chat se abre al instante
      crearImagen(d).then(function (lienzo) {
        return aBlob(lienzo, 'image/jpeg', 0.82).then(function (jpg) {
          if (tactil) return { lienzo: lienzo, jpg: jpg, copiada: false };
          return copiar(lienzo).then(function (copiada) { return { lienzo: lienzo, jpg: jpg, copiada: copiada }; });
        });
      }).then(function (r) {
        if (!tactil) abierto = abrirChat(url);   // en computador, después de copiar la imagen (el chat se abre en otra pestaña)
        listo(d, r, tactil, abierto);
      }).catch(function () {
        if (!tactil) abierto = abrirChat(url);
        listo(d, null, tactil, abierto);
      });
    }

    function listo(d, r, tactil, abierto) {
      if (imagenUrl) URL.revokeObjectURL(imagenUrl);
      imagenUrl = r && r.jpg ? URL.createObjectURL(r.jpg) : null;
      vistaListo.hidden = descargar.hidden = !imagenUrl;
      if (imagenUrl) { vistaListo.src = imagenUrl; descargar.href = imagenUrl; }
      archivosCompartir = null;
      if (r && r.jpg && navigator.canShare) {
        var foto = new File([r.jpg], 'pedido-graficad.jpg', { type: 'image/jpeg' });
        var conDocumento = esImagen(d.archivo) ? [foto] : [foto, d.archivo];
        if (navigator.canShare({ files: conDocumento })) archivosCompartir = conDocumento;
        else if (navigator.canShare({ files: [foto] })) archivosCompartir = [foto];
      }
      compartir.hidden = !(tactil && archivosCompartir);

      cuadro.querySelector('.g-listo__texto').textContent = abierto ?
        'Se abrió el chat de WhatsApp de GrafiCad (' + d.numeroVisto + ') con su pedido escrito: tóquelo para enviarlo.' :
        'Toque Abrir WhatsApp: se abre el chat de GrafiCad (' + d.numeroVisto + ') con su pedido escrito para enviarlo.';
      var como;
      if (!imagenUrl) como = 'No se pudo armar la imagen del pedido: adjunte su archivo en el chat.';
      else if (r.copiada) como = 'La imagen del pedido quedó copiada: en el chat péguela con Ctrl+V y envíela.';
      else if (!compartir.hidden) como = 'Después, vuelva aquí y toque Compartir imagen: elija WhatsApp y el chat de GrafiCad.';
      else como = 'Descargue la imagen del pedido y adjúntela en el chat.';
      if (imagenUrl && !esImagen(d.archivo) && !(!compartir.hidden && archivosCompartir.length > 1)) {
        como += ' Adjunte también su documento (' + d.archivo.name + ').';
      }
      cuadro.querySelector('.g-listo__como').textContent = como;
      cuadro.querySelector('.g-pedido__listo .g-pago__recordatorio').hidden = d.pago !== 'pendiente';
      paso(true);
      cuadro.querySelector('.g-pedido__listo [data-cerrar]').focus();
    }

    compartir.addEventListener('click', function () {
      navigator.share({ files: archivosCompartir, title: 'Pedido GrafiCad' }).catch(function () {});
    });

    function copiar(lienzo) {
      if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) return Promise.resolve(false);
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': aBlob(lienzo, 'image/png') })])
        .then(function () { return true; }, function () { return false; });
    }
  }

  function aBlob(lienzo, tipo, calidad) {
    return new Promise(function (listo, error) {
      lienzo.toBlob(function (blob) { if (blob) listo(blob); else error(new Error('sin imagen')); }, tipo, calidad);
    });
  }

  function cargarImagen(archivo) {
    if (!archivo || !/^image\//.test(archivo.type)) return Promise.resolve(null);
    return new Promise(function (listo) {
      var img = new Image();
      var url = URL.createObjectURL(archivo);
      img.onload = function () { listo(img); URL.revokeObjectURL(url); };
      img.onerror = function () { listo(null); URL.revokeObjectURL(url); };
      img.src = url;
    });
  }

  // IMAGEN DEL PEDIDO: 720 px de ancho; arriba la franja verde de GrafiCad, luego el servicio, la imagen adjunta (o el
  // nombre del documento), la descripción, el pago y los datos del cliente
  function crearImagen(d) {
    return Promise.all([cargarImagen(d.archivo), cargarImagen(d.comprobante)]).then(function (fotos) {
      var ANCHO = 720, M = 32, UTIL = ANCHO - 2 * M, ARRIBA = 76, ABAJO = 44;
      var VERDE = '#0c8e62', OSCURO = '#026043';
      var letra = '"Segoe UI", Roboto, Arial, sans-serif';
      var lienzo = document.createElement('canvas');
      var c = lienzo.getContext('2d');
      var bloques = [];

      function partir(texto, fuente, max) {
        c.font = fuente;
        var lineas = [];
        texto.split(/\r?\n/).forEach(function (parrafo) {
          var linea = '';
          parrafo.split(/\s+/).forEach(function (palabra) {
            while (c.measureText(palabra).width > UTIL) {   // palabra más larga que el ancho: se corta
              var n = palabra.length - 1;
              while (n > 1 && c.measureText(palabra.slice(0, n)).width > UTIL) n--;
              if (linea) { lineas.push(linea); linea = ''; }
              lineas.push(palabra.slice(0, n));
              palabra = palabra.slice(n);
            }
            var prueba = linea ? linea + ' ' + palabra : palabra;
            if (c.measureText(prueba).width > UTIL && linea) { lineas.push(linea); linea = palabra; } else linea = prueba;
          });
          lineas.push(linea);
        });
        if (lineas.length > max) { lineas = lineas.slice(0, max); lineas[max - 1] += ' …'; }
        return lineas;
      }
      function texto(t, tam, peso, color, max) {
        var fuente = peso + ' ' + tam + 'px ' + letra;
        var lineas = partir(t, fuente, max || 4);
        var alto = Math.round(tam * 1.35);
        bloques.push({ alto: lineas.length * alto, dibujar: function (y) {
          c.font = fuente; c.fillStyle = color; c.textBaseline = 'top';
          lineas.forEach(function (l, i) { c.fillText(l, M, y + i * alto + 1); });
        } });
      }
      function espacio(n) { bloques.push({ alto: n, dibujar: function () {} }); }
      function foto(img, maxAlto) {
        var e = Math.min(UTIL / img.naturalWidth, maxAlto / img.naturalHeight, 2);
        var w = Math.round(img.naturalWidth * e), h = Math.round(img.naturalHeight * e), x = M + Math.round((UTIL - w) / 2);
        bloques.push({ alto: h + 2, dibujar: function (y) {
          c.fillStyle = '#cfd4d2'; c.fillRect(x - 1, y, w + 2, h + 2);
          c.drawImage(img, x, y + 1, w, h);
        } });
      }
      function caja(t) {
        var fuente = '600 19px ' + letra;
        var lineas = partir(t, fuente, 3);
        bloques.push({ alto: lineas.length * 26 + 28, dibujar: function (y) {
          c.fillStyle = '#eef6f2'; c.fillRect(M, y, UTIL, lineas.length * 26 + 28);
          c.fillStyle = VERDE; c.fillRect(M, y, 5, lineas.length * 26 + 28);
          c.font = fuente; c.fillStyle = OSCURO; c.textBaseline = 'top';
          lineas.forEach(function (l, i) { c.fillText(l, M + 18, y + 14 + i * 26); });
        } });
      }
      function raya() {
        bloques.push({ alto: 1, dibujar: function (y) { c.fillStyle = '#dfe5e2'; c.fillRect(M, y, UTIL, 1); } });
      }

      texto(d.servicio, 30, 700, OSCURO, 3);
      if (d.valor) { espacio(4); texto('Valor: ' + d.valor, 22, 600, VERDE, 1); }
      espacio(18);
      if (fotos[0]) foto(fotos[0], 560);
      else caja('Documento: ' + d.archivo.name);
      espacio(22);
      texto('DESCRIPCIÓN', 15, 700, VERDE, 1);
      espacio(6);
      texto(d.descripcion, 21, 400, '#1e1e1e', 16);
      if (d.pago) {
        espacio(20);
        texto('PAGO POR NEQUI', 15, 700, VERDE, 1);
        espacio(6);
        texto(d.pago === 'pagado' ? 'Ya pagó: comprobante ' + (fotos[1] ? 'abajo' : d.comprobante.name)
                                  : 'Pendiente: pagará por Nequi', 21, 600, '#1e1e1e', 2);
        if (fotos[1]) { espacio(10); foto(fotos[1], 380); }
      }
      espacio(22);
      raya();
      espacio(14);
      texto('WhatsApp: ' + d.telefono, 21, 600, '#1e1e1e', 1);
      if (d.correo) { espacio(4); texto('Correo: ' + d.correo, 21, 400, '#1e1e1e', 2); }

      var alto = ARRIBA + 26 + bloques.reduce(function (s, b) { return s + b.alto; }, 0) + 26 + ABAJO;
      lienzo.width = ANCHO;
      lienzo.height = alto;
      c.fillStyle = '#fff'; c.fillRect(0, 0, ANCHO, alto);
      c.fillStyle = VERDE; c.fillRect(0, 0, ANCHO, ARRIBA);
      c.fillStyle = OSCURO; c.fillRect(0, ARRIBA - 5, ANCHO, 5);
      c.textBaseline = 'middle'; c.fillStyle = '#fff';
      c.font = '700 30px ' + letra; c.fillText('GrafiCad', M, ARRIBA / 2 - 2);
      var ancho = c.measureText('GrafiCad').width;
      c.font = '400 19px ' + letra; c.fillText('· Centro de Impresión', M + ancho + 10, ARRIBA / 2);
      c.textAlign = 'right'; c.font = '600 16px ' + letra;
      c.fillText('PEDIDO', ANCHO - M, ARRIBA / 2 - 11);
      c.font = '400 15px ' + letra;
      c.fillText(d.fecha.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }), ANCHO - M, ARRIBA / 2 + 11);
      c.textAlign = 'left';
      var y = ARRIBA + 26;
      bloques.forEach(function (b) { b.dibujar(y); y += b.alto; });
      c.fillStyle = '#f0f0f0'; c.fillRect(0, alto - ABAJO, ANCHO, ABAJO);
      c.fillStyle = '#5c6b65'; c.font = '400 15px ' + letra; c.textBaseline = 'middle';
      c.fillText('Pedido para GrafiCad por WhatsApp · ' + d.numeroVisto, M, alto - ABAJO / 2);
      return lienzo;
    });
  }
})();
