// Сервер Cloudflare: раздаёт игру и держит комнаты. Пока никто не играет, комната спит и не тратит лимит.
import { DurableObject } from 'cloudflare:workers'; import { Room, PROTO } from '../shared/room.js'; import { Accounts } from './accounts.js';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const FRESH = 20 * 60e3, EMPTY = 5 * 60e3, MAX = 1200, RATE = 70; // пустая комната живёт 5 минут; не больше 70 сообщений в секунду с телефона
export default { async fetch(req, env) {
  const u = new URL(req.url); if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
  try {
    if (u.pathname === '/api/new') { if (req.method !== 'POST') return json({ error: 'method' }, 405); for (let i = 0; i < 12; i++) { const code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000); if (await env.ROOMS.get(env.ROOMS.idFromName(code)).reserve()) return json({ code }); } return json({ error: 'busy' }, 503); }
    const a = u.pathname.match(/^\/api\/acc\/(create|login|me|put|pass|out)$/); if (a) {
      if (req.method !== 'POST') return json({ error: 'method' }, 405); const o = req.headers.get('origin'); if (o && new URL(o).host !== u.host) return json({ error: 'origin' }, 403); if (+req.headers.get('content-length') > 12000) return json({ error: 'big' }, 413); const t = await req.text(); if (t.length > 12000) return json({ error: 'big' }, 413);
      let b; try { b = JSON.parse(t); } catch { } if (!b || typeof b !== 'object' || Array.isArray(b)) return json({ error: 'bad' }, 400); const { s, ...r } = await env.ACC.get(env.ACC.idFromName('main')).call(a[1], b, req.headers.get('cf-connecting-ip') || ''); return json(r, s);
    }
    const m = u.pathname.match(/^\/api\/room\/(\d{5})$/); if (m) return await env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  } catch (e) { console.error('api', e?.message); return json({ error: 'server' }, 503); }
  return json({ error: 'not found' }, 404);
} };
// Все аккаунты в одной базе
export class AccBox extends DurableObject { constructor(ctx, env) { super(ctx, env); this.acc = new Accounts(ctx.storage.sql); } call(op, b, ip) { return this.acc[op](b, ip); } }
export class RoomBox extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.room = null; this.iv = 0; this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { const s = await ctx.storage.get('room'); if (!s) return; this.make(); this.room.load(s); const on = [0, 0]; for (const w of ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (a?.s >= 0) on[a.s] = 1; } for (const s of [0, 1]) { const p = this.room.pl[s]; if (p && p.on && !on[s]) { p.on = false; p.at = Date.now(); } } this.wake(); });
  }
  make() { this.room = new Room((s, m) => { const j = JSON.stringify(m); for (const w of this.ctx.getWebSockets()) if (w.deserializeAttachment()?.s === s) try { w.send(j); } catch { } }); this.room.onGone = s => { if (s === 0) for (const q of this.ctx.getWebSockets()) if (q.deserializeAttachment()?.s === 1) q.serializeAttachment({ s: 0 }); }; }
  async reserve() { if (this.room) return false; this.make(); this.save(); await this.ctx.storage.setAlarm(Date.now() + FRESH); return true; }
  save() { this.ctx.storage.put('room', this.room.dump(), { allowUnconfirmed: true }).catch(() => { }); this.key = this.room.phase + this.room.r; }
  // Часы идут только во время матча
  wake() { const b = this.room?.busy; if (b && !this.iv) this.iv = setInterval(() => { try { this.room.tick(); this.after(); } catch (e) { console.error('tick', e?.message); } }, 50); else if (!b && this.iv) { clearInterval(this.iv); this.iv = 0; } }
  after() { if (!this.room) return; if (this.key !== this.room.phase + this.room.r) this.save(); this.wake(); }
  async fetch(req) {
    if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'ws' }, 426); const o = req.headers.get('origin'); if (o && new URL(o).host !== new URL(req.url).host) return json({ error: 'origin' }, 403);
    const [c, w] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(w); w.serializeAttachment({ s: -1 }); if (!this.room) { w.send('{"t":"err","e":"none"}'); w.close(4004, 'none'); } else if (this.ctx.getWebSockets().length > 8) w.close(4003, 'full'); return new Response(null, { status: 101, webSocket: c });
  }
  webSocketMessage(w, d) {
    if (typeof d !== 'string' || d.length > MAX) return w.close(1009, 'big'); const n = Date.now(); if (n - (w.t0 || 0) > 1000) { w.t0 = n; w.n = 0; } if (++w.n > RATE) return; let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object' || !this.room) return; const a = w.deserializeAttachment(); if (!a) return;
    if (a.s < 0) {
      if (m.t !== 'hi') return; if (m.v !== PROTO) { w.send('{"t":"err","e":"ver"}'); return w.close(4010, 'ver'); } const tok = String(m.tok || '').slice(0, 40); if (tok.length < 8) return w.close(4011, 'tok');
      let s = this.room.pl.findIndex(p => p?.tok === tok); if (s < 0) s = this.room.pl.findIndex(p => !p); if (s < 0) { w.send('{"t":"err","e":"full"}'); return w.close(4003, 'full'); } for (const q of this.ctx.getWebSockets()) if (q !== w && q.deserializeAttachment()?.s === s) { q.serializeAttachment(null); q.close(4001, 'dup'); }
      w.serializeAttachment({ s }); this.room.join(m, tok); const l = this.room.last[1 - s]; if (l && this.room.phase === 'play' && l.r === this.room.r) w.send(JSON.stringify({ ...l, old: 1 })); this.save(); this.after(); return;
    }
    if (m.t === 'bye') { w.serializeAttachment(null); const o = 1 - a.s; if (this.room.pl[o]) this.room.send(o, { t: 'gone' }); this.room.onGone(a.s); this.room.leave(a.s); this.save(); this.after(); w.close(1000, 'bye'); this.sweep(); return; }
    if (m.t === 's' ? !Array.isArray(m.p) || m.p.length > 10 : m.t === 'h' && !Array.isArray(m.p)) return; this.room.msg(a.s, m); if (m.t !== 's' && m.t !== 'h' && m.t !== 'q') this.save(); this.after();
  }
  webSocketClose(w) { const a = w.deserializeAttachment(); if (!(a?.s >= 0) || !this.room) return; w.serializeAttachment(null); this.room.off(a.s); this.save(); this.after(); this.sweep(); }
  webSocketError(w) { this.webSocketClose(w); }
  sweep() { if (!this.room.pl.some(p => p?.on)) this.ctx.storage.setAlarm(Date.now() + EMPTY).catch(() => { }); }
  async alarm() { if (this.room?.pl.some(p => p?.on)) { await this.ctx.storage.setAlarm(Date.now() + FRESH); return; } clearInterval(this.iv); this.iv = 0; this.room = null; await this.ctx.storage.deleteAll(); }
}
