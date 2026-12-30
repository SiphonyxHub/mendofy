// Métodos de fuerza con nombre propio, calculados desde tu máximo: las mismas cuentas que Metodos.kt.
const { round, max, min, floor } = Math, MAS = 99, kg = x => max(2.5, round(x / 2.5) * 2.5);
/** id, nombre, cómo se hace y cómo se sigue. */
export const METODOS = [['semanas', '8 semanas', 'Subes la carga poco a poco, con una semana suave a la mitad.', 'Al terminar, repite con tu máximo nuevo.'],
    ['bilbo', 'Bilbo', 'Una sola serie larga y explosiva, dos veces por semana. Empiezas con la mitad de tu máximo y dejas de 1 a 3 repeticiones sin hacer. Después, 2 series de 8 a 15 con menos peso.', 'Suma peso en cada sesión. Cuando solo salgan 15 repeticiones, vuelve a la primera. Es el método de Jesús Varela.'],
    ['531', '5/3/1', 'Tres series por día, cada semana más pesadas. Los pesos salen del 90 % de tu máximo. En la última serie haz todas las que puedas con buena técnica.', 'Al acabar las cuatro semanas suma 2.5 kg en press o 5 kg en sentadilla y peso muerto. Es el método de Jim Wendler.'],
    ['piramide', 'Pirámide inversa', 'La serie más pesada va primero, cuando estás fresco. Luego bajas 10 % en cada una.', 'Cuando llegues al tope de repeticiones de una serie, súbele 2.5 kg.'],
    ['doble', 'Doble progresión', 'El mismo peso hasta que completes 12 repeticiones en las tres series.', 'Al lograrlo, sube el peso más chico que tengas y vuelve a 8.'],
    ['ranura', 'Engrasar la ranura', 'Series fáciles repartidas en el día, con la mitad de las que podrías hacer. Nunca llegues al fallo.', 'Cinco días por semana. Al final de la semana prueba tu máximo y recalcula. Lo hizo conocido Pavel Tsatsouline.']];
/** El método que mejor le va a cada ejercicio. */
export const metodoPara = (ej, conPeso) => !conPeso ? 'ranura' : ej.startsWith('press_banca') ? 'bilbo' : /^(press_militar.*|sentadilla|sentadilla_frontal|peso_muerto|peso_muerto_sumo)$/.test(ej) ? '531' : /^(dominadas|flexiones|fondos|chin|muscle|remo|hip_thrust|press_)/.test(ej) ? 'piramide' : 'doble';
export const fuerza8 = rm => [[3, 8, 70], [3, 8, 73], [3, 6, 77], [2, 6, 62], [3, 5, 80], [3, 4, 84], [3, 3, 88], [2, 2, 92]].map(([s, r, p]) => ({ s, r, p, kg: round(rm * p / 100 / 2.5) * 2.5 }));
/** Pasos {n, i, nota, s: [[reps, hasta, kg]]}. [rm]: máximo de una repetición; [mr]: más repeticiones seguidas con tu peso. */
export function pasosDe(id, rm, mr) {
    if (id === 'semanas') return fuerza8(rm).map((x, i) => ({ n: 'Semana', i: i + 1, nota: i === 3 ? 'Descarga: llegas fresco a la segunda mitad' : `${x.p} % de tu máximo`, s: Array(x.s).fill([x.r, 0, x.kg]) }));
    if (id === 'bilbo') { const sube = rm < 60 ? 1.25 : 2.5; return Array.from({ length: min(15, max(3, floor(rm * .2 / sube))) + 1 }, (_, i) => ({ n: 'Sesión', i: i + 1, nota: '', s: [[15, MAS, kg(rm * .5) + i * sube]] })); }
    if (id === '531') return [[[5, 65], [5, 75], [5, 85]], [[3, 70], [3, 80], [3, 90]], [[5, 75], [3, 85], [1, 95]], [[5, 40], [5, 50], [5, 60]]].map((l, i) => ({ n: 'Semana', i: i + 1, nota: i === 3 ? 'Semana suave' : '', s: l.map(([r, p], j) => [r, j === 2 && i < 3 ? MAS : 0, kg(rm * .9 * p / 100)]) }));
    if (id === 'piramide') { const a = rm * .85; return [{ n: 'Cada sesión', nota: '', s: [[4, 6, kg(a)], [8, 10, kg(a * .9)], [10, 12, kg(a * .8)]] }]; }
    if (id === 'doble') return [{ n: 'Cada sesión', nota: '', s: Array(3).fill([8, 12, kg(rm * .68)]) }];
    return [{ n: 'Cada vez', nota: 'Repítela 5 veces en el día, con una hora o más entre cada una', s: [[max(1, floor(mr / 2)), 0, 0]] }];
}
const una = ([r, h]) => h === MAS ? r + '+' : h > r ? `${r}–${h}` : '' + r, corto = x => '' + round(x * 100) / 100;
export const reps = p => p.s.length > 1 && p.s.every(x => '' + x === '' + p.s[0]) ? `${p.s.length} × ${una(p.s[0])}` : p.s.map(una).join(' · ');
export const pesos = p => p.s[0][2] <= 0 ? '' : [...new Set(p.s.map(x => corto(x[2])))].join(' · ') + ' kg';
export const rutinasDe = (m, ej, nombre, l, base) => l.map(p => { const h = p.s[0][1], x = { ej, series: p.s.length, reps: p.s[0][0], descanso: m[0] === 'doble' ? 90 : 180, nota: [reps(p), pesos(p), p.nota].filter(Boolean).join(' · ') };
    if (h && h !== MAS && p.s.every(y => y[1] === h)) x.hasta = h; return { ...base(), nombre: `${l.length === 1 ? m[1] : p.n + ' ' + p.i}: ${nombre}`, dias: [], ejercicios: [x], carpeta: m[1] }; });
