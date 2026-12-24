/* ═══════════════════════════════════════════════════════════
   ___کد مشترک___ (JS - result)
   ═══════════════════════════════════════════════════════════ */
function showResult(reason) {
  const ranked = [{name:state.myName, score:state.score, color:state.myColor}];
  if (state.setupTarget==='multi') state.remotePlayers.forEach(p=>ranked.push({name:p.name, score:p.score, color:p.color}));
  ranked.sort((a,b)=>b.score-a.score);
  const html = ranked.map((r,i) => {
    const medal = i===0?'🥇':i===1?'🥈':'🥉';
    return `<div style="margin:12px 0;display:flex;align-items:center;gap:10px;justify-content:center;"><span style="font-size:1.4rem">${medal}</span><span style="width:20px;height:20px;border-radius:50%;background:${r.color};box-shadow:0 0 8px ${r.color}"></span><span style="font-weight:bold">${escapeHtml(r.name)}</span><span style="color:#ffaa44;font-weight:bold;font-size:1.1rem">${r.score}</span></div>`;
  }).join('');
  document.getElementById('rankList').innerHTML = (reason?`<p style="color:#fa3;font-size:1.05rem">${escapeHtml(reason)}</p>`:'')+html;
  goScreen('resultScreen');
}
function returnFromResult() {
  if (state.setupTarget==='multi' && state.roomChannel) {
    goScreen('lobby');
    document.getElementById('hostSettingsPanel').classList.toggle('hidden', !state.isHost);
    document.getElementById('lobbyStartBtn').classList.toggle('hidden', !state.isHost);
    document.getElementById('lobbyWaitMsg').classList.toggle('hidden', state.isHost);
    updateLobbyUI();
    if (state.isHost) sendNetwork({type:'lobby', players:getRoomPlayers(), settings:state.settings, features:state.features});
    else sendNetwork({type:'requestLobby'});
    return;
  }
  if (state.currentGame==='snake') goScreen('snakeSetup'); else goScreen('chessSetup');
}
