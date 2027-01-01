// Ровный ход и качество. Телефон в энергосбережении показывает ровно 30 кадров в секунду: это потолок экрана, а не слабый телефон, и снижать картинку бесполезно.
const PER = [1000 / 120, 1000 / 90, 1000 / 60, 1000 / 30], mid = a => a[a.length >> 1];
export class Pace {
  // get: текущее качество. set(q, верно): поставить; верно = помогло, можно запомнить
  constructor(get, set) { this.get = get; this.set = set; this.a = []; this.idle = []; this.base = 0; this.per = 1000 / 60; this.last = 0; this.err = 0; this.bad = 0; this.slow = 0; this.want = -1; this.trial = null; this.stuck = false; this.now = null; }
  // ---- время кадра: метки экрана дрожат на миллисекунды, а кадры стоят ровно через период. Возвращает секунды
  tick(t) {
    const d = this.last ? t - this.last : this.per; this.last = t; if (d > 250 || d <= 0) { this.err = 0; return d <= 0 ? 0 : .1; } this.raw = d; const r = this.r ||= []; r[this.ri = ((this.ri ?? -1) + 1) % 24] = d; if (this.ri === 23 || r.length < 24 && this.ri % 8 === 7) { const m = mid([...r].sort((a, b) => a - b)); let b = m; for (const p of PER) if (Math.abs(m - p) < p * .12) b = p; this.per = b; }
    const k = Math.max(1, Math.round(d / this.per)), v = k * this.per; if (Math.abs(d - v) > this.per * .35) { this.err = 0; return Math.min(.1, d / 1000); } this.err += d - v; const c = this.err * .1; this.err -= c; return Math.min(100, v + c) / 1000; // остаток отдаём понемногу: часы игры не уходят от настоящих
  }
  // ---- потолок экрана: несколько кадров без рисования (на заставке, после возвращения в игру)
  probe(d) { this.idle.push(d); if (this.idle.length < 12) return true; this.base = mid(this.idle.slice(2).sort((a, b) => a - b)); this.idle = []; return false; }
  // ---- нагрузка: кадр матча. d: сколько прошло, js: сколько считали сами, мс
  feed(d) {
    if (d > 250) return; const a = this.a; a.push(d); if (a.length < 90) return; const s = [...a].sort((x, y) => x - y), m = mid(s), base = Math.max(this.base, 1000 / 60), miss = a.filter(x => x > base * 1.5).length / a.length; a.length = 0; this.now = { m, miss };
    if (this.trial) { (this.trial.r ||= []).push(m * (1 + miss)); return; } if (m > base * 1.25 || miss > .2) this.bad++; else this.bad = Math.max(0, this.bad - 1);
  }
  // ---- между раундами: здесь и только здесь меняется картинка
  rest() {
    this.a.length = 0; const t = this.trial, q = this.get();
    if (t) { if (!t.r) return; const now = mid(t.r.sort((a, b) => a - b)); this.trial = null; this.bad = 0; if (now > t.was * .88) { this.stuck = true; this.set(t.q, false); } else this.set(q, true); return; } // не помогло: возвращаем как было и больше не трогаем
    if (this.bad >= 2 && q > 0 && !this.stuck && this.now) { this.trial = { q, was: this.now.m * (1 + this.now.miss) }; this.bad = 0; this.set(q - 1, false); }
  }
}
