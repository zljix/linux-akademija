/* Dvosati SIS-a na istom virtualnom računalu kroz sve faze pojedine vježbe. */
(() => {
  'use strict';
  const A = globalThis.LA;
  const task = (goal,hint,solution,check) => ({goal,hint,solution:[].concat(solution),check});
  const ok = (r,cmd) => r.cmd===cmd && r.code===0;
  const arg = (s,r,path) => r.args.some(a => {
    try { return A.path(s,a)===path; } catch { return false; }
  });
  const text = (s,p) => s.fs[p]?.type==='file' ? s.fs[p].text : undefined;
  const owned = (s,p,mode) => s.fs[p]?.owner==='ucenik' && s.fs[p].mode===mode &&
    !Object.keys(s.fs[p].acl||{}).length;

  const source = '/srv/termin.txt', list = '/srv/nastavnik.sha256';
  const packet = '/home/ucenik/termin.gpg', copy = '/home/ucenik/obnova.txt';
  const original = 'Robotika 14\n', changed = 'Robotika 15\n';
  const reference = () => A.sha256(original)+'  '+source+'\n';
  const trusted = s => text(s,list)===reference() && s.fs[list].owner==='root' && s.fs[list].mode===0o444;
  const checkList = (s,r,match) => trusted(s) && r.cmd==='sha256sum' && arg(s,r,list) &&
    r.code===(match?0:1) && r.out.includes(source+': '+(match?'OK':'FAILED')) &&
    !!r.results?.some(x=>x.path===source && !x.unreadable && x.ok===match);
  const sealed = s => owned(s,packet,0o600) && A.envelopeMatches(s,packet,original);
  const restricted = s => owned(s,source,0o600) && !A.can(s,source,4,'marko');
  const recovered = s => sealed(s) && owned(s,copy,0o600) && text(s,copy)===original;
  const working = (s,value) => sealed(s) && restricted(s) && text(s,source)===value;
  const gpg = (r,action,from,to) => ok(r,'gpg') && r.envelope?.action===action &&
    r.envelope.source===from && r.envelope.target===to;
  const marko = (s,r) => r.cmd==='cat' && r.user==='marko' && arg(s,r,source);
  const readAsMarko = 'sudo -u marko cat '+source, compare = 'sha256sum -c '+list;

  A.workshops.push({
    id:'W3',subject:'SIS',ref:'Pristup i cjelovitost podataka',title:'Tko može pročitati termin radionice?',
    intro:'Pripremi kopiju rasporeda robotike. Usporedi što Marko može pročitati prije i nakon promjene prava. Zatim otkrij pogrešan sat i vrati odobreni termin.',
    prerequisites:['SIS03','SIS05','SIS06'],view:'files',
    setup(s){
      A.put(s,source,original,0o644);
      A.put(s,list,reference(),0o444,'root','root');
    },
    phases:[
      {
        title:'Priprema · odobreni termin',minutes:15,
        theory:'Povjerljivost znači da podatke mogu čitati samo ovlašteni korisnici. Cjelovitost ovdje provjeravamo usporedbom sadržaja s odobrenim primjerkom. Nastavnik je dao pouzdan popis sa SHA-256 sažetkom i putanjom datoteke. `cat` prikazuje tekst, a `sha256sum -c POPIS` ponovo računa sažetak za navedenu putanju. `OK` znači da se sažeci podudaraju.',
        example:['cat /srv/nastavnik.sha256','ls -l /srv/termin.txt'],
        explain:'Na kraju prvog retka vidiš putanju koju treba provjeriti. Prava `-rw-r--r--` znače da vlasnik može čitati i pisati, a grupa i ostali čitati.',
        tasks:[
          task('Kao `ucenik` pročitaj `/srv/termin.txt`. Koji je sat upisan?', 'Pročitaj sadržaj datoteke s terminom pomoću `cat`.',
            'cat '+source,(s,r)=>ok(r,'cat') && r.user==='ucenik' && arg(s,r,source) && r.out===original),
          task('Provjeri termin prema popisu `/srv/nastavnik.sha256`. Očekuješ `OK`.', 'Opciji `-c` predaj popis sažetaka.',
            compare,(s,r)=>text(s,source)===original && checkList(s,r,true))
        ]
      },
      {
        title:'Pokus A · kopija i otvoreni tekst',minutes:15,
        theory:'Otvoreni tekst možeš čitati bez dešifriranja. `gpg -o IZLAZ -c ULAZ` simulira simetrično šifriranje u zasebnu datoteku. U vježbi paket upućuje na spremljeni tekst i nema stvarne kriptografske zaštite. Koristi samo pripremljeni primjer. Ne upisuj lozinke ni osobne podatke. `sudo -u marko` izvodi jednu naredbu kao Marko.',
        example:['gpg --version','sudo -u marko whoami'],
        explain:'Prvi ispis upozorava na simulaciju. Drugi potvrđuje s kojeg ćeš računa ispitati pristup.',
        tasks:[
          task('Spremi simulirani paket za `/srv/termin.txt` kao `termin.gpg` u svojoj početnoj mapi. Zadrži izvorna prava 644.', 'Iza `-o` navedi novo ime, a iza `-c` izvornu putanju. Ako ime već postoji, sačuvaj stari paket pod drugim imenom pomoću `mv`.',
            'gpg -o termin.gpg -c '+source,(s,r)=>gpg(r,'encrypt',source,packet) && sealed(s) && owned(s,source,0o644) && text(s,source)===original),
          task('Pokušaj kao Marko pročitati `/srv/termin.txt` naredbom `cat`. Prati dobivaš li tekst ili pogrešku.', 'Ispitaj izvornik u mapi `/srv`, bez nastavka `.gpg`.',
            readAsMarko,(s,r)=>marko(s,r) && !r.code && r.out===original && sealed(s) && owned(s,source,0o644))
        ]
      },
      {
        title:'Pokus B · promjena prava',minutes:15,
        theory:'Sada mijenjaš samo prava izvornika. `chmod 600 DATOTEKA` daje čitanje i pisanje vlasniku te uklanja prava grupe i ostalih. Zadrži isti sadržaj, paket i račun za testiranje.',
        example:['ls -l /srv/termin.txt termin.gpg'],
        explain:'Paket i izvornik imaju zasebna prava pristupa. Prati prva tri skupa oznaka za vlasnika, grupu i ostale.',
        tasks:[
          task('Postavi prava `600` samo na `/srv/termin.txt`.', 'Upotrijebi `chmod` na otvorenom tekstu.',
            'chmod 600 '+source,(s,r)=>ok(r,'chmod') && arg(s,r,source) && working(s,original)),
          task('Ponovi potpuno isti pokušaj čitanja kao Marko. Potvrdi da je pristup odbijen.', 'Očekivana poruka je `Permission denied`. Moraš pokušati pročitati postojeću datoteku.',
            readAsMarko,(s,r)=>working(s,original) && marko(s,r) && r.code===1 && r.out.includes(source+': Permission denied'))
        ]
      },
      {
        title:'Samostalna primjena · pomak za jedan sat',minutes:25,
        theory:'Simuliraj pogrešan unos. `echo "redak" > PUTANJA` zamjenjuje cijeli sadržaj i dodaje prijelaz u novi redak. `FAILED` za čitljivu datoteku znači da se sažetak promijenio. `gpg -o NOVA -d PAKET` vraća spremljeni tekst pod novim imenom. Zadrži oba teksta kako bi ih usporedio naredbom `sha256sum PRVA DRUGA`.',
        example:['sha256sum /srv/termin.txt','cat /srv/nastavnik.sha256'],
        explain:'Sažetak trenutačnog sadržaja još odgovara odobrenom. Promjena prava u pokusu B nije promijenila tekst.',
        tasks:[
          task('U `/srv/termin.txt` zamijeni jedini redak tekstom `Robotika 15`. Zadrži prava 600 i završni prijelaz u novi redak.', 'Upotrijebi `echo` i jedan znak `>` ili promijeni samo broj u uređivaču `nano`.',
            'echo "Robotika 15" > '+source,(s,r)=>!r.code && (r.redirect===source || (r.cmd==='nano' && r.saved===true && r.path===source)) && working(s,changed)),
          task('Istim nastavnikovim popisom dokaži odstupanje. Ne stvaraj novi popis.', 'Izvedi provjeru kao u pripremi. Očekuješ `FAILED` uz čitljiv izvornik.',
            compare,(s,r)=>working(s,changed) && checkList(s,r,false)),
          task('Iz `termin.gpg` vrati odobreni tekst u novu datoteku `obnova.txt` u početnoj mapi. Sačuvaj pogrešan termin za usporedbu.', 'Zadaj izlaz opcijom `-o` i paket opcijom `-d`. Ako izlazna datoteka već postoji, prvo je preimenuj pomoću `mv`.',
            'gpg -o obnova.txt -d termin.gpg',(s,r)=>gpg(r,'decrypt',packet,copy) && recovered(s) && working(s,changed)),
          task('Jednom naredbom prikaži sažetke za `obnova.txt` i `/srv/termin.txt`. Koji odgovara nastavnikovu zapisu?', 'Usporedi po 64 znamenke. Ovdje izračunaj oba sažetka bez `-c`.',
            'sha256sum obnova.txt '+source,(s,r)=>ok(r,'sha256sum') && recovered(s) && working(s,changed) &&
              arg(s,r,copy) && arg(s,r,source) && r.out.includes(A.sha256(original)) && r.out.includes(A.sha256(changed)))
        ]
      },
      {
        title:'Dijagnostika · je li termin vraćen?',minutes:20,
        theory:'Provjera prema popisu uvijek čita datoteku na putanji iz popisa. Ispitaj zašto je rezultat i dalje `FAILED` iako je povrat iz paketa uspio. `cp IZVOR ODREDIŠTE` kopira sadržaj na odredište. Prije kopiranja provjeri redoslijed imena.',
        example:['cat obnova.txt','cat /srv/termin.txt','cat /srv/nastavnik.sha256'],
        explain:'Obnovljena datoteka sadrži 14, a radna 15. Nastavnikov zapis upućuje na radnu datoteku u `/srv`.',
        tasks:[
          task('Kopiraj provjereni sadržaj iz `obnova.txt` na `/srv/termin.txt`. Zadrži oba primjerka i paket s pravima 600.', 'U naredbi `cp` prvo navedi obnovljenu kopiju, zatim punu putanju radne datoteke.',
            'cp obnova.txt '+source,(s,r)=>ok(r,'cp') && arg(s,r,copy) && arg(s,r,source) && recovered(s) && working(s,original)),
          task('Ponovi provjeru prema `/srv/nastavnik.sha256` i potvrdi `OK` za radnu datoteku.', 'Ponovi naredbu iz pripreme. Ako i dalje dobivaš `FAILED`, provjeri koji je tekst na putanji iz popisa.',
            compare,(s,r)=>checkList(s,r,true) && recovered(s) && working(s,original))
        ]
      }
    ],
    predict:{
      q:'U A spremamo paket, a u B mijenjamo prava izvornika s 644 na 600. Kada će Marko moći pročitati izvornik?',
      options:['U oba pokusa','Samo u pokusu A','Ni u jednom pokusu'],answer:1,
      why:'Stvaranje paketa ostavilo je otvoreni izvornik na mjestu. Tek su prava 600 uskratila Marku čitanje.'
    },
    finish:{
      q:'U drugoj skupini provjera vraća OK, ali Ana i dalje može pročitati tuđi privatni dokument. Što treba provjeriti?',
      options:['Prava pristupa dokumentu i njegovim kopijama','Broj znamenki sažetka','Je li naziv paketa dovoljno dug'],answer:0,
      why:'Podudaranje sažetka potvrđuje podudaranje sadržaja s referencom. Tko može čitati primjerke utvrđuje se zasebno.'
    },
    verify:[
      {label:'Termin u /srv odgovara nastavnikovu popisu, ima prava 600 i Marko ga ne može čitati',check:s=>trusted(s) && restricted(s) && text(s,source)===original},
      {label:'termin.gpg i obnova.txt čuvaju odobreni termin s pravima 600',check:recovered}
    ]
  });

  const local = 'curl http://localhost', remote = 'klijent curl http://ubuntu';
  const filtered = s => s.ufw.active && s.ufw.policy==='deny';
  const before = s => filtered(s) && !s.ufw.rules.length && s.services.apache2.active && s.services.ssh.active;
  const onlyHTTP = s => filtered(s) && A.networkCheck(s,'apache2').allowed &&
    s.ufw.rules.every(rule=>rule.action!=='allow' || rule.port===80);
  const serving = s => onlyHTTP(s) && s.services.apache2.active && s.services.ssh.active;
  const here = r => ok(r,'curl') && r.out.includes('Školski HTTP');
  const client = (r,service,active,allowed,code) => r.cmd==='klijent' && r.network?.service===service &&
    r.network.active===active && r.network.allowed===allowed && r.network.reachable===(active && allowed) &&
    r.code===code && !!r.out;
  const page = r => client(r,'apache2',true,true,0) && r.out.includes('Školski HTTP');
  const stopped = s => onlyHTTP(s) && !s.services.apache2.active && !s.services.apache2.enabled && s.services.ssh.active;

  A.workshops.push({
    id:'W4',subject:'SIS',ref:'Servisi i vatrozid',title:'Zašto se školska stranica ne otvara?',
    intro:'Na poslužitelju Ubuntu radi školski portal. Provjeri što vidi drugo računalo, dopusti samo HTTP i istraži kvar pri kojem dopuštena veza ipak ne uspijeva.',
    prerequisites:['SIS11','SIS12','SIS13'],view:'network',
    setup(s){
      s.services.apache2.active=true;
      s.services.apache2.enabled=false;
      s.services.ssh.active=true;
      s.ufw={active:true,policy:'deny',rules:[]};
    },
    phases:[
      {
        title:'Priprema · servis i vatrozid',minutes:15,
        theory:'Servis koji sluša čeka vezu na određenom priključku. Apache za HTTP koristi 80/tcp, a SSH za udaljeni rad 22/tcp. `sudo ss -ltnp` prikazuje TCP priključke koji slušaju, njihove brojeve i procese. Vatrozid UFW filtrira dolazni promet. `sudo ufw status verbose` prikazuje i zadano pravilo za promet bez iznimke.',
        example:['systemctl status apache2','systemctl status ssh'],
        explain:'Oznaka `active (running)` pokazuje da proces sada radi. `disabled` govori da automatsko pokretanje nije uključeno.',
        tasks:[
          task('Prikaži brojeve TCP priključaka koji slušaju i imena procesa za HTTP i SSH.', 'Uz `sudo ss` spoji opcije `l`, `t`, `n` i `p`. Pronađi apache2 i sshd.',
            'sudo ss -ltnp',(s,r)=>before(s) && ok(r,'ss') && r.args.join('').includes('n') &&
              /:80 .*apache2/.test(r.out) && /:22 .*sshd/.test(r.out)),
          task('Detaljno provjeri UFW. Potvrdi da je aktivan i da zadano blokira dolazni promet.', 'U detaljnom statusu potraži `deny (incoming)`.',
            'sudo ufw status verbose',(s,r)=>before(s) && ok(r,'ufw') && r.out.includes('Status: active') && r.out.includes('Default: deny (incoming)'))
        ]
      },
      {
        title:'Pokus A · bez iznimke',minutes:15,
        theory:'`curl` traži sadržaj stranice. Adresa `http://localhost` označava sam poslužitelj. Zahtjev s drugog računala prolazi kroz ulazna pravila UFW-a. Oznaka `klijent` pripada simulatoru i prebacuje jednu provjeru na školsko računalo 192.168.56.10. Ono poznaje poslužitelj 192.168.56.20 pod imenom `ubuntu`. Nema stvarnog mrežnog prometa.',
        example:['klijent --help'],
        explain:'Usporedi dvije točke provjere. Bez oznake `klijent` radiš na poslužitelju. Klijent za isti portal koristi adresu `http://ubuntu`.',
        tasks:[
          task('Zatraži lokalnu stranicu na `http://localhost`. Pronađi naziv školskog poslužitelja.', 'Upotrijebi `curl` izravno na poslužitelju.',
            local,(s,r)=>before(s) && here(r)),
          task('S virtualnog klijenta zatraži `http://ubuntu` bez promjene pravila. Zabilježi razliku.', 'Ispred `curl` dodaj `klijent`. Poruka `timed out` označava istek vremena čekanja.',
            remote,(s,r)=>before(s) && client(r,'apache2',true,false,28))
        ]
      },
      {
        title:'Pokus B · jedna iznimka',minutes:15,
        theory:'Zadrži isti servis, klijenta i adresu. Promijeni samo dopuštenje za HTTP. `sudo ufw allow BROJ/tcp` dodaje iznimku za jedan TCP priključak. Vatrozid ostaje uključen, a zadana zabrana i dalje vrijedi za ostale priključke.',
        example:['sudo ufw status numbered'],
        explain:'Prije promjene popis je prazan. Iznimku možeš provjeriti ponavljanjem iste naredbe nakon izmjene.',
        tasks:[
          task('U UFW-u dopusti samo HTTP na `80/tcp`. Zadrži zadanu zabranu pa ponovi lokalni zahtjev iz pokusa A.', 'Dodaj pravilo `allow`, zatim zatraži stranicu na `localhost`. Pogrešno dopuštenje ukloni s `sudo ufw delete allow BROJ/tcp`.',
            ['sudo ufw allow 80/tcp',local],(s,r)=>serving(s) && here(r)),
          task('Ponovi klijentski zahtjev iz pokusa A i potvrdi odgovor portala.', 'Upotrijebi istu adresu `http://ubuntu` i isto klijentsko računalo.',
            remote,(s,r)=>serving(s) && page(r))
        ]
      },
      {
        title:'Samostalna primjena · kvar servisa',minutes:25,
        theory:'Provjeri koje pravilo vrijedi za SSH i ispitaj ga s klijenta. Zatraži ime računala naredbom `klijent ssh ucenik@ubuntu hostname`. Zatim izazovi drugi kvar. `sudo systemctl stop IME` zaustavlja servis bez izmjene UFW-a. Usporedi poruku klijenta s onom iz pokusa A.',
        example:['systemctl status ssh','systemctl status apache2'],
        explain:'Oba servisa rade. Provjeri za koji priključak postoji dopuštenje, a za koji još vrijedi zadana zabrana.',
        tasks:[
          task('Detaljnim pregledom UFW-a potvrdi zadanu zabranu i jedino dopuštenje za 80/tcp.', 'U statusu uz `verbose` potraži `deny (incoming)` i `80/tcp` uz oznaku `ALLOW`.',
            'sudo ufw status verbose',(s,r)=>serving(s) && ok(r,'ufw') && r.out.includes('Default: deny (incoming)') && /80\/tcp\s+ALLOW/.test(r.out)),
          task('S klijenta pokušaj preko SSH-a zatražiti ime poslužitelja. Potvrdi očekivani istek vremena čekanja.', 'Cilj je `ucenik@ubuntu`, a udaljena naredba `hostname`. Ostavi SSH pokrenut.',
            'klijent ssh ucenik@ubuntu hostname',(s,r)=>serving(s) && client(r,'ssh',true,false,255) && r.args.at(-1)==='hostname'),
          task('Zaustavi samo `apache2`. Sačuvaj pravila vatrozida i rad SSH-a.', 'Za trenutačno zaustavljanje koristi `stop`.',
            'sudo systemctl stop apache2',(s,r)=>ok(r,'systemctl') && r.args.includes('stop') && stopped(s)),
          task('Ponovi klijentski HTTP zahtjev. Potvrdi da je sada veza odbijena.', 'Potraži `Connection refused`. Ako vrijeme čekanja opet istječe, pregledaj pravilo za 80/tcp.',
            remote,(s,r)=>stopped(s) && client(r,'apache2',false,true,7))
        ]
      },
      {
        title:'Dijagnostika · povrat portala',minutes:20,
        theory:'U ovom modelu blokiranje uzrokuje istek vremena čekanja, a dopuštena veza bez servisa završava odbijanjem. U stvarnoj mreži sama poruka ne dokazuje uzrok. Usporedi pravila i `systemctl status IME`. Za trenutačni rad služi `start`, za automatsko pokretanje `enable`. Oblik `enable --now` obavlja oboje.',
        example:['sudo ufw status verbose','ss -ltn'],
        explain:'UFW još dopušta promet prema 80/tcp, ali tog priključka nema među onima koji slušaju. Provjeri stanje Apachea.',
        tasks:[
          task('Prikaži status servisa `apache2`. Potvrdi da je neaktivan i da automatsko pokretanje nije uključeno.', 'Traži `inactive` i `disabled`. Izlazni kod 3 očekivan je za neaktivan servis.',
            'systemctl status apache2',(s,r)=>stopped(s) && r.cmd==='systemctl' && r.code===3 &&
              r.out.includes('apache2.service') && r.out.includes('inactive') && r.out.includes('disabled')),
          task('Pokreni Apache sada i uključi automatsko pokretanje. Bez promjene pravila potvrdi povrat portala zahtjevom s klijenta.', 'Upotrijebi `sudo systemctl enable --now apache2` ili odvojeno `enable` i `start`. Na kraju ponovi klijentski HTTP zahtjev.',
            ['sudo systemctl enable --now apache2',remote],(s,r)=>serving(s) && s.services.apache2.enabled && page(r))
        ]
      }
    ],
    predict:{
      q:'Apache radi u oba pokusa. UFW zadano blokira dolazni promet. U B dodajemo samo dopuštenje za 80/tcp. Kada će se stranica otvoriti?',
      options:['Svugdje u oba pokusa','Na poslužitelju i klijentu samo u B','Lokalno u oba pokusa, na klijentu samo u B'],answer:2,
      why:'Lokalni zahtjev ne prolazi kroz pravila za ulaz s drugog računala. Klijentskom je zahtjevu uz aktivan servis trebalo i dopuštenje.'
    },
    finish:{
      q:'Nakon nove izmjene portal radi lokalno. Klijentu istječe vrijeme čekanja, a UFW je aktivan uz zadano deny. Što prvo provjeravaš u modelu?',
      options:['Je li automatsko pokretanje uključeno','Koje pravilo vrijedi za 80/tcp','Je li dopušten i SSH'],answer:1,
      why:'Lokalni je odgovor dokaz da servis sada radi. Pregled UFW-a pokazuje postoji li za HTTP dopuštenje ili ga prethodno pravilo blokira.'
    },
    verify:[
      {label:'UFW je aktivan uz zadano deny i dopušta samo 80/tcp',check:onlyHTTP},
      {label:'Apache radi i pokreće se automatski, a SSH i dalje radi',check:s=>s.services.apache2.active && s.services.apache2.enabled && s.services.ssh.active}
    ]
  });
})();
