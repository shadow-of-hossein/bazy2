/* ═══════════════════════════════════════════════════════════
   ___کد شطرنج___ (JS)
   ═══════════════════════════════════════════════════════════ */
function parseFen(fen) {
  return fen.split('/').map(row => {
    const out = [];
    for (const ch of row) { if (/\d/.test(ch)) for (let i=0; i<+ch; i++) out.push(null); else out.push(ch); }
    return out;
  });
}
function isWhitePiece(ch) { return ch && ch===ch.toUpperCase() && /[A-Z]/.test(ch); }

function continueChessSetup() {
  state.settings = { ...state.settings,
    playersN: parseInt(document.getElementById('chessPlayersN').value),
    mapType: document.getElementById('chessMapType').value,
    pieceColor: document.getElementById('chessPieceColor').value,
    oppColor: document.getElementById('chessOppColor').value,
    mapLight: document.getElementById('chessMapLight').value,
    mapDark: document.getElementById('chessMapDark').value,
    bgColor: document.getElementById('chessBg').value,
    useTimer: document.getElementById('chessUseTimer').checked,
    timer: Math.max(1, Math.min(60, parseInt(document.getElementById('chessTime').value)||5)),
    bots: Math.max(0, Math.min(3, parseInt(document.getElementById('chessBots').value)||0)),
    gridSize: 8,
  };
  applyBackground(state.settings.bgColor);
  startChessSingle();
}
function startChessSingle() {
  state.chessBoard = parseFen(START_FEN);
  state.chessTurn = 'w'; state.chessSelected = null; state.chessEmojiOn = null;
  state.chessGameEnded = false;
  state.chessClock = state.settings.useTimer ? state.settings.timer*60 : -1;
  state.chessRunning = true; state.setupTarget = 'single';
  const botsText = state.settings.bots > 0 ? ` vs ${state.settings.bots} AI` : ' vs AI';
  document.getElementById('chessPlayerName').textContent = state.myName + botsText;
  renderChessBoard(); updateChessTurn(); goScreen('chessGameScreen');
  startChessTimer();
  updatePresence({doing:'playing', game:'chess'});
}
function startChessMulti() {
  state.chessBoard = parseFen(START_FEN);
  state.chessTurn = 'w'; state.chessSelected = null; state.chessEmojiOn = null;
  state.chessGameEnded = false;
  state.chessClock = state.settings.useTimer ? state.settings.timer*60 : -1;
  state.chessRunning = true;
  state.myChessColor = state.isHost ? 'w' : 'b';
  document.getElementById('chessPlayerName').textContent = state.myName + ' (' + (state.myChessColor==='w'?'سفید':'سیاه') + ')';
  renderChessBoard(); updateChessTurn(); goScreen('chessGameScreen');
  startChessTimer();
  if (state.isHost) sendChessState();
  updatePresence({doing:'playing', game:'chess'});
}
function startChessTimer() {
  if (state.chessTimerHandle) clearInterval(state.chessTimerHandle);
  const el = document.getElementById('chessTimerDisplay');
  if (!state.settings.useTimer) { el.textContent = '∞'; return; }
  el.textContent = fmtTime(state.chessClock);
  state.chessTimerHandle = setInterval(() => {
    if (!state.chessRunning) return;
    state.chessClock--;
    el.textContent = fmtTime(Math.max(0, state.chessClock));
    if (state.chessClock<=0) { clearInterval(state.chessTimerHandle); state.chessRunning = false; showResult('⏰ زمان تمام شد!'); }
  }, 1000);
}
function updateChessTurn() { const el = document.getElementById('chessTurnLabel'); if (el) el.textContent = 'نوبت: ' + (state.chessTurn==='w'?'سفید':'سیاه'); }
function renderChessBoard() {
  const el = document.getElementById('chessBoard'); if (!el) return;
  const board = state.chessBoard;
  el.style.gridTemplateColumns = 'repeat(8, 42px)'; el.innerHTML = '';
  const now = Date.now();
  const emote = state.chessEmote && state.chessEmote.until > now ? state.chessEmote : null;
  for (let y=0; y<8; y++) for (let x=0; x<8; x++) {
    const ch = board[y][x];
    const sq = document.createElement('div');
    sq.className = 'sq';
    const dark = (x+y)%2===1;
    sq.style.background = dark ? state.settings.mapDark : state.settings.mapLight;
    if (ch) {
      const isWhite = isWhitePiece(ch);
      const pieceColor = isWhite ? state.settings.pieceColor : state.settings.oppColor;
      const darkerColor = adjustColor(pieceColor, -0.35);
      sq.textContent = PIECES_SOLID[ch.toLowerCase()];
      sq.style.color = pieceColor;
      sq.style.webkitTextStroke = '1.5px ' + darkerColor;
    }
    if (state.chessSelected && state.chessSelected.x===x && state.chessSelected.y===y) sq.classList.add('sel');
    if (emote && emote.x === x && emote.y === y) {
      const ov = document.createElement('span'); ov.className = 'emoji-ov'; ov.textContent = emote.emoji; sq.appendChild(ov);
    }
    sq.onclick = () => onChessSquareClick(x, y);
    el.appendChild(sq);
  }
}
function chessPickEmote(emoji) {
  if (!EMOTES.includes(emoji)) return;
  state.chessPendingEmoji = emoji;
  showToast('روی مهره‌ی مورد نظر بزن', 'info');
}
function onChessSquareClick(x, y) {
  if (!state.chessRunning || state.chessGameEnded) return;
  if (state.setupTarget==='multi' && state.myChessColor !== state.chessTurn) return;
  if (state.chessPendingEmoji) {
    const emoji = state.chessPendingEmoji;
    state.chessEmote = {emoji, until: Date.now()+1500, x, y};
    state.chessPendingEmoji = null;
    const user = currentUser();
    if (state.setupTarget==='multi' && user) sendNetwork({type:'chessEmote', emoji, x, y});
    renderChessBoard();
    setTimeout(renderChessBoard, 1600);
    return;
  }
  const board = state.chessBoard;
  const ch = board[y][x];
  if (state.chessSelected) {
    const from = state.chessSelected;
    const src = board[from.y][from.x];
    if (src && isValidChessMove(board, from, {x,y}, src)) {
      board[y][x] = src; board[from.y][from.x] = null;
      state.chessTurn = state.chessTurn==='w' ? 'b' : 'w';
      if (state.setupTarget==='multi') sendChessState();
      updateChessTurn();
    }
    state.chessSelected = null;
  } else if (ch) {
    const chWhite = isWhitePiece(ch);
    if ((state.chessTurn==='w') === chWhite) state.chessSelected = {x, y};
  }
  renderChessBoard();
  if (state.setupTarget==='single' && state.chessTurn==='b' && state.chessRunning) setTimeout(() => aiChessMove(), 400);
}
function aiChessMove() {
  if (!state.chessRunning || state.chessTurn!=='b') return;
  const board = state.chessBoard; const moves = [];
  for (let y=0; y<8; y++) for (let x=0; x<8; x++) {
    const ch = board[y][x];
    if (!ch || isWhitePiece(ch)) continue;
    for (let ty=0; ty<8; ty++) for (let tx=0; tx<8; tx++) {
      const target = board[ty][tx];
      if (target && !isWhitePiece(target)) continue;
      if (isValidChessMove(board, {x,y}, {x:tx, y:ty}, ch)) moves.push({from:{x,y}, to:{x:tx, y:ty}});
    }
  }
  if (!moves.length) { state.chessRunning = false; showResult('🤝 مات! تو بردی'); return; }
  const m = moves[Math.floor(Math.random()*moves.length)];
  board[m.to.y][m.to.x] = board[m.from.y][m.from.x];
  board[m.from.y][m.from.x] = null;
  state.chessTurn = 'w'; updateChessTurn(); renderChessBoard();
}
function isValidChessMove(board, from, to, piece) {
  if (from.x===to.x && from.y===to.y) return false;
  const dr = to.y-from.y, dc = to.x-from.x;
  const type = piece.toLowerCase();
  const white = isWhitePiece(piece);
  const dir = white ? -1 : 1;
  const target = board[to.y][to.x];
  if (target && isWhitePiece(target)===white) return false;
  if (type==='p') {
    if (dc===0 && dr===dir && !target) return true;
    if (dc===0 && dr===2*dir) { const startRow = white?6:1; if (from.y===startRow && !board[from.y+dir][from.x] && !target) return true; }
    if (Math.abs(dc)===1 && dr===dir && target && isWhitePiece(target)!==white) return true;
    return false;
  }
  if (type==='r') return (dr===0||dc===0) && pathClear(board, from, to);
  if (type==='b') return Math.abs(dr)===Math.abs(dc) && pathClear(board, from, to);
  if (type==='q') return (dr===0||dc===0||Math.abs(dr)===Math.abs(dc)) && pathClear(board, from, to);
  if (type==='n') return (Math.abs(dr)===2 && Math.abs(dc)===1) || (Math.abs(dr)===1 && Math.abs(dc)===2);
  if (type==='k') return Math.abs(dr)<=1 && Math.abs(dc)<=1;
  return false;
}
function pathClear(board, from, to) {
  const dr = Math.sign(to.y-from.y), dc = Math.sign(to.x-from.x);
  let y = from.y+dr, x = from.x+dc;
  while (y!==to.y || x!==to.x) { if (board[y][x]) return false; y += dr; x += dc; }
  return true;
}
function sendChessState() {
  if (state.setupTarget!=='multi') return;
  const boardStr = state.chessBoard.map(row => row.map(c=>c||'.').join('')).join('/');
  sendNetwork({type:'chessState', board:boardStr, turn:state.chessTurn});
}
function applyChessState(data) {
  if (!data.board) return;
  state.chessBoard = data.board.split('/').map(r=>r.split('').map(c=>c==='.'?null:c));
  state.chessTurn = data.turn||'w'; updateChessTurn(); renderChessBoard();
}
function leaveChessGame() {
  state.chessRunning = false;
  if (state.chessTimerHandle) clearInterval(state.chessTimerHandle);
  cleanupNetwork();
  updatePresence({doing:'idle', game:null});
  goScreen('chessModeSelect');
}
