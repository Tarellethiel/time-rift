# Puž Brzić

Potraga po novosadskim parkovima za decu i roditelje. Radi u pregledaču telefona, bez instalacije i build koraka.
Najbrži poštar u parku je pocepao torbu. Ekipa u svakom parku rešava pet zadataka, hvata pet paketa i puni album maraka.

- **Parkovi:** Dunavski, Limanski, Futoški, Novi (između Nove Detelinare i Novog naselja) i Kamenički.
- **Uzrasti:** mališani (do 7), školarci (7 do 12), tinejdžeri (13 i više). Svaki predmet ima tri verzije zadatka i šale. Ako igra više uzrasta, zadaci idu naizmenično.
- **Na kraju parka:** diploma sa pet marki, bez imena i slike deteta.

## Gde se šta menja

| Fajl | Šta je u njemu |
|---|---|
| `js/config.js` | **sav sadržaj**: parkovi, zadaci, šale, odgovori |
| `js/items.js` | 3D oblici predmeta i Puža Brzića |
| `js/camera.js` | traženje boje, pogled uvis, hvatanje paketa |
| `js/motion.js` | okretanje i mirovanje telefona |
| `js/app.js` | tok igre i album |
| `js/diploma.js` | slika diplome |

`js/audio.js` i `js/motion.js` su skraćene verzije iz igre Time Rift. Biblioteke (three.js 0.170, Leaflet 1.9.4) i slova su u folderu, pa se sa strane učitava samo mapa (OpenStreetMap).

## Proba

- Na računaru: `python3 -m http.server 5500`, pa `http://localhost:5500`. Kamera i lokacija na telefonu traže HTTPS.
- **Uključi probu** (dno spiska parkova): svi parkovi su otvoreni i svaki zadatak može da se preskoči.
- Dugme **Već smo u parku** radi uvek, jer GPS greši, a igra nema nagradu koju bi neko varao.
- Ako nema kamere ili senzora, svaki zadatak ima dugme za potvrdu, a paket se traži prevlačenjem prsta.

## Pravila

Zadaci moraju da rade u svako godišnje doba, dalje od vode i ulice, bez branja, penjanja i gledanja u sunce.
Likovi su izmišljeni. Igra ne traži ime ni godine deteta, a slika sa kamere ne napušta telefon i ne pamti se.
