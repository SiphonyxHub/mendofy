// Temas del reproductor: los mismos doce de la app, dibujados en un lienzo. Solo se mueven mientras suena.
const PI2 = Math.PI * 2, sin = Math.sin, cos = Math.cos, frac = x => x - Math.floor(x), az = (i, k) => frac(sin(i * 127.1 + k * 311.7) * 43758.547);
const h2 = c => [c >> 16 & 255, c >> 8 & 255, c & 255], C = (c, a = 1) => `rgba(${h2(c)},${a})`, mz = (a, b, t, o = 1) => { const x = h2(a), y = h2(b); return `rgba(${x.map((v, i) => Math.round(v + (y[i] - v) * t))},${o})`; };
/** clave, nombre, detalle, oscuro, acento, fondo */
export const ESCENAS = [['', 'Clásico', 'Los colores de tu tema y la carátula', 1, 0x3BE86B, [0x101418, 0]], ['cerezos', 'Noche de cerezos', 'Anime: luna grande y pétalos', 1, 0xFF9CC2, [0x150C2E, 0x3A1D57, 0x8C3F70]], ['verano', 'Cielo de verano', 'Anime: nubes altas y sol', 0, 0x0B5FC4, [0x3E9BF0, 0xA9DCFF, 0xFFF3DA]], ['vineta', 'Viñeta', 'Manga en tinta con líneas de acción', 0, 0xD01F2E, [0xF7F5F0, 0xE9E6DE]], ['cabina', 'Cabina', 'Anime de robots: pantalla de piloto', 1, 0xFFA531, [0x160E08, 0x0A0705]], ['mazmorra', 'Mazmorra', 'Rol de 8 bits: ladrillos y antorchas', 1, 0xFFC24A, [0x17131F, 0x0A080F]], ['recreativa', 'Recreativa', 'Máquina de los 80 con líneas de tubo', 1, 0x47F5D2, [0x05030F, 0x0B0820]], ['portatil', 'Portátil', 'Pantalla verde de consola de bolsillo', 0, 0x2C3A1C, [0xC9D3A4, 0xB3C088]], ['neon', 'Carretera neón', 'Carreras: sol retro y horizonte', 1, 0xFF5FB0, [0x10052B, 0x3C0B5E, 0xE0468F]], ['salto', 'Hiperespacio', 'Naves: las estrellas pasan volando', 1, 0x7CC8FF, [0x030612, 0]], ['lluvia', 'Lluvia en la ventana', 'Lo-fi: ciudad borrosa de noche', 1, 0xFFC98A, [0x101A2C, 0x0A0F1B]], ['casete', 'Casete', 'Los 70: franjas cálidas y carretes', 0, 0xB5432A, [0xF1DDB8, 0xE6C692]]]
    .map(([id, n, d, oscuro, ac, fondo]) => ({ id, n, d, oscuro: !!oscuro, ac: '#' + ac.toString(16).padStart(6, '0'), k: ac, fondo }));
export const escena = id => ESCENAS.find(x => x.id === id) || ESCENAS[0];
const BICHO = [['00111100', '01111110', '11011011', '11111111', '10111101', '00100100', '01000010'], ['10000001', '01011010', '01111110', '11011011', '11111111', '01100110', '11000011']];

export function dibuja(g, w, h, e, t) {
    const u = w / 390, a = e.k, F = (c, x, y, an, al) => { g.fillStyle = c; g.fillRect(x, y, an, al); }, O = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, PI2); g.fill(); };
    const L = (c, x, y, x2, y2, gr) => { g.strokeStyle = c; g.lineWidth = gr; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }, halo = (x, y, r, ...c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); O(q, x, y, r); };
    const V = (y, y2, ...c) => { const q = g.createLinearGradient(0, y, 0, y2); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; }, gira = (gr, x, y, f) => { g.save(); g.translate(x, y); g.rotate(gr * Math.PI / 180); f(); g.restore(); };
    g.lineCap = 'butt'; F(V(0, h, ...e.fondo.map(c => C(c))), 0, 0, w, h);
    ({
        cerezos() {
            const x0 = w * .74, y0 = h * .17; halo(x0, y0, w * .62, 'rgba(255,227,241,.4)', 'rgba(255,227,241,0)'); O('#fff1f6', x0, y0, w * .19); O(C(0xC77DA6, .13), x0 - w * .06, y0 + w * .03, w * .045); O(C(0xC77DA6, .1), x0 + w * .07, y0 - w * .05, w * .03);
            for (let i = 0; i < 41; i++) O(`rgba(255,255,255,${.25 + .35 * az(i, 3) * (.6 + .4 * sin(t * 1.5 + i))})`, az(i, 1) * w, az(i, 2) * h * .5, (.6 + az(i, 4)) * u);
            g.fillStyle = '#1b0f24'; g.beginPath(); g.moveTo(-10, h * .1); g.bezierCurveTo(w * .2, h * .06, w * .32, h * .15, w * .56, h * .09); g.lineTo(w * .56, h * .092); g.bezierCurveTo(w * .34, h * .165, w * .2, h * .085, -10, h * .135); g.fill();
            for (let i = 0; i < 35; i++) { const q = i / 34; O(mz(0xFFB9D6, 0xE77FAF, az(i, 7), .92), w * q * .58, h * (.105 + .03 * sin(q * 7)) + (az(i, 9) - .5) * 46 * u + sin(t + i) * 1.4 * u, (7 + 8 * az(i, 8)) * u); }
            for (let i = 0; i < 26; i++) { const v = .035 + .05 * az(i, 1), y = frac(az(i, 2) + t * v) * 1.1 - .05, x = frac(az(i, 3) + t * v * .5) * 1.2 - .1 + .03 * sin(t * 1.3 + i); gira(t * 120 * (az(i, 5) - .5) + i * 40, x * w, y * h, () => { g.fillStyle = C(0xFFC4DC, .55 + .4 * az(i, 6)); g.beginPath(); g.ellipse(5 * u, 3 * u, (4.5 + 2.5 * az(i, 4)) * u, 3 * u, 0, 0, PI2); g.fill(); }); }
        },
        verano() {
            halo(w * .82, h * .1, w * .5, 'rgba(255,255,255,.8)', 'rgba(255,255,255,0)'); O('#fff', w * .82, h * .1, w * .07);
            const nube = (cx, cy, k, al, n) => { g.globalAlpha = al; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 12; i++) { const q = i / 11, z = sin(q * Math.PI), x = cx + (q - .5) * w * .62 * k, y = cy - z * w * .2 * k * (.4 + .6 * az(i, n + 1)), r = (.085 + .075 * z * az(i, n)) * w * k; g.moveTo(x + r, y); g.arc(x, y, r, 0, PI2); } g.fill(); g.globalAlpha = 1; };
            nube((frac(.1 + t * .004) * 1.8 - .4) * w, h * .24, .7, .55, 3); nube((frac(.62 + t * .007) * 1.9 - .45) * w, h * .46, 1.1, .72, 11); nube((frac(.3 + t * .011) * 2.1 - .55) * w, h * .92, 1.7, .9, 23);
            g.strokeStyle = C(0x2A4C74, .6); g.lineWidth = 1.8 * u; for (let i = 0; i < 5; i++) { const x = (frac(az(i, 3) + t * .02) * 1.2 - .1) * w, y = h * (.14 + .05 * i), q = sin(t * 6 + i) * 3 * u; g.beginPath(); g.moveTo(x - 9 * u, y + q); g.quadraticCurveTo(x - 4 * u, y - 4 * u, x, y); g.quadraticCurveTo(x + 4 * u, y - 4 * u, x + 9 * u, y + q); g.stroke(); }
        },
        vineta() {
            const x0 = w / 2, y0 = h * .38, k = Math.floor(t * 8), R = Math.max(w, h); g.fillStyle = C(0x15161A, .78);
            for (let i = 0; i < 70; i++) { const q = (i + az(i + k * 7, 1) * .7) / 70 * PI2, r = Math.min(w, h * .6) * (.62 + .22 * az(i + k * 3, 2)), an = .008 + .016 * az(i, 5); g.beginPath(); g.moveTo(x0 + cos(q) * r, y0 + sin(q) * r); g.lineTo(x0 + cos(q - an) * R, y0 + sin(q - an) * R); g.lineTo(x0 + cos(q + an) * R, y0 + sin(q + an) * R); g.fill(); }
            const p = 9 * u; for (let y = h, f = 0; y > h * .72; y -= p * .86, f++) for (let x = f % 2 ? p / 2 : 0; x < w; x += p) O(C(0x15161A, .2), x, y, p * .46 * (y - h * .72) / (h * .28));
        },
        cabina() {
            const x0 = w / 2, y0 = h * .38; for (let i = 0; i < 10; i++) L(C(a, .07), 0, h * i / 9, w, h * i / 9, u); for (let i = 0; i < 7; i++) L(C(a, .07), w * i / 6, 0, w * i / 6, h, u);
            const m = Math.min(w, h * .6); gira(t * 14, x0, y0, () => { g.strokeStyle = C(a, .55); g.lineWidth = 2.2 * u; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, m * .54, i * PI2 / 3, i * PI2 / 3 + 1.117); g.stroke(); } });
            gira(-t * 22, x0, y0, () => { for (let i = 0; i < 24; i++) { const q = i / 24 * PI2; L(C(a, i % 6 ? .3 : .9), cos(q) * m * .585, sin(q) * m * .585, cos(q) * m * .605, sin(q) * m * .605, 2 * u); } });
            const b = h * (.38 + .34 * sin(t * .7)); F(V(b - 40 * u, b + 40 * u, C(a, 0), C(a, .12), C(a, 0)), 0, b - 40 * u, w, 80 * u);
            for (let l = 0; l < 2; l++) for (let i = 0; i < 14; i++) { const v = (.25 + .75 * az(i + Math.floor(t * 3) * 13, l)) * 26 * u; F(C(a, .5), l ? w - 6 * u - v : 6 * u, h * .16 + i * 9 * u, v, 3 * u); }
        },
        mazmorra() {
            const an = w / Math.max(6, Math.round(w / 70)), al = an * .46; for (let y = 0, f = 0; y < h; y += al, f++) for (let x = f % 2 ? -an / 2 : 0, n = 0; x < w; x += an, n++) { F(mz(0x2B2436, 0x3A3148, az(f * 31 + n, 2)), x + 2, y + 2, an - 4, al - 4); F('rgba(255,255,255,.05)', x + 2, y + 2, an - 4, 3); }
            const q = 5 * Math.min(u, 1.6), k = Math.floor(t * 8); for (let l = 0; l < 2; l++) { const x = l ? w * .915 : w * .085, y = h * .16, v = 1 + .07 * sin(t * 11 + l * 2) + .05 * sin(t * 17 + l); halo(x, y, Math.min(w, h) * .55 * v, 'rgba(255,154,46,.6)', 'rgba(255,106,0,.2)', 'rgba(255,106,0,0)'); F('#6b4527', x - q, y + q * 2, q * 2, q * 7); for (let i = 0; i < 16; i++) { const fx = i % 4 - 2, fy = i >> 2, me = fx === -1 || fx === 0; if ((fy > 0 || me) && az(i + k * 16, l + 3) > .18) F(fy >= 2 && me ? '#fff0a8' : fy >= 1 ? '#ffb52e' : '#ff6a1f', x + fx * q, y - q * 2 + fy * q, q, q); } }
            F(V(h * .45, h, 'rgba(10,8,15,0)', 'rgba(10,8,15,.88)'), 0, h * .45, w, h);
        },
        recreativa() {
            const q = 3 * Math.min(u, 2), k = Math.floor(t * 2), dx = (Math.abs(k % 12 - 6) - 3) * 6 * u; for (let i = 0; i < 60; i++) F(`rgba(255,255,255,${.2 + .6 * az(i, 4)})`, Math.floor(az(i, 1) * w / q) * q, frac(az(i, 3) + t * (.03 + .12 * az(i, 2))) * h, q * .8, q * .8);
            for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) BICHO[f].forEach((s, y) => [...(y === 6 && k % 2 ? s.replace(/./g, c => 1 - c).replace(/^.|.$/g, '0') : s)].forEach((c, x) => +c && F(C(f ? 0x47F5D2 : 0xFF5FA8, .85), w * (.12 + .152 * i) + dx + (x - 4) * q, h * (.105 + .045 * f) + y * q, q, q)));
            for (let y = 0; y < h; y += 3.6) F('rgba(0,0,0,.22)', 0, y, w, 1.4); const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) * .55); r.addColorStop(0, 'transparent'); r.addColorStop(1, 'rgba(0,0,0,.6)'); F(r, 0, 0, w, h);
        },
        portatil() {
            const q = 4 * Math.min(u, 1.8), o = 0x2C3A1C; for (let x = 0; x < w; x += q) F(C(o, .055), x, 0, .8, h); for (let y = 0; y < h; y += q) F(C(o, .055), 0, y, w, .8); const k = Math.floor(t * 12) * q / 2, b = q * 8;
            for (let c = 0; c < 2; c++) { const x = Math.floor((frac(.2 + c * .5 - t * .02) * 1.3 - .2) * w / q) * q, y = Math.floor(h * (.09 + .05 * c) / q) * q;[[2, 5], [0, 10], [1, 8]].forEach(([d, l], i) => F(C(o, .22), x + d * q * 2, y + i * q * 2, l * q * 2, q * 2)); }
            for (let i = 0; i < w / b + 1; i++) { const al = q * (2 + Math.floor(az(i + Math.floor(k / b), 2) * 4)); F(C(o, .3), i * b - k % b, h - al - q * 5, q * 7, al); } F(C(o, .42), 0, h - q * 5, w, q * 5);
        },
        neon() {
            const z0 = h * .6, m = Math.min(w, h * .6), r = m * .3, x0 = w / 2, y0 = z0 - m * .2; for (let i = 0; i < 31; i++) O(`rgba(255,255,255,${Math.max(0, .3 + .3 * sin(t * 2 + i))})`, az(i, 1) * w, az(i, 2) * h * .35, .5 + az(i, 3)); halo(x0, y0, r * 2.2, 'rgba(255,95,176,.4)', 'rgba(255,95,176,0)');
            for (let i = 0; i < 41; i++) { const y = y0 - r + r * i / 20, q = i / 40; if (y < z0 && (q < .5 || i % 4)) { const an = Math.sqrt(Math.max(0, r * r - (y - y0) ** 2)); F(mz(0xFFE27A, 0xFF3D94, q), x0 - an, y, an * 2, r / 20 + 1); } }
            const an = w / 14; for (let i = 0; i < 16; i++) { const al = h * (.03 + .08 * az(i, 6)) * (i > 5 && i < 10 ? .35 : 1); F('#14062c', i * an - an / 2, z0 - al, an - 1, al); for (let v = 0; v < 6; v++) if (az(i * 9 + v, 8) > .55) F(C(0xFFC46B, .7), i * an - an / 2 + an * (.2 + .3 * (v % 2)), z0 - al + 3 + (v >> 1) * 8, 3, 3); }
            F(V(z0, h, '#2a0a4a', '#090316'), 0, z0, w, h - z0); for (let i = 0; i < 13; i++) { const z = (i + frac(t * .9)) / 13, y = z0 + (h - z0) * z * z; L(C(0xFF5FB0, .15 + .7 * z), 0, y, w, y, .6 + 1.6 * z); } for (let i = -9; i < 10; i++) L(C(0x6BD8FF, .35), x0 + i * w * .045, z0, x0 + i * w * .34, h, 1.2);
        },
        salto() {
            const x0 = w / 2, y0 = h * .4; halo(x0, y0, Math.max(w, h * .6), 'rgba(61,123,255,.33)', 'rgba(61,123,255,0)'); g.lineCap = 'round';
            for (let i = 0; i < 90; i++) { const q = az(i, 1) * PI2, z = frac(az(i, 2) + t * (.18 + .22 * az(i, 3))), r = z * z * Math.max(w, h) * .8 + 20, l = z * z * 90, c = cos(q), s = sin(q); L(mz(0x7CC8FF, 0xFFFFFF, az(i, 4), Math.min(1, z * 1.6)), x0 + c * r, y0 + s * r, x0 + c * (r + l), y0 + s * (r + l), .5 + 2 * z); }
        },
        lluvia() {
            const k = Math.min(u, 2); for (let i = 0; i < 22; i++) { const x = az(i, 1) * w, y = h * (.12 + .7 * az(i, 2)), r = (18 + 34 * az(i, 3)) * k, q = .1 + .16 * az(i, 5) * (.8 + .2 * sin(t * .8 + i)), c = [0xFFB067, 0xFF7E8A, 0x78B9FF, 0xFFE0A3][i % 4]; halo(x, y, r, C(c, q), C(c, q), C(c, q * .9), C(c, q * .8), C(c, 0)); }
            for (let i = 0; i < 45; i++) { const y = frac(az(i, 2) + t * (.5 + .6 * az(i, 1))) * 1.2 * h - h * .1, x = az(i, 3) * w; L(`rgba(255,255,255,${.07 + .1 * az(i, 4)})`, x, y, x - 3, y + 16 + 20 * az(i, 5), 1.1); }
            for (let i = 0; i < 14; i++) { const q = frac(az(i, 6) + t * .03 * (.3 + az(i, 7))), x = az(i, 8) * w + sin(q * 14 + i) * 4, y = q * h; L('rgba(255,255,255,.1)', x, y - 60, x, y, 2); O('rgba(255,255,255,.3)', x, y, 3.4); }
        },
        casete() { const k = 26 * Math.min(u, 2); gira(-24, w / 2, h / 2, () => [0xB5432A, 0xD9722E, 0xE9A53A, 0x5E7F73].forEach((c, i) => F(C(c, .85), -w * 1.5, h * .1 + i * k + sin(t * .6) * 3, w * 3, k))); for (let i = 0; i < 121; i++) O(C(0x5B3A1E, .06), az(i, 1) * w, az(i, 2) * h, .8); },
    })[e.id]?.();
}
let t = 3, antes = 0, turno = 0;
/** Pinta el fondo de [c] y sigue moviéndolo mientras [vivo]() sea cierto. Llamarlo de nuevo reemplaza al anterior. */
export function anima(c, e, vivo) {
    cancelAnimationFrame(turno); if (!c) return; const g = c.getContext('2d'), d = Math.min(1.5, devicePixelRatio || 1);
    const paso = n => { if (!c.isConnected) return; const w = c.clientWidth, h = c.clientHeight, W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.setTransform(d, 0, 0, d, 0, 0); if (antes) t += Math.min(.05, (n - antes) / 1000); dibuja(g, w, h, e, t); antes = n; if (vivo()) turno = requestAnimationFrame(paso); else antes = 0; };
    antes = 0; turno = requestAnimationFrame(paso);
}
export const muestra = (c, e) => { c.width = 150; c.height = 208; const g = c.getContext('2d'); g.scale(150 / 390, 150 / 390); dibuja(g, 390, 541, e, 3); };
