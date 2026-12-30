// Lo que las herramientas de los planes sacan de tus datos: las mismas cuentas que Lecturas.kt.
import * as N from './nucleo.js'; import { tr } from './idioma.js';
const { round, max, min, abs, sqrt } = Math, S7 = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], suma = (l, f = x => x) => l.reduce((a, x) => a + f(x), 0), media = l => suma(l) / l.length;
const hm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`, hace = (d, h) => round((N.fecha(h) - N.fecha(d)) / 864e5), kg = x => round(x) + ' kg', dur = n => Math.floor((n.hasta - n.desde) / 6e4), series = s => (s.series || []).filter(N.cuenta), vol = s => suma(series(s), q => (q.peso || 0) * (q.reps || 0));
/** Cada dato: icono, título, valor y texto. */
export const FALTA = { nutrientes: 'Anota tus comidas al menos tres días.', sueno: 'Anota siete noches.', carga: 'Entrena cuatro veces en el último mes.', estancado: 'Repite un ejercicio con peso durante dos meses.', hora: 'Hacen falta tres entrenos en dos momentos distintos del día.', records: 'Haz el mismo ejercicio con peso cinco días, a lo largo de tres semanas.', mes: 'Usa Mendofy un par de meses.', plan: 'Anota tus días durante una semana.' };
export function nutrientes(c, hoy) {
    const ds = Array.from({ length: 14 }, (_, i) => N.mas(hoy, -i - 1)).filter(d => N.totalDia(c, d).kcal > 800); if (ds.length < 3) return [];
    const l = ds.flatMap(d => c.dias[d] || []).filter(x => x.hecha !== false), k = x => x.alimento.m.kcal * x.gramos / 100, todo = suma(l, k);
    const uno = (i, t, u, f, tx) => { const con = l.filter(x => x.alimento[f] != null), m = suma(con, k) / todo, p = round(m * 100), x = m ? round(suma(con, q => q.alimento[f] * q.gramos / 100) / ds.length / m) : 0; return p < 50 ? [i, t, '—', 'Casi ningún alimento de los que anotaste trae este dato.'] : [i, t, `${x} ${u}`, tr(tx(x)) + (p < 95 ? ' ' + tr(`Calculado con el ${p} % de lo que comiste.`) : '')]; };
    return [uno('trees', 'Fibra', 'g', 'fibra', x => x < 25 ? 'Se recomiendan 25 g al día o más.' : 'Llegas a los 25 g recomendados.'), uno('droplet', 'Sodio', 'mg', 'sodio', x => x >= 2000 ? 'Se recomiendan menos de 2000 mg al día.' : 'Estás por debajo de los 2000 mg recomendados.'), uno('cookie', 'Azúcar', 'g', 'azucar', () => 'Incluye la natural de frutas y lácteos.')];
}
export function suenoPorDia(v, hoy) {
    const l = v.noches.filter(n => dur(n) >= 60 && dur(n) <= 960 && hace(n.dia, hoy) >= 0 && hace(n.dia, hoy) <= 55); if (l.length < 7) return [];
    const h = l.map(n => { const d = new Date(n.desde); return (d.getHours() * 60 + d.getMinutes() + 720) % 1440; }), m = media(h), des = round(sqrt(media(h.map(x => (x - m) ** 2)))), g = {}; for (const n of l) (g[(N.fecha(n.dia).getDay() + 6) % 7] ||= []).push(dur(n));
    return [['moon', 'Tu horario varía', hm(des), des <= 30 ? 'Te acuestas casi siempre a la misma hora.' : 'Acostarte a una hora parecida cada noche ayuda a dormir mejor.'], ...Object.keys(g).sort().map(d => ['calendar', S7[d], hm(round(media(g[d]))), ''])];
}
export function cargaSemana(g, hoy) {
    const s = (a, b) => g.sesiones.filter(x => hace(x.dia, hoy) >= a && hace(x.dia, hoy) <= b), antes = s(7, 34); if (antes.length < 4) return [];
    const e = suma(s(0, 6), x => series(x).length), n = suma(antes, x => series(x).length) / 4, r = e / n; if (n < 1) return [];
    return [r > 1.5 ? ['wind', 'Baja un poco', `+${round((r - 1) * 100)} %`, 'Hiciste bastante más que de costumbre. Una semana con la mitad de series te deja recuperar.'] : r < .6 ? ['zap', 'Tienes margen', `${round((r - 1) * 100)} %`, 'Esta semana va más ligera que lo normal en ti.'] : ['circle_check', 'Vas a tu ritmo', `${round(r * 100)} %`, 'Lo de esta semana se parece a lo que ya aguantas.'], ['dumbbell', 'Últimos 7 días', `${e} series`, ''], ['chart_column', 'Tu semana normal', `${round(n)} series`, '']];
}
function maximosPorDia(g, hoy, n) { const r = {}; for (const s of g.sesiones) { const d = hace(s.dia, hoy); if (d >= 0 && d < n) for (const q of series(s)) if (q.peso > 0 && q.reps >= 1 && q.reps <= 12) { const m = r[q.ej] ||= {}; m[d] = max(m[d] || 0, N.unaRep(q.peso, q.reps, q.ej)); } } return r; }
export function estancados(g, hoy, nombre) {
    const l = Object.entries(maximosPorDia(g, hoy, 84)).map(([k, d]) => { const e = Object.entries(d), a = e.filter(x => x[0] >= 28).map(x => x[1]), b = e.filter(x => x[0] < 28).map(x => x[1]); return a.length < 3 || b.length < 3 ? null : [k, max(...a), max(...b)]; }).filter(Boolean);
    if (!l.length) return []; const q = l.filter(x => x[2] <= x[1] * 1.01).sort((x, y) => x[2] / x[1] - y[2] / y[1]).slice(0, 8);
    return q.length ? q.map(([k, a, b]) => ['dumbbell', nombre(k), kg(b), `Antes llegaste a ${kg(a)}. Prueba otras repeticiones o una semana más suave.`]) : [['circle_check', 'Nada estancado', '', 'Todo lo que repites seguido está subiendo.']];
}
export function mejorHora(g, hoy) {
    const q = {}, mi = s => (s.fin - s.inicio) / 6e4; for (const s of g.sesiones) if (hace(s.dia, hoy) >= 0 && hace(s.dia, hoy) < 120 && Math.floor(mi(s)) >= 15 && Math.floor(mi(s)) <= 180 && vol(s) > 0) { const h = new Date(s.inicio).getHours(); (q[h >= 4 && h < 12 ? 0 : h >= 12 && h < 19 ? 1 : 2] ||= []).push(s); }
    const l = Object.entries(q).filter(x => x[1].length >= 3).map(([k, s]) => [k, suma(s, vol) / suma(s, mi), s.length]).sort((a, b) => b[1] - a[1]); if (l.length < 2) return [];
    return l.map(([k, r, n], i) => [['sunrise', 'sun', 'moon'][k], ['Por la mañana', 'Por la tarde', 'Por la noche'][k], `${round(r)} kg por minuto`, i || r < l[1][1] * 1.05 ? `En ${n} entrenos.` : `Aquí rindes más, en ${n} entrenos.`]);
}
export function records(g, hoy, nombre) {
    return Object.entries(maximosPorDia(g, hoy, 84)).map(([k, d]) => { const e = Object.entries(d).map(([x, y]) => [+x, y]), X = e.map(x => x[0]); if (e.length < 5 || max(...X) - min(...X) < 21) return null; const mx = media(X), my = media(e.map(x => x[1])), p = -suma(e, x => (x[0] - mx) * (x[1] - my)) / suma(X, x => (x - mx) ** 2), ya = my + p * mx; return p <= 0 || ya <= 0 ? null : [k, ya, ya + min(p * 56, ya * .1)]; })
        .filter(x => x && x[2] - x[1] >= 1).sort((a, b) => b[2] / b[1] - a[2] / a[1]).slice(0, 8).map(([k, a, b]) => ['trophy', nombre(k), kg(b), `Hoy estás cerca de ${kg(a)}. Llegarías en ocho semanas si mantienes el ritmo.`]);
}
export function contraElMes(l) {
    const a = l.slice(0, 30), b = l.slice(30, 60), pm = (q, f) => { const x = q.map(z => z[f]).filter(z => z != null); return x.length >= 5 ? round(media(x)) : null; }, to = (q, f) => round(suma(q, z => z[f]));
    const uno = (i, t, x, y, f) => { if (x == null || !y) return null; const p = round((x - y) * 100 / y); return [i, t, f(x), abs(p) < 3 ? 'Igual que el mes anterior.' : `Antes: ${f(y)} (${p > 0 ? '+' : ''}${p} %).`]; };
    return [uno('dumbbell', 'Tiempo entrenando', to(a, 'entreno'), to(b, 'entreno'), hm), uno('scale', 'Kilos movidos', to(a, 'kilos'), to(b, 'kilos'), x => x + ' kg'), uno('moon', 'Sueño por noche', pm(a, 'sueno'), pm(b, 'sueno'), hm), uno('utensils', 'Calorías por día', pm(a, 'kcal'), pm(b, 'kcal'), x => x + ' kcal'), uno('flame', 'Proteína por día', pm(a, 'prot'), pm(b, 'prot'), x => x + ' g'), uno('target', 'Tiempo enfocado', to(a, 'foco'), to(b, 'foco'), hm), uno('headphones', 'Música', to(a, 'musica'), to(b, 'musica'), hm)].filter(Boolean);
}
export function planSemana(l, g, prot, agua, sueno, hoy, musculos) {
    const a = l.slice(0, 7), b = l.slice(7, 14), r = [], pm = (q, n = 3) => q.length >= n ? media(q) : null; if (a.filter(x => x.sueno != null || x.kcal != null || x.entreno > 0 || x.kilos > 0 || x.foco > 0 || x.agua > 0).length < 3) return r;
    const s = pm(a.map(x => x.sueno).filter(x => x != null)), p = pm(a.map(x => x.prot).filter(x => x != null)), w = pm(a.map(x => x.agua).filter(x => x > 0));
    if (s != null && round(s) < sueno - 30) r.push(['moon', 'Duerme un poco más', hm(round(s)), `Tu meta es ${hm(sueno)} por noche.`]);
    if (p != null && prot > 0 && p < prot * .85) r.push(['utensils', 'Sube la proteína', `${round(p)} g`, `Tu meta es ${round(prot)} g al día.`]);
    if (w != null && w < agua * .7) r.push(['droplet', 'Toma más agua', `${round(w)} ml`, `Tu meta es ${agua} ml al día.`]);
    const en = (x, y) => g.sesiones.filter(z => hace(z.dia, hoy) >= x && hace(z.dia, hoy) <= y), e = en(0, 6).length, n = en(7, 34).length / 4; if (n >= 1 && e < n * .7) r.push(['dumbbell', 'Recupera tus entrenos', `${e}`, `Lo normal en ti son ${round(n)} por semana.`]);
    const u = {}; for (const z of en(0, 34)) for (const q of series(z)) { const m = musculos(q.ej)[0]; if (m) u[m] = min(hace(z.dia, hoy), u[m] ?? 99); } const m = Object.entries(u).filter(x => x[1] >= 8 && N.MUSCULOS[x[0]]).sort((x, y) => y[1] - x[1])[0]; if (m) r.push(['target', 'Te falta un músculo', N.MUSCULOS[m[0]], `Llevas ${m[1]} días sin entrenarlo.`]);
    const f = suma(a, x => x.foco), fa = suma(b, x => x.foco); if (fa >= 60 && f < fa * .6) r.push(['timer', 'Vuelve al enfoque', hm(f), `La semana anterior hiciste ${hm(fa)}.`]);
    return r.length ? r.slice(0, 5) : [['circle_check', 'Vas muy bien', '', 'Nada urgente esta semana. Sigue igual.']];
}
export function justas(l, m) {
    let falta = m * 60; const r = [], q = l.filter(p => p.duracion >= 60 && p.duracion <= 900);
    for (;;) { const i = q.findIndex(p => p.duracion <= falta); if (i < 0) break; const [p] = q.splice(i, 1), ultima = !q.some(z => z.duracion <= falta - p.duracion), x = ultima ? [...q, p].filter(z => z.duracion <= falta).reduce((a, z) => z.duracion > a.duracion ? z : a) : p; r.push(x); falta -= x.duracion; if (ultima) break; }
    return r;
}
export const paraJustas = d => [...new Set([...Object.entries(d.veces).sort((a, b) => b[1] - a[1]).map(x => x[0]), ...d.favoritas, ...d.biblioteca])].filter(k => !d.ocultas.includes(k)).map(k => d.pistas[k]).filter(p => p && p.fuente !== 'podcast' && !p.enVivo && !p.id.startsWith('amb:'));
