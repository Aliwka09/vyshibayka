// Аккаунты: логин, пароль, сессии и сохранение. Нужна только база с exec(sql, ...args).toArray().
// Пароль не хранится: лежит его отпечаток PBKDF2 со своей солью. Ключ сессии тоже лежит отпечатком, сам он только на телефоне.
import { cleanLogin, loginKey, badPass } from '../shared/login.js';
const ITER = 100000, DEVICES = 10, HOUR = 36e5, DAY = 864e5, MAX = 8000, CAP = 9999999;
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), rnd = n => hex(crypto.getRandomValues(new Uint8Array(n))), sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; }, goodKey = k => typeof k === 'string' && /^[a-f0-9]{64}$/.test(k), obj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const hash = async (p, salt, it) => { const k = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: it }, k, 256)); };
const int = (v, hi = CAP) => typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0, str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').slice(0, n) : '', id = v => typeof v === 'string' && /^\w{1,14}$/.test(v) ? v : '';
// Сохранение собирается заново только из известных полей. null: это не сохранение
export function cleanProf(o) {
  if (!obj(o) || typeof o.coins !== 'number' || !obj(o.own)) return null; const p = { v: 2, name: str(o.name, 12), coins: int(o.coins), own: {}, d: id(o.d), k: id(o.k), b: id(o.b), wish: id(o.wish), gd: str(o.gd, 10) }; for (const k of ['gn', 'ti', 'win', 'play']) p[k] = int(o[k]); for (const k of ['seen', 'nm']) p[k] = o[k] ? 1 : 0; p.lvl = int(o.lvl, 2); p.w = int(o.w, 3) || 2;
  for (const k of Object.keys(o.own).slice(0, 200)) if (/^[dkb]\w{1,13}$/.test(k) && o.own[k]) p.own[k] = 1; p.tk = (Array.isArray(o.tk) ? o.tk : []).slice(0, 3).filter(obj).map(t => ({ i: int(t.i, 99), v: int(t.v, 9999) })); return JSON.stringify(p).length > MAX ? null : p;
}
export class Accounts {
  constructor(db, now = Date.now) {
    this.now = now; this.q = (s, ...a) => db.exec(s, ...a).toArray(); this.cleanAt = 0;
    for (const s of ['acc(uid TEXT PRIMARY KEY, k TEXT NOT NULL UNIQUE, login TEXT NOT NULL, salt TEXT NOT NULL, pass TEXT NOT NULL, it INTEGER NOT NULL, made INTEGER NOT NULL, rev INTEGER NOT NULL, prof TEXT NOT NULL)', 'ses(h TEXT PRIMARY KEY, uid TEXT NOT NULL, at INTEGER NOT NULL)', 'tries(k TEXT PRIMARY KEY, n INTEGER NOT NULL, till INTEGER NOT NULL, at INTEGER NOT NULL)', 'ip(k TEXT PRIMARY KEY, n INTEGER NOT NULL, at INTEGER NOT NULL)']) this.q(`CREATE TABLE IF NOT EXISTS ${s} WITHOUT ROWID`); this.q('CREATE INDEX IF NOT EXISTS ses_uid ON ses(uid)');
  }
  clean() { const n = this.now(); if (n < this.cleanAt) return; this.cleanAt = n + DAY; this.q('DELETE FROM tries WHERE at < ?', n - DAY); this.q('DELETE FROM ip WHERE at < ?', n - DAY); this.q('DELETE FROM ses WHERE at < ?', n - 400 * DAY); }
  // Счётчик на адрес. Сам адрес не храним, только отпечаток
  ipWait(k, max) { const r = this.q('SELECT n, at FROM ip WHERE k = ?', k)[0], n = this.now(); return r && n - r.at < HOUR && r.n >= max ? r.at + HOUR - n : 0; }
  ipAdd(k) { const n = this.now(), r = this.q('SELECT n, at FROM ip WHERE k = ?', k)[0], live = r && n - r.at < HOUR; this.q('INSERT OR REPLACE INTO ip VALUES (?, ?, ?)', k, live ? r.n + 1 : 1, live ? r.at : n); }
  open(uid, h) { this.q('INSERT OR REPLACE INTO ses VALUES (?, ?, ?)', h, uid, this.now()); for (const x of this.q('SELECT h FROM ses WHERE uid = ? ORDER BY at DESC', uid).filter(x => x.h !== h).slice(DEVICES - 1)) this.q('DELETE FROM ses WHERE h = ?', x.h); }
  view(a) { return { s: 200, login: a.login, rev: a.rev, prof: JSON.parse(a.prof) }; }
  // Ключ сессии придумывает телефон: если ответ потерялся по дороге, повтор с тем же ключом вернёт готовый аккаунт, а не «логин занят»
  async create({ login, pass, key, prof }, ip) {
    const name = cleanLogin(login), p = cleanProf(prof), bad = badPass(pass, name); if (!name) return { s: 400, error: 'login' }; if (bad) return { s: 400, error: bad }; if (!goodKey(key) || !p) return { s: 400, error: 'bad' };
    const k = loginKey(name), h = await sha(key), i = 'n' + (await sha('v' + ip)).slice(0, 24); this.clean(); const busy = () => { const o = this.q('SELECT * FROM acc WHERE k = ?', k)[0]; if (o) return this.q('SELECT uid FROM ses WHERE h = ?', h)[0]?.uid === o.uid ? this.view(o) : { s: 409, error: 'taken' }; const w = this.ipWait(i, 20); return w ? { s: 429, error: 'wait', wait: Math.ceil(w / 1000) } : null; };
    let no = busy(); if (no) return no; const salt = rnd(16), ph = await hash(pass, salt, ITER); no = busy(); if (no) return no; // пока считали, логин могли занять
    const uid = rnd(8); this.q('INSERT INTO acc VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)', uid, k, name, salt, ph, ITER, this.now(), JSON.stringify(p)); this.ipAdd(i); this.open(uid, h); return { s: 200, login: name, rev: 1 };
  }
  // Проверка пароля с защитой от подбора: после пяти промахов ждать всё дольше. Попытка пишется до проверки, чтобы пачка запросов не проскочила мимо
  async check(k, pass, ip) {
    const n = this.now(), i = 'l' + (await sha('v' + ip)).slice(0, 24); this.clean(); const w = this.ipWait(i, 40); if (w) return { s: 429, error: 'wait', wait: Math.ceil(w / 1000) }; const t = this.q('SELECT * FROM tries WHERE k = ?', k)[0]; if (t && t.till > n) return { s: 429, error: 'wait', wait: Math.ceil((t.till - n) / 1000) };
    const c = (t && n - t.at < DAY ? t.n : 0) + 1; this.q('INSERT OR REPLACE INTO tries VALUES (?, ?, ?, ?)', k, c, c >= 5 ? n + Math.min(HOUR, 3e4 * 2 ** (c - 5)) : 0, n); const a = this.q('SELECT * FROM acc WHERE k = ?', k)[0], ph = await hash(typeof pass === 'string' ? pass.slice(0, 64) : '', a?.salt || 'нет такого', a?.it || ITER);
    if (!a || !same(ph, a.pass)) { this.ipAdd(i); return { s: 403, error: 'wrong' }; } this.q('DELETE FROM tries WHERE k = ?', k); return { s: 200, a };
  }
  async login({ login, pass, key }, ip) { const k = loginKey(login); if (!goodKey(key)) return { s: 400, error: 'bad' }; if (!k || typeof pass !== 'string' || !pass) return { s: 403, error: 'wrong' }; const r = await this.check(k, pass, ip); if (r.s !== 200) return r; this.open(r.a.uid, await sha(key)); return this.view(this.q('SELECT * FROM acc WHERE uid = ?', r.a.uid)[0]); }
  async who(key) { if (!goodKey(key)) return null; const h = await sha(key), r = this.q('SELECT a.*, s.at FROM ses s JOIN acc a ON a.uid = s.uid WHERE s.h = ?', h)[0]; if (r && this.now() - r.at > 7 * DAY) this.q('UPDATE ses SET at = ? WHERE h = ?', this.now(), h); return r || null; }
  async me({ key, rev }) { const a = await this.who(key); if (!a) return { s: 401, error: 'auth' }; const v = this.view(a); if (v.rev === rev) delete v.prof; return v; }
  // Запись принимается только поверх той версии, которую телефон видел. Иначе 409 и свежая: телефон сложит изменения сам
  async put({ key, rev, prof }) {
    const a = await this.who(key); if (!a) return { s: 401, error: 'auth' }; const p = cleanProf(prof); if (!p || !Number.isInteger(rev)) return { s: 400, error: 'bad' }; if (a.rev !== rev) return { ...this.view(a), s: 409, error: 'rev' };
    p.own = { ...JSON.parse(a.prof).own, ...p.own }; const v = JSON.stringify(p); if (v === a.prof) return { s: 200, rev }; this.q('UPDATE acc SET rev = ?, prof = ? WHERE uid = ?', rev + 1, v, a.uid); return { s: 200, rev: rev + 1 };
  }
  async pass({ key, old, pass }, ip) { const a = await this.who(key); if (!a) return { s: 401, error: 'auth' }; const bad = badPass(pass, a.login); if (bad) return { s: 400, error: bad }; const r = await this.check(a.k, old, ip); if (r.s !== 200) return r; const salt = rnd(16), ph = await hash(pass, salt, ITER); this.q('UPDATE acc SET salt = ?, pass = ?, it = ? WHERE uid = ?', salt, ph, ITER, a.uid); this.q('DELETE FROM ses WHERE uid = ? AND h != ?', a.uid, await sha(key)); return { s: 200 }; } // остальные устройства выходят
  async out({ key }) { if (goodKey(key)) this.q('DELETE FROM ses WHERE h = ?', await sha(key)); return { s: 200 }; }
}
