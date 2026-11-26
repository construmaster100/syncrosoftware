// Planos: validación de la fotografía del plano. Se hace en el navegador; la foto no se envía a ninguna parte.
// La foto se reduce a 400 px y se cuentan los puntos claros y sin color (fondo blanco del papel). Es plano si el
// fondo blanco cubre al menos el 55 % de la foto y el resto (el dibujo) es al menos el 0,3 %, para no aceptar una
// hoja en blanco.
var FONDO_MINIMO = 0.55, LINEAS_MINIMO = 0.003;

function analizar(datos) {
  var blancos = 0, n = datos.length / 4;
  for (var i = 0; i < datos.length; i += 4) {
    var r = datos[i], g = datos[i + 1], b = datos[i + 2];
    var luz = (r + g + b) / 3, color = Math.max(r, g, b) - Math.min(r, g, b);
    if (luz >= 170 && color <= 45) blancos++;
  }
  return { fondo: blancos / n, lineas: 1 - blancos / n };
}

var foto = document.getElementById('foto');
var vista = document.getElementById('vista');
var vistaImg = document.getElementById('vista-img');
var resultado = document.getElementById('resultado');
var enviar = document.getElementById('enviar');
var nota = document.getElementById('nota');

function mostrar(texto, valido) {
  resultado.textContent = texto;
  resultado.className = 'subir__resultado ' + (valido ? 'subir__resultado--ok' : 'subir__resultado--no');
  enviar.disabled = !valido;
  nota.hidden = true;
}

foto.addEventListener('change', function () {
  var archivo = foto.files[0];
  if (!archivo) return;
  if (!/^image\//.test(archivo.type)) {
    vista.hidden = true;
    mostrar('El archivo no es una imagen. Elija una fotografía (JPG o PNG).', false);
    return;
  }
  if (vistaImg.src) URL.revokeObjectURL(vistaImg.src);
  vistaImg.src = URL.createObjectURL(archivo);
  vista.hidden = false;
  createImageBitmap(archivo).then(function (imagen) {
    var escala = Math.min(1, 400 / Math.max(imagen.width, imagen.height));
    var lienzo = document.createElement('canvas');
    lienzo.width = Math.max(1, Math.round(imagen.width * escala));
    lienzo.height = Math.max(1, Math.round(imagen.height * escala));
    var ctx = lienzo.getContext('2d');
    ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    var a = analizar(ctx.getImageData(0, 0, lienzo.width, lienzo.height).data);
    var pct = Math.round(a.fondo * 100) + ' %';
    if (a.fondo >= FONDO_MINIMO && a.lineas >= LINEAS_MINIMO) {
      mostrar('Plano válido: el fondo blanco cubre el ' + pct + ' de la fotografía.', true);
    } else if (a.fondo >= FONDO_MINIMO) {
      mostrar('La fotografía es casi toda blanca y no se ven líneas de dibujo. Revise que el plano se vea completo.', false);
    } else {
      mostrar('No se valida como plano: el fondo blanco cubre solo el ' + pct + ' de la fotografía (se necesita al menos el ' +
              Math.round(FONDO_MINIMO * 100) + ' %). Tome la foto de frente, sobre el plano completo y con buena luz.', false);
    }
  }).catch(function () {
    mostrar('No se pudo leer la imagen. Pruebe con una fotografía en JPG o PNG.', false);
  });
});

enviar.addEventListener('click', function () { nota.hidden = false; });
