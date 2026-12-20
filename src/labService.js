/* Dvosat OS-a • dva nastavna servisa zvjezdarnice i obrada snimki. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const unit=(s,key,active,enabled)=>s.services[key]?.active===active && s.services[key].enabled===enabled;
  const untouched=s=>unit(s,'cron',true,true) && unit(s,'ssh',false,false) && unit(s,'smbd',false,false) &&
    (!s.services.apache2 || unit(s,'apache2',false,false));
  const jobs=(s,ni)=>s.processes.some(p=>p.pid===421 && p.user==='ucenik' && p.name==='render' && p.ni===ni) &&
    s.processes.some(p=>p.pid===425 && p.user==='ucenik' && p.name==='indeks' && p.ni===5);
  const stage=(s,enabled,ni=0,capturing=true)=>untouched(s) && jobs(s,ni) &&
    unit(s,'snimanje',capturing,enabled) && unit(s,'prijenos',false,true);
  const ready=s=>untouched(s) && unit(s,'snimanje',true,true) && unit(s,'prijenos',true,true);

  // Check the command and its result. Both "disabled" and "inactive" are expected observations.
  const call=(r,op,name)=>r.cmd==='systemctl' && r.args.filter(v=>v!=='--no-pager' && v!=='--type=service')
    .map(v=>v.replace(/\.service$/,'')).join(' ')===op+' '+name;
  const enabled=(r,value)=>call(r,'is-enabled','snimanje') && r.code===(value?0:1) &&
    r.out===(value?'enabled\n':'disabled\n');
  const active=r=>call(r,'is-active','snimanje') && r.code===0 && r.out==='active\n';
  const status=(r,name,running)=>call(r,'status',name) && r.code===(running?0:3) &&
    r.out.includes(name+'.service\n') && r.out.includes('Loaded: loaded (enabled)') &&
    r.out.includes(running?'Active: active (running)':'Active: inactive (dead)');
  const memory=(s,r)=>r.cmd==='free' && r.code===0 && r.args[0]==='-m' && r.out===A.commands.free({s,args:['-m']});
  const processes=(r,all)=>{
    if(r.cmd!=='ps'||r.code!==0)return false;
    const [header,...rows]=r.out.trimEnd().split('\n');
    const labels=header.split('\t');
    const fields=(all?['PID','USER','NI','RSS','COMM']:['PID','NI','RSS','COMM']);
    if(!fields.every(key=>labels.includes(key)))return false;
    return all?['systemd','cron','snimanje','render','indeks'].every(name=>
      rows.some(row=>row.split('\t')[labels.indexOf('COMM')]===name)):
      rows.length===1 && rows[0].split('\t')[labels.indexOf('COMM')]==='render';
  };
  const runningList=r=>r.cmd==='systemctl' && r.code===0 &&
    r.args.filter(a=>!['--type=service','--no-pager','--state=running'].includes(a)).join(' ')==='list-units' &&
    r.out.includes('snimanje.service loaded active running') && r.out.includes('cron.service loaded active running') &&
    !r.out.includes('prijenos.service');
  const checkEnable='systemctl is-enabled snimanje',checkActive='systemctl is-active snimanje';

  A.workshops.push({
    id:'W8',subject:'OS',ref:'Procesi i servisi',title:'Zašto prijenos snimki čeka?',
    intro:'Školska zvjezdarnica obrađuje fotografije neba. Pripremi automatsko pokretanje snimanja, smanji prioritet obrade i istraži zašto prijenos snimki čeka. Sačuvaj ostale procese i servise.',
    prerequisites:['OS03','OS04','OS05'],view:'system',
    setup(s){
      s.services.snimanje={active:true,enabled:false,pid:318};
      s.services.prijenos={active:false,enabled:true,pid:319};
    },
    phases:[
      {
        title:'Priprema · računalo zvjezdarnice',minutes:15,
        theory:'Proces je pokrenuti primjerak programa. Naredba `ps -e` obuhvaća procese svih korisnika. Opcija `-o pid,user,ni,rss,comm` bira broj procesa, vlasnika, vrijednost nice za raspoređivanje procesorskog vremena, zauzeće radne memorije u KiB i ime programa. Broj procesa zovemo PID.\nNaredba `free -m` u MiB prikazuje radnu memoriju (RAM) i prostor na disku za privremeni smještaj memorijskih stranica (swap). Jedan MiB ima 1024 KiB. U retku `Mem` stupac `available` procjenjuje koliko se još RAM-a može dati programima. Stupac `free` prikazuje trenutačno slobodan RAM.',
        example:['ps -p 412 -o pid,user,ni,rss,comm','free -h'],
        explain:'Opcija `-p 412` odabire samo ljusku Bash. Njezinih 12 288 KiB iz stupca RSS odgovara 12 MiB. Za usporedbu tijekom vježbe koristi `free -m` jer `-h` zaokružuje velike količine.',
        tasks:[
          task('Prikaži sve procese sa stupcima PID, USER, NI, RSS i COMM. Pronađi PID programa `render` koji obrađuje slike. Usporedi njegov RSS s onim procesa `snimanje`.',
            'Uz `ps` odaberi sve korisnike i popis stupaca odvojen zarezima.',
            'ps -e -o pid,user,ni,rss,comm',(s,r)=>stage(s,false) && processes(r,true)),
          task('Prikaži RAM i swap u MiB. Zabilježi vrijednost `available` na retku `Mem`. Trebat će ti nakon promjene prioriteta.',
            'Iza `free` dodaj opciju za MiB. Stanje računala zasad ostavi nepromijenjeno.',
            'free -m',(s,r)=>stage(s,false) && memory(s,r))
        ]
      },
      {
        title:'Pokus A · ručno pokrenuto snimanje',minutes:15,
        theory:'Servis obavlja posao u pozadini. Na ovom simuliranom Ubuntuu njime upravlja systemd. Servisi `snimanje` i `prijenos` pripremljeni su samo za ovu vježbu. Prvi prikuplja slike, drugi je zadužen za njihov prijenos. Simulator prikazuje njihova stanja bez stvarnog rada s kamerom ili mrežom.\nUpit `systemctl is-enabled IME` ispituje postavku automatskog pokretanja. Za ovdašnje servise `enabled` znači uključeno, `disabled` isključeno. Upit `systemctl is-active IME` ispituje trenutačni rad. Odgovor `active` znači da servis radi.',
        example:['systemctl is-enabled cron','systemctl is-active cron'],
        explain:'Servis `cron` ima uključeno automatsko pokretanje i trenutačno radi. Pri provjeri isključenog automatskog pokretanja očekuj status naredbe 1 i riječ `disabled`. To je koristan rezultat provjere.',
        tasks:[
          task('Za `snimanje` samostalnim upitom `is-enabled` utvrdi postavku automatskog pokretanja. Zasad ništa ne mijenjaj.',
            'Upotrijebi prvi upit iz primjera s imenom servisa za snimanje.',
            checkEnable,(s,r)=>stage(s,false) && enabled(r,false)),
          task('Za isti servis provjeri `is-active`. Usporedi odgovor s procesom koji si pronašao na početku.',
            'Provjeri trenutačni rad bez pokretanja ili zaustavljanja servisa.',
            checkActive,(s,r)=>stage(s,false) && active(r))
        ]
      },
      {
        title:'Pokus B · automatsko pokretanje',minutes:15,
        theory:'Naredba `sudo systemctl enable IME` uključuje automatsko pokretanje servisa pri podizanju ovog sustava. `sudo` poziva jednu naredbu s administratorskim ovlastima. U ovom pokusu promijeni samo tu postavku. Računalo ostaje uključeno.',
        example:['systemctl status snimanje'],
        explain:'Zajednički pregled `status` prikazuje postavku u retku `Loaded` i sadašnje stanje u retku `Active`. Usporedit ćeš ista dva kratka upita kao u pokusu A.',
        tasks:[
          task('Uključi automatsko pokretanje servisa `snimanje` pa ponovi provjeru `is-enabled`. Ostale servise i procese ostavi kako jesu.',
            'Za promjenu koristi `enable` uz `sudo`. Zatim provjeri novu postavku zasebnim upitom.',
            ['sudo systemctl enable snimanje',checkEnable],(s,r)=>stage(s,true) && enabled(r,true)),
          task('Ponovi `is-active` za `snimanje`. Koji se od dva odgovora promijenio između A i B?',
            'Upotrijebi isti upit za trenutačni rad kao u pokusu A.',
            checkActive,(s,r)=>stage(s,true) && active(r))
        ]
      },
      {
        title:'Samostalna primjena · obrada i stanka',minutes:25,
        theory:'Pri natjecanju za procesor veća vrijednost nice obično znači manji udio procesorskog vremena. Naredba `renice -n VRIJEDNOST -p PID` postavlja novu vrijednost. Prije zahvata provjeri PID i vlasnika. U simulatoru promjena nice sama po sebi ostavlja zauzeće memorije istim.\nZa vrijeme stanke trenutačni rad servisa mijenjaš naredbama `sudo systemctl stop IME` i `sudo systemctl start IME`. Upit `systemctl list-units --type=service` u modelu prikazuje pokrenute servise.',
        example:['ps -p 425 -o pid,ni,rss,comm','systemctl list-units --type=service'],
        explain:'Ostavi vrijednost NI procesa `indeks` na 5. Na popisu servisa potraži `cron` i `snimanje`. Za servis koji nedostaje zatraži pojedinačni pregled prije izmjene.',
        tasks:[
          task('Nastavi obradu slika uz manji prioritet. Postavi NI procesa `render` na 12. Zasebno prikaži njegov PID, NI, RSS i COMM. Očuvaj proces `indeks`.',
            'Pronađi broj procesa u pripremi. Tu vrijednost upotrijebi uz `-p` i kod promjene i kod provjere.',
            ['renice -n 12 -p 421','ps -p 421 -o pid,ni,rss,comm'],(s,r)=>stage(s,true,12) && processes(r,false)),
          task('Ponovi mjerenje RAM-a u MiB prije stanke u snimanju. Usporedi `available` s početnim ispisom. Je li promjena NI oslobodila memoriju?',
            'Upotrijebi istu naredbu kao u drugom zadatku. Usporedi i RSS obrade prije i poslije promjene prioriteta.',
            'free -m',(s,r)=>stage(s,true,12) && memory(s,r)),
          task('Na početku stanke zaustavi samo `snimanje`. Prikaži njegov `status` i provjeri da je automatsko pokretanje ostalo uključeno.',
            'Upotrijebi `stop`. Za zaustavljeni servis očekuj `inactive (dead)` i izlazni status 3 pri provjeri.',
            ['sudo systemctl stop snimanje','systemctl status snimanje'],(s,r)=>stage(s,true,12,false) && status(r,'snimanje',false)),
          task('Stanka je završila. Ponovno pokreni `snimanje` pa prikaži popis aktivnih servisa naredbom `systemctl list-units`. Uoči koji servis zvjezdarnice nedostaje.',
            'Nakon `start` prikaži jedinice vrste `service`. Pričekaj s promjenama na servisu za prijenos.',
            ['sudo systemctl start snimanje','systemctl list-units --type=service'],(s,r)=>stage(s,true,12) && runningList(r))
        ]
      },
      {
        title:'Dijagnostika · prijenos snimki',minutes:20,
        theory:'Servis može imati uključeno automatsko pokretanje i sada biti zaustavljen. Upit `systemctl status IME` razlikuje zaustavljeni servis od nepoznatog imena. Za postojeći zaustavljeni servis u simulaciji dobivaš retke `Loaded` i `Active` te izlazni status 3. Iz samog stanja ne možeš zaključiti tko ga je zaustavio.\nRadnja `disable` isključuje automatsko pokretanje. Uz `--now` ujedno zaustavlja servis. Za nastavak prijenosa sačuvaj postojeću postavku pokretanja.',
        example:['systemctl status snimanje'],
        explain:'Za snimanje vidiš `enabled` i `active (running)`. Iste dvije informacije traži za prijenos. U ovoj vježbi uspjeh se odnosi na stanje servisa. Provjera jesu li slike stvarno prenesene tražila bi dodatne dokaze.',
        tasks:[
          task('Ispitaj `prijenos` jednim upitom `status` prije promjene. Koji redak objašnjava zašto trenutačno nema prijenosa?',
            'Usporedi retke `Loaded` i `Active`. Provjeri točan naziv servisa.',
            'systemctl status prijenos',(s,r)=>stage(s,true,12) && status(r,'prijenos',false)),
          task('Pokreni `prijenos` odmah, uz zadržavanje automatskog pokretanja. Zajedničkim upitom `status` potvrdi obje postavke za prijenos. Zadrži snimanje, obradu uz NI 12 i ostale servise.',
            'Upotrijebi `start` pa zatraži `status` za isti servis. Očekuješ `active (running)` i `enabled`.',
            ['sudo systemctl start prijenos','systemctl status prijenos'],(s,r)=>ready(s) && jobs(s,12) && status(r,'prijenos',true))
        ]
      }
    ],
    predict:{
      q:'Snimanje je pokrenuto ručno, a automatsko pokretanje je isključeno. U B uključuješ samo automatsko pokretanje. Koje odgovore očekuješ za taj servis?',
      options:['Snimanje radi u oba pokusa. Samo je u B uključeno automatsko pokretanje.','Snimanje će raditi tek u B.','U B će snimanje biti zaustavljeno do sljedećeg podizanja sustava.'],
      answer:0,why:'Odgovor na `is-enabled` promijenio se iz `disabled` u `enabled`. Upit `is-active` oba puta daje `active`. Snimanje je već radilo prije promjene postavke.'
    },
    finish:{
      q:'Školski servis za ispis sada radi i ima uključeno automatsko pokretanje. Treba ga zaustaviti do kraja održavanja i sačuvati tu postavku. Kojom radnjom dobivaš traženo stanje?',
      options:['`disable` bez opcije `--now`','`stop`','`enable`'],
      answer:1,why:'Radnja `stop` zaustavlja servis i čuva postojeću postavku pokretanja. Radnja `disable` sama isključuje automatsko pokretanje, a servis koji radi ostaje aktivan.'
    },
    verify:[
      {label:'Snimanje i prijenos rade uz automatsko pokretanje. Cron ostaje aktivan i omogućen, a ostali servisi isključeni.',check:ready},
      {label:'Obrada render traje uz NI 12. Proces indeks zadržava NI 5.',check:s=>jobs(s,12)}
    ]
  });
})();
