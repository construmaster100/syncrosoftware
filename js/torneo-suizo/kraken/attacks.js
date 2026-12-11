/*
 * attacks.js: equivalente a src/attacks.cpp + bitboard.cpp de Stockfish.
 * Stockfish usa bitboards de 64 bits; en JS se precalculan listas de casillas por pieza
 * y rayos por dirección, que dan la misma geometría sin depender de BigInt.
 */
(function (K) {
  'use strict';
  const { fileOf, rankOf, makeSquare } = K;

  const onBoard = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  const leaps = deltas => Array.from({ length: 64 }, (_, s) =>
    deltas.map(([df, dr]) => [fileOf(s) + df, rankOf(s) + dr])
      .filter(([f, r]) => onBoard(f, r))
      .map(([f, r]) => makeSquare(f, r)));

  const KNIGHT_ATTACKS = leaps([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]);
  const KING_ATTACKS = leaps([[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]);
  // PAWN_ATTACKS[color][s]: casillas que ataca un peón de ese color situado en s
  const PAWN_ATTACKS = [leaps([[-1, 1], [1, 1]]), leaps([[-1, -1], [1, -1]])];

  // Direcciones: 0-3 torre (N, E, S, O), 4-7 alfil (NE, SE, SO, NO)
  const DIRECTIONS = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, -1], [-1, 1]];
  const ROOK_DIRS = [0, 1, 2, 3], BISHOP_DIRS = [4, 5, 6, 7], QUEEN_DIRS = [0, 1, 2, 3, 4, 5, 6, 7];
  // RAYS[d][s]: casillas desde s (excluida) en la dirección d, hasta el borde
  const RAYS = DIRECTIONS.map(([df, dr]) => Array.from({ length: 64 }, (_, s) => {
    const ray = [];
    for (let f = fileOf(s) + df, r = rankOf(s) + dr; onBoard(f, r); f += df, r += dr) ray.push(makeSquare(f, r));
    return ray;
  }));

  Object.assign(K, { KNIGHT_ATTACKS, KING_ATTACKS, PAWN_ATTACKS, RAYS, ROOK_DIRS, BISHOP_DIRS, QUEEN_DIRS });
})(globalThis.Kraken);
