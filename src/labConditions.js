/* W15 · Razdvoji provjeru sintakse, tip putanje i pravo čitanja. */
(() => {
  'use strict';
  const A = globalThis.LA;
  const home = '/home/ucenik/', script = 'najava.sh', first = 'Prva noc.txt';
  const mars = 'Mars.txt', moon = 'Mjesec.txt', folder = 'planovi', missing = 'Saturn.txt';
  const start = 'Petak u 20 h na terasi.\n';
  const second = 'Mars promatramo u subotu u 21 h.\n';
  const last = 'Mjesec promatramo u srijedu u 19 h.\n';
  const fallback = 'Zadaj datoteku\n';
  const rows = ['plan="$1"', 'if test -r "$plan"', 'then', '  cat "$plan"', 'else', '  echo "Zadaj datoteku"', 'fi'];
  const original = rows.join('\n') + '\n';
  const fix = rows.map((row,i) => "echo '" + row.replace('-r ', '-f ') + "' " + (i ? '>>' : '>') + ' ' + script);
  const task = (goal,hint,solution,check) => ({goal,hint,solution:Array.isArray(solution) ? solution : [solution],check});
  const text = (s,name) => s.fs[home+name]?.type === 'file' && A.can(s,home+name,4,'ucenik') ?
    s.fs[home+name].text : undefined;
  const same = (s,arg,name) => !!arg && A.path(s,arg) === home+name;
  const simple = (r,cmd) => r.cmd === cmd && r.user === 'ucenik' && r.pipeline?.length === 1;
  const before = s => text(s,script) === original && text(s,first) === start &&
    s.fs[home+folder]?.type === 'dir' && A.can(s,home+folder,4,'ucenik');
  const tested = name => (s,r) => before(s) && simple(r,'test') && !r.redirect && r.code === 0 &&
    r.args.length === 2 && r.args[0] === '-r' && same(s,r.args[1],name);
  const linted = r => simple(r,'bash') && r.code === 0 && !r.redirect &&
    r.script?.path === home+script && r.script.lint && r.script.steps.length === 0;

  // Inspect the commands actually run in the selected branch, not just displayed text.
  function ran(s,r,flag,name,contents,output) {
    const read = contents !== null;
    const expected = read ? contents : fallback;
    if (!simple(r,'bash') || r.code !== 0 || r.script?.path !== home+script || r.script.lint ||
        r.script.args.length !== 1 || !same(s,r.script.args[0],name) || r.script.steps.length !== 2) return false;
    const [condition,action] = r.script.steps;
    if (condition.cmd !== 'test' || condition.args[0] !== flag || !same(s,condition.args[1],name) ||
        condition.code !== (read ? 0 : 1) || action.code !== 0) return false;
    if (read ? action.cmd !== 'cat' || action.args.length !== 1 || !same(s,action.args[0],name) ||
        text(s,name) !== contents : action.cmd !== 'echo') return false;
    return output ? r.redirect === home+output && text(s,output) === expected :
      !r.redirect && r.out === expected;
  }
  // Errors thrown by cat abort the transaction. The shell still records the
  // resolved outer command, arguments, error status, line number and path.
  function failure(s,r,name,message) {
    return simple(r,'bash') && r.args.length === 2 && same(s,r.args[0],script) &&
      same(s,r.args[1],name) && r.code === 1 && /^bash: redak \d+: /.test(r.out) &&
      r.out.includes(home+name+': '+message) && A.parseScriptLine(s,r.line).length === 1;
  }

  // Isolated cases use different names and contents, including a space.
  // Never run a student's script on the live disk to award verification points.
  function repaired(s) {
    const source = text(s,script);
    if (!source) return false;
    // The simulator keeps unquoted expansions together. Check both executed
    // rows against the source, preserving blank lines and comment row numbers.
    const lines = source.split('\n').map(line => line.split('#')[0].trim());
    const key = lines.find(Boolean)?.match(/^([A-Za-z_]\w*)="\$(?:1|\{1\})"$/)?.[1];
    if (!key) return false;
    const quoted = ({line}) => lines[line-1].includes('"$'+key+'"') ||
      lines[line-1].includes('"${'+key+'}"');
    const probe = A.create();
    A.put(probe,script,source);
    A.put(probe,'Novi plan','Promatranje u 22 h.\n');
    const read = A.run(probe,'bash najava.sh "Novi plan"');
    return ran(probe,read,'-f','Novi plan','Promatranje u 22 h.\n') && read.script.steps.every(quoted) &&
      ran(probe,A.run(probe,'bash najava.sh Dokumenti'),'-f','Dokumenti',null) &&
      ran(probe,A.run(probe,'bash najava.sh nepoznato'),'-f','nepoznato',null);
  }
  function delivered(s) {
    const item = s.fs[home+moon];
    return item?.owner === 'ucenik' && item.mode === 0o600 && !Object.keys(item.acl).length &&
      text(s,moon) === last && text(s,mars) === second && text(s,'subota.txt') === second &&
      text(s,'uputa.txt') === fallback && text(s,'srijeda.txt') === last;
  }

  A.workshops.push({
    id:'W15', subject:'OS', ref:'Uvjeti u Bashu', title:'Zašto nema najave promatranja?',
    intro:'Astronomska skupina priprema najave za školsku oglasnu ploču. Skripta prolazi provjeru sintakse, ali ponekad umjesto najave javlja pogrešku. Otkrij koji ulazi stvaraju problem i popravi uvjet.',
    prerequisites:['L06','L07','OS09','OS11'], view:'files',
    setup(s) {
      A.put(s,script,original);
      A.put(s,first,start);
      A.put(s,folder);
      A.put(s,mars,second);
      A.put(s,moon,last,0o200);
      A.put(s,'vrsta.sh','ulaz="$1"\nif test -d "$ulaz"\nthen\n  echo "Direktorij"\nelse\n  echo "Druga putanja"\nfi\n');
    },
    phases:[
      {
        title:'Priprema · pročitaj odluku u skripti', minutes:15,
        theory:'Radi iz osobnog direktorija `~` kao `ucenik`. Skripta je datoteka s naredbama. U pozivu `bash vrsta.sh Dokumenti` prvi argument skripte je `Dokumenti`. Dodjela `ulaz="$1"` pamti ga u varijabli `ulaz`. Izraz `"$ulaz"` čita vrijednost. Dvostruki navodnici čuvaju ime s razmacima kao jednu cjelinu.\n`test -d PUTANJA` provjerava je li putanja direktorij, a `test -r PUTANJA` pravo čitanja. `if` prema statusu provjere bira skup naredbi, odnosno granu. Status 0 vodi u `then`, a neuspjela provjera u `else`. Završetak je `fi`.\n`cat -n` prikazuje tekst s brojevima redaka. `bash -n` provjerava podržanu sintaksu, odnosno raspored i zapis naredbi, bez izvođenja.',
        example:['cat -n vrsta.sh','bash -n vrsta.sh','bash vrsta.sh Dokumenti'],
        explain:'Primjer prvo pokazuje retke skripte. Provjera nema ispisa i završava statusom 0. Tek posljednji poziv ispisuje `Direktorij` jer je uvjet `-d` ispunjen.',
        tasks:[
          task('Prikaži `najava.sh` naredbom `cat` s brojevima redaka. Pronađi dodjelu, uvjet i naredbu koja čita plan.',
            'Dodaj opciju `-n` prije imena skripte.',
            'cat -n najava.sh',(s,r) => before(s) && simple(r,'cat') && !r.redirect && r.code === 0 &&
              r.args.some(a => same(s,a,script)) && r.out === rows.map((row,i) => (i+1)+'\t'+row+'\n').join('')),
          task('Provjeri sintaksu izvorne skripte `najava.sh` bez izvođenja. Pogledaj status `$?`.',
            'Pozovi Bash s opcijom za provjeru. Isti znak `-n` uz `cat` služi drugoj svrsi.',
            'bash -n najava.sh',(s,r) => before(s) && linted(r))
        ]
      },
      {
        title:'Pokus A · čitljiva datoteka', minutes:15,
        theory:'Naredba `test` radi i samostalno. Nema ispisa pa status `$?` pogledaj odmah nakon provjere. Za `test -r` status 0 znači da je čitanje dopušteno, a 1 da uvjet nije ispunjen.\nU `najava.sh` uvjet bira između `cat` za čitanje sadržaja i `echo` za ispis upute. Naziv `Prva noc.txt` sadrži razmak pa ga u oba poziva stavi u dvostruke navodnike.',
        example:['test -r pozdrav.txt','bash vrsta.sh pozdrav.txt'],
        explain:'Datoteku `pozdrav.txt` možeš čitati. Skripta `vrsta.sh` ipak bira `else` jer ona provjerava je li ulaz direktorij. U pokusu obrati pozornost na opciju u skripti `najava.sh`.',
        tasks:[
          task('Samostalnom naredbom `test` provjeri pravo čitanja za `Prva noc.txt`. Sačuvaj izvorni plan i skriptu.',
            'Opcija za čitanje je `-r`. Cijeli naziv datoteke treba biti jedan argument.',
            'test -r "Prva noc.txt"',tested(first)),
          task('Pokreni putem Basha neizmijenjenu `najava.sh` s argumentom `Prva noc.txt`. Neka najava za petak ostane na zaslonu.',
            'Ukloni `-n` iz poziva za provjeru sintakse i iza skripte dodaj naziv plana u navodnicima.',
            'bash najava.sh "Prva noc.txt"',(s,r) => before(s) && ran(s,r,'-r',first,start))
        ]
      },
      {
        title:'Pokus B · čitljiv direktorij', minutes:15,
        theory:'Ostavi račun i skriptu kakvi su bili u pokusu A. Promijeni samo ulaz u `planovi`. Opcije `ls -ld` prikazuju podatke o samom direktoriju. Na početku prikaza `d` označava direktorij, a pravo `r` dopušta čitanje popisa imena u njemu.\nAko Bash javi pogrešku s brojem retka, pronađi tu naredbu na ispisu `cat -n` i usporedi njezinu namjenu s vrstom ulaza.',
        example:['ls -ld Dokumenti','bash vrsta.sh Dokumenti'],
        explain:'Prvi znak je `d` i ogledna skripta potvrđuje da je ulaz direktorij. Promotri što će s takvim ulazom pokušati naredba koju je odabrala tvoja skripta.',
        tasks:[
          task('Provjeri pravo čitanja direktorija `planovi` istom samostalnom provjerom kao u pokusu A. Usporedi statuse.',
            'Zadrži `-r` kako bi usporedba bila valjana.',
            'test -r planovi',tested(folder)),
          task('Pokreni još neizmijenjenu `najava.sh` putem Basha s argumentom `planovi`. Očekuje se pogreška. Pronađi broj retka i usporedi ga s izvornim tekstom.',
            'Neka Bash izvede skriptu. Potraži poruku `Is a directory` koja znači da je odabran direktorij.',
            'bash najava.sh planovi',(s,r) => before(s) && failure(s,r,folder,'Is a directory'))
        ]
      },
      {
        title:'Samostalna primjena · popravi uvjet', minutes:25,
        theory:'`test -f PUTANJA` provjerava označava li putanja običnu datoteku. Za direktorij ili putanju koja ne postoji vraća 1. U grani `else` tada želimo ispisati `Zadaj datoteku`. Uspješan `echo` završava statusom 0 i kad uvjet nije ispunjen.\nU `nano najava.sh` uredi samo uvjet, spremi i zatvori uređivač. Postupak nudi i obnovu skripte redak po redak. U `echo` jednostruki navodnici čuvaju znak `$` do izvođenja skripte. Znak `>` piše ispočetka, a `>>` dodaje redak na kraj. Ispis skripte također možeš usmjeriti u datoteku.',
        example:['test -f pozdrav.txt','bash vrsta.sh pozdrav.txt > pokus.txt','cat pokus.txt'],
        explain:'Provjera obične datoteke uspijeva. Skripta `vrsta.sh` provjerava direktorij pa je u `pokus.txt` spremila poruku `Druga putanja`. Ispis možeš pročitati naredbom `cat`.',
        tasks:[
          task('U `najava.sh` zamijeni provjeru čitljivosti provjerom obične datoteke. Zadrži varijablu, navodnike i obje grane. Spremi pa provjeri sintaksu pomoću `bash -n`.',
            'Upiši `nano najava.sh`. U drugom retku zamijeni `-r` s `-f`. Spremi, zatvori i pokreni provjeru u terminalu.',
            [...fix,'bash -n najava.sh'],(s,r) => linted(r) && repaired(s)),
          task('Ponovi poziv iz pokusa B za `planovi`. Ovaj put na zaslonu očekuj uputu `Zadaj datoteku` i status 0.',
            'Pokreni ispravljenu skriptu bez opcije za provjeru sintakse.',
            'bash najava.sh planovi',(s,r) => s.fs[home+folder]?.type === 'dir' &&
              ran(s,r,'-f',folder,null) && repaired(s)),
          task('Proslijedi `Mars.txt` ispravljenoj skripti i preusmjeri njezin ispis u `subota.txt`. Zadrži izvorni plan.',
            'Iza naziva skripte upiši argument pa `>` i naziv izlazne datoteke.',
            'bash najava.sh Mars.txt > subota.txt',(s,r) => ran(s,r,'-f',mars,second,'subota.txt') && repaired(s)),
          task('Plan `Saturn.txt` još ne postoji. Pozovi istu skriptu s tim argumentom i spremi uputu iz grane `else` u `uputa.txt`.',
            'Nema potrebe stvarati ulaz. Preusmjeri samo ispis skripte.',
            'bash najava.sh Saturn.txt > uputa.txt',(s,r) => !s.fs[home+missing] &&
              ran(s,r,'-f',missing,null,'uputa.txt') && repaired(s))
        ]
      },
      {
        title:'Dijagnostika · obična datoteka bez prava čitanja', minutes:20,
        theory:'Uvjet `-f` utvrđuje tip datoteke. Kada `cat` pokuša otvoriti tu datoteku, sustav provjerava smije li je korisnik čitati. Poruka `Permission denied` znači da je pristup odbijen. Pomoću `ls -l` pročitaj prava. Prva tri znaka nakon oznake tipa pripadaju vlasniku, sljedeća tri grupi i zadnja tri ostalima.\nZa vlastitu datoteku `chmod u+r IME` dodaje čitanje vlasniku i čuva ostala prava. U ovoj vježbi smiješ popraviti prava na vlastitom planu za srijedu. Zadrži ispravljenu skriptu i sve planove.',
        example:['touch uzorak.txt','chmod 200 uzorak.txt','ls -l uzorak.txt','chmod u+r uzorak.txt','ls -l uzorak.txt'],
        explain:'Prvo se vidi `--w-------`. Nakon promjene vidi se `-rw-------`, brojčano `600`. Samo vlasnik može čitati i pisati. Provjeri kako to utječe na izvršavanje skripte.',
        tasks:[
          task('Bez promjene prava pokreni ispravljenu skriptu putem Basha za `Mjesec.txt`. Očekuje se odbijen pristup. Koja naredba javlja pogrešku?',
            'Pogledaj `ls -l Mjesec.txt`. Zatim pozovi `bash najava.sh` s nazivom plana i prouči broj retka.',
            'bash najava.sh Mjesec.txt',(s,r) => failure(s,r,moon,'Permission denied') &&
              s.fs[home+moon]?.mode === 0o200 && s.fs[home+moon].owner === 'ucenik' &&
              s.fs[home+moon].text === last && !A.can(s,home+moon,4,'ucenik') && repaired(s)),
          task('Dodaj samo vlasniku `Mjesec.txt` pravo čitanja uz zadržavanje pisanja. Ponovi poziv skripte i spremi njezin ispis u `srijeda.txt`.',
            'Opcija `u+r` čuva pravo pisanja. Na kraj poziva dodaj `> srijeda.txt`.',
            ['chmod u+r Mjesec.txt','bash najava.sh Mjesec.txt > srijeda.txt'],
            (s,r) => ran(s,r,'-f',moon,last,'srijeda.txt') && s.fs[home+moon].mode === 0o600 &&
              s.fs[home+moon].owner === 'ucenik' && repaired(s))
        ]
      }
    ],
    predict:{
      q:'Što će izvorna skripta s uvjetom `test -r` učiniti s čitljivom datotekom pa s čitljivim direktorijem?',
      options:['Ispisat će sadržaj datoteke pa uputu iz grane `else`.',
        'U oba slučaja pozvat će `cat`. Drugi poziv javit će pogrešku.',
        'Provjera sintakse spriječit će drugi poziv.'],
      answer:1,
      why:'Obje provjere `-r` vraćaju 0 pa skripta dvaput bira `then`. Čitanje popisa imena u direktoriju razlikuje se od čitanja teksta datoteke. Zato `cat` u pokusu B javlja pogrešku.'
    },
    finish:{
      q:'Skripta za školski vrt provjerava `test -f` pa čita sadržaj naredbom `cat`. `bash -n` prolazi. Nova obična datoteka postoji, ali vlasnik joj je uklonio pravo čitanja za sebe. Što očekuješ kad je vlasnik kao običan korisnik proslijedi skripti?',
      options:['Grana `else` ispisat će uputu jer provjera `-f` uključuje pravo čitanja.',
        'Provjera sintakse jamči da će vlasnik pročitati sadržaj.',
        'Uvjet će biti ispunjen, a `cat` će pri izvršavanju javiti da je pristup odbijen.'],
      answer:2,
      why:'`bash -n` provjerava zapis skripte. `test -f` potvrđuje da je ulaz obična datoteka. Za čitanje sadržaja treba i pravo `r`.'
    },
    verify:[
      {label:'U najava.sh provjera -f koristi varijablu prvog argumenta. Skripta čita novu datoteku i daje uputu za direktorij ili nepostojeći plan.',check:repaired},
      {label:'subota.txt i srijeda.txt odgovaraju izvornim planovima, uputa.txt sadrži Zadaj datoteku, a Mjesec.txt ima prava 600 bez dodatnih zapisa.',check:delivered}
    ]
  });
})();
