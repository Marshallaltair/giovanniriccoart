// Testi, luoghi, cronologia, fonti. c: d = documentato, p = probabile, i = ipotetico
export const CERTN = { d: 'Documentato', p: 'Probabile', i: 'Ipotetico' };
export const EPOCHS = [['vita', 'La città viva', 'Viva'], ['eruz', 'L’eruzione', 'Eruzione'], ['sep', 'Sepolta', 'Sepolta'], ['oggi', 'Oggi', 'Oggi']];
export const PLACES = [
  { k: 'volo', s: 'Dall’alto', t: { vita: ['Pompei, 79 d.C.', 'Circa 66 ettari dentro le mura, forse 15.000 abitanti. Strade, isolati e monumenti sono sulla pianta reale.'], eruz: ['L’eruzione', ''], sep: ['La città sepolta', 'Sotto pomici e cenere. Dal deposito spuntano solo le cime dei muri più alti.'], oggi: ['Pompei oggi', 'Due terzi sono stati scavati. I prati rialzati coprono isolati che nessuno ha ancora visto.'] } },
  { k: 'foro', s: 'Foro', t: { vita: ['Il Foro', 'La piazza chiusa ai carri, con il tempio di Giove in asse col Vesuvio. Nel 79 porta ancora i danni del terremoto del 62.'], eruz: ['Il Foro', ''], sep: ['Il Foro', 'Statue e marmi vengono in parte recuperati già in antico, scavando dall’alto.'], oggi: ['Il Foro', 'Resta il podio del tempio di Giove, con poche colonne rialzate dai restauri.'] } },
  { k: 'abb', s: 'Via dell’Abbondanza', t: { vita: ['Via dell’Abbondanza', 'La strada delle botteghe: basoli di lava, marciapiedi alti, sassi per attraversare, scritte elettorali in rosso.'], eruz: ['Via dell’Abbondanza', ''], sep: ['Via dell’Abbondanza', 'La strada è sotto i tuoi piedi, cinque metri più in basso.'], oggi: ['Via dell’Abbondanza', 'È quasi un chilometro, dal Foro a Porta Sarno. A est le case dietro le facciate sono ancora sepolte.'] } },
  { k: 'fauno', s: 'Casa del Fauno', t: { vita: ['Casa del Fauno', 'Quasi 3.000 metri quadrati, un isolato intero: due atri e due peristili. Nella vasca, la copia del fauno danzante.'], eruz: ['Casa del Fauno', ''], sep: ['Casa del Fauno', 'Tetti sfondati, atri riempiti di pomice.'], oggi: ['Casa del Fauno', 'Il bronzo originale e il mosaico di Alessandro sono al Museo Archeologico di Napoli.'] } },
  { k: 'thermo', s: 'Termopolio', t: { vita: ['Termopolio della Regio V', 'Un banco di cibo pronto: le giare murate tenevano le pietanze, i dipinti facevano da insegna.'], eruz: ['Termopolio della Regio V', ''], sep: ['Termopolio della Regio V', 'La cenere sigilla il banco con i resti di cibo ancora nelle giare.'], oggi: ['Termopolio della Regio V', 'Scavato per intero nel 2020. Nei recipienti c’erano resti di anatra, maiale, capra, pesce e lumache.'] } },
  { k: 'stab', s: 'Terme Stabiane', t: { vita: ['Terme Stabiane', 'Le più antiche della città: palestra porticata, piscina, sale calde a volta sul lato est.'], eruz: ['Terme Stabiane', ''], sep: ['Terme Stabiane', 'Le volte in muratura reggono meglio dei tetti di legno e tegole.'], oggi: ['Terme Stabiane', 'Le volte sono tra le poche coperture antiche arrivate fino a noi.'] } },
  { k: 'teatri', s: 'Teatri', t: { vita: ['Il quartiere dei teatri', 'Teatro Grande all’aperto, Odeon coperto e il quadriportico, usato alla fine come caserma dei gladiatori.'], eruz: ['Il quartiere dei teatri', ''], sep: ['Il quartiere dei teatri', 'La cavea si riempie come una conca.'], oggi: ['Il quartiere dei teatri', 'Le gradinate del Teatro Grande sono in buona parte di restauro.'] } },
  { k: 'anf', s: 'Anfiteatro', t: { vita: ['L’Anfiteatro', 'Costruito verso il 70 a.C., è il più antico in muratura che si conosca. Circa 20.000 posti, 135 metri per 104.'], eruz: ['L’Anfiteatro', ''], sep: ['L’Anfiteatro', 'Resta riconoscibile come un catino nel terreno.'], oggi: ['L’Anfiteatro', 'Arena e corridoi sono visitabili. Sulle gradinate è cresciuta l’erba.'] } }
];
export const TAGS = [
  ['Foro', [-223, 130], 8, 'd', 'Piazza porticata di circa 140 metri. Pianta e basi delle statue sono rilevate; l’alzato dei portici è ricostruito dai frammenti.', 'foro'],
  ['Tempio di Giove', [-251, 64], 16, 'd', 'Podio di 37 metri per 17. Colonnato e frontone sono ricostruiti: nel 79 l’edificio era ancora danneggiato dal terremoto del 62.', 'foro'],
  ['Basilica', [-255, 196], 13, 'd', 'Tribunale e affari, II secolo a.C. Le 28 grandi colonne sono certe; sulla forma del tetto gli studiosi discutono.', 'foro'],
  ['Casa del Fauno', [-250, -97], 8, 'd', 'La casa più grande della città. Muri, colonne e vasche seguono la pianta rilevata.', 'fauno'],
  ['Terme Stabiane', [3, 55], 9, 'd', 'Il perimetro è quello reale. La disposizione interna qui è semplificata.', 'stab'],
  ['Teatro Grande', [36, 199], 13, 'd', 'Appoggiato al pendio naturale. Poteva contenere circa 5.000 spettatori.', 'teatri'],
  ['Anfiteatro', [648, -86], 13, 'd', 'Ellisse rilevata, scale esterne a doppia rampa. L’altezza dei gradini è approssimata.', 'anf'],
  ['Palestra Grande', [539, -26], 8, 'd', 'Portici su tre lati e una piscina di circa 35 metri per 22. I calchi delle radici hanno rivelato i filari di platani.', 'anf'],
  ['Termopolio', [-67, -254], 6, 'd', 'Il banco dipinto della Regio V. Le pitture qui sono una versione semplificata.', 'thermo'],
  ['Regio IX, insula 10', [95, -236], 9, 'd', 'Il cantiere aperto nel 2023: un panificio, il salone nero con le scene di Troia e un grande complesso termale privato.', null],
  ['Zona mai scavata', [235, -165], 11, 'i', 'Qui case e vicoli sono inventati: prolungano la griglia nota. Nessuno sa cosa ci sia sotto.', null],
  ['Porta Stabia', [207, 241], 11, 'd', 'Appena fuori, nella necropoli, sono state trovate le due vittime presentate nell’aprile 2026.', null]
];
// ore dal primo giorno a mezzanotte. [ora, titolo, testo, certezza]
export const LINE = [
  [10, 'Mattina, giorno 1', 'La terra trema da giorni. Un’esplosione al cratere manda cenere verso est, senza raggiungere la città.', 'p'],
  [12, 'Mezzogiorno', 'Si apre il condotto. Su Pompei cade un primo velo di cenere sottile.', 'd'],
  [13, 'Le 13', 'La colonna sale fino a 19 chilometri. Cominciano a piovere pomici bianche.', 'd'],
  [15.5, 'Pomeriggio', 'Il cielo si chiude: buio in pieno giorno. I primi tetti iniziano a cedere sotto il peso.', 'd'],
  [19.1, 'Le 19', 'La colonna è a 23 chilometri. Le prime correnti ardenti scendono sui fianchi del vulcano, ma non arrivano a Pompei.', 'd'],
  [20.2, 'Dopo le 20', 'Cambia il magma: le pomici diventano grigie e più pesanti.', 'd'],
  [24, 'Mezzanotte', 'Il culmine: 34 chilometri. Ercolano viene investita dalle correnti piroclastiche.', 'd'],
  [30.1, 'Le 6, giorno 2', 'La colonna si spegne. A Pompei ci sono circa 3 metri di pomici: chi è rimasto cammina all’altezza dei primi piani.', 'd'],
  [31.5, 'Le 7:30', 'Una prima corrente piroclastica entra in città e lascia pochi centimetri di cenere.', 'd'],
  [31.93, 'Verso le 8', 'Arriva la corrente che distrugge Pompei. Abbatte i muri che sporgono e uccide chi era sopravvissuto.', 'd'],
  [33, 'Il giorno 2', 'La corrente più lunga dura circa nove ore, secondo lo studio del 2024. Seguono altri strati di cenere.', 'd'],
  [43, 'Sera, giorno 2', 'Finisce tutto, circa 32 ore dopo l’inizio. Della città emergono solo le cime dei muri.', 'p']
];
export const FINDS = [
  ['Dicembre 2026', 'Villa dei Misteri, settore nord', 'Il Parco ha presentato i risultati degli scavi nel quartiere servile, reso accessibile dopo l’abbattimento di un edificio abusivo. A novembre erano stati segnalati cunicoli scavati di recente verso l’area archeologica.', null],
  ['Agosto 2026', 'Pompei dopo Pompei', 'Nell’Insula Meridionalis le case semisepolte tornano a essere usate in età tardoantica, fino alla metà del V secolo: fuochi, forni da pane, macine, buche di palo. Ci sono anche ceramiche del XV e XVI secolo.', 'sep:volo'],
  ['Aprile 2026', 'Due uomini in fuga a Porta Stabia', 'Uno muore sotto la pioggia di lapilli, riparandosi la testa con un mortaio di terracotta: con sé ha una lucerna, un anello di ferro e dieci monete. L’altro viene travolto ore dopo da una corrente piroclastica.', 'eruz:17'],
  ['2024', 'L’eruzione durò di più', 'Due studi dell’Università Federico II portano la durata da circa 19 a 32 ore e ricostruiscono ora per ora altezze della colonna e correnti. È la cronologia usata qui.', 'eruz:24'],
  ['2023-2025', 'Regio IX, insula 10', 'Un panificio dove si lavorava dietro le grate, un salone dalle pareti nere con Elena e Paride, un grande complesso termale privato.', 'vita:volo'],
  ['2023', 'Il terremoto durante l’eruzione', 'Due scheletri sotto un muro crollato mostrano che molti morirono per le scosse, prima dell’arrivo delle correnti.', 'eruz:30.6'],
  ['2020', 'Il termopolio', 'Lo scavo completo del banco dipinto della Regio V, con i resti di cibo ancora nei recipienti.', 'vita:thermo'],
  ['2018 e 2024', 'Agosto o ottobre?', 'I manoscritti di Plinio il Giovane danno il 24 agosto. Un’iscrizione a carboncino trovata nel 2018 ha spostato molti verso ottobre; nel 2024 il Parco ha concluso, con prove sperimentali, che agosto non si può escludere. La data resta aperta: per questo qui leggi solo “giorno 1” e “giorno 2”.', null],
  ['1863', 'I calchi', 'Giuseppe Fiorelli fa colare gesso nei vuoti lasciati dai corpi nella cenere. Finora sono stati ritrovati i resti di oltre mille persone.', null],
  ['1748', 'Cominciano gli scavi', 'Le esplorazioni borboniche partono convinte di aver trovato Stabia. L’identificazione certa arriva nel 1763.', 'oggi:volo']
];
export const SRC = 'Fonti: Università Federico II e Journal of the Geological Society (2024) per la cronologia; Parco Archeologico di Pompei e Ministero della Cultura; Artribune e Sky TG24 (2026). Pianta: OpenStreetMap (© contributori, ODbL) e Pompeii Bibliography and Mapping Project via DARE. Quote: EU-DEM, Copernicus. Spessori fra un orario noto e l’altro interpolati. Case: isolati e 253 impluvi sono rilevati, stanze e alzati sono ricostruiti. Forma del Vesuvio e linea di costa antiche: ipotesi.';
