// Сохранение на телефоне: монеты, покупки, задания, ежедневный подарок
import { HEROES } from './hero.js'; import { PUCKS } from './catalog.js'; import { THEMES } from './themes.js';
export const LIST = { k: PUCKS, d: HEROES, b: THEMES }; const FREE = { d: 'master', k: 'star', b: 'wood' };
const K = 'vysh1', D = { name: '', coins: 60, d: 'master', k: 'star', own: {}, snd: 1, mus: 1, dots: 1, vib: 1, q: -1, aq: -1, gl: 0, glb: 0, lvl: 0, b: 'wood', w: 2, seen: 0, win: 0, play: 0, gd: '', gn: 0, tk: null, ti: 0, nm: 0, wish: '', v: 2 };
let s, old = null; try { old = JSON.parse(localStorage.getItem(K) || 'null'); } catch { } s = { ...D, ...(old || {}) }; if (!s.own || typeof s.own !== 'object') s.own = {};
// Раньше все пять досок были бесплатными: у кого игра уже стоит, они остаются
if (old && !old.v) { for (const b of ['walnut', 'field', 'night']) s.own['b' + b] = 1; s.v = 2; } s.coins = Math.max(0, Math.floor(+s.coins || 0));
// Эти доски убраны из игры: кто успел купить, получает монеты назад
for (const [b, p] of [['sea', 220], ['sand', 300], ['marble', 480]]) if (s.own['b' + b]) { delete s.own['b' + b]; s.coins += p; }
let hook = null; export const onSave = f => { hook = f; }; export const S = s; export const save = quiet => { if (quiet !== 1) hook?.(); try { localStorage.setItem(K, JSON.stringify(s)); } catch { } };
export const has = (t, id) => !!LIST[t][id] && (!LIST[t][id].p || !!s.own[t + id]); for (const t in LIST) if (!LIST[t][s[t]]) s[t] = LIST[t][FREE[t]] ? FREE[t] : Object.keys(LIST[t])[0];
export const tok = () => { if (!s.tok) { s.tok = [...crypto.getRandomValues(new Uint8Array(15))].map(b => b.toString(16).padStart(2, '0')).join(''); save(); } return s.tok; };
export const me = () => ({ name: s.name || 'Игрок', d: s.d, k: s.k });
export const buy = (t, id) => { const p = LIST[t][id].p; if (has(t, id) || s.coins < p) return false; s.coins -= p; s.own[t + id] = 1; if (s.wish === t + id) s.wish = ''; save(); return true; };
// Что покупать следующим: то, на что игрок смотрел, иначе самое дешёвое из того, чего нет
export const next = () => { const w = s.wish; if (w && LIST[w[0]]?.[w.slice(1)] && !has(w[0], w.slice(1))) return { t: w[0], id: w.slice(1), p: LIST[w[0]][w.slice(1)].p }; let b = null; for (const t in LIST) for (const id in LIST[t]) { const p = LIST[t][id].p; if (!has(t, id) && (!b || p < b.p)) b = { t, id, p }; } return b; };
// ---------- подарок раз в день: сумма известна заранее и растёт семь дней, дальше держится. Пропуск дня ничего не сбрасывает
export const GIFT = [30, 40, 50, 60, 70, 85, 100]; const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const gift = () => ({ on: day() > s.gd, n: Math.min(s.gn, 6), sum: GIFT[Math.min(s.gn, 6)] }); export const takeGift = () => { const g = gift(); if (!g.on) return 0; s.coins += g.sum; s.gd = day(); s.gn++; save(); return g.sum; };
// ---------- задания: всегда три, сделанное сменяется следующим
const TASKS = [['puck', 20, 40, 'Закинь 20 шайб'], ['play', 2, 30, 'Сыграй 2 матча'], ['round', 3, 40, 'Выиграй 3 раунда'], ['win', 2, 60, 'Выиграй 2 матча'], ['net', 1, 60, 'Сыграй с другом по сети'], ['fast', 1, 50, 'Выиграй раунд быстрее 30 секунд'], ['puck', 50, 80, 'Закинь 50 шайб'], ['mid', 1, 70, 'Обыграй среднего бота'], ['lead', 1, 60, 'Выиграй раунд, пока у соперника 3 шайбы'], ['round', 8, 90, 'Выиграй 8 раундов'], ['dry', 1, 70, 'Выиграй матч всухую'], ['win', 5, 130, 'Выиграй 5 матчей'], ['hard', 1, 120, 'Обыграй сильного бота'], ['play', 6, 80, 'Сыграй 6 матчей']];
const draw = () => { for (let n = 0; n < 40; n++) { const i = s.ti++ % TASKS.length; if (!s.tk.some(t => t && t.i === i) && !(TASKS[i][0] === 'net' && globalThis.DEMO)) return { i, v: 0 }; } return { i: 0, v: 0 }; };
const fix = () => { for (const t in LIST) if (!has(t, s[t])) s[t] = FREE[t]; if (!Array.isArray(s.tk) || s.tk.length !== 3 || s.tk.some(t => !TASKS[t?.i])) { s.tk = []; s.ti = 0; for (let i = 0; i < 3; i++) s.tk.push(draw()); } }; fix();
export const tasks = () => s.tk.map(t => { const [k, n, r, x] = TASKS[t.i]; return { k, n, r, x, v: Math.min(n, t.v), ok: t.v >= n }; }); export const ready = () => tasks().filter(t => t.ok).length;
// событие матча; ответ: сколько заданий закрылось прямо сейчас
export const did = (k, n = 1) => { let c = 0; for (const t of s.tk) { const q = TASKS[t.i]; if (q[0] !== k || t.v >= q[1]) continue; t.v += n; if (t.v >= q[1]) c++; } if (k !== 'puck') save(); return c; };
export const claim = j => { const t = s.tk[j]; if (!t || t.v < TASKS[t.i][1]) return 0; const r = TASKS[t.i][2]; s.coins += r; s.tk[j] = draw(); save(); return r; };
export const reward = (win, net, lvl, w) => win ? Math.round((net ? 80 : [30, 50, 80][lvl]) * [0, .6, 1, 1.4][w] / 5) * 5 : w === 1 ? 10 : 15;
// ---------- то, что живёт в аккаунте. Звук, графика и прочие настройки остаются у телефона
const PROF = ['name', 'coins', 'own', 'd', 'k', 'b', 'lvl', 'w', 'gd', 'gn', 'tk', 'ti', 'win', 'play', 'seen', 'nm', 'wish', 'v'], copy = o => JSON.parse(JSON.stringify(o));
export const snap = () => copy(Object.fromEntries(PROF.map(k => [k, s[k]]))), fresh = () => copy({ ...Object.fromEntries(PROF.map(k => [k, D[k]])), own: {}, seen: s.seen });
export const apply = p => { const f = fresh(); for (const k of PROF) s[k] = copy(p[k] ?? f[k]); if (!s.own || typeof s.own !== 'object') s.own = {}; fix(); save(1); };
// Два телефона играли одновременно: my это здесь, base то, что оба видели последним, srv то, что на сервере. Монеты и счётчики складываются, покупки не теряются
export const merge = (my, base, srv) => { const o = copy(srv), eq = k => JSON.stringify(my[k]) === JSON.stringify(base[k]); for (const k of PROF) { if (k === 'own') o.own = { ...srv.own, ...my.own }; else if (['coins', 'win', 'play', 'gn', 'ti'].includes(k)) o[k] = Math.max(0, (srv[k] || 0) + (my[k] || 0) - (base[k] || 0)); else if (k === 'gd') o.gd = my.gd > srv.gd ? my.gd : srv.gd; else if (!eq(k)) o[k] = copy(my[k]); } return o; };
