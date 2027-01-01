// Шайбы двух игроков всегда различаются, и ответ не зависит от телефона
import { PUCKS, colors, near } from '../src/catalog.js'; let bad = 0, alt = 0, min = 999; const K = Object.keys(PUCKS);
for (const a of K) for (const b of K) { const [A, B] = colors(a, b), d = near(A, B); if (d < 30) { bad++; console.log('БЛИЗКО', a, b, B.alt, d | 0); } min = Math.min(min, d); alt += B.alt; if (A.alt || JSON.stringify(colors(a, b)) !== JSON.stringify([A, B])) bad++; }
if (colors('нет', undefined).some(q => !q.color)) bad++; console.log(`шайб ${K.length}, пар ${K.length ** 2}, с запасным цветом ${alt}, самое близкое ${min | 0}`); console.log(bad ? 'ПЛОХО ' + bad : 'ЦВЕТА ОК'); process.exit(bad ? 1 : 0);
