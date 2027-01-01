// Мир матча на телефоне. Свои шайбы считает хозяин половины, чужие повторяются по его сообщениям той же физикой, поэтому видны плавно и с точными отскоками.
import { DT, R, HW as FW, fence, own, layout, step, speed, clampHold, aimFrom, pulled, REST, DEEP, N } from '../shared/phys.js';
const SLOT = .29, r3 = v => Math.round(v * 1000) / 1000, SEND = 64, HAND = 31; // как часто шлём шайбы, мс: пока тянут рукой, вдвое чаще
export class Game {
  // auth: какие половины считаем сами. send(сторона, сообщение). ev: звук и искры
  constructor({ me = 0, auth = [true, true], send = () => { }, ev = () => { } }) { this.me = me; this.auth = auth; this.send = send; this.ev = (k, v, x, z, i, j) => { if (k === 'puck') { const a = this.ps[i], b = this.ps[j], n = Math.max(a.free, b.free); if (n) { if (!this.auth[a.side] && a.held < 0) { a.free = n; a.fs = 0; } if (!this.auth[b.side] && b.held < 0) { b.free = n; b.fs = 0; } } } ev(k, v, x, z, i, j); }; this.r = 0; this.play = false; this.reset(0); }
  // glide: шайбы съезжают на старт с тех мест, где были
  reset(r, sd, glide) { const old = glide && this.ps; this.r = r; this.ps = layout(); for (const p of this.ps) { if (sd && p.side !== +sd[p.i]) { p.side = +sd[p.i]; p.x = -3.4 + 1.7 * (p.i % 5); p.z = p.side ? -1.35 : 1.35; } /* вошли посреди раунда: перелетевшие кладём на ту сторону, где они по счёту, иначе они «перелетят» обратно */ p.ox = p.oz = p.oa = p.ux = p.uz = p.ua = 0; if (old) { p.ox = old[p.i].X - p.x; p.oz = old[p.i].Z - p.z; } p.X = p.qx = p.x + p.ox; p.Z = p.qz = p.z + p.oz; p.y = p.hop = p.stuck = 0; p.lv = 2; if (old && Math.abs(p.ox) + Math.abs(p.oz) > .3) this.jump(p, .55); p.A = p.a; p.lx = p.x; p.lz = p.z; p.free = 0; p.fs = 0; p.late = null; } this.acc = 0; this.hands = new Map(); this.q = []; this.out = new Map(); this.sent = 0; this.quiet = 0; this.off = Infinity; this.jit = 30; this.buf = 50; this.heard = 0; this.pt = -Infinity; this.seq = 0; this.got = 0; this.rr = 0; }
  // ---- руки: k это номер пальца (или 'bot')
  grab(k, i, x, z) { if (this.hands.get(k)?.end) this.let(k); const p = this.ps[i]; if (!this.play || !p || p.held >= 0 || !this.auth[p.side] || own(p.i) !== p.side || this.hands.has(k)) return false; // берём только свои и только на своей стороне
    const h = { i, dx: p.X - x, dz: p.Z - z, x: p.x, z: p.z, nx: p.x, nz: p.z, px: x, pz: z, sx: 0, sz: 0, end: false }; this.hands.set(k, h); p.held = 1; p.shot = false; p.x0 = p.x; p.aim = 0; p.tx = p.x; p.tz = p.z; p.free = 0; this.kick = true; return true; }
  // Взяли за край: пока палец едет, шайба подплывает под него. Считаем от пройденного пути, а не от числа событий: у экранов оно разное
  drag(k, x, z) { const h = this.hands.get(k); if (!h || h.end) return; const p = this.ps[h.i], f = Math.exp(-.4 * Math.hypot(x - h.px, z - h.pz)); h.px = x; h.pz = z; h.dx *= f; h.dz *= f; const c = clampHold(p.side, x + h.dx, z + h.dz); h.nx = c[0]; h.nz = c[1]; }
  // Отпустили. Если палец после последнего кадра успел уехать, шайба сначала доедет до него: быстрый рывок не теряется и при 30 к/с
  drop(k) { const h = this.hands.get(k); if (!h || h.end) return null; if (this.play && Math.abs(h.nx - h.x) + Math.abs(h.nz - h.z) > .02) { h.end = true; return Math.max(0, Math.min(1, (Math.abs(h.nz) - REST) / (DEEP - REST))); } return this.let(k); }
  let(k) { const h = this.hands.get(k), p = this.ps[h.i], d = pulled(p); this.hands.delete(k); p.held = -1; if (d > .04) { aimFrom(p); p.shot = true; p.vx = p.vz = 0; p.w = 0; this.ev('let', d, p.x, p.z, p.i); } else { const dx = h.nx - p.x, dz = h.nz - p.z, l = Math.hypot(dx, dz); if (l > .15) { p.vx = dx / l * 5; p.vz = dz / l * 5; } const v = speed(p), m = v > 5 ? 5 / v : 1; // упёрлась в чужую, а палец дальше: слабый толчок, чтобы её нельзя было запереть
    p.vx *= m; p.vz *= m; p.sh = 2; } this.kick = true; return d; }
  dropAll() { for (const k of [...this.hands.keys()]) this.let(k); }
  // ---- кадр
  frame(dt, now) {
    dt = Math.min(dt, .1); this.acc += dt; const n = Math.floor(this.acc / DT + 1e-6), ps = this.ps; this.acc = Math.max(0, this.acc - n * DT); const t0 = now - this.acc * 1000 - n * DT * 1000, H = this.hands.size > 0;
    if (H && n) for (const h of this.hands.values()) { h.sx = (h.nx - h.x) / n; h.sz = (h.nz - h.z) / n; }
    for (let i = 1; i <= n; i++) {
      if (H) for (const h of this.hands.values()) { h.x += h.sx; h.z += h.sz; const p = ps[h.i]; p.tx = h.x; p.tz = h.z; } if (this.q.length) this.playback(t0 + i * DT * 1000);
      if (i === n) for (const p of ps) { p.lx = p.x; p.lz = p.z; p.la = p.a; } step(ps, this.ev);
      if (H) for (const h of this.hands.values()) aimFrom(ps[h.i]); if (this.play) this.cross(now);
    }
    if (H && n) for (const [k, h] of this.hands) if (h.end) this.let(k);
    // На экране: между двумя последними шагами физики, ровно там, где время кадра. Своя рука без задержки. Поправка от соседа сходит мягко: разгон и торможение, без рывка
    const a = this.acc / DT; for (const p of ps) {
      if (p.ox || p.oz || p.oa || p.ux || p.uz) { const W = 12 / (1 + .15 * (Math.abs(p.ox) + Math.abs(p.oz))), e = Math.exp(-W * dt); let q = p.ux + W * p.ox; p.ox = (p.ox + q * dt) * e; p.ux = (p.ux - W * q * dt) * e; q = p.uz + W * p.oz; p.oz = (p.oz + q * dt) * e; p.uz = (p.uz - W * q * dt) * e; q = p.ua + W * p.oa; p.oa = (p.oa + q * dt) * e; p.ua = (p.ua - W * q * dt) * e; if (Math.abs(p.ox) + Math.abs(p.oz) + Math.abs(p.oa) < .002) p.ox = p.oz = p.oa = p.ux = p.uz = p.ua = 0; }
      const f = p.held >= 0 && p.held !== 9 ? 1 : a; p.X = p.lx + (p.x - p.lx) * f + p.ox; p.Z = p.lz + (p.z - p.lz) * f + p.oz; if (p.ox || p.oz) { const x = Math.max(R - FW, Math.min(FW - R, p.X)), z = Math.max(-DEEP, Math.min(DEEP, p.Z)); if (x !== p.X) { p.ox += x - p.X; p.ux = 0; p.X = x; } if (z !== p.Z) { p.oz += z - p.Z; p.uz = 0; p.Z = z; } } /* поправка не уводит за борт */ p.A = p.la + (p.a - p.la) * f + p.oa;
      if (p.free) { p.fs += dt; if (p.late && speed(p) < .6 && this.calm(p.late) || p.fs > 4) { const a = p.late; p.free = 0; p.late = null; if (a) this.put(p, a, 0); } }
    } this.solid(dt); this.net(now);
  }
  // Шайба в воздухе: перелетает на место по дуге, каждая на своей высоте. Так расставляем раунд и выручаем запертую
  jump(p, t) { p.hop = p.hopT = t; p.hx0 = p.qx; p.hz0 = p.qz; p.stuck = 0; }
  // свободно ли место, куда она должна встать
  room(p) { for (const q of this.ps) if (q !== p && Math.hypot(q.X - p.x, q.Z - p.z) < 2 * R - .05) return false; return true; }
  // Рисунок тоже твёрдый. Чужие шайбы доезжают до места, которое прислал сосед, и раньше делали это сквозь остальные. Теперь каждая едет по доске как настоящая: упёрлась, обошла сбоку. Не смогла за полсекунды: перепрыгнула.
  // Кто кого двигает: 3 моя рука, 2 то, что считает этот телефон, 1 то, что подстраивается под соседа
  solid(dt) {
    const ps = this.ps, N = ps.length, D = 2 * R; let m = 0; for (let i = 0; i < N; i++) { const p = ps[i]; if (p.hop) { p.hop = Math.max(0, p.hop - dt); if (p.hop < 1e-4) { p.hop = p.y = 0; p.qx = p.X; p.qz = p.Z; } } const gap = Math.abs(p.X - p.qx) + Math.abs(p.Z - p.qz); p.lv = p.held >= 0 && p.held !== 9 && (p.lv === 3 || gap < .6) ? 3 : p.held < 0 && this.auth[p.side] && !p.free && !p.ox && !p.oz && gap < (p.lv > 1 ? 9 : .06) ? 2 : 1; if (!p.hop) m = Math.max(m, Math.abs(p.X - p.qx), Math.abs(p.Z - p.qz)); }
    const n = Math.max(1, Math.min(14, Math.ceil(m / .22))); for (let s = n; s > 0; s--) {
      for (let i = 0; i < N; i++) { const p = ps[i]; if (p.hop) continue; let dx = p.X - p.qx, dz = p.Z - p.qz; if (p.lv > 1) { p.qx += dx / s; p.qz += dz / s; continue; }
        const v = p.qz < 0 ? -1 : 1, far = Math.abs(p.qz); let L = Math.sqrt(dx * dx + dz * dz); if (L < 1e-6) continue; const top = Math.max(speed(p) * 1.3, 4 + 8 * L) * dt / n; // догоняет не быстрее этого: далеко скорее, у цели мягко
        if (L > .3 && Math.abs(p.qx) > SLOT && (p.Z * v < 0 && far >= 1.02 || far < 1.02)) { dx = (p.qx < 0 ? -SLOT : SLOT) * .6 - p.qx; dz = far >= 1.02 ? v * 1.06 - p.qz : 0; L = Math.sqrt(dx * dx + dz * dz) || 1; } // место за перегородкой: сначала к проходу, потом сквозь него
        const k = Math.min(1 / s, top / L); p.qx += dx * k; p.qz += dz * k; }
      for (let k = s > 1 ? 2 : 6; k > 0; k--) { let hit = false; for (let i = 1; i < N; i++) for (let j = 0; j < i; j++) { const a = ps[i], b = ps[j]; if (a.hop || b.hop) continue; let dx = b.qx - a.qx, dz = b.qz - a.qz, q = dx * dx + dz * dz; if (q >= D * D - 1e-4) continue; hit = true; const l = Math.sqrt(q) || 1e-6, o = D - l, w = a.lv === b.lv ? .5 : a.lv > b.lv ? 0 : 1; dx /= l; dz /= l; if (q < 1e-9) { dx = 1; dz = 0; }
        // лоб в лоб: чуть вбок, в ту сторону, где цель, чтобы обойти, а не упереться
        const t = a.lv === b.lv ? 0 : o * .35, g = a.lv < b.lv ? a : b, c = (g.X - g.qx) * -dz + (g.Z - g.qz) * dx, e = c > 0 || c === 0 && g.i % 2 ? t : -t; a.qx -= dx * o * w; a.qz -= dz * o * w; b.qx += dx * o * (1 - w); b.qz += dz * o * (1 - w); if (t) { g.qx -= dz * e; g.qz += dx * e; } }
        for (let i = 0; i < N; i++) if (ps[i].lv === 1 && !ps[i].hop) fence(ps[i]); if (!hit) break; }
    }
    for (let i = 0; i < N; i++) { const p = ps[i]; p.jamd = false; if (p.lv === 1 && !p.hop) for (let j = 0; j < N; j++) { const q = ps[j], x = q.qx - p.qx, z = q.qz - p.qz; if (j !== i && !q.hop && x * x + z * z < (D - .12) * (D - .12)) p.jamd = true; } } // втиснута туда, где места нет
    for (let i = 0; i < N; i++) { const p = ps[i];
      if (p.hop) { const k = 1 - p.hop / p.hopT, e = k * k * (3 - 2 * k); p.qx = p.hx0 + (p.X - p.hx0) * e; p.qz = p.hz0 + (p.Z - p.hz0) * e; p.y = Math.sin(Math.PI * k) * (1 + i * .55); p.X = p.qx; p.Z = p.qz; continue; }
      const dx = p.qx - p.X, dz = p.qz - p.Z, l = Math.abs(dx) + Math.abs(dz); p.X = p.qx; p.Z = p.qz; if (p.lv > 1) continue; if (l > .7) { if ((p.stuck += dt) > .7 && this.room(p)) this.jump(p, .32); } else p.stuck = Math.max(0, p.stuck - dt); if (p.jamd && this.room(p)) this.jump(p, .32);
    }
  }
  // Шайба перешла середину: теперь её считает сосед
  cross(now) {
    for (const p of this.ps) { const s = p.side; if (!this.auth[s] || (s ? -p.z : p.z) > -.3) continue; p.side = 1 - s; if (p.held >= 0) { for (const [k, h] of this.hands) if (h.i === p.i) this.hands.delete(k); p.held = -1; } const m = { t: 'h', r: this.r, i: p.i, ts: Math.round(now), n: ++this.seq, p: this.pack(p) }; if (!this.auth[1 - s]) { p.free = this.seq; p.fs = 0; p.late = null; this.out.set(p.i, m); } this.ev('over', speed(p), p.x, p.z, p.i, s); this.send(s, m); }
  }
  pack(p) { return [p.i, r3(p.x), r3(p.z), r3(p.vx), r3(p.vz), r3(p.a % 6.2832), r3(p.w), p.held >= 0 ? 1 : p.shot ? 2 : p.sh ? 2 + p.sh : 0, r3(p.aim)]; }
  net(now) {
    if (this.auth[0] && this.auth[1] || !this.play) return; const mine = this.ps.filter(p => this.auth[p.side]), slow = mine.length ? mine[this.rr++ % mine.length] : null, live = mine.some(p => p.held >= 0 || p.shot || speed(p) > 0); if (live) this.quiet = 0; else if (this.quiet > 2 && now - this.sent < 1000) return;
    if (!this.kick && now - this.sent < (this.hands.size ? HAND : SEND)) return; if (!live) this.quiet++; this.kick = false; this.sent = now; this.send(this.me, { t: 's', r: this.r, a: this.got, ts: Math.round(now), p: mine.filter(p => !live || p.held >= 0 || p.shot || speed(p) > 0 || p === slow || p.was).map(p => this.pack(p)) }); for (const p of mine) p.was = p.held >= 0 || p.shot || speed(p) > 0;
  }
  // ---- сообщения соседа: ставим в очередь и проигрываем в его времени с маленькой задержкой, ровно такой, какая нужна связи
  hear(m, now) {
    if (m.r !== this.r) return; const d = now - m.ts; this.heard = now; if (d < this.off) this.off = d; else this.off += Math.min(.4, (d - this.off) * .004); const j = d - this.off; this.jit = j > this.jit ? j : this.jit * .97 + j * .03; this.q.push(m);
  }
  playback(t) {
    const want = Math.max(28, Math.min(260, this.jit * 1.15 + 16)); this.buf += (want - this.buf) * .004; const tr = t - this.off - this.buf;
    while (this.q.length && this.q[0].ts <= tr) { const m = this.q.shift(), late = Math.min(.05, (tr - m.ts) / 1000); if (m.t === 'h') { this.got = m.n; const p = this.ps[m.i]; if (!this.auth[p.side]) { this.put(p, m.p, late); p.side = 1 - p.side; p.held = -1; p.free = 0; } } else for (const a of m.p) { const p = this.ps[a[0]]; if (!p || this.auth[p.side]) continue; if (p.free) { if (m.a < p.free) continue; if (a[7] !== 1 && (speed(p) > .6 || !this.calm(a))) { p.late = a; continue; } p.free = 0; p.late = null; } this.put(p, a, late); } }
  }
  put(p, a, late) { const X = p.x + p.ox, Z = p.z + p.oz, A = p.a + p.oa; p.x = a[1] + a[3] * late; p.z = a[2] + a[4] * late; p.vx = a[3]; p.vz = a[4]; p.a = a[5]; p.w = a[6]; p.aim = a[8]; p.shot = a[7] === 2; p.sh = a[7] > 2 ? a[7] - 2 : 0; if (a[7] === 1) { const was = p.held >= 0; p.held = 9; p.tx = a[1] + a[3] * .036; p.tz = a[2] + a[4] * .036; if (was) { p.vx = a[3]; p.vz = a[4]; } } else p.held = -1; p.ox = X - p.x; p.oz = Z - p.z; let d = (A - p.a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; p.oa = d; const q = Math.hypot(p.ox, p.oz); this.err = Math.max(this.err || 0, q);  }
  ack(sd) { for (const i of [...this.out.keys()]) if (+sd[i] !== this.me) this.out.delete(i); }
  // после обрыва: досылаем перелетевшие, остальное сверяем по серверу
  resume(sd) { for (const p of this.ps) { p.free = 0; p.late = null; } for (const m of this.out.values()) this.send(this.me, m); for (const p of this.ps) { const s = +sd[p.i]; if (s !== p.side && !this.out.has(p.i)) { p.side = s; if ((s ? -p.z : p.z) < 1.1) { const z = (s ? -1 : 1) * 2; p.oz += p.z - z; p.lz += z - p.z; p.z = z; p.vx = p.vz = 0; } } } this.kick = true; this.quiet = 0; }
  calm(a) { return a[7] !== 2 && a[3] * a[3] + a[4] * a[4] < .4; }
  count(s) { let n = 0; for (const p of this.ps) if (own(p.i) === s && p.side === s) n++; return n; }
  get idle() { return !this.hands.size && this.ps.every(p => speed(p) === 0 && Math.abs(p.ox) < .002 && Math.abs(p.oz) < .002); }
}
export { REST, N };
