// Hecho por herramientas/tres.py: los mismos shaders y minerales de la app. No editar aquí.
const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 d;
uniform mat3 rot; uniform mat4 proy; uniform float lejos, cy; uniform vec4 pal[18];
out vec3 N; out vec3 V; out vec4 col; out float ao, tela, peso; out vec3 O, piel; flat out int tono;
void main(){ vec3 q = rot*(p-vec3(0.,cy,0.)); N = rot*n; O = p; V = vec3(0.,0.,lejos)-q; tono = int(d.x+.5); col = pal[tono]; float k = floor(d.y); ao = (d.y-k)/.99; float b = floor(k/16.); tela = (k-b*16.)/15.; peso = 1.-b/15.; piel = pal[0].rgb; gl_Position = proy*vec4(q.x,q.y,q.z-lejos,1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec3 N; in vec3 V; in vec4 col; in float ao, tela, peso; in vec3 O, piel; flat in int tono; out vec4 sale;
uniform int tipo; uniform float aspero, fuerza, vuelta, sol; uniform mat3 rot; uniform sampler2D foto; uniform int hayFoto;
float caja(vec3 r, vec3 c, vec3 u, vec2 m, float b){ // panel de luz de estudio visto en la dirección r
  vec3 w = normalize(c); vec3 x = normalize(cross(u,w)); vec3 y = cross(w,x); float z = dot(r,w); if(z<=0.) return 0.;
  vec2 q = abs(vec2(dot(r,x),dot(r,y))/z)-m; return smoothstep(b,-b,q.x)*smoothstep(b,-b,q.y); }
vec3 estudio(vec3 r, float a){ // cuanto más áspero, más borroso el reflejo
  float b = .05+a*1.3; vec3 k = mix(vec3(.030,.034,.042), vec3(.20,.23,.29), smoothstep(-.9,1.,r.y)); 
  k += vec3(1.,.97,.92)*3.2*caja(r,vec3(-.75,.75,.65),vec3(0.,1.,0.),vec2(.42,.62),b);
  k += vec3(.72,.86,1.)*1.7*caja(r,vec3(1.,.15,.35),vec3(0.,1.,0.),vec2(.14,1.1),b);
  k += vec3(.80,.90,1.)*2.2*caja(r,vec3(.25,.35,-1.),vec3(0.,1.,0.),vec2(1.1,.35),b);
  k += vec3(.9,.95,1.)*.9*caja(r,vec3(0.,1.,.05),vec3(0.,0.,1.),vec2(.6,.6),b);
  return k; }
vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
float azar(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ruido(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(azar(i),azar(i+vec3(1,0,0)),f.x),mix(azar(i+vec3(0,1,0)),azar(i+vec3(1,1,0)),f.x),f.y),mix(mix(azar(i+vec3(0,0,1)),azar(i+vec3(1,0,1)),f.x),mix(azar(i+vec3(0,1,1)),azar(i+vec3(1,1,1)),f.x),f.y),f.z); }
float nubes(vec3 p){ return .5*ruido(p)+.25*ruido(p*2.1)+.125*ruido(p*4.3)+.0625*ruido(p*8.7); }
float crater(vec3 p, float e){ // cuencos con borde levantado repartidos en celdas
  p*=e; vec3 i=floor(p); float h=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 c=i+vec3(x,y,z); float s=azar(c+7.7); if(s<.45) continue;
    vec3 o=c+.25+.5*vec3(azar(c),azar(c+3.1),azar(c+5.3)); float r=.18+.26*fract(s*13.); float d=length(p-o)/r; h+= (d<1. ? (d*d-1.)*.55 : 0.)*r + .20*r*exp(-pow((d-1.)*5.,2.)); }
  return h/e; }
float relieve(vec3 p){ return crater(p,3.1)*.55+crater(p+4.,6.5)*.8+crater(p+9.,13.)*.9+crater(p+2.,24.)*.9+nubes(p*9.)*.010; }
void main(){
  vec3 n = normalize(N), v = normalize(V), r; vec3 L = normalize(vec3(-.55,.70,.62)); float s = mix(.35,1.,ao); vec3 c;
  if(tipo==3){ // luna: relieve calculado y fase real según de dónde viene el sol
    vec3 p = normalize(O); float e=.004; vec3 a=normalize(abs(p.y)<.9?cross(p,vec3(0,1,0)):cross(p,vec3(1,0,0))), b=cross(p,a); float h=relieve(p);
    vec3 g = a*(relieve(p+a*e)-h)/e + b*(relieve(p+b*e)-h)/e; n = normalize(rot*normalize(p-g*.85));
    float mar = smoothstep(.40,.54,nubes(p*1.7+2.)); vec3 al = mix(vec3(.46,.45,.43),vec3(.15,.155,.17),mar)*(.82+.36*nubes(p*22.));
    vec3 S = vec3(sin(sol),.12,cos(sol)); float d = max(dot(n,normalize(S)),0.); c = al*(pow(d,.8)*1.25*vec3(1.,.97,.91)+vec3(.012,.015,.024)) + vec3(.10,.13,.22)*pow(1.-max(dot(normalize(N),v),0.),4.)*.25;
    sale = vec4(pow(aces(c),vec3(1./2.2)),1.); return; }
  float ru = aspero, me = 0.; vec3 base = mix(piel*.72,col.rgb,smoothstep(.10,.26,peso)); float te = smoothstep(.36,.64,tela); base = mix(base, base*.20+vec3(.012,.013,.018), te); ru = mix(ru,.62,te); // la ropa deja ver apenas el color del músculo
  vec3 f0 = vec3(.045);
  if(tipo==1){ me=1.; f0=base; }
  if(tipo==4){ float q=length(O.xy); float an=vuelta; mat2 G=mat2(cos(an),-sin(an),sin(an),cos(an));
    if(q<.345){ if(hayFoto==1){ vec2 uv=G*(O.xy/.345); base=pow(texture(foto,vec2(uv.x*.5+.5,.5-uv.y*.5)).rgb,vec3(2.2)); } ru=.55; if(q<.03) base=vec3(.01); }
    else { base=vec3(.010); ru=.30; float k=fract(q*62.); float banda=smoothstep(.0,.015,abs(q-.52))*smoothstep(.0,.015,abs(q-.70))*smoothstep(.0,.012,abs(q-.86));
      // El surco refleja la luz en abanico: brilla donde la tangente cruza la luz.
      if(abs(n.z)>.3){ vec3 t=normalize(rot*vec3(-O.y,O.x,0.)); vec3 L2=normalize(vec3(.8,-.2,.6)); vec3 h1=normalize(L+v), h2=normalize(L2+v); float w=.004*sin(q*900.+G[0][0]*3.);
        float a1=pow(max(1.-pow(dot(t,h1)+w,2.),0.),140.), a2=pow(max(1.-pow(dot(t,h2)-w,2.),0.),110.); c = base*.4 + (vec3(1.,.96,.9)*a1*.50+vec3(.6,.8,1.)*a2*.32)*mix(.35,1.,banda)*(.72+.28*k) + estudio(reflect(-v,n),.5)*.05; sale=vec4(pow(aces(c),vec3(1./2.2)),1.); return; } } }
  r = reflect(-v,n); float nv = max(dot(n,v),.001), nl = dot(n,L); vec3 h = normalize(L+v); float nh = max(dot(n,h),0.);
  float a2 = ru*ru*ru*ru+.0006; float D = a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)); vec3 F = f0+(max(vec3(1.-ru),f0)-f0)*pow(1.-nv,5.);
  vec3 difusa = base*(1.-me)*( max(nl*.82+.18,0.)*vec3(1.55,1.50,1.42) + mix(vec3(.10,.10,.12),vec3(.42,.46,.54),n.y*.5+.5) + max(dot(n,normalize(vec3(.9,.1,.3))),0.)*vec3(.20,.26,.36) );
  vec3 espec = estudio(r,ru)*F*mix(1.,.55,ru) + min(D*max(nl,0.)*.22,6.)*F*vec3(1.6);
  c = difusa*s + espec*mix(.25,1.,ao) + pow(1.-nv,3.5)*max(n.y*.4+.6,0.)*vec3(.55,.70,.95)*.30*ao;
  if(tipo==2){ // gema: la luz entra, se tiñe y sale por el otro lado
    vec3 t = refract(-v,n,.62); c = difusa*.42*s + base*estudio(normalize(t*vec3(-1.,1.,-1.)),.18)*1.15 + base*pow(max(dot(-L,v)*.5+.5,0.),2.)*.5 + espec*1.25; }
  c += base*col.a*fuerza;
  sale = vec4(pow(aces(c),vec3(1./2.2)),1.); }`;
const VSOM = `#version 300 es
layout(location=0) in vec3 p; uniform mat3 rot; uniform mat4 proy; uniform float lejos, cy, piso, radio; out vec2 u;
void main(){ u=p.xy; vec3 q=rot*(vec3(p.x*radio,piso-cy,p.y*radio)); gl_Position=proy*vec4(q.x,q.y,q.z-lejos,1.); }`;
const FSOM = `#version 300 es
precision mediump float; in vec2 u; out vec4 sale; void main(){ float d=length(u); float a=.62*pow(max(1.-d,0.),2.2); sale=vec4(0.,0.,0.,a); }`;
const ESFERA = `#version 300 es
precision highp float;
uniform vec2 tam; uniform float t; uniform float lleno; uniform vec2 inc;
uniform vec4 c1; uniform vec4 c2; uniform vec4 c3;
out vec4 sale;
void main() { vec2 p = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y);
    vec2 u = (p * 2.0 - tam) / tam.y; float r = length(u); float R = 0.78;
    float borde = smoothstep(R, R - 0.018, r); vec3 col = vec3(0.0); float a = 0.0;
    float fuerza = 0.35 + 0.65 * lleno;
    if (r < R) {
        vec2 q = u / R; float z = sqrt(max(0.0, 1.0 - dot(q, q))); vec3 n = vec3(q, z);
        // Se recorre el interior de adelante hacia atrás sumando la luz de cada capa.
        float paso = 2.0 * z / 14.0; float gx = t * 0.20 + inc.x * 0.9; float gy = inc.y * 0.7;
        for (int i = 0; i < 14; i++) {
            vec3 s = vec3(q * 0.92, z - paso * (float(i) + 0.5));
            s.xz = vec2(cos(gx) * s.x + sin(gx) * s.z, cos(gx) * s.z - sin(gx) * s.x); s.yz = vec2(cos(gy) * s.y + sin(gy) * s.z, cos(gy) * s.z - sin(gy) * s.y);
            vec3 w = s * 2.3; w += 0.55 * sin(w.yzx * 1.5 + t * 0.42); w += 0.32 * sin(w.zxy * 2.6 - t * 0.31);
            float d = length(s); float h1 = abs(sin(w.x + w.y * 0.6)); float h2 = abs(sin(w.y * 1.1 + w.z)); float h3 = abs(sin(w.z * 0.9 - w.x));
            float vive = smoothstep(1.0, 0.35, d);
            col += (c1.rgb * 0.020 / (h1 + 0.05) + c2.rgb * 0.017 / (h2 + 0.05) + c3.rgb * 0.015 / (h3 + 0.05)) * vive * paso * 3.4 * fuerza;
            col += mix(c1.rgb, vec3(1.0), 0.35) * exp(-d * d * 9.0) * paso * 0.55 * lleno;
        }
        float fres = pow(1.0 - z, 3.0);
        col += fres * mix(c2.rgb, vec3(1.0), 0.40) * 0.70;
        col += pow(max(0.0, dot(n, normalize(vec3(-0.45 + inc.x * 0.6, -0.62 + inc.y * 0.6, 0.66)))), 60.0) * 0.85;
        col += pow(max(0.0, dot(n, normalize(vec3(0.55, 0.70, 0.45)))), 14.0) * 0.18 * c3.rgb;
        col = col / (1.0 + col * 0.42); a = borde * mix(0.72, 1.0, fres); col *= borde;
    }
    // Anillo: pista tenue y la parte ganada encendida, desde arriba.
    float ang = fract(atan(u.x, -u.y) / 6.28318 + 1.0); float linea = smoothstep(0.018, 0.006, abs(r - 0.90)); float luz = exp(-abs(r - 0.90) * 26.0);
    float on = step(ang, lleno) * step(0.004, lleno); vec3 tono = mix(c1.rgb, c2.rgb, smoothstep(0.0, 1.0, ang)); vec2 fin = vec2(sin(lleno * 6.28318), -cos(lleno * 6.28318)) * 0.90;
    float punta = exp(-length(u - fin) * 24.0) * step(0.004, lleno);
    vec3 anillo = tono * (linea * mix(0.16, 1.0, on) + luz * 0.42 * on) + vec3(1.0) * punta;
    float halo = exp(-max(0.0, r - R) * 11.0) * (1.0 - borde) * smoothstep(1.0, 0.86, r) * 0.34 * fuerza;
    col += anillo + c1.rgb * halo; a = max(a, max(halo, max(linea * mix(0.16, 1.0, on), max(luz * 0.42 * on, punta))));
    a = clamp(a, 0.0, 1.0); sale = vec4(vec3(min(col, vec3(a))), a);
}`;
export const DIBUJOS = {"CARBON": ["................", "................", ".....11111......", "....1333321.....", "...134443321....", "..134554332211..", "..1456543222221.", ".13454433223321.", ".13443322344321.", ".12332223443221.", ".1223222333221..", ".112222232221...", "..11222222111...", "...111222111....", ".....11111......", "................"], "COBRE": ["................", "................", "................", "........1111....", "......11666611..", "....11665555661.", "..11665555534421", ".166555563442221", "1345563554224221", "133445544222221.", "13333442242211..", ".13333222211....", "..11332211......", "....1111........", "................", "................"], "HIERRO": ["................", "................", "................", "........1111....", "......11666611..", "....11665555661.", "..11665556654421", ".166555555442221", "1345565554222221", "133445544222221.", "13333442222211..", ".13333222211....", "..11332211......", "....1111........", "................", "................"], "ORO": ["................", "................", "................", "........1111....", "......11666611..", "....11665555661.", "..11665566554421", ".166556655442221", "1345555554222221", "133445544222221.", "13333442222211..", ".13333222211....", "..11332211......", "....1111........", "................", "................"], "REDSTONE": ["................", "................", ".......2........", "...2.......3....", "......131.......", ".....13541..2...", "..2..14653......", "....135543313...", "...13455433541..", "..1345443355432.", ".134543324554321", ".23443325543322.", "..12332233221...", "...211222211.2..", ".....2..11......", "................"], "LAPIS": ["................", "......111.......", "....115541111...", "...15665433321..", "..1566543354321.", "..1554334565321.", ".134433345543211", ".133234433432221", ".12235653322321.", ".123566543223221", ".12345543334321.", "..1233433455321.", "..112233345421..", "....1122332211..", "......111111....", "................"], "ESMERALDA": ["................", "......1111......", ".....166651.....", "....16655431....", "...1665544321...", "...1654444321...", "...1654444321...", "...1654444321...", "...1654444321...", "...1654444321...", "...1544443321...", "...1544333221...", "....14333221....", ".....132221.....", "......1111......", "................"], "DIAMANTE": ["................", "................", "....11111111....", "...1566655431...", "..166655444321..", ".16666544443321.", ".15555444433221.", ".13665554432221.", "..136655443221..", "...1366544321...", "....13654321....", ".....135421.....", "......1321......", ".......11.......", "................", "................"], "NETHERITA": ["................", "................", "................", "........1111....", "......11666611..", "....11665655661.", "..11665535524421", ".166556555342221", "1345535254222221", "133445544222521.", "13353442222411..", ".13343224511....", "..11332211......", "....1111........", "................", "................"], "SIMETRICO": ["................", ".......11.......", "...1..1551..1...", "..151.1551.141..", "...1515555141...", "....15555541....", "..115556644411..", ".15555666643331.", ".15555666633331.", "..115546633311..", "....14443331....", "...1414333131...", "..141.1331.131..", "...1..1331..1...", ".......11.......", "................"]};
export const COLORES = {"CARBON": ["#131316", "#26262a", "#38383d", "#4b4b52", "#696971", "#8e8e97"], "COBRE": ["#5c2417", "#9a4a33", "#b8604a", "#d67b5b", "#ee9a78", "#fcc3a3"], "HIERRO": ["#3b3b3b", "#828282", "#a6a6a6", "#c6c6c6", "#e2e2e2", "#ffffff"], "ORO": ["#5e3a08", "#b26411", "#d98e1b", "#f5c22e", "#fde24b", "#fffbb0"], "REDSTONE": ["#4a0000", "#7e0000", "#ab0503", "#d3120a", "#f5281c", "#ff7466"], "LAPIS": ["#0b1e5c", "#143089", "#1b43ad", "#2657c9", "#4a7de6", "#86acf7"], "ESMERALDA": ["#003a14", "#007a2b", "#0aa045", "#17c95a", "#52ec8c", "#c6ffdd"], "DIAMANTE": ["#0c3b40", "#157f82", "#24aba6", "#40d9ce", "#8cf4e6", "#e4fffb"], "NETHERITA": ["#161012", "#2c2426", "#3a3133", "#4c4144", "#625659", "#85777a"], "SIMETRICO": ["#4b4a5e", "#8c8ba3", "#b9b7d6", "#dcdaf2", "#f3f2ff", "#ffffff"]};

// ---------- Mallas: posición, normal, tono y sombra propia por vértice ----------
const { sin, cos, abs, sqrt, PI, min, max, round } = Math;
const malla = (v, i) => ({ v: new Float32Array(v), i: new Uint32Array(i) });
function cuerpo(b) {
    const d = new DataView(b), n = d.getInt32(0, true), k = d.getInt32(4, true), v = new Float32Array(n * 16); let o = 8;
    for (let i = 0; i < n; i++, o += 12) { const s = j => d.getInt16(o + j, true) / 16000, c = j => d.getInt8(o + j) / 127, p = [s(0), s(2), s(4), c(8), c(9), c(10), d.getInt8(o + 6), d.getUint8(o + 7) / 255 * .99 + d.getUint8(o + 11)]; v.set(p, i * 8); p[0] = -p[0]; p[3] = -p[3]; v.set(p, (n + i) * 8); }
    const r = new Uint32Array(k * 2); for (let i = 0; i < k; i += 3) { const t = [0, 2, 4].map(j => d.getUint16(o + i * 2 + j, true)); r.set(t, i); r.set([t[0] + n, t[2] + n, t[1] + n], k + i); }
    const m = { v, i: r }, s = {}; // dónde se apoya la línea de cada músculo, de frente y de espaldas
    for (let j = 0; j < n; j++) { const q = j * 8, w = abs(v[q + 5]); if (w < .45) continue; const a = s[v[q + 6] + (v[q + 5] > 0 ? 'F' : 'B')] ||= [0, 0, 0, 0]; for (let x = 0; x < 3; x++) a[x] += v[q + x] * w; a[3] += w; }
    m.puntos = {}; for (const x in s) if (s[x][3] > 8) m.puntos[x] = s[x].slice(0, 3).map(y => y / s[x][3]); return m;
}
function bloques(d) {
    const hay = (x, y) => d[y]?.[x] >= '0', g = d.map((_, y) => [...Array(16).keys()].map(x => { if (!hay(x, y)) return 0; let r = 1; const cabe = () => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (abs(a) + abs(b) <= r && !hay(x + a, y + b)) return false; return true; }; while (r < 3 && cabe()) r++; return r; }));
    const alto = (x, y) => g[y]?.[x] || 0, lleno = (x, y, z) => z >= -alto(x, y) && z < alto(x, y), v = [], t = [];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) for (let z = -alto(x, y); z < alto(x, y); z++) for (const e of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const oc = (a, b, c) => lleno(x + a, y - b, z + c); if (oc(...e)) continue;
        const s = e[0] ? [0, 1, 0] : [1, 0, 0], u = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]], ini = v.length / 8;
        for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            const n = [...e]; for (const [k, w] of [[p, s], [q, u]]) if (!oc(w[0] * k, w[1] * k, w[2] * k)) for (let j = 0; j < 3; j++) n[j] += w[j] * k * .38; const l = Math.hypot(...n), en = (a, b) => oc(...[0, 1, 2].map(j => e[j] + s[j] * a + u[j] * b));
            v.push(...[x - 7.5, 7.5 - y, z + .5].map((c, j) => (c + (e[j] + s[j] * p + u[j] * q) * .5) * .125), ...n.map(c => c / l), +d[y][x], [1, .72, .5, .36][en(p, 0) + en(0, q) + en(p, q)]);
        }
        t.push(ini, ini + 1, ini + 2, ini, ini + 2, ini + 3);
    }
    return malla(v, t);
}
const tejido = (t, m, l) => { for (let a = 0; a < m; a++) for (let b = 0; b < l; b++) { const i = a * (l + 1) + b; t.push(i, i + l + 1, i + 1, i + 1, i + l + 1, i + l + 2); } };
function esfera(m = 40, l = 64) { const v = [], t = []; for (let a = 0; a <= m; a++) for (let b = 0; b <= l; b++) { const f = PI * a / m, g = 2 * PI * b / l, p = [sin(f) * sin(g), cos(f), sin(f) * cos(g)]; v.push(...p, ...p, 0, 1); } tejido(t, m, l); return malla(v, t); }
function disco(l = 128) { const per = [[0, .016, 0, 1], [.985, .016, 0, 1], [.996, .01, .7, .7], [1, 0, 1, 0], [.996, -.01, .7, -.7], [.985, -.016, 0, -1], [0, -.016, 0, -1]], v = [], t = []; for (const p of per) for (let b = 0; b <= l; b++) { const g = 2 * PI * b / l; v.push(p[0] * cos(g), p[0] * sin(g), p[1], p[2] * cos(g), p[2] * sin(g), p[3], 0, 1); } tejido(t, 6, l); return malla(v, t); }

// ---------- Cámara ----------
const F = 1 / Math.tan(.51 / 2);
function camara(v, w, h) {
    const lejos = v.alto * 2.1, a = w / h, [cg, sg, ca, sa] = [cos(v.giro), sin(v.giro), cos(v.alza), sin(v.alza)], n = lejos * .3, l = lejos * 2, cy = v.centroY || 0;
    return { lejos, rot: [cg, sa * sg, -ca * sg, 0, ca, sa, sg, -sa * cg, ca * cg], proy: [F / a, 0, 0, 0, 0, F, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0],
        pantalla(x, y, z) { y -= cy; const x1 = cg * x + sg * z, z1 = cg * z - sg * x, d = lejos - sa * y - ca * z1; return [(x1 * F / a / d + 1) * w / 2, (1 - (ca * y - sa * z1) * F / d) * h / 2, d]; } };
}
function tocado(m, c, x, y) {
    const n = m.v.length / 8, s = new Float32Array(n * 3); for (let k = 0; k < n; k++) s.set(c.pantalla(m.v[k * 8], m.v[k * 8 + 1], m.v[k * 8 + 2]), k * 3);
    let z = 1e9, r = null;
    for (let t = 0; t < m.i.length; t += 3) { const [a, b, d] = [m.i[t] * 3, m.i[t + 1] * 3, m.i[t + 2] * 3], ar = (s[b] - s[a]) * (s[d + 1] - s[a + 1]) - (s[d] - s[a]) * (s[b + 1] - s[a + 1]); if (abs(ar) < 1e-6) continue;
        const u = ((s[b] - x) * (s[d + 1] - y) - (s[d] - x) * (s[b + 1] - y)) / ar, w = ((s[d] - x) * (s[a + 1] - y) - (s[a] - x) * (s[d + 1] - y)) / ar, q = 1 - u - w; if (u < 0 || w < 0 || q < 0) continue;
        const p = u * s[a + 2] + w * s[b + 2] + q * s[d + 2]; if (p < z) { z = p; r = m.v[(u > w && u > q ? a : w > q ? b : d) / 3 * 8 + 6]; } }
    return r;
}

// ---------- Un solo contexto WebGL2 dibuja todo y se copia a cada lienzo ----------
let G = null, sinGL = false;
function motor() {
    if (G || sinGL) return G; const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) { sinGL = true; return null; }
    cv.width = cv.height = 512; cv.addEventListener('webglcontextlost', () => { G = null; });
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k); if (!gl.getShaderParameter(k, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(k)); gl.attachShader(p, k); } gl.linkProgram(p); const u = {}; return { p, u: n => u[n] ??= gl.getUniformLocation(p, n) }; };
    try { const plano = '#version 300 es\nlayout(location=0) in vec3 p; void main(){ gl_Position=vec4(p.xy,0.,1.); }'; G = { gl, cv, m: prog(VERT, FRAG), s: prog(VSOM, FSOM), e: prog(plano, ESFERA), vaos: new Map() }; } catch (e) { console.warn('3D', e.message); sinGL = true; return null; }
    G.cuadro = gl.createVertexArray(); gl.bindVertexArray(G.cuadro); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); return G;
}
function vaoDe(m) { const { gl, vaos } = G; let a = vaos.get(m); if (a) return a; vaos.set(m, a = gl.createVertexArray()); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); for (const [k, t, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, t, gl.FLOAT, false, 32, o); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); return a; }
const SATEN = 0, METAL = 1, GEMA = 2, LUNA = 3, VINILO = 4;
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), tinta = (c, b = 0) => [...rgb(c).map(x => x * x * (x * .3 + .7)), b];
const mezcla = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => round((v + (y[i] - v) * k) * 255).toString(16).padStart(2, '0')).join(''); };
function preparar(w, h) { const { gl, cv } = G; if (cv.width < w || cv.height < h) { cv.width = max(cv.width, w); cv.height = max(cv.height, h); } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
function dibuja(m, v, w, h) {
    const { gl, m: p, s, cuadro } = G, c = camara(v, w, h); preparar(w, h);
    if (v.suelo != null) { gl.useProgram(s.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.uniformMatrix3fv(s.u('rot'), false, c.rot); gl.uniformMatrix4fv(s.u('proy'), false, c.proy); gl.uniform1f(s.u('lejos'), c.lejos); gl.uniform1f(s.u('cy'), v.centroY || 0); gl.uniform1f(s.u('piso'), v.suelo); gl.uniform1f(s.u('radio'), v.alto * .24); gl.bindVertexArray(cuadro); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(p.p); gl.uniformMatrix3fv(p.u('rot'), false, c.rot); gl.uniformMatrix4fv(p.u('proy'), false, c.proy); gl.uniform1f(p.u('lejos'), c.lejos); gl.uniform1f(p.u('cy'), v.centroY || 0);
    gl.uniform4fv(p.u('pal[0]'), v.paleta); gl.uniform1i(p.u('tipo'), v.tipo); gl.uniform1f(p.u('aspero'), v.aspero ?? .4); gl.uniform1f(p.u('fuerza'), v.luz); gl.uniform1f(p.u('sol'), v.luz); gl.uniform1f(p.u('vuelta'), v.vuelta || 0); gl.uniform1i(p.u('hayFoto'), 0);
    gl.bindVertexArray(vaoDe(m)); gl.drawElements(gl.TRIANGLES, m.i.length, gl.UNSIGNED_INT, 0); return c;
}
function dibujaEsfera(x, w, h) { const { gl, e, cuadro } = G; preparar(w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(e.p); gl.uniform2f(e.u('tam'), w, h); gl.uniform1f(e.u('t'), x.t); gl.uniform1f(e.u('lleno'), min(1, max(0, x.lleno))); gl.uniform2f(e.u('inc'), 0, 0); x.col.forEach((c, i) => gl.uniform4f(e.u('c' + (i + 1)), ...rgb(c), 1)); gl.bindVertexArray(cuadro); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

// ---------- Escenas ----------
export const faseLunar = (ms = Date.now()) => ((ms - 947182440000) / 86400000 / 29.530588853 % 1 + 1) % 1;
export const nombreFase = f => f < .03 || f > .97 ? 'Luna nueva' : f < .22 ? 'Luna creciente' : f < .28 ? 'Cuarto creciente' : f < .47 ? 'Gibosa creciente' : f < .53 ? 'Luna llena' : f < .72 ? 'Gibosa menguante' : f < .78 ? 'Cuarto menguante' : 'Luna menguante';
const METALES = ['COBRE', 'HIERRO', 'ORO', 'NETHERITA'], GEMAS = ['ESMERALDA', 'DIAMANTE', 'SIMETRICO', 'LAPIS'], mallas = {}, cuerpos = {};
const una = (k, f) => mallas[k] ||= f(), cuerpoDe = s => cuerpos[s] ||= fetch(`datos/cuerpo_${s}.bin`).then(r => r.arrayBuffer()).then(cuerpo).catch(e => { delete cuerpos[s]; throw e; });
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const sale = k => 1 - (1 - k) ** 3, larga = k => 1 - (1 - k) ** 4, recuerdo = new Map(); let vivas = new Set(), corre = false;
/** Al cambiar de pantalla las animaciones de entrada vuelven a empezar; al repintar la misma, no. */
export const olvida = () => recuerdo.clear();
const sig = f => { let ya; const h = () => { if (!ya) { ya = 1; f(performance.now()); } }; requestAnimationFrame(h); setTimeout(h, 60); }; // con la pestaña tapada no hay requestAnimationFrame
function va(x, k, a, ms, curva = sale) { if (quieto()) { x[k] = a; return; } x.an[k] = { de: x[k], a, t: performance.now(), ms, curva }; }
function vuelta() { corre = true; sig(t => { for (const x of vivas) { if (!x.cv.isConnected) { vivas.delete(x); continue; } const dt = min(.1, (t - (x.antes || t)) / 1000); x.antes = t; let sigue = x.siempre?.(dt); for (const k in x.an) { const a = x.an[k], p = min(1, max(0, t - a.t) / a.ms); x[k] = a.de + (a.a - a.de) * a.curva(p); if (p < 1) sigue = true; else delete x.an[k]; } if (x.vel) { x.g += x.vel * dt; x.vel *= Math.exp(-dt * 4.6); if (abs(x.vel) < .02) x.vel = 0; sigue = true; } cuadro(x); if (!sigue) { vivas.delete(x); x.antes = 0; } } if (vivas.size) vuelta(); else corre = false; }); }
const mueve = x => { vivas.add(x); if (!corre) vuelta(); };
function cuadro(x) {
    const r = x.cv.getBoundingClientRect(), w0 = x.cv.clientWidth, h0 = x.cv.clientHeight; if (w0 < 2) return; if (r.bottom < -80 || r.top > innerHeight + 80) return;
    const d = min(devicePixelRatio || 1, x.tipo === 'luna' ? 1.5 : 2), w = round(w0 * d), h = round(h0 * d), c = x.cv.getContext('2d'); if (x.cv.width !== w || x.cv.height !== h) { x.cv.width = w; x.cv.height = h; } c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
    if (!motor()) return x.plano?.(c, w, h);
    if (x.tipo !== 'esfera' && !x.malla) return;
    const cam = x.tipo === 'esfera' ? dibujaEsfera(x, w, h) : dibuja(x.malla, x.vista(), w, h); c.drawImage(G.cv, 0, G.cv.height - h, w, h, 0, 0, w, h); x.encima?.(c, cam, w, h, d);
}
export function pixel(c, m, w) { const u = w / 16; DIBUJOS[m].forEach((l, y) => [...l].forEach((k, x) => { if (k > '0') { c.fillStyle = COLORES[m][k - 1]; c.fillRect(Math.floor(x * u), Math.floor(y * u), Math.ceil(u), Math.ceil(u)); } })); }
function gira(x, porPunto) {
    let px = null, ult, v = 0; const cv = x.cv; cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', e => { px = ult = e.clientX; v = 0; x.vel = 0; delete x.an.g; cv.setPointerCapture(e.pointerId); x.t0 = performance.now(); });
    cv.addEventListener('pointermove', e => { if (px === null) return; const n = performance.now(), dx = e.clientX - ult; ult = e.clientX; x.g += dx * porPunto; v = v * .6 + dx * porPunto / max(.008, (n - x.t0) / 1000) * .4; x.t0 = n; mueve(x); });
    const fin = e => { if (px === null) return; const toque = abs(e.clientX - px) < 6; px = null; if (toque && e.type === 'pointerup') x.toque?.(e); else { x.vel = max(-12, min(12, v)); mueve(x); } }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
}
const HACE = {
    esfera(x, d) { x.col = d.c.split(','); while (x.col.length < 3) x.col.push(x.col[x.col.length % d.c.split(',').length]); x.lleno ??= 0; x.t ??= 0; const l = +d.v; if (x.lleno !== l) va(x, 'lleno', l, 1300); va(x, 't', x.t + (x.nuevo ? 16 : 4), x.nuevo ? 13000 : 4000, sale);
        if (d.gira) x.siempre = dt => { x.t += dt; return true; }; x.plano = (c, w, h) => { const g = c.createRadialGradient(w * .38, h * .32, 0, w / 2, h / 2, w * .4); g.addColorStop(0, '#fff'); g.addColorStop(.3, x.col[0]); g.addColorStop(1, mezcla(x.col[1], '#000000', .7)); c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w * .39, 0, 7); c.fill(); c.strokeStyle = x.col[0]; c.lineWidth = w * .02; c.beginPath(); c.arc(w / 2, h / 2, w * .45, -PI / 2, -PI / 2 + 2 * PI * x.lleno); c.stroke(); }; },
    mineral(x, d) { const m = d.m, tipo = METALES.includes(m) ? METAL : GEMAS.includes(m) ? GEMA : SATEN, pal = [tinta('#000000'), ...COLORES[m].map(c => tinta(c, m === 'REDSTONE' ? .45 : .04))].flat(); x.malla = una(m, () => bloques(DIBUJOS[m])); if (x.nuevo) { x.g = -2 * PI; va(x, 'g', .5, 2600, larga); }
        x.vista = () => ({ giro: x.g, alza: .26, paleta: pal, tipo, aspero: tipo === METAL ? .3 : tipo === GEMA ? .12 : .5, alto: 2.35, luz: 1 }); x.plano = (c, w) => pixel(c, m, w); gira(x, .02); },
    luna(x) { const f = faseLunar(), pal = [0, 0, 0, 0]; x.malla = una('esfera', esfera); if (x.nuevo) { x.g = -1.6; x.sol = PI; va(x, 'g', 0, 3200); va(x, 'sol', PI - 2 * PI * f, 2600); } x.vista = () => ({ giro: x.g, alza: .1, paleta: pal, tipo: LUNA, luz: x.sol, alto: 2.12 }); x.plano = (c, w) => { c.fillStyle = '#c9c7c2'; c.beginPath(); c.arc(w / 2, w / 2, w * .46, 0, 7); c.fill(); }; gira(x, .01); },
    vinilo(x, d) { x.malla = una('disco', disco); x.v ??= 0; x.ritmo ??= 0; if (x.nuevo) { x.cae = 1; va(x, 'cae', 0, 900); } x.pon = si => { va(x, 'ritmo', si ? 1 : 0, si ? 900 : 1600); x.gira = si; mueve(x); }; x.siempre = dt => { x.v = (x.v + dt * x.ritmo * 3.49) % (2 * PI); return x.gira || x.ritmo > .01; }; x.gira = d.v === '1'; va(x, 'ritmo', x.gira ? 1 : 0, 900);
        x.vista = () => ({ giro: .22 + x.cae * 1.6, alza: -.42 - x.cae * .5, paleta: [0, 0, 0, 0], tipo: VINILO, aspero: .3, alto: 2.12, luz: 0, vuelta: x.v }); if (d.f) { x.foto = new Image(); x.foto.onload = () => mueve(x); x.foto.src = d.f; }
        // La carátula viene de otro sitio y no puede ser textura: se dibuja encima con la misma inclinación.
        x.encima = (c, cam) => { if (!x.foto?.naturalWidth) return; const R = .345, q = (a, b) => cam.pantalla(a, b, .017), o = q(0, 0), X = q(R, 0), Y = q(0, R), i = x.foto, l = min(i.naturalWidth, i.naturalHeight); c.save(); c.setTransform(X[0] - o[0], X[1] - o[1], o[0] - Y[0], o[1] - Y[1], o[0], o[1]); c.beginPath(); c.arc(0, 0, 1, 0, 7); c.clip(); c.rotate(x.v); c.drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) / 2, l, l, -1, -1, 2, 2); c.restore(); c.fillStyle = '#050505'; c.beginPath(); c.arc(o[0], o[1], (X[0] - o[0]) * .09, 0, 7); c.fill(); }; },
    cuerpo(x, d) {
        const caja = x.cv.parentElement, cols = d.c.split(','), claro = d.claro === '1', piel = claro ? '#b9c1cc' : '#59606a', sin_ = claro ? '#9aa5b4' : '#747c87'; x.entra ??= 0; x.pulso = 0; x.g ??= 0; if (x.nuevo) { x.g = -.9; va(x, 'g', 0, 1400); va(x, 'entra', 1, 1300); }
        x.vista = () => ({ giro: x.g, alza: .04, paleta: [piel, ...cols].flatMap((c, i) => tinta(i === 0 ? piel : c ? mezcla(sin_, c, x.entra) : sin_, i && i === x.m ? x.pulso : 0)), tipo: SATEN, aspero: .6, centroY: .9, alto: 1.98, luz: 1.1, suelo: -.002 });
        x.encima = (c, cam, w, h, e) => { const frente = cos(x.g) >= 0; if (x.frente !== frente) { x.frente = frente; caja.classList.toggle('atras', !frente); }
            for (const b of caja.querySelectorAll(frente ? '.deF [data-m]' : '.deB [data-m]')) { const p = x.malla?.puntos[+b.dataset.m + (frente ? 'F' : 'B')]; if (!p) continue; const izq = b.dataset.l === 'i', a = [1, -1].map(s => cam.pantalla(p[0] * s, p[1], p[2])).sort((m, n) => m[0] - n[0])[izq ? 0 : 1], y = (b.offsetTop + b.offsetHeight / 2) * e, x0 = izq ? 78 * e : w - 78 * e; c.strokeStyle = c.fillStyle = b.dataset.c; c.globalAlpha = .75; c.lineWidth = 1.2 * e; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + (a[0] - x0) * .35, y); c.lineTo(a[0], a[1]); c.stroke(); c.globalAlpha = 1; c.beginPath(); c.arc(a[0], a[1], 3 * e, 0, 7); c.fill(); } };
        x.toque = e => { if (!x.malla) return; const r = x.cv.getBoundingClientRect(), k = tocado(x.malla, camara(x.vista(), r.width, r.height), e.clientX - r.left, e.clientY - r.top); if (k > 0) { x.m = k; x.pulso = .9; va(x, 'pulso', 0, 900); mueve(x); setTimeout(() => x.cv.dispatchEvent(new CustomEvent('musculo', { bubbles: true, detail: k - 1 })), 200); } };
        x.voltea = () => { va(x, 'g', x.frente ? PI : 0, 900); mueve(x); }; gira(x, .012); cuerpoDe(d.s).then(m => { x.malla = m; mueve(x); }, () => {});
    },
};
/** Enciende los <canvas data-3="…"> que haya en [raiz]. */
export function enciende(raiz) { for (const cv of raiz.querySelectorAll('canvas[data-3]')) { if (cv.escena) continue; const tipo = cv.dataset[3], clave = cv.dataset.k || tipo + (cv.dataset.m || ''), viejo = recuerdo.get(clave); const x = viejo || { nuevo: true, g: 0, an: {} }; x.cv = cv; x.tipo = tipo; cv.escena = x; HACE[tipo](x, cv.dataset); x.nuevo = false; recuerdo.set(clave, x); mueve(x); } }
addEventListener('scroll', () => { for (const x of recuerdo.values()) if (x.cv.isConnected) mueve(x); }, { passive: true, capture: true });
addEventListener('resize', () => { for (const x of recuerdo.values()) if (x.cv.isConnected) mueve(x); });
