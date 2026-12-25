// Testi, punti di vista, volumi percorribili. Coordinate: X verso il muso, Y in alto, Z a dritta (metri).
const K = .0254; export const I = (xo, y, zo) => [(950 - xo) * K, (zo - 400) * K, -y * K];   // stazioni NASA in pollici: Xo, Y (sinistra +), Zo
export const tun = u => { const x = 577 + 235 * u; let t = Math.min(1, Math.max(0, (u - .18) / .62)); t = t * t * (3 - 2 * t); return I(x, 0, 366 + 34 * t); };
export const ROOMS = {
  fd: { t: 'Cabina di pilotaggio', s: 'Cabina', img: 'th_fd.jpg', a: I(505, 0, 502), box: [[430, -88, 416], [577, 88, 500]],
    d: 'Sei vetri frontali, due sul tetto e due verso la stiva. Oltre 2.020 comandi e strumenti.', att: [.46, -.88, .10],
    v: [['Al centro', I(543, 0, 470), I(446, 0, 453)], ['Posto del comandante', I(492, 23.5, 471.5), I(452, 18, 446)], ['Posto del pilota', I(492, -23.5, 471.5), I(452, -18, 446)], ['Quadro superiore', I(520, 0, 456), I(497, 0, 492)], ['Stazione di poppa', I(533, 4, 470), I(573, 2, 471), [-.30, .93, .1]], ['Finestre sul tetto', I(556, 0, 464), I(550, 6, 500), [-.10, .985, .1]]] },
  md: { t: 'Ponte intermedio', s: 'Ponte', img: 'th_md.jpg', a: I(505, 20, 333), box: [[425, -92, 330], [577, 92, 413]],
    d: 'Cucina, cuccette, bagno e armadietti: qui l\u2019equipaggio mangia, dorme e si veste per uscire.', att: [.2, -.95, .2],
    v: [['Armadietti', I(503, -14, 378), I(438, 10, 369)], ['Cuccette', I(478, 26, 384), I(512, -60, 371)], ['Cambusa', I(492, 22, 378), I(448, 62, 377)], ['Portellone d\u2019ingresso', I(486, 6, 372), I(478, 92, 364)], ['Camera d\u2019equilibrio', I(478, 5, 377), I(545, -4, 367)]] },
  tn: { t: 'Tunnel', s: 'Tunnel', img: 'th_tn.jpg', a: I(700, 0, 415), box: [[577, -24, 340], [812, 24, 426]],
    d: 'Un metro di diametro, quasi sei di lunghezza. Collega la cabina al laboratorio attraverso la stiva.', att: [.2, -.95, .2],
    v: [['Verso il laboratorio', tun(.10), tun(.62)], ['Verso la cabina', tun(.93), tun(.35)]] },
  lab: { t: 'Laboratorio Spacelab', s: 'Laboratorio', img: 'th_lab.jpg', a: I(950, 0, 486), box: [[812, -80, 320], [1088, 80, 482]],
    d: 'Modulo pressurizzato con otto rack doppi, quattro singoli e vani portaoggetti in alto.', att: [.2, -.95, .2],
    v: [['Ingresso', I(842, 0, 408), I(1080, 0, 392)], ['Rack di controllo', I(884, -14, 407), I(858, 33, 402)], ['Glovebox e piante', I(1000, -15, 406), I(985, 33, 403)], ['Rack di dritta', I(905, 15, 407), I(925, -33, 402)], ['Obl\u00f2 di poppa', I(1050, 0, 402), I(1088, 0, 400), [-.93, -.32, .1]]] }
};
export const EXT = [
  ['Orbita', null, null, [-.22, -.90, .36]],
  ['Stiva', I(560, 34, 560), I(900, 0, 400), [-.1, -.93, .35]],
  ['Braccio e astronauta', I(1010, 330, 690), I(1160, 44, 560), [-.15, -.80, .58]],
  ['Motori', I(1990, 230, 470), I(1500, 0, 420), [.80, -.56, .20]],
  ['Muso', I(150, 260, 505), I(420, 0, 400), [-.35, -.88, .30]],
  ['Ventre', I(500, 420, 60), I(850, 0, 300), [-.30, .52, .80]]
];
// percorso sicuro fra gli ambienti (nessuna parete attraversata)
export const PATH = [['fd', I(536, 0, 465)], ['fd', I(508, 47, 446)], ['md', I(505, 53, 405)], ['md', I(503, 46, 380)], ['md', I(492, 8, 374)], ['md', I(511, 0, 367)], ['md', I(541, 0, 366)], ['md', I(571, 0, 366)],
  ['tn', tun(.08)], ['tn', tun(.3)], ['tn', tun(.5)], ['tn', tun(.7)], ['tn', tun(.92)], ['lab', I(822, 0, 400)], ['lab', I(850, 0, 402)], ['lab', I(950, 0, 402)], ['lab', I(1045, 0, 400)]];
// volumi liberi per il volo in microgravita: scatole [min,max]
const bx = (r, x0, x1, y0, y1, z0, z1) => { const a = I(x0, y1, z0), b = I(x1, y0, z1); return { r, lo: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], hi: [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])] }; };
export const VOL = [bx('fd', 510, 556, -54, 54, 432, 474), bx('fd', 525, 558, -24, 24, 432, 487), bx('fd', 474, 516, -9, 9, 446, 478), bx('fd', 479, 497, -30, 30, 459, 478), bx('fd', 497, 513, 44, 64, 398, 466),
  bx('md', 448, 504, -52, 58, 341, 405), bx('md', 497, 513, 44, 64, 345, 420), bx('md', 498, 556, 40, 54, 341, 404), bx('md', 498, 552, -55, -39, 341, 404), bx('md', 498, 574, -9, 9, 353, 380),
  bx('lab', 812, 836, -10, 10, 390, 411), bx('lab', 830, 1066, -21, 21, 363, 441), bx('lab', 1060, 1082, -10, 10, 388, 412)];
export const TUBE_R = .24;
export const INFO = [
  ['fd', I(466, 0, 440), 'Schermi CRT', 'Tre tubi a fosfori verdi: la configurazione dei primi anni Novanta, prima degli undici schermi a colori installati in seguito.'],
  ['fd', I(480, 23.5, 437), 'Cloche di rotazione', 'Una per posto, pi\u00f9 una a poppa. In orbita comanda i getti RCS per ruotare l\u2019orbiter su tutti gli assi.'],
  ['fd', I(557, 16, 456), 'Comandi del braccio', 'Da qui, guardando nella stiva dai finestrini posteriori, si manovra il Canadarm con due leve.'],
  ['fd', I(505, 54, 421), 'Passaggio al ponte', 'Un\u2019apertura nel pavimento con scaletta. In orbita la scaletta non serve: ci si lascia galleggiare.'],
  ['md', I(438, 9, 386), 'Armadietti', 'Vani modulari estraibili: vestiti, cibo, attrezzature e piccoli esperimenti.'],
  ['md', I(448, 62, 384), 'Cambusa', 'Acqua calda e fredda per reidratare i pasti in busta e un forno a convezione.'],
  ['md', I(508, -57, 384), 'Cuccette', 'Scomparti rigidi con sacco a pelo. Senza peso, sopra e sotto si equivalgono.'],
  ['md', I(478, 82, 364), 'Portellone laterale', 'L\u2019ingresso usato sulla rampa di lancio, con un piccolo obl\u00f2 al centro.'],
  ['md', I(541, 17, 384), 'Tute EMU', 'Tute per le attivit\u00e0 extraveicolari, agganciate alla parete della camera d\u2019equilibrio.'],
  ['tn', tun(.5), 'Il gomito', 'Il tunnel sale di quasi un metro: il portello della cabina \u00e8 pi\u00f9 basso dell\u2019asse del laboratorio.'],
  ['lab', I(858, 32, 409), 'Rack di controllo', 'Computer, video e tastiera per seguire gli esperimenti insieme ai centri a terra.'],
  ['lab', I(972, 32, 409), 'Biorack con glovebox', 'Una scatola a guanti sigillata: si maneggiano campioni biologici senza disperderli in cabina.'],
  ['lab', I(1016, 32, 409), 'Camera di crescita', 'Piante coltivate senza gravit\u00e0 per capire come si orientano radici e fusti.'],
  ['lab', I(925, -32, 409), 'Forno per materiali', 'Leghe e cristalli solidificati in microgravit\u00e0, senza i moti convettivi che ci sono a terra.']
];
