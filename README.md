# Linux Akademija

[Pokreni simulator](https://zljix.github.io/linux-akademija/) · [Odaberi laboratorijsku vježbu](https://zljix.github.io/linux-akademija/#vjezbe) · [Priručnik naredbi](https://zljix.github.io/linux-akademija/#prirucnik) · [Praktične provjere](https://zljix.github.io/linux-akademija/#provjere) · [Nastavnički pregled](https://zljix.github.io/linux-akademija/#nastavnik) · [Otvori samostalni HTML na GitHubu](https://github.com/zljix/linux-akademija/blob/main/index.html)

Linux Akademija je simulator za **Operacijske sustave (OS) u 3. razredu** i **Sigurnost informacijskih sustava (SIS) u 4. razredu**. Radi u pregledniku i slijedi metodički pristup [Akademije terminala u zljixOS-u](https://github.com/zljix/zljixOS/blob/main/source/NASTAVA.md).

**Izdanje 0.5.1** uvodi oznake OS1–OS9 za 3. razred i SIS1–SIS9 za 4. razred. Katalog, pregled napretka i nastavnički pregled prate isti redoslijed. Stare poveznice, spremljeni profili i predaje i dalje rade.

**Izdanje 0.5.0** donosi šest novih dvosata (OS3, OS8, OS9, SIS2, SIS5 i SIS8). U terminalu su dostupni pregled promjena i interaktivni priručnik. U 3. razredu učenici pripremaju prijenosnik za posudbu, ispravljaju lokalna mrežna imena i popravljaju uvjet u skripti. U 4. razredu istražuju nasljeđivanje grupe, provjeravaju koji je popis sažetaka mjerodavan i ispituju redoslijed pravila vatrozida.

Simulator sadrži **18 laboratorijskih dvosata s 216 zadataka**, 38 razina učenja sa 190 zadataka, četiri praktične provjere u po dvije inačice i tri kratka izazova.

Za početak u 3. razredu preporučujem [OS1 · školski radio](https://zljix.github.io/linux-akademija/#OS1), a za uvod u sigurnost u 4. razredu [SIS1 · školske novine](https://zljix.github.io/linux-akademija/#SIS1). Za probu pregleda predaja bez učeničkih podataka otvori **Nastavnički pregled → Primjer provjere A i B**.

## Početak rada

1. Na zajedničkom računalu najprije otvori ikonu profila i upiši svoju školsku oznaku. Profil **Gost** je zajednički. Za nastavak rada u istom pregledniku ponovno odaberi svoju oznaku.
2. Ako prvi put radiš u terminalu, u odjeljku **Učenje** odaberi **Osnove Linuxa** i prvu razinu. Za dvosat otvori [popis vježbi](https://zljix.github.io/linux-akademija/#vjezbe) ili poveznicu iz tablice.
3. Pročitaj cilj i otvori **Objašnjenje i primjer**. Primjer se izvodi na kopiji sustava. U terminal upiši samo naredbu, bez odzivnika `ucenik@ubuntu:~$`, i pritisni Enter.
4. Promatraj ispis, izlazni status i promjene na virtualnom računalu. Kad zadatak traži provjeru zabrane pristupa, očekivano odbijanje može biti dokaz da je zadatak riješen.
5. Prije promjene računala spremi kopiju profila. Na dijeljenom računalu prijeđi na gosta i zatvori karticu.

Za samostalne pokuse otvori **Slobodni terminal**. Tab dopunjava započetu riječ, a ↑ i ↓ vraćaju ranije naredbe. U uređivaču `nano` odaberi **Spremi**, zatim **Zatvori**.

### Pomoć u terminalu

Otvori [Priručnik](https://zljix.github.io/linux-akademija/#prirucnik) u zaglavlju terminala ili u podnožju početne stranice. Odaberi temu, pretraži naredbe po nazivu ili pojmu i pritisni **Isprobaj primjer**. Svaki primjer ima zasebno virtualno računalo i po potrebi pripremljene datoteke, korisnike ili servise. Tvoj rad, bodovi i povijest ostaju nepromijenjeni. Moguće je zadati i poveznicu na jednu naredbu, primjerice [`grep`](https://zljix.github.io/linux-akademija/#man/grep).

- `help` ispisuje popis naredbi. Ugrađeni priručnik `man` opisuje svih 75 naredbi koje podržava simulator, uključujući primjere koji se mogu isprobati bez mreže.
- Ako znaš naziv naredbe, upiši primjerice `man ls`. U opisu uporabe zamijeni `PUTANJA` svojim nazivom datoteke ili mape. Uglate zagrade označavaju neobavezni dio, a znak `|` u opisu razdvaja mogućnosti.
- Ako znaš samo što želiš postići, pokušaj s `man -k direktorij`. Pretražuju se nazivi, opisi i upute za uporabu. Otvaranje priručnika ne izvršava primjer.

### Promjene nakon naredbe

Gumb **Promjene** ispod terminala otvara do 25 posljednjih radnji iz trenutačne simulacije. Strelicama ili izbornikom odaberi naredbu. Uz izlazni status pregledaj kako su se promijenili putanje, veličine datoteka, dozvole, korisnici, procesi, servisi, paketi, diskovi i pravila vatrozida. Ako sadržaj datoteke promijeniš bez promjene broja bajtova, simulator će zabilježiti razliku. Broj na gumbu pokazuje broj uočenih promjena u zadnjoj radnji. Izostanak razlike u praćenim podacima sam po sebi ne dokazuje da je zadatak riješen.

U slobodnom terminalu isprobaj sljedeći cjevovod.

```bash
cat pozdrav.txt | grep Linux | wc -l > broj.txt
```

1. Otvori **Promjene**. Usporedi ispis `cat` i `grep` s brojem koji je vratio `wc -l`. Zbog `>` rezultat se sprema u datoteku.
2. Umjesto riječi `Linux` potraži riječ `Prozor`. Ponovno otvori **Promjene** i usporedi statuse svake naredbe. `grep` vraća 1 jer nema podudaranja. `wc -l` uspješno prebroji nula redaka i vraća status 0. U simulatoru status cjevovoda određuje posljednja naredba.
3. Naredbom `cat broj.txt` provjeri sadržaj. Upotrijebi strelice u pregledu promjena za usporedbu s prvim pokušajem.

Prikaz uspoređuje stanja neposredno prije i nakon naredbe. Pojedinačni retci skripte ne prikazuju se kao odvojene radnje. Dugi ispisi i popisi promjena su skraćeni. Prikaz se pri otvaranju ponovno računa iz zapisa rada i ne povećava predaju. `clear` čisti ispis terminala, a prethodne radnje ostaju u povijesti.

## Praktične provjere

U [katalogu provjera](https://zljix.github.io/linux-akademija/#provjere) odaberi temu i svakom učeniku zadaj **jednu inačicu, A ili B**. Inačice iste teme provjeravaju iste vještine u različitim situacijama. Pošalji poveznicu iz tablice ili je kopiraj pomoću ikone uz inačicu u katalogu. Za rad bez mreže dovoljna je oznaka, primjerice `OS1A`. Gumb **Razine za pripremu** otvara popis povezanih lekcija za svaku temu. Za provjeru je predviđen **jedan školski sat (45 minuta)**. Dogovori rok predaje s razredom. Simulator ne zaključava pokušaj nakon isteka vremena.

| Tema | Inačica A | Inačica B | Predložena priprema |
| --- | --- | --- | --- |
| OS1 · Datoteke i obrada teksta | [OS1A · Okrepa na školskom krosu](https://zljix.github.io/linux-akademija/#OS1A) | [OS1B · Školski sajam sadnica](https://zljix.github.io/linux-akademija/#OS1B) | L02–L08 · putanje, očuvanje izvornika, pretraživanje i cjevovodi |
| OS2 · Administracija sustava | [OS2A · Razglas za školsku predstavu](https://zljix.github.io/linux-akademija/#OS2A) | [OS2B · Zaslon na izložbi fotografija](https://zljix.github.io/linux-akademija/#OS2B) | OS02–OS07, OS11–OS12 · paketi, procesi, memorija, servisi, diskovi, skripte i arhive |
| SIS1 · Računi i pristup podacima | [SIS1A · Smjena u školskom stakleniku](https://zljix.github.io/linux-akademija/#SIS1A) | [SIS1B · Smjena u školskoj radionici](https://zljix.github.io/linux-akademija/#SIS1B) | OS08–OS10, SIS02–SIS04, SIS08–SIS09 · korisnici, grupe, dozvole, popisi kontrole pristupa (ACL) i `umask` |
| SIS2 · Dnevnici i zaštita servisa | [SIS2A · Katalog sajma knjiga](https://zljix.github.io/linux-akademija/#SIS2A) | [SIS2B · Nacrti za 3D ispis](https://zljix.github.io/linux-akademija/#SIS2B) | OS05, SIS05, SIS10–SIS13 · zapisi događaja, cjelovitost datoteka, servisi i vatrozid |

### Kako riješiti i predati provjeru

1. Provjeri svoju oznaku profila i u izborniku **Provjere** otvori zadanu inačicu. Pročitaj uvod i svih osam zadataka. Radiš na istom virtualnom računalu pa kasnija naredba može promijeniti već dovršen zadatak.
2. Zadatke rješavaj redom koji ti odgovara. U popisu **Moji zadaci** označi što si provjerio. Oznake su tvoj podsjetnik. Simulator boduje stanje računala u trenutku zaključavanja, neovisno o redoslijedu naredbi. U provjerama nema natuknica ni gotovih postupaka. Priručnik `man` ostaje dostupan.
3. Otvori **Pitanja i predaja**. Odgovori na oba pitanja i u **Osvrtu** obrazloži postupak ili navedi dokaz iz terminala. Imaš do 1200 znakova. Osvrt čita nastavnik i za njega se automatski ne dodjeljuju bodovi. Dok radiš možeš se vratiti u terminal i promijeniti odgovore.
4. Provjeri rezultate svojih naredbi pa odaberi **Zaključi pokušaj** i potvrdi odabir gumbom **Zaključi**. Svaki ispunjeni zadatak i svaki točan odgovor donose po 10 bodova. Praktični dio vrijedi 80, a pitanja 20 bodova. Zaključani pokušaj više ne možeš mijenjati.
5. Odaberi **Preuzmi rad**, provjeri školsku oznaku i klikni **Preuzmi rad za nastavnika (.json)**. Preuzetu datoteku, primjerice `Rad_OS1A_3A07.json`, predaj dogovorenim putem. Za sebe možeš preuzeti i HTML izvještaj s obrazloženjima odgovora, naredbama, skraćenim ispisima i izlaznim statusima. Simulator ništa ne šalje automatski.

**Prije novog pokušaja preuzmi prethodni rad.** Novi pokušaj vraća početno stanje računala i zamjenjuje zapis prethodnog rada. U odjeljku **Moj rad → Provjere i izazovi** za svaku inačicu možeš vidjeti prvi, posljednji i najbolji rezultat te broj zaključenih pokušaja. Ako ti je promaknuo neki zadatak ili odgovor, u rezultatima ćeš vidjeti preporučene razine za ponavljanje.

## Plan laboratorijskih vježbi

U 3. razredu vježbe se izvode redom **OS1–OS9**, a u 4. razredu **SIS1–SIS9**. Svaka traje 90 minuta i ima vlastiti virtualni Ubuntu koji čuva promjene između faza. Za prikaz započetih i nedovršenih vježbi odaberi **U tijeku** u [katalogu](https://zljix.github.io/linux-akademija/#vjezbe).

Oznaka **OS1** otvara prvu laboratorijsku vježbu, **OS01** označava razinu učenja, a **OS1A** i **OS1B** inačice prve praktične provjere. Isto vrijedi za SIS. Stare poveznice i predaje s oznakama W i dalje vrijede. Primjerice, `#W7` i `#OS1` otvaraju istu vježbu i isti spremljeni rad.

### 3. razred · Operacijski sustavi

| Dvosat | Tema | Što ćeš provjeriti | Preporučene razine |
| --- | --- | --- | --- |
| [OS1 · Koja najava ide u eter?](https://zljix.github.io/linux-akademija/#OS1) | Terminal | Kako promjena radne mape utječe na relativnu i apsolutnu putanju te kako sačuvati izvornike pri pripremi emisije | L01, L02, L03, L04, L05 |
| [OS2 · Koliko straničnika treba knjižnici?](https://zljix.github.io/linux-akademija/#OS2) | Obrada teksta | Zašto `uniq` može ostaviti ponovljene oznake i kako cjevovodom prebrojiti različite čitatelje | L06, L07, L08 |
| [OS3 · Zašto se alat s popisa ne pokreće?](https://zljix.github.io/linux-akademija/#OS3) | Paketi i računalo | Kako utvrditi je li paket instaliran, razlikovati fizičke jezgre od logičkih procesora i usporediti karton posudbe sa stanjem nakon povrata | L05, L07, L08, OS01, OS02 |
| [OS4 · Zašto prijenos snimki čeka?](https://zljix.github.io/linux-akademija/#OS4) | Procesi i servisi | Kako protumačiti stanje procesa, promijeniti prioritet i razlikovati aktivan servis od uključenoga automatskog pokretanja | OS03, OS04, OS05 |
| [OS5 · Gdje su jutarnja mjerenja?](https://zljix.github.io/linux-akademija/#OS5) | Montiranje diskova | Što se vidi na istoj putanji prije i nakon montiranja i kako ispraviti oznaku UUID u `/etc/fstab` | OS06, OS07 |
| [OS6 · Tko smije ispraviti mjerenje?](https://zljix.github.io/linux-akademija/#OS6) | Grupe i dozvole | Kako grupa, `umask` i popis kontrole pristupa (ACL) određuju tko smije mijenjati datoteku | OS08, OS09, OS10 |
| [OS7 · Gdje su nestale prijave kvarova?](https://zljix.github.io/linux-akademija/#OS7) | Skripte i arhive | Kada se skripta može pokrenuti izravno i kako iz arhive vratiti stari dnevnik uz očuvanje novoga | OS09, OS11, OS12 |
| [OS8 · Zašto nema najave promatranja?](https://zljix.github.io/linux-akademija/#OS8) | Uvjeti u Bashu | Zašto provjera sintakse ne otkriva pogrešan uvjet te kako zasebno provjeriti vrstu stavke i pravo čitanja | L06, L07, OS09, OS11 |
| [OS9 · Zašto pogrešno ime ipak dobiva odgovor?](https://zljix.github.io/linux-akademija/#OS9) | Imena i adrese | Kako iz tablice usmjeravanja odrediti adresu pristupnika, ispraviti lokalni popis imena i utvrditi tko je odgovorio na `ping` | OS13 |

### 4. razred · Sigurnost informacijskih sustava

| Dvosat | Tema | Što ćeš provjeriti | Preporučene razine |
| --- | --- | --- | --- |
| [SIS1 · Tko smije preimenovati članak?](https://zljix.github.io/linux-akademija/#SIS1) | Ovlasti računa | Koje ovlasti određuju preimenovanje datoteke i kako provjeriti račun koji smije samo čitati sadržaj | SIS01, SIS02, SIS03 |
| [SIS2 · Zašto klub ne može čitati obje karte?](https://zljix.github.io/linux-akademija/#SIS2) | Nasljeđivanje grupe | Kako postavka `setgid` na mapi utječe na grupu nove kopije i zašto premještena karta istih dozvola može ostati nedostupna | OS09, OS10, SIS03, SIS08 |
| [SIS3 · Tko može pročitati termin radionice?](https://zljix.github.io/linux-akademija/#SIS3) | Pristup i cjelovitost podataka | Kako provjeriti pristup izvorniku, otkriti promjenu sažetkom SHA-256 i vratiti tekst iz simuliranog paketa | SIS03, SIS05, SIS06 |
| [SIS4 · Povrat dokumenata za izlet](https://zljix.github.io/linux-akademija/#SIS4) | Sigurnosne kopije | Kako obnoviti podatke iz pune kopije uz inkrementalne ili diferencijalne kopije i otkriti preskočeni korak | OS12, SIS05, SIS07 |
| [SIS5 · Koji popis vrijedi za projekciju?](https://zljix.github.io/linux-akademija/#SIS5) | Provjera cjelovitosti i izvora | Kako iz zapisa o primopredaji odabrati odobreni popis sažetaka, sačuvati zatečene datoteke i provjeriti ispravljeni program projekcije | L03, L05, SIS05, SIS14 |
| [SIS6 · Koja potvrda još čeka ispis?](https://zljix.github.io/linux-akademija/#SIS6) | Dnevnici | Kako filtriranje zapisa po ozbiljnosti mijenja zaključak i što se vidi usporedbom sa snimkom reda za ispis | L07, L08, SIS10 |
| [SIS7 · Zašto se školska stranica ne otvara?](https://zljix.github.io/linux-akademija/#SIS7) | Servisi i vatrozid | Kako razlikovati zaustavljen servis od veze koju blokira vatrozid | SIS11, SIS12, SIS13 |
| [SIS8 · Redoslijed pravila vatrozida](https://zljix.github.io/linux-akademija/#SIS8) | Vatrozid | Kako redoslijed suprotnih pravila mijenja pristup Sambi i kad zadana politika odlučuje o pristupu ostalim servisima | SIS12, SIS13, SIS15 |
| [SIS9 · Što ostaje nakon ukidanja dijeljenja?](https://zljix.github.io/linux-akademija/#SIS9) | Provjera poslužitelja | Kako razlikovati vidljivost dijeljenja od čitanja datoteke, zaštititi kopije i provjeriti preostali pristup nakon primopredaje | OS14, SIS05, SIS11, SIS12 |

### Raspored dvosata

| Vrijeme | Faza | Zadaci | Aktivnost |
| --- | --- | ---: | --- |
| 0–15 min | Priprema | 2 | Pregledaj početno stanje i predvidi ishod pokusa. |
| 15–30 min | Pokus A | 2 | Izvedi prvu provjeru i zabilježi rezultat. |
| 30–45 min | Pokus B | 2 | Promijeni jedan uvjet, ponovi provjeru i usporedi ishode. |
| 45–70 min | Samostalna primjena | 4 | Primijeni zaključak u novom zadatku na istom računalu. |
| 70–90 min | Dijagnostika | 2 | Istraži problem, provjeri završno stanje i odgovori na pitanje o novom slučaju. |

**Bodovanje dvosata** vodi se odvojeno od XP-a. Svaki od 12 zadataka donosi 5 bodova. Točan zaključak nakon usporedbe donosi 10, dvije provjere završnog stanja po 10 i završno pitanje još 10 bodova. Ukupno je moguće osvojiti 100 bodova. Početno predviđanje se ne boduje. Ako završna provjera otkrije propust, ispravi ga u terminalu.

Za pomoć služe gumbi **Natuknica** i **Postupak**. Postupak se otključava nakon prvog pokušaja na tekućem zadatku. Gumb **Vrati zadnji korak** odbacuje radnje od zadnje uspješne provjere. Nakon pokusa B odaberi **Usporedi svoje ispise**. Pomoć i ponavljanja vidljivi su u izvještaju.

### Izvještaj o dvosatu, prijenos rada i rad bez mreže

| Što želiš učiniti | Kako spremiti | Što dobivaš |
| --- | --- | --- |
| Predati jednu vježbu | Odaberi **Izvještaj**, upiši zaključak i školsku oznaku pa odaberi **Preuzmi rad za nastavnika (.json)**. | Datoteku poput `Rad_OS1_3A07.json` sa zapisom jedne vježbe. Predaj je dogovorenim putem, primjerice u Loomenu. |
| Sačuvati čitljivu kopiju rada | Otvori **Izvještaj** i odaberi **Preuzmi izvještaj (.html)**. | Izvještaj o toj vježbi s rezultatima, dokazima iz terminala i tvojom bilješkom. |
| Nastaviti rad na drugom računalu | **Moj rad → Izvezi JSON** | Kopiju cijelog profila u formatu `LA1` (do 30 MB za uvoz). Na drugom računalu otvori profil s istom oznakom i odaberi **Moj rad → Uvezi JSON**. Uvoz zamjenjuje sadašnji rad tog profila. |
| Pokrenuti simulator bez interneta | U podnožju odaberi **Preuzmi za offline rad**. | Cijeli simulator u jednoj HTML datoteci. Otvori je u modernom pregledniku s omogućenim JavaScriptom. Za prijenos rezultata treba ti i JSON. |

U polju **Zaključak učenika** navedi što se promijenilo u pokusu B i koji ispis ili status to potvrđuje. Za bilješku imaš do 1200 znakova. Pregledava je nastavnik. Uz svaki riješeni zadatak izvještaj prikazuje naredbu koja je potvrdila rješenje, do 1400 znakova njezina ispisa i izlazni status. Prije predaje otvori spremljeni izvještaj u pregledniku i provjeri sadržaj. Rad se nikome ne šalje automatski.

## Nastavnički pregled

1. [Otvori pregled](https://zljix.github.io/linux-akademija/#nastavnik) i pripremi predaje jednog razreda. Ako ih preuzimaš u ZIP-u, najprije ih raspakiraj. Za probu bez učeničkih podataka odaberi **Primjer dvosata** ili **Primjer provjere A i B**. Ogledna provjera ima vlastite zadatke i podatke. Zatvori primjer prije učitavanja učeničkih radova.
2. Odaberi **Učitaj radove** i označi više datoteka `Rad_*.json` odjednom. Sljedeću skupinu možeš učitati gumbom **Dodaj radove**. Možeš kombinirati dvosate (`LA-RAD-1`), provjere i kratke izazove (`LA-PROVJERA-1`). Dvosat se može predati već nakon prve naredbe. Za provjeru i izazov učenik najprije treba zaključiti pokušaj. Pregled prima do **120 radova, najviše 5 MB po datoteci i 30 MB ukupno**.
3. Pregled ponovno izvodi postupke svake predaje u odvojenoj simulaciji i izračunava bodove. U izborniku **Vrsta rada** odaberi jedan dvosat, provjeru, pojedinu inačicu ili izazov. U izborniku **Prikaz** možeš izdvojiti završene radove, one u tijeku, one bez osvrta ili predaje s više verzija.
4. Za usporedbu inačica u istom razredu odaberi, primjerice, **OS1 · A i B · Datoteke i obrada teksta** pa otvori **Pregled po zadacima** ispod tablice. Za svaki zadatak i pitanje vidiš broj uspješnih predaja u odnosu na broj pregledanih, ukupno i zasebno za A i B. Za dvosat vidiš i gdje su učenici stali te za koje su zadatke koristili pomoć. Uspješnost prvog odgovora u dvosatu računa se samo među predajama u kojima je na to pitanje odgovoreno.
5. Gumbom **Pregledaj** otvori pojedini rad. Pregledaj učenikovo obrazloženje i tijek rada u terminalu. Rezultat možeš sačuvati kao zaseban HTML izvještaj.
6. Odaberi **Izvezi CSV** za tablicu radova iz sažetka. Odabrani filtri vrijede i za izvoz. Ako su prikazani nedovršeni radovi, ulaze u prosjek i CSV. Uz provjere i izazove CSV ima dodatne stupce za vrstu rada, inačicu, broj pokušaja prema zapisu, točnost odgovora i bodove po zadacima. Razdjelnik je točka sa zarezom, kodiranje UTF-8. Tekst bilježaka i naredbe ostaju izvan CSV-a.

### Ponovljene i neispravne predaje

- Isti zapis za istu oznaku učenika i isti rad broji se jednom. Različite predaje istoga rada dobivaju oznaku **Više verzija**. To vrijedi i kad isti učenik preda obje inačice jedne provjere, primjerice OS1A i OS1B. Obje su izostavljene iz sažetka i CSV-a čak i kad filtriraš samo jednu inačicu. Prikaži sve radove, usporedi predaje i ukloni višak iz prikaza gumbom ×. Izvorne datoteke ostaju sačuvane.
- Ako je umjesto predaje poslana kopija cijelog profila, pregled je odbija. Učenik je može otvoriti u svojem simulatoru kroz **Moj rad → Uvezi JSON** i zatim preuzeti samo odabrani rad. To vrijedi i za dvosate započete u izdanju 0.2.0. HTML izvještaj možeš pročitati u pregledniku, a za ponovni izračun bodova zatraži JSON predaju.
- Oznaku, povijest i podatke o korištenoj pomoći moguće je izmijeniti. Ponovno izvođenje provjerava pokazane postupke, ali ne može potvrditi identitet ili samostalnost. Nastavnik zasebno pregledava pisani zaključak ili osvrt i odlučuje o vrednovanju.

Pregled radi lokalno, bez prijave, poslužiteljske baze i slanja radova. Svatko može otvoriti prazni pregled. Učitavanje radova ne mijenja učeničke profile. Osvježavanje stranice ili odlazak iz pregleda uklanja popis iz memorije kartice. Sačuvaj izvorne predaje ako ih želiš naknadno pregledati.

## Putanje učenja i izazovi

| Putanja | Razine | Zadaci | Najviše XP |
| --- | ---: | ---: | ---: |
| Osnove Linuxa | 8 | 40 | 800 |
| Administracija sustava | 15 | 75 | 1500 |
| Sigurnost sustava | 15 | 75 | 1500 |
| Ukupno | 38 | 190 | 3800 |

- **L01–L08** uvode osnove Basha, putanje, datoteke, uređivanje, preusmjeravanje, cjevovode i pretraživanje.
- **OS01–OS15** obuhvaćaju podatke o računalu, pakete, procese, prioritete, memoriju, servise, particije, ext4, montiranje, korisnike, dozvole, ACL, skripte, arhive, mrežu, SSH i Sambu.
- **SIS01–SIS15** povezuju identitet, najmanje ovlasti, dozvole i ACL, cjelovitost, model šifriranja, povrat podataka, sigurne postavke, dnevnike, servise i pravila vatrozida.

Sve su razine odmah dostupne. Svaka ima vlastiti radni prostor. **Easy** uključuje tri zadatka uz vođenje (60 XP), **Moderate** četiri s pomoći na zahtjev (80 XP), a **Hard** pet s pomoći nakon prvog pokušaja (100 XP). Za isti cilj dobivaš 20 XP samo jednom, čak i ako promijeniš težinu. Za dovršetak razine potrebno je točno odgovoriti na završno pitanje. Pri ponavljanju razine zadržavaš osvojene bodove i krećeš od početnog stanja sustava. Na početnoj stranici svaka putanja ima i zaseban **Pokus A/B**.

### Kratki izazovi

U izborniku **Provjere** i dalje su dostupni [P01 · Dan otvorenih vrata](https://zljix.github.io/linux-akademija/#P01), [P02 · Priprema školskog studija](https://zljix.github.io/linux-akademija/#P02) i [P03 · Rezultati natjecanja](https://zljix.github.io/linux-akademija/#P03). Svaki od pet ispunjenih uvjeta završnog stanja donosi 18 bodova, a točan odgovor na završno pitanje još 10. U profilu se odvojeno od XP-a prate prvi, posljednji i najbolji rezultat. Izazovi imaju samo završno pitanje, bez polja za pisani osvrt.

Rezultati iz starijih profila ostaju vidljivi. Za izvoz izazova zaključenog prije izdanja 0.4.0 potreban je novi pokušaj. Nakon predaje, a prije ponavljanja, odaberi **Preuzmi rad** i spremi datoteku za nastavnika.

## Kako radi simulacija

### Računalo i paketi

U [vježbi OS3](https://zljix.github.io/linux-akademija/#OS3) podaci iz `lscpu` i `/etc/os-release` opisuju virtualni prijenosnik. Naredba `apt list` prikazuje pakete iz lokalne zbirke, a `apt list --installed` izdvaja instalirane. U simulatoru se može instalirati i ukloniti samo paket `htop`. Kad ga pokreneš, vidiš jednu snimku procesa. Naredbe za pakete ne preuzimaju programe s interneta.

### Skripte u Bashu

U slobodnom terminalu upiši `bash --help` za popis naredbi dopuštenih u skriptama. Primjer možeš isprobati redak po redak u novom radnom prostoru.

```bash
echo '#!/bin/bash' > prikaz.sh
echo 'ulaz="$1"' >> prikaz.sh
echo 'cat "$ulaz"' >> prikaz.sh
bash -n prikaz.sh
bash prikaz.sh pozdrav.txt
chmod u+x prikaz.sh
./prikaz.sh pozdrav.txt
```

Naredba `bash -n` provjerava podržanu sintaksu bez izvođenja. Sljedeći poziv prosljeđuje ime datoteke kao prvi argument `$1`. Nakon dodavanja prava izvršavanja možeš usporediti oba načina pokretanja. Skripta može imati do 40 redaka s naredbama i primiti do devet argumenata. Možeš koristiti varijable, cjevovode, preusmjeravanje i jednostavne uvjete `if` s naredbom `test`. Petlje, ugniježđeni uvjeti i pozivanje drugih skripti nisu podržani.

### Školska mreža

U [vježbi OS9](https://zljix.github.io/linux-akademija/#OS9) najprije pogledaj adrese sučelja naredbom `ip addr` i adresu zadanog pristupnika naredbom `ip route`. Zatim usporedi na koju adresu pokazuje ime i s koje adrese stiže odgovor. U slobodnom terminalu možeš isprobati sljedeće naredbe.

```bash
cat /etc/hosts
getent hosts pristupnik
ping -c 1 pristupnik
```

U simulaciji samo `getent hosts IME` i `ping` povezuju imena s adresama preko lokalne datoteke `/etc/hosts`. Redak počinje adresom, zatim slijede jedno ili više imena odvojenih razmakom. Znak `#` uvodi komentar. Vrijedi prvi odgovarajući zapis. Ako `getent hosts` ne pronađe zadano ime, ne ispisuje ništa i vraća status 2. Brojčanu adresu možeš provjeriti izravno, primjerice naredbom `ping -c 1 192.168.56.1`.

Model podržava tri IPv4 adrese za odjek. To su `127.0.0.1` za povratnu vezu na istom računalu, `192.168.56.20` za njegovo mrežno sučelje i `192.168.56.1` za pristupnik. Sve tri odgovaraju pa sam broj odgovora ne otkriva je li odabrano ispravno odredište. Naredba `ping` prihvaća od jednog do pet zahtjeva. Nema vanjskih upita sustavu mrežnih imena (DNS).

U [vježbi SIS7](https://zljix.github.io/linux-akademija/#SIS7) provjeri stranicu najprije na poslužitelju naredbom `curl http://localhost`. Zatim provjeri istu stranicu s drugog računala naredbom `klijent curl http://ubuntu`. Oznaka `klijent` pripada simulatoru. Virtualni klijent `192.168.56.10` može provjeriti samo pripremljeni poslužitelj `ubuntu` na adresi `192.168.56.20`. Naredba `klijent --help` prikazuje i provjere za SSH i Sambu.

U [vježbi SIS8](https://zljix.github.io/linux-akademija/#SIS8) usporedi ispis `sudo ufw status numbered` s odgovorom virtualnog klijenta. Uključen vatrozid UFW primjenjuje prvo odgovarajuće pravilo za dolazni TCP priključak ili zadanu politiku ako takvog pravila nema. U modelu blokiranje uzrokuje istek vremena čekanja. Ako je promet dopušten, a servis zaustavljen, veza je odbijena. U stvarnoj mreži sama poruka nije dovoljna za utvrđivanje uzroka. Simulator ne stvara stvarne mrežne veze.

### Sažeci, simulirano šifriranje i arhive

- `sha256sum` računa SHA-256 sadržaja pomoću ugrađene knjižnice hash.js. Obavijesti o licencama nalaze se u [izvoru](src/security.js).
- **Paket GnuPG-a ne štiti podatke.** Naredba `gpg -c pozdrav.txt` u simulatoru sprema tekst i stvara datoteku `pozdrav.txt.gpg` s oznakom toga zapisa. Naredba `gpg -o povrat.txt -d pozdrav.txt.gpg` vraća spremljeni tekst u novu datoteku u istom radnom prostoru. Izvornik ostaje na mjestu sa svojim pravima. Nema stvarnog šifriranja, lozinki ni ključeva. Granica je 100 paketa i ukupno 500 KiB njihovih tekstova po pokušaju.
- `tar` sprema arhive u formatu simulatora. U [vježbi SIS4](https://zljix.github.io/linux-akademija/#SIS4) samostalno biraš izmijenjene datoteke za inkrementalnu i diferencijalnu kopiju. Zadatak obrađuje promjene sadržaja postojećih datoteka. Podaci i kopije nalaze se na istom virtualnom disku radi vježbanja povrata.

## Ograničenja i privatnost

- Simulator izvodi naredbe samo nad nastavnim podacima u pregledniku. Diskovi, instalacija paketa, procesi i servisi su modeli. Za rad s pravim operacijskim sustavom koristi pripremljeno školsko virtualno računalo pod nadzorom nastavnika.
- Ljuska prihvaća jednu naredbu ili cjevovod po retku i samo odabrane opcije. `grep` traži doslovni tekst. Nakon pogreške simulator može vratiti prethodno stanje. U stvarnoj ljusci dio promjena može ostati.
- Korisnici se mijenjaju bez lozinke. Promjene grupa primjenjuju se odmah. ACL opisuje pristup imenovanih korisnika i grupa, bez zadanih nasljednih ACL-ova. Radni prostor prima do 512 stavki, 64 KiB po tekstualnoj datoteci i 500 KiB sadržaja ukupno. Zapis pokušaja na razini, provjeri ili kratkom izazovu prima do 450 radnji. U dvosatu se nakon 500 radnji primaju samo odgovori na pitanja, do ukupno 550 radnji.
- Profil je lokalni i dostupan svima koji znaju oznaku u istom pregledniku. Pohrana ovisi o pregledniku, lokaciji datoteke i raspoloživom prostoru. U privatnom prozoru može se izgubiti pri zatvaranju. Ako spremanje u pregledniku ne uspije, odmah izvezi kopiju profila.
- Za rad u istom profilu koristi jednu karticu. Ako dvije kartice spremaju različite izmjene istoga profila, simulator pri sukobu u drugoj kartici otvara zasebnu kopiju s novom oznakom. Primjerice, ako dobiješ profil `3A07 (kopija 2)`, pomoću te oznake možeš mu ponovno pristupiti. Pri predaji nastavniku provjeri oznaku učenika i upiši dogovorenu školsku oznaku, primjerice `3A07`. Promjene se ne spajaju automatski.
- U izvještaju su vidljivi rezultati rada. Kopija JSON uključuje zapis naredbi i sadržaj spremljen u uređivaču. Koristi samo nastavne podatke, bez pravih lozinki i osobnih dokumenata. Kopije se mogu izmijeniti i same po sebi ne dokazuju identitet ili samostalnost.

## Izgradnja i provjere

Za razvoj koristi Node.js 22 ili 24. Aplikacija za učenike ne zahtijeva instalaciju.

```sh
node build.js
node --test tests/*.test.js
```

Izvori su u `src/`. Skripta sastavlja `index.html` s ugrađenim stilovima, ilustracijama i skriptama. Testovi obuhvaćaju primjere i zadatke, promjenu težine, obnovu iz zapisa, pogrešne naredbe, odbijen pristup te provjere završnog stanja. Za svaku temu testovi obuhvaćaju obje inačice, alternativne postupke i ponovno bodovanje nakon promjene stanja. Za GitHub Pages koristi se grana `main` i korijen repozitorija. Nakon izmjena izvora obvezno ponovno izgradi i provjeri HTML.
