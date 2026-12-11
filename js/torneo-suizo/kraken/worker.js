/*
 * worker.js: ejecuta Kraken en un hilo aparte, como el hilo de búsqueda de Stockfish.
 * Recibe comandos UCI por postMessage y responde con las líneas de salida del motor.
 */
importScripts('types.js', 'attacks.js', 'psqt.js', 'position.js', 'movegen.js',
              'evaluate.js', 'search.js', 'notation.js', 'uci.js');

const engine = new Kraken.UCIEngine(line => postMessage(line));
onmessage = event => engine.command(String(event.data));
