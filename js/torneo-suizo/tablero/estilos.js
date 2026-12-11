/*
 * estilos.js: registro de estilos de tablero y de juegos de piezas.
 * Para añadir un estilo nuevo basta con agregar una entrada a la lista
 * correspondiente; aparecerá automáticamente en el selector de la barra lateral.
 */
window.TableroEstilos = {
  // Tableros: imagen + posición de sus esquinas en píxeles de la imagen.
  //   esquinas.arriba = esquina de A1, derecha = esquina de H1, izquierda = esquina de A8
  //   recorte = zona de la imagen que se encaja en el recuadro de 600 x 600 px
  tableros: [
    {
      id: 'isometrico-clasico',
      nombre: 'Isométrico clásico',
      imagen: 'img/tablero/tablero_ajedrez_isometrico_8x8_120_grados.png',
      ancho: 1400, alto: 1000,
      esquinas: { arriba: { x: 700, y: 172 }, derecha: { x: 1268.5, y: 500 }, izquierda: { x: 131.5, y: 500 } },
      recorte: { x: 110, y: 0, w: 1180, h: 850 }
    }
  ],

  // Juegos de piezas: carpeta con <tipo><color>.webp
  //   tipo: p peón, c caballo, a alfil, t torre, d dama, r rey · color: b blanca, n negra
  //   alturas: alto de cada pieza en anchos de casilla · apoyo: dónde se apoya la base
  //   (fracción de la media altura de la casilla por debajo de su centro)
  piezas: [
    {
      id: 'marmol-oro',
      nombre: 'Mármol y oro',
      ruta: 'img/piezas/',
      alturas: { p: 0.83, c: 1.06, a: 1.17, t: 1.03, d: 1.28, r: 1.38 },
      apoyo: 0.39
    }
  ]
};
