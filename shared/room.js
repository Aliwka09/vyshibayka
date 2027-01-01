// Правила матча. Один и тот же код на сервере и в игре с ботом. Сервер шайбы не двигает: он знает, на чьей они стороне, считает раунды и пересылает остальное.
import { own } from './phys.js';
export const PROTO = 2, N = 10, COUNT = 3000, REST = 2600, LIMIT = 150000, EXTRA = 30000, AWAY = 30000, GRACE = 650, BOARDS = ['wood', 'ice', 'walnut', 'field', 'night', 'hoop', 'track', 'garage', 'neon', 'carbon', 'lava', 'rug', 'stealth', 'space'], WINS = [1, 2, 3];
const txt = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
export const clean = p => ({ name: txt(p?.name, 12) || 'Игрок', d: txt(p?.d, 12), k: txt(p?.k, 12) });
export class Room {
  // send(сторона, сообщение)
  constructor(send, now = Date.now) { this.send = send; this.now = now; this.pl = [null, null]; this.phase = 'lobby'; this.set = { b: 'wood', w: 2 }; this.score = [0, 0]; this.r = 0; this.sides = ''; this.last = [null, null]; this.end = 0; this.zero = [0, 0]; this.win = -1; this.again = [0, 0]; this.start = 0; this.dur = 0; this.at = [0, 0]; }
  all(m) { for (const s of [0, 1]) if (this.pl[s]) this.send(s, m); }
  state(s) { return { t: 'st', v: PROTO, me: s, ph: this.phase, pl: this.pl.map(p => p && { name: p.name, d: p.d, k: p.k, on: p.on, bot: p.bot }), set: this.set, sc: this.score, r: this.r, sd: this.sides, left: Math.max(0, this.end - this.now()), win: this.win, ag: this.again, dur: this.dur }; }
  sync() { for (const s of [0, 1]) if (this.pl[s]) this.send(s, this.state(s)); }
  join(p, tok, bot) { let s = this.pl.findIndex(q => q && q.tok === tok); if (s < 0) { s = this.pl.findIndex(q => !q); if (s < 0) return -1; this.pl[s] = { ...clean(p), tok, bot: !!bot, on: true }; } else Object.assign(this.pl[s], clean(p), { on: true }); this.sync(); return s; }
  // Связь пропала: место держим. Ушёл сам: место свободно, матч окончен
  off(s) { if (this.pl[s]) { this.pl[s].on = false; this.pl[s].at = this.now(); this.sync(); } }
  leave(s) { if (!this.pl[s]) return; this.pl[s] = null; if (s === 0 && this.pl[1]) { this.pl = [this.pl[1], null]; } this.reset(); this.sync(); }
  reset() { this.phase = 'lobby'; this.score = [0, 0]; this.win = -1; this.again = [0, 0]; this.sides = ''; this.last = [null, null]; }
  begin() { this.score = [0, 0]; this.win = -1; this.again = [0, 0]; this.round(); }
  round() { this.r++; this.phase = 'count'; this.end = this.now() + COUNT; this.sides = '0000011111'; this.last = [null, null]; this.zero = [0, 0]; this.at = [0, 0]; this.win = -1; this.sync(); }
  // Сколько СВОИХ шайб ещё на своей стороне. Ноль: раунд выигран, чужие не в счёт
  count(s) { let n = 0; for (let i = 0; i < N; i++) if (own(i) === s && +this.sides[i] === s) n++; return n; }
  msg(s, m) {
    const p = this.pl[s]; if (!p || !m) return;
    if (m.t === 's') { if (m.r === this.r && this.phase === 'play') { this.last[s] = m; this.send(1 - s, m); } return; }
    if (m.t === 'h') { if (m.r !== this.r || this.phase !== 'play') return; const i = m.i | 0; if (i < 0 || i >= N) return; if (+this.sides[i] === s) { this.sides = this.sides.slice(0, i) + (1 - s) + this.sides.slice(i + 1); this.at[own(i)] = this.now(); this.send(1 - s, m); } this.all({ t: 'k', r: this.r, sd: this.sides }); this.check(); return; }
    if (m.t === 'q') { const k = m.k | 0; if (k >= 0 && k < 8 && this.now() - (p.qt || 0) > 900) { p.qt = this.now(); this.all({ t: 'q', s, k }); } return; }
    if (m.t === 'me') { Object.assign(p, clean(m)); this.sync(); return; }
    if (m.t === 'set' && s === 0 && (this.phase === 'lobby' || this.phase === 'fin')) { if (BOARDS.includes(m.b)) this.set.b = m.b; if (WINS.includes(m.w)) this.set.w = m.w; this.sync(); return; }
    if (m.t === 'start' && s === 0 && this.phase === 'lobby' && this.pl[1]?.on) return this.begin();
    if (m.t === 'again' && this.phase === 'fin') { this.again[s] = 1; if (this.pl[1 - s]?.bot) this.again[1 - s] = 1; if (this.again[0] && this.again[1]) this.begin(); else this.sync(); return; }
    if (m.t === 'lobby' && this.phase === 'fin') { this.reset(); this.sync(); }
  }
  check() { for (const s of [0, 1]) { if (this.count(s)) this.zero[s] = 0; else this.zero[s] ||= this.now(); } }
  tick() {
    const n = this.now(); for (const s of [0, 1]) { const p = this.pl[s]; if (p && !p.on && this.busy && n - p.at > AWAY) { this.onGone?.(s); this.all({ t: 'gone' }); return this.leave(s); } }
    if (this.phase === 'count' && n >= this.end) { this.phase = 'play'; this.start = n; this.end = n + LIMIT; this.sync(); }
    else if (this.phase === 'play') { const z = this.zero; let w = -1; for (const s of [0, 1]) if (z[s] && n - z[s] >= GRACE && (w < 0 || z[s] < z[w])) w = s; if (w >= 0) this.take(w, n); else if (n >= this.end && !z[0] && !z[1]) this.late(n); } // оба закончили почти разом: выиграл тот, кто раньше
    else if (this.phase === 'rend' && n >= this.end) { if (this.score[this.win] >= this.set.w) { this.phase = 'fin'; this.again = [0, 0]; this.sync(); } else this.round(); }
  }
  // Время вышло: у кого меньше своих, тот и победил. Поровну: полминуты до первой шайбы. Опять поровну: выиграл тот, кто раньше дошёл до этого счёта. Никто не сыграл: раунд заново, без очка
  late(n) { const a = this.count(0), b = this.count(1), t = this.at; if (a !== b) return this.take(a < b ? 0 : 1, n); if (n < this.end + EXTRA) return; if (t[0] !== t[1]) return this.take(!t[1] || t[0] && t[0] < t[1] ? 0 : 1, n); this.win = -1; this.dur = n - this.start; this.phase = 'rend'; this.end = n + REST; this.sync(); }
  take(w, n) { this.score[w]++; this.win = w; this.dur = n - this.start; this.phase = 'rend'; this.end = n + REST; this.sync(); }
  get busy() { return this.phase === 'count' || this.phase === 'play' || this.phase === 'rend'; }
  dump() { const { pl, phase, set, score, r, sides, last, end, zero, win, again, start, dur, at } = this; return { pl, phase, set, score, r, sides, last, end, zero, win, again, start, dur, at }; }
  load(d) { Object.assign(this, d); }
}
