/*
 * position.js: port de src/position.h / position.cpp de Stockfish.
 * Mantiene el tablero, turno, derechos de enroque, casilla al paso, regla de 50 jugadas,
 * claves Zobrist y una pila de StateInfo para deshacer jugadas (do_move / undo_move).
 */
(function (K) {
  'use strict';
  const {
    WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, NO_PIECE, SQ_NONE,
    makePiece, colorOf, typeOf, fileOf, rankOf, makeSquare, relativeRank, relativeSquare, pawnPush,
    PROMOTION, EN_PASSANT, CASTLING, Move,
    WHITE_OO, WHITE_OOO, BLACK_OO, BLACK_OOO,
    KNIGHT_ATTACKS, KING_ATTACKS, PAWN_ATTACKS, RAYS, PSQ_MG, PSQ_EG, PHASE_INC
  } = K;

  const StartFEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const PieceToChar = ' PNBRQK  pnbrqk';

  // Zobrist: dos mitades de 32 bits (JS no tiene u64 rápido). PRNG xorshift como misc.h.
  let seed = 1070372;
  const rand32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
  const table = n => { const lo = new Uint32Array(n), hi = new Uint32Array(n); for (let i = 0; i < n; i++) { lo[i] = rand32(); hi[i] = rand32(); } return { lo, hi }; };
  const Zobrist = { psq: table(16 * 64), enpassant: table(8), castling: table(16), side: table(1) };

  // Derechos que se pierden al mover desde/hacia cada casilla (a1, e1, h1, a8, e8, h8)
  const CastlingMask = new Uint8Array(64);
  CastlingMask[0] = WHITE_OOO; CastlingMask[4] = WHITE_OO | WHITE_OOO; CastlingMask[7] = WHITE_OO;
  CastlingMask[56] = BLACK_OOO; CastlingMask[60] = BLACK_OO | BLACK_OOO; CastlingMask[63] = BLACK_OO;

  class Position {
    constructor(fen = StartFEN) { this.set(fen); }

    // Position::set: carga una posición en notación FEN
    set(fen) {
      const parts = fen.trim().split(/\s+/);
      if (parts.length < 4) throw new Error('FEN incompleto');
      this.board = new Uint8Array(64);
      this.pieceCount = new Uint8Array(16);
      this.kingSq = [SQ_NONE, SQ_NONE];
      this.psqMg = 0; this.psqEg = 0; this.phase = 0;
      this.keyLo = 0; this.keyHi = 0;

      const rows = parts[0].split('/');
      if (rows.length !== 8) throw new Error('FEN: se esperan 8 filas');
      rows.forEach((row, i) => {
        let f = 0;
        for (const ch of row) {
          if (/\d/.test(ch)) { f += +ch; continue; }
          const idx = PieceToChar.indexOf(ch);
          if (idx < 1 || f > 7) throw new Error(`FEN: pieza no válida "${ch}"`);
          this.putPiece(idx, makeSquare(f++, 7 - i));
        }
        if (f !== 8) throw new Error('FEN: fila con longitud incorrecta');
      });
      if (this.kingSq[WHITE] === SQ_NONE || this.kingSq[BLACK] === SQ_NONE) throw new Error('FEN: faltan reyes');

      this.sideToMove = parts[1] === 'b' ? BLACK : WHITE;
      this.castling = 0;
      for (const ch of parts[2]) {
        const cr = { K: WHITE_OO, Q: WHITE_OOO, k: BLACK_OO, q: BLACK_OOO }[ch];
        if (cr) this.castling |= cr;
      }
      // Solo conservamos derechos coherentes con la posición de rey y torres
      const W_R = makePiece(WHITE, ROOK), B_R = makePiece(BLACK, ROOK), W_K = makePiece(WHITE, KING), B_K = makePiece(BLACK, KING);
      if (this.board[4] !== W_K) this.castling &= ~(WHITE_OO | WHITE_OOO);
      if (this.board[60] !== B_K) this.castling &= ~(BLACK_OO | BLACK_OOO);
      if (this.board[7] !== W_R) this.castling &= ~WHITE_OO;
      if (this.board[0] !== W_R) this.castling &= ~WHITE_OOO;
      if (this.board[63] !== B_R) this.castling &= ~BLACK_OO;
      if (this.board[56] !== B_R) this.castling &= ~BLACK_OOO;

      this.epSquare = SQ_NONE;
      const ep = K.parseSquare(parts[3]);
      if (ep !== SQ_NONE && this.canCaptureEnPassant(ep, this.sideToMove)) this.epSquare = ep;

      this.rule50 = parts[4] ? parseInt(parts[4], 10) || 0 : 0;
      this.gamePly = Math.max(2 * ((parts[5] ? parseInt(parts[5], 10) : 1) - 1), 0) + (this.sideToMove === BLACK ? 1 : 0);
      this.pliesFromNull = 0;

      this.keyLo ^= Zobrist.castling.lo[this.castling]; this.keyHi ^= Zobrist.castling.hi[this.castling];
      if (this.epSquare !== SQ_NONE) { this.keyLo ^= Zobrist.enpassant.lo[fileOf(this.epSquare)]; this.keyHi ^= Zobrist.enpassant.hi[fileOf(this.epSquare)]; }
      if (this.sideToMove === BLACK) { this.keyLo ^= Zobrist.side.lo[0]; this.keyHi ^= Zobrist.side.hi[0]; }

      this.states = [];
      this.keyHistory = [[this.keyLo, this.keyHi]];
      return this;
    }

    // Position::fen
    fen() {
      let out = '';
      for (let r = 7; r >= 0; r--) {
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const pc = this.board[makeSquare(f, r)];
          if (!pc) { empty++; continue; }
          if (empty) { out += empty; empty = 0; }
          out += PieceToChar[pc];
        }
        if (empty) out += empty;
        if (r) out += '/';
      }
      let cr = '';
      if (this.castling & WHITE_OO) cr += 'K';
      if (this.castling & WHITE_OOO) cr += 'Q';
      if (this.castling & BLACK_OO) cr += 'k';
      if (this.castling & BLACK_OOO) cr += 'q';
      const ep = this.epSquare === SQ_NONE ? '-' : K.squareName(this.epSquare);
      return `${out} ${this.sideToMove === WHITE ? 'w' : 'b'} ${cr || '-'} ${ep} ${this.rule50} ${1 + ((this.gamePly - (this.sideToMove === BLACK ? 1 : 0)) >> 1)}`;
    }

    pieceOn(s) { return this.board[s]; }

    putPiece(pc, s) {
      this.board[s] = pc;
      this.pieceCount[pc]++;
      if (typeOf(pc) === KING) this.kingSq[colorOf(pc)] = s;
      this.psqMg += PSQ_MG[pc][s]; this.psqEg += PSQ_EG[pc][s]; this.phase += PHASE_INC[typeOf(pc)];
      this.keyLo ^= Zobrist.psq.lo[pc * 64 + s]; this.keyHi ^= Zobrist.psq.hi[pc * 64 + s];
    }

    removePiece(s) {
      const pc = this.board[s];
      this.board[s] = NO_PIECE;
      this.pieceCount[pc]--;
      this.psqMg -= PSQ_MG[pc][s]; this.psqEg -= PSQ_EG[pc][s]; this.phase -= PHASE_INC[typeOf(pc)];
      this.keyLo ^= Zobrist.psq.lo[pc * 64 + s]; this.keyHi ^= Zobrist.psq.hi[pc * 64 + s];
      return pc;
    }

    movePiece(from, to) { this.putPiece(this.removePiece(from), to); }

    // ¿Ataca el color c la casilla s? (equivale a attackers_to(s) & pieces(c))
    isAttacked(s, c) {
      const b = this.board;
      const pawn = makePiece(c, PAWN);
      for (const t of PAWN_ATTACKS[c ^ 1][s]) if (b[t] === pawn) return true;
      const knight = makePiece(c, KNIGHT);
      for (const t of KNIGHT_ATTACKS[s]) if (b[t] === knight) return true;
      const king = makePiece(c, KING);
      for (const t of KING_ATTACKS[s]) if (b[t] === king) return true;
      const rook = makePiece(c, ROOK), bishop = makePiece(c, BISHOP), queen = makePiece(c, QUEEN);
      for (let d = 0; d < 8; d++) {
        const slider = d < 4 ? rook : bishop;
        for (const t of RAYS[d][s]) {
          const pc = b[t];
          if (!pc) continue;
          if (pc === slider || pc === queen) return true;
          break;
        }
      }
      return false;
    }

    // Casillas desde las que el color c ataca s (para el SEE y la interfaz)
    attackersTo(s, c) {
      const b = this.board, out = [];
      for (const t of PAWN_ATTACKS[c ^ 1][s]) if (b[t] === makePiece(c, PAWN)) out.push(t);
      for (const t of KNIGHT_ATTACKS[s]) if (b[t] === makePiece(c, KNIGHT)) out.push(t);
      for (const t of KING_ATTACKS[s]) if (b[t] === makePiece(c, KING)) out.push(t);
      for (let d = 0; d < 8; d++) {
        const slider = makePiece(c, d < 4 ? ROOK : BISHOP), queen = makePiece(c, QUEEN);
        for (const t of RAYS[d][s]) {
          const pc = b[t];
          if (!pc) continue;
          if (pc === slider || pc === queen) out.push(t);
          break;
        }
      }
      return out;
    }

    inCheck() { return this.isAttacked(this.kingSq[this.sideToMove], this.sideToMove ^ 1); }

    // Stockfish solo fija la casilla al paso si realmente se puede capturar
    canCaptureEnPassant(ep, us) {
      const pawn = makePiece(us, PAWN);
      return PAWN_ATTACKS[us ^ 1][ep].some(s => this.board[s] === pawn);
    }

    // Position::do_move
    doMove(m) {
      const us = this.sideToMove, them = us ^ 1;
      const from = Move.from(m), to = Move.to(m), type = Move.type(m);
      const st = {
        move: m, captured: NO_PIECE, castling: this.castling, epSquare: this.epSquare,
        rule50: this.rule50, pliesFromNull: this.pliesFromNull, keyLo: this.keyLo, keyHi: this.keyHi
      };
      this.states.push(st);
      this.gamePly++; this.rule50++; this.pliesFromNull++;

      if (this.epSquare !== SQ_NONE) {
        this.keyLo ^= Zobrist.enpassant.lo[fileOf(this.epSquare)]; this.keyHi ^= Zobrist.enpassant.hi[fileOf(this.epSquare)];
        this.epSquare = SQ_NONE;
      }

      if (type === CASTLING) {
        // "El rey captura su propia torre": to es la casilla de la torre
        const kingSide = to > from;
        const kto = relativeSquare(us, kingSide ? 6 : 2), rto = relativeSquare(us, kingSide ? 5 : 3);
        const king = this.removePiece(from), rook = this.removePiece(to);
        this.putPiece(king, kto); this.putPiece(rook, rto);
      } else {
        const capsq = type === EN_PASSANT ? to - pawnPush(us) : to;
        if (this.board[capsq]) { st.captured = this.removePiece(capsq); this.rule50 = 0; }
        const pc = this.board[from];
        this.movePiece(from, to);
        if (typeOf(pc) === PAWN) {
          this.rule50 = 0;
          if ((to ^ from) === 16) {
            const ep = to - pawnPush(us);
            if (this.canCaptureEnPassant(ep, them)) {
              this.epSquare = ep;
              this.keyLo ^= Zobrist.enpassant.lo[fileOf(ep)]; this.keyHi ^= Zobrist.enpassant.hi[fileOf(ep)];
            }
          } else if (type === PROMOTION) {
            this.removePiece(to);
            this.putPiece(makePiece(us, Move.promotionType(m)), to);
          }
        }
      }

      const cr = this.castling & ~(CastlingMask[from] | CastlingMask[to]);
      if (cr !== this.castling) {
        this.keyLo ^= Zobrist.castling.lo[this.castling] ^ Zobrist.castling.lo[cr];
        this.keyHi ^= Zobrist.castling.hi[this.castling] ^ Zobrist.castling.hi[cr];
        this.castling = cr;
      }

      this.sideToMove = them;
      this.keyLo ^= Zobrist.side.lo[0]; this.keyHi ^= Zobrist.side.hi[0];
      this.keyHistory.push([this.keyLo, this.keyHi]);
    }

    // Position::undo_move
    undoMove() {
      const st = this.states.pop();
      const m = st.move;
      this.sideToMove ^= 1;
      const us = this.sideToMove;
      const from = Move.from(m), to = Move.to(m), type = Move.type(m);

      if (type === CASTLING) {
        const kingSide = to > from;
        const kto = relativeSquare(us, kingSide ? 6 : 2), rto = relativeSquare(us, kingSide ? 5 : 3);
        const king = this.removePiece(kto), rook = this.removePiece(rto);
        this.putPiece(king, from); this.putPiece(rook, to);
      } else {
        if (type === PROMOTION) { this.removePiece(to); this.putPiece(makePiece(us, PAWN), to); }
        this.movePiece(to, from);
        if (st.captured) this.putPiece(st.captured, type === EN_PASSANT ? to - pawnPush(us) : to);
      }

      this.castling = st.castling; this.epSquare = st.epSquare; this.rule50 = st.rule50;
      this.pliesFromNull = st.pliesFromNull; this.keyLo = st.keyLo; this.keyHi = st.keyHi;
      this.gamePly--;
      this.keyHistory.pop();
      return m;
    }

    // Position::do_null_move / undo_null_move (poda de movimiento nulo en la búsqueda)
    doNullMove() {
      this.states.push({
        move: Move.NULL, captured: NO_PIECE, castling: this.castling, epSquare: this.epSquare,
        rule50: this.rule50, pliesFromNull: this.pliesFromNull, keyLo: this.keyLo, keyHi: this.keyHi
      });
      if (this.epSquare !== SQ_NONE) {
        this.keyLo ^= Zobrist.enpassant.lo[fileOf(this.epSquare)]; this.keyHi ^= Zobrist.enpassant.hi[fileOf(this.epSquare)];
        this.epSquare = SQ_NONE;
      }
      this.keyLo ^= Zobrist.side.lo[0]; this.keyHi ^= Zobrist.side.hi[0];
      this.sideToMove ^= 1; this.rule50++; this.pliesFromNull = 0;
      this.keyHistory.push([this.keyLo, this.keyHi]);
    }

    undoNullMove() {
      const st = this.states.pop();
      this.sideToMove ^= 1;
      this.castling = st.castling; this.epSquare = st.epSquare; this.rule50 = st.rule50;
      this.pliesFromNull = st.pliesFromNull; this.keyLo = st.keyLo; this.keyHi = st.keyHi;
      this.keyHistory.pop();
    }

    // Veces que la posición actual apareció antes (misma clave, mismo bando al mover)
    repetitionCount() {
      const h = this.keyHistory, n = h.length - 1;
      const end = Math.min(this.rule50, this.pliesFromNull);
      let count = 0;
      for (let i = 4; i <= end && n - i >= 0; i += 2) {
        if (h[n - i][0] === this.keyLo && h[n - i][1] === this.keyHi) count++;
      }
      return count;
    }

    // Material insuficiente para dar mate: K vs K, K+menor vs K, K+A vs K+A del mismo color
    insufficientMaterial() {
      const c = this.pieceCount;
      const heavyOrPawns = [PAWN, ROOK, QUEEN].some(pt => c[makePiece(WHITE, pt)] || c[makePiece(BLACK, pt)]);
      if (heavyOrPawns) return false;
      const wMinor = c[makePiece(WHITE, KNIGHT)] + c[makePiece(WHITE, BISHOP)];
      const bMinor = c[makePiece(BLACK, KNIGHT)] + c[makePiece(BLACK, BISHOP)];
      if (wMinor + bMinor <= 1) return true;
      if (c[makePiece(WHITE, KNIGHT)] || c[makePiece(BLACK, KNIGHT)]) return false;
      // Solo alfiles: tablas si todos están en casillas del mismo color
      let colors = 0;
      for (let s = 0; s < 64; s++) if (typeOf(this.board[s]) === BISHOP) colors |= 1 << ((fileOf(s) + rankOf(s)) & 1);
      return colors !== 3;
    }

    // Position::is_draw (en la búsqueda basta una repetición)
    isDraw(inSearch) {
      if (this.rule50 >= 100) return true;
      if (this.insufficientMaterial()) return true;
      return this.repetitionCount() >= (inSearch ? 1 : 2);
    }

    nonPawnMaterial(c) {
      return [KNIGHT, BISHOP, ROOK, QUEEN].reduce((sum, pt) => sum + this.pieceCount[makePiece(c, pt)] * K.PieceValue[pt], 0);
    }

    // Copia independiente que conserva el historial de claves (para detectar repeticiones)
    clone() {
      const p = new Position(this.fen());
      p.keyHistory = this.keyHistory.map(k => k.slice());
      p.pliesFromNull = this.pliesFromNull;
      return p;
    }
  }

  Object.assign(K, { Position, StartFEN, PieceToChar });
})(globalThis.Kraken);
