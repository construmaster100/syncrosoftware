/*
 * evaluate.js: equivalente a src/evaluate.cpp.
 * Stockfish evalúa con NNUE; Kraken interpola entre medio juego y final con las tablas
 * de psqt.js (ya acumuladas en Position) y añade unos pocos términos clásicos.
 * Devuelve el valor desde el punto de vista del bando que mueve, como Eval::evaluate.
 */
(function (K) {
  'use strict';
  const { WHITE, BLACK, BISHOP, PAWN, makePiece, fileOf } = K;

  const TEMPO = 12;
  const BISHOP_PAIR = [30, 50];     // [medio juego, final]
  const DOUBLED_PAWN = [-10, -20];
  const ISOLATED_PAWN = [-8, -12];

  function pawnStructure(pos, c) {
    const pawn = makePiece(c, PAWN), files = new Uint8Array(8);
    for (let s = 0; s < 64; s++) if (pos.board[s] === pawn) files[fileOf(s)]++;
    let mg = 0, eg = 0;
    for (let f = 0; f < 8; f++) {
      if (!files[f]) continue;
      if (files[f] > 1) { mg += DOUBLED_PAWN[0] * (files[f] - 1); eg += DOUBLED_PAWN[1] * (files[f] - 1); }
      if (!(f > 0 && files[f - 1]) && !(f < 7 && files[f + 1])) { mg += ISOLATED_PAWN[0] * files[f]; eg += ISOLATED_PAWN[1] * files[f]; }
    }
    return [mg, eg];
  }

  function evaluate(pos) {
    let mg = pos.psqMg, eg = pos.psqEg;

    for (const c of [WHITE, BLACK]) {
      const sign = c === WHITE ? 1 : -1;
      if (pos.pieceCount[makePiece(c, BISHOP)] >= 2) { mg += sign * BISHOP_PAIR[0]; eg += sign * BISHOP_PAIR[1]; }
      const [pm, pe] = pawnStructure(pos, c);
      mg += sign * pm; eg += sign * pe;
    }

    const phase = Math.min(pos.phase, 24);
    let v = Math.round((mg * phase + eg * (24 - phase)) / 24);
    if (pos.sideToMove === BLACK) v = -v;
    v += TEMPO;
    // Como Stockfish, se amortigua la evaluación a medida que avanza la regla de 50 jugadas
    return Math.round(v * (200 - pos.rule50) / 200);
  }

  K.evaluate = evaluate;
})(globalThis.Kraken);
