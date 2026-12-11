/*
 * SELECCIÓN DE PERSONAJE de cada juego. Se pone en la página:
 *   <section class="seleccion" data-juego="ajedrez" aria-label="Selección de personaje"></section>
 * y se cargan, en este orden, sonidos.js, personajes.js y este archivo. Arma el escenario con el piloto y la
 * rejilla de escudos de los 12 personajes MG (lista en personajes.js).
 * Pasar el mouse por un escudo muestra a su piloto; tocarlo (o Enter, o las flechas) lo elige. La elección se
 * guarda en este navegador, una por juego (clave "mg-personaje-<juego>"), y queda en Seleccion.actual().
 * Las rutas de las imágenes son relativas a la carpeta torneo-suizo/.
 */
window.Seleccion = (function () {
  const caja = document.querySelector('.seleccion[data-juego]');
  if (!caja || typeof PERSONAJES === 'undefined') return { actual: () => null };

  const juego = caja.dataset.juego;
  const CLAVE = 'mg-personaje-' + juego;
  const leer = () => { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } };
  const guardar = id => { try { localStorage.setItem(CLAVE, id); } catch (e) { /* sin almacenamiento */ } };
  const piloto = p => PJ_DIR + 'pilotos/' + p.id + '.webp';
  const escudo = p => PJ_DIR + 'escudos/' + p.id + '.webp';

  let actual = PERSONAJES.find(p => p.id === leer()) || null;

  caja.innerHTML =
    '<div class="sel-escena">' +
      '<img class="sel-piloto" alt="">' +
      '<div class="sel-nombre"></div>' +
    '</div>' +
    '<div class="sel-lado">' +
      '<p class="sel-titulo" id="sel-titulo-' + juego + '">ELIGE TU PERSONAJE</p>' +
      '<div class="sel-rejilla" role="radiogroup" aria-labelledby="sel-titulo-' + juego + '">' +
        PERSONAJES.map(p =>
          '<button type="button" class="sel-pj" role="radio" aria-checked="false" tabindex="-1" data-id="' + p.id +
          '" style="--c:' + p.color + '" title="' + p.nombre + '"><img src="' + escudo(p) + '" alt="' + p.nombre +
          '" draggable="false"></button>').join('') +
      '</div>' +
      '<p class="sel-estado" aria-live="polite"></p>' +
    '</div>';

  const img = caja.querySelector('.sel-piloto');
  const nombre = caja.querySelector('.sel-nombre');
  const estado = caja.querySelector('.sel-estado');
  const rejilla = caja.querySelector('.sel-rejilla');
  const botones = [...caja.querySelectorAll('.sel-pj')];
  let mostrado = null;

  // Muestra un piloto en el escenario (sin elegirlo)
  function mostrar(p) {
    if (mostrado === p) return;
    mostrado = p;
    caja.style.setProperty('--c', p.color);
    img.classList.remove('entra');
    void img.offsetWidth;
    img.src = piloto(p);
    img.alt = 'Piloto ' + p.nombre;
    img.classList.add('entra');
    nombre.textContent = p.nombre;
  }

  function marcar() {
    botones.forEach((b, i) => {
      const si = actual ? b.dataset.id === actual.id : i === 0;
      b.setAttribute('aria-checked', String(!!actual && si));
      b.tabIndex = si ? 0 : -1;
    });
    estado.innerHTML = actual
      ? 'Tu personaje: <strong>' + actual.nombre + '</strong>'
      : 'Toca un escudo para elegir tu piloto.';
  }

  function elegir(p) {
    actual = p;
    guardar(p.id);
    marcar();
    mostrar(p);
  }

  botones.forEach((b, i) => {
    const p = PERSONAJES[i];
    const pulsar = () => { if (window.Sonidos) Sonidos.click(); elegir(p); };
    if (window.Sonidos) Sonidos.enlazar(b, pulsar); else b.addEventListener('click', pulsar);
    b.addEventListener('pointerenter', () => mostrar(p));
    b.addEventListener('focus', () => mostrar(p));
  });
  // Al salir de la rejilla vuelve a verse el personaje elegido
  rejilla.addEventListener('pointerleave', () => mostrar(actual || PERSONAJES[0]));

  // Flechas: se mueve por la rejilla y elige (como un grupo de opciones)
  rejilla.addEventListener('keydown', e => {
    const i = botones.indexOf(document.activeElement);
    if (i < 0) return;
    const cols = getComputedStyle(rejilla).gridTemplateColumns.split(' ').length;
    const paso = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (!paso) return;
    e.preventDefault();
    const j = (i + paso + botones.length) % botones.length;
    botones[j].focus();
    elegir(PERSONAJES[j]);
  });

  marcar();
  mostrar(actual || PERSONAJES[0]);

  return { actual: () => actual, juego };
})();
