import * as P from '../shared/phys.js'; import assert from 'node:assert/strict';
let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; const run = (ps, n, ev) => { for (let i = 0; i < n; i++) P.step(ps, ev); };
{ // выстрел с каждой точки: скорость, время полёта, попадание
  for (const x of [0, 1, 2, 3, 3.8]) for (const d of [.4, .7, 1]) { const ps = [P.puck(0, x, P.REST + (P.DEEP - P.REST) * d)]; ps[0].shot = true; let v = 0, t = 0; run(ps, 1, null); for (let i = 0; i < 1200; i++) { P.step(ps, (k, q) => { if (k === 'shot') v = q; }); if (P.speed(ps[0]) > .05) t = i / 240; } const pr = P.predict([P.puck(0, x, 5)], 0, x, P.REST + (P.DEEP - P.REST) * d); console.log(`x ${x} натяг ${d}: скорость ${v.toFixed(1)}, катится ${t.toFixed(1)} с, ${pr.pass ? 'В ДЫРКУ' : pr.hit}`); }
}
{ // ширина удачного прицела: на сколько можно увести палец вбок (в точках экрана, 1 единица около 37)
  for (const d of [.6, .8, 1]) { let o = []; for (const x0 of [0, 1, 2, 3, 3.9]) { let w = [], z = P.REST + (P.DEEP - P.REST) * d; for (let dx = -1.8; dx <= 1.8; dx += .02) { const x = x0 + dx; if (Math.abs(x) > 4) continue; if (P.predict([P.puck(0, x, 5)], 0, x, z, -dx * P.AIM).pass) w.push(dx); } o.push(`x${x0}: ${(w.length * .02 * 37).toFixed(0)}т у ${(w.length ? w[w.length >> 1] : NaN).toFixed(2)}`); assert(d < .8 || x0 > 3.5 || w.length); } console.log('натяг', d, o.join('  ')); }
}
{ // случайный бой: ничего не вылетает, не слипается, всё останавливается, тела не едут сами
  let pen = 0, esc = 0, long = 0, vm = 0; const t0 = performance.now(); let st = 0;
  for (let g = 0; g < 300; g++) { const ps = P.layout(); for (let k = 0; k < 6; k++) { const p = ps[R() * 10 | 0]; p.x = (R() - .5) * 8; p.z = (p.z > 0 ? 1 : -1) * (7 + R() * 1.7); p.shot = true; p.vx = p.vz = 0; run(ps, 60); st += 60; } let n = 0; while (ps.some(p => P.speed(p) > 0) && n < 240 * 12) { P.step(ps); n++; st++; } long = Math.max(long, n / 240);
    for (const a of ps) { assert(Number.isFinite(a.x + a.z + a.a)); if (Math.abs(a.x) > P.HW - P.R + 1e-6 || Math.abs(a.z) > P.DEEP + 1e-6) esc++; vm = Math.max(vm, P.speed(a)); for (const b of ps) if (a !== b) pen = Math.max(pen, 2 * P.R - Math.hypot(a.x - b.x, a.z - b.z)); } }
  console.log('вылетов', esc, 'слипание', pen.toFixed(4), 'дольше всего катились', long.toFixed(1), 'с; шаг', ((performance.now() - t0) / st * 1000).toFixed(1), 'мкс'); assert(!esc && pen < .02 && long < 11);
}
{ // одинаковый ввод, одинаковый итог
  const A = P.layout(), B = P.layout(); for (const q of [A, B]) { q[2].z = P.DEEP; q[2].x = .4; q[2].shot = true; run(q, 900); } assert.deepEqual(A, B); console.log('повторяемость да');
}
{ // держим шайбу и расталкиваем ею остальных в угол
  const ps = P.layout(), p = ps[0]; p.held = 0; for (let i = 0; i < 2400; i++) { [p.tx, p.tz] = P.clampHold(0, 4.5 * Math.sin(i / 90), 5 + 4.5 * Math.cos(i / 130)); P.step(ps); for (const q of ps) assert(Math.abs(q.x) < 4.01 && Math.abs(q.z) < 8.71); } console.log('толкание да');
}
{ // рукой чужую шайбу не сдвинуть, своей вылетевшей можно
  const a = P.puck(0, 0, 3), b = P.puck(7, 0, 5); a.held = 0; const ps = [a, b]; for (let i = 0; i < 600; i++) { [a.tx, a.tz] = P.clampHold(0, Math.sin(i / 50) * .5, 3 + i / 110); P.step(ps); } assert(Math.abs(b.x) < 1e-9 && b.z === 5); a.held = -1; a.x = 0; a.z = 7; a.vz = -25; a.vx = 0; for (let i = 0; i < 240; i++) P.step(ps); assert(b.z < 3.5); console.log('чужая не двигается рукой, от удара отлетает');
}
