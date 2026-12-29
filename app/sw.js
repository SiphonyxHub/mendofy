// Deja la app abierta sin internet. Lo propio se guarda al usarlo; lo de otros sitios nunca pasa por aquí.
const V = 'mendofy-8', BASE = ['./', 'estilo.css', 'app.js', 'vistas.js', 'vistas2.js', 'tres.js', 'cuenta.js', 'piezas.js', 'nucleo.js', 'estado.js', 'idioma.js', 'musica.js', 'jam.js', 'extra.js', 'amigos.js', 'red.js', 'mas.js', 'escenas.js', 'wrapped.js', 'iconos.svg', 'manifest.webmanifest', 'icono-192.png', 'letra/inter.ttf', 'letra/pixel.ttf', 'datos/cuerpo_h.bin', 'datos/cuerpo_m.bin', ...['app.json', 'alimentos.txt', 'productos.txt', 'recetas.txt', 'ejercicios.txt', 'listas.txt', 'listas_yt.txt', 'cuerpo.txt', 'idiomas/en.txt', 'idiomas/pt.txt', 'idiomas/fr.txt', 'idiomas/it.txt', 'idiomas/de.txt'].map(x => 'datos/' + x), ...['pestana', 'vista', 'volver', 'abrir'].map(x => `son/p_suave_${x}.mp3`)];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('mendofy-') && k !== V).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
    const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/') || e.request.headers.has('range')) return;
    const quieto = /\/(ej|letra|son)\//.test(u.pathname) || u.pathname.endsWith('mundo.txt');
    const red = () => fetch(e.request).then(r => { if (r.status === 200) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request, c))); } return r; });
    e.respondWith(quieto ? caches.match(e.request).then(r => r || red()) : red().catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
