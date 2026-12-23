/* =====================================================================
   SAV SADRŽAJ IGRE JE OVDE: lokacije, tekstovi, šifre, 3D modeli, vaučer.
   Za većinu izmena ne moraš da diraš nijedan drugi fajl.

   PRAVILO ZA LIKOVE I ŠALE:
   - Svi likovi su izmišljeni, originalni tipovi (sajdžija, štamparski šegrt, duh starog poda...).
   - Nikad po stvarnoj osobi, poznatoj ličnosti, političaru ili verskoj ličnosti.
   - Bez stvarnih političkih događaja, ratova i sporova, ni kao aluzija.
   - Humor je vedar i apsurdan: arhitektura, lokalni folklor, putovanje kroz vreme.
   ===================================================================== */
const CONFIG = {
  // Pre puštanja igre među igrače stavi na false: sakriva Test Mode.
  allowTestMode: true,

  // Odakle kreće simulirani igrač u Test Mode-u (ispred Škripe).
  testStart: { lat: 45.2536, lng: 19.8420 },

  // >>> MINDAR: jedan .mind fajl sa SVIH ŠEST slika. Redosled slika u
  //     kompajleru = targetIndex kod stanica ispod (0 do 5, istim redom kao stanice).
  targetsFile: 'assets/targets/targets.mind?v=741edbd8cf',

  voucher: {
    partner: 'Škripa Pub, Jevrejska 1',
    reward: '2 besplatna pića',
    minutes: 15
  },

  /* ---------------- UKRADENI MINUT ----------------
     Gradu fali 60 sekundi: svaka stanica vraća po 10. Dodaci (extras) nose bonus sekunde. */
  secondsPerStation: 10,

  /* Pomoć kod zagonetki (dugme ? ili „Pitaj goluba“). Golub nikad ne laže: prvo kaže uvrnuto (pigeon), pa pravo (hint). */
  pigeon: {
    name: 'Golub doušnik',
    intro: 'Ne lažem nikad. Samo gledam odozgo, pa mi sve izgleda drugačije.',   // kaže samo prvi put
    plain: 'Dobro, evo za one bez krila:',                                       // ispred svakog jasnog saveta (hint)
    nudge: 'Golub doušnik ti namiguje. Klikni ?',
    // Drugi put do rešenja, kad se detalj ne vidi (mrak, sneg, skele): pitanje za pretragu ili AI, polje web kod zadatka
    webButton: 'Ne vidi se? Pitaj net ili AI',
    webLead: 'Ovo ne piše na zidu, ali piše na netu. Pitaj telefon, pitaj AI, pitaj strica.',
    webWrong: ['Nije. Možda je i AI kljucao napamet.', 'Ne. Proveri na još jednom mestu, i ja uvek obiđem dva simsa.'],
    webDone: 'Važi se. I ja ponekad pogledam u telefon, kad ga neko ostavi na klupi.'
  },

  /* ---------------- DODACI USPUT ----------------
     Ništa odavde ne može da zaustavi igru; ko ne primeti, ide dalje.
     after = posle koliko rešenih stanica se dodatak uključuje.
     Sa lat/lng: golub ga najavi pre polaska (lure), a na mapi se javi dugme kad je igrač na manje
     od "near" metara. Otvara se na "radius" metara. Bez lat/lng: iskoči sam, samo na putu do prve sledeće stanice. */
  extras: [
    {
      id: 'inspektor', enabled: true, after: 1, seconds: 0, color: '#ff8f7a',
      ghost: { name: 'Inspektor Sekulić', role: 'Vremenski prekršaji, odsek za žurbu', portrait: 'inspector' },
      steps: [
        { type: 'talk', lines: [
          'Stanite, molim. Vremenska inspekcija. Skloni se sa puta, pa da popišemo prekršaj.',
          'Izmerio sam ti korak: pet minuta ispred sopstvenog života. A gradu već fali jedan minut. Sumnjivo.'
        ] },
        { type: 'still', seconds: 5, text: 'Kazna je pet sekundi stajanja u mestu. Naplaćuje se odmah.', button: 'Platiću, stojim',
          creak: ['Mrdnuo ti je nos, i to se broji. Ispočetka.', 'To nije stajanje, to je spora žurba. Ispočetka.'],
          skip: { label: 'Nemam vremena za kaznu', text: 'Naravno da nemaš. Zato si u prekršaju. Idi, upisaću ti opomenu, nevidljivim mastilom.' },
          done: 'Plaćeno. Tih pet sekundi ne ulazi u istragu, zadržaću ih za troškove postupka.' }
      ]
    },
    {
      id: 'znak', enabled: true, after: 2, seconds: 1, color: '#ffe08a',
      name: 'Nešto otkucava',
      // Za sada samo u telefonu, na sredini Zmaj Jovine. Kad nađeš izlog za pravu nalepnicu, upiši njegove koordinate.
      lat: 45.25617, lng: 19.84703, near: 120, radius: 35,
      lure: 'Usput: negde na pola Zmaj Jovine nešto otkucava. Stani tamo i jednom pogledaj u telefon.',
      ghost: { name: 'Sat bez kazaljki', role: 'Ne pokazuje ništa, ali tačno', portrait: 'sign' },
      steps: [
        { type: 'talk', last: 'Uzmi sekundu', lines: [
          'Kuca, a nema kazaljke. Neko ih je skinuo da se ne vidi koliko je uzeo.',
          'Na poleđini piše: „Ko me nađe, nije žurio.“ Unutra je ostala jedna sekunda. Niko je nije prijavio.'
        ] }
      ]
    },
    {
      /* >>> TAJNA LOZINKA: isključeno dok ne nađeš radnju. Kad se dogovoriš:
             1) upiši lat i lng radnje, 2) stavi answer = broj koji prodavac kaže, 3) enabled: true.
             Ako prodavac ne zna, igrač klikne „Prodavac me čudno gleda“ i svejedno dobija sekundu. */
      id: 'lozinka', enabled: false, after: 4, seconds: 1, color: '#a8ffb0',
      name: 'Neko čeka lozinku',
      lat: 45.25508, lng: 19.84493, near: 80, radius: 35,
      lure: 'Usput: u jednoj radnji neko čeka lozinku. Pogledaj u telefon kad stigneš na trg.',
      ghost: { name: 'Golub doušnik', role: 'Zna ko zna', portrait: 'pigeon' },
      steps: [
        { type: 'talk', lines: ['Uđi u radnju ispred koje stojiš i reci prodavcu tiho: „Kasnim od 1894.“ Ako je naš, reći će ti broj.'] },
        { type: 'code', question: 'Koji broj ti je prodavac rekao?', answer: '1894',
          pigeon: 'Traži broj koji ima svoju radnju i radno vreme.', hint: 'lozinka je „Kasnim od 1894.“ Ako prodavac ne zna o čemu pričaš, klikni dugme ispod.',
          wrong: ['Nije taj. Možda ti je rekao cenu.', 'Ni taj. Pitaj ga ponovo, ali šapatom.'],
          giveUp: { label: 'Prodavac me čudno gleda', text: 'Smenio se čovek, dešava se. Hrabrost se ipak računa, evo ti sekunda.' } }
      ]
    }
  ],

  /* ---------------- PROLOG ----------------
     Igrači ga igraju u Škripi, gde dobiju link, ali radi bilo gde: nema upisane adrese.
     Duhovi se pojave oko njega, pa svaki odleti na svoju stanicu.
     Šta koji duh kaže u prologu piše kod stanice: prologueLine. */
  prologue: {
    enabled: true,                    // false = igra kreće pravo od stanice 1
    color: '#86c5ff',
    model: null, modelScale: 1, modelPosition: '0 0 0',   // .glb vodiča iz Meshy.ai
    distance: 3,                      // bez ARCore-a: na koliko metara duh čeka igrača. Sa ARCore-om staje gde pokažeš na pod.
    signalName: 'Nepoznat signal',
    scanHint: 'Podigni telefon. Neko stoji ispred tebe.',
    ghost: { name: 'Sajdžija Teodor', role: 'Časovničar spore propasti', portrait: 'watchmaker' },
    intro: [
      'Polako. Tebi govorim, ali nije hitno. Ništa više nije hitno.',
      'Teodor, sajdžija iz Dunavske. Sve satove u ulici sam usporio na pola. Ljudi su jurili, a ja sam hteo na miru da popijem espreso.',
      'Jutros prebrojim vreme, kad ono, gradu fali tačno jedan minut. Neko ga je ukrao. Zato je vreme puklo na šest mesta, sve tamo gde nema parkinga. A iz pukotina su ispali oni.'
    ],
    arrival: 'Dolaze. Polako, kao i uvek.',   // natpis dok se duhovi skupljaju iz magle
    // Posle replike broj `after` Teodor klikne sat i vreme stane na `seconds` sekundi. freeze: null = bez toga.
    freeze: { after: 2, seconds: 5, button: 'Gledam u sat',
      text: 'Ne veruješ da vreme može da stane? Gledaj me u sat. I ne trepći, to se posebno naplaćuje.',
      caption: 'Vreme stoji.',
      done: 'Eto. Pet sekundi kojih nema ni na jednom satu. Tebi poklanjam, drugima pišem na račun.' },
    creak: 'Čekaj… šta to škripi? Nema veze. Stara zgrada, star pod. Na čemu smo ono stali?',   // Baba Škripa se samo čuje, objašnjenje stiže na kraju
    order: 'Aha. Jedan od vas zna gde je minut. Svako na svoje mesto. Ignjat u pozorište, Kalman pod toranj, Toša pred dvor, Perica na trg. Bez trčanja, molim.',
    invite: 'Ja idem u Dunavsku, polako, srešćemo se na pola puta. Ti kreni od pozorišta. Vrati gradu minut, sekundu po sekundu, a na kraju te čeka piće. Prihvataš?',
    refusal: 'Možeš da odbiješ. I ja sam jednom rekao „ne žuri mi se“. Vidi koliko je sati.'
  },

  /* ---------------- TIM ----------------
     Jedan telefon, 1 do 4 igrača. Uloge se pomeraju na svakoj stanici, pa svako drži telefon.
     Ključ je broj igrača; za jednog igrača nema uloga. */
  team: {
    2: [['Medijum', 'drži telefon i čita naglas'], ['Oko i Arhivar', 'gleda grad, broji i pamti']],
    3: [['Medijum', 'drži telefon'], ['Oko', 'gleda grad i broji, bez ekrana'], ['Arhivar', 'čita naglas, traži na netu kad golub dozvoli']],
    4: [['Medijum', 'drži telefon'], ['Oko', 'gleda grad i broji, bez ekrana'], ['Arhivar', 'pamti, traži na netu kad golub dozvoli'], ['Živi svedok', 'čita duhove naglas, glumi po želji']]
  },

  /* ---------------- HOD ----------------
     Igrač hoda sa telefonom u džepu. Pre polaska golub kaže: walk (kuda), pa landmark („izvadi telefon kad stigneš do…“).
     Na mestu: stand (gde stati i kuda gledati). Proveri ih na terenu, mesto mora da bude van kolovoza i prolaza. */
  walking: {
    metersPerMinute: 60,     // sa vijuganjem i gužvom, po vazdušnoj liniji
    hereRadius: 150,         // na koliko metara se javlja dugme „Ovde sam“, ako GPS greši
    searchSeconds: 15        // posle toliko traženja duh se sam javi
  },

  /* ---------------- STANICE ----------------
     Svaka stanica: intro (replike), steps (zadaci, redom), outro (poslednja replika).
     Vrste zadataka: choose (izbor odgovora), code (upiši broj), evp (diktafon + broj),
     level (uspravi telefon ka tornju), guest (dolazi još jedan duh), applause (aplauz),
     talk (replike), still (stoj mirno), anecdote (priča), party (zdravica svih duhova), photo (fotografija ekipe). */
  stations: [
    /* ---------------- STANICA 1 ---------------- */
    {
      name: 'Srpsko narodno pozorište',
      lat: 45.25499, lng: 19.84357, radius: 50,   // kod spomenika ispred zgrade
      color: '#c9b3ff',
      targetIndex: 0,
      walk: 'Iz Škripe idi ka Pozorišnom trgu. Na prelazu gledaj semafor, ne duhove.',
      landmark: 'bele zgrade sa širokim stepenicama',
      stand: 'Stani na ravno ispred stepenica, ne na njih. Gledaj ka natpisu iznad ulaza.',
      distance: 4,
      model: null, modelScale: 1, modelPosition: '0 0 0',
      scanHint: 'Stani ispred pozorišta, licem ka ulazu, i potraži trag.',
      ghost: { name: 'Majstor Ignjat', role: 'Inženjer rotacione bine, vrti se od 1981.', portrait: 'engineer' },
      prologueLine: 'Ko je tebe pustio na scenu? Statisti ulaze s leve strane. I retko izlaze.',
      intro: [
        'Ne staj na tu ploču. Tu nam je prošlog utorka propao bas-bariton. Još ga čujemo iz ventilacije.',
        'Ignjat, inženjer rotacione bine. Pao sam u mehanizam na probi, 1981. Od tada se vrtim, dva obrtaja u minutu. Mučnina prođe posle prve decenije.',
        'Bina melje vreme i statiste bez razlike. Pomozi mi da je zaustavim pre trećeg čina. Treći čin niko ne preživi.'
      ],
      steps: [
        { type: 'choose', rounds: [
          { question: 'Prvo provera vida. Koje je boje ova naša pozorišna grobnica?',
            pigeon: 'To je boja koju sneg pozajmi svake zime, a vrati je prljavu.', hint: 'pogledaj zid pozorišta, ne zavesu. Boja je kao mleko, sneg i prazan papir.', options: [
            { text: 'Bela.', reply: 'Bela. Odozdo, iz propadališta, sve izgleda sivo. Lepo je čuti.', right: true },
            { text: 'Crvena, kao zavesa.', reply: 'To ti je zavesa pala na oči. Dešava se statistima.' },
            { text: 'Ona boja iz trećeg čina.', reply: 'Još nije. Zato i žurimo.' } ] }
        ] },
        { type: 'code',
          question: 'Kočnica bine ima šifru. Pročitaj natpis iznad ulaza: srpsko, narodno, pozorište. Koliko je to slova, ćirilicom?',
          answer: '22',
          hint: 'saberi slova u tri reči: šest, sedam i devet slova. Razmake ne broj, u njima su nam nestali dvojica.',
          pigeon: 'Broj one koji ćute dok ih ne pogledaš, a onda ti progovore u glavi.',
          web: { question: 'Koje godine je osnovano Srpsko narodno pozorište? Zgrada je mlađa, ne daj da te prevari.', answer: '1861', hint: 'ukucaj „Srpsko narodno pozorište osnovano“. Godina 1981. je zgrada, a pozorište je starije od nje 120 godina.' },
          wrong: ['Ne. Bina je upravo ubrzala. Hvala.', 'Pogrešno. Izgubili smo još jednog iz hora.', 'Nije. Brojiš kao da imaš dublera.'] },
        { type: 'guest', color: '#ff9dbb',
          ghost: { name: 'Leposava Uzdah', role: 'Primadona, uvređena od premijere', portrait: 'diva' },
          lines: [
            'Stani! Dok ovaj ne prizna, bina se neće zaustaviti. Ja sam je zaklela.',
            'Premijera. Reflektor, tišina, ja. On zavrti binu, i krempita sa bifea sleti pravo na moje lokne. PRAVO. NA. LOKNE.'
          ] },
        { type: 'choose', rounds: [
          { question: 'Ignjat tvrdi da je krempita ušla sama, kroz procep. Šta ti kažeš?', options: [
            { text: 'To se lako opere.', reply: 'Opere! Krem je i dan-danas unutra. Čujem ga noću.' },
            { text: 'Bar je bila sveža.', reply: 'Bila je jučerašnja. To me je i dotuklo.' },
            { text: 'U ime svih poslastičara, izvinite.', reply: 'Toliko sezona čekam tu rečenicu. Šampita se još nije oglasila.', right: true } ] }
        ] },
        { type: 'applause', claps: 14, text: 'Bina staje samo na aplauz. Moj, naravno.', early: 'Ovo je kišica. Ja sam navikla na pljusak.', late: 'Dosta, dosta… Ne, stvarno, još malo.' }
      ],
      outro: 'Stala je! I deset sekundi je ispalo iz mehanizma. Ostatak nije kod mene, časna reč. Pitaj Kalmana pod tornjem. Ko svaki crep meri u sekund, taj zna gde je minut.'
    },

    /* ---------------- STANICA 2 ---------------- */
    {
      name: 'Katolička porta',
      lat: 45.25558, lng: 19.84550, radius: 60,
      color: '#38f2cf',
      targetIndex: 1,
      walk: 'Prođi pored Gradske kuće i izađi na Trg slobode.',
      landmark: 'šarenog, šiljatog tornja sa satom',
      stand: 'Stani na trg ispred crkve, nekoliko koraka od vrata, da ne smetaš onima koji ulaze. Gledaj ka glavnom ulazu.',
      distance: 4,
      model: null, modelScale: 1, modelPosition: '0 0 0',
      scanHint: 'Stani ispred glavnog ulaza crkve i potraži trag.',
      ghost: { name: 'Majstor Kalman', role: 'Keramičar, alhemičar šarenog crepa', portrait: 'tilemaker' },
      prologueLine: 'Pst. Stojiš pod uglom od osamdeset sedam stepeni. Osetio sam to još u Pečuju.',
      intro: [
        'Pst! Ne naginji taj telefon. Poslednji koji je uhvatio loš ugao i danas je pločica na oluku.',
        'Kalman, majstor iz Pečuja. Popeo sam se 1894. da ispravim jedan crep. Pa susedni. Skele su skinuli, a mene nisu.',
        'Misliš da je onaj šareni krov za razglednice? To je zamka za duše koje prave loše selfije. Pomozi mi da je podesim.'
      ],
      steps: [
        { type: 'level', text: 'Digni telefon ka vrhu tornja i drži ga pravo. Pravo, rekoh.', good: 'Tako… Ne diši simetrično, samo stoj.', crooked: 'Krivo! Osetio sam to u kičmi, a nemam kičmu.' },
        { type: 'code',
          question: 'Zamka je mirna. Sad obiđi toranj pogledom, sa svih strana. Koliko satova ima?',
          answer: '4',
          hint: 'sa jednog mesta vidiš najviše dva. Toranj ima četiri strane sveta i nijednu ne zapostavlja.',
          pigeon: 'Braća žive na istoj kuli i svako gleda na svoju stranu. Nikad se nisu videli, a svi pričaju o istom.',
          web: { question: 'Na petrovaradinskom satu velika kazaljka je između trojke i četvorke, a mala tačno na šestici. Koliko je sati? Upiši sate, pa minute, bez dvotačke.', answer: '330', hint: 'ukucaj „petrovaradinski sat kazaljke“. Tamo je sve obrnuto: velika pokazuje sate, a mala minute.' },
          wrong: ['Ne. Nesimetričan odgovor, boli me lupa.', 'Pogrešno. Obiđi ugao, on ne ujeda. Uglavnom.', 'Nije. Osećam kako ti se ivice krune.'] }
      ],
      outro: 'Četiri. Svaka strana sveta kasni jednako. Deset sekundi sam našao pod crepom, ravno složenih. Ostatak? Pitaj sajdžiju Teodora, u Dunavskoj. Ko nosi toliko satova, taj nešto skuplja.'
    },

    /* ---------------- STANICA 3 ---------------- */
    {
      name: 'Dunavska ulica',
      lat: 45.25628, lng: 19.84990, radius: 45,   // kod ulaza u Dunavski park; radius = metri za "stigli ste"
      color: '#86c5ff',
      targetIndex: 2,
      walk: 'Idi Zmaj Jovinom do kraja, pa skreni desno u Dunavsku. Pored crvenkastog dvora samo prođi, tamo još nije tvoj red.',
      landmark: 'ulaza u Dunavski park',
      stand: 'Stani na trotoar kod ulaza u park, sa strane, van kolovoza. Okreni se niz Dunavsku ulicu.',
      distance: 4,                    // na koliko metara duh čeka igrača
      // >>> MESHY.AI MODEL: npr. 'assets/models/teodor.glb' (null = ugrađeni duh)
      model: null, modelScale: 1, modelPosition: '0 0 0',
      guide: true,                    // isti duh koji vodi prolog, pa se tamo ne pojavljuje dvaput
      scanHint: 'Stani kod ulaza u Dunavski park i potraži trag.',
      ghost: { name: 'Sajdžija Teodor', role: 'Časovničar spore propasti', portrait: 'watchmaker' },
      intro: [
        'A, ti si. Stiglo se. Čuo sam kako žuriš, pa ću se praviti da nisam.',
        'U mojoj ulici vreme curi na tenane. Ko god protrči brže od penzionera, ja mu lično zaustavim kazaljke.',
        'Groblje radi dvadeset četiri sata, neće ti pobeći. A espreso hoće da se ohladi. Da vidimo koliko si miran.'
      ],
      steps: [
        { type: 'choose', points: 3, rounds: [
          { question: 'Autobus ti upravo odlazi sa stanice. Šta radiš?', options: [
            { text: 'Trčim za njim!', reply: 'Uh. Poen manje. Autobus te je video i dodao gas.' },
            { text: 'Mahnem mu. Biće drugi.', reply: 'Lepo. I on je tebi mahnuo, brisačem.', right: true },
            { text: 'Zovem taksi, hitno!', reply: 'Hitno. Koja ružna reč. Poen manje.' } ] },
          { question: 'Konobar te ne gleda već četrdeset minuta. Ti?', options: [
            { text: 'Ustajem i vičem.', reply: 'Vikao je jedan pre pedeset godina. Još čeka. Poen manje.' },
            { text: 'Ostavljam lošu ocenu.', reply: 'Živci na pet zvezdica. Poen manje.' },
            { text: 'Taman da mi prođe žeđ.', reply: 'E, to je mir. Još malo pa se ne razlikujemo.', right: true } ] },
          { question: 'I poslednje, bez žurbe. Šta te čeka na samom kraju ove ulice?',
            pigeon: 'Traži ono što stalno odlazi, a nikad nije otišlo.', hint: 'park je usput. Na kraju ulice je nešto mokro i dugačko.', options: [
            { text: 'Park.', reply: 'Park je usput. Ko stane na pola, misli da je stigao.' },
            { text: 'Reka.', reply: 'Reka. Ni ona nikud ne žuri, a svuda stigne.', right: true } ] }
        ] }
      ],
      outro: 'Puls ti je kao u ormana. Evo, deset sekundi mi je ispalo iz prsluka. Ostalo je uzeo Toša, sigurno. Ko govori u stihu, taj nešto krije. Nađi ga pred Vladičanskim dvorom.'
    },

    /* ---------------- STANICA 4 ---------------- */
    {
      name: 'Vladičanski dvor',
      lat: 45.25686, lng: 19.84777, radius: 40,   // kod spomenika na kraju Zmaj Jovine, ispred dvora
      color: '#9dff6e',
      targetIndex: 3,
      walk: 'Vrati se Dunavskom ka centru, do kraja ulice.',
      landmark: 'bronzanog pesnika ispred crvenkastog dvora',
      stand: 'Stani kod spomenika, licem ka dvoru i njegovom balkonu. Ostavi mesta onima koji prolaze.',
      distance: 4,
      model: null, modelScale: 1, modelPosition: '0 0 0',
      scanHint: 'Stani kod spomenika, licem ka dvoru, i potraži trag.',
      ghost: { name: 'Šegrt Toša', role: 'Štamparski šegrt, nedovršen', portrait: 'printer' },
      prologueLine: 'Svi bulje u ekran, ne vidim im lice. Još malo pa ste svi junaci moje stranice.',
      intro: [
        'Odlično, sveža krv! Fali mi još jedan lik za rubriku „Nestali bez traga na korzou“.',
        'Toša, šegrt iz štamparije. Zadremao sam nad almanahom, a majstor okrenuo stranu. Od tada živim između korica, odmah do recepta za pitu.',
        'Vetar iz procepa razneo mi je slova po ulici, pa mi se i stih čuje samo kroz šum. Uzmi diktafon i nađi mi frekvenciju.'
      ],
      steps: [
        { type: 'evp',
          frequency: 98.4,                  // tačna pozicija na klizaču (88 do 108)
          // Ono što duh šapuće. Titl se čisti kako se igrač približava frekvenciji.
          message: 'Nad vratima palate balkon čuči sam,\nnad njim veliki luk, da ne bude ga sram.\nLuk ima i braću, u istom su redu.\nKo ih ne prebroji, štampam ga u sredu.',
          question: 'Pogledaj deo dvora iznad ulaza, samo sprat. Upiši koliko je velikih lukova, pa koliko balkona.',
          answer: '31',
          hint: 'dve cifre, prvo lukovi, pa balkoni. Broji velike lukove između dva stuba, ne male prozore u njima.',
          pigeon: 'Prvo broj obrve na spratu, ne oči ispod njih. Onda nađi sobu koja je izašla napolje, pa se na pola puta predomislila.',
          web: { question: 'Pesnik od bronze stoji ispred dvora. Koje godine je rođen Jovan Jovanović Zmaj?', answer: '1833', hint: 'ukucaj „Jovan Jovanović Zmaj godina rođenja“.' },
          wrong: ['Netačno, i još se ne rimuje.', 'Broj ti je krivo složen. Kao i sve što majstor nije pogledao.', 'Nije. Već ti biram slog za čitulju.'] }
      ],
      outro: 'Tri luka i balkon, slog mi je ceo! Evo deset sekundi, papir je opet beo. Ja minut nisam uzeo, ja kradem samo rime. Pitaj Pericu na trgu, on zna gde je vreme.'
    },

    /* ---------------- STANICA 5 ---------------- */
    {
      name: 'Trg slobode',
      lat: 45.25508, lng: 19.84493, radius: 40,   // sredina trga, ispred Gradske kuće
      color: '#ffb074',
      targetIndex: 4,
      walk: 'Vrati se Zmaj Jovinom, sve do trga.',
      landmark: 'velikog spomenika na sredini trga',
      stand: 'Stani pored spomenika, licem ka Gradskoj kući i njenim lukovima.',
      distance: 4,
      model: null, modelScale: 1, modelPosition: '0 0 0',
      scanHint: 'Stani na sredinu trga, licem ka Gradskoj kući, i potraži trag.',
      ghost: { name: 'Kapetan Perica', role: 'Arhivar, zapovednik golubije pošte', portrait: 'postman' },
      prologueLine: 'Ime, prezime, svrha disanja? Nema veze, i tako nemam pečat.',
      intro: [
        'Polako s tim disanjem, trošiš ga bezveze.',
        'Kapetan Perica, gradski arhivar. Čekam jedan pečat od 1895. Rekli su „samo trenutak“. Trenutak je sad na godišnjem.',
        'Golubovi? To nisu golubovi. To su službenici sa krilima. Ono što ti ostave na jaknu zove se obaveštenje.'
      ],
      steps: [
        { type: 'photo', enabled: false,           // ISKLJUČENO (Tanja: ideja za kasnije). true = slikanje je u igri
          ghost: 'floorboard',      // duh iza ekipe: Baba Škripa, koju će sresti tek na kraju
          text: 'Pre pečata, lična karta. Važi od 1895. Cela ekipa pred objektiv, lica ozbiljna, kao da ste treći u redu za šalter.',
          button: 'Slikaj nas',
          tip: 'Zbijte se i ostavite malo mesta iznad glava. Slika ostaje samo u ovom telefonu.',
          skip: 'Bez slike',
          developing: 'Perica razvija sliku. Ne duvajte u nju.',
          shown: 'Evo. Lepo ste ispali, za svoje godine.',
          noticed: 'Čekaj. Ko to stoji iza vas?',
          next: 'Pokaži Perici',
          alt: 'Požutela fotografija ekipe, iza koje stoji duh starice sa fenjerom.',
          card: { title: 'Lična karta', lines: ['Izdata: Novi Sad, 1895.', 'Važi: do prethodnog utorka'], stamp: ['VIĐENI', 'ŽIVI'] },
          done: ['Tu gospođu nemam u spisku. Nije prijavljena, a gleda pravo u objektiv.', 'Sačuvajte sliku. Ako je sretnete, pitajte je gde stanuje.'],
          skipped: 'Bez slike? Dobro. U rubriku „izgled“ upisujem „navodno postoji“.' },
        { type: 'code',
          question: 'Pogledaj Gradsku kuću. Na tornju nema sata, da se ne vidi koliko kasne. Koliko lukova ima trem na ulazu?',
          answer: '5',
          hint: 'broji samo otvorene lukove na sredini prizemlja, kroz koje se ulazi. Prozore sa strane preskoči.',
          pigeon: 'Broj vrata koja su odustala od zatvaranja. To je jedino u opštini što je uvek otvoreno.',
          web: { question: 'Perica ti šalje opomenu poštom. Koji poštanski broj ima Novi Sad?', answer: '21000', hint: 'ukucaj „poštanski broj Novi Sad“. Traži se glavni, pet cifara.' },
          wrong: ['Odbijeno. Žalba se podnosi golubu.', 'Pogrešan broj. Popuni sve iz početka, u tri primerka.', 'Ne. A redova iza tebe ima do Futoga.'] }
      ],
      outro: 'Pet. Tras! To je bio pečat. Evo deset sekundi iz fioke „Razno“. Moji golubovi minut nisu dirali, imaju alibi. Ali jedan kaže: sve što u ovom gradu nestane, propadne naniže. Vrati se gde je počelo i slušaj pod.'
    },

    /* ---------------- STANICA 6 ---------------- */
    {
      name: 'Škripa Pub, Jevrejska 1',
      lat: 45.25352, lng: 19.84180, radius: 35,
      color: '#ffd166',
      targetIndex: 5,
      walk: 'Vrati se tamo gde je sve počelo: Škripa, Jevrejska 1. Na prelazu gledaj semafor, ne duhove.',
      landmark: 'znaka Škripa Pub',
      stand: 'Uđi, pa se skloni od vrata i šanka. Nađi mirno mesto i gledaj ka podu ispred sebe.',
      distance: 4,
      finale: true,                   // posle ove stanice ide vaučer
      model: null, modelScale: 1, modelPosition: '0 0 0',
      scanHint: 'Usmeri kameru ka podmetaču ili znaku u Škripi.',
      ghost: { name: 'Baba Škripa', role: 'Duh starog poda, stanuje ispod šanka', portrait: 'floorboard' },
      prologueLine: 'Ko to gazi po meni? Broj četrdeset dva, leva peta izlizana. Zapamtila sam.',
      intro: [
        'Tiho. Ne škripi pod, sinko. To ja prevrćem očima.',
        'Baba Škripa. Stanujem u dasci ispod šanka i pamtim svaki korak. Ko je ušao, ko je izašao, i ko je rekao „samo jedno“.',
        'Tražiš minut po celom gradu, a krenulo se baš odavde. Znam gde je. Ali poslednjih deset sekundi ne dam onome ko žuri. Dobija ih samo ko ume da stoji i ćuti sa mnom.'
      ],
      steps: [
        { type: 'still', seconds: 10, text: 'Stani mirno i ćuti. Slušam ti korake.',
          pigeon: 'Ovde stiže samo onaj ko prestane da ide.', hint: 'nasloni se, drži telefon obema rukama i ne mrdaj deset sekundi. Sme da se diše.',
          creak: ['Škriiip! Čula sam. Ispočetka.', 'To je bilo koleno. Ispočetka.', 'Mrdaš kao stolica sa tri noge. Ispočetka.'],
          done: 'Eto. Toliko tišine ovde nije bilo otkad su doneli prvo bure.' },
        { type: 'talk', lines: [
          'Ja sam ga uzela, sinko. Sve vreme je bio tu, ispod poda na kom se krenulo. Zaškripala sam ti na početku, ali ko još sluša pod. Svi samo popiju i odu, pa sam ga sakrila pod dasku, da gosti ostanu malo duže.',
          'A ti danas stojiš, gledaš i brojiš. To je sve što sam htela. Evo ti poslednjih deset. Vrati ga gradu, ali polako.'
        ] },
        // >>> ANEGDOTA IZ PUBA: upiši pravu priču između navodnika, po jedna rečenica ili dve u svakom redu:
        //     lines: ['Prvi deo priče.', 'Drugi deo.', 'Poenta.']
        //     Dok je prazno, igra ovaj deo preskače (u Test Mode-u piše gde će biti).
        { type: 'anecdote', lines: [] },
        { type: 'party',
          warning: 'Čekaj, sinko. Taj minut nisam čuvala sama. Pomeri nogu s te daske.', open: 'Pomeram',
          look: 'Gledaj u pod.', rise: 'Evo ih.',
          named: 'Za ekipu {ime}! Zapamtila sam vam korak. Od danas i ime.', nameless: 'Za vas! Ime ne znam, ali korak sam zapamtila.',
          text: 'Daska se diže… Evo ih, svi! Ko ima čašu, neka je digne. Ko nema ruke, neka namigne.', cheers: 'Živeli! Mi baš i ne, ali vi svakako.' }
      ],
      outro: ''
    }
  ]
};
