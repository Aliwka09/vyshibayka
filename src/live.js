// Живая доска в меню: настоящая игра, в которой два бота играют сами с собой, без звука
import { Game } from './game.js'; import { Bot } from './bot.js';
export class Live {
  constructor(sc) { this.sc = sc; this.t = 0; this.end = 0; const g = this.g = new Game({ ev: (k, v, x, z, i, s) => this.ev(k, v, x, z, i, s) }); g.play = true; this.bots = [new Bot(g, 0, 1), new Bot(g, 1, 1)]; this.bots[1].end = 1500; }
  ev(k, v, x, z, i, s) { const c = this.sc, q = Math.min(1, v / 26); if (k === 'puck' || k === 'wall' || k === 'mid') { if (v > 9) c.spark(x, z, q * .8); } else if (k === 'shot') c.bands[z > 0 ? 0 : 1].kick(v / 46 * .8); else if (k === 'over' && s === (i < 5 ? 0 : 1)) { c.goal(c.pc[s].css); c.shake = 0; c.heroes[s]?.set('joy', .9); c.heroes[1 - s]?.set('oh', .8); } }
  update(dt, now) {
    const { g, sc } = this; this.t += dt; for (const b of this.bots) b.update(dt); g.frame(dt, now);
    if (!this.end) { for (const s of [0, 1]) if (!g.count(s)) { this.end = this.t + 2.4; g.dropAll(); g.play = false; sc.heroes[s]?.set('win', 2.2); sc.heroes[1 - s]?.set('lose', 2.2); } if (this.t > 75) this.end = this.t; }
    else if (this.t > this.end) { g.reset(g.r + 1, null, true); g.play = true; this.end = 0; this.t = 0; }
    const lk = s => { for (const h of g.hands.values()) if (g.ps[h.i].side === s) return g.ps[h.i].x / 5; return 0; }; sc.look = [-lk(0), lk(1)];
  }
}
