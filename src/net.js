// لایه‌ی شبکه — قابل‌تعویض. هر ترنسپورت باید این رابط را داشته باشد:
//   connect(): Promise<void>
//   send(msg)                      پخش پیام به همه‌ی اعضای اتاق
//   onMessage(fn)                  دریافت پیام‌ها
//   onPresence(fn(Set<id>))        فهرست آنلاین‌ها
//   close()
// سرور بازی (لیارا): base از config.js می‌آید؛ base نسبی یعنی همین دامنه.
const DEFAULT_BASE = 'https://gametable.liara.run/taksarnakh';
export function serverBase() {
  const b = (typeof window !== 'undefined' && window.TS_NET?.base) || DEFAULT_BASE;
  return /^https?:/.test(b) ? b.replace(/\/$/, '') : location.origin + (b.startsWith('/') ? '' : '/') + b.replace(/\/$/, '');
}
export function relayUrl() { return serverBase().replace(/^http/, 'ws') + '/relay'; }

// رله‌ی WebSocket سرور gametable: کانال با broadcast و presence (پیام‌ها فقط دست‌به‌دست می‌شوند؛ منطق بازی در گوشی میزبان است)
class RelayTransport {
  constructor(room, myId) {
    this.topic = `radpa-${room}`;
    this.myId = myId;
    this.msgFns = [];
    this.presFns = [];
    this.statusFns = [];
    this.closed = false;
    this.tries = 0;
  }
  connect() {
    return new Promise((resolve, reject) => {
      let done = false;
      const timer = setTimeout(() => { if (!done) { done = true; this.close(); reject(new Error('timeout')); } }, 12000);
      this.onFirst = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
      this.open();
    });
  }
  open() {
    if (this.closed) return;
    let ws;
    try { ws = new WebSocket(relayUrl()); } catch { return this.retry(); }
    this.ws = ws;
    ws.onopen = () => {
      this.tries = 0;
      ws.send(JSON.stringify({ topic: this.topic, op: 'join', pkey: this.myId }));
      ws.send(JSON.stringify({ topic: this.topic, op: 'track', meta: { at: Date.now() } }));
      this.statusFns.forEach((f) => f('SUBSCRIBED'));
    };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic !== this.topic) return;
      if (m.op === 'bcast' && m.event === 'm') this.msgFns.forEach((f) => f(m.payload));
      else if (m.op === 'pres') {
        const ids = new Set(Object.keys(m.state || {}));
        // اولین فهرست بعد از join هنوز خودمان را ندارد؛ منتظر فهرست بعد از track می‌مانیم
        if (!ids.has(this.myId)) return;
        this.presFns.forEach((f) => f(ids));
        this.onFirst?.(); this.onFirst = null;
      }
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.statusFns.forEach((f) => f('CLOSED'));
      this.retry();
    };
    ws.onerror = () => { try { ws.close(); } catch {} };
  }
  retry() {
    if (this.closed) return;
    const ms = Math.min(5000, 400 * 2 ** this.tries++);
    clearTimeout(this.rt);
    this.rt = setTimeout(() => this.open(), ms);
  }
  send(msg) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ topic: this.topic, op: 'bcast', event: 'm', payload: msg }));
  }
  onMessage(f) { this.msgFns.push(f); }
  onPresence(f) { this.presFns.push(f); }
  onStatus(f) { this.statusFns.push(f); }
  close() {
    this.closed = true;
    clearTimeout(this.rt);
    const ws = this.ws; this.ws = null;
    if (ws) { try { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: this.topic, op: 'leave' })); ws.close(); } catch {} }
  }
}

// ترنسپورت محلی برای تست روی یک مرورگر (چند زبانه): ?net=local
class LocalTransport {
  constructor(room, myId) {
    this.room = room;
    this.myId = myId;
    this.msgFns = [];
    this.presFns = [];
    this.seen = new Map();
  }
  connect() {
    this.bc = new BroadcastChannel(`radpa-${this.room}`);
    this.bc.onmessage = (e) => {
      const d = e.data;
      if (d.__hb) { this.seen.set(d.__hb, Date.now()); return; }
      this.msgFns.forEach((f) => f(d));
    };
    const beat = () => {
      this.bc?.postMessage({ __hb: this.myId });
      this.seen.set(this.myId, Date.now());
      const ids = new Set([...this.seen].filter(([, t]) => Date.now() - t < 3500).map(([id]) => id));
      const key = [...ids].sort().join(',');
      if (key !== this.lastKey) { this.lastKey = key; this.presFns.forEach((f) => f(ids)); }
    };
    this.hb = setInterval(beat, 700);
    beat();
    return new Promise((r) => setTimeout(r, 150));
  }
  send(msg) { this.bc?.postMessage(JSON.parse(JSON.stringify(msg))); }
  onMessage(f) { this.msgFns.push(f); }
  onPresence(f) { this.presFns.push(f); }
  onStatus() {}
  close() { clearInterval(this.hb); this.bc?.close(); this.bc = null; }
}

export function createTransport(room, myId) {
  const mode = new URLSearchParams(location.search).get('net');
  return mode === 'local' ? new LocalTransport(room, myId) : new RelayTransport(room, myId);
}
