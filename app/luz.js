// Luz que comparten el estreno de los planes, los logros y los regalos. Espejo de Estreno.kt.
const { sin, cos, exp, min, max, random, round, PI } = Math;
export const tramo = (t, a, b) => max(0, min(1, (t - a) / (b - a))), suave = x => x * x * (3 - 2 * x), frena = x => 1 - (1 - x) ** 4;
export const quieto = S => S.ajustes.animaciones === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
const alfa = (h, a) => h + round(a * 255).toString(16).padStart(2, '0');
/** Resplandor horneado una vez: moverlo o estirarlo cuesta un drawImage. */
export function resplandor(a, b = a) { const v = document.createElement('canvas'); v.width = v.height = 256; const c = v.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, a, .62], [.33, b, .24], [.66, b, .07], [1, b, 0]].forEach(([p, h, o]) => g.addColorStop(p, alfa(h, o))); c.fillStyle = g; c.fillRect(0, 0, 256, 256); return v; }
export const brillo = (c, v, x, y, rx, ry, a) => { if (a > .004 && rx > 0 && ry > 0) { c.globalAlpha = min(1, a); c.drawImage(v, x - rx, y - ry, rx * 2, ry * 2); } };
export const aro = (c, x, y, t, r, col) => { if (t <= 0 || t >= 1) return; c.globalAlpha = .55 * (1 - t) ** 2; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * (1 - (1 - t) ** 4), 0, 7); c.stroke(); };
export const motas = n => Array.from({ length: n }, () => [0, 0, 0, 0, 0].map(random));
/** Polvo de luz: sale despacio, frena y se queda flotando. */
export function polvo(c, l, x, y, t, u, col, queda = .3) { if (t <= 0) return; const sale = 1 - exp(-t * 2.2);
    for (const q of l) { const a = q[0] * 2 * PI + t * .05 * (q[2] - .5), r = u * (.22 + .75 * q[1]) * sale, k = q[3] * q[3], vida = queda + (1 - queda) * exp(-t * (.5 + q[2])); c.globalAlpha = max(0, min(1, vida * (.6 + .4 * sin(t * (1 + q[4] * 2) + q[0] * 40)) * (.35 + .65 * k))); c.fillStyle = k > .5 ? '#fff' : col; c.beginPath(); c.arc(x + cos(a) * r, y + sin(a) * r * .9 + sin(t * .35 + q[4] * 6) * u * .018, u * (.0016 + .0055 * k), 0, 7); c.fill(); } }
/** Corre [f](c, segundos, ancho, alto) en cada cuadro mientras el lienzo siga en la página. */
export function escena(cv, f, desde = 0, parado = false) { const c = cv.getContext('2d'), z = { s: desde }; let ant = 0;
    const cuadro = x => { if (!cv.isConnected) return; z.s += ant ? min(.05, (x - ant) / 1000) : 0; ant = x; const k = min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== round(w * k) || cv.height !== round(h * k)) { cv.width = round(w * k); cv.height = round(h * k); } c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h); f(c, z.s, w, h); if (!parado) requestAnimationFrame(cuadro); };
    requestAnimationFrame(cuadro); return z; }
/** Un color casi negro, como el de la netherita, se aclara para que su luz se vea. */
const viva = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return v[0] * .3 + v[1] * .59 + v[2] * .11 > 95 ? h : '#' + v.map(x => round((x + 255) / 2).toString(16).padStart(2, '0')).join(''); };
/** Golpe de luz con polvo alrededor de un punto: lo usan logros y regalos. [donde] da [x, y]; [golpe] es el segundo en que revienta. */
export function festejo(cv, color, donde, golpe = .22, parado = false) { color = viva(color); const luz = resplandor(color), blanca = resplandor('#ffffff'), l = motas(60);
    return escena(cv, (c, s, w, h) => { const [x, y] = donde(), u = min(w, h, 620), d = s - golpe, g = d > 0 ? exp(-d * 2.6) : 0, q = suave(tramo(s, 0, .7)); brillo(c, luz, x, y, u * .85 * q, u * .8 * q, .75 + .25 * g); brillo(c, blanca, x, y, u * .5, u * .5, .7 * g); brillo(c, blanca, x, y, u * .9 * q, u * .008, 1.3 * g); aro(c, x, y, d / 1.4, u * .95, color); polvo(c, l, x, y, d, u, color); }, parado ? 9 : 0, parado); }
/** Centro de [x] en la página sin contar la animación con que entra. */
export const sitio = x => { let y = x.offsetHeight / 2; for (let k = x; k; k = k.offsetParent) y += k.offsetTop; return [innerWidth / 2, y]; };
