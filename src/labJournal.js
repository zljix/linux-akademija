/* Školski red za ispis. Dnevnik događaja i snimka reda dva su odvojena izvora. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[solution],check});
  const queue='/srv/red.txt', proof='/home/ucenik/cekanje.log';
  const status='09:01  P17 CEKA\n09:01  P18 ZAVRSENO\n09:01  P19 ZAVRSENO\n';
  const captured={journal:[]};
  for(const [tag,message,priority] of [
    ['systemd','Pokrenut je školski poslužitelj.',6],
    ['ispis','P17 [info] Zahtjev je zaprimljen.',6],
    ['ispis','P18 [info] Zahtjev je zaprimljen.',6],
    ['ispis','P17 [warning] Odgovor pisača kasni.',4],
    ['skener','S23 [err] Prekinut je prijenos slike.',3],
    ['ispis','P18 [err] Prvi pokušaj nije uspio.',3],
    ['ispis','P18 [info] Ponovljeni ispis je potvrđen.',6],
    ['ispis','P19 [info] Zahtjev je zaprimljen.',6],
    ['ispis','P19 [info] Ispis je potvrđen.',6]
  ])A.logEvent(captured,tag,message,priority);
  const reference=(...args)=>A.commands.journalctl({s:captured,args});
  const all=reference('-t','ispis'), alerts=reference('-t','ispis','-p','warning');
  const job=id=>all.split('\n').filter(line=>line.includes(' '+id+' ')).join('\n')+'\n';
  const matches=(s,path,data)=>s.fs[path]?.type==='file'&&s.fs[path].text===data&&A.can(s,path,4,'ucenik');
  const evidence=s=>matches(s,proof,job('P17'))&&matches(s,queue,status);
  const note='P17 treba provjeriti';
  const noted=s=>{
    const last=s.journal.filter(e=>e.tag==='dezurstvo').at(-1);
    return !!last&&last.priority===4&&last.user==='ucenik'&&last.message===note;
  };

  // Read the effective filters as well as the actual output. A count from another
  // file or a manually copied line must not count as a journal query.
  function query(r,tag,priority,limit,pipe){
    if(r.code!==0||r.pipeline?.length!==(pipe?2:1))return false;
    const first=r.pipeline[0];
    if(first.cmd!=='journalctl'||first.code!==0||pipe&&r.cmd!==pipe)return false;
    const opts={};
    for(let i=0;i<first.args.length;i++){
      const key=first.args[i];
      if(key==='--no-pager'||key==='-b')continue;
      if(!['-n','-p','-t'].includes(key)||Object.hasOwn(opts,key))return false;
      opts[key]=first.args[++i];
    }
    const p=opts['-p'];
    const level=p==='err'?'3':p==='warning'?'4':p;
    return opts['-t']===tag&&level===priority&&opts['-n']===limit;
  }
  const count=(r,priority,data)=>query(r,'ispis',priority,undefined,'wc')&&
    r.args.length===1&&r.args[0]==='-l'&&r.out===data.trimEnd().split('\n').length+'\n';
  const select=(r,id)=>query(r,'ispis',undefined,undefined,'grep')&&
    r.args.at(-1)?.toUpperCase()===id&&r.args.slice(0,-1).every(opt=>/^-[Fi]+$/.test(opt));
  const byTag='journalctl -t ispis', warnings=byTag+' -p warning';
  A.workshops.push({
    id:'W10',subject:'SIS',ref:'Dnevnici',title:'Koja potvrda još čeka ispis?',
    intro:'U tajništvu su zatražili tri ispisa. Istraži zašto se prijavljena pogreška i stanje reda razlikuju. Sačuvaj dokaze i zabilježi što treba provjeriti.',
    prerequisites:['L07','L08','SIS10'],view:'files',
    setup(s){
      s.journal=captured.journal.map(e=>({...e}));
      A.put(s,queue,status,0o444,'root','root');
    },
    phases:[
      {
        title:'Priprema · čitanje zapisa',minutes:15,
        theory:'Dnevnik bilježi događaje po vremenu. `journalctl -b` prikazuje zapise od zadnjeg pokretanja. Iza vremena i imena računala čitaj oznaku izvora, primjerice `ispis` ili `skener`. U porukama o ispisu slovo P i broj označavaju posao. Isti se broj pojavljuje tijekom obrade tog posla.\nOpcija `-t OZNAKA` izdvaja jedan izvor, a `-n BROJ` uzima toliko posljednjih zapisa nakon filtriranja. U ovoj simulaciji pregledavaš jedan ciklus pokretanja.',
        example:['journalctl -t skener -n 1'],
        explain:'Poruka skenera pripada drugom poslu. U dnevniku potraži tri razine ozbiljnosti, od informacije `info` preko upozorenja `warning` do pogreške `err`. Usporedit ćeš prikaz svih razina s prikazom od praga upozorenja.',
        tasks:[
          task('Prikaži sve zapise od zadnjeg pokretanja opcijom `-b`. Pronađi oznake za skeniranje i ispis.',
            'Pokreni journalctl s opcijom za trenutačno pokretanje, bez ograničenja broja redaka.',
            'journalctl -b',(s,r)=>query(r)&&r.args.includes('-b')&&r.out===reference()),
          task('Izdvoji samo posljednja dva zapisa s oznakom `ispis`. Odnose li se na isti posao?',
            'Spoji odabir oznake i ograničenje broja zapisa.',
            byTag+' -n 2',(s,r)=>query(r,'ispis',undefined,'2')&&r.out===reference('-t','ispis','-n','2'))
        ]
      },
      {
        title:'Pokus A · sve razine ozbiljnosti',minutes:15,
        theory:'Prioritet zapisa opisuje ozbiljnost događaja. U primjeru su informacije `info` (6), upozorenja `warning` (4) i pogreške `err` (3). Manji broj znači veću ozbiljnost. Školski program ispisuje naziv prioriteta i u tekstu poruke radi lakše usporedbe.\nNaredbom `wc -l` brojiš retke. Okomita crta `|` šalje ispis prethodne naredbe sljedećoj naredbi. Svaki je događaj ovdje zapisan u jednom retku.',
        example:['journalctl -t skener','journalctl -t skener | wc -l'],
        explain:'Rezultat 1 znači jedan zapis za taj izvor. Jedan posao može imati više zapisa, od zaprimanja do potvrde.',
        tasks:[
          task('Prikaži sve događaje s oznakom `ispis`. Ukloni ograničenje broja redaka iz pripreme.',
            'Zadrži samo filtar po oznaci. Ako si slučajno dodao poruku među školske zapise, odaberi Vrati zadnji korak.',
            byTag,(s,r)=>query(r,'ispis')&&r.out===all),
          task('Cjevovodom prebroji sve prikazane zapise o ispisu.',
            'Nakon iste naredbe dodaj `| wc -l`.',
            byTag+' | wc -l',(s,r)=>count(r,undefined,all))
        ]
      },
      {
        title:'Pokus B · prag upozorenja',minutes:15,
        theory:'Promijeni samo prag ozbiljnosti. U naredbi `journalctl` opcija `-p warning` prikazuje upozorenja i sve ozbiljnije događaje. Filtar čita prioritet iz podataka zapisa. Usporedi oznake poslova i redoslijed događaja s ispisom iz pokusa A.',
        example:['journalctl -t skener -p warning'],
        explain:'Pogreška skenera ima prioritet 3 pa prolazi kroz prag 4. U oba pokusa za ispis zadrži istu oznaku izvora.',
        tasks:[
          task('Za oznaku `ispis` prikaži upozorenja i ozbiljnije događaje. Pronađi brojeve poslova.',
            'Upotrijebi `-t` za izvor i `-p` za prag. Prihvati i pogreške.',
            warnings,(s,r)=>query(r,'ispis','4')&&r.out===alerts),
          task('Istim cjevovodom kao u A prebroji događaje uz novi prag. Usporedi broj i sadržaj zapisa.',
            'Zadrži oba filtra iz prethodnog zadatka i proslijedi izlaz u wc.',
            warnings+' | wc -l',(s,r)=>count(r,'4',alerts))
        ]
      },
      {
        title:'Samostalna primjena · provjera ishoda',minutes:25,
        theory:'Opcija `-p err` izdvaja pogreške i ozbiljnije događaje. Za praćenje cijelog posla ukloni prag pa u cjevovodu izdvoji njegov broj pomoću `grep -F BROJ`. Opcija `-F` traži zadani tekst doslovno.\nZnakom `>` preusmjeravaš izlaz u datoteku i zamjenjuješ prethodni sadržaj. `cat PRVA DRUGA` ispisuje dvije datoteke redom. U `/srv/red.txt` nalazi se zasebna snimka reda za ispis iz 09:01, nakon događaja iz školskog dnevnika.',
        example:['journalctl -t ispis | grep -F P19'],
        explain:'Za P19 vidiš početak i potvrdu ispisa. Ista dva koraka potraži za preostale poslove. Redoslijed zapisa može promijeniti zaključak o tome što treba prijaviti.',
        tasks:[
          task('Za izvor `ispis` postavi prag pogreške. Zabilježi broj posla u dobivenom retku.',
            'Uz oznaku ispisa koristi `-p err`. Broj posla nalazi se ispred oznake ozbiljnosti u poruci.',
            byTag+' -p err',(s,r)=>query(r,'ispis','3')&&r.out===reference('-t','ispis','-p','err')),
          task('Za posao iz prethodnog retka prikaži cijeli slijed poruka iz izvora `ispis`. Upotrijebi cjevovod s naredbom `grep`. Kako je prošao ponovljeni pokušaj?',
            'Vrati prikaz iz pokusa A, zatim izdvoji retke koji sadrže P18.',
            byTag+' | grep -F P18',(s,r)=>select(r,'P18')&&r.out===job('P18')),
          task('Za posao s upozorenjem o kašnjenju izdvoji cijeli slijed iz izvora `ispis`. Pomoću `grep` i preusmjeravanja spremi ga u `~/cekanje.log`.',
            'Usporedi poruke iz pokusa B. Za P17 spremi i zaprimanje i upozorenje. Upotrijebi jedan znak `>`.',
            byTag+' | grep -F P17 > ~/cekanje.log',(s,r)=>select(r,'P17')&&r.redirect===proof&&matches(s,proof,job('P17'))),
          task('Naredbom `cat` zajedno prikaži `~/cekanje.log` i `/srv/red.txt`. Za koji posao nedostaje potvrda ispisa, a snimka kaže `CEKA`?',
            'Navedi obje putanje u istoj naredbi. Usporedi broj posla iz izdvojenih redaka sa stanjem u 09:01.',
            'cat ~/cekanje.log /srv/red.txt',(s,r)=>r.cmd==='cat'&&r.code===0&&evidence(s)&&
              r.args.length===2&&[queue,proof].every(p=>r.args.some(a=>A.path(s,a)===p))&&
              [job('P17')+status,status+job('P17')].includes(r.out))
        ]
      },
      {
        title:'Dijagnostika · bilješka za dežurstvo',minutes:20,
        theory:'Naredba `logger -t OZNAKA -p PRIORITET "poruka"` dodaje poruku u simulirani dnevnik. Opcija `-p` ovdje postavlja prioritet nove poruke. Uz `journalctl` ista opcija odabire prag za čitanje. Za vlastite zaključke koristi zasebnu oznaku. Poruka u dnevniku sama po sebi ne mijenja stanje reda niti pokreće pisač.',
        example:['journalctl -t dezurstvo','journalctl -t ispis -n 1'],
        explain:'Poruka `No entries` znači da nema zapisa za tu oznaku. Najnoviji zapis ispisa govori samo o posljednjem poslu. Za prijavu se osloni na sačuvane retke i snimku reda.',
        tasks:[
          task('Kao `ucenik` dodaj upozorenje s oznakom `dezurstvo` i tekstom `BROJ treba provjeriti`. Umjesto BROJ upiši oznaku posla koji još čeka, zajedno sa slovom P.',
            'Pregledaj red s oznakom CEKA. Uz logger navedi oznaku dezurstvo i prioritet warning. Dovoljno je zapisati broj posla i zadani tekst.',
            'logger -t dezurstvo -p warning "'+note+'"',(s,r)=>r.cmd==='logger'&&r.code===0&&r.user==='ucenik'&&
               s.journal.at(-1)?.tag==='dezurstvo'&&noted(s)&&evidence(s)),
          task('Prikaži samo posljednje upozorenje ili ozbiljniji zapis s oznakom `dezurstvo`. Provjeri broj posla u vlastitoj prijavi.',
            'Spoji tri opcije naredbe journalctl. Ako je broj pogrešan, novom porukom pod istom oznakom ispravi prijavu.',
            'journalctl -t dezurstvo -p warning -n 1',(s,r)=>query(r,'dezurstvo','4','1')&&noted(s)&&
              r.out.endsWith(': '+note+'\n'))
        ]
      }
    ],
    predict:{
      q:'U A vidiš sve zapise ispisa. U B dodaješ prag upozorenja. Koji će zapisi među `info`, `warning` i `err` ostati vidljivi u B?',
      options:['Samo `warning`','`warning` i `err`','`info` i `warning`'],answer:1,
      why:'U A je sedam zapisa. U B ostaju upozorenje i pogreška. Filtar skriva i kasniju potvrdu uspjeha pa iz ta dva retka još ne možeš zaključiti koji posao čeka.'
    },
    finish:{
      q:'U drugoj učionici pregled pogrešaka pokazuje da je prekinut prijenos dokumenta. Kako provjeriti je li dokument ipak stigao primatelju?',
      options:['Ponoviti pregled samo s istim pragom','Upisati poruku o uspjehu pomoću loggera','Pregledati i kasnije informacije za taj posao te provjeriti potvrdu primitka'],answer:2,
      why:'Poruka o prekidu opisuje jedan pokušaj. Kasniji zapis i potvrda primatelja daju podatke o ishodu prijenosa.'
    },
    verify:[
      {label:'U ~/cekanje.log sačuvana su oba izvorna retka za P17, a snimka /srv/red.txt ostala je neizmijenjena',check:evidence},
      {label:'Račun ucenik pod oznakom dezurstvo zadnji je zapisao upozorenje „P17 treba provjeriti”',check:noted}
    ]
  });
})();
