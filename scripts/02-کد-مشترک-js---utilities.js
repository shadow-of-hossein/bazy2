/* ═══════════════════════════════════════════════════════════
   ___کد مشترک___ (JS - utilities)
   ═══════════════════════════════════════════════════════════ */
const APP_VERSION = '1.0.0';
const COLORS = ['#4caf50','#ff5722','#2196f3','#e91e63','#ffc107','#9c27b0','#00bcd4','#ff9800'];
const EMOTES = ['😂','😎','😍','😡','👑','💀'];
const GLOBAL_CHANNEL = 'royal-global';
const PIECES_SOLID = { p:'♟', r:'♜', n:'♞', b:'♝', q:'♛', k:'♚' };
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

function adjustColor(hex, amt) {
  const n = parseInt(hex.replace('#',''), 16);
  let r=(n>>16)&0xff, g=(n>>8)&0xff, b=n&0xff;
  r=Math.max(0,Math.min(255,Math.round(r+amt*255)));
  g=Math.max(0,Math.min(255,Math.round(g+amt*255)));
  b=Math.max(0,Math.min(255,Math.round(b+amt*255)));
  return '#'+((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');
}
function applyBackground(bg) { document.body.style.background = `radial-gradient(circle at 30% 10%, ${adjustColor(bg,0.15)}, ${bg})`; }
function escapeHtml(v) { return String(v??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setStatus(id, text, cls) { const el=document.getElementById(id); if(el){el.textContent=text;el.className='status-badge '+cls;} }
function rand(a,b) { return Math.floor(Math.random()*(b-a+1))+a; }
function fmtTime(s) { const m=Math.floor(s/60),r=s%60; return String(m).padStart(2,'0')+':'+String(r).padStart(2,'0'); }
function uid() { return Math.random().toString(36).slice(2,10); }
function lsGet(k,d) { try { const v=localStorage.getItem(k); return v?JSON.parse(v):d; } catch { return d; } }
function lsSet(k,v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function currentUser() { try { return JSON.parse(sessionStorage.getItem('royalUser') || 'null'); } catch { return null; } }
function tryRequestFullscreen() { try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{}); } catch {} }
function tryExitFullscreen() { try { if (document.fullscreenElement) document.exitFullscreen().catch(()=>{}); } catch {} }

/* Toast — پیام‌های هم‌تم با بازی */
function showToast(msg, type = 'info', duration = 2200) {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 260);
  }, duration);
}

/* Power definitions (shared by snake & chess) */
const SNAKE_POWERS = {
  invisible: { name:'نامرئی‌شدن', emoji:'👻', duration:5000, cooldown:22000, desc:'۵ ثانیه از دید بقیه پنهان می‌شی.' },
  bite:      { name:'گاز گرفتن',   emoji:'🦷', duration:4500, cooldown:18000, desc:'بخشی از مار حریف را کوتاه می‌کنی.' },
  shield:    { name:'سپر محافظ',   emoji:'🛡️', duration:6000, cooldown:23000, desc:'از دیوار، خود، گاز و بمب محافظت می‌شوی.' },
  speed:     { name:'سرعت انفجاری', emoji:'⚡', duration:5000, cooldown:20000, desc:'برای چند ثانیه سریع‌تر حرکت می‌کنی.' },
  magnet:    { name:'آهنربا',      emoji:'🧲', duration:6500, cooldown:24000, desc:'میوه‌های اطراف به سمت سرت کشیده می‌شوند.' },
  double:    { name:'امتیاز دوبرابر', emoji:'💎', duration:6500, cooldown:25000, desc:'برای چند ثانیه امتیاز میوه‌ها دو برابر می‌شود.' },
  teleport:  { name:'تلپورت',      emoji:'🌀', duration:1200, cooldown:26000, desc:'یک جهش سریع به جلو انجام می‌دی.' },
  iceBomb:   { name:'موشک یخی',    emoji:'🚀', duration:4500, cooldown:32000, desc:'موشک می‌آد و همه را یخ می‌زند.' },
};
const CHESS_POWERS = {
  extraMove: { name:'حرکت اضافه',    emoji:'👟', duration:100,  cooldown:30000, desc:'یک حرکت اضافه در نوبت خودت.' },
  freeze:    { name:'انجماد حریف',   emoji:'❄️', duration:5000, cooldown:40000, desc:'حریف ۵ ثانیه نمی‌تونه حرکت کنه.' },
  teleport:  { name:'تلپورت مهره',   emoji:'🌀', duration:100,  cooldown:35000, desc:'یک مهره‌ات به خانه خالی تصادفی.' },
};
const SNAKE_FEATURES = {
  bombs:        { title:'💣 بمب‌ها',           desc:'بمب‌های سیاه امتیاز منفی (۳ تا ۱۲) می‌دن', default:true },
  fastFruits:   { title:'⚡ میوه‌های سریع',     desc:'بعضی میوه‌ها فقط چند ثانیه هستن', default:true },
  goldenApple:  { title:'🌟 سیب طلایی',        desc:'ستاره طلایی ۱۰ امتیاز', default:true },
  chain:        { title:'🔗 امتیاز زنجیره‌ای',  desc:'پشت سر هم خوردن ضربدری تا ۳.۵ برابر', default:true },
  speedFruit:   { title:'💨 میوه سرعت',        desc:'مار را ۱۵ حرکت سریع‌تر می‌کنه', default:true },
  portal:       { title:'🌀 پورتال',           desc:'دو پورتال تلپورت می‌کنن', default:false },
  rainbowFruit: { title:'🌈 رنگین‌کمان',       desc:'میوه نادر ۱۵ امتیازی', default:true },
  bigStart:     { title:'🐍 شروع بزرگتر',      desc:'مار از ابتدا طولانی‌تر (۸ بخش)', default:false },
};
const SNAKE_ITEM_TYPES = [
  { name:'سیب',            color:'#ff4444', points:1,  weight:16, emoji:'🍎', type:'good' },
  { name:'پرتقال',          color:'#ff9800', points:2,  weight:15, emoji:'🍊', type:'good' },
  { name:'موز',             color:'#ffeb3b', points:3,  weight:13, emoji:'🍌', type:'good' },
  { name:'هندوانه',         color:'#4caf50', points:4,  weight:11, emoji:'🍉', type:'good' },
  { name:'توت‌فرنگی',       color:'#e91e63', points:5,  weight:9,  emoji:'🍓', type:'good' },
  { name:'انگور',           color:'#9c27b0', points:3,  weight:11, emoji:'🍇', type:'good' },
  { name:'بمب',             color:'#222',    points:null, weight:14, emoji:'💣', type:'bomb',   requires:'bombs' },
  { name:'میوه سرعت',       color:'#2196f3', points:2,  weight:10, emoji:'⚡', type:'speed',  requires:'speedFruit' },
  { name:'سیب طلایی',       color:'#ffd700', points:10, weight:5,  emoji:'⭐', type:'good',   requires:'goldenApple' },
  { name:'میوه رنگین‌کمان', color:'#ff00ff', points:15, weight:3,  emoji:'🌈', type:'good',   requires:'rainbowFruit' },
];
