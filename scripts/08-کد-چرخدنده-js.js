/* ═══════════════════════════════════════════════════════════
   ___کد چرخدنده___ (JS)
   ═══════════════════════════════════════════════════════════ */
function openProfilePanel() {
  document.getElementById('profileModal').classList.add('active');
  updateGlobalBadge();
  const start = performance.now();
  lsSet('pingTest', Date.now()); lsGet('pingTest', 0);
  document.getElementById('profilePing').textContent = 'پینگ: '+Math.round(performance.now()-start)+' ms';
  const acc = lsGet('royalAccent', '#f5a623');
  const bg = lsGet('royalBg', '#0a1f0a');
  const th = lsGet('royalTheme', 'dark');
  document.getElementById('profileAccent').value = acc;
  document.getElementById('profileBg').value = bg;
  document.getElementById('profileTheme').value = th;
}
function closeProfilePanel() { document.getElementById('profileModal').classList.remove('active'); }
function renamePlayer() {
  const next = prompt('نام جدید:', state.myName);
  if (next===null) return;
  const clean = next.trim().slice(0,24);
  if (!clean) { showToast('نام نمی‌تواند خالی باشد', 'err'); return; }
  state.myName = clean;
  const user = currentUser();
  if (user) { user.name = clean; sessionStorage.setItem('royalUser', JSON.stringify(user)); }
  lsSet('royalPlayerName', clean);
  updatePresence({name: clean});
  openProfilePanel();
}
function enterFullscreen() { tryRequestFullscreen(); }
