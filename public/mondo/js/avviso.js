// senza WebGL il globo non parte: lo dice invece di restare sul caricamento
{ const c = document.createElement('canvas'); let g = null; try { g = c.getContext('webgl2'); } catch {} if (g) g.getExtension('WEBGL_lose_context')?.loseContext(); else document.getElementById('stato').textContent = 'Questo browser non ha il 3D attivo. Apri il link con Chrome o Safari aggiornati.'; }
