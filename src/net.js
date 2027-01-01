// Связь. Online: сервер и комната. Local: та же комната прямо в телефоне (бот или двое за одним экраном).
import { Room, PROTO } from '../shared/room.js';
const ERR = { 4001: 'dup', 4003: 'full', 4004: 'none', 4010: 'ver', 4011: 'none' };
export class Online {
  constructor(code, tok, hello, on, base) { Object.assign(this, { code, tok, hello, on, base, online: true, ready: false, tries: 0, up: true, dead: false, rtt: 0 }); this.vis = () => { if (!globalThis.document?.hidden) this.wake(); }; globalThis.document?.addEventListener('visibilitychange', this.vis); globalThis.addEventListener?.('online', this.vis); this.iv = setInterval(() => this.loop(), 500); this.open(); }
  forget() { const w = this.ws; this.ws = null; if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch { } } }
  open() {
    if (this.dead) return; clearTimeout(this.rt); this.forget(); this.ready = false; this.pingAt = 0; this.dial = performance.now(); let ws; try { ws = new WebSocket((this.base || location.origin.replace(/^http/, 'ws')) + '/api/room/' + this.code); } catch { return this.lost(); } this.ws = ws;
    ws.onopen = () => this.raw({ t: 'hi', v: PROTO, tok: this.tok, ...this.hello() });
    ws.onmessage = e => { this.seen = performance.now(); if (e.data === 'pong') { if (this.pingAt) this.rtt = this.seen - this.pingAt; this.pingAt = 0; return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'err') return this.fail(m.e); if (m.t === 'st') { const back = !this.ready && this.was; this.ready = this.was = true; this.tries = 0; if (!this.up) { this.up = true; this.on({ t: 'link', up: true }); } this.on(m, back); return; } this.on(m); };
    ws.onclose = e => ERR[e.code] ? this.fail(ERR[e.code]) : this.lost();
  }
  lost() { if (this.dead) return; this.forget(); this.ready = false; const n = performance.now(); if (this.up) { this.up = false; this.at = n; this.on({ t: 'link', up: false }); } if (n - this.at > 120e3) return this.fail('lost'); clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), Math.min(2500, 100 + 400 * this.tries++)); }
  fail(e) { if (!this.dead) { this.close(); this.on({ t: 'err', e }); } }
  wake() { if (this.dead) return; if (!this.ws || this.ws.readyState > 1) { this.tries = 0; return this.open(); } if (this.ws.readyState === 1) this.ping(1500); }
  ping(w = 3500) { this.pingAt = performance.now(); this.wait = this.pingAt + w; try { this.ws.send('ping'); } catch { } }
  loop() { const n = performance.now(); if (this.dead || !this.ws) return; if (this.ws.readyState === 0) { if (n - this.dial > 6000) this.lost(); return; } if (this.pingAt) { if (n > this.wait) { if (this.seen > this.pingAt) this.pingAt = 0; else this.lost(); } } else if (n - (this.lp || 0) > 2500) { this.lp = n; this.ping(); } }
  raw(m) { if (this.ws?.readyState === 1) try { this.ws.send(JSON.stringify(m)); return true; } catch { } return false; }
  send(s, m) { return this.ready && this.raw(m); } tick() { }
  close() { if (this.dead) return; if (this.ready) this.raw({ t: 'bye' }); this.dead = true; clearInterval(this.iv); clearTimeout(this.rt); globalThis.document?.removeEventListener('visibilitychange', this.vis); globalThis.removeEventListener?.('online', this.vis); this.forget(); }
}
export class Local {
  constructor(a, b, bot, on) { this.rtt = 0; this.room = new Room((s, m) => { if (s === 0) on(m); }, () => this.t); this.t = 0; this.room.join(a, 'local-a'); this.room.join(b, 'local-b', bot); }
  send(s, m) { this.room.msg(s, m); return true; } tick(dt) { this.t += dt * 1000; this.room.tick(); } close() { }
}
