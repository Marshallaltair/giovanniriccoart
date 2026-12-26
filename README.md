# Giovanni Ricco — sito portfolio

Sito a pagina singola, interattivo: volo 3D in WebGL tra le tavole, galleria comics orizzontale,
anello 3D delle card Upper Deck, muro di locandine, node graph Nuke dei crediti, ritratto che segue il mouse.

## Avvio

```bash
npm install
npm run dev       # anteprima su http://localhost:5173
npm run build     # sito statico pronto da pubblicare in /dist
```

## Struttura

- `index.html` — tutto il markup della pagina
- `src/site.css` — stili (font: SF Pro sui Mac, Inter Variable altrove, da @fontsource)
- `src/site.js` — interazioni: GSAP + ScrollTrigger, Lenis (smooth scroll), three.js (volo iniziale)
- `public/img/` — immagini ottimizzate usate dalla pagina:
  `comic-NN.webp` / `comic-NN-s.webp` (tavole e miniature), `card-NNN.webp` (178 card Upper Deck),
  `ba-N-a/b.webp` (coppie ink/colour per il confronto nella galleria comics), `poster-*.webp` (locandine),
  `logo-*.png` (loghi bianchi usati come maschera), `portrait.webp`, `hl-vfx.webp`
- `public/media/` — video del ritratto interattivo (`face-lg.mp4`, `face-sm.mp4`) e poster frontali
- I vecchi componenti React in `src/components/` non sono più usati dalla pagina; `src/data/` serve ancora a `vite.config.js` per i meta SEO.

## Contenuti da aggiornare

- Filmografia: array `credits` (15 film principali, con regista) ed `extraFilms` (altri crediti IMDb) in `src/site.js`
- Posizione delle locandine principali sul muro: oggetto `SLOTS` in `src/site.js`
- Video del ritratto: `FRAMES`, `CENTER` e `HEAD` nella sezione `FACE` di `src/site.js` (stesso video all-intra di prima)

## Da sapere

- Il modulo contatti e il link alla pagina di Marker funzionano solo pubblicati sul dominio del sito.

## Pubblicazione su Cloudflare (Worker "giovanniriccoart")

- Il sito gira su un Cloudflare Worker con static assets: `wrangler.jsonc` serve `dist/` e passa `/api/*` a `worker/index.js`.
- Build command: `npm run build`; deploy: `npx wrangler deploy`.
- Il modulo contatti (`/api/contact`) è in `worker/index.js`: la cartella `functions/` è delle Cloudflare Pages e su un Worker non viene eseguita.
- Le email richiedono la variabile segreta RESEND_API_KEY sul Worker: `npx wrangler secret put RESEND_API_KEY` (oppure Dashboard → Workers → giovanniriccoart → Settings → Variables and Secrets).
- Non inserire mai la chiave Resend nel codice o nel repository. Dopo il deploy, verificare il form con un invio reale.

## Dentro il Mondo (esploratori 3D)

Pagina a sé, non collegata dalla home: `public/mondo/` → https://giovanniriccoart.com/mondo/

Nasce come artefatto Claude "Dentro il Mondo" e contiene tutti i luoghi, compresi Piramide, Shuttle, Himeji e Pompei
(le vecchie pagine `/piramide/` e `/shuttle/` sono state tolte: `public/_redirects` porta qui i loro indirizzi). Per aggiornarla:

1. Copiare i file dell'artefatto in `public/mondo/`, stessa struttura, percorsi relativi.
2. La CSP in `public/_headers` blocca CDN, Google Fonts e script inline: togliere le `importmap`, cambiare
   `from 'three'` in `from '/esploratori-lib/three/three.module.min.js'`, `from 'three/addons/…'` in `from '/esploratori-lib/three/…'`,
   `from 'three-mesh-bvh'` in `from '/esploratori-lib/three/three-mesh-bvh.js'` (three 0.180, mesh-bvh 0.9.1),
   e i font in `/esploratori-lib/fonts/fonts.css`.
3. `/mondo/*` ha una sua CSP con `frame-src 'self'`, perché i luoghi si aprono in un riquadro dello stesso sito.
4. Nell'`index.html`: `description`, `canonical`, meta `og:*`; l'anteprima del link è `og.jpg` 1200×630.
5. Ogni file deve stare sotto i 25 MB (limite degli asset su Cloudflare Workers).
6. Commit su `main`: Cloudflare pubblica da solo.

## Dentro la moto (esploratore 3D)

Pagina a sé, non collegata dalla home: `public/moto/` → https://giovanniriccoart.com/moto/

Nasce dall'artefatto Claude "Dentro la moto". Si aggiorna come `/mondo/` (stessi passi 1, 2, 4, 5, 6), con due differenze:
usa la CSP generale del sito, senza riquadri, e il font Barlow sta in `public/moto/font/`.
In più usa `geometries/RoundedBoxGeometry.js` e `utils/BufferGeometryUtils.js` di three 0.180 in `/esploratori-lib/three/`.

## Dentro l'automobile (esploratore 3D)

Pagina a sé, non collegata dalla home: `public/auto/` → https://giovanniriccoart.com/auto/

Nasce dall'artefatto Claude "Dentro l'automobile". Si aggiorna come `/moto/`: stessa CSP generale, stesse librerie in
`/esploratori-lib/three/`, font Barlow in `public/auto/font/`.

## Hooligans (gioco)

Pagina a sé, non collegata dalla home e non indicizzata: `public/hooligans/` → https://giovanniriccoart.com/hooligans/

- È la versione compilata dell'artefatto Claude "Hooligans": i file in `js/` non si modificano a mano, si rigenerano e si sostituiscono tutti insieme.
- Ha una sua CSP in `public/_headers`. Il video d'intro passa da `worker/index.js`, perché Safari chiede i filmati a pezzi.
