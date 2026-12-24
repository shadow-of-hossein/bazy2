/* ═══════════════════════════════════════════════════════════
   ___کد اتصال گت هاپ به فلوت___
   ═══════════════════════════════════════════════════════════
   ChatGPT باید این بخش رو با API واقعی GetHub و Flout پر کنه.

   اینترفیس موردنیاز:
     getHub.connect(userId) -> Promise
     getHub.disconnect()
     getHub.subscribe(channel, callback)
     getHub.broadcast(channel, payload)
     getHub.track(channel, data) -> Promise
     getHub.getPresence(channel) -> { [userId]: data }
     getHub.untrack(channel)

     flout.set(key, value) -> Promise<{ok:boolean}>
     flout.get(key) -> Promise<{value:any}>

   بقیه‌ی کد فقط از این متدها استفاده می‌کنه.
   ═══════════════════════════════════════════════════════════ */

const BACKEND_CONFIG = {
  USE_MOCK: true,   // ← برای اتصال واقعی: false کن
  GETHUB_URL: 'wss://your-gethub-endpoint/ws',
  FLOUT_URL: 'https://your-flout-endpoint/api',
};

class GetHubClient {
  constructor() { this.channels = new Map(); this.connected = false; this.userId = null; this._listener = null; }
  connect(userId) {
    if (BACKEND_CONFIG.USE_MOCK) {
      this.connected = true; this.userId = userId;
      if (!this._listener) {
        this._listener = (e) => {
          if (e.key && e.key.startsWith('gh:')) {
            try {
              const data = JSON.parse(e.newValue || '{}');
              if (data.channel && this.channels.has(data.channel)) {
                this.channels.get(data.channel).forEach(fn => fn(data.payload));
              }
            } catch {}
          }
        };
        window.addEventListener('storage', this._listener);
      }
      return Promise.resolve();
    }
    // TODO ChatGPT: real GetHub connect using BACKEND_CONFIG.GETHUB_URL
    return Promise.resolve();
  }
  subscribe(channel, callback) {
    if (!this.channels.has(channel)) this.channels.set(channel, []);
    this.channels.get(channel).push(callback);
  }
  broadcast(channel, payload) {
    if (BACKEND_CONFIG.USE_MOCK) {
      try { localStorage.setItem('gh:' + channel, JSON.stringify({ channel, payload, at: Date.now() })); } catch {}
    }
    // TODO ChatGPT: real GetHub broadcast
  }
  async track(channel, data) {
    if (BACKEND_CONFIG.USE_MOCK) {
      try { localStorage.setItem(`gh-presence:${channel}:${this.userId}`, JSON.stringify({ ...data, userId: this.userId, updated: Date.now() })); } catch {}
    }
    // TODO ChatGPT: real GetHub track
  }
  getPresence(channel) {
    if (BACKEND_CONFIG.USE_MOCK) {
      const result = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(`gh-presence:${channel}:`)) {
          try {
            const data = JSON.parse(localStorage.getItem(k));
            if (data && Date.now() - data.updated < 30000) result[data.userId] = data;
          } catch {}
        }
      }
      return result;
    }
    return {};
  }
  untrack(channel) {
    if (BACKEND_CONFIG.USE_MOCK) {
      try { localStorage.removeItem(`gh-presence:${channel}:${this.userId}`); } catch {}
    }
    // TODO ChatGPT: real GetHub untrack
  }
  disconnect() { this.connected = false; this.userId = null; this.channels.clear(); }
}

class FloutClient {
  async set(key, value) {
    if (BACKEND_CONFIG.USE_MOCK) { try { localStorage.setItem('fl:' + key, JSON.stringify(value)); return { ok: true }; } catch { return { ok: false }; } }
    // TODO ChatGPT: real Flout set
    return { ok: true };
  }
  async get(key) {
    if (BACKEND_CONFIG.USE_MOCK) { try { const v = localStorage.getItem('fl:' + key); return { value: v ? JSON.parse(v) : null }; } catch { return { value: null }; } }
    // TODO ChatGPT: real Flout get
    return { value: null };
  }
}

const getHub = new GetHubClient();
const flout = new FloutClient();
