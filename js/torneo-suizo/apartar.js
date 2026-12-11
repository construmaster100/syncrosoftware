/*
 * APARTAR CONSOLA (portada Mundo Gamer, cinta CONSOLAS DISPONIBLES).
 *   <button class="tarjeta consola" data-consola="PlayStation 5" data-estado="disponible" data-valor-hora="4000">
 * - Arriba de la portada de cada consola pone su valor por hora: 4000 → "$4k/h".
 * - Al pulsar una consola abre la ventana #apartar: foto, nombre, estado (Disponible / No disponible) y valor por
 *   hora. Si está disponible, "Apartar consola" muestra el formulario (nombre, celular, fecha, hora y tiempo, con el
 *   total); al enviarlo, arma el mensaje y lo abre en el WhatsApp de DM SUMINISTROS (data-whatsapp de la ventana).
 * Las copias de las tarjetas que hace cinta.js también responden: el clic se atiende en el documento.
 */
(function () {
  'use strict';
  const ventana = document.getElementById('apartar');
  if (!ventana) return;
  const $ = s => ventana.querySelector(s);
  const form = $('#apartar-form');
  const abrir = $('#apartar-abrir');
  const aviso = $('.apartar-aviso');
  const sonar = nombre => { if (window.Sonidos) window.Sonidos[nombre](); };
  const miles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const pesos = n => '$' + miles(n);
  const disponible = t => t.dataset.estado !== 'no-disponible';
  let actual = null;

  // Valor por hora arriba de cada consola y, al pasar el mouse, lo que pasa al pulsarla
  document.querySelectorAll('.tarjeta.consola').forEach(t => {
    const valor = Number(t.dataset.valorHora) || 0;
    const caja = t.querySelector('.tarjeta-img');
    if (!caja) return;
    caja.dataset.accion = disponible(t) ? 'APARTAR ▶' : 'NO DISPONIBLE';
    if (valor && !caja.querySelector('.tarjeta-precio')) {
      const precio = document.createElement('span');
      precio.className = 'tarjeta-precio';
      precio.innerHTML = '$' + String(valor / 1000).replace('.', ',') + 'k<small>/h</small>';
      precio.setAttribute('aria-label', pesos(valor) + ' la hora');
      caja.appendChild(precio);
    }
    if (window.Sonidos) window.Sonidos.enlazar(t, () => {});
  });

  function hoy() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function total() {
    const horas = Number(form.horas.value) || 1;
    $('.apartar-total b').textContent = actual && actual.valor ? pesos(actual.valor * horas) : '—';
  }

  function avisar(texto, campo, listo) {
    aviso.textContent = texto;
    aviso.classList.toggle('listo', !!listo);
    if (campo) campo.focus();
  }

  function mostrar(t) {
    const libre = disponible(t);
    actual = {
      nombre: t.dataset.consola || t.querySelector('.tarjeta-nombre').textContent.trim(),
      valor: Number(t.dataset.valorHora) || 0,
    };
    ventana.style.setProperty('--c', t.style.getPropertyValue('--c').trim() || '#ff4df2');

    const foto = $('.apartar-foto');
    foto.textContent = '';
    const img = t.querySelector('img.foto');
    if (img) {
      const copia = new Image();
      copia.src = img.currentSrc || img.src;
      copia.alt = img.alt;
      foto.appendChild(copia);
    } else {
      const letras = document.createElement('span');
      letras.className = 'sin-img';
      letras.setAttribute('aria-hidden', 'true');
      letras.textContent = (t.querySelector('.sin-img') || {}).textContent || '';
      foto.appendChild(letras);
    }

    $('.apartar-nombre').textContent = actual.nombre;
    const estado = $('.apartar-estado');
    estado.textContent = libre ? 'Disponible' : 'No disponible';
    estado.classList.toggle('no', !libre);
    $('.apartar-valor').innerHTML = actual.valor ? '<b>' + pesos(actual.valor) + '</b> la hora' : '';

    abrir.hidden = false;
    abrir.disabled = !libre;
    abrir.textContent = libre ? 'APARTAR CONSOLA' : 'NO SE PUEDE APARTAR AHORA';
    form.hidden = true;
    avisar('');
    form.fecha.min = hoy();
    if (!form.fecha.value || form.fecha.value < form.fecha.min) form.fecha.value = form.fecha.min;
    total();

    sonar('click');
    if (!ventana.open) ventana.showModal();
    (libre ? abrir : $('.apartar-x')).focus();
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('.tarjeta.consola');
    if (t) mostrar(t);
  });

  abrir.addEventListener('click', () => {
    abrir.hidden = true;
    form.hidden = false;
    sonar('entrar');
    form.nombre.focus();
  });

  form.horas.addEventListener('change', total);

  // Cerrar al pulsar fuera de la ventana
  ventana.addEventListener('click', e => {
    if (e.target !== ventana) return;
    const r = ventana.getBoundingClientRect();
    const fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (fuera) ventana.close();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const nombre = form.nombre.value.trim();
    const celular = form.celular.value.trim();
    const { fecha, hora } = { fecha: form.fecha.value, hora: form.hora.value };
    if (!nombre) return avisar('Escriba su nombre.', form.nombre);
    if (celular.replace(/\D/g, '').length < 7) return avisar('Escriba su número de celular.', form.celular);
    if (!fecha) return avisar('Elija la fecha.', form.fecha);
    if (!hora) return avisar('Elija la hora.', form.hora);
    const cuando = new Date(fecha + 'T' + hora);
    if (cuando < new Date()) return avisar('Esa hora ya pasó: elija otra.', form.hora);

    const numero = (ventana.dataset.whatsapp || '').replace(/\D/g, '');
    if (!numero) {
      return avisar('Por ahora aparte la consola en el local de DM SUMINISTROS: el WhatsApp para apartar todavía no está disponible.');
    }
    const horas = Number(form.horas.value) || 1;
    const dia = cuando.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const lineas = [
      '*Apartar consola · Mundo Gamer DM SUMINISTROS*',
      '*Consola:* ' + actual.nombre,
      '*Fecha:* ' + dia,
      '*Hora:* ' + cuando.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }),
      '*Tiempo:* ' + horas + (horas === 1 ? ' hora' : ' horas'),
    ];
    if (actual.valor) lineas.push('*Valor:* ' + pesos(actual.valor * horas) + ' (' + pesos(actual.valor) + ' la hora)');
    lineas.push('*Nombre:* ' + nombre, '*Celular:* ' + celular);
    window.open('https://wa.me/' + numero + '?text=' + encodeURIComponent(lineas.join('\n')), '_blank', 'noopener');
    sonar('entrar');
    avisar('Se abrió WhatsApp con su apartado: envíe el mensaje para que DM SUMINISTROS lo confirme.', null, true);
  });
})();
