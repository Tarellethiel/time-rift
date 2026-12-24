/* =====================================================================
   SAV SADRŽAJ IGRE JE OVDE: parkovi, predmeti, zadaci i fore za tri uzrasta.

   PRAVILA ZA ZADATKE I LIKOVE:
   - Radi u svako godišnje doba: bez cveća, plodova i zelenog lišća kao uslova.
   - Nikad uz vodu ni na putu, bez hodanja unazad i pogleda u sunce. Ništa se ne bere, ne jede i ne penje.
   - Telefon drži odrasla osoba. Igra ne traži ime, sliku ni godine deteta.
   - Svi likovi su izmišljeni. Humor je vedar i apsurdan, i nikoga ne ismeva.

   Svaki predmet ima tri verzije: mali (do 7), skolarci (7 do 12) i tin (13 i više).
     say    šta kaže Puž Brzić         task   šta ekipa radi
     done   šta kaže kad uspeju        story  kome je paket bio namenjen (piše na marki)
     type   do     ekipa sama potvrdi da je uradila
            color  kamera traži boju (color: crvena | zuta | zelena | plava | biraj)
            still  telefon meri mirovanje (seconds)
            timer  samo odbrojava (seconds, button)
            up     telefon se podigne ka krošnji ili nebu
            word   ekipa ukuca odgovor (answer, hint)
   ===================================================================== */
const CONFIG = {
  hereMargin: 60,        // koliko metara oko parka se još računa da ste stigli

  groups: {
    mali:     { name: 'Mališani', years: 'do 7 godina', note: 'Odrasli čitaju, mališani traže.' },
    skolarci: { name: 'Školarci', years: '7 do 12', note: 'Teži zadaci i takmičenja.' },
    tin:      { name: 'Tinejdžeri', years: '13 i više', note: 'Suve šale i zagonetke. Niko ne mora da skakuće.' }
  },

  parks: [
    {
      id: 'dunavski', name: 'Dunavski park', color: '#ffc83a', lat: 45.2552, lng: 19.85106,
      box: [45.2541976, 19.8489198, 45.2562072, 19.8529168],
      hello: {
        mali: 'Zdravo! Ovde ima više od šest stotina stabala. Svakom sam rekao dobar dan. Zato kasnim.',
        skolarci: 'Dobro došli! Ovaj park ima više od šest stotina stabala. Ja sam do sada obišao dva.',
        tin: 'Znam, niste vi birali ovaj izlazak. Nisam ni ja birao da budem puž.'
      },
      care: 'Pored jezera se ide za ruku. Zimi je ovde i klizalište, pa zaobiđite gužvu.',
      missions: [
        { item: { id: 'mitten', name: 'Rukavica za stonogu' },
          mali: { type: 'color', color: 'crvena', say: 'Izgubio sam rukavicu! Crvena je kao moj nos. Čekaj, imam li ja nos?', task: 'Nađite nešto crveno i pokažite ga kameri. Može i kapa ili jakna.', done: 'Crveno! Rukavica se javila, čujem je kako maše.', story: 'Stonoga ima mnogo nogu. Oblači se do ručka.' },
          skolarci: { type: 'color', color: 'crvena', say: 'Stonoga je naručila sto rukavica. Poslao sam jednu, da vidi da li joj se sviđa.', task: 'Nađite nešto crveno što niko od vas nije doneo i pokažite ga kameri.', done: 'Ta je boja! Ostalo je još devedeset devet.', story: 'Naručila je sto komada. Ovo je prvi.' },
          tin: { type: 'color', color: 'crvena', say: 'Stonoga je dala jednu zvezdicu jer paket kasni. Ima pravo, kasni od proleća.', task: 'Nađite nešto crveno što je starije od vas i pokažite ga kameri.', done: 'Prihvatam. Ni ja ne pitam predmete za godine.', story: 'Ocena kupca: jedna zvezdica. Komentar: „Gde su ostale?“' } },
        { item: { id: 'umbrella', name: 'Kišobran za patku' },
          mali: { type: 'do', say: 'Patka hoda ovako: ljulj, ljulj! Tako je neću promašiti.', task: 'Svi hodajte kao patke do prvog velikog drveta. Mame i tate takođe!', done: 'Kva! To na pačjem znači „bravo“.', story: 'Patka voli kišu. Kišobran voli patku.' },
          skolarci: { type: 'do', say: 'Platan se nikad ne kupa, samo skine staru koru. Mama kaže da to nije rešenje i za mene.', task: 'Nađite drvo čija kora izgleda kao mapa. Na koju zemlju ili životinju liči najveća fleka?', done: 'Tu sam skrenuo pogrešno. Prošle godine.', story: 'Kaže da joj ne treba. Ali lepo joj stoji.' },
          tin: { type: 'do', say: 'Patka plaća premijum dostavu. I dalje dolazim ja.', task: 'Nađite drvo čija kora izgleda kao mapa. Izmislite državu sa te mape: ime, moto i najgluplji zakon.', done: 'Priznajem tu državu. Imate li poštu? Pitam za sebe.', story: 'Vodootporna životinja, vodootporan kišobran. Niko nikome ne treba.' } },
        { item: { id: 'key', name: 'Ključ od jezera' },
          mali: { type: 'still', seconds: 8, say: 'Pst! Park priča, ali samo kad mi ćutimo.', task: 'Budite tihi kao puževi. Telefon pazi da niko ne mrda.', done: 'Čuo sam! Jezero je reklo: „Bljuc.“', story: 'Uveče zaključa jezero, da patke spavaju.' },
          skolarci: { type: 'still', seconds: 15, say: 'Tražim ključ. Nije ispod otirača, jer jezero nema otirač.', task: 'Stanite mirno i osluškujte. Posle svako kaže tri zvuka, bez ponavljanja.', done: 'Čuo sam i ja! Neko je otključao jezero.', story: 'Jezero se noću zaključava, da voda ne iscuri.' },
          tin: { type: 'word', say: 'Ostrvce na jezeru je nekada imalo žensko ime, po jednoj carici. Tamo su 1898. posadili žalosnu vrbu.', task: 'Kako se ostrvce zvalo? Smete da pitate i net, on je bar brz.', answer: ['ERŽEBET', 'ERZSEBET', 'ERZEBET'], hint: 'To je mađarski oblik imena Elizabeta. Počinje sa ERŽ.', done: 'Tačno. Ostrvo sa imenom, a moja ulica ga nema.', story: 'Jezero ima ključ. Ne pitajte zašto, ja samo dostavljam.' } },
        { item: { id: 'comb', name: 'Češalj za ježa' },
          mali: { type: 'do', say: 'Tražim belu kućicu koja nema zidove. Možda ih je pojela!', task: 'Nađite je. Ako je gužva, važi i kad je vidite izdaleka. Mahnite joj.', done: 'I ona vama maše. Polako, ona je kuća.', story: 'Jež se češlja, a češalj kaže: „Jao!“' },
          skolarci: { type: 'do', say: 'U ovom parku stoji bela kućica koja je zaboravila da napravi zidove.', task: 'Nađite je i pogodite svako za sebe koliko stubova ima. Onda prebrojte: ko je najbliži?', done: 'Lepa kuća. Promaja, ali lepa.', story: 'Već treći ovog meseca. Nešto radi pogrešno.' },
          tin: { type: 'do', say: 'Oglas: bela kućica u centru, bez zidova, dobra vazdušna cirkulacija.', task: 'Nađite belu kućicu i izgovorite oglas za njeno izdavanje. Svaku manu predstavite kao prednost.', done: 'Uzimam. Kad se useljavam? Za šest nedelja sam na vratima.', story: 'Jež ima dvadeset minuta za frizuru i sve provede u rukavicama.' } },
        { item: { id: 'bell', name: 'Zvonce za vrapca' },
          mali: { type: 'up', say: 'Vrabac živi skroz gore. Hej, vrapče, pošta!', task: 'Pronađite visoko drvo i zajedno podignite telefon ka vrhu. U sunce ne gledamo.', done: 'Vrabac kaže: „Živ, živ!“ Drago mi je da jeste.', story: 'Zvoni kad vrabac ide peške. Cin, živ, cin!' },
          skolarci: { type: 'up', say: 'Vrabac živi na najvišem drvetu. Ja dostavljam samo do prvog sprata.', task: 'Dogovorite se koje je drvo najviše i podignite telefon ka vrhu. Koliko spratova bi imalo? U sunce ne gledajte.', done: 'Visoko! Dobro je što niste tražili lift.', story: 'Obavezna oprema za vrapca pešaka.' },
          tin: { type: 'up', say: 'Vrabac ne odgovara na poruke. Viđeno juče u 14:05.', task: 'Podignite telefon ka vrhu najvišeg drveta. Procenite visinu pomoću nečega čiju visinu znate, na primer sebe. U sunce ne gledajte.', done: 'To je bila geometrija. Izvinite, nisam smeo da upozorim.', story: 'Jedino obaveštenje koje vrabac nije utišao.' } }
      ]
    },
    {
      id: 'limanski', name: 'Limanski park', color: '#6cc5f0', lat: 45.23933, lng: 19.84116,
      box: [45.2373308, 19.8381433, 45.2413715, 19.8441473],
      hello: {
        mali: 'Koliko trave! Ja je zovem okean. Zeleni okean koji golica.',
        skolarci: 'Ovo je baš veliki park. Prešao sam ga jednom, od marta do avgusta.',
        tin: 'Ovde ima i skejt park. Pokušao sam jednom. Još se spuštam.'
      },
      care: 'Kod skejt parka i staza pazite na brze točkove. Psi imaju svoj ograđeni deo.',
      missions: [
        { item: { id: 'skateboard', name: 'Skejt za mrava' },
          mali: { type: 'color', color: 'plava', say: 'Mrav vozi: vrrrm! Vozilo mu je plavo. Gde je plavo?', task: 'Nađite nešto plavo i pokažite ga kameri.', done: 'Plavo, plavo, plavcato!', story: 'Mrav vozi, a mama mrav viče: „Kaciga!“' },
          skolarci: { type: 'color', color: 'plava', say: 'Mrav je tražio brzu dostavu. Smejali smo se obojica.', task: 'Nađite nešto plavo i pokažite ga kameri. Nebo se ne računa, previše je lako.', done: 'Plavo da ne može biti plavlje!', story: 'Ima i kacigu. Kaciga je veća od skejta.' },
          tin: { type: 'color', color: 'plava', say: 'Mrav zna da uradi kickflip. Ima šest nogu, pa mu se ne priznaje.', task: 'Svako bira nešto plavo i brani svoj izbor u jednoj rečenici. Pobednika pokažite kameri.', done: 'Žiri se složio. Žiri sam ja.', story: 'Mrav nosi pedeset puta više od sebe. Skejt ipak vuče na kanapu.' } },
        { item: { id: 'boat', name: 'Brod za bubamaru' },
          mali: { type: 'do', say: 'Budimo kipovi! Kip ne mrda. Kipu može da svrbi nos, ali on ćuti.', task: 'Svi se ukočite u smešnoj pozi. Odrasli broji do pet.', done: 'Golub je pitao da li ste pravi. Rekao sam da ne znam.', story: 'Bubamara plovi, a tačke joj se ne skvase.' },
          skolarci: { type: 'do', say: 'Jedan spomenik je otišao na pauzu. Treba neko da ga zameni.', task: 'Jedno od vas je vajar i namešta ostale. Smislite kako se spomenik zove i zašto je zaslužan.', done: 'Golub je već sleteo pored. To je veliki kompliment.', story: 'Kapetan ima sedam tačaka i jedan šešir.' },
          tin: { type: 'do', say: 'Muzej savremene umetnosti me je odbio. Rekli su: „Previše sluzi.“', task: 'Napravite živu skulpturu na temu „Ponedeljak ujutru“. Jedno od vas je kustos i objašnjava je ozbiljnog lica.', done: 'Duboko. Ništa nisam razumeo, znači da je dobro.', story: 'Kapetan bubamara, sedam tačaka, nijedan dan na moru.' } },
        { item: { id: 'ladder', name: 'Merdevine za glistu' },
          mali: { type: 'timer', seconds: 10, button: 'Noga gore!', say: 'Ja imam jednu nogu. Imaš li i ti jednu? Dve?! Hvalisavče!', task: 'Stojte na jednoj nozi i držite se za ruke dok sat broji.', done: 'Uspeli ste! Sad drugu nogu vratite, trebaće vam.', story: 'Glista se penje na prvi sprat trave.' },
          skolarci: { type: 'timer', seconds: 20, button: 'Noga gore!', say: 'Ja celog života stojim na jednoj nozi. Nemam drugu.', task: 'Stojte na jednoj nozi i abecedom ređajte životinje: ajkula, buba… Dokle stižete?', done: 'Dobrodošli u klub jednonogih.', story: 'Želi da vidi kako je na spratu. Sprat je trava.' },
          tin: { type: 'timer', seconds: 30, button: 'Počinjemo', say: 'Glista traži stan na višem spratu. Zasad gleda oglase.', task: 'Svi na jednu nogu, trideset sekundi. Za to vreme pokušajte rečima da nasmejete ostale. Bez guranja.', done: 'Niko nije pao. Ili jeste, ali to ostaje među nama.', story: 'Pogled sa treće prečke: trava, ali odozgo.' } },
        { item: { id: 'kite', name: 'Zmaj za goluba' },
          mali: { type: 'do', say: 'Jedno drvo je izašlo napolje u pidžami! Bela pidžama, crne tufne!', task: 'Nađite brezu i nežno je pomazite po beloj kori.', done: 'Pst, sad opet spava. Zato i nosi pidžamu.', story: 'Golub trči, zmaj leti. Golub zaboravi da i on leti!' },
          skolarci: { type: 'do', say: 'Jedno drvo ovde nosi belu pidžamu sa crnim šarama.', task: 'Nađite brezu i u njenim šarama pronađite oko, slovo i lice.', done: 'Nemojte joj reći da je pidžama. Misli da je odelo.', story: 'Da jednom i golub nekoga drži na kanapu.' },
          tin: { type: 'word', say: 'Ja sam Brzić, a ceo ovaj kraj je Liman. Reč je stigla iz turskog, a znači mesto gde brodovi odmaraju.', task: 'Šta znači „liman“? Jedna reč, četiri slova.', answer: ['LUKA', 'LUKU'], hint: 'Tamo pristaju brodovi. A tako se zove i bar jedan drug iz škole.', done: 'Luka! Sad znate više od pola komšiluka.', story: 'Golub drži zmaja na kanapu. Konačno neko drugi radi.' } },
        { item: { id: 'yarn', name: 'Klupko za pauka' },
          mali: { type: 'up', say: 'Oblaku je hladno za stopala. Pauk mu plete čarape!', task: 'Podignite telefon ka nebu. Na šta liče oblaci ili grane? U sunce ne gledamo.', done: 'Vidim i ja! Mislio sam da je to palačinka.', story: 'Pauk plete, plete, pa se uplete.' },
          skolarci: { type: 'up', say: 'Pauk plete čarape za oblake. Treba mu mera.', task: 'Podignite telefon ka nebu i nađite na šta liče oblak ili grane. Ispričajte to kao priču: svako kaže jednu rečenicu. U sunce ne gledajte.', done: 'Broj četrdeset tri. Oblak ima veliko stopalo.', story: 'Svoju mrežu je već potrošio. Na šal.' },
          tin: { type: 'up', say: 'Pauk ima najstariju mrežu na svetu. I dalje nema nijednog pratioca, samo muve.', task: 'Podignite telefon ka nebu ili krošnji. Dajte tom prizoru naslov kao da je slika u galeriji. U sunce ne gledajte.', done: 'Prodato, gospodinu u kućici na leđima.', story: 'Mreža bez lozinke. Muve kažu da nije bezbedna.' } }
      ]
    },
    {
      id: 'futoski', name: 'Futoški park', color: '#8fd16f', lat: 45.2508, lng: 19.82748,
      box: [45.2492766, 19.8246788, 45.2525246, 19.829275],
      hello: {
        mali: 'Uđite, uđite! Ovde žive veverice. Hop! Eno je! Ne, to je bila grana.',
        skolarci: 'Ovde žive veverice i jedna vrlo mala žaba sa vrlo velikim planovima.',
        tin: 'Park pored banje. Znači, i vi ste došli na oporavak. Od čega, od utorka?'
      },
      care: 'Sa obe strane parka su prometne ulice. Igrajte se u sredini, a baru gledajte sa staze.',
      missions: [
        { item: { id: 'trumpet', name: 'Truba za žabu' },
          mali: { type: 'timer', seconds: 15, button: 'Polako, sad!', say: 'Trka! Ko je najsporiji, taj je šampion. Ja vežbam ceo život.', task: 'Hodajte kao puževi: najsporije što umete.', done: 'Uh, kakva brzina! Zavrtelo mi se u glavi.', story: 'Mala žaba, velika truba. Kre-kre-TUUU!' },
          skolarci: { type: 'timer', seconds: 25, button: 'Spremni, polako, sad!', say: 'Danas trčimo trku! Pobeđuje onaj ko stigne poslednji.', task: 'Od drveta do drveta, najsporije što umete, ali stajanje je zabranjeno. Ko poslednji stigne, Puž je dana.', done: 'Foto-finiš! Slika se razvija do petka.', story: 'Najmanja žaba u parku. Najveća truba u katalogu.' },
          tin: { type: 'timer', seconds: 30, button: 'Usporeno, sad', say: 'Vi imate usporen snimak. Kod mene se to zove utorak.', task: 'Odigrajte usporeni snimak najdramatičnijeg sportskog gola na svetu. Bez lopte. Sa komentatorom.', done: 'Gol je priznat. Žaba svira himnu.', story: 'Žaba svira jednu notu, ali sa mnogo samopouzdanja.' } },
        { item: { id: 'bulb', name: 'Sijalica za svica' },
          mali: { type: 'color', color: 'zuta', say: 'Svitac se ugasio! Treba mu nešto žuto kao limun. Kiselo!', task: 'Nađite nešto žuto i pokažite ga kameri.', done: 'Svetli! Laku noć, svitac. Mislim, dobro jutro!', story: 'Svitac klikne guzom i svetlo se upali.' },
          skolarci: { type: 'color', color: 'zuta', say: 'Svitac je javio kvar na pozadini. Ozbiljno, tamo mu je sijalica.', task: 'Nađite nešto žuto što staje u šaku i pokažite ga kameri.', done: 'Svetli! Skoro kao svitac radnim danom.', story: 'Rezervna. Štedljiva. Sija do pola devet.' },
          tin: { type: 'color', color: 'zuta', say: 'Svitac je jedini čiji je zadnji deo tela korisniji od telefona.', task: 'Nađite nešto žuto što ovde uopšte ne pripada i pokažite ga kameri. Kako je dospelo tu?', done: 'Teorija je slaba, ali boja je tačna.', story: 'Baterija 100 %. Zavidite mu, slobodno.' } },
        { item: { id: 'padlock', name: 'Katanac za vevericu' },
          mali: { type: 'do', say: 'Ovo drvo ima veeeliki stomak! Zagrlimo ga!', task: 'Nađite debelo drvo i zagrlite ga svi zajedno.', done: 'Drvo se smeje. Čujete? Škrip, škrip!', story: 'Veverica čuva lešnike. Ham! Jedan manje.' },
          skolarci: { type: 'do', say: 'Neka stabla su toliko široka da im treba porodični zagrljaj.', task: 'Nađite drvo koje niko ne može sam da zagrli. Koliko bi ljudi iz vašeg razreda trebalo da ga obuhvati?', done: 'Drvo kaže hvala. Kaže sporo, sačekajte do proleća.', story: 'Zaključala je lešnike. Sada traži ključ. Od pre sto lešnika.' },
          tin: { type: 'word', say: 'Pored parka je stara banja, a u njenom imenu se krije hemijski element. Simbol mu je samo jedno slovo: I.', task: 'Koji je to element? Hemija vas je našla i ovde.', answer: ['JOD', 'JODNA'], hint: 'Ljubičaste je pare, a stoji i u kućnoj apoteci. Banja se zove po njemu.', done: 'Jod! Nastavnica bi zaplakala od sreće.', story: 'Veverica je zaboravila gde je sakrila lešnike. Lozinku takođe.' } },
        { item: { id: 'glasses', name: 'Naočare za krticu' },
          mali: { type: 'do', say: 'Krtica ne vidi gde ide. Bup! Izvinite, drvo.', task: 'Zažmurite, a odrasli neka vam u ruku stavi list ili štapić. Pogodite šta je!', done: 'Vi vidite prstima! Krtica kaže da ste njeni.', story: 'Krtica stavi naočare i kaže: „Au, pa to sam ja!“' },
          skolarci: { type: 'do', say: 'Krtica je ovuda prošla i ništa nije videla. Vi imate više sreće.', task: 'Nađite na zemlji pet različitih listova ili štapića. Poređajte ih od najmanjeg do najvećeg, pa ih vratite.', done: 'Lepa zbirka! Krtica veruje na reč.', story: 'Pod zemljom je i dalje mrak. Ali izoštren.' },
          tin: { type: 'do', say: 'Krtica je ostavila recenziju parka: „Mračno. Nisam videla ništa posebno.“', task: 'Jedno žmuri, a drugo ga samo rečima vodi deset koraka po travi, dalje od staze i vode. Onda zamena.', done: 'Poverenje provereno. Niko nije završio u žbunu, koliko vidim.', story: 'Dioptrija: krtica. Okvir: ozbiljan.' } },
        { item: { id: 'pillow', name: 'Jastuk za puha' },
          mali: { type: 'still', seconds: 8, say: 'Veverica dolazi! Brzo, svi budite drvo!', task: 'Budite drvo: ruke su grane i ne mrdaju. Telefon takođe.', done: 'Veverica vam je skoro sela na glavu!', story: 'Puh spava. Hrrr. Puh kaže: „Pu!“' },
          skolarci: { type: 'still', seconds: 15, say: 'Kad čuje šum, veverica se ukoči. I ja to umem, ali niko ne primeti razliku.', task: 'Ukočite se kao veverice. Dok stojite, samo očima potražite gnezdo u krošnjama.', done: 'Na trenutak sam mislio da ste otišli kući.', story: 'Puh spava sedam meseci. Ovo mu je peti jastuk ove zime.' },
          tin: { type: 'still', seconds: 25, say: 'Puh spava sedam meseci godišnje i niko mu ne govori da je lenj.', task: 'Dvadeset pet sekundi bez mrdanja i bez reči. Telefon meri. Ko se prvi nasmeje, bira sledeći put.', done: 'Zvanično ste stabilniji od mog interneta.', story: 'Budilnik mu je podešen na maj. Sa odlaganjem.' } }
      ]
    },
    {
      // Park između Nove Detelinare i Novog naselja. Na OpenStreetMap-u se zove Park Bistrica.
      id: 'novi', name: 'Novi park', color: '#c9a5f2', lat: 45.25436, lng: 19.80058,
      box: [45.2531434, 19.7985749, 45.2557372, 19.8025267],
      hello: {
        mali: 'Ovaj park je nov! Drveće je još malo, baš kao vi. Rastete li? Pokažite!',
        skolarci: 'Ovaj park je nov. Miriše na nove patike. Koje ja nikad neću imati.',
        tin: 'Park je otvoren 2021. Bio sam pozvan na otvaranje. Evo me.'
      },
      care: 'Kod jezerceta i fontana se ide za ruku. Pazite na bicikle na stazama.',
      missions: [
        { item: { id: 'sock', name: 'Čarapa za rodu' },
          mali: { type: 'do', say: 'Roda ima dugaaačke noge. Kako hoda? Ovako: hop, visoko koleno!', task: 'Hodajte kao rode do prve klupe. Kolena visoko!', done: 'Klap, klap! Roda vam tapše kljunom.', story: 'Jedna čarapa, a roda ima dve noge. Ups!' },
          skolarci: { type: 'do', say: 'Drveće stalno piše pisma, ali niko ne otvara poštu.', task: 'Nađite granu, senku ili štap u obliku slova. Od tri slova sastavite reč.', done: 'Pročitano! Rukopis je malo granat.', story: 'Samo jedna. Druga noga je ionako uvek gore.' },
          tin: { type: 'do', say: 'Čarapa je bila u paru. Druga je nestala u mašini, kao i kod vas.', task: 'Smislite teoriju zavere o tome gde nestaju čarape. Dokazni materijal nađite u ovom parku.', done: 'Znao sam! Klupa je umešana.', story: 'Roda stoji na jednoj nozi jer je druga čarapa u vešu.' } },
        { item: { id: 'lens', name: 'Lupa za bubicu' },
          mali: { type: 'color', color: 'biraj', say: 'Koju boju voliš? Ja volim sve, ali sporo.', task: 'Neka mališani izaberu boju. Nađite je i pokažite kameri.', done: 'Baš ta! Najlepša je!', story: 'Bubica pogleda kroz lupu: „Jao, kolika sam!“' },
          skolarci: { type: 'color', color: 'biraj', say: 'Paket je bio u boji. Zaboravio sam kojoj. Birajte vi.', task: 'Jedno od vas bira najtežu boju, a ostali je nalaze pre brojanja do trideset. Pokažite je kameri.', done: 'Baš ta! Kako ste znali?', story: 'Da sebi izgleda opasnije u ogledalu.' },
          tin: { type: 'color', color: 'biraj', say: 'Kažu da boja govori o čoveku. Moja je „mokri asfalt“.', task: 'Izaberite boju za nekoga iz ekipe i objasnite zašto je baš njegova. Onda je nađite i pokažite kameri.', done: 'Tačnije od testa ličnosti sa interneta.', story: 'Bubica istražuje. Glavni osumnjičeni: cipela.' } },
        { item: { id: 'compass', name: 'Kompas za goluba' },
          mali: { type: 'do', say: 'Koliko je daleko do onog drveta? Za mene, do Nove godine.', task: 'Izaberite drvo i dođite do njega džinovskim koracima. Brojte naglas!', done: 'Bum, bum, bum! Zemlja se trese od vas.', story: 'Golub pita kompas: „Gde je hleb?“ Kompas kaže: „Gu.“' },
          skolarci: { type: 'do', say: 'Koliko je daleko od drveta do drveta? Za mene, dva vikenda.', task: 'Izaberite dva drveta. Prvo svako kaže koliko koraka misli da ima, pa izmerite.', done: 'Tako blizu? Moram da promenim cipelu.', story: 'Ne pokazuje sever. Pokazuje gde je hleb.' },
          tin: { type: 'word', say: 'Sa druge strane parka je naselje nazvano po biljci. Ima tri lista, a kad ima četiri, svi se prave da je to njihova zasluga.', task: 'Koja je to biljka?', answer: ['DETELINA', 'DJETELINA'], hint: 'Naselje je Detelinara. Oduzmite malo.', done: 'Detelina! Sreća je što niste morali da je tražite na kolenima.', story: 'Golub ga ne koristi, ali izgleda profesionalno.' } },
        { item: { id: 'button', name: 'Dugme za gusenicu' },
          mali: { type: 'still', seconds: 8, say: 'Gusenica se presvlači! Pst, ne virimo!', task: 'Pokrijte oči rukama i stojte mirno. Odrasli drži telefon mirno.', done: 'Gotovo! Obukla je isto to.', story: 'Kopča, kopča, kopča. Zakopčala i list.' },
          skolarci: { type: 'still', seconds: 15, say: 'Gusenica sprema veliko presvlačenje i traži malo privatnosti.', task: 'Zažmurite i stojte mirno. Šta sve možete da čujete, namirišete i osetite? Posle uporedite.', done: 'Gotovo! Obukla je isto to.', story: 'Od kaputa sa šesnaest rukava.' },
          tin: { type: 'still', seconds: 25, say: 'Gusenica se povlači u sebe i izlazi kao leptir. Kod ljudi to traje od osmog razreda.', task: 'Dvadeset pet sekundi bez mrdanja. Svako u sebi smisli jednu stvar koju bi volelo da promeni u gradu.', done: 'Hvala na tišini. Bila je baš kvalitetna.', story: 'Gusenica se pakuje u čauru. Bez dugmeta ne izlazi.' } },
        { item: { id: 'rocket', name: 'Raketa za Puža Brzića' },
          mali: { type: 'up', say: 'Ostao je još jedan paket. Mislim da leti! Pet, četiri, tri…', task: 'Odbrojte zajedno od pet do nule i na nulu podignite telefon ka nebu. U sunce ne gledamo.', done: 'Fiju! Vidim je! Čekaj, na njoj piše „Brzić“.', story: 'To je za mene! Vruuum! Ali polako.' },
          skolarci: { type: 'up', say: 'Ostao je još jedan paket. Na njemu piše moje ime, ali vi to niste videli.', task: 'Smislite tri mesta na koja bi puž prvo odleteo, pa podignite telefon ka nebu. U sunce ne gledajte.', done: 'Eno je! Gore, dole, tu negde!', story: 'Za mene je. Nemojte nikome reći da žurim.' },
          tin: { type: 'up', say: 'Poslednji paket je lične prirode. Molim bez pitanja.', task: 'Podignite telefon ka nebu i svako kaže kuda bi otišlo da raketa ima samo jedno mesto. U sunce ne gledajte.', done: 'Eno je. Da, moja je. Svako ima neki san i lošu dozvolu.', story: 'Od nula do sto za četiri sekunde. Od puža do pilota, malo duže.' } }
      ]
    },
    {
      id: 'kamenicki', name: 'Kamenički park', color: '#ff9a76', lat: 45.22823, lng: 19.84861,
      box: [45.2244958, 19.8405733, 45.2320521, 19.8541583],
      hello: {
        mali: 'Ovaj park je ogroman! Držimo se zajedno. Ja se držim za list.',
        skolarci: 'Ovo je najveći park koji sam video. Zapravo, još ga nisam video do kraja.',
        tin: 'Veliki, stari park sa čudnim skulpturama. Savršen za horor film. Igram glavnu ulogu, bežim već tri dana.'
      },
      care: 'Park je velik i ima strmih mesta. Ostanite na stazama, zajedno, dalje od Dunava i bara.',
      missions: [
        { item: { id: 'cake', name: 'Torta za hrast' },
          mali: { type: 'do', say: 'Deda Hrast ima rođendan! Ima više od dvesta godina. To je mnogo torti!', task: 'Nađite veliko staro drvo i otpevajte mu rođendansku pesmu.', done: 'Deda Hrast duva svećice. Fuuu, i jedna grančica pade!', story: 'Hrast ne jede tortu. Mravi kažu: „Mi ćemo!“' },
          skolarci: { type: 'do', say: 'Neki hrastovi ovde imaju više od dvesta godina. Za njih sam ja beba.', task: 'Nađite najdeblje drvo u blizini i izmerite ga zagrljajima. Koliko tvojih godina staje u dvesta?', done: 'Upisujem: debelo. Puž nema bolji metar.', story: 'Svećice nisu sve stale. Falilo ih je dvesta.' },
          tin: { type: 'do', say: 'Najstariji hrastovi ovde su iz 1805. Preživeli su svaku modu, i zvoncare, dvaput.', task: 'Nađite najstarije drvo u blizini i smislite tri stvari koje bi mu bilo najteže objasniti o današnjem svetu.', done: 'Rekao je: „U moje vreme je sve ovo bila šuma.“ Pa i jeste.', story: 'Želja mu je bila da ga niko ne pita kad je bio mlad.' } },
        { item: { id: 'binoculars', name: 'Dvogled za sovu' },
          mali: { type: 'still', seconds: 8, say: 'Ptice pevaju! Pst. Čuju samo tihe uši.', task: 'Stavite dlanove iza ušiju, kao zeka, i slušajte tiho.', done: 'Živ, živ! To znači: „Kakve lepe uši!“', story: 'Sova gleda kroz dvogled: „Hu! Hu je to?“' },
          skolarci: { type: 'still', seconds: 15, say: 'Ovde živi preko osamdeset vrsta ptica. Sve pričaju u isto vreme.', task: 'Stanite mirno i slušajte. Koliko različitih ptica čujete? Pokažite prstima, bez reči.', done: 'Pričale su o vama. Samo lepo.', story: 'Sova vidi sve. Ovo je za ono što se ne vidi.' },
          tin: { type: 'still', seconds: 25, say: 'Preko osamdeset vrsta ptica i nijedna nema dugme za utišavanje.', task: 'Dvadeset pet sekundi mirno. Nađite najdalji zvuk koji možete da čujete, pa uporedite ko je čuo dalje.', done: 'Imate sluh sove. Samo nemojte i vi noću da hučete.', story: 'Sova ne uhodi. Ona „prati situaciju“.' } },
        { item: { id: 'hat', name: 'Šešir za pečurku' },
          mali: { type: 'color', color: 'zelena', say: 'Ko se krije u travi? Neko sa šeširom! Tražimo zeleno.', task: 'Nađite nešto zeleno i pokažite ga kameri. Pečurke samo gledamo, ne diramo.', done: 'Zeleno kao žabac u spanaću!', story: 'Šešir na šeširu! Pečurka je sad visoka.' },
          skolarci: { type: 'color', color: 'zelena', say: 'Pečurka je tražila šešir koji ide uz zeleno. O ukusima ne raspravljam.', task: 'Nađite nešto što je zeleno i zimi i leti i pokažite ga kameri. Pečurke samo gledamo, ne diramo.', done: 'Zeleno! Pečurka klima. Možda je to vetar.', story: 'Jedan već ima. Ovaj je za nedelju.' },
          tin: { type: 'color', color: 'zelena', say: 'Pečurka je kupila drugi šešir. To se zove lični stil.', task: 'Nađite najčudniju zelenu stvar u krugu od dvadeset koraka i pokažite je kameri. Pečurke se ne diraju.', done: 'Čudno i zeleno. Upisujem u kategoriju „rodbina“.', story: 'Šešir preko šešira. Moda je završila svoje.' } },
        { item: { id: 'suitcase', name: 'Kofer za lastu' },
          mali: { type: 'do', say: 'Lasta ide na more! Šta da joj spakujemo? Gaće? Lasta nema gaće!', task: 'Nađite nešto okruglo i nešto meko. Samo pokažite prstom.', done: 'Spakovano! Kofer kaže: „Uf, pun sam!“', story: 'Unutra su naočare za sunce i jedna mušica.' },
          skolarci: { type: 'do', say: 'Lasta se pakuje za put. Kofer sme da ima samo tri stvari.', task: 'Nađite nešto okruglo, nešto šiljato i nešto meko. Samo pokažite, ne berite. Čemu bi služilo lasti?', done: 'Lasta kreće. Ja je pratim, stižem za devet godina.', story: 'Unutra su kupaći i jedna mušica za usput.' },
          tin: { type: 'word', say: 'Među skulpturama ovog parka je i biće sa telom lava i ljudskom glavom. Voli zagonetke i ne voli pogrešne odgovore.', task: 'Kako se zove to biće?', answer: ['SFINGA', 'SFINGU', 'SPHINX'], hint: 'Najpoznatija rođaka joj leži pored piramida, bez nosa.', done: 'Sfinga! Pojela bi vas da ste pogrešili. Mene ne, sluzav sam.', story: 'Ručni prtljag laste: deset grama. Kompanija traži doplatu.' } },
        { item: { id: 'clock', name: 'Budilnik za slepog miša' },
          mali: { type: 'timer', seconds: 12, button: 'Pssst', say: 'Slepi miš spava naopačke. Pst! Šapućemo.', task: 'Šapućite jedno drugom šta ste danas videli, dok sat broji.', done: 'Hvala na šapatu. Nije se ni prevrnuo. Već jeste!', story: 'Zvrrr! Slepi miš ustane i padne gore.' },
          skolarci: { type: 'timer', seconds: 25, button: 'Šššš, počni', say: 'Tiho! Slepi miš spava, a budilnik mu je kod mene.', task: 'Šapnite rečenicu od uva do uva. Šta je stiglo do poslednjeg?', done: 'Nije se probudio. Samo se okrenuo na drugi plafon.', story: 'Zvoni uveče. Brojevi su mu naopačke, pa stoje pravo.' },
          tin: { type: 'timer', seconds: 30, button: 'Bez reči, sad', say: 'Slepi miš ustaje uveče i spava ceo dan. Vi biste se slagali.', task: 'Trideset sekundi bez reči: jedno pantomimom prepričava film, a ostali pogađaju kad sat stane.', done: 'Gledao bih to. U bioskopu, sa slepim miševima.', story: 'Jedini budilnik koji zvoni kad i tinejdžeri ustaju.' } }
      ]
    }
  ]
};
