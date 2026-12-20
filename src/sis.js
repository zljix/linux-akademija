/* Obrambene vježbe u izdvojenom modelu. Sve su adrese i datoteke nastavne. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const h='/home/ucenik/';
  const task=(goal,hint,sol,check)=>({goal,hint,solution:Array.isArray(sol)?sol:[sol],check});
  const quiz=(q,options,answer,why)=>({q,options,answer,why});
  const lesson=(n,title,intro,theory,example,explain,setup,tasks,question)=>{
    A.lessons.push({id:'SIS'+String(n).padStart(2,'0'), title,intro,theory,example,explain,setup,tasks,quiz:question});
  };
  const ok=(r,cmd,user)=>r.cmd===cmd && !r.code && (!user||r.user===user);
  const arg=(s,r,path)=>r.args.some(a=>{try{return A.path(s,a)===path}catch{return false}});
  const content=(s,p)=>s.fs[p]?.type==='file'?s.fs[p].text:undefined;
  const mode=(s,p,bits)=>s.fs[p]?.mode===bits&&Object.keys(s.fs[p].acl||{}).length===0;
  const show=(cmd,p,user)=> (s,r)=>ok(r,cmd,user)&&arg(s,r,p)&&!!r.out;
  const denied=(p,user)=>(s,r)=>r.user===user&&r.cmd==='cat'&&r.code===1&&arg(s,r,p)&&!!s.fs[p]&&!A.can(s,p,4,user)&&r.out.includes(p+': Permission denied');
  const verified=(s,r,p,good)=>r.cmd==='sha256sum'&&r.results?.some(x=>x.path===p&&!x.unreadable&&x.ok===good)&&(!good||!r.code);
  const locked=(s,p)=>mode(s,p,0o600)&&s.fs[p].owner==='ucenik';
  const intro=()=>{};
  lesson(1,'Tko izvršava naredbu?',
    'Razlikuj vlastiti račun od računa pod kojim se izvršava jedna naredba.',
    'Svaki račun ima ime i broj (UID). Naredba `whoami` prikazuje trenutačni identitet, a `id` i grupe. Grupa sudo u ovom modelu dopušta izvođenje naredbi kao administrator root. Oblik `sudo -u IME NAREDBA` pokreće samo jednu naredbu kao odabrani korisnik. Simulator ne traži lozinku.',
    'sudo -u ana whoami','Ispis je ana. Sljedeća naredba opet se izvodi s tvog računa.',intro,[
      task('Provjeri kako se zove tvoj račun.','Izvedi naredbu za prikaz vlastitog imena.','whoami',(s,r)=>ok(r,'whoami','ucenik')||ok(r,'id','ucenik')&&r.out.trim()==='ucenik'),
      task('Prikaži svoj UID i sve svoje grupe.','Potraži oznake uid i groups.','id',(s,r)=>ok(r,'id','ucenik')&&r.out.includes('uid=1000(')&&r.out.includes('sudo')),
      task('Izvedi `whoami` jednom kao administrator.','Ispred naredbe upiši sudo.','sudo whoami',(s,r)=>ok(r,'whoami','root')),
      task('Pokreni `id` kao Marko i pronađi grupu projekt.','Upotrijebi -u i ime računa marko.','sudo -u marko id',(s,r)=>ok(r,'id','marko')&&r.out.includes('uid=1002(')&&r.out.includes('projekt')),
      task('Dokaži da se bez sudo naredba opet izvodi kao ucenik. Prikaži svoje ime.','Ostaje li promjena identiteta nakon jedne naredbe?','whoami',(s,r)=>s.user==='ucenik'&&ok(r,'whoami','ucenik')&&!r.line.trim().startsWith('sudo '))
    ],quiz('Administrator čita dokument s pomoću sudo. Što time dokazuje?',['Svaki korisnik smije čitati.','Dokument je dostupan tom administratorskom računu.','Dokument je javan.'],1,'Pristup treba zasebno ispitati pod računom kojem je namijenjen.'));

  const d='/srv/tim', p=d+'/uputa.txt', text='Rok je petak.\n';
  const team=(s,dm=0o750,fm=0o640)=>{
    A.put(s,d,null,dm,'ucenik','projekt');
    A.put(s,p,text,fm,'ucenik','projekt');
  };
  const safeTeam=s=>mode(s,p,0o640)&&mode(s,d,0o750)&&[d,p].every(f=>s.fs[f].owner==='ucenik'&&s.fs[f].group==='projekt')&&content(s,p)===text&&A.can(s,p,4,'marko')&&!A.can(s,p,2,'marko')&&!A.can(s,p,4,'iva');
  lesson(2,'Najmanje ovlasti',
    'Marko smije pročitati uputu. Iva nije u grupi projekt i nema pristup.',
    '`ls -l` prikazuje vlasnika, grupu i dozvole. Tri skupa oznaka vrijede za vlasnika, grupu i ostale. Slova r, w i x označuju čitanje, pisanje i izvršavanje. Za direktorij x znači prolazak. Naredba `test -w PUTANJA` ne ispisuje tekst. Izlazni status 0 znači da je pisanje dopušteno, a 1 da uvjet nije ispunjen. Zadnji status čitaš odmah s `echo $?`.',
    'sudo -u ana cat /srv/tim/uputa.txt','Ana čita kao članica grupe projekt. Račun root ne bi bio dobar dokaz.',s=>team(s),[
      task('Prikaži detalje o datoteci `/srv/tim/uputa.txt`.','Upotrijebi dugi ispis ili stat.','ls -l '+p,(s,r)=>show('stat',p)(s,r)||show('ls',p)(s,r)&&r.out.includes('projekt')),
      task('Pročitaj uputu kao marko.','Uz sudo navedi račun prije naredbe cat.','sudo -u marko cat '+p,show('cat',p,'marko')),
      task('Pokušaj kao iva pročitati istu uputu. Očekuje se odbijanje pristupa.','Provjeri da je putanja točna. Odbijanje je ovdje dokaz.','sudo -u iva cat '+p,denied(p,'iva')),
      task('Naredbom test provjeri može li marko pisati u uputu.','Za razliku od pokušaja stvarnog pisanja, test ne dira sadržaj.','sudo -u marko test -w '+p,(s,r)=>r.cmd==='test'&&r.user==='marko'&&r.code===1&&r.args[0]==='-w'&&arg(s,r,p)&&safeTeam(s)&&!r.out),
      task('Pokaži status odbijene provjere. Ako si izveo drugu naredbu, ponovi test pa odmah ispiši status.','Ljuska pohranjuje status u $?.',['sudo -u marko test -w '+p,'echo $?'],(s,r)=>ok(r,'echo')&&r.out.trim()==='1'&&/\$\?|\$\{\?\}/.test(r.line.split('#')[0])&&safeTeam(s))
    ],quiz('Član tima otvara dokument i ne može ga mijenjati. Je li posrijedi greška?',['Da, za čitanje treba i w.','Da, član mora imati sva prava.','Samo ako mu je prema zadatku potrebno i pisanje.'],2,'Ispravan opseg prava određuje posao korisnika.'));

  lesson(3,'Zaštita datoteke i mape',
    'Uputa je javno dostupna. Ograniči njezino čitanje i zaštiti direktorij od neželjenih promjena.',
    'Naredbom `chmod BROJ PUTANJA` određuješ prava vlasnika, grupe i ostalih. Zbroji r=4, w=2 i x=1 za svaki skup. Za stvaranje ili uklanjanje stavke važni su w i x direktorija. Za prolazak do poznate datoteke potreban je x na svakom direktoriju putanje. `ls -ld` prikazuje sam direktorij.',
    'chmod 600 pozdrav.txt','Samo vlasnik ima prava čitanja i pisanja na ovoj običnoj datoteci.',s=>team(s,0o777,0o666),[
      task('Kao iva pročitaj `/srv/tim/uputa.txt` i potvrdi problem.','Iva nije član grupe projekt.','sudo -u iva cat '+p,show('cat',p,'iva')),
      task('Ostavi vlasniku datoteke čitanje i pisanje, grupi čitanje, a ostalima uskrati sva prava.','Za datoteku nisu potrebne dozvole izvršavanja.','chmod 640 '+p,s=>mode(s,p,0o640)&&content(s,p)===text),
      task('Na direktoriju `/srv/tim` ostavi vlasniku sva prava, grupi popis i prolazak, ostalima ništa.','Direktoriju je za prolazak potreban x.','chmod 750 '+d,safeTeam),
      task('Kao marko pokušaj stvoriti `/srv/tim/novo.txt`. Potvrdi odbijanje.','Upotrijebi touch s računom marko.','sudo -u marko touch '+d+'/novo.txt',(s,r)=>safeTeam(s)&&r.cmd==='touch'&&r.user==='marko'&&arg(s,r,d+'/novo.txt')&&r.out.includes('Permission denied')&&!s.fs[d+'/novo.txt']),
      task('Ponovi prvi pokus i potvrdi da Iva više ne može pročitati uputu.','Ponovi čitanje istim računom i istom putanjom.','sudo -u iva cat '+p,(s,r)=>safeTeam(s)&&denied(p,'iva')(s,r))
    ],quiz('Datoteka je za grupu samo za čitanje. Direktorij grupi daje rwx bez posebnih ograničenja. Što je moguće?',['Član može ukloniti stavku iz direktorija.','Član može izravno dopisati sadržaj.','Član ne može ni otvoriti datoteku.'],0,'Pisanje u datoteku i uklanjanje njezina imena iz direktorija različite su radnje.'));

  const ap='/srv/nacrt.txt';
  const readAcl=s=>s.fs[ap]?.acl?.['u:marko']===4&&A.can(s,ap,4,'marko')&&!A.can(s,ap,2,'marko')&&s.fs[ap].owner==='ucenik'&&content(s,ap)==='Nacrt v1\n'&&Object.keys(s.users).filter(u=>!['root','ucenik','marko'].includes(u)).every(u=>!A.can(s,ap,4,u));
  lesson(4,'Iznimke u popisu pristupa',
    'Marko je recenzent. Privremeno mu omogući čitanje nacrta bez proširenja prava cijele grupe.',
    'ACL je popis dodatnih pravila pristupa. `getfacl PUTANJA` prikazuje zapise. Naredba `setfacl -m u:IME:r-- PUTANJA` dodaje imenovanog čitatelja. Maska ACL-a ograničava djelotvorna prava imenovanih korisnika i grupa. Kada ACL postoji, grupni stupac u ls prikazuje masku. Pojedini zapis uklanja se s `setfacl -x u:IME PUTANJA`.',
    'getfacl /srv/nacrt.txt','U početnom stanju pravo čitanja ima samo vlasnik među običnim računima.',s=>A.put(s,ap,'Nacrt v1\n',0o600),[
      task('Prikaži popis prava za `/srv/nacrt.txt`.','Pregledaj ACL.','getfacl '+ap,show('getfacl',ap)),
      task('Dodaj korisniku marko samo čitanje nacrta pomoću ACL-a. Ostalima zadrži zabranu.','Za korisnika upotrijebi zapis u:marko:r--.','setfacl -m u:marko:r-- '+ap,readAcl),
      task('Dokaži da marko može pročitati nacrt.','Pokreni cat pod odgovarajućim računom.','sudo -u marko cat '+ap,(s,r)=>readAcl(s)&&show('cat',ap,'marko')(s,r)),
      task('Provjeri da ana, članica iste grupe kao Marko, nema pravo čitanja.','Očekuje se Permission denied.','sudo -u ana cat '+ap,(s,r)=>readAcl(s)&&denied(ap,'ana')(s,r)),
      task('Recenzija je završena. Ukloni Markov zapis i pokušajem čitanja potvrdi opoziv.','Prvo ukloni pojedinačni zapis s -x.',['setfacl -x u:marko '+ap,'sudo -u marko cat '+ap],(s,r)=>s.fs[ap]?.acl?.['u:marko']===undefined&&content(s,ap)==='Nacrt v1\n'&&denied(ap,'marko')(s,r))
    ],quiz('Zapis korisniku daje rw-, ali maska dopušta samo r--. Koja prava vrijede za tog imenovanog korisnika?',['Čitanje i pisanje','Samo čitanje','Nijedno'],1,'Maska ograničava zapis na prava koja su prisutna u oba skupa.'));

  const report=h+'zapis.txt', original='Verzija 1\n', changed='Verzija 2\n';
  const baseline=(s,pop,file,str)=>content(s,h+pop)===A.sha256(str)+'  '+file+'\n';
  lesson(5,'Je li sadržaj promijenjen?',
    'Odvoji promjenu dozvola od promjene sadržaja tako da provedeš dva pokusa nad istom datotekom.',
    '`sha256sum DATOTEKA` izračunava sažetak sadržaja. Spremi ga u drugu datoteku znakom >. Provjera `sha256sum -c POPIS` ponovno računa sažetak i uspoređuje ga sa spremljenim. OK označuje podudaranje, FAILED nepodudaranje ili poteškoću pri čitanju. Referentni popis mora biti pouzdan.',
    'sha256sum pozdrav.txt','Uz 64 heksadekadske znamenke vidiš naziv datoteke. I završni prijelaz u novi redak dio je sadržaja.',s=>A.put(s,report,original),[
      task('Izračunaj i prikaži SHA-256 za `zapis.txt`.','Za početak ostavi ispis u terminalu.','sha256sum zapis.txt',(s,r)=>show('sha256sum',report)(s,r)&&r.out.includes(A.sha256(original))),
      task('Spremi sažetak u `prije.sha256`. Upotrijebi kratko ime `zapis.txt` u svojoj početnoj mapi.','Preusmjeri ispis znakom >.','sha256sum zapis.txt > prije.sha256',s=>baseline(s,'prije.sha256','zapis.txt',original)),
      task('Pokus A. Promijeni samo prava na `600` i provjeri sadržaj prema spremljenom popisu.','Najprije chmod, zatim provjera s -c.',['chmod 600 zapis.txt','sha256sum -c prije.sha256'],(s,r)=>locked(s,report)&&baseline(s,'prije.sha256','zapis.txt',original)&&arg(s,r,h+'prije.sha256')&&verified(s,r,report,true)),
      task('Pokus B. Zamijeni sadržaj datoteke zapis.txt retkom `Verzija 2` i ponovi provjeru.','Koristi echo i >. Očekuješ FAILED zbog izmjene.',['echo "Verzija 2" > zapis.txt','sha256sum -c prije.sha256'],(s,r)=>content(s,report)===changed&&baseline(s,'prije.sha256','zapis.txt',original)&&arg(s,r,h+'prije.sha256')&&verified(s,r,report,false)),
      task('Vrati jedini izvorni redak `Verzija 1` i provjeri ga bez zamjene referentnog popisa.','Pazi na razmak i završni prijelaz u novi redak.',['echo "Verzija 1" > zapis.txt','sha256sum -c prije.sha256'],(s,r)=>baseline(s,'prije.sha256','zapis.txt',original)&&arg(s,r,h+'prije.sha256')&&verified(s,r,report,true))
    ],quiz('Sažetak je ostao isti nakon što je datoteka postala javno čitljiva. Što zaključuješ?',['Nitko je nije pročitao.','Prava pristupa ostala su ista.','Sadržaj odgovara sažetku, a pristup treba posebno provjeriti.'],2,'Provjera sadržaja ne obuhvaća prava ni povijest čitanja.'));

  const secret=h+'poruka.txt', restored=h+'povrat.txt', message='Radionica je u petak.\n';
  lesson(6,'Šifriranje i povrat poruke',
    'Prati gdje ostaje otvoreni tekst nakon simuliranog šifriranja. Koristi samo pripremljenu poruku.',
    'Kod simetričnog šifriranja ista tajna omogućuje zaštitu i povrat. U stvarnom GnuPG-u `gpg -c DATOTEKA` traži zaporku i stvara .gpg. Opcija -d dešifrira, a -o određuje odredište. U simulatoru paket .gpg sadrži oznaku koja upućuje na spremljeni tekst unutar iste vježbe. Izvornik ostaje na mjestu. Za povrat odaberi novo ime. Nema stvarne kriptografske zaštite. Nikada ne upisuj lozinke ni osobne podatke.',
    'gpg --version','Terminal potvrđuje da je riječ o simulaciji.',s=>A.put(s,secret,message),[
      task('Pročitaj školsku poruku u `poruka.txt`.','Za čitanje sadržaja koristi cat.','cat poruka.txt',show('cat',secret)),
      task('Simuliraj simetrično šifriranje u zadanu datoteku `poruka.txt.gpg`.','Naredba treba opciju -c i ime izvornika.','gpg -c poruka.txt',(s,r)=>ok(r,'gpg')&&r.envelope?.action==='encrypt'&&r.envelope.source===secret&&r.envelope.target===secret+'.gpg'&&content(s,secret)===message&&A.envelopeMatches(s,secret+'.gpg',message)),
      task('Dokaži ponovnim čitanjem da izvorna poruka još postoji.','Pročitaj izvornik bez nastavka .gpg.','cat poruka.txt',(s,r)=>show('cat',secret)(s,r)&&r.out===message&&!!s.fs[secret+'.gpg']),
      task('Simuliraj dešifriranje .gpg u novu datoteku `povrat.txt`.','Odredi izlaz s -o, zatim navedi -d i .gpg.','gpg -o povrat.txt -d poruka.txt.gpg',(s,r)=>ok(r,'gpg')&&r.envelope?.action==='decrypt'&&r.envelope.source===secret+'.gpg'&&r.envelope.target===restored&&content(s,restored)===message&&A.envelopeMatches(s,secret+'.gpg',message)),
      task('Ograniči oba otvorena primjerka na 600 pa jednom naredbom prikaži oba sažetka.','Koristi chmod za oba imena, zatim sha256sum za oba imena.',['chmod 600 poruka.txt povrat.txt','sha256sum poruka.txt povrat.txt'],(s,r)=>[secret,restored].every(f=>locked(s,f)&&content(s,f)===message&&show('sha256sum',f)(s,r))&&r.out.split(A.sha256(message)).length===3)
    ],quiz('Na javnom dijeljenju ostaju i otvoreni izvornik i šifrirana kopija. Što je ugroženo?',['Povjerljivost izvornika','Isključivo dostupnost kopije','Ništa ako je zaporka duga'],0,'Čitatelj ne mora dešifrirati kopiju ako mu je već dostupan izvorni tekst.'));
  const note=h+'plan.txt', old='Termin 10:00\n', newer='Termin 11:00\n';
  const copies=s=>content(s,h+'kopije/v1.txt')===old&&content(s,h+'kopije/v2.txt')===newer;
  lesson(7,'Povrat prethodne verzije',
    'Sačuvaj dva stanja rasporeda i provjeri povrat prvog bez gubitka najnovijeg.',
    'Jedna prebrisana kopija ne čuva starije stanje. Naredba `cp IZVOR ODREDIŠTE` kopira datoteku. Za svaku verziju odaberi drugo odredište u pripremljenoj mapi kopije. Popis `izvor.sha256` čuva sažetak prvog plana. Mape su na istom školskom disku pa pokus ne štiti od kvara tog diska.',
    'sha256sum -c izvor.sha256','Uspoređuje trenutačni plan s referentnim sadržajem.',s=>{
      A.put(s,note,old);
      A.put(s,h+'kopije',null,0o700);
      A.put(s,h+'izvor.sha256',A.sha256(old)+'  plan.txt\n',0o400);
    },[
      task('Kopiraj `plan.txt` u `kopije/v1.txt`. Sačuvaj izvornik.','Kopija treba sadržavati Termin 10:00.','cp plan.txt kopije/v1.txt',s=>content(s,note)===old&&content(s,h+'kopije/v1.txt')===old),
      task('Promijeni plan u jedan redak `Termin 11:00`. Provjeri ga prema `izvor.sha256`.','Očekuje se nepodudaranje s prvim planom.',['echo "Termin 11:00" > plan.txt','sha256sum -c izvor.sha256'],(s,r)=>content(s,note)===newer&&arg(s,r,h+'izvor.sha256')&&verified(s,r,note,false)),
      task('Spremi promijenjeni plan u `kopije/v2.txt` uz očuvanje v1.','Koristi isto polazište i novo odredište.','cp plan.txt kopije/v2.txt',s=>copies(s)&&content(s,note)===newer),
      task('Iz kopija vrati raniji termin u `plan.txt`, a obje kopije zadrži.','Upotrijebi cp u suprotnom smjeru, iz v1 u radnu datoteku.','cp kopije/v1.txt plan.txt',(s,r)=>ok(r,'cp')&&arg(s,r,h+'kopije/v1.txt')&&copies(s)&&content(s,note)===old),
      task('Dokaži da se obnovljeni plan slaže s izvornim popisom sažetaka.','Provjeri prema izvor.sha256 bez mijenjanja tog popisa.','sha256sum -c izvor.sha256',(s,r)=>copies(s)&&content(s,note)===old&&baseline(s,'izvor.sha256','plan.txt',old)&&arg(s,r,h+'izvor.sha256')&&verified(s,r,note,true))
    ],quiz('Sinkronizacija je prenijela pogrešnu izmjenu u zadnju kopiju. Što pomaže pri oporavku?',['Promjena naziva pogrešne kopije','Ranija provjerena verzija','Ponovno pokretanje sinkronizacije'],1,'Zasebne verzije dopuštaju povrat do točke prije pogreške.'));

  const oldFile=h+'staro.txt', newFile=h+'novo.txt';
  lesson(8,'Sigurne početne dozvole',
    'Provjeri kako ista radnja stvara različite dozvole i utvrdi što ostaje nezaštićeno.',
    'Naredba `umask` prikazuje masku ljuske. Maska uklanja odabrana prava pri stvaranju. Obična datoteka polazi od 666, direktorij od 777, bez zadanog ACL-a. U maski 077 prva znamenka ne oduzima prava vlasniku, dok druge dvije uklanjaju sva prava grupi i ostalima. Naredba touch nad postojećom datotekom ne stvara novu.',
    'umask 027','Za novu običnu datoteku očekuje se 640, a za direktorij 750.',intro,[
      task('Prikaži početnu masku svoje ljuske.','Zadaj naziv naredbe bez argumenata.','umask',(s,r)=>ok(r,'umask')&&r.out.trim()==='0022'),
      task('Pokus A. Stvori praznu datoteku `staro.txt` uz početnu masku 022 i pregledaj detalje.','Izvedi touch i zatim ls -l ili stat.',['touch staro.txt','ls -l staro.txt'],(s,r)=>mode(s,oldFile,0o644)&&(show('stat',oldFile)(s,r)||show('ls',oldFile)(s,r)&&r.out.includes('-rw-r--r--'))),
      task('Postavi masku koja će ukloniti sva prava grupe i ostalih, a zadržati prava vlasnika.','Promijeni umask za daljnji rad u ovoj sesiji.','umask 077',s=>s.umask===0o077&&mode(s,oldFile,0o644)),
      task('Pokus B. Stvori `novo.txt` i prikaži detalje obiju datoteka jednom naredbom.','Stvori datoteku, zatim navedi oba imena pri pregledu.',['touch novo.txt','ls -l staro.txt novo.txt'],(s,r)=>s.umask===0o077&&locked(s,newFile)&&mode(s,oldFile,0o644)&&[oldFile,newFile].every(f=>show('stat',f)(s,r)||show('ls',f)(s,r)&&r.out.includes('-rw-------'))),
      task('Sada zaštiti i staru datoteku tako da samo vlasnik ima čitanje i pisanje.','Umask utječe na nove objekte. Za postojeći upotrijebi chmod.','chmod 600 staro.txt',s=>s.umask===0o077&&locked(s,oldFile)&&locked(s,newFile))
    ],quiz('Kakva su prava novog direktorija stvorenog s maskom 077 bez zadanog ACL-a?',['600','077','700'],2,'Direktorij polazi od 777. Vlasniku ostaje i pravo prolaska.'));

  const handbook='/srv/pravila.txt', member=s=>s.users.lana?.groups.includes('citatelji')&&!s.users.lana.groups.includes('sudo');
  lesson(9,'Račun samo za čitanje',
    'Nova članica knjižnice Lana treba pristup pravilima, bez administratorskih ovlasti.',
    '`sudo groupadd GRUPA` stvara grupu, a `sudo useradd -m IME` račun s osobnim direktorijem. Naredba `sudo usermod -aG GRUPA IME` dodaje članstvo uz očuvanje ostalih grupa. Naredbom `sudo chgrp GRUPA PUTANJA` dodjeljuješ datoteku grupi. Provjeri prava naredbom sudo -u. U modelu se članstvo ažurira odmah, dok postojeća stvarna sesija može zahtijevati novu prijavu.',
    'getent group projekt','Prikazuju se podaci o grupi i njezinim dodatnim članovima.',s=>A.put(s,handbook,'Vrati knjigu u roku.\n',0o640,'root'),[
      task('Izradi grupu `citatelji`.','Za izmjenu baze grupa trebaju administratorske ovlasti.','sudo groupadd citatelji',s=>s.groups.includes('citatelji')),
      task('Stvori korisnicu `lana` s vlastitim osobnim direktorijem bez prava sudo.','Opcija -m uz useradd izrađuje direktorij.','sudo useradd -m lana',s=>s.fs['/home/lana']?.owner==='lana'&&!s.users.lana?.groups.includes('sudo')),
      task('Dodaj Lanu u dodatnu grupu citatelji bez izmjene primarne grupe.','Pazi na razliku između -G i -aG.','sudo usermod -aG citatelji lana',s=>member(s)&&s.users.lana.groups[0]==='lana'),
      task('Dodijeli `/srv/pravila.txt` grupi citatelji uz postojeća prava 640 i vlasnika root.','Promijeni samo grupu datoteke.','sudo chgrp citatelji '+handbook,s=>member(s)&&s.fs[handbook]?.group==='citatelji'&&s.fs[handbook].owner==='root'&&mode(s,handbook,0o640)&&A.can(s,handbook,4,'lana')),
      task('Čitanjem kao lana potvrdi da su pravila dostupna uz zadržan pristup samo za čitanje.','Primijeni sudo -u za testiranje bez promjene sesije.','sudo -u lana cat '+handbook,(s,r)=>show('cat',handbook,'lana')(s,r)&&member(s)&&mode(s,handbook,0o640)&&s.fs[handbook].owner==='root'&&s.fs[handbook].group==='citatelji'&&!A.can(s,handbook,2,'lana')&&!A.can(s,handbook,4,'iva'))
    ],quiz('Što kod dodavanja dodatne grupe čuva dotadašnja članstva?',['Opcija -a uz -G','Postavljanje grupe sudo','Preimenovanje datoteke'],0,'Opcija -a dodaje navedene grupe postojećima. Samostalni -G postavlja novi popis dodatnih grupa.'));

  const filter=(r,flag,val)=>r.args.some((v,i)=>v===flag&&r.args[i+1]===val);
  lesson(10,'Dnevnik događaja',
    'Označi vlastiti događaj i odvoji upozorenja od uobičajenih poruka.',
    'Dnevnik sustava čuva zapise događaja. `logger -t OZNAKA PORUKA` dodaje poruku, a `journalctl -t OZNAKA` filtrira sadržaj. Opcija -n određuje broj posljednjih zapisa. U journalctl opcija `-p warning` prikazuje upozorenja i ozbiljnije događaje. U logger ista opcija dodjeljuje prioritet poruci. Školski dnevnik ima jedan simulirani ciklus pokretanja.',
    'journalctl -b -n 2','Prikazuju se najviše dva posljednja zapisa trenutačnog pokretanja.',intro,[
      task('Prikaži posljednja dva zapisa dnevnika.','Upotrijebi journalctl i broj redaka.','journalctl -n 2',(s,r)=>ok(r,'journalctl')&&filter(r,'-n','2')&&r.out.trim().split('\n').length===2),
      task('Zapiši poruku `početak` pod oznakom `SIS10`.','Naredba logger može završiti bez ispisa.','logger -t SIS10 početak',(s,r)=>ok(r,'logger')&&s.journal.at(-1)?.tag==='SIS10'&&s.journal.at(-1)?.message==='početak'),
      task('Izdvoji zapise s oznakom SIS10 i pronađi svoju poruku.','Opcija -t filtrira oznaku.','journalctl -t SIS10',(s,r)=>ok(r,'journalctl')&&filter(r,'-t','SIS10')&&r.out.includes('početak')),
      task('Pod istom oznakom dodaj poruku `provjera` s prioritetom warning.','Kombiniraj opcije -p i -t.','logger -p warning -t SIS10 provjera',(s,r)=>ok(r,'logger')&&s.journal.some(e=>e.priority===4&&e.tag==='SIS10'&&e.message==='provjera')),
      task('Prikaži samo upozorenja i ozbiljnije događaje s oznakom SIS10.','Istodobno filtriraj po prioritetu i oznaci.','journalctl -t SIS10 -p warning',(s,r)=>ok(r,'journalctl')&&filter(r,'-t','SIS10')&&(filter(r,'-p','warning')||filter(r,'-p','4'))&&r.out.includes('provjera')&&!r.out.includes('početak'))
    ],quiz('Učenik naredbom logger upiše poruku „kvar diska”. Što se može zaključiti samo iz te poruke?',['Disk se pokvario.','Netko je zabilježio takvu poruku.','Disk je zamijenjen.'],1,'Za zaključak o kvaru treba potvrditi izvor poruke i usporediti je s drugim dokazima.'));
  const start=(s,...names)=>names.forEach(name=>Object.assign(s.services[name],{active:true,enabled:true}));
  const stopped=(s,k)=>!s.services[k].active&&!s.services[k].enabled;
  const listen=r=>ok(r,'ss')&&r.args.join('').includes('t')&&r.args.join('').includes('n');
  const firewall=r=>ok(r,'ufw','root')&&r.args[0]==='status';
  const narrow=s=>s.ufw.active&&s.ufw.policy==='deny'&&s.ufw.rules.length===1&&s.ufw.rules[0].action==='allow'&&s.ufw.rules[0].port===80;
  lesson(11,'Koji servisi slušaju?',
    'Na školskom računalu trebamo SSH, a dijeljenje datoteka putem Sambe više se ne koristi.',
    'Servis može slušati na TCP priključku i čekati veze. U `ss -ltn` opcija l prikazuje one koji slušaju, t bira TCP, n brojčane adrese i priključke. Opcija p dodaje proces, uz sudo i za druge račune. SSH ovdje koristi 22, Samba (smbd) 445. Naredba `systemctl stop` zaustavlja servis, a `systemctl disable` uklanja njegovo automatsko pokretanje. Za promjene koristi sudo.',
    'systemctl status ssh','Active pokazuje radi li servis, a enabled označava da je uključeno automatsko pokretanje.',s=>start(s,'ssh','smbd'),[
      task('Prikaži TCP priključke koji slušaju. Koristi brojčani prikaz.','Kombiniraj opcije l, t i n.','ss -ltn',(s,r)=>listen(r)&&r.out.includes(':22 ')&&r.out.includes(':445 ')),
      task('Prikaži i imena pripadajućih procesa, uključujući smbd.','Dodaj p i pokreni naredbu uz sudo.','sudo ss -ltnp',(s,r)=>listen(r)&&r.out.includes('smbd')&&r.out.includes('sshd')),
      task('Zaustavi smbd uz očuvanje SSH-a. Za sada zadrži njegovo automatsko pokretanje.','Upotrijebi systemctl stop s imenom servisa.','sudo systemctl stop smbd',s=>!s.services.smbd.active&&s.services.smbd.enabled&&s.services.ssh.active),
      task('Ukloni automatsko pokretanje smbd kako bi ostao isključen i nakon ponovnog pokretanja.','Promijeni postavku pokretanja s disable.','sudo systemctl disable smbd',(s,r)=>ok(r,'systemctl')&&stopped(s,'smbd')&&s.services.ssh.active&&s.services.ssh.enabled),
      task('Ponovnim pregledom TCP priključaka potvrdi da SSH i dalje sluša, a Samba više ne.','Usporedi s početnim ispisom ss.','ss -ltn',(s,r)=>listen(r)&&stopped(s,'smbd')&&r.out.includes(':22 ')&&!r.out.includes(':445 '))
    ],quiz('Servis sluša na priključku 22. Je li time dokazana dostupnost s drugog računala?',['Da, za sve adrese.','Da, ako proces radi kao root.','Ne, mrežni put i pravila pristupa zasebni su uvjeti.'],2,'Lokalni pregled ne potvrđuje prolazak kroz vatrozid ni dostupnost preko mreže.'));

  lesson(12,'Politika vatrozida',
    'U izoliranoj simulaciji ograniči ulazna TCP pravila na školski HTTP servis.',
    'UFW upravlja pravilima vatrozida. U ovoj vježbi modelira se ulazni TCP promet s drugih računala. Prvo odgovarajuće pravilo odlučuje, a zadana politika vrijedi bez podudaranja. `sudo ufw status verbose` prikazuje politiku. Naredba `sudo ufw default deny incoming` odbija ostali ulazni promet. `allow PORT/tcp` dodaje iznimku, a `delete allow PORT/tcp` uklanja takvu iznimku. Radimo samo u modelu, bez mrežnih veza.',
    'sudo ufw status numbered','Brojčani pregled prikazuje redoslijed iznimaka. Početno postoji suvišno dopuštenje za 445.',s=>{
      start(s,'apache2');s.ufw={active:true,policy:'allow',rules:[{port:445,action:'allow'}]};
    },[
      task('Provjeri aktivnost i zadanu politiku UFW-a detaljnim pregledom.','Potrebne su administratorske ovlasti i opcija verbose.','sudo ufw status verbose',(s,r)=>firewall(r)&&r.out.includes('Default: allow')),
      task('Dodaj izričito dopuštenje za HTTP na 80/tcp.','Navedi allow i protokol uz broj.','sudo ufw allow 80/tcp',s=>s.ufw.active&&s.ufw.rules.some(x=>x.action==='allow'&&x.port===80)),
      task('Zadano odbij ostali dolazni promet, uz zadržavanje HTTP iznimke.','Politika default odnosi se na incoming.','sudo ufw default deny incoming',s=>s.ufw.active&&s.ufw.policy==='deny'&&s.ufw.rules.some(x=>x.action==='allow'&&x.port===80)),
      task('Ukloni staro dopuštenje za 445/tcp. Ostaviti treba samo iznimku za 80/tcp.','Obriši staro pravilo s delete umjesto dodavanja suprotnog.','sudo ufw delete allow 445/tcp',narrow),
      task('Ponovno provjeri detaljan status i potvrdi novu politiku i iznimku.','U izlazu trebaju biti deny (incoming) i 80/tcp ALLOW.','sudo ufw status verbose',(s,r)=>narrow(s)&&firewall(r)&&r.out.includes('Default: deny')&&r.out.includes('80/tcp'))
    ],quiz('Za ulazni promet zadano vrijedi deny. Postoji izričita iznimka allow 80/tcp. Koji promet prolazi u modelu?',['Ulazni TCP prema 80','Svi TCP priključci','Nijedan TCP priključak'],0,'Iznimka se primjenjuje prije zadane politike. Ona sama ne pokreće servis.'));

  lesson(13,'Dostupnost školskog servisa',
    'Pravilo vatrozida dopušta HTTP, ali školska stranica na ovom računalu ne radi. Utvrdi uzrok bez proširivanja prava.',
    'U modelu `curl http://localhost` provjerava lokalni HTTP servis na portu 80 bez izlaska na mrežu. Pogreška povezivanja nema samo jedan mogući uzrok. Provjeri slušanje s `ss -ltn` i stanje servisa s `systemctl status apache2`. Za pokretanje koristi `sudo systemctl start IME`. Pravila vanjskog ulaznog prometa ne ispituju se lokalnim zahtjevom.',
    'sudo ufw status verbose','Vidljivo je dopuštenje za 80/tcp. Iz njega ne možeš zaključiti da servis radi.',s=>{
      s.ufw={active:true,policy:'deny',rules:[{port:80,action:'allow'}]};
    },[
      task('Zatraži stranicu `http://localhost`. Zabilježi očekivani neuspjeh spajanja.','U simulaciji curl prihvaća samo lokalni HTTP.','curl http://localhost',(s,r)=>r.cmd==='curl'&&r.code===7),
      task('Provjeri koji TCP priključci slušaju. Uoči da nema porta 80.','Koristi brojčani prikaz ss.','ss -ltn',(s,r)=>listen(r)&&!s.services.apache2.active&&!r.out.includes(':80 ')),
      task('Provjeri status servisa apache2 i potvrdi uzrok.','Neaktivan servis vraća status 3 i ispis inactive.','systemctl status apache2',(s,r)=>r.cmd==='systemctl'&&r.code===3&&r.out.includes('apache2.service')&&r.out.includes('inactive')),
      task('Pokreni apache2 bez izmjene UFW-a i ostavi automatsko pokretanje isključenim.','Želiš promjenu trenutačnog stanja, koristi start.','sudo systemctl start apache2',s=>s.services.apache2.active&&!s.services.apache2.enabled&&narrow(s)),
      task('Ponovi početni lokalni zahtjev. Provjeri odgovor školskog poslužitelja.','Koristi istu adresu kako bi usporedba bila valjana.','curl http://localhost',(s,r)=>narrow(s)&&ok(r,'curl')&&r.out.includes('Školski HTTP'))
    ],quiz('Stranica radi na localhostu. Koji zaključak još traži zasebnu provjeru?',['Lokalni je zahtjev dobio odgovor.','Stranica je dostupna drugom računalu u mreži.','HTTP servis je odgovorio tijekom testa.'],1,'U ovoj vježbi testirali smo samo lokalni zahtjev. Za zaključak o vanjskoj dostupnosti treba zasebno ispitati mrežni put.'));

  const cfg=h+'raspored.txt', copy=h+'kopija/raspored.txt', expected='Dvorana 7\n', invalid='Dvorana 4\n';
  const reference=s=>baseline(s,'odobreno.sha256','raspored.txt',expected);
  lesson(14,'Istraga neželjene izmjene',
    'Raspored prikazuje pogrešnu dvoranu. Provjeri tragove, sačuvaj zatečeno stanje i obnovi odobrenu verziju.',
    'Prije oporavka sačuvaj zatečeni sadržaj. Dnevnik `journalctl -t raspored` pokazuje događaje aplikacije, dok `sha256sum -c odobreno.sha256` uspoređuje datoteku s pouzdanim popisom. U ovoj vježbi odobrena kopija nalazi se u direktoriju kopija. Naredba cp čuva sadržaj za usporedbu. To nije potpuna forenzička preslika.',
    'ls -l kopija','U kopiji se nalazi ranija verzija rasporeda. Njezinu ispravnost treba provjeriti.',s=>{
      A.put(s,cfg,invalid);
      A.put(s,h+'kopija',null,0o755,'root');
      A.put(s,copy,expected,0o444,'root');
      A.put(s,h+'odobreno.sha256',A.sha256(expected)+'  raspored.txt\n',0o444,'root');
      A.logEvent(s,'raspored','Odobrena dvorana 7.');
      A.logEvent(s,'raspored','Ručna izmjena dvorane bez potvrde.',4);
    },[
      task('Pronađi sve događaje s oznakom `raspored` i usporedi njihov redoslijed.','Potrebna su oba zapisa aplikacije.','journalctl -t raspored',(s,r)=>ok(r,'journalctl')&&filter(r,'-t','raspored')&&r.out.includes('Odobrena')&&r.out.includes('Ručna izmjena')),
      task('Potvrdi nepodudaranje trenutačnog sadržaja s popisom `odobreno.sha256`.','Provjeri popis s -c. Očekuje se FAILED.','sha256sum -c odobreno.sha256',(s,r)=>reference(s)&&arg(s,r,h+'odobreno.sha256')&&verified(s,r,cfg,false)),
      task('Kopiraj zatečeni `raspored.txt` u `zateceno.txt` prije oporavka.','Zadrži trenutačno oba primjerka pogrešnog rasporeda.','cp raspored.txt zateceno.txt',s=>content(s,cfg)===invalid&&content(s,h+'zateceno.txt')===invalid),
      task('Vrati `kopija/raspored.txt` u radni `raspored.txt`. Očuvaj zatečeni primjerak.','Pazi na smjer kopiranja.','cp kopija/raspored.txt raspored.txt',(s,r)=>ok(r,'cp')&&arg(s,r,copy)&&content(s,cfg)===expected&&content(s,copy)===expected&&content(s,h+'zateceno.txt')===invalid),
      task('Provjeri obnovljeni raspored prema odobrenom popisu.','Očekuje se OK za izvornu putanju.','sha256sum -c odobreno.sha256',(s,r)=>reference(s)&&content(s,h+'zateceno.txt')===invalid&&arg(s,r,h+'odobreno.sha256')&&verified(s,r,cfg,true))
    ],quiz('Dnevnik navodi izmjenu, a sažetak se razlikuje. Može li se odrediti tko je obavio izmjenu?',['Da, to je vlasnik datoteke.','Da, to je vlasnik direktorija.','Ne, potrebni su dodatni pouzdani dokazi o identitetu.'],2,'Promjena i njezino pripisivanje osobi dva su odvojena zaključka.'));

  const done=s=>safeTeam(s)&&stopped(s,'smbd')&&s.services.apache2.active&&s.services.apache2.enabled&&narrow(s);
  lesson(15,'Završni izazov · školski portal',
    'Prije objave portala zaštiti timsku uputu, ukloni nepotrebni servis i zatvori suvišno dopuštenje vatrozida. Portal mora ostati dostupan lokalno.',
    'Na računalu su pomiješane tri razine zaštite. Za čitanje dokumenta važna su prava nad cijelom putanjom. Servis određuje sluša li aplikacija, a UFW ovdje zasebno modelira pravila ulaza s drugih računala. Upotrijebi ls -ld i ls -l, ss -ltnp te sudo ufw status verbose. Nakon izmjena provjeri ovlašteno i neovlašteno čitanje te lokalni HTTP.',
    'sudo ss -ltnp','Broj 80 pripada školskom HTTP-u, a 445 servisu smbd. Prema zahtjevu treba ostati samo HTTP.',s=>{
      team(s,0o777,0o666);start(s,'smbd','apache2');
      s.ufw={active:true,policy:'deny',rules:[{port:80,action:'allow'},{port:445,action:'allow'}]};
    },[
      task('Za grupu projekt ostavi čitanje upute i prolazak s popisom. Zaštiti `/srv/tim` pravima 750 i `/srv/tim/uputa.txt` pravima 640.','Vlasnik mora moći održavati sadržaj. Podesi obje razine.',['chmod 750 /srv/tim','chmod 640 /srv/tim/uputa.txt'],safeTeam),
      task('Kao marko provjeri da je uputa dostupna za čitanje.','Izvedi provjeru pod računom člana.','sudo -u marko cat '+p,(s,r)=>safeTeam(s)&&show('cat',p,'marko')(s,r)),
      task('Kao iva potvrdi da je čitanje iste upute odbijeno.','Iva nije članica grupe projekt.','sudo -u iva cat '+p,(s,r)=>safeTeam(s)&&denied(p,'iva')(s,r)),
      task('Trajno isključi smbd i ukloni iznimku za njegov 445/tcp. Zadrži aktivan UFW sa zadanom zabranom i iznimkom za HTTP te ne mijenjaj apache2.','Zaustavi servis, ukloni njegovo automatsko pokretanje i izbriši suvišno dopuštenje.',['sudo systemctl stop smbd','sudo systemctl disable smbd','sudo ufw delete allow 445/tcp'],done),
      task('Nakon svih promjena provjeri lokalni odgovor portala na `http://localhost`.','Ne mijenjaj pravila radi lokalnog testa. Ponovi curl.','curl http://localhost',(s,r)=>done(s)&&ok(r,'curl')&&r.out.includes('Školski HTTP'))
    ],quiz('Nakon izmjene prava traži se dokaz ispravnog ograničenja pristupa. Koji je najbolji par provjera?',['Dopušteno čitanje člana i odbijeno čitanje osobe izvan grupe','Dva uspješna čitanja kao root','Status vatrozida i lokalni HTTP odgovor'],0,'Dopušteni i odbijeni pristup zajedno pokazuju je li granica postavljena na predviđenom mjestu.'));
})();
