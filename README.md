# Time Rift: Novi Sad (MVP)

> **Igra je na: https://tarellethiel.github.io/time-rift/**
>
> Ovaj sajt se objavljuje sam, sa grane `main`. Nova verzija se vidi minut-dva posle izmene,
> na istoj adresi. Fajlove igre ovde prepisuje `tools/objavi.py`, pa ih ne menjaj ručno.

Mobilna WebAR igra u pregledaču. Nema instalacije ni build koraka.

```
time-rift/
├── index.html              ekrani: uvod, provera telefona, mapa, skener, vaučer
├── css/style.css           radar, scanline, AR sloj, vaučer
├── js/
│   ├── config.js           ◄ SAV SADRŽAJ: lokacije, tekstovi, šifre, modeli, nagrada
│   ├── app.js              tok igre, progres, Test Mode
│   ├── map.js              Leaflet mapa, GPS, udaljenost
│   ├── ar.js               kamera, MindAR, raspored duhova u prostoru
│   ├── human.js            učitavanje ljudske figure i providni materijal
│   ├── spectre.js          ko šta nosi i drži, oči, izmaglica
│   ├── motion.js           duh ostaje na mestu; da li telefon miruje i kuda gleda
│   ├── photo.js            fotografija iz 1895. kod Perice, sa duhom iza ekipe
│   ├── ghost.js            dijalozi i zadaci (izbor, šifra, diktafon, mirovanje, zdravica)
│   ├── audio.js            šum, efekti, šapat (Web Speech API)
│   ├── voucher.js          kod od 6 cifara i tajmer
│   └── certificate.js      slika „Potvrda o vraćenom minutu“
└── assets/
    ├── ghosts/             tela, odeća i kosa sedam duhova (.bin oblik, .webp tonovi) i sličice lica (lice-*)
    ├── models/             ◄ ovde idu .glb modeli iz Meshy.ai
    └── targets/            targets.mind + 6 demo slika za probu
```

## Pokretanje na računaru

1. Otvori folder `time-rift` u VS Code-u i instaliraj ekstenziju **Live Server**.
2. Desni klik na `index.html`, pa **Open with Live Server**.
3. Klikni **Uključi skener** i odigraj prolog. Za stanice uključi **Test Mode** u vrhu i klikni pin 1.

Bez VS Code-a: `python3 -m http.server 5500` u folderu, pa `http://localhost:5500`.
Kamera radi na `localhost`. Dvoklik na `index.html` (`file://`) ne radi.

## Pokretanje na telefonu (obavezan HTTPS)

Dok Live Server radi na portu 5500, u drugom terminalu pokreni:

```
ngrok http 5500
```

Otvori dobijenu `https://` adresu na telefonu i dozvoli lokaciju i kameru.

Samo sa telefonom, bez računara: na https://cloudflare.com/drop izaberi `time-rift.zip`.
Dobijaš javnu adresu koja traje sat vremena, osim ako je preuzmeš na svoj Cloudflare nalog.

Trajna adresa: na istoj strani klikni **Claim** u roku od sat vremena i prijavi se na Cloudflare.
Nova verzija: u Cloudflare panelu otvori projekat, pa u podešavanjima ponovo otpremi ceo zip ili folder.

## Duh koji čeka

Duh staje na pod koji igrač pokaže telefonom i više se ne pomera sam: usidren je za prostor, a samo jedva primetno lebdi. Lice mu je oko visine očiju. U Test Mode-u narandžasti red na skeneru kaže da li radi ARCore ili rezerva. Kako mu prilaziš, postaje veći, a razgovor počinje kad mu priđeš.
- **Android sa ARCore podrškom** (Google Play usluge za AR): telefon prati prostor, prepoznaje pod, a ako je ispred zid, duh stane bliže.
- **Xiaomi 14T i telefoni sa istom greškom**: ARCore im okretanje meri kao hodanje ([prijava kod Googla](https://github.com/google-ar/arcore-android-sdk/issues/1779)), pa duh „beži“. Igra to prepozna i pređe na mirni način, isti kao za ostale telefone.
- **Ostali telefoni**: igra prati okretanje i broji korake. Približavanje radi, ali je grublje.
- **Premesti ga**: usmeri telefon u slobodan deo poda i klikni **Stavi ga ovde**. **Pozovi ga bliže**: duh dođe do tebe, za probu u sobi.
- Udaljenost na kojoj čeka je `distance` u `config.js`. Nameštaj još ne zaklanja duha.

Kad se ekran zaključa ili stigne poziv, telefon ugasi kameru i AR. Kamera se posle vraća sama, a za AR igra pokaže dugme **Nastavi** i priča ide dalje od iste rečenice. Dok je skener otvoren, ekran se ne gasi sam.

## Prolog

Igrači ga igraju u Škripi, ali radi bilo gde. Sajdžija Teodor poziva u avanturu, duhovi se pojave
u kameri, pa na mapi svaki odleti na svoju stanicu. Tekstovi su u `config.js`: deo `prologue` i `prologueLine` kod stanica.
Ponavljanje: Test Mode, pa **Prolog na mojoj GPS lokaciji** (briše napredak i vaučer na tom telefonu).

## Ruta

| # | Stanica | Duh | Zadatak |
|---|---|---|---|
| 1 | Srpsko narodno pozorište | Majstor Ignjat i Leposava Uzdah | bronzani pisac ispred zgrade, krempita, aplauz |
| 2 | Katolička porta | Majstor Kalman | uspravi telefon ka tornju, natpis iznad portala |
| 3 | Dunavska, kod ulaza u park | Sajdžija Teodor | staro ime ulice, zamena telefona, godina na firmi |
| 4 | Vladičanski dvor | Šegrt Toša | stih na diktafonu, deo zgrade stariji od nje |
| 5 | Trg slobode | Kapetan Perica | gvozdeni stražar na uglu Njegoševe |
| 6 | Škripa Pub | Baba Škripa | reč od osvojenih slova, 10 sekundi mirno, zdravica i vaučer |

Ruta je krug: kreće i završava se u Škripi, gde igrači dobiju link i odigraju prolog. Vazdušnom linijom ima oko 1,5 km, a peške računaj oko 2 km.

**Tim:** jedan telefon, 1 do 4 igrača. Uloge su u `config.js`, deo `team`, i pomeraju se na svakoj stanici.

Tragovi su provereni samo u tekstovima. Pre igrača ih pogledaj na licu mesta, danju i uveče.

**Reči:** u `config.js` zadatak sa `letters: true` traži reč. `answer` je rešenje, `accept` su drugi tačni odgovori, a `letter` je slovo koje posle zasvetli. Tih pet slova se slaže kod Babe Škripe (`tiles: true`), pa kad menjaš rešenje proveri i tu reč.
**Detektor:** telefon drhti jače što je duh bliže, a gde nema vibracije čuje se ton. Gasi se sa `detector: null`.
**Zamena telefona:** korak `swap` u Dunavskoj, samo za ekipe od dvoje i više.

**Anegdota iz puba:** u `config.js`, kod reči `ANEGDOTA`, upiši priču u `lines: []`. Dok je prazno, igra taj deo preskače.
Mirovanje kod Babe Škripe meri pokret telefona, ne zvuk, pa radi i u bučnom pubu.

## Ukradeni minut i dodaci usput

Gradu fali 60 sekundi. Svaka stanica vraća 10, a minut je uzela Baba Škripa. Na kraju, uz vaučer, igrač deli sliku **Potvrda o vraćenom minutu**.

Dodaci su u `config.js`, deo `extras`. Nijedan ne može da zaustavi igru, a gasi se sa `enabled: false`.
- **Inspektor Sekulić**: iskoči jednom, između prve i druge stanice, čim igrač pogleda u telefon. Kazna je pet sekundi mirovanja, a može i da se preskoči.
- **Sat bez kazaljki**: skriven na sredini Zmaj Jovine. Golub ga najavi pre polaska, pa je dovoljno jednom pogledati u telefon na pola ulice. Nosi bonus sekundu. Za pravu nalepnicu promeni `lat` i `lng`.
- **Tajna lozinka**: isključena dok nema radnje. Upiši `lat`, `lng` i broj koji prodavac kaže (`answer`), pa `enabled: true`. Ako prodavac ne zna, igrač ima dugme za izlaz i svejedno dobija sekundu.

**Golub doušnik** je pomoć kod zagonetki (dugme `?` ili „Pitaj goluba“). Nikad ne laže: prvi put kaže uvrnuto (`pigeon`), drugi put jasno (`hint`), a treći put rešenje.
**Net ili AI**: kad se detalj ne vidi (mrak, sneg, skele), dugme ispod zagonetke otvara drugo pitanje, čiji odgovor se nađe pretragom. Važi isto kao rešena zagonetka.
U `config.js` je to polje `web`.
Tekstove menjaš u `config.js`. Kad promeniš zagonetku, proveri da su oba saveta i dalje tačna.

## Fotografija iz 1895.

**Isključeno, ideja za kasnije.** Uključuje se sa `enabled: true` kod koraka `photo` u `config.js` i vraćanjem reda `js/photo.js` u `index.html`.
Na Trgu slobode Perica slika ekipu za ličnu kartu. Slika se razvije, pa se posle nekoliko sekundi iza ekipe pojavi Baba Škripa, koju će sresti tek na kraju. Tekstovi su u `config.js`, korak `photo`.
Slika se obrađuje u telefonu, nigde se ne šalje i ne pamti se kad se igra zatvori. Igrač je sam sačuva ili podeli, a slikanje može da preskoči.
Siluete ljudi nalazi MediaPipe Selfie Segmentation (Apache 2.0, oko 2 MB sa interneta, tek na toj stanici). Ako se ne učita, duh se vidi kao dvostruka ekspozicija u uglu.

## Kako igrač nalazi duha

1. Posle svake stanice golub kaže kuda, koliko minuta i **„Telefon u džep, izvadi ga kad stigneš do…“**. Dok je telefon u džepu, pregledač ne prati lokaciju i ne može da zazvoni, zato igrač prati orijentir, a ne ekran.
2. Kad se igra opet otvori, lokacija se odmah osveži. Ako GPS greši, na manje od 150 m postoji dugme **Ovde sam, GPS greši**.
3. **Stani ovde** kaže gde stati i kuda gledati, pa se tek onda pali kamera.
4. Traženje traje najviše 15 sekundi. Posle toga se duh sam javi, a ako mu igrač ne prilazi, igra podseti na dugme **Pozovi ga bliže**.

Tekstovi su kod svake stanice u `config.js`: `walk`, `landmark` i `stand`. Napisani su po mapi i fotografijama, pa ih proveri na terenu.

## Kako da probaš pravo prepoznavanje slike

Otvori `assets/targets/demo-trag-1.png` na drugom ekranu ili ga odštampaj, uđi u skener
stanice 1 i usmeri kameru. Broj slike je broj stanice.
Dugme **Simuliraj skeniranje traga** radi uvek, i bez slike.

## Sledeći korak: tvoji modeli i slike

### 3D modeli (.glb iz Meshy.ai)
1. Izvezi model kao **GLB**, po mogućstvu do 5 MB, i stavi ga u `assets/models/`.
2. U `js/config.js`, kod stanice, promeni:
   ```js
   model: 'assets/models/teodor.glb', modelScale: 1, modelPosition: '0 0 0',
   ```
3. Mere su u metrima, a ugrađeni duh je visok oko 1,9. Ako je model prevelik ili premali, menjaj `modelScale` (npr. `0.3` ili `4`).
   Ako stoji prenisko ili previsoko, menjaj drugi broj u `modelPosition` (npr. `'0 0.9 0'`).

Ako se fajl ne učita, igra prikazuje ugrađeni objekat. Draco kompresija traži dodatni dekoder, pa izvezi model bez nje.

Izgled ugrađenih duhova menjaš u `js/spectre.js`: `LOOKS` za rekvizite, a `light` i `deep` za boje. Tela, odeća i kosa su u `assets/ghosts/`, napravljeni od MakeHuman podataka pod CC0 licencom (slobodni i za komercijalnu upotrebu); lica su zadata ručno i nisu ni po kome stvarnom. Ako se figura ne učita, igra crta jednostavnijeg duha.

Isto važi za vodiča iz prologa (`prologue.model`). Tvoj model zamenjuje duha na toj stanici; u prologu i zdravici duhovi ostaju ugrađeni.

### Target slike (.mind)
1. Otvori MindAR kompajler: https://hiukim.github.io/mind-ar-js-doc/tools/compile
2. Ubaci **svih šest slika odjednom**, redom kao stanice. Redosled mora da odgovara polju `targetIndex` (0 do 5).
3. Preuzmi `targets.mind` i zameni postojeći u `assets/targets/`.

Najbolje rade ravne slike sa puno detalja i kontrasta: nalepnica, tabla, podmetač.
Fasada i bronzani spomenik nisu ravne slike i menjaju se sa svetlom, pa na prvih pet stanica stavi nalepnicu ili tablu, uz dozvolu.

### Lokacije
Uključi Test Mode i klikni na mapu: ispisaće koordinate koje kopiraš u `config.js` (`lat`, `lng`).
Poslednja stanica je Škripa Pub, Jevrejska 1. Drugi lokal menjaš u istom fajlu: tačka, tekstovi poslednje stanice, `voucher.partner` i nagrada.

## Pre pravih igrača

- `allowTestMode: false` u `config.js`, inače svako može da preskoči šetnju. Vaučeri iz Test Mode-a nose oznaku TEST.
- **Vaučer proverava samo telefon.** Drugi telefon ili brisanje podataka pregledača daje novi kod, a šifre se vide u izvornom kodu. Pre prave nagrade treba mali server koji izdaje i poništava kodove.
- Zameni Tailwind CDN kompajliranim CSS-om i proveri pravila za OpenStreetMap pločice ako očekuješ veći promet.

## Pravilo za likove i šale

- Svi likovi su 100% izmišljeni, originalni tipovi: sajdžija, štamparski šegrt, keramičar, arhivar, inženjer bine, primadona, duh starog poda.
- Nijedan lik se ne pravi po stvarnoj osobi, poznatoj ličnosti, političaru ili verskoj ličnosti.
- Bez stvarnih političkih događaja, ratova i sporova, ni kao aluzija.
- Humor je vedar i apsurdan, i drži se arhitekture, lokalnog folklora i putovanja kroz vreme.

## Proba bez hodanja

Uključi **Test Mode** na mapi. Otvori se spisak svih tačaka, a dugme **Stigla sam ovde** otvara tačku isto kao kad stvarno stigneš. Vaučer iz probe nosi oznaku TEST.

## Zaštita

Tuđe biblioteke imaju otisak (`integrity`). Ako se fajl na njihovom serveru promeni, pregledač ga ne pokreće. Kad menjaš verziju, promeni i otisak.
