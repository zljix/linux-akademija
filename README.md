# Linux Akademija

[Pokreni simulator](https://zljix.github.io/linux-akademija/) · [Odaberi laboratorijsku vježbu](https://zljix.github.io/linux-akademija/#vjezbe) · [Nastavnički pregled](https://zljix.github.io/linux-akademija/#nastavnik) · [Otvori samostalni HTML na GitHubu](https://github.com/zljix/linux-akademija/blob/main/index.html)

Linux Akademija je simulator za **Operacijske sustave u 3. razredu** i **Sigurnost informacijskih sustava u 4. razredu**. Radi u pregledniku i slijedi metodički pristup [Akademije terminala u zljixOS-u](https://github.com/zljix/zljixOS/blob/main/source/NASTAVA.md).

**Izdanje 0.3.0** sadrži 12 dvosata s ukupno 144 praktična zadatka, 38 razina učenja sa 190 zadataka i tri praktična izazova. Svaki je dvosat planiran za 90 minuta. Šest novih vježbi (W7–W12) proširuje rad na putanjama, obradi teksta, servisima, ovlastima, dnevnicima i zaštiti poslužitelja. Oznake postojećih vježbi i već spremljeni profili ostaju u uporabi.

Za početak u 3. razredu preporučujem [školski radio](https://zljix.github.io/linux-akademija/#W7), a za uvod u sigurnost u 4. razredu [školske novine](https://zljix.github.io/linux-akademija/#W9). Za probu pregleda predaja bez učeničkih podataka otvori **Nastavnički pregled → Isprobaj na primjeru**.

## Početak rada

1. Na zajedničkom računalu najprije otvori ikonu profila i upiši svoju školsku oznaku. Profil **Gost** je zajednički. Za nastavak rada u istom pregledniku ponovno odaberi svoju oznaku.
2. Ako prvi put radiš u terminalu, u odjeljku **Učenje** odaberi **Osnove Linuxa** i prvu razinu. Za dvosat otvori [popis vježbi](https://zljix.github.io/linux-akademija/#vjezbe) ili poveznicu iz tablice.
3. Pročitaj cilj i otvori **Objašnjenje i primjer**. Primjer se izvodi na kopiji sustava. U terminal upiši samo naredbu, bez odzivnika `ucenik@ubuntu:~$`, i pritisni Enter.
4. Promatraj ispis, izlazni status i promjene na virtualnom računalu. Kad zadatak traži provjeru zabrane pristupa, očekivano odbijanje može biti dokaz da je zadatak riješen.
5. Prije promjene računala spremi kopiju profila. Na dijeljenom računalu prijeđi na gosta i zatvori karticu.

Za samostalne pokuse otvori **Slobodni terminal**. Naredba `help` ispisuje dostupne naredbe. Tab dopunjava započetu riječ, a ↑ i ↓ vraćaju ranije naredbe. U uređivaču `nano` odaberi **Spremi**, zatim **Zatvori**.

## Plan laboratorijskih vježbi

Tablica slijedi preporučeni redoslijed rada. Oznaka W označava stalnu poveznicu na jedan dvosat. Za prikaz samo nedovršenih vježbi odaberi **U tijeku** u katalogu. OS označava Operacijske sustave, SIS Sigurnost informacijskih sustava, a LV laboratorijsku vježbu. Preporučene razine služe za pripremu. Svaka vježba ima svoj virtualni Ubuntu na kojem promjene ostaju sačuvane iz faze u fazu.

| Dvosat | Predmet i vježba | Što ćeš provjeriti | Preporučene razine |
| --- | --- | --- | --- |
| [W7 · Koja najava ide u eter?](https://zljix.github.io/linux-akademija/#W7) | OS · Terminal | Kako promjena radne mape utječe na relativnu i apsolutnu putanju te kako sačuvati izvornike pri pripremi emisije | L01, L02, L03, L04, L05 |
| [W11 · Koliko straničnika treba knjižnici?](https://zljix.github.io/linux-akademija/#W11) | OS · Obrada teksta | Zašto `uniq` može ostaviti ponovljene oznake i kako cjevovodom prebrojiti različite čitatelje | L06, L07, L08 |
| [W8 · Zašto prijenos snimki čeka?](https://zljix.github.io/linux-akademija/#W8) | OS · Procesi i servisi | Kako protumačiti stanje procesa, promijeniti prioritet i razlikovati aktivan servis od uključenoga automatskog pokretanja | OS03, OS04, OS05 |
| [W5 · Gdje su jutarnja mjerenja?](https://zljix.github.io/linux-akademija/#W5) | OS · LV14 | Što se vidi na istoj putanji prije i nakon montiranja i kako ispraviti oznaku UUID u `/etc/fstab` | OS06, OS07 |
| [W1 · Tko smije ispraviti mjerenje?](https://zljix.github.io/linux-akademija/#W1) | OS · LV15 | Kako grupa, `umask` i popis kontrole pristupa (ACL) određuju tko smije mijenjati datoteku | OS08, OS09, OS10 |
| [W2 · Gdje su nestale prijave kvarova?](https://zljix.github.io/linux-akademija/#W2) | OS · LV16 | Kada se skripta može pokrenuti izravno i kako iz arhive vratiti stari dnevnik uz očuvanje novoga | OS09, OS11, OS12 |
| [W9 · Tko smije preimenovati članak?](https://zljix.github.io/linux-akademija/#W9) | SIS · Ovlasti računa | Koje ovlasti određuju preimenovanje datoteke i kako provjeriti račun koji smije samo čitati sadržaj | SIS01, SIS02, SIS03 |
| [W3 · Tko može pročitati termin radionice?](https://zljix.github.io/linux-akademija/#W3) | SIS · LV03/04 | Kako provjeriti pristup izvorniku, otkriti promjenu sažetkom SHA-256 i vratiti tekst iz simuliranog paketa | SIS03, SIS05, SIS06 |
| [W6 · Povrat dokumenata za izlet](https://zljix.github.io/linux-akademija/#W6) | SIS · LV05 | Kako obnoviti podatke iz pune kopije uz inkrementalne ili diferencijalne kopije i otkriti preskočeni korak | OS12, SIS05, SIS07 |
| [W10 · Koja potvrda još čeka ispis?](https://zljix.github.io/linux-akademija/#W10) | SIS · Dnevnici | Kako filtriranje zapisa po ozbiljnosti mijenja zaključak i što se vidi usporedbom sa snimkom reda za ispis | L07, L08, SIS10 |
| [W4 · Zašto se školska stranica ne otvara?](https://zljix.github.io/linux-akademija/#W4) | SIS · LV12/16 | Kako razlikovati zaustavljen servis od veze koju blokira vatrozid | SIS11, SIS12, SIS13 |
| [W12 · Što ostaje nakon ukidanja dijeljenja?](https://zljix.github.io/linux-akademija/#W12) | SIS · Provjera poslužitelja | Kako razlikovati vidljivost dijeljenja od čitanja datoteke, zaštititi kopije i provjeriti preostali pristup nakon primopredaje | OS14, SIS05, SIS11, SIS12 |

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

### Izvještaj, prijenos rada i rad bez mreže

| Što želiš učiniti | Kako spremiti | Što dobivaš |
| --- | --- | --- |
| Predati jednu vježbu | Odaberi **Izvještaj**, upiši zaključak i školsku oznaku pa odaberi **Preuzmi rad za nastavnika (.json)**. | Datoteku poput `Rad_W7_3A07.json` sa zapisom jedne vježbe. Predaj je dogovorenim putem, primjerice u Loomenu. |
| Sačuvati čitljivu kopiju rada | Otvori **Izvještaj** i odaberi **Preuzmi izvještaj (.html)**. | Izvještaj o toj vježbi s rezultatima, dokazima iz terminala i tvojom bilješkom. |
| Nastaviti rad na drugom računalu | **Moj rad → Izvezi JSON** | Kopiju profila. Na drugom računalu otvori profil s istom oznakom i odaberi **Moj rad → Uvezi JSON**. Uvoz zamjenjuje sadašnji rad tog profila. |
| Pokrenuti simulator bez interneta | U podnožju odaberi **Preuzmi za offline rad**. | Cijeli simulator u jednoj HTML datoteci. Otvori je u modernom pregledniku s omogućenim JavaScriptom. Za prijenos rezultata treba ti i JSON. |

U polju **Zaključak učenika** navedi što se promijenilo u pokusu B i koji ispis ili status to potvrđuje. Za bilješku imaš do 1200 znakova. Pregledava je nastavnik. Uz svaki riješeni zadatak izvještaj prikazuje naredbu koja je potvrdila rješenje, do 1400 znakova njezina ispisa i izlazni status. Prije predaje otvori spremljeni izvještaj u pregledniku i provjeri sadržaj. Rad se nikome ne šalje automatski.

## Nastavnički pregled

1. Učenicima pošalji poveznicu iz tablice ili zadaj oznaku W ako rade na preuzetom simulatoru. Neka svaki učenik koristi svoju oznaku. Predaja se može spremiti i prije završetka vježbe.
2. Prikupi datoteke `Rad_*.json` za jedan razred. Ako ih preuzimaš u ZIP-u, najprije ih raspakiraj. [Nastavnički pregled](https://zljix.github.io/linux-akademija/#nastavnik) otvara se i iz izbornika **Vježbe**. Odaberi **Učitaj radove** i označi više datoteka odjednom. Moguće je dodati nove radove. U jednom pregledu može biti do 120 radova, najviše 5 MB po datoteci i 30 MB ukupno.
3. Pregled ponovno izvodi postupke svake predaje u odvojenoj simulaciji. Odaberi vježbu, po želji suzi popis na nedovršene radove ili radove bez zaključka pa otvori **Pregled po zadacima** ispod tablice. Provjeri gdje je učenik stao, koliko je učenika riješilo pojedini zadatak i gdje su koristili pomoć. Uspješnost prvog odgovora računa se samo među predajama u kojima je na to pitanje odgovoreno.
4. Odaberi **Pregledaj** za pojedini rad. Pregledaj učenikovo obrazloženje, pokušaje, potvrde zadataka i redoslijed naredbi u zadržanom pokušaju. Rezultat možeš sačuvati kao zaseban HTML izvještaj.
5. Odaberi **Izvezi CSV** za tablicu s oznakama učenika, stanjem rada, bodovima po dijelovima, prvim odgovorima i korištenom pomoći. Razdjelnik je točka sa zarezom, kodiranje UTF-8. Sažetak i CSV uključuju vidljive nedovršene radove. CSV izostavlja tekst bilježaka i naredbe.

### Ponovljene i neispravne predaje

- Isti zapis za istu oznaku učenika i istu vježbu broji se jednom. Različite verzije istog rada dobivaju oznaku **Više verzija**. Usporedi ih i ukloni višak iz prikaza gumbom ×. Do tada su sve sporne verzije izostavljene iz sažetka i CSV-a. Datoteke na računalu ostaju očuvane.
- Ako je umjesto predaje poslana kopija cijelog profila, pregled je odbija. Učenik je može otvoriti u svojem simulatoru kroz **Moj rad → Uvezi JSON** i zatim preuzeti samo odabranu vježbu. To vrijedi i za dvosate započete u izdanju 0.2.0.
- Oznaku, povijest i podatke o korištenoj pomoći moguće je izmijeniti. Ponovno izvođenje provjerava pokazane postupke, ali ne može potvrditi identitet ili samostalnost. Nastavnik zasebno pregledava pisani zaključak i odlučuje o vrednovanju.

Pregled radi lokalno, bez prijave, poslužiteljske baze i slanja radova. Svatko može otvoriti prazni pregled. Radovi se vide tek nakon odabira datoteka. Osvježavanje stranice ili odlazak iz pregleda uklanja popis iz memorije kartice. Sačuvaj izvorne predaje ako ih želiš naknadno pregledati.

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

**Praktični izazovi** su zasebni slučajevi *Dan otvorenih vrata*, *Priprema školskog studija* i *Rezultati natjecanja*. Pri predaji provjerava se pet uvjeta završnog stanja po 18 bodova te zaključak od 10 bodova. Rezultati prvog, posljednjeg i najboljeg pokušaja prikazani su odvojeno od XP-a.

## Kako radi simulacija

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

U [vježbi W4](https://zljix.github.io/linux-akademija/#W4) provjeri stranicu najprije na poslužitelju naredbom `curl http://localhost`. Zatim provjeri istu stranicu s drugog računala naredbom `klijent curl http://ubuntu`. Oznaka `klijent` pripada simulatoru. Virtualni klijent `192.168.56.10` može provjeriti samo pripremljeni poslužitelj `ubuntu` na adresi `192.168.56.20`. Naredba `klijent --help` prikazuje i provjere za SSH i Sambu.

Uključen vatrozid UFW primjenjuje prvo odgovarajuće pravilo za dolazni TCP priključak ili zadanu politiku ako takvog pravila nema. U modelu blokiranje uzrokuje istek vremena čekanja. Ako je promet dopušten, a servis zaustavljen, veza je odbijena. U stvarnoj mreži sama poruka nije dovoljna za utvrđivanje uzroka. Simulator ne stvara stvarne mrežne veze.

### Sažeci, paketi i arhive

- `sha256sum` računa SHA-256 sadržaja pomoću ugrađene knjižnice hash.js. Obavijesti o licencama nalaze se u [izvoru](src/security.js).
- **Paket GnuPG-a ne štiti podatke.** Naredba `gpg -c pozdrav.txt` u simulatoru sprema tekst i stvara datoteku `pozdrav.txt.gpg` s oznakom toga zapisa. Naredba `gpg -o povrat.txt -d pozdrav.txt.gpg` vraća spremljeni tekst u novu datoteku u istom radnom prostoru. Izvornik ostaje na mjestu sa svojim pravima. Nema stvarnog šifriranja, lozinki ni ključeva. Granica je 100 paketa i ukupno 500 KiB njihovih tekstova po pokušaju.
- `tar` sprema arhive u formatu simulatora. U W6 samostalno biraš izmijenjene datoteke za inkrementalnu i diferencijalnu kopiju. Zadatak obrađuje promjene sadržaja postojećih datoteka. Podaci i kopije nalaze se na istom virtualnom disku radi vježbanja povrata.

## Ograničenja i privatnost

- Simulator izvodi naredbe samo nad nastavnim podacima u pregledniku. Diskovi, instalacija paketa, procesi i servisi su modeli. Za rad s pravim operacijskim sustavom koristi pripremljeno školsko virtualno računalo pod nadzorom nastavnika.
- Ljuska prihvaća jednu naredbu ili cjevovod po retku i samo odabrane opcije. `grep` traži doslovni tekst. Nakon pogreške simulator može vratiti prethodno stanje. U stvarnoj ljusci dio promjena može ostati.
- Korisnici se mijenjaju bez lozinke. Promjene grupa primjenjuju se odmah. ACL opisuje pristup imenovanih korisnika i grupa, bez zadanih nasljednih ACL-ova. Radni prostor prima do 512 stavki, 64 KiB po tekstualnoj datoteci i 500 KiB sadržaja ukupno. Zapis pokušaja prima do 450 radnji na razini. U dvosatu se nakon 500 radnji primaju samo odgovori na pitanja, do ukupno 550 radnji.
- Profil je lokalni i dostupan svima koji znaju oznaku u istom pregledniku. Pohrana ovisi o pregledniku, lokaciji datoteke i raspoloživom prostoru. U privatnom prozoru može se izgubiti pri zatvaranju.
- U izvještaju su vidljivi rezultati rada. Kopija JSON uključuje zapis naredbi i sadržaj spremljen u uređivaču. Koristi samo nastavne podatke, bez pravih lozinki i osobnih dokumenata. Kopije se mogu izmijeniti i same po sebi ne dokazuju identitet ili samostalnost.

## Izgradnja i provjere

Za razvoj koristi Node.js 22 ili 24. Aplikacija za učenike ne zahtijeva instalaciju.

```sh
node build.js
node --test tests/*.test.js
```

Izvori su u `src/`. Skripta sastavlja `index.html` s ugrađenim stilovima, ilustracijama i skriptama. Testovi obuhvaćaju primjere i zadatke, promjenu težine, obnovu iz zapisa, pogrešne naredbe, odbijen pristup te provjere završnog stanja. Za GitHub Pages koristi se grana `main` i korijen repozitorija. Nakon izmjena izvora obvezno ponovno izgradi i provjeri HTML.
