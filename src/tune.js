// Нашиды: свой в меню и свой на лунке (public/snd). Обработаны и сделаны тихими заранее, art/sound8d.py: на айфоне громкость из кода не меняется.
// Айфон даёт играть только тому проигрывателю, который запустили касанием. Файл к этому мигу может ещё грузиться, поэтому запускаем тишину, а потом подменяем.
const TR = __SND__; // какие файлы есть: menu, game
const url = { ...(window.SND || {}) }, asked = {}, pos = {}; let el = null, want = '', on = false, armed = false;
const still = () => { const n = 4410, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 44100, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };
const load = k => { if (url[k] || asked[k] || !TR.includes(k)) return; asked[k] = true; fetch('/snd/' + k + '.m4a?2').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { url[k] = URL.createObjectURL(b.type.startsWith('audio') ? b : new Blob([b], { type: 'audio/mp4' })); apply(); }).catch(() => { asked[k] = false; }); };
// Ставит нужную запись. Каждая продолжается с того места, где её прервали
function put(k) { if (el.dataset.k === k) return; const was = el.dataset.k; if (url[was]) pos[was] = el.currentTime; el.dataset.k = k; el.src = url[k]; if (pos[k]) { const t = pos[k]; el.addEventListener('loadedmetadata', () => { if (el.dataset.k === k) el.currentTime = t; }, { once: true }); } }
const go = () => on && TR.includes(want);
function apply() {
  if (!el || !armed) return; if (!go() || document.hidden || !url[want]) { if (go()) load(want); if (!el.paused && el.dataset.k !== 's') el.pause(); return; }
  put(want); if (el.paused) el.play().catch(() => { armed = false; }); // не дали: запустит следующее касание
}
// Касание: здесь айфон разрешает звук
export function tuneTouch() {
  if (!go() || armed && !el.paused) return; if (!el) { el = new Audio(); el.loop = true; el.setAttribute('playsinline', ''); el.disableRemotePlayback = true; }
  if (url[want]) put(want); else { load(want); if (!el.dataset.k) { el.dataset.k = 's'; el.src = still(); } } el.play().then(() => { armed = true; apply(); }).catch(() => { });
}
// k: 'menu' или 'game'. mus: музыка включена в настройках
export function tune(k, mus) { want = k; on = !!mus; apply(); }
export const tuneHas = k => TR.includes(k);
export const tuneLoad = () => { if (on) { load('menu'); setTimeout(() => load('game'), 4000); } };
export const tuneState = () => ({ want, on, armed, url: Object.keys(url).join(), playing: el && !el.paused && el.dataset.k !== 's' ? el.dataset.k : '', t: el?.currentTime || 0 });
document.addEventListener('visibilitychange', apply);
