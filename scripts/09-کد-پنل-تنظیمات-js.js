/* ═══════════════════════════════════════════════════════════
   ___کد پنل تنظیمات___ (JS)
   ═══════════════════════════════════════════════════════════ */
function enterPinPanel() {
  const pw = document.getElementById('pinPwInput').value;
  if (pw !== state.adminPw) return showToast('رمز اشتباه', 'err');
  updatePresence({doing:'admin'});
  goScreen('pinPanelScreen');
  if (state.pinAutoTimerHandle) clearInterval(state.pinAutoTimerHandle);
  state.pinAutoTimerHandle = setInterval(renderPinUsers, 2000);
}
function renderPinUsers() {
  const users = Object.values(getHub.getPresence(GLOBAL_CHANNEL));
  const el = document.getElementById('pinUsers'); if (!el) return;
  if (!users.length) { el.innerHTML = '<div style="text-align:center;opacity:.6;">کاربری نیست</div>'; return; }
  const priority = { playing: 0, watching: 1, chat: 2, admin: 3, idle: 4 };
  users.sort((a, b) => (priority[a.doing] ?? 5) - (priority[b.doing] ?? 5));
  el.innerHTML = users.map(u => {
    const mins = u.doingSince ? Math.floor((Date.now() - u.doingSince) / 60000) : 0;
    const secs = u.doingSince ? Math.floor((Date.now() - u.doingSince) / 1000) % 60 : 0;
    const timeStr = mins > 0 ? `${mins} دقیقه` : `${secs} ثانیه`;
    const doingMap = { playing:'🎮 در حال بازی', watching:'👁️ در حال تماشا', chat:'💬 در حال چت', admin:'🔐 پنل تنظیمات', idle:'💤 در منو' };
    let doingText = doingMap[u.doing] || u.doing || 'idle';
    let details = [];
    if (u.game) details.push('بازی: ' + u.game);
    if (u.watch) details.push('تماشای: ' + u.watch);
    details.push('مدت: ' + timeStr);
    return `<div class="admin-row"><div class="info"><b>👤 ${escapeHtml(u.name||'ناشناس')}</b><div class="detail">${doingText}</div><div class="detail">${details.join(' · ')}</div></div><span class="badge">پین: ${u.pin||'-'}</span></div>`;
  }).join('');
  document.getElementById('pinLog').textContent = 'آخرین بروزرسانی: '+new Date().toLocaleTimeString('fa-IR');
}
function pinRefreshAll() {
  const log = document.getElementById('pinLog');
  log.textContent = 'در حال ریفرش...';
  renderPinUsers();
  log.textContent = '✅ ریفرش شد · '+new Date().toLocaleTimeString('fa-IR');
}
function pinScheduleReset(type) {
  const promptText = type === 'full' ? 'ریست کامل در چند دقیقه؟ (0 = فوری)' : 'ریست عادی در چند دقیقه؟ (0 = فوری)';
  const mins = prompt(promptText, '5');
  if (mins === null) return;
  const minutes = parseInt(mins);
  if (isNaN(minutes) || minutes < 0) { showToast('عدد معتبر وارد کن', 'err'); return; }
  if (minutes === 0) { if (type === 'full') pinResetAll(); else refreshSystem(true); return; }
  const resetTime = Date.now() + minutes * 60000;
  lsSet('royalScheduledReset', {time: resetTime, type});
  showToast('ریست ' + (type === 'full' ? 'کامل' : 'عادی') + ' در ساعت ' + new Date(resetTime).toLocaleTimeString(), 'ok');
}
function pinResetAll() {
  const log = document.getElementById('pinLog');
  log.textContent = '♻️ در حال ریست کامل...';
  getHub.disconnect();
  const user = currentUser();
  if (user) {
    try { localStorage.removeItem(`gh-presence:${GLOBAL_CHANNEL}:${user.id}`); } catch {}
    if (state.roomChannel) try { localStorage.removeItem(`gh-presence:${state.roomChannel}:${user.id}`); } catch {}
  }
  if (state.isHost && state.roomCode) try { localStorage.removeItem('room:' + state.currentGame + ':' + state.roomCode); } catch {}
  state.roomChannel = null; state.roomCode = ''; state.isHost = false; state.isSpectator = false;
  if (state.screen === 'snakeGameScreen' || state.screen === 'chessGameScreen') {
    cleanupNetwork();
    goScreen('gameLibrary');
  }
  setTimeout(async () => { await connectGlobal(); renderPinUsers(); log.textContent = '✅ ریست کامل شد · '+new Date().toLocaleTimeString('fa-IR'); }, 600);
}
function pinChangePw() {
  const np = prompt('رمز جدید:'); if (!np) return;
  state.adminPw = np;
  lsSet('royalAdminPw', np);
  flout.set('adminPw', np);
  showToast('رمز ذخیره شد', 'ok');
}
