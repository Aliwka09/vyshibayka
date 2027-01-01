// Физика доски. Без случайностей и без часов: одинаковый ввод даёт одинаковый результат на обоих телефонах.
// x вдоль короткой стороны, z вдоль длинной. Сторона 0 живёт при z > 0, сторона 1 при z < 0.
export const DT = 1 / 240, W = 9.6, L = 19, HW = W / 2, HL = L / 2, R = .8, EZ = 7.2, E = .085, GATE = 2.2, WT = .25, N = 10;
const K = 725, PRE = .35, MU = 12.5, DR = .34, VMAX = 46, EW = .74, EP = .9, EM = .66, FT = .12; // резинка, её натяг, трение о доску, упругость борта, шайб и перегородки, трение боком
export const REST = EZ - R - E, DEEP = HL - R - .14; // где шайба касается спокойной резинки и докуда можно тянуть
const ROW = [[-3.3, 3.1], [-1.75, 4.5], [0, 5.3], [1.75, 4.5], [3.3, 3.1]];
export const puck = (i, x, z) => ({ i, x, z, vx: 0, vz: 0, a: 0, w: 0, side: z > 0 ? 0 : 1, held: -1, tx: 0, tz: 0, shot: false, band: 0, jam: 0, x0: x, aim: 0 });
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
function pair(a, b, ev) {
  const dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz; if (q >= 4 * R * R) return; const d = Math.sqrt(q) || 1e-6, nx = q ? dx / d : 1, nz = q ? dz / d : 0, o = 2 * R - d, ha = a.held >= 0, hb = b.held >= 0, sa = ha === hb ? .5 : ha ? .12 : .88;
  a.x -= nx * o * sa; a.z -= nz * o * sa; b.x += nx * o * (1 - sa); b.z += nz * o * (1 - sa);
  const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (vn >= 0) return; const ia = ha ? 0 : 1, ib = hb ? 0 : 1, im = ia + ib; if (!im) return; const tx = -nz, tz = nx, vt = (b.vx - a.vx) * tx + (b.vz - a.vz) * tz - (a.w + b.w) * R, e = vn > -1 ? 0 : EP, j = -(1 + e) * vn / im, m = Math.max(-FT * j, Math.min(FT * j, -vt / (3 * im)));
  a.vx -= (j * nx + m * tx) * ia; a.vz -= (j * nz + m * tz) * ia; b.vx += (j * nx + m * tx) * ib; b.vz += (j * nz + m * tz) * ib; a.w -= 2 * m / R * ia; b.w -= 2 * m / R * ib; if (ev && vn < -.8) ev('puck', -vn, a.x + nx * R, a.z + nz * R, a.i, b.i);
}
// ev(что, сила, x, z, номер): touch для звука и искр
export function step(ps, ev) {
  for (const p of ps) {
    if (p.held >= 0) { let vx = (p.tx - p.x) * 60, vz = (p.tz - p.z) * 60; const v = Math.sqrt(vx * vx + vz * vz), k = v > 70 ? 70 / v : 1; p.vx = vx * k; p.vz = vz * k; p.x += p.vx * DT; p.z += p.vz * DT; p.w *= .97; p.a += p.w * DT; p.jam = 0; continue; }
    const s = p.z > 0 ? 1 : -1; let on = false;
    if (bandForce(p, s, F)) { on = true; if (p.shot && p.aim) { const f = Math.sqrt(F.x * F.x + F.z * F.z), nx = F.x + f * p.aim, q = f / Math.sqrt(nx * nx + F.z * F.z); F.x = nx * q; F.z *= q; } const back = p.vz * s < 0, k = back && !p.shot ? .55 : 1; p.vx += F.x * k * DT; p.vz += F.z * k * DT; if (!p.band && ev && !p.shot) ev('band', Math.abs(p.vz), p.x, p.z, p.i); } else if (p.band && p.shot) { p.shot = false; p.aim = 0; if (ev) ev('shot', speed(p), p.x, p.z, p.i); } p.band = on ? s : 0;
    let v = speed(p); if (v > 0) { if (v > VMAX) { p.vx *= VMAX / v; p.vz *= VMAX / v; v = VMAX; } const n = on ? v : Math.max(0, v - (MU + DR * v) * DT), k = v > 1e-9 ? n / v : 0; p.vx *= k; p.vz *= k; } p.w *= 1 - 1.6 * DT; if (Math.abs(p.w) < .02) p.w = 0;
    p.x += p.vx * DT; p.z += p.vz * DT; p.a += p.w * DT;
    // застряла в проходе: через две секунды мягко съезжает к своему хозяину
    if (Math.abs(p.z) < WT + R - .04 && v < .05) { if ((p.jam += DT) > 2) { p.vz += (p.side ? -1 : 1) * 7; p.jam = 0; } } else p.jam = 0;
  }
  for (let k = 0; k < 2; k++) { for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) pair(ps[i], ps[j], ev); for (const p of ps) walls(p, p.held >= 0 ? null : ev); }
}
export const pulled = p => Math.max(0, Math.min(1, (Math.abs(p.z) - REST) / (DEEP - REST)));
// Куда полетит шайба, если отпустить её здесь. Остальные стоят на месте. Возвращает точки пути и прошла ли в дырку
export function predict(ps, i, x, z, aim = 0, steps = 200, every = 6) {
  const me = ps[i], p = { ...puck(i, x, z), side: me.side, shot: true, aim }, o = ps.filter(q => q.i !== me.i), out = [], s0 = z > 0 ? 1 : -1; let hit = null, pass = false;
  for (let n = 1; n <= steps; n++) { step1(p, e => { if (e === 'mid' || e === 'wall') hit ||= e; }); for (const q of o) { const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz < 4 * R * R) { hit = 'puck'; break; } } if (n % every === 0) out.push([p.x, p.z]); if (p.z * s0 < -WT - R) { pass = true; break; } if (hit === 'puck' || speed(p) < .1 && n > 20) break; }
  return { out, pass, hit };
}
const one = []; function step1(p, ev) { one[0] = p; step(one, ev); }
