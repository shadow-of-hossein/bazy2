/* ═══════════════════════════════════════════════════════════
   ___کد اتصال انلاین___
   ═══════════════════════════════════════════════════════════
   ChatGPT باید این بخش رو با پیاده‌سازی واقعی اتاق‌ها پر کنه.

   اینترفیس موردنیاز:
     roomChannelName(name) -> string
     getRoomPlayers() -> [{id, name, color, isHost, isSpectator}]
     sendNetwork(payload)
     refreshPublicRooms() -> Promise
     createRoom() -> Promise
     joinRoom(name) -> Promise
     watchRoom(name) -> Promise
     handleNetworkMessage(data)
     cleanupNetwork()
     enterLobby()
     broadcastLobby()
     updateLobbyUI()
     hostStartGame()
     leaveLobby()

   این توابع در ادامه پیاده‌سازی شده‌ن (mock).
   ChatGPT می‌تونه پیاده‌سازی رو عوض کنه ولی اینترفیس رو حفظ کنه.
   ═══════════════════════════════════════════════════════════ */

function roomChannelName(name) {
  const prefix = state.currentGame==='chess' ? 'chess-room:' : 'snake-room:';
  return prefix + name;
}
function getRoomPlayers() {
  if (!state.roomChannel) return [];
  return Object.values(getHub.getPresence(state.roomChannel)).filter(p=>p&&p.id);
}
function sendNetwork(payload) {
  if (!state.roomChannel) return;
  const user = currentUser(); if (!user) return;
  const packet = { ...payload, playerId: user.id, playerName: user.name, playerColor: state.myColor || '#4caf50', isHost: state.isHost, seq: ++state.outgoingSeq, sentAt: Date.now() };
  getHub.broadcast(state.roomChannel, packet);
}

async function refreshPublicRooms() {
  const box = document.getElementById('publicRooms'); if (!box) return;
  box.innerHTML = '<div class="status-badge wait">در حال دریافت...</div>';
  try {
    const rooms = [];
    for (let i=0; i<localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('room:')) {
        const r = lsGet(k, null);
        if (r && r.game===state.currentGame && Date.now()-r.createdAt < 600000) {
          const ch = roomChannelName(r.name);
          const players = getHub.getPresence(ch);
          if (Object.keys(players).length > 0) rooms.push(r);
        }
      }
    }
    state.directoryRooms = rooms;
    if (!rooms.length) { box.innerHTML = '<div class="status-badge">فعلاً اتاقی نیست؛ اولین اتاق رو بساز!</div>'; return; }
    box.innerHTML = rooms.map(r => {
      const safe = escapeHtml(r.name).replace(/'/g, '&#39;');
      return `<div class="room-row"><div class="info"><b>🏠 ${safe}</b><div class="detail">👥 ${r.playerCount||1}/${r.max} · ${r.status==='playing'?'در حال بازی':'در انتظار'}</div></div><div class="actions"><button class="primary" onclick="joinRoom('${safe}')">ورود</button><button class="secondary" onclick="watchRoom('${safe}')">تماشا</button></div></div>`;
    }).join('');
  } catch(e) { box.innerHTML = '<div class="status-badge err">'+escapeHtml(e.message)+'</div>'; }
}

async function createRoom() {
  const user = currentUser(); if (!user) return;
  const name = document.getElementById('hostRoomName').value.trim().normalize('NFC').replace(/\s+/g,' ').slice(0,40);
  if (!name) { setStatus('hostStatus','❌ نام اتاق را وارد کن','err'); return; }
  const max = Math.max(2, Math.min(8, parseInt(document.getElementById('hostRoomMax').value)||4));
  document.getElementById('hostCreateBtn').disabled = true;
  setStatus('hostStatus','⏳ در حال ساخت...','wait');
  try {
    const ch = roomChannelName(name);
    const existingPresence = getHub.getPresence(ch);
    const activeHost = Object.values(existingPresence).find(p => p.isHost);
    if (activeHost) throw new Error('این نام اتاق همین الان استفاده شده');
    const roomKey = 'room:' + state.currentGame + ':' + name;
    try { localStorage.removeItem(roomKey); } catch {}
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`gh-presence:${ch}:`)) try { localStorage.removeItem(k); } catch {}
    }
    state.roomCode = name; state.isHost = true; state.isSpectator = false;
    state.myColor = state.myColor || '#4caf50';
    state.roomChannel = ch;
    getHub.subscribe(ch, (payload) => handleNetworkMessage(payload));
    await getHub.connect(user.id);
    await getHub.track(ch, { id: user.id, name: user.name, color: state.myColor, isHost: true, isSpectator: false });
    lsSet(roomKey, { game: state.currentGame, name, max, owner: user.id, createdAt: Date.now(), playerCount: 1, status: 'waiting' });
    state.players = getRoomPlayers();
    setStatus('hostStatus','✅ اتاق ساخته شد','ok');
    setTimeout(()=>enterLobby(), 300);
  } catch(e) { setStatus('hostStatus','❌ '+e.message,'err'); }
  finally { document.getElementById('hostCreateBtn').disabled = false; }
}

async function joinRoom(name) {
  const user = currentUser(); if (!user) return;
  name = String(name||'').trim().normalize('NFC').slice(0,40);
  if (!name) { showToast('نام اتاق معتبر نیست', 'err'); return; }
  state.roomCode = name; state.isHost = false; state.isSpectator = false;
  state.myColor = COLORS[rand(1,7)];
  setStatus('publicRoomStatus','⏳ در حال ورود...','wait');
  try {
    const ch = roomChannelName(name);
    state.roomChannel = ch;
    getHub.subscribe(ch, (payload) => handleNetworkMessage(payload));
    await getHub.connect(user.id);
    await getHub.track(ch, { id: user.id, name: user.name, color: state.myColor, isHost: false, isSpectator: false });
    let players = getRoomPlayers();
    for (let i=0; i<20 && !players.some(p=>p.isHost); i++) { await new Promise(r=>setTimeout(r,200)); players = getRoomPlayers(); }
    if (!players.some(p=>p.isHost)) throw new Error('اتاقی با این نام پیدا نشد');
    state.players = players;
    setStatus('publicRoomStatus','✅ وارد شدی','ok');
    enterLobby();
    sendNetwork({type:'requestLobby'});
  } catch(e) { setStatus('publicRoomStatus','❌ '+e.message,'err'); }
}

async function watchRoom(name) {
  const user = currentUser(); if (!user) return;
  name = String(name||'').trim().normalize('NFC').slice(0,40);
  state.roomCode = name; state.isHost = false; state.isSpectator = true;
  state.myColor = '#888888';
  try {
    const ch = roomChannelName(name);
    state.roomChannel = ch;
    getHub.subscribe(ch, (payload) => handleNetworkMessage(payload));
    await getHub.connect(user.id);
    await getHub.track(ch, { id: user.id, name: user.name, color: '#888888', isHost: false, isSpectator: true });
    let players = getRoomPlayers();
    for (let i=0; i<20 && !players.some(p=>p.isHost); i++) { await new Promise(r=>setTimeout(r,200)); players = getRoomPlayers(); }
    if (!players.some(p=>p.isHost)) throw new Error('اتاق پیدا نشد');
    state.players = players;
    enterLobby();
    document.getElementById('lobbyWaitMsg').textContent = '👁️ در حال تماشا... منتظر شروع بازی';
    updatePresence({doing:'watching', game:state.currentGame, watch:name});
    sendNetwork({type:'requestSpectator'});
  } catch(e) { setStatus('publicRoomStatus','❌ '+e.message,'err'); }
}

function handleNetworkMessage(data) {
  const user = currentUser();
  if (!data || (user && data.playerId===user.id)) return;
  if (data.type==='lobby') {
    state.settings = data.settings || state.settings;
    state.features = data.features || state.features;
    state.players = getRoomPlayers();
    if (state.screen!=='lobby' && state.screen!=='powerSelect' && state.screen!=='snakeGameScreen' && state.screen!=='chessGameScreen') {
      goScreen('lobby');
      document.getElementById('lobbyRoomName').textContent = state.roomCode + (state.isSpectator?' (تماشا)':'');
      document.getElementById('hostSettingsPanel').classList.add('hidden');
      document.getElementById('lobbyStartBtn').classList.add('hidden');
      document.getElementById('lobbyWaitMsg').classList.remove('hidden');
    }
    updateLobbyUI();
  } else if (data.type==='requestLobby') {
    if (state.isHost) sendNetwork({ type:'lobby', players:getRoomPlayers(), settings:state.settings, features:state.features });
  } else if (data.type==='choosePower') {
    state.settings = data.settings || state.settings; state.features = data.features || state.features;
    state.selectedPower = null; state.selectedPowers = {};
    goScreen('powerSelect'); renderPowerChoices();
  } else if (data.type==='powerPick' && state.isHost) {
    acceptPowerPick(data.playerId, data.power);
  } else if (data.type==='powerPicks') {
    state.selectedPowers = data.picks || {}; renderPowerChoices();
  } else if (data.type==='powerTaken' && data.playerIdTarget===state.myId) {
    document.getElementById('powerSelectionStatus').textContent = 'این قدرت انتخاب شده';
    state.selectedPower = null; renderPowerChoices();
  } else if (data.type==='features') {
    if (!state.isHost) { state.features = data.features; renderFeaturesList(); }
  } else if (data.type==='start') {
    if (state.isHost) return;
    state.settings = data.settings; state.features = data.features;
    state.selectedPowers = data.powers || {};
    state.selectedPower = state.selectedPowers[state.myId] || null;
    applyBackground(state.settings.bgColor);
    if (state.currentGame==='snake') startSnakeGame();
    else startChessMulti();
  } else if (data.type==='state') { receiveSnakeState(data); }
  else if (data.type==='gameOver') { if (!state.gameEnded) handleRemoteGameOver(); }
  else if (data.type==='emote') {
    const rp = state.remotePlayers.find(p=>p.id===data.playerId);
    if (rp && EMOTES.includes(data.emoji)) { rp.emote = data.emoji; rp.emoteUntil = Date.now()+2200; }
  } else if (data.type==='iceBlast') {
    state.iceUntil = Date.now() + Math.min(8000, Math.max(1000, data.duration||4500));
    state.iceCasterId = data.casterId || data.playerId;
    state.iceRocket = { start: Date.now(), duration: 800, burstDuration: 400 };
  } else if (data.type==='bite') {
    const hasShield = state.shieldMoves>0 || isPowerActive('shield');
    if (data.victimId===state.myId && !hasShield) state.snake = state.snake.slice(0, Math.max(3, data.cutAt));
    const victim = state.remotePlayers.find(p=>p.id===data.victimId);
    if (victim && !victim.shieldActive) victim.snake = (victim.snake||[]).slice(0, Math.max(3, data.cutAt));
  } else if (data.type==='roomClosed') {
    showToast('میزبان اتاق را بست', 'err');
    cleanupNetwork(); goScreen('gameLibrary');
  } else if (data.type==='chessState') { applyChessState(data); }
  else if (data.type==='chessEmote') {
    state.chessEmote = {from: data.playerId, emoji: data.emoji, until: Date.now()+1500, x: data.x, y: data.y};
    if (state.screen==='chessGameScreen') { renderChessBoard(); setTimeout(renderChessBoard, 1600); }
  }
}

function cleanupNetwork() {
  if (state.renderFrame) cancelAnimationFrame(state.renderFrame);
  if (state.gameLoop) clearTimeout(state.gameLoop);
  if (state.timerInterval) clearInterval(state.timerInterval);
  if (state.chessTimerHandle) clearInterval(state.chessTimerHandle);
  state.gameActive = false; state.gameEnded = false; state.chessRunning = false;
  if (state.isHost && state.roomChannel) sendNetwork({type:'roomClosed'});
  if (state.roomChannel) { try { getHub.untrack(state.roomChannel); } catch {} state.roomChannel = null; }
  if (state.isHost && state.roomCode) try { localStorage.removeItem('room:' + state.currentGame + ':' + state.roomCode); } catch {}
  state.players = []; state.remotePlayers = []; state.isHost = false;
  state.roomCode = ''; state.isSpectator = false;
}

function enterLobby() {
  goScreen('lobby');
  document.getElementById('lobbyRoomName').textContent = state.roomCode + (state.isSpectator?' (تماشا)':'');
  document.getElementById('hostSettingsPanel').classList.toggle('hidden', !state.isHost);
  document.getElementById('clientRoomSettings').classList.toggle('hidden', state.isHost);
  document.getElementById('lobbyStartBtn').classList.toggle('hidden', !state.isHost);
  document.getElementById('lobbyWaitMsg').classList.toggle('hidden', state.isHost);

  if (state.isHost) {
    const panel = document.getElementById('hostSettingsContent');
    if (state.currentGame==='snake') {
      panel.innerHTML = `
        <div class="setting-row"><label>🎨 رنگ مپ تیره</label><input type="color" id="hostMapDark" value="${state.settings.mapDark}"></div>
        <div class="setting-row"><label>🎨 رنگ مپ روشن</label><input type="color" id="hostMapLight" value="${state.settings.mapLight}"></div>
        <div class="setting-row"><label>🐢 سرعت</label><select id="hostSpeed"><option value="400">خیلی آهسته</option><option value="200" selected>متوسط</option><option value="140">سریع</option><option value="95">خیلی سریع</option></select></div>
        <div class="setting-row"><label>📏 ابعاد</label><select id="hostGridSize"><option value="14">۱۴×۱۴</option><option value="20" selected>۲۰×۲۰</option><option value="28">۲۸×۲۸</option></select></div>
        <div class="setting-row"><label>🧱 برخورد دیوار</label><select id="hostWall"><option value="die" selected>می‌میری</option><option value="wrap">دور می‌زنی</option></select></div>
        <div class="setting-row"><label>🐍 برخورد خود</label><select id="hostSelf"><option value="die" selected>می‌میری</option><option value="pass">رد می‌شی</option></select></div>
        <div class="setting-row"><label>⏱️ زمان</label><input type="number" id="hostTimer" value="3" min="1" max="30"></div>
        <div class="setting-row"><label>🤖 ربات‌ها</label><input type="number" id="hostBots" value="0" min="0" max="5"></div>
        <button class="secondary" onclick="openSettings()" style="width:100%;margin:8px 0;">✨ قابلیت‌های ویژه</button>`;
      const bind = (id, key, tr) => { const el = document.getElementById(id); if (!el) return; el.onchange = e => { if (!state.isHost) return; state.settings[key] = tr ? tr(e.target.value) : e.target.value; broadcastLobby(); }; };
      bind('hostSpeed','speed',parseInt); bind('hostGridSize','gridSize',parseInt);
      bind('hostWall','wallMode'); bind('hostSelf','selfCollision');
      bind('hostTimer','timer',parseInt); bind('hostBots','bots', v=>Math.max(0,Math.min(5,parseInt(v)||0)));
      bind('hostMapDark','mapDark'); bind('hostMapLight','mapLight');
    } else {
      panel.innerHTML = `
        <div class="setting-row"><label>🎨 رنگ مهره من</label><input type="color" id="hostPieceColor" value="${state.settings.pieceColor}"></div>
        <div class="setting-row"><label>🎨 رنگ مهره حریف</label><input type="color" id="hostOppColor" value="${state.settings.oppColor}"></div>
        <div class="setting-row"><label>🎨 زمینه روشن</label><input type="color" id="hostMapLight" value="${state.settings.mapLight}"></div>
        <div class="setting-row"><label>🎨 زمینه تیره</label><input type="color" id="hostMapDark" value="${state.settings.mapDark}"></div>
        <div class="setting-row"><label>⏱️ تایمر</label><input type="checkbox" id="hostUseTimer" ${state.settings.useTimer?'checked':''}></div>
        <div class="setting-row"><label>⏱️ زمان</label><input type="number" id="hostChessTimer" value="${state.settings.timer}" min="1" max="60"></div>
        <div class="setting-row"><label>🤖 ربات‌ها</label><input type="number" id="hostBots" value="0" min="0" max="3"></div>`;
      const bind = (id, key, tr) => { const el = document.getElementById(id); if (!el) return; el.onchange = e => { if (!state.isHost) return; state.settings[key] = tr ? tr(e.target.value, e) : e.target.value; broadcastLobby(); }; };
      bind('hostPieceColor','pieceColor'); bind('hostOppColor','oppColor');
      bind('hostMapLight','mapLight'); bind('hostMapDark','mapDark');
      bind('hostUseTimer','useTimer', (v,e)=>e.target.checked);
      bind('hostChessTimer','timer', v=>Math.max(1,Math.min(60,parseInt(v)||5)));
      bind('hostBots','bots', v=>Math.max(0,Math.min(3,parseInt(v)||0)));
    }
  }
  document.getElementById('lobbyColor').value = state.myColor;
  updateLobbyUI();
  updatePresence({doing:'idle', game:state.currentGame});
}
function broadcastLobby() {
  state.players = getRoomPlayers();
  sendNetwork({type:'lobby', players:state.players, settings:state.settings, features:state.features});
  updateLobbyUI();
}
function updateLobbyUI() {
  const list = document.getElementById('lobbyPlayersList'); if (!list) return;
  state.players = getRoomPlayers();
  list.innerHTML = state.players.map(p => `<div class="player-item"><div class="player-dot" style="background:${p.color||'#4caf50'}"></div><span style="flex:1;font-weight:bold">${escapeHtml(p.name||'?')}${p.isHost?' 👑':''}${p.id===state.myId?' (تو)':''}${p.isSpectator?' 👁️':''}</span><span style="color:#aaa;font-size:.75rem">${p.isHost?'میزبان':p.isSpectator?'تماشاگر':'بازیکن'}</span></div>`).join('');
  if (state.isHost) {
    const btn = document.getElementById('lobbyStartBtn');
    const realPlayers = state.players.filter(p=>!p.isSpectator);
    btn.disabled = realPlayers.length < 2 && !(state.settings.bots>0);
    btn.textContent = (realPlayers.length < 2 && !(state.settings.bots>0)) ? '⏳ منتظر بازیکن دوم...' : '🔥 شروع بازی';
  }
  const clientBox = document.getElementById('clientRoomSettingsList');
  if (clientBox && !state.isHost) {
    const rows = state.currentGame==='snake' ? [
      ['سرعت', state.settings.speed], ['ابعاد', state.settings.gridSize+'×'+state.settings.gridSize],
      ['برخورد دیوار', state.settings.wallMode], ['برخورد خود', state.settings.selfCollision],
      ['زمان', state.settings.timer+' دقیقه'], ['ربات‌ها', state.settings.bots||0],
    ] : [
      ['تایمر', state.settings.useTimer ? state.settings.timer+' دقیقه' : 'بدون تایمر'],
      ['ربات‌ها', state.settings.bots||0],
    ];
    clientBox.innerHTML = rows.map(([k,v])=>`<div class="player-item"><span style="flex:1">${escapeHtml(k)}</span><b>${escapeHtml(String(v))}</b></div>`).join('');
  }
}
async function hostStartGame() {
  if (!state.isHost) return;
  const realPlayers = state.players.filter(p=>!p.isSpectator);
  if (realPlayers.length < 2 && !(state.settings.bots>0)) return;
  state.selectedPower = null; state.selectedPowers = {};
  goScreen('powerSelect'); renderPowerChoices();
  await sendNetwork({type:'choosePower', settings:state.settings, features:state.features});
}
function leaveLobby() { cleanupNetwork(); goScreen('multiMenu'); }
