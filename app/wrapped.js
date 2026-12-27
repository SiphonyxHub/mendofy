// Mendofy Wrapped: el año en historias. Las cuentas son las mismas de la app (Wrapped.kt).
import { S } from './estado.js'; import { e, D, ic, foto } from './piezas.js'; import * as I from './idioma.js'; import { minNoche } from './nucleo.js';
const cuantos = l => Object.values(l.reduce((o, [k, v, n]) => { (o[k] ||= [v, 0])[1] += n; return o; }, {})).sort((a, b) => b[1] - a[1]), suma = l => l.reduce((a, b) => a + b, 0), usa = k => S.ajustes.partes.includes(k);
export const limpio = p => p.titulo.replace(/[(\[][^)\]]*(official|oficial|video|audio|lyric|letra|hd|4k|visualizer|feat|ft|con|with|prod|remaster)[^)\]]*[)\]]/gi, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const anoDe = (d = new Date()) => d.getMonth() === 0 && d.getDate() <= 15 ? d.getFullYear() - 1 : d.getFullYear();
export const toca = (d = new Date()) => d.getMonth() === 11 || d.getMonth() === 0 && d.getDate() <= 15;
/** Antes de la 4.2 las reproducciones no llevaban fecha: todo lo anterior es de 2026. */
export function anual(ano, { musica: m, gym: g, comida: c, vida: v }) {
    const va = d => d.startsWith(ano + '-'), por = Object.keys(m.porAno || {}).length ? m.porAno : { 2026: m.veces }, l = Object.entries(por[ano] || {}).map(([id, n]) => [m.pistas[id], n]).filter(([p]) => p && p.fuente !== 'podcast' && p.fuente !== 'ambiente');
    const seg = Object.entries(m.segundos).filter(([d]) => va(d)), can = cuantos(l.map(([p, n]) => [limpio(p), p, n])), art = cuantos(l.filter(([p]) => p.artista?.trim()).map(([p, n]) => [p.artista, p, n])), x = g.sesiones.filter(s => va(s.dia)), s = x.flatMap(y => y.series).filter(y => y.hecha && y.tipo !== 'C'), no = v.noches.filter(n => va(n.dia)), pu = suma(l.map(y => y[1]));
    const perfil = pu < 20 ? ['Recién llegas', 'Tu historia musical apenas empieza'] : can.length > pu * .6 ? ['Exploras sin parar', 'Casi nunca pones dos veces lo mismo'] : can[0]?.[1] > pu * .12 ? ['Una y otra vez', 'Cuando una canción te atrapa, no la sueltas'] : art[0]?.[1] > pu * .3 ? ['Fan de corazón', 'Un artista se llevó casi todo tu año'] : ['Oído inquieto', 'Mezclas lo de siempre con cosas nuevas'];
    return { ano, min: Math.floor(suma(seg.map(y => y[1])) / 60), dias: seg.filter(y => y[1] >= 60).length, can: can.slice(0, 5), art: art.slice(0, 5), distintas: can.length, perfil, entrenos: x.length, kilos: Math.round(suma(s.map(y => y.peso * y.reps))), ej: cuantos(s.map(y => [y.ej, y.ej, 1]))[0]?.[0], comida: Object.keys(c.dias).filter(d => va(d) && Object.keys(c.dias[d] || {}).length).length, noches: no.length, sueno: no.length ? Math.round(suma(no.map(minNoche)) / no.length) : 0, foco: suma(v.focos.filter(f => va(f.dia)).map(f => f.min)) };
}
const G = t => `<h2 class="g">${t}</h2>`, P = t => `<p>${t}</p>`, N = n => `<strong class="g n">${n.toLocaleString('es-PE')}</strong>`, T = (l, de) => `<ol>${l.map((x, i) => `<li><b>${i + de}</b><span class="una no">${e(x)}</span></li>`).join('')}</ol>`, hm = m => `${Math.floor(m / 60)} h ${m % 60} min`;
function laminas(d) {
    const l = [['#12b94b', '#062e17', '#b9ff5c', G(`Tu ${d.ano}`) + G('en Mendofy') + P('Un repaso de lo que escuchaste y lograste. Toca para seguir.')]];
    if (usa('musica') && d.min) {
        l.push(['#ff4e8b', '#3a0732', '#ffc24a', P('Escuchaste') + N(d.min) + G(d.min === 1 ? 'minuto' : 'minutos') + P(d.dias === 1 ? 'en un día con música.' : `repartidos en ${d.dias} días con música.`)]);
        if (d.art[0]) l.push(['#ff8a2b', '#3b1204', '#ffe27a', P('Tu artista del año') + `<span class="fo re">${foto(d.art[0][0].miniatura, 'music', 220)}</span><h3 class="no">${e(d.art[0][0].artista)}</h3>` + T(d.art.slice(1).map(x => x[0].artista), 2)]);
        if (d.can[0]) l.push(['#9b5cff', '#1d0744', '#ff7ad9', P('La canción que más pusiste') + `<span class="fo">${foto(d.can[0][0].miniatura, 'music', 220)}</span><h3 class="no">${e(d.can[0][0].titulo)}</h3><p class="no">${e(d.can[0][0].artista)} · ${d.can[0][1]}</p>`]);
        if (d.can.length > 2) l.push(['#00b8a9', '#03302f', '#d6ff6b', G(`Tus ${d.can.length}`) + T(d.can.map(x => x[0].titulo), 1)]);
        l.push(['#c9b21a', '#3b3a05', '#ff8a2b', P('Tu forma de escuchar') + G(d.perfil[0]) + P(d.perfil[1])]);
    }
    if (usa('gym') && d.entrenos) l.push(['#2bb4ff', '#041f36', '#9bf6ff', P('En el gym levantaste') + N(d.kilos) + G('kilos') + P(d.entrenos === 1 ? 'en un entreno.' : `en ${d.entrenos} entrenos.`) + (D.cat[d.ej] ? P(`Tu favorito: ${e(D.cat[d.ej].nombre)}`) : '')]);
    if (usa('comida') && d.comida) l.push(['#ffb01f', '#3a2300', '#ff5e3a', N(d.comida) + G(d.comida === 1 ? 'día cuidando lo que comes' : 'días cuidando lo que comes')]);
    if (d.noches || d.foco) l.push(['#7b6cff', '#0d0a33', '#ff9cb8', (d.noches ? P('Dormiste en promedio') + G(hm(d.sueno)) : '') + (d.foco ? P('Y te concentraste') + G(hm(d.foco)) : '')]);
    l.push(['#12b94b', '#041a0e', '#67e8ff', G('Ese fue') + G(`tu ${d.ano}`) + P('Guárdalo o mándaselo a tus amigos.') + `<button class="b todo" data-w="comparte">${ic('share_2')}<span>Compartir</span></button>`]);
    return l;
}
async function imagen(d) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 300, 1920); f.addColorStop(0, '#12b94b'); f.addColorStop(1, '#041a0e'); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    const w = (t, y, s, a = 1, p = 700) => { g.globalAlpha = a; g.fillStyle = '#fff'; g.font = `${p} ${s}px Inter, sans-serif`; let x = I.tr(t); while (g.measureText(x).width > 900 && x.length > 4) x = x.slice(0, -2).trimEnd() + '…'; g.fillText(x, 90, y); g.globalAlpha = 1; };
    w('Mendofy', 160, 52); w(`Mi ${d.ano}`, 330, 150, 1, 800); let y = 500; const par = (t, v) => { w(t, y, 38, .8, 500); w(v, y + 84, 78, 1, 800); y += 190; };
    if (d.min) par('Minutos de música', d.min.toLocaleString('es-PE')); if (d.art[0]) par('Mi artista', d.art[0][0].artista); if (d.can[0]) par('Mi canción', d.can[0][0].titulo); if (d.entrenos) par('Kilos levantados', d.kilos.toLocaleString('es-PE')); if (d.noches) par('Sueño por noche', hm(d.sueno)); if (d.foco) par('Tiempo de enfoque', hm(d.foco));
    const b = await new Promise(r => c.toBlob(r, 'image/png')), n = `mendofy-${d.ano}.png`, a = new File([b], n, { type: 'image/png' });
    if (navigator.canShare?.({ files: [a] })) await navigator.share({ files: [a] }).catch(() => { }); else { const q = document.createElement('a'); q.href = URL.createObjectURL(b); q.download = n; q.click(); setTimeout(() => URL.revokeObjectURL(q.href), 9e3); }
}
export function abre() {
    const d = anual(anoDe(), S), l = laminas(d), c = document.createElement('dialog'); let i = 0; c.id = 'wra'; c.setAttribute('aria-label', `Mendofy Wrapped ${d.ano}`); document.body.append(c);
    const pon = n => { if (n >= l.length || n < 0) return; i = n; const [a, b, k, h] = l[i]; c.style.cssText = `--a:${a};--b:${b};--k:${k}`; c.innerHTML = `<div class="ba" aria-hidden="true">${l.map((_, j) => `<i class="${j < i ? 'ya' : j === i ? 'va' : ''}"><b></b></i>`).join('')}</div><button type="button" class="ic vid x" data-w="cierra" aria-label="Cerrar">${ic('x')}</button><section aria-live="polite">${h}</section>`; I.traducir(c); };
    c.addEventListener('animationend', x => { if (x.target.matches('.va b')) pon(i + 1); }); c.addEventListener('close', () => c.remove());
    c.addEventListener('click', x => { const w = x.target.closest('[data-w]')?.dataset.w; if (w === 'cierra') return c.close(); if (w === 'comparte') return imagen(d); pon(x.clientX < innerWidth * .33 ? i - 1 : i + 1); });
    c.addEventListener('keydown', x => { if (x.key === 'ArrowRight') pon(i + 1); if (x.key === 'ArrowLeft') pon(i - 1); }); pon(0); c.showModal();
}
