/* W13 · Školski prijenosnik prije posudbe i nakon povrata. */
(() => {
  'use strict';
  const A=globalThis.LA, commands=A.commands, home='/home/ucenik/';
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const release='/etc/os-release', draft=home+'karton.txt', loan=home+'parovi.txt', returned=home+'povrat.txt';
  const reference=A.create();
  const distro=reference.fs[release].text.split('\n').find(row=>row.startsWith('PRETTY_NAME='))+'\n';
  const kernel=commands.uname({args:['-r']}), cpu=commands.lscpu({args:[]});
  const installedList=s=>commands.apt({s,args:['list','--installed']});
  const initialList=installedList(reference);
  const packageRow=s=>commands.apt({s,args:['list']}).split('\n').find(row=>row.startsWith('htop/'))+'\n';
  const software=packageRow({...reference,packages:[...reference.packages,'htop']});
  const system=distro+kernel, hardware=system+cpu, complete=hardware+software;
  const text=(s,path)=>s.fs[path]?.type==='file' && A.can(s,path,4,'ucenik') ? s.fs[path].text : '';
  const prepared=(s,installed)=>s.updated && s.packages.includes('htop')===installed;
  const card=s=>text(s,loan)===complete && !s.fs[draft];
  const inventory=s=>prepared(s,false) && text(s,returned)===initialList && installedList(s)===initialList;
  const single=(r,cmd)=>r.cmd===cmd && r.pipeline.length===1;
  const display=(r,cmd,value)=>single(r,cmd) && r.code===0 && r.out===value;

  // Provjeri izvor koji je grep zaista čitao, uključujući preusmjeravanje i cjevovod.
  function selection(s,r,word,path,count=false){
    if(r.cmd!=='grep' || r.pipeline.length>2)return false;
    const args=r.args.slice();
    let switches='';
    while(args[0]?.startsWith('-') && args[0]!=='-'){
      const option=args.shift();
      if(option==='--')break;
      switches+=option.slice(1);
    }
    if(/[^Fihc]/.test(switches) || switches.includes('c')!==count)return false;
    const pattern=args.shift();
    const normalize=value=>switches.includes('i')?value?.toLowerCase():value;
    const field=word==='htop'?'htop/':'PRETTY_NAME=';
    if(![word,field].map(normalize).includes(normalize(pattern)))return false;
    if(args.length>1)return false;
    const file=args.length && args[0]!=='-' ? args[0] : null;
    if(!path)return !file;
    const first=r.pipeline[0], from=A.parseScriptLine(s,r.line)[0].from;
    if(r.pipeline.length===1)return !!(file||from) && A.path(s,file||from)===path;
    if(file || first.code!==0 || first.cmd!=='cat')return false;
    const sources=first.args.filter(a=>a!=='--');
    const source=sources[0] && sources[0]!=='-'?sources[0]:from;
    return sources.length<=1 && !!source && A.path(s,source)===path;
  }
  function packageQuery(s,r,installed,only=false){
    const first=r.pipeline[0];
    return prepared(s,installed) && r.code===0 && r.pipeline.length===2 &&
      ['apt','apt-get'].includes(first.cmd) && first.code===0 && first.args.includes('list') &&
      first.args.includes('--installed')===only && selection(s,r,'htop');
  }
  const catalog=installed=>(s,r)=>packageQuery(s,r,installed) && r.out===packageRow(s);
  const launch=installed=>(s,r)=>prepared(s,installed) && single(r,'htop') && !r.args.length && r.user==='ucenik' &&
    (installed ? r.code===0 && r.out===commands.htop({s}) : r.code!==0 && r.out.startsWith('htop: command not found'));
  const showCard=(s,r)=>{
    if(!prepared(s,true) || !card(s) || !display(r,'cat',complete))return false;
    const sources=r.args.filter(arg=>arg!=='--');
    const source=sources[0] && sources[0]!=='-'?sources[0]:A.parseScriptLine(s,r.line)[0].from;
    return sources.length<=1 && !!source && A.path(s,source)===loan;
  };
  const checkCatalog='apt list | grep htop';
  const row='grep PRETTY_NAME /etc/os-release';
  A.workshops.push({
    id:'W13',subject:'OS',ref:'Paketi i računalo',title:'Zašto se alat s popisa ne pokreće?',
    intro:'Škola posuđuje prijenosnik za radionicu. Na popisu paketa vidiš alat `htop`. Provjeri može li ga učenik pokrenuti, odaberi skupinu za taj prijenosnik i sačuvaj podatke o posudbi i povratu.',
    prerequisites:['L05','L07','L08','OS01','OS02'],view:'system',
    setup(s){
      A.put(s,home+'skupine.txt','Uvjeti za radionicu: Ubuntu 24.04 LTS i x86_64\n2 fizičke jezgre: parovi.txt\n4 fizičke jezgre: cetvorke.txt\nOstala računala: pregled.txt\n',0o444,'root');
    },
    phases:[
      {
        title:'Priprema · provjera prijenosnika',minutes:15,
        theory:'Ubuntu je distribucija, cjelina koja uključuje jezgru Linuxa i programe. Jezgra upravlja resursima računala. Naredba `cat DATOTEKA` prikazuje sadržaj datoteke. U datoteci `/etc/os-release` redak `PRETTY_NAME` daje puni naziv distribucije. Naredba `grep UZORAK DATOTEKA` izdvaja retke koji sadrže zadani tekst.\nArhitektura označava skup uputa koje procesor razumije. Naredba `lscpu` prikazuje arhitekturu i raspored jezgri. Broj fizičkih jezgri dobiješ množenjem broja podnožja `Socket(s)` i broja jezgri po podnožju `Core(s) per socket`. Jedna jezgra može izvoditi više hardverskih dretvi. Sustav svaku vidi kao logički procesor, pa broj `CPU(s)` može biti veći od broja jezgri.',
        example:['cat /etc/os-release','grep VERSION_ID /etc/os-release','uname -m'],
        explain:'U primjeru `grep` izdvaja samo redak s brojem izdanja. Naredba `uname -m` pokazuje arhitekturu `x86_64`. Usporedi je s prvim retkom ispisa `lscpu`. Zatim ćeš predvidjeti učinak dvaju postupaka s paketom, zbirkom datoteka koja ovdje sadrži program `htop`. U prvom postupku dohvaćamo popis paketa, u drugom još instaliramo paket na računalo.',
        tasks:[
          task('Prikaži cijeli ispis `lscpu`. Izračunaj broj fizičkih jezgri i usporedi ga s brojem logičkih procesora. Trebat će ti za raspored po skupinama.',
            'Pokreni naredbu bez opcija. Provjeri koliko je podnožja i koliko je jezgri u svakome.',
            'lscpu',(s,r)=>display(r,'lscpu',cpu)),
          task('Iz `/etc/os-release` pomoću `grep` izdvoji na zaslon samo redak s oznakom `PRETTY_NAME`.',
            'Iza naredbe navedi oznaku velikim slovima, a zatim apsolutnu putanju do datoteke.',
            row,(s,r)=>r.code===0 && r.out===distro && selection(s,r,'PRETTY_NAME',release))
        ]
      },
      {
        title:'Pokus A · osvježavanje popisa',minutes:15,
        theory:'Repozitorij je izvor paketa. Ovdje je to lokalna zbirka u simulatoru. `sudo` pokreće jednu naredbu s administratorskim ovlastima. Naredba `sudo apt update` osvježava podatke o dostupnim paketima. Naredba `apt list` prikazuje cijeli popis. Oznaka `[installed]` znači da je paket instaliran na računalu.\nCjevovod `|` šalje ispis lijeve naredbe desnoj kao ulaz. Tako možeš izdvojiti redak jednog paketa pomoću `grep`. Alat `htop` služi pregledu procesa, odnosno pokrenutih programa. Za pokušaj pokretanja upiši njegovo ime. Uoči izlazni status `$?`. Nula znači uspjeh, a uz drugi broj pročitaj poruku.',
        example:['apt list | grep nano','whoami'],
        explain:'U retku za uređivač `nano` vidiš oznaku instalacije. Oznaka paketa `amd64` odgovara arhitekturi `x86_64`. Naredba `whoami` pokazuje kojim računom izvodiš provjeru.',
        tasks:[
          task('Osvježi popis dostupnih paketa. Bez instaliranja izdvoji iz cijelog popisa samo redak za `htop` pomoću cjevovoda i `grep`. Ostavi ga na zaslonu.',
            'Najprije pokreni osvježavanje uz `sudo`. Zatim u primjeru zamijeni naziv paketa. U oba pokusa koristi cijeli popis.',
            ['sudo apt update',checkCatalog],catalog(false)),
          task('Kao `ucenik` pokušaj pokrenuti samo `htop`. Pročitaj poruku i status. I neuspjeh je važan dokaz.',
            'Upiši ime programa bez dodatnih opcija i bez `sudo`. Zasad nemoj ništa instalirati.',
            'htop',launch(false))
        ]
      },
      {
        title:'Pokus B · instalacija paketa',minutes:15,
        theory:'Naredba `sudo apt install IME` instalira odabrani paket. U ovoj simulaciji možeš mijenjati samo paket `htop`. Za usporedbu s pokusom A ponovi isti upit nad cijelim popisom pa pokreni isti program kao isti korisnik. U simulatoru `htop` daje jednu snimku procesa. U stupcu `COMM` potraži nazive programa.',
        example:['sudo apt install htop','apt list | grep htop'],
        explain:'Na kopiji računala vidiš tijek instalacije i redak paketa. Instalaciju na svojem virtualnom prijenosniku trebaš provesti zasebno.',
        tasks:[
          task('Instaliraj `htop` pa ponovi izdvajanje njegova retka iz cijelog popisa paketa. Koja se oznaka pojavila?',
            'Nakon instalacije pokreni isti cjevovod kao u pokusu A. Strelicom ↑ možeš pronaći raniju naredbu.',
            ['sudo apt install htop',checkCatalog],catalog(true)),
          task('Ponovno pokreni samo `htop` kao `ucenik`. Pronađi ljusku `bash` u snimci i usporedi izlazni status s onim iz pokusa A.',
            'Pokreni sam program bez administratorskih ovlasti. Instaliranje i pokretanje zasebni su koraci.',
            'htop',launch(true))
        ]
      },
      {
        title:'Samostalna primjena · karton posudbe',minutes:25,
        theory:'U osobnoj mapi `~` sastavi karton redom od izdanja distribucije do instaliranog alata. Znak `>` sprema ispis u datoteku i zamjenjuje stari sadržaj, a `>>` dodaje ispis na kraj. Naredba `uname -r` ispisuje izdanje jezgre. Naredba `apt list --installed` izdvaja samo instalirane pakete.\nSadržaj datoteke čitaš naredbom `cat DATOTEKA`. U `~/skupine.txt` nalaze se školski uvjeti za odabir skupine. Za preimenovanje kartona upotrijebi `mv STARI_NAZIV NOVI_NAZIV`.',
        example:['uname -m > ~/proba.txt','uname -r >> ~/proba.txt','mv ~/proba.txt ~/primjer.txt','cat ~/primjer.txt','apt list --installed | grep nano','cat ~/skupine.txt'],
        explain:'U oglednoj datoteci ostaju dva retka. Izdanje jezgre razlikuje se od izdanja Ubuntua. Za skupinu provjeri naziv distribucije i arhitekturu pa izračunaj broj fizičkih jezgri.',
        tasks:[
          task('U `~/karton.txt` spremi kao prvi redak izvorni `PRETTY_NAME` iz pripreme. Zatim naredbom `uname` dodaj samo izdanje jezgre u drugi redak.',
            'Ponovi izdvajanje iz pripreme uz `> ~/karton.txt`. Za dodavanje drugog retka upotrijebi `-r` i dvostruki znak `>>`.',
            [row+' > ~/karton.txt','uname -r >> ~/karton.txt'],
            (s,r)=>single(r,'uname') && r.code===0 && r.redirect===draft && text(s,draft)===system),
          task('Na kraj kartona dodaj cijeli ispis `lscpu`. Zadrži oba prethodna retka.',
            'Kad dodaješ ispis u postojeću datoteku, provjeri da su iza naredbe dva znaka `>`.',
            'lscpu >> ~/karton.txt',
            (s,r)=>single(r,'lscpu') && r.code===0 && r.redirect===draft && text(s,draft)===hardware),
          task('Iz popisa samo instaliranih paketa izdvoji pomoću `grep` redak za `htop` i dodaj ga na kraj kartona.',
            'U cjevovodu iz primjera zamijeni `nano` traženim paketom i na kraju dodaj preusmjeravanje za dopunu.',
            'apt list --installed | grep htop >> ~/karton.txt',
            (s,r)=>packageQuery(s,r,true,true) && r.redirect===draft && text(s,draft)===complete),
          task('Pročitaj `~/skupine.txt`. Prema podacima u kartonu odaberi odgovarajuću skupinu i preimenuj karton u zadani naziv u osobnoj mapi. Na kraju prikaži cijeli preimenovani karton naredbom `cat`.',
            'Pomnoži broj podnožja s brojem jezgri po podnožju. Tek zatim odaberi naziv. Ako pogriješiš, preimenuj datoteku još jednom.',
            ['cat ~/skupine.txt','cat ~/karton.txt','mv ~/karton.txt ~/parovi.txt','cat ~/parovi.txt'],
            showCard)
        ]
      },
      {
        title:'Dijagnostika · prijenosnik je vraćen',minutes:20,
        theory:'Nakon radionice škola vraća početni skup paketa. Naredba `sudo apt remove IME` uklanja instalirani paket. Karton posudbe ostaje zapis ranijeg stanja. Istraži zašto se kolegi nakon uklanjanja čini da je alat još na računalu.\nNaredba `grep -c UZORAK DATOTEKA` ispisuje broj redaka koji sadrže uzorak. Ako nema podudaranja, ispisuje broj nula uz izlazni status 1. Prvo se uvjeri da čitaš pravi popis.',
        example:['apt list --installed > ~/uzorak.txt','grep -c nano ~/uzorak.txt','cat ~/parovi.txt'],
        explain:'Na početku ove etape snimka instaliranih paketa sadrži jedan redak za `nano`. Usporedi zadnji redak kartona posudbe s podacima koje ćeš prikupiti nakon uklanjanja privremenog alata.',
        tasks:[
          task('Ukloni `htop` nakon povrata. Ponovno izdvoji njegov redak iz cijelog popisa pomoću `grep`. Usporedi ga s retkom na kartonu posudbe.',
            'Pokreni uklanjanje uz `sudo`. Zatim ponovi cjevovod iz pokusa A. Provjeri nedostaje li oznaka instalacije.',
            ['sudo apt remove htop',checkCatalog],catalog(false)),
          task('U `~/povrat.txt` spremi cijeli ispis popisa samo instaliranih paketa, uključujući zaglavlje. Zatim pomoću `grep -c` u toj datoteci prebroji retke za `htop`. Sačuvaj i karton posudbe.',
            'Upotrijebi `apt list --installed` i preusmjeri ispis. Iza `grep -c` navedi naziv paketa i putanju spremljenog popisa. Očekuješ nulu.',
            ['apt list --installed > ~/povrat.txt','grep -c htop ~/povrat.txt'],
            (s,r)=>inventory(s) && r.code===1 && r.out==='0\n' && selection(s,r,'htop',returned,true))
        ]
      }
    ],
    predict:{
      q:'U pokusu A samo osvježavamo popis paketa, a u B još instaliramo paket htop. U oba pokusa tražimo njegov redak u cijelom popisu i pokušavamo pokrenuti program. Što očekuješ?',
      options:['Redak se pojavljuje tek u B i program radi samo u B.','Redak postoji u oba pokusa, a program radi samo u B.','Redak postoji u oba pokusa i program radi čim osvježimo popis.'],
      answer:1,why:'Nakon osvježavanja paket se vidi bez oznake `[installed]`, a pokretanje javlja da naredba nije pronađena. Nakon instalacije redak dobiva oznaku `[installed]` i program prikazuje snimku procesa.'
    },
    finish:{
      q:'Drugi prijenosnik ima jedno podnožje, četiri jezgre i dvije dretve po jezgri. Distribucija i arhitektura zadovoljavaju uvjete radionice. Jučerašnji karton navodi instaliran htop. Današnji potpuni popis instaliranih paketa nema taj paket. Koji zaključak vrijedi?',
      options:['Pripada skupini za osam jezgri i danas nema instaliran htop.','Pripada skupini za četiri jezgre i jučerašnji karton dokazuje da danas ima htop.','Pripada skupini za četiri jezgre i danas nema instaliran htop.'],
      answer:2,why:'Četiri jezgre s po dvije dretve daju osam logičkih procesora. Za raspored brojimo fizičke jezgre. Današnji popis opisuje stanje nakon promjene, a karton stanje pri posudbi.'
    },
    verify:[
      {label:'Karton je preimenovan iz `~/karton.txt` u `~/parovi.txt` i sadrži redom naziv distribucije, izdanje jezgre, podatke o procesoru i redak instaliranog alata pri posudbi.',check:card},
      {label:'Nakon osvježavanja i povrata ostao je početni skup paketa bez alata `htop`. Datoteka `~/povrat.txt` sadrži točan popis instaliranih paketa.',check:inventory}
    ]
  });
})();
