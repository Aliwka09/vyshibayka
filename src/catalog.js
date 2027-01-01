import { T, paint } from './kit.js';
const P = (x, pts, close = true) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); close && x.closePath(); }, PI = Math.PI;
// Рисунки на шайбах: белым по кругу радиусом 60
export const ICONS = {
  star: x => { P(x, Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + i * PI / 5, d = i % 2 ? 24 : 54; return [Math.cos(a) * d, Math.sin(a) * d]; })); x.fill(); },
  bolt: x => { P(x, [[10, -56], [-32, 8], [-4, 8], [-12, 56], [32, -12], [4, -12]]); x.fill(); },
  target: x => { for (const r of [50, 28]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); },
  swirl: x => { x.beginPath(); for (let i = 0; i < 70; i++) { const a = i * .19, r = 4 + i * .72; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); },
  leaf: x => { x.beginPath(); x.moveTo(-40, 42); x.bezierCurveTo(-52, -20, -8, -52, 46, -46); x.bezierCurveTo(50, 12, 12, 50, -40, 42); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 6; P(x, [[-40, 42], [26, -28]], false); x.stroke(); x.globalCompositeOperation = 'source-over'; },
  snow: x => { x.lineWidth = 7; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * PI / 3); P(x, [[0, 0], [0, -52]], false); x.stroke(); P(x, [[-13, -44], [0, -30], [13, -44]], false); x.stroke(); x.restore(); } },
  gear: x => { x.beginPath(); for (let i = 0; i < 32; i++) { const a = i * PI / 16 + .1, d = i % 4 < 2 ? 54 : 40; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); x.arc(0, 0, 18, 0, 7, true); x.fill(); },
  orn: x => { x.lineWidth = 8; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * PI / 2); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -8); x.bezierCurveTo(s * 2, -38, s * 30, -52, s * 31, -32); x.bezierCurveTo(s * 31, -20, s * 17, -20, s * 17, -30); x.stroke(); } x.restore(); } x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); },
  mount: x => { P(x, [[-54, 34], [-18, -30], [0, -4], [16, -24], [54, 34]]); x.fill(); x.beginPath(); x.arc(32, -38, 10, 0, 7); x.fill(); },
  paw: x => { x.beginPath(); x.ellipse(0, 20, 27, 22, 0, 0, 7); x.fill(); for (const [a, b] of [[-36, -6], [-14, -30], [14, -30], [36, -6]]) { x.beginPath(); x.ellipse(a, b, 11, 15, a * .012, 0, 7); x.fill(); } },
  rocket: x => { x.beginPath(); x.moveTo(0, -56); x.bezierCurveTo(26, -32, 24, 6, 16, 28); x.lineTo(-16, 28); x.bezierCurveTo(-24, 6, -26, -32, 0, -56); x.arc(0, -14, 9, 0, 7, true); x.fill(); for (const s of [-1, 1]) { P(x, [[s * 20, 4], [s * 38, 38], [s * 18, 30]]); x.fill(); } P(x, [[-8, 36], [8, 36], [0, 56]]); x.fill(); },
  crown: x => { P(x, [[-46, 34], [-52, -26], [-24, -2], [0, -42], [24, -2], [52, -26], [46, 34]]); x.fill(); },
};
const phys = (c, o) => new T.MeshPhysicalMaterial({ color: c, ...o });
export const FINISH = {
  gloss: c => phys(c, { roughness: .34, clearcoat: .8, clearcoatRoughness: .18 }), wood: c => { const m = paint('#e6bf88').clone(); m.color.set(c).lerp(new T.Color('#f0cf9c'), .42); return m; },
  metal: c => phys(c, { roughness: .24, metalness: .85, clearcoat: .6, envMapIntensity: 3.2 }), glass: c => phys(new T.Color(c).lerp(new T.Color('#fff'), .06), { roughness: .05, transparent: true, opacity: .84, clearcoat: 1, envMapIntensity: 2.4 }), rubber: c => phys(new T.Color(c).multiplyScalar(.62), { roughness: .9 }),
};
export const PUCKS = {
  star: { n: 'Звезда', i: 'star', f: 'gloss', p: 0 }, target: { n: 'Мишень', i: 'target', f: 'rubber', p: 0 }, leaf: { n: 'Лист', i: 'leaf', f: 'wood', p: 80 }, bolt: { n: 'Молния', i: 'bolt', f: 'gloss', p: 120 }, paw: { n: 'Лапа', i: 'paw', f: 'rubber', p: 160 }, swirl: { n: 'Вихрь', i: 'swirl', f: 'gloss', p: 200 },
  snow: { n: 'Льдинка', i: 'snow', f: 'glass', p: 300 }, orn: { n: 'Ою', i: 'orn', f: 'wood', p: 340 }, mount: { n: 'Горы', i: 'mount', f: 'gloss', p: 400 }, gear: { n: 'Шестерня', i: 'gear', f: 'metal', p: 500 }, rocket: { n: 'Ракета', i: 'rocket', f: 'metal', p: 640 }, crown: { n: 'Корона', i: 'crown', f: 'metal', p: 900 },
};
