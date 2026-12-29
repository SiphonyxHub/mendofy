// La red de los @: el mismo Firebase que usa la app de Android (Red.kt). Aquí se busca gente, se ve su perfil y se piden amistades; las reglas del servidor deciden qué se puede leer.
import { plano } from './nucleo.js';
const CLAVE = 'AIzaSyD-nzmIno2fLWc3Y3AUiMqLToS3I3uKKd4', NOMBRE = 'projects/mendofy/databases/(default)/documents', BASE = 'https://firestore.googleapis.com/v1/' + NOMBRE, CAJA = 'mendofy-red';
let mem = {}; try { mem = JSON.parse(localStorage[CAJA] || '{}'); } catch { } let pase = '', vence = 0; // mem: {refresco, uid, alias}
const anota = x => { Object.assign(mem, x); localStorage[CAJA] = JSON.stringify(mem); };
export const R = { get dentro() { return !!mem.refresco; }, get uid() { return mem.uid || ''; }, get alias() { return mem.alias || ''; } };
export const cierra = () => { mem = {}; pase = ''; localStorage.removeItem(CAJA); };
class Falla extends Error { constructor(c) { super('Red ' + c); this.c = c; } }
async function llama(u, cuerpo, llave) { const r = await fetch(u, { method: cuerpo ? 'POST' : 'GET', ...(cuerpo && { body: JSON.stringify(cuerpo) }), headers: { ...(cuerpo && { 'Content-Type': 'application/json' }), ...(llave && { Authorization: 'Bearer ' + llave }) } }); if (!r.ok) throw new Falla(r.status); return r.json(); }
/** Con el permiso que acaba de dar Google. */
export async function entra(acceso) { const j = await llama('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=' + CLAVE, { postBody: new URLSearchParams({ access_token: acceso, providerId: 'google.com' }).toString(), requestUri: 'https://mendofy.firebaseapp.com', returnSecureToken: true }); await abre(j); }
export async function abre(j) { pase = j.idToken; vence = Date.now() + 3300000; anota({ refresco: j.refreshToken, uid: j.localId }); await miAlias(); }
async function llave() {
    if (pase && Date.now() < vence) return pase; if (!mem.refresco) throw new Falla('SIN_SESION');
    try { const j = await llama('https://securetoken.googleapis.com/v1/token?key=' + CLAVE, { grant_type: 'refresh_token', refresh_token: mem.refresco }); pase = j.id_token; vence = Date.now() + 3300000; anota({ refresco: j.refresh_token }); return pase; } catch (e) { if (e.c === 400) cierra(); throw e; }
}
const v = x => typeof x === 'string' ? { stringValue: x } : typeof x === 'number' ? Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x } : { arrayValue: { values: x.map(v) } };
const campo = (o, k) => Object.values(o?.fields?.[k] || {})[0], idDe = o => o.name.split('/').pop();
const pon = (r, c, nuevo) => ({ update: { name: `${NOMBRE}/${r}`, fields: Object.fromEntries(Object.entries(c).map(([k, x]) => [k, v(x)])) }, ...(nuevo && { currentDocument: { exists: false } }) }), borra = r => ({ delete: `${NOMBRE}/${r}` });
const escribe = async (...w) => llama(BASE + ':commit', { writes: w }, await llave()), lee = async r => { try { return await llama(`${BASE}/${r}`, null, await llave()); } catch (e) { if (e.c === 404) return null; throw e; } };
const aFicha = o => ({ uid: idDe(o), alias: String(campo(o, 'alias') || '').slice(0, 20), nombre: String(campo(o, 'nombre') || '').slice(0, 24), rango: Math.min(3, Math.max(0, +campo(o, 'rango') || 0)) });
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
    if (d) try { f.perfil = JSON.parse(campo(d, 'perfil')); const x = campo(d, 'foto') || ''; if (/^[A-Za-z0-9+/=]+$/.test(x)) f.foto = 'data:image/jpeg;base64,' + x; f.vivo = Date.now() - (+campo(d, 'visto') || 0) < 360000; } catch { }
    return f;
}
/** Canal donde su celular escucha «revisa tu buzón». */
export async function timbre(uid) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('timbre|' + uid))), l = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; return 'MF-' + [0, 4, 8].map(g => [0, 1, 2, 3].map(i => l[h[g + i] % l.length]).join('')).join('-'); }
export const pide = (uid, sobre) => escribe(pon(`usuarios/${uid}/solicitudes/${mem.uid}`, { a: JSON.stringify(sobre), ts: Date.now() }));
/** Las que me dejaron. No se borran al leerlas: el celular también tiene que avisar. */
export async function solicitudes() { const l = (await lee(`usuarios/${mem.uid}/solicitudes?pageSize=30`))?.documents || []; return (await Promise.all(l.map(async o => { try { const u = await lee('usuarios/' + idDe(o)), s = JSON.parse(campo(o, 'a')); return u && { f: aFicha(u), de: String(s.de || '').slice(0, 40), a: s.a }; } catch { return null; } }))).filter(Boolean); }
export const atendida = uid => escribe(borra(`usuarios/${mem.uid}/solicitudes/${uid}`));
/** El servidor solo deja ver mi perfil a quien está en esta lista. */
export const misAmigos = l => escribe({ ...pon('detalle/' + mem.uid, { amigos: [...new Set(l)].slice(0, 60) }), updateMask: { fieldPaths: ['amigos'] }, currentDocument: { exists: true } });
/** Las fotos de sus entrenos: todas si es mi amigo, solo las públicas si no. */
export async function fotos(uid, amigo) {
    const q = { from: [{ collectionId: 'dias' }], limit: 12, ...(!amigo && { where: { fieldFilter: { field: { fieldPath: 'publica' }, op: 'EQUAL', value: { booleanValue: true } } } }) };
    try { return (await llama(`${BASE}/fotos/${uid}:runQuery`, { structuredQuery: q }, await llave())).filter(o => o.document).map(o => o.document).map(o => ({ img: campo(o, 'img') || '', texto: String(campo(o, 'texto') || ''), dia: String(campo(o, 'dia') || ''), ts: +campo(o, 'ts') || 0 })).filter(f => /^[A-Za-z0-9+/=]+$/.test(f.img)).sort((a, b) => b.ts - a.ts); } catch (e) { if (e.c === 403) return []; throw e; }
}
