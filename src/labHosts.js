/* W14 · Isti odjek može prikriti različita odredišta. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const hosts='/etc/hosts', report='/home/ucenik/odjeci.txt';
  const loop='127.0.0.1', machine='192.168.56.20', gateway='192.168.56.1';
  const ip=(r,action)=>r.cmd==='ip' && r.code===0 && r.out===A.commands.ip({args:[action]});
  const called=(r,cmd,name)=>r.cmd===cmd && r.args.at(-1)?.toLowerCase()===name;
  const lookup=(r,name,address)=>called(r,'getent',name) && r.args[0]==='hosts' && r.code===0 &&
    r.out.startsWith(address+' ') && r.out.toLowerCase().trim().split(/\s+/).includes(name);
  const once=(r,name)=>called(r,'ping',name) && r.code===0 &&
    (r.args.length===1 || (r.args[0]==='-c' && Number(r.args[1])===1));
  const reply=(r,name,address)=>once(r,name) && r.out.toLowerCase().startsWith('ping '+name+' ('+address+')\n') &&
    r.out.includes('64 bytes from '+address+':') && r.out.endsWith('1 received, 0% packet loss\n');

  // Accept an alias on the existing line or on its own line. Reject conflicting
  // duplicates even when the first row alone would produce the expected ping.
  function configured(s,exit,desk){
    if(!A.can(s,hosts,4,'ucenik'))return false;
    const rows=A.hostRows(s,'ucenik');
    const required={localhost:loop,ubuntu:machine,pristupnik:gateway,izlaz:exit,pult:desk};
    return Object.entries(required).every(([name,address])=>{
      const found=rows.flatMap(row=>row.names.filter(key=>key.toLowerCase()===name).map(()=>row.address));
      return address ? found.length===1 && found[0]===address : found.length===0;
    });
  }
  const initial=s=>configured(s,loop,null);
  const midway=s=>configured(s,gateway,null);
  const complete=s=>configured(s,gateway,machine);
  function recorded(s,both){
    if(s.fs[report]?.type!=='file' || !A.can(s,report,4,'ucenik'))return false;
    const output=(name,address)=>A.commands.ping({s,args:['-c','1',address],user:'ucenik'})
      .replace('PING '+address+' (','PING '+name+' (');
    const text=output('pult',machine)+(both?output('izlaz',gateway):'');
    return s.fs[report].text.toLowerCase()===text.toLowerCase();
  }

  A.workshops.push({
    id:'W14',subject:'OS',ref:'Imena i adrese',title:'Zašto pogrešno ime ipak dobiva odgovor?',
    intro:'Školska redakcija provjerava računalo za prijelom novina. Ime `izlaz` treba voditi do pristupnika, a `pult` do mrežne adrese računala. Istraži pogrešan i nepotpun popis imena pa ostavi dokaz za sljedeću smjenu.',
    prerequisites:['OS13'],view:'network',
    setup(s){s.fs[hosts].text+='127.0.0.1 izlaz\n';},
    phases:[
      {
        title:'Priprema · tri različite adrese',minutes:15,
        theory:'Adresa IPv4 sastoji se od četiri broja odvojena točkama. Naredba `ip addr` prikazuje mrežna sučelja i njihove adrese. Povratno sučelje `lo` vodi do samog računala. Sučelje `enp0s3` spaja ga sa školskom mrežom. Broj iza kose crte označava duljinu mrežnog prefiksa. Za provjeru odjeka upisuješ adresu bez tog nastavka.\nNaredbom `ip route` čitaš putove kojima računalo šalje podatke. Iza `default via` nalazi se zadani pristupnik koji prosljeđuje promet kad nema preciznijeg puta. Oznaka `src` u tablici pokazuje izvornu adresu koju računalo koristi za taj put. Naredba `ping -c 1 CILJ` traži jedan odjek. Cilj može biti adresa ili ime koje računalo prethodno pretvara u adresu. Ovdje su svi odgovori simulirani.',
        example:['ip addr show','ping -c 1 127.0.0.1','ip route show'],
        explain:'Odjek s `127.0.0.1` potvrđuje povratnu vezu unutar računala. Adresa u retku `inet` uz `enp0s3` i adresa iza `default via` imaju druge uloge. Zabilježi obje za usporedbu.',
        tasks:[
          task('Prikaži sučelja i njihove IPv4 adrese. Pronađi adresu školskog računala uz `enp0s3`.',
            'Upotrijebi `ip` s radnjom za adrese. Usporedi oba retka `inet`.',
            'ip addr',(s,r)=>ip(r,'addr')),
          task('Prikaži tablicu usmjeravanja. Koju adresu moraš dobiti kad provjeravaš pristupnik?',
            'U prikazu putova potraži `default via`. Adresa iza `src` pripada ovom računalu.',
            'ip route',(s,r)=>ip(r,'route'))
        ]
      },
      {
        title:'Pokus A · ime prije ispravka',minutes:15,
        theory:'Datoteka `/etc/hosts` lokalni je popis veza između adresa i imena. Redak počinje adresom. Iza nje slijedi ime i po želji dodatna imena, odnosno aliasi. Znak `#` uvodi komentar do kraja retka. Naredba `cat /etc/hosts` prikazuje datoteku, a `getent hosts IME` traži zapis za jedno ime.\nNa stvarnom računalu pretraga može uključiti i DNS, mrežni sustav za prevođenje imena u adrese. Ovdje se pretražuje samo lokalni popis. Simulator uzima prvi odgovarajući redak s jednom od triju adresa iz pripreme. U oba pokusa usporedi adresu u zagradama iza imena u ispisu naredbe `ping`.',
        example:['cat /etc/hosts','getent hosts localhost','ping -c 1 localhost'],
        explain:'Ime `localhost` vodi na `127.0.0.1`. U retku `64 bytes from` vidiš tko je odgovorio, a `1 received` označava jedan primljeni odgovor. Ispitaj ime redakcije prije uređivanja datoteke.',
        tasks:[
          task('Bez promjene popisa upitaj `getent` kamo vodi ime `izlaz`. Usporedi rezultat s adresom pristupnika.',
            'Upotrijebi `getent hosts` s imenom `izlaz`. U početnom popisu ono je zasebno upisano uz povratnu adresu.',
            'getent hosts izlaz',(s,r)=>initial(s) && lookup(r,'izlaz',loop)),
          task('Zatraži jedan odjek po imenu `izlaz`. Zabilježi adresu koja odgovara. Još ništa ne mijenjaj.',
            'Za cilj navedi baš ime `izlaz` kako bi provjerio učinak pogrešnog zapisa.',
            'ping -c 1 izlaz',(s,r)=>initial(s) && reply(r,'izlaz',loop))
        ]
      },
      {
        title:'Pokus B · ispravljeno ime',minutes:15,
        theory:'U ovom pokusu promijeni samo adresu koja pripada imenu `izlaz`. Naredba `sudo nano /etc/hosts` otvara datoteku uz administratorske ovlasti potrebne za spremanje. Izmijeni pogrešan redak, spremi promjene i zatvori uređivač. Dodaš li drugi redak s istim imenom, stari zapis može i dalje odlučivati o rezultatu.\nMožeš pripremiti i radnu kopiju. Naredba `grep -v UZORAK DATOTEKA` izostavlja retke koji sadrže zadani tekst. Znak `>` sprema izlaz i zamjenjuje stari sadržaj, a `>>` dopisuje na kraj. Naredba `echo "TEKST"` ispisuje tekst. Pregledaj kopiju prije nego što je naredbom `sudo cp KOPIJA /etc/hosts` preneseš u simulirani sustav.',
        example:['grep -v izlaz /etc/hosts > ~/primjer.txt','echo "127.0.0.1 proba" >> ~/primjer.txt','cat ~/primjer.txt'],
        explain:'U radnoj kopiji ostaju tri izvorna imena i primjer novog imena `proba`. Izostavljanje cijelog retka ovdje je prikladno jer je `izlaz` jedino ime u tom retku. Za pokus zadrži izvorna imena i dodaj ispravan zapis za `izlaz`.',
        tasks:[
          task('Ispravi `izlaz` tako da se pojavljuje samo jednom i vodi na zadani pristupnik. Sačuvaj imena `localhost`, `ubuntu` i `pristupnik` uz njihove adrese. Zatim provjeri `izlaz` upitom `getent`.',
            'U uređivaču zamijeni samo adresu uz `izlaz` adresom iza `default via`. Ime `pult` još ne dodaj. Nakon spremanja ponovi prvi upit iz pokusa A.',
            ['grep -v izlaz /etc/hosts > ~/izmjena.txt','echo "192.168.56.1 izlaz" >> ~/izmjena.txt','cat ~/izmjena.txt','sudo cp ~/izmjena.txt /etc/hosts','getent hosts izlaz'],
            (s,r)=>midway(s) && lookup(r,'izlaz',gateway)),
          task('Ponovi provjeru jednim odjekom po imenu `izlaz`. Usporedi broj odgovora i adresu pošiljatelja s pokusom A.',
            'Zadrži isto ime i isti broj zahtjeva. Adresa u zagradama mora odgovarati zapisu `default via`.',
            'ping -c 1 izlaz',(s,r)=>midway(s) && reply(r,'izlaz',gateway))
        ]
      },
      {
        title:'Samostalna primjena · nestalo ime računala',minutes:25,
        theory:'Ako `getent hosts IME` ne pronađe lokalni zapis, ne ispisuje redak i vraća izlazni status 2. Status je broj kojim naredba označava ishod. Vrijednost 0 označava uspjeh. Naredba `echo $?` prikazuje status prethodne naredbe. Za nepoznato ime `ping` javlja `Name or service not known` prije slanja zahtjeva.\nPokus s brojčanom adresom zaobilazi pretraživanje imena. Zato možeš odvojeno provjeriti adresu. Prije ispravka usporedi oba ishoda. Za dodavanje imena možeš ga dopisati iza postojećeg imena u odgovarajućem retku ili na zasebnom retku uz istu adresu.',
        example:['getent hosts ubuntu','echo $?','ping -c 1 192.168.56.20'],
        explain:'Ime `ubuntu` već postoji, pa je status upita 0. Brojčani cilj pripada sučelju `enp0s3` ovog računala. Odgovor s vlastite adrese sam po sebi ne dokazuje da računalo može dosegnuti drugi uređaj.',
        tasks:[
          task('Upitom `getent` provjeri postoji li ime `pult`. Očekuješ prazan rezultat. Pričekaj s uređivanjem.',
            'Ponovi oblik upita iz primjera s imenom `pult`. Status 2 očekivani je dokaz.',
            'getent hosts pult',(s,r)=>midway(s) && called(r,'getent','pult') && r.args[0]==='hosts' && r.code===2 && r.out===''),
          task('Pokušaj dobiti jedan odjek po imenu `pult`. Zabilježi poruku prije ispravka.',
            'Upotrijebi `ping` s jednim zahtjevom i imenom koje nedostaje. Poruka o nepoznatom imenu ovdje je traženi ishod.',
            'ping -c 1 pult',(s,r)=>midway(s) && called(r,'ping','pult') && r.code===2 &&
              (r.args.length===1 || Number(r.args[1])===1) && r.out.includes('Name or service not known')),
          task('Bez izmjena zatraži jedan odjek izravno s IPv4 adrese sučelja `enp0s3`. Što objašnjava različite ishode?',
            'Adresa ovog računala nalazi se uz `enp0s3` u pripremi. Izostavi `/24`.',
            'ping -c 1 192.168.56.20',(s,r)=>midway(s) && reply(r,machine,machine)),
          task('Dodaj `pult` samo jednom kao ime adrese sučelja `enp0s3`. Sačuvaj sve četiri postojeće veze imena i adresa. Upitom `getent` provjeri novi zapis.',
            'U `sudo nano /etc/hosts` dodaj `pult` iza `ubuntu` u istom retku, odvojeno razmakom. Spremi, zatvori i provjeri novo ime.',
            ['cp /etc/hosts ~/izmjena.txt','echo "192.168.56.20 pult" >> ~/izmjena.txt','cat ~/izmjena.txt','sudo cp ~/izmjena.txt /etc/hosts','getent hosts pult'],
            (s,r)=>complete(s) && lookup(r,'pult',machine))
        ]
      },
      {
        title:'Dijagnostika · dokaz za sljedeću smjenu',minutes:20,
        theory:'Redakciji treba dokaz koja adresa odgovara na svako ime. Spremi cjelovite ispise provjere odjeka. Kad ispis preusmjeriš u datoteku, rezultat možeš pregledati naredbom `cat`. Usporedi adresu u prvom retku svakog ispisa s ulogama adresa iz pripreme. Broj odgovora bez adrese može zavarati, kao u pokusu A.',
        example:['ping -c 1 localhost > ~/uzorak.txt','ping -c 1 ubuntu >> ~/uzorak.txt','cat ~/uzorak.txt'],
        explain:'U uzorku prvi ispis provjerava povratnu vezu, a drugi vlastitu mrežnu adresu. Za predaju koristi imena redakcije. Ako slučajno prepišeš prvi ispis, ponovno izradi datoteku pa dopiši drugi.',
        tasks:[
          task('Spremi u `~/odjeci.txt` samo potpuni ispis provjere jednog odjeka po imenu `pult`. Rezultat mora biti čitljiv korisniku `ucenik`.',
            'Upotrijebi `ping` s jednim zahtjevom i znakom `>`. Kao cilj navedi ime redakcije za ovo računalo.',
            'ping -c 1 pult > ~/odjeci.txt',(s,r)=>complete(s) && once(r,'pult') && r.redirect===report && recorded(s,false)),
          task('U istu datoteku dopiši cjelovit ispis jednog odjeka po imenu `izlaz`. Sačuvaj prvi ispis i sve ispravljene zapise imena.',
            'Upotrijebi `>>`. Provjeri datoteku naredbom `cat ~/odjeci.txt`. Redom očekuješ adresu računala i adresu pristupnika.',
            'ping -c 1 izlaz >> ~/odjeci.txt',(s,r)=>complete(s) && once(r,'izlaz') && r.redirect===report && recorded(s,true))
        ]
      }
    ],
    predict:{
      q:'U A ime `izlaz` vodi na povratnu adresu. U B promijeniš samo njegov zapis na adresu pristupnika. Obje adrese u simulatoru odgovaraju. Što očekuješ za `ping -c 1 izlaz`?',
      options:['Samo B dobiva odgovor.','Oba dobivaju po jedan odgovor, svaki s druge adrese.','U oba odgovara isti pristupnik.'],
      answer:1,why:'U A odgovara samo računalo na `127.0.0.1`. U B odgovara pristupnik na `192.168.56.1`. Broj primljenih odgovora ostaje isti.'
    },
    finish:{
      q:'Na drugom simuliranom računalu ime `vrata` treba označavati pristupnik. Odjek po imenu dolazi s adrese iza `src`, a odjek po adresi iza `default via` također uspije. Što prvo treba provjeriti?',
      options:['Je li ime `vrata` povezano s vlastitom adresom umjesto s adresom pristupnika.','Treba li povećati broj odjeka da se odabere pristupnik.','Je li u naredbi `ping` izostavljen nastavak `/24`.'],
      answer:0,why:'U ovoj tablici `src` pokazuje adresu samog računala. Uspjeh brojčane provjere pristupnika uz pogrešnu adresu dobivenu za ime upućuje na zapis imena.'
    },
    verify:[
      {label:'U /etc/hosts svako ime ima jedan ispravan zapis. Pult vodi na 192.168.56.20, izlaz na 192.168.56.1. Očuvani su localhost, ubuntu i pristupnik.',check:complete},
      {label:'Korisnik ucenik može pročitati ~/odjeci.txt s dvama potpunim ispisima po jednog odjeka, prvo pult pa izlaz.',check:s=>recorded(s,true)}
    ]
  });
})();
