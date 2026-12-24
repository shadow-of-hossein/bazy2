/* ═══════════════════════════════════════════════════════════
   ___کد مشترک___ (JS - mode selection, power select, features)
   ═══════════════════════════════════════════════════════════ */
function selectGameMode(game, mode) {
  state.currentGame = game; state.setupTarget = mode;
  if (mode==='multi') {
    goScreen('multiMenu');
    document.getElementById('multiMenuTitle').textContent = game==='chess' ? '🌐 شطرنج چندنفره' : '🌐 مار چندنفره';
    refreshPublicRooms();
  } else {
    if (game==='snake') goScreen('snakeSetup'); else goScreen('chessSetup');
  }
}
function renderFeaturesList() {
  const list = document.getElementById('featuresList'); list.innerHTML='';
  Object.entries(SNAKE_FEATURES).forEach(([key,f]) => {
    const div = document.createElement('div');
    div.className = 'feature-item';
    div.innerHTML = `<input type="checkbox" id="feat_${key}" ${state.features[key]?'checked':''}><div class="info"><div class="title">${f.title}</div><div class="desc">${f.desc}</div></div>`;
    div.querySelector('input').onchange = (e) => {
      state.features[key] = e.target.checked;
      if (state.isHost && state.roomChannel) sendNetwork({type:'features', features:state.features});
    };
    list.appendChild(div);
  });
}
function openSettings() {
  renderFeaturesList();
  document.getElementById('settingsModal').classList.add('active');
  const isClient = state.setupTarget==='multi' && !state.isHost && state.roomChannel;
  const lockMsg = document.getElementById('clientLockMsg');
  if (isClient) { lockMsg.classList.remove('hidden'); document.querySelectorAll('#featuresList input').forEach(i=>i.disabled=true); }
  else { lockMsg.classList.add('hidden'); document.querySelectorAll('#featuresList input').forEach(i=>i.disabled=false); }
}
function closeSettings() { document.getElementById('settingsModal').classList.remove('active'); }

function renderPowerChoices() {
  const wrap = document.getElementById('powerChoices'); if (!wrap) return;
  const powerSet = state.currentGame==='chess' ? CHESS_POWERS : SNAKE_POWERS;
  const mine = state.myId || 'single';
  const used = Object.entries(state.selectedPowers||{}).filter(([id])=>id!==mine).map(([,p])=>p);
  wrap.innerHTML = '';
  Object.entries(powerSet).forEach(([key, p]) => {
    const chosen = state.selectedPower===key;
    const locked = used.includes(key);
    const card = document.createElement('button');
    card.className = 'power-item' + (chosen?' picked':'') + (locked?' locked':'');
    card.disabled = locked;
    card.innerHTML = `<span class="emoji">${p.emoji}</span><span class="info"><b>${p.name}</b><small>${p.desc}</small></span>${locked?'🔒':chosen?'✓':''}`;
    card.onclick = () => { state.selectedPower = key; renderPowerChoices(); document.getElementById('confirmPowerBtn').disabled = false; };
    wrap.appendChild(card);
  });
  const status = document.getElementById('powerSelectionStatus');
  if (status) status.textContent = state.setupTarget==='multi'
    ? `قدرت انتخاب‌شده: ${Object.keys(state.selectedPowers||{}).length} از ${state.players.filter(p=>!p.isSpectator).length} بازیکن`
    : 'قدرتت رو انتخاب کن';
  const btn = document.getElementById('confirmPowerBtn');
  if (btn) btn.disabled = !state.selectedPower || (state.setupTarget==='multi' && !!state.selectedPowers[mine]);
}
function confirmPowerSelection() {
  if (!state.selectedPower) return;
  const user = currentUser(); if (!user) return;
  if (state.setupTarget!=='multi') {
    state.selectedPowers = {[user.id]: state.selectedPower};
    if (state.currentGame==='snake') startSnakeGame(); else startChessMulti();
    return;
  }
  if (state.isHost) acceptPowerPick(user.id, state.selectedPower);
  else { sendNetwork({type:'powerPick', power: state.selectedPower}); document.getElementById('confirmPowerBtn').disabled = true; document.getElementById('powerSelectionStatus').textContent = '⏳ منتظر بقیه...'; }
}
function acceptPowerPick(playerId, power) {
  if (!state.isHost) return;
  const powerSet = state.currentGame==='chess' ? CHESS_POWERS : SNAKE_POWERS;
  if (!powerSet[power]) return;
  if (state.selectedPowers[playerId]) return;
  const user = currentUser();
  const dup = Object.entries(state.selectedPowers).some(([id,p])=>id!==playerId && p===power);
  if (dup) {
    if (user && playerId===user.id) { state.selectedPower = null; document.getElementById('powerSelectionStatus').textContent = 'این قدرت انتخاب شده'; renderPowerChoices(); }
    else sendNetwork({type:'powerTaken', playerIdTarget:playerId, power});
    return;
  }
  state.selectedPowers[playerId] = power;
  sendNetwork({type:'powerPicks', picks:state.selectedPowers});
  renderPowerChoices();
  const realPlayers = state.players.filter(p=>!p.isSpectator);
  if (realPlayers.length >= 2 && realPlayers.every(p=>state.selectedPowers[p.id])) launchPowerGame();
}
function launchPowerGame() {
  if (!state.isHost) return;
  applyBackground(state.settings.bgColor);
  if (state.currentGame==='snake') startSnakeGame(); else startChessMulti();
  sendNetwork({type:'start', settings:state.settings, features:state.features, powers:state.selectedPowers});
}
