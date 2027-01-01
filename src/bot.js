// Бот играет руками: берёт шайбу, ведёт её пальцем к резинке, целится и отпускает. Ошибается по-человечески.
import { own, REST, DEEP, HW, R, AIM, predict, speed } from '../shared/phys.js';
export const LEVELS = [{ wait: [900, 1700], move: 820, err: .34, aim: .35, smart: .55 }, { wait: [420, 950], move: 600, err: .16, aim: .2, smart: .8 }, { wait: [130, 420], move: 400, err: .065, aim: .1, smart: .97 }];
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, rnd = (a, b) => a + Math.random() * (b - a), lim = (x, m = 0) => Math.max(R - HW + m, Math.min(HW - R - m, x));
const OFF = [0, .15, -.15, .3, -.3, .5, -.5, .75, -.75, 1, -1], STEPS = 1100; // шагов физики в голове за кадр: чтобы раздумья не тормозили телефон
// Сколько чужих стоит на пути руки от a до b: рукой их не сдвинуть
const block = (ps, me, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1; let n = 0; for (const q of ps) { if (own(q.i) === own(me)) continue; const t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.z - az) * dz) / l)), x = ax + dx * t - q.x, z = az + dz * t - q.z; if (x * x + z * z < (1.9 * R) ** 2) n++; } return n; };
// Дорога руки к резинке: прямо, а если на пути чужие, то в обход, по свободной полосе. Точки пути и сколько чужих всё равно мешает
function route(ps, me, x1, z1) {
  const p = ps[me], n0 = block(ps, me, p.x, p.z, x1, z1); let best = { n: n0, l: Math.hypot(x1 - p.x, z1 - p.z), w: [p.x, p.z, x1, z1] }; if (!n0) return best;
  for (let i = 0; i <= 10; i++) { const X = lim(-4 + .8 * i); for (const Z of [p.z, (p.z * 2 + z1) / 3, Math.sign(z1) * 1.2]) { const w = [p.x, p.z, X, Z, X, z1, x1, z1]; let n = 0, l = 0; for (let j = 0; j < 6; j += 2) { n += block(ps, me, w[j], w[j + 1], w[j + 2], w[j + 3]); l += Math.hypot(w[j + 2] - w[j], w[j + 3] - w[j + 1]); } if (n < best.n || n === best.n && l < best.l) best = { n, l, w }; } } return best;
}
const along = (q, e, o) => { let d = q.l * e; const w = q.w; for (let j = 0; j < w.length - 2; j += 2) { const l = Math.hypot(w[j + 2] - w[j], w[j + 3] - w[j + 1]); if (d <= l || j === w.length - 4) { const f = l ? Math.min(1, d / l) : 1; o[0] = w[j] + (w[j + 2] - w[j]) * f; o[1] = w[j + 1] + (w[j + 3] - w[j + 1]) * f; return o; } d -= l; } return o; };
export class Bot {
  constructor(g, side, level) { this.g = g; this.s = side; this.L = LEVELS[level]; this.t = 0; this.st = 'wait'; this.end = rnd(300, 900); this.miss = 0; this.job = null; this.res = {}; }
  // Ищет прицел: перебирает место и увод, берёт тот, что проходит в дырку. Думает частями, по нескольку проб за кадр
  *think() {
    const { g, s, res } = this, k = s ? -1 : 1, mine = g.ps.filter(p => this.ok(p)); if (!mine.length) return null; let best = null, left = STEPS;
    for (const p of mine) { const far = Math.abs(p.z) < 1.2 ? 4 : 0; for (let n = 0; n < 7; n++) { const x0 = lim(n ? p.x * rnd(-.2, 1) + rnd(-.8, .8) : p.x, .1), z = k * (REST + (DEEP - REST) * rnd(.72, 1)), way = block(g.ps, p.i, p.x, p.z, x0, k * REST); for (const dx of OFF) { const x = x0 + dx; if (Math.abs(x) > HW - R) continue; predict(g.ps, p.i, x, z, -dx * AIM, 150, 9, res); if ((left -= res.out.length * 9 + 9) < 0) { yield; left = STEPS; } if (!res.pass) continue; const c = Math.abs(p.x - x0) + Math.abs(Math.abs(p.z) - REST) * .5 + Math.abs(dx) * .6 + far + way + Math.random(); if (!best || c < best.c) best = { c, i: p.i, x0, x, z }; break; } } }
    // Рука в прошлый раз упёрлась в чужую или в дырку не попасть: бьёт чем придётся, чужие разлетятся
    if (!best || this.miss && Math.random() < .6 || Math.random() > this.L.smart) { const p = mine[Math.random() * mine.length | 0]; best = { i: p.i, x0: p.x, x: p.x + rnd(-.5, .5), z: k * (REST + (DEEP - REST) * rnd(.6, 1)) }; } best.x = lim(best.x + (Math.random() + Math.random() - 1) * this.L.err * 2); return best;
  }
  ok(p) { return p.side === this.s && own(p.i) === this.s && p.held < 0 && speed(p) < 3; }
  stop(t) { this.st = 'wait'; this.t = 0; this.end = t; this.job = null; }
  update(dt) {
    const g = this.g, K = 'b' + this.s, k = this.s ? -1 : 1; if (!g.play) { g.drop(K); return this.stop(rnd(250, 800)); } this.t += dt * 1000;
    if (this.st === 'wait') { if (this.t < this.end - 90) return; this.job ||= this.think(); if (!this.plan) { const r = this.job.next(); if (!r.done) return; if (!r.value) return this.stop(120); this.plan = r.value; } if (this.t < this.end) return; const a = this.a = this.plan, p = g.ps[a.i]; this.plan = this.job = null; if (!this.ok(p) || !g.grab(K, a.i, p.x, p.z)) return this.stop(150); a.q = route(g.ps, a.i, a.x0, k * (REST - .02)); a.d = this.L.move * (.55 + Math.min(1.6, a.q.l / 7) * .7); this.st = 'move'; this.t = 0; }
    else if (!g.hands.has(K)) this.stop(rnd(150, 400));
    else if (this.st === 'move') { const { a } = this, q = Math.min(1, this.t / a.d), e = ease(q), p = g.ps[a.i]; const o = along(a.q, e, this.o ||= [0, 0]); g.drag(K, o[0], o[1]); if (q >= 1) { if (Math.hypot(p.x - a.x0, p.z - k * REST) < .7) { this.st = 'pull'; this.t = 0; } else if (this.t > a.d + 260) { this.miss++; g.drop(K); this.stop(rnd(150, 400)); } } }
    else if (this.st === 'pull') { const { a } = this, D = this.L.move * .42, q = Math.min(1, this.t / D), e = ease(q); g.drag(K, a.x0 + (a.x - a.x0) * e, k * REST + (a.z - k * REST) * e); if (this.t > D + 60 + this.L.aim * 600) { this.miss = 0; g.drop(K); this.stop(rnd(...this.L.wait)); } }
  }
}
