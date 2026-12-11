/*
 * tablero.js: interfaz del tablero isométrico. Las reglas vienen de Kraken
 * (js/kraken, port de Stockfish) y el motor se consulta por UCI, como hace
 * cualquier interfaz gráfica con Stockfish.
 */
(function () {
  'use strict';
  const K = window.Kraken;
  const {
    Position, StartFEN, Move, generate, LEGAL, moveToUci, moveToSan, parseUciMove,
    CASTLING, PROMOTION, WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
    typeOf, colorOf, fileOf, rankOf, makeSquare, makePiece, relativeSquare, VALUE_MATE, VALUE_MATE_IN_MAX_PLY
  } = K;

  // ---------------------------------------------------------------------------
  // Estilos (js/estilos.js). La geometría sale del tablero activo: las letras A-H
  // avanzan por el borde superior derecho y los números 1-8 por el superior
  // izquierdo, así que A1 es la casilla de arriba y H8 la de abajo.
  const ESTILOS = window.TableroEstilos;
  const VIEWPORT = 600;
  const BOARD_SHIFT_Y = -100;   // desplazamiento vertical del tablero dentro del recuadro (px)
  let boardStyle = ESTILOS.tableros[0], pieceSet = ESTILOS.piezas[0];
  let IMG_W, IMG_H, cornerTop, FILE_VEC, RANK_VEC, DET, FLOOR_SQUASH, BASE_OFFSET;

  function applyGeometry() {
    const { arriba, derecha, izquierda } = boardStyle.esquinas;
    IMG_W = boardStyle.ancho; IMG_H = boardStyle.alto;
    cornerTop = arriba;
    FILE_VEC = { x: (derecha.x - arriba.x) / 8, y: (derecha.y - arriba.y) / 8 };
    RANK_VEC = { x: (izquierda.x - arriba.x) / 8, y: (izquierda.y - arriba.y) / 8 };
    DET = FILE_VEC.x * RANK_VEC.y - RANK_VEC.x * FILE_VEC.y;
    FLOOR_SQUASH = FILE_VEC.y / FILE_VEC.x;   // alto/ancho del rombo
    BASE_OFFSET = pieceSet.apoyo * FILE_VEC.y;
  }
  const pieceHeight = pc => pieceSet.alturas[PIECE_CODE[typeOf(pc)]] * FILE_VEC.x * 2;

  function point(file, rank) {
    return {
      x: cornerTop.x + file * FILE_VEC.x + rank * RANK_VEC.x,
      y: cornerTop.y + file * FILE_VEC.y + rank * RANK_VEC.y
    };
  }
  const center = s => point(fileOf(s) + 0.5, rankOf(s) + 0.5);
  function polygonPoints(s) {
    const f = fileOf(s), r = rankOf(s);
    return [point(f, r), point(f + 1, r), point(f + 1, r + 1), point(f, r + 1)].map(p => `${p.x},${p.y}`).join(' ');
  }
  // Inversa de la proyección: punto de la imagen -> casilla (o -1 si cae fuera)
  function squareAtImagePoint(x, y) {
    const dx = x - cornerTop.x, dy = y - cornerTop.y;
    const f = Math.floor((dx * RANK_VEC.y - RANK_VEC.x * dy) / DET);
    const r = Math.floor((FILE_VEC.x * dy - dx * FILE_VEC.y) / DET);
    return f >= 0 && f < 8 && r >= 0 && r < 8 ? makeSquare(f, r) : -1;
  }
  const squareLabel = s => 'ABCDEFGH'[fileOf(s)] + (rankOf(s) + 1);

  // ---------------------------------------------------------------------------
  // Piezas: img/piezas/<tipo><color>.webp (b = blanca, n = negra)
  const PIECE_CODE = { [PAWN]: 'p', [KNIGHT]: 'c', [BISHOP]: 'a', [ROOK]: 't', [QUEEN]: 'd', [KING]: 'r' };
  const PIECE_NAME = { [PAWN]: 'Peón', [KNIGHT]: 'Caballo', [BISHOP]: 'Alfil', [ROOK]: 'Torre', [QUEEN]: 'Dama', [KING]: 'Rey' };
  const pieceSrc = pc => `${pieceSet.ruta}${PIECE_CODE[typeOf(pc)]}${colorOf(pc) === WHITE ? 'b' : 'n'}.webp`;
  const pieceName = pc => `${PIECE_NAME[typeOf(pc)]} ${colorOf(pc) === WHITE ? 'blanco' : 'negro'}`.replace('Dama blanco', 'Dama blanca').replace('Dama negro', 'Dama negra').replace('Torre blanco', 'Torre blanca').replace('Torre negro', 'Torre negra');
  const sideName = c => (c === WHITE ? 'blancas' : 'negras');

  // ---------------------------------------------------------------------------
  // Elementos
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), floor = $('floor'), piecesLayer = $('pieces');
  const els = {
    turnPill: $('turn-pill'), turnText: $('turn-text'), status: $('status'), selected: $('selected-square'),
    coords: $('coordinates'), banner: $('banner'), promo: $('promo'), promoOptions: $('promo-options'),
    mode: $('mode'), skill: $('skill'), skillValue: $('skill-value'),
    btnNew: $('btn-new'), btnUndo: $('btn-undo'), btnHint: $('btn-hint'),
    evalScore: $('eval-score'), evalMeta: $('eval-meta'), evalBar: $('eval-bar'), evalPv: $('eval-pv'),
    moves: $('moves'), fen: $('fen'), btnCopy: $('btn-copy'), btnLoad: $('btn-load'), fenToast: $('fen-toast'),
    capturedWhite: $('captured-white'), capturedBlack: $('captured-black'),
    uciLog: $('uci-log'), uciForm: $('uci-form'), uciInput: $('uci-input'), toggleLabels: $('toggle-labels')
  };

  // ---------------------------------------------------------------------------
  // Motor: Worker si el navegador lo permite (servidor http), si no en el hilo principal
  class EngineClient {
    constructor(onLine) {
      this.onLine = onLine;
      this.waiters = [];
      this.replay = {};
      try {
        this.worker = new Worker('../../../../js/torneo-suizo/kraken/worker.js');
        this.worker.onmessage = e => this.receive(e.data);
        this.worker.onerror = e => { e.preventDefault(); this.useLocal(); };
      } catch (err) {
        this.useLocal();
      }
    }

    useLocal() {
      if (this.local) return;
      if (this.worker) this.worker.terminate();
      this.worker = null;
      this.local = new K.UCIEngine(line => this.receive(line));
      // Reenvía lo que pudo perderse si el Worker falló al cargar
      for (const cmd of [this.replay.skill, this.replay.position, this.replay.go]) if (cmd) this.post(cmd);
    }

    post(cmd) {
      if (this.worker) this.worker.postMessage(cmd);
      else setTimeout(() => this.local.command(cmd), 30);   // deja pintar "pensando…" antes de buscar
    }

    send(cmd, log = true) {
      if (log) this.onLine(cmd, true);
      if (cmd.startsWith('setoption name Skill Level')) this.replay.skill = cmd;
      else if (cmd.startsWith('position')) this.replay.position = cmd;
      else if (cmd.startsWith('go')) this.replay.go = cmd;
      this.post(cmd);
    }

    receive(line) {
      this.onLine(line, false);
      const waiter = this.waiters[0];
      if (!waiter) return;
      if (line.startsWith('info ')) {
        const info = parseInfo(line);
        if (info) { waiter.info = info; if (waiter.onInfo) waiter.onInfo(info); }
      } else if (line.startsWith('bestmove')) {
        this.waiters.shift();
        this.replay.go = null;
        waiter.resolve({ bestmove: line.split(/\s+/)[1], info: waiter.info });
      }
    }

    // position + go: devuelve una promesa con bestmove y el último "info"
    think(positionCmd, goCmd, onInfo) {
      return new Promise(resolve => {
        this.waiters.push({ resolve, onInfo, info: null });
        this.send(positionCmd);
        this.send(goCmd);
      });
    }
  }

  function parseInfo(line) {
    const m = /depth (\d+).*?score (cp|mate) (-?\d+).*?nodes (\d+).*?pv (.+)$/.exec(line);
    if (!m) return null;
    return { depth: +m[1], kind: m[2], value: +m[3], nodes: +m[4], pv: m[5].trim().split(/\s+/) };
  }

  // ---------------------------------------------------------------------------
  // Estado de la partida
  const state = {
    startFen: StartFEN,
    pos: new Position(StartFEN),
    history: [],            // [{ move, uci, san }]
    selected: -1,
    targets: new Map(),     // casilla destino -> jugadas legales
    hint: null,
    thinking: false,
    gameId: 0,
    over: null,
    showLabels: true
  };
  const pieceEls = new Map();   // casilla -> <img>

  const humanPlays = c => {
    const mode = els.mode.value;
    return mode === 'both' || (mode === 'w' && c === WHITE) || (mode === 'b' && c === BLACK);
  };
  const engineTurn = () => !state.over && !humanPlays(state.pos.sideToMove);
  const canInteract = () => !state.over && !state.thinking && humanPlays(state.pos.sideToMove);

  // ---------------------------------------------------------------------------
  // Construcción del suelo: casillas, numeración y marcadores de destino
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const squareEls = [];
  function buildFloor() {
    floor.innerHTML = '';
    floor.setAttribute('viewBox', `0 0 ${IMG_W} ${IMG_H}`);
    // Se dibujan de atrás hacia delante para que el foco no quede tapado
    const order = [...Array(64).keys()].sort((a, b) => center(a).y - center(b).y);
    for (const s of order) {
      const c = center(s);
      const g = document.createElementNS(SVG_NS, 'g');
      g.classList.add('sq', (fileOf(s) + rankOf(s)) % 2 === 0 ? 'light' : 'dark');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'gridcell');
      g.dataset.square = s;

      const cell = document.createElementNS(SVG_NS, 'polygon');
      cell.classList.add('cell');
      cell.setAttribute('points', polygonPoints(s));

      const dot = document.createElementNS(SVG_NS, 'ellipse');
      dot.classList.add('dot');
      dot.setAttribute('cx', c.x); dot.setAttribute('cy', c.y);
      dot.setAttribute('rx', 17); dot.setAttribute('ry', 17 * FLOOR_SQUASH);

      // Numeración alfanumérica "tumbada" sobre el suelo, en la punta inferior de la casilla
      const label = document.createElementNS(SVG_NS, 'text');
      label.classList.add('label');
      label.setAttribute('transform', `translate(${c.x} ${c.y + FILE_VEC.y * 0.62}) scale(1 ${FLOOR_SQUASH.toFixed(4)})`);
      label.textContent = squareLabel(s);

      g.append(cell, dot, label);
      g.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateSquare(s); }
      });
      g.addEventListener('focus', () => showCoords(s));
      floor.appendChild(g);
      squareEls[s] = g;
    }
    // Coordenadas del borde en dorado, encima de las de la imagen (que son oscuras)
    for (let i = 0; i < 8; i++) {
      for (const [p, text, dx] of [[point(0, i + 0.5), String(i + 1), -0.42], [point(i + 0.5, 0), "ABCDEFGH"[i], 0.42]]) {
        const t = document.createElementNS(SVG_NS, "text");
        t.classList.add("edge");
        t.setAttribute("x", p.x + dx * FILE_VEC.x); t.setAttribute("y", p.y - 0.27 * FILE_VEC.y);
        t.textContent = text;
        floor.appendChild(t);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Piezas: sincroniza las imágenes con la posición, animando las que se mueven
  function placePiece(img, s) {
    const c = center(s);
    img.style.left = `${(c.x / IMG_W) * 100}%`;
    img.style.top = `${((c.y + BASE_OFFSET) / IMG_H) * 100}%`;
    img.style.zIndex = String(10 + Math.round(c.y));
    img.dataset.square = s;
  }

  function createPiece(pc, s) {
    const img = document.createElement('img');
    img.className = 'piece';
    img.draggable = false;
    img.src = pieceSrc(pc);
    img.dataset.piece = pc;
    img.alt = pieceName(pc);
    img.style.height = `${(pieceHeight(pc) / IMG_H) * 100}%`;
    placePiece(img, s);
    piecesLayer.appendChild(img);
    return img;
  }

  function removePiece(img) {
    img.classList.add('leaving');
    setTimeout(() => img.remove(), 260);
  }

  // moved: pares [origen, destino] de las piezas que se desplazan (para animarlas)
  function syncPieces(moved = []) {
    const old = new Map(pieceEls);
    pieceEls.clear();
    const carried = new Map();
    for (const [from, to] of moved) {
      const img = old.get(from);
      if (!img) continue;
      old.delete(from);
      carried.set(to, img);
    }
    const board = state.pos.board;
    for (let s = 0; s < 64; s++) {
      const pc = board[s];
      if (!pc) continue;
      let img = carried.get(s);
      if (img) { carried.delete(s); if (old.get(s)) { removePiece(old.get(s)); old.delete(s); } }
      else if (old.get(s) && +old.get(s).dataset.piece === pc) { img = old.get(s); old.delete(s); }
      if (img && +img.dataset.piece !== pc) {   // coronación
        img.src = pieceSrc(pc); img.dataset.piece = pc; img.alt = pieceName(pc);
        img.style.height = `${(pieceHeight(pc) / IMG_H) * 100}%`;
      }
      if (!img) img = createPiece(pc, s);
      placePiece(img, s);
      pieceEls.set(s, img);
    }
    for (const img of old.values()) removePiece(img);
    for (const img of carried.values()) removePiece(img);
    const active = canInteract();
    for (const [s, img] of pieceEls) img.classList.toggle('inactive', !(active && colorOf(board[s]) === state.pos.sideToMove));
  }

  // Pares origen/destino que produce una jugada (el enroque mueve rey y torre)
  function movedPairs(m, us) {
    const from = Move.from(m), to = Move.to(m);
    if (Move.type(m) !== CASTLING) return [[from, to]];
    const kingSide = to > from;
    return [[from, relativeSquare(us, kingSide ? 6 : 2)], [to, relativeSquare(us, kingSide ? 5 : 3)]];
  }

  // Casilla que ve el usuario como destino (en el enroque, la del rey: g1/c1)
  function displayTarget(m) {
    if (Move.type(m) !== CASTLING) return Move.to(m);
    const from = Move.from(m);
    return makeSquare(Move.to(m) > from ? 6 : 2, rankOf(from));
  }

  // ---------------------------------------------------------------------------
  // Render de casillas, estado y paneles
  function renderSquares() {
    const pos = state.pos;
    const last = state.history.length ? state.history[state.history.length - 1].move : Move.NONE;
    const lastSquares = last ? movedPairs(last, pos.sideToMove ^ 1).flat() : [];
    const checkSq = pos.inCheck() ? pos.kingSq[pos.sideToMove] : -1;
    for (let s = 0; s < 64; s++) {
      const g = squareEls[s];
      const isTarget = state.targets.has(s);
      g.classList.toggle('selected', s === state.selected);
      g.classList.toggle('last', lastSquares.includes(s));
      g.classList.toggle('target', isTarget);
      g.classList.toggle('capture', isTarget && !!pos.board[s] && colorOf(pos.board[s]) !== pos.sideToMove);
      g.classList.toggle('check', s === checkSq);
      g.classList.toggle('hint', !!state.hint && (s === state.hint.from || s === state.hint.to));
      const pc = pos.board[s];
      g.setAttribute('aria-label', `Casilla ${squareLabel(s)}${pc ? ', ' + pieceName(pc) : ', vacía'}${isTarget ? ', destino posible' : ''}`);
    }
    els.selected.textContent = state.selected >= 0 ? `${squareLabel(state.selected)} · ${pieceName(pos.board[state.selected])}` : 'Ninguna';
  }

  function renderStatus() {
    const pos = state.pos, us = pos.sideToMove;
    els.turnPill.dataset.side = us === WHITE ? 'w' : 'b';
    els.turnPill.classList.toggle('thinking', state.thinking);
    let text, alert = false;
    if (state.over) { text = state.over.title; alert = true; }
    else if (state.thinking) text = `Kraken piensa con las ${sideName(us)}…`;
    else {
      text = `Juegan las ${sideName(us)}`;
      if (pos.inCheck()) { text += ' · ¡Jaque!'; alert = true; }
      else if (state.hint) text += ` · Pista: ${state.hint.san}`;
    }
    els.turnText.textContent = state.over ? 'Partida terminada' : state.thinking ? 'Kraken piensa…' : `Juegan las ${sideName(us)}`;
    els.status.textContent = text;
    els.status.classList.toggle('alert', alert);

    if (state.over) {
      els.banner.hidden = false;
      els.banner.innerHTML = '';
      els.banner.append(state.over.title);
      const small = document.createElement('small');
      small.textContent = state.over.detail;
      els.banner.append(small);
    } else els.banner.hidden = true;

    els.btnUndo.disabled = !state.history.length || state.thinking;
    els.btnHint.disabled = !!state.over || state.thinking || !humanPlays(us);
  }

  function renderMoves() {
    const box = els.moves;
    box.innerHTML = '';
    if (!state.history.length) {
      const span = document.createElement('span');
      span.className = 'empty';
      span.textContent = 'Aún no hay jugadas.';
      box.append(span);
      return;
    }
    const startBlack = new Position(state.startFen).sideToMove === BLACK;
    const firstNumber = parseInt(state.startFen.split(' ')[5], 10) || 1;
    const cells = startBlack ? [null, ...state.history] : state.history;
    for (let i = 0; i < cells.length; i += 2) {
      const n = document.createElement('span');
      n.className = 'n';
      n.textContent = `${firstNumber + i / 2}.`;
      box.append(n);
      for (const entry of [cells[i], cells[i + 1]]) {
        const m = document.createElement('span');
        m.className = 'm';
        m.textContent = entry ? entry.san : (entry === null ? '…' : '');
        if (entry && entry === state.history[state.history.length - 1]) m.classList.add('current');
        box.append(m);
      }
    }
    box.scrollTop = box.scrollHeight;
  }

  function renderCaptured() {
    const lost = { [WHITE]: [], [BLACK]: [] };
    for (const st of state.pos.states) if (st.captured) lost[colorOf(st.captured)].push(st.captured);
    const order = pc => [QUEEN, ROOK, BISHOP, KNIGHT, PAWN].indexOf(typeOf(pc));
    for (const [c, box] of [[BLACK, els.capturedWhite], [WHITE, els.capturedBlack]]) {
      box.innerHTML = '';
      for (const pc of lost[c].sort((a, b) => order(a) - order(b))) {
        const img = document.createElement('img');
        img.src = pieceSrc(pc);
        img.alt = pieceName(pc);
        img.title = `${pieceName(pc)} capturado`;
        box.append(img);
      }
    }
  }

  function render(moved) {
    syncPieces(moved);
    renderSquares();
    renderStatus();
    renderMoves();
    renderCaptured();
    els.fen.value = state.pos.fen();
  }

  // ---------------------------------------------------------------------------
  // Evaluación (siempre mostrada desde el punto de vista de las blancas)
  function showEval(info, sideToMove) {
    if (!info) return;
    const sign = sideToMove === WHITE ? 1 : -1;
    let text, whiteShare;
    if (info.kind === 'mate') {
      const n = info.value * sign;
      text = `${n > 0 ? '+' : '-'}M${Math.abs(info.value)}`;
      whiteShare = n > 0 ? 100 : 0;
    } else {
      const cp = info.value * sign;
      text = `${cp >= 0 ? '+' : ''}${(cp / 100).toFixed(2)}`;
      whiteShare = 50 + 50 * (2 / (1 + Math.exp(-cp / 400)) - 1);
    }
    els.evalScore.textContent = text;
    els.evalBar.style.width = `${Math.max(3, Math.min(97, whiteShare))}%`;
    els.evalMeta.textContent = `profundidad ${info.depth} · ${info.nodes.toLocaleString('es')} nodos`;
    els.evalPv.textContent = info.pv ? `Variante: ${pvToSan(info.pv)}` : '';
  }

  function pvToSan(pv) {
    const pos = state.pos.clone(), out = [];
    for (const uci of pv.slice(0, 8)) {
      const m = parseUciMove(pos, uci);
      if (!m) break;
      out.push(moveToSan(pos, m));
      pos.doMove(m);
    }
    return out.join(' ');
  }

  // ---------------------------------------------------------------------------
  // Jugar una jugada (humano o motor)
  function commitMove(m, { animate = true } = {}) {
    const pos = state.pos, us = pos.sideToMove;
    const san = moveToSan(pos, m);
    const moved = animate ? movedPairs(m, us) : movedPairs(m, us).map(([, to]) => [to, to]);
    if (!animate) {
      // La pieza arrastrada ya está en su destino: se reubica sin transición
      const img = pieceEls.get(Move.from(m));
      if (img) { pieceEls.delete(Move.from(m)); if (pieceEls.has(moved[0][0])) removePiece(pieceEls.get(moved[0][0])); pieceEls.set(moved[0][0], img); }
      if (Move.type(m) === CASTLING) { const rook = pieceEls.get(Move.to(m)); if (rook) { pieceEls.delete(Move.to(m)); pieceEls.set(moved[1][0], rook); } }
    }
    pos.doMove(m);
    state.history.push({ move: m, uci: moveToUci(m), san });
    state.selected = -1; state.targets.clear(); state.hint = null;
    state.over = gameResult();
    render(animate ? movedPairs(m, us) : []);
    scheduleEngine();
  }

  function gameResult() {
    const pos = state.pos;
    if (!generate(pos, LEGAL).length) {
      if (pos.inCheck()) {
        const winner = sideName(pos.sideToMove ^ 1);
        return { title: `Jaque mate · ganan las ${winner}`, detail: `${winner === 'blancas' ? '1-0' : '0-1'}` };
      }
      return { title: 'Tablas por ahogado', detail: '½-½ · el rey no tiene jugadas legales' };
    }
    if (pos.insufficientMaterial()) return { title: 'Tablas', detail: '½-½ · material insuficiente para dar mate' };
    if (pos.rule50 >= 100) return { title: 'Tablas', detail: '½-½ · regla de las 50 jugadas' };
    if (pos.repetitionCount() >= 2) return { title: 'Tablas', detail: '½-½ · triple repetición' };
    return null;
  }

  // ---------------------------------------------------------------------------
  // Motor
  const engine = new EngineClient(logUci);
  engine.send('uci');
  engine.send('isready');

  function skillCmd(level = +els.skill.value) { return `setoption name Skill Level value ${level}`; }
  const thinkTime = () => 250 + (+els.skill.value) * 55;   // 250 ms (nivel 0) ... 1350 ms (nivel 20)
  const positionCmd = () => `position ${state.startFen === StartFEN ? 'startpos' : 'fen ' + state.startFen}${state.history.length ? ' moves ' + state.history.map(h => h.uci).join(' ') : ''}`;

  function scheduleEngine() {
    if (!engineTurn() || state.thinking) return;
    const id = state.gameId, side = state.pos.sideToMove;
    state.thinking = true;
    renderStatus();
    syncPieces();
    engine.send(skillCmd());
    engine.think(positionCmd(), `go movetime ${thinkTime()}`, info => showEval(info, side)).then(({ bestmove, info }) => {
      if (id !== state.gameId) return;
      state.thinking = false;
      showEval(info, side);
      const m = parseUciMove(state.pos, bestmove || '');
      if (m) setTimeout(() => { if (id === state.gameId) commitMove(m); }, 120);
      else render();
    });
  }

  function requestHint() {
    if (state.thinking || state.over) return;
    const id = state.gameId, side = state.pos.sideToMove;
    state.thinking = true;
    renderStatus();
    syncPieces();
    engine.send(skillCmd(20));
    engine.think(positionCmd(), 'go movetime 900', info => showEval(info, side)).then(({ bestmove, info }) => {
      engine.send(skillCmd());
      if (id !== state.gameId) return;
      state.thinking = false;
      showEval(info, side);
      const m = parseUciMove(state.pos, bestmove || '');
      state.hint = m ? { from: Move.from(m), to: displayTarget(m), san: moveToSan(state.pos, m) } : null;
      render();
    });
  }

  function logUci(line, isInput) {
    const box = els.uciLog;
    const div = document.createElement('div');
    if (isInput) div.className = 'in';
    div.textContent = isInput ? `> ${line}` : line;
    box.append(div);
    while (box.childElementCount > 400) box.firstChild.remove();
    box.scrollTop = box.scrollHeight;
  }

  // ---------------------------------------------------------------------------
  // Selección y movimientos
  function select(s) {
    state.selected = s;
    state.targets.clear();
    for (const m of generate(state.pos, LEGAL)) {
      if (Move.from(m) !== s) continue;
      const t = displayTarget(m);
      if (!state.targets.has(t)) state.targets.set(t, []);
      state.targets.get(t).push(m);
      // Como en Stockfish, el enroque también se acepta soltando el rey sobre su torre
      if (Move.type(m) === CASTLING) state.targets.set(Move.to(m), [m]);
    }
    renderSquares();
  }

  function clearSelection() {
    state.selected = -1;
    state.targets.clear();
    renderSquares();
  }

  const ownPieceOn = s => s >= 0 && state.pos.board[s] && colorOf(state.pos.board[s]) === state.pos.sideToMove;

  async function tryMoveTo(s, { animate = true } = {}) {
    const moves = state.targets.get(s);
    if (!moves) return false;
    let m = moves[0];
    if (moves.length > 1 && Move.type(m) === PROMOTION) {
      const pt = await choosePromotion(state.pos.sideToMove);
      if (!pt) { placeBack(); return false; }
      m = moves.find(x => Move.promotionType(x) === pt) || m;
    }
    commitMove(m, { animate });
    return true;
  }

  // Clic / Enter sobre una casilla
  function activateSquare(s) {
    showCoords(s);
    if (!canInteract()) return;
    if (state.selected >= 0 && state.targets.has(s)) { tryMoveTo(s); return; }
    if (ownPieceOn(s) && s !== state.selected) { select(s); return; }
    clearSelection();
  }

  function placeBack() {
    for (const [s, img] of pieceEls) { img.classList.remove('dragging'); placePiece(img, s); }
  }

  function choosePromotion(color) {
    return new Promise(resolve => {
      const box = els.promoOptions;
      box.innerHTML = '';
      const close = pt => { els.promo.hidden = true; document.removeEventListener('keydown', onKey); resolve(pt); };
      const onKey = e => { if (e.key === 'Escape') close(null); };
      for (const pt of [QUEEN, ROOK, BISHOP, KNIGHT]) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const pc = makePiece(color, pt);
        btn.title = PIECE_NAME[pt];
        btn.setAttribute('aria-label', PIECE_NAME[pt]);
        const img = document.createElement('img');
        img.src = pieceSrc(pc); img.alt = '';
        btn.append(img);
        btn.addEventListener('click', () => close(pt));
        box.append(btn);
      }
      els.promo.hidden = false;
      document.addEventListener('keydown', onKey);
      box.firstChild.focus();
    });
  }

  // ---------------------------------------------------------------------------
  // Puntero: clic y arrastre sobre el tablero
  function imagePoint(e) {
    const rect = boardEl.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * IMG_W, y: ((e.clientY - rect.top) / rect.height) * IMG_H };
  }
  function squareFromEvent(e) {
    const piece = e.target.closest && e.target.closest('.piece');
    if (piece && !piece.classList.contains('leaving')) return +piece.dataset.square;
    const p = imagePoint(e);
    return squareAtImagePoint(p.x, p.y);
  }
  function showCoords(s) {
    for (const g of floor.querySelectorAll('.sq.hover')) g.classList.remove('hover');
    if (s < 0) { els.coords.textContent = 'Casilla: -'; return; }
    squareEls[s].classList.add('hover');
    const pc = state.pos.board[s];
    els.coords.textContent = `Casilla: ${squareLabel(s)}${pc ? ' · ' + pieceName(pc) : ''}`;
  }

  let drag = null;
  boardEl.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !els.promo.hidden) return;
    const s = squareFromEvent(e);
    if (s < 0) { clearSelection(); return; }
    if (canInteract() && ownPieceOn(s)) {
      const wasSelected = s === state.selected;
      if (!wasSelected) select(s);
      drag = { wasSelected, from: s, img: pieceEls.get(s), startX: e.clientX, startY: e.clientY, active: false, pointerId: e.pointerId };
      boardEl.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    activateSquare(s);
  });

  boardEl.addEventListener('pointermove', e => {
    if (!drag) {
      if (e.pointerType === 'mouse') { const p = imagePoint(e); showCoords(squareAtImagePoint(p.x, p.y)); }
      return;
    }
    if (!drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) {
      drag.active = true;
      drag.img.classList.add('dragging');
    }
    if (!drag.active) return;
    const p = imagePoint(e);
    drag.img.style.left = `${(p.x / IMG_W) * 100}%`;
    drag.img.style.top = `${((p.y + BASE_OFFSET) / IMG_H) * 100}%`;
    showCoords(squareAtImagePoint(p.x, p.y));
  });

  function endDrag(e, cancelled) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (boardEl.hasPointerCapture(d.pointerId)) boardEl.releasePointerCapture(d.pointerId);
    if (!d.active) {
      // Fue un clic: si ya estaba seleccionada, se deselecciona
      if (d.wasSelected) clearSelection();
      return;
    }
    d.img.classList.remove('dragging');
    const p = imagePoint(e);
    const s = cancelled ? -1 : squareAtImagePoint(p.x, p.y);
    if (s >= 0 && state.targets.has(s)) {
      placePiece(d.img, s === displayTarget(state.targets.get(s)[0]) ? s : displayTarget(state.targets.get(s)[0]));
      tryMoveTo(s, { animate: false });
    } else {
      placePiece(d.img, d.from);
    }
  }
  boardEl.addEventListener('pointerup', e => endDrag(e, false));
  boardEl.addEventListener('pointercancel', e => endDrag(e, true));
  boardEl.addEventListener('pointerleave', e => { if (!drag && e.pointerType === 'mouse') showCoords(-1); });

  // ---------------------------------------------------------------------------
  // Controles
  function newGame(fen = StartFEN) {
    state.gameId++;
    state.startFen = fen;
    state.pos = new Position(fen);
    state.history = [];
    state.selected = -1; state.targets.clear(); state.hint = null;
    state.thinking = false;
    state.over = gameResult();
    els.evalScore.textContent = '0.00';
    els.evalMeta.textContent = 'Esperando análisis';
    els.evalBar.style.width = '50%';
    els.evalPv.textContent = '';
    engine.send('ucinewgame');
    render();
    scheduleEngine();
  }

  function undo() {
    if (!state.history.length || state.thinking) return;
    state.gameId++;
    // Contra el motor se deshace hasta volver al turno del jugador humano
    do {
      const { move } = state.history.pop();
      const us = state.pos.sideToMove ^ 1;
      state.pos.undoMove();
      syncPieces(movedPairs(move, us).map(([a, b]) => [b, a]));
    } while (state.history.length && !humanPlays(state.pos.sideToMove));
    state.selected = -1; state.targets.clear(); state.hint = null; state.over = null;
    render();
    scheduleEngine();
  }

  els.btnNew.addEventListener('click', () => newGame());
  els.btnUndo.addEventListener('click', undo);
  els.btnHint.addEventListener('click', requestHint);
  els.mode.addEventListener('change', () => { clearSelection(); render(); scheduleEngine(); });
  els.skill.addEventListener('input', () => { els.skillValue.textContent = els.skill.value; });
  els.skill.addEventListener('change', () => engine.send(skillCmd()));
  els.toggleLabels.addEventListener('change', () => floor.classList.toggle('hide-labels', !els.toggleLabels.checked));

  els.btnCopy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(state.pos.fen()); els.fenToast.textContent = 'FEN copiado.'; }
    catch { els.fen.select(); els.fenToast.textContent = 'Selecciona y copia el texto (Ctrl+C).'; }
  });
  els.btnLoad.addEventListener('click', () => {
    try {
      const fen = els.fen.value.trim();
      new Position(fen);
      newGame(fen);
      els.fenToast.style.color = '';
      els.fenToast.textContent = 'Posición cargada.';
    } catch (err) {
      els.fenToast.style.color = 'var(--danger)';
      els.fenToast.textContent = `FEN no válido: ${err.message}`;
    }
  });

  els.uciForm.addEventListener('submit', e => {
    e.preventDefault();
    const cmd = els.uciInput.value.trim();
    if (!cmd) return;
    els.uciInput.value = '';
    if (/^go\b/.test(cmd) && !/depth|movetime/.test(cmd)) engine.send(`${cmd} movetime 1000`);
    else engine.send(cmd);
  });

  // Recuerda la preferencia de numeración de casillas
  try {
    if (localStorage.getItem('tablero.labels') === '0') { els.toggleLabels.checked = false; floor.classList.add('hide-labels'); }
    els.toggleLabels.addEventListener('change', () => { try { localStorage.setItem('tablero.labels', els.toggleLabels.checked ? '1' : '0'); } catch (err) { /* sin almacenamiento */ } });
  } catch (err) { /* sin almacenamiento */ }

  // ---------------------------------------------------------------------------
  // Selector de estilo (barra lateral)
  const boardImg = boardEl.querySelector('.board-image');

  // Encaja el recorte del tablero en el recuadro de 600 x 600 px, centrado
  function fitBoard() {
    const r = boardStyle.recorte || { x: 0, y: 0, w: IMG_W, h: IMG_H };
    const k = Math.min(VIEWPORT / r.w, VIEWPORT / r.h);
    boardEl.style.width = `${IMG_W * k}px`;
    boardEl.style.left = `${(VIEWPORT - r.w * k) / 2 - r.x * k}px`;
    boardEl.style.top = `${(VIEWPORT - r.h * k) / 2 - r.y * k + BOARD_SHIFT_Y}px`;
  }

  function applyBoardStyle(id) {
    boardStyle = ESTILOS.tableros.find(t => t.id === id) || ESTILOS.tableros[0];
    boardImg.src = boardStyle.imagen;
    applyGeometry();
    fitBoard();
    buildFloor();
    for (const [s, img] of pieceEls) { img.style.height = `${(pieceHeight(+img.dataset.piece) / IMG_H) * 100}%`; placePiece(img, s); }
    renderSquares();
  }

  function applyPieceSet(id) {
    pieceSet = ESTILOS.piezas.find(p => p.id === id) || ESTILOS.piezas[0];
    applyGeometry();
    for (const [s, img] of pieceEls) {
      const pc = +img.dataset.piece;
      img.src = pieceSrc(pc);
      img.style.height = `${(pieceHeight(pc) / IMG_H) * 100}%`;
      placePiece(img, s);
    }
    renderCaptured();
  }

  function fillSelect(select, list, current) {
    select.innerHTML = '';
    for (const item of list) select.add(new Option(item.nombre, item.id, false, item.id === current));
  }

  const savedStyle = key => { try { return localStorage.getItem(key); } catch (err) { return null; } };
  const saveStyle = (key, value) => { try { localStorage.setItem(key, value); } catch (err) { /* sin almacenamiento */ } };
  const boardSelect = $('board-style'), pieceSelect = $('piece-style');
  boardStyle = ESTILOS.tableros.find(t => t.id === savedStyle('tablero.estilo')) || boardStyle;
  pieceSet = ESTILOS.piezas.find(p => p.id === savedStyle('tablero.piezas')) || pieceSet;
  fillSelect(boardSelect, ESTILOS.tableros, boardStyle.id);
  fillSelect(pieceSelect, ESTILOS.piezas, pieceSet.id);
  boardSelect.addEventListener('change', () => { applyBoardStyle(boardSelect.value); saveStyle('tablero.estilo', boardSelect.value); });
  pieceSelect.addEventListener('change', () => { applyPieceSet(pieceSelect.value); saveStyle('tablero.piezas', pieceSelect.value); });

  boardImg.src = boardStyle.imagen;
  applyGeometry();
  fitBoard();
  buildFloor();
  engine.send(skillCmd());
  newGame();
})();
