// La red de los @: el mismo Firebase que usa la app de Android (Red.kt). Aquí se busca gente, se ve su perfil y se piden amistades; las reglas del servidor deciden qué se puede leer.
import { plano } from './nucleo.js';
export const DUENO = 'siphonyx'; // el servidor reserva este @ para la cuenta de quien hizo la app
const CLAVE = 'AIzaSyD-nzmIno2fLWc3Y3AUiMqLToS3I3uKKd4', NOMBRE = 'projects/mendofy/databases/(default)/documents', BASE = 'https://firestore.googleapis.com/v1/' + NOMBRE, CAJA = 'mendofy-red';
let mem = {}; try { mem = JSON.parse(localStorage[CAJA] || '{}'); } catch { } let pase = '', vence = 0; // mem: {refresco, uid, alias}
const anota = x => { Object.assign(mem, x); localStorage[CAJA] = JSON.stringify(mem); };
export const R = { get dentro() { return !!mem.refresco; }, get uid() { return mem.uid || ''; }, get alias() { return mem.alias || ''; }, get dueno() { return !!mem.refresco && mem.alias === DUENO; }, /** Regalado y retirado por quien hizo la app; lo dice el servidor. */ get cosas() { return mem.cosas || []; }, get fuera() { return mem.fuera || []; }, /** Plan que regaló el dueño, de 0 a 3. */ get regalado() { return mem.regalado ?? (mem.completa ? 3 : 0); }, get ins() { return mem.ins || {}; } };
export const cierra = () => { mem = {}; pase = ''; localStorage.removeItem(CAJA); };
class Falla extends Error { constructor(c) { super('Red ' + c); this.c = c; } }
/** Si la base se queda sin cupo (429), se deja de insistir un rato, cada vez más largo y con azar: la app sigue con lo guardado aquí. */
let fallos = 0, pausa = 0;
export const esperaDe = (n, azar = Math.random()) => Math.min(3600, 30 * 2 ** Math.min(7, Math.max(0, n - 1))) * (.5 + azar / 2);
async function llama(u, cuerpo, llave) {
    if (!u.startsWith(BASE)) return pideA(u, cuerpo, llave); if (Date.now() < pausa) throw new Falla(429);
    try { const j = await pideA(u, cuerpo, llave); fallos = 0; return j; } catch (e) { if ((e.c === 429 || e.c === 503) && Date.now() >= pausa) pausa = Date.now() + esperaDe(++fallos) * 1000; throw e; }
}
async function pideA(u, cuerpo, llave) { const r = await fetch(u, { method: cuerpo ? 'POST' : 'GET', ...(cuerpo && { body: JSON.stringify(cuerpo) }), headers: { ...(cuerpo && { 'Content-Type': 'application/json' }), ...(llave && { Authorization: 'Bearer ' + llave }) } }); if (!r.ok) throw new Falla(r.status); return r.json(); }
/** Con el permiso que acaba de dar Google. */
export async function entra(acceso) { const j = await llama('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=' + CLAVE, { postBody: new URLSearchParams({ access_token: acceso, providerId: 'google.com' }).toString(), requestUri: 'https://mendofy.firebaseapp.com', returnSecureToken: true }); await abre(j); }
export async function abre(j) { pase = j.idToken; vence = Date.now() + 3300000; anota({ refresco: j.refreshToken, uid: j.localId }); await miAlias(); }
async function llave() {
    if (pase && Date.now() < vence) return pase; if (!mem.refresco) throw new Falla('SIN_SESION');
    try { const j = await llama('https://securetoken.googleapis.com/v1/token?key=' + CLAVE, { grant_type: 'refresh_token', refresh_token: mem.refresco }); pase = j.id_token; vence = Date.now() + 3300000; anota({ refresco: j.refresh_token }); return pase; } catch (e) { if (e.c === 400) cierra(); throw e; }
}
const v = x => typeof x === 'boolean' ? { booleanValue: x } : typeof x === 'string' ? { stringValue: x } : typeof x === 'number' ? Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x } : { arrayValue: { values: x.map(v) } };
const campo = (o, k) => Object.values(o?.fields?.[k] || {})[0], idDe = o => o.name.split('/').pop();
const pon = (r, c, nuevo) => ({ update: { name: `${NOMBRE}/${r}`, fields: Object.fromEntries(Object.entries(c).map(([k, x]) => [k, v(x)])) }, ...(nuevo && { currentDocument: { exists: false } }) }), borra = r => ({ delete: `${NOMBRE}/${r}` });
const escribe = async (...w) => llama(BASE + ':commit', { writes: w }, await llave()), lee = async r => { try { return await llama(`${BASE}/${r}`, null, await llave()); } catch (e) { if (e.c === 404) return null; throw e; } };
const aFicha = o => ({ uid: idDe(o), alias: String(campo(o, 'alias') || '').slice(0, 20), nombre: String(campo(o, 'nombre') || '').slice(0, 24), rango: Math.min(3, Math.max(0, +campo(o, 'rango') || 0)), desde: Date.parse(o.createTime) || 0 });
export async function miAlias() { anota({ alias: campo(await lee('usuarios/' + mem.uid), 'alias') || '' }); }

export const malAlias = t => t.length < 3 ? 'Mínimo 3 letras' : t.length > 20 ? 'Máximo 20 letras' : /^[a-z0-9_]+$/.test(t) ? '' : 'Solo letras sin tilde, números y guion bajo';
/** Toma el @ y suelta el anterior de una sola vez. false = ya tiene dueño. */
export async function ponAlias(a, nombre, rango) {
    const n = (nombre || '').trim().slice(0, 24) || a, d = mem.alias; const r = Math.round(rango * 20) / 20;
    const f = pon('usuarios/' + mem.uid, { alias: a, nombre: n, busca: plano(n) || a, rango: r, ts: Date.now() }); f.update.fields.rango = { doubleValue: r };
    try { await escribe(...(a !== d ? [pon('alias/' + a, { uid: mem.uid }, true)] : []), f, ...(d && a !== d ? [borra('alias/' + d)] : [])); } catch (e) { if (e.c === 409 || e.c === 403) return false; throw e; }
    anota({ alias: a }); return true;
}
export async function busca(t) {
    const q = plano(t.trim().replace(/^@/, '')); if (q.length < 2) return [];
    const por = async (c, x) => (await llama(BASE + ':runQuery', { structuredQuery: { from: [{ collectionId: 'usuarios' }], limit: 15, where: { compositeFilter: { op: 'AND', filters: [['GREATER_THAN_OR_EQUAL', x], ['LESS_THAN', x + '\uf8ff']].map(([op, y]) => ({ fieldFilter: { field: { fieldPath: c }, op, value: v(y) } })) } } } }, await llave())).filter(o => o.document).map(o => aFicha(o.document));
    const l = [...await por('alias', q.replace(/ /g, '_')), ...(t.trim().startsWith('@') ? [] : await por('busca', q))]; return [...new Map(l.map(f => [f.uid, f])).values()].filter(f => f.uid !== mem.uid).sort((a, b) => (b.alias === q) - (a.alias === q));
}
/** Su ficha y, si es mi amigo o tiene el perfil público, lo que muestra. Una cuenta borrada da null. */
export async function persona(uid, amigo) {
    if (!/^\w{1,128}$/.test(uid)) return null; const o = await lee('usuarios/' + uid); if (!o) return null; const f = aFicha(o); let d = null;
    for (const r of [...(amigo ? ['detalle/'] : []), 'publico/']) { try { d = await lee(r + uid); } catch (e) { if (e.c !== 403) throw e; } if (d) break; }
    if (d) try { f.perfil = JSON.parse(campo(d, 'perfil')); const x = campo(d, 'foto') || ''; if (/^[A-Za-z0-9+/=]+$/.test(x)) f.foto = 'data:image/jpeg;base64,' + x; f.vivo = Date.now() - (+campo(d, 'visto') || 0) < 660000; } catch { }
    return f;
}
/** Canal donde su celular escucha «revisa tu buzón». */
export async function timbre(uid) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('timbre|' + uid))), l = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; return 'MF-' + [0, 4, 8].map(g => [0, 1, 2, 3].map(i => l[h[g + i] % l.length]).join('')).join('-'); }
export const pide = (uid, sobre) => escribe(pon(`usuarios/${uid}/solicitudes/${mem.uid}`, { a: JSON.stringify(sobre), ts: Date.now() }));
/** Las que me dejaron. No se borran al leerlas: el celular también tiene que avisar. */
export async function solicitudes() { const l = (await lee(`usuarios/${mem.uid}/solicitudes?pageSize=30`))?.documents || []; return (await Promise.all(l.map(async o => { try { const u = await lee('usuarios/' + idDe(o)), s = JSON.parse(campo(o, 'a')); return u && { f: aFicha(u), de: String(s.de || '').slice(0, 40), a: s.a }; } catch { return null; } }))).filter(Boolean); }
export const atendida = uid => escribe(borra(`usuarios/${mem.uid}/solicitudes/${uid}`));
/** El servidor solo deja ver mi perfil a quien está en esta lista. */
export const misAmigos = l => escribe({ ...pon('detalle/' + mem.uid, { amigos: [...new Set(l)].slice(0, 500) }), updateMask: { fieldPaths: ['amigos'] }, currentDocument: { exists: true } });
/** Las fotos de sus entrenos: todas si es mi amigo, solo las públicas si no. */
export async function fotos(uid, amigo) {
    const q = { from: [{ collectionId: 'dias' }], limit: 31, ...(!amigo && { where: { fieldFilter: { field: { fieldPath: 'publica' }, op: 'EQUAL', value: { booleanValue: true } } } }) };
    try { return (await llama(`${BASE}/fotos/${uid}:runQuery`, { structuredQuery: q }, await llave())).filter(o => o.document).map(o => o.document).map(o => ({ img: campo(o, 'img') || '', texto: String(campo(o, 'texto') || ''), dia: String(campo(o, 'dia') || ''), id: idDe(o), ts: +campo(o, 'ts') || 0 })).filter(f => /^[A-Za-z0-9+/=]+$/.test(f.img)).sort((a, b) => b.ts - a.ts); } catch (e) { if (e.c === 403) return []; throw e; }
}


// ---------- Regalos, sellos y etiquetas ----------
const textos = (o, k) => (o?.fields?.[k]?.arrayValue?.values || []).map(x => x.stringValue).filter(Boolean), docs = async r => (await lee(r))?.documents || [], ts = () => Date.now(), lee1 = (t, d) => { try { return JSON.parse(t); } catch { return d; } };
/** Lo que me dieron o quitaron y lo que espera en mi buzón. Los de un amigo traen quién es según el servidor. */
export async function regalos() {
    if (!R.alias) return []; const u = mem.uid, [d, l] = await Promise.all([lee('regalos/' + u), docs(`regalos/${u}/cosas?pageSize=30`)]), marca = String(campo(d, 'ts') || ''), toca = marca !== mem.marca || !(ts() - mem.global < 216e5);
    // Lo común y el plan se vuelven a leer si me cambiaron algo o cada seis horas: cada lectura gasta del cupo de todos.
    const [g, c] = toca ? await Promise.all([lee('global/app'), lee('completa/' + u)]) : [];
    anota({ cosas: textos(d, 'cosas'), fuera: textos(d, 'fuera'), ...(toca && { ins: lee1(campo(g, 'insignias') || '{}', {}), regalado: planR(c), marca, global: ts() }) });
    const an = lee1(campo(g, 'anuncio') || 'null'), sale = an?.id && ts() - an.ts < 14 * 864e5 && !R.dueno ? [{ id: an.id, que: String(an.que || ''), nota: String(an.nota || '').slice(0, 200), todos: true }] : [];
    for (const o of l) { const de = campo(o, 'de'), f = de ? await lee('usuarios/' + de).catch(() => null) : null; if (de && !f) continue; sale.push({ id: `${idDe(o)}@${campo(o, 'ts')}`, que: String(campo(o, 'que') || '').slice(0, 60), nota: String(campo(o, 'nota') || '').slice(0, 200), quita: !de && campo(o, 'quita') === true, callado: !de && campo(o, 'callado') === true, de: f && aFicha(f) }); }
    return sale;
}
export const abrio = id => escribe(borra(`regalos/${mem.uid}/cosas/${id.split('@')[0]}`));
/** Las reglas solo admiten cinco sin abrir de cada persona. */
export async function regalar(u, que, nota) { for (let i = 0; i < 5; i++) try { await escribe(pon(`regalos/${u}/cosas/${mem.uid}_${i}`, { que, nota: nota.slice(0, 200), de: mem.uid, ts: ts() })); return true; } catch (e) { if (e.c !== 403) throw e; } return false; }
/** Mi perfil, tal como lo verán mis amigos y, si es público, cualquiera. [foto] = null deja la que subió el celular. */
export async function publica(perfil, foto, abierto) {
    if (!R.alias) return; const d = await lee('detalle/' + mem.uid), viejo = lee1(campo(d, 'perfil') || '{}', {}), f = foto ?? String(campo(d, 'foto') || ''), p = JSON.stringify({ ...perfil, huella: viejo.huella || '' }), q = JSON.stringify({ ...perfil, huella: '', sonando: '', a: { ...perfil.a, codigo: '', ts: 0 } });
    if (p.length > 12000 || f.length > 60000) return; const w = pon('detalle/' + mem.uid, { perfil: p, foto: f, visto: ts(), ...(!d && { amigos: [] }) }); if (d) w.updateMask = { fieldPaths: ['perfil', 'foto', 'visto'] };
    await escribe(w, abierto ? pon('publico/' + mem.uid, { perfil: q, foto: f, ts: ts() }) : borra('publico/' + mem.uid));
}
/** Primero las fotos: al cerrar el perfil no puede quedar ninguna abierta. */
export async function abrePerfil(si) { const l = await docs(`fotos/${mem.uid}/dias?pageSize=30`); if (l.length) await escribe(...l.map(o => ({ ...pon(`fotos/${mem.uid}/dias/${idDe(o)}`, { publica: si }), updateMask: { fieldPaths: ['publica'] } }))); }
export const ponBanner = (img, publica) => escribe(img ? pon(`fotos/${mem.uid}/dias/banner`, { img, texto: 'Banner', dia: new Date().toISOString().slice(0, 10), ts: ts(), publica }) : borra(`fotos/${mem.uid}/dias/banner`));

// ---------- Solo quien hizo la app: las reglas rechazan estas llamadas a cualquier otra cuenta ----------
const mascara = (k, x) => ({ ...pon('global/app', { [k]: JSON.stringify(x) }), updateMask: { fieldPaths: [k] } });
/** Lo regalado antes de haber planes no lleva número: vale por el mayor. */
const planR = d => d ? Math.max(1, Math.min(3, +campo(d, 'plan') || 3)) : 0;
export async function control(uid) { const [g, d, c, f] = await Promise.all([lee('global/app'), lee('regalos/' + uid), lee('completa/' + uid), lee('usuarios/' + uid)]); anota({ ins: lee1(campo(g, 'insignias') || '{}', {}) }); return { f: f ? aFicha(f) : { uid, alias: '', nombre: 'Cuenta eliminada' }, cosas: textos(d, 'cosas'), fuera: textos(d, 'fuera'), plan: planR(c), ins: { v: '', e: [], ...mem.ins[uid] } }; }
/** Da o quita en una sola escritura, para que nunca quede a medias. */
export async function mover(f, que, nota, quita, callado, TIPOS) {
    const c = await control(f.uid), mio = que.filter(q => TIPOS.includes(q.split(':')[0])), t = ts(), menos = (l, x) => l.filter(y => !x.includes(y)), mas = (l, x) => [...menos(l, x), ...x], i = { v: c.ins.v, e: [...c.ins.e] };
    for (const q of que) { const x = q.slice(q.indexOf(':') + 1); if (q.startsWith('sello:')) i.v = quita ? i.v === x ? '' : i.v : x; if (q.startsWith('etiqueta:')) i.e = quita ? menos(i.e, [x]) : mas(i.e, [x]).slice(-6); }
    const w = [pon('regalos/' + f.uid, { cosas: quita ? menos(c.cosas, mio) : mas(c.cosas, mio), fuera: quita ? mas(c.fuera, mio) : menos(c.fuera, mio), ts: t })];
    const pl = que.find(q => q.startsWith('plan:')); if (pl) w.push(quita ? borra('completa/' + f.uid) : pon('completa/' + f.uid, { alias: f.alias, ts: t, plan: +pl.slice(5) }));
    if (JSON.stringify(i) !== JSON.stringify({ v: c.ins.v, e: c.ins.e })) { const n = { ...mem.ins }; if (i.v || i.e.length) n[f.uid] = i; else delete n[f.uid]; w.push(mascara('insignias', n)); anota({ ins: n }); }
    const otros = que.filter(q => !mio.includes(q)); [...otros, ...(mio.length > 6 ? ['lote:' + mio.length] : mio)].forEach((q, j) => { if (!callado || q.startsWith('mineral:')) w.push(pon(`regalos/${f.uid}/cosas/${t}-${j}`, { que: q, nota: nota.slice(0, 200), quita: !!quita, callado: !!callado, ts: t })); });
    await escribe(...w);
}
export const anunciar = a => escribe(mascara('anuncio', a)), anuncio = async () => { const a = lee1(campo(await lee('global/app'), 'anuncio') || 'null'); return a?.id ? a : null; };
/** Las mil que entraron último: quien se acaba de registrar siempre está entre ellas. shortcut: tope de 1000 fichas, ordenar en el servidor cuando haya más de 1000 personas activas a la vez. */
export const recientes = async () => (await llama(BASE + ':runQuery', { structuredQuery: { from: [{ collectionId: 'usuarios' }], limit: 1000, orderBy: [{ field: { fieldPath: 'ts' }, direction: 'DESCENDING' }] } }, await llave())).filter(o => o.document).map(o => aFicha(o.document)).filter(f => f.uid !== mem.uid);
export const denuncias = async () => Promise.all((await docs('denuncias?pageSize=30')).map(async d => { const u = campo(d, 'a') || '', o = await lee('usuarios/' + u); return { id: idDe(d), f: o ? aFicha(o) : { uid: u, alias: '', nombre: 'Cuenta eliminada' }, motivo: String(campo(d, 'motivo') || '') }; })), descarta = id => escribe(borra('denuncias/' + id));
export const vetados = async () => (await docs('vetados?pageSize=50')).map(o => ({ uid: idDe(o), alias: String(campo(o, 'alias') || '') })), perdona = uid => escribe(borra('vetados/' + uid));
export async function veta(f) { const l = await docs(`fotos/${f.uid}/dias?pageSize=30`); await escribe(pon('vetados/' + f.uid, { alias: f.alias, ts: ts() }), borra('usuarios/' + f.uid), ...(f.alias ? [borra('alias/' + f.alias)] : []), borra('publico/' + f.uid), ...l.map(o => borra(`fotos/${f.uid}/dias/${idDe(o)}`))); await borraSocial(f.uid); }

// ---------- Seguir, publicar y comentar (Social.kt) ----------
/** La hora al revés en el id: lo más nuevo sale primero sin crear índices. */
export const idNota = (ms, uid) => String(9999999999999 - ms).padStart(13, '0') + '_' + uid;
const filtro = f => ({ compositeFilter: { op: 'AND', filters: f.map(([k, op, x]) => ({ fieldFilter: { field: { fieldPath: k }, op, value: v(x) } })) } });
const consulta = async (col, limit, tras, ...f) => (await llama(BASE + ':runQuery', { structuredQuery: { from: [{ collectionId: col }], limit, where: filtro(f), orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], ...(tras && { startAt: { before: false, values: [{ referenceValue: `${NOMBRE}/${col}/${tras}` }] } }) } }, await llave())).filter(o => o.document).map(o => o.document);
const cuantos = async (k, uid) => +(await llama(BASE + ':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'sigue' }], where: filtro([[k, 'EQUAL', uid]]) }, aggregations: [{ alias: 'n', count: {} }] } }, await llave()))[0].result.aggregateFields.n.integerValue;
export const cuentas = async uid => Promise.all([cuantos('a', uid), cuantos('de', uid)]);
export const seguir = (uid, si) => escribe(si ? pon(`sigue/${mem.uid}_${uid}`, { de: mem.uid, a: uid, ts: ts() }) : borra(`sigue/${mem.uid}_${uid}`)), quitaSeguidor = uid => escribe(borra(`sigue/${uid}_${mem.uid}`));
export const gente = async (uid, seg, tras, n = 50) => (await consulta('sigue', n, tras && (seg ? `${tras}_${uid}` : `${uid}_${tras}`), [seg ? 'a' : 'de', 'EQUAL', uid])).map(o => ({ uid: campo(o, seg ? 'de' : 'a'), ts: +campo(o, 'ts') || 0 }));
export const bloqueados = async () => (await docs(`usuarios/${mem.uid}/bloqueados?pageSize=100`)).map(idDe), bloquea = uid => escribe(pon(`usuarios/${mem.uid}/bloqueados/${uid}`, { ts: ts() }), borra(`sigue/${mem.uid}_${uid}`), borra(`sigue/${uid}_${mem.uid}`));
export const desbloquea = uid => escribe(borra(`usuarios/${mem.uid}/bloqueados/${uid}`));
export const denuncia = (uid, motivo) => escribe(pon(`denuncias/${mem.uid}_${uid}`, { de: mem.uid, a: uid, motivo: motivo.slice(0, 300), ts: ts() }));
const lista = (o, k) => (o.fields?.[k]?.arrayValue?.values || []).map(x => x.stringValue);
const aNota = o => { const i = campo(o, 'img') || '', x = String(campo(o, 'extra') || '').split('|'); return { id: idDe(o), de: campo(o, 'de'), texto: String(campo(o, 'texto') || '').slice(0, 1000), img: /^[A-Za-z0-9+/=]+$/.test(i) ? 'data:image/jpeg;base64,' + i : '', extra: x.length === 3 ? x.map(y => y.slice(0, 90)) : null, fon: Math.max(0, Math.min(20, +campo(o, 'fondo') || 0)), plan: Math.max(0, Math.min(3, +campo(o, 'plan') || 0)), gusta: lista(o, 'gusta'), dice: Math.max(0, +campo(o, 'dice') || 0), ts: +campo(o, 'ts') || 0 }; };
/** «sigo», «todos» o «u:uid». Una consulta admite 30 personas. */
export async function notas(k, tras, sigo) {
    const A = ['publica', 'EQUAL', true], u = k.slice(2); if (k === 'todos') return (await consulta('notas', 20, tras, A)).map(aNota); if (k !== 'sigo') return (await consulta('notas', 20, tras, ...(u === mem.uid ? [] : [A]), ['de', 'EQUAL', u])).map(aNota);
    const q = [...new Set([...sigo, mem.uid])].filter(Boolean), g = []; while (q.length) g.push(q.splice(0, 30)); return (await Promise.all(g.map(x => consulta('notas', 20, tras, A, ['de', 'IN', x])))).flat().map(aNota).sort((a, b) => a.id < b.id ? -1 : 1).slice(0, 20);
}
export const publicar = n => { const t = ts(); return escribe(pon('notas/' + idNota(t, mem.uid), { de: mem.uid, texto: n.texto, img: n.img || '', extra: n.extra || '', fondo: n.img ? 0 : n.fon || 0, plan: n.plan || 0, gusta: [], dice: 0, ult: '', publica: true, ts: t }, true)); };
export const gustar = (id, si) => escribe({ transform: { document: `${NOMBRE}/notas/${id}`, fieldTransforms: [{ fieldPath: 'gusta', [si ? 'appendMissingElements' : 'removeAllFromArray']: { values: [v(mem.uid)] } }] }, currentDocument: { exists: true } });
const cuenta = (nota, c, d) => ({ ...pon('notas/' + nota, { ult: c }), updateMask: { fieldPaths: ['ult'] }, updateTransforms: [{ fieldPath: 'dice', increment: v(d) }], currentDocument: { exists: true } });
export const comentarios = async n => (await consulta('comentarios', 100, '', ['nota', 'EQUAL', n.id], ['publica', 'EQUAL', true])).map(o => ({ id: idDe(o), de: campo(o, 'de'), texto: String(campo(o, 'texto') || '').slice(0, 300), ts: +campo(o, 'ts') || 0 }));
export async function comentar(n, texto) { const t = ts(), id = idNota(t, mem.uid); await escribe(pon('comentarios/' + id, { nota: n.id, a: n.de, de: mem.uid, texto, publica: true, ts: t }, true), cuenta(n.id, id, 1)); return { id, de: mem.uid, texto, ts: t }; }
export const descomentar = (n, id) => escribe(borra('comentarios/' + id), cuenta(n.id, id, -1));
const tira = async l => { for (let i = 0; i < l.length; i += 300) await escribe(...l.slice(i, i + 300).map(borra)); };
export async function borraNota(n) { const c = n.de === mem.uid ? await consulta('comentarios', 300, '', ['nota', 'EQUAL', n.id], ['a', 'EQUAL', mem.uid]) : []; await tira([...c.map(o => 'comentarios/' + idDe(o)), 'notas/' + n.id]); }
/** Todo lo que una cuenta dejó en la parte social. */
export async function borraSocial(u) { for (const [c, k] of [['comentarios', 'de'], ['comentarios', 'a'], ['notas', 'de'], ['sigue', 'de'], ['sigue', 'a']]) for (let l; ;) { l = await consulta(c, 300, '', [k, 'EQUAL', u]); await tira(l.map(o => c + '/' + idDe(o))); if (l.length < 300) break; } }
/** Al cerrar el perfil se esconde lo publicado; al abrirlo, vuelve. */
export async function abreSocial(si) { for (const [c, k] of [['notas', 'de'], ['comentarios', 'a']]) for (let l, tras = ''; ;) { l = await consulta(c, 300, tras, [k, 'EQUAL', mem.uid]); if (l.length) await escribe(...l.map(o => ({ ...pon(c + '/' + idDe(o), { publica: si }), updateMask: { fieldPaths: ['publica'] } }))); if (l.length < 300) break; tras = idDe(l.at(-1)); } }

// ---------- Grupos ----------
/* Cada quien tiene doce lugares, «uid_0» a «uid_11»; el plan dice cuántos usa. Se entra con un código de doce letras. */
export const esMio = g => !!mem.uid && g.startsWith(mem.uid + '_');
export const codigoGrupo = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[b % 31]).join('');
const socio = (g, codigo, nombre) => pon(`grupos/${g}/miembros/${mem.uid}`, { codigo, nombre: (nombre || mem.alias).slice(0, 24), alias: mem.alias, ts: ts() }), CAMPOS = ['nombre', 'texto', 'foto', 'color', 'parte', 'abierto', 'codigo'];
const soloG = o => Object.fromEntries(CAMPOS.map(k => [k, o[k]]));
/** Usa el primer lugar libre entre los que da el plan. Null: ya están todos ocupados, y devuelve cuáles en [ocupados]. */
export async function creaGrupo(o, lugares, nombre, ocupados) {
    for (let n = 0; n < lugares; n++) { const g = `${mem.uid}_${n}`, codigo = codigoGrupo(); if (await lee('grupos/' + g)) { ocupados.push(g); continue; }
        await escribe(pon('grupos/' + g, { ...soloG({ ...o, codigo }), ts: ts() }, true), pon('codigos/' + codigo, { g }, true), socio(g, codigo, nombre)); return g; }
    return null;
}
export const guardaGrupo = (g, o) => escribe(pon('grupos/' + g, { ...soloG(o), ts: ts() }));
/** El código viejo deja de servir: quien salió no vuelve a entrar con él. */
export async function cambiaCodigo(g, o) { const codigo = codigoGrupo(); await escribe(pon('grupos/' + g, { ...soloG({ ...o, codigo }), ts: ts() }), pon('codigos/' + codigo, { g }, true), borra('codigos/' + o.codigo)); return codigo; }
export async function entraGrupo(codigo, nombre) { const g = campo(await lee('codigos/' + codigo), 'g'); if (!g) return null; await escribe(socio(g, codigo, nombre)); return g; }
const fotoB = x => /^[A-Za-z0-9+/=]+$/.test(x || '') ? x : '', letras = (x, n) => String(x || '').slice(0, n);
/** La portada del grupo: una sola lectura. */
export async function grupo(g) {
    const o = await lee('grupos/' + g); return o && { id: g, nombre: letras(campo(o, 'nombre'), 40), texto: letras(campo(o, 'texto'), 300), foto: fotoB(campo(o, 'foto')), color: /^[0-9A-Fa-f]{6}$/.test(campo(o, 'color')) ? campo(o, 'color') : '1ED760', parte: campo(o, 'parte') === 'gym' ? 'gym' : 'musica', abierto: !!campo(o, 'abierto'), codigo: letras(campo(o, 'codigo'), 12) };
}
/** Solo lo agregado después de [desde]: con miles de personas mirando, volver a bajar todo agotaría el servidor. */
export const cosasG = async (g, desde) => (await llama(`${BASE}/grupos/${g}:runQuery`, { structuredQuery: { from: [{ collectionId: 'cosas' }], where: { fieldFilter: { field: { fieldPath: 'ts' }, op: 'GREATER_THAN', value: v(desde) } }, orderBy: [{ field: { fieldPath: 'ts' }, direction: 'DESCENDING' }], limit: 40 } }, await llave())).filter(x => x.document)
    .map(({ document: x }) => ({ id: idDe(x), de: letras(campo(x, 'de'), 128), nombre: letras(campo(x, 'nombre'), 60), tipo: campo(x, 'tipo'), datos: lee1(campo(x, 'datos'), null), ts: +campo(x, 'ts') || 0 })).filter(x => x.datos);
export const genteG = async g => (await docs(`grupos/${g}/miembros?pageSize=100`)).map(x => ({ uid: idDe(x), nombre: letras(campo(x, 'nombre'), 24), alias: letras(campo(x, 'alias'), 20), ts: +campo(x, 'ts') || 0 })).sort((a, b) => esAdmin(g, b.uid) - esAdmin(g, a.uid) || a.ts - b.ts);
export const esAdmin = (g, uid) => g.replace(/_\d+$/, '') === uid;
export const ponCosa = (g, id, tipo, nombre, datos) => escribe(pon(`grupos/${g}/cosas/${mem.uid}_${id}`.slice(0, 1400), { de: mem.uid, nombre: nombre.slice(0, 60) || 'Lista', tipo, datos: JSON.stringify(datos), ts: ts() }));
export const quitaCosa = (g, id) => escribe(borra(`grupos/${g}/cosas/${id}`));
export const saca = (g, uid) => escribe(borra(`grupos/${g}/miembros/${uid}`));
/** Lo de adentro se borra antes que el grupo: el lugar se vuelve a usar y no debe heredar a nadie. */
export async function borraGrupo(g) { const o = await lee('grupos/' + g); for (const k of ['cosas', 'miembros']) for (let l; (l = await docs(`grupos/${g}/${k}?pageSize=300&mask.fieldPaths=ts`)).length;) await escribe(...l.map(x => borra(`grupos/${g}/${k}/${idDe(x)}`))); await escribe(borra('grupos/' + g), ...(campo(o, 'codigo') ? [borra('codigos/' + campo(o, 'codigo'))] : [])); }
