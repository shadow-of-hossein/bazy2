/* ═══════════════════════════════════════════════════════════
   ___کد مشترک___ (JS - global presence و chat helpers)
   ═══════════════════════════════════════════════════════════ */
async function connectGlobal() {
  const user = currentUser(); if (!user) return;
  await getHub.connect(user.id);
  const key = `gh-presence:${GLOBAL_CHANNEL}:${user.id}`;
  const existing = lsGet(key, {});
  await getHub.track(GLOBAL_CHANNEL, { ...existing, name: user.name, color: state.myColor, doing: 'idle', game: null, watch: null, pin: user.pin, doingSince: Date.now() });
  getHub.subscribe(GLOBAL_CHANNEL, (payload) => { if (payload.type==='chat') appendChatMessage(payload); });
  setTimeout(updateGlobalBadge, 300);
  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith('gh-presence:' + GLOBAL_CHANNEL)) setTimeout(updateGlobalBadge, 50);
  });
}
function updateGlobalBadge() {
  const count = Object.keys(getHub.getPresence(GLOBAL_CHANNEL)).length;
  const badge = document.getElementById('chatBadge'); if (badge) badge.textContent = count;
  const c = document.getElementById('chatOnlineCount'); if (c) c.textContent = count + ' نفر';
  const p = document.getElementById('profileOnline'); if (p) p.textContent = 'کاربران آنلاین: '+count;
}
function updatePresence(patch) {
  const user = currentUser(); if (!user) return;
  const key = `gh-presence:${GLOBAL_CHANNEL}:${user.id}`;
  const prev = lsGet(key, {});
  const now = Date.now();
  const next = {...prev, ...patch, name:user.name, color:state.myColor, pin:user.pin, updated:now};
  if (patch.doing !== undefined && patch.doing !== prev.doing) next.doingSince = now;
  if (!next.doingSince) next.doingSince = now;
  lsSet(key, next);
  getHub.track(GLOBAL_CHANNEL, next);
}
function refreshSystem(showAlert = false) {
  getHub.disconnect();
  connectGlobal().then(()=>{
    updatePresence({doing:'idle', game:null, watch:null});
    if (showAlert) showToast('سیستم ریست شد و دوباره وصل شدی', 'ok');
  }).catch(e=>{ if (showAlert) showToast('خطا: '+e.message, 'err'); });
}

/* Reset icon behavior */
const resetBtn = document.getElementById('resetIcon');
let resetHoldTimer = null, resetHeld = false, resetBtnPressed = false;
resetBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  resetBtnPressed = true; resetHeld = false;
  resetHoldTimer = setTimeout(() => { resetHeld = true; goScreen('pinGateScreen'); }, 3000);
});
document.addEventListener('pointerup', () => {
  if (!resetBtnPressed) return;
  resetBtnPressed = false;
  clearTimeout(resetHoldTimer);
  if (!resetHeld && state.screen !== 'pinGateScreen' && currentUser()) refreshSystem(true);
  resetHeld = false;
});
document.addEventListener('pointercancel', () => { resetBtnPressed = false; clearTimeout(resetHoldTimer); });
