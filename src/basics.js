/* Osnove Linuxa. Svaka razina počinje na vlastitom nastavnom disku. */
(() => {
  'use strict';
  const { LA } = globalThis;
  const home = '/home/ucenik';
  const at = name => name ? home + '/' + name : home;
  const isDir = (s, name) => s.fs[at(name)]?.type === 'dir';
  const file = (s, name) => {
    const node = s.fs[at(name)];
    return node?.type === 'file' ? node.text : undefined;
  };
  const clean = text => String(text ?? '').replace(/\r\n/g, '\n').replace(/\n$/, '');
  const contains = (s, name, text) => file(s, name) !== undefined && clean(file(s, name)) === text;
  const put = (s, name, text = null) => LA.put(s, at(name), text);
  const task = (goal, hint, solution, check) => ({
    goal, hint, solution: Array.isArray(solution) ? solution : [solution], check
  });
  const ran = (r, cmd) => r.code === 0 && r.cmd === cmd;
  // Opcije i uzorci naredbi ne moraju biti valjane putanje.
  const resolved = (s, value) => {
    try { return LA.path(s, value); } catch { return null; }
  };
  const target = (s, r, name) => r.args.some(arg => resolved(s, arg) === at(name));
  const reads = (name, text) => (s, r) =>
    ran(r, 'cat') && target(s, r, name) && clean(r.out) === text;
  const visits = name => (s, r) => ran(r, 'cd') && s.cwd === at(name);
  const listed = (name, ...items) => (s, r) =>
    ran(r, 'ls') && (s.cwd === at(name) || target(s, r, name)) && items.every(item => r.out.includes(item));
  const message = 'Dobro došli u Linux Akademiju!';

  LA.lessons.push({
    id: 'L01',
    title: 'Prvi koraci u terminalu',
    intro: 'Sjedaš za računalo u učionici. Otkrij pod kojim računom radiš, gdje se nalaziš i koje te datoteke čekaju.',
    theory: 'Linux je jezgra sustava, a Ubuntu je sustav koji je koristi. Terminal je prozor za unos i ispis teksta. Ljuska poput Basha tumači naredbe. Ovdje vježbaš s odabranim naredbama u simulatoru.\nIza znaka `$` upiši naredbu i pritisni Enter. Znak `$` već je dio odzivnika i ne prepisuješ ga. Naredba `whoami` ispisuje korisničko ime, `pwd` trenutačnu mapu (direktorij), a `ls` njezin sadržaj.\nZa čitanje teksta iza `cat` dodaj razmak i naziv datoteke. Taj dodatni podatak zove se argument. Velika i mala slova u nazivima ovdje se razlikuju.',
    example: 'whoami',
    explain: 'Ako vidiš `ucenik`, to je korisničko ime aktivnog računa. Računalo može imati više korisnika.',
    setup(s) { put(s, 'Raspored.txt', 'Petak u 8 sati\n'); },
    tasks: [
      task('Saznaj korisničko ime aktivnog računa.', 'Upiši `whoami` malim slovima i pritisni Enter.', 'whoami',
        (s, r) => ran(r, 'whoami') && r.user === s.user && clean(r.out) === s.user),
      task('Ispiši punu putanju trenutačnog direktorija.', 'Naredba za prikaz radnog direktorija kratica je od print working directory.', 'pwd',
        (s, r) => ran(r, 'pwd') && clean(r.out) === s.cwd),
      task('Prikaži sadržaj osobnog direktorija. Pronađi naziv datoteke s pozdravom.', 'Na početku si u osobnom direktoriju. `ls` popisuje njegov sadržaj.', 'ls',
        listed('', 'pozdrav.txt', 'Raspored.txt')),
      task('Pročitaj sadržaj datoteke `pozdrav.txt`.', 'Razdvoji naredbu `cat` i naziv datoteke jednim razmakom.', 'cat pozdrav.txt',
        reads('pozdrav.txt', message)),
      task('Kolega je pokušao pročitati `raspored.txt` i dobio pogrešku. Provjeri naziv pa ispiši raspored.', 'Ponovi `ls` i obrati pozornost na početno slovo naziva.', ['ls', 'cat Raspored.txt'],
        reads('Raspored.txt', 'Petak u 8 sati'))
    ],
    quiz: {
      q: 'Na drugom računalu vidiš datoteku Plan.txt. Zašto naredba cat plan.txt može prijaviti da datoteka ne postoji?',
      options: ['Naredba cat služi samo za mape.', 'Nazivi se razlikuju po prvom slovu.', 'Prije svakog čitanja treba pokrenuti whoami.'],
      answer: 1,
      why: '`Plan.txt` i `plan.txt` u ovom su sustavu različiti nazivi. Usporedi svoj unos s popisom koji daje `ls`.'
    }
  });

  LA.lessons.push({
    id: 'L02',
    title: 'Kretanje po direktorijima',
    intro: 'Pronađi skrivenu uputu u Dokumentima i provjeri koji je materijal preuzet za vježbu.',
    theory: 'Direktoriji čine stablo. Naredbom `cd naziv` ulaziš u poddirektorij. Kad naredba uspije, često nema ispisa. Trenutačno mjesto možeš provjeriti naredbom `pwd`.\nOznaka `.` znači trenutačni direktorij, `..` njegov nadređeni direktorij, a `~` tvoj osobni direktorij. U njega se vraćaš s `cd ~`.\nNaziv koji počinje točkom obično je skriven iz popisa. Opcija `-a` uključuje skrivene stavke, a `-l` daje pojedinosti kao što su vlasnik i veličina. Opcije se mogu spojiti kao `ls -la`.',
    example: 'ls -la',
    explain: 'U detaljnom popisu redak koji počinje slovom `d` opisuje direktorij. Početna crtica `-` označava običnu datoteku.',
    setup(s) {
      put(s, 'Dokumenti/.uputa', 'U Preuzimanjima potraži materijal za vježbu.\n');
      put(s, 'Preuzimanja/materijal.txt', 'Tema je građa stabla direktorija.\n');
    },
    tasks: [
      task('Uđi u direktorij `Dokumenti`.', 'Iza `cd` napiši naziv direktorija. Obrati pozornost na veliko D.', 'cd Dokumenti',
        visits('Dokumenti')),
      task('Prikaži sadržaj direktorija `Dokumenti` zajedno sa skrivenim stavkama.', 'Dodaj opciju `-a` naredbi za popis sadržaja.', 'ls -a',
        listed('Dokumenti', '.uputa')),
      task('Pročitaj skrivenu datoteku `.uputa`.', 'Točka je dio naziva. Upotrijebi `cat`.', 'cat .uputa',
        reads('Dokumenti/.uputa', 'U Preuzimanjima potraži materijal za vježbu.')),
      task('Prijeđi iz Dokumenata u susjedni direktorij `Preuzimanja`.', 'Vrati se jednu razinu s `cd ..`. Sada možeš ući u drugi poddirektorij.', ['cd ..', 'cd Preuzimanja'],
        visits('Preuzimanja')),
      task('Kolega tvrdi da je `materijal.txt` direktorij. Prikaži detaljni popis za Preuzimanja i provjeri oznaku vrste uz datoteku.', 'Za detaljan ispis potraži opciju koja navodi i veličinu. Redak datoteke počinje crticom.', 'ls -l',
        (s, r) => listed('Preuzimanja', 'materijal.txt')(s, r) && r.out.split('\n').some(line => /^-.*materijal\.txt/.test(line)))
    ],
    quiz: {
      q: 'U direktoriju Projekti datoteka .plan nije vidljiva nakon ls. Što se može zaključiti?',
      options: ['Datoteka je izbrisana.', 'Datoteku može čitati samo administrator.', 'Treba provjeriti prikaz skrivenih stavki s ls -a.'],
      answer: 2,
      why: 'Početna točka utječe na uobičajeni popis sadržaja. Sama po sebi ne određuje dozvole čitanja.'
    }
  });

  LA.lessons.push({
    id: 'L03',
    title: 'Apsolutne i relativne putanje',
    intro: 'U dvije mape postoje istoimene datoteke. Nauči odabrati pravu čak i kad radiš iz treće mape.',
    theory: 'Putanja opisuje gdje se stavka nalazi. Kosa crta `/` odvaja dijelove putanje. Na početku apsolutne putanje predstavlja korijen cijelog stabla. Primjer je `/home/ucenik/Dokumenti`.\nRelativna putanja počinje od trenutačnog direktorija. Iz Dokumenata `../Preuzimanja` vodi do susjedne mape. Svaki `..` vraća te jednu razinu.\nLjuska početno `~` zamjenjuje putanjom osobnog direktorija. Ako naziv ima razmak, stavi ga u navodnike kao u `cd "Prva grupa"`. Čitanje s `cat` ne mijenja radni direktorij.',
    example: 'cat ~/pozdrav.txt',
    explain: 'Isti pozdrav možeš pročitati iz bilo koje mape jer se `~` ovdje odnosi na `/home/ucenik`.',
    setup(s) {
      s.cwd = at('Preuzimanja');
      put(s, 'Dokumenti/Prva grupa');
      put(s, 'Dokumenti/Prva grupa/upute.txt', 'Provjeri obje verzije prijave.\n');
      put(s, 'Preuzimanja/prijava.txt', 'Nacrt prijave\n');
      put(s, 'Dokumenti/prijava.txt', 'Potvrđena prijava\n');
    },
    tasks: [
      task('Iz Preuzimanja prijeđi u Dokumente koristeći apsolutnu putanju od korijena `/`.', 'Pokreni `pwd` za orijentaciju. Željena mapa nalazi se u `/home/ucenik`.', 'cd /home/ucenik/Dokumenti',
        (s, r) => visits('Dokumenti')(s, r) && r.args[0]?.startsWith('/') === true),
      task('Ostani u Dokumentima i pročitaj `upute.txt` iz poddirektorija `Prva grupa`.', 'Za argument naredbe `cat` možeš staviti cijelu relativnu putanju u navodnike.', 'cat "Prva grupa/upute.txt"',
        (s, r) => s.cwd === at('Dokumenti') && reads('Dokumenti/Prva grupa/upute.txt', 'Provjeri obje verzije prijave.')(s, r)),
      task('Uđi u poddirektorij `Prva grupa`.', 'Navodnici čuvaju razmak između dviju riječi u nazivu.', 'cd "Prva grupa"',
        visits('Dokumenti/Prva grupa')),
      task('Iz mape `Prva grupa` pročitaj `prijava.txt` iz Preuzimanja relativnom putanjom.', 'Dva puta idi prema roditelju u samoj putanji, pa navedi mapu i datoteku.', 'cat ../../Preuzimanja/prijava.txt',
        (s, r) => s.cwd === at('Dokumenti/Prva grupa') && reads('Preuzimanja/prijava.txt', 'Nacrt prijave')(s, r) && r.args.some(a => !a.startsWith('/') && resolved(s, a) === at('Preuzimanja/prijava.txt'))),
      task('Pročitao si nacrt. Iz iste radne mape otvori potvrđenu prijavu koja je u direktoriju `Dokumenti`.', 'Tražena datoteka nalazi se odmah u nadređenom direktoriju. Dovoljan je jedan `..`.', 'cat ../prijava.txt',
        (s, r) => s.cwd === at('Dokumenti/Prva grupa') && reads('Dokumenti/prijava.txt', 'Potvrđena prijava')(s, r))
    ],
    quiz: {
      q: 'Nalaziš se u /home/ana/Skola/OS. Na što se odnosi ../SIS/plan.txt?',
      options: ['/home/ana/Skola/SIS/plan.txt', '/home/ana/SIS/plan.txt', '/home/ana/Skola/OS/SIS/plan.txt'],
      answer: 0,
      why: 'Jedan `..` vraća te iz OS-a u mapu Skola. Zatim tražiš direktorij SIS i u njemu datoteku plan.txt.'
    }
  });

  const dayOne = 'Laboratorij/mjerenja/dan1';
  const dayTwo = 'Laboratorij/mjerenja/dan2';
  LA.lessons.push({
    id: 'L04',
    title: 'Direktoriji i prazne datoteke',
    intro: 'Pripremi radni prostor za dva dana mjerenja. Rezultati se moraju moći spremiti odvojeno.',
    theory: 'Naredba `mkdir naziv` stvara direktorij. Za više razina odjednom upotrijebi `mkdir -p a/b`. Opcija `-p` stvara i nedostajuće nadređene direktorije.\nNaredba `touch zapis.txt` stvara praznu datoteku ako ona još ne postoji. Na postojećoj datoteci u Linuxu osvježava vremenske oznake i čuva sadržaj. Simulator prati sadržaj, bez potrebe za praćenjem stvarnog vremena.\nRezultat provjeri s `ls -l`. Redak datoteke počinje crticom, a direktorija slovom `d`. U nazivima s razmacima upotrijebi navodnike.',
    example: 'mkdir -p Skola/OS',
    explain: 'Ako u trenutačnom direktoriju nema mape Skola, stvara se prvo ona, a zatim i poddirektorij OS.',
    tasks: [
      task('U osobnom direktoriju izradi mapu `Laboratorij`.', 'Za jednu novu mapu dovoljni su `mkdir` i naziv.', 'mkdir Laboratorij',
        s => isDir(s, 'Laboratorij')),
      task('U mapi `Laboratorij` stvori praznu datoteku `biljeske.txt`.', 'Iza `touch` navedi putanju s nazivom mape i datoteke.', 'touch Laboratorij/biljeske.txt',
        s => file(s, 'Laboratorij/biljeske.txt') === ''),
      task('Pripremi ugniježđene direktorije `Laboratorij/mjerenja/dan1`.', 'Direktorij mjerenja još ne postoji. Kod naredbe `mkdir` pomaže opcija `-p`.', 'mkdir -p Laboratorij/mjerenja/dan1',
        s => isDir(s, dayOne)),
      task('U direktoriju `dan1` stvori praznu datoteku `Prvi pokus.txt`.', 'Navodnike smiješ staviti oko cijele putanje s razmakom.', 'touch "Laboratorij/mjerenja/dan1/Prvi pokus.txt"',
        s => file(s, dayOne + '/Prvi pokus.txt') === ''),
      task('Za drugi dan pokušaj stvaranja datoteke nije uspio jer nedostaje mapa. Uz `dan1` pripremi `dan2` s praznom datotekom `Drugi pokus.txt` i sačuvaj prvi pokus.', 'Najprije stvori direktorij za drugi dan. Tek tada u njemu izradi datoteku.', ['mkdir Laboratorij/mjerenja/dan2', 'touch "Laboratorij/mjerenja/dan2/Drugi pokus.txt"'],
        s => isDir(s, dayTwo) && file(s, dayTwo + '/Drugi pokus.txt') === '' && file(s, dayOne + '/Prvi pokus.txt') === '')
    ],
    quiz: {
      q: 'Mapa Razred još ne postoji. Kako odjednom pripremiti Razred/Slike i sve potrebne nadređene mape?',
      options: ['touch Razred/Slike', 'mkdir -p Razred/Slike', 'cd Razred/Slike'],
      answer: 1,
      why: '`mkdir -p` gradi putanju direktorija. `touch` služi za datoteke, a `cd` za prelazak u postojeći direktorij.'
    }
  });

  const report = 'Mjerenje je dovršeno.';
  const preserved = s => contains(s, 'Arhiva/zapis.txt', report) && contains(s, 'Dokumenti/izvjestaj.txt', report);
  LA.lessons.push({
    id: 'L05',
    title: 'Kopiranje, premještanje i brisanje',
    intro: 'Sačuvaj primjerak mjerenja u arhivi, pripremi izvještaj u Dokumentima i ukloni samo privremeni sadržaj.',
    theory: 'U naredbama `cp izvor odredište` i `mv izvor odredište` prvo navodiš što obrađuješ, a zatim kamo ide. `cp` stvara kopiju i ostavlja izvornik. `mv` premješta stavku ili joj mijenja naziv.\nNaredba `rm putanja` uklanja datoteku bez slanja u koš. Prazan direktorij uklanjaš s `rmdir naziv`. Ako unutra ima stavki, `rmdir` ih čuva i javlja pogrešku.\nPrije brisanja provjeri `pwd` i `ls -a` u ciljnoj mapi. Ista se imena mogu pojaviti u više direktorija.',
    example: 'cp pozdrav.txt Dokumenti/poruka.txt',
    explain: 'Kopija u Dokumentima imat će drugo ime, a izvorni pozdrav ostaje na svojem mjestu.',
    setup(s) {
      put(s, 'Arhiva');
      put(s, 'zapis.txt', report + '\n');
      put(s, 'Privremeno');
      put(s, 'Privremeno/zapis.txt', 'Nedovršena proba.\n');
      put(s, 'Privremeno/.proba', 'Probni unos\n');
    },
    tasks: [
      task('Kopiraj `zapis.txt` iz osobne mape u postojeću mapu `Arhiva` pod istim nazivom. Sačuvaj izvornik.', 'Iza izvora zadaj odredišnu mapu. Kad je mapa već stvorena, naziv kopije može ostati isti.', 'cp zapis.txt Arhiva/',
        s => contains(s, 'zapis.txt', report) && contains(s, 'Arhiva/zapis.txt', report)),
      task('U osobnoj mapi preimenuj izvorni `zapis.txt` u `izvjestaj.txt`. Arhivska kopija mora ostati sačuvana.', 'Naredbi `mv` navedi stari pa novi naziv.', 'mv zapis.txt izvjestaj.txt',
        s => !s.fs[at('zapis.txt')] && contains(s, 'izvjestaj.txt', report) && contains(s, 'Arhiva/zapis.txt', report)),
      task('Premjesti `izvjestaj.txt` u `Dokumenti` i zadrži mu naziv.', 'Za premještanje navedi postojeću mapu kao odredište naredbe `mv`.', 'mv izvjestaj.txt Dokumenti/',
        s => !s.fs[at('izvjestaj.txt')] && preserved(s)),
      task('Obriši samo probni `zapis.txt` u mapi `Privremeno`. Sačuvaj arhivu i izvještaj.', 'Provjeri `ls Privremeno`. Iza `rm` upiši putanju s nazivom mape kako ne bi zahvatio arhivu.', ['ls Privremeno', 'rm Privremeno/zapis.txt'],
        s => isDir(s, 'Privremeno') && !s.fs[at('Privremeno/zapis.txt')] && contains(s,'Privremeno/.proba','Probni unos') && preserved(s)),
      task('Mapa `Privremeno` izgleda prazno, ali `rmdir` je ne može ukloniti. Pronađi i ukloni preostalu probnu stavku pa ukloni mapu. Sačuvaj izvještaj i arhivsku kopiju.', 'Uz `ls -a Privremeno` uoči datoteku čije ime počinje točkom. Ukloni je zasebno prije naredbe `rmdir`.', ['ls -a Privremeno', 'rm Privremeno/.proba', 'rmdir Privremeno'],
        s => !s.fs[at('Privremeno')] && !s.fs[at('Privremeno/.proba')] && preserved(s))
    ],
    quiz: {
      q: 'Želiš promijeniti naziv rada u istoj mapi tako da stari naziv više ne postoji. Koji je dovoljan postupak?',
      options: ['cp stari.txt novi.txt', 'touch novi.txt', 'mv stari.txt novi.txt'],
      answer: 2,
      why: '`mv` u istoj mapi mijenja naziv. Nakon `cp` imao bi obje datoteke, a `touch` ne prenosi sadržaj.'
    }
  });

  const schedule = '08:00 Matematika\n08:50 Fizika\n09:50 Programiranje\n10:40 Mreže\n11:30 Engleski';
  const notice = 'Vježba počinje u 10 sati.';
  const room = 'Učionica 4';
  LA.lessons.push({
    id: 'L06',
    title: 'Čitanje i uređivanje teksta',
    intro: 'Provjeri početak i kraj rasporeda. Napiši obavijest za razred i ispravi pogrešnu učionicu.',
    theory: 'Naredba `cat` ispisuje cijeli tekst. Za dulje datoteke upotrijebi `head -n 2` za prva dva retka ili `tail -n 2` za posljednja dva. Broj nakon `-n` određuje koliko redaka želiš.\nNaredbom `nano naziv` otvaraš uređivač teksta. Upiši sadržaj, odaberi Spremi (Ctrl+O) pa Zatvori (Ctrl+X). Novu datoteku dobivaš tek spremanjem.\nZa jedan redak postoji i kraći postupak. `echo "Tekst"` ispisuje tekst bez navodnika. Znak `>` usmjerava ispis u datoteku i zamjenjuje njezin prijašnji sadržaj.',
    example: 'head -n 1 raspored.txt',
    explain: 'Pojavljuje se samo prvi redak rasporeda. Datoteka ostaje nepromijenjena.',
    setup(s) {
      put(s, 'raspored.txt', schedule + '\n');
      put(s, 'lokacija.txt', 'Učionica 9\n');
    },
    tasks: [
      task('Ispiši cijeli sadržaj datoteke `raspored.txt`.', 'Za sve retke upotrijebi `cat` i naziv datoteke.', 'cat raspored.txt',
        reads('raspored.txt', schedule)),
      task('Naredbom `head` prikaži prva dva retka rasporeda.', 'Između naziva naredbe i putanje dodaj `-n 2`.', 'head -n 2 raspored.txt',
        (s, r) => ran(r, 'head') && target(s, r, 'raspored.txt') && clean(r.out) === schedule.split('\n').slice(0, 2).join('\n')),
      task('Naredbom `tail` prikaži posljednja dva retka rasporeda.', 'Upotrijebi isti broj redaka kao u prethodnom zadatku.', 'tail -n 2 raspored.txt',
        (s, r) => ran(r, 'tail') && target(s, r, 'raspored.txt') && clean(r.out) === schedule.split('\n').slice(-2).join('\n')),
      task('U osobnoj mapi spremi datoteku `obavijest.txt` sa samo jednim retkom koji glasi `Vježba počinje u 10 sati.`', 'Otvori `nano obavijest.txt`, unesi rečenicu s točkom i spremi je. Možeš upotrijebiti i `echo` s preusmjeravanjem.', 'echo "Vježba počinje u 10 sati." > obavijest.txt',
        s => contains(s, 'obavijest.txt', notice)),
      task('U `lokacija.txt` upisana je pogrešna učionica. Zamijeni cijeli redak tekstom `Učionica 4` i sačuvaj obavijest.', 'U uređivaču `nano` promijeni broj u postojećem retku. Nakon spremanja provjeri sadržaj naredbom `cat`.', 'echo "Učionica 4" > lokacija.txt',
        s => contains(s, 'lokacija.txt', room) && contains(s, 'obavijest.txt', notice))
    ],
    quiz: {
      q: 'Učenik želi vidjeti zadnja tri retka dnevnika rada bez izmjene sadržaja. Što može upisati?',
      options: ['tail -n 3 rad.txt', 'head -n 3 rad.txt', 'echo 3 > rad.txt'],
      answer: 0,
      why: '`tail` prikazuje kraj teksta. `head` bi prikazao početak, a navedeni `echo` prepisao bi dnevnik brojem 3.'
    }
  });

  const subjects = 'Mreže\nFizika\nMreže\nMatematika\nFizika';
  const unique = 'Fizika\nMatematika\nMreže';
  const plan = 'Utorak\nPetak';
  const used = (r, cmd) => (r.pipeline ?? []).some(p => p.cmd === cmd && p.code === 0);
  const usesFile = (s, r, name) => (r.pipeline ?? []).some(p =>
    ['cat', 'sort', 'grep', 'wc', 'uniq'].includes(p.cmd) && p.code === 0 && target(s, p, name));
  LA.lessons.push({
    id: 'L07',
    title: 'Preusmjeravanje i cjevovodi',
    intro: 'U rasporedu je nekoliko ponovljenih predmeta. Od svih zapisa napravi kratak popis bez ponavljanja.',
    theory: 'Usporedi `echo Ponedjeljak > dani.txt` i `echo Petak >> dani.txt`. Jedan znak `>` zamjenjuje sadržaj, dok `>>` dodaje ispis na kraj. Ako datoteka još ne postoji, oba je oblika mogu stvoriti.\nCjevovod `|` šalje ispis lijeve naredbe kao ulaz desnoj. Naredba `wc -l` broji znakove kraja retka. U ovoj vježbi svaki redak završava takvim znakom.\nNaredba `sort` razvrstava retke. Naredba `uniq` uklanja samo susjedna ponavljanja pa prvo treba razvrstati sadržaj. Ispis cijelog cjevovoda možeš spremiti dodavanjem `> odredište` na kraj.',
    example: 'cat pozdrav.txt | wc -l',
    explain: 'Tekst pozdrava putuje do naredbe `wc -l`. Na zaslonu ostaje broj 1 jer pozdrav sadrži jedan redak s oznakom kraja retka.',
    setup(s) { put(s, 'satnica.txt', subjects + '\n'); },
    tasks: [
      task('U osobnom direktoriju stvori `dani.txt` i u prvi redak upiši `Utorak`.', 'Usmjeri ispis `echo Utorak` u datoteku jednim znakom `>`.', 'echo Utorak > dani.txt',
        s => contains(s, 'dani.txt', 'Utorak')),
      task('Dodaj `Petak` u novi redak datoteke `dani.txt`. Utorak mora ostati u prvom retku.', 'Dvostruki znak `>>` zadržava postojeći sadržaj. Ako si ga zamijenio, ponovi prethodnu naredbu pa pokušaj ponovo.', 'echo Petak >> dani.txt',
        s => contains(s, 'dani.txt', plan)),
      task('Pošalji sadržaj `satnica.txt` cjevovodom do `wc -l` da prebrojiš sve retke.', 'Prva naredba čita datoteku. S desne strane znaka `|` dovoljno je napisati naredbu za brojanje.', 'cat satnica.txt | wc -l',
        (s, r) => ran(r, 'wc') && r.args.includes('-l') && r.pipeline?.length > 1 && usesFile(s, r, 'satnica.txt') && clean(r.out).trim() === '5'),
      task('Iz `satnica.txt` ispiši abecedno poredane predmete bez ponavljanja. Poveži `sort` i `uniq`.', 'Na ulazu u `uniq` jednaki redci moraju biti susjedni.', 'sort satnica.txt | uniq',
        (s, r) => ran(r, 'uniq') && used(r, 'sort') && usesFile(s, r, 'satnica.txt') && clean(r.out) === unique),
      task('Kolega je na kraju upisao `> satnica.txt` i izgubio izvornik. Spremi razvrstan popis bez ponavljanja u zasebnu datoteku `predmeti.txt`. Izvor mora ostati isti.', 'Ponovi cjevovod i preusmjeri posljednji ispis. Za odredište odaberi drugo ime.', 'sort satnica.txt | uniq > predmeti.txt',
        s => contains(s, 'predmeti.txt', unique) && contains(s, 'satnica.txt', subjects))
    ],
    quiz: {
      q: 'Datoteka sadrži tri retka redom Ana, Iva i Ana. Što ispisuje uniq ako prethodno ne pokreneš sort?',
      options: ['Ana i Iva, svaku jednom', 'Sva tri retka u početnom redoslijedu', 'Samo Iva'],
      answer: 1,
      why: 'Dvije pojave imena Ana razdvaja Iva. Sam `uniq` uklanja samo neposredno ponovljene retke.'
    }
  });

  const events = '08:00 INFO start\n08:03 WARN disk\n08:04 ERROR zapis\n08:07 INFO rad\n08:09 Error ispis';
  const errors = '08:04 ERROR zapis\n08:09 Error ispis';
  const app = 'Dnevnici/app.log';
  const archive = 'Dnevnici/Staro/stroj.log';
  const found = (s, r, names) => {
    if (!ran(r, 'find') || !r.args.includes('-name')) return false;
    const paths = clean(r.out).split('\n').filter(Boolean).map(p => resolved(s, p));
    return paths.length === names.length && names.every(name => paths.includes(at(name)));
  };
  const selects = (s, r, text) => ran(r, 'grep') && target(s, r, app) && clean(r.out) === text;
  LA.lessons.push({
    id: 'L08',
    title: 'Pretraživanje datoteka i sadržaja',
    intro: 'U školskom dnevniku rada pronađi zapise o pogreškama. Sačuvaj izvorne dnevnike i pripremi izdvojeni izvještaj.',
    theory: 'Dnevnik rada je datoteka u kojoj su zabilježeni događaji. U ovoj vježbi INFO označava obavijest, WARN upozorenje, a ERROR pogrešku.\nNaredba `find . -name "ime"` traži stavke po nazivu od trenutačne mape kroz sve podmape. Zvjezdica u obrascu `"*.log"` odgovara bilo kojem nizu znakova. Navodnici čuvaju obrazac kako bi ga protumačio `find`.\nNaredba `grep -F tekst datoteka` izdvaja retke koji sadrže doslovno zadani tekst. Opcija `-i` zanemaruje razliku velikih i malih slova. Preusmjeravanjem `>` možeš spremiti izdvojene retke u novu datoteku.',
    example: 'grep -F Linux pozdrav.txt',
    explain: 'Prikazuje se cijeli redak koji sadrži riječ Linux. Naredba `grep` pretražuje tekst u datoteci, dok `find` ovdje uspoređuje nazive.',
    setup(s) {
      put(s, 'Dnevnici');
      put(s, 'Dnevnici/Staro');
      put(s, app, events + '\n');
      put(s, archive, '07:00 ERROR staro mjerenje\n');
      put(s, 'Dnevnici/opis.txt', 'Dnevnik rada školske aplikacije.\n');
    },
    tasks: [
      task('Pronađi jednu datoteku pod nazivom `app.log` u osobnoj mapi ili njezinim podmapama naredbom `find`.', 'Započni s `find .`, zatim dodaj opciju `-name` i traženi naziv.', 'find . -name app.log',
        (s, r) => found(s, r, [app]) && r.args.includes('app.log')),
      task('Izdvoji redak upozorenja koji sadrži `WARN` u `Dnevnici/app.log`.', 'Upotrijebi `grep -F`, zatim navedi oznaku i putanju datoteke.', 'grep -F WARN Dnevnici/app.log',
        (s, r) => selects(s, r, '08:03 WARN disk')),
      task('Iz istog dnevnika ispiši sve retke s oznakom `error`, bez obzira na velika i mala slova.', 'Za pretraživanje oblika ERROR i Error dodaj opciju `-i` naredbi `grep`.', 'grep -i error Dnevnici/app.log',
        (s, r) => selects(s, r, errors)),
      task('Naredbom `find` pronađi sve datoteke čiji naziv završava na `.log`, uključujući stariji dnevnik u podmapi.', 'Za obrazac navedi `"*.log"`. Započni pretragu u osobnom direktoriju.', 'find . -name "*.log"',
        (s, r) => found(s, r, [app, archive])),
      task('U izvještaju je greškom završio i stari zapis. Izradi `izvjestaj.txt` u osobnoj mapi samo s redcima pogrešaka iz `app.log` u izvornom redoslijedu. Sačuvaj oba dnevnika.', 'Upotrijebi pretragu bez razlikovanja veličine slova samo na aktualnom dnevniku. Usmjeri ispis u `izvjestaj.txt`.', 'grep -i error Dnevnici/app.log > izvjestaj.txt',
        s => contains(s, 'izvjestaj.txt', errors) && contains(s, app, events) && contains(s, archive, '07:00 ERROR staro mjerenje'))
    ],
    quiz: {
      q: 'U mapi je nekoliko podmapa. Trebaš prvo pronaći biljeske.txt, a zatim u toj datoteci retke s riječju ispit. Koji je redoslijed?',
      options: ['Prvo grep po nazivu, zatim find po sadržaju.', 'Prvo sort, zatim wc -l.', 'Prvo find po nazivu, zatim grep po sadržaju.'],
      answer: 2,
      why: '`find` može pronaći putanju do datoteke. Tu putanju zatim predaješ naredbi `grep` kao izvor za pretraživanje redaka.'
    }
  });
})();
