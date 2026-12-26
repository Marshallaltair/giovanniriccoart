// Se il browser non ha il 3D, lo dice invece di restare fermo sul caricamento
(() => { let ok = false; try { const g = document.createElement('canvas').getContext('webgl2'); ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* niente 3D */ }
  const say = t => { const p = document.getElementById('pct'); if (p) p.textContent = t; };
  if (!ok) say('Questo browser non riesce a mostrare il 3D. Prova con Chrome, Safari o Firefox aggiornati.');
  else addEventListener('error', () => { if (document.getElementById('load') && !document.getElementById('load').classList.contains('done')) say('Qualcosa non si è caricato. Ricarica la pagina.'); }, true); })();
