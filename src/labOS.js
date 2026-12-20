/* Operacijski sustavi • blok-vježbe za dva školska sata. */
(() => {
  'use strict';
  const A = globalThis.LA;
  const task = (goal,hint,solution,check) => ({goal,hint,solution:[].concat(solution),check});
  const ok = (r,cmd) => r.code === 0 && r.cmd === cmd;
  const pathIs = (s,arg,path) => {
    try { return !!arg && A.path(s,arg) === path; } catch { return false; }
  };
  const names = (s,r,path) => r.args.some(a => pathIs(s,a,path));
  const file = (s,path) => s.fs[path]?.type === 'file' ? s.fs[path].text : undefined;

  const lab = '/srv/mjerenja', wed = lab+'/srijeda.txt', thu = lab+'/cetvrtak.txt';
  const team = ['ana','marko'];
  const members = s => s.groups.includes('mjerenja') &&
    team.every(user => s.users[user].groups.includes('projekt') && s.users[user].groups.includes('mjerenja')) &&
    Object.keys(s.users).every(user => team.includes(user) || !s.users[user].groups.includes('mjerenja'));
  const owned = (s,path,mode) => s.fs[path]?.owner === 'ucenik' && s.fs[path].group === 'mjerenja' && s.fs[path].mode === mode;
  const reading = (s,path,mode) => owned(s,path,mode) && file(s,path) === '21 C\n';
  const noAcl = (s,path) => Object.keys(s.fs[path]?.acl || {}).length === 0;
  const shared = s => members(s) && owned(s,lab,0o2750) && s.fs[lab].type === 'dir';
  const privateLab = s => shared(s) && noAcl(s,lab);
  const passage = s => shared(s) && s.fs[lab].acl?.['u:iva'] === 1 && A.perm(s,lab,'iva') === 1 &&
    team.every(user => A.perm(s,lab,user) === 5);
  const first = s => reading(s,wed,0o640) && noAcl(s,wed);
  const second = s => reading(s,thu,0o660) && noAcl(s,thu);
  const exception = (s,mask) => reading(s,wed,mask === 6 ? 0o660 : 0o640) &&
    s.fs[wed].acl?.['g:'] === 4 && s.fs[wed].acl['u:iva'] === 6 && s.fs[wed].acl['m:'] === mask &&
    team.every(user => A.perm(s,wed,user) === 4);
  const listing = (s,r,path) => {
    if (!ok(r,'ls')) return false;
    const prefix = A.mode(s.fs[path])+' 1 ucenik mjerenja ';
    const parentListed = names(s,r,lab) || (s.cwd === lab && r.args.every(arg => arg.startsWith('-')));
    return r.out.split('\n').some(line => line.startsWith(prefix) && (
      pathIs(s,line.split(' ').at(-1),path) ||
      (parentListed && path !== lab && line.endsWith(' '+path.slice(lab.length+1)))
    ));
  };
  const writeTest = (s,r,user,path,allowed) => r.cmd === 'test' && r.user === user && r.args[0] === '-w' &&
    r.args.length === 2 && pathIs(s,r.args[1],path) && r.code === (allowed ? 0 : 1) &&
    r.out === '' && A.can(s,path,2,user) === allowed;
  const denied = (s,r,path) => r.cmd === 'cat' && r.user === 'iva' && r.args.length === 1 &&
    names(s,r,path) && r.code === 1 && r.out.includes('Permission denied') && !A.can(s,path,4,'iva');

  A.workshops.push({
    id:'W1', subject:'OS', ref:'Grupe i dozvole', title:'Tko smije ispraviti mjerenje?',
    intro:'Ana i Marko vode dnevnik temperature. Smiju čitati rezultate za srijedu i uređivati rezultate za četvrtak. Iva treba ispraviti samo srijedu. Pripremi pristup za svakoga i provjeri ga iz njihove perspektive.',
    prerequisites:['OS08','OS09','OS10'], view:'users',
    setup(s){ A.put(s,lab,null,0o700); },
    phases:[
      {
        title:'Priprema · grupa mjeritelja', minutes:15,
        theory:'`groupadd` stvara grupu. `usermod -aG GRUPA IME` dodaje korisnika uz zadržavanje postojećih grupa. Članove provjeri s `getent group GRUPA`. Za administrativne promjene rabi `sudo`.\n`chgrp` postavlja grupu direktorija. U `chmod 2750` prva znamenka uključuje setgid pa nove datoteke nasljeđuju tu grupu. Vlasnik ima sva prava (7), grupa popis i prolazak (5), ostali nijedno (0). Popis prava direktorija daje `ls -ld`.',
        example:['getent group projekt','ls -ld /srv/mjerenja'],
        explain:'Ana i Marko već pripadaju grupi projekt. Direktorij trenutačno pripada računu i grupi ucenik. Usporedi ispis prije i poslije promjene.',
        tasks:[
          task('Stvori grupu `mjerenja`. Dodaj samo račune `ana` i `marko`, sačuvaj im članstvo u grupi `projekt` pa prikaži novi zapis naredbom `getent`.',
            'Pozovi usermod zasebno za svaku osobu. Bez -a zamijenio bi popis dodatnih grupa.',
            ['sudo groupadd mjerenja','sudo usermod -aG mjerenja ana','sudo usermod -aG mjerenja marko','getent group mjerenja'],
            (s,r) => members(s) && ok(r,'getent') && r.out.includes('mjerenja:')),
          task('Direktoriju `/srv/mjerenja` dodijeli grupu `mjerenja` i prava `2750`. Prikaži detalje samog direktorija. Pronađi znak `s` u pravima grupe.',
            'Prvo promijeni grupu. Za oba zahvata koristi sudo jer račun ucenik nije član nove grupe.',
            ['sudo chgrp mjerenja /srv/mjerenja','sudo chmod 2750 /srv/mjerenja','ls -ld /srv/mjerenja'],
            (s,r) => privateLab(s) && listing(s,r,lab))
        ]
      },
      {
        title:'Pokus A · maska 027', minutes:15,
        theory:'Kad `>` stvara običnu datoteku, polazi od prava `666`. Maska ljuske `umask` uklanja označena prava. U `027` znamenka 2 uklanja pisanje grupi, a 7 uklanja sva prava ostalima. Već postojeće datoteke zadržavaju prava.\n`sudo -u ana` pokreće jednu naredbu kao Ana. `test -w PUTANJA` provjerava može li taj račun pisati. Nema teksta na izlazu. Pročitaj status naredbe, 0 znači da, 1 znači ne.',
        example:['umask','umask 027','echo uzorak > proba.txt','ls -l proba.txt'],
        explain:'U osobnoj mapi vidiš `-rw-r-----`. Predvidi koji će se stupac u ispisu razlikovati u direktoriju sa setgid bitom.',
        tasks:[
          task('Postavi `umask 027`. Kao `ucenik` stvori `/srv/mjerenja/srijeda.txt` s retkom `21 C` i prikaži detalje datoteke.',
            'Koristi echo i > za novu datoteku. Ako već postoji s pogrešnim pravima, nakon postavljanja maske ponovno je stvori pod istim imenom.',
            ['umask 027','echo "21 C" > /srv/mjerenja/srijeda.txt','ls -l /srv/mjerenja/srijeda.txt'],
            (s,r) => privateLab(s) && s.umask === 0o027 && first(s) && listing(s,r,wed)),
          task('Kao `ana` provjeri pravo pisanja u `srijeda.txt` naredbom `test`. Očekuj status 1. Datoteku ostavi netaknutom.',
            'Nakon sudo -u ana slijedi test -w s punom putanjom.',
            'sudo -u ana test -w /srv/mjerenja/srijeda.txt',
            (s,r) => privateLab(s) && first(s) && A.can(s,wed,4,'ana') && writeTest(s,r,'ana',wed,false))
        ]
      },
      {
        title:'Pokus B · maska 007', minutes:15,
        theory:'Promijeni samo masku pri stvaranju. Zadrži istu grupu, direktorij, sadržaj i korisnika. U `007` nula na mjestu grupe ostavlja sva prava koja je program zatražio za grupu. Nova obična datoteka ni tada ne dobiva pravo izvršavanja.',
        example:['ls -l /srv/mjerenja/srijeda.txt'],
        explain:'Zabilježi prava za srijedu. U drugom uzorku usporedi ista tri znaka za grupu.',
        tasks:[
          task('Postavi `umask 007`. Stvori `/srv/mjerenja/cetvrtak.txt` s retkom `21 C`. Prikaži detalje obiju datoteka jednom naredbom.',
            'Nakon ls -l navedi obje putanje. Provjeri da se prava za srijedu nisu promijenila.',
            ['umask 007','echo "21 C" > /srv/mjerenja/cetvrtak.txt','ls -l /srv/mjerenja/srijeda.txt /srv/mjerenja/cetvrtak.txt'],
            (s,r) => privateLab(s) && s.umask === 0o007 && first(s) && second(s) && listing(s,r,wed) && listing(s,r,thu)),
          task('Kao `ana` ponovi provjeru pisanja za `cetvrtak.txt`. Usporedi status sa srijedom.',
            'Ponovi test -w na novoj putanji. Za pisanje u postojeću datoteku dostatan je prolazak kroz direktorij i pisanje u samu datoteku.',
            'sudo -u ana test -w /srv/mjerenja/cetvrtak.txt',
            (s,r) => privateLab(s) && first(s) && second(s) && writeTest(s,r,'ana',thu,true))
        ]
      },
      {
        title:'Samostalna primjena · iznimka za Ivu', minutes:25,
        theory:'Popis kontrole pristupa (ACL) daje posebno pravo pojedinom računu. `setfacl -m u:IME:rw- PUTANJA` dopušta čitanje i pisanje, a `getfacl` prikazuje zapise. Čitanje poznate datoteke zahtijeva i prolazak (`x`) kroz svaki direktorij na putu. Pravo `r` na direktoriju dopušta čitanje popisa imena.\nZa svaki odbijeni pristup odredi je li zapreka na putu ili na datoteci.',
        example:['getfacl /srv/mjerenja/srijeda.txt','getfacl /srv/mjerenja'],
        explain:'Prvi ispis opisuje datoteku, drugi direktorij. Iva nije član grupe mjerenja pa zasad za nju vrijedi redak `other`.',
        tasks:[
          task('Daj računu `iva` čitanje i pisanje putem ACL-a samo na `srijeda.txt`. Prikaži ACL te datoteke. Zasad ostavi direktorij kakav jest.',
            'Zapis za Ivu glasi u:iva:rw-. Potraži i redak group::r--.',
            ['setfacl -m u:iva:rw- /srv/mjerenja/srijeda.txt','getfacl /srv/mjerenja/srijeda.txt'],
            (s,r) => privateLab(s) && exception(s,6) && ok(r,'getfacl') && names(s,r,wed) && r.out.includes('user:iva:rw-')),
          task('Kao `iva` pokušaj pročitati `srijeda.txt` naredbom `cat`. Očekuj odbijen pristup unatoč zapisu za Ivu.',
            'Upotrijebi sudo -u iva cat. Prije same datoteke sustav provjerava prolazak kroz direktorij.',
            'sudo -u iva cat /srv/mjerenja/srijeda.txt',
            (s,r) => privateLab(s) && exception(s,6) && denied(s,r,wed)),
          task('Daj Ivi samo prolazak kroz `/srv/mjerenja` putem ACL-a. Kao `iva` s `test -w` potvrdi da sada smije ispraviti srijedu.',
            'Zapis u:iva:--x ide na direktorij. Provjeru pisanja usmjeri na datoteku.',
            ['setfacl -m u:iva:--x /srv/mjerenja','sudo -u iva test -w /srv/mjerenja/srijeda.txt'],
            (s,r) => passage(s) && exception(s,6) && writeTest(s,r,'iva',wed,true)),
          task('Kao `iva` pokušaj s `cat` pročitati `cetvrtak.txt`. Utvrdi zašto je ovaj pristup opet odbijen iako je prolazak dopušten.',
            'Zadrži prava direktorija. Iva nema zapis na drugoj datoteci niti pripada grupi mjerenja.',
            'sudo -u iva cat /srv/mjerenja/cetvrtak.txt',
            (s,r) => passage(s) && second(s) && denied(s,r,thu))
        ]
      },
      {
        title:'Dijagnostika · zapis postoji, pravo nedostaje', minutes:20,
        theory:'ACL maska ograničava prava imenovanih korisnika i grupa na postojećoj datoteci. Stvarna prava su presjek zapisa i maske. `setfacl -m m::r-- PUTANJA` postavlja tu granicu na čitanje. Kad je zapis širi, `getfacl` uz njega ispisuje `#effective`.\nUz prošireni ACL znak `+` u ispisu `ls -l` upozorava da položaj grupnih prava prikazuje masku. Za prava same grupe provjeri `group::`.',
        example:['ls -l /srv/mjerenja/srijeda.txt','getfacl /srv/mjerenja/srijeda.txt'],
        explain:'Usporedi `rw-` na položaju grupe s retkom `group::r--`. Ana i Marko još mogu samo čitati srijedu.',
        tasks:[
          task('Simuliraj kvar. Na `srijeda.txt` ograniči ACL masku na čitanje i prikaži ACL. Pronađi razliku između upisanih i stvarnih prava Ive.',
            'Promijeni m::, sačuvaj zapis u:iva:rw-. U ispisu potraži #effective:r--.',
            ['setfacl -m m::r-- /srv/mjerenja/srijeda.txt','getfacl /srv/mjerenja/srijeda.txt'],
            (s,r) => passage(s) && exception(s,4) && ok(r,'getfacl') && names(s,r,wed) &&
              r.out.includes('user:iva:rw-\t#effective:r--') && !A.can(s,wed,2,'iva')),
          task('Vrati Ivi mogućnost ispravka promjenom ACL maske. Kao `iva` potvrdi pravo pisanja u `srijeda.txt`. Ana i Marko moraju zadržati samo čitanje te datoteke.',
            'Vrati masku m::rw- na datoteci pa provjeri test -w kao Iva. Promjena umask ovdje ne djeluje.',
            ['setfacl -m m::rw- /srv/mjerenja/srijeda.txt','sudo -u iva test -w /srv/mjerenja/srijeda.txt'],
            (s,r) => passage(s) && exception(s,6) && writeTest(s,r,'iva',wed,true))
        ]
      }
    ],
    predict:{
      q:'Obje datoteke nastaju u istom direktoriju sa setgid bitom i početnim pravima 666. Kada će Ana smjeti pisati kao članica grupe?',
      options:['U oba slučaja zbog setgid bita.','Samo uz masku 007.','Samo uz masku 027.'], answer:1,
      why:'Obje datoteke dobivaju grupu mjerenja. Maska 027 uklanja grupno pisanje pa ostaje 640. Uz 007 ostaje 660.'
    },
    finish:{
      q:'Petar prolazi kroz sve direktorije. Na datoteci druge vlasnice ima zapis `user:petar:rw-` i masku `mask::r--`. Što može?',
      options:['Čitati i pisati.','Samo pisati.','Samo čitati.'], answer:2,
      why:'U zapisu i maski zajedničko je samo pravo čitanja. Maska ograničava i imenovane korisnike.'
    },
    verify:[
      {label:'Grupa mjerenja ima Anu i Marka. Direktorij ima 2750, a Iva samo prolazak.', check:passage},
      {label:'Oba mjerenja glase 21 C. Iva smije uređivati samo srijedu, a grupa čita srijedu i uređuje četvrtak.',
        check:s => exception(s,6) && second(s) && A.can(s,wed,6,'iva') && !A.can(s,thu,4,'iva') &&
          team.every(user => A.can(s,wed,4,user) && A.can(s,thu,6,user))}
    ]
  });

  const home = '/home/ucenik/', filter = home+'filtriraj.sh', save = home+'spremi.sh';
  const archive = home+'arhive/jutro.tar', restored = home+'povrat/', report = home+'izdvojeno.txt';
  const mon = '08:00 OK zvuk\n08:10 ERROR mikrofon\n08:20 OK slika\n';
  const tue = '09:00 ERROR projektor\n09:02 OK zvuk\n09:05 ERROR rasvjeta\n';
  const errors = '09:00 ERROR projektor\n09:05 ERROR rasvjeta\n';
  const newLog = '11:00 OK proba\n';
  const logs = (s,prefix) => file(s,prefix+'pon.log') === mon && file(s,prefix+'uto.log') === tue;
  const intact = s => {
    const rows = A.archiveContents(s,archive);
    return rows.length === 2 && rows.some(([k,v]) => k === 'pon.log' && v === mon) &&
      rows.some(([k,v]) => k === 'uto.log' && v === tue);
  };
  const script = (s,path,cmd) => {
    const body = file(s,path) || '';
    const lines = body.split('\n').filter(l => !/^\s*#/.test(l));
    return /^#!\s*\/bin\/bash\s*$/m.test(body.split('\n')[0]) &&
      lines.some(l => /\$(1|\{1\})/.test(l)) && lines.some(l => l.trimStart().startsWith(cmd+' '));
  };
  const executable = s => script(s,filter,'grep') && s.fs[filter].owner === 'ucenik' &&
    !(s.fs[filter].mode & 0o011) && A.can(s,filter,5,'ucenik');
  const called = (s,r,path,arg) => r.user === 'ucenik' && r.script?.path === path && !r.script.lint &&
    r.script.args.length === 1 && pathIs(s,r.script.args[0],arg);
  const filtered = (s,r,path,code=0) => called(s,r,filter,path) && r.code === code &&
    r.script.steps.some(step => step.cmd === 'grep' && step.code === code && step.args.includes('ERROR') &&
      names(s,step,path));
  const direct = (s,r) => executable(s) && pathIs(s,r.cmd,filter);
  const monday = (s,r) => filtered(s,r,home+'pon.log') && r.out === '08:10 ERROR mikrofon\n';
  const directCall = './filtriraj.sh pon.log';
  const writeScript = (name,...lines) => ['#!/bin/bash',...lines].map((line,i) =>
    "echo '"+line+"' "+(i ? '>>' : '>')+' '+name);

  A.workshops.push({
    id:'W2', subject:'OS', ref:'Skripte i arhive', title:'Gdje su nestale prijave kvarova?',
    intro:'Tehnička ekipa priprema školsku predstavu. Napiši Bash skriptu za izdvajanje kvarova iz dnevnika. Prije nove probe arhiviraj izvornike i provjeri možeš li naknadno pronaći stare prijave bez gubitka novih zapisa.',
    prerequisites:['OS09','OS11','OS12'], view:'files',
    setup(s){ A.put(s,home+'pon.log',mon); A.put(s,home+'uto.log',tue); },
    phases:[
      {
        title:'Priprema · jedan filtar za dva dana', minutes:15,
        theory:'Radi iz osobnog direktorija `~`. `grep -F ERROR DATOTEKA` ispisuje retke koji sadrže doslovan tekst ERROR. U skripti `$1` predstavlja prvi argument poziva. Naredba `ulaz="$1"` pamti ga u varijabli, a `"$ulaz"` čita vrijednost. Dvostruki navodnici čuvaju putanju kao jednu cjelinu.\nPrvi redak `#!/bin/bash` bira tumač za izravan poziv. Upiši retke u `nano` ili ih spremi pomoću `echo`. Jednostruki navodnici oko retka čuvaju znak `$` do izvođenja skripte. `bash -n` provjerava podržanu sintaksu bez izvođenja.',
        example:["echo '#!/bin/bash' > prikaz.sh","echo 'ulaz=\"$1\"' >> prikaz.sh","echo 'cat \"$ulaz\"' >> prikaz.sh",'bash prikaz.sh pon.log'],
        explain:'Znak `>` započinje datoteku, `>>` dodaje redak. Pri pozivu Bash zamjenjuje `$1` imenom pon.log. Umjesto svih redaka trebat će ti samo oni s oznakom ERROR.',
        tasks:[
          task('Izradi direktorije `arhive` i `povrat` u `~`. Naredbom `cat` ispiši `pon.log` pa `uto.log` zajedno. Prebroji kvarove za svaki dan.',
            'Naredbama mkdir i cat možeš predati više imena odjednom.',
            ['mkdir -p arhive povrat','cat pon.log uto.log'],
            (s,r) => ok(r,'cat') && r.out === mon+tue && names(s,r,home+'pon.log') && names(s,r,home+'uto.log') &&
              ['arhive','povrat'].every(d => s.fs[home+d]?.type === 'dir')),
          task('Napiši `filtriraj.sh` s početkom `#!/bin/bash`. Pomoću `grep` izdvoji retke ERROR iz putanje zadane prvim argumentom. Zadrži datoteku bez prava izvršavanja i provjeri je s `bash -n`.',
            'Prilagodi primjer. Nakon dodjele ulaz="$1" neka slijedi grep -F ERROR "$ulaz". Za unos možeš otvoriti nano filtriraj.sh.',
            [...writeScript('filtriraj.sh','ulaz="$1"','grep -F ERROR "$ulaz"'),'bash -n filtriraj.sh'],
            (s,r) => ok(r,'bash') && r.script?.path === filter && r.script.lint && script(s,filter,'grep') &&
              file(s,filter).includes('ERROR') && !A.can(s,filter,1,'ucenik'))
        ]
      },
      {
        title:'Pokus A · skripta bez prava izvršavanja', minutes:15,
        theory:'U pozivu `bash ime.sh` Bash otvara skriptu kao tekst za čitanje. Poziv `./ime.sh` traži pokretanje same datoteke iz trenutačnog direktorija. Pravo izvršavanja označava `x`. Usporedi ispis i status `$?` za oba načina pokretanja.',
        example:['ls -l filtriraj.sh','cat filtriraj.sh'],
        explain:'Provjeri početni redak i potraži `x` među prva tri prava, koja pripadaju vlasniku.',
        tasks:[
          task('Bez mijenjanja prava pozovi `bash` sa skriptom `filtriraj.sh` i dnevnikom `pon.log`. Očekuje se samo prijava za mikrofon.',
            'Prvi argument nakon imena skripte postaje $1. Ne preusmjeravaj ispis.',
            'bash filtriraj.sh pon.log',
            (s,r) => ok(r,'bash') && !A.can(s,filter,1,'ucenik') && monday(s,r)),
          task('S istim argumentom `pon.log` pokušaj izravno pokrenuti skriptu bez promjene prava. Zabilježi poruku i status.',
            'Ispred imena skripte napiši ./. Status 126 ovdje znači da je datoteka pronađena, ali izvođenje nije dopušteno.',
            directCall,
            (s,r) => r.user === 'ucenik' && pathIs(s,r.cmd,filter) && r.args.length === 1 &&
              names(s,r,home+'pon.log') && r.code === 126 && r.out.includes('Permission denied') &&
              script(s,filter,'grep') && !A.can(s,filter,1,'ucenik'))
        ]
      },
      {
        title:'Pokus B · vlasnik dobiva pravo izvršavanja', minutes:15,
        theory:'`chmod u+x` dodaje vlasniku mogućnost izvršavanja i čuva ostala prava. Ponovi isti izravni poziv iz pokusa A. Potom promijeni samo argument da provjeriš obrađuje li skripta i drugi dnevnik.',
        example:['grep -F ERROR pon.log'],
        explain:'Ovaj ručni upit daje očekivani rezultat za ponedjeljak. Isti se redak mora pojaviti i pri izravnom pokretanju.',
        tasks:[
          task('Dodaj pravo izvršavanja na `filtriraj.sh` samo vlasniku. Ponovi izravni poziv s `pon.log` i usporedi ga s pokusom A.',
            'Nakon chmod u+x ponovi prethodnu naredbu s prefiksom ./ i istim argumentom.',
            ['chmod u+x filtriraj.sh',directCall],
            (s,r) => direct(s,r) && monday(s,r)),
          task('Izravno pokreni isti filtar za `uto.log` i preusmjeri samo izdvojene retke u `izdvojeno.txt`.',
            'Na kraj poziva dodaj > i naziv izlazne datoteke. Sačuvaj oba dnevnika.',
            './filtriraj.sh uto.log > izdvojeno.txt',
            (s,r) => direct(s,r) && filtered(s,r,home+'uto.log') && r.redirect === report && file(s,report) === errors)
        ]
      },
      {
        title:'Samostalna primjena · sačuvaj jutarnju probu', minutes:25,
        theory:'`tar -cf ARHIVA IZVORI` sprema više datoteka u jednu arhivu. Opcija `-tf` prikazuje imena bez povrata. `tar -xf ARHIVA -C DIREKTORIJ` raspakirava u postojeći direktorij. Tako možeš vratiti staru verziju uz radnu.\nU drugoj skripti prvi argument neka bude naziv izlazne arhive. Za izvore upotrijebi relativna imena obaju dnevnika. U simulatoru tar sprema nazive i sadržaj u vlastitom formatu.',
        example:['tar -cf proba.tar izdvojeno.txt','tar -tf proba.tar'],
        explain:'Popis otkriva koje je ime spremljeno. Tek nakon povrata moći ćeš provjeriti sadržaj.',
        tasks:[
          task('Napiši `spremi.sh` s početkom `#!/bin/bash`. Neka `tar` arhivira `pon.log` i `uto.log` u arhivu zadanu prvim argumentom. Pokreni skriptu putem Basha za `arhive/jutro.tar`.',
            'U skripti iza tar -cf stavi "$1", zatim imena dnevnika. Ne dodaj izdvojeno.txt.',
            [...writeScript('spremi.sh','tar -cf "$1" pon.log uto.log'),'bash spremi.sh arhive/jutro.tar'],
            (s,r) => ok(r,'bash') && called(s,r,save,archive) && script(s,save,'tar') && intact(s) &&
              r.script.steps.some(step => step.cmd === 'tar' && step.args[0].includes('c') && pathIs(s,step.args[1],archive))),
          task('Prikaži popis datoteka u `arhive/jutro.tar` bez raspakiravanja. Provjeri jesu li oba jutarnja dnevnika uključena.',
            'Uz tar upotrijebi opciju -tf. Usporedi popis s imenima iz pripreme.',
            'tar -tf arhive/jutro.tar',
            (s,r) => ok(r,'tar') && r.args[0].includes('t') && pathIs(s,r.args[1],archive) &&
              intact(s) && r.out.includes('pon.log') && r.out.includes('uto.log')),
          task('Simuliraj početak nove probe. Zamijeni sadržaj radnog `uto.log` jedinim retkom `11:00 OK proba` pa ga prikaži naredbom `cat`.',
            'Upotrijebi > umjesto >>. Očuvaj jutarnju arhivu.',
            ['echo "11:00 OK proba" > uto.log','cat uto.log'],
            (s,r) => ok(r,'cat') && names(s,r,home+'uto.log') && r.out === newLog &&
              file(s,home+'uto.log') === newLog && intact(s)),
          task('Vrati oba jutarnja dnevnika iz `arhive/jutro.tar` u `povrat`. Sačuvaj novi radni zapis iz 11 sati.',
            'Iza arhive dodaj -C povrat. Bez toga prepisao bi radne dnevnike.',
            'tar -xf arhive/jutro.tar -C povrat',
            (s,r) => ok(r,'tar') && r.args[0].includes('x') && s.extracted?.archive === archive &&
              s.extracted.target === home+'povrat' && logs(s,restored) && file(s,home+'uto.log') === newLog)
        ]
      },
      {
        title:'Dijagnostika · prazan ispis', minutes:20,
        theory:'Ako `grep` pronađe traženi tekst, vraća 0. Ako je datoteka pročitana bez podudaranja, vraća 1. Bash prenosi status posljednje naredbe u skripti. Usporedi status, putanju i ispis prije nego zaključiš da su prijave izgubljene.',
        example:['cat uto.log povrat/uto.log'],
        explain:'Dvije istoimene datoteke sadrže zapise iz različitih termina. Provjeri ih istom skriptom.',
        tasks:[
          task('Izravno pokreni `filtriraj.sh` za radni `uto.log`. Potvrdi prazan ispis sa statusom 1.',
            'Radna verzija sadrži samo redak OK. Ostavi izlaz na terminalu.',
            './filtriraj.sh uto.log',
            (s,r) => direct(s,r) && filtered(s,r,home+'uto.log',1) && file(s,home+'uto.log') === newLog &&
              !r.redirect && r.out === ''),
          task('Sada izravno pokreni istu skriptu nad vraćenim dnevnikom za utorak. Usporedi prijave s `izdvojeno.txt`. Očekuj projektor i rasvjetu.',
            'Prvi argument mora voditi u direktorij povrat. Ispis ostavi na terminalu.',
            './filtriraj.sh povrat/uto.log',
            (s,r) => direct(s,r) && filtered(s,r,restored+'uto.log') && r.out === errors && r.out === file(s,report))
        ]
      }
    ],
    predict:{
      q:'Skripta ima ispravan početni redak i pravo čitanja. Što se mijenja kada vlasnik doda x?',
      options:['Izravan poziv sada radi, poziv putem bash radio je i prije.','Tek sada oba načina rade.','Ništa, dovoljan je prvi redak.'], answer:0,
      why:'Bash može pročitati skriptu kao tekst. Izravno pokretanje zahtijeva i pravo izvršavanja.'
    },
    finish:{
      q:'Nakon nove probe radni dnevnik sadrži važne zapise. Trebaš provjeriti i staru verziju istog imena. Što ćeš učiniti?',
      options:['Pokrenuti tar -cf s imenom postojeće arhive.','Raspakirati s -C u prazan direktorij i proslijediti filtru putanju do stare verzije.','Raspakirati preko radnog dnevnika.'], answer:1,
      why:'Odvojeni direktorij čuva obje verzije. Ponovno stvaranje arhive zamijenilo bi njezin sadržaj.'
    },
    verify:[
      {label:'Arhiva jutro.tar i direktorij povrat sadrže izvorna dva dnevnika.', check:s => intact(s) && logs(s,restored)},
      {label:'Radni uto.log čuva zapis u 11 sati, izdvojeno.txt obje jutarnje prijave, a filtriraj.sh smije pokretati samo vlasnik.',
        check:s => file(s,home+'uto.log') === newLog && file(s,report) === errors && executable(s)}
    ]
  });
})();
