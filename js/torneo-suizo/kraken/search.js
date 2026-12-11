/*
 * search.js: versión compacta de src/search.cpp, movepick.cpp, tt.cpp y timeman.cpp.
 * Profundización iterativa, alfa-beta con ventana nula (PVS), búsqueda de quietud,
 * tabla de transposición, poda de movimiento nulo, reducciones de jugadas tardías (LMR),
 * killers e historial para ordenar jugadas, y el "Skill Level" 0-20 de Stockfish.
 */
(function (K) {
  'use strict';
  const {
    Move, PROMOTION, EN_PASSANT, CASTLING, NO_PIECE, PieceValue, typeOf, QUEEN,
    VALUE_MATE, VALUE_INFINITE, VALUE_MATE_IN_MAX_PLY, MAX_PLY, mateIn, matedIn,
    generate, CAPTURES, NON_EVASIONS, evaluate, moveToUci
  } = K;

  // tt.cpp: entradas en arrays tipados (clave alta, jugada, valor, profundidad, límite)
  const TT_BITS = 20, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  const BOUND_NONE = 0, BOUND_UPPER = 1, BOUND_LOWER = 2, BOUND_EXACT = 3;

  class TranspositionTable {
    constructor() {
      this.key = new Int32Array(TT_SIZE); this.move = new Uint16Array(TT_SIZE);
      this.value = new Int16Array(TT_SIZE); this.depth = new Int8Array(TT_SIZE); this.bound = new Uint8Array(TT_SIZE);
    }
    clear() { this.key.fill(0); this.move.fill(0); this.value.fill(0); this.depth.fill(0); this.bound.fill(0); }
    probe(pos) {
      const i = pos.keyLo & TT_MASK;
      return this.bound[i] !== BOUND_NONE && this.key[i] === pos.keyHi ? i : -1;
    }
    save(pos, value, bound, depth, move) {
      const i = pos.keyLo & TT_MASK;
      // Reemplazo: preferimos conservar entradas más profundas de la misma posición
      if (this.key[i] === pos.keyHi && depth < this.depth[i] - 2 && bound !== BOUND_EXACT) return;
      if (move || this.key[i] !== pos.keyHi) this.move[i] = move;
      this.key[i] = pos.keyHi; this.value[i] = value; this.bound[i] = bound;
      this.depth[i] = Math.max(-1, Math.min(127, depth));
    }
  }

  // Los valores de mate se guardan relativos al nodo, como value_to_tt / value_from_tt
  const valueToTT = (v, ply) => v >= VALUE_MATE_IN_MAX_PLY ? v + ply : v <= -VALUE_MATE_IN_MAX_PLY ? v - ply : v;
  const valueFromTT = (v, ply) => v >= VALUE_MATE_IN_MAX_PLY ? v - ply : v <= -VALUE_MATE_IN_MAX_PLY ? v + ply : v;

  class StopSearch extends Error {}

  class Search {
    constructor() {
      this.tt = new TranspositionTable();
      this.skillLevel = 20;
      this.clear();
    }

    // Search::clear (ucinewgame)
    clear() {
      this.tt.clear();
      this.history = [new Int32Array(64 * 64), new Int32Array(64 * 64)];
      this.killers = Array.from({ length: MAX_PLY + 1 }, () => [0, 0]);
    }

    // movepick.cpp: puntuación para ordenar jugadas
    scoreMoves(pos, moves, ttMove, ply) {
      const scores = new Int32Array(moves.length), b = pos.board, hist = this.history[pos.sideToMove];
      const [k1, k2] = this.killers[ply];
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i], to = Move.to(m), from = Move.from(m), type = Move.type(m);
        if (m === ttMove) { scores[i] = 10000000; continue; }
        const victim = type === EN_PASSANT ? 1 : type === CASTLING ? NO_PIECE : b[to];
        if (victim) scores[i] = 1000000 + PieceValue[victim] * 8 - PieceValue[b[from]] / 8;   // MVV-LVA
        else if (type === PROMOTION) scores[i] = Move.promotionType(m) === QUEEN ? 900000 : -100000;
        else if (m === k1) scores[i] = 800000;
        else if (m === k2) scores[i] = 700000;
        else scores[i] = hist[from * 64 + to];
      }
      return scores;
    }

    // Selección parcial: extrae la mejor jugada restante (como MovePicker::next_move)
    static pickNext(moves, scores, start) {
      let best = start;
      for (let i = start + 1; i < moves.length; i++) if (scores[i] > scores[best]) best = i;
      if (best !== start) {
        [moves[start], moves[best]] = [moves[best], moves[start]];
        [scores[start], scores[best]] = [scores[best], scores[start]];
      }
      return moves[start];
    }

    checkTime() {
      if ((++this.nodes & 1023) === 0 && this.deadline && Date.now() >= this.deadline) throw new StopSearch();
    }

    evaluate(pos) {
      let v = evaluate(pos);
      // Skill Level: con niveles bajos se añade ruido a la evaluación, como el
      // "weakness" de Skill::pick_best en Stockfish.
      if (this.noise) v += Math.round((Math.random() * 2 - 1) * this.noise);
      return v;
    }

    // Búsqueda de quietud: solo capturas (o todas las evasiones si hay jaque)
    qsearch(pos, alpha, beta, ply) {
      this.checkTime();
      if (ply > this.selDepth) this.selDepth = ply;
      if (pos.isDraw(true)) return 0;
      if (ply >= MAX_PLY) return this.evaluate(pos);

      const inCheck = pos.inCheck();
      let best = -VALUE_INFINITE;
      if (!inCheck) {
        best = this.evaluate(pos);
        if (best >= beta) return best;
        if (best > alpha) alpha = best;
      }

      const us = pos.sideToMove;
      const moves = generate(pos, inCheck ? NON_EVASIONS : CAPTURES);
      const scores = this.scoreMoves(pos, moves, Move.NONE, ply);
      let legalCount = 0;
      for (let i = 0; i < moves.length; i++) {
        const m = Search.pickNext(moves, scores, i);
        pos.doMove(m);
        if (pos.isAttacked(pos.kingSq[us], us ^ 1)) { pos.undoMove(); continue; }
        legalCount++;
        const v = -this.qsearch(pos, -beta, -alpha, ply + 1);
        pos.undoMove();
        if (v > best) {
          best = v;
          if (v > alpha) { alpha = v; if (v >= beta) break; }
        }
      }
      if (inCheck && legalCount === 0) return matedIn(ply);
      return best;
    }

    // Search::Worker::search<NodeType>
    search(pos, depth, alpha, beta, ply, allowNull) {
      const pvNode = beta - alpha > 1, root = ply === 0;
      this.pvLength[ply] = ply;
      if (depth <= 0) return this.qsearch(pos, alpha, beta, ply);
      this.checkTime();
      if (ply > this.selDepth) this.selDepth = ply;

      if (!root) {
        if (pos.isDraw(true)) return 0;
        if (ply >= MAX_PLY) return this.evaluate(pos);
        // Poda por distancia al mate
        alpha = Math.max(matedIn(ply), alpha);
        beta = Math.min(mateIn(ply + 1), beta);
        if (alpha >= beta) return alpha;
      }

      const us = pos.sideToMove;
      const inCheck = pos.inCheck();
      if (inCheck) depth++;   // extensión de jaque

      // Tabla de transposición
      const tte = this.tt.probe(pos);
      let ttMove = Move.NONE;
      if (tte >= 0) {
        ttMove = this.tt.move[tte];
        const ttValue = valueFromTT(this.tt.value[tte], ply), bound = this.tt.bound[tte];
        if (!pvNode && this.tt.depth[tte] >= depth &&
            (bound === BOUND_EXACT || (bound === BOUND_LOWER && ttValue >= beta) || (bound === BOUND_UPPER && ttValue <= alpha)))
          return ttValue;
      }

      const staticEval = inCheck ? -VALUE_INFINITE : this.evaluate(pos);

      if (!pvNode && !inCheck) {
        // Futility inversa (razoning de nodo hijo)
        if (depth <= 3 && staticEval - 120 * depth >= beta && Math.abs(beta) < VALUE_MATE_IN_MAX_PLY) return staticEval;
        // Movimiento nulo
        if (allowNull && depth >= 3 && staticEval >= beta && pos.nonPawnMaterial(us) > 0) {
          const R = 2 + (depth > 6 ? 1 : 0);
          pos.doNullMove();
          const v = -this.search(pos, depth - 1 - R, -beta, -beta + 1, ply + 1, false);
          pos.undoNullMove();
          if (v >= beta) return v >= VALUE_MATE_IN_MAX_PLY ? beta : v;
        }
      }

      const moves = generate(pos, NON_EVASIONS);
      const scores = this.scoreMoves(pos, moves, ttMove, ply);
      let best = -VALUE_INFINITE, bestMove = Move.NONE, legalCount = 0;
      const origAlpha = alpha;

      for (let i = 0; i < moves.length; i++) {
        const m = Search.pickNext(moves, scores, i);
        const isCapture = (pos.board[Move.to(m)] !== NO_PIECE && Move.type(m) !== CASTLING) || Move.type(m) === EN_PASSANT;
        const isQuiet = !isCapture && Move.type(m) !== PROMOTION;

        pos.doMove(m);
        if (pos.isAttacked(pos.kingSq[us], us ^ 1)) { pos.undoMove(); continue; }
        legalCount++;
        const givesCheck = pos.inCheck();

        let v;
        if (legalCount === 1) {
          v = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, true);
        } else {
          // LMR: las jugadas tranquilas tardías se buscan primero a menor profundidad
          let r = 0;
          if (depth >= 3 && isQuiet && !inCheck && !givesCheck && legalCount > 3)
            r = Math.min(depth - 2, 1 + (legalCount > 8 ? 1 : 0) + (pvNode ? 0 : 1));
          v = -this.search(pos, depth - 1 - r, -alpha - 1, -alpha, ply + 1, true);
          if (v > alpha && r > 0) v = -this.search(pos, depth - 1, -alpha - 1, -alpha, ply + 1, true);
          if (v > alpha && v < beta) v = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, true);
        }
        pos.undoMove();

        if (v > best) {
          best = v;
          if (v > alpha) {
            alpha = v; bestMove = m;
            // Actualiza la variante principal
            this.pvTable[ply][ply] = m;
            for (let j = ply + 1; j < this.pvLength[ply + 1]; j++) this.pvTable[ply][j] = this.pvTable[ply + 1][j];
            this.pvLength[ply] = Math.max(this.pvLength[ply + 1], ply + 1);
            if (root) { this.rootBest = m; this.rootValue = v; }
            if (v >= beta) {
              if (isQuiet) {
                const k = this.killers[ply];
                if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
                const h = this.history[us], idx = Move.from(m) * 64 + Move.to(m);
                h[idx] = Math.min(h[idx] + depth * depth, 400000);
              }
              break;
            }
          }
        }
      }

      if (legalCount === 0) return inCheck ? matedIn(ply) : 0;

      const bound = best >= beta ? BOUND_LOWER : best > origAlpha ? BOUND_EXACT : BOUND_UPPER;
      this.tt.save(pos, valueToTT(best, ply), bound, depth, bestMove);
      return best;
    }

    // Opciones de nivel: Skill Level 0-20 limita profundidad y añade ruido
    limitsForSkill(limits) {
      const skill = Math.max(0, Math.min(20, this.skillLevel));
      this.noise = skill >= 20 ? 0 : Math.round((20 - skill) * 9);
      const skillDepth = 1 + Math.round(skill * 0.55);   // 1 ... 12
      return Math.min(limits.depth || 64, skill >= 20 ? 64 : skillDepth);
    }

    // Thread::start_searching / Search::Worker::iterative_deepening
    go(pos, limits = {}, onInfo) {
      const start = Date.now(), rootPly = pos.states.length;
      const maxDepth = Math.min(this.limitsForSkill(limits), MAX_PLY - 1);
      this.deadline = limits.movetime ? start + limits.movetime : limits.depth ? 0 : start + 1000;
      this.nodes = 0;
      this.killers.forEach(k => { k[0] = 0; k[1] = 0; });
      this.pvTable = Array.from({ length: MAX_PLY + 1 }, () => new Uint16Array(MAX_PLY + 1));
      this.pvLength = new Int32Array(MAX_PLY + 2);

      const rootMoves = generate(pos, K.LEGAL);
      if (!rootMoves.length) return { bestMove: Move.NONE, score: pos.inCheck() ? -VALUE_MATE : 0, depth: 0, pv: [], nodes: 0 };

      let result = { bestMove: rootMoves[0], score: 0, depth: 0, pv: [rootMoves[0]], nodes: 0 };
      for (let depth = 1; depth <= maxDepth; depth++) {
        this.rootBest = Move.NONE; this.selDepth = 0;
        try {
          const v = this.search(pos, depth, -VALUE_INFINITE, VALUE_INFINITE, 0, false);
          const pv = Array.from(this.pvTable[0].slice(0, this.pvLength[0]));
          result = { bestMove: this.rootBest || pv[0] || result.bestMove, score: v, depth, pv: pv.length ? pv : [this.rootBest], nodes: this.nodes };
        } catch (e) {
          if (!(e instanceof StopSearch)) throw e;
          // Se aprovecha una iteración incompleta si ya encontró una jugada mejor
          while (pos.states.length > rootPly) {
            if (pos.states[pos.states.length - 1].move === Move.NULL) pos.undoNullMove(); else pos.undoMove();
          }
          if (this.rootBest) result = { ...result, bestMove: this.rootBest, score: this.rootValue, pv: [this.rootBest], nodes: this.nodes };
          break;
        }
        const elapsed = Math.max(1, Date.now() - start);
        if (onInfo) onInfo({ depth, selDepth: this.selDepth, score: result.score, nodes: this.nodes, time: elapsed, nps: Math.round(this.nodes * 1000 / elapsed), pv: result.pv });
        if (Math.abs(result.score) >= VALUE_MATE_IN_MAX_PLY) break;   // mate encontrado
        // timeman: no empezar una iteración que casi seguro no terminará
        if (this.deadline && Date.now() + (Date.now() - start) * 1.5 > this.deadline) break;
      }
      result.nodes = this.nodes;
      result.time = Date.now() - start;
      return result;
    }
  }

  // UCIEngine::format_score: "cp N" o "mate N"
  function formatScore(v) {
    if (Math.abs(v) >= VALUE_MATE_IN_MAX_PLY) {
      const plies = VALUE_MATE - Math.abs(v);
      return `mate ${v > 0 ? (plies + 1) >> 1 : -(plies >> 1)}`;
    }
    return `cp ${v}`;
  }

  Object.assign(K, { Search, TranspositionTable, formatScore, pvToUci: pv => pv.map(moveToUci).join(' ') });
})(globalThis.Kraken);
