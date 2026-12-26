import * as THREE from '/esploratori-lib/three/three.module.min.js';
import { ZONE, LUOGHI } from './luoghi.js';
import { creaGlobo, vec, orbita } from './globo.js';
import { BOLLI, bollo, timbro, segna, quanti, vesti } from './bolli.js';
const $ = i => document.getElementById(i), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, stretto = () => innerWidth <= 820, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pronto = l => l.m.some(m => m.apri), tutti = LUOGHI.flatMap(l => l.m), chiave = m => m.apri.split('#').pop(), Z = Object.fromEntries(ZONE.map(z => [z.id, z]));

/* ---------- scena ---------- */
const ren = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true }); ren.outputColorSpace = THREE.LinearSRGBColorSpace;
const cam = new THREE.PerspectiveCamera(40, 1, .02, 100), tl = new THREE.TextureLoader();
const grande = !matchMedia('(pointer:coarse)').matches && ren.capabilities.maxTextureSize >= 8192;
const [giorno, notte] = await Promise.all([tl.loadAsync(grande ? 'giorno8.jpg' : 'giorno.jpg'), tl.loadAsync('notte.jpg')]).catch(e => { $('stato').textContent = 'Il globo non si è caricato. Ricarica la pagina.'; throw e; });
const G = creaGlobo(giorno, notte);
let W = 1, H = 1, tH = .3, tV = .3, D0 = 4;
const vista = { lat: 30, lon: 22, d: 4, ox: 0, oy: 0 }; let volo = null, segue = null, vLat = 0, vLon = 0, toccato = false;
const distPer = r => 1 + r / Math.min(tH, tV * .8);           // distanza da cui si vede un cerchio di raggio r (in raggi terrestri)
function misura() {
  const primo = W === 1, era = vista.d / D0; W = innerWidth; H = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setSize(W, H, false);
  cam.aspect = W / H; tV = Math.tan(20 * Math.PI / 180); tH = tV * W / H;
  D0 = 1.05 / Math.sin(Math.atan(Math.min(tH * 1.02, tV * (1 - ($('dock').offsetHeight || 190) / H) * .9))); vista.d = primo ? D0 : clamp(era * D0, 1.2, D0 * 1.25);
}
addEventListener('resize', misura); misura();
function vola(lat, lon, d) {
  segue = null; vLat = vLon = 0; const dl = ((lon - vista.lon) % 360 + 540) % 360 - 180, a = Math.hypot(dl, lat - vista.lat);
  volo = { t: 0, T: calmo ? .001 : 1.1 + a / 120, da: { ...vista }, lat, lon: vista.lon + dl, d, arco: Math.min(a / 90, 1) * .5 };
}

/* ---------- segnaposto ---------- */
const ORB = '<svg viewBox="0 0 24 24"><path d="M12 1.5c1.3 1 1.9 2.7 1.9 4.8v5.2l6.6 6.7v2.3h-5.9l-.7 1.6h-3.8l-.7-1.6H3.500v-2.3l6.600-6.700V6.300c0-2.100.6-3.800 1.900-4.800z"/></svg>';
const pins = LUOGHI.map(l => {
  const b = el('button', 'pin' + (pronto(l) ? ' ok' : '') + (l.orbita ? ' orb' : '')), i = el('i'), s = el('span', '', l.m.length > 1 ? l.c : l.m[0].n);
  if (l.orbita) i.innerHTML = ORB; if (l.m.length > 1) s.append(el('b', '', l.m.length));
  b.style.setProperty('--ink', Z[l.z].ink); b.append(i, s); b.setAttribute('aria-label', `${l.m.map(m => m.n).join(', ')}, ${l.c}`); b.onclick = () => apri(l); $('pins').append(b);
  return { l, b, s, w: s.offsetWidth, v: l.orbita ? new THREE.Vector3() : vec(l.lat, l.lon, 1.001), x: 0, y: 0, su: false, vivo: true };
});
const ordine = [...pins].sort((a, b) => pronto(b.l) - pronto(a.l) || b.l.m.length - a.l.m.length);
document.fonts?.ready.then(() => pins.forEach(p => p.w = p.s.offsetWidth));
const pr = new THREE.Vector3(), dir = new THREE.Vector3(); let scelto = null, anno = 9999;
const davanti = v => { dir.copy(v).sub(cam.position); const L = dir.length(); dir.divideScalar(L); const b = -dir.dot(cam.position), h = cam.position.lengthSq() - b * b; return b < 0 || h > 1 || L < b - Math.sqrt(1 - h) + .012; };
function piazza() {
  const ap = !$('card').hidden, basso = stretto() && ap, box = [...document.querySelectorAll('#head h1, #cerca')].map(e => { const r = e.getBoundingClientRect(); return [r.left - 6, r.top, r.right + 6, r.bottom + 4]; }), fondo = H - (basso ? $('card') : $('dock')).offsetHeight - 14; if (ap && !basso) box.push([0, 0, $('card').offsetWidth, H]);
  for (const p of ordine) {
    pr.copy(p.v).project(cam); p.x = (pr.x + 1) / 2 * W; p.y = (1 - pr.y) / 2 * H;
    p.su = p.vivo && pr.z < 1 && p.x > -20 && p.x < W && p.y > -20 && p.y < fondo && davanti(p.v) && !(p.x > box[0][0] - 8 && p.x < box[0][2] && p.y < box[0][3]);
    p.b.style.visibility = p.su ? 'visible' : 'hidden'; if (p.su) p.b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
  }
  for (const p of [...ordine].sort((a, b) => (b === scelto) - (a === scelto))) if (p.su) {   // le etichette che si accavallano restano spente
    const o = p.l.orbita ? 23 : pronto(p.l) ? 16 : 12, sx = p.x + o + p.w > W - 6 || (p.x - o - p.w > 6 && p !== scelto && box.some(b => p.x + o - 2 < b[2] && p.x + o + p.w + 2 > b[0] && p.y - 15 < b[3] && p.y + 15 > b[1])), a = sx ? [p.x - o - p.w - 2, p.y - 15, p.x - o + 2, p.y + 15] : [p.x + o - 2, p.y - 15, p.x + o + p.w + 2, p.y + 15];
    const ko = p !== scelto && (box.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) || ordine.some(k => k !== p && k.su && (pronto(k.l) || !pronto(p.l)) && k.x > a[0] - 6 && k.x < a[2] + 6 && Math.abs(k.y - p.y) < (pronto(k.l) ? 24 : 18)));
    p.b.classList.toggle('sx', sx);
    p.b.classList.toggle('mute', ko); if (!ko) box.push(a);
  }
}

/* ---------- scheda di un luogo ---------- */
const nomi = m => [m.n, m.q], citta = l => l.orbita ? 'In orbita' : l.c;
function apri(l, fly = true, m = l.m[0]) {
  scelto = pins.find(p => p.l === l); pins.forEach(p => p.b.classList.toggle('sel', p === scelto)); scheda(l, m); toccato = true;
  if (l.orbita) { volo = null; segue = { t: 0, da: { ...vista } }; } else if (fly) vola(l.lat, l.lon, Math.min(vista.d, distPer(.2)));
}
function scheda(l, m) {
  const c = vesti($('card'), chiave(m)), n = l.m.length, f = el('div', 'bolli' + (n === 2 ? ' due' : n > 2 ? ' tre' : '')); c.className = 'foglio ' + (stretto() ? 'su' : 'dx');
  for (const k of l.m) { const b = bollo(chiave(k), n === 1 ? nomi(k) : null, citta(l)); if (n === 1) { f.append(b); continue; } const g = el('button'); g.setAttribute('aria-pressed', k === m); g.setAttribute('aria-label', k.n); g.append(b); g.onclick = () => scheda(l, k); f.append(g); }
  const t = el('div'), fai = el('div', 'fai'), v = el('button', 'azione', 'Entra'), x = el('button', 'testo', 'Chiudi'), dove = [l.c, l.p].filter(Boolean).join(', ');
  t.append(el('h2', '', m.n), el('p', 'dove', dove + (n > 1 || !BOLLI[chiave(m)] ? `, ${m.q}` : ''))); v.onclick = () => entra(m, l); x.onclick = chiudi; fai.append(v, x); c.replaceChildren(f, t, el('p', 'che', m.t), fai); c.hidden = false;
}
function chiudi() { $('card').hidden = true; segue = null; scelto?.b.classList.remove('sel'); scelto = null; }

/* ---------- dentro un esploratore: prima si timbra il bollo, poi si entra ---------- */
let dentro = false;
function conta() { $('visti').textContent = quanti() ? `${quanti()}/${tutti.length}` : ''; $('quanti').textContent = quanti() ? `${quanti()} di ${tutti.length} visitati` : `${tutti.length} luoghi`; }
function entra(m, l) {
  if (dentro) return; dentro = true; const id = chiave(m), nuovo = segna(id), bolli = $('card').querySelectorAll('.fb'), mio = bolli[l.m.indexOf(m)];
  if (nuovo) { conta(); striscia(); if (mio) { const t = timbro(id, citta(l)); t.classList.add('batte'); mio.append(t); } }
  setTimeout(() => {
    const [c, h] = m.apri.split('#'), f = el('iframe'); f.src = c + '/index.html' + (h ? '#' + h : ''); f.title = m.n; f.allow = 'fullscreen; autoplay'; f.onload = () => f.focus();
    vesti($('sala'), id); $('sala').firstElementChild.hidden = !!h; $('titolo').textContent = m.n; $('sala').append(f); $('sala').hidden = false; if (!h) $('esci').focus(); try { history.pushState({ dentro: id }, ''); } catch {}   // il tasto indietro del telefono torna al globo
  }, nuovo && !calmo ? 620 : 0);
}
const fuori = () => { $('sala').querySelector('iframe')?.remove(); $('sala').hidden = true; dentro = false; };
// Safari (e ogni browser su iPhone) non riconosce e.source come la finestra del riquadro: basta il messaggio, che può solo chiudere
const esci = () => { if (!dentro) return; fuori(); if (history.state?.dentro) history.back(); };
$('esci').onclick = esci; addEventListener('message', e => { if (e.data === 'mondo:esci') esci(); });
addEventListener('popstate', () => { if (dentro && !history.state?.dentro) fuori(); }); if (history.state?.dentro) history.replaceState(null, '');

/* ---------- striscia di bolli, in ordine di tempo ---------- */
let zonaOra = 'mondo'; const inFila = LUOGHI.flatMap(l => l.m.map(m => ({ l, m }))).sort((a, b) => a.m.anno - b.m.anno);
function striscia() {
  const s = $('striscia'), x = s.scrollLeft; s.replaceChildren(...inFila.filter(({ l }) => zonaOra === 'mondo' || l.z === zonaOra).map(({ l, m }) => { const b = el('button'); b.append(bollo(chiave(m), null, citta(l))); b.setAttribute('aria-label', `${m.n}, ${l.c}, ${m.q}`); b.title = `${m.n}, ${m.q}`; b.dataset.anno = m.anno; b.classList.toggle('no', m.anno > anno); b.onclick = () => { if (m.anno > anno) { $('quando').value = 1000; filtra(); } apri(l, true, m); }; return b; })); s.scrollLeft = x;
}

/* ---------- continenti e linea del tempo ---------- */
for (const z of ZONE) { const b = el('button', '', z.n); b.setAttribute('aria-pressed', z.id === 'mondo'); b.onclick = () => {
  toccato = true; chiudi(); zona(z.id); if (z.id === 'orb') apri(LUOGHI.find(l => l.orbita)); else if (z.id === 'mondo') vola(25, vista.lon, D0); else vola(z.lat, z.lon, Math.min(distPer(z.r), D0)); }; b.dataset.z = z.id; $('zone').append(b); }
const zona = id => { $('zone').querySelectorAll('[data-z]').forEach(b => b.setAttribute('aria-pressed', b.dataset.z === id)); $('dock').style.setProperty('--ink', Z[id].ink); $('dock').style.setProperty('--acc', '#fff'); if (id !== zonaOra) { zonaOra = id; striscia(); $('striscia').scrollLeft = 0; } };
const TAPPE = [[0, -3000], [200, 0], [400, 1000], [600, 1500], [800, 1800], [1000, 2026]];   // i secoli recenti hanno più spazio
const inAnno = v => { for (let i = 1; i < TAPPE.length; i++) { const [a, A] = TAPPE[i - 1], [b, B] = TAPPE[i]; if (v <= b) return A + (B - A) * (v - a) / (b - a); } return 2026; };
const inPos = y => { for (let i = 1; i < TAPPE.length; i++) { const [a, A] = TAPPE[i - 1], [b, B] = TAPPE[i]; if (y <= B) return a + (b - a) * (y - A) / (B - A); } return 1000; };
const tacche = tutti.map(m => { const i = el('i', m.apri ? 'ok' : ''); i.style.left = inPos(m.anno) / 10 + '%'; $('tacche').append(i); return { m, i }; });
function filtra() {
  const v = +$('quando').value, oggi = v >= 1000, y = Math.round(inAnno(v)); anno = oggi ? 9999 : y;
  $('anno').textContent = oggi ? 'Oggi' : y < 0 ? `${-y} a.C.` : `${Math.max(y, 1)} d.C.`; $('quando').setAttribute('aria-valuetext', $('anno').textContent);
  const n = tutti.filter(m => m.anno <= anno).length; $('conta').textContent = `${n} di ${tutti.length}`;
  tacche.forEach(t => t.i.classList.toggle('no', t.m.anno > anno));
  pins.forEach(p => p.vivo = p.l.m.some(m => m.anno <= anno)); G.linea.visible = pins.find(p => p.l.orbita).vivo;
  let ult = null; $('striscia').querySelectorAll('button').forEach(b => { const no = b.dataset.anno > anno; b.classList.toggle('no', no); if (!no) ult = b; }); if (toccato && ult && !oggi) $('striscia').scrollTo({ left: ult.offsetLeft - $('striscia').clientWidth / 2, behavior: 'instant' });
  if (scelto && !scelto.vivo) chiudi();
}
$('quando').oninput = () => { toccato = true; filtra(); }; filtra();
zona('mondo'); striscia(); conta();

/* ---------- elenco ---------- */
const liscio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
function righe() {
  const q = liscio($('testo').value.trim()), r = $('righe'); r.replaceChildren(); conta();
  for (const z of ZONE.slice(1)) {
    const v = inFila.filter(({ l, m }) => l.z === z.id && (!q || liscio([m.n, l.c, l.p, z.n].join(' ')).includes(q))); if (!v.length) continue;
    const f = el('section', 'fascia'), g = el('div', 'fila'); f.style.setProperty('--fondo', z.ink); f.append(el('h3', '', z.n), g); r.append(f);
    for (const { l, m } of v) { const b = el('button'); b.append(bollo(chiave(m), null, citta(l)), el('b', '', m.n), el('small', '', [l.orbita ? '' : l.p, m.q].filter(Boolean).join(', '))); b.onclick = () => { $('lista').hidden = true; if (m.anno > anno) $('quando').value = 1000; filtra(); apri(l, true, m); }; g.append(b); }
  }
  if (!r.childElementCount) r.append(el('p', '', 'Nessun luogo con questo nome. Prova con la città o il Paese.'));
}
$('testo').oninput = righe; $('cerca').onclick = () => { $('testo').value = ''; righe(); $('lista').hidden = false; $('lista').scrollTop = 0; if (!stretto()) $('testo').focus(); }; $('lista').querySelector('.x').onclick = () => $('lista').hidden = true;
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('lista').hidden) $('lista').hidden = true; else if (!$('card').hidden) chiudi(); });

/* ---------- trascina, zoom, tocco ---------- */
const dita = new Map(); let mosso = 0, passo = 0; const cv = $('gl');
const zoom = k => { volo = null; toccato = true; if (segue) segue = null; vista.d = clamp(1 + (vista.d - 1) * k, 1.2, D0 * 1.25); };
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); if (dita.size === 1) mosso = 0; else mosso = 99; volo = null; vLat = vLon = 0; passo = 0; toccato = true; };
cv.onpointermove = e => {
  const d = dita.get(e.pointerId); if (!d) { const p = vicino(e.clientX, e.clientY); cv.style.cursor = p ? 'pointer' : ''; return; }
  const x = e.clientX - d[0], y = e.clientY - d[1]; dita.set(e.pointerId, [e.clientX, e.clientY]);
  if (dita.size === 2) { const o = [...dita].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(d[0] - o[0], d[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 0 && b > 0) zoom(a / b); return; }
  mosso += Math.abs(x) + Math.abs(y); if (mosso < 5) return; segue = null;
  const k = Math.min(vista.d - 1, 1.6) * 2 * tV / H * 57.3; vLon = -x * k / Math.max(.35, Math.cos(vista.lat * Math.PI / 180)); vLat = y * k; vista.lon += vLon; vista.lat = clamp(vista.lat + vLat, -80, 80); passo = performance.now();
};
cv.onpointerup = cv.onpointercancel = e => {
  dita.delete(e.pointerId); if (performance.now() - passo > 60 || calmo) vLat = vLon = 0;
  if (mosso < 6 && e.type === 'pointerup') { const p = vicino(e.clientX, e.clientY); if (p) apri(p.l); else chiudi(); }
};
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0022)); }, { passive: false });
function vicino(x, y) { let m = null, md = 30; for (const p of pins) if (p.su) { const d = Math.hypot(p.x - x, p.y - y) - (pronto(p.l) ? 5 : 0); if (d < md) { md = d; m = p; } } return m; }

/* ---------- ciclo ---------- */
const orb = pins.find(p => p.l.orbita); let tOrb = -.45, ultimo = 0;
const morb = t => t * t * (3 - 2 * t);
export function passoScena(dt) {
  tOrb += dt * .022; orbita(tOrb, orb.v); G.fase.value = tOrb / (Math.PI * 2);
  if (volo) { volo.t = Math.min(1, volo.t + dt / volo.T); const k = morb(volo.t), a = volo.da; vista.lat = a.lat + (volo.lat - a.lat) * k; vista.lon = a.lon + (volo.lon - a.lon) * k; vista.d = a.d + (volo.d - a.d) * k + volo.arco * Math.sin(Math.PI * k) * Math.max(0, D0 - Math.max(a.d, volo.d)) * .5; if (volo.t >= 1) volo = null; }
  else if (segue) { segue.t = Math.min(1, segue.t + dt / (calmo ? .001 : 1.6)); const k = morb(segue.t), v = orb.v, la = Math.asin(v.y / v.length()) * 57.29578, lo = Math.atan2(-v.z, v.x) * 57.29578, a = segue.da, dl = ((lo - a.lon) % 360 + 540) % 360 - 180; if (segue.lo == null) segue.lo = a.lon + dl; segue.lo += ((lo - segue.lo) % 360 + 540) % 360 - 180; vista.lat = a.lat + (la - 6 - a.lat) * k; vista.lon = a.lon + (segue.lo - a.lon) * k; vista.d = a.d + (Math.min(a.d, distPer(.55)) - a.d) * k; }
  else if (!dita.size) { const f = Math.exp(-dt * 3.4); vLat *= f; vLon *= f; vista.lat = clamp(vista.lat + vLat * dt * 60, -80, 80); vista.lon += vLon * dt * 60; if (!toccato && !calmo) vista.lon += dt * 1.4; }
  // la scheda sposta il globo nello spazio che resta libero
  const ap = !$('card').hidden, k = 1 - Math.exp(-dt * 5), dk = $('dock').offsetHeight, tx = ap && !stretto() ? -216 : 0, ty = (stretto() && ap ? $('card').offsetHeight + 40 : dk - 30) / 2;
  vista.ox += (tx - vista.ox) * k; vista.oy += (ty - vista.oy) * k; cam.setViewOffset(W, H, vista.ox, vista.oy, W, H);
  vec(vista.lat, vista.lon, vista.d, cam.position); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  vec(clamp(vista.lat * .6 + 14, -30, 50), vista.lon - 48, 1, G.sole);
  ren.render(G.scene, cam); piazza();
}
function giro(t) { requestAnimationFrame(giro); const dt = Math.min(.05, (t - ultimo) / 1000); ultimo = t; if (!dentro && !self.__fermo) passoScena(dt); }
self.__prova = { passo: passoScena, apri: id => apri(LUOGHI.find(l => l.id === id)), vista, pins };
passoScena(.016); requestAnimationFrame(giro); $('load').classList.add('via'); setTimeout(() => $('load').remove(), 900);
