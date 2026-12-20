/* Operacijski sustavi • 3. razred. Cilj provjeravamo prema rezultatu ili stanju sustava. */
(() => {
  'use strict';
  const A=globalThis.LA;
  const home='/home/ucenik/';
  const file=(s,p)=>s.fs[p.startsWith('/')?p:home+p]?.text;
  const has=(r,...parts)=>parts.every(x=>r.out.includes(x));
  const names=(s,r,path)=>r.args.some(a=>a&&!a.startsWith('-')&&A.path(s,a)===path);
  const ok=(r,cmd)=>r.code===0&&r.cmd===cmd;
  const shows=(cmd,...parts)=>(s,r)=>ok(r,cmd)&&has(r,...parts);
  const process=(s,pid)=>s.processes.find(p=>p.pid===pid);
  const task=(goal,hint,sol,check)=>({goal,hint,solution:Array.isArray(sol)?sol:[sol],check});
  const quiz=(q,options,answer,why)=>({q,options,answer,why});
  const lesson=(n,title,intro,theory,example,explain,tasks,question,setup)=>{
    A.lessons.push({id:'OS'+String(n).padStart(2,'0'),title,intro,theory,example,explain,tasks,quiz:question,setup});
  };
  lesson(1,'Upoznaj računalo',
    'Sastavi kratku osobnu iskaznicu računala. Poveži naziv računala, distribuciju, jezgru i procesor.',
    'Jezgra Linuxa upravlja resursima. Ubuntu je distribucija koja uz jezgru sadrži programe i alate. `hostname` ispisuje ime računala, a `cat /etc/os-release` podatke o distribuciji.\n`uname -r` prikazuje izdanje jezgre, `uname -m` arhitekturu, a `uname -a` više podataka odjednom. U ispisu `lscpu` razlikuj logičke procesore od fizičkih jezgri. Operator `>` sprema ispis u datoteku i zamjenjuje stari sadržaj.',
    'uname -m','Rezultat `x86_64` označava arhitekturu. Verziju Ubuntua potraži u podacima o distribuciji.',
    [
      task('Ispiši samo ime računala.','Naredba za naziv računala ovdje ne treba opciju.','hostname',shows('hostname','ubuntu')),
      task('Pročitaj `/etc/os-release` i pronađi puni naziv distribucije.','Vrijednost je uz PRETTY_NAME.','cat /etc/os-release',(s,r)=>['cat','grep','head'].includes(r.cmd)&&r.code===0&&has(r,'PRETTY_NAME=','Ubuntu 24.04 LTS')&&names(s,r,'/etc/os-release')),
      task('Ispiši samo izdanje jezgre Linuxa.','Opcija r označava release.','uname -r',(s,r)=>ok(r,'uname')&&r.out.trim()==='6.8.0-48-generic'),
      task('Prikaži podatke o procesoru. Usporedi CPU(s) i Core(s) per socket.','U nazivu naredbe spoji ls i cpu.','lscpu',shows('lscpu','CPU(s):','Core(s) per socket:')),
      task('U `~/stroj.txt` spremi zajednički ispis naziva jezgre, računala, izdanja jezgre i arhitekture.','Uz uname upotrijebi opciju za sve podatke pa preusmjeri ispis.','uname -a > ~/stroj.txt',(s,r)=>ok(r,'uname')&&['Linux','ubuntu','6.8.0-48-generic','x86_64'].every(t=>file(s,'stroj.txt')?.includes(t)))
    ],
    quiz('Drugo računalo ima 1 procesorsko podnožje, 4 jezgre i 2 dretve po jezgri. Koliko logičkih procesora očekuješ?',['2','4','8'],2,'Svaka od četiri jezgre daje dvije hardverske dretve. Sustav vidi osam logičkih procesora.')
  );

  lesson(2,'Programi i paketi',
    'Instaliraj alat za pregled procesa, isprobaj ga i potom ga ukloni.',
    'Paket sadrži program ili druge datoteke. Repozitorij je izvor paketa. `apt list --installed` prikazuje instalirane pakete, a `sudo apt update` osvježava popis dostupnih paketa. `sudo` ovdje pokreće jednu naredbu s administratorskim ovlastima.\n`sudo apt install IME` instalira paket, `sudo apt remove IME` uklanja ga. U simulatoru je repozitorij lokalni i mijenja se samo paket `htop`. Pokretanje `htop` daje jednu snimku procesa.',
    'apt list','Usporedi retke s oznakom [installed] i paket koji nema tu oznaku.',
    [
      task('Ispiši popis samo instaliranih paketa.','Uz list zatraži instalirane pakete dvostrukom crticom.','apt list --installed',(s,r)=>ok(r,'apt')&&r.args.includes('--installed')&&has(r,'[installed]')),
      task('Osvježi popis dostupnih paketa s administratorskim ovlastima.','Ažuriraš podatke o paketima, a ne same programe.','sudo apt update',(s,r)=>s.updated&&r.code===0),
      task('Instaliraj `htop`.','Naziv paketa ide iza radnje install.','sudo apt install htop',(s,r)=>s.packages.includes('htop')&&r.code===0),
      task('Pokreni instalirani alat i pronađi proces `render`.','Za pokretanje je dovoljan naziv programa.','htop',shows('htop','render','PID')),
      task('Ukloni samo `htop`. Zatim ponovno ispiši popis instaliranih paketa i potvrdi da ga nema.','Zadnja radnja treba biti provjera popisa.', ['sudo apt remove htop','apt list --installed'],(s,r)=>!s.packages.includes('htop')&&ok(r,'apt')&&r.args.includes('--installed')&&has(r,'[installed]')&&!r.out.includes('htop'))
    ],
    quiz('Nakon uspješnog apt update novi program i dalje nedostaje. Zašto?',['Osvježen je popis, a program još treba instalirati.','Računalo se mora ponovno pokrenuti.','Paket je obrisan.'],0,'Osvježavanje popisa i instalacija paketa dvije su zasebne radnje.')
  );

  lesson(3,'Procesi i prioriteti',
    'Pronađi zadatak koji koristi procesor i smanji mu prioritet. Ostale procese ostavi na miru.',
    'Proces je pokrenuti primjerak programa. `ps -e` prikazuje procese. PID je broj procesa. COMM je ime programa, a NI je vrijednost nice. Opcijom `-o pid,user,ni,rss,comm` biramo stupce s dodatnim podacima, uključujući NI. Veći NI obično znači manji udio procesorskog vremena kada se procesi natječu za njega.\n`ps -p BROJ -o pid,ni,comm` bira jedan PID i stupce. `renice -n 10 -p BROJ` postavlja NI na 10. `kill -TERM BROJ` traži uredan završetak. U pokusu se probni proces odaziva odmah. Na stvarnom sustavu provjeri vlasnika i svrhu procesa.',
    'ps -p 412 -o pid,ni,comm','Pogledaj redak za ljusku Bash. Nemoj zaustavljati ljusku u kojoj radiš.',
    [
      task('Prikaži procese svih korisnika. Pronađi PID programa `render`.','Opcija -e proširuje popis na sve procese.','ps -e -o pid,user,ni,rss,comm',shows('ps','systemd','render')),
      task('Za `render` zasebno ispiši PID, NI i ime programa.','Odaberi proces prema broju pa stupce odvoji zarezima.','ps -p 421 -o pid,ni,comm',(s,r)=>ok(r,'ps')&&has(r,'421','NI','render')&&r.out.trim().split('\n').length===2),
      task('Postavi NI procesa `render` na 10.','Vrijednost ide iza -n, a broj procesa iza -p.','renice -n 10 -p 421',(s,r)=>process(s,421)?.ni===10&&r.code===0),
      task('Izdvoji redak za `render` iz popisa procesa pomoću cjevovoda i provjeri novi NI.','Cjevovod vodi ispis iz ps u grep.','ps -e -o pid,user,ni,rss,comm | grep render',(s,r)=>ok(r,'grep')&&r.pipeline?.some(p=>p.cmd==='ps')&&has(r,'render','10')&&process(s,421)?.ni===10),
      task('Probni proces `indeks` više nije potreban. Zatraži njegov uredan završetak i provjeri popis svih procesa.','Pronađi njegov PID u prvom ispisu. Nakon signala ponovno pokreni ps.',['kill -TERM 425','ps -e -o pid,user,ni,rss,comm'],(s,r)=>!process(s,425)&&process(s,421)?.ni===10&&ok(r,'ps')&&has(r,'systemd','render')&&!r.out.includes('indeks'))
    ],
    quiz('Dva uobičajena procesa natječu se za istu jezgru. Koji očekuješ da će dobiti veći udio CPU-a pod jednakim uvjetima?',['Proces s NI 15','Proces s NI 0','Uvijek onaj s većim PID-om'],1,'Niža vrijednost nice daje veću težinu pri raspoređivanju. PID služi identifikaciji.')
  );

  lesson(4,'Radna memorija i swap',
    'Usporedi stanje memorije prije i nakon završetka probnog posla.',
    'RAM je radna memorija. Swap je prostor na disku u koji se mogu premjestiti memorijske stranice. `free -m` izražava količine u MiB, a `free -h` bira čitljive jedinice. Stupac free označuje slobodan RAM, a available procjenjuje koliko se još može dati programima bez posezanja za swapom.\n`swapon --show` ispisuje aktivni swap. U ispisu `ps -e -o pid,user,ni,rss,comm` stupac RSS označuje memoriju procesa u KiB. 1024 KiB čine 1 MiB. Za završetak našeg probnog posla koristi `kill -TERM PID`.',
    'free -h','Na retku Mem pogledaj ukupni RAM. Usporedi ga s retkom Swap koji opisuje zaseban prostor.',
    [
      task('Prikaži RAM i swap u MiB. Zapamti vrijednost available.','Za mebibajte odaberi kratku opciju -m.','free -m',(s,r)=>ok(r,'free')&&r.args.includes('-m')&&has(r,'4096','available')),
      task('Pronađi naziv i veličinu aktivne swap datoteke.','Potreban je pregled, a ne uključivanje novog prostora.','swapon --show',shows('swapon','/swap.img','2G')),
      task('Ispiši sve procese i usporedi njihov RSS. Koji probni proces zauzima najviše memorije?','Koristi ps sa svim procesima, uključujući systemd.','ps -e -o pid,user,ni,rss,comm',shows('ps','RSS','systemd','render','indeks')),
      task('Završi samo najveći probni proces. Ostale ostavi pokrenute.','Usporedi RSS procesa render i indeks, zatim pošalji TERM većem.','kill -TERM 421',(s,r)=>!process(s,421)&&!!process(s,425)&&r.code===0),
      task('Ponovi mjerenje u MiB i spremi ga u `~/poslije.txt`. Usporedi s početnim ispisom.','Preusmjeri free -m i po želji pročitaj zapis naredbom cat.','free -m > ~/poslije.txt',(s,r)=>!process(s,421)&&!!process(s,425)&&ok(r,'free')&&file(s,'poslije.txt')===A.commands.free({s,args:['-m']}))
    ],
    quiz('Računalo ima malo free, ali mnogo available memorije. Što može objasniti razliku?',['Swap je dio fizičkog RAM-a.','Svaki proces ima vlastiti fizički disk.','Dio RAM-a služi predmemoriji koju sustav može osloboditi.'],2,'Sustav može iskoristiti raspoloživi RAM za predmemoriju i dio te memorije kasnije ustupiti programima.')
  );

  lesson(5,'Servisi i systemd',
    'Otkloni čestu zabunu između pokretanja servisa sada i pri uključivanju računala.',
    'Servis obavlja posao u pozadini. Na Ubuntuu njime upravlja systemd. `systemctl status IME` prikazuje stanje. Active znači da servis radi, enabled da je pripremljeno automatsko pokretanje.\n`sudo systemctl start IME` pokreće servis, a `stop` ga zaustavlja. `enable` i `disable` mijenjaju automatsko pokretanje. Dodaj `--now` za promjenu obaju stanja odjednom. Ovdje ssh prihvaća samo simulirane lokalne zahtjeve.',
    'systemctl status cron','Servis cron izvršava zakazane poslove. Obrati pozornost na odvojene retke Loaded i Active.',
    [
      task('Provjeri stanje servisa `cron`.','Uz systemctl navedi status i naziv servisa.','systemctl status cron',shows('systemctl','cron.service','running')),
      task('Pripremi automatsko pokretanje servisa `ssh`, ali ga još ne pokreći.','Upotrijebi enable bez opcije --now.','sudo systemctl enable ssh',(s,r)=>r.code===0&&s.services.ssh.enabled&&!s.services.ssh.active),
      task('Pokreni `ssh` odmah. Zadrži automatsko pokretanje.','Upotrijebi start.','sudo systemctl start ssh',(s,r)=>r.code===0&&s.services.ssh.enabled&&s.services.ssh.active),
      task('Provjeri u jednom ispisu radi li `ssh` i je li mu uključeno automatsko pokretanje.','Pogledaj status i pronađi active i enabled.','systemctl status ssh',(s,r)=>ok(r,'systemctl')&&has(r,'ssh.service','enabled','running')&&s.services.ssh.active),
      task('Ukloni automatsko pokretanje i zaustavi `ssh`. Servis cron mora i dalje raditi.','Možeš spojiti disable s opcijom --now.','sudo systemctl disable --now ssh',(s,r)=>r.code===0&&!s.services.ssh.enabled&&!s.services.ssh.active&&s.services.cron.active)
    ],
    quiz('Servis je active i disabled. Što znamo?',['Radi sada, ali nema uključeno automatsko pokretanje.','Ne radi i ne može se pokrenuti.','Paket nije instaliran.'],0,'Trenutačni rad i postavka pokretanja neovisne su informacije.')
  );

  lesson(6,'Diskovi i particije',
    'Pripremi prazan simulirani disk od 10 GiB za spremanje podataka. Prvo utvrdi koji disk sadrži sustav.',
    'Disk može imati više particija. GPT je tablica koja bilježi njihov položaj. `lsblk` prikazuje uređaje i mjesto gdje su dostupni. Disk s korijenskom particijom `/` ostavi na miru. Radimo isključivo na praznom dodatnom disku simulatora.\nU `parted` je `mklabel gpt` radnja stvaranja tablice, a `mkpart primary ext4 1MiB 100%` određuje naziv, predviđenu vrstu i granice particije. Tek `mkfs.ext4` stvara datotečni sustav. Na stvarnom bi disku ove radnje mogle uništiti podatke. `blkid` otkriva jedinstvenu oznaku UUID.',
    'lsblk -f','Opcija -f prikazuje datotečni sustav i njegov UUID. Uoči koji je uređaj već montiran na /. ',
    [
      task('Ispiši diskove s veličinama. Pronađi prazan disk od 10 GiB.','Upotrijebi osnovni ispis bez opcije -f.','lsblk',shows('lsblk','sda1','sdb','10G')),
      task('Na praznom simuliranom disku stvori GPT tablicu.','Sintaksa je sudo parted UREĐAJ mklabel gpt. Navedi cijeli dodatni disk.','sudo parted /dev/sdb mklabel gpt',(s,r)=>r.code===0&&s.disk.table==='gpt'),
      task('Na istom disku izradi particiju naziva primary od 1 MiB do kraja diska. Predvidi ext4.','Iza naziva diska zadaj mkpart primary ext4 1MiB 100%.','sudo parted /dev/sdb mkpart primary ext4 1MiB 100%',(s,r)=>r.code===0&&s.disk.part),
      task('Ponovno provjeri naziv nove particije. Na toj particiji stvori ext4.','Usporedi sdb i sdb1. Formatira se particija s brojem.',['lsblk','sudo mkfs.ext4 /dev/sdb1'],(s,r)=>r.code===0&&s.disk.fs==='ext4'),
      task('Prikaži UUID i tip datotečnog sustava nove particije.','Naredba blkid s ovlastima administratora čita oznake particije.','sudo blkid /dev/sdb1',(s,r)=>['lsblk','blkid'].includes(r.cmd)&&r.code===0&&has(r,'sdb1','ext4','bcbe16b7-'))
    ],
    quiz('Na novom disku već postoji particija bez datotečnog sustava. Koja radnja priprema unutarnju strukturu za datoteke?',['Izrada GPT tablice','Stvaranje datotečnog sustava na particiji','Ispis UUID-a'],1,'Tablica određuje granice. Datotečni sustav unutar particije organizira datoteke i direktorije.')
  );

  const mountPath='/mnt/podaci';
  lesson(7,'Montiranje i fstab',
    'Prati gdje je datoteka dok je disk povezan s direktorijem i što se događa nakon odmontiranja.',
    'Montiranjem se datotečni sustav priključuje na direktorij. U modelu dodatna particija `/dev/sdb1` već ima ext4. Pripremi prazan direktorij pomoću `sudo mkdir PUTANJA`. Zatim koristi `sudo mount UREĐAJ PUTANJA`. Korijenski direktorij novog diska pripada administratoru pa probnu datoteku stvori pomoću `sudo touch PUTANJA`.\n`sudo umount PUTANJA` odvaja disk. `/etc/fstab` sadrži pravila montiranja. `sudo mount -a` u simulatoru obrađuje jedan pripremljeni dodatni zapis. `df -hT` prikazuje montirane sustave, tip i veličinu.',
    'cat /etc/fstab','U retku s UUID-om prvo je oznaka particije, slijede odredišni direktorij, vrsta i opcije.',
    [
      task('Izradi praznu točku montiranja `/mnt/podaci`.','Direktorij /mnt pripada administratoru.','sudo mkdir /mnt/podaci',(s,r)=>r.code===0&&s.fs[mountPath]?.type==='dir'),
      task('Poveži dodatnu particiju `/dev/sdb1` s direktorijem `/mnt/podaci`.','Uz mount najprije dolazi uređaj pa točka montiranja.','sudo mount /dev/sdb1 /mnt/podaci',(s,r)=>r.code===0&&s.disk.mount===mountPath),
      task('Na montiranom disku stvori datoteku `dokaz.txt`.','Navedi punu putanju na disku. Za stvaranje koristi sudo.','sudo touch /mnt/podaci/dokaz.txt',(s,r)=>r.code===0&&s.disk.mount===mountPath&&s.fs[mountPath+'/dokaz.txt']?.type==='file'),
      task('Odmontiraj disk pa ispiši sadržaj `/mnt/podaci`. Pazi da nisi u tom direktoriju.','Umount odvaja disk, a ls prikazuje ono što je ostalo vidljivo.',['sudo umount /mnt/podaci','ls /mnt/podaci'],(s,r)=>!s.disk.mount&&s.disk.saved['/dokaz.txt']?.type==='file'&&ok(r,'ls')&&r.args.some(x=>x&&!x.startsWith('-')&&A.path(s,x)===mountPath)&&!r.out.includes('dokaz.txt')),
      task('Montiraj disk prema pripremljenom zapisu u fstab i provjeri da se `dokaz.txt` ponovno vidi.','Pogledaj fstab, učitaj zapise s mount -a, zatim prikaži direktorij.',['cat /etc/fstab','sudo mount -a','ls /mnt/podaci'],(s,r)=>s.disk.mount===mountPath&&s.disk.fromFstab&&s.fs[mountPath+'/dokaz.txt']?.type==='file'&&ok(r,'ls')&&has(r,'dokaz.txt')&&(s.cwd===mountPath||names(s,r,mountPath)||names(s,r,mountPath+'/dokaz.txt')))
    ],
    quiz('Datoteka je nestala iz prazne točke montiranja nakon umount. Gdje je?',['Na odvojenom datotečnom sustavu.','U swapu.','Uvijek je trajno izbrisana.'],0,'Odmontiranje odvaja datotečni sustav od stabla direktorija. Njegov se sadržaj čuva.'),
    s=>{
      Object.assign(s.disk,{table:'gpt',part:true,fs:'ext4'});
      s.fs['/etc/fstab'].text+='UUID=bcbe16b7-95b2-42fe-8c43-65ce429e7134 /mnt/podaci ext4 defaults 0 2\n';
    }
  );

  lesson(8,'Korisnici i grupe',
    'Pripremi račun za novog člana tima. Dodijeli mu potrebne grupe uz očuvanje postojećeg članstva.',
    'Korisnički račun identificira osobu, a grupa povezuje račune radi zajedničkih ovlasti. `id IME` prikazuje broj korisnika i članstva. Prva grupa je primarna, druge su dodatne.\n`sudo groupadd GRUPA` stvara grupu. `sudo useradd -m IME` stvara račun s osobnim direktorijem. `sudo usermod -aG GRUPA IME` dopisuje članstvo. Bez -a popis dodatnih grupa se zamjenjuje. U stvarnom sustavu za novi skup grupa obično je potrebna nova prijava. Model odmah prikazuje promjene.',
    'id ana','Uoči osobnu grupu ana i dodatnu grupu projekt.',
    [
      task('Izradi grupu `redakcija`.','Nova grupa nastaje pomoću groupadd.','sudo groupadd redakcija',(s,r)=>r.code===0&&s.groups.includes('redakcija')),
      task('Stvori korisnicu `maja` s osobnim direktorijem `/home/maja`.','Upotrijebi useradd s opcijom -m.','sudo useradd -m maja',(s,r)=>r.code===0&&s.users.maja?.home==='/home/maja'&&s.fs['/home/maja']?.owner==='maja'),
      task('Dodaj korisnicu `maja` u dodatnu grupu `redakcija`.','Iza -aG dolazi grupa pa korisničko ime.','sudo usermod -aG redakcija maja',(s,r)=>r.code===0&&s.users.maja?.groups.slice(1).includes('redakcija')),
      task('Provjeri članstvo korisnice `maja` bez prelaska na njezin račun.','Zadaj ime računa iza id ili groups.','id maja',(s,r)=>r.code===0&&['id','groups'].includes(r.cmd)&&has(r,'maja','redakcija')),
      task('Dodaj Maju i u postojeću grupu `projekt`. Potvrdi oba dodatna članstva jednim ispisom.','Nemoj izostaviti -a. Zatim iznova ispiši članstva.',['sudo usermod -aG projekt maja','id maja'],(s,r)=>r.code===0&&['id','groups'].includes(r.cmd)&&has(r,'maja','redakcija','projekt')&&['redakcija','projekt'].every(g=>s.users.maja?.groups.slice(1).includes(g)))
    ],
    quiz('Korisnik je već u dvije dodatne grupe. Kojom opcijom dodaješ treću uz očuvanje prvih dviju?',['-m','-G bez -a','-aG'],2,'Opcija -a traži dopisivanje postojećem popisu, a -G određuje dodatne grupe.')
  );

  const plan='/srv/plan.txt';
  lesson(9,'Vlasništvo i dozvole',
    'Predaj plan voditeljici i omogući članovima njezine grupe da ga mogu samo čitati.',
    'Ispis `ls -l` nakon oznake vrste daje dozvole vlasnika, grupe i ostalih. Vrijednosti se zbrajaju za svaku trojku zasebno. Čitanje r vrijedi 4, pisanje w vrijedi 2, izvršavanje x vrijedi 1. Na direktoriju x dopušta prolazak.\n`sudo chown VLASNIK:GRUPA PUTANJA` mijenja vlasništvo. `chmod BROJ PUTANJA` mijenja prava. Nakon prijenosa vlasništva trebat će ti sudo za tu promjenu. `sudo -u IME NAREDBA` pokreće provjeru kao označeni korisnik. Ana i Marko pripadaju grupi projekt, Iva ne pripada.',
    'ls -l ~/pozdrav.txt','Kod dozvola 644 vlasnik može čitati i pisati, a grupa i ostali samo čitati.',
    [
      task('Prikaži vlasnika, grupu i dozvole datoteke `/srv/plan.txt`.','Za pojedinosti o datoteci zatraži dugi ispis ili stat.','ls -l /srv/plan.txt',(s,r)=>r.code===0&&['ls','stat'].includes(r.cmd)&&has(r,'plan.txt','ucenik','rw-')&&names(s,r,plan)),
      task('Predaj datoteku `/srv/plan.txt` korisnici `ana` i grupi `projekt`.','Ime vlasnika i grupe možeš povezati dvotočkom.','sudo chown ana:projekt /srv/plan.txt',(s,r)=>r.code===0&&s.fs[plan]?.owner==='ana'&&s.fs[plan]?.group==='projekt'),
      task('Vlasnici ostavi čitanje i pisanje, grupi samo čitanje, a ostalima uskrati pristup.','Zbroji 4 i 2 za vlasnicu. Grupi pripada 4, a ostalima 0.','sudo chmod 640 /srv/plan.txt',(s,r)=>r.code===0&&s.fs[plan]?.mode===0o640&&A.can(s,plan,6,'ana')&&A.can(s,plan,4,'marko')&&!A.can(s,plan,4,'iva')),
      task('Kao `marko` pročitaj `/srv/plan.txt`.','Iza sudo -u marko navedi naredbu za čitanje.','sudo -u marko cat /srv/plan.txt',(s,r)=>ok(r,'cat')&&r.user==='marko'&&has(r,'Probe su u 10 sati.')&&names(s,r,plan)&&A.can(s,plan,4,'marko')),
      task('Dokaži da sama pripadnost grupi ne dopušta pisanje. Kao `marko` provjeri zapisivost pomoću `test -w PUTANJA`. Očekuje se status 1 bez ispisa.','Zadnji argument neka bude puna putanja plana. Status 1 ovdje je očekivani rezultat.','sudo -u marko test -w /srv/plan.txt',(s,r)=>r.cmd==='test'&&r.code===1&&!r.out&&r.args.length===2&&r.user==='marko'&&r.args[0]==='-w'&&!!r.args[1]&&A.path(s,r.args[1])===plan&&A.can(s,plan,4,'marko')&&!A.can(s,plan,2,'marko'))
    ],
    quiz('Za datoteku s pravima 600 vlasnica je Ana, a grupa projekt. Može li Marko čitati samo zato što je član te grupe?',['Da, grupa uvijek nasljeđuje prava vlasnika.','Ne, druga znamenka je 0.','Da, ako zna putanju.'],1,'Bez dodatnih ACL zapisa prava vlasnice ne prenose se na članove grupe. Druga znamenka određuje prava grupe.')
    ,s=>A.put(s,plan,'Probe su u 10 sati.\n',0o644)
  );

  const team='/srv/tim', report=team+'/rok.txt';
  lesson(10,'Umask, setgid i ACL',
    'Pripremi zajednički direktorij za tim te odobri Ivi čitanje samo određene datoteke.',
    'Direktorij `/srv/tim` već pripada grupi projekt. `umask` uklanja prava pri stvaranju. Za običnu datoteku 666 uz masku 007 postaje 660. Na direktoriju `chmod 2770` uključuje setgid znamenkom 2. Novi sadržaj nasljeđuje grupu direktorija.\nPopis kontrole pristupa (ACL) daje dodatna prava imenovanoj osobi. `setfacl -m u:IME:r-- PUTANJA` dodjeljuje čitanje, a `--x` prolazak kroz direktorij. ACL maska ograničava stvarna prava imenovanih korisnika i grupa. `getfacl PUTANJA` prikazuje zapise. Cilj je da Iva može proći do poznate datoteke bez popisa direktorija.',
    'getfacl /srv/tim','Usporedi owner i group. U ovoj vježbi vlasnik je ucenik, a grupa je projekt.',
    [
      task('Postavi masku stvaranja na `007`.','Upotrijebi umask bez sudo jer postavka vrijedi za ljusku.','umask 007',(s,r)=>r.code===0&&s.umask===0o007),
      task('Na `/srv/tim` postavi setgid, vlasniku i grupi sva prava, ostalima nijedno.','Početnu znamenku 2 prati 770. Budući da ne pripadaš grupi projekt, koristi sudo.','sudo chmod 2770 /srv/tim',(s,r)=>r.code===0&&s.fs[team]?.mode===0o2770&&s.fs[team]?.group==='projekt'),
      task('Kao ucenik stvori `/srv/tim/rok.txt` sa sadržajem `Petak`. Datoteka treba naslijediti grupu projekt i imati prava 660.','Upotrijebi echo i preusmjeravanje. Maska djeluje samo na novostvorenu datoteku.','echo Petak > /srv/tim/rok.txt',(s,r)=>r.code===0&&s.fs[report]?.group==='projekt'&&s.fs[report]?.mode===0o660&&s.fs[report]?.owner==='ucenik'&&file(s,report)?.trim()==='Petak'),
      task('Dodijeli Ivi zaseban ACL zapis za čitanje `/srv/tim/rok.txt`. Još ne mijenjaj direktorij.','Napiši u:iva:r-- u opciji -m za datoteku.','setfacl -m u:iva:r-- /srv/tim/rok.txt',(s,r)=>r.code===0&&s.fs[report]?.acl?.['u:iva']===4&&A.perm(s,report,'iva')===4),
      task('Iva još ne može proći kroz `/srv/tim`. Dopusti joj samo prolazak putem ACL-a na direktoriju pa kao `iva` pročitaj datoteku.','Dodijeli --x na direktoriju. Provjeri pomoću sudo -u iva cat i pune putanje.',['setfacl -m u:iva:--x /srv/tim','sudo -u iva cat /srv/tim/rok.txt'],(s,r)=>ok(r,'cat')&&r.user==='iva'&&has(r,'Petak')&&names(s,r,report)&&s.fs[team]?.acl?.['u:iva']===1&&A.perm(s,team,'iva')===1&&A.can(s,report,4,'iva')&&!A.can(s,report,2,'iva'))
    ],
    quiz('Nova datoteka dobila je grupu direktorija, ali grupa nema pravo pisanja. Što objašnjava taj ishod?',['Setgid određuje grupu, a prava ovise i o maski stvaranja.','Setgid daje samo pravo pisanja.','Svaka nova datoteka nužno ima 777.'],0,'Nasljeđivanje grupe i izračun dozvola dva su odvojena postupka.'),
    s=>A.put(s,team,null,0o770,'ucenik','projekt')
  );

  const script=s=>(file(s,'pregled.sh')||'').split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'));
  const runsScript=(s,r)=>ok(r,'bash')&&r.args.length===1&&!!r.args[0]&&A.path(s,r.args[0])===home+'pregled.sh';
  lesson(11,'Prva Bash skripta',
    'Sastavi kratku skriptu za dnevni pregled računala. Usporedi njezin izvorni tekst i rezultat izvođenja.',
    'Skripta je tekstualna datoteka s naredbama po redcima. `echo "pwd" > ime.sh` stvara prvi redak, a `>>` dodaje sljedeći. Tekst možeš urediti i u nano. `bash ime.sh` čita skriptu kao ulaz u ljusku Bash. Za takav je poziv dovoljno pravo čitanja.\nModel podržava do 40 redaka s naredbama, varijable i jednostavan uvjet. Upiši `bash --help` za primjer. Petlje nisu podržane. `bash -n` ovdje provjerava pripadaju li redci podržanom skupu. U stvarnom Bashu provjerava sintaksu bez izvođenja.',
    'echo "hostname"','Naredba echo ispisuje riječ hostname. Kada je spremiš u skriptu i pozoveš Bash, dobit ćeš ime računala.',
    [
      task('U `~/pregled.sh` spremi jednu naredbu za ispis trenutačnog korisnika.','Spremi tekst whoami. Izvođenje slijedi u drugom koraku.','echo "whoami" > ~/pregled.sh',(s,r)=>r.code===0&&script(s).join(',')==='whoami'),
      task('Pokreni `~/pregled.sh` pomoću Basha.','Nakon imena tumača navedi putanju skripte.','bash ~/pregled.sh',(s,r)=>runsScript(s,r)&&r.out.trim()==='ucenik'&&script(s)[0]==='whoami'),
      task('Iza prve naredbe dodaj `hostname` pa ponovno pokreni skriptu.','Za dopisivanje trebaju dva znaka >. Zatim pozovi bash.',['echo "hostname" >> ~/pregled.sh','bash ~/pregled.sh'],(s,r)=>runsScript(s,r)&&script(s).join(',')==='whoami,hostname'&&r.out.trim()==='ucenik\nubuntu'),
      task('Dodaj treći redak za čitljiv pregled memorije `free -h` pa provjeri skriptu bez pokretanja.','Dodaj redak, zatim pozovi bash s opcijom -n.',['echo "free -h" >> ~/pregled.sh','bash -n ~/pregled.sh'],(s,r)=>ok(r,'bash')&&r.args[0]==='-n'&&!!r.args[1]&&A.path(s,r.args[1])===home+'pregled.sh'&&script(s).join(',')==='whoami,hostname,free -h'),
      task('U `~/izvjestaj.txt` spremi rezultat izvođenja čitave skripte. Provjeri da nisi spremio samo njezin tekst.','Preusmjeri ispis naredbe bash, bez -n.','bash ~/pregled.sh > ~/izvjestaj.txt',(s,r)=>runsScript(s,r)&&script(s).join(',')==='whoami,hostname,free -h'&&file(s,'izvjestaj.txt')==='ucenik\nubuntu\n'+A.commands.free({s,args:['-h']}))
    ],
    quiz('Želiš u datoteku dodati novi redak bez gubitka prethodnih naredbi. Koji znak koristiš?',['>','>>','|'],1,'Dvostruki znak >> dodaje ispis na kraj. Jednostruki > zamjenjuje sadržaj.')
  );

  const notes='Pregled izvršen.\n',record='zapis.txt';
  const stored=s=>A.archiveContents(s,home+'rad.tar').some(([p,t])=>p===record&&t===notes);
  lesson(12,'Arhiva i povrat podataka',
    'Sačuvaj početnu verziju zapisa i vrati je u zaseban direktorij uz očuvanje novije verzije.',
    'Arhiva okuplja datoteke. `tar -cf IME.tar IZVOR` stvara arhivu, `tar -tf IME.tar` ispisuje sadržaj, a `tar -xf IME.tar -C MAPA` raspakirava u postojeći direktorij. Opcija f označava da slijedi ime arhive. Ovdje nema kompresije.\nSimulator bilježi nazive i sadržaj u vlastitom formatu. To nije prenosiva tar datoteka. Kopija na istom disku pomaže u ovom pokusu, ali ne štiti od kvara cijelog diska.',
    'cat zapis.txt','Pročitaj primjer prije spremanja i zapamti početnu poruku.',
    [
      task('Iz osobnog direktorija arhiviraj `zapis.txt` u `rad.tar`. Koristi relativno ime izvora.','Iza -cf upiši ime nove arhive pa izvornika.','tar -cf rad.tar zapis.txt',(s,r)=>r.code===0&&stored(s)),
      task('Bez raspakiravanja prikaži popis sadržaja `rad.tar`.','Za pregled odaberi t umjesto c.','tar -tf rad.tar',(s,r)=>ok(r,'tar')&&r.args[0].includes('t')&&has(r,record)&&names(s,r,home+'rad.tar')&&stored(s)),
      task('U radnoj datoteci `zapis.txt` zamijeni staru poruku riječju `Dopuna`. Sačuvaj arhivu.','Preusmjeri echo u izvornu tekstualnu datoteku.','echo Dopuna > zapis.txt',(s,r)=>r.code===0&&['Dopuna','Dopuna\n'].includes(file(s,record))&&stored(s)),
      task('Izradi direktorij `povrat` i raspakiraj `rad.tar` u njega. Izvornik mora zadržati dopunu.','Upotrijebi mkdir, zatim zastavicu -C s odredištem.',['mkdir povrat','tar -xf rad.tar -C povrat'],(s,r)=>ok(r,'tar')&&r.args[0].includes('x')&&file(s,'povrat/zapis.txt')===notes&&['Dopuna','Dopuna\n'].includes(file(s,record))),
      task('Jednim pozivom naredbe cat prikaži obje verzije. Najprije prikaži radnu, a zatim vraćenu.','Nakon cat navedi dvije putanje razdvojene razmakom.','cat zapis.txt povrat/zapis.txt',(s,r)=>ok(r,'cat')&&r.out===file(s,record)+notes&&stored(s)&&file(s,'povrat/zapis.txt')===notes&&['Dopuna','Dopuna\n'].includes(file(s,record)))
    ],
    quiz('Arhiva je čitljiva, ali trebaš dokaz da sadrži željene verzije. Što još trebaš učiniti?',['Promijeniti nastavak imena.','Provjeriti samo veličinu arhive.','Raspakirati je odvojeno pa provjeriti sadržaj.'],2,'Popis potvrđuje nazive. Probni povrat i provjera sadržaja potvrđuju da si dobio željene podatke.'),
    s=>A.put(s,home+record,notes)
  );

  lesson(13,'Mrežna konfiguracija',
    'Razlikuj vlastitu adresu, lokalnu povratnu vezu i zadani pristupnik u izdvojenom modelu mreže.',
    'Sučelje je mjesto povezivanja računala s mrežom. `ip addr` prikazuje adrese. Povratno sučelje lo s adresom 127.0.0.1 vodi do samog računala. U modelu je enp0s3 mrežno sučelje. Oznaka /24 kaže da prva 24 bita IPv4 adrese označavaju mrežu.\n`ip route` prikazuje putove. U retku default via nalazi se adresa pristupnika. `ping -c 2 ADRESA` provjerava dva odjeka. Ovdje se svi odgovori stvaraju u simulatoru.',
    'hostname -I','Ispisuje adresu mrežnog sučelja bez duljine prefiksa i bez povratne adrese.',
    [
      task('Prikaži oba sučelja i njihove IPv4 adrese. Pronađi adresu kojoj pripada prefiks /24.','Upotrijebi ip s radnjom addr.','ip addr',shows('ip','127.0.0.1','enp0s3','192.168.56.20/24')),
      task('Prikaži tablicu usmjeravanja. Zabilježi vrijednost iza default via.','U nazivu radnje traži englesku riječ za put.','ip route',shows('ip','default via','192.168.56.1')),
      task('Provjeri lokalnu povratnu vezu dvama zahtjevima.','Kao cilj navedi localhost.','ping -c 2 localhost',shows('ping','127.0.0.1','2 received')),
      task('Pošalji dva simulirana zahtjeva zadanom pristupniku.','Cilj je adresa iz retka default via, a ne ona iz ispisa hostname -I.','ping -c 2 192.168.56.1',shows('ping','192.168.56.1','2 received')),
      task('Spremi u `~/mreza.txt` samo adresu ovog računala, bez /24. Ispod nje dopiši tablicu usmjeravanja.','Prvi ispis dobiješ pomoću hostname -I. Za tablicu upotrijebi dopisivanje.',['hostname -I > ~/mreza.txt','ip route >> ~/mreza.txt'],(s,r)=>r.code===0&&file(s,'mreza.txt')==='192.168.56.20\n'+A.commands.ip({args:['route']}))
    ],
    quiz('Povratna adresa odgovara, ali pristupnik ne odgovara. Što je potvrđeno?',['Radi lokalna povratna veza.','Internetska veza sigurno radi.','Svi su mrežni servisi dostupni.'],0,'Povratna veza ostaje unutar računala. Za zaključak o vanjskoj vezi trebaju dodatne provjere.')
  );

  lesson(14,'SSH i Samba',
    'Usporedi rad s naredbama preko SSH-a i dohvat datoteke iz dijeljene mape.',
    'SSH omogućuje rad u udaljenoj ljusci. Samba dijeli datoteke protokolom SMB. Za pokretanje servisa koristi `sudo systemctl start IME`. Nazivi su ssh i smbd. Ovdje je drugo računalo zamijenjeno lokalnim odredištem localhost. Model unaprijed priprema identitet ucenik i ne traži lozinku.\n`ssh ucenik@localhost NAREDBA` vraća ispis zadane naredbe. `smbclient -L localhost -U ucenik` prikazuje dijeljenja, a `smbclient //localhost/IME -U ucenik -c ls` sadržaj. Za prijenos umjesto ls koristi `"get IME_DATOTEKE"`.',
    'systemctl list-units','Usporedi ovaj popis aktivnih servisa s popisom nakon pokretanja potrebnih servisa.',
    [
      task('Pokreni servis `ssh`.','Dovoljno je trenutačno pokretanje pomoću start.','sudo systemctl start ssh',(s,r)=>r.code===0&&s.services.ssh.active),
      task('Preko simulirane SSH veze kao `ucenik` na `localhost` utvrdi ime računala.','Naredbu hostname stavi nakon odredišta veze.','ssh ucenik@localhost hostname',shows('ssh','ubuntu')),
      task('Pokreni servis `smbd` i prikaži dostupna Samba dijeljenja na `localhost`.','Nakon pokretanja servisa pokreni smbclient s -L za popis i -U za korisnika.',['sudo systemctl start smbd','smbclient -L localhost -U ucenik'],shows('smbclient','Sharename','razmjena')),
      task('Ispiši datoteke unutar dijeljenja `razmjena`.','Iza dviju kosih crta navedi računalo pa naziv dijeljenja. Radnja je -c ls.','smbclient //localhost/razmjena -U ucenik -c ls',shows('smbclient','info.txt')),
      task('Preuzmi `info.txt` iz dijeljenja u osobni direktorij pa zaustavi samo Samba servis. Očuvaj SSH.','Za radnju s razmakom koristi navodnike. Nakon prijenosa zaustavi smbd.',['smbclient //localhost/razmjena -U ucenik -c "get info.txt"','sudo systemctl stop smbd'],(s,r)=>r.code===0&&!s.services.smbd.active&&s.services.ssh.active&&s.smbDownload===home+'info.txt'&&file(s,'info.txt')==='Sljedeći sastanak je u petak.\n')
    ],
    quiz('SSH uspješno vraća ime računala. Je li time potvrđeno pravo čitanja neke datoteke preko Sambe?',['Da, jer su na istom računalu.','Ne, potrebno je zasebno provjeriti servis, korisnika i pristup dijeljenju.','Da, ako je mreža lokalna.'],1,'Svaki servis ima vlastitu ulogu i provjere. Ispravan odgovor preko SSH-a ne testira pristup SMB-u.')
  );

  const rush='/srv/razmjena/info.txt', original='Sljedeći sastanak je u petak.\n';
  const fixed=s=>s.services.smbd.active&&s.fs[rush]?.owner==='ucenik'&&s.fs[rush]?.mode===0o600&&file(s,rush)===original;
  lesson(15,'Izazov za administratora',
    'Prije nastave vrati pristup dijeljenoj obavijesti. Servis radi, ali ucenik ne može preuzeti dokument.',
    'Ovo je objedinjeni slučaj. Odvoji dostupnost servisa od dozvola nad sadržajem. Pravilo rada traži da je ucenik vlasnik lokalnog izvornika i da samo on od običnih korisnika može čitati i uređivati datoteku. Dijeljenje ostaje samo za čitanje.\nKoristi `systemctl` za servis, `smbclient` za pokus i prijenos, a `ls -l` ili `stat` za pregled izvornika. Nakon popravka izradi arhivu i provjeri povrat odvojeno. Nemoj mijenjati sadržaj obavijesti.',
    'cat /etc/samba/smb.conf','Redak path povezuje naziv dijeljenja s lokalnim direktorijem, a valid users određuje predviđenog korisnika.',
    [
      task('Provjeri radi li servis za dijeljenje datoteka. Prikaži njegov status.','Potreban je dugi pregled servisa smbd.','systemctl status smbd',shows('systemctl','smbd.service','running')),
      task('Ispitaj vlasništvo i prava lokalne datoteke `/srv/razmjena/info.txt`. Utvrdi zašto je ucenik ne može pročitati.','Usporedi vlasnika datoteke i korisnika navedenog u smb.conf.','ls -l /srv/razmjena/info.txt',(s,r)=>r.code===0&&['ls','stat'].includes(r.cmd)&&has(r,'info.txt','root','rw-')&&names(s,r,rush)),
      task('Prenesi izvornik korisniku `ucenik`. Samo vlasnik treba moći čitati i pisati. Ne mijenjaj poruku.','Promijeni vlasnika, zadrži prava 600 i ostavi servis aktivnim.','sudo chown ucenik:ucenik /srv/razmjena/info.txt',(s,r)=>r.code===0&&fixed(s)&&!A.can(s,rush,4,'iva')),
      task('Kao `ucenik` preuzmi `info.txt` iz dijeljenja `razmjena` na localhost u osobni direktorij.','Koristi smbclient uz radnju get u navodnicima.','smbclient //localhost/razmjena -U ucenik -c "get info.txt"',(s,r)=>fixed(s)&&ok(r,'smbclient')&&has(r,'getting file')&&file(s,'info.txt')===original),
      task('Od preuzete datoteke napravi `info.tar`. Iz nje vrati datoteku u novi direktorij `provjera` i pročitaj vraćenu poruku.','Napravi arhivu s -cf, pripremi direktorij, vrati s -xf i -C pa pročitaj vraćeni info.txt.',['tar -cf info.tar info.txt','mkdir provjera','tar -xf info.tar -C provjera','cat provjera/info.txt'],(s,r)=>fixed(s)&&ok(r,'cat')&&r.out===original&&r.args.some(a=>a&&A.path(s,a)===home+'provjera/info.txt')&&file(s,'provjera/info.txt')===original&&s.extracted?.archive===home+'info.tar'&&s.extracted?.target===home+'provjera'&&A.archiveContents(s,home+'info.tar').some(([p,t])=>p==='info.txt'&&t===original))
    ],
    quiz('Pristup je obnovljen, a arhiva i izvornik su na istom disku. Što ostaje neriješeno?',['Prikaz sadržaja direktorija.','Učitavanje statusa servisa.','Gubitak obiju kopija u slučaju kvara diska.'],2,'Provjereni povrat vrijedi za ovaj pokus. Za zaštitu od kvara tog diska treba odvojeno mjesto pohrane.'),
    s=>{s.services.smbd.active=true;s.fs[rush].mode=0o600;}
  );
})();
