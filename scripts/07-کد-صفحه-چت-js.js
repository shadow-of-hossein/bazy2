/* ═══════════════════════════════════════════════════════════
   ___کد صفحه چت___ (JS)
   ═══════════════════════════════════════════════════════════ */
function openChat() {
  if (!currentUser()) { showToast('اول اسمت رو وارد کن', 'err'); return; }
  state.chatReturnScreen = state.screen==='chatScreen' ? 'gameLibrary' : state.screen;
  connectGlobal().catch(()=>{});
  goScreen('chatScreen');
  renderChatHistory();
  setTimeout(scrollChatToBottom, 80);
  setTimeout(()=>document.getElementById('chatInput')?.focus(), 100);
  updatePresence({doing:'chat'});
}
function closeChat() { goScreen(state.chatReturnScreen||'gameLibrary'); updatePresence({doing:'idle'}); }
function scrollChatToBottom() { const box = document.getElementById('chatMessages'); if (box) box.scrollTop = box.scrollHeight; }
function renderChatHistory() {
  const msgs = lsGet('royalChatMessages', []);
  const box = document.getElementById('chatMessages'); if (!box) return;
  const myId = currentUser()?.id;
  box.innerHTML = '';
  msgs.forEach(m => {
    const row = document.createElement('div');
    row.className = 'chat-msg' + (m.fromId === myId ? ' me' : '');
    const who = document.createElement('div'); who.className = 'who'; who.textContent = m.name.slice(0,24);
    const body = document.createElement('div'); body.className = 'body'; body.textContent = m.text;
    const time = document.createElement('span'); time.className = 'time'; time.textContent = new Date(m.at).toLocaleTimeString('fa-IR');
    row.append(who, body, time);
    box.appendChild(row);
  });
  scrollChatToBottom();
}
function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim(); if (!text) return;
  const user = currentUser();
  const msg = { id:'m-'+Date.now()+'-'+uid(), fromId: user?.id, name: state.myName, text: text.slice(0,300), at: Date.now() };
  const msgs = lsGet('royalChatMessages', []);
  msgs.push(msg);
  if (msgs.length > 200) msgs.splice(0, msgs.length-200);
  lsSet('royalChatMessages', msgs);
  getHub.broadcast(GLOBAL_CHANNEL, {type:'chat', ...msg});
  renderChatHistory();
  input.value = '';
}
function appendChatMessage(msg) {
  const msgs = lsGet('royalChatMessages', []);
  if (!msgs.find(m=>m.id===msg.id)) { msgs.push(msg); lsSet('royalChatMessages', msgs); renderChatHistory(); }
}
