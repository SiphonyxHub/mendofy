// El mismo traductor de la app (Idioma.kt): frase exacta, plantilla con huecos y, al final, por trozos.
export const TODOS = [['es', 'Español'], ['en', 'English'], ['pt', 'Português'], ['fr', 'Français'], ['it', 'Italiano'], ['de', 'Deutsch']];
const U = new Set(['h', 'min', 's', 'kg', 'g', 'ml', 'l', 'kcal', 'cm', 'm', 'x', 'k', 'a', 'p']);
const letras = s => (s.match(/\p{L}/gu) || []).length, esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const esDato = s => /\d/.test(s) && s.split(/[ ×/-]/).every(p => { p = p.replace(/^[.,]+|[.,]+$/g, ''); return !p || !letras(p) || U.has(p.replace(/^[^\p{L}]+/u, '')); });

export function traductor(pares) {
    const ex = new Map(), pl = [], hechas = new Map();
    const plantilla = (k, v) => { const t = k.split('{}'), peso = letras(t.join('')); if (peso) pl.push({ fijo: t.reduce((a, b) => b.length > a.length ? b : a), debil: peso < 7 && !/[,:]/.test(k), peso, rx: new RegExp('^' + t.map(esc).join('([^]+?)') + '$'), v }); };
    for (const [k, v] of pares) {
        if (k.includes('{}')) plantilla(k, v); else { if (!ex.has(k)) ex.set(k, v); if (!ex.has(k.trim())) ex.set(k.trim(), v.trim()); }
        if (k.endsWith(' ')) plantilla(k + '{}', v + '{}');
        if (/^[ ,.]/.test(k)) plantilla('{}' + k, '{}' + v);
    }
    pl.sort((a, b) => b.peso - a.peso);
    function busca(s, n) {
        if (ex.has(s)) return ex.get(s); if (n > 4 || s.length > 1500) return null;
        for (const p of pl) {
            if (!s.includes(p.fijo)) continue; const g = p.rx.exec(s)?.slice(1); if (!g) continue;
            if (p.debil && g.some(x => !esDato(x) && !ex.has(x.trim()))) continue;
            let i = 0; const h = g.map(x => busca(x, n + 1) ?? x); return p.v.replace(/\{(\d?)\}/g, (_, d) => h[d ? d - 1 : i++] ?? '');
        }
        for (const sep of [' · ', '\n', '. ', ': ']) if (s.includes(sep)) { const a = s.split(sep), b = a.map(x => busca(x, n + 1)); if (b.some(x => x != null)) return a.map((x, i) => b[i] ?? x).join(sep); }
        return null;
    }
    return s => { if (!letras(s)) return s; let r = hechas.get(s); if (r == null) { r = busca(s, 0) ?? s; if (hechas.size > 6000) hechas.clear(); hechas.set(s, r); } return r; };
}
export const lee = t => t.split('\n').map(l => l.split('\t')).filter(p => p.length === 2).map(p => p.map(x => x.replaceAll('\\n', '\n')));

let t = null; export let actual = 'es';
export const tr = s => t ? t(s) : s;
export async function poner(elegido, ejercicios) {
    const del = navigator.language.slice(0, 2), cod = elegido || (TODOS.some(x => x[0] === del) ? del : 'en');
    t = null; if (cod !== 'es') try { t = traductor([...lee(await (await fetch(`datos/idiomas/${cod}.txt`)).text()), ...ejercicios.filter(e => e.en).map(e => [e.nombre, e.en])]); } catch { actual = 'es'; return; }
    actual = cod; document.documentElement.lang = cod;
}
/** Traduce lo ya pintado. Lo que va en .tal (títulos, nombres de personas) se deja igual. */
export function traducir(raiz) {
    if (!t) return;
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); let n;
    while (n = w.nextNode()) { const s = n.nodeValue, x = s.trim(); if (x && !n.parentElement.closest('.tal,script,style')) { const y = t(x); if (y !== x) n.nodeValue = s.replace(x, () => y); } }
    for (const e of raiz.querySelectorAll('[placeholder],[aria-label],[title]')) for (const a of ['placeholder', 'aria-label', 'title']) { const v = e.getAttribute(a); if (v) e.setAttribute(a, t(v)); }
}
