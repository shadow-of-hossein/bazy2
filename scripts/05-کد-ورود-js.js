/* ═══════════════════════════════════════════════════════════
   ___کد ورود___ (JS)
   ═══════════════════════════════════════════════════════════ */
function doLogin() {
  const name = document.getElementById('playerNameInput').value.trim();
  if (!name) { document.getElementById('playerNameInput').focus(); return; }
  const user = { id: 'u-' + uid(), name: name.slice(0, 24), pin: String(rand(1000, 9999)) };
  sessionStorage.setItem('royalUser', JSON.stringify(user));
  lsSet('royalPlayerName', user.name);
  state.myId = user.id;
  state.myName = user.name;
  connectGlobal().then(()=>goScreen('gameLibrary')).catch(()=>goScreen('gameLibrary'));
}
