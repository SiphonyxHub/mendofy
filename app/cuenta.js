// Cuenta de Google: los mismos datos en el celular, la PC y la web. Viven en la carpeta oculta que Drive le da a Mendofy.
import * as Red from './red.js'; import { S, poner } from './estado.js'; import { leerCopia, une, iguales, nuevoId } from './nucleo.js';
/** Identificador público del cliente web en Google Cloud. Vacío = el ingreso no se muestra. */
export const CLIENTE = '432251562666-qb66a9eq2t81si3bgqhjcu948ucvdll3.apps.googleusercontent.com';
const ARCHIVO = 'mendofy.json', PERMISO = 'https://www.googleapis.com/auth/drive.appdata', CAJA = 'mendofy-cuenta';
const lee = () => { try { return JSON.parse(localStorage[CAJA] || '{}'); } catch { return {}; } }, mem = lee(); // {correo, llave, vence, md5, texto, vez, yo}
const anota = x => { Object.assign(mem, x); try { localStorage[CAJA] = JSON.stringify(mem); } catch { delete mem.texto; delete mem.md5; try { localStorage[CAJA] = JSON.stringify(mem); } catch { } } };
export const C = { lista: !!CLIENTE, get dentro() { return !!mem.correo; }, get vez() { return mem.vez; }, mal: '', trabajando: false }; let avisa = () => { };
/** El número con el que la cuenta te conoce (el del celular); vacío si no hay cuenta. */
export const yoNube = () => mem.correo ? mem.yo : '';
const vale = () => mem.llave && mem.vence > Date.now() + 60000;

/** Va a Google y vuelve a esta misma página con el permiso. [callado]: sin preguntar nada, si ya se había entrado. */
export function entrar(callado, red) { // red: además del guardado, el correo para tener @

    const estado = nuevoId() + nuevoId(); sessionStorage.estado = estado; sessionStorage.volver = location.hash;
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: CLIENTE, redirect_uri: location.origin + location.pathname, response_type: 'token', scope: PERMISO + (red ? ' openid email profile' : ''), state: estado, include_granted_scopes: 'false', ...(callado ? { prompt: 'none', login_hint: mem.correo } : { prompt: 'select_account', ...(mem.correo && { login_hint: mem.correo }) }) });
}
/** Al abrir: recoge la respuesta de Google si la hay. Se llama antes de leer la ruta. */
export function vuelta() {
    const p = new URLSearchParams(location.hash.slice(1)); if (!p.has('state') || !p.has('access_token') && !p.has('error')) return false;
    const bien = p.get('state') === sessionStorage.estado, antes = sessionStorage.volver || ''; delete sessionStorage.estado; history.replaceState(null, '', location.pathname + antes);
    if (!bien) C.mal = 'No se completó el ingreso.'; else if (p.has('error')) C.mal = mem.correo ? 'Vuelve a entrar con Google para seguir guardando.' : 'No se completó el ingreso.';
    else if (!(p.get('scope') || '').includes('drive.appdata')) C.mal = 'Falta el permiso para guardar tus datos. Entra otra vez y márcalo.';
    else { anota({ llave: p.get('access_token'), vence: Date.now() + (+p.get('expires_in') || 3600) * 1000 }); return (p.get('scope') || '').includes('email') ? p.get('access_token') : true; }
    return false;
}
class Falla extends Error { constructor(c) { super('Drive ' + c); this.c = c; } }
async function pide(u, o = {}) { const r = await fetch('https://www.googleapis.com/' + u, { ...o, headers: { Authorization: 'Bearer ' + mem.llave, ...(o.headers || {}) } }); if (!r.ok) throw new Falla(r.status); return r; }
const busca = async () => (await (await pide(`drive/v3/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${ARCHIVO}'`)}&orderBy=${encodeURIComponent('modifiedTime desc')}&fields=files(id,md5Checksum)`)).json()).files[0];
async function sube(id, t) {
    const q = 'fields=id,md5Checksum', J = 'application/json; charset=utf-8'; if (id) return (await pide(`upload/drive/v3/files/${id}?uploadType=media&${q}`, { method: 'PATCH', headers: { 'Content-Type': J }, body: t })).json();
    const l = 'mendofy' + nuevoId(); return (await pide(`upload/drive/v3/files?uploadType=multipart&${q}`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${l}` }, body: `--${l}\r\nContent-Type: ${J}\r\n\r\n${JSON.stringify({ name: ARCHIVO, parents: ['appDataFolder'] })}\r\n--${l}\r\nContent-Type: ${J}\r\n\r\n${t}\r\n--${l}--` })).json();
}
/** Lo que viaja: sin la foto de este equipo, y con el número de jam del celular (dos equipos con el mismo no se oirían). */
export const aNube = (s, yo) => { const { fotoWeb, bannerWeb, ...a } = s.ajustes; return { ajustes: { ...a, yo }, musica: s.musica, comida: s.comida, gym: s.gym, vida: s.vida }; };
/** Qué hacer con lo de aquí y lo de la cuenta. Devuelve {pon} si hay que cambiar este equipo y {sube} si hay que subir. */
export function decide(aqui, alla, base, listo) {
    if (!alla) return listo ? { sube: aqui } : {}; if (!listo) return { pon: alla };
    const r = base ? une(base, aqui, alla) : une(null, alla, aqui); // sin base es la primera vez aquí: mandan los datos de la cuenta y se suma lo de este equipo
    return { ...(!iguales(r, aqui) && { pon: r }), ...(!iguales(r, alla) && { sube: r }) };
}
let otra = false;
export async function sincroniza() {
    if (!C.lista || !mem.correo && !vale()) return false; if (C.trabajando) { otra = true; return false; }
    if (!vale()) { C.mal = 'Toca «Sincronizar» para seguir guardando.'; avisa(); return false; }
    C.trabajando = true; avisa();
    try {
        if (!mem.correo) { const u = (await (await pide('drive/v3/about?fields=user(displayName,emailAddress)')).json()).user; anota({ correo: u.emailAddress, md5: null, texto: null }); if (!S.ajustes.nombre) S.ajustes.nombre = (u.displayName || '').split(' ')[0].slice(0, 24); }
        const r = await busca(); if (!mem.yo) anota({ yo: nuevoId() });
        const T = () => aNube(S, mem.yo); let aqui = JSON.stringify(T());
        if (r && r.md5Checksum === mem.md5) { if (aqui !== mem.texto) await guarda(r, aqui); }
        else {
            const alla = r && leerCopia(await (await pide(`drive/v3/files/${r.id}?alt=media`)).text()); if (alla?.ajustes.yo) anota({ yo: alla.ajustes.yo });
            const d = decide(T(), alla, mem.texto ? JSON.parse(mem.texto) : null, S.ajustes.listo);
            if (d.pon) await poner({ ...d.pon, ajustes: { ...d.pon.ajustes, yo: S.ajustes.yo, listo: true, ...(S.ajustes.fotoWeb && { fotoWeb: S.ajustes.fotoWeb }), ...(S.ajustes.bannerWeb && { bannerWeb: S.ajustes.bannerWeb }) } });
            aqui = JSON.stringify(T()); if (d.sube) await guarda(r, aqui); else if (r) anota({ md5: r.md5Checksum, texto: aqui });
        }
        C.mal = ''; anota({ vez: Date.now() }); return true;
    } catch (x) {
        console.warn('cuenta', x); if (x.c === 401) anota({ llave: null });
        C.mal = x instanceof Falla ? x.c === 401 ? 'Toca «Sincronizar» para seguir guardando.' : x.c === 403 ? 'Google no aceptó los datos. Revisa si tu Drive tiene espacio.' : 'Google no respondió bien. Se intentará otra vez.' : x.message === 'copia' || x instanceof SyntaxError ? 'Los datos de tu cuenta no se pueden leer. No se cambió nada.' : 'Sin conexión con Google. Se intentará otra vez.'; return false;
    } finally { C.trabajando = false; avisa(); if (otra) { otra = false; setTimeout(sincroniza, 1500); } }
}
// shortcut: Drive no permite «guarda solo si nadie cambió»; se vuelve a mirar justo antes. Con un servidor propio se cerraría del todo.
async function guarda(r, t) { const x = await busca(); if (x?.md5Checksum !== r?.md5Checksum) { otra = true; return; } const n = await sube(r?.id, t); anota({ md5: n.md5Checksum, texto: t }); }
/** Sincroniza ya; si el permiso venció, lo renueva yendo a Google. */
export const ahora = () => vale() ? sincroniza() : (entrar(!!mem.correo), false);
/** Deja de sincronizar en este equipo. Los datos se quedan aquí y en la cuenta. */
export async function salir() { if (vale()) await sincroniza(); for (const k in mem) delete mem[k]; localStorage.removeItem(CAJA); Red.cierra(); C.mal = ''; avisa(); }
/** [f]: volver a pintar. Se sincroniza al abrir, al volver, tras cada cambio y cada tres minutos con la ventana a la vista. */
export function arranca(f) {
    avisa = f; if (!C.lista) return () => { }; let t; const luego = ms => { clearTimeout(t); t = setTimeout(() => (mem.correo || vale()) && sincroniza(), ms); };
    addEventListener('visibilitychange', () => luego(document.hidden ? 0 : 300)); addEventListener('online', () => luego(500)); setInterval(() => !document.hidden && vale() && mem.correo && sincroniza(), 180000);
    if (vale()) luego(0); else if (mem.correo && navigator.onLine && !sessionStorage.renovo && !C.mal) { sessionStorage.renovo = 1; entrar(true); }
    return () => mem.correo && vale() && luego(6000);
}
