/*
 * Kraken — motor de ajedrez en JavaScript inspirado en Stockfish (KRAKEN/Stockfish-master).
 * types.js: port de src/types.h. Mismas codificaciones de colores, piezas, casillas y
 * movimientos de 16 bits, para que la lógica de las fichas se lea igual que en el motor C++.
 */
(function (K) {
  'use strict';

  // enum Color
  const WHITE = 0, BLACK = 1;

  // enum PieceType
  const NO_PIECE_TYPE = 0, PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;

  // enum Piece: color << 3 | tipo (W_PAWN = 1 ... W_KING = 6, B_PAWN = 9 ... B_KING = 14)
  const NO_PIECE = 0;
  const makePiece = (c, pt) => (c << 3) | pt;
  const colorOf = pc => pc >> 3;
  const typeOf = pc => pc & 7;

  // enum CastlingRights
  const WHITE_OO = 1, WHITE_OOO = 2, BLACK_OO = 4, BLACK_OOO = 8;
  const WHITE_CASTLING = WHITE_OO | WHITE_OOO, BLACK_CASTLING = BLACK_OO | BLACK_OOO;

  // enum Square: SQ_A1 = 0 ... SQ_H8 = 63
  const SQ_NONE = 64;
  const fileOf = s => s & 7;
  const rankOf = s => s >> 3;
  const makeSquare = (f, r) => (r << 3) | f;
  const relativeRank = (c, r) => r ^ (c * 7);
  const relativeSquare = (c, s) => s ^ (c * 56);
  const pawnPush = c => (c === WHITE ? 8 : -8);

  // enum MoveType
  const NORMAL = 0, PROMOTION = 1 << 14, EN_PASSANT = 2 << 14, CASTLING = 3 << 14;

  // class Move (16 bits)
  //   bit  0- 5: casilla destino   bit  6-11: casilla origen
  //   bit 12-13: pieza de promoción - KNIGHT   bit 14-15: tipo especial
  // Igual que en Stockfish, el enroque se codifica como "rey captura su torre".
  const Move = {
    NONE: 0,
    NULL: 65,
    make: (from, to, type = NORMAL, pt = KNIGHT) => type | ((pt - KNIGHT) << 12) | (from << 6) | to,
    from: m => (m >> 6) & 0x3f,
    to: m => m & 0x3f,
    type: m => m & (3 << 14),
    promotionType: m => ((m >> 12) & 3) + KNIGHT
  };

  // Valores de material de Stockfish (types.h). Se usan para ordenar capturas y el SEE.
  const PawnValue = 208, KnightValue = 781, BishopValue = 825, RookValue = 1276, QueenValue = 2538;
  const PieceValue = [0, PawnValue, KnightValue, BishopValue, RookValue, QueenValue, 0, 0,
                      0, PawnValue, KnightValue, BishopValue, RookValue, QueenValue, 0, 0];

  const MAX_MOVES = 256, MAX_PLY = 128;
  const VALUE_ZERO = 0, VALUE_DRAW = 0;
  const VALUE_MATE = 32000, VALUE_INFINITE = 32001, VALUE_NONE = 32002;
  const VALUE_MATE_IN_MAX_PLY = VALUE_MATE - MAX_PLY;
  const mateIn = ply => VALUE_MATE - ply;
  const matedIn = ply => -VALUE_MATE + ply;

  // UCIEngine::square / UCIEngine::move (uci.cpp)
  const squareName = s => 'abcdefgh'[fileOf(s)] + (rankOf(s) + 1);
  const parseSquare = str => {
    if (!/^[a-h][1-8]$/.test(str)) return SQ_NONE;
    return makeSquare(str.charCodeAt(0) - 97, str.charCodeAt(1) - 49);
  };
  function moveToUci(m) {
    if (m === Move.NONE) return '(none)';
    if (m === Move.NULL) return '0000';
    const from = Move.from(m);
    let to = Move.to(m);
    if (Move.type(m) === CASTLING) to = makeSquare(to > from ? 6 : 2, rankOf(from));
    let str = squareName(from) + squareName(to);
    if (Move.type(m) === PROMOTION) str += ' pnbrqk'[Move.promotionType(m)];
    return str;
  }

  Object.assign(K, {
    WHITE, BLACK,
    NO_PIECE_TYPE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
    NO_PIECE, makePiece, colorOf, typeOf,
    WHITE_OO, WHITE_OOO, BLACK_OO, BLACK_OOO, WHITE_CASTLING, BLACK_CASTLING,
    SQ_NONE, fileOf, rankOf, makeSquare, relativeRank, relativeSquare, pawnPush,
    NORMAL, PROMOTION, EN_PASSANT, CASTLING, Move,
    PawnValue, KnightValue, BishopValue, RookValue, QueenValue, PieceValue,
    MAX_MOVES, MAX_PLY, VALUE_ZERO, VALUE_DRAW, VALUE_MATE, VALUE_INFINITE, VALUE_NONE,
    VALUE_MATE_IN_MAX_PLY, mateIn, matedIn,
    squareName, parseSquare, moveToUci
  });
})(globalThis.Kraken = globalThis.Kraken || {});
