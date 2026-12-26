// Ogni luogo è un punto sul globo; una città può contenere più monumenti.
// anno = quando il monumento è finito (o, se manca una data, quando si può dire che esiste): serve alla linea del tempo.
// apri = cartella dell'esploratore; con # si passa per il motore comune (monumenti/luoghi/<nome>.js). Se manca, il monumento è in preparazione.
export const ZONE = [
  { id: 'mondo', n: 'Tutto', ink: '#14235a' },
  { id: 'eu', n: 'Europa', ink: '#1f41ad', lat: 46, lon: 13, r: .36 },
  { id: 'af', n: 'Africa', ink: '#a8420d', lat: 6, lon: 20, r: .62 },
  { id: 'as', n: 'Asia', ink: '#a81c3a', lat: 24, lon: 95, r: .72 },
  { id: 'na', n: 'Nord e Centro America', ink: '#0b6457', lat: 34, lon: -96, r: .52 },
  { id: 'sa', n: 'Sud America', ink: '#00617a', lat: -16, lon: -58, r: .5 },
  { id: 'oc', n: 'Oceania', ink: '#3d5c1c', lat: -16, lon: 172, r: .95 },
  { id: 'orb', n: 'In orbita', ink: '#101a3f' }
];
export const LUOGHI = [
  { id: 'giza', z: 'af', c: 'Giza', p: 'Egitto', lat: 29.979, lon: 31.134, m: [
    { n: 'Grande Piramide', anno: -2560, q: 'circa 2560 a.C.', apri: 'piramide', t: 'La tomba di Cheope, da fuori e da dentro: il cantiere, lo spaccato, la Grande Galleria e le camere, con ciò che è certo separato da ciò che è solo ipotizzato.' }] },
  { id: 'pompei', z: 'eu', c: 'Pompei', p: 'Italia', lat: 40.751, lon: 14.487, m: [
    { n: 'Pompei, prima e dopo', anno: -600, q: 'dal VII secolo a.C. al 79 d.C.', apri: 'pompei', t: 'La città viva, l’eruzione del Vesuvio e quello che ne resta: le stesse strade prima e dopo.' }] },
  { id: 'himeji', z: 'as', c: 'Himeji', p: 'Giappone', lat: 34.839, lon: 134.694, m: [
    { n: 'Castello di Himeji', anno: 1609, q: '1609', apri: 'himeji', t: 'Sette piani da salire a piedi, l’assalto porta per porta e, a Kanazawa, il tempio dei ninja con le sue botole e i passaggi segreti.' }] },
  { id: 'shuttle', z: 'orb', c: 'Orbita terrestre', p: '', orbita: true, m: [
    { n: 'Space Shuttle', anno: 1981, q: 'in volo dal 1981 al 2011', apri: 'shuttle', t: 'L’unico monumento che si muove: cabina di pilotaggio, ponte intermedio e laboratorio, con la Terra che scorre sotto.' }] },

  { id: 'roma', z: 'eu', c: 'Roma', p: 'Italia', lat: 41.89, lon: 12.492, m: [
    { n: 'Colosseo', apri: 'monumenti#colosseo', anno: 80, q: '80 d.C.', t: 'Tito lo inaugura con cento giorni di giochi. Sotto l’arena c’erano montacarichi, gabbie e corridoi.' },
    { n: 'Pantheon', apri: 'monumenti#pantheon', anno: 125, q: 'circa 125 d.C.', t: 'Una cupola di 43 metri in calcestruzzo senza armatura: ancora oggi la più grande del suo genere.' },
    { n: 'Curia di Pompeo', apri: 'monumenti#curia', anno: -55, q: '55 a.C.', t: 'Qui Giulio Cesare viene ucciso il 15 marzo del 44 a.C. I resti sono a Largo Argentina.' }] },
  { id: 'parigi', z: 'eu', c: 'Parigi', p: 'Francia', lat: 48.857, lon: 2.32, m: [
    { n: 'Torre Eiffel', apri: 'monumenti#eiffel', anno: 1889, q: '1889', t: 'Più di 18.000 pezzi di ferro e due milioni e mezzo di rivetti. Doveva restare in piedi vent’anni.' },
    { n: 'Notre-Dame', apri: 'monumenti#notredame', anno: 1345, q: '1163-1345', t: 'Quasi due secoli di cantiere, l’incendio del 2019 e la riapertura nel dicembre 2024.' }] },
  { id: 'londra', z: 'eu', c: 'Londra', p: 'Regno Unito', lat: 51.503, lon: -.1, m: [
    { n: 'Tower Bridge', apri: 'monumenti#towerbridge', anno: 1894, q: '1894', t: 'Il ponte con le torri, che si apre per le navi. Spesso lo si chiama London Bridge, che invece è quello accanto.' },
    { n: 'Big Ben', apri: 'monumenti#bigben', anno: 1859, q: '1859', t: 'Il nome è della campana, più di 13 tonnellate. La torre che la ospita è alta 96 metri.' }] },
  { id: 'barcellona', z: 'eu', c: 'Barcellona', p: 'Spagna', lat: 41.404, lon: 2.174, m: [
    { n: 'Sagrada Família', apri: 'monumenti#sagrada', anno: 1882, q: 'cantiere dal 1882', t: 'Gaudí ci lavora per oltre quarant’anni ed è sepolto nella cripta. Le colonne si ramificano come alberi.' }] },
  { id: 'pisa', z: 'eu', c: 'Pisa', p: 'Italia', lat: 43.723, lon: 10.397, m: [
    { n: 'Torre di Pisa', apri: 'monumenti#pisa', anno: 1372, q: '1173-1372', t: 'Comincia a pendere già durante i lavori: per compensare, i piani alti sono costruiti storti.' }] },
  { id: 'atene', z: 'eu', c: 'Atene', p: 'Grecia', lat: 37.971, lon: 23.727, m: [
    { n: 'Partenone', apri: 'monumenti#partenone', anno: -432, q: '447-432 a.C.', t: 'Quasi nessuna linea è davvero dritta: colonne e gradini sono curvati apposta per ingannare l’occhio.' }] },
  { id: 'stonehenge', z: 'eu', c: 'Salisbury', p: 'Regno Unito', lat: 51.179, lon: -1.826, m: [
    { n: 'Stonehenge', apri: 'monumenti#stonehenge', anno: -2500, q: 'circa 2500 a.C.', t: 'Le pietre più piccole arrivano dal Galles, oltre 200 chilometri a ovest.' }] },
  { id: 'granada', z: 'eu', c: 'Granada', p: 'Spagna', lat: 37.176, lon: -3.588, m: [
    { n: 'Alhambra', apri: 'monumenti#alhambra', anno: 1370, q: 'XIII-XIV secolo', t: 'La reggia dei sultani nasridi: cortili d’acqua, stucchi e soffitti a stalattiti.' }] },
  { id: 'neuschwanstein', z: 'eu', c: 'Schwangau', p: 'Germania', lat: 47.558, lon: 10.75, m: [
    { n: 'Castello di Neuschwanstein', apri: 'monumenti#neuschwanstein', anno: 1886, q: '1869-1886', t: 'Il medioevo sognato da Ludwig II di Baviera. Mai finito, apre ai visitatori poche settimane dopo la sua morte.' }] },
  { id: 'mosca', z: 'eu', c: 'Mosca', p: 'Russia', lat: 55.753, lon: 37.623, m: [
    { n: 'San Basilio', apri: 'monumenti#sanbasilio', anno: 1561, q: '1555-1561', t: 'Otto chiese raccolte attorno a una nona, volute da Ivan il Terribile dopo la presa di Kazan.' }] },
  { id: 'istanbul', z: 'eu', c: 'Istanbul', p: 'Turchia', lat: 41.009, lon: 28.98, m: [
    { n: 'Santa Sofia', apri: 'monumenti#santasofia', anno: 537, q: '537', t: 'Costruita in meno di sei anni sotto Giustiniano. È stata chiesa, moschea, museo e di nuovo moschea.' }] },

  { id: 'abusimbel', z: 'af', c: 'Abu Simbel', p: 'Egitto', lat: 22.337, lon: 31.626, m: [
    { n: 'Templi di Abu Simbel', apri: 'monumenti#abusimbel', anno: -1250, q: 'XIII secolo a.C.', t: 'Negli anni Sessanta vengono tagliati in blocchi e rimontati 65 metri più in alto, per salvarli dalla diga di Assuan.' }] },
  { id: 'lalibela', z: 'af', c: 'Lalibela', p: 'Etiopia', lat: 12.032, lon: 39.041, m: [
    { n: 'Chiese di Lalibela', apri: 'monumenti#lalibela', anno: 1200, q: 'XII-XIII secolo', t: 'Undici chiese non costruite ma scavate nella roccia, dal tetto in giù.' }] },
  { id: 'djenne', z: 'af', c: 'Djenné', p: 'Mali', lat: 13.905, lon: -4.556, m: [
    { n: 'Grande Moschea', apri: 'monumenti#djenne', anno: 1907, q: '1907', t: 'Tutta in terra cruda. Ogni anno la città intera si ritrova a rifarle l’intonaco.' }] },
  { id: 'zimbabwe', z: 'af', c: 'Masvingo', p: 'Zimbabwe', lat: -20.268, lon: 30.934, m: [
    { n: 'Grande Zimbabwe', apri: 'monumenti#zimbabwe', anno: 1300, q: 'XI-XV secolo', t: 'Mura alte fino a 11 metri, senza un filo di malta. Hanno dato il nome al Paese.' }] },

  { id: 'petra', z: 'as', c: 'Petra', p: 'Giordania', lat: 30.329, lon: 35.444, m: [
    { n: 'Il Tesoro di Petra', apri: 'monumenti#petra', anno: 20, q: 'I secolo d.C.', t: 'Una facciata di quasi 40 metri scolpita nell’arenaria dai Nabatei, in fondo a una gola.' }] },
  { id: 'agra', z: 'as', c: 'Agra', p: 'India', lat: 27.175, lon: 78.042, m: [
    { n: 'Taj Mahal', apri: 'monumenti#tajmahal', anno: 1653, q: '1632-1653', t: 'Il mausoleo di Mumtaz Mahal, voluto dal marito Shah Jahan. La simmetria è rotta solo dalla tomba di lui.' }] },
  { id: 'angkor', z: 'as', c: 'Siem Reap', p: 'Cambogia', lat: 13.413, lon: 103.867, m: [
    { n: 'Angkor Wat', apri: 'monumenti#angkor', anno: 1150, q: 'XII secolo', t: 'Una montagna sacra di pietra dentro un fossato largo quasi 200 metri. Nasce indù, diventa buddhista.' }] },
  { id: 'borobudur', z: 'as', c: 'Magelang', p: 'Indonesia', lat: -7.608, lon: 110.204, m: [
    { n: 'Borobudur', apri: 'monumenti#borobudur', anno: 825, q: 'IX secolo', t: 'Si sale girando in tondo, terrazza dopo terrazza, lungo più di 2.600 pannelli scolpiti.' }] },
  { id: 'pechino', z: 'as', c: 'Pechino', p: 'Cina', lat: 39.916, lon: 116.397, m: [
    { n: 'Città Proibita', apri: 'monumenti#cittaproibita', anno: 1420, q: '1406-1420', t: 'La casa di ventiquattro imperatori, chiusa a tutti gli altri per quasi cinque secoli.' },
    { n: 'Grande Muraglia', apri: 'monumenti#muraglia', anno: 1570, q: 'tratto Ming, XIV-XVII secolo', t: 'Il tratto più famoso, a nord della città: torri di guardia lungo il filo delle montagne.' }] },
  { id: 'xian', z: 'as', c: 'Xi’an', p: 'Cina', lat: 34.384, lon: 109.279, m: [
    { n: 'Esercito di terracotta', apri: 'monumenti#terracotta', anno: -210, q: 'circa 210 a.C.', t: 'Migliaia di soldati a guardia del primo imperatore. Li trovano nel 1974 dei contadini che scavano un pozzo.' }] },

  { id: 'newyork', z: 'na', c: 'New York', p: 'Stati Uniti', lat: 40.7, lon: -74.02, m: [
    { n: 'Statua della Libertà', apri: 'monumenti#liberta', anno: 1886, q: '1886', t: 'Una pelle di rame spessa poco più di due millimetri, appesa allo scheletro progettato da Gustave Eiffel.' },
    { n: 'Ponte di Brooklyn', apri: 'monumenti#brooklyn', anno: 1883, q: '1883', t: 'Quando apre è il ponte sospeso più lungo del mondo. Emily Roebling segue il cantiere al posto del marito malato.' }] },
  { id: 'sanfrancisco', z: 'na', c: 'San Francisco', p: 'Stati Uniti', lat: 37.82, lon: -122.478, m: [
    { n: 'Golden Gate', apri: 'monumenti#goldengate', anno: 1937, q: '1937', t: 'Una campata di 1.280 metri, record mondiale per ventisette anni.' }] },
  { id: 'chichen', z: 'na', c: 'Chichén Itzá', p: 'Messico', lat: 20.684, lon: -88.568, m: [
    { n: 'El Castillo', apri: 'monumenti#castillo', anno: 1000, q: 'IX-XII secolo', t: 'Dentro la piramide ce n’è una più vecchia. Agli equinozi l’ombra disegna un serpente lungo la scala.' }] },
  { id: 'teotihuacan', z: 'na', c: 'Teotihuacan', p: 'Messico', lat: 19.692, lon: -98.844, m: [
    { n: 'Piramide del Sole', apri: 'monumenti#sole', anno: 200, q: 'circa 200 d.C.', t: 'Domina una città enorme già abbandonata quando arrivano gli Aztechi, che le danno il nome.' }] },

  { id: 'machupicchu', z: 'sa', c: 'Cusco', p: 'Perù', lat: -13.163, lon: -72.545, m: [
    { n: 'Machu Picchu', apri: 'monumenti#machupicchu', anno: 1450, q: 'circa 1450', t: 'Una città inca a 2.430 metri, con metà del lavoro nascosto sotto terra: drenaggi e fondazioni.' }] },
  { id: 'rio', z: 'sa', c: 'Rio de Janeiro', p: 'Brasile', lat: -22.952, lon: -43.211, m: [
    { n: 'Cristo Redentore', apri: 'monumenti#cristo', anno: 1931, q: '1931', t: 'Trenta metri di cemento armato rivestiti di tesserine di pietra saponaria.' }] },

  { id: 'rapanui', z: 'oc', c: 'Isola di Pasqua', p: 'Cile', lat: -27.126, lon: -109.277, m: [
    { n: 'Moai di Rapa Nui', apri: 'monumenti#moai', anno: 1400, q: 'XIII-XVI secolo', t: 'Quasi mille statue scolpite nella stessa cava. Sotto terra molte continuano, con busto e braccia.' }] },
  { id: 'sydney', z: 'oc', c: 'Sydney', p: 'Australia', lat: -33.857, lon: 151.215, m: [
    { n: 'Opera House', apri: 'monumenti#opera', anno: 1973, q: '1973', t: 'Tutti i gusci sono spicchi della stessa sfera: l’idea che ha reso possibile costruirli.' }] },
  { id: 'nanmadol', z: 'oc', c: 'Pohnpei', p: 'Micronesia', lat: 6.845, lon: 158.334, m: [
    { n: 'Nan Madol', apri: 'monumenti#nanmadol', anno: 1200, q: 'dal XII secolo', t: 'Un centinaio di isolotti artificiali fatti di prismi di basalto impilati, in mezzo alla laguna.' }] }
];
