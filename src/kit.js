import * as T from 'three'; import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { T, RoundedBoxGeometry }; export const PI = Math.PI;
let seed = 5; export const reseed = s => { seed = s; }; export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
export const grain = (x, w, h, a, b, n = 900, al = .16) => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const X = R() * w, k = 4 + R() * 16; x.strokeStyle = b; x.globalAlpha = al * (.25 + R()); x.lineWidth = .6 + R() * 2.4; x.beginPath(); for (let y = -20; y <= h + 20; y += 40) { const q = X + Math.sin(y / (160 + k * 20) + i) * k; y < 0 ? x.moveTo(q, y) : x.lineTo(q, y); } x.stroke(); } x.globalAlpha = 1; };
let gm; const grainMap = () => gm ||= (t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 1); return t; })(tex(256, 256, (x, w, h) => { reseed(9); grain(x, w, h, '#ffffff', '#9a7a58', 420, .13); }));
const cache = new Map();
// Краска по дереву: цвет, лёгкие волокна, тонкий лак
export const paint = (c, o = {}) => { const k = c + JSON.stringify(o); if (!cache.has(k)) cache.set(k, new T.MeshPhysicalMaterial({ color: c, roughness: .45, clearcoat: .55, clearcoatRoughness: .25, map: o.flat ? null : grainMap(), ...Object.fromEntries(Object.entries(o).filter(([q]) => q !== 'flat')) })); return cache.get(k); };
const gcache = new Map(); export const geo = (k, f) => { if (!gcache.has(k)) gcache.set(k, f()); return gcache.get(k); };
export const add = (p, g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; };
export const lathe = (k, pts, seg = 36) => geo('l' + k, () => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg));
