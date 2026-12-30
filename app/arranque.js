// Si un archivo del programa no llega, reintenta una vez; a la segunda lo dice en vez de quedarse en negro.
addEventListener('error', e => {
    if (e.target.tagName !== 'SCRIPT' || !/app\.js$/.test(e.target.src)) return;
    let ya = true; try { ya = sessionStorage.otra; sessionStorage.otra = ya ? '' : '1'; } catch { }
    if (!ya) return setTimeout(() => location.reload(), 1500);
    document.getElementById('vista').innerHTML = '<div class="aparte"><h1>No se pudo abrir</h1><p class="sub">Revisa tu internet y vuelve a cargar la página.</p></div>';
}, true);
