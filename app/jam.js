// Jams compatibles con la app: mismo código, mismo cifrado y mismos mensajes. ntfy.sh solo ve texto cifrado.
// ntfy.sh no acepta envíos desde páginas web: los hace el programa de PC (pc/Mendofy.cs). En la web a secas no hay jams.
const LETRAS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', FORMA = /MF-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}/, S0 = 'https://ntfy.sh/', T = new TextEncoder();
export const nuevoCodigo = () => { const l = []; while (l.length < 12) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 248) l.push(LETRAS[x % 31]); } return 'MF-' + [0, 4, 8].map(i => l.slice(i, i + 4).join('')).join('-'); };
export const limpiar = t => FORMA.exec(t.toUpperCase())?.[0] || null;
const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', T.encode(s)));
export const canal = async c => 'mendofy-' + [...await sha('canal|' + c)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
const clave = async (c, uso) => crypto.subtle.importKey('raw', await sha('clave|' + c), 'AES-GCM', false, [uso]);
const pasa = async (b, x) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(x)).arrayBuffer());
export async function cifrar(c, t) { const iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await clave(c, 'encrypt'), await pasa(T.encode(t), new CompressionStream('gzip')))); let s = ''; for (const b of [...iv, ...x]) s += String.fromCharCode(b); return btoa(s); }
export async function descifrar(c, m) { try { const b = Uint8Array.from(atob(m.trim()), x => x.charCodeAt(0)); return new TextDecoder().decode(await pasa(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await clave(c, 'decrypt'), b.slice(12)), new DecompressionStream('gzip'))); } catch { return null; } }

/** [R] reproductor, [yo] {id, nombre}, [avisa] texto, [pinta] al cambiar algo. */
export function crearJam({ R, yo, avisa, pinta, recordar }) {
    let es = null, cod = '', dueno = false, ref = null, rev = 0, espera = null, aplicando = 0, desfase = 0, reloj = 0, orden = Promise.resolve(), ids = '', junta = 0, salto = 0, antes = null;
    const J = { codigo: '', gente: {}, chat: [], conectado: false, desvio: 0 };
    const ahora = () => Date.now() + desfase, debe = r => r.suena ? r.pos + ahora() - r.hora : r.pos;
    // Hora común: la cabecera no llega por CORS, así que se usa un servicio de hora; si falla vale la del equipo.
    const ponHora = async () => { try { const a = Date.now(), r = await (await fetch('https://cloudflare.com/cdn-cgi/trace')).text(), b = Date.now(), ts = +/ts=([\d.]+)/.exec(r)[1] * 1000; if (b - a < 1500) desfase = Math.round(ts - (a + b) / 2); } catch { } };
    const base = k => ({ k, de: yo().id, nombre: yo().nombre || 'Alguien' });
    const manda = m => { const c = cod; if (!c) return; orden = orden.then(async () => { const t = await cifrar(c, JSON.stringify(m)), r = await fetch('api/ntfy?c=' + await canal(c), { method: 'POST', body: t }); if (r.status === 429) avisa('Se llegó al límite de mensajes de hoy. La jam puede fallar hasta mañana.'); }).catch(() => { }); };
    function publica(siempre) {
        const l = R.cola.filter(p => p.fuente !== 'local'); if (l.length !== R.cola.length) avisa('Las canciones importadas del celular no se pueden compartir en la jam');
        if (R.p?.fuente === 'local') return; const i = Math.max(0, l.indexOf(R.p)), k = l.map(p => p.id).join();
        const otra = k !== ids; if (otra) { ids = k; rev = Math.max(rev + 1, ahora()); } if (otra || siempre) manda({ ...base('cola'), pistas: l.map(({ dia, notas, archivo, ...p }) => p), rev });
        const m = { ...base('estado'), rev, idx: i, pos: Math.round(R.pos() * 1000), suena: R.suena, hora: Math.round(ahora()), video: false };
        if (!siempre && ref && ref.rev === m.rev && ref.idx === m.idx && ref.suena === m.suena && Math.abs(debe(ref) - m.pos) < 1500) return; ref = m; manda(m);
    }
    async function aplica(m) { aplicando = Date.now() + 1500; const p = R.cola[m.idx]; if (!p) return; const d = debe(m) / 1000; if (R.i !== m.idx || R.cargada !== p.id) { R.i = m.idx; await R.carga(Math.max(.01, d), m.suena); aplicando = Date.now() + 1500; return; } if (Math.abs(R.pos() - d) > .5) R.ir(d); if (R.suena !== m.suena) m.suena ? R.sigue() : R.pausa(); }
    // Escribir se avisa una vez cada 8 s como mucho: cada aviso gasta un mensaje del día.
    const caduca = {}; let escribi = 0; const noEscribe = id => { clearTimeout(caduca[id]); const h = id in (J.escribe || {}); if (h) { const { [id]: _, ...x } = J.escribe; J.escribe = x; } return h; };
    J.teclea = () => { const a = Date.now(); if (!cod || a - escribi < 8000 || Object.keys(J.gente).length < 2) return; escribi = a; manda(base('escribe')); };
    function atiende(m) {
        if (m.de === yo().id) return; const n = m.nombre || 'Alguien';
        if (m.k === 'chao') { noEscribe(m.de); delete J.gente[m.de]; avisa(`${n} salió de la jam`); return pinta(); } if (m.k === 'fin') { avisa(`${n} terminó la jam`); return cierra(); }
        if (!J.gente[m.de]) { J.gente[m.de] = n; avisa(`${n} está en la jam`); pinta(); }
        if (m.k === 'hola') dueno ? publica(true) : manda(base('estoy'));
        else if (m.k === 'escribe') { J.escribe = { ...J.escribe, [m.de]: n }; clearTimeout(caduca[m.de]); caduca[m.de] = setTimeout(() => noEscribe(m.de) && pinta(), 10000); pinta(); }
        else if (m.k === 'chat') { noEscribe(m.de); J.chat = [...J.chat, { n, t: String(m.texto || '').slice(0, 300) }].slice(-100); pinta(); }
        else if (m.k === 'cola' && m.rev > rev) { rev = m.rev; aplicando = Date.now() + 1500; const act = R.p?.id; recordar(m.pistas || []); R.cola = [...(m.pistas || [])]; ids = R.cola.map(p => p.id).join(); const i = R.cola.findIndex(p => p.id === act); R.i = i; if (i < 0) R.cargada = null; R.di('cola'); if (espera && espera.rev <= rev) { const e = espera; espera = null; atiende(e); } }
        else if (m.k === 'estado') { m = { idx: 0, pos: 0, suena: false, rev: 0, ...m }; if (m.hora <= (ref?.hora || 0)) return; if (m.rev > rev) { espera = m; setTimeout(() => { if (espera?.rev > rev) manda(base('hola')); }, 6000); return; } ref = m; aplica(m); }
    }
    function corrige() {
        if (!cod || !ref || junta || Date.now() < aplicando || R.i !== ref.idx || !R.p) return; const d = R.pos() * 1000 - debe(ref); J.desvio = Math.round(d); if (R.suena !== ref.suena || !ref.suena) return;
        if (Math.abs(d) > 600 && Date.now() - salto > 6000) { salto = Date.now(); aplicando = salto + 1000; R.ir((debe(ref) + 200) / 1000); }
    }
    R.oye.add(q => { if (!cod || q === 'tiempo' || q === 'error' || Date.now() < aplicando) return; if (q === 'tema' && ref && !dueno && R.i === ref.idx + 1 && R.suena) { ref = { ...ref, idx: R.i, pos: 0, hora: ahora() }; return; } clearTimeout(junta); junta = setTimeout(() => { junta = 0; publica(false); }, q === 'estado' ? 0 : 400); });
    R.enJam = () => !!cod;
    async function entra(c, d = false) {
        sal(); antes = R.p ? { cola: [...R.cola], i: R.i, pos: R.pos() } : null; cod = J.codigo = c; R.marcha(); dueno = d; ref = espera = null; rev = 0; ids = ''; J.gente = { [yo().id]: yo().nombre || 'Alguien' }; J.chat = []; J.escribe = {}; pinta(); await ponHora(); const k = await canal(c); if (cod !== c) return;
        const abre = desde => { es = new EventSource(`${S0}${k}/sse?since=${desde}`); es.onopen = () => { J.conectado = true; manda(base('hola')); if (dueno && !ref && R.p) publica(true); pinta(); }; es.onerror = () => { J.conectado = false; pinta(); if (es.readyState === 2 && cod === c) setTimeout(() => cod === c && abre(Math.floor(Date.now() / 1000) - 20), 4000); };
            es.onmessage = async e => { try { const o = JSON.parse(e.data); if (o.event !== 'message') return; const t = o.attachment?.url ? await (await fetch(o.attachment.url)).text() : o.message, x = await descifrar(c, t); if (x && cod === c) atiende(JSON.parse(x)); } catch { } }; };
        abre(Math.floor(Date.now() / 1000)); reloj = setInterval(corrige, 1000);
    }
    function cierra() { es?.close(); es = null; clearInterval(reloj); cod = J.codigo = ''; R.marcha(); J.conectado = false; pinta(); /* vuelve, en pausa, lo que sonaba antes de entrar */ if (antes) { const a = antes; antes = null; R.toca(a.cola, a.i, a.pos, false); } }
    function sal() { if (!cod) return; manda(base(dueno ? 'fin' : 'chao')); avisa(dueno ? 'Terminaste la jam' : 'Saliste de la jam'); cierra(); }
    return Object.assign(J, { entra, sal, crea: () => { const c = nuevoCodigo(); entra(c, true); return c; }, di: t => { t = t.trim().slice(0, 300); if (!t) return; escribi = 0; manda({ ...base('chat'), texto: t }); J.chat = [...J.chat, { n: yo().nombre || 'Tú', t, yo: true }].slice(-100); pinta(); } });
}
