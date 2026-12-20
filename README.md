# Linux Akademija

[Pokreni simulator](https://zljix.github.io/linux-akademija/) · [Otvori samostalni HTML na GitHubu](https://github.com/zljix/linux-akademija/blob/main/index.html)

**Od prve naredbe do sigurnosti sustava.** Izdanje 0.1.0 za nastavu Operacijskih sustava u 3. razredu i Sigurnosti informacijskih sustava u 4. razredu. Aplikacija radi u pregledniku i slijedi metodički pristup [Akademije terminala u zljixOS-u](https://github.com/zljix/zljixOS/blob/main/source/NASTAVA.md).

## Početak rada

1. Na zajedničkom računalu najprije otvori ikonu profila i upiši svoju školsku oznaku. Gost je zajednički. Pri ponovnom otvaranju u drugoj kartici upiši istu oznaku za nastavak.
2. Odaberi putanju, težinu i razinu. Sve razine su dostupne odmah kako bi nastavnik mogao zadati određenu vježbu. Svaka razina i slobodni terminal imaju zasebne podatke.
3. Pročitaj cilj. U izborniku **Objašnjenje i primjer** otvori demonstraciju. Izvodi se na zasebnoj kopiji. U terminal upiši samo naredbu, bez odzivnika `ucenik@ubuntu:~$`, i pritisni Enter.
4. Promatraj rezultat u terminalu i na karticama Datoteke, Računi, Sustav i Disk. Nakon zadnje naredbe odgovori na pitanje o primjeni. Na početnoj stranici svaka putanja ima zaseban **Pokus A/B** s predviđanjem, usporedbom i zaključkom.
5. U **Moj rad** pregledaj rezultate, ispiši izvještaj ili spremi JSON kopiju. Za prijenos rada otvori isti profil na drugom uređaju i uvezi kopiju. Na kraju rada na dijeljenom računalu prijeđi na gosta i zatvori karticu.

Za samostalni rad u podnožju odaberi **Preuzmi za offline rad**. Preuzeti HTML otvori u modernom pregledniku s omogućenim JavaScriptom. Cijeli je simulator u jednoj datoteci. Rezultati se prenose zasebnim JSON-om. Pohrana ovisi o pregledniku, lokaciji datoteke i raspoloživom prostoru. U privatnom prozoru može se izgubiti pri zatvaranju.

## Sadržaj prve verzije

| Putanja | Razine | Zadaci | Najviše XP |
| --- | ---: | ---: | ---: |
| Osnove Linuxa | 8 | 40 | 800 |
| Administracija sustava | 15 | 75 | 1500 |
| Sigurnost sustava | 15 | 75 | 1500 |
| Ukupno | 38 | 190 | 3800 |

- **L01–L08** uvode osnove Basha, putanje, datoteke, uređivanje, preusmjeravanje, cjevovode i pretraživanje.
- **OS01–OS15** obuhvaćaju podatke o računalu, pakete, procese, prioritete, memoriju, servise, particije, ext4, montiranje, korisnike, dozvole, ACL, kratke skripte, arhive, mrežu, SSH i Sambu.
- **SIS01–SIS15** povezuju identitet, najmanje ovlasti, dozvole i ACL, cjelovitost, model šifriranja, povrat podataka, sigurne postavke, dnevnike, servise i pravila vatrozida.
- **Slobodni terminal** služi vlastitim pokusima. Naredba `help` ispisuje dostupne naredbe. Tab dopunjava započetu riječ, a ↑ i ↓ vraćaju ranije naredbe. U uređivaču `nano` koristi Spremi i Zatvori.
- **Praktični izazovi** su zasebni slučajevi *Dan otvorenih vrata*, *Priprema školskog studija* i *Rezultati natjecanja*. Pri predaji provjerava se pet uvjeta nad konačnim stanjem po 18 bodova te zaključak od 10 bodova. Rezultati prvog, posljednjeg i najboljeg pokušaja prikazani su odvojeno od XP-a.

Easy uključuje tri zadatka uz vođenje (60 XP), Moderate četiri s pomoći na zahtjev (80 XP), Hard pet s pomoći nakon prvog pokušaja (100 XP). Svaki cilj donosi 20 XP samo jednom, uključujući promjenu težine. Za dovršetak razine potrebno je i završno pitanje. Ponavljanje vraća početno stanje simulacije uz očuvanje ostvarenog napretka. Pri pokušaju sa 450 radnji simulator traži novi početak.

## Prijedlog primjene na dvosatu

| Vrijeme | Operacijski sustavi | Sigurnost informacijskih sustava |
| --- | --- | --- |
| 0–10 min | Usporedi `id` i `ls -l` | Predvidi učinak promjene prava na sadržaj |
| 10–25 min | OS08, korisnik i članstvo u grupi | SIS02, pokaži dopušteno i odbijeno čitanje |
| 25–45 min | OS09, vlasništvo i dozvole | SIS03, ispravi preširoka prava |
| 45–60 min | Pokus A/B, prava r i x na direktoriju | Pokus A/B, promjena prava i promjena sadržaja |
| 60–80 min | OS10, umask, setgid i ACL | SIS05, provjera cjelovitosti |
| 80–90 min | Objasni pristup drugog korisnika i izvezi izvještaj | Razdvoji dokaze o pristupu i sadržaju te izvezi izvještaj |

Ovo je prijedlog raspodjele vremena. Učenici koji trebaju više vođenja mogu raditi temeljna tri zadatka i ponoviti pokus. Za provjeru rada s pravim operacijskim sustavom primijeni naučeno u pripremljenom školskom virtualnom računalu pod nadzorom nastavnika.

## Ograničenja modela

- Nema poslužiteljskog računa ni automatskog slanja rada. Profil s oznakom služi razdvajanju lokalnih podataka i dostupan je drugim osobama koje znaju oznaku. JSON uključuje zapis naredbi i sadržaj spremljen u uređivaču. Koristi izmišljene podatke bez pravih lozinki ili osobnih dokumenata. Kopije se mogu izmijeniti i rezultati sami po sebi ne dokazuju identitet ili samostalnost.
- Simulator tumači ograničenu sintaksu s jednom naredbom ili cjevovodom po retku. Ne izvršava programe, naredbe ili mrežne radnje na uređaju. Pogreške mogu vratiti prethodno stanje. Stvarna ljuska može imati djelomične učinke. `grep` koristi doslovan uzorak. Kratke skripte podržavaju do 20 jednostavnih naredbi za čitanje i ispis.
- Korisnici se mijenjaju bez lozinke. Promjene grupa primjenjuju se odmah. ACL opisuje pristup imenovanih korisnika i grupa, bez zadanih nasljednih ACL-ova. Veličina radnog prostora ograničena je na 512 stavki, 64 KiB po tekstualnoj datoteci i 500 KiB sadržaja.
- Diskovi, instalacija paketa, procesi, servisi, arhive i mrežne veze koriste nastavne modele. `tar` stvara format simulatora. SSH i Samba odnose se na pripremljene lokalne resurse. UFW prikazuje pravila i stanje. Lokalni HTTP odziv sam po sebi ne dokazuje dostupnost s drugog računala.
- `sha256sum` računa SHA-256 sadržaja pomoću ugrađene knjižnice hash.js. Obavijesti o licencama nalaze se u [izvoru](src/security.js). `gpg` demonstrira postupak na fiksnom paru nastavnih datoteka i ne pruža stvarno šifriranje.

## Izgradnja i provjere

Za razvoj koristi Node.js 22 ili 24. Aplikacija za učenike ne zahtijeva instalaciju.

```sh
node build.js
node --test tests/*.test.js
```

Izvori su u `src/`. Skripta sastavlja `index.html` s ugrađenim stilovima, ilustracijama i skriptama. Testovi obuhvaćaju sve primjere i zadatke, promjenu težine, obnovu iz zapisa, pogrešne naredbe, odbijen pristup i provjere završnog stanja. Za GitHub Pages koristi se grana `main` i korijen repozitorija. Nakon izmjena izvora obvezno ponovno izgradi i provjeri HTML.

