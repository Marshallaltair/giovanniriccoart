// I francobolli: un'incisione a due inchiostri per ogni luogo, ricavata dal suo modello 3D.
// formato (v verticale, o orizzontale), inchiostro, cielo, accento leggibile sull'inchiostro. Gli stessi colori vestono le schermate del luogo.
export const BOLLI = {
  colosseo: ['o', '#1b2a5c', '#f08a24', '#f08a24'],
  pantheon: ['v', '#5a1d2e', '#5fb3c9', '#5fb3c9'],
  curia: ['o', '#6b1f1a', '#e8b93a', '#e8b93a'],
  partenone: ['o', '#24304f', '#3f8fd0', '#69a8da'],
  stonehenge: ['o', '#1f3a3c', '#e06a4e', '#e99480'],
  petra: ['v', '#7a1f1c', '#38a3a5', '#7cc2c4'],
  abusimbel: ['o', '#5c2a12', '#2f9bc2', '#6ab7d3'],
  terracotta: ['o', '#5b1a16', '#d8a12a', '#d8a12a'],
  sole: ['o', '#7a2118', '#3aa88f', '#7dc6b5'],
  notredame: ['v', '#1f2b5e', '#e9a0a8', '#e9a0a8'],
  eiffel: ['v', '#1c2c4c', '#f2b632', '#f2b632'],
  bigben: ['v', '#3a1f45', '#7cc0b2', '#7cc0b2'],
  towerbridge: ['o', '#123f6b', '#f3c1a0', '#f3c1a0'],
  sagrada: ['v', '#6b2a16', '#6cb0dd', '#83bce2'],
  pisa: ['v', '#1d3b52', '#ee7d5a', '#f19173'],
  alhambra: ['o', '#7a2a16', '#4aa6a0', '#91c9c5'],
  santasofia: ['o', '#2b2a66', '#f0a63c', '#f0a63c'],
  sanbasilio: ['v', '#8a1622', '#58b7d6', '#7dc7df'],
  neuschwanstein: ['v', '#1f3264', '#a7cf8b', '#a7cf8b'],
  tajmahal: ['v', '#2b2560', '#f28fa0', '#f28fa0'],
  angkor: ['o', '#1f4a35', '#f0b429', '#f0b429'],
  borobudur: ['o', '#3b2742', '#8fc4a0', '#8fc4a0'],
  cittaproibita: ['o', '#8f1717', '#f4c430', '#f4c430'],
  muraglia: ['o', '#1e4636', '#e97a4b', '#efa07e'],
  lalibela: ['v', '#7c1f1a', '#e8c04a', '#e8c04a'],
  djenne: ['o', '#6a3210', '#3b9fd1', '#7ec0e1'],
  zimbabwe: ['o', '#2a4522', '#ef9a3d', '#f0a24d'],
  liberta: ['v', '#12474a', '#f26b4e', '#f69d8a'],
  brooklyn: ['v', '#4a2418', '#8fb7e0', '#8fb7e0'],
  goldengate: ['v', '#a02a14', '#7fc6c2', '#b8dfdd'],
  castillo: ['o', '#1d4d49', '#f0b03c', '#f1b64c'],
  cristo: ['v', '#21305e', '#4fb37e', '#5db988'],
  moai: ['o', '#23304a', '#f07f5c', '#f18969'],
  opera: ['o', '#0f4d73', '#f5c04a', '#f5c04a'],
  nanmadol: ['o', '#243b2a', '#5cc0b8', '#5cc0b8'],
  machupicchu: ['v', '#23482a', '#a4cde6', '#a4cde6'],
  piramide: ['o', '#6d2a14', '#f3b13b', '#f3b13b'],
  himeji: ['v', '#1f2f5c', '#f4a6b4', '#f4a6b4'],
  pompei: ['o', '#2a2440', '#d9502e', '#e48269'],
  shuttle: ['o', '#0d1c45', '#1d4fa3', '#7694c7']
};
const dir = new URL('../bolli/', import.meta.url), mesi = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
/* visite: restano nel browser di chi guarda */
let memo = null; const leggi = () => { if (memo) return memo; try { memo = JSON.parse(localStorage.getItem('mondo.visti')) || {}; } catch { memo = {}; } return memo; };
export const visto = id => leggi()[id], quanti = () => Object.keys(leggi()).filter(k => BOLLI[k]).length;
export function segna(id) { const v = leggi(); if (v[id]) return false; v[id] = Date.now(); try { localStorage.setItem('mondo.visti', JSON.stringify(v)); } catch { /* senza memoria il timbro dura fino alla chiusura */ } return true; }
export const vesti = (e, id) => { const b = BOLLI[id]; if (b) { e.style.setProperty('--ink', b[1]); e.style.setProperty('--cielo', b[2]); e.style.setProperty('--acc', b[3]); } return e; };
let n = 0;
export function timbro(id, luogo) {
  const d = new Date(visto(id) || Date.now()), s = el('span', 'timbro'), k = 'giro' + n++, t = (luogo || '').replace(/[&<>]/g, '');
  s.innerHTML = `<svg viewBox="0 0 170 100" aria-hidden="true"><defs><path id="${k}" d="M50 50m-34 0a34 34 0 1 1 68 0a34 34 0 1 1 -68 0"/></defs><g fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="28"/>${[22, 36, 50, 64, 78].map(y => `<path d="M${50 + Math.sqrt(Math.max(0, 2210 - (y - 50) ** 2))} ${y}q9 -8 18 0t18 0t18 0t18 0"/>`).join('')}</g><g fill="currentColor" text-anchor="middle"><text font-size="13" font-weight="700" letter-spacing="1"><textPath href="#${k}" startOffset="25%">${t}</textPath></text><text x="50" y="48" font-size="17" font-weight="700">${d.getDate()} ${mesi[d.getMonth()]}</text><text x="50" y="64" font-size="15" font-weight="700">${d.getFullYear()}</text></g></svg>`; return s;
}
/* testo: [nome, data] stampato nel margine, solo nei formati grandi */
export function bollo(id, testo, luogo) {
  const b = BOLLI[id], f = vesti(el('span', 'fb ' + b[0]), id), c = el('span', 'carta'), i = new Image(); i.alt = ''; i.decoding = 'async'; i.loading = 'lazy'; [i.width, i.height] = b[0] === 'v' ? [600, 750] : [750, 600]; i.src = new URL(id + '.webp', dir).href; i.draggable = false; c.append(i);
  if (testo) { const p = el('span', 'riga'); p.append(el('b', '', testo[0]), el('span', '', testo[1])); c.append(p); } f.append(c); if (visto(id)) f.append(timbro(id, luogo)); return f;
}
