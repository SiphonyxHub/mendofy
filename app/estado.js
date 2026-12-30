// Guarda todo en el navegador (IndexedDB): datos y audios importados.
import { VACIO, completa } from './nucleo.js';
let bd; const abre = () => bd ||= new Promise((ok, mal) => { const r = indexedDB.open('mendofy', 1); r.onupgradeneeded = () => { r.result.createObjectStore('datos'); r.result.createObjectStore('audios'); }; r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const op = async (caja, modo, f) => { const t = (await abre()).transaction(caja, modo), r = f(t.objectStore(caja)); return new Promise((ok, mal) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => mal(t.error); }); };
export const audio = { pon: (id, b) => op('audios', 'readwrite', s => s.put(b, id)), dame: id => op('audios', 'readonly', s => s.get(id)), quita: id => op('audios', 'readwrite', s => s.delete(id)), todos: () => op('audios', 'readonly', s => s.getAllKeys()) };
export const S = {}; const oyen = new Set(), sucias = new Set(); let reloj;
/** El apodo que le puse a esa persona, o su nombre. Se guarda en mi cuenta y nunca se le envía a nadie. */
export const claveA = a => a.uid || a.alias || ''; export const apodo = a => claveA(a) && S.ajustes.apodos?.[claveA(a)] || a.nombre;
export const alCambiar = f => oyen.add(f);
export async function cargar() { for (const k of Object.keys(VACIO)) S[k] = completa(k, await op('datos', 'readonly', s => s.get(k))); }
/** Cambia una caja y la guarda sola. [callado]: sin volver a pintar. */
export function cambia(k, f, callado) { f(S[k]); sucias.add(k); clearTimeout(reloj); reloj = setTimeout(guardar, 300); if (!callado) oyen.forEach(x => x(k)); }
export async function guardar() { clearTimeout(reloj); const l = [...sucias]; sucias.clear(); try { for (const k of l) await op('datos', 'readwrite', s => s.put(S[k], k)); } catch (e) { l.forEach(k => sucias.add(k)); dispatchEvent(new CustomEvent('aviso', { detail: 'No se pudo guardar. Revisa el espacio libre.' })); } }
export async function poner(todo) { for (const k in todo) { S[k] = todo[k]; sucias.add(k); } await guardar(); oyen.forEach(x => x('todo')); }
addEventListener('visibilitychange', () => { if (document.hidden) guardar(); }); addEventListener('pagehide', guardar);
// Otra pestaña abierta escribiría encima: solo manda la última que se abrió.
if (typeof BroadcastChannel !== 'undefined') { const c = new BroadcastChannel('mendofy'); c.postMessage('abro'); c.onmessage = () => { guardar().then(() => { document.body.innerHTML = '<p class="aparte">Mendofy se abrió en otra pestaña.</p>'; }); }; }
