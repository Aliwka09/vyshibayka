// Физика доски. Без случайностей и без часов: одинаковый ввод даёт одинаковый результат на обоих телефонах.
// x вдоль короткой стороны, z вдоль длинной. Сторона 0 живёт при z > 0, сторона 1 при z < 0.
export const DT = 1 / 240, W = 9.6, L = 19, HW = W / 2, HL = L / 2, R = .8, EZ = 7.2, E = .085, GATE = 2.2, WT = .25, N = 10;
const K = 725, PRE = .35, MU = 12.5, DR = .34, VMAX = 46, EW = .74, EP = .9, EM = .66, FT = .12; // резинка, её натяг, трение о доску, упругость борта, шайб и перегородки, трение боком
export const REST = EZ - R - E, DEEP = HL - R - .14; // где шайба касается спокойной резинки и докуда можно тянуть
const ROW = [[-3.3, 3.1], [-1.75, 4.5], [0, 5.3], [1.75, 4.5], [3.3, 3.1]];
export const own = i => i < 5 ? 0 : 1; // чья шайба: первые пять стороны 0
export const puck = (i, x, z) => ({ i, x, z, vx: 0, vz: 0, a: 0, w: 0, side: z > 0 ? 0 : 1, held: -1, tx: 0, tz: 0, shot: false, band: 0, jam: 0, x0: x, aim: 0, sh: 0, lx: x, lz: z, la: 0 }); // sh: трогала рука, а не резинка (снимает выстрел или удар летящей), 2: её бросили рукой, слабый толчок чужой она передаёт; l*: где была шаг назад
export const layout = () => Array.from({ length: N }, (_, i) => { const s = i < 5 ? 1 : -1, [x, z] = ROW[i % 5]; return puck(i, x * s, z * s); });
export const speed = p => Math.sqrt(p.vx * p.vx + p.vz * p.vz);
export const clampHold = (side, x, z) => { const s = side ? -1 : 1; return [Math.max(R - HW, Math.min(HW - R, x)), s * Math.max(WT + R + .02, Math.min(DEEP, s * z))]; };
// Сила резинки на шайбу: тянут оба хвоста, каждый к своему гвоздику
function bandForce(p, s, o) {
  const d = s * p.z + R + E - EZ; if (d <= 0) return false; const ax = -HW - p.x, bx = HW - p.x, l1 = Math.sqrt(ax * ax + d * d), l2 = Math.sqrt(bx * bx + d * d), f = K * (l1 + l2 - W + PRE);
  o.x = f * (ax / l1 + bx / l2); o.z = -s * f * (d / l1 + d / l2); return true;
}
const F = { x: 0, z: 0 };
// Прицел: шайбу, уже упёртую в резинку, можно увести вбок. Она полетит в обратную сторону, как из рогатки. x0: где коснулась резинки
export const AIM = 1 / 5.5; export function aimFrom(p) { if (Math.abs(p.z) < REST) { p.x0 = p.x; p.aim = 0; return; } p.x0 = Math.max(p.x - 1.8, Math.min(p.x + 1.8, p.x0)); p.aim = (p.x0 - p.x) * AIM; }
// Удар о неподвижное: нормаль смотрит на шайбу
function bounce(p, nx, nz, e, ev, k) {
  const vn = p.vx * nx + p.vz * nz; if (vn >= 0) return; const tx = -nz, tz = nx, vt = p.vx * tx + p.vz * tz - p.w * R, q = vn > -1.2 ? 0 : e, j = -(1 + q) * vn, m = Math.max(-FT * j, Math.min(FT * j, -vt / 3));
  p.vx += j * nx + m * tx; p.vz += j * nz + m * tz; p.w -= 2 * m / R; if (ev && vn < -.8) ev(k, -vn, p.x - nx * R, p.z - nz * R, p.i);
}
function midwall(p, ev) {
  if (Math.abs(p.z) > WT + R) return; const s = p.x < 0 ? -1 : 1, qx = Math.max(GATE / 2, Math.abs(p.x)) * s, qz = Math.max(-WT, Math.min(WT, p.z)); let dx = p.x - qx, dz = p.z - qz, d = Math.sqrt(dx * dx + dz * dz); if (d >= R) return;
  if (d < 1e-6) { dx = 0; dz = p.side ? -1 : 1; d = 1; p.z = dz * (WT + R); } else { dx /= d; dz /= d; p.x = qx + dx * R; p.z = qz + dz * R; } bounce(p, dx, dz, EM, ev, 'mid');
}
function walls(p, ev) {
  if (p.x > HW - R) { p.x = HW - R; bounce(p, -1, 0, EW, ev, 'wall'); } else if (p.x < R - HW) { p.x = R - HW; bounce(p, 1, 0, EW, ev, 'wall'); }
  if (p.z > DEEP) { p.z = DEEP; bounce(p, 0, -1, .4, ev, 'wall'); } else if (p.z < -DEEP) { p.z = -DEEP; bounce(p, 0, 1, .4, ev, 'wall'); } midwall(p, ev);
}
// То же без скоростей: точка q.qx, q.qz не заходит в борта и перегородку (для рисунка на экране)
export function fence(q) {
  q.qx = Math.max(R - HW, Math.min(HW - R, q.qx)); q.qz = Math.max(-DEEP, Math.min(DEEP, q.qz)); if (Math.abs(q.qz) >= WT + R) return; const x = Math.max(GATE / 2, Math.abs(q.qx)) * (q.qx < 0 ? -1 : 1), z = Math.max(-WT, Math.min(WT, q.qz)), dx = q.qx - x, dz = q.qz - z, d = Math.sqrt(dx * dx + dz * dz); if (d >= R) return;
  if (d < 1e-6) q.qz = (q.side ? -1 : 1) * (WT + R); else { q.qx = x + dx / d * R; q.qz = z + dz / d * R; }
}
// Сдвинутое рукой: сама шайба в пальцах и свои, которых она толкает. Чужую так не сдвинуть, она стоит как гвоздь, отлетает только от шайбы, пущенной резинкой.
const SLOW = 5, LINE = WT + R + .06; // быстрее рукой не толкнуть, и за середину тоже: в проход можно только выстрелить
function pair(a, b, ev, k) {
  const dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz; if (q >= 4 * R * R) return; const d = Math.sqrt(q) || 1e-6, nx = q ? dx / d : 1, nz = q ? dz / d : 0, o = 2 * R - d, ha = a.held >= 0, hb = b.held >= 0, same = own(a.i) === own(b.i);
  if (a.sh && !hb && !b.sh && speed(b) > 1) a.sh = 0; if (b.sh && !ha && !a.sh && speed(a) > 1) b.sh = 0; // в неё саму прилетел выстрел: дальше всё по-честному
  const A = ha || (same ? a.sh > 0 : a.sh === 1), B = hb || (same ? b.sh > 0 : b.sh === 1);
  if (!same && A !== B) { // рука против чужой
    const p = A ? a : b, c = A ? b : a, s = A ? -1 : 1; p.x += nx * o * s; p.z += nz * o * s; const vc = -(c.vx * nx + c.vz * nz) * s, vp = (p.vx * nx + p.vz * nz) * s; // скорости навстречу
    if (p.held < 0 && vp < 0) { p.vx -= 1.3 * vp * nx * s; p.vz -= 1.3 * vp * nz * s; } if (vc < 0) { const j = (1 + (vc > -1 ? 0 : EP)) * vc * s; c.vx += j * nx; c.vz += j * nz; if (ev && vc < -.8) ev('puck', -vc, a.x + nx * R, a.z + nz * R, a.i, b.i); } return;
  }
  if (ha !== hb) { // рука толкает свою
    const p = ha ? a : b, c = ha ? b : a, s = ha ? 1 : -1, z = c.z > 0 ? 1 : -1, stop = c.z * z < LINE && nz * s * z < 0, sc = k < 0 ? 1 : k > 1 || stop ? 0 : .88; if (k < 0 && stop) return; p.x -= nx * o * (1 - sc) * s; p.z -= nz * o * (1 - sc) * s; c.x += nx * o * sc * s; c.z += nz * o * sc * s;
    const vn = ((c.vx - (stop ? 0 : p.vx)) * nx + (c.vz - (stop ? 0 : p.vz)) * nz) * s, v0 = speed(c); if (!c.shot && v0 <= SLOW) c.sh = 1; if (vn >= 0) return; const j = (1 + (vn > -1 || v0 < 1 || stop && v0 < 8 ? 0 : EP)) * -vn * s; c.vx += j * nx; c.vz += j * nz; if (ev && vn < -.8) ev('puck', Math.min(-vn, 14), a.x + nx * R, a.z + nz * R, a.i, b.i);
    if (!c.shot) { const v = speed(c), m = Math.max(SLOW, v0); if (v > m) { c.vx *= m / v; c.vz *= m / v; } } return;
  }
  if (A !== B) a.sh = b.sh = 1; let sa = .5; if (a.sh && b.sh && same) { const z = a.z > 0 ? 1 : -1; if (b.z * z < LINE && nz * z < 0) sa = 1; else if (a.z * z < LINE && nz * z > 0) sa = 0; } // толкнутая толкает дальше, но не за середину
  a.x -= nx * o * sa; a.z -= nz * o * sa; b.x += nx * o * (1 - sa); b.z += nz * o * (1 - sa); if (sa !== .5) { const p = sa ? a : b, v = (p.vx * nx + p.vz * nz) * (sa ? 1 : -1); if (v > 0) { p.vx -= v * nx * (sa ? 1 : -1); p.vz -= v * nz * (sa ? 1 : -1); } return; }
  const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (vn >= 0 || ha) return; const tx = -nz, tz = nx, vt = (b.vx - a.vx) * tx + (b.vz - a.vz) * tz - (a.w + b.w) * R, e = vn > -1 ? 0 : EP, j = -(1 + e) * vn / 2, m = Math.max(-FT * j, Math.min(FT * j, -vt / 6));
  a.vx -= j * nx + m * tx; a.vz -= j * nz + m * tz; b.vx += j * nx + m * tx; b.vz += j * nz + m * tz; a.w -= 2 * m / R; b.w -= 2 * m / R; if (ev && vn < -.8) ev('puck', -vn, a.x + nx * R, a.z + nz * R, a.i, b.i);
}
const tight = (ps, p, x, z) => { let m = 0; for (let j = 0; j < ps.length; j++) { const q = ps[j]; if (q === p) continue; const a = q.x - x, b = q.z - z, d = a * a + b * b; if (d < 4 * R * R) m = Math.max(m, 2 * R - Math.sqrt(d)); } return m; };
// ev(что, сила, x, z, номер): touch для звука и искр
export function step(ps, ev) {
  const N = ps.length; let hand = false;
  for (let i = 0; i < N; i++) {
    const p = ps[i]; if (p.held >= 0) { hand = true; const g = p.held === 9 ? 60 : 1 / DT; p.hx = p.x; p.hz = p.z; let vx = (p.tx - p.x) * g, vz = (p.tz - p.z) * g; const v = Math.sqrt(vx * vx + vz * vz), k = v > 70 ? 70 / v : 1; p.vx = vx * k; p.vz = vz * k; p.x += p.vx * DT; p.z += p.vz * DT; p.w *= .97; p.a += p.w * DT; p.jam = 0; p.sh = 0; continue; } // свой палец: шайба ровно под ним; рука соседа (9): догоняет плавно
    const s = p.z > 0 ? 1 : -1; let on = false;
    if (bandForce(p, s, F)) { on = true; if (p.shot && p.aim) { const f = Math.sqrt(F.x * F.x + F.z * F.z), nx = F.x + f * p.aim, q = f / Math.sqrt(nx * nx + F.z * F.z); F.x = nx * q; F.z *= q; } const back = p.vz * s < 0, k = back && !p.shot ? .55 : 1; p.vx += F.x * k * DT; p.vz += F.z * k * DT; if (!p.band && ev && !p.shot) ev('band', Math.abs(p.vz), p.x, p.z, p.i); } else if (p.band && p.shot) { p.shot = false; p.aim = 0; if (ev) ev('shot', speed(p), p.x, p.z, p.i); } p.band = on ? s : 0;
    let v = speed(p); if (v > 0) { if (v > VMAX) { p.vx *= VMAX / v; p.vz *= VMAX / v; v = VMAX; } const n = on ? v : Math.max(0, v - (MU + DR * v) * DT), k = v > 1e-9 ? n / v : 0; p.vx *= k; p.vz *= k; } p.w *= 1 - 1.6 * DT; if (Math.abs(p.w) < .02) p.w = 0; if (p.sh) { if (p.shot) p.sh = 0; else if (v < .2) p.sh = 1; else if (on && v > SLOW) { p.vx *= SLOW / v; p.vz *= SLOW / v; } }
    p.x += p.vx * DT; p.z += p.vz * DT; p.a += p.w * DT;
    // застряла в проходе: через две секунды мягко съезжает к своему хозяину
    if (Math.abs(p.z) < WT + R - .04 && v < .05) { if ((p.jam += DT) > 2) { p.vz += (p.side ? -1 : 1) * 7; p.jam = 0; } } else p.jam = 0;
  }
  for (let k = 0; k < (hand ? 4 : 2); k++) { for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) pair(ps[i], ps[j], ev, k); for (let i = 0; i < N; i++) walls(ps[i], ps[i].held >= 0 ? null : ev); }
  // Рукой не втиснуть туда, где места нет: не разошлись, значит шайба остаётся, где была
  if (hand) for (let i = 0; i < N; i++) { const p = ps[i]; if (p.held < 0) continue; const o = tight(ps, p, p.x, p.z); if (o > .012 && o >= tight(ps, p, p.hx, p.hz)) { p.x = p.hx; p.z = p.hz; p.vx = p.vz = 0; for (let j = 0; j < N; j++) if (ps[j].held < 0 && own(j) === own(i)) { pair(p, ps[j], null, -1); walls(ps[j], null); } } }
}
export const pulled = p => Math.max(0, Math.min(1, (Math.abs(p.z) - REST) / (DEEP - REST)));
// Куда полетит шайба, если отпустить её здесь. Остальные стоят на месте. Точки пути и прошла ли в дырку. to: куда писать, чтобы не мусорить каждый кадр
const me1 = puck(0, 0, 0), one = [me1]; let hit1 = null; const see = e => { if (e === 'mid' || e === 'wall') hit1 ||= e; };
export function predict(ps, i, x, z, aim = 0, steps = 200, every = 6, to = {}) {
  const me = ps[i] || ps.find(q => q.i === i), p = me1, N = ps.length, s0 = z > 0 ? 1 : -1, out = to.out ||= [], pool = to.pool ||= []; p.i = i; p.x = x; p.z = z; p.vx = p.vz = p.a = p.w = p.band = p.jam = 0; p.side = me.side; p.shot = true; p.aim = aim; out.length = 0; hit1 = null; to.pass = false;
  for (let n = 1; n <= steps; n++) {
    step(one, see); let near = false; for (let k = 0; k < N; k++) { const q = ps[k]; if (q.i === i) continue; const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz < 4 * R * R) { near = true; break; } } if (near) hit1 = 'puck';
    if (n % every === 0) { const c = pool[out.length] ||= [0, 0]; c[0] = p.x; c[1] = p.z; out.push(c); } if (p.z * s0 < -WT - R) { to.pass = true; break; } if (near || n > 20 && speed(p) < .1) break;
  } to.hit = hit1; return to;
}
