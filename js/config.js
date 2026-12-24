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

  /* Pomoć kod zagonetki (dugme ? ili „Pitaj goluba“). Golub nikad ne laže: prvo kaže uvrnuto (pigeon), pa jasno (hint), a na treće pitanje i rešenje, da niko ne ostane zaglavljen. */
  pigeon: {
    name: 'Golub doušnik',
    intro: 'Ne lažem nikad. Samo gledam odozgo, pa mi sve izgleda drugačije.',   // kaže samo prvi put
    plain: 'Dobro, evo za one bez krila:',                                       // ispred svakog jasnog saveta (hint)
    reveal: 'Dobro. Nisi ovo čuo od mene, nego sa simsa:',                       // treći put kaže rešenje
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
    2: [['Medijum', 'drži telefon i čita naglas'], ['Oko i Arhivar', 'gleda grad, čita natpise i pamti']],
    3: [['Medijum', 'drži telefon'], ['Oko', 'gleda grad i traži trag, bez ekrana'], ['Arhivar', 'čita naglas, traži na netu kad golub dozvoli']],
    4: [['Medijum', 'drži telefon'], ['Oko', 'gleda grad i traži trag, bez ekrana'], ['Arhivar', 'pamti, traži na netu kad golub dozvoli'], ['Živi svedok', 'čita duhove naglas, glumi po želji']]
  },

  /* ---------------- HOD ----------------
     Igrač hoda sa telefonom u džepu. Pre polaska golub kaže: walk (kuda), pa landmark („izvadi telefon kad stigneš do…“).
     Na mestu: stand (gde stati i kuda gledati). Proveri ih na terenu, mesto mora da bude van kolovoza i prolaza. */
  walking: {
    metersPerMinute: 60,     // sa vijuganjem i gužvom, po vazdušnoj liniji
    hereRadius: 150,         // na koliko metara se javlja dugme „Ovde sam“, ako GPS greši
    searchSeconds: 15,       // posle toliko traženja duh se sam javi
    // Detektor: telefon zadrhti jače i češće što je duh bliže. Bez vibracije (iPhone) isto radi dubok ton. null = isključeno.
    detector: { vibrates: 'Telefon drhti. Što je duh bliže, drhti jače.', sounds: 'Telefon kuca. Što je duh bliže, kuca brže.' }
  },

  /* ---------------- STANICE ----------------
     Svaka stanica: intro (replike), steps (zadaci, redom), outro (poslednja replika).
     Vrste zadataka: choose (izbor odgovora), code (upiši broj, a sa letters: true reč), evp (diktafon + broj ili reč),
     swap (telefon uzima neko drugi, samo za ekipe od dvoje i više),
     level (uspravi telefon ka tornju), guest (dolazi još jedan duh), applause (aplauz),
     REČI: answer je rešenje, accept su drugi tačni odgovori, almost su replike za čest pogrešan put.
     Kvačice, velika slova, razmaci i ćirilica se ne gledaju. letter je redni broj slova (od 0) koje zasvetli
     i ostane igraču. Ta slova se slažu u Škripi: ako menjaš rešenje, proveri da reč na kraju i dalje može da se složi.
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
      stand: 'Stani na ravno ispred stepenica, ne na njih. Pogledaj ko još stoji ispred zgrade.',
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
        { type: 'code', letters: true,
          question: 'Kočnica bine otvara se samo na jedno ime. Ispred zgrade stoje ljudi od bronze i nikad ne uđu, a imaju najbolja mesta. Jedan je ceo život govorio tuđe reči. Meni treba onaj koji ih je pisao. Od jedne tikve koja se napravila važna napravio je komediju.',
          answer: 'STERIJA', letter: 6, accept: ['Popović'],
          almost: { dobrinovic: 'To je onaj što je govorio tuđe reči. Meni treba onaj koji ih je pisao.' },
          pigeon: 'Traži čoveka koji je povrću dao glavnu ulogu.',
          hint: 'Komedija je Pokondirena tikva. Pisac stoji ispred pozorišta.',
          wrong: ['Ne. Bina je upravo ubrzala. Hvala.', 'Pogrešno. Izgubili smo još jednog iz hora.', 'Nije. Pogađaš kao da imaš dublera.'] },
        { type: 'guest', color: '#ff9dbb',
          ghost: { name: 'Leposava Uzdah', role: 'Primadona, uvređena od premijere', portrait: 'diva' },
          lines: [
            'Stani! Dok ovaj ne prizna, bina se neće zaustaviti. Ja sam je zaklela.',
            'Premijera. Reflektor, tišina, ja. On zavrti binu, i krempita sa bifea sleti pravo na moje lokne. PRAVO. NA. LOKNE.'
          ] },
        { type: 'choose', rounds: [             // ovde nijedan odgovor nije pogrešan
          { question: 'Ignjat tvrdi da je krempita ušla sama, kroz procep. Šta ti kažeš?', options: [
            { text: 'To se lako opere.', reply: 'Opere! Krem je i dan-danas unutra. Čujem ga noću. Ali dobro, bar vidiš problem.', right: true },
            { text: 'Bar je bila sveža.', reply: 'Bila je jučerašnja. To me je i dotuklo. Hvala što pitaš, niko nije.', right: true },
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
        { type: 'code', letters: true,
          question: 'Zamka je mirna. Svi gledaju u krov, a niko iznad vrata. Tamo su dve reči na jeziku koji više niko ne govori, pa se niko i ne svađa. Prva stoji i na vrhu tornja, sva u zlatu. Druga ne može da se vidi ni odozgo, a zbog nje ljudi ulaze ovde u belom. Upiši drugu.',
          answer: 'AMORE', letter: 0, accept: ['amor', 'ljubav'],
          almost: { crux: 'To je prva reč, ona sa vrha. Ja tražim drugu.', krst: 'To je prva reč, ona sa vrha. Ja tražim drugu.' },
          pigeon: 'Pročitaj ono ispod čega svi prođu sagnute glave.',
          hint: 'Grb iznad glavnih vrata. Prva reč znači krst.',
          web: { letters: true, question: 'Svi ovu crkvu zovu Katedrala, a ona to nije. U kom gradu je prava?', answer: 'SUBOTICA', hint: 'ukucaj „novosadska katedrala koja to nije“. Traži se grad na severu, blizu Palića.' },
          wrong: ['Ne. Nesimetričan odgovor, boli me lupa.', 'Pogrešno. Digni pogled, ne ujeda. Uglavnom.', 'Nije. Osećam kako ti se ivice krune.'] }
      ],
      outro: 'Amore. Kratka reč, a drži ceo zid. Deset sekundi sam našao pod crepom, ravno složenih. Ostatak? Pitaj sajdžiju Teodora, u Dunavskoj. Ko nosi toliko satova, taj nešto skuplja.'
    },

    /* ---------------- STANICA 3 ---------------- */
    {
      name: 'Dunavska ulica',
      lat: 45.25628, lng: 19.84990, radius: 45,   // kod ulaza u Dunavski park; radius = metri za "stigli ste"
      color: '#86c5ff',
      targetIndex: 2,
      walk: 'Idi Zmaj Jovinom do kraja, pa skreni desno u Dunavsku. Pored crvenkastog dvora samo prođi, tamo još nije tvoj red. A u Dunavskoj čitaj firme, ne izloge.',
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
        'Groblje radi dvadeset četiri sata, neće ti pobeći. A espreso hoće da se ohladi. Da vidimo šta ova ulica pamti.'
      ],
      steps: [
        { type: 'code', letters: true,
          question: 'Moja ulica nije uvek nosila ime reke. Na planu iz 1745. zove se po onome po čemu se hodalo. Levo bara, desno bara, a ljudi suvih cipela. Danas ga niko ne vidi, a svi idu njegovim putem. Po čemu se hodalo?',
          answer: 'MOST', letter: 0,
          almost: { nasip: 'Bilo je i nasipa, ali na planu piše nešto drugo. Šta se gradi preko vode?' },
          pigeon: 'Drži se za dve obale, a ne pripada nijednoj.',
          hint: 'Bila je bara sa obe strane. Šta ti treba da pređeš suv?',
          wrong: ['Nije. Ali lepo si promašio, bez žurbe.', 'Ne. Po tome bi se udavio, polako.', 'Pogrešno. Razmisli još, espreso je i tako hladan.'] },
        { type: 'swap', line: 'Čekaj. Neka sad telefon uzme onaj ko najmanje priča.', button: 'Evo, predajemo',
          done: 'Tako. Ko malo priča, više vidi. Zamenite i uloge, pa polako dalje.' },
        { type: 'code',
          question: 'U ovoj ulici radi majstor kome je jedino važno da sve bude oštro. Godina uz njegovo ime ista je kao godina kad je odlučeno da bara iza mene postane park. Koja je?',
          answer: '1895',
          pigeon: 'Čitaj firmu onoga ko zarađuje na tuđoj tuposti.',
          hint: 'potraži oštrača noževa i makaza u Dunavskoj 23. Godina stoji uz ime radnje.',
          web: { question: 'Koje godine je odlučeno da močvara postane Dunavski park?', answer: '1895', hint: 'ukucaj „istorija Dunavskog parka močvara“. Traži se odluka, kraj devetnaestog veka.' },
          wrong: ['Ne. Ta godina ne bi prerezala ni puter.', 'Nije. Promašio si za jedan ceo ručak.', 'Pogrešno. Vrati se malo ka centru, ali šetajući.'] }
      ],
      outro: 'Pamtiš kao orman. Evo, deset sekundi mi je ispalo iz prsluka. Ostalo je uzeo Toša, sigurno. Ko govori u stihu, taj nešto krije. Nađi ga pred Vladičanskim dvorom.'
    },

    /* ---------------- STANICA 4 ---------------- */
    {
      name: 'Vladičanski dvor',
      lat: 45.25686, lng: 19.84777, radius: 40,   // kod spomenika na kraju Zmaj Jovine, ispred dvora
      color: '#9dff6e',
      targetIndex: 3,
      walk: 'Vrati se Dunavskom ka centru, do kraja ulice.',
      landmark: 'bronzanog pesnika ispred crvenkastog dvora',
      stand: 'Stani kod spomenika, licem ka dvoru. Ostavi mesta onima koji prolaze.',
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
        { type: 'evp', letters: true,
          frequency: 98.4,                  // tačna pozicija na klizaču (88 do 108)
          // Ono što duh šapuće. Titl se čisti kako se igrač približava frekvenciji.
          message: 'Zidovi su mladi, al’ jedan je star,\nsa prethodne kuće prenet ko dar.\nŠtit je, a u boju nikad nije bio,\nzna čija je kuća, i to nije krio.',
          question: 'Šta je na ovoj palati starije od palate?',
          answer: 'GRB', letter: 1,
          almost: { stit: 'Liči na štit, ali govori čija je kuća. Kako se to zove?' },
          pigeon: 'Lična karta bez slike, okačena na zid.',
          hint: 'Ima oblik štita i kaže kome kuća pripada.',
          web: { question: 'Preko puta je kuća Kod belog lava. Koje godine je u njoj otvorena knjižara Emanuila Jankovića?', answer: '1790', hint: 'ukucaj „Emanuilo Janković knjižara Novi Sad“. Traži se kraj osamnaestog veka.' },
          wrong: ['Netačno, i još se ne rimuje.', 'Reč ti je krivo složena. Kao i sve što majstor nije pogledao.', 'Nije. Već ti biram slog za čitulju.'] }
      ],
      outro: 'Grb! Stariji od zida na kom visi. Slog mi je ceo! Evo deset sekundi, papir je opet beo. Ja minut nisam uzeo, ja kradem samo rime. Pitaj Pericu na trgu, on zna gde je vreme.'
    },

    /* ---------------- STANICA 5 ---------------- */
    {
      name: 'Trg slobode',
      lat: 45.25543, lng: 19.84515, radius: 40,   // ugao trga i Njegoševe, po mapi; proveri na terenu
      color: '#ffb074',
      targetIndex: 4,
      walk: 'Vrati se Zmaj Jovinom do trga, pa ivicom do ugla sa Njegoševom ulicom.',
      landmark: 'ugla trga i Njegoševe ulice',
      stand: 'Stani uz ugao, van prolaza i štandova. Gledaj zgrade, ne izloge.',
      distance: 4,
      model: null, modelScale: 1, modelPosition: '0 0 0',
      scanHint: 'Stani kod ugla Njegoševe ulice i potraži trag.',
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
        { type: 'code', letters: true,
          question: 'Gradska uprava je nekad sedela na jednom uglu ovog trga. Odselili su se, a jednom službeniku niko nije javio. I danas stoji na sprat visine, u odelu koje se ne pegla, nego podmazuje. Po njemu se zove cela kuća. Nađi ga i napiši šta drži u ruci.',
          answer: 'HELEBARDA', letter: 7, accept: ['halebarda', 'koplje'],
          almost: { sekira: 'Pola si video. Druga polovina je koplje, a zajedno imaju jedno ime.' },
          pigeon: 'Jedini na trgu kome smeta kiša, a nema kišobran.',
          hint: 'Ugao Njegoševe, niša ispod male kupole. Oružje je pola koplje, pola sekira.',
          web: { letters: true, question: 'Kako su Novosađani zvali zvono na tornju Gradske kuće?', answer: 'MATILDA', hint: 'ukucaj „Gradska kuća Novi Sad zvono“. Traži se žensko ime.' },
          wrong: ['Odbijeno. Žalba se podnosi golubu.', 'Pogrešno. Popuni sve iz početka, u tri primerka.', 'Ne. A redova iza tebe ima do Futoga.'] }
      ],
      outro: 'Helebarda, upisano. Tras! To je bio pečat. Evo deset sekundi iz fioke „Razno“. Moji golubovi minut nisu dirali, imaju alibi. Ali jedan kaže: sve što u ovom gradu nestane, propadne naniže. Vrati se gde je počelo i slušaj pod.'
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
        { type: 'code', tiles: true,               // slaže se od slova sa stanica
          question: 'Pet slova si doneo, sinko, a nijedno nisi pitao šta će tu. Složi ih. To je ono što ste napravili od jednog jedinog minuta.',
          answer: 'DRAMA',
          pigeon: 'Počelo je u pozorištu, pa nije ni čudo.',
          hint: 'Prvo slovo je D, sa gvozdenog čoveka.',
          wrong: ['Škriiip. To ni daska ne bi potpisala.', 'Nije, sinko. Premeštaj, ne žuri.', 'Ne. Slova su dobra, red je pijan.'] },
        { type: 'still', seconds: 10, text: 'Stani mirno i ćuti. Slušam ti korake.',
          pigeon: 'Ovde stiže samo onaj ko prestane da ide.', hint: 'nasloni se, drži telefon obema rukama i ne mrdaj deset sekundi. Sme da se diše.',
          creak: ['Škriiip! Čula sam. Ispočetka.', 'To je bilo koleno. Ispočetka.', 'Mrdaš kao stolica sa tri noge. Ispočetka.'],
          done: 'Eto. Toliko tišine ovde nije bilo otkad su doneli prvo bure.' },
        { type: 'talk', lines: [
          'Ja sam ga uzela, sinko. Sve vreme je bio tu, ispod poda na kom se krenulo. Zaškripala sam ti na početku, ali ko još sluša pod. Svi samo popiju i odu, pa sam ga sakrila pod dasku, da gosti ostanu malo duže.',
          'A ti danas stojiš, gledaš i čitaš grad. To je sve što sam htela. Evo ti poslednjih deset. Vrati ga gradu, ali polako.'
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
