/* Redakcija školskih novina · usporedba prava nad sadržajem i imenom. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const office='/srv/novine', sample=office+'/proba.txt', moved=office+'/oglas.txt';
  const issue='/srv/izdanje', cover=issue+'/broj.txt', lead=issue+'/uvod.txt', extra=issue+'/nova.txt';
  const draft='Probni oglas.\n', title='Školske novine, broj 4.\n', text='U petak otvaramo izložbu.\n';
  const file=(s,path,group,body)=>{
    const node=s.fs[path];
    return node?.type==='file' && node.owner==='ana' && node.group===group &&
      node.mode===0o640 && !Object.keys(node.acl).length && node.text===body;
  };
  const directory=(s,path,group,mode)=>{
    const node=s.fs[path];
    return node?.type==='dir' && node.owner==='ana' && node.group===group &&
      node.mode===mode && !Object.keys(node.acl).length && A.can(s,path,7,'ana');
  };
  const onlyMembers=(s,group,names)=>names.every(name=>s.users[name]?.groups.includes(group)) &&
    Object.keys(s.users).every(name=>!s.users[name].groups.includes(group)||names.includes(name));
  const editorial=(s,mode=0o750,path=sample)=>directory(s,office,'projekt',mode) &&
    onlyMembers(s,'projekt',['ana','marko']) && !s.users.marko.groups.includes('sudo') &&
    file(s,path,'projekt',draft) && !s.fs[path===sample?moved:sample] &&
    A.can(s,path,4,'marko') && !A.can(s,path,2,'marko') && !A.can(s,'/srv',2,'marko');
  const account=s=>s.users.nina?.groups.length===1 && onlyMembers(s,'nina',['nina']) &&
    s.users.nina.home==='/home/nina' && s.fs['/home/nina']?.type==='dir' &&
    s.fs['/home/nina'].owner==='nina' && A.can(s,'/home/nina',7,'nina') &&
    !A.can(s,'/srv',2,'nina') && !A.can(s,office,1,'nina');
  const opened=s=>account(s) && directory(s,issue,'nina',0o750) && A.can(s,issue,5,'nina') &&
    !A.can(s,issue,2,'nina') && !s.fs[extra];
  const first=s=>opened(s) && file(s,cover,'nina',title) && A.can(s,cover,4,'nina') && !A.can(s,cover,2,'nina');
  const second=s=>first(s) && file(s,lead,'nina',text) && A.can(s,lead,4,'nina') && !A.can(s,lead,2,'nina');
  const pathIs=(s,arg,path)=>!!arg && A.path(s,arg)===path;
  const action=(r,user,cmd,code=0)=>r.cmd===cmd && r.user===user && r.code===code;
  const single=(s,r,path)=>r.args.length===1 && pathIs(s,r.args[0],path);
  const identity=(s,r,name)=>action(r,name,'id') && r.out.startsWith('uid='+s.users[name].uid+'('+name+') ') && r.out.includes(' groups=');
  const listing=(s,r,path)=>r.args.some(a=>pathIs(s,a,path)) &&
    r.out.split('\n').some(row=>row.startsWith(A.mode(s.fs[path])+' 1 ana projekt ') && pathIs(s,row.split(' ').at(-1),path));
  const noWrite=(s,r)=>action(r,'marko','test',1) && r.args.length===2 &&
    r.args[0]==='-w' && pathIs(s,r.args[1],sample) && r.out==='';
  const rename=(s,r,code)=>action(r,'marko','mv',code) && r.args.length===2 &&
    pathIs(s,r.args[0],sample) && pathIs(s,r.args[1],moved);
  const refused=(r,path)=>r.out.startsWith(path+': Permission denied') && !/[<>]/.test(r.line);
  const writeTest='sudo -u marko test -w '+sample;
  const changeName='sudo -u marko mv '+sample+' '+moved;
  const readLead='sudo -u nina cat '+lead;

  A.workshops.push({
    id:'W9',subject:'SIS',ref:'Ovlasti računa',title:'Tko smije preimenovati članak?',
    intro:'Ana uređuje školske novine. Marko smije čitati probni oglas. Provjeri može li mu promijeniti ime, a zatim lektorici Nini omogući samo čitanje novog izdanja.',
    prerequisites:['SIS01','SIS02','SIS03'],view:'files',
    setup(s){
      A.put(s,office,null,0o770,'ana','projekt');
      A.put(s,sample,draft,0o640,'ana','projekt');
      A.put(s,issue,null,0o700,'ana','ana');
      A.put(s,cover,title,0o640,'ana','ana');
      A.put(s,lead,text,0o640,'ana','ana');
    },
    phases:[
      {
        title:'Priprema · čiji pristup ispitujemo?',minutes:15,
        theory:'Početni je račun `ucenik`. Naredbom `whoami` provjeri kako se zove račun koji izvodi naredbu. U ovom simulatoru `sudo -u IME NAREDBA` pokreće jednu naredbu s ovlastima odabranog računa. Naredba `id` prikazuje broj i ime korisnika te njegove grupe.\nNaredbom `ls -ld PUTANJA` vidiš pojedinosti o samoj stavci. Nakon prvog znaka pročitaj tri trojke dozvola, redom za vlasnika, grupu i ostale. Slova `r` i `w` označuju čitanje i pisanje, a `-` označuje izostanak prava. Na direktoriju `r` omogućuje popis imena, `x` prolazak, a `w` uz `x` promjenu popisa imena.',
        example:['whoami','sudo -u ana id','sudo -u ana ls -ld /srv/novine'],
        explain:'Vlasnica je Ana. Druga trojka u ispisu odnosi se na grupu projekt. Utvrdi pripada li Marko toj grupi.',
        tasks:[
          task('Pokreni `id` kao `marko`. U ispisu pronađi njegov UID i grupu `projekt`.',
            'Nakon sudo -u navedi ime računa pa naredbu id bez argumenata.',
            'sudo -u marko id',(s,r)=>identity(s,r,'marko') && r.out.includes('(projekt)') && editorial(s,0o770)),
          task('Kao Marko prikaži u jednoj naredbi `ls` detalje direktorija `/srv/novine` i datoteke `/srv/novine/proba.txt`. Usporedi njihove grupne dozvole.',
            'Nakon ls -ld navedi obje putanje odvojene razmakom. Opcija d prikazuje sam direktorij.',
            'sudo -u marko ls -ld '+office+' '+sample,(s,r)=>action(r,'marko','ls') && editorial(s,0o770) &&
              listing(s,r,office) && listing(s,r,sample))
        ]
      },
      {
        title:'Pokus A · direktorij s grupnim pisanjem',minutes:15,
        theory:'Naredba `cat PUTANJA` prikazuje sadržaj datoteke. Naredba `test -w PUTANJA` provjerava pravo pisanja bez izmjene sadržaja. Nema ispisa. Pročitaj izlazni status `$?` iznad terminala. Vrijednost 0 znači da je uvjet ispunjen, a 1 da nije.\nNaredba `mv STARO NOVO` mijenja ime datoteke unutar istog direktorija ako su oba imena u njemu i novo ime ne postoji. Radi samo s probnim oglasom. Uspješna naredba obično ne ispisuje ništa.',
        example:['sudo -u marko cat /srv/novine/proba.txt','sudo -u marko ls -l /srv/novine'],
        explain:'Oglas je čitljiv. Uoči tko je vlasnik datoteke i provjeri da ime oglas.txt još nije zauzeto.',
        tasks:[
          task('Kao Marko naredbom `test` provjeri pravo pisanja u `/srv/novine/proba.txt`. Zabilježi status.',
            'Provjeri samu datoteku opcijom -w. Status 1 ovdje je valjan rezultat.',
            writeTest,(s,r)=>editorial(s,0o770) && noWrite(s,r)),
          task('Kao Marko pokušaj preimenovati `/srv/novine/proba.txt` u `/srv/novine/oglas.txt`. Usporedi status s prethodnim.',
            'Upotrijebi mv i pune putanje pod računom marko. Prava ostavi nepromijenjena.',
            changeName,(s,r)=>rename(s,r,0) && editorial(s,0o770,moved))
        ]
      },
      {
        title:'Pokus B · direktorij bez grupnog pisanja',minutes:15,
        theory:'Prvo kao vlasnica vrati početno ime. Naredbom `chmod g-w DIREKTORIJ` zatim oduzmi samo pravo pisanja grupi na direktoriju. Zadržavaš pravo na popis i prolazak. U oba pokusa jednaki su datoteka, njezin sadržaj i prava, Markov račun i naredbe kojima ispituješ pristup.',
        example:['sudo -u ana ls -ld /srv/novine /srv/novine/oglas.txt'],
        explain:'Usporedi vlasnika, grupu i prava oglasa s početnim ispisom. Za oba zahvata kao Ana koristi prefiks sudo -u ana.',
        tasks:[
          task('Kao Ana vrati ime `proba.txt` pa na `/srv/novine` ukloni grupno pisanje. Kao Marko ponovi provjeru pisanja u datoteku iz pokusa A.',
            'Zamijeni redoslijed putanja u mv. Izvedi chmod g-w samo na direktoriju. Nakon toga vrati se na Markov test -w.',
            ['sudo -u ana mv '+moved+' '+sample,'sudo -u ana chmod g-w '+office,writeTest],
            (s,r)=>editorial(s) && noWrite(s,r)),
          task('Kao Marko ponovno pokušaj preimenovati `/srv/novine/proba.txt` u `/srv/novine/oglas.txt`. Koja je provjera promijenila ishod?',
            'Ponovi isti mv kao u A. Utvrdi koju putanju spominje poruka Permission denied.',
            changeName,(s,r)=>editorial(s) && rename(s,r,1) && refused(r,office))
        ]
      },
      {
        title:'Samostalna primjena · lektorski račun',minutes:25,
        theory:'Nina treba moći pročitati samo dokumente za lekturu. Načelo najmanjih ovlasti traži da dobije samo prava potrebna za taj posao. `sudo useradd -m -U IME` stvara račun, osobni direktorij i istoimenu grupu. `sudo chgrp GRUPA PUTANJA` mijenja grupu stavke.\nU zapisu prava zbroji `r=4`, `w=2` i `x=1` za svaku trojku. `sudo chmod 750 PUTANJA` na direktoriju daje vlasniku sva prava, grupi popis i prolazak, ostalima ništa. Datoteka s pravima 640 dopušta vlasniku čitanje i pisanje, a grupi čitanje. `touch` s novim imenom pokušava stvoriti praznu datoteku.',
        example:['sudo -u ana ls -ld /srv/izdanje','sudo -u ana ls -l /srv/izdanje'],
        explain:'U direktoriju su dva izvorna dokumenta. Ana je vlasnica obiju datoteka. Obje pripadaju grupi ana. Ne mijenjaj tekst ni vlasnicu. Ninu nemoj dodavati u grupe projekt ili sudo.',
        tasks:[
          task('Stvori račun `nina` s osobnim direktorijem i vlastitom grupom, bez drugih grupa. Pokreni `id` kao Nina.',
            'Ime nove grupe neka bude nina. Ako je račun već stvoren, preskoči ponovni useradd.',
            ['sudo useradd -m -U nina','sudo -u nina id'],(s,r)=>account(s) && identity(s,r,'nina')),
          task('Direktoriju `/srv/izdanje` dodijeli grupu `nina` i prava 750. Kao Nina prikaži dugi popis sadržaja. Usporedi grupu na dokumentima s grupom direktorija.',
            'Primijeni chgrp pa chmod na direktoriju. Kao nina zatraži ls -l bez opcije d.',
            ['sudo chgrp nina '+issue,'sudo chmod 750 '+issue,'sudo -u nina ls -l '+issue],
            (s,r)=>opened(s) && action(r,'nina','ls') && file(s,cover,'ana',title) && file(s,lead,'ana',text) &&
              (r.args.some(a=>pathIs(s,a,issue)) || s.cwd===issue && r.args.every(a=>a.startsWith('-'))) &&
              ['broj.txt','uvod.txt'].every(name=>r.out.split('\n').some(row=>row.startsWith('-rw-r----- 1 ana ana ') && row.endsWith(' '+name)))),
          task('Promijeni samo grupu na `/srv/izdanje/broj.txt` da Nina može čitati. Kao Nina prikaži taj dokument naredbom `cat`.',
            'Primijeni chgrp nina na broj.txt. Datoteka već ima prava 640.',
            ['sudo chgrp nina '+cover,'sudo -u nina cat '+cover],
            (s,r)=>first(s) && action(r,'nina','cat') && single(s,r,cover) && r.out===title),
          task('Kao Nina pokušaj stvoriti `/srv/izdanje/nova.txt` naredbom `touch`. Potvrdi da direktorij ostaje zaštićen.',
            'Neka touch radi kao nina. Ako su prava direktorija 750 i grupa nina, očekuj odbijanje.',
            'sudo -u nina touch '+extra,(s,r)=>first(s) && action(r,'nina','touch',1) && single(s,r,extra) && refused(r,issue))
        ]
      },
      {
        title:'Dijagnostika · vidi ime, ne može čitati',minutes:20,
        theory:'Mogućnost prikaza imena u direktoriju i čitanje teksta provjeravaju se zasebno. Pročitaj redak za svaki dokument. Najprije usporedi prava, a zatim provjeri na koju se grupu odnosi srednja trojka i pripada li joj Nina.',
        example:['sudo -u nina id','sudo -u nina ls -l /srv/izdanje'],
        explain:'Obje datoteke imaju prava 640. Usporedi stupac grupe za broj.txt i uvod.txt s grupom iz ispisa id.',
        tasks:[
          task('Kao Nina zatraži sadržaj `/srv/izdanje/uvod.txt` s pomoću `cat`. Potvrdi odbijanje čitanja postojećeg dokumenta i utvrdi uzrok.',
            'Ne mijenjaj direktorij. Usporedi grupe u dugačkom ispisu datoteka.',
            readLead,(s,r)=>first(s) && file(s,lead,'ana',text) && !A.can(s,lead,4,'nina') &&
              action(r,'nina','cat',1) && single(s,r,lead) && refused(r,lead)),
          task('Ispravi samo grupu druge datoteke. Ponovi Nininu provjeru čitanja `/srv/izdanje/uvod.txt`. Sadržaj i dozvole obaju dokumenata moraju ostati isti.',
            'Dodijeli uvod.txt istoj grupi kao broj.txt pa ponovi cat kao nina.',
            ['sudo chgrp nina '+lead,readLead],(s,r)=>second(s) && action(r,'nina','cat') && single(s,r,lead) && r.out===text)
        ]
      }
    ],
    predict:{
      q:'Marko je u grupi projekt. Oglas grupi dopušta samo čitanje. Direktorij grupi daje rwx u A i r-x u B. Kada će Marko moći preimenovati oglas u istom direktoriju?',
      options:['Samo u A.','U oba pokusa.','Ni u jednom pokusu.'],answer:0,
      why:'U oba je pokusa izravno pisanje u oglas odbijeno. U A Marko može preimenovati stavku jer na direktoriju ima i w i x. U B mu na direktoriju nedostaje w.'
    },
    finish:{
      q:'U drugom timu Luka može čitati i pisati u postojeću datoteku. Na njezinu direktoriju ima r-x. Putanja je prohodna i nema dodatnih ograničenja. Što može učiniti?',
      options:['Preimenovati datoteku bez promjene teksta.','Stvoriti novu datoteku uz postojeću.','Izravno dopisati redak u postojeću datoteku.'],answer:2,
      why:'Izravno dopisivanje traži pravo pisanja u datoteku i prolazak kroz direktorije na putu. Za preimenovanje ili stvaranje stavke u tom direktoriju Luki nedostaje w.'
    },
    verify:[
      {label:'Ana zadržava probni oglas /srv/novine/proba.txt. Marko ga čita, bez pisanja u oglas ili direktorij.',check:s=>editorial(s)},
      {label:'Nina ima osobni direktorij i samo grupu nina. Može čitati oba sačuvana dokumenta u /srv/izdanje, bez pisanja i dodavanja stavki.',check:second}
    ]
  });
})();
