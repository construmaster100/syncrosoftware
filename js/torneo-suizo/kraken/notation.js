/*
 * notation.js: notación algebraica estándar (SAN) para la lista de jugadas.
 * Letras en español por defecto: R rey, D dama, T torre, A alfil, C caballo.
 */
(function (K) {
  'use strict';
  const { Move, PAWN, KING, CASTLING, EN_PASSANT, PROMOTION, NO_PIECE, typeOf, fileOf, rankOf, squareName, generate, LEGAL } = K;

  const LETTERS = { es: ' PCATDR', en: ' PNBRQK' };

  function moveToSan(pos, m, lang = 'es') {
    const letters = LETTERS[lang] || LETTERS.es;
    const from = Move.from(m), to = Move.to(m), type = Move.type(m);
    const pc = pos.board[from], pt = typeOf(pc);
    let san;

    if (type === CASTLING) san = to > from ? 'O-O' : 'O-O-O';
    else {
      const capture = pos.board[to] !== NO_PIECE || type === EN_PASSANT;
      if (pt === PAWN) {
        san = (capture ? 'abcdefgh'[fileOf(from)] + 'x' : '') + squareName(to);
        if (type === PROMOTION) san += '=' + letters[Move.promotionType(m)];
      } else {
        san = letters[pt];
        // Desambiguación cuando otra pieza igual puede ir a la misma casilla
        const rivals = generate(pos, LEGAL).filter(o => o !== m && Move.to(o) === to && Move.type(o) !== CASTLING &&
          Move.from(o) !== from && pos.board[Move.from(o)] === pc);
        if (rivals.length && pt !== KING) {
          const sameFile = rivals.some(o => fileOf(Move.from(o)) === fileOf(from));
          const sameRank = rivals.some(o => rankOf(Move.from(o)) === rankOf(from));
          if (!sameFile) san += 'abcdefgh'[fileOf(from)];
          else if (!sameRank) san += rankOf(from) + 1;
          else san += squareName(from);
        }
        san += (capture ? 'x' : '') + squareName(to);
      }
    }

    pos.doMove(m);
    if (pos.inCheck()) san += generate(pos, LEGAL).length ? '+' : '#';
    pos.undoMove();
    return san;
  }

  K.moveToSan = moveToSan;
})(globalThis.Kraken);
