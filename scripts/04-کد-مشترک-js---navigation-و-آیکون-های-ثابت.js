/* ═══════════════════════════════════════════════════════════
   ___کد مشترک___ (JS - navigation و آیکون‌های ثابت)
   ═══════════════════════════════════════════════════════════ */
function goScreen(name) {
  if (state.directoryRefresh) { clearInterval(state.directoryRefresh); state.directoryRefresh=null; }
  if (name==='multiMenu') {
    setTimeout(refreshPublicRooms, 50);
    state.directoryRefresh = setInterval(()=>{ if(state.screen==='multiMenu') refreshPublicRooms(); }, 1500);
  }
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  const el = document.getElementById(name);
  if (el) el.classList.add('active');
  state.screen = name;
  updateChatRibbonVisibility();
  updateResetIconVisibility();
  // Fullscreen پایدار: فقط در ورود خارج می‌شه
  if (name !== 'snakeGameScreen' && name !== 'chessGameScreen') {
    document.body.classList.remove('fullscreen-game');
  }
  if (name === 'nameSetup') tryExitFullscreen();
  if (name==='snakeSetup') syncSnakeSetupUI();
  if (name==='chessSetup') syncChessSetupUI();
  if (name==='pinPanelScreen') renderPinUsers();
  if (name==='chatScreen') setTimeout(scrollChatToBottom, 50);
}

function updateChatRibbonVisibility() {
  const ribbon = document.getElementById('chatRibbon');
  if (!ribbon) return;
  ribbon.style.display = (state.screen === 'nameSetup' || state.screen === 'chatScreen') ? 'none' : 'flex';
}
function updateResetIconVisibility() {
  const btn = document.getElementById('resetIcon');
  if (!btn) return;
  const showScreens = ['gameLibrary','snakeModeSelect','snakeSetup','chessModeSelect','chessSetup','multiMenu','hostSetup'];
  btn.classList.toggle('hidden', !showScreens.includes(state.screen));
}

function syncSnakeSetupUI() {
  populateSnakeColors();
  document.getElementById('snakeCustomColor').value = state.myColor;
  document.getElementById('snakeSpeed').value = state.settings.speed;
  document.getElementById('snakeWall').value = state.settings.wallMode;
  document.getElementById('snakeSelf').value = state.settings.selfCollision;
  document.getElementById('snakeDims').value = state.settings.gridSize;
  document.getElementById('snakeGrowth').value = state.settings.growthMode;
  document.getElementById('snakeFullscreen').checked = state.settings.displayMode === 'fullscreen';
  document.getElementById('snakeMapDark').value = state.settings.mapDark;
  document.getElementById('snakeMapLight').value = state.settings.mapLight;
  document.getElementById('snakeBg').value = state.settings.bgColor;
  document.getElementById('snakeTimer').value = state.settings.timer;
  document.getElementById('snakeBots').value = state.settings.bots;
}
function syncChessSetupUI() {
  document.getElementById('chessPlayersN').value = state.settings.playersN;
  document.getElementById('chessMapType').value = state.settings.mapType;
  document.getElementById('chessPieceColor').value = state.settings.pieceColor;
  document.getElementById('chessOppColor').value = state.settings.oppColor;
  document.getElementById('chessMapLight').value = state.settings.mapLight;
  document.getElementById('chessMapDark').value = state.settings.mapDark;
  document.getElementById('chessBg').value = state.settings.bgColor;
  document.getElementById('chessUseTimer').checked = state.settings.useTimer;
  document.getElementById('chessTime').value = state.settings.timer;
  document.getElementById('chessBots').value = state.settings.bots;
  document.getElementById('chessMapRow').classList.toggle('hidden', state.settings.playersN !== 3);
}
