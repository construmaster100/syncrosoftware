/*
 * uci.js: port de src/uci.cpp. Kraken habla el protocolo UCI igual que Stockfish:
 *   uci, isready, ucinewgame, setoption name Skill Level value N,
 *   position [startpos | fen <FEN>] [moves e2e4 ...], go [depth N] [movetime ms],
 *   d (dibuja el tablero), eval, perft N, flip
 * La interfaz del tablero usa este mismo canal para pedir jugadas al motor.
 */
(function (K) {
  'use strict';
  const { Position, StartFEN, Search, PieceToChar, moveToUci, parseUciMove, formatScore, pvToUci, evaluate, Move } = K;

  const ENGINE_NAME = 'Kraken 1.0 (JS, basado en Stockfish)';

  class UCIEngine {
    constructor(output = line => console.log(line)) {
      this.output = output;
      this.pos = new Position(StartFEN);
      this.search = new Search();
    }

    command(line) {
      const tokens = line.trim().split(/\s+/);
      const cmd = tokens.shift();
      switch (cmd) {
        case 'uci':
          this.output(`id name ${ENGINE_NAME}`);
          this.output('id author Adaptado de los autores de Stockfish');
          this.output('option name Skill Level type spin default 20 min 0 max 20');
          this.output('uciok');
          break;
        case 'isready': this.output('readyok'); break;
        case 'ucinewgame': this.search.clear(); this.pos = new Position(StartFEN); break;
        case 'setoption': this.setOption(tokens); break;
        case 'position': this.position(tokens); break;
        case 'go': return this.go(tokens);
        case 'd': this.output(this.display()); break;
        case 'eval': this.output(`Evaluación final: ${(evaluate(this.pos) / 100).toFixed(2)} (bando al mover)`); break;
        case 'flip': this.flip(); break;
        case 'perft': {
          const depth = parseInt(tokens[0], 10) || 1;
          const { lines, total } = K.perftDivide(this.pos, depth);
          lines.forEach(l => this.output(l));
          this.output(`\nNodes searched: ${total}`);
          break;
        }
        case undefined: case '': break;
        default: this.output(`Unknown command: '${line.trim()}'. Type help for more information.`);
      }
      return null;
    }

    setOption(tokens) {
      const text = tokens.join(' ');
      const m = /^name\s+(.+?)\s+value\s+(.+)$/i.exec(text);
      if (!m) return;
      if (m[1].toLowerCase() === 'skill level') this.search.skillLevel = Math.max(0, Math.min(20, parseInt(m[2], 10) || 0));
      else this.output(`No such option: ${m[1]}`);
    }

    // UCIEngine::position
    position(tokens) {
      let fen, i = 0;
      if (tokens[0] === 'startpos') { fen = StartFEN; i = 1; }
      else if (tokens[0] === 'fen') {
        const end = tokens.indexOf('moves');
        fen = tokens.slice(1, end < 0 ? undefined : end).join(' ');
        i = end < 0 ? tokens.length : end;
      } else return;
      try { this.pos = new Position(fen); }
      catch (e) { this.output(`info string FEN inválido: ${e.message}`); return; }
      if (tokens[i] === 'moves') {
        for (const str of tokens.slice(i + 1)) {
          const m = parseUciMove(this.pos, str);
          if (m === Move.NONE) { this.output(`info string Jugada ilegal: ${str}`); break; }
          this.pos.doMove(m);
        }
      }
    }

    // UCIEngine::go: búsqueda síncrona, emite "info ..." y "bestmove ..."
    go(tokens) {
      const limits = {};
      for (let i = 0; i < tokens.length; i++) {
        if (tokens[i] === 'depth') limits.depth = parseInt(tokens[++i], 10);
        else if (tokens[i] === 'movetime') limits.movetime = parseInt(tokens[++i], 10);
      }
      const result = this.search.go(this.pos.clone(), limits, info => {
        this.output(`info depth ${info.depth} seldepth ${info.selDepth} score ${formatScore(info.score)} nodes ${info.nodes} nps ${info.nps} time ${info.time} pv ${pvToUci(info.pv)}`);
      });
      const ponder = result.pv[1] ? ` ponder ${moveToUci(result.pv[1])}` : '';
      this.output(`bestmove ${moveToUci(result.bestMove)}${ponder}`);
      return result;
    }

    flip() {
      // Position::flip: espejo vertical con colores invertidos
      const [board, side, cr, ep, ...rest] = this.pos.fen().split(' ');
      const swap = ch => ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
      const flippedBoard = board.split('/').reverse().map(r => [...r].map(swap).join('')).join('/');
      const flippedCr = cr === '-' ? '-' : [...cr].map(swap).sort((a, b) => 'KQkq'.indexOf(a) - 'KQkq'.indexOf(b)).join('');
      const flippedEp = ep === '-' ? '-' : ep[0] + (9 - +ep[1]);
      this.pos = new Position([flippedBoard, side === 'w' ? 'b' : 'w', flippedCr, flippedEp, ...rest].join(' '));
    }

    // operator<<(std::ostream&, const Position&): tablero ASCII como el comando "d"
    display() {
      const sep = '\n +---+---+---+---+---+---+---+---+\n';
      let out = sep;
      for (let r = 7; r >= 0; r--) {
        for (let f = 0; f < 8; f++) out += ' | ' + (PieceToChar[this.pos.board[r * 8 + f]] || ' ').trim().padEnd(1);
        out += ` | ${r + 1}${sep}`;
      }
      out += '   a   b   c   d   e   f   g   h\n';
      out += `\nFen: ${this.pos.fen()}\nKey: ${(this.pos.keyHi >>> 0).toString(16).toUpperCase().padStart(8, '0')}${(this.pos.keyLo >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
      const checkers = this.pos.attackersTo(this.pos.kingSq[this.pos.sideToMove], this.pos.sideToMove ^ 1).map(K.squareName);
      out += `\nCheckers: ${checkers.join(' ')}`;
      return out;
    }
  }

  Object.assign(K, { UCIEngine, ENGINE_NAME });
})(globalThis.Kraken);
