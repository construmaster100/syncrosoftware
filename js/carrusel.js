// Carrusel de proyectos (inicio de CONSTRUMASTER): flechas, puntos y avance automático cada 5 s.
// Solo se detiene mientras un video está sonando o la pestaña del navegador no está a la vista.
var SIN_ANIMACION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-carrusel]').forEach(function (c) {
  var pista = c.querySelector('.carrusel__pista');
  var items = Array.prototype.slice.call(pista.children);
  var puntos = c.querySelector('.carrusel__puntos');
  var actual = 0;

  function ir(i) {
    actual = (i + items.length) % items.length;
    pista.scrollTo({ left: actual * pista.clientWidth, behavior: SIN_ANIMACION ? 'auto' : 'smooth' });
  }
  function marcar() {
    actual = Math.round(pista.scrollLeft / pista.clientWidth);
    Array.prototype.forEach.call(puntos.children, function (b, i) {
      b.setAttribute('aria-current', i === actual ? 'true' : 'false');
    });
  }

  items.forEach(function (_, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Ver el ' + (i + 1) + ' de ' + items.length);
    b.addEventListener('click', function () { ir(i); });
    puntos.appendChild(b);
  });
  pista.addEventListener('scroll', function () { window.requestAnimationFrame(marcar); });
  c.querySelector('.carrusel__boton--ant').addEventListener('click', function () { ir(actual - 1); });
  c.querySelector('.carrusel__boton--sig').addEventListener('click', function () { ir(actual + 1); });

  // cuando la página terminó de cargar, se traen las demás imágenes ("lazy") antes de que el carrusel llegue a ellas
  window.addEventListener('load', function () {
    items.forEach(function (it) { var img = it.querySelector('img[loading="lazy"]'); if (img) img.loading = 'eager'; });
  });
  if (items.length > 1) {
    setInterval(function () {
      var v = items[actual].querySelector('video');
      if (!document.hidden && !(v && !v.paused)) ir(actual + 1);
    }, 5000);
  }
  marcar();
});
