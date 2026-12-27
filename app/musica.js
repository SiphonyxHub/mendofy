// Reproductor: audio propio (archivos, podcasts, Audius) y el reproductor oficial de YouTube, con la misma cola.
import { S, cambia, audio } from './estado.js'; import { hoy, nuevoId, plano } from './nucleo.js';
const AP = 'https://api.audius.co/v1', APP = 'app_name=Mendofy';
export const PC = location.hostname === 'localhost' && location.port === '47863'; // la versión de PC trae buscador de YouTube
export const seg = s => { s = Math.max(0, Math.floor(s || 0)); const m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const json = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status); return r.json(); };
export const aviso = t => dispatchEvent(new CustomEvent('aviso', { detail: t }));

// ---------- Fuentes ----------
const deAudius = t => ({ id: 'au:' + t.id, url: `${AP}/tracks/${t.id}/stream?${APP}`, titulo: t.title, artista: t.user?.name || '', duracion: Math.round(t.duration || 0), miniatura: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '', fuente: 'audius' });
export const audius = async q => ((await json(`${AP}/tracks/search?query=${encodeURIComponent(q)}&limit=30&${APP}`)).data || []).filter(t => t.is_streamable !== false && !t.is_stream_gated).map(deAudius);
export const tendencia = async g => ((await json(`${AP}/tracks/trending?time=week${g ? '&genre=' + encodeURIComponent(g) : ''}&limit=30&${APP}`)).data || []).filter(t => !t.is_stream_gated).map(deAudius);
export const deYT = (id, titulo = '', artista = '', duracion = 0) => ({ id: 'yt:' + id, url: 'https://www.youtube.com/watch?v=' + id, titulo: titulo || 'YouTube', artista: artista.replace(/ - Topic$/, ''), duracion, miniatura: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, fuente: 'youtube' });
export function leerYT(o) { const r = [], ve = x => { if (!x || typeof x !== 'object' || r.length >= 30) return; const v = x.videoRenderer; if (v?.videoId) { if (v.lengthText) r.push(deYT(v.videoId, v.title?.runs?.map(q => q.text).join(''), v.ownerText?.runs?.[0]?.text, (v.lengthText.simpleText || '').split(':').reduce((s, q) => s * 60 + (+q || 0), 0))); return; } Object.values(x).forEach(ve); }; ve(o); return r; }
export const youtube = async q => leerYT(await json('api/buscar?q=' + encodeURIComponent(q)));
async function nombra(id) { try { const o = await json('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)); return deYT(id, o.title, o.author_name); } catch { return deYT(id); } }
/** Un enlace de YouTube da un tema o una lista entera; null si no es un enlace. */
export async function enlaceYT(t) {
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
const a = typeof Audio === 'undefined' ? null : new Audio(); if (a) a.preload = 'auto';
let url = '', pend = 0, marca = 0;
export const R = {
    cola: [], i: -1, suena: false, repite: 0, azar: false, cargada: null, hasta: 0, alFinal: false, oye: new Set(), vel: 1,
    get p() { return this.cola[this.i] || null; }, get enYT() { return this.p?.fuente === 'youtube'; },
    pos() { return (this.enYT ? this.cargada === this.p?.id && YT.j?.getCurrentTime?.() : a.currentTime) || 0; },
    dur() { return (this.enYT ? this.cargada === this.p?.id && YT.j?.getDuration?.() : Number.isFinite(a.duration) && a.duration) || this.p?.duracion || 0; },
    di(q) { this.oye.forEach(f => f(q)); },
    /** [desde] en segundos; [suena] false deja el tema listo sin sonar. */
    async toca(l, i = 0, desde = 0, suena = true) { recordar(l); this.cola = [...l]; this.i = i; await this.carga(desde, suena); },
    async carga(desde = 0, suena = true) {
        const p = this.p; if (!p) return this.para(); const yo = ++pend; this.suena = suena; a.pause(); if (p.fuente !== 'youtube') YT.j?.pauseVideo?.(); this.di('tema'); this.sesion();
        const av = S.musica.avances[p.id]; if (!desde && p.fuente === 'podcast' && av && !av.listo) desde = Math.max(0, av.ms / 1000 - 5);
        try {
            if (p.fuente === 'youtube') { const j = await YT.abre(); if (yo !== pend) return; this.cargada = p.id; const v = { videoId: p.id.slice(3), startSeconds: desde }; suena ? j.loadVideoById(v) : j.cueVideoById(v); }
            else {
                let u = location.protocol === 'https:' ? p.url.replace(/^http:/, 'https:') : p.url; if (p.fuente === 'local') { const f = await audio.dame(p.id); if (yo !== pend) return; if (!f) throw Error('Este archivo está en otro equipo'); if (url) URL.revokeObjectURL(url); u = url = URL.createObjectURL(f); }
                a.src = u; a.playbackRate = p.fuente === 'podcast' ? this.vel : 1; this.cargada = p.id; if (desde) a.addEventListener('loadedmetadata', () => { if (yo === pend) a.currentTime = desde; }, { once: true });
                if (suena) await a.play();
            }
            if (suena) cambia('musica', m => { m.recientes = [p.id, ...m.recientes.filter(x => x !== p.id)].slice(0, 60); if (!Object.keys(m.porAno ||= {}).length) m.porAno = { 2026: { ...m.veces } }; const y = m.porAno[new Date().getFullYear()] ||= {}; y[p.id] = (y[p.id] || 0) + 1; m.veces[p.id] = (m.veces[p.id] || 0) + 1; }, true);
        } catch (e) { if (yo === pend && e.name !== 'AbortError') e.name === 'NotAllowedError' ? (this.suena = false, this.di('estado')) : this._mal(e.message); }
    },
    _mal(m) { if (!this.p) return; aviso(m === 'Este archivo está en otro equipo' ? m : `No se pudo reproducir “${this.p.titulo}”`); this.suena = false; if (this.enJam?.()) return this.di('error'); // en una jam el fallo es solo mío: a los demás les sigue sonando
        this.di('estado'); if (this.i + 1 < this.cola.length && ++marca < 3) setTimeout(() => this.sig(), 1500); },
    sigue() { if (!this.p) return; if (this.cargada !== this.p.id) return this.carga(); this.suena = true; this.enYT ? YT.j.playVideo() : a.play().catch(() => { this.suena = false; this.di('estado'); }); this.di('estado'); },
    pausa() { this.suena = false; this.enYT ? YT.j?.pauseVideo?.() : a.pause(); this.di('estado'); },
    cambia() { this.suena ? this.pausa() : this.sigue(); },
    ir(s) { s = Math.max(0, s); this.enYT ? YT.j?.seekTo?.(s, true) : a.currentTime = s; this.di('salto'); },
    sig(solo) { if (solo && this.repite === 1) { this.ir(0); return this.sigue(); } if (this.i + 1 < this.cola.length) this.i++; else if (this.repite === 2 || !solo) this.i = 0; else { this.pausa(); return; } return this.carga(); },
    ant() { if (this.pos() > 4 || !this.i) return this.ir(0); this.i--; return this.carga(); },
    velocidad(v) { this.vel = v; if (this.p?.fuente === 'podcast') a.playbackRate = v; },
    para() { pend++; a.pause(); a.removeAttribute('src'); YT.j?.stopVideo?.(); this.cola = []; this.i = -1; this.suena = false; this.cargada = null; this.di('tema'); },
    mezcla() { const p = this.p, r = this.cola.filter(x => x !== p); for (let k = r.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [r[k], r[j]] = [r[j], r[k]]; } this.cola = p ? [p, ...r] : r; this.i = 0; this.di('cola'); },
    luego(p) { recordar([p]); if (!this.p) return this.toca([p]); this.cola.splice(this.i + 1, 0, p); this.di('cola'); }, alFin(p) { recordar([p]); if (!this.p) return this.toca([p]); this.cola.push(p); this.di('cola'); },
    saca(k) { if (k === this.i) return; this.cola.splice(k, 1); if (k < this.i) this.i--; this.di('cola'); },
    _fin() { marca = 0; const p = this.p; if (p?.fuente === 'podcast') cambia('musica', m => { m.avances[p.id] = { ms: 0, listo: true, ts: Date.now() }; }, true); if (this.alFinal) { this.alFinal = false; return this.pausa(); } this.sig(true); },
    _yt(e) { if (!this.enYT || this.cargada !== this.p?.id) return; if (e === 0) return this._fin(); if (e === 1 && !this.suena || e === 2 && this.suena) { this.suena = e === 1; this.di('estado'); } if (e === 1) marca = 0; },
    sesion() { const s = navigator.mediaSession, p = this.p; if (!s || !p) return; s.metadata = new MediaMetadata({ title: p.titulo, artist: p.artista, artwork: p.miniatura ? [{ src: p.miniatura, sizes: '480x480' }] : [{ src: 'icono-512.png', sizes: '512x512' }] }); const h = { play: () => this.sigue(), pause: () => this.pausa(), previoustrack: () => this.ant(), nexttrack: () => this.sig(), seekto: e => this.ir(e.seekTime) }; for (const k in h) try { s.setActionHandler(k, h[k]); } catch { } },
};
if (a) {
    a.onended = () => R._fin(); a.onerror = () => { if (a.getAttribute('src') && !R.enYT) R._mal('audio'); }; a.onplaying = () => { marca = 0; };
    a.onpause = () => { if (R.suena && !R.enYT && !a.ended && a.readyState > 2 && !a.seeking) { R.suena = false; R.di('estado'); } }; a.onplay = () => { if (!R.suena && !R.enYT) { R.suena = true; R.di('estado'); } };
    let n = 0, t0 = Date.now();
    setInterval(() => {
        const ya = Date.now(), d = Math.min(5, (ya - t0) / 1000); t0 = ya; if (!R.suena || !R.p) return; n += d; R.di('tiempo'); if (R.hasta && ya > R.hasta) { R.hasta = 0; R.pausa(); }
        if (n >= 10) { const s = Math.round(n), p = R.p; n = 0; cambia('musica', m => { m.segundos[hoy()] = (m.segundos[hoy()] || 0) + s; if (p.fuente === 'podcast') m.avances[p.id] = { ms: Math.round(R.pos() * 1000), listo: false, ts: ya }; }, true); }
    }, 500);
}
export const pista = id => S.musica.pistas[id];
export const deLista = l => (l.temas || []).filter(t => !t.fuera).sort((x, y) => (x.orden ?? x.ts) - (y.orden ?? y.ts)).map(t => pista(t.id)).filter(Boolean);
export function aLista(id, l) { recordar(l); cambia('musica', m => { const x = m.listas.find(q => q.id === id); let t = Date.now(); for (const p of l) { const v = x.temas.find(q => q.id === p.id); if (v && !v.fuera) continue; if (v) Object.assign(v, { fuera: false, ts: t, orden: t }); else x.temas.push({ id: p.id, ts: t, por: S.ajustes.nombre, orden: t }); t++; if (!m.biblioteca.includes(p.id)) m.biblioteca.unshift(p.id); } }); }
export function nuevaLista(nombre, l = []) { const id = nuevoId(); cambia('musica', m => m.listas.unshift({ id, nombre, temas: [], nombreTs: Date.now() }), true); aLista(id, l); return id; }
export const enBiblioteca = q => { const w = plano(q).split(' ').filter(Boolean); return S.musica.biblioteca.map(pista).filter(p => p && w.every(x => plano(p.titulo + ' ' + p.artista).includes(x))); };
