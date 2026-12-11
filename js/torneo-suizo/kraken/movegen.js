/*
 * movegen.js: port de src/movegen.h / movegen.cpp de Stockfish.
 * generate(pos, type) con los mismos tipos: CAPTURES, QUIETS, NON_EVASIONS y LEGAL.
 * Las jugadas pseudo-legales se filtran como en Position::legal: una jugada es legal
 * si después de hacerla el rey propio no queda atacado.
 */
(function (K) {
  'use strict';
  const {
    WHITE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, NO_PIECE,
    colorOf, typeOf, rankOf, relativeRank, relativeSquare, pawnPush,
    NORMAL, PROMOTION, EN_PASSANT, CASTLING, Move, SQ_NONE,
    WHITE_OO, WHITE_OOO, BLACK_OO, BLACK_OOO,
    KNIGHT_ATTACKS, KING_ATTACKS, PAWN_ATTACKS, RAYS, ROOK_DIRS, BISHOP_DIRS, QUEEN_DIRS
  } = K;

  // enum GenType
  const CAPTURES = 0, QUIETS = 1, NON_EVASIONS = 2, LEGAL = 3;

  function addPromotions(list, from, to, type) {
    // Como Stockfish: la promoción a dama cuenta como "captura" (jugada táctica),
    // las subpromociones como jugadas tranquilas salvo que capturen.
    if (type !== QUIETS) list.push(Move.make(from, to, PROMOTION, QUEEN));
    if (type !== CAPTURES) for (const pt of [ROOK, BISHOP, KNIGHT]) list.push(Move.make(from, to, PROMOTION, pt));
  }

  function generatePawnMoves(pos, us, type, list) {
    const b = pos.board, them = us ^ 1, up = pawnPush(us);
    const pawn = K.makePiece(us, PAWN);
    for (let from = 0; from < 64; from++) {
      if (b[from] !== pawn) continue;
      const promoting = relativeRank(us, rankOf(from)) === 6;
      const to = from + up;

      if (!b[to]) {
        if (promoting) addPromotions(list, from, to, type);
        else if (type !== CAPTURES) {
          list.push(Move.make(from, to));
          if (relativeRank(us, rankOf(from)) === 1 && !b[to + up]) list.push(Move.make(from, to + up));
        }
      }
      for (const cap of PAWN_ATTACKS[us][from]) {
        const target = b[cap];
        if (target && colorOf(target) === them) {
          if (promoting) {
            if (type !== QUIETS) for (const pt of [QUEEN, ROOK, BISHOP, KNIGHT]) list.push(Move.make(from, cap, PROMOTION, pt));
          } else if (type !== QUIETS) list.push(Move.make(from, cap));
        } else if (cap === pos.epSquare && type !== QUIETS) {
          list.push(Move.make(from, cap, EN_PASSANT));
        }
      }
    }
  }

  function generatePieceMoves(pos, us, type, list) {
    const b = pos.board;
    for (let from = 0; from < 64; from++) {
      const pc = b[from];
      if (!pc || colorOf(pc) !== us) continue;
      const pt = typeOf(pc);
      if (pt === PAWN) continue;
      const push = to => {
        const target = b[to];
        if (target === NO_PIECE) { if (type !== CAPTURES) list.push(Move.make(from, to)); }
        else if (colorOf(target) !== us && type !== QUIETS) list.push(Move.make(from, to));
      };
      if (pt === KNIGHT) { for (const to of KNIGHT_ATTACKS[from]) push(to); continue; }
      if (pt === KING) { for (const to of KING_ATTACKS[from]) push(to); continue; }
      const dirs = pt === BISHOP ? BISHOP_DIRS : pt === ROOK ? ROOK_DIRS : QUEEN_DIRS;
      for (const d of dirs) {
        for (const to of RAYS[d][from]) {
          push(to);
          if (b[to]) break;
        }
      }
    }
  }

  // Enroque: rey y torre en su sitio, camino libre, rey sin jaque y sin cruzar casillas atacadas
  function generateCastling(pos, us, list) {
    const them = us ^ 1, b = pos.board;
    const kfrom = relativeSquare(us, 4);
    if (pos.kingSq[us] !== kfrom || pos.isAttacked(kfrom, them)) return;
    const rights = us === WHITE ? [[WHITE_OO, 7], [WHITE_OOO, 0]] : [[BLACK_OO, 7], [BLACK_OOO, 0]];
    for (const [cr, rookFile] of rights) {
      if (!(pos.castling & cr)) continue;
      const rfrom = relativeSquare(us, rookFile);
      const kingSide = rookFile === 7;
      const between = kingSide ? [5, 6] : [1, 2, 3];
      const kingPath = kingSide ? [5, 6] : [3, 2];
      if (between.some(f => b[relativeSquare(us, f)])) continue;
      if (kingPath.some(f => pos.isAttacked(relativeSquare(us, f), them))) continue;
      list.push(Move.make(kfrom, rfrom, CASTLING));
    }
  }

  // Position::legal
  function legal(pos, m) {
    const us = pos.sideToMove;
    pos.doMove(m);
    const ok = !pos.isAttacked(pos.kingSq[us], us ^ 1);
    pos.undoMove();
    return ok;
  }

  // template<GenType Type> generate(const Position& pos, ExtMove* moveList)
  function generate(pos, type = LEGAL) {
    const us = pos.sideToMove, list = [];
    const genType = type === LEGAL ? NON_EVASIONS : type;
    generatePawnMoves(pos, us, genType, list);
    generatePieceMoves(pos, us, genType, list);
    if (genType !== CAPTURES) generateCastling(pos, us, list);
    return type === LEGAL ? list.filter(m => legal(pos, m)) : list;
  }

  // Busca una jugada legal a partir de su texto UCI (e2e4, e7e8q, e1g1)
  function parseUciMove(pos, str) {
    str = str.toLowerCase();
    return generate(pos, LEGAL).find(m => K.moveToUci(m) === str) || Move.NONE;
  }

  // perft.h: cuenta nodos hoja; sirve para validar el generador contra valores conocidos
  function perft(pos, depth) {
    const moves = generate(pos, LEGAL);
    if (depth <= 1) return moves.length;
    let nodes = 0;
    for (const m of moves) { pos.doMove(m); nodes += perft(pos, depth - 1); pos.undoMove(); }
    return nodes;
  }

  function perftDivide(pos, depth) {
    const lines = [];
    let total = 0;
    for (const m of generate(pos, LEGAL)) {
      pos.doMove(m);
      const n = depth <= 1 ? 1 : perft(pos, depth - 1);
      pos.undoMove();
      lines.push(`${K.moveToUci(m)}: ${n}`);
      total += n;
    }
    return { lines, total };
  }

  Object.assign(K, { CAPTURES, QUIETS, NON_EVASIONS, LEGAL, generate, legal, parseUciMove, perft, perftDivide });
})(globalThis.Kraken);
