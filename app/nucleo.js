// Datos y cuentas. Mismos nombres y mismo formato que la app de Android, para que las copias sirvan en ambos lados.
export const PARTES = ['musica', 'comida', 'gym', 'sueno', 'enfoque'];
export const nuevoId = () => crypto.randomUUID().slice(0, 12);
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoy = () => iso(new Date());
export const fecha = s => new Date(s + 'T12:00:00');
export const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
/** 1 lunes … 7 domingo. */
export const diaSem = s => fecha(s).getDay() || 7;
export const plano = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const corto = x => Math.abs(x - Math.round(x)) < .05 ? String(Math.round(x)) : x.toFixed(1);
export const suma = (l, f = x => x) => l.reduce((a, x) => a + (f(x) || 0), 0);
const acota = (x, a, b) => Math.min(b, Math.max(a, x));

/** Velocidad y tono, con los mismos nombres que en el celular (Marcha en Almacen.kt). */
export const marchaDe = (j, id = '') => ({ vel: 1, semis: 0, fijo: true, ...(j.marchas?.[id] || (id.startsWith('po:') ? { vel: j.velPodcast || 1 } : j.marcha)) });
export const conMarcha = (j, id, m, sola) => { const { [id]: _, ...l } = j.marchas || {}; j.marchas = sola ? Object.fromEntries([...Object.entries(l), [id, m]].slice(-300)) : l; if (!sola) id.startsWith('po:') ? j.velPodcast = m.vel : j.marcha = m; };
export const VACIO = {
    ajustes: () => ({ nombre: '', yo: nuevoId(), listo: false, tema: 'cristal', acento: 0, idioma: '', sonidos: true, paquete: 'suave', efectos: {}, volSonidos: .55, escenario: '', genero: '', pais: '', animo: '', publico: true, alDia: false, verPais: true, verGenero: false, verActividad: true, verAmigos: ['musica', 'gym', 'enfoque'], diseno: {}, deslizar: true, paso: 'carrusel', visto: '', frase: '', fundido: 5, velPodcast: 1, marcha: {}, marchas: {}, metaAgua: 2500, vaso: 250, metaMusica: 20, descanso: 90, series: 2, reps: 10, partes: [...PARTES], turnos: ['Desayuno', 'Almuerzo', 'Cena', 'Snacks'] }),
    musica: () => ({ buscados: [], pistas: {}, biblioteca: [], favoritas: [], listas: [], recientes: [], segundos: {}, veces: {}, porAno: {}, ocultas: [], programas: [], avances: {} }),
    comida: () => ({ perfil: {}, dias: {}, agua: {}, pesos: {}, propios: [], recientes: [], recetas: [] }),
    gym: () => ({ rutinas: [], sesiones: [], activa: null, propios: [] }),
    vida: () => ({ noches: [], durmiendo: null, metaSueno: 480, levantar: 420, habitos: [], pendientes: [], focos: [], foco: null, metaFoco: 50, misiones: {}, logros: {}, gastos: {}, compras: [], salvados: [], marco: '', titulo: '', puesto: {}, recibidos: [], guias: [] }),
};
export const completa = (k, x) => ({ ...VACIO[k](), ...(x || {}) });
/** Comprueba toda la copia antes de tocar nada. */
export function leerCopia(t) {
    const o = JSON.parse(t); if (!['ajustes', 'musica', 'comida', 'gym'].every(k => o[k] && typeof o[k] === 'object')) throw Error('copia');
    return Object.fromEntries(Object.keys(VACIO).map(k => [k, completa(k, o[k])]));
}

// ---------- Comida ----------
export const M0 = { kcal: 0, prot: 0, carb: 0, grasa: 0 };
const EJES = Object.keys(M0);
export const mSuma = (a, b) => Object.fromEntries(EJES.map(k => [k, (a[k] || 0) + (b[k] || 0)]));
export const mPor = (a, f) => Object.fromEntries(EJES.map(k => [k, (a[k] || 0) * f]));
export const perfilDe = p => ({ hombre: true, edad: 22, altura: 170, peso: 70, actividad: 2, objetivo: 0, dieta: '', manual: null, ...p });
/** Mifflin-St Jeor + actividad, con piso de calorías. */
export function metaDe(q, /* gasto medido */ real) {
    const p = perfilDe(q); if (p.manual) return { ...M0, ...p.manual };
    const basal = 10 * p.peso + 6.25 * p.altura - 5 * p.edad + (p.hombre ? 5 : -161), gasto = real || basal * [1.2, 1.375, 1.55, 1.725, 1.9][acota(p.actividad, 0, 4)];
    const kcal = Math.max(gasto * (p.objetivo < 0 ? .82 : p.objetivo > 0 ? 1.1 : 1), p.hombre ? 1500 : 1200);
    const ref = Math.min(p.peso, 27 * (p.altura / 100) ** 2), prot = ref * (p.dieta === 'prot' ? 2.2 : p.objetivo < 0 ? 2 : p.objetivo > 0 ? 1.8 : 1.6), grasa = kcal * ({ baja: .45, alta: .2 }[p.dieta] || .27) / 9;
    return { kcal: Math.round(kcal / 10) * 10, prot: Math.round(prot), carb: Math.round(Math.max((kcal - prot * 4 - grasa * 9) / 4, 50)), grasa: Math.round(grasa) };
}
export const comio = c => c.hecha !== false;
export const mDe = c => mPor(c.alimento.m, c.gramos / 100);
export const totalDia = (c, d) => (c.dias[d] || []).filter(comio).reduce((a, x) => mSuma(a, mDe(x)), M0);
export const leerAlimento = l => { const p = l.split('|'); return { id: p[0], nombre: p[1], m: { kcal: +p[2], prot: +p[3], carb: +p[4], grasa: +p[5] }, porcion: +p[6] || 100, alias: p[7] || '' }; };
export const leerProducto = l => { const p = l.split('|'); return { id: 'c' + p[0], nombre: p[1], m: { kcal: +p[2] || 0, prot: +p[3] || 0, carb: +p[4] || 0, grasa: +p[5] || 0 }, porcion: +p[6] > 0 && +p[6] <= 1500 ? +p[6] : 100, codigo: p[0] }; };
/** Todas las palabras deben estar; primero lo que empieza igual y lo más corto. Si no hay nada, admite una letra de error. */
export function buscar(l, q, texto, max = 60) {
    const w = plano(q).split(/\s+/).filter(Boolean); if (!w.length) return [];
    const nota = t => { let n = 0; for (const x of w) { const i = t.indexOf(x); if (i < 0) return -1; n += i === 0 ? 0 : t[i - 1] === ' ' ? 1 : 4; } return n * 100 + t.length; };
    let r = []; for (const x of l) { const n = nota(texto(x)); if (n >= 0) r.push([n, x]); }
    if (!r.length && l.length < 20000) for (const x of l) { const p = texto(x).split(' '); if (w.every(a => p.some(b => parecida(a, b)))) r.push([texto(x).length, x]); }
    return r.sort((a, b) => a[0] - b[0]).slice(0, max).map(x => x[1]);
}
function parecida(a, b) { // una letra de más, de menos o cambiada
    if (b.startsWith(a)) return true; if (a.length < 4) return false; b = b.slice(0, a.length + 1);
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i + 1, a.length);
}

// ---------- Gym ----------
export const MUSCULOS = { chest: 'Pecho', 'upper-back': 'Espalda', deltoids: 'Hombros', trapezius: 'Trapecio', biceps: 'Bíceps', triceps: 'Tríceps', forearm: 'Antebrazo', abs: 'Abdomen', obliques: 'Oblicuos', 'lower-back': 'Lumbar', gluteal: 'Glúteos', quadriceps: 'Cuádriceps', hamstring: 'Femorales', adductors: 'Aductores', calves: 'Pantorrillas' };
export const GRANDES = ['chest', 'upper-back', 'deltoids', 'biceps', 'triceps', 'abs', 'gluteal', 'quadriceps', 'hamstring', 'calves'];
// Nuzzo y otros, Sports Medicine 2024, PMID 37792272.
const PCT = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50], RM = { g: [1, 3.28, 4.94, 7.15, 9.75, 12.37, 14.8, 17.11, 19.53, 22.43, 25.99], b: [1, 2.59, 4.11, 6.23, 8.82, 11.51, 14.08, 16.59, 19.34, 22.79], p: [1, 7.04, 8.69, 10.69, 13.05, 15.79, 18.96, 22.59, 26.74, 31.47] };
const tabla = e => /^press_(banca|smith|mancuernas)$|^press_de_banca/.test(e) ? RM.b : /^prensa($|_con_pies|_de_piernas)/.test(e) ? RM.p : RM.g;
export function pctDe(reps, r = RM.g) { const i = r.findIndex(x => x >= reps); if (i < 0) return PCT[r.length - 1]; return i ? PCT[i - 1] + (reps - r[i - 1]) / (r[i] - r[i - 1]) * (PCT[i] - PCT[i - 1]) : 100; }
export const unaRep = (kg, reps, ej = '') => reps <= 0 ? 0 : kg * 100 / pctDe(reps, tabla(ej));
export const MINERALES = [['CARBON', 'Carbón', 0, '#4a4a4f'], ['COBRE', 'Cobre', .16, '#e0815a'], ['HIERRO', 'Hierro', .27, '#d8cfc6'], ['ORO', 'Oro', .38, '#ffcf3d'], ['REDSTONE', 'Redstone', .48, '#ff2f2f'], ['LAPIS', 'Lapislázuli', .58, '#3565e0'], ['ESMERALDA', 'Esmeralda', .69, '#22d86a'], ['DIAMANTE', 'Diamante', .82, '#55ecdf'], ['NETHERITA', 'Netherita', 1, '#6b5b5e'], ['SIMETRICO', 'Simétrico', 9, '#c9b8ff']].map(([id, n, d, c], i) => ({ id, n, d, c, i }));
export function rango(p) {
    let m = MINERALES[0]; for (const x of MINERALES) if (x.id !== 'SIMETRICO' && p >= x.d) m = x;
    if (m.id === 'NETHERITA') return { m, nivel: 1, avance: 1, nombre: m.n, p };
    const t = acota((p - m.d) / (MINERALES[m.i + 1].d - m.d) * 3, 0, 2.9999), nivel = Math.floor(t) + 1;
    return { m, nivel, avance: t % 1, nombre: `${m.n} ${'I'.repeat(nivel)}`, p };
}
export const cuenta = s => s.hecha && s.tipo !== 'C';
export function puntaje(e, s, kg, hombre) {
    const reps = s.reps || 0, peso = s.peso || 0; if (reps <= 0 || !(e.elite > 0) || !(kg > 0)) return 0;
    const sexo = hombre ? 1 : e.musculos.some(m => ['quadriceps', 'gluteal', 'hamstring', 'calves', 'adductors'].includes(m)) ? .75 : .62;
    return e.tipo === 'peso' ? unaRep(peso, reps, e.id) / kg / (e.elite * sexo) : e.tipo === 'corporal' ? (reps + peso / kg * 30) / (e.elite * sexo) : e.tipo === 'tiempo' ? reps / (e.elite * (hombre ? 1 : .8)) : 0;
}
export function porMusculo(sesiones, cat, perfil) {
    const p = perfilDe(perfil), r = {};
    for (const s of sesiones) for (const x of s.series || []) { const e = cat[x.ej]; if (!e || !cuenta(x)) continue; const v = puntaje(e, x, p.peso, p.hombre); for (const m of e.musculos) if (v > (r[m] || 0)) r[m] = v; }
    return r;
}
const grandes = p => GRANDES.map(m => Math.min(p[m] || 0, 1)), media = l => suma(l) / (l.length || 1);
export function simetria(p) { const v = grandes(p), m = media(v); return m <= 0 ? 0 : acota(Math.round((1 - Math.sqrt(media(v.map(x => (x - m) ** 2))) / m) * 100), 0, 100); }
export function rangoGeneral(p) { const m = media(grandes(p)); return m >= .95 && simetria(p) >= 90 ? { m: MINERALES[9], nivel: 1, avance: 1, nombre: 'Simétrico', p: m } : rango(m); }
export const leerEjercicio = l => { const p = l.trim().split('|'); return { id: p[0], nombre: p[1], musculos: p[2].split(','), equipo: p[3], tipo: p[4], elite: +p[5], en: (p[6] || '').replace(/^figura$/, '').replace(/_/g, ' ') }; };
export const leerEjRutina = x => { const p = x.split(':'), q = p[2].split('-').map(Number); return { ej: p[0], series: +p[1], reps: q[0], descanso: +(p[3] || 90), hasta: q[1] || 0 }; };
/** La rutina que toca: la que tiene ese día. */
export const rutinaDe = (l, d) => l.find(r => (r.dias || []).includes(diaSem(d)));
/** Si la última vez salieron todas, sube un poco. */
export function sugerirPeso(ant, reps) { const h = ant.filter(s => s.hecha); if (!h.length) return 0; const m = Math.max(...h.map(s => s.peso || 0)), c = h.filter(s => (s.peso || 0) === m); return m > 0 && c.length >= 2 && c.every(s => s.reps >= reps) ? m + (m >= 20 ? 2.5 : 1) : m; }
export const volumen = s => suma((s.series || []).filter(cuenta), x => (x.peso || 0) * (x.reps || 0));

// ---------- Rachas, puntos y logros ----------
export function rachaDiaria(dias, h = hoy()) { let n = 0, d = dias.has(h) ? h : mas(h, -1); while (dias.has(d)) { n++; d = mas(d, -1); } return n; }
/** Se perdonan hasta 2 días seguidos sin entrenar; más solo si la rutina los da de descanso, y nunca 8. */
export function rachaGym(dias, rutinas = [], h = hoy()) {
    let n = 0, vacio = 0, falto = false, d = h;
    while (vacio < 8 && !(falto && vacio > 2)) { if (dias.has(d)) { n++; vacio = 0; falto = false; } else if (d !== h) { vacio++; if (rutinas.some(r => (r.dias || []).includes(diaSem(d)) && d >= (r.desde || ''))) falto = true; } d = mas(d, -1); }
    return n;
}
export const tocaHabito = (h, d) => !(h.dias || []).length || h.dias.includes(diaSem(d));
export function rachaHabito(h, dia = hoy(), salvados = []) { let n = 0, d = dia; const x = new Set([...(h.hechos || []), ...salvados]); if (tocaHabito(h, d) && !x.has(d)) d = mas(d, -1); for (let i = 0; i < 3700; i++, d = mas(d, -1)) if (tocaHabito(h, d)) { if (x.has(d)) n++; else break; } return n; }
export const mejorSeguida = dias => { let m = 0, n = 0, a = ''; for (const d of [...dias].sort()) { n = a && mas(a, 1) === d ? n + 1 : 1; a = d; m = Math.max(m, n); } return m; };
export const minNoche = n => Math.floor((n.hasta - n.desde) / 60000);
export const minFoco = (v, d) => suma(v.focos.filter(x => x.dia === d), x => x.min);
export const diasComida = c => new Set(Object.keys(c.dias).filter(d => c.dias[d].some(comio)));
export const diasMusica = m => new Set(Object.keys(m.segundos).filter(d => m.segundos[d] >= 60));
export const diasFoco = v => new Set([...v.focos.map(x => x.dia), ...v.habitos.flatMap(h => h.hechos || [])]);
export function rachas(t) { return { musica: rachaDiaria(diasMusica(t.musica)), comida: rachaDiaria(diasComida(t.comida)), gym: rachaGym(new Set(t.gym.sesiones.map(s => s.dia)), t.gym.rutinas), sueno: rachaDiaria(new Set(t.vida.noches.map(n => n.dia))), enfoque: rachaDiaria(diasFoco(t.vida)) }; }
export function avanceDia(t, d) {
    const r = {}, u = k => t.ajustes.partes.includes(k);
    if (u('musica')) r.musica = (t.musica.segundos[d] || 0) / (t.ajustes.metaMusica * 60);
    if (u('comida')) { const x = totalDia(t.comida, d), n = new Set((t.comida.dias[d] || []).filter(comio).map(c => c.turno)).size, pr = metaDe(t.comida.perfil).prot; r.comida = Math.min(1, n / 3) * .5 + (pr > 0 ? acota(x.prot / pr, 0, 1) : 1) * .5; }
    if (u('gym')) r.gym = t.gym.sesiones.some(s => s.dia === d) || (t.gym.rutinas.some(x => (x.dias || []).length && (x.desde || '') <= d) && !rutinaDe(t.gym.rutinas, d)) ? 1 : 0;
    if (u('sueno')) { const n = t.vida.noches.find(x => x.dia === d); r.sueno = n ? minNoche(n) / t.vida.metaSueno : 0; }
    if (u('enfoque')) { const l = t.vida.habitos.filter(h => tocaHabito(h, d)); r.enfoque = Math.max(minFoco(t.vida, d) / t.vida.metaFoco, l.length ? l.filter(h => (h.hechos || []).includes(d)).length / l.length : 0); }
    for (const k in r) r[k] = acota(r[k], 0, 1); return r;
}
export const puntajeDia = r => { const l = Object.values(r); return l.length ? Math.round(media(l) * 100) : 0; };
export function puntos(t, desde = '') {
    const foco = {}; for (const f of t.vida.focos) if (f.dia >= desde) foco[f.dia] = (foco[f.dia] || 0) + f.min;
    return t.gym.sesiones.filter(s => s.dia >= desde).length * 50 + [...diasComida(t.comida)].filter(d => d >= desde).length * 15 + suma(Object.entries(t.musica.segundos), ([d, s]) => d >= desde ? Math.min(12, Math.floor(s / 300)) : 0) + t.vida.noches.filter(n => n.dia >= desde).length * 15
        + suma(Object.values(foco), m => Math.min(90, Math.floor(m / 2))) + suma(t.vida.habitos, h => (h.hechos || []).filter(d => d >= desde).length) * 5 + suma(Object.entries(t.vida.misiones), ([d, l]) => d >= desde ? l.length * 20 : 0);
}
const suelo = n => Math.trunc(60 * (n - 1) ** 1.6);
export function nivel(p) { let n = 1; while (suelo(n + 1) <= p) n++; const a = suelo(n), b = suelo(n + 1); return { n, avance: (p - a) / (b - a), falta: b - p }; }
export function misiones(t, d) {
    const m = metaDe(t.comida.perfil), x = totalDia(t.comida, d), ses = t.gym.sesiones.filter(s => s.dia === d), hab = t.vida.habitos.filter(h => tocaHabito(h, d));
    const l = [['musica', 'musica', `${t.ajustes.metaMusica} min de música`, Math.floor((t.musica.segundos[d] || 0) / 60), t.ajustes.metaMusica], ['comidas', 'comida', 'Tres comidas ricas', new Set((t.comida.dias[d] || []).filter(comio).map(c => c.turno)).size, 3], ['proteina', 'comida', `${m.prot} g de proteína`, Math.floor(x.prot), m.prot], ['agua', 'comida', `${t.ajustes.metaAgua} ml de agua`, t.comida.agua[d] || 0, t.ajustes.metaAgua],
        ['entreno', 'gym', 'Muévete un poco', Math.min(1, ses.length), 1], ['series', 'gym', 'Diez series a tu ritmo', suma(ses, s => s.series.filter(cuenta).length), 10], ['noche', 'sueno', '¿Cómo dormiste?', t.vida.noches.some(n => n.dia === d) ? 1 : 0, 1], ['foco', 'enfoque', '25 min para ti', minFoco(t.vida, d), 25], ['habitos', 'enfoque', 'Tus hábitos de hoy', hab.filter(h => (h.hechos || []).includes(d)).length, hab.length]]
        .filter(q => t.ajustes.partes.includes(q[1]) && q[4] > 0).map(([id, parte, texto, va, meta]) => ({ id, parte, texto, va, meta, hecha: va >= meta }));
    const azar = s => { let h = 7; for (const c of d + s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
    l.sort((a, b) => azar(a.id) - azar(b.id)); const unas = l.filter((q, i) => l.findIndex(z => z.parte === q.parte) === i);
    return [...new Set([...unas, ...l])].slice(0, 3);
}
export const premio = min => min >= 90 ? 'NETHERITA' : min >= 60 ? 'DIAMANTE' : min >= 45 ? 'ESMERALDA' : min >= 25 ? 'ORO' : min >= 15 ? 'HIERRO' : 'CARBON';
export function cofre(v) { const n = {}, dia = {}; for (const f of v.focos) if ((dia[f.dia] = (dia[f.dia] || 0) + 1) <= 8) { const m = premio(f.min); n[m] = (n[m] || 0) + 1; } return Object.fromEntries(MINERALES.map(m => [m.id, Math.max(0, (n[m.id] || 0) - (v.gastos[m.id] || 0))])); }
const tope = l => l.reduce((a, b) => Math.max(a, b || 0), 0), hora = ms => new Date(ms).getHours();
/** Semanas seguidas con tres días de entreno o más. */
export function semanasSeguidas(dias) { const n = {}; for (const d of new Set(dias)) { const l = mas(d, 1 - diaSem(d)); n[l] = (n[l] || 0) + 1; } let mejor = 0, va = 0, antes = ''; for (const l of Object.keys(n).filter(k => n[k] >= 3).sort()) { va = antes && mas(antes, 7) === l ? va + 1 : 1; mejor = Math.max(mejor, va); antes = l; } return mejor; }
function appsPorDia(t) { const n = {}; for (const c of [diasMusica(t.musica), diasComida(t.comida), t.gym.sesiones.map(x => x.dia), t.vida.noches.map(x => x.dia), t.vida.focos.map(x => x.dia)]) for (const d of new Set(c)) n[d] = (n[d] || 0) + 1; return n; }
export function avanceLogro(id, t) {
    const s = t.gym.sesiones, sr = s.flatMap(x => (x.series || []).filter(cuenta)), kg = e => Math.floor(Math.max(0, ...sr.filter(x => x.ej === e && x.reps > 0).map(x => x.peso || 0))), V = t.musica.veces || {}, meta = metaDe(t.comida.perfil), dc = f => [...diasComida(t.comida)].filter(d => f(totalDia(t.comida, d))).length;
    return ({ musica_h: () => Math.floor(suma(Object.values(t.musica.segundos)) / 3600), musica_dias: () => mejorSeguida(diasMusica(t.musica)), favoritas: () => t.musica.favoritas.length, listas: () => t.musica.listas.length, comida_dias: () => diasComida(t.comida).size, comida_racha: () => mejorSeguida(diasComida(t.comida)), agua: () => Object.values(t.comida.agua).filter(a => a >= t.ajustes.metaAgua).length, ayunos: () => (t.comida.ayunos || []).length, entrenos: () => s.length, series: () => sr.length, toneladas: () => Math.floor(suma(sr, x => (x.peso || 0) * x.reps) / 1000), banca: () => kg('press_banca'), sentadilla: () => kg('sentadilla'), muerto: () => kg('peso_muerto'),
        noches: () => t.vida.noches.length, dormir: () => t.vida.noches.filter(n => minNoche(n) >= t.vida.metaSueno).length, foco_h: () => Math.floor(suma(t.vida.focos, f => f.min) / 60), habito: () => Math.max(0, ...t.vida.habitos.map(h => rachaHabito(h, hoy(), t.vida.salvados))), tareas: () => t.vida.pendientes.filter(p => p.hecha).length, misiones: () => suma(Object.values(t.vida.misiones), l => l.length), nivel: () => nivel(puntos(t)).n, completo: () => Object.values(t.vida.misiones).filter(l => l.length >= 3).length,
        artistas: () => new Set(Object.keys(V).map(i => t.musica.pistas[i]?.artista).filter(Boolean)).size, distintas: () => Object.keys(V).length, bucle: () => tope(Object.values(V)), maraton: () => Math.floor(tope(Object.values(t.musica.segundos)) / 60), lista_larga: () => tope(t.musica.listas.map(l => (l.temas || []).length)), biblioteca: () => (t.musica.biblioteca || []).length,
        proteina: () => dc(x => meta.prot > 0 && x.prot >= meta.prot * .95), en_meta: () => dc(x => meta.kcal > 0 && x.kcal >= meta.kcal * .9 && x.kcal <= meta.kcal * 1.1), paladar: () => new Set(Object.values(t.comida.dias).flatMap(d => d.filter(comio).map(c => c.alimento.nombre))).size, recetas: () => (t.comida.recetas || []).length, litros: () => Math.floor(suma(Object.values(t.comida.agua)) / 1000),
        militar: () => kg('press_militar'), dominadas: () => tope(sr.filter(x => x.ej === 'dominadas' || x.ej === 'dominadas_supinas').map(x => x.reps)), semanas: () => semanasSeguidas(s.map(x => x.dia)), horas_gym: () => Math.floor(suma(s, x => x.fin > x.inicio ? Math.min(x.fin - x.inicio, 144e5) : 0) / 36e5), reps: () => suma(sr, x => x.reps), dia_pesado: () => Math.floor(tope(s.map(x => suma((x.series || []).filter(cuenta), y => (y.peso || 0) * y.reps)))), variedad: () => new Set(sr.map(x => x.ej)).size, madruga: () => s.filter(x => x.inicio > 0 && hora(x.inicio) >= 4 && hora(x.inicio) < 8).length, fotos: () => s.filter(x => x.foto).length,
        noches_racha: () => mejorSeguida(t.vida.noches.map(n => n.dia)), temprano: () => t.vida.noches.filter(n => hora(n.desde) >= 19).length, horas_sueno: () => Math.floor(suma(t.vida.noches, n => Math.min(960, Math.max(0, minNoche(n)))) / 60),
        foco_racha: () => mejorSeguida(t.vida.focos.map(f => f.dia)), foco_dia: () => { const d = {}; for (const f of t.vida.focos) d[f.dia] = (d[f.dia] || 0) + f.min; return tope(Object.values(d)); }, habitos_total: () => suma(t.vida.habitos, h => (h.hechos || []).length),
        cinco: () => Object.values(appsPorDia(t)).filter(n => n >= 3).length, presente: () => mejorSeguida(Object.keys(appsPorDia(t))), amigos: () => Object.keys(t.gym.amigos || {}).length })[id]?.() ?? 0;
}
const giro = (a, n) => ((a % n) + n) % n;
export const minutoDe = ms => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
function horaMedia(l) { const x = suma(l, m => Math.cos(m / 1440 * 2 * Math.PI)), y = suma(l, m => Math.sin(m / 1440 * 2 * Math.PI)); return giro(Math.round(Math.atan2(y, x) / 2 / Math.PI * 1440), 1440); }
export function puntajeSueno(v, n) {
    const antes = v.noches.filter(x => x.dia < n.dia).slice(-14), dif = antes.length < 3 ? null : (d => Math.min(d, 1440 - d))(giro(minutoDe(n.desde) - horaMedia(antes.map(x => minutoDe(x.desde))), 1440));
    const horas = Math.round(60 * Math.min(1, minNoche(n) / v.metaSueno)), horario = dif == null ? null : Math.round(25 * acota(1 - (dif - 20) / 100, 0, 1)), animo = n.nota > 0 ? Math.round(15 * (n.nota - 1) / 3) : null;
    return { horas, horario, animo, total: Math.round((horas + (horario || 0) + (animo || 0)) * 100 / (60 + (horario != null ? 25 : 0) + (animo != null ? 15 : 0))) };
}
export const ordenGente = (l, orden) => [...l].sort(orden === 'antiguas' ? (a, b) => a.desde - b.desde : orden === 'nombre' ? (a, b) => (a.nombre || a.alias).localeCompare(b.nombre || b.alias, undefined, { sensitivity: 'base' }) : (a, b) => b.desde - a.desde);
export const deuda = (v, h = hoy()) => Math.max(0, suma(v.noches.filter(n => n.dia >= mas(h, -6) && n.dia <= h), n => v.metaSueno - minNoche(n)));
export const horaDormir = v => { const d = deuda(v); return giro(v.levantar - v.metaSueno - 15 - (d >= 60 ? Math.min(45, Math.floor(d / 4 / 15) * 15) : 0), 1440); };

// ---------- Comida: sugerencia, día armado y compras (Extras.kt) ----------
const CERCA = [['pechuga de pollo', .31, 1.65], ['atún en agua', .25, 1.16], ['huevo sancochado', .13, 1.55], ['yogur griego', .09, .75]];
export function sugerencia(prot, kcal) { return prot < 12 || kcal < 90 ? [] : CERCA.map(([n, p, k]) => [n, Math.floor(Math.min(prot / p, kcal / k, 300) / 10) * 10]).filter(x => x[1] >= 50).slice(0, 2); }
export const EVITABLES = { huevo: 'Huevo', leche: 'Lácteos', pescado: 'Pescado', mani: 'Maní', gluten: 'Gluten', carne: 'Carnes' };
const CONTIENE = { huevo: 'huevo x_clara_de_huevo', leche: 'x_yogur_griego x_requeson leche', pescado: 'atun pescado_plancha', mani: 'mani mantequilla_mani', gluten: 'pan_integral x_avena_en_hojuelas fideos', carne: 'pollo_plancha bistec atun pescado_plancha' };
export const COMBOS = ['huevo pan_integral palta|x_yogur_griego x_avena_en_hojuelas mani platano|x_clara_de_huevo x_avena_en_hojuelas mantequilla_mani platano|huevo camote palta|x_tofu quinua palta', 'pollo_plancha arroz_blanco palta ensalada|pescado_plancha camote aceite ensalada|bistec quinua aceite brocoli|atun fideos aceite tomate|menestra arroz_blanco aceite ensalada', 'pollo_plancha camote palta brocoli|pescado_plancha arroz_integral aceite ensalada|huevo quinua palta tomate|atun x_papa_al_horno aceite ensalada|x_tofu arroz_integral aceite tomate', 'x_yogur_griego platano mani|x_requeson manzana mani|leche platano mantequilla_mani|pollo_plancha manzana palta'].map(l => l.split('|').map(c => c.split(' ')));
const entre = (x, a, b) => Math.min(b, Math.max(a, x)), alAzar = l => l[Math.floor(Math.random() * l.length)];
/** [por]: alimentos por id. Las cantidades se corrigen por vueltas hasta cumplir la meta. */
export function armarDia(meta, por, evitar = []) {
    const no = new Set(evitar.flatMap(x => (CONTIENE[x] || '').split(' '))), mas = Math.max(1, meta.kcal / 2500);
    return COMBOS.flatMap((l, turno) => {
        const k = alAzar(l.filter(c => c.slice(0, 3).every(x => !no.has(x) && por[x]))); if (!k) return []; const m = mPor(meta, [.25, .35, .28, .12][turno]), [p, c, g, ex] = k.map(x => por[x]), eM = ex ? mPor(ex.m, ex.porcion / 100) : M0; let a = 0, b = 0, d = 0; const tope = mas * (g.id === 'palta' ? 160 : g.id === 'aceite' ? 20 : 45);
        for (let i = 0; i < 25; i++) { a = entre((m.prot - eM.prot - c.m.prot * b / 100 - g.m.prot * d / 100) / p.m.prot * 100, 0, 400 * mas); d = entre((m.grasa - eM.grasa - p.m.grasa * a / 100 - c.m.grasa * b / 100) / g.m.grasa * 100, 0, tope); b = entre((m.kcal - eM.kcal - p.m.kcal * a / 100 - g.m.kcal * d / 100) / c.m.kcal * 100, 0, 600 * mas); }
        return [[p, a], [c, b], [g, d], ...(ex ? [[ex, ex.porcion]] : [])].map(([x, n]) => ({ id: nuevoId(), turno, alimento: x, gramos: Math.round(n / 5) * 5, hecha: false })).filter(x => x.gramos >= 5);
    });
}
export function compras(l) { const r = {}; for (const c of l) if (!comio(c)) r[c.alimento.nombre] = (r[c.alimento.nombre] || 0) + c.gramos; return Object.entries(r).sort((a, b) => a[0].localeCompare(b[0])); }

// ---------- Gym: duración, generador y plan B ----------
export const minutosDe = (ejs, cat) => Math.round(suma(ejs, x => { const q = { series: 3, reps: 10, descanso: 90, ...x }, t = cat[q.ej]?.tipo; return 60 + q.series * (t === 'tiempo' ? q.reps : t === 'cardio' ? q.reps * 60 : 40) + (q.series - 1) * q.descanso; }) / 60);
const MUSC_G = ["quadriceps", "hamstring", "chest", "upper-back", "gluteal"];
export function generarRutina(musc, equipo, min, ejs) {
    const n = entre(Math.floor(min / 9), 2, 9), l = ejs.filter(x => x.tipo !== 'cardio' && !['Estiramiento', 'Rodillo'].includes(x.equipo) && (!equipo.length || equipo.includes(x.equipo))).map(x => [Math.random() + (x.elite > 0 ? 10 : 0) - x.musculos.length, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), r = []; let hubo = true;
    while (r.length < n && hubo) { hubo = false; for (const m of musc) { const x = r.length < n && l.find(q => q.musculos[0] === m && !r.includes(q)); if (x) { r.push(x); hubo = true; } } }
    return r.map(x => { const g = MUSC_G.includes(x.musculos[0]); return { ej: x.id, series: 3, reps: x.tipo === 'tiempo' ? 40 : g ? 8 : 12, descanso: g ? 120 : 60 }; });
}
const MOV = 'flexiones_inclinadas empuje 0 banco 8 15|cal_rodillas empuje 0 - 8 15|flexiones empuje 1 - 8 15|flexiones_abiertas empuje 1 - 8 15|press_de_suelo_con_mancuernas empuje 1 mancuernas 8 12|fondos_banco empuje 1 banco 8 12|flexiones_diamante empuje 2 - 6 12|flexiones_con_pies_elevados empuje 2 banco 8 15|fondos_paralelas empuje 2 paralelas 5 10|cal_seudoplancha empuje 3 - 5 10|flexiones_con_palmada empuje 3 - 5 8|flexion_a_una_mano empuje 3 - 3 6|cal_toalla tiron 0 - 10 15|cal_mochila tiron 0 mochila 10 15|remo_mancuerna tiron 0 mancuernas 8 12|curl_mancuernas tiron 0 mancuernas 10 12|remo_al_menton_con_banda tiron 0 banda 12 15|cal_colgado tiron 0 barra 20 0|cal_mesa tiron 1 mesa 6 12|cal_negativa tiron 1 barra 3 6|remo_invertido tiron 1 paralelas 6 12|dominadas_supinas tiron 2 barra 4 8|dominadas tiron 2 barra 4 8|dominadas_con_agarre_en_v tiron 3 barra 6 10|cal_front_recogido tiron 3 barra 10 0|muscle_up tiron 3 barra 2 5|sentadilla_libre pierna 0 - 12 20|cal_pared pierna 0 - 30 0|sentadilla_con_banda pierna 0 banda 12 20|sentadilla_goblet pierna 1 mancuernas 10 15|zancadas_caminando_sin_peso pierna 1 - 10 16|cal_bulgara pierna 1 banco 8 12|sentadilla_con_salto pierna 2 - 8 12|cal_camaron pierna 2 - 4 8|cal_pistola pierna 3 - 3 8|cal_sissy pierna 3 - 5 10|crunch centro 0 - 12 20|bicho_muerto centro 0 - 8 12|plancha centro 0 - 30 0|cal_superman centro 0 - 10 15|cal_hollow centro 1 - 25 0|plancha_lateral centro 1 - 25 0|elevacion_piernas centro 1 barra 8 12|navaja centro 2 - 8 15|cal_l centro 2 paralelas 10 0|cal_pies_barra centro 2 barra 5 10|cal_dragon centro 3 banco 3 6|cal_oso hombro 0 - 30 0|press_hombro_mancuernas hombro 0 mancuernas 8 12|elevaciones_laterales hombro 0 mancuernas 12 15|press_de_hombro_con_banda hombro 0 banda 10 15|cal_pica hombro 1 - 6 12|cal_hindu hombro 1 - 6 12|cal_pica_elevada hombro 2 banco 5 10|cal_inclinada hombro 2 - 15 0|cal_pino_pared hombro 3 - 25 0|flexiones_haciendo_el_pino hombro 3 - 2 6|puente_gluteo gluteo 0 - 12 20|patada_de_gluteo_sin_peso gluteo 0 - 12 15|cal_talones gluteo 0 - 15 25|puente_de_gluteo_a_una_pierna gluteo 1 - 8 12|swing_a_una_mano_con_pesa_rusa gluteo 1 pesa 12 15|zancadas_alternas_con_salto gluteo 2 - 8 12|curl_nordico_en_el_suelo gluteo 3 - 3 6|salto_de_estrella motor 0 - 15 25|cal_rodillas_altas motor 0 - 30 0|escaladores motor 1 - 30 0|cal_burpee motor 2 - 8 12'.split('|').map(l => l.split(' '));
const GRUPO = { chest: 'empuje', triceps: 'empuje', 'upper-back': 'tiron', biceps: 'tiron', trapezius: 'tiron', forearm: 'tiron', deltoids: 'hombro', quadriceps: 'pierna', adductors: 'pierna', calves: 'pierna', gluteal: 'gluteo', hamstring: 'gluteo', abs: 'centro', obliques: 'centro', 'lower-back': 'centro' };
/** [foco]: los músculos que tocaban hoy, van primero y con más ejercicios. */
export const planCasa = (equipo, nivel, min, foco = []) => { const n = entre(Math.floor(min / 6), 3, 9), r = [], G = ['empuje', 'tiron', 'pierna', 'centro', 'hombro', 'gluteo', 'motor']; const su = [...new Set(foco.map(x => GRUPO[x]).filter(Boolean))]; for (const g of [...su, ...su, ...G.filter(x => !su.includes(x)), ...G]) { if (r.length >= n) break; const l = MOV.filter(m => m[1] === g && !r.includes(m) && +m[2] <= nivel && (m[3] === '-' || equipo.includes(m[3]))).map(m => [(nivel - m[2]) * 2 + (m[3] === '-' ? 1 : 0) + Math.random() * .9, m]).sort((a, b) => a[0] - b[0]); if (l[0]) r.push(l[0][1]); } return r.map(m => ({ ej: m[0], series: nivel === 0 ? 2 : 3, reps: +m[4], descanso: nivel < 2 ? 60 : 75, hasta: +m[5] > +m[4] ? +m[5] : 0 })); };

// ---------- Minerales: horno y protector ----------
export const HORNO = [['CARBON', 4, 'HIERRO'], ['HIERRO', 2, 'ORO'], ['ORO', 3, 'ESMERALDA'], ['ESMERALDA', 2, 'DIAMANTE'], ['DIAMANTE', 2, 'NETHERITA']];
export function funde(v, i) { const [a, n, b] = HORNO[i]; if (cofre(v)[a] < n) return false; v.gastos[a] = (v.gastos[a] || 0) + n; v.gastos[b] = (v.gastos[b] || 0) - 1; return true; }
export function rachaRota(v, h) { const l = new Set([...diasFoco(v), ...v.salvados]), a = mas(h, -1); return !l.has(a) && l.has(mas(h, -2)) ? a : null; }
export { horaMedia };

// ---------- Unión de dos equipos: base es lo último en que fueron iguales. La misma regla vive en Union.kt ----------
const esO = x => x && typeof x === 'object' && !Array.isArray(x), ig = (a, b) => JSON.stringify(orden(a)) === JSON.stringify(orden(b));
const orden = x => Array.isArray(x) ? x.map(orden) : esO(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, orden(x[k])])) : x;
const llave = x => !esO(x) ? null : x.id ?? x.url ?? (x.inicio != null ? 'i' + x.inicio : x.desde != null && x.dia ? 'n' + x.dia : null);
export { ig as iguales };
export function une(b, a, c) {
    if (ig(a, c) || ig(b, c)) return a; if (ig(b, a)) return c;
    if (esO(a) && esO(c)) { const o = {}, B = esO(b) ? b : {}; for (const k of new Set([...Object.keys(a), ...Object.keys(c)])) { const x = une(B[k], a[k], c[k]); if (x !== undefined) o[k] = x; } return o; }
    if (Array.isArray(a) && Array.isArray(c)) {
        const B = Array.isArray(b) ? b : [], todo = [...a, ...c], con = todo.length && todo.every(x => llave(x) != null);
        if (con) { const m = l => new Map(l.map(x => [llave(x), x])), mb = m(B.filter(x => llave(x) != null)), ma = m(a), mc = m(c); return [...new Set([...a, ...c].map(llave))].map(k => une(mb.get(k), ma.get(k), mc.get(k))).filter(x => x !== undefined); }
        if (todo.every(x => typeof x === 'string')) return [...a.filter(x => c.includes(x) || !B.includes(x)), ...c.filter(x => !a.includes(x) && !B.includes(x))];
        const kb = B.map(x => JSON.stringify(orden(x))), ka = a.map(x => JSON.stringify(orden(x))); // sin llave (bloques de enfoque): se suma lo añadido allá
        if (B.length && kb.every((x, i) => ka[i] === x) && kb.every((x, i) => JSON.stringify(orden(c[i])) === x)) return [...a, ...c.slice(B.length)];
    }
    return a;
}
