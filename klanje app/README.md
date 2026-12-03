# AIMCS QR unos — skeniranje zdravstvenog uverenja kamerom

Veterinari danas ručno prepisuju podatke sa zdravstvenog uverenja u AIMCS forme
(airsso.vet.minpolj.gov.rs). Na uverenju već postoji **QR kod** sa tim podacima. Ovaj projekat
taj kod čita **kamerom** (laptop kamera, web kamera ili telefon kao kamera) i **sam popunjava formu**.
Veterinar samo proveri podatke i klikne **SNIMI**.

Projekat ima četiri dela:

| Deo | Šta je | Gde |
|---|---|---|
| **Chrome ekstenzija** | Dodaje dugme „📷 Skeniraj QR kod“ pored dugmeta SNIMI na AIMCS stranici | `extension/` |
| **Demo stranica** | Verna simulacija AIMCS forme za klanje. Radi bez prijave i bez interneta, za testiranje i prezentaciju | `demo/` |
| **Demo baza** *(opciono)* | MySQL + PHP (XAMPP): SNIMI na demo stranici upisuje zapis, a ispod forme se vidi istorija skeniranja. **Nije AIMCS baza** (odeljak 10) | `baza/`, `api/` |
| **Automatski testovi** | 35 testova koji se pokreću u Chrome-u, bez instalacije bilo čega | `tests/` |

---

## 1. Brzi start

### Demo (za prezentaciju), bez instalacije
1. Dvaput kliknite **`POKRENI-DEMO.bat`**. Otvoriće se mali crni prozor (lokalni server) i Chrome sa demo formom.
2. Pri otvaranju forme pojavljuje se **obaveštenje** („Novo: popunjavanje forme skeniranjem QR koda“)
   sa kratkim objašnjenjem i alatima za prezentaciju:
   - izaberite primer uverenja → **Popuni formu iz teksta**. Obaveštenje se skloni i vidi se popunjena forma;
   - **📷 Zatvori i skeniraj kamerom**: otvara kameru, pa prinesite odštampan QR;
   - **🖨 Štampaj sve primere QR kodova**: list sa 6 primera za skeniranje.
3. Štiklirajte **„Ne prikazuj više ovo obaveštenje“** i ono se pri sledećem otvaranju forme neće pojaviti.
   Izbor se pamti u browseru. Obaveštenje se uvek može ponovo otvoriti dugmetom
   **📋 Panel za prezentaciju** u žutoj traci, gde se kvačica može i skinuti.
4. Kraj: zatvorite crni prozor.

> Za prezentaciju je zgodno ostaviti obaveštenje uključeno: načelnik prvo vidi objašnjenje, pa
> „Zatvori“ i demonstracija na formi.

> Demo radi i dvoklikom na `demo/demo-aimcs-klanje.html`. Kamera ipak najpouzdanije radi preko
> `POKRENI-DEMO.bat` (adresa `http://localhost`), jer je Chrome tada sigurno smatra bezbednom stranicom.

### Testovi
Pokrenite `POKRENI-DEMO.bat`, pa u Chrome-u otvorite `http://localhost:8765/tests/testovi.html`.
Očekivani rezultat je **35 / 35 testova prošlo**. Testovi rade i dvoklikom na `tests/testovi.html`.

### Instalacija ekstenzije (na računaru veterinara)
1. Kopirajte ceo folder na računar (npr. `C:\AIMCS-QR\`).
2. U Chrome-u otvorite `chrome://extensions`.
3. Gore desno uključite **Developer mode** (Režim za programere).
4. Kliknite **Load unpacked** (Učitaj raspakovano) i izaberite folder **`extension`**.
5. Otvorite AIMCS formu za klanje. Pored dugmeta **SNIMI** pojavljuje se zeleno dugme **📷 Skeniraj QR kod**.
6. Pri prvom skeniranju Chrome pita za dozvolu za kameru → **Dozvoli** (Allow).

Posle izmene bilo kog fajla u `extension/`: `chrome://extensions` → ikonica ⟳ (Reload) na ekstenziji.

**Test ekstenzije bez pristupa AIMCS-u:** otvorite
`http://localhost:8765/demo/demo-aimcs-klanje.html?ekstenzija=1`. U tom režimu demo **ne** učitava
svoje skripte, pa dugme i kameru dodaje instalirana ekstenzija. Ako žuta traka javi
„ekstenzija NIJE aktivna“, proverite da je učitana. Za otvaranje sa diska (`file://`) uključite i
*Allow access to file URLs* u detaljima ekstenzije.

---

## 2. Kako veterinar koristi

1. Otvori formu za klanje u AIMCS-u, kao i do sada.
2. Klikne **📷 Skeniraj QR kod** → otvara se prozor sa slikom kamere.
3. Prinese QR kod sa uverenja u okvir. Čuje se „bip“ i prozor se zatvara.
4. Polja iz QR koda se popunjavaju i zeleno označavaju. Dole desno se pojavljuje izveštaj:
   - **važenje uverenja**: zeleno „važi do 12.11.2026 (još 6 dana)“, ili **crveno „UVERENJE JE ISTEKLO“**;
   - spisak popunjenih polja i upozorenja (npr. uverenje na više grla, vlasnik je pravno lice);
5. Veterinar dopuni ručna polja (adresa, klanica, datumi, redovno/prinudno), proveri sve i klikne **SNIMI**.

**Ekstenzija nikad sama ne snima formu.** Odluka i odgovornost ostaju na veterinaru.

Ako kamera nije dostupna, u istom prozoru postoji polje „Nalepite tekst QR koda“.

### Šta se popunjava iz QR koda

| Polje forme | Iz QR koda | Primer |
|---|---|---|
| Broj zdravstvenog uverenja | `SN101321839` → broj | 101321839 |
| Broj životinje | `ZIVOTINJE ID=` | 7128684283 |
| ID broj gazdinstva | `HID=` | 705632003202 |
| Prezime / Ime | deo bez ključa, „PREZIME IME“ | ARNAUTOVIC / MILAN |
| Izdato od VS | `IZDALA=` | PVS VS-ZOO-LEK D.O.O. |
| *(provera, ne upisuje se)* | `VAZI OD … DO …`, vrsta, `KOLICINA=` | važenje, GOVECE, 1 |

Ulica, poštanski broj/mesto, ID i naziv klanice, datumi i redovno/prinudno **ne postoje u QR kodu**
i unose se ručno.

---

## 3. Kamera: laptop ili telefon

- **Laptop kamera** radi odmah. QR uverenja je gust (57×57 kvadratića), pa uverenje treba
  približiti tako da QR zauzme bar trećinu okvira, držati ga mirno i izbegavati odsjaj.
- **Telefon kao kamera** daje oštriju sliku i autofokus, pa se preporučuje ako laptop kamera muči:
  - Windows 11 + Android: *Podešavanja → Bluetooth i uređaji → Mobilni uređaji* → uključiti telefon kao kameru;
  - ili aplikacija **DroidCam** ili **Iriun Webcam** (Android i iPhone) na telefonu i računaru.

  Telefon se zatim izabere u listi **Kamera** u prozoru za skeniranje. Ekstenzija pamti izbor.
- Ako ništa ne uspe za oko 8 s, prozor sam daje savete.

**Uslov:** Chrome dozvoljava kameru samo na `https://` stranicama. Ako AIMCS radi na `http://`,
kamera tamo neće raditi (radi samo lepljenje teksta). To se vidi u „Snimku polja“, u redu *Kamera:*.

---

## 4. Stanje projekta

### Gotovo i testirano
- **Parser QR koda** (`extension/core/qr-parser.js`). Na stvarnom primeru tačno izvlači svih 10 traženih
  polja, bez upozorenja. Polja traži po ključnim rečima, ne po poziciji, pa podnosi: drugu vrstu
  životinje, više grla i više ID-jeva, drugačiji redosled delova, dijakritike (Ž, Č, Đ), mala slova,
  višak razmaka, nove redove, tačku iza datuma, vlasnika sa 3 reči ili pravno lice, i nepoznata
  dodatna polja. QR koji nije uverenje i nepotpuno uverenje jasno odbija.
- **Čitanje kamerom** (`extension/core/kamera.js`, biblioteka jsQR). Testirano na sintetičkim
  snimcima: nakrivljen papir, šum slabog svetla, bled kontrast, mali QR (3 px po kvadratiću),
  kamera 640×480. Petlja smenjuje 4 strategije čitanja. Pročitan je i ceo tok kroz pravi `<video>`.
- **Popunjavanje forme** (`extension/core/form-filler.js`). Polje traži prvo po selektoru, zatim po
  tekstu labele (tabele starih PL/SQL stranica, `<label>`, placeholder). Radi i sa padajućom listom.
  Okida `input`/`change` događaje (za `onchange` provere stranice), preskače zaključana polja i
  za svako polje izveštava šta se desilo.
- **Snimak polja** (dijagnostika): pravi gotov FIELD_MAP blok za pravu stranicu (vidi odeljak 5).
- **Demo stranica** i **35 automatskih testova** (parser 16, forma 10, kamera/jsQR 8, dijagnostika 1).

### Nedostaje / nije provereno
1. **Pravi selektori polja** na AIMCS stranici. U `extension/forms/klanje.js` su `null`
   (MESTO ZA DOPUNU). Dok su prazni, polja se traže **po tekstu labele**. To radi na demou i ima
   dobre izglede na pravoj stranici, ali **nije provereno**, jer prava stranica traži prijavu.
2. **Ekstenzija nije isprobana na pravom AIMCS-u.** Prvi test treba da uradi veterinar (odeljak 5).
3. **Format broja uverenja**: upisuje se `101321839`. Ako AIMCS traži `SN101321839`, to je jedna
   linija u `klanje.js` (već je tamo, zakomentarisana).
4. **Da li je AIMCS na https** (uslov za kameru). Vidi se iz Snimka polja.
5. Ako je „Izdato od VS“ na pravoj formi padajuća lista, popunjavač bira najsličniju opciju.
   Ovo je testirano, ali treba potvrditi na stvarnim nazivima.

---

## 5. Kako dobiti prave ID-jeve polja (posao od 2 minuta za veterinara)

1. Instalirati ekstenziju (odeljak 1).
2. Ulogovati se u AIMCS i otvoriti **praznu** formu za klanje.
3. Kliknuti **📷 Skeniraj QR kod**. Ako kamera pita za dozvolu, može i odbiti, nije bitno.
   Zatim kliknuti **Snimak polja (za podešavanje)** → **Kopiraj**.
4. Nalepiti tekst u e-mail ili Viber i poslati ga.

*Ako zeleno dugme ne postoji* (npr. dugme SNIMI je slika pa nije prepoznato), na stranicama sa
formom postoji plutajuće zeleno dugme dole desno.

**Šta snimak sadrži:** adresu stranice **bez parametara**, oznake i nazive polja, labele, dugmad i
opcije padajućih listi. **Ne sadrži** podatke upisane u polja, ni skrivene vrednosti poput oznake
sesije. Ovo je pokriveno testom.

**Šta onda uraditi sa snimkom:** u snimku je blok `PREDLOG ZA extension/forms/klanje.js` sa gotovim
`var FIELD_MAP = { … }`. Treba ga nalepiti preko postojećeg u `extension/forms/klanje.js`, pa
Reload ekstenzije. Ako stoji `NIJE PRONAĐENO`, iz spiska *SVA POLJA* ručno upisati `#id` ili
`[name="…"]`. Iz reda *Stranica:* se može upisati i deo adrese u `prepoznavanje.urlSadrzi`.

---

## 6. Proširenje na ostalih devet AIMCS formi

Arhitektura je napravljena tako da nova forma **ne menja ništa u zajedničkom kodu**:

```
QR tekst ──► parser (zajednički) ──► podaci {brojUverenja, idGazdinstva, prezime, …}
                                         │
          forms/klanje.js   FIELD_MAP ───┤  ← jedan mali fajl po formi
          forms/<nova>.js   FIELD_MAP ───┘
                                         ▼
                         popunjavač (zajednički) ──► polja na stranici
```

Ekstenzija na svakoj stranici sama prepozna o kojoj formi se radi (po adresi ili po tekstovima
koji postoje samo na toj formi) i primeni odgovarajući FIELD_MAP.

**Postupak za svaku novu formu (oko pola sata po formi, kad postoji snimak polja):**
1. Veterinar pošalje **Snimak polja** sa te forme (odeljak 5). Snimak na neprepoznatoj formi sadrži
   predlog za *sve* poznate forme i spisak *svih* polja, što je dovoljno za novi FIELD_MAP.
2. Kopirati `extension/forms/_sablon.js` u `extension/forms/<naziv>.js`. Upisati `id`, `naziv`,
   `prepoznavanje` (deo adrese ili 2 teksta karakteristična za tu formu) i `FIELD_MAP`. Ključevi su
   polja iz parsera, a spisak dostupnih je u zaglavlju šablona.
3. U `extension/manifest.json`, u listu `js`, dodati `"forms/<naziv>.js"` **posle** `forms/klanje.js`, a pre `content.js`.
4. Reload ekstenzije i probno skeniranje.
5. (Preporuka) U `tests/test-filler.js` dodati jedan test sa HTML strukturom iz snimka.

**Predložen redosled:** prvo forma za klanje do kraja (pravi selektori + nedelja probnog rada kod
jednog veterinara), zatim forme sa najviše ručnog unosa. Ako neka forma traži podatak koji je u QR
kodu, a nije u ovom primeru (npr. odredište), parser ga već čuva u `podaci.ostalo` pod imenom ključa,
pa nije potrebna izmena parsera.

> Nazivi ostalih formi u levom meniju demo stranice su **ilustrativni**. Pravi spisak devet formi
> treba preuzeti iz AIMCS-a.

---

## 7. Bezbednost i privatnost (za načelnika)

- **Nema slanja podataka.** Ekstenzija ne pravi nijedan mrežni zahtev. QR se dešifruje i obrađuje
  isključivo u browseru na računaru veterinara. Slika kamere se ne snima i ne šalje.
- **Nema dozvola.** `manifest.json` ne traži nijednu Chrome dozvolu (ni istoriju, ni tabove, ni
  pristup drugim sajtovima). Radi samo na `*.vet.minpolj.gov.rs` i na lokalnoj demo stranici.
- **Ne snima umesto čoveka.** Samo popunjava polja. SNIMI klikće veterinar posle provere.
- **Ne zaobilazi AIMCS.** Koristi postojeću formu, postojeću prijavu i postojeće provere. Server
  dobija isto što bi dobio i ručnim unosom.
- **Upozorava** na isteklo ili još nevažeće uverenje i na uverenje sa više grla.
- **Otvoren kod.** Sve je čitljiv JavaScript (~1500 linija), bez spoljnih servisa. Jedina biblioteka
  je jsQR (Apache 2.0), uključena lokalno.
- **Demo baza je odvojena od ekstenzije.** Upis u bazu (odeljak 10) postoji samo na demo stranici,
  za prezentaciju. Ekstenzija ne zna za tu bazu i ne šalje joj ništa.

---

## 8. Predlog toka prezentacije (5 minuta)

1. **Problem:** pokazati papirno uverenje i praznu formu. Ručno prepisivanje 6 podataka (12-cifreni
   HID, 10-cifreni broj životinje) znači sporost i greške u kucanju.
2. **Rešenje uživo:** `POKRENI-DEMO.bat` → obaveštenje objašnjava novinu → **📷 Zatvori i skeniraj kamerom** → prineti odštampano uverenje →
   forma popunjena za sekundu, zeleno označena polja, izveštaj o važenju.
3. **Kontrola:** primer *ISTEKLO uverenje* (crveno upozorenje) i *QR koji nije uverenje* (odbijen,
   forma netaknuta).
4. *(Ako je podešena demo baza)* **SNIMI** → potvrda „Snimljeno — zapis #N“ → novi red u
   *Istoriji skeniranja* ispod forme. Isti red se može pokazati i u phpMyAdmin-u. Ponovno snimanje
   istog uverenja daje upozorenje „već snimljeno“.
5. **Bezbednost:** odeljak 7.
6. **Sledeći korak:** jedan veterinar 2 minuta pošalje Snimak polja (odeljak 5) → probni rad na
   klanju → proširenje na ostale forme (odeljak 6).

---

## 9. Struktura projekta

```
klanje app/
├── POKRENI-DEMO.bat          dvoklik: lokalni server + demo u Chrome-u
├── README.md                 ovaj dokument
├── extension/                ← CHROME EKSTENZIJA (ovaj folder se učitava u Chrome)
│   ├── manifest.json         Manifest V3, bez dozvola
│   ├── content.js            ulazna tačka: dugme → kamera → parser → popunjavanje → izveštaj
│   ├── core/                 ZAJEDNIČKI kod (isti za sve forme)
│   │   ├── util.js           normalizacija teksta (dijakritici), datumi
│   │   ├── qr-parser.js      parsiranje QR teksta + provera važenja
│   │   ├── form-filler.js    pronalaženje polja, upis, registar formi
│   │   ├── kamera.js         prozor sa kamerom, čitanje QR-a (jsQR), izbor kamere
│   │   ├── ui.js             dugme pored SNIMI, panel izveštaja
│   │   └── dijagnostika.js   „Snimak polja“ za podešavanje
│   ├── forms/
│   │   ├── klanje.js         ★ FIELD_MAP forme za klanje — MESTO ZA DOPUNU
│   │   └── _sablon.js        šablon za novu formu (ne učitava se)
│   ├── lib/jsQR.js           čitač QR koda (jsQR 1.4.0, Apache 2.0) + licenca
│   └── icons/                ikonice
├── demo/
│   ├── demo-aimcs-klanje.html   simulacija AIMCS forme + obaveštenje / panel za prezentaciju
│   ├── demo.js, demo.css
│   └── lib/qrcode-generator.js  crtanje primera QR kodova (MIT), samo za demo i testove
├── baza/
│   └── aimcs_qr_demo.sql     ★ uvoz u phpMyAdmin: baza aimcs_qr_demo + tabela skeniranja (DEMO, nije AIMCS)
├── api/                      PHP backend demo baze (radi preko XAMPP/WAMP Apache-a)
│   ├── config.php            podaci za vezu sa bazom (root / bez lozinke) + pomoćne funkcije
│   ├── sacuvaj.php           POST: upis jednog skeniranja
│   └── istorija.php          GET: poslednja skeniranja (za tabelu ispod forme)
├── tests/
│   ├── testovi.html          otvoriti u Chrome-u → rezultati
│   └── test-parser.js, test-filler.js, test-kamera.js, mini-test.js
└── alati/
    ├── server.ps1            mali lokalni web server (samo localhost, port 8765; ne izvršava PHP)
    └── napravi-ikonice.ps1   ponovno pravljenje ikonica
```

Demo i testovi učitavaju **iste fajlove** iz `extension/`, pa ono što radi u demou radi i u ekstenziji.
Zato folderi moraju ostati zajedno.

### Tehničke napomene
- Sve što ekstenzija dodaje na stranicu je u **Shadow DOM-u**. Stilovi stare stranice ne utiču na
  ekstenziju i obrnuto. Dugme ima `type="button"`, pa nikad ne šalje formu.
- `all_frames: true`: radi i ako AIMCS koristi okvire (frameset). Dugme se pojavljuje u okviru u
  kome je SNIMI.
- Posle popunjavanja stranica dobija događaj `aimcs-qr:popunjeno` (koristi ga demo da skloni obaveštenje).
- Biblioteke su preuzete sa npm registra uz proveru kontrolnih suma: jsQR 1.4.0 i qrcode-generator 1.4.4.

---

## 10. Demo baza (XAMPP + phpMyAdmin) — istorija skeniranja

> ### ⚠ Ovo NIJE AIMCS baza
> AIMCS ima svoju bazu na serverima Uprave za veterinu i **ovaj projekat joj nema pristup**.
> Demo baza `aimcs_qr_demo` je **lokalna baza na ovom računaru** i čuva samo **istoriju naših
> test-skeniranja**, da bi demo za prezentaciju izgledao kao pravi sistem (SNIMI zaista nešto snima,
> a ispod forme se vidi istorija). Podaci iz nje se nigde ne šalju. Chrome ekstenzija je ne koristi.

### Šta se dobija
- **SNIMI** na demo formi šalje podatke PHP-u, koji ih upisuje u tabelu `skeniranja`. Potvrda
  „✔ Snimljeno u demo bazu — zapis #N“, forma se prazni za sledeću životinju.
- Ispod forme je tabela **Istorija skeniranja** sa poslednjih 20 zapisa i dugmetom **Osveži**.
  Novi red je zeleno istaknut, a „važi do“ za isteklo uverenje je crveno.
- U bazu idu vrednosti **iz forme**, dakle i ako ih je veterinar ispravio posle skeniranja. Vrsta,
  važenje i količina, kojih nema na formi, dodaju se iz poslednjeg skeniranog QR koda.
- Ako se isto uverenje za istu životinju snimi ponovo, stiže upozorenje „već snimljeno N puta“.
- Bez baze demo i dalje radi (skeniranje i popunjavanje). Istorija tada javlja šta nije pokrenuto.

### Pokretanje (jednom, oko 5 minuta)

**1. Pokrenite XAMPP.** Otvorite *XAMPP Control Panel* i kliknite **Start** kod **Apache** i kod
**MySQL**. Oba treba da pozelene.

**2. Napravite bazu preko phpMyAdmin-a.**
1. U Chrome-u otvorite `http://localhost/phpmyadmin`.
2. Gore kliknite karticu **Import** (Uvoz).
3. **Choose File** → izaberite `baza\aimcs_qr_demo.sql` iz ovog projekta → dole **Import** (ili **Go**).
4. Levo se pojavljuje baza **aimcs_qr_demo** sa tabelom **skeniranja** i jednim primer-zapisom
   (Arnautović). Fajl je bezbedno uvesti i ponovo, jer ne briše postojeće podatke.

*Druga mogućnost:* kartica **SQL** → nalepite ceo sadržaj fajla `aimcs_qr_demo.sql` → **Go**.

**3. Kopirajte projekat u `htdocs`.** Kopirajte **ceo folder projekta** u
`C:\xampp\htdocs\` i preimenujte kopiju u **`aimcs-qr`**:

```
C:\xampp\htdocs\aimcs-qr\
├── api\        ← PHP (sacuvaj.php, istorija.php, config.php)
├── baza\
├── demo\       ← demo-aimcs-klanje.html
├── extension\  ← demo učitava parser i kameru odavde, mora biti tu
└── …
```

**Bolje od kopiranja: veza (junction).** Umesto kopije, `htdocs\aimcs-qr` može da pokazuje na
originalni folder. Tako postoji jedna kopija projekta i izmene odmah važe i u XAMPP-u. U
PowerShell-u (putanju projekta prilagoditi):

```powershell
New-Item -ItemType Junction -Path 'C:\xampp\htdocs\aimcs-qr' -Target 'C:\Users\Goranov tigar\Desktop\klanje app'
```

Na ovom računaru je tako i podešeno. Ako vezu treba ukloniti, koristite komandu ispod, koja briše
**samo vezu**, a projekat ostaje netaknut. Ne brišite sadržaj tog foldera, jer je to sadržaj projekta.

```powershell
cmd /c rmdir "C:\xampp\htdocs\aimcs-qr"
```

Ceo folder je potreban jer demo koristi i `extension\` i `api\`. Ime bez razmaka (`aimcs-qr`)
izbegava probleme u adresi. Ako izaberete drugo ime, promenite `XAMPP_API` na vrhu dela
„DEMO BAZA“ u `demo\demo.js`.
*WAMP:* umesto `C:\xampp\htdocs\` koristite `C:\wamp64\www\`.

**4. Proverite PHP vezu.** Otvorite `http://localhost/aimcs-qr/api/istorija.php`. Treba da se vidi
tekst koji počinje sa `{"ok":true,"ukupno":1,…`. Ako umesto toga piše greška, vidi tabelu ispod.

**5. Otvorite demo:** **`http://localhost/aimcs-qr/demo/demo-aimcs-klanje.html`**

Skenirajte ili nalepite primer → **SNIMI** → zapis se pojavljuje u *Istoriji skeniranja* i u
phpMyAdmin-u (*aimcs_qr_demo → skeniranja → Browse*).

> I `POKRENI-DEMO.bat` radi sa bazom: demo otvoren na `localhost:8765` sam se obraća XAMPP-u na
> `http://localhost/aimcs-qr/api/`, ako su koraci 1–3 urađeni. Dvoklik direktno na HTML fajl
> (`file://`) **ne radi** sa bazom. Uvek koristite `http://localhost/…` adresu.

### Lozinka za MySQL
XAMPP podrazumevano koristi korisnika `root` **bez lozinke**, i tako je podešen `api\config.php`.
Ako ste root-u postavili lozinku, otvorite `api\config.php` (npr. u Notepad-u) i na vrhu, u redu
`'lozinka'  => '',` upišite lozinku između navodnika: `'lozinka'  => 'mojaLozinka',`.

### Pred prezentaciju: prazna istorija
phpMyAdmin → **aimcs_qr_demo** → tabela **skeniranja** → kartica **Operations** →
**Empty the table (TRUNCATE)**. Numeracija kreće ponovo od #1. Po želji ponovo uvezite
`aimcs_qr_demo.sql` da se vrati primer-zapis.

### Česti problemi

| Poruka u demou | Rešenje |
|---|---|
| *Nema veze sa demo bazom … Da li su Apache i MySQL pokrenuti?* | XAMPP Control Panel → Start **Apache** |
| *Baza nije dostupna. Da li je MySQL pokrenut?* | XAMPP Control Panel → Start **MySQL** |
| *Baza "aimcs_qr_demo" ne postoji* | Korak 2: uvezite `baza\aimcs_qr_demo.sql` |
| *Tabela "skeniranja" ne postoji* | Korak 2: ponovo uvezite `aimcs_qr_demo.sql` |
| *Pogrešno korisničko ime ili lozinka* | Lozinka u `api\config.php` (gore) |
| *PHP fajlovi nisu pronađeni* | Korak 3: projekat mora biti tačno u `htdocs\aimcs-qr` |
| *Demo je otvoren direktno sa diska* | Otvorite preko `http://localhost/aimcs-qr/demo/…` |
| Apache neće da se pokrene (port 80 zauzet, npr. Skype/IIS) | U XAMPP-u promenite port Apache-a na 8080, pa adrese postaju `http://localhost:8080/aimcs-qr/…` (i `XAMPP_API` u `demo.js`) |

### API (za radoznale)
- `POST api/sacuvaj.php`: JSON sa ključevima kao u parseru (`brojUverenja`, `izdala`, `vaziOd`,
  `vaziDo`, `vrstaZivotinje`, `idGazdinstva`, `kolicina`, `prezime`, `ime`, `brojZivotinje`).
  Obavezni su `brojUverenja` i `idGazdinstva`. Datumi se primaju kao `02.11.2026` ili `2026-11-02`.
  Odgovor je `201 {ok, id, prethodnoSnimljeno, zapis}` ili `400`/`503 {ok:false, greska}`.
- `GET api/istorija.php?limit=20`: `{ok, ukupno, prikazano, zapisi:[…]}`, najnovije prvo (najviše 100).
- Upis koristi pripremljene upite (zaštita od SQL injection-a). Provereno: tekst
  `X'); DROP TABLE skeniranja; --` upisuje se kao obično prezime.
- Poziv je dozvoljen samo sa `localhost` adresa. **Namenjeno isključivo lokalnom XAMPP-u**, ne
  postavljati na javni server.

**Testirano:** PHP 8.2 + MariaDB 10.4 (iste verzije kao u ovom XAMPP-u), na posebnoj privremenoj
bazi. Provereni su upis, istorija, dijakritici (Đ, Ž), neispravni datumi i podaci, SQL injection,
pogrešna HTTP metoda, nepostojeća baza i ugašen MySQL. Tvoja XAMPP instalacija nije menjana: baza
`aimcs_qr_demo` u njoj nastaje tek kad uradiš korak 2.
