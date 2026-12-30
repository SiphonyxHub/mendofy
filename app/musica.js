// Reproductor: audio propio (archivos, podcasts, Audius) y el reproductor oficial de YouTube, con la misma cola.
import { S, cambia, audio } from './estado.js'; import { hoy, nuevoId, plano, marchaDe } from './nucleo.js';
const AP = 'https://api.audius.co/v1', APP = 'app_name=Mendofy';
export const PC = location.hostname === 'localhost' && /^478\d\d$/.test(location.port); // la versión de PC trae el motor que busca, suena y descarga
export const seg = s => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const json = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status); return r.json(); };
export const aviso = t => dispatchEvent(new CustomEvent('aviso', { detail: t }));

// ---------- Fuentes ----------
const deAudius = t => ({ id: 'au:' + t.id, url: `${AP}/tracks/${t.id}/stream?${APP}`, titulo: t.title, artista: t.user?.name || '', duracion: Math.round(t.duration || 0), miniatura: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '', fuente: 'audius' });
export const audius = async q => ((await json(`${AP}/tracks/search?query=${encodeURIComponent(q)}&limit=30&${APP}`)).data || []).filter(t => t.is_streamable !== false && !t.is_stream_gated).map(deAudius);
export const tendencia = async g => ((await json(`${AP}/tracks/trending?time=week${g ? '&genre=' + encodeURIComponent(g) : ''}&limit=30&${APP}`)).data || []).filter(t => !t.is_stream_gated).map(deAudius);
export const deYT = (id, titulo = '', artista = '', duracion = 0) => ({ id: 'yt:' + id, url: 'https://www.youtube.com/watch?v=' + id, titulo: titulo || 'YouTube', artista: artista.replace(/ - Topic$/, ''), duracion, miniatura: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, fuente: 'youtube' });
export function leerYT(o) { const r = [], ve = x => { if (!x || typeof x !== 'object' || r.length >= 30) return; const v = x.videoRenderer; if (v?.videoId) { if (v.lengthText) r.push(deYT(v.videoId, v.title?.runs?.map(q => q.text).join(''), v.ownerText?.runs?.[0]?.text, (v.lengthText.simpleText || '').split(':').reduce((s, q) => s * 60 + (+q || 0), 0))); return; } Object.values(x).forEach(ve); }; ve(o); return r; }

// ---------- Motor de la PC: el mismo de la app de Android ----------
const mo = (r, o = {}) => json('api/motor/' + r + '?' + new URLSearchParams(o)), manda = async (r, o) => { const x = await fetch('api/motor/' + r, { method: 'POST', body: JSON.stringify(o) }); if (!x.ok) throw Error(x.status); };
const liviana = ({ id, url, titulo, artista, duracion, miniatura, fuente }) => ({ id, url, titulo, artista: artista || '', duracion: duracion || 0, miniatura: miniatura || '', fuente });
const params = p => ({ id: p.id, u: p.url || '', t: p.titulo, a: p.artista || '', d: p.duracion || 0, de: p.fuente }), cal = () => S.ajustes.calidad ?? 2;
export const buscarEn = async (q, f = 'canciones') => { try { return await mo('buscar', { q, f }); } catch (x) { if (f !== 'canciones' && f !== 'videos') throw x; return { pistas: leerYT(await json('api/buscar?q=' + encodeURIComponent(q))), listas: [] }; } };
export const youtube = async q => (await buscarEn(q)).pistas;
export const parecidas = p => mo('parecidas', params(p)), copias = p => mo('copias', params(p)), usarCopia = (id, por) => manda('usar', { id, por: liviana(por) }), abreEnlace = u => mo('enlace', { u });
/** Descargas de este equipo: [hay] id → bytes, [va] id → 0..1. */
export const DES = { hay: {}, va: {} }; let mira = 0;
export async function estado() {
    if (!PC) return; clearTimeout(mira); let antes = Object.keys(DES.hay).length + ',' + JSON.stringify(DES.va); try { const o = await mo('estado'); DES.hay = o.bajadas; DES.va = o.avance;
        for (const { tipo, p } of o.avisos) aviso(tipo === 'lista' ? `Descargada: ${p.titulo}` : tipo === 'bloqueada' ? `YouTube no deja descargar “${p.titulo}” ahora. Prueba otra versión.` : `No se pudo descargar “${p.titulo}”`); } catch { }
    if (antes !== Object.keys(DES.hay).length + ',' + JSON.stringify(DES.va)) dispatchEvent(new Event('descargas')); if (Object.keys(DES.va).length) mira = setTimeout(estado, 1000);
}
export async function bajar(l) { l = l.filter(p => p.fuente !== 'local' && !DES.hay[p.id] && !(p.id in DES.va)); if (!l.length) return 0; recordar(l); cambia('musica', m => { m.biblioteca.unshift(...l.filter(p => p.fuente !== 'podcast' && !m.biblioteca.includes(p.id)).map(p => p.id)); }); for (const p of l) await manda('bajar', { ...liviana(p), cal: cal(), mp3: S.ajustes.mp3 !== false }); estado(); return l.length; }
export const cancela = async id => { await mo('cancela', { id }); estado(); }, borraBajada = async id => { await mo('borra', { id }); await estado(); }, abreCarpeta = () => fetch('api/carpeta', { method: 'POST' });
async function nombra(id) { try { const o = await json('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)); return deYT(id, o.title, o.author_name); } catch { return deYT(id); } }
/** El programa de PC trae el video y aquí queda guardado como audio propio. shortcut: guarda el MP4 entero, extraer solo el sonido si llega a pesar. */
async function tiktok(u) { const r = await fetch('api/tiktok?u=' + encodeURIComponent(u)); if (!r.ok) throw Error('TikTok ' + r.status); const c = k => decodeURIComponent(r.headers.get(k) || ''), id = 'web:tt' + c('X-Id'); if (S.musica.pistas[id]) return S.musica.pistas[id];
    const f = new File([await r.blob()], 'tiktok.m4a', { type: 'audio/mp4' }), p = { id, url: '', titulo: c('X-Titulo') || 'Audio de ' + c('X-Autor'), artista: c('X-Autor'), duracion: await dura(f), miniatura: '', fuente: 'local' }; await audio.pon(id, f); navigator.storage?.persist?.(); recordar([p]); cambia('musica', m => { if (!m.biblioteca.includes(id)) m.biblioteca.unshift(id); }); aviso(`Guardado: ${p.titulo}`); return p; }
/** Un enlace de YouTube da un tema o una lista entera; null si no es un enlace. */
export async function enlaceYT(t) {
    if (PC) { if (!/^https?:\/\/\S+$/.test(t.trim())) return null; if (/^https:\/\/([\w-]+\.)*tiktok\.com\//.test(t.trim())) return [await tiktok(t.trim())]; const o = await abreEnlace(t.trim()); return o && Object.assign(o.pistas, { nombre: o.lista ? o.nombre : '' }); }
    let u; try { u = new URL(t.trim()); } catch { return null; } if (!/(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname)) return null;
    const lista = u.searchParams.get('list'), v = u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') || /\/(?:shorts|embed|live)\/([\w-]{11})/.exec(u.pathname)?.[1];
    if (lista && !lista.startsWith('RD')) { const ids = await YT.lista(lista); const r = []; for (let i = 0; i < ids.length; i += 8) r.push(...await Promise.all(ids.slice(i, i + 8).map(nombra))); return r; }
    return /^[\w-]{11}$/.test(v || '') ? [await nombra(v)] : [];
}
const deApple = x => ({ id: x.collectionId, titulo: x.collectionName, autor: x.artistName, imagen: x.artworkUrl600 || x.artworkUrl100, url: x.feedUrl || '', cuantos: x.trackCount });
export const podcasts = async q => (await json(`https://itunes.apple.com/search?media=podcast&country=PE&limit=24&term=${encodeURIComponent(q)}`)).results.filter(x => x.feedUrl).map(deApple);
export async function programa(id) {
    const r = (await json(`https://itunes.apple.com/lookup?id=${id}&country=PE&entity=podcastEpisode&limit=200`)).results, p = r.find(x => x.wrapperType !== 'podcastEpisode'); if (!p) throw Error('podcast');
    const o = deApple(p); return { ...o, eps: r.filter(x => x.wrapperType === 'podcastEpisode' && x.episodeUrl).map(x => ({ id: 'pod:' + x.trackId, url: x.episodeUrl, titulo: x.trackName, artista: o.titulo, duracion: Math.round((x.trackTimeMillis || 0) / 1000), miniatura: x.artworkUrl600 || o.imagen, fuente: 'podcast', programa: o.url, dia: (x.releaseDate || '').slice(0, 10), notas: (x.description || '').slice(0, 1500) })) };
}
export const letra = async p => { const r = await json(`https://lrclib.net/api/search?q=${encodeURIComponent(p.titulo.replace(/\(.*?\)|\[.*?\]/g, '') + ' ' + p.artista)}`); const x = r.find(y => y.syncedLyrics) || r[0]; if (!x) return null; return x.syncedLyrics ? x.syncedLyrics.split('\n').map(l => /^\[(\d+):([\d.]+)\]\s*(.*)/.exec(l)).filter(Boolean).map(m => [+m[1] * 60 + +m[2], m[3]]) : (x.plainLyrics || '').split('\n').map(l => [-1, l]); };
export async function importar(archivos) {
    const l = [...archivos].filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|opus|flac|wav)$/i.test(f.name)); const r = [];
    for (const f of l) { const id = 'web:' + nuevoId(), n = f.name.replace(/\.[^.]+$/, ''), k = n.split(' - '); await audio.pon(id, f); r.push({ id, url: '', titulo: k.length > 1 ? k.slice(1).join(' - ') : n, artista: k.length > 1 ? k[0] : '', duracion: await dura(f), miniatura: '', fuente: 'local' }); }
    navigator.storage?.persist?.(); recordar(r); cambia('musica', m => m.biblioteca.unshift(...r.map(p => p.id))); return [r.length, archivos.length - l.length];
}
const dura = f => new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(f), fin = x => { URL.revokeObjectURL(u); ok(x); }; a.preload = 'metadata'; a.onloadedmetadata = () => fin(Number.isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => fin(0); setTimeout(() => fin(0), 4000); a.src = u; });
export function recordar(l) { cambia('musica', m => { for (const p of l) { const { dia, notas, ...x } = p; m.pistas[p.id] = { ...m.pistas[p.id], ...x }; } }, true); }

// ---------- YouTube oficial ----------
export const YT = {
    j: null, listo: null,
    abre() { return this.listo ||= new Promise((ok, mal) => { window.onYouTubeIframeAPIReady = () => { this.j = new window.YT.Player('yt', { width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, controls: 1 }, events: { onReady: () => ok(this.j), onStateChange: e => R._yt(e.data), onError: e => R._mal('YouTube ' + e.data) } }); }; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { this.listo = null; mal(Error('YouTube')); }; document.head.append(s); }); },
    async lista(id) { const j = await this.abre(); R.pausa(); j.cuePlaylist({ list: id, listType: 'playlist' }); for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 250)); const l = j.getPlaylist?.(); if (l?.length) { R.cargada = null; return [...l]; } } throw Error('lista'); },
};

// ---------- Reproductor ----------
const nuevoA = () => { if (typeof Audio === 'undefined') return null; const x = new Audio(); x.preload = 'auto'; return x; }; let a = nuevoA(), b = nuevoA(); // dos, para cruzar el final de un tema con el inicio del otro
let url = '', pend = 0, marca = 0, cruza = 0;
export const BANDAS = [60, 230, 910, 3600, 14000]; let cx = null; const filtros = [];
/** Ecualizador, volumen parejo y mono. Solo en la PC: ahí todo el audio llega por el mismo programa y el navegador deja tocarlo. */
export function sonido() {
    const j = S.ajustes, eq = j.eq || [0, 0, 0, 0, 0]; if (!PC || !a || !cx && !eq.some(Boolean) && !j.nivelar && !j.mono) return;
    if (!cx) { cx = new AudioContext(); for (const x of [a, b]) { const c = [cx.createMediaElementSource(x), ...BANDAS.map((f, i) => new BiquadFilterNode(cx, { type: i ? i === 4 ? 'highshelf' : 'peaking' : 'lowshelf', frequency: f, Q: 1 })), new DynamicsCompressorNode(cx), new GainNode(cx)]; c.reduce((p, q) => p.connect(q)); c.at(-1).connect(cx.destination); filtros.push(c); } }
    cx.resume(); for (const c of filtros) { BANDAS.forEach((_, i) => { c[i + 1].gain.value = eq[i] || 0; }); const k = c[6], g = c[7]; k.threshold.value = j.nivelar ? -24 : 0; k.ratio.value = j.nivelar ? 4 : 1; k.knee.value = j.nivelar ? 30 : 0; g.gain.value = 10 ** (-Math.max(0, ...eq) / 40); g.channelCountMode = j.mono ? 'explicit' : 'max'; g.channelCount = j.mono ? 1 : 2; }
}
export const R = {
    cola: [], i: -1, suena: false, repite: 0, azar: false, cargada: null, hasta: 0, alFinal: false, oye: new Set(), get vel() { return this.enJam?.() ? 1 : marchaDe(S.ajustes, this.p?.id).vel; }, oficial: null, vol: +(typeof localStorage === 'undefined' ? 1 : localStorage.vol ?? 1),
    get p() { return this.cola[this.i] || null; }, get quiereMas() { return PC && S.ajustes.radio !== false && !this.repite && this.p && !['podcast', 'local'].includes(this.p.fuente) && !this.enJam?.(); }, get enYT() { return this.oficialDe(this.p); }, oficialDe(p) { return p?.fuente === 'youtube' && (!PC || this.oficial === p.id); }, // en la PC suena por el motor; el reproductor oficial queda para ver el video
    volumen(v) { this.vol = v; localStorage.vol = v; clearInterval(cruza); cruza = 0; b.pause(); a.volume = v; YT.j?.setVolume?.(v * 100); },
    async video(si) { const s = this.pos(), x = this.suena; this.oficial = si ? this.p.id : null; await this.carga(s, x); this.di('tema'); },
    pos() { return (this.enYT ? this.cargada === this.p?.id && YT.j?.getCurrentTime?.() : a.currentTime) || 0; },
    dur() { return (this.enYT ? this.cargada === this.p?.id && YT.j?.getDuration?.() : Number.isFinite(a.duration) && a.duration) || this.p?.duracion || 0; },
    di(q) { this.oye.forEach(f => f(q)); },
    /** [desde] en segundos; [suena] false deja el tema listo sin sonar. */
    async toca(l, i = 0, desde = 0, suena = true) { recordar(l); this.cola = [...l]; this.i = i; await this.carga(desde, suena); },
    async carga(desde = 0, suena = true, cruce = 0) {
        this.guarda(); const p = this.p; if (!p) return this.para(); const yo = ++pend; this.suena = suena; clearInterval(cruza); cruza = 0; if (this.oficial && this.oficial !== p.id) this.oficial = null;
        if (cruce) { [a, b] = [b, a]; const t0 = Date.now(), x = a, y = b, v = this.vol; x.volume = 0; cruza = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / cruce / 1000); x.volume = v * Math.sin(k * Math.PI / 2); y.volume = v * Math.cos(k * Math.PI / 2); if (k === 1) { clearInterval(cruza); cruza = 0; y.pause(); } }, 60); } else { a.pause(); b.pause(); a.volume = this.vol; } if (!this.enYT) YT.j?.pauseVideo?.(); this.di('tema'); this.sesion();
        const av = S.musica.avances[p.id]; if (!desde && p.fuente === 'podcast' && av && !av.listo) desde = Math.max(0, av.ms / 1000 - 5);
        try {
            if (this.enYT) { const j = await YT.abre(); if (yo !== pend) return; this.cargada = p.id; j.setVolume?.(this.vol * 100); const v = { videoId: p.id.slice(3), startSeconds: desde }; suena ? j.loadVideoById(v) : j.cueVideoById(v); }
            else {
                let u = location.protocol === 'https:' ? p.url.replace(/^http:/, 'https:') : p.url; if (p.fuente === 'local') { const f = await audio.dame(p.id); if (yo !== pend) return; if (!f) throw Error('Este archivo está en otro equipo'); if (url) URL.revokeObjectURL(url); u = url = URL.createObjectURL(f); } else if (PC) u = 'api/motor/suena?' + new URLSearchParams({ ...params(p), cal: cal() }); sonido();
                a.src = u; this.marcha(); this.cargada = p.id; if (desde) a.addEventListener('loadedmetadata', () => { if (yo === pend) a.currentTime = desde; }, { once: true });
                if (suena) await a.play();
            }
            if (yo === pend) try { localStorage.cola = JSON.stringify({ l: this.cola.slice(0, 300), i: this.i }); } catch { }
            if (suena && !S.ajustes.privada) cambia('musica', m => { m.recientes = [p.id, ...m.recientes.filter(x => x !== p.id)].slice(0, 60); if (!Object.keys(m.porAno ||= {}).length) m.porAno = { 2026: { ...m.veces } }; for (const k of [hoy().slice(0, 4), hoy().slice(0, 7)]) { const y = m.porAno[k] ||= {}; y[p.id] = (y[p.id] || 0) + 1; } m.veces[p.id] = (m.veces[p.id] || 0) + 1; }, true);
        } catch (e) { if (yo === pend && e.name !== 'AbortError') e.name === 'NotAllowedError' ? (this.suena = false, this.di('estado')) : this._mal(e.message); }
    },
    _mal(m) { if (!this.p) return; if (PC && this.p.fuente === 'youtube' && !this.enYT && navigator.onLine) { this.oficial = this.p.id; return this.carga(this.cargada === this.p.id ? this.pos() : 0, this.suena).then(() => this.di('tema')); } // YouTube no lo dio: queda su reproductor
         aviso(m === 'Este archivo está en otro equipo' ? m : `No se pudo reproducir “${this.p.titulo}”`); this.suena = false; if (this.enJam?.()) return this.di('error'); // en una jam el fallo es solo mío: a los demás les sigue sonando
        this.di('estado'); if (this.i + 1 < this.cola.length && ++marca < 3) setTimeout(() => this.sig(), 1500); },
    sigue() { if (!this.p) return; if (this.cargada !== this.p.id) return this.carga(); this.suena = true; this.enYT ? YT.j.playVideo() : a.play().catch(() => { this.suena = false; this.di('estado'); }); this.di('estado'); },
    /** Anota por dónde va el episodio que está cargado, también si ya se eligió otro. */
    guarda() { const p = this.cargada, s = a?.currentTime, d = a?.duration; if (!p?.startsWith('po:') || !(s > 5) || this.enJam?.()) return; cambia('musica', m => { m.avances[p] = { ms: Math.round(s * 1000), listo: d > 0 && s > d * .95, ts: Date.now() }; }, true); },
    pausa() { this.guarda(); this.suena = false; b.pause(); this.enYT ? YT.j?.pauseVideo?.() : a.pause(); this.di('estado'); },
    cambia() { this.suena ? this.pausa() : this.sigue(); },
    ir(s) { s = Math.max(0, s); this.enYT ? YT.j?.seekTo?.(s, true) : a.currentTime = s; this.di('salto'); },
    async sig(solo) { if (solo && this.repite === 1) { this.ir(0); return this.sigue(); } if (this.i + 1 < this.cola.length) this.i++; else if (this.quiereMas && await this.mas()) this.i++; else if (this.repite === 2 || !solo) this.i = 0; else { this.pausa(); return; } return this.carga(); },
    /** Al acabar la cola sigue con temas parecidos que no hayas puesto hace poco. */
    async mas() { const p = this.p, ya = new Set([...this.cola.map(x => x.id), ...S.musica.recientes.slice(0, 40), ...S.musica.ocultas]), n = x => clavePista(x), yaN = new Set(this.cola.map(n)); try { const l = (await parecidas(p)).filter(x => !ya.has(x.id) && !yaN.has(n(x)) && yaN.add(n(x))).slice(0, 12); if (this.p !== p || !l.length) return false; recordar(l); this.cola.push(...l); this.di('cola'); return true; } catch { return false; } },
    ant() { if (this.pos() > 4 || !this.i) return this.ir(0); this.i--; return this.carga(); },
    /** Pone la velocidad de este tema. YouTube llega a 2× y no deja tocar el tono. */
    marcha() { const v = this.vel; if (this.enYT) return void YT.j?.setPlaybackRate?.(Math.min(2, v)); if (!a) return; a.preservesPitch = a.webkitPreservesPitch = marchaDe(S.ajustes, this.p?.id).fijo; a.defaultPlaybackRate = a.playbackRate = v; },
    para() { this.guarda(); pend++; clearInterval(cruza); cruza = 0; b.pause(); a.pause(); a.removeAttribute('src'); try { delete localStorage.cola; } catch { } YT.j?.stopVideo?.(); this.cola = []; this.i = -1; this.suena = false; this.cargada = null; this.di('tema'); },
    mezcla() { const p = this.p, r = this.cola.filter(x => x !== p); for (let k = r.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [r[k], r[j]] = [r[j], r[k]]; } this.cola = p ? [p, ...r] : r; this.i = 0; this.di('cola'); },
    luego(p) { recordar([p]); if (!this.p) return this.toca([p]); this.cola.splice(this.i + 1, 0, p); this.di('cola'); }, alFin(p) { recordar([p]); if (!this.p) return this.toca([p]); this.cola.push(p); this.di('cola'); },
    saca(k) { if (k === this.i) return; this.cola.splice(k, 1); if (k < this.i) this.i--; this.di('cola'); },
    _fin() { marca = 0; const p = this.p; if (p?.fuente === 'podcast') cambia('musica', m => { m.avances[p.id] = { ms: 0, listo: true, ts: Date.now() }; }, true); if (this.alFinal) { this.alFinal = false; return this.pausa(); } this.sig(true); },
    _yt(e) { if (!this.enYT || this.cargada !== this.p?.id) return; if (e === 0) return this._fin(); if (e === 1 && !this.suena || e === 2 && this.suena) { this.suena = e === 1; this.di('estado'); } if (e === 1) { marca = 0; const v = Math.min(2, this.vel); if (YT.j.getPlaybackRate?.() !== v) this.marcha(); } },
    sesion() { const s = navigator.mediaSession, p = this.p; if (!s || !p) return; s.metadata = new MediaMetadata({ title: p.titulo, artist: p.artista, artwork: p.miniatura ? [{ src: p.miniatura, sizes: '480x480' }] : [{ src: 'icono-512.png', sizes: '512x512' }] }); const h = { play: () => this.sigue(), pause: () => this.pausa(), previoustrack: () => this.ant(), nexttrack: () => this.sig(), seekto: e => this.ir(e.seekTime) }; for (const k in h) try { s.setActionHandler(k, h[k]); } catch { } },
};
if (a) {
    for (const x of [a, b]) { x.onended = () => x === a && R._fin(); x.onerror = () => { if (x === a && a.getAttribute('src') && !R.enYT) R._mal('audio'); }; x.onplaying = () => { if (x === a) marca = 0; };
        x.onpause = () => { if (x === a && R.suena && !R.enYT && !a.ended && a.readyState > 2 && !a.seeking) { R.suena = false; R.di('estado'); } }; x.onplay = () => { if (x === a && !R.suena && !R.enYT) { R.suena = true; R.di('estado'); } }; }
    const cruzable = () => { const f = S.ajustes.fundido || 0, d = a.duration, q = R.cola[R.i + 1]; return f && !cruza && q && !R.enYT && !R.oficialDe(q) && R.p.fuente !== 'podcast' && q.fuente !== 'podcast' && R.repite !== 1 && !R.alFinal && !R.enJam?.() && R.cargada === R.p.id && d > f * 4 && d - a.currentTime < f && d - a.currentTime > .4 && f; };
    let n = 0, t0 = Date.now(), pidio = '';
    setInterval(() => {
        const ya = Date.now(), d = Math.min(5, (ya - t0) / 1000); t0 = ya; if (!R.suena || !R.p) return; n += d; R.di('tiempo'); if (R.i + 1 >= R.cola.length && R.quiereMas && !R.alFinal && pidio !== R.p.id && R.dur() > 40 && R.dur() - R.pos() < 25) { pidio = R.p.id; R.mas(); } { const f = cruzable(); if (f) { marca = 0; R.i++; R.carga(0, true, f); } } if (R.hasta && ya > R.hasta) { R.hasta = 0; R.pausa(); }
        if (n >= 10) { const s = Math.round(n), p = R.p; n = 0; R.guarda(); if (S.ajustes.privada) return; cambia('musica', m => { m.segundos[hoy()] = (m.segundos[hoy()] || 0) + s; }, true); }
    }, 500);
}
export const pista = id => S.musica.pistas[id];
export const deLista = l => (l.temas || []).filter(t => !t.fuera).sort((x, y) => (x.orden ?? x.ts) - (y.orden ?? y.ts)).map(t => pista(t.id)).filter(Boolean);
export function aLista(id, l) { recordar(l); cambia('musica', m => { const x = m.listas.find(q => q.id === id); let t = Date.now(); for (const p of l) { const v = x.temas.find(q => q.id === p.id); if (v && !v.fuera) continue; if (v) Object.assign(v, { fuera: false, ts: t, orden: t }); else x.temas.push({ id: p.id, ts: t, por: S.ajustes.nombre, orden: t }); t++; if (!m.biblioteca.includes(p.id)) m.biblioteca.unshift(p.id); } }); }
export function nuevaLista(nombre, l = []) { const id = nuevoId(); cambia('musica', m => m.listas.unshift({ id, nombre, temas: [], nombreTs: Date.now() }), true); aLista(id, l); return id; }
export const enBiblioteca = q => { const w = plano(q).split(' ').filter(Boolean); return S.musica.biblioteca.map(pista).filter(p => p && w.every(x => plano(p.titulo + ' ' + p.artista).includes(x))); };

export const pausaCola = () => { try { const o = JSON.parse(localStorage.cola || 'null'); if (o?.l?.length) { recordar(o.l); R.cola = o.l; R.i = o.i; R.di('tema'); } } catch { } };
const RUIDO = /[([][^)\]]*[)\]]|\b(official|oficial|video|audio|lyrics?|letra|hd|4k)\b/gi; export const clavePista = p => plano(p.titulo.replace(RUIDO, '').trim() + '|' + p.artista);
export const repetidas = l => { const ya = new Set(); return l.filter(p => { const k = clavePista(p); return ya.has(k) || !ya.add(k); }); };
export const porBuscar = (titulo, artista, seg = 0) => { const k = plano(artista + '|' + titulo); let h = 0; for (let i = 0; i < k.length; i++) h = Math.imul(h, 31) + k.charCodeAt(i) | 0; return { id: 'q:' + (h >>> 0).toString(16) + k.length, url: '', titulo, artista, duracion: seg, miniatura: '', fuente: 'buscar' }; };
const columnas = s => { const r = ['']; let d = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '"') { if (d && s[i + 1] === '"') { r[r.length - 1] += c; i++; } else d = !d; } else if (c === ',' && !d) r.push(''); else r[r.length - 1] += c; } return r; };
/** Un tema por línea («Artista - Título») o el CSV que exportan Exportify, TuneMyMusic y parecidos. */
export function deTexto(t) {
    const l = t.replace(/^\ufeff/, '').split(/\r?\n/).filter(x => x.trim()), cab = columnas(l[0] || '').map(plano), ti = cab.findIndex(x => ['track name', 'title', 'titulo', 'song', 'track', 'cancion'].includes(x)), ar = cab.findIndex(x => x.startsWith('artist')), du = cab.findIndex(x => x.includes('duration') && x.includes('ms'));
    const r = ti >= 0 && ar >= 0 ? l.slice(1).map(columnas).filter(c => c.length > Math.max(ti, ar)).map(c => porBuscar(c[ti], c[ar].replace(/;/g, ','), Math.round((+c[du] || 0) / 1000))) : l.map(x => { const y = x.trim().replace(/^\d{1,3}[.)]\s+/, ''), p = /^(.+?)\s+[-–—]\s+(.+)$/.exec(y); return p ? porBuscar(p[2].trim(), p[1].trim()) : porBuscar(y, ''); });
    const ya = new Set(); return r.filter(p => p.titulo.trim() && !ya.has(p.id) && ya.add(p.id)).slice(0, 1000);
}
