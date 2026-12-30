// Amigos y playlists compartidas, con los mismos mensajes cifrados que la app de Android (Amigos.kt y Compartidas en Nube.kt).
import * as N from './nucleo.js'; import { S, cambia } from './estado.js'; import { D } from './piezas.js'; import { recordar, pista, PC } from './musica.js'; import { canal, cifrar, descifrar, limpiar, nuevoCodigo } from './jam.js'; import { yoNube } from './cuenta.js'; import * as Red from './red.js';
const DURA = 7 * 86400000, yo = () => yoNube() || S.ajustes.yo; let avisa = () => { }, ofrece = () => { }, es = null, firma = ''; const respondi = {}, sinId = (o, k) => { const { [k]: _, ...r } = o || {}; return r; };
const G = f => cambia('gym', f), g = () => { const x = S.gym; x.amigos ||= {}; x.pedidos ||= {}; x.enviados ||= []; x.invitaciones ||= {}; return x; };
export async function manda(c, o) { try { const r = await fetch('api/ntfy?c=' + await canal(c), { method: 'POST', body: await cifrar(c, JSON.stringify(o)) }); return r.ok; } catch { return false; } }
const lunes = () => N.mas(N.hoy(), 1 - N.diaSem(N.hoy()));
export function yoMismo() { const p = N.porMusculo(S.gym.sesiones, D.cat, S.comida.perfil); return { nombre: S.ajustes.nombre || 'Sin nombre', general: N.rangoGeneral(p).p || 0, simetria: N.simetria?.(p) || 0, semana: S.gym.sesiones.filter(s => s.dia >= lunes()).length, racha: N.rachas(S).gym || 0, musculos: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Math.round(v * 1000) / 1000])), ts: Date.now(), codigo: S.gym.miCodigo || '', uid: Red.R.uid, alias: Red.R.alias }; }
const di = (c, k, x = {}, perfil = true) => manda(c, { k, de: yo(), ts: Date.now(), ...(perfil && { a: yoMismo() }), ...x });
export function miCodigo() { if (!S.gym.miCodigo) { cambia('gym', q => { q.miCodigo = nuevoCodigo(); }, true); escucha(); } return S.gym.miCodigo; }
/** Código para compartir: sirve para una sola persona y vence en 7 días. */
export function invitacion() { miCodigo(); const c = nuevoCodigo(), t = Date.now(); G(() => { const q = g(); q.invitaciones = Object.fromEntries([...Object.entries(q.invitaciones).filter(([, v]) => t - v < DURA).slice(-9), [c, t]]); }); escucha(); return c; }
export function agrega(t) {
    const c = limpiar(t), q = g(); if (!c) return 'Ese código no es válido'; if (c === miCodigo() || c in q.invitaciones) return 'Ese es tu propio código'; if (Object.values(q.amigos).some(a => a.codigo === c)) return 'Ya son amigos';
    G(() => { q.enviados = [...new Set([...q.enviados, c])].slice(-50); }); di(c, 'hola').then(si => { if (!si) avisa('Sin conexión. La solicitud sale cuando vuelvas a abrir la app.'); }); return 'Solicitud enviada';
}
const redondo = () => Red.R.dentro && Red.misAmigos(Object.values(g().amigos).map(a => a.uid).filter(Boolean)).catch(() => { }); // el celular lo repite al abrirse
/** Pide amistad por su @, igual que la app: ella avisa a la otra persona. */
export const invitaGrupo = (c, o) => di(c, 'grupo', { grupo: o.codigo, nombre: o.nombre }, false);
export async function pideA(f) { miCodigo(); const c = nuevoCodigo(), q = g(); await Red.pide(f.uid, { de: yo(), a: { ...yoMismo(), musculos: {}, inv: c } }); G(() => { q.pedidosA = Object.fromEntries([...Object.entries(q.pedidosA || {}).filter(([, a]) => a !== f.alias), [c, f.alias]].slice(-20)); }); escucha(); if (PC) manda(await Red.timbre(f.uid), { k: 'toc' }); }
/** Las solicitudes por @ que esperan en el servidor pasan a la lista de pedidos. */
export async function revisa() { if (!PC || !Red.R.alias) return; const l = await Red.solicitudes(), q = g(); for (const { f, de, a } of l) { const x = limpia(a, f); if (!de || de === yo() || !x.codigo || !x.inv) continue; if (de in q.amigos) { Red.atendida(f.uid).catch(() => { }); di(x.codigo, 'acepto', { inv: x.inv }); } else if (JSON.stringify(q.pedidos[de]) !== JSON.stringify(x)) G(() => { q.pedidos[de] = x; }); } }
export const acepta = id => { const q = g(), a = q.pedidos[id]; if (!a) return; G(() => { q.amigos[id] = a; q.pedidos = sinId(q.pedidos, id); q.enviados = q.enviados.filter(x => x !== a.codigo); }); if (a.uid && Red.R.dentro) Red.atendida(a.uid).catch(() => { }); redondo(); return di(a.codigo, 'acepto', { inv: a.inv || '' }); };
export const rechaza = id => { const q = g(), a = q.pedidos[id]; G(() => { q.pedidos = sinId(q.pedidos, id); }); if (a?.uid && Red.R.dentro) Red.atendida(a.uid).catch(() => { }); if (a) di(a.codigo, 'no', { inv: a.inv || '' }, false); };
export const quita = id => { const q = g(), a = q.amigos[id]; G(() => { q.amigos = sinId(q.amigos, id); }); redondo(); if (a) di(a.codigo, 'adios', {}, false); };
export const invita = async (id, k, x) => { const a = g().amigos[id]; avisa(await di(a.codigo, k, x, false) ? `Invitación enviada a ${a.nombre}` : 'Sin conexión: no se envió'); };

// ---------- Playlists compartidas ----------
const compartidas = () => S.musica.listas.filter(l => l.codigo);
/** Un código por lista: quien lo tenga agrega y quita canciones. */
export function comparte(id) { let l = S.musica.listas.find(x => x.id === id); if (!l.codigo) { cambia('musica', () => { l.codigo = nuevoCodigo(); }); escucha(); enviaLista(l); } return l.codigo; }
export function unirse(t) { const c = limpiar(t); if (!c) return avisa('Ese código no es válido'); if (compartidas().some(l => l.codigo === c)) return avisa('Ya tienes esa playlist'); cambia('musica', m => m.listas.unshift({ id: N.nuevoId(), nombre: 'Lista compartida', temas: [], nombreTs: 0, codigo: c })); delete localStorage.ultimoN; escucha(); avisa('Playlist añadida'); return true; }
async function enviaLista(l, temas = l.temas) { const s = temas.filter(t => pista(t.id)?.fuente !== 'local'); if (s.length < temas.length) avisa('Las canciones importadas solo se ven en este equipo'); for (let i = 0; i < Math.max(1, s.length); i += 12) { const p = s.slice(i, i + 12); if (!await manda(l.codigo, { k: 'temas', de: yo(), nombre: S.ajustes.nombre, pistas: p.filter(t => !t.fuera).map(t => pista(t.id)).filter(Boolean).map(({ id, url, titulo, artista, duracion, miniatura, fuente }) => ({ id, url, titulo, artista, duracion: Math.round(duracion || 0), miniatura, fuente })), temas: p.map(({ id, ts, por = '', fuera = false, orden = ts }) => ({ id, ts, por, fuera, orden })), lista: l.nombre, listaTs: l.nombreTs || 0 })) return; } }
const hechas = {}; let rel; // lo que ya se envió de cada tema, para mandar solo lo que cambia aquí
const huella = l => { const o = Object.fromEntries(l.temas.map(t => [t.id, t.ts])); o[' n'] = l.nombreTs || 0; return o; };
export function alCambiarListas() { clearTimeout(rel); rel = setTimeout(() => { for (const l of compartidas()) { const a = hechas[l.id], h = huella(l); hechas[l.id] = h; if (!a) continue; const x = l.temas.filter(t => a[t.id] !== t.ts); if (x.length || a[' n'] !== h[' n']) enviaLista(l, x); } if (firma !== canales().map(x => x[0]).join()) escucha(); }, 800); }
function atiendeLista(l, m) {
    if (m.k === 'pide') { const t = Date.now(); if (t - (respondi[l.codigo] || 0) < 60000 || !l.temas.length) return; respondi[l.codigo] = t; return enviaLista(l); }
    if (m.k !== 'temas') return; recordar((m.pistas || []).slice(0, 50)); cambia('musica', () => { const o = new Map(); for (const t of [...l.temas, ...(m.temas || [])]) { const v = o.get(t.id); if (!v || t.ts > v.ts) o.set(t.id, t); } l.temas = [...o.values()]; if (m.lista && m.listaTs > (l.nombreTs || 0)) { l.nombre = String(m.lista).slice(0, 60); l.nombreTs = m.listaTs; } hechas[l.id] = huella(l); });
}

// ---------- Buzón ----------
const num = (x, a, b) => Math.min(b, Math.max(a, +x || 0));
const limpia = (x, f) => ({ nombre: String(f?.nombre || x.nombre || '').slice(0, 24).trim() || 'Sin nombre', general: num(x.general, 0, 3), simetria: num(x.simetria, 0, 100), semana: num(x.semana, 0, 99), racha: num(x.racha, 0, 9999), puntos: num(x.puntos, 0, 9999), musculos: Object.fromEntries(Object.entries(x.musculos || {}).filter(([k]) => k in N.MUSCULOS)), ts: +x.ts || 0, codigo: limpiar(String(x.codigo || '')) || '', uid: f?.uid || (/^\w{1,128}$/.test(x.uid) ? x.uid : ''), alias: f?.alias || (/^[a-z0-9_]{3,20}$/.test(x.alias) && x.alias !== 'siphonyx' ? x.alias : ''), ...(x.inv && { inv: limpiar(String(x.inv)) || '' }) });
function atiende(cod, o) {
    const de = String(o.de || '').slice(0, 40), q = g(); if (!de || de === yo() || de === S.ajustes.yo) return; const x = o.a, codA = x && limpiar(String(x.codigo || ''));
    const a = x && limpia(x), am = q.amigos[de];
    if (o.k === 'hola') { if (!codA) return; if (cod in q.invitaciones && !am) { G(() => { q.invitaciones = sinId(q.invitaciones, cod); q.pedidos = Object.fromEntries([...Object.entries(q.pedidos), [de, { ...a, inv: cod }]].slice(-20)); }); di(cod, 'usado', { para: de }, false); avisa(`${a.nombre} quiere agregarte`); } else if (am) di(am.codigo, 'acepto', { inv: cod }); else if (q.enviados.includes(codA)) { q.pedidos[de] = a; acepta(de); } }
    else if (o.k === 'toc') return;
    else if (o.k === 'acepto') { const inv = String(o.inv || ''); if (codA && (q.enviados.includes(codA) || q.enviados.includes(inv) || inv in (q.pedidosA || {}))) { G(() => { q.amigos[de] = a; q.enviados = q.enviados.filter(c => c !== codA && c !== inv); q.pedidos = sinId(q.pedidos, de); q.pedidosA = sinId(q.pedidosA, inv); }); redondo(); avisa(`${a.nombre} y tú ya son amigos`); } }
    else if (o.k === 'no') G(() => { q.enviados = q.enviados.filter(c => c !== o.inv); q.pedidosA = sinId(q.pedidosA, o.inv); });
    else if (o.k === 'yo') { if (a && am && a.ts > am.ts) G(() => { q.amigos[de] = { ...a, codigo: am.codigo, uid: am.uid || a.uid, alias: am.alias || a.alias }; }); }
    else if (o.k === 'adios') { if (am) G(() => { q.amigos = sinId(q.amigos, de); }); }
    else if (o.k === 'jam') { const c = limpiar(String(o.jam || '')); if (am && c && Date.now() - o.ts < 1800000) ofrece('jam', am.nombre, c, ''); }
    else if (o.k === 'grupo') { const c = String(o.grupo || ''); if (am && /^[2-9A-HJ-NP-Z]{12}$/.test(c)) ofrece('grupo', am.nombre, c, String(o.nombre || '').slice(0, 40)); }
    else if (o.k === 'lista') { const c = limpiar(String(o.lista || '')); if (am && c && !compartidas().some(l => l.codigo === c)) ofrece('lista', am.nombre, c, String(o.nombre || '').slice(0, 40)); }
}
const canales = () => { const q = g(); return [...(q.miCodigo ? [q.miCodigo] : []), ...Object.entries(q.invitaciones).filter(([, t]) => Date.now() - t < DURA).map(x => x[0])].map(c => [c, 'a']).concat(compartidas().map(l => [l.codigo, 'l'])); };
export async function escucha() {
    if (!PC) return; const l = canales(), f = l.map(x => x[0]).join(); if (f === firma && es && es.readyState !== 2) return; firma = f; es?.close(); es = null; if (!l.length) return;
    const por = {}; for (const [c, t] of l) por[await canal(c)] = [c, t]; if (firma !== f) return;
    const s = es = new EventSource(`https://ntfy.sh/${Object.keys(por).join(',')}/sse?since=${localStorage.ultimoN || '12h'}`); let cola = Promise.resolve(), primera = true;
    s.onopen = () => { if (primera) compartidas().forEach(x => manda(x.codigo, { k: 'pide', de: yo() })); primera = false; }; s.onerror = () => { if (s.readyState === 2 && s === es) setTimeout(() => { if (s === es) { firma = ''; escucha(); } }, 8000); };
    s.onmessage = ev => { cola = cola.then(async () => { const o = JSON.parse(ev.data); if (o.event !== 'message' || !por[o.topic]) return; const [c, tipo] = por[o.topic], t = o.attachment?.url ? await (await fetch(o.attachment.url)).text() : o.message, x = await descifrar(c, t); localStorage.ultimoN = o.id; if (!x) return; const m = JSON.parse(x); if (tipo === 'a') atiende(c, m); else if (m.de !== yo()) { const li = compartidas().find(y => y.codigo === c); if (li) atiendeLista(li, m); } }).catch(() => { }); };
}
/** Avisa mi progreso, como mucho cada 3 horas: el canal tiene un cupo diario. */
export function arranca(av, of) { avisa = av; ofrece = of; if (!PC) return; compartidas().forEach(l => { hechas[l.id] = huella(l); }); escucha(); const q = g(); if (q.miCodigo && Date.now() - (localStorage.perfilN || 0) > 10800000) { localStorage.perfilN = Date.now(); q.enviados.forEach(c => di(c, 'hola')); Object.values(q.amigos).forEach(a => di(a.codigo, 'yo')); } }
