// Мир матча на телефоне. Свои шайбы считает хозяин половины, чужие повторяются по его сообщениям той же физикой, поэтому видны плавно и с точными отскоками.
import { DT, layout, step, speed, clampHold, aimFrom, pulled, REST, N } from '../shared/phys.js';
const r3 = v => Math.round(v * 1000) / 1000, SEND = 1000 / 15;
export class Game {
  // auth: какие половины считаем сами. send(сторона, сообщение). ev: звук и искры
  constructor({ me = 0, auth = [true, true], send = () => { }, ev = () => { } }) { this.me = me; this.auth = auth; this.send = send; this.ev = (k, v, x, z, i, j) => { if (k === 'puck') { const a = this.ps[i], b = this.ps[j], n = Math.max(a.free, b.free); if (n) for (const p of [a, b]) if (!this.auth[p.side] && p.held < 0) { p.free = n; p.fs = 0; } } ev(k, v, x, z, i, j); }; this.r = 0; this.play = false; this.reset(0); }
  reset(r, sd) { this.r = r; this.ps = layout(); for (const p of this.ps) { p.ox = p.oz = p.oa = 0; p.free = 0; p.fs = 0; p.late = null; if (sd) p.side = +sd[p.i]; } this.acc = 0; this.hands = new Map(); this.q = []; this.out = new Map(); this.sent = 0; this.quiet = 0; this.off = Infinity; this.jit = 30; this.buf = 50; this.heard = 0; this.pt = -Infinity; this.seq = 0; this.got = 0; this.rr = 0; }
  // ---- руки: k это номер пальца (или 'bot')
  grab(k, i, x, z) { const p = this.ps[i]; if (!this.play || !p || p.held >= 0 || !this.auth[p.side] || this.hands.has(k)) return false; const h = { i, dx: p.x - x, dz: p.z - z, x: p.x, z: p.z, nx: p.x, nz: p.z }; this.hands.set(k, h); p.held = 1; p.shot = false; p.x0 = p.x; p.aim = 0; p.tx = p.x; p.tz = p.z; p.free = 0; this.kick = true; return true; }
  drag(k, x, z) { const h = this.hands.get(k); if (!h) return; const p = this.ps[h.i];[h.nx, h.nz] = clampHold(p.side, x + h.dx, z + h.dz); h.dx *= .97; h.dz *= .97; }
  drop(k) { const h = this.hands.get(k); if (!h) return null; this.hands.delete(k); const p = this.ps[h.i], d = pulled(p); p.held = -1; if (d > .04) { aimFrom(p); p.shot = true; p.vx = p.vz = 0; p.w = 0; this.ev('let', d, p.x, p.z, p.i); } else { const v = speed(p), m = v > 5 ? 5 / v : 1; p.vx *= m; p.vz *= m; } this.kick = true; return d; }
  dropAll() { for (const k of [...this.hands.keys()]) this.drop(k); }
  // ---- кадр
  frame(dt, now) {
    dt = Math.min(dt, .1); this.acc += dt; const n = Math.floor(this.acc / DT); this.acc -= n * DT; const t0 = now - this.acc * 1000 - n * DT * 1000;
    for (const h of this.hands.values()) { h.sx = (h.nx - h.x) / (n || 1); h.sz = (h.nz - h.z) / (n || 1); }
    for (let i = 1; i <= n; i++) {
      for (const h of this.hands.values()) { h.x += h.sx; h.z += h.sz; const p = this.ps[h.i]; p.tx = h.x; p.tz = h.z; } if (this.q.length) this.playback(t0 + i * DT * 1000); step(this.ps, this.ev);
      for (const h of this.hands.values()) aimFrom(this.ps[h.i]); if (this.play) this.cross(now);
    }
    for (const p of this.ps) { const f = Math.exp(-dt * (Math.hypot(p.ox, p.oz) > .6 ? 7 : 13)); p.ox *= f; p.oz *= f; p.oa *= f; if (p.free) { p.fs += dt; if (p.late && speed(p) < .6 && this.calm(p.late) || p.fs > 4) { const a = p.late; p.free = 0; p.late = null; if (a) this.put(p, a, 0); } } } this.net(now);
  }
  // Шайба перешла середину: теперь её считает сосед
  cross(now) {
    for (const p of this.ps) { const s = p.side; if (!this.auth[s] || (s ? -p.z : p.z) > -.3) continue; p.side = 1 - s; if (p.held >= 0) { for (const [k, h] of this.hands) if (h.i === p.i) this.hands.delete(k); p.held = -1; } const m = { t: 'h', r: this.r, i: p.i, ts: Math.round(now), n: ++this.seq, p: this.pack(p) }; if (!this.auth[1 - s]) { p.free = this.seq; p.fs = 0; p.late = null; this.out.set(p.i, m); } this.ev('over', speed(p), p.x, p.z, p.i, s); this.send(s, m); }
  }
  pack(p) { return [p.i, r3(p.x), r3(p.z), r3(p.vx), r3(p.vz), r3(p.a % 6.2832), r3(p.w), p.held >= 0 ? 1 : p.shot ? 2 : 0, r3(p.aim)]; }
  net(now) {
    if (this.auth[0] && this.auth[1] || !this.play) return; const mine = this.ps.filter(p => this.auth[p.side]), slow = mine.length ? mine[this.rr++ % mine.length] : null, live = mine.some(p => p.held >= 0 || p.shot || speed(p) > 0); if (live) this.quiet = 0; else if (this.quiet > 2 && now - this.sent < 1000) return;
    if (!this.kick && now - this.sent < SEND) return; if (!live) this.quiet++; this.kick = false; this.sent = now; this.send(this.me, { t: 's', r: this.r, a: this.got, ts: Math.round(now), p: mine.filter(p => !live || p.held >= 0 || p.shot || speed(p) > 0 || p === slow || p.was).map(p => this.pack(p)) }); for (const p of mine) p.was = p.held >= 0 || p.shot || speed(p) > 0;
  }
  // ---- сообщения соседа: ставим в очередь и проигрываем в его времени с маленькой задержкой, ровно такой, какая нужна связи
  hear(m, now) {
    if (m.r !== this.r) return; const d = now - m.ts; this.heard = now; if (d < this.off) this.off = d; else this.off += Math.min(.4, (d - this.off) * .004); const j = d - this.off; this.jit = j > this.jit ? j : this.jit * .97 + j * .03; this.q.push(m);
  }
  playback(t) {
    const want = Math.max(28, Math.min(260, this.jit * 1.15 + 16)); this.buf += (want - this.buf) * .004; const tr = t - this.off - this.buf;
    while (this.q.length && this.q[0].ts <= tr) { const m = this.q.shift(), late = Math.min(.05, (tr - m.ts) / 1000); if (m.t === 'h') { this.got = m.n; const p = this.ps[m.i]; if (!this.auth[p.side]) { this.put(p, m.p, late); p.side = 1 - p.side; p.held = -1; p.free = 0; } } else for (const a of m.p) { const p = this.ps[a[0]]; if (!p || this.auth[p.side]) continue; if (p.free) { if (m.a < p.free) continue; if (a[7] !== 1 && (speed(p) > .6 || !this.calm(a))) { p.late = a; continue; } p.free = 0; p.late = null; } this.put(p, a, late); } }
  }
  put(p, a, late) { const X = p.x + p.ox, Z = p.z + p.oz, A = p.a + p.oa; p.x = a[1] + a[3] * late; p.z = a[2] + a[4] * late; p.vx = a[3]; p.vz = a[4]; p.a = a[5]; p.w = a[6]; p.aim = a[8]; p.shot = a[7] === 2; if (a[7] === 1) { const was = p.held >= 0; p.held = 9; p.tx = a[1] + a[3] * .066; p.tz = a[2] + a[4] * .066; if (was) { p.vx = a[3]; p.vz = a[4]; } } else p.held = -1; p.ox = X - p.x; p.oz = Z - p.z; let d = (A - p.a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; p.oa = d; const q = Math.hypot(p.ox, p.oz); this.err = Math.max(this.err || 0, q);  }
  ack(sd) { for (const i of [...this.out.keys()]) if (+sd[i] !== this.me) this.out.delete(i); }
  // после обрыва: досылаем перелетевшие, остальное сверяем по серверу
  resume(sd) { for (const p of this.ps) { p.free = 0; p.late = null; } for (const m of this.out.values()) this.send(this.me, m); for (const p of this.ps) { const s = +sd[p.i]; if (s !== p.side && !this.out.has(p.i)) { p.side = s; if ((s ? -p.z : p.z) < 1.1) { p.z = (s ? -1 : 1) * 2; p.vx = p.vz = 0; } } } this.kick = true; this.quiet = 0; }
  calm(a) { return a[7] !== 2 && a[3] * a[3] + a[4] * a[4] < .4; }
  count(s) { let n = 0; for (const p of this.ps) if (p.side === s) n++; return n; }
  get idle() { return !this.hands.size && this.ps.every(p => speed(p) === 0 && Math.abs(p.ox) < .002 && Math.abs(p.oz) < .002); }
}
export { REST, N };
