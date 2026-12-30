// Las piezas de la app de Android (Piezas.kt) hechas en HTML. Todo texto que viene de fuera pasa por e().
import { tr, actual } from './idioma.js'; import { S } from './estado.js'; import { COLORES } from './tres.js'; import { K, cos, lienzo } from './cosmeticos.js'; import { R as Red } from './red.js';
export const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const D = { al: [], prod: [], ej: [], cat: {}, app: {}, listas: [], recetas: [], cuerpo: [], yt: {} };
export const cat = id => D.cat[id] || S.gym.propios.find(x => x.id === id) || { id, nombre: String(id).replace(/_/g, ' '), musculos: [], equipo: '', tipo: 'peso' };
export const ic = (n, w) => `<svg class="i${w ? ' x' : ''}" ${w ? `style="--w:${w}px"` : ''} aria-hidden="true"><use href="iconos.svg#${n}"/></svg>`;
const da = (a, v) => !a ? '' : `data-a="${a}" data-v="${e(v)}"`;
/** Botón: a = acción, v = valor. */
export const bt = (txt, a, v = '', c = 'b', mas = '') => `<button type="${a ? 'button' : 'submit'}" class="${c}" ${da(a, v)} ${mas}>${txt}</button>`;
export const bi = (icono, desc, a, v = '', c = '') => `<button type="button" class="ic ${c}" ${da(a, v)} aria-label="${e(desc)}">${ic(icono)}</button>`;
export const pa = (txt, si, a, v = '') => `<button type="button" class="pa ${si ? 'on' : ''}" aria-pressed="${!!si}" ${da(a, v)}>${txt}</button>`;
export const pas = (l, si, a) => `<div class="des">${l.map(([k, n]) => pa(n, si(k), a, k)).join('')}</div>`;
// Cabeceras como en el celular: franjas del color de la app, su palabra enorme detrás y la loseta con el icono.

const GU = { Hoy: 'hoy', 'Música': 'musica', Comida: 'comida', Gym: 'gym', Perfil: 'perfil', Amigos: 'amigos', Personalizar: 'personalizar' }, conGuia = t => GU[t] ? bi('info', 'Cómo funciona', 'info', GU[t]) : '';
export const cab = (t, der = '', tal) => `<header class="cab"><h1 class="hm crece ${tal ? 'tal' : ''}">${e(t)}</h1>${conGuia(t)}${der}</header>`;
export const atras = (t, der = '', tal) => `<header class="cab">${bi('chevron_left', 'Volver', 'volver', '', 'chev')}<h1 class="hm crece ${tal ? 'tal' : ''}">${e(t)}</h1>${conGuia(t)}${der}</header>`;
/* Listas largas: se ven las primeras y un botón abre o cierra el resto. No se corta por uno o dos. */
export const cortada = (k, l, n = 6) => U.ab?.[k] || l.length <= n + 2 ? l : l.slice(0, n);
export const verMas = (k, total, n = 6) => total <= n + 2 ? '' : `<button type="button" class="b s todo" style="grid-column:1/-1" id="vm-${k}" aria-expanded="${!!U.ab?.[k]}" ${da('verMas', k)}>${U.ab?.[k] ? tr('Ver menos') : `${tr('Ver más')} (${total - n})`}</button>`;
export const corta = (k, l, n) => cortada(k, l, n).join('') + verMas(k, l.length, n);
export const sec = (t, enlace, a, v) => `<div class="sec"><h2 class="tl">${t}</h2>${enlace ? `<button class="lm" ${da(a, v)}>${enlace}</button>` : ''}</div>`;
export const t = (dentro, a, v, c = '', st = '') => a ? `<button class="t ${c}" ${da(a, v)} style="${st}">${dentro}</button>` : `<div class="t ${c}" style="${st}">${dentro}</div>`;
export const vistas = (l, act, a) => `<div class="vis${l.length > 4 ? ' larga' : ''}" role="tablist" style="--n:${l.length};--i:${Math.max(0, l.findIndex(x => x[0] === act))}"><i></i>${l.map(([k, n]) => `<button role="tab" class="${k === act ? 'on' : ''}" aria-selected="${k === act}" ${da(a, k)}>${n}</button>`).join('')}</div>`;
export const accesos = l => `<div class="acc">${l.map(([i, n, a, v]) => `<button class="ac" ${da(a, v ?? '')}>${ic(i)}<span class="una">${n}</span></button>`).join('')}</div>`;
export const fila = (i, n, sub, a, v, k = 'var(--ac)') => `<button class="fila" ${da(a, v)}><span class="cua" style="--k:${k}">${ic(i)}</span><span class="crece"><span class="tm" style="display:block">${n}</span>${sub ? `<span class="bs sub">${sub}</span>` : ''}</span><span class="chv">${ic('chevron_right', 17)}</span></button>`;
export const chev = '<span class="chv">' + ic('chevron_right', 17) + '</span>';
const lim = x => Math.min(1, Math.max(0, x || 0));
export const bar = (x, col, c = '') => `<div class="bar ${c}" ${col ? `style="--k:${col}"` : ''}><i style="width:${lim(x) * 100}%;${lim(x) ? '' : 'min-width:0'}"></i></div>`;
/** Anillo de tubo: pista con sombra, arco con luz arriba y lomo brillante. */
export function aro(x, dentro, w = 54, g = 6, col = 'var(--ac)') {
    const r = (w - g) / 2, L = 2 * Math.PI * r, k = lim(x), q = `cx="${w / 2}" cy="${w / 2}" r="${r}" fill="none" stroke-width="${g}"`;
    return `<div class="aro" style="width:${w}px;height:${w}px"><svg class="a" viewBox="0 0 ${w} ${w}" aria-hidden="true"><circle ${q} style="stroke:var(--tar2)"/>${k > .004 ? `<circle class="v" ${q} style="stroke:${col};transform:rotate(-90deg);transform-origin:center" stroke-dasharray="${L * k} 9999" stroke-linecap="round"/>` : ''}</svg><div>${dentro}</div></div>`;
}
export const macro = (n, v, m, col) => `<div class="mac"><span class="bs sub">${n}</span>${bar(m > 0 ? v / m : 0, col, 'm')}<span class="ls num tal">${Math.round(v)} / ${Math.round(m)} g</span></div>`;
export const uno = x => Math.abs(x - Math.round(x)) < .05 ? String(Math.round(x)) : (+x).toFixed(1);
export const foto = (u, icono = 'music', w = 50) => /^https:\/\//.test(u || '') ? `<img class="car" style="--w:${w}px" src="${e(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="car" style="--w:${w}px">${ic(icono)}</div>`;
export const mosaico = (l, w = 128, icono = 'list_music') => { const f = [...new Set(l.filter(u => /^https:/.test(u || '')))].slice(0, 4); return f.length < 4 ? foto(f[0], icono, w) : `<div class="mos" style="--w:${w}px">${f.map(u => `<img src="${e(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</div>`; };
export const vacio = (tx, s = '', i = 'sparkles') => `<div class="vac">${ic(i, 38)}<h3 class="tl">${tx}</h3>${s ? `<p class="sub">${s}</p>` : ''}</div>`;
export const campo = (n, id, v = '', tipo = 'text', mas = '') => `<label class="c"><input id="${id}" type="${tipo}" value="${e(v)}" ${tipo === 'number' ? 'inputmode="decimal" step="any"' : ''} ${mas}><span>${n}</span></label>`;
export const busca = (id, v, ph, icono = 'search', mas = '') => `<label class="bus">${ic(icono, 18)}<input id="${id}" type="search" value="${e(v)}" placeholder="${e(ph)}" aria-label="${e(ph)}" autocomplete="off" ${mas}></label>`;
export const elige = (n, id, l, v) => `<label class="c e"><select id="${id}">${l.map(([k, x]) => `<option value="${e(k)}" ${String(k) === String(v) ? 'selected' : ''}>${e(tr(x))}</option>`).join('')}</select><span>${n}</span></label>`;
export const interruptor = (n, sub, si, a, v = '') => `<button class="fila" role="switch" aria-checked="${!!si}" ${da(a, v)}><span class="crece"><span class="tm" style="display:block">${n}</span>${sub ? `<span class="bs sub">${sub}</span>` : ''}</span><span class="inter"></span></button>`;
export const paso = (n, v, a, menos, mas) => `<div class="paso"><span class="bs sub">${n}</span><div class="f">${bi('minus', 'Menos', a, menos)}<b class="tl num tal">${v}</b>${bi('plus', 'Más', a, mas)}</div></div>`;
export const dato = (n, v) => `<div class="crece"><p class="bs sub">${n}</p><p class="tl num tal">${v}</p></div>`;
/** Columnas que se tocan; [meta] dibuja la línea punteada. */
export function columnas(id, l, col, unidad, meta) { const top = Math.max(1, meta || 0, ...l.map(x => x[1])) * 1.04, s = Math.min(U.col[id] ?? l.length - 1, l.length - 1); return `<p class="tm num tal" style="margin-bottom:12px">${e(l[s][0])}: ${uno(l[s][1])} ${tr(unidad)}</p><div class="colu" style="--k:${col}">${meta ? `<hr style="bottom:${meta / top * 120 + 22}px">` : ''}${l.map(([n, v], i) => `<button class="${i === s ? 'on' : ''}" data-a="colu" data-v="${id},${i}" aria-label="${e(n)} ${uno(v)}"><i style="height:${v / top * 120}px"></i><span class="ls sub tal">${e(n)}</span></button>`).join('')}</div>`; }
export const U = { col: {} };
export function linea(l, col) { if (l.length < 2) return ''; const a = Math.min(...l), b = Math.max(...l), p = l.map((v, i) => [4 + i / (l.length - 1) * 292, b > a ? 100 - (v - a) / (b - a) * 90 : 55]); return `<svg viewBox="0 0 300 110" style="width:100%;height:110px;overflow:visible" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p.map(x => x.join()).join(' ')}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${p.map(x => `<path d="M${x[0]} ${x[1]}h.01" stroke="${col}" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`; }
export const hm = m => { const h = Math.floor(m / 60), q = Math.round(m % 60); return h ? q ? `${h} h ${q} min` : `${h} h` : `${q} min`; };
export const hm24 = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;
export const reloj = m => new Date(2024, 0, 1, Math.floor(m / 60) % 24, Math.round(m) % 60).toLocaleTimeString(actual === 'es' ? 'es-PE' : actual, { hour: 'numeric', minute: '2-digit' });
// Minerales: imagen ya renderizada en listas, en 3D si son grandes.
export const gema = (m, w = 44, clave) => { const id = m.id || m; return w >= 58 ? `<canvas data-3="mineral" data-m="${id}" ${clave ? `data-k="${clave}"` : ''} style="width:${w}px;height:${w}px;flex:none;cursor:grab" role="img" aria-label="${e(m.n || id)}"></canvas>` : `<img class="gema" src="min/${id.toLowerCase()}.webp" width="${w}" height="${w}" style="width:${w}px;height:${w}px" alt="" loading="lazy" decoding="async">`; };
const hex = c => { const p = hex.p ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true }); p.fillStyle = '#000'; p.fillStyle = c.replace(/var\((--[\w-]+)\)/g, (_, k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim()); p.fillRect(0, 0, 1, 1); return '#' + [...p.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''); };
export const esfera = (v, cols, w, dentro = '', clave = 'esfera', mas = '') => `<div class="esf" style="--w:${w}px"><canvas data-3="esfera" data-k="${clave}" data-v="${v}" data-c="${(cols.length ? cols : ['var(--cp)']).map(hex).join()}" ${mas}></canvas><div>${dentro}</div></div>`;
let est; export const estrellas = () => est ||= `<svg class="es" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Array.from({ length: 70 }, (_, i) => { const a = k => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }; return `<circle cx="${a(1) * 300}" cy="${a(2) * 260}" r="${.35 + a(3) * .8}" fill="#fff" opacity="${.25 + a(4) * .6}"/>`; }).join('')}</svg>`;
export const cielo = (x, a, v) => a ? `<button class="cie toca" ${da(a, v)}>${estrellas()}${x}</button>` : `<section class="cie">${estrellas()}${x}</section>`;
const mz = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k))})`;
/** Colores de una tarjeta de perfil: las de siempre o una de la tienda. */
export const fondoDe = n => { const f = D.app.fondos?.[+n], k = !f && K.por['fondo:' + n]; if (!k?.c) return f || D.app.fondos?.[0] || ['#1d976c', '#0b3d2e']; const [a, b, c] = k.c; return k.e === 'dia' ? [mz(b, a, .35), mz(c, b, .35)] : [mz(c, a, .45), mz(c, c, 0), mz(c, b, .3)]; };
/** Foto redonda con su marco: los de color de siempre o uno dibujado de la tienda. */
export function conMarco(clave, w, dentro, vivo) { const k = cos('marco', clave), v = !k && (D.app.marcos?.[clave] || (COLORES[clave] ? [COLORES[clave][3], '#ffffff', COLORES[clave][3]] : null)); return `<span class="cmar" style="--w:${w}px;padding:${w * (k ? .105 : .07)}px">${k ? lienzo('marco', clave, '', vivo && w >= 64) : v ? `<i style="background:conic-gradient(${[...v, v[0]]})"></i>` : ''}<span>${dentro}</span></span>`; }
/** Mi foto, mi mineral o mi inicial, para meter dentro de un marco de [w]. */
export const inicial = w => { const a = S.ajustes; return `<span class="ava tal" style="--w:100%;font-size:${w * .42}px;background:linear-gradient(135deg,${fondoDe(a.fondoPerfil || 0)})">${/^data:image\/(jpeg|webp);/.test(a.fotoWeb || '') ? `<img src="${e(a.fotoWeb)}" alt="">` : COLORES[a.avatar] ? gema(a.avatar, Math.min(57, w * .55)) : e((a.nombre || '').trim().slice(0, 1).toUpperCase() || 'M')}</span>`; };
export const avatar = w => conMarco(S.vida.marco || (Red.dueno ? 'CREADOR' : ''), w, inicial(w * .86), true);
const sonidos = {}; /** Sonidos al moverse por la app: el paquete elegido, o uno distinto para cada momento. */
export const PAQUETES = { suave: 'Suave', madera: 'Madera', cristal: 'Cristal', agua: 'Gotas', teclado: 'Teclado', lofi: 'Lo-fi', arcade: 'Recreativa', consola: 'Consola', rol: 'Aventura', espacio: 'Espacio' }, EFECTOS = { pestana: 'Cambiar de app', vista: 'Cambiar de pestaña', abrir: 'Abrir', volver: 'Volver', toque: 'Botones', interruptor: 'Interruptores', registro: 'Al anotar algo', logro: 'Logros y rangos', aviso: 'Mensajes', regalo: 'Regalos y minerales' };
/** [D.sono] dice cuándo sonó algo por última vez: un botón que ya suena no suma el toque. */
const oye = (n, v) => { const x = sonidos[n] ||= new Audio(`son/${n}.mp3`); D.sono = performance.now(); x.volume = Math.min(1, v * (D.vol ?? 1)); x.currentTime = 0; x.play().catch(() => { }); };
export function efecto(q, de) { const a = S.ajustes; if (!a.sonidos && !de) return; const k = de || a.efectos?.[q] || a.paquete; if (k !== 'no') oye(`${PAQUETES[k] || K.por['paquete:' + k] ? k : 'suave'}_${q}`, a.volSonidos); }
const MOMENTO = { toque: 'toque', interruptor: 'interruptor', cristal: 'vista', abrir: 'abrir', burbuja: 'aviso', registro: 'registro', logro: 'logro', rango: 'logro', gema: 'regalo', listo: 'aviso' };
/** Lo que imita algo real (fuego, campana, pico) no cambia con el paquete. */
export function suena(n, vol = .35) { if (!S.ajustes.sonidos) return; MOMENTO[n] ? efecto(MOMENTO[n]) : oye('s_' + n, vol); }
