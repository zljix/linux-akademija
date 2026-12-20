/* UFW u učionici. Uspoređujemo isti zahtjev uz obrnut redoslijed dvaju pravila. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const numbered='sudo ufw status numbered', verbose='sudo ufw status verbose';
  const listing='klijent smbclient -L ubuntu', page='klijent curl http://ubuntu';
  const hostname='klijent ssh ucenik@ubuntu hostname';
  const remove='sudo ufw delete deny 445/tcp';
  const services=['smbd','apache2','ssh'];
  const running=s=>services.every(name=>s.services[name].active);
  const conflict=(s,first)=>running(s)&&s.ufw.active&&s.ufw.policy==='allow'&&s.ufw.rules.length===2&&
    s.ufw.rules.every(r=>r.port===445)&&s.ufw.rules[0].action===first&&
    s.ufw.rules[1].action===(first==='deny'?'allow':'deny');
  const before=s=>conflict(s,'deny');
  const reversed=s=>conflict(s,'allow');
  // The two exceptions apply to different ports, so their relative order is immaterial.
  const publishing=s=>s.ufw.active&&s.ufw.rules.length===2&&['smbd','apache2'].every(name=>{
    const q=A.networkCheck(s,name);
    return q.reachable&&s.ufw.rules.some(r=>r.port===q.port&&r.action==='allow');
  });
  const restricted=s=>s.ufw.active&&s.ufw.policy==='deny'&&s.services.ssh.active&&
    !s.ufw.rules.some(r=>r.port===22)&&!A.networkCheck(s,'ssh').allowed;
  const ready=s=>restricted(s)&&publishing(s);
  const status=(s,r,mode)=>r.cmd==='ufw'&&r.code===0&&r.user==='root'&&
    r.args[0]==='status'&&r.args[1]===mode&&r.out===A.commands.ufw({s,user:'root',args:['status',mode]});
  const client=(r,name,code)=>r.cmd==='klijent'&&r.network?.service===name&&r.network.active&&
    r.code===code&&r.network.allowed===(code===0)&&r.network.reachable===(code===0)&&
    (code===0?!!r.out:r.out.includes('Connection timed out'));
  const directory=r=>client(r,'smbd',0)&&/razmjena\s+Disk/.test(r.out);
  const ssh=(r,code)=>client(r,'ssh',code)&&r.args.at(-1)==='hostname'&&(code!==0||r.out.endsWith('\nubuntu\n'));

  A.workshops.push({
    id:'W18',subject:'SIS',ref:'Vatrozid',title:'Redoslijed pravila vatrozida',
    intro:'Uredništvo školskog godišnjaka treba portal i dijeljenu mapu. Za pristup mapi postoje dva suprotna pravila. Otkrij koje vrijedi pa dopusti samo potrebne veze. Sva tri servisa trebaju ostati pokrenuta.',
    prerequisites:['SIS12','SIS13','SIS15'],view:'network',
    setup(s){
      for(const name of services)s.services[name].active=true;
      s.ufw={active:true,policy:'allow',rules:[{port:445,action:'deny'},{port:445,action:'allow'}]};
    },
    phases:[
      {
        title:'Priprema · što sluša na poslužitelju?',minutes:15,
        theory:'Radiš na konzoli virtualnog poslužitelja ubuntu. Servis koji sluša čeka zahtjeve na svom TCP priključku. Samba dijeli mape preko 445/tcp (proces smbd), portal koristi HTTP na 80/tcp (apache2), a SSH služi za udaljeni rad na 22/tcp (sshd).\nU naredbi `ss -ltnp` slovo l bira priključke koji slušaju, t bira TCP, n prikazuje brojeve, a p dodaje procese. Uz `sudo` vidiš i procese drugih korisnika. UFW je vatrozid koji ovdje filtrira dolazne TCP veze s drugog računala. Naredba `sudo ufw status verbose` prikazuje i zadanu politiku za njih.',
        example:['ss -ltn','sudo ufw status'],
        explain:'U prvom ispisu poveži brojeve iza dvotočke s trima servisima. U drugom ispisu vidiš pravila za 445/tcp. ALLOW znači dopuštenje, a DENY zabranu. Za priključke bez pravila u detaljnom prikazu potraži riječ iza oznake Default uz incoming.',
        tasks:[
          task('Prikaži TCP priključke koji slušaju, njihove brojeve i imena procesa za sva tri servisa.',
            'Upotrijebi sudo i ss. Među opcije uključi l, t, n i p.',
            'sudo ss -ltnp',(s,r)=>before(s)&&r.cmd==='ss'&&r.user==='root'&&r.code===0&&
              [...'ltnp'].every(flag=>r.args.join('').includes(flag))&&
              /:22 .*sshd/.test(r.out)&&/:80 .*apache2/.test(r.out)&&/:445 .*smbd/.test(r.out)),
          task('Prikaži detaljan status UFW-a sa zadanom politikom. Koja odluka vrijedi za dolaznu vezu ako za priključak nema pravila?',
            'Dodaj verbose iza status. Pronađi zadanu odluku za incoming.',
            verbose,(s,r)=>before(s)&&status(s,r,'verbose'))
        ]
      },
      {
        title:'Pokus A · zabrana ispred dopuštenja',minutes:15,
        theory:'Naredba `sudo ufw status numbered` prikazuje pravila s rednim brojevima. Prati samo retke koji se odnose na traženi priključak.\nNaredbom `smbclient -L IME` tražiš popis dijeljenih mapa. Oznaka `klijent` pokreće provjeru s drugog virtualnog računala u učionici. Zahtjev `klijent smbclient -L ubuntu` ide prema 445/tcp kroz vatrozid. U ovom modelu blokiranje uzrokuje istek vremena čekanja. U stvarnoj mreži sama poruka o isteku ne otkriva uzrok.',
        example:['smbclient -L localhost','klijent --help'],
        explain:'Lokalni zahtjev na localhost pokazuje da Samba nudi mapu razmjena. Klijentska provjera prolazi kroz pravila ulaza. Nema veze sa stvarnom mrežom.',
        tasks:[
          task('Prikaži numerirani popis pravila UFW-a prije izmjena. Pronađi brojeve zabrane i dopuštenja za 445/tcp.',
            'Zamijeni verbose opcijom numbered.',
            numbered,(s,r)=>before(s)&&status(s,r,'numbered')),
          task('S virtualnog klijenta zatraži popis dijeljenih mapa na poslužitelju ubuntu. Zabilježi poruku i izlazni status.',
            'Ispred smbclient dodaj klijent. Odredište je ubuntu. Istek vremena čekanja ovdje je valjan rezultat pokusa.',
            listing,(s,r)=>before(s)&&client(r,'smbd',1))
        ]
      },
      {
        title:'Pokus B · dopuštenje ispred zabrane',minutes:15,
        theory:'Ispitaj isti zahtjev uz obrnut redoslijed. U simulatoru `sudo ufw deny BROJ/tcp` dodaje zabranu na kraj popisa. Za dopuštenje koristi `allow`. Ako isto pravilo već postoji, ponavljanje ga ostavlja na istom mjestu. Za premještanje ukloni točno određeno pravilo s `sudo ufw delete ODLUKA BROJ/tcp` pa ga dodaj na kraj. Umjesto ODLUKA napiši allow ili deny.',
        example:['sudo ufw delete allow 445/tcp','sudo ufw allow 445/tcp',numbered],
        explain:'Na kopiji je ponovno dodano dopuštenje koje je već bilo zadnje pa je redoslijed ostao isti. U svojem pokusu premjesti zabranu. Zadrži istu politiku i iste servise.',
        tasks:[
          task('Premjesti zabranu za 445/tcp iza dopuštenja za isti priključak. Prikaži oba pravila s rednim brojevima.',
            'Izbriši samo deny za 445/tcp pa ponovno dodaj deny za taj priključak. Na kraju prikaži status numbered.',
            [remove,'sudo ufw deny 445/tcp',numbered],(s,r)=>reversed(s)&&status(s,r,'numbered')),
          task('Ponovi isti klijentski zahtjev za popis dijeljenih mapa. Što se sada vidi u ispisu?',
            'S istog računala zatraži popis pomoću smbclient -L. Usporedi ispis s pokusom A.',
            listing,(s,r)=>reversed(s)&&directory(r))
        ]
      },
      {
        title:'Samostalna primjena · pravila za uredništvo',minutes:25,
        theory:'Portal i razmjena mapa trebaju ostati dostupni. SSH mora nastaviti raditi na poslužitelju, ali pristup s klijenta više nije potreban. Naredbom `klijent ssh ucenik@ubuntu hostname` pripremljeni račun traži ime poslužitelja preko SSH-a.\nAko za priključak nema pravila, odluku određuje zadana politika. Prije promjene dodaj dopuštenja za sve potrebne priključke. Zatim naredbom `sudo ufw default deny incoming` postavi zadanu zabranu dolaznih veza. Ovdje radiš na lokalnoj konzoli pa promjena ne prekida tvoj rad.',
        example:['klijent ssh ucenik@ubuntu whoami','sudo ufw default deny incoming',verbose],
        explain:'U prvom ispisu vidiš ime računa. Na kopiji je zatim uvedena zadana zabrana bez pripreme iznimke za portal. Što bi se tako dogodilo s vezama na 80/tcp? U svojem radu najprije pripremi obje iznimke.',
        tasks:[
          task('Prije novih izmjena s klijenta preko SSH-a zatraži ime poslužitelja. Zašto dobivaš odgovor iako na popisu nema pravila za 22/tcp?',
            'U primjeru umjesto whoami upotrijebi hostname. Prisjeti se početne zadane politike.',
            hostname,(s,r)=>reversed(s)&&ssh(r,0)),
          task('Zadrži početnu zadanu politiku. Ukloni suvišnu zabranu za Sambu i dodaj dopuštenje za portal. Numeriranim prikazom potvrdi da su ostala samo dva dopuštenja.',
            'Ukloni deny za 445/tcp, ostavi allow za 445/tcp i dodaj allow za 80/tcp. Redoslijed pravila za različite priključke ovdje ne utječe na rezultat.',
            [remove,'sudo ufw allow 80/tcp',numbered],(s,r)=>publishing(s)&&running(s)&&s.ufw.policy==='allow'&&status(s,r,'numbered')),
          task('Postavi zadanu zabranu dolaznih veza. Detaljnim statusom potvrdi novu politiku i oba dopuštenja.',
            'Upotrijebi default deny incoming. Provjeri je li UFW aktivan i prikazuje li verbose oba potrebna pravila.',
            ['sudo ufw default deny incoming',verbose],(s,r)=>ready(s)&&status(s,r,'verbose')),
          task('Ponovi klijentski zahtjev za ime poslužitelja preko SSH-a. Potvrdi da je veza blokirana dok servis i dalje radi.',
            'Ponovi zahtjev s hostname. Očekuješ istek vremena čekanja. Ako si zaustavio SSH, vrati ga naredbom sudo systemctl start ssh.',
            hostname,(s,r)=>ready(s)&&ssh(r,255))
        ]
      },
      {
        title:'Dijagnostika · provjera nakon promjene',minutes:20,
        theory:'Nakon ograničavanja pristupa provjeri i veze koje moraju raditi. Naredba `curl http://localhost` traži stranicu na samom poslužitelju. Naredba `klijent curl http://ubuntu` traži je s virtualnog računala uredništva. Zasebno provjeri dijeljenje mapa istim zahtjevom kao u pokusima A i B.',
        example:['curl http://localhost','smbclient -L localhost',verbose],
        explain:'Lokalni odgovori potvrđuju da servisi rade. Usporedi njihove priključke s iznimkama vatrozida pa ponovi provjere iz perspektive uredništva.',
        tasks:[
          task('S klijenta zatraži stranicu školskog HTTP poslužitelja. Potvrdi da portal odgovara uz novu zadanu zabranu.',
            'Upotrijebi klijent i curl. Za portal treba ostati dopuštenje za 80/tcp.',
            page,(s,r)=>ready(s)&&client(r,'apache2',0)&&r.out.includes('Školski HTTP poslužitelj')),
          task('S istog klijenta ponovno prikaži popis dijeljenih mapa. Potvrdi da je nakon izmjene politike i dalje vidljiva mapa razmjena.',
            'Ponovi zahtjev iz pokusa B. Ako veza ne uspije, usporedi sudo ss -ltnp s numeriranim pravilima za 445/tcp.',
            listing,(s,r)=>ready(s)&&directory(r))
        ]
      }
    ],
    predict:{
      q:'Za 445/tcp u A najprije stoji DENY pa ALLOW, a u B najprije ALLOW pa DENY. Što će klijent dobiti kad zatraži popis dijeljenih mapa dok Samba radi?',
      options:['Popis u A, istek vremena u B.','Istek vremena u oba pokusa.','Istek vremena u A, popis u B.'],
      answer:2,why:'Odlučuje prvo pravilo koje odgovara traženom priključku. U A zabrana blokira vezu, u B dopuštenje propušta zahtjev. U oba pokusa postoji pravilo za 445/tcp pa zadana politika ne odlučuje.'
    },
    finish:{
      q:'Na drugom simuliranom računalu svi servisi rade. Aktivan UFW zadano zabranjuje ulaz. Pravila redom glase DENY za 445/tcp, ALLOW za 80/tcp i DENY za 80/tcp. Koje veze klijent može uspostaviti?',
      options:['Samo HTTP.','HTTP i SSH.','Nijednu jer je posljednje pravilo zabrana.'],
      answer:0,why:'Prvi redak odnosi se samo na Sambu. Prvo pravilo za HTTP u drugom retku dopušta vezu. Kasnija zabrana za isti priključak ne mijenja odluku. Za SSH nema pravila pa vrijedi zadana zabrana.'
    },
    verify:[
      {label:'UFW je aktivan i zadano zabranjuje dolazne veze. SSH radi, ali klijentu je blokiran bez zasebnog pravila za 22/tcp.',check:restricted},
      {label:'Na aktivnom vatrozidu postoje samo dopuštenja za 80/tcp i 445/tcp. Portal i Samba dostupni su s klijenta.',check:publishing}
    ]
  });
})();
