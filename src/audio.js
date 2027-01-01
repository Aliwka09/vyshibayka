// Все звуки дерева и резинки синтезируются на лету, файлов нет.
let cr = null, ac, out, mus, on = { snd: 1, mus: 1 }, noise, hush, lastT = -1, lastN = 0;
// Айфон: переключатель «без звука» сбоку глушит звук веб-страниц, а после звонка, Siri или другого приложения звук может замолчать навсегда.
// Поэтому просим режим проигрывателя (старым версиям хватает беззвучной дорожки), а замерший движок собираем заново.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
function session() {
  try { if (navigator.audioSession) { if (navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; return; } } catch { }
  if (!IOS) return; if (!hush) { const n = 4410, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 44100, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); hush = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); hush.loop = true; hush.setAttribute('playsinline', ''); hush.disableRemotePlayback = true; }
  if (hush.paused) hush.play().catch(() => { });
}
function build() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac?.close?.().catch?.(() => { }); } catch { } ac = new A(); lastT = -1; cr = null; out = ac.createGain(); out.gain.value = .55; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .16; mus.connect(out);
  const b = noise = ac.createBuffer(1, ac.sampleRate * .6, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// Айфон включает звук только в миг, когда палец ОТПУСТИЛИ (touchend, click), а не когда коснулись. Движок, созданный на касании, числится работающим, но молчит:
// поэтому первый вход был немым. Создаём и будим движок только в разрешённый миг, запускаем пустой звук и проверяем, что часы движка правда пошли.
let dead = false, tries = 0, watch = 0;
const start = () => { if (!ac || ac.state === 'closed' || dead) { dead = false; build(); } if (!ac) return; if (ac.state !== 'running') ac.resume().catch(() => { }); try { const b = ac.createBufferSource(); b.buffer = noise; const g = ac.createGain(); g.gain.value = 0; b.connect(g); g.connect(ac.destination); b.start(0); } catch { } };
// Раз в 400 мс после касания: часы стоят, значит движок мёртвый. Дважды собираем заново сами, дальше ждём следующего касания
function check() {
  watch = 0; if (!ac || document.hidden || !on.snd && !on.mus) return; const live = ac.state === 'running' && ac.currentTime > lastT + .05; lastT = ac.currentTime;
  if (live) { tries = 0; dead = false; } else { dead = true; if (tries++ < 2) { start(); lastT = -1; look(); } } lastN = performance.now();
}
const look = () => { if (!watch) watch = setTimeout(check, 400); };
export function unlock(e) {
  if (e?.type === 'pointerup' && e.pointerType !== 'mouse') return; // за ним сразу придёт touchend, он и считается
  if (!on.snd && !on.mus) return mute(); session(); if (!ac || dead || ac.state !== 'running') { start(); lastT = -1; look(); } else if (performance.now() - lastN > 1500) { lastT = ac.currentTime; lastN = performance.now(); look(); }
}
// Всё выключено: не держим звук телефона, пусть играет чужая музыка
function mute() { hush?.pause(); if (ac?.state === 'running') ac.suspend().catch(() => { }); try { if (navigator.audioSession?.type === 'playback') navigator.audioSession.type = 'auto'; } catch { } }
export const setAudio = s => { on = s; if (!s.snd && !s.mus) mute(); else if (ac) session(); else try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } };
document.addEventListener('visibilitychange', () => { lastT = -1; if (document.hidden) hush?.pause(); if (!ac) return; document.hidden || !on.snd && !on.mus ? ac.suspend?.().catch?.(() => { }) : ac.resume().catch(() => { }); });
function tone(f, d, { type = 'sine', v = .3, to, at = 0, dst = out, a = .004 } = {}) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(dst); o.onended = () => g.disconnect(); o.start(t); o.stop(t + d + .02); }
function hiss(d, { f = 1200, to, v = .3, q = 1, type = 'bandpass', at = 0 } = {}) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(out); s.onended = () => g.disconnect(); s.start(t); s.stop(t + d); }

const r = Math.random;
const FX = {
  // стук дерева: короткий щелчок плюс два глухих тона доски
  puck(k) { const v = .1 + k * .42, f = 1150 + r() * 260; tone(f, .05 + k * .03, { type: 'triangle', v, to: f * .72 }); tone(f * 1.94, .025, { v: v * .5 }); hiss(.018, { f: 3600, v: v * .8, q: .8 }); },
  wall(k) { const v = .1 + k * .4, f = 300 + r() * 50; tone(f, .09 + k * .05, { type: 'triangle', v, to: f * .58 }); tone(f * 2.6, .035, { v: v * .4 }); hiss(.03, { f: 1400, v: v * .7, q: .7 }); },
  mid(k) { const v = .12 + k * .42, f = 430 + r() * 60; tone(f, .1, { type: 'triangle', v, to: f * .6 }); hiss(.03, { f: 1900, v: v * .7 }); },
  band(k) { tone(150, .1, { type: 'triangle', v: .08 + k * .12, to: 105 }); },
  let(k) { const f = 120 + k * 90; tone(f, .26, { type: 'sawtooth', v: .07 + k * .09, to: f * .55 }); tone(f * 2.02, .18, { type: 'triangle', v: .12 + k * .2, to: f * 1.2 }); hiss(.16, { f: 700, to: 3200, v: .06 + k * .22, q: .9 }); },
  // скрип резинки звучит всё время, пока тянут: один голос на всю игру, а не новый каждые 70 мс
  creak(k) { const t = ac.currentTime; if (!cr) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; g.gain.value = 0; o.connect(g); g.connect(out); o.start(); cr = { o, g }; } const f = 90 + k * 130 + r() * 12, v = .018 + k * .02, { o, g } = cr; o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f + 10 + k * 20, t + .07); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + .07); g.gain.setValueAtTime(0, t + .072); },
  grab() { tone(620, .05, { type: 'triangle', v: .12, to: 760 }); },
  pass() { [660, 990].forEach((f, i) => tone(f, .2, { v: .2, at: i * .07, type: 'triangle' })); hiss(.22, { f: 900, to: 4200, v: .12 }); },
  come() { tone(330, .2, { v: .18, to: 196, type: 'triangle' }); },
  tick() { tone(740, .09, { v: .24, type: 'triangle' }); tone(1480, .05, { v: .08 }); }, go() { tone(740, .34, { v: .24, type: 'triangle' }); tone(1110, .36, { v: .2, type: 'triangle' }); tone(1480, .3, { v: .1 }); },
  hurry() { tone(980, .06, { v: .14, type: 'square' }); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .28, { v: .22, at: i * .11, type: 'triangle' })); }, lose() { [440, 392, 330].forEach((f, i) => tone(f, .32, { v: .18, at: i * .16, type: 'triangle' })); },
  round() { [587, 784, 988].forEach((f, i) => tone(f, .22, { v: .2, at: i * .09, type: 'triangle' })); }, bad() { [392, 311].forEach((f, i) => tone(f, .26, { v: .17, at: i * .13, type: 'triangle' })); },
  ui() { tone(520, .045, { type: 'triangle', v: .16, to: 400 }); hiss(.012, { f: 2600, v: .12 }); }, buy() { [784, 988, 1319].forEach((f, i) => tone(f, .16, { v: .17, at: i * .06, type: 'triangle' })); }, no() { tone(200, .14, { type: 'square', v: .08, to: 150 }); }, pop() { tone(420, .09, { v: .2, to: 840 }); }, join() { [494, 740].forEach((f, i) => tone(f, .18, { v: .2, at: i * .09, type: 'triangle' })); },
};
const LAST = {}; let heap = 0, heapT = 0;
// Много ударов разом сливаются в кашу и грузят телефон: не чаще раза в 28 мс на звук и не больше 9 за 100 мс, совсем слабые касания молчат
export function sfx(n, k = .5) { if (!ac || !on.snd || ac.state !== 'running') return; const t = performance.now(); if (t - (LAST[n] || 0) < (n === 'creak' ? 74 : 28) || k < .035 && (n === 'puck' || n === 'wall' || n === 'mid')) return; if (t - heapT > 100) { heapT = t; heap = 0; } if (++heap > 9) return; LAST[n] = t; try { FX[n]?.(Math.max(0, Math.min(1, k))); } catch { } }
