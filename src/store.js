// Сохранение на телефоне
import { HEROES } from './hero.js'; import { PUCKS } from './catalog.js';
const K = 'vysh1', D = { name: '', coins: 60, d: 'master', k: 'star', own: {}, snd: 1, mus: 1, dots: 1, vib: 1, q: -1, aq: -1, lvl: 0, b: 'wood', w: 2, seen: 0, win: 0, play: 0 };
let s; try { s = { ...D, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch { s = { ...D }; } if (!HEROES[s.d]) s.d = 'master'; if (!PUCKS[s.k]) s.k = 'star'; s.own ||= {};
export const S = s; export const save = () => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { } };
export const has = (t, id) => !(t === 'd' ? HEROES : PUCKS)[id].p || !!s.own[t + id]; export const tok = () => { if (!s.tok) { s.tok = [...crypto.getRandomValues(new Uint8Array(15))].map(b => b.toString(16).padStart(2, '0')).join(''); save(); } return s.tok; };
export const me = () => ({ name: s.name || 'Игрок', d: s.d, k: s.k });
