/* SIS · kraj privremenog dijeljenja na školskom poslužitelju. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const task=(goal,hint,solution,check)=>({goal,hint,solution:[].concat(solution),check});
  const home='/home/ucenik', share='/srv/razmjena', original=share+'/info.txt';
  const copy=home+'/info.txt', manifest='/opt/jutro.sha256', report=home+'/predaja.txt';
  const notice='Proba školskog zbora u 17 sati.\n';
  const reference=()=>A.sha256(notice)+'  '+copy+'\n';
  const list='smbclient -L localhost', get='smbclient //localhost/razmjena -c "get info.txt"';
  const ports='sudo ss -ltnp', firewall='sudo ufw status verbose';
  const snapshot=s=>A.commands.ss({s,user:'root',args:['-ltnp']})+
    A.commands.ufw({s,user:'root',args:['status','verbose']});
  const pathIs=(s,arg,path)=>{try{return A.path(s,arg)===path}catch{return false}};
  const file=(s,path,owner,mode,text)=>{
    const f=s.fs[path];
    return !!f && f.type==='file' && f.owner===owner && f.group===owner &&
      f.mode===mode && !Object.keys(f.acl).length && f.text===text && A.can(s,path,4,owner);
  };
  const morning=s=>file(s,manifest,'root',0o444,reference()) && A.can(s,manifest,4,'ucenik');
  const local=s=>file(s,copy,'ucenik',0o600,notice);
  const source=(s,mode)=>file(s,original,'root',mode,notice) &&
    A.can(s,share,5,'ucenik') && !A.can(s,share,2,'ucenik') &&
    A.can(s,original,4,'ucenik')===(mode===0o644);
  const running=(s,unit,on)=>s.services[unit].active===on && s.services[unit].enabled===on;
  const services=(s,samba)=>running(s,'ssh',true) && running(s,'smbd',samba) &&
    running(s,'apache2',false) && running(s,'cron',true);
  const rules=(s,samba)=>s.ufw.active && s.ufw.policy==='deny' &&
    s.ufw.rules.length===(samba?2:1) && (samba?[22,445]:[22]).every(port=>
      s.ufw.rules.some(r=>r.port===port && r.action==='allow'));
  const experiment=(s,mode)=>s.user==='ucenik' && s.cwd===home && services(s,true) && rules(s,true) &&
    morning(s) && local(s) && source(s,mode);
  const protectedFiles=s=>morning(s) && source(s,0o600) && !s.fs[copy];
  const handedOver=s=>services(s,false) && rules(s,false) && A.networkCheck(s,'ssh').reachable;
  const recordReady=s=>handedOver(s) && file(s,report,'ucenik',0o600,snapshot(s));
  const ok=(r,cmd,user='ucenik')=>r.cmd===cmd && r.user===user && r.code===0 && !!r.out;
  const visible=r=>ok(r,'smbclient') && r.out.includes('razmjena') && r.out.includes('Disk');
  const request=r=>r.cmd==='smbclient' && r.user==='ucenik' && r.args.includes('//localhost/razmjena') &&
    r.args.includes('get info.txt');
  const start=s=>experiment(s,0o644);
  const limited=s=>experiment(s,0o600);

  A.workshops.push({
    id:'W12',subject:'SIS',ref:'Provjera poslužitelja',title:'Što ostaje nakon ukidanja dijeljenja?',
    intro:'Proba školskog zbora je završila. Tehničaru treba ostati pristup preko SSH-a. Provjeri što se događa s najavom na poslužitelju i s njezinom jutarnjom kopijom, zatvori privremeno dijeljenje i pripremi zapis za primopredaju.',
    prerequisites:['OS14','SIS05','SIS11','SIS12'],view:'network',
    setup(s){
      for(const k of ['ssh','smbd'])Object.assign(s.services[k],{active:true,enabled:true});
      s.ufw={active:true,policy:'deny',rules:[{port:22,action:'allow'},{port:445,action:'allow'}]};
      A.put(s,original,notice,0o644,'root');
      A.put(s,copy,notice,0o600);
      A.put(s,manifest,reference(),0o444,'root');
      A.put(s,report,snapshot(s),0o600);
    },
    phases:[
      {
        title:'Priprema · dvije datoteke i dva servisa',minutes:15,
        theory:'Radi na lokalnoj konzoli simulatora kao `ucenik` iz osobne mape `~`. Samba dijeli mapu `/srv/razmjena` pod imenom `razmjena`. U njoj je izvornik. U `~/info.txt` već postoji jutarnja kopija. Naredba `ls -l PUTANJA` pokazuje prava, vlasnika i grupu. Uz prava `644` vlasnik čita i piše, a svi drugi mogu čitati. Uz `600` smije čitati i pisati samo vlasnik.\nServis za udaljeni rad SSH koristi TCP priključak 22, a Samba u modelu 445. Naredba `sudo ss -ltnp` prikazuje TCP priključke koji slušaju, njihove brojeve i imena procesa.',
        example:['pwd','ls -l ~/info.txt','cat ~/info.txt'],
        explain:'Vlasnik ove kopije je ucenik. Na izvorniku provjeri zasebno tko je vlasnik i tko još smije čitati.',
        tasks:[
          task('Prikaži dugi ispis za izvornik `/srv/razmjena/info.txt`. Pronađi ime vlasnika i prava ostalih.',
            'Uz ls upotrijebi -l i navedi cijelu putanju do datoteke.',
            'ls -l '+original,(s,r)=>start(s) && ok(r,'ls') && r.args.some(a=>pathIs(s,a,original)) &&
              r.out.includes('-rw-r--r--') && r.out.includes('root root') && r.out.includes('info.txt')),
          task('Prikaži brojčani popis TCP priključaka koji slušaju s imenima procesa. Poveži `sshd` i `smbd` s brojevima.',
            'Dodaj -p i pokreni ss uz sudo kako bi se vidjela imena procesa drugih korisnika.',
            ports,(s,r)=>start(s) && ok(r,'ss','root') && ['t','n'].every(f=>r.args.join('').includes(f)) &&
              /:22 .*sshd/.test(r.out) && /:445 .*smbd/.test(r.out))
        ]
      },
      {
        title:'Pokus A · izvornik s pravima 644',minutes:15,
        theory:'`smbclient -L localhost` traži popis dijeljenja na istom računalu. `smbclient //localhost/razmjena -c "get info.txt"` traži prijenos jedne datoteke. Navodnici povezuju radnju i naziv u jedan argument. Prijenos obavljaš kao `ucenik` bez sudo. U simulatoru nakon odbijanja ostaje prethodna lokalna datoteka. Uspješno preuzimanje zamijenit će istoimenu lokalnu kopiju jednakim sadržajem.',
        example:['smbclient //localhost/razmjena -c ls'],
        explain:'Ovdje vidiš ime datoteke unutar dijeljenja. Za pokus zabilježi zasebno ime dijeljenja i rezultat preuzimanja.',
        tasks:[
          task('Kao `ucenik` prikaži popis dijeljenja na `localhost`. Pronađi `razmjena`.',
            'Veliko L označava popis dijeljenja na poslužitelju.',
            list,(s,r)=>start(s) && visible(r)),
          task('Preuzmi `info.txt` preko Sambe iz dijeljenja `razmjena` u svoju osobnu mapu. Ostavi lokalnu kopiju na mjestu.',
            'Radnju "get info.txt" zadaj nakon -c. Prijenos radi iz mape ~.',
            get,(s,r)=>start(s) && request(r) && r.code===0 && r.out.includes('getting file info.txt') &&
              s.smbDownload===copy)
        ]
      },
      {
        title:'Pokus B · izvornik s pravima 600',minutes:15,
        theory:'Promijeni samo prava izvornika. `sudo chmod 600 PUTANJA` daje čitanje i pisanje samo vlasniku, ovdje računu root. Pravo na izmjenu postavke koristiš samo za chmod. Za ponovljena mjerenja vrati se običnom računu `ucenik`. U ovom modelu dijeljenje ostaje konfigurirano dok radi servis smbd.',
        example:['ls -l /srv/razmjena/info.txt ~/info.txt'],
        explain:'Putanje vode do različitih datoteka. Za oba pokusa zadrži iste servise, vatrozid, korisnika i radnu mapu.',
        tasks:[
          task('Postavi `600` samo na `/srv/razmjena/info.txt`. Ponovi prikaz popisa dijeljenja kao u pokusu A.',
            'Vlasnik izvornika je root pa za chmod koristi sudo. Potom izvedi smbclient bez sudo.',
            ['sudo chmod 600 '+original,list],(s,r)=>limited(s) && visible(r)),
          task('Ponovi potpuno isti zahtjev za preuzimanje kao u A. Usporedi ispis i status s prethodnim pokušajem.',
            'Potraži putanju na kojoj je pristup odbijen. Pogrešan naziv dijeljenja ne dokazuje da prava rade.',
            get,(s,r)=>limited(s) && request(r) && r.code===1 && r.out.includes(original+': Permission denied'))
        ]
      },
      {
        title:'Samostalna primjena · kraj dijeljenja',minutes:25,
        theory:'U `/opt/jutro.sha256` tehničar je ostavio pouzdan sažetak jutarnje kopije. Naredba `sha256sum -c POPIS` provjerava sadržaj na putanji iz popisa. Rezultat OK potvrđuje da je provjereni sadržaj jednak jutarnjem.\n`rm PUTANJA` uklanja odabranu datoteku. `test -e PUTANJA` ne ispisuje tekst. U dostupnoj mapi status 0 znači da stavka postoji, 1 da je nema.\nZa ukidanje servisa `sudo systemctl disable --now IME` zaustavlja rad i isključuje automatsko pokretanje. Stanje provjeri s `systemctl status IME`. UFW je vatrozid. `sudo ufw delete allow BROJ/tcp` uklanja iznimku, a `sudo ufw status verbose` prikazuje i zadano pravilo za ulazni promet.',
        example:['cat /opt/jutro.sha256','sudo ufw status verbose'],
        explain:'Putanja u popisu odnosi se na lokalnu kopiju. UFW ima dvije iznimke. U nastavku sačuvaj samo pristup tehničara preko SSH-a. Sve izvodi u simulatoru.',
        tasks:[
          task('Provjeri `~/info.txt` kao `ucenik` prema tehničarevu popisu `/opt/jutro.sha256`. U zaključku izvještaja objasni kako je nakon odbijenog preuzimanja još moguće dobiti OK.',
            'Upotrijebi -c s gotovim popisom. Kopija je nastala prije promjene prava izvornika.',
            'sha256sum -c '+manifest,(s,r)=>limited(s) && ok(r,'sha256sum') && pathIs(s,r.args[1],manifest) &&
              r.results?.length===1 && r.results[0].path===copy && r.results[0].ok),
          task('Ukloni lokalnu kopiju `~/info.txt` iz simulatora. Naredbom `test` provjeri da više ne postoji. Sačuvaj izvornik i tehničarev popis.',
            'Pazi na putanju uz rm. Nakon uklanjanja očekuj status 1 za test -e u osobnoj mapi.',
            ['rm ~/info.txt','test -e ~/info.txt'],(s,r)=>protectedFiles(s) && services(s,true) && rules(s,true) &&
              r.cmd==='test' && r.user==='ucenik' && r.code===1 && r.out==='' && r.args[0]==='-e' &&
              pathIs(s,r.args[1],copy) && A.can(s,home,5,'ucenik')),
          task('Zaustavi Sambu (`smbd`) i isključi njezino automatsko pokretanje. Prikaži njezin status. Zadrži SSH i zasad ne mijenjaj UFW.',
            'Potvrdi oznake disabled i inactive. Status naredbe 3 očekuje se za neaktivan servis.',
            ['sudo systemctl disable --now smbd','systemctl status smbd'],
            (s,r)=>protectedFiles(s) && services(s,false) && rules(s,true) && r.cmd==='systemctl' && r.code===3 &&
              r.out.includes('smbd.service') && r.out.includes('inactive') && r.out.includes('disabled')),
          task('Ukloni iznimku za `445/tcp` pa detaljnim statusom UFW-a potvrdi zadanu zabranu i jedinu iznimku za `22/tcp`. SSH mora ostati aktivan i uključen za automatsko pokretanje.',
            'Ostavi zadano pravilo deny. Ukloni staro dopuštenje s delete allow pa provjeri status uz verbose.',
            ['sudo ufw delete allow 445/tcp',firewall],(s,r)=>protectedFiles(s) && handedOver(s) && ok(r,'ufw','root') &&
              r.out.includes('Default: deny (incoming)') && /22\/tcp\s+ALLOW/.test(r.out))
        ]
      },
      {
        title:'Dijagnostika · zastarjeli zapis',minutes:20,
        theory:'U `~/predaja.txt` tehničar još vidi priključak 445. Datoteka je snimka stanja u trenutku izrade. Usporedi je sa svježim ispisom. Za provjeru s drugog virtualnog računala u simulatoru služi `klijent ssh ucenik@ubuntu hostname`. Odgovor mora biti ime poslužitelja.\nZnak `>` zamjenjuje sadržaj zapisom iz naredbe, a `>>` dodaje na kraj. U zapis najprije spremi cijeli prikaz priključaka i procesa, zatim dopiši detaljan status vatrozida.',
        example:['cat ~/predaja.txt','sudo ss -ltnp'],
        explain:'Stara datoteka pokazuje prijašnje stanje. Svježim ispisom utvrdi što sada sluša, a zasebnom provjerom potvrdi pristup klijenta.',
        tasks:[
          task('Provjeri pristup s virtualnog klijenta preko SSH-a. Zatraži ime računala i potvrdi odgovor `ubuntu`.',
            'Ispred ssh dodaj oznaku klijent. Odredište je ucenik@ubuntu, a naredba je hostname.',
            'klijent ssh ucenik@ubuntu hostname',(s,r)=>protectedFiles(s) && handedOver(s) && ok(r,'klijent') &&
              r.network?.service==='ssh' && r.network.reachable && r.args.at(-1)==='hostname' && r.out.endsWith('\nubuntu\n')),
          task('Osvježi `~/predaja.txt`. Spremi izlaz `sudo ss -ltnp` pa dopiši izlaz `sudo ufw status verbose`. Zadrži vlasnika `ucenik` i prava `600`. Naredbom `cat` prikaži cijeli novi zapis.',
            'Prvi izlaz usmjeri s >, drugi s >>. Ako si stvorio novu datoteku, provjeri prava i po potrebi postavi 600.',
            [ports+' > ~/predaja.txt',firewall+' >> ~/predaja.txt','cat ~/predaja.txt'],
            (s,r)=>recordReady(s) && ok(r,'cat') && r.args.some(a=>pathIs(s,a,report)) && r.out===snapshot(s))
        ]
      }
    ],
    predict:{
      q:'U A datoteka vlasnika root ima prava 644, a u B prava 600. Samba u oba pokusa prikazuje dijeljenje razmjena. Što očekuješ pri ponovnom preuzimanju kao ucenik?',
      options:['Preuzimanje uspijeva samo u A.','Preuzimanje uspijeva u oba pokusa jer se vidi ime dijeljenja.','Preuzimanje uspijeva samo u B.'],
      answer:0,why:'Popis prikazuje ime dijeljenja. Pri preuzimanju simulator dodatno provjerava pristup izvorniku. Nakon promjene na 600 može ga pročitati samo vlasnik root. Već preuzeta kopija ima zasebna prava.'
    },
    finish:{
      q:'U drugoj učionici jučerašnji izvještaj pokazuje da SSH radi. Kako ćeš provjeriti može li ovlašteno računalo sada doći do poslužitelja preko SSH-a?',
      options:['Na poslužitelju ću provjeriti je li za SSH uključeno automatsko pokretanje.','Na poslužitelju ću prikazati TCP priključke koji slušaju.','S ovlaštenog klijenta zatražit ću ime računala preko SSH-a i provjeriti odgovor.'],
      answer:2,why:'Stari izvještaj vrijedi za trenutak izrade. Na poslužitelju možeš provjeriti postavke i slušanje. Uspješan zahtjev s klijenta dodatno potvrđuje prolazak kroz vatrozid i odgovor preko SSH-a.'
    },
    verify:[
      {label:'Izvornik u /srv/razmjena pripada računu root s pravima 600. Tehničarev popis ostao je sačuvan, a ~/info.txt uklonjen.',check:protectedFiles},
      {label:'SSH radi i pokreće se automatski, Samba je isključena, UFW dopušta samo 22/tcp i ~/predaja.txt s pravima 600 sadrži oba aktualna ispisa.',check:recordReady}
    ]
  });
})();
