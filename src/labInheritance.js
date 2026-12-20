/* SIS · Nasljeđivanje grupe pri nastanku karte i premještanje unutar istog sustava. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const atlas='/srv/atlas',src='/srv/izrada/staza.txt',copy=atlas+'/kopija.txt',moved=atlas+'/staza.txt';
  const south=atlas+'/jug',bridge=south+'/most.txt',notice=atlas+'/oglas.txt';
  const trail='Staza do jezera\n',message='Most je otvoren\n',old='Obilazak u tijeku\n';
  const members=['ana','marko'];
  const stat="stat -c '%a %G %n' ";
  const same=(s,arg,path)=>!!arg && A.path(s,arg)===path;
  const action=(r,cmd,user,code=0)=>r.cmd===cmd && r.user===user && r.code===code && r.pipeline.length===1;
  const node=(s,path,group,mode,body)=>{
    const n=s.fs[path];
    return n?.type===(body===undefined?'dir':'file') && n.owner==='ucenik' && n.group===group &&
      n.mode===mode && !Object.keys(n.acl).length && (body===undefined || n.text===body);
  };
  const roles=s=>s.users.ucenik.groups[0]==='ucenik' &&
    Object.keys(s.users).every(name=>{
      const g=s.users[name].groups;
      return g.includes('projekt')===members.includes(name) && g.includes('ucenik')===(name==='ucenik') &&
        (!members.includes(name) && name!=='iva' || !g.includes('sudo'));
    });
  const ready=s=>roles(s) && node(s,atlas,'projekt',0o2750) && s.umask===0o027 &&
    members.every(name=>A.can(s,atlas,5,name)) && !A.can(s,atlas,1,'iva');
  const original=s=>node(s,src,'ucenik',0o640,trail);
  const copied=s=>ready(s) && node(s,copy,'projekt',0o640,trail) && A.can(s,copy,4,'ana');
  const beforeMove=s=>copied(s) && original(s) && !s.fs[moved];
  const afterMove=s=>copied(s) && !s.fs[src] && node(s,moved,'ucenik',0o640,trail) && !A.can(s,moved,4,'ana');
  const published=(s,path,text)=>node(s,path,'projekt',0o640,text) &&
    members.every(name=>A.can(s,path,4,name) && !A.can(s,path,2,name)) && !A.can(s,path,4,'iva');
  const maps=s=>ready(s) && !s.fs[src] && published(s,copy,trail) && published(s,moved,trail);
  const folder=s=>node(s,south,'projekt',0o2750) && members.every(name=>A.can(s,south,5,name)) && !A.can(s,south,1,'iva');
  const notices=s=>folder(s) && published(s,bridge,message) && published(s,notice,message);

  function details(s,r,paths) {
    if (!action(r,'stat','ucenik')) return false;
    const args=r.args;
    const formatted=['-c','--format'].includes(args[0]), fmt=formatted?args[1]:args[0]?.startsWith('--format=')?args[0].slice(9):null;
    const names=args.slice(formatted?2:fmt!==null?1:0);
    if (fmt!==null && !['%a','%G'].every(k=>fmt.replaceAll('%%','').includes(k))) return false;
    return paths.every(path=>names.some(name=>same(s,name,path)) &&
      r.out.includes(s.fs[path].mode.toString(8)) && r.out.includes(s.fs[path].group));
  }
  function transfer(s,r,cmd,path) {
    if (!action(r,cmd,'ucenik')) return false;
    const args=r.args.filter(arg=>!arg.startsWith('-'));
    return args.length===2 && same(s,args[0],src) &&
      (same(s,args[1],path) || path===moved && same(s,args[1],atlas));
  }
  const read=(s,r,user,path,text)=>action(r,'cat',user) && r.args.length===1 && same(s,r.args[0],path) &&
    r.out===text && A.can(s,path,4,user);
  const denied=(s,r,user,path)=>action(r,'test',user,1) && r.args.length===2 &&
    r.args[0]==='-r' && same(s,r.args[1],path) && r.out==='' && !A.can(s,path,4,user);

  A.workshops.push({
    id:'W16',subject:'SIS',ref:'Nasljeđivanje grupe',title:'Zašto klub ne može čitati obje karte?',
    intro:'Planinarski klub priprema školski atlas. Kao `ucenik` prenesi istu kartu na dva načina. Ana i Marko iz grupe `projekt` trebaju moći čitati objave. Iva nije u klubu. Ne mijenjaj članstva, ne dodaj iznimke i zadrži izvorne tekstove karata.',
    prerequisites:['OS09','OS10','SIS03','SIS08'],view:'files',
    setup(s) {
      A.put(s,'/srv/izrada',null,0o700);
      A.put(s,src,trail,0o640);
      A.put(s,atlas,null,0o750,'ucenik','projekt');
      A.put(s,notice,old,0o600,'ucenik','projekt');
    },
    phases:[
      {
        title:'Priprema · vlasnička grupa atlasa',minutes:15,
        theory:'Svaka datoteka i mapa ima vlasnika i grupu. Naredba `id IME` prikazuje i članstva računa. U ispisu naredbe `stat -c "%a %G %n" PUTANJA` vidiš brojčane dozvole, grupu i putanju. Možeš navesti više putanja.\nU mapi s pravima `750` vlasnik ima sva prava, grupa može popisivati i prolaziti, a ostali ne mogu ući. Poseban bit `setgid` na mapi znači da novi objekti u njoj dobivaju njezinu grupu. Uključi ga naredbom `sudo chmod g+s MAPA`. Broj postaje `2750`. Trebaš `sudo` jer račun `ucenik` nije u grupi `projekt`.\nMaska ljuske `umask 027` pri stvaranju uklanja pisanje grupi i sva prava ostalima. Ostavi je uključenu tijekom vježbe.',
        example:['id ucenik','id marko',stat+atlas+' '+src,'umask 027','umask'],
        explain:'Marko je u grupi projekt. Mapa atlasa pripada grupi projekt, a izvornik grupi ucenik. Maska se ispisuje kao `0027`. Ona ne mijenja postojeće datoteke.',
        tasks:[
          task('Naredbom `id` prikaži grupe računa `ana`. Pronađi članstvo u grupi `projekt`.',
            'Možeš zatražiti sve podatke o računu ili samo imena grupa opcijom -Gn.',
            'id ana',(s,r)=>r.cmd==='id' && r.code===0 && roles(s) && r.out.includes('projekt') &&
              (r.args.filter(a=>!a.startsWith('-'))[0]??r.user)==='ana'),
          task('Postavi `umask 027`. Na mapi `/srv/atlas` uključi setgid i zadrži ostala prava. Naredbom `stat` odjednom prikaži brojčane dozvole i grupe mape i izvornika `/srv/izrada/staza.txt`.',
            'Kao ucenik postavi masku. Za `chmod g+s` upotrijebi `sudo`. Zatim kao ucenik pokreni stat s obje putanje.',
            ['umask 027','sudo chmod g+s '+atlas,stat+atlas+' '+src],
            (s,r)=>ready(s) && original(s) && details(s,r,[atlas,src]))
        ]
      },
      {
        title:'Pokus A · nova kopija',minutes:15,
        theory:'Naredba `cp IZVOR ODREDIŠTE` bez dodatnih opcija stvara novu datoteku ako odredište još ne postoji. U ovom pokusu kopija polazi od dozvola izvornika `640`. Maska `027` tu ne uklanja dodatna prava. Vlasnik može čitati i pisati, grupa samo čitati.\nPrefiks `sudo -u IME` pokreće jednu naredbu kao drugi korisnik. Naredba `cat PUTANJA` čita stvarni tekst. Usporedi ispis i status `$?`. Nula znači uspjeh.',
        example:['cp '+src+' /srv/izrada/proba.txt',stat+'/srv/izrada/proba.txt','sudo -u ucenik cat /srv/izrada/proba.txt'],
        explain:'U mapi za izradu bez oznake setgid kopija dobiva primarnu grupu računa ucenik. Sada ispitaj kopiju u atlasu.',
        tasks:[
          task('Kao `ucenik` naredbom `cp` kopiraj `/srv/izrada/staza.txt` u novu datoteku `/srv/atlas/kopija.txt`. Sačuvaj izvornik za pokus B.',
            'Koristi cp bez opcija i dvije pune putanje. Ako si već stvorio pogrešno odredište, vrati zadnji korak.',
            'cp '+src+' '+copy,(s,r)=>beforeMove(s) && transfer(s,r,'cp',copy)),
          task('Kao `ana` naredbom `cat` pokušaj pročitati `/srv/atlas/kopija.txt`. Zabilježi rezultat.',
            'Nakon sudo -u ana navedi cat i putanju kopije.',
            'sudo -u ana cat '+copy,(s,r)=>beforeMove(s) && read(s,r,'ana',copy,trail))
        ]
      },
      {
        title:'Pokus B · premještanje izvornika',minutes:15,
        theory:'Naredba `mv IZVOR MAPA` premješta datoteku u odredišnu mapu pod istim imenom. U ovoj vježbi obje su mape na istom datotečnom sustavu. Tu se premješta postojeća datoteka. Pri prijenosu između različitih datotečnih sustava postupak se može razlikovati.\nZadrži isti račun, sadržaj, masku i odredišnu mapu. Promijeni samo način prijenosa. Ako čitanje nije dopušteno, `cat` vraća `Permission denied` i status 1.',
        example:['cp '+src+' /srv/izrada/proba.txt','mv /srv/izrada/proba.txt /srv/izrada/nacrt.txt',stat+'/srv/izrada/nacrt.txt '+copy],
        explain:'Prati grupu probnog nacrta nakon promjene imena. Usporedi je s grupom kopije u atlasu. Obje datoteke imaju dozvole 640.',
        tasks:[
          task('Kao `ucenik` premjesti izvornik `/srv/izrada/staza.txt` u `/srv/atlas` naredbom `mv`. Zadrži ime `staza.txt` i kopiju iz pokusa A.',
            'Kao drugi argument navedi mapu atlasa. Ne mijenjaj grupu ni dozvole.',
            'mv '+src+' '+atlas,(s,r)=>afterMove(s) && transfer(s,r,'mv',moved)),
          task('Kao `ana` pokušaj naredbom `cat` pročitati `/srv/atlas/staza.txt`. Usporedi ishod s pokusom A.',
            'Zamijeni samo ime datoteke u prethodnoj Aninoj naredbi. I odbijeno čitanje može biti valjan dokaz.',
            'sudo -u ana cat '+moved,(s,r)=>afterMove(s) && action(r,'cat','ana',1) && r.args.length===1 &&
              same(s,r.args[0],moved) && r.out.startsWith(moved+': Permission denied') && !/[<>]/.test(r.line))
        ]
      },
      {
        title:'Samostalna primjena · karte južne staze',minutes:25,
        theory:'Za postojeću kartu pogrešne grupe upotrijebi `sudo chgrp GRUPA PUTANJA`. Tako ne otvaraš pristup svima. Naredba `mkdir PUTANJA` stvara mapu. Nova podmapa u atlasu nasljeđuje grupu i bit setgid. Uz masku 027 dozvole joj polaze od 777 i postaju 2750 s tim bitom.\nNaredbom `echo "tekst" > PUTANJA` upiši redak u novu datoteku kao `ucenik`. Od početnih 666 ostaje 640. Naredba `test -r PUTANJA` provjerava može li odabrani račun čitati bez prikaza teksta. Nema ispisa. Status 0 znači da može, a 1 da ne može.',
        example:[stat+copy+' '+moved,'sudo chgrp projekt '+moved,'mkdir /srv/atlas/proba',
          'echo "Vidikovac" > /srv/atlas/proba/cilj.txt',stat+'/srv/atlas/proba /srv/atlas/proba/cilj.txt',
          'sudo -u ana test -r /srv/atlas/proba/cilj.txt'],
        explain:'Na početku primjera uoči različite grupe dviju karata. Poslije provjeri grupu podmape i njezine datoteke. Podmapa prenosi pravilo na sljedeću razinu.',
        tasks:[
          task('Na `/srv/atlas/staza.txt` promijeni samo grupu u `projekt`. Kao `marko` naredbom `cat` potvrdi čitanje te karte.',
            'Primijeni sudo chgrp na premještenoj karti, zatim u zasebnoj naredbi upotrijebi sudo -u marko.',
            ['sudo chgrp projekt '+moved,'sudo -u marko cat '+moved],
            (s,r)=>maps(s) && read(s,r,'marko',moved,trail)),
          task('Kao `ucenik` stvori podmapu `/srv/atlas/jug`. Naredbom `stat` prikaži njezine brojčane dozvole i grupu. Očekuješ `2750` i `projekt`.',
            'Koristi mkdir pod postojećom maskom 027, zatim stat s putanjom podmape.',
            ['mkdir '+south,stat+south],(s,r)=>ready(s) && folder(s) && details(s,r,[south])),
          task('U novoj datoteci `/srv/atlas/jug/most.txt` kao `ucenik` napiši jedan redak `Most je otvoren`. Zadrži naslijeđenu grupu i prava 640. Kao `ana` pročitaj ga naredbom `cat`.',
            'Novi redak možeš zapisati pomoću `echo` i `>`. Čitaj kao članica grupe projekt.',
            ['echo "Most je otvoren" > '+bridge,'sudo -u ana cat '+bridge],
            (s,r)=>folder(s) && published(s,bridge,message) && read(s,r,'ana',bridge,message)),
          task('Naredbom `test` kao `iva` provjeri može li čitati postojeću datoteku `/srv/atlas/jug/most.txt`. Očuvaj zabranu pristupa.',
            'Pokreni test -r kao iva i provjeri status iznad terminala.',
            'sudo -u iva test -r '+bridge,(s,r)=>ready(s) && folder(s) && published(s,bridge,message) && denied(s,r,'iva',bridge))
        ]
      },
      {
        title:'Dijagnostika · stari oglas',minutes:20,
        theory:'U atlasu već postoji `oglas.txt`. Kad obični `cp` piše u postojeću zapisivu datoteku bez posebnih opcija, mijenja joj sadržaj. Odredište zadržava svoju grupu i dozvole. Zato provjeri odredište prije kopiranja i nakon njega.\nU naredbi `chmod g+r PUTANJA` slovo `g` označava grupu, a `+r` dodaje samo čitanje. Prije promjene utvrdi kojoj bi grupi to pravo pripalo.',
        example:[stat+bridge+' '+notice,'cp '+bridge+' '+notice,stat+notice,'cat '+notice],
        explain:'Vlasnik vidi novu poruku iako oglas ima prava 600. Članovi grupe projekt mogu proći kroz mapu. Provjeri je li to dovoljno za čitanje oglasa.',
        tasks:[
          task('Kao `ucenik` kopiraj sadržaj `/srv/atlas/jug/most.txt` preko postojećeg `/srv/atlas/oglas.txt`. Zadrži prava oglasa. Kao `marko` naredbom `test` provjeri možeš li ga pročitati.',
            'Kopiraj s cp bez uklanjanja oglasa. Provjeru test -r usmjeri na oglas, a ne na izvornik.',
            ['cp '+bridge+' '+notice,'sudo -u marko test -r '+notice],
            (s,r)=>ready(s) && published(s,bridge,message) && node(s,notice,'projekt',0o600,message) && denied(s,r,'marko',notice)),
          task('Na `/srv/atlas/oglas.txt` dodaj samo čitanje za grupu `projekt`. Kao `marko` potvrdi novu poruku naredbom `cat`.',
            'Naredbom chmod promijeni samo grupnu dozvolu na oglasu. Očuvaj sadržaj i zatim ga pročitaj kao Marko.',
            ['chmod g+r '+notice,'sudo -u marko cat '+notice],
            (s,r)=>published(s,notice,message) && read(s,r,'marko',notice,message))
        ]
      }
    ],
    predict:{
      q:'U mapu atlasa s uključenim bitom setgid kao `ucenik` prvo kopiraš kartu pod novim imenom, a zatim u nju premjestiš izvornik na istom datotečnom sustavu. Obje karte imaju prava 640. Što će Ana iz grupe projekt moći pročitati prije ispravka?',
      options:['Obje karte.','Samo novu kopiju.','Samo premješteni izvornik.'],answer:1,
      why:'Nova kopija nastaje u atlasu i dobiva grupu projekt. Premješteni izvornik zadržava grupu ucenik. Ana ima grupno čitanje samo na kopiji.'
    },
    finish:{
      q:'U drugoj mapi s grupom projekt i pravima 2750 nastaje nova obična datoteka. Račun `ucenik` zapisuje redak pomoću `>` uz masku 077. Marko je u grupi `projekt` i može proći do datoteke. Što će zateći?',
      options:['Grupu ucenik i prava 600.','Grupu projekt i prava 640.','Grupu projekt i prava 600.'],answer:2,
      why:'Setgid određuje grupu nove datoteke, a maska 077 uklanja sva prava grupi i ostalima. Marko pripada pravoj grupi, ali ne može čitati.'
    },
    verify:[
      {label:'Maska je 027, atlas ima 2750, obje karte u atlasu imaju 640 i grupu projekt. Članstva i tekstovi su očuvani, a izvornik je premješten.',check:maps},
      {label:'Podmapa jug ima 2750, most.txt i oglas.txt imaju istu novu poruku i prava 640 za grupu projekt. Ana i Marko čitaju, Iva nema pristup.',check:notices}
    ]
  });
})();
