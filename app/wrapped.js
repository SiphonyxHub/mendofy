// Mendofy Wrapped: el año en historias. Las cuentas son las mismas de la app (Wrapped.kt).
import { S } from './estado.js'; import { e, D, ic, foto, atras, vacio } from './piezas.js'; import * as I from './idioma.js'; import { minNoche } from './nucleo.js'; import { R as Red } from './red.js';
const cuantos = l => Object.values(l.reduce((o, [k, v, n]) => { (o[k] ||= [v, 0])[1] += n; return o; }, {})).sort((a, b) => b[1] - a[1]), suma = l => l.reduce((a, b) => a + b, 0), usa = k => S.ajustes.partes.includes(k);
export const limpio = p => p.titulo.replace(/[(\[][^)\]]*(official|oficial|video|audio|lyric|letra|hd|4k|visualizer|feat|ft|con|with|prod|remaster)[^)\]]*[)\]]/gi, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const anoDe = (d = new Date()) => d.getMonth() === 0 && d.getDate() <= 15 ? d.getFullYear() - 1 : d.getFullYear();
export const toca = (d = new Date()) => d.getMonth() === 11 || d.getMonth() === 0 && d.getDate() <= 15;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const antesDe = k => { const [a, m] = k.split('-').map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; }, clavede = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
/** El que toca ofrecer: el del mes que acabó, la primera semana; el del año, del 1 de diciembre al 15 de enero. */
export const deHoy = (d = new Date()) => d.getDate() <= 7 && d.getMonth() ? antesDe(clavede(d)) : toca(d) ? `${anoDe(d)}` : '';
export const nombreDe = k => k.length > 4 ? I.tr(MESES[+k.slice(5) - 1]) : k, tuyo = k => `${I.tr('Tu')} ${nombreDe(k)}`, corto = k => k.length > 4 ? nombreDe(k).slice(0, 3).toUpperCase() : k;
/** Años y meses con algo anotado, lo más nuevo primero. */
export function periodos({ musica: m, gym: g, comida: c, vida: v }) { const l = [...new Set([...Object.keys(m.segundos), ...Object.keys(c.dias).filter(d => Object.keys(c.dias[d] || {}).length), ...[...g.sesiones, ...v.noches, ...v.focos].map(x => x.dia)].filter(d => d?.length >= 7).map(d => d.slice(0, 7)))]; return [...l, ...new Set(l.map(d => d.slice(0, 4)))].sort().reverse(); }
/** Antes de la 4.2 las reproducciones no llevaban fecha: todo lo anterior es de 2026. */
export function anual(ano, { musica: m, gym: g, comida: c, vida: v }) {
    const va = d => d.startsWith(ano + '-'), por = Object.keys(m.porAno || {}).length ? m.porAno : { 2026: m.veces }, l = Object.entries(por[ano] || {}).map(([id, n]) => [m.pistas[id], n]).filter(([p]) => p && p.fuente !== 'podcast' && p.fuente !== 'ambiente');
    const seg = Object.entries(m.segundos).filter(([d]) => va(d)), can = cuantos(l.map(([p, n]) => [limpio(p), p, n])), art = cuantos(l.filter(([p]) => p.artista?.trim()).map(([p, n]) => [p.artista, p, n])), x = g.sesiones.filter(s => va(s.dia)), s = x.flatMap(y => y.series).filter(y => y.hecha && y.tipo !== 'C'), no = v.noches.filter(n => va(n.dia)), pu = suma(l.map(y => y[1]));
    const perfil = pu < 20 ? ['Recién llegas', 'Tu historia musical apenas empieza'] : can.length > pu * .6 ? ['Exploras sin parar', 'Casi nunca pones dos veces lo mismo'] : can[0]?.[1] > pu * .12 ? ['Una y otra vez', 'Cuando una canción te atrapa, no la sueltas'] : art[0]?.[1] > pu * .3 ? ['Fan de corazón', 'Un artista se llevó casi todo'] : ['Oído inquieto', 'Mezclas lo de siempre con cosas nuevas'];
    const pm = {}; if (String(ano).length === 4) for (const [d, n] of seg) pm[d.slice(5, 7)] = (pm[d.slice(5, 7)] || 0) + n; const mm = Object.entries(pm).sort((a, b) => b[1] - a[1]);
    return { ano: String(ano), mes: String(ano).length > 4, mejorMes: mm.length > 1 ? +mm[0][0] : 0, min: Math.floor(suma(seg.map(y => y[1])) / 60), dias: seg.filter(y => y[1] >= 60).length, can: can.slice(0, 5), art: art.slice(0, 5), distintas: can.length, perfil, entrenos: x.length, kilos: Math.round(suma(s.map(y => y.peso * y.reps))), ej: cuantos(s.map(y => [y.ej, y.ej, 1]))[0]?.[0], comida: Object.keys(c.dias).filter(d => va(d) && Object.keys(c.dias[d] || {}).length).length, noches: no.length, sueno: no.length ? Math.round(suma(no.map(minNoche)) / no.length) : 0, foco: suma(v.focos.filter(f => va(f.dia)).map(f => f.min)) };
}
const G = t => `<h2 class="g">${t}</h2>`, P = t => `<p>${t}</p>`, N = n => `<strong class="g n">${n.toLocaleString('es-PE')}</strong>`, T = (l, de) => `<ol>${l.map((x, i) => `<li><b>${i + de}</b><span class="una no">${e(x)}</span></li>`).join('')}</ol>`, hm = m => m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
/** Qué cambió frente al mes anterior; nada si ese mes está vacío. */
export function frente(d, o) { const F = [['musica', 'min', 'minuto de música', 'minutos de música'], ['gym', 'entrenos', 'entreno', 'entrenos'], ['gym', 'kilos', 'kilo', 'kilos'], ['comida', 'comida', 'día de comida', 'días de comida'], ['sueno', 'noches', 'noche anotada', 'noches anotadas'], ['enfoque', 'foco', 'minuto de enfoque', 'minutos de enfoque']].filter(x => usa(x[0])); if (!F.some(x => o[x[1]])) return []; return F.map(([, k, u, l]) => [d[k] - o[k], u, l]).filter(x => x[0]).map(([n, u, l]) => `${n > 0 ? '+' : '−'}${Math.abs(n).toLocaleString('es-PE')} ${I.tr(Math.abs(n) === 1 ? u : l)}`); }
function laminas(d) {
    const l = [['#12b94b', '#062e17', '#b9ff5c', `<h2 class="g no">${tuyo(d.ano)}</h2>` + G('en Mendofy') + P('Un repaso de lo que escuchaste y lograste. Toca para seguir.')]];
    if (usa('musica') && d.min) {
        l.push(['#ff4e8b', '#3a0732', '#ffc24a', P('Escuchaste') + N(d.min) + G(d.min === 1 ? 'minuto' : 'minutos') + P(d.dias === 1 ? 'en un día con música.' : `repartidos en ${d.dias} días con música.`)]);
        if (d.art[0]) l.push(['#ff8a2b', '#3b1204', '#ffe27a', P(d.mes ? 'Tu artista del mes' : 'Tu artista del año') + `<span class="fo re">${foto(d.art[0][0].miniatura, 'music', 220)}</span><h3 class="no">${e(d.art[0][0].artista)}</h3>` + T(d.art.slice(1).map(x => x[0].artista), 2)]);
        if (d.can[0]) l.push(['#9b5cff', '#1d0744', '#ff7ad9', P('La canción que más pusiste') + `<span class="fo">${foto(d.can[0][0].miniatura, 'music', 220)}</span><h3 class="no">${e(d.can[0][0].titulo)}</h3><p class="no">${e(d.can[0][0].artista)} · ${d.can[0][1]}</p>`]);
        if (d.can.length > 2) l.push(['#00b8a9', '#03302f', '#d6ff6b', G(`Tus ${d.can.length}`) + T(d.can.map(x => x[0].titulo), 1)]);
        l.push(['#c9b21a', '#3b3a05', '#ff8a2b', P('Tu forma de escuchar') + G(d.perfil[0]) + P(d.perfil[1])]);
    }
    if (usa('gym') && d.entrenos) l.push(['#2bb4ff', '#041f36', '#9bf6ff', P('En el gym levantaste') + N(d.kilos) + G('kilos') + P(d.entrenos === 1 ? 'en un entreno.' : `en ${d.entrenos} entrenos.`) + (D.cat[d.ej] ? P(`Tu favorito: ${e(D.cat[d.ej].nombre)}`) : '')]);
    if (usa('comida') && d.comida) l.push(['#ffb01f', '#3a2300', '#ff5e3a', N(d.comida) + G(d.comida === 1 ? 'día cuidando lo que comes' : 'días cuidando lo que comes')]);
    if (usa('sueno') && d.noches) l.push(['#7b6cff', '#0d0a33', '#ff9cb8', P('Dormiste en promedio') + G(hm(d.sueno)) + P(d.noches === 1 ? 'en una noche anotada.' : `en ${d.noches} noches anotadas.`)]);
    if (usa('enfoque') && d.foco) l.push(['#ff6b9d', '#33061b', '#ffd36b', P('Te concentraste') + G(hm(d.foco)) + P('sin distracciones.')]);
    const hubo = l.length > 1; if (d.mejorMes) l.push(['#1746d1', '#050d33', '#ffe27a', P('Tu mes con más música fue') + G(I.tr(MESES[d.mejorMes - 1])) + P('Cada mes tiene su propio Wrapped: míralo cuando quieras.')]);
    if (d.mes && hubo) { const k = antesDe(d.ano), f = frente(d, anual(k, S)); if (f.length) l.push(['#0b7a75', '#032523', '#ffb25c', P('Frente al mes anterior') + `<h2 class="g no">${nombreDe(k)}</h2><ul class="fre">${f.slice(0, 5).map(x => `<li class="no">${e(x)}</li>`).join('')}</ul>`]); }
    if (!hubo) l.push(['#37c6ff', '#050a24', '#8cffe4', G(d.mes ? 'Este mes está en blanco' : 'Tu año recién empieza') + P('Usa Mendofy unos días y aquí saldrá tu historia.')]);
    l.push(['#12b94b', '#041a0e', '#67e8ff', `<h2 class="g no">${tuyo(d.ano)}</h2><img class="cartel" alt="${I.tr('Tu cartel para compartir')}"><div class="tintes">${TINTES.map((t, i) => `<button type="button" class="${i ? '' : 'on'}" style="background:linear-gradient(135deg,${t[0]},${t[1]})" data-w="tinte${i}" aria-label="Color ${i + 1}"></button>`).join('')}</div><button class="b todo" data-w="comparte">${ic('share_2')}<span>Compartir</span></button>`, 1]);
    return l;
}
const TINTES = [['#1fe06a', '#0b8f8a', '#03140f', '#c8ff6b'], ['#ff5ca8', '#7a2bff', '#12051f', '#ffd84d'], ['#37c6ff', '#3a3dff', '#050a24', '#8cffe4'], ['#ffa62b', '#e0245e', '#1c0509', '#fff08a'], ['#b9c2d0', '#4b5563', '#07080b', '#ffffff']];
/** Un bloque por app encendida que tenga algo que contar: [app, título, cifra, qué es, dato extra]. */
export const bloques = d => { const n = x => x.toLocaleString('es-PE'); return [
    usa('musica') && (d.min || d.can[0]) && ['musica', 'Música', n(d.min), d.min === 1 ? 'minuto de música' : 'minutos de música', ''],
    usa('gym') && d.entrenos && (d.kilos ? ['gym', 'Gym', `${n(d.kilos)} kg`, 'levantados', `${d.entrenos} ${I.tr(d.entrenos === 1 ? 'entreno' : 'entrenos')}`] : ['gym', 'Gym', n(d.entrenos), d.entrenos === 1 ? 'entreno' : 'entrenos', '']),
    usa('comida') && d.comida && ['comida', 'Comida', n(d.comida), d.comida === 1 ? 'día cuidando mi comida' : 'días cuidando mi comida', ''],
    usa('sueno') && d.noches && ['sueno', 'Sueño', hm(d.sueno), 'de sueño por noche', `${d.noches} ${I.tr(d.noches === 1 ? 'noche anotada' : 'noches anotadas')}`],
    usa('enfoque') && d.foco && ['enfoque', 'Enfoque', hm(d.foco), 'de concentración', '']].filter(Boolean); };
const cifras = d => bloques(d).map(([, , n, q]) => [q, n]);
/** El primero va a lo ancho y más alto; los demás, de dos en dos; si queda uno suelto ocupa la fila entera. */
export function reparto(n) { if (!n) return []; const X = 72, Y = 340, W = 936, H = 1508, S = 24, filas = [1, ...Array(Math.ceil((n - 1) / 2)).fill(2)], u = (H - S * (filas.length - 1)) / (filas.length + .3), l = []; let y = Y; filas.forEach((c, i) => { const h = i ? u : u * 1.3, m = Math.min(c, n - l.length), w = (W - S * (m - 1)) / m; for (let k = 0; k < m; k++) l.push([X + k * (w + S), y, w, h]); y += h + S; }); return l; }
const COLOR_APP = { musica: '#3be86b', gym: '#4fc3ff', comida: '#ffd43b', sueno: '#a594ff', enfoque: '#ff9cb8' };
/** Si la carátula no se deja leer desde otra página, el cartel sale con la cifra grande en su lugar. */
const portada = u => new Promise(ok => { if (!/^https:/.test(u || '')) return ok(null); const x = new Image(); x.crossOrigin = 'anonymous'; x.onload = () => ok(x); x.onerror = () => ok(null); setTimeout(() => ok(null), 5000); x.src = u; });
/** Cartel de 1080 × 1920 para historias: un bloque por cada app que usas. El primer color da a cada app el suyo; los otros visten todo con dos tonos. */
export async function cartel(d, n) {
    const [c0, c1, c2, c3] = TINTES[n], c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'), F = '"Texto",sans-serif', can = d.can[0]?.[0], l = bloques(d), foto = l[0]?.[0] === 'musica' && can ? await portada(can.miniatura) : null; await document.fonts?.load(`800 60px ${F}`).catch(() => { });
    const PI = Math.PI, claro = h => { const v = parseInt(h.slice(1), 16); return (v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11 > 120; };
    // Escribe, encoge hasta [min] y solo entonces corta. Devuelve el tamaño que usó.
    const w = (t, x, y, s, col, ancho, { p = 800, min = .62, al = 'left' } = {}) => { g.textAlign = al; g.fillStyle = col; let q = String(t), z = s; const pon = () => { g.font = `${p} ${z}px ${F}`; g.letterSpacing = p > 700 && z > 50 ? `${-z * .03}px` : '0px'; return g.measureText(q).width; }; while (pon() > ancho && z > s * min) z -= 2; while (g.measureText(q).width > ancho && q.length > 2) q = q.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; g.fillText(q, x, y); return z; };
    const renglones = (t, s, ancho, max) => { g.font = `800 ${s}px ${F}`; g.letterSpacing = `${-s * .03}px`; const r = ['']; for (const q of t.split(/\s+/)) { const j = (r.at(-1) + ' ' + q).trim(); if (r.at(-1) && r.length < max && g.measureText(j).width > ancho) r.push(q); else r[r.length - 1] = j; } return r; };
    const disco = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, PI * 2); }, barra = (x, y, a, b) => { g.beginPath(); g.roundRect(x - a / 2, y - b / 2, a, b, Math.min(a, b) / 2.4); g.fill(); };
    const dibujo = { // en un círculo de radio 1, con la tinta del bloque
        musica: () => [.5, 1.1, 1.7, .8, 1.35, .6].forEach((h, i) => barra(-.85 + i * .34, 0, .2, h)),
        gym: () => { g.rotate(-.42); barra(0, 0, 2.5, .13); for (const k of [-1, 1]) { barra(k * .62, 0, .24, 1.5); barra(k * .9, 0, .2, 1.1); barra(k * 1.14, 0, .14, .66); } },
        comida: () => { g.lineWidth = .13; disco(0, 0, .92); g.stroke(); disco(0, 0, .5); g.fill(); },
        sueno: () => { g.beginPath(); g.arc(0, 0, .92, .39, 4.65); g.arc(.42, -.3, .78, 4.06, .99, true); g.closePath(); g.fill(); for (const [x, y, r] of [[.5, -.42, .1], [.82, .12, .07], [.28, .12, .06]]) { disco(x, y, r); g.fill(); } },
        enfoque: () => { g.lineWidth = .14; for (const r of [.92, .58]) { disco(0, 0, r); g.stroke(); } disco(0, 0, .25); g.fill(); } };
    g.fillStyle = c2; g.fillRect(0, 0, 1080, 1920);
    w('Mendofy', 72, 128, 44, '#fff', 400); w(Red.alias ? '@' + Red.alias : S.ajustes.nombre || '', 1008, 128, 38, '#ffffffb8', 520, { p: 600, al: 'right' });
    w(l.length ? `${I.tr('Mi')} ${nombreDe(d.ano)}` : tuyo(d.ano), 66, 284, 172, c3, 942, { min: .4 });
    if (!l.length) { w(I.tr(d.perfil[0]), 72, 960, 120, '#fff', 936, { min: .4 }); return c; }
    const cajas = reparto(l.length), tonos = n ? [c0, c3, '#ffffff', c1, c0] : null;
    l.forEach(([k, titulo, cifra, que, extra], i) => {
        const [x, y, a, h] = cajas[i], col = tonos ? tonos[i] : COLOR_APP[k], osc = claro(col), tinta = osc ? '#0b0d0c' : '#ffffff', suave = osc ? '#0b0d0cb8' : '#ffffffd0', m = 40, ancha = a > 600;
        g.save(); g.beginPath(); g.roundRect(x, y, a, h, 48); g.clip(); g.fillStyle = col; g.fillRect(x, y, a, h);
        const z = Math.min(h * .27, ancha ? 210 : 128), pie = ancha ? 42 : 34, base = y + h - m - pie * .25, lado = Math.min(ancha ? a * (h > 600 ? .5 : .46) : a - 2 * m, h > a ? h - 620 : h - 2 * m, 860), tapa = k === 'musica' && can;
        const r = Math.min(a * .4, h * (ancha ? .4 : .3));
        if (!(tapa && foto)) { g.save(); g.fillStyle = g.strokeStyle = osc ? '#0b0d0c24' : '#ffffff38'; g.translate(x + a - r * .92, y + r * 1.02); g.scale(r, r); dibujo[k](); g.restore(); }
        w(I.tr(titulo), x + m, y + m + 34, 38, tinta, a - 2 * m, { p: 700 });
        if (tapa) {
            const alta = h > a, q = alta ? Math.min(a - 2 * m, h - 620) : lado, px = alta ? x + m : x + a - m - q, py = alta ? y + 110 : y + m;
            if (foto) { g.save(); g.beginPath(); g.roundRect(px, py, q, q, 32); g.clip(); const t = Math.min(foto.naturalWidth, foto.naturalHeight); g.drawImage(foto, (foto.naturalWidth - t) / 2, (foto.naturalHeight - t) / 2, t, t, px, py, q, q); g.restore(); }
            const an = alta || !foto ? a - 2 * m : a - 3 * m - q, s = alta ? 84 : 58; let ty = (alta ? (foto ? py + q : y + 200) : y + m + 60) + s * 1.12;
            for (const t of renglones(can.titulo, s, an, alta ? 1 : 2)) { w(t, x + m, ty, s, tinta, an, { min: .7 }); ty += s * 1.06; } w(can.artista || '', x + m, ty - s * .22, alta ? 46 : 36, suave, an, { p: 600 });
            if (d.min) { const zz = Math.min(z, 150); w(I.tr(que), x + m, base, pie, suave, an, { p: 600 }); w(cifra, x + m - 4, base - pie * 1.25, zz, tinta, an, { min: .3 }); }
        } else { const dos = extra && (ancha || h > 400); if (dos) w(extra, x + m, base, pie, suave, a - 2 * m, { p: 600 }); const b2 = dos ? base - pie * 1.3 : base; w(I.tr(que), x + m, b2, pie, suave, a - 2 * m, { p: 600 }); w(cifra, x + m - 4, b2 - pie * 1.25, z, tinta, a - 2 * m, { min: .3 }); }
        g.restore();
    }); return c;
}
async function comparte(d, n) {
    const b = await new Promise(async (r, no) => { try { (await cartel(d, n)).toBlob(r, 'image/png'); } catch (x) { no(x); } }), nom = `mendofy-${d.ano}.png`, a = new File([b], nom, { type: 'image/png' });
    if (navigator.canShare?.({ files: [a] })) await navigator.share({ files: [a] }).catch(() => { }); else { const q = document.createElement('a'); q.href = URL.createObjectURL(b); q.download = nom; q.click(); setTimeout(() => URL.revokeObjectURL(q.href), 9e3); }
}
/** Todos los Wrapped: cada año y cada mes con algo anotado. */
export function pagina() {
    const hoy = clavede(new Date()), l = periodos(S).map(k => [k, cifras(anual(k, S))[0]]).filter(x => x[1]), por = l.reduce((o, x) => { (o[x[0].slice(0, 4)] ||= []).push(x); return o; }, {});
    const tar = ([k, [t, v]]) => { const an = k.length === 4, c = TINTES[(an ? +k : +k.slice(5)) % (TINTES.length - 1)]; return `<button class="wrt ${an ? 'an' : ''}" data-a="wrapped" data-v="${k}" style="background:linear-gradient(135deg,${c[1]},${c[2]});--k:${c[3]}"><b class="${an ? 'ds' : 'tl'} tal">${nombreDe(k)}</b>${hoy.startsWith(k) ? '<span class="lm enc">En curso</span>' : ''}<span class="crece"></span><b class="${an ? 'hm' : 'tl'} num tal enc una">${v}</b><span class="bs">${t}</span></button>`; };
    return atras('Mendofy Wrapped') + '<p class="sub">Tu historia de cada mes y la del año. Ábrela y compártela.</p>' + (l.length ? Object.keys(por).sort().reverse().map(a => `<div class="wrl">${por[a].sort((x, y) => x[0].length - y[0].length || (x[0] < y[0] ? 1 : -1)).map(tar).join('')}</div>`).join('') : vacio('Tu historia empieza hoy', 'Pon música, registra un entreno o una comida, y esto se llena solo.'));
}
export function abre(clave) {
    const d = anual(clave || deHoy() || anoDe(), S), l = laminas(d), c = document.createElement('dialog'); let i = 0, tin = 0; c.id = 'wra'; c.setAttribute('aria-label', `Mendofy Wrapped ${d.ano}`); document.body.append(c);
    const pon = n => { if (n >= l.length || n < 0) return; i = n; const [a, b, k, h] = l[i]; c.style.cssText = `--a:${a};--b:${b};--k:${k}`; c.innerHTML = `<div class="ba" aria-hidden="true">${l.map((_, j) => `<i class="${j < i ? 'ya' : j === i ? 'va' : ''}"><b></b></i>`).join('')}</div><button type="button" class="ic vid x" data-w="cierra" aria-label="Cerrar">${ic('x')}</button><section aria-live="polite">${h}</section>`; I.traducir(c); if (l[i][4]) { c.querySelector('.va').className = 'ya'; muestra(); } }, muestra = () => cartel(d, tin).then(x => { const q = c.querySelector('.cartel'); if (q) q.src = x.toDataURL('image/jpeg', .85); });
    c.addEventListener('animationend', x => { if (x.target.matches('.va b')) pon(i + 1); }); c.addEventListener('close', () => c.remove());
    c.addEventListener('click', x => { const w = x.target.closest('[data-w]')?.dataset.w; if (w === 'cierra') return c.close(); if (w === 'comparte') return comparte(d, tin); if (w?.startsWith('tinte')) { tin = +w.slice(5); c.querySelectorAll('.tintes button').forEach((q, j) => q.classList.toggle('on', j === tin)); return muestra(); } pon(x.clientX < innerWidth * .33 ? i - 1 : i + 1); });
    c.addEventListener('keydown', x => { if (x.key === 'ArrowRight') pon(i + 1); if (x.key === 'ArrowLeft') pon(i - 1); }); pon(0); c.showModal();
}
