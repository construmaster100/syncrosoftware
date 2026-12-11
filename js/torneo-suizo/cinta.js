/*
 * CINTAS de la portada Mundo Gamer: cada franja es un carrusel.
 *   <div class="cinta" data-dir="1"><div class="cinta-pista"> tarjetas </div></div>
 * Cada tarjeta mide lo mismo que su portada: el CSS le da el alto y aquí se le pone el ancho = alto del recuadro
 * .tarjeta-img × proporción de su imagen (sin imagen, 16:9), así la imagen se ve entera, sin recortes.
 * Cada 5 segundos la cinta avanza una tarjeta; con data-dir="-1" avanza hacia el otro lado. Las tres cintas no se mueven a la vez: cada una arranca un tercio de vuelta después.
 * Para dar la vuelta sin saltos, las tarjetas se repiten antes y después (copias ocultas para los lectores de
 * pantalla y fuera del orden del tabulador).
 * Se detiene con el mouse encima, con el teclado dentro, con la pestaña oculta o si el sistema pide reducir el
 * movimiento; las flechas .cinta-flecha de la franja (data-mover="-1" o "1") la mueven a mano.
 * Con data-solo (cinta de TORNEOS) no hay copias: se ven solo sus tarjetas. Si caben todas, quedan quietas y
 * centradas, sin flechas; si no caben (pantallas angostas), la cinta las recorre y al final vuelve al principio.
 * data-ms cambia cada cuánto avanza (CONSOLAS: data-ms="2000", cada 2 segundos). Con data-centro (CONSOLAS) la
 * tarjeta activa queda en el centro de la cinta y más grande (clase .centro); las de los lados, más pequeñas.
 * Se carga antes que el script de la página, para que las copias reciban también sus clics.
 */
(function () {
  const MS = 5000;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.cinta').forEach((cinta, k) => {
    const pista = cinta.querySelector('.cinta-pista');
    const orig = [...pista.children];
    if (!orig.length) return;
    const copia = el => {
      const c = el.cloneNode(true);
      c.classList.add('copia');
      c.setAttribute('aria-hidden', 'true');
      c.tabIndex = -1;
      return c;
    };
    const solo = cinta.hasAttribute('data-solo');
    const centro = cinta.hasAttribute('data-centro');
    const ms = Number(cinta.dataset.ms) || MS;
    const franja = cinta.parentElement;
    let n = 0;
    if (!solo) {
      // Unidad que da la vuelta: las originales y, si son pocas, copias suyas hasta tener al menos 12 tarjetas
      // (así la cinta nunca queda con un hueco al final, aunque las tarjetas sean angostas)
      for (let r = Math.ceil(12 / orig.length); r > 1; r--) orig.forEach(el => pista.append(copia(el)));
      const unidad = [...pista.children];
      n = unidad.length;
      // [copias][unidad][copias]: se empieza en la primera original (posición n)
      unidad.slice().reverse().forEach(el => pista.prepend(copia(el)));
      unidad.forEach(el => pista.append(copia(el)));
    }

    const dir = Number(cinta.dataset.dir) === -1 ? -1 : 1;
    let i = n, encima = false, timer = null;

    // Ancho de cada tarjeta según la proporción de su portada
    function medir() {
      [...pista.children].forEach(t => {
        const caja = t.querySelector('.tarjeta-img');
        if (!caja) return;
        const img = caja.querySelector('img');
        const prop = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 16 / 9;
        const borde = caja.offsetHeight - caja.clientHeight;
        t.style.width = Math.round(caja.clientHeight * prop + borde) + 'px';
      });
    }
    // Posición de la tarjeta j dentro de la pista (las tarjetas pueden tener anchos distintos)
    const x = j => pista.children[j].offsetLeft - pista.children[0].offsetLeft;
    // data-centro: la tarjeta i, en el centro y más grande
    function marcarCentro(animar) {
      const antes = pista.querySelector(':scope > .centro'), ahora = pista.children[i];
      if (antes === ahora) return;
      const ambas = [antes, ahora].filter(Boolean);
      if (!animar) ambas.forEach(t => { t.style.transition = 'none'; });
      if (antes) antes.classList.remove('centro');
      ahora.classList.add('centro');
      if (!animar) { void pista.offsetWidth; ambas.forEach(t => { t.style.transition = ''; }); }
    }
    function colocar(animar) {
      if (!animar) pista.style.transition = 'none';
      const t = pista.children[i];
      const dx = centro ? x(i) + t.offsetWidth / 2 - cinta.clientWidth / 2 : x(i);
      pista.style.transform = 'translateX(' + (-dx) + 'px)';
      if (centro) marcarCentro(animar);
      if (!animar) { void pista.offsetWidth; pista.style.transition = ''; }
    }
    // data-solo: última posición (la que deja la última tarjeta contra el borde derecho); 0 si caben todas
    function ultima() {
      const t = pista.children, fin = x(t.length - 1) + t[t.length - 1].offsetWidth;
      let j = 0;
      while (j < t.length - 1 && fin - x(j) > cinta.clientWidth) j++;
      return j;
    }
    function ajustar() {
      medir();
      if (solo) {
        const u = ultima();
        cinta.classList.toggle('quieta', !u);
        franja.classList.toggle('quieta', !u);
        i = Math.min(i, u);
      }
      colocar(false);
    }
    // Vuelve a las originales sin que se note (después de cada giro)
    function normalizar() {
      if (solo) return;
      if (i >= 2 * n) { i -= n; colocar(false); }
      else if (i < n) { i += n; colocar(false); }
    }
    function mover(d) {
      if (solo) {
        const u = ultima();
        if (!u) return;
        i = i + d > u ? 0 : i + d < 0 ? u : i + d;
      } else {
        normalizar();
        i += d;
      }
      colocar(true);
    }
    pista.addEventListener('transitionend', e => {
      if (e.target === pista && e.propertyName === 'transform') normalizar();
    });

    function girar() {
      const foco = document.activeElement;
      const teclado = cinta.contains(foco) && foco.matches(':focus-visible');
      if (encima || teclado || document.hidden || reducir.matches) return;
      mover(dir);
    }
    function reiniciar() { clearInterval(timer); timer = setInterval(girar, ms); }

    cinta.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') encima = true; });
    cinta.addEventListener('pointerleave', () => { encima = false; });
    // Con el teclado, la tarjeta enfocada queda a la vista
    cinta.addEventListener('focusin', e => {
      const t = e.target.closest('.cinta-pista > *');
      if (!t) return;
      const r = t.getBoundingClientRect(), c = cinta.getBoundingClientRect();
      if (r.left < c.left || r.right > c.right) {
        i = [...pista.children].indexOf(t);
        if (solo) i = Math.min(i, ultima());
        colocar(true);
      }
    });
    franja.querySelectorAll('.cinta-flecha').forEach(b => b.addEventListener('click', () => {
      mover(Number(b.dataset.mover) || 1);
      reiniciar();
    }));
    // Al cambiar el tamaño de la cinta (ventana, letra que termina de cargar) se recalculan los anchos
    if (window.ResizeObserver) new ResizeObserver(ajustar).observe(cinta);
    else window.addEventListener('resize', ajustar);
    // Las imágenes que aún cargan cambian su proporción al llegar
    pista.querySelectorAll('img').forEach(img => { if (!img.complete) img.addEventListener('load', ajustar, { once: true }); });

    ajustar();
    setTimeout(reiniciar, k * MS / 3);
  });
})();
