/* ═══════════════════════════════════════════════════════════
   ___کد مشترک___ (JS - scheduled reset + init)
   ═══════════════════════════════════════════════════════════ */
setInterval(() => {
  const scheduled = lsGet('royalScheduledReset', null);
  const lastReset = lsGet('royalLastReset', 0);
  if (scheduled && Date.now() >= scheduled.time && scheduled.time > lastReset) {
    lsSet('royalLastReset', scheduled.time);
    lsSet('royalScheduledReset', null);
    if (scheduled.type === 'full') {
      getHub.disconnect();
      const user = currentUser();
      if (user) {
        try { localStorage.removeItem(`gh-presence:${GLOBAL_CHANNEL}:${user.id}`); } catch {}
        if (state.roomChannel) try { localStorage.removeItem(`gh-presence:${state.roomChannel}:${user.id}`); } catch {}
      }
      if (state.isHost && state.roomCode) try { localStorage.removeItem('room:' + state.currentGame + ':' + state.roomCode); } catch {}
      state.roomChannel = null; state.roomCode = ''; state.isHost = false; state.isSpectator = false;
      if (state.screen === 'snakeGameScreen' || state.screen === 'chessGameScreen') { cleanupNetwork(); goScreen('gameLibrary'); }
      setTimeout(() => connectGlobal().catch(()=>{}), 500);
    } else connectGlobal().catch(()=>{});
  }
}, 3000);

document.addEventListener('DOMContentLoaded', () => {
  state.canvas = document.getElementById('snakeCanvas');
  state.ctx = state.canvas.getContext('2d');

  const saved = lsGet('royalPlayerName', '');
  if (saved) { state.myName = saved.slice(0,24); document.getElementById('playerNameInput').value = state.myName; }
  const savedPw = lsGet('royalAdminPw', null);
  if (savedPw) state.adminPw = savedPw;

  document.getElementById('playerNameInput').addEventListener('keydown', e => { if (e.key==='Enter') doLogin(); });
  document.getElementById('profileAccent').onchange = (e) => { document.documentElement.style.setProperty('--accent', e.target.value); lsSet('royalAccent', e.target.value); };
  document.getElementById('profileBg').onchange = (e) => { applyBackground(e.target.value); lsSet('royalBg', e.target.value); };
  document.getElementById('profileTheme').onchange = (e) => { lsSet('royalTheme', e.target.value); };
  document.getElementById('chatInput').addEventListener('keydown', e => { if (e.key==='Enter') sendChatMessage(); });
  document.getElementById('chessPlayersN').onchange = (e) => { document.getElementById('chessMapRow').classList.toggle('hidden', e.target.value!=='3'); };
  document.getElementById('lobbyColor').onchange = (e) => {
    state.myColor = e.target.value;
    if (state.roomChannel) {
      const user = currentUser();
      if (user) getHub.track(state.roomChannel, { id:user.id, name:user.name, color:state.myColor, isHost:state.isHost, isSpectator:state.isSpectator });
      if (state.isHost) broadcastLobby();
    }
  };

  const canvas = state.canvas;
  let touchStart = null;
  canvas.addEventListener('touchstart', e => { e.preventDefault(); const rect = canvas.getBoundingClientRect(); const t = e.touches[0]; touchStart = {x:t.clientX-rect.left, y:t.clientY-rect.top}; }, {passive:false});
  canvas.addEventListener('touchmove', e => {
    e.preventDefault(); if (!touchStart) return;
    const rect = canvas.getBoundingClientRect(); const t = e.touches[0];
    const cx = t.clientX-rect.left, cy = t.clientY-rect.top;
    const dx = cx-touchStart.x, dy = cy-touchStart.y;
    if (Math.abs(dx)<18 && Math.abs(dy)<18) return;
    const d = state.direction;
    if (Math.abs(dx)>Math.abs(dy)) { if (dx>0 && d!=='LEFT') state.nextDirection='RIGHT'; else if (dx<0 && d!=='RIGHT') state.nextDirection='LEFT'; }
    else { if (dy>0 && d!=='UP') state.nextDirection='DOWN'; else if (dy<0 && d!=='DOWN') state.nextDirection='UP'; }
    touchStart = {x:cx, y:cy};
  }, {passive:false});
  canvas.addEventListener('touchend', () => { touchStart=null; });

  window.addEventListener('resize', () => { if (state.screen==='snakeGameScreen' && state.canvas) { updateSnakeCanvasSize(); drawSnakeGame(); } });

  document.addEventListener('keydown', e => {
    if (state.screen!=='snakeGameScreen' || !state.gameActive) return;
    const d = state.direction;
    switch (e.key) {
      case 'ArrowUp': case 'w': case 'W': if (d!=='DOWN') state.nextDirection='UP'; e.preventDefault(); break;
      case 'ArrowDown': case 's': case 'S': if (d!=='UP') state.nextDirection='DOWN'; e.preventDefault(); break;
      case 'ArrowLeft': case 'a': case 'A': if (d!=='RIGHT') state.nextDirection='LEFT'; e.preventDefault(); break;
      case 'ArrowRight': case 'd': case 'D': if (d!=='LEFT') state.nextDirection='RIGHT'; e.preventDefault(); break;
    }
  });

  const user = currentUser();
  if (user) { state.myId = user.id; state.myName = user.name; connectGlobal().catch(()=>{}); goScreen('gameLibrary'); }
  else updateChatRibbonVisibility();
});
