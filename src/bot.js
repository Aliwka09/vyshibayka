// Бот играет руками: берёт шайбу, ведёт её пальцем к резинке, целится и отпускает. Ошибается по-человечески.
import { REST, DEEP, HW, R, AIM, predict, speed, EZ } from '../shared/phys.js';
export const LEVELS = [{ wait: [900, 1700], move: 820, err: .34, aim: .35, smart: .55 }, { wait: [420, 950], move: 600, err: .16, aim: .2, smart: .8 }, { wait: [130, 420], move: 400, err: .065, aim: .1, smart: .97 }];
const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, rnd = (a, b) => a + Math.random() * (b - a);
export class Bot {
  constructor(g, side, level) { this.g = g; this.s = side; this.L = LEVELS[level]; this.t = 0; this.st = 'wait'; this.end = rnd(300, 900); this.miss = 0; }
  // Ищет прицел: перебирает место и увод, берёт тот, что проходит в дырку
  plan() {
    const { g, s } = this, k = s ? -1 : 1, mine = g.ps.filter(p => p.side === s && p.held < 0 && speed(p) < 3); if (!mine.length) return null; let best = null;
    for (const p of mine) { const far = Math.abs(p.z) < 1.2 ? 4 : 0; for (let n = 0; n < 7; n++) { const x0 = Math.max(R - HW + .1, Math.min(HW - R - .1, n ? p.x * rnd(-.2, 1) + rnd(-.8, .8) : p.x)), z = k * (REST + (DEEP - REST) * rnd(.72, 1)); for (const dx of [0, .15, -.15, .3, -.3, .5, -.5, .75, -.75, 1, -1]) { const x = x0 + dx; if (Math.abs(x) > HW - R) continue; const q = predict(g.ps, p.i, x, z, -dx * AIM, 150, 99); if (!q.pass) continue; const c = Math.abs(p.x - x0) + Math.abs(Math.abs(p.z) - REST) * .5 + Math.abs(dx) * .6 + far + Math.random(); if (!best || c < best.c) best = { c, i: p.i, x0, x, z }; break; } } }
    if (!best || Math.random() > this.L.smart) { const p = mine[Math.random() * mine.length | 0]; best = { i: p.i, x0: p.x, x: p.x + rnd(-.5, .5), z: k * (REST + (DEEP - REST) * rnd(.6, 1)) }; } const e = this.L.err * (1 + Math.min(1, this.miss * 0)); best.x = Math.max(R - HW, Math.min(HW - R, best.x + (Math.random() + Math.random() - 1) * e * 2)); return best;
  }
  update(dt) {
    const g = this.g; if (!g.play) { g.drop('b' + this.s); this.st = 'wait'; this.t = 0; this.end = rnd(250, 800); return; } this.t += dt * 1000; const K = 'b' + this.s, k = this.s ? -1 : 1;
    if (this.st === 'wait') { if (this.t < this.end) return; const a = this.a = this.plan(); if (!a) { this.t = 0; this.end = 120; return; } const p = g.ps[a.i]; if (!g.grab(K, a.i, p.x, p.z)) { this.t = 0; this.end = 150; return; } a.sx = p.x; a.sz = p.z; a.d = this.L.move * (.55 + Math.min(1, Math.hypot(a.x0 - p.x, k * REST - p.z) / 7) * .7); this.st = 'move'; this.t = 0; }
    else if (!g.hands.has(K)) { this.st = 'wait'; this.t = 0; this.end = rnd(150, 400); }
    else if (this.st === 'move') { const { a } = this, q = Math.min(1, this.t / a.d), e = ease(q); g.drag(K, a.sx + (a.x0 - a.sx) * Math.min(1, e * 1.15), a.sz + (k * (REST - .02) - a.sz) * e); if (q >= 1) { this.st = 'pull'; this.t = 0; } }
    else if (this.st === 'pull') { const { a } = this, D = this.L.move * .42, q = Math.min(1, this.t / D), e = ease(q); g.drag(K, a.x0 + (a.x - a.x0) * e, k * REST + (a.z - k * REST) * e); if (this.t > D + 60 + this.L.aim * 600) { g.drop(K); this.st = 'wait'; this.t = 0; this.end = rnd(...this.L.wait); } }
  }
}
