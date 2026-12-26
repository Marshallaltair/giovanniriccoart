// ritorno al globo: attivo subito, anche mentre il luogo si sta costruendo
for (const b of document.querySelectorAll('.esci')) { if (parent !== self) b.onclick = () => parent.postMessage('mondo:esci', '*'); else b.hidden = true; }
